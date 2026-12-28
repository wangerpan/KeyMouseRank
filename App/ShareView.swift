import AppKit
import Combine
import SwiftUI
import UniformTypeIdentifiers

// Only local aggregate data crosses this boundary. The web view has no navigation or network access.
enum SavedBuddy {
  static let key = "buddy.outfit.v1"
  static let imageKey = "buddy.image.v1"
  static let joyKey = "buddy.joy.v1"
  static let helloKey = "buddy.hello.v1"
  static let legendKey = "buddy.legend.v1"
  static let modeKey = "buddy.only.v1"
  static let visibleKey = "buddy.visible.v1"
  static let didSaveNotification = Notification.Name("com.opc.keymouserank.buddyDidSave")
  static let didClearNotification = Notification.Name("com.opc.keymouserank.buddyDidClear")
  static let openCompanionsNotification = Notification.Name("com.opc.keymouserank.openCompanions")

  private static let fields = [key, imageKey, joyKey, helloKey, legendKey, modeKey, visibleKey]
  static var cleared: Bool {
    UserDefaults.standard.synchronize() && fields.allSatisfy { UserDefaults.standard.object(forKey: $0) == nil }
  }
  static func clear() {
    for field in fields { UserDefaults.standard.removeObject(forKey: field) }
    NotificationCenter.default.post(name: didClearNotification, object: nil)
  }
}

private struct ShareContainer<Content: View>: View {
  @ObservedObject var settings: ThemeStore
  let content: Content
  var body: some View {
    content.tint(settings.current.primary)
      .preferredColorScheme(settings.appearance.colorScheme)
  }
}

@MainActor
enum AuxiliaryWindowLayout {
  static func contentSize(parent: NSWindow?, screen: NSScreen?) -> NSSize {
    let fallback = AppController.defaultContentSize(on: screen)
    let available = parent?.contentLayoutRect.size ?? fallback
    // Measure the content of both titled windows so their title bars are accounted for.
    return NSSize(width: min(960, max(720, floor(min(available.width, fallback.width) * 0.90))),
                  height: min(660, max(480, floor(min(available.height, fallback.height) * 0.90))))
  }

  static func position(_ window: NSWindow, relativeTo parent: NSWindow?) {
    guard let parent, parent.isVisible, !parent.isMiniaturized else {
      window.center()
      return
    }
    var frame = window.frame
    frame.origin.x = floor(parent.frame.midX - frame.width / 2)
    frame.origin.y = floor(parent.frame.midY - frame.height / 2)
    window.setFrame(window.constrainFrameRect(frame, to: parent.screen), display: false)
  }
}

// A single document-style window. The parent stays interactive while the user edits a card.
@MainActor
final class ShareWindow: NSWindow, NSWindowDelegate {
  private static var editor: ShareWindow?
  private var weekly = false
  static func closeWeekly() {
    guard let window = editor, window.weekly else { return }
    if let panel = window.attachedSheet { window.endSheet(panel, returnCode:.cancel) }
    window.performClose(nil)
  }

  static func present<Content: View>(_ view: Content) {
    let parent = (NSApp.delegate as? AppController)?.mainWindow
    let screen = parent?.screen ?? NSApp.keyWindow?.screen ?? NSScreen.main
    let size = AuxiliaryWindowLayout.contentSize(parent: parent, screen: screen)
    let window: ShareWindow
    if let existing = editor {
      window = existing
      guard existing.attachedSheet == nil else {
        existing.makeKeyAndOrderFront(nil)
        return
      }
      if let parent, parent.isVisible,
         existing.frame.width >= parent.frame.width || existing.frame.height >= parent.frame.height {
        existing.setContentSize(size)
        AuxiliaryWindowLayout.position(existing, relativeTo: parent)
      }
    } else {
      let rect = NSRect(origin: .zero, size: size)
      window = ShareWindow(contentRect: rect, styleMask: [.titled, .closable, .resizable, .miniaturizable],
                           backing: .buffered, defer: false, screen: screen)
      window.isReleasedWhenClosed = false
      window.delegate = window
      window.contentMinSize = NSSize(width: min(720, rect.width), height: min(480, rect.height))
      AuxiliaryWindowLayout.position(window, relativeTo: parent)
      editor = window
    }
    window.weekly = (view as? ShareView)?.template == "localWeek"
    window.title = L10n.t("分享中心", "Share Center")
    let settings = (NSApp.delegate as? AppController)?.theme ?? ThemeStore()
    let frame = window.frame
    let host = NSHostingController(rootView: ShareContainer(settings: settings, content: view))
    host.sizingOptions = []
    window.contentViewController = host
    window.setFrame(frame, display: false)
    if window.isMiniaturized { window.deminiaturize(nil) }
    NSApp.activate(ignoringOtherApps: true)
    window.makeKeyAndOrderFront(nil)
  }

