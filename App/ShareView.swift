import AppKit
import Combine
import SwiftUI
import UniformTypeIdentifiers
import WebKit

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

  static func clear() {
    for field in [key, imageKey, joyKey, helloKey, legendKey, modeKey, visibleKey] { UserDefaults.standard.removeObject(forKey: field) }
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

  static func closeEditor() { editor?.performClose(nil) }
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

@MainActor
private final class StudioControls: ObservableObject {
  weak var web: WKWebView?
  @Published var page = "loading"
  @Published var available = false

  func run(_ name: String, _ value: String = "") {
    web?.callAsyncJavaScript("window.editor.command(name, value)",
      arguments: ["name": name, "value": value], in: nil, in: .page, completionHandler: nil)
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
  @StateObject private var controls = StudioControls()
  @State private var palette: AppTheme?
  @State private var generation = UUID()
  @State private var snapshot: Data?
  @State private var revision: String?
  @State private var failed = false
  @State private var saveNotice: UUID?

  private var appearance: String {
    String(describing: AppTheme(rawValue: appTheme) ?? theme) + (scheme == .dark ? "/dark" : "/light")
  }

  private var groupChanges: AnyPublisher<Void, Never> {
    friends?.objectWillChange.eraseToAnyPublisher() ?? Empty(completeImmediately: false).eraseToAnyPublisher()
  }

  private var version: String {
    let member = friends?.membership
    return [
      activity.today, String(activity.historyRevision), String(describing: activity.status),
      weeklyData == nil ? nil : String(activity.privacyRevision),
      String(activity.storageWarning != nil), String(activity.archiveWarning != nil),
      friends?.activeSession?.url.absoluteString, member?.id, member?.nickname, member?.invite, member?.title,
      friends?.challenge?.weekStart, String(friends?.challenge?.participating == true),
      friends?.pending == nil ? "" : "pending",
      String(friends?.challengeSharing == true), String(friends?.sharing == true),
      String(friends?.offline == true),
    ].compactMap { $0 }.joined(separator: "|")
  }

  private func reload() {
    controls.page = "loading"
    controls.available = false
    palette = nil
    revision = version
    do {
      if let weeklyData { snapshot = weeklyData } else { snapshot = try project() }
      failed = false
      generation = UUID()
    } catch { failed = true }
  }

  private func finish() {
    if template == "closet" { reload() } else { ShareWindow.closeEditor() }
  }

  private var toolbar: some View {
    HStack {
      if controls.page == "detail" || controls.page == "zoom" {
        Button { controls.run("back") } label: {
          Label(L10n.t("返回", "Back"), systemImage: "chevron.backward")
        }.keyboardShortcut(.cancelAction)
        Spacer()
      } else {
        Picker(L10n.t("配色", "Palette"), selection: Binding(
          get: { palette ?? theme },
          set: { palette = $0; controls.run("palette", String(describing: $0)) }
        )) {
          ForEach(AppTheme.allCases) { color in Text(color.displayName).tag(color) }
        }.fixedSize()
        Spacer()
        Button { controls.run("browse") } label: {
          Label(L10n.t("全部模板", "All templates"), systemImage: "square.grid.2x2")
        }
      }
    }.disabled(controls.page == "loading").padding(.horizontal, 18).padding(.vertical, 10)
  }

  private var exportControls: some View {
    HStack(spacing: 12) {
      Label(L10n.t("只在本机生成，不会自动发送", "Local only. Nothing is sent."),
            systemImage: "lock").font(.callout).foregroundStyle(.secondary)
      Spacer()
      if controls.page == "editor" {
        Button(L10n.t("恢复默认", "Reset")) { controls.run("default") }
      }
      Button(L10n.t("保存 PNG…", "Save PNG…")) { controls.run("save") }
        .keyboardShortcut("s", modifiers: .command).disabled(!controls.available)
      Button(L10n.t("复制图片", "Copy Image")) { controls.run("copy") }
        .buttonStyle(.borderedProminent).disabled(!controls.available)
    }.padding(.horizontal, 18).padding(.vertical, 12)
  }

  var body: some View {
    Group {
      if failed {
        VStack(spacing: 16) {
          Text(L10n.t("无法载入内容。", "Unable to open the editor."))
          Button(L10n.t("重试", "Retry"), action: reload)
        }.padding()
      } else if let snapshot {
        VStack(spacing: 0) {
          if weeklyData != nil {
            HStack {
              Label(L10n.t("本机周报","Local weekly report"),systemImage:"calendar")
              Spacer()
              Button(L10n.t("紧急隐藏","Hide now")) { (NSApp.delegate as? AppController)?.emergencyHide() }
              Button(L10n.t("关闭","Close"),action:finish).keyboardShortcut(.cancelAction)
            }.padding(12)
          } else if template != "closet" || controls.page == "detail" { toolbar }
          LocalStudio(
            controls: controls, isCloset: template == "closet", data: snapshot, valid: { revision == version && activity.today == RankDay.key() && weeklyValid },
            close: finish,
            failure: { failed = true },
            savedOutfit: {
              saveNotice = UUID()
              finish()
            },
            openCard: { ShareWindow.present(ShareView(activity: activity, theme: theme, template: "buddy")) },
            openCloset: {
              if let controller = NSApp.delegate as? AppController {
                controller.openCompanions()
              } else {
                NotificationCenter.default.post(name: SavedBuddy.openCompanionsNotification, object: nil)
              }
            })
            .id(generation)
          if template != "closet" && controls.page != "detail" {
            Divider()
            exportControls
          }
        }
      } else {
        ProgressView()
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .overlay(alignment: .bottom) {
      if let saveNotice {
        Label(L10n.t("搭配已保存，桌面与侧栏已更新", "Outfit saved. Desktop and sidebar updated."), systemImage: "checkmark.circle.fill")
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
    .onReceive(groupChanges.receive(on: RunLoop.main)) { _ in
      if let revision, revision != version { finish() }
    }
    .onChange(of: appearance) { controls.run("appearance", $0) }
    .onChange(of: controls.page) { page in
      if page != "loading" { controls.run("appearance", appearance) }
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
    let days = reportDays ?? local
    var extras = highlights(activity.current)
    extras["tags"] = activity.tags(for: today).confirmed.map {
      ["label": $0.title, "reason": $0.reason]
    }
    var totals: [String: Int] = [:]
    for id in state.dates {
      for (key, count) in local[id]?.keys ?? [:] { totals[key, default: 0] += count }
    }
    var src: [String: Any] = [
      "today": today, "en": L10n.isEnglish, "dark": scheme == .dark,
      "gameLink": WorryCrusher.linked, "gameInvite": UserDefaults.standard.bool(forKey: WorryCrusher.inviteKey),
      "theme": String(describing: theme), "template": template, "platform": "mac", "nativeControls": true,
      "current": day(today, activity.current), "days": days.filter { $0.key <= today }.map(day),
      "reliable": reliable, "level": state.level, "dates": state.dates, "earned": state.earned,
      "levelTitle": JourneyState.title(state.level), "pins": JourneyState.pins,
      "unlocks": Array(activity.unlockedShortcuts.values), "selected": selected,
      "extras": extras, "keyTotals": totals,
      "tracking": activity.status == .active && (activity.goals.handCarePressCap <= 0
          || activity.localToday.presses < activity.goals.handCarePressCap),
      "suggestions": UserDefaults.standard.object(forKey: "buddy.suggestions.v1") as? Bool ?? true,
      "localDays": local.filter { $0.key < today && $0.key >= HistoryTimeline.shift(today, by: -7) }
        .map(day), "merged": reportDays != nil && !activity.externalDevices.isEmpty,
      "deviceName": activity.deviceLabel,
    ]
    if let first = reportRange.first, let end = reportRange.last {
      src["periodRange"] = ["template": template, "first": first, "last": min(end, today)]
    }
    if reliable {
      src["records"] = PersonalRecord.build(InsightSource(activity).index(scope: "local")).map(
        \.day)
    }
    if let outfit = UserDefaults.standard.data(forKey: SavedBuddy.key) {
      src["outfit"] = try? JSONSerialization.jsonObject(with: outfit)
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
        if let week = recap ?? group.recaps?.first {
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

private struct LocalStudio: NSViewRepresentable {
  let controls: StudioControls
  let isCloset: Bool
  let data: Data
  let valid: () -> Bool
  let close: () -> Void
  let failure: () -> Void
  let savedOutfit: () -> Void
  var openCard: () -> Void = {}
  var openCloset: () -> Void = {}

  func makeCoordinator() -> Coordinator { Coordinator(self) }
  func makeNSView(context: Context) -> WKWebView {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    config.userContentController.add(context.coordinator, name: "studio")
    let web = WKWebView(frame: .zero, configuration: config)
    controls.web = web
    web.navigationDelegate = context.coordinator
    func file(_ name: String, _ type: String) -> String? {
      guard let url = Bundle.main.url(forResource: name, withExtension: type) else { return nil }
      return try? String(contentsOf: url, encoding: .utf8)
    }
    guard let css = file("studio", "css"), let art = file("art", "js"),
      let studio = file("studio", "js")
    else {
      DispatchQueue.main.async { failure() }
      return web
    }
    let cover = file("crusherArt", "js") ?? ""
    let source = [art, cover, studio].joined(separator: "\n;\n")
    config.userContentController.addUserScript(
      WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
    web.loadHTMLString(
      """
      <!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
      <style>\(css)</style><body><div id="studio"></div></body>
      """, baseURL: nil)
    return web
  }
  func updateNSView(_ web: WKWebView, context: Context) { context.coordinator.owner = self }
  static func dismantleNSView(_ web: WKWebView, coordinator: Coordinator) {
    web.configuration.userContentController.removeScriptMessageHandler(forName: "studio")
    web.navigationDelegate = nil
    web.stopLoading()
  }

  @MainActor final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    var owner: LocalStudio
    init(_ owner: LocalStudio) { self.owner = owner }

    func webView(
      _ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
      decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
      decisionHandler(
        navigationAction.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
      guard let json = String(data: owner.data, encoding: .utf8) else {
        owner.failure()
        return
      }
      webView.callAsyncJavaScript(
        """
        const send = (action,png='',extra='') => window.webkit.messageHandlers.studio.postMessage({action,png,extra});
        window.editor = mountKMRStudio(document.getElementById('studio'),JSON.parse(json),send);
        """, arguments: ["json": json], in: nil, in: .page
      ) { [weak self] result in
        if case .failure = result { self?.owner.failure() }
      }
    }

    func userContentController(
      _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
    ) {
      guard message.frameInfo.isMainFrame, let fields = message.body as? [String: Any],
        let action = fields["action"] as? String
      else { return }
      if owner.isCloset && action == "playCrusher" {
        (NSApp.delegate as? AppController)?.openGame()
        return
      }
      if owner.isCloset && ["gameLink", "gameInvite"].contains(action), let value = fields["png"] as? String,
         ["on", "off"].contains(value) {
        UserDefaults.standard.set(value == "on", forKey: action == "gameLink" ? WorryCrusher.linkKey : WorryCrusher.inviteKey)
        if action == "gameLink" && value == "off" { (NSApp.delegate as? AppController)?.floating.gameCue("start") }
        return
      }
      if action == "close" || !owner.valid() {
        owner.close()
        return
      }
      if action == "controls", let page = fields["extra"] as? String {
        owner.controls.page = page
        owner.controls.available = (fields["png"] as? String) == "ready"
        return
      }
      if action == "openCard" { owner.openCard(); return }
      if action == "openCloset" { owner.openCloset(); return }
      if action == "viewBuddy" { MedalActions.mark(42, day: RankDay.key()); return }
      let prefix = "data:image/png;base64,"
      guard let raw = fields["png"] as? String, raw.hasPrefix(prefix), raw.utf8.count < 48_000_000,
        let png = Data(base64Encoded: String(raw.dropFirst(prefix.count))),
        png.starts(with: [137, 80, 78, 71, 13, 10, 26, 10])
      else { return }
      let notice: String?
      switch action {
      case "outfit":
        guard let text = fields["extra"] as? String, text.utf8.count < 1_000_000, png.count < 1_000_000,
          let values = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
          let gear = values["gear"] as? [String: Any], let gearID = gear["id"] as? String, !gearID.isEmpty,
          let encoded = try? JSONSerialization.data(withJSONObject: gear), encoded.count < 1024,
          let hello = values["hello"] as? [String], hello.count == 2,
          let legend = values["legend"] as? String,
          let url = values["joy"] as? String, url.hasPrefix(prefix),
          let joy = Data(base64Encoded: String(url.dropFirst(prefix.count))),
          joy.starts(with: [137, 80, 78, 71, 13, 10, 26, 10])
        else { return }
        let keepBuddyOnly = (UserDefaults.standard.object(forKey: SavedBuddy.modeKey) as? Bool == true)
          && (UserDefaults.standard.object(forKey: SavedBuddy.visibleKey) as? Bool != false)
        UserDefaults.standard.set(encoded, forKey: SavedBuddy.key)
        UserDefaults.standard.set(joy, forKey: SavedBuddy.joyKey)
        UserDefaults.standard.set(hello, forKey: SavedBuddy.helloKey)
        UserDefaults.standard.set(legend, forKey: SavedBuddy.legendKey)
        UserDefaults.standard.set(png, forKey: SavedBuddy.imageKey)
        UserDefaults.standard.set(true, forKey: SavedBuddy.visibleKey)
        UserDefaults.standard.set(keepBuddyOnly, forKey: SavedBuddy.modeKey)
        MedalActions.outfit(gear, day: RankDay.key())
        NotificationCenter.default.post(name: SavedBuddy.didSaveNotification, object: nil)
        owner.savedOutfit()
        return
      case "save":
        guard let web = message.webView, let parent = web.window, parent.attachedSheet == nil else { return }
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.png]
        panel.nameFieldStringValue = "KeyMouseRank.png"
        panel.beginSheetModal(for: parent) { [weak self, weak web] response in
          guard response == .OK, let url = panel.url, self?.owner.valid() == true else { return }
          let result = CardImage.save(png, to: url)
          web?.callAsyncJavaScript("window.editor.feedback(text)", arguments: ["text": result],
            in: nil, in: .page, completionHandler: nil)
        }
        return
      case "copy": notice = CardImage.copy(png)
      default: return
      }
      if let notice {
        message.webView?.callAsyncJavaScript(
          "window.editor.feedback(text)", arguments: ["text": notice],
          in: nil, in: .page, completionHandler: nil)
      }
    }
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