  static func closeEditor() {
    guard let window = editor else { return }
    if let panel = window.attachedSheet { window.endSheet(panel, returnCode: .cancel) }
    window.performClose(nil)
  }
  func windowWillClose(_ notification: Notification) {
    contentViewController = nil
    if Self.editor === self { Self.editor = nil }
  }

  override func performKeyEquivalent(with event: NSEvent) -> Bool {
    if attachedSheet == nil, event.modifierFlags.intersection([.command, .option, .control, .shift]) == .command,
       event.charactersIgnoringModifiers == "w" {
      performClose(nil)
      return true
    }
    return super.performKeyEquivalent(with: event)
  }
}

extension ActivityStore {
  // The restricted editor must never receive the general studio projection.
  func weeklyProjection(_ start:String, _ end:String) throws -> Data {
    guard let a = RankDay.date(start), RankDay.calendar.component(.weekday, from:a) == 2,
          let b = RankDay.calendar.date(byAdding:.day, value:6, to:a),
          end == min(RankDay.key(b), RankDay.key()) else { throw PrivacyFailure.denied }
    let snapshot = try weeklyRead(["rangeStart":start,"rangeEnd":end,"totalsOnly":true])
    guard let days = snapshot["days"] as? [String:[String:Any]], !days.isEmpty else { throw PrivacyFailure.unavailable }
    var totals:[String:Any] = [:]
    for field in ["keys","clicks","meters","notches"] {
      let values = days.keys.sorted().compactMap { (days[$0]?[field] as? NSNumber)?.doubleValue }
      if !values.isEmpty { totals[field] = ["value":values.reduce(0,+), "days":values.count] as [String:Any] }
    }
    let item:[String:Any] = ["template":"localWeek","en":L10n.isEnglish,"platform":"mac",
      "from":start,"to":end,"days":days.count,"partial":days.count != 7 || end == RankDay.key(),"totals":totals]
    return try JSONSerialization.data(withJSONObject:item,options:.sortedKeys)
  }
}

struct ShareView: View {
  @ObservedObject var activity: ActivityStore
  let theme: AppTheme
  var friends: FriendsStore? = nil
  var template = "classic"
  var wardrobeID: String?
  var weeklyData: Data?
  private var weeklyValid: Bool {
    guard let weeklyData else { return true }
    guard !activity.presentation, !activity.sessionHidden, reportRange.count == 2 else { return false }
    // A click on Copy can itself increment today. Keep the approved snapshot
    // through additive ticks, but never through a new date, replacement or wipe.
    if reportRange[1] == activity.today {
      return (try? activity.weeklyRead([:])) != nil
    }
    return (try? activity.weeklyProjection(reportRange[0], reportRange[1])) == weeklyData
  }
  var selected: [String] = []
  var card: GrowthCard?
  var recap: GroupWeeklyRecap?
  var reportDays: [String: DailyActivity]?
  var reportRange: [String] = []
  @Environment(\.colorScheme) private var scheme
  @AppStorage("appTheme") private var appTheme = ""
  @State private var generation = UUID()
  @State private var snapshot: Data?
  @State private var revision: [String?]?
  @State private var failed = false
  @State private var saveNotice: UUID?
  @State private var editedRole: String?

  private var appearance: String {
    String(describing: AppTheme(rawValue: appTheme) ?? theme) + (scheme == .dark ? "/dark" : "/light")
  }

  private var groupChanges: AnyPublisher<Void, Never> {
    friends?.objectWillChange.eraseToAnyPublisher() ?? Empty(completeImmediately: false).eraseToAnyPublisher()
  }

  private var version: [String?] {
    let member = friends?.membership
    return [
      activity.today, String(activity.historyRevision), String(describing: activity.status),
      weeklyData == nil ? nil : String(activity.privacyRevision),
      String(activity.storageWarning != nil), String(activity.archiveWarning != nil),
      friends?.activeSession?.url.absoluteString, friends?.activeGroupID, member?.id, member?.nickname, member?.invite, member?.title,
      friends?.challenge?.weekStart, String(friends?.challenge?.participating == true),
      friends?.pending == nil ? "" : "pending",
      String(friends?.challengeSharing == true), String(friends?.sharing == true),
      String(friends?.offline == true),
    ]
  }

  private func reload() {
    revision = version
    do {
      if let weeklyData { snapshot = weeklyData } else { snapshot = try project() }
      failed = false
      generation = UUID()
    } catch { failed = true }
  }

  private func finish() {
    // A recap or invitation belongs to the original service, group and member.
    // Never reproject a previous selection against the next group.
    if template == "closet" { reload() } else { ShareWindow.closeEditor() }
  }

  var body: some View {
    Group {
      if failed {
        VStack(spacing: 16) {
          Text(L10n.t("无法载入内容。", "Unable to open the editor."))
          Button(L10n.t("重试", "Retry"), action: reload)
        }.padding()
      } else if let snapshot {
        StudioEditor(source: snapshot, mode: template, appearance: appearance,
          rotation:template == "closet" ? activity.rotation : nil, initialRole:editedRole ?? wardrobeID,
          valid: {
            revision == version && !activity.presentation && !activity.sessionHidden
              && activity.today == RankDay.key() && weeklyValid
          },
          close: finish,
          saved: { editedRole = $0; saveNotice = UUID(); reload() },
          openCard: { ShareWindow.present(ShareView(activity: activity, theme: theme, template: "buddy")) })
          .id(generation)
      } else {
        ProgressView()
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .overlay(alignment: .bottom) {
      if let saveNotice {
        Label(L10n.t("已保存这位的穿搭，浮窗开关保持不变", "Outfit saved. Window visibility unchanged."), systemImage: "checkmark.circle.fill")
          .font(.callout.weight(.medium)).padding(.horizontal, 14).padding(.vertical, 8)
          .background(.regularMaterial, in: Capsule()).padding(.bottom, 16)
          .allowsHitTesting(false)
          .task(id: saveNotice) {
            try? await Task.sleep(nanoseconds: 3_000_000_000)
            if !Task.isCancelled, self.saveNotice == saveNotice { self.saveNotice = nil }
          }
      }
    }
    .onAppear { if snapshot == nil { reload() } }
    .onChange(of: version) { _ in finish() }
    .onReceive(NotificationCenter.default.publisher(for:SavedBuddy.didSaveNotification)) { _ in
      if template != "closet" && weeklyData == nil { finish() }
    }
    .onReceive(NotificationCenter.default.publisher(for:SavedBuddy.didClearNotification)) { _ in
      editedRole = nil
      saveNotice = nil
      if template != "closet" { finish() }
    }
    .onReceive(groupChanges.receive(on: RunLoop.main)) { _ in
      if let revision, revision != version { finish() }
    }
  }

  private func day(_ id: String, _ a: DailyActivity) -> [String: Any] {
    var value: [String: Any] = [
      "day": id, "presses": a.presses, "keys": a.keys,
      "meters": a.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint),
      "shortcuts": a.shortcutTotal,
    ]
    value["left"] = a.mouseClicks?.left
    value["right"] = a.mouseClicks?.right
    value["middle"] = a.mouseClicks?.middle
    value["scroll"] = a.scroll?.totalMeters
    value["notches"] = a.scroll?.notches
    if a.rhythm != nil { value["hourly"] = RhythmDay(a.rhythm).hourly.map(\.presses) }
    return value
  }

  private func highlights(_ a: DailyActivity) -> [String: Any] {
    let fun = FunMetrics(activity: a, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
    var value: [String: Any] = [:]
    if let key = fun.darkHorseKey {
      value["rising"] = "\(LocalizedKeyName.display(key.name)) × \(key.count)"
    }
    if let first = ShortcutReport(a.shortcuts).uses.first {
      value["shortcut"] = "\(first.shortcut.keys) × \(first.count)"
    }
    value["undo"] = fun.backspaceSummary
    value["paste"] = fun.copyPasteSummary
    value["peak"] = fun.peakBurst?.presses
    value["peakTime"] = fun.peakBurst?.intervalLabel
    let rhythm = RhythmDay(a.rhythm).insight
    value["rhythm"] = rhythm?.title
    value["when"] = rhythm?.detail
    return value
  }

  private func project() throws -> Data {
    let today = activity.today
    var local = activity.localPersonalDays()
    local[today] = activity.localToday
    let reliable = activity.storageWarning == nil && activity.archiveWarning == nil
    let state = JourneyState.calculate(days: reliable ? local : [:], today: today, actions: reliable ? MedalActions.earned : [:])
    var totals: [String: Int] = [:]
    for id in state.dates {
      for (key, count) in local[id]?.keys ?? [:] { totals[key, default: 0] += count }
    }
    let tracking = activity.status == .active && (activity.goals.handCarePressCap <= 0
      || activity.localToday.presses < activity.goals.handCarePressCap)
    let suggestions = UserDefaults.standard.object(forKey: "buddy.suggestions.v1") as? Bool ?? true
    var src: [String: Any] = [
      "today": today, "en": L10n.isEnglish, "dark": scheme == .dark,
      "theme": String(describing: theme), "template": template,
      "reliable": reliable, "earned": state.earned, "keyTotals": totals,
      "tracking": tracking, "suggestions": suggestions,
    ]
    if !activity.privacy.blocked, let outfit = UserDefaults.standard.data(forKey: SavedBuddy.key),
       let gear = try? JSONDecoder().decode(StudioGear.self,from:outfit), BuddyRoster.all.contains(gear.id) {
      src["outfit"] = try JSONSerialization.jsonObject(with:JSONEncoder().encode(gear))
    }
    if template == "closet" {
      // Recommendations only need the previous seven completed local days.
      // Do not build a report, friend context or record index for the wardrobe.
      src["localDays"] = (1...7).compactMap { offset -> [String:Any]? in
        let date = HistoryTimeline.shift(today, by: -offset)
        guard reliable, tracking, suggestions, let row = local[date] else { return nil }
        return ["day":date, "keys":row.keys]
      }
      return try JSONSerialization.data(withJSONObject: src)
    }
    let days = reportDays ?? local
    var extras = highlights(activity.current)
    extras["tags"] = activity.tags(for: today).confirmed.map {
      ["label": $0.title, "reason": $0.reason]
    }
    src["current"] = day(today, activity.current)
    src["days"] = days.filter { $0.key <= today }.map(day)
    src["level"] = state.level
    src["dates"] = state.dates
    src["levelTitle"] = JourneyState.title(state.level)
    src["pins"] = JourneyState.pins
    src["unlocks"] = Array(activity.unlockedShortcuts.values)
    src["selected"] = selected
    src["extras"] = extras
    src["merged"] = reportDays != nil && !activity.externalDevices.isEmpty
    src["deviceName"] = activity.deviceLabel
    if let first = reportRange.first, let end = reportRange.last {
      src["periodRange"] = ["template": template, "first": first, "last": min(end, today)]
    }
    if reliable {
      src["records"] = PersonalRecord.build(InsightSource(activity).index(scope: "local")).map(\.day)
    }
    if let card {
      var details: [String: Any] = [
        "title": card.title, "summary": card.summary,
        "details": card.details.map { ["label": $0.0, "value": $0.1] },
      ]
      let id: String
      switch card.illustration {
      case .profile:
        id = "profile"
        if card.scores.allSatisfy({ $0 != nil }) {
          details["scores"] = card.scores.compactMap { $0 }
        }
      case .record: id = "record"
      case .year: id = "year"
      case .wear:
        id = "wear"
        details["scores"] = card.changes
      case .devices(let ratio):
        id = "devices"
        details["share"] = ratio
      }
      details["id"] = id
      src["insight"] = details
      src["template"] = id
    }
    if let friends, let member = friends.membership, friends.pending == nil {
      src["nickname"] = member.nickname
      if friends.sharing && !friends.offline { src["rank"] = friends.todayPressRank }
      if let group = friends.challenge, !friends.offline {
        var team: [String: Any] = [
          "name": member.title, "progress": "\(group.keys.count) / 6 · \(Int(group.meters)) m",
        ]
        team["code"] = friends.invitation?.code
        team["match"] = group.keyMatch(on: today)?.keys.joined(separator: " · ")
        // Only resolve the requested week inside the current, verified group.
        let week = recap.map { requested in group.recaps?.first { $0.id == requested.id } } ?? group.recaps?.first
        if let week {
          team["when"] = week.weekStart + " – " + week.weekEnd
          team["amount"] = week.meters
          team["target"] = 1000
          team["unit"] = " m"
          team["label"] = L10n.t("光标接力", "Cursor relay")
          team["match"] = week.match?.keys.joined(separator: " · ")
          team["medal"] = group.awards.filter { $0.weekStart == week.weekStart }.map(\.kind.title)
            .joined(separator: " · ")
          if friends.challengeSharing && group.participating {
            let mine = activity.challengeMeters(
              for: member.id, from: week.weekStart, through: week.weekEnd)
            if mine > 0 { team["mine"] = mine }
          }
        }
        src["team"] = team
      }
    }
    return try JSONSerialization.data(withJSONObject: src)
  }
}

@MainActor
enum CardImage {
  static func png<Content: View>(_ content: Content) -> Data? {
    let renderer = ImageRenderer(content: content)
    renderer.scale = 3
    guard let image = renderer.cgImage else { return nil }
    return NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])
  }

  static func copy(_ png: Data) -> String {
    let pasteboard = NSPasteboard.general
    let item = NSPasteboardItem()
    item.setData(png, forType: .png)
    pasteboard.clearContents()
    return pasteboard.writeObjects([item])
      ? L10n.t("已复制图片", "Image copied") : L10n.t("复制失败，请重试", "Copy failed, please retry")
  }

  static func save(_ png: Data, to url: URL) -> String {
    do {
      try png.write(to: url, options: .atomic)
      return L10n.t("已保存图片", "Image saved")
    } catch {
      return L10n.t("无法保存，请换一个位置重试", "Could not save, try another folder")
    }
  }
}
