import AppKit
import Combine
import Darwin
import ServiceManagement
import SwiftUI
import UniformTypeIdentifiers

private let revealTodayNotification = Notification.Name("com.opc.keymouserank.revealToday")

@main
enum KeyMouseRank {
    @MainActor
    static func main() {
        let app = NSApplication.shared
        app.setActivationPolicy(.accessory)
        if ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil {
            app.run()
            return
        }
        do {
            guard let lock = try acquireInstanceLock() else {
                DistributedNotificationCenter.default().postNotificationName(
                    revealTodayNotification, object: nil, userInfo: nil, deliverImmediately: true
                )
                return
            }
            defer { Darwin.close(lock) }
            let controller = AppController()
            app.delegate = controller
            withExtendedLifetime(controller) { app.run() }
        } catch {
            let alert = NSAlert()
            alert.messageText = "无法启动键鼠趣味榜"
            alert.informativeText = "无法访问本机统计目录。请检查目录权限后重新打开。"
            app.activate(ignoringOtherApps: true)
            alert.runModal()
        }
    }

    private static func acquireInstanceLock() throws -> Int32? {
        let folder = URL.applicationSupportDirectory.appending(path: "KeyMouseRank", directoryHint: .isDirectory)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true,
                                                attributes: [.posixPermissions: 0o700])
        let lock = Darwin.open(folder.appending(path: "instance.lock").path, O_WRONLY | O_CREAT | O_CLOEXEC | O_NOFOLLOW, 0o600)
        guard lock >= 0 else { throw POSIXError(POSIXErrorCode(rawValue: errno) ?? .EIO) }
        if flock(lock, LOCK_EX | LOCK_NB) == 0 { return lock }
        let failure = errno
        Darwin.close(lock)
        if failure == EWOULDBLOCK { return nil }
        throw POSIXError(POSIXErrorCode(rawValue: failure) ?? .EIO)
    }
}

enum MainTab: String, CaseIterable, Identifiable {
    case today = "今日概览"
    case rhythm = "使用节奏"
    case history = "历史趋势"
    case report = "个人报告"
    case atlas = "图鉴成就"
    case journey = "成长与收藏"
    case companions = "桌面伙伴"
    case friends = "好友榜"
    case settings = "设置"

    var id: Self { self }

    var localizedTitle: String {
        switch self {
        case .today: return L10n.t("今日概览", "Today")
        case .rhythm: return L10n.t("使用节奏", "Rhythm")
        case .history: return L10n.t("历史趋势", "History")
        case .report: return L10n.t("个人报告", "Reports")
        case .atlas: return L10n.t("图鉴成就", "Atlas")
        case .journey: return L10n.t("成长与收藏", "Growth & medals")
        case .companions: return L10n.t("桌面伙伴", "Companions")
        case .friends: return L10n.t("好友榜", "Friends")
        case .settings: return L10n.t("设置", "Settings")
        }
    }

    var symbol: String {
        switch self {
        case .today: return "keyboard"
        case .rhythm: return "waveform"
        case .history: return "calendar"
        case .report: return "chart.bar.doc.horizontal"
        case .atlas: return "trophy"
        case .journey: return "medal"
        case .companions: return "pawprint"
        case .friends: return "person.2"
        case .settings: return "gearshape"
        }
    }
}

enum MenuBarDisplayMode: String, CaseIterable, Identifiable {
    case iconOnly = "仅图标"
    case presses = "图标 + 今日按键"
    case meters = "图标 + 光标米数"

    var id: Self { self }
}

@MainActor
final class MainWorkspaceModel: ObservableObject {
    // The retained NSWindow must not keep a dashboard subscribed to live inputs.
    @Published var windowClosed = false
    @Published var selectedTab: MainTab = .today {
        didSet {
            insight = nil; privacy = nil; privacyFocus = nil; returnControl = nil
            sourceTab = nil; parentTool = nil; returningInsight = nil
            historySession = HistorySession()
        }
    }
    var historySession = HistorySession()

    func openJournalCollection(_ tab: MainTab) {
        let session = historySession
        selectedTab = tab
        historySession = session
        sourceTab = .history
    }
    @Published var insight: InsightTab?
    @Published var privacy: PrivacyRoute? {
        didSet { visibleTool = privacy?.page; toolModal = false; toolBack = nil }
    }
    @Published var visibleTool: String?
    @Published var toolModal = false
    @Published var toolBack: (() -> Void)?
    @Published var sourceTab: MainTab?
    var parentTool: (PrivacyRoute, String?)?
    var returningInsight: Any?
    func fromToday(_ destination: MainTab) {
        selectedTab = destination
        sourceTab = .today
    }
    var section: String {
        if let page = privacy?.page {
            if ["center","access","sharing","local"].contains(page) { return "center" }
            if page == "tasks" { return "tasks" }
            return "insights"
        }
        switch selectedTab {
        case .today: return "today"
        case .rhythm, .history, .report: return "insights"
        case .companions, .atlas, .journey: return "collection"
        case .friends: return "friends"
        case .settings: return "settings"
        }
    }
    var sectionTitle: String {
        switch section {
        case "insights": return L10n.t("统计洞察","Insights")
        case "collection": return L10n.t("伙伴与收藏","Collection")
        case "tasks", "center": return toolTitle
        default: return selectedTab.localizedTitle
        }
    }
    var canGoBack: Bool {
        toolBack != nil || insight != nil || (privacy != nil ? returnControl != nil || privacy?.page == "weekly" : sourceTab != nil)
    }
    func goBack() {
        if let toolBack { toolBack() }
        else if insight != nil { insight = nil }
        else if let (parent, source) = parentTool {
            parentTool = nil
            returnControl = source
            privacy = parent
        }
        else if privacy?.page == "weekly" && returnControl == nil { selectedTab = .report }
        else if privacy != nil { privacy = nil }
        else if let sourceTab {
            let session = historySession
            selectedTab = sourceTab
            if sourceTab == .history { historySession = session }
        }
    }
    var toolTitle: String {
        switch visibleTool {
        case "tasks": return L10n.t("键鼠秒表","Stopwatch")
        case "receipt": return L10n.t("任务结算单","Task receipt")
        case "apps": return L10n.t("应用统计","App statistics")
        case "reverse": return L10n.t("操作分布","Distribution")
        case "detail": return L10n.t("应用详情","App details")
        case "board": return L10n.t("键帽风云榜","Key charts")
        case "keyWeek": return L10n.t("键帽详情","Key details")
        case "distribution": return L10n.t("按键的应用分布","Key by app")
        case "weekly": return L10n.t("个人周报","Weekly report")
        case "changes": return L10n.t("应用变化分析","App changes")
        case "changeDay": return L10n.t("变化详情","Change details")
        case "compare": return L10n.t("对比与趋势","Compare & trends")
        default: return L10n.t("隐私中心","Privacy center")
        }
    }
    var privacyFocus: String?
    var returnControl: String?
    @Published var homeID = UUID()
    var insightDays = 30
}

@MainActor
final class AppController: NSObject, NSApplicationDelegate, ObservableObject {
    enum Screen: String {
        case welcome = "键鼠趣味榜"
        case today = "今日概览"
        case example = "今日概览 · 示例"
        case rhythm = "使用节奏"
        case history = "历史趋势"
        case report = "个人报告"
        case atlas = "图鉴成就"
        case friends = "好友榜"
        case settings = "设置"
        case share = "分享预览"
    }

    let activity: ActivityStore
    override init() {
        activity = ActivityStore()
        super.init()
    }
    init(activity: ActivityStore) {
        self.activity = activity
        super.init()
    }
    lazy var floating = FloatingPanel(activity)
    lazy var crusher = WorryCrusher(
        focused: { [weak self] in self?.activity.gameFocusChanged($0) },
        response: { [weak self] in self?.floating.gameCue($0) }
    )
    lazy var friends = FriendsStore(activity: activity)
    let workspace = MainWorkspaceModel()
    let theme = ThemeStore()
    let language = LanguageStore()
    @Published var menuBarDisplayMode = MenuBarDisplayMode(
        rawValue: UserDefaults.standard.string(forKey: "menuBarDisplayMode") ?? ""
    ) ?? .iconOnly {
        didSet { UserDefaults.standard.set(menuBarDisplayMode.rawValue, forKey: "menuBarDisplayMode") }
    }
    private(set) var mainWindow: NSWindow?
    private var auxiliaryWindows: [Screen: NSWindow] = [:]
    private var statusItem: NSStatusItem?
    private struct StatusAppearance: Equatable {
        let symbol: String, tooltip: String, title: String
        let disabled: Bool
    }
    private var lastAppearance: StatusAppearance?
    private var shortcutMonitor: Any?
    private var externalShortcutMonitor: Any?
    private let popover = NSPopover()
    private var popoverContent: NSHostingController<MenuBarPopoverView>?
    private var statusCancellables: Set<AnyCancellable> = []

    func applicationDidFinishLaunching(_ notification: Notification) {
        _ = friends
        if let extended = activity.privacy.state.wipePending, !activity.privacy.failed {
            Task {
                _ = try? await activity.privacyRequest(["action":"wipe","confirmed":true,"extended":extended,
                                                       "revision":activity.privacy.revision], friends:friends)
            }
        }
        _ = floating
        activity.onHideShortcut = { [weak self] in self?.emergencyHide() }
        activity.onSessionUnavailable = { [weak self] in self?.dismissSensitiveContent() }
        shortcutMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            if self?.isHideShortcut(event) == true { self?.emergencyHide(); return nil }
            return event
        }
        externalShortcutMonitor = NSEvent.addGlobalMonitorForEvents(matching: .keyDown) { [weak self] event in
            if self?.isHideShortcut(event) == true { self?.emergencyHide() }
        }
        activity.$presentation.combineLatest(activity.$sessionHidden)
            .receive(on: RunLoop.main).sink { [weak self] _ in self?.updateStatusItem() }.store(in:&statusCancellables)
        let status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        status.button?.action = #selector(handleStatusItemClick)
        status.button?.target = self
        status.button?.sendAction(on: [.leftMouseUp, .rightMouseUp])
        statusItem = status
        popover.behavior = .transient
        Publishers.CombineLatest4(
            activity.$status, activity.$current, activity.$estimatedMetersPerPoint, $menuBarDisplayMode
        )
        .receive(on: RunLoop.main)
        .sink { [weak self] _ in self?.updateStatusItem() }
        .store(in: &statusCancellables)
        activity.$permissionWarning
            .receive(on: RunLoop.main)
            .sink { [weak self] _ in self?.updateStatusItem() }
            .store(in: &statusCancellables)
        updateStatusItem()
        DistributedNotificationCenter.default().addObserver(self, selector: #selector(revealMainWindow),
                                                            name: revealTodayNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleOpenCompanions),
                                               name: SavedBuddy.openCompanionsNotification, object: nil)
        if friends.incomingInvitation == nil,
           !activity.onboardingFinished || CommandLine.arguments.contains("--show-today") {
            revealMainWindow()
        }
    }

    private func updateStatusItem() {
        guard let statusItem, let button = statusItem.button else { return }
        let symbolName: String
        let disabledAppearance: Bool
        if activity.permissionWarning != nil {
            symbolName = "exclamationmark.triangle"
            disabledAppearance = false
        } else {
            switch activity.status {
            case .active:
                symbolName = "keyboard"
                disabledAppearance = false
            case .paused:
                symbolName = "keyboard"
                disabledAppearance = true
            case .unauthorized, .unavailable:
                symbolName = "exclamationmark.triangle"
                disabledAppearance = false
            }
        }
        let covered = activity.presentation || activity.sessionHidden
        let tooltip: String
        if covered {
            tooltip = L10n.t("隐私保护", "Privacy protection")
        } else if activity.permissionWarning != nil {
            tooltip = L10n.t(
                "键鼠趣味榜 · 输入监控权限可能已失效（请重启应用）",
                "KeyMouseRank · Input Monitoring may be stale (relaunch required)"
            )
        } else {
            tooltip = "键鼠趣味榜 · \(activity.status.rawValue)"
        }
        let title: String
        switch covered ? .iconOnly : menuBarDisplayMode {
        case .iconOnly: title = ""
        case .presses: title = " " + Self.formatCompactPresses(activity.current.presses)
        case .meters:
            let meters = activity.current.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
            title = " " + Self.formatCompactMeters(meters)
        }
        let next = StatusAppearance(symbol: symbolName, tooltip: tooltip, title: title, disabled: disabledAppearance)
        guard next != lastAppearance else { return }
        if lastAppearance?.symbol != symbolName {
            let image = NSImage(systemSymbolName: symbolName, accessibilityDescription: "键鼠趣味榜")
            image?.isTemplate = true
            button.image = image
        }
        button.appearsDisabled = disabledAppearance
        button.toolTip = tooltip
        statusItem.length = title.isEmpty ? NSStatusItem.squareLength : NSStatusItem.variableLength
        if !title.isEmpty { button.imagePosition = .imageLeading }
        button.title = title
        lastAppearance = next
    }

    private static func formatCompactPresses(_ count: Int) -> String {
        if count < 100_000 { return count.formatted() }
        return "\((Double(count) / 1_000).formatted(.number.precision(.fractionLength(0...1))))k"
    }

    private static func formatCompactMeters(_ meters: Double) -> String {
        if meters < 1_000 {
            return "\(meters.formatted(.number.precision(.fractionLength(0...1))))m"
        }
        return "\((meters / 1_000).formatted(.number.precision(.fractionLength(0...2))))km"
    }

    @objc private func handleStatusItemClick() {
        if NSApp.currentEvent?.type == .rightMouseUp {
            showStatusMenu()
        } else {
            togglePopover()
        }
    }

    private func showStatusMenu() {
        guard let statusItem, let button = statusItem.button else { return }
        popover.performClose(nil)
        let menu = NSMenu()
        menu.autoenablesItems = false
        if !activity.presentation && !activity.sessionHidden {
            let hide = menu.addItem(withTitle: L10n.t("紧急隐藏","Hide now"), action: #selector(emergencyHide), keyEquivalent: "")
            hide.target = self
            let center = menu.addItem(withTitle: L10n.t("隐私中心","Privacy center"), action: #selector(privacyFromMenu), keyEquivalent: "")
            center.target = self
            menu.addItem(stopwatchMenu())
            menu.addItem(withTitle:L10n.t("个人周报","Weekly report"), action:#selector(weekFromMenu), keyEquivalent:"").target = self
        }
        if activity.presentation || activity.sessionHidden {
            let show = menu.addItem(withTitle: L10n.t("查看保护状态", "Show protection"), action: #selector(openTodayFromMenu), keyEquivalent: "")
            show.target = self
            let quit = menu.addItem(withTitle: L10n.t("退出","Quit"), action: #selector(quitAppFromMenu), keyEquivalent: "")
            quit.target = self
            menu.popUp(positioning: nil, at: NSPoint(x:0,y:button.bounds.height), in:button)
            return
        }
        let toggleTitle: String = switch activity.status {
        case .active: L10n.t("暂停全部","Pause all")
        case .unavailable: L10n.t("重试监听","Retry input monitoring")
        case .paused: L10n.t("恢复全局统计","Resume global counting")
        case .unauthorized: L10n.t("开启统计","Enable counting")
        }
        let toggleItem = NSMenuItem(title: toggleTitle, action: #selector(toggleTrackingFromMenu), keyEquivalent: "")
        toggleItem.target = self
        if activity.status == .active {
            toggleItem.submenu = pauseMenu()
        }
        menu.addItem(toggleItem)
        menu.addItem(.separator())

        let openItem = NSMenuItem(title: L10n.t("打开主窗口", "Open Window"), action: #selector(openTodayFromMenu), keyEquivalent: "")
        openItem.target = self
        menu.addItem(openItem)
        menu.addItem(crusher.menuItem())

        let shareItem = NSMenuItem(title: L10n.t("分享今日…", "Share Today…"), action: #selector(openShareFromMenu), keyEquivalent: "")
        shareItem.target = self
        shareItem.isEnabled = activity.canShareToday
        menu.addItem(shareItem)
        menu.addItem(.separator())
        let toggle =
            floating.options.enabled ? L10n.t("关闭悬浮窗", "Hide floating window") : L10n.t("显示悬浮窗", "Show floating window")
        menu.addItem(withTitle: toggle, action: #selector(toggleFloating), keyEquivalent: "").target = self
        menu.addItem(withTitle: L10n.t("取消穿透", "Restore clicks"), action: #selector(restoreClicks), keyEquivalent: "")
            .target = self
        menu.addItem(
            withTitle: L10n.t("重置悬浮窗位置", "Reset floating position"), action: #selector(resetFloating), keyEquivalent: ""
        ).target = self

        menu.addItem(.separator())
        let quitItem = NSMenuItem(title: L10n.t("退出键鼠趣味榜", "Quit KeyMouseRank"), action: #selector(quitAppFromMenu), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        statusItem.menu = menu
        button.performClick(nil)
        statusItem.menu = nil
    }

    @objc private func toggleFloating() { floating.options.enabled.toggle() }
    @objc private func restoreClicks() { floating.clickThrough = false }
    @objc private func resetFloating() { floating.reset() }
    @objc func toggleTrackingFromMenu() {
        if activity.privacy.blocked { openPrivacy() }
        else { activity.toggleTracking() }
    }
    @objc private func openTodayFromMenu() { open(.today) }
    @objc private func openShareFromMenu() { open(.share) }
    @objc private func quitAppFromMenu() { NSApp.terminate(nil) }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if !hasVisibleWindows || popover.isShown { revealMainWindow() }
        return false
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        if urls.contains(where: friends.acceptInvitation) { open(.friends) }
    }

    @objc private func revealMainWindow() {
        open(activity.onboardingFinished ? .today : .welcome)
    }

    func completeOnboarding(requestPermission: Bool) {
        activity.finishOnboarding()
        close(.welcome)
        close(.example)
        open(.today)
        if requestPermission { activity.requestPermission() }
    }

    func applicationWillTerminate(_ notification: Notification) { activity.shutdown(clean: friends.canFinishPrivately) }

    func openPrivacy(_ page: String = "center", id: String? = nil, metric: String? = nil, source: String? = nil, homeFocus: String? = nil, completionDay: String? = nil, journalDay: String? = nil) {
        guard !activity.presentation && !activity.sessionHidden else { return }
        popover.performClose(nil)
        if workspace.insight != nil { workspace.insight = nil }
        if let origin = workspace.privacy, source == "app-access" || source == "app-local" {
            workspace.parentTool = (origin,workspace.returnControl)
        } else {
            workspace.parentTool = nil
            workspace.returningInsight = nil
        }
        if page != "detail" { activity.privacy.discardSurface() }
        workspace.returnControl = source
        workspace.privacyFocus = homeFocus
        workspace.privacy = PrivacyRoute(page: page, id: id, metric: metric, completionDay:completionDay,
                                         journalDay:journalDay, navigationID:UUID())
        showMainWindow()
    }
    private func stopwatchMenu() -> NSMenuItem {
        let parent = NSMenuItem(title:L10n.t("键鼠秒表","Stopwatch"),action:nil,keyEquivalent:"")
        let menu=NSMenu()
        menu.autoenablesItems=false
        parent.submenu=menu
        let p=activity.privacy, revision=p.revision
        func action(_ title:String, _ op:String, _ kind:Int? = nil) {
            let button=menu.addItem(withTitle:title,action:#selector(stopwatchAction(_:)),keyEquivalent:"")
            button.target=self
            var command:[String:Any]=["page":"tasks","action":"task","op":op,"confirmed":true,
                                      "revision":revision,"timerOnly":true]
            command["id"]=p.state.taskDraft?.id
            command["kind"]=kind
            button.representedObject=command
        }
        if !p.permitted || !activity.canControlTask {
            menu.addItem(withTitle:L10n.t("已暂停或监听不可用","Paused or unavailable"),action:nil,keyEquivalent:"").isEnabled=false
        } else if p.state.taskDraft == nil {
            parent.title=L10n.t("开始任务…","Start task…")
            let kinds=[("专注","Focus"),("编程","Coding"),("写作","Writing"),("设计","Design"),
                       ("学习","Study"),("会议","Meeting"),("游戏","Gaming"),("其他","Other")]
            for (index,pair) in kinds.enumerated() { action(L10n.t(pair.0,pair.1),"start",index) }
        } else {
            if p.timingTask { action(L10n.t("暂停计时","Pause timer"),"pause") }
            else { action(L10n.t("继续计时","Resume timer"),"resume") }
            action(L10n.t("结束并结算","Finish task"),"finish")
        }
        menu.addItem(.separator())
        menu.addItem(withTitle:L10n.t("打开键鼠秒表","Open stopwatch"),action:#selector(openStopwatch),keyEquivalent:"").target=self
        return parent
    }
    @objc private func openStopwatch() { openPrivacy("tasks") }
    @objc private func stopwatchAction(_ sender:NSMenuItem) {
        guard let request=sender.representedObject as? [String:Any] else {return}
        Task { @MainActor in
            do {
                _ = try await activity.privacyRequest(request,friends:friends)
                if request["op"] as? String == "finish" { openPrivacy("tasks",id:request["id"] as? String) }
            } catch { openStopwatch() }
        }
    }
    @objc private func weekFromMenu() { openPrivacy("weekly") }
    @objc private func privacyFromMenu() { openPrivacy() }
    private func isHideShortcut(_ event: NSEvent) -> Bool {
        activity.privacy.state.hotkey && event.keyCode == 4 &&
            event.modifierFlags.intersection([.control,.command,.shift,.option]) == [.shift,.option]
    }
    @objc func emergencyHide() {
        guard !activity.presentation, !activity.sessionHidden else { return }
        dismissSensitiveContent()
        activity.presentPrivately(true)
        updateStatusItem()
        if !activity.sessionHidden { showMainWindow() }
    }
    private func dismissSensitiveContent() {
        popover.performClose(nil)
        popoverContent = nil
        popover.contentViewController = nil
        if NSApp.modalWindow != nil { NSApp.abortModal() }
        for window in NSApp.windows where window != mainWindow && window != statusItem?.button?.window && window.isVisible {
            window.orderOut(nil)
        }
        if let mainWindow, let sheet = mainWindow.attachedSheet { mainWindow.endSheet(sheet, returnCode: .cancel) }
        ShareWindow.closeWeekly()
        ShareWindow.closeEditor()
        workspace.selectedTab = .today
        workspace.toolBack = nil
        workspace.homeID = UUID()
    }
    func choosePause() {
        if activity.status == .unauthorized || activity.status == .unavailable || activity.privacy.blocked {
            openPrivacy()
            return
        }
        if activity.privacy.state.paused || !UserDefaults.standard.bool(forKey: "collectActivity") {
            activity.pauseFor(nil)
            return
        }
        let menu = pauseMenu()
        let point = mainWindow.map { NSPoint(x: $0.frame.midX, y: $0.frame.maxY - 100) } ?? NSEvent.mouseLocation
        menu.popUp(positioning: nil, at: point, in: nil)
    }
    private func pauseMenu() -> NSMenu {
        let menu = NSMenu()
        for (title, mins) in [(L10n.t("暂停 5 分钟","5 minutes"),5), (L10n.t("暂停 15 分钟","15 minutes"),15),
                              (L10n.t("暂停 1 小时","1 hour"),60), (L10n.t("至北京时间明天零点","Until midnight in Beijing"),-1),
                              (L10n.t("直到手动恢复","Until I resume"),0)] {
            let item = menu.addItem(withTitle: title, action: #selector(selectPause(_:)), keyEquivalent: "")
            item.target = self; item.tag = mins
        }
        return menu
    }
    @objc private func selectPause(_ item: NSMenuItem) {
        guard activity.status == .active, !activity.presentation, !activity.sessionHidden else { return }
        activity.pauseFor(item.tag)
    }

    @objc private func togglePopover() {
        if activity.presentation || activity.sessionHidden { showMainWindow(); return }
        guard let button = statusItem?.button else { return }
        if popover.isShown {
            popover.performClose(nil)
        } else {
            let view = MenuBarPopoverView(activity: activity, theme: theme, controller: self)
            if let popoverContent {
                popoverContent.rootView = view
            } else {
                let content = NSHostingController(rootView: view)
                popoverContent = content
                popover.contentViewController = content
            }
            popover.contentSize = NSSize(width: MenuBarPopoverView.width, height: 404)
            popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
            popover.contentViewController?.view.window?.makeKey()
        }
    }

    func open(_ screen: Screen) {
        if activity.presentation || activity.sessionHidden { showMainWindow(); return }
        popover.performClose(nil)
        switch screen {
        case .welcome, .example:
            let window = auxiliaryWindows[screen] ?? makeAuxiliaryWindow(screen)
            auxiliaryWindows[screen] = window
            NSApp.activate(ignoringOtherApps: true)
            window.makeKeyAndOrderFront(nil)
        case .share:
            ShareWindow.present(ShareView(activity: activity, theme: theme.current, friends: friends))
        case .today: showMainWindow(tab: .today)
        case .rhythm: showMainWindow(tab: .rhythm)
        case .history: showMainWindow(tab: .history)
        case .report: showMainWindow(tab: .report)
        case .atlas: showMainWindow(tab: .atlas)
        case .friends: showMainWindow(tab: .friends)
        case .settings: showMainWindow(tab: .settings)
        }
    }

    func openGame() {
        guard !activity.presentation && !activity.sessionHidden else { return }
        popover.performClose(nil)
        crusher.open()
    }

    func openCompanions() { showMainWindow(tab: .companions) }
    func openRotation(request: BuddyRotation.Route? = nil) {
        guard activity.rotation.usable, mainWindow?.attachedSheet == nil else { return }
        activity.rotation.route = request ?? BuddyRotation.Route(stamp:activity.rotation.stamp,pin:nil)
        if workspace.selectedTab != .companions || workspace.privacy != nil { showMainWindow(tab:.companions) }
        else { showMainWindow() }
    }
    @objc private func handleOpenCompanions() { openCompanions() }

    func close(_ screen: Screen) {
        guard let window = auxiliaryWindows.removeValue(forKey: screen) else { return }
        window.close()
    }

    private func showMainWindow(tab: MainTab? = nil) {
        if let tab { workspace.selectedTab = tab }
        let reopening = workspace.windowClosed
        if reopening { workspace.windowClosed = false }
        let window = mainWindow ?? makeMainWindow()
        mainWindow = window
        if reopening {
            window.contentView?.layoutSubtreeIfNeeded()
            window.recalculateKeyViewLoop()
        }
        if window.isKeyWindow && window.isVisible && !window.isMiniaturized { return }
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    private func makeMainWindow() -> NSWindow {
        let root = MainWorkspaceView(activity: activity, friends: friends, workspace: workspace,
                                     theme: theme, language: language, controller: self)
        let host = NSHostingController(rootView: root)
        // The user owns the window size. Changing a tab must not resize it to its ideal content width.
        host.sizingOptions = []
        let window = NSWindow(contentViewController: host)
        window.title = L10n.t("键鼠趣味榜", "KeyMouseRank")
        window.styleMask = [.titled, .closable, .miniaturizable, .resizable]
        window.contentMinSize = NSSize(width: 880, height: 600)
        let screen = statusItem?.button?.window?.screen ?? NSScreen.main
        window.setContentSize(Self.defaultContentSize(on: screen))
        NotificationCenter.default.publisher(for: NSWindow.willCloseNotification, object: window)
            .sink { [weak self] _ in
                self?.workspace.windowClosed = true
                self?.activity.privacy.discardDrafts()
                self?.workspace.selectedTab = .today
                self?.workspace.homeID = UUID()
            }.store(in: &statusCancellables)
        window.isReleasedWhenClosed = false
        window.center()
        return window
    }

    static func defaultContentSize(on screen: NSScreen?) -> NSSize {
        let visible = screen?.visibleFrame.size ?? NSSize(width: 1140, height: 802)
        return NSSize(width: min(1100, max(880, visible.width - 40)),
                      height: min(730, max(600, visible.height - 72)))
    }

    private func makeAuxiliaryWindow(_ screen: Screen) -> NSWindow {
        let content: AnyView
        switch screen {
        case .welcome:
            content = AnyView(
                WelcomeView(controller: self)
                    .tint(theme.current.primary)
                    .preferredColorScheme(theme.appearance.colorScheme)
            )
        case .example:
            let size = AuxiliaryWindowLayout.contentSize(parent: mainWindow, screen: mainWindow?.screen ?? NSScreen.main)
            content = AnyView(
                ZStack {
                    ThemeAmbientBackground(theme: theme.current)
                    TodayDashboardView(activity: activity, theme: theme, controller: self, example: true)
                }
                .tint(theme.current.primary)
                .preferredColorScheme(theme.appearance.colorScheme)
                .frame(width: size.width, height: size.height)
            )
        default:
            content = AnyView(EmptyView())
        }
        let window = NSWindow(contentViewController: NSHostingController(rootView: content))
        window.title = screen.rawValue
        window.styleMask = [.titled, .closable, .miniaturizable]
        window.isReleasedWhenClosed = false
        AuxiliaryWindowLayout.position(window, relativeTo: mainWindow)
        return window
    }
}

extension Color {
    static let rankBlue = Color(red: 0.15, green: 0.37, blue: 0.88)
}

// MARK: - Compact Menu Bar Popover

struct MenuBarPopoverView: View {
    static let width: CGFloat = 320

    @ObservedObject var activity: ActivityStore
    @ObservedObject var theme: ThemeStore
    let controller: AppController

    var body: some View {
        let stats = activity.current
        let fun = FunMetrics(activity: stats, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        let statusColor: Color = switch activity.status {
        case .active: .green
        case .unavailable: .red
        case .paused, .unauthorized: .orange
        }

        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("今日速览").font(.headline)
                    Button(L10n.t("紧急隐藏","Hide now")) { controller.emergencyHide() }.buttonStyle(.link)
                    Text(RankDay.label(activity.today)).font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                HStack(spacing: 5) {
                    Circle().fill(statusColor).frame(width: 6, height: 6).accessibilityHidden(true)
                    Text(activity.nativeStatus).font(.caption.weight(.semibold))
                }
                .padding(.horizontal, 9).padding(.vertical, 4)
                .background(statusColor.opacity(0.14), in: Capsule())
            }

            if let warning = activity.permissionWarning {
                Text(warning)
                    .font(.caption)
                    .foregroundStyle(.orange)
                    .padding(8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 8))
            }

            HStack(spacing: 8) {
                ActivityMetricCard(value: stats.presses.formatted(), title: "按键次数",
                                   symbol: "keyboard", accent: theme.current.primary)
                ActivityMetricCard(value: CursorDistance.formatted(meters: stats.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint)),
                                   title: "光标移动", symbol: "cursorarrow", accent: theme.current.secondary)
            }

            MouseClickCountsRow(counts: stats.mouseClicks)
                .padding(.horizontal, 10).padding(.vertical, 5)
                .background(Color.primary.opacity(0.06), in: RoundedRectangle(cornerRadius: 8))

            if activity.goals.dailyPressGoal > 0 {
                let capReached = activity.handCareCapReachedToday
                let goal = activity.goals.dailyPressGoal
                let ratio = min(1.0, Double(stats.presses) / Double(max(1, goal)))
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(capReached
                             ? L10n.t("已达护手上限，建议休息", "Hand-care cap reached")
                             : L10n.t("今日轻目标", "Daily Goal"))
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(capReached ? .orange : .secondary)
                        Spacer()
                        Text("\(stats.presses.formatted()) / \(goal.formatted())")
                            .font(.caption2.monospacedDigit())
                            .foregroundStyle(.secondary)
                    }
                    ProgressView(value: ratio)
                        .tint(capReached ? .orange : theme.current.primary)
                        .controlSize(.small)
                }
            }

            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("常用按键 Top 3").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    Spacer()
                    if let horse = fun.darkHorseKey {
                        Text("黑马：\(horse.name)").font(.caption2).foregroundStyle(.secondary)
                    }
                }
                if stats.topKeys.isEmpty {
                    Text("暂无按键数据").font(.caption).foregroundStyle(.secondary)
                } else {
                    KeyFrequencyRows(keys: Array(stats.topKeys.prefix(3)), accentColor: theme.current.primary)
                }
            }

            HStack(spacing: 8) {
                Button { controller.open(.today) } label: {
                    Label("打开主窗口", systemImage: "macwindow")
                        .font(.callout.weight(.semibold))
                        .frame(maxWidth: .infinity, minHeight: 32)
                }
                .buttonStyle(TodayButtonStyle(prominent: true, accent: theme.current.primary))

                Button { controller.open(.share) } label: {
                    Label("分享卡", systemImage: "square.and.arrow.up")
                        .font(.callout.weight(.medium))
                        .frame(minHeight: 32)
                        .padding(.horizontal, 10)
                }
                .buttonStyle(TodayButtonStyle(accent: theme.current.primary))
                .disabled(!activity.canShareToday)
            }

            HStack(spacing: 6) {
                quickTab("好友榜", symbol: "person.2", screen: .friends)
                quickTab("历史", symbol: "calendar", screen: .history)
                quickTab("报告", symbol: "chart.bar.doc.horizontal", screen: .report)
                quickTab("设置", symbol: "gearshape", screen: .settings)
            }

            Divider()

            HStack {
                Button { controller.toggleTrackingFromMenu() } label: {
                    Label(trackingAction, systemImage: trackingIcon)
                }
                .buttonStyle(.plain)
                .font(.caption)
                Spacer()
                Button { controller.openGame() } label: {
                    Label(L10n.t("摸鱼一下", "Take a break"), systemImage: "gamecontroller")
                }
                .buttonStyle(.plain)
                .font(.caption)
                .help(L10n.t("烦恼粉碎机", "Worry Crusher"))
                Spacer()
                Button { NSApp.terminate(nil) } label: {
                    Label("退出", systemImage: "power")
                }
                .buttonStyle(.plain)
                .font(.caption)
                .foregroundStyle(.secondary)
            }
        }
        .padding(14)
        .frame(width: Self.width)
        .tint(theme.current.primary)
        .preferredColorScheme(theme.appearance.colorScheme)
    }

    private func quickTab(_ title: String, symbol: String, screen: AppController.Screen) -> some View {
        Button { controller.open(screen) } label: {
            VStack(spacing: 3) {
                Image(systemName: symbol).font(.caption)
                Text(title).font(.caption2)
            }
            .frame(maxWidth: .infinity, minHeight: 34)
        }
        .buttonStyle(TodayButtonStyle(accent: theme.current.primary))
    }

    private var trackingAction: String {
        switch activity.status {
        case .active: return "暂停统计"
        case .unavailable: return "重试监听"
        case .paused: return "恢复统计"
        case .unauthorized: return "开启统计"
        }
    }

    private var trackingIcon: String {
        switch activity.status {
        case .active: return "pause"
        case .unavailable: return "arrow.clockwise"
        case .paused, .unauthorized: return "play"
        }
    }
}

// MARK: - Single Desktop Main Window (NavigationSplitView)

struct MainWorkspaceView: View {
    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    @ObservedObject var workspace: MainWorkspaceModel
    @State private var reportPeriod = PersonalReportView.Period.week
    @State private var reportOffset = 0
    @ObservedObject var theme: ThemeStore
    @ObservedObject var language: LanguageStore
    let controller: AppController

    var body: some View {
        if activity.presentation || activity.sessionHidden {
            PrivacyCurtain(activity: activity, friends: friends)
        } else if !workspace.windowClosed {
            workspaceContent
        }
    }

    private var workspaceContent: some View {
        NavigationSplitView {
            sidebar.disabled(workspace.toolModal)
        } detail: {
            VStack(spacing: 0) {
                topBar
                Divider()
                if workspace.insight == nil {
                    segmentBar
                    if workspace.section == "today" {
                        NativeSafetyBar(activity: activity, friends: friends, controller: controller)
                            .padding(.horizontal, 18).padding(.top, 10)
                    }
                }
                ZStack(alignment: .topLeading) {
                    ThemeAmbientBackground(theme: theme.current)
                    detailContent
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                }
            }
        }
        .onChange(of: workspace.selectedTab) { _ in activity.privacy.discardSurface() }
        .onChange(of:workspace.privacy) { value in
            if value == nil { activity.privacy.discardSurface() }
        }
        .onChange(of:activity.privacy.blocked) { blocked in
            if blocked && workspace.historySession.journal { workspace.selectedTab = .today }
        }
        .navigationSplitViewStyle(.balanced)
        .tint(theme.current.primary)
        .preferredColorScheme(theme.appearance.colorScheme)
    }

    private var sidebar: some View {
        let distance = activity.current.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        return VStack(spacing: 0) {
            ScrollView {
                VStack(alignment: .leading, spacing: 5) {
                    sectionLabel(language.t("工作与数据","Work & Data"))
                    entry("today",MainTab.today.localizedTitle,"keyboard") { workspace.selectedTab = .today }
                    entry("insights",language.t("统计洞察","Insights"),"chart.xyaxis.line") { workspace.selectedTab = .rhythm }
                    entry("tasks",language.t("键鼠秒表","Stopwatch"),"stopwatch") { controller.openPrivacy("tasks") }
                    sectionLabel(language.t("趣味与社交","Fun & Social"))
                    entry("collection",language.t("伙伴与收藏","Companions & Collection"),"pawprint") { workspace.selectedTab = .companions }
                    entry("friends",MainTab.friends.localizedTitle,"person.2") { workspace.selectedTab = .friends }
                    sectionLabel(language.t("隐私与系统","Privacy & System"))
                    entry("center",language.t("隐私中心","Privacy Center"),"checkmark.shield") { controller.openPrivacy() }
                        .overlay(alignment: .trailing) {
                            if R3Risk(activity: activity, friends: friends).attention {
                                Circle().fill(.orange).frame(width: 8,height: 8).padding(.trailing, 10)
                                    .accessibilityLabel(language.t("有待核对项目","Review required"))
                                    .allowsHitTesting(false)
                            }
                        }
                    entry("settings",MainTab.settings.localizedTitle,"gearshape") { workspace.selectedTab = .settings }
                }.padding(10)
            }
            Divider()
            VStack(alignment: .leading, spacing: 6) {
                Label(activity.nativeStatus,systemImage:"circle.fill")
                    .foregroundStyle(activity.status == .active ? Color.green : Color.orange)
                Text(language.t("\(activity.current.presses) 键 · 约 \(Int(distance)) 米","\(activity.current.presses) keys · ~\(Int(distance)) m"))
                    .monospacedDigit()
                Text(language.t("仅统计运行且已授权的时段","Counts only when running and authorized"))
                    .foregroundStyle(.secondary)
            }.font(.caption).frame(maxWidth:.infinity,alignment:.leading).padding(12)
        }
        .navigationSplitViewColumnWidth(min: 192, ideal: 210, max: 240)
    }

    private func sectionLabel(_ title:String) -> some View {
        Text(title).font(.caption.bold()).foregroundStyle(.secondary).padding(.leading,8).padding(.top,8)
    }

    private func entry(_ key:String,_ title:String,_ icon:String,action:@escaping () -> Void) -> some View {
        SidebarTabButton(label:title,symbol:icon,companion:key=="collection" && !activity.privacy.blocked && !activity.buddyShielded,
                         selected:workspace.section==key,accent:theme.current.primary) {
            guard workspace.section != key || workspace.insight != nil else { return }
            action()
        }
    }

    private var insightSegment: String {
        if let page = workspace.visibleTool ?? workspace.privacy?.page {
            if ["board","keyWeek","distribution"].contains(page) { return "board" }
            return page == "weekly" ? "report" : "apps"
        }
        return workspace.selectedTab == .report ? "report" : "rhythm"
    }

    private func chooseInsight(_ key: String) {
        guard key != insightSegment else { return }
        switch key {
        case "board","apps": controller.openPrivacy(key)
        case "report": workspace.selectedTab = .report
        default: workspace.selectedTab = .rhythm
        }
    }

    @ViewBuilder private var segmentBar: some View {
        if workspace.section == "insights" {
            Picker(language.t("统计洞察","Insights"), selection:Binding(get:{ insightSegment },set:chooseInsight)) {
                Text(language.t("节奏与趋势","Rhythm & Trends")).tag("rhythm")
                Text(language.t("键帽风云榜","Key charts")).tag("board")
                Text(language.t("应用统计","App stats")).tag("apps")
                Text(language.t("周期报告","Reports")).tag("report")
            }.labelsHidden().pickerStyle(.segmented).padding(.horizontal,18).padding(.top,10)
            if insightSegment == "rhythm" {
                Picker(language.t("时间范围","Period"),selection:$workspace.selectedTab) {
                    Text(MainTab.rhythm.localizedTitle).tag(MainTab.rhythm)
                    Text(MainTab.history.localizedTitle).tag(MainTab.history)
                }.labelsHidden().pickerStyle(.segmented).fixedSize().padding(.top,6)
            }
        } else if workspace.section == "collection" {
            Picker(language.t("伙伴与收藏","Collection"),selection:$workspace.selectedTab) {
                Text(MainTab.companions.localizedTitle).tag(MainTab.companions)
                Text(language.t("成长与徽章","Growth & Medals")).tag(MainTab.journey)
                Text(language.t("快捷键图鉴","Shortcut Atlas")).tag(MainTab.atlas)
            }.labelsHidden().pickerStyle(.segmented).padding(.horizontal,18).padding(.top,10)
        }
    }

    private var insightEntries: [InsightTab] {
        switch workspace.selectedTab {
        case .today, .report: return [.profile]
        case .history: return [.compare]
        case .atlas: return [.records, .practice]
        case .settings: return [.devices]
        default: return []
        }
    }

    private var topBar: some View {
        let statusColor: Color = activity.status == .active ? .green : .orange
        let review = activity.privacy.blocked || activity.status == .unauthorized || activity.status == .unavailable
        let pauseLabel = review ? language.t("核对统计权限","Review access") :
            activity.status == .active ? language.t("暂停全部","Pause all") : language.t("恢复全局统计","Resume global counting")
        return HStack(spacing: 12) {
            if workspace.canGoBack {
                Button { workspace.goBack() } label: {
                    Label(language.t("返回","Back"), systemImage: "chevron.backward")
                }.labelStyle(.iconOnly).help(language.t("返回","Back")).disabled(workspace.toolModal)
                 .keyboardShortcut(.cancelAction)
            }
            Text(workspace.sectionTitle).font(.title3.bold()).lineLimit(1).minimumScaleFactor(0.8)
            if workspace.section == "today" {
                Text(RankDay.label(activity.today)).font(.callout).foregroundStyle(.secondary).layoutPriority(-1)
            }
            Spacer()
            HStack(spacing: 6) {
                Circle().fill(statusColor).frame(width: 7, height: 7).accessibilityHidden(true)
                Text(activity.nativeStatus).font(.caption.weight(.semibold))
            }
            .padding(.horizontal, 10).padding(.vertical, 5)
            .background(statusColor.opacity(0.14), in: Capsule())

            Button { controller.choosePause() } label: {
                Image(systemName: review ? "exclamationmark.shield" : activity.status == .active ? "pause.fill" : "play.fill")
            }
            .disabled(workspace.toolModal)
            .help(pauseLabel).accessibilityLabel(pauseLabel)
            Button { controller.emergencyHide() } label: {
                Label(language.t("紧急隐藏","Hide now"), systemImage: "eye.slash")
            }
            ForEach(workspace.insight == nil && workspace.privacy == nil ? insightEntries : []) { destination in
                Button(destination.label) {
                    workspace.insightDays = 30; workspace.insight = destination
                }
            }
            if workspace.privacy == nil && workspace.selectedTab == .journey && workspace.insight == nil {
                Button(language.t("成长名片", "Growth card")) {
                    ShareWindow.present(ShareView(activity: activity, theme: theme.current, template: "growth"))
                }
                .disabled(activity.storageWarning != nil || activity.archiveWarning != nil)
            }
            if workspace.privacy == nil && workspace.selectedTab == .companions {
                CompanionDisplayControl(panel: controller.floating)
            }
            themeMenu.disabled(workspace.toolModal)

            Button { controller.open(.share) } label: {
                Label(language.t("分享中心", "Share Center"), systemImage: "square.and.arrow.up")
                    .font(.callout.weight(.medium))
            }
            .buttonStyle(.borderedProminent)
            .disabled(workspace.toolModal)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .background(.bar)
    }

    private var themeMenu: some View {
        Menu {
            ForEach(AppTheme.allCases) { item in
                Button {
                    theme.current = item
                } label: {
                    if theme.current == item {
                        Label(item.rawValue, systemImage: "checkmark")
                    } else {
                        Text(item.rawValue)
                    }
                }
            }
            Divider()
            ForEach(AppAppearance.allCases) { mode in
                Button {
                    theme.appearance = mode
                } label: {
                    if theme.appearance == mode {
                        Label("外观：\(mode.rawValue)", systemImage: "checkmark")
                    } else {
                        Text("外观：\(mode.rawValue)")
                    }
                }
            }
        } label: {
            Label(theme.current.rawValue, systemImage: "paintpalette.fill")
                .font(.callout)
        }
        .fixedSize()
        .help("切换主题配色与浅深外观")
    }

    @ViewBuilder
    private var detailContent: some View {
        if let route = workspace.privacy {
            PrivacyPanel(activity: activity, friends: friends, controller: controller, theme: theme.current, route: route)
                .id(route.navigationID)
        } else if let tab = workspace.insight {
            InsightView(store: activity, theme: theme.current, tab: tab, length: workspace.insightDays,
                        back: { workspace.insight = nil })
        } else {
            selectedPage
        }
    }

    @ViewBuilder
    private var selectedPage: some View {
        switch workspace.selectedTab {
        case .journey:
            VStack(alignment:.leading, spacing: 0) {
                Label(language.t("工作日连胜 \(activity.streak.currentStreak) 天","\(activity.streak.currentStreak) workday streak"),systemImage:"calendar.badge.clock")
                    .font(.callout.weight(.medium)).foregroundStyle(theme.current.primary).padding(.horizontal,18).padding(.top,8)
                JourneyScreen(activity: activity, theme: theme.current)
            }
        case .companions:
            CompanionPage(controller:controller,rotation:activity.rotation,theme:theme.current)
        case .today:
            TodayDashboardView(activity: activity, theme: theme, controller: controller).id(workspace.homeID)
        case .rhythm:
            RhythmView(activity: activity, theme: theme.current)
        case .history:
            HistoryView(activity: activity, controller: controller, theme: theme.current, session:workspace.historySession)
        case .report:
            PersonalReportView(activity: activity, theme: theme.current, openWeekly: { controller.openPrivacy("weekly",source:"weekly") }, period:$reportPeriod, offset:$reportOffset)
        case .atlas:
            AtlasView(activity: activity, theme: theme.current)
        case .friends:
            FriendsView(activity: activity, friends: friends, controller: controller, theme: theme.current, appearance: theme.appearance)
        case .settings:
            SettingsView(activity: activity, friends: friends, health: activity.health,
                         theme: theme, languageStore: language, controller: controller) {
                workspace.selectedTab = .friends
            }
        }
    }
}

private struct SidebarFocusCard: View {
    let activeMinutes: Int
    let unlockedShortcuts: Int
    let totalShortcuts: Int
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let targetMinutes = 240.0
        let progress = min(1.0, Double(activeMinutes) / targetMinutes)
        HStack(spacing: 10) {
            ZStack {
                Circle()
                    .stroke(theme.primary.opacity(0.18), lineWidth: 5)
                Circle()
                    .trim(from: 0, to: progress)
                    .stroke(
                        AngularGradient(colors: [theme.primary, theme.secondary, theme.primary], center: .center),
                        style: StrokeStyle(lineWidth: 5, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                Image(systemName: "flame.fill")
                    .font(.caption2)
                    .foregroundStyle(theme.highlight)
            }
            .frame(width: 36, height: 36)
            .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 2) {
                Text(L10n.t("今日专注环","Focus today"))
                    .font(.caption.weight(.semibold))
                Text(L10n.t("活跃 \(activeMinutes) 分钟","\(activeMinutes) active minutes"))
                    .font(.caption2.monospacedDigit())
                    .foregroundStyle(.secondary)
                Text(L10n.t("快捷键","Shortcuts")+" \(unlockedShortcuts)/\(totalShortcuts)")
                    .font(.caption2.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(10)
        .background(theme.cardGradient(accent: theme.primary, colorScheme: colorScheme),
                    in: RoundedRectangle(cornerRadius: 10))
        .overlay {
            RoundedRectangle(cornerRadius: 10)
                .strokeBorder(theme.primary.opacity(0.20))
                .allowsHitTesting(false)
        }
    }
}

private struct SidebarTabButton: View {
    let label: String
    let symbol: String
    let companion: Bool
    let selected: Bool
    let accent: Color
    let action: () -> Void
    @State private var hovered = false

    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                Image(systemName: symbol)
                    .font(.callout.weight(selected ? .semibold : .regular))
                    .foregroundStyle(selected ? .white : accent)
                    .frame(width: 18)
                Text(label)
                    .font(.callout.weight(selected ? .semibold : .regular))
                    .foregroundStyle(selected ? .white : .primary)
                Spacer(minLength: 0)
                if companion {
                    SavedCompanionIcon()
                }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 7)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: 8)
                    .fill(selected ? accent : (hovered ? accent.opacity(0.10) : .clear))
            )
            .contentShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
        .onHover { hovered = $0 }
    }
}

private struct SavedCompanionIcon: View {
    @AppStorage(SavedBuddy.imageKey) private var image = Data()

    var body: some View {
        if let portrait = NSImage(data: image) {
            Image(nsImage: portrait).resizable().scaledToFit()
                .frame(width: 26, height: 26)
                .padding(.vertical, -5)
                .accessibilityHidden(true)
        }
    }
}

// MARK: - Wide Desktop Homepage Dashboard

// Keep navigation focus local to this window. The destination is a control ID,
// never a search string, app name or form value.
struct ToolReturnFocus: ViewModifier {
    let workspace: MainWorkspaceModel?
    let id: String
    @FocusState private var focused: Bool

    func body(content: Content) -> some View {
        content.focused($focused).task { @MainActor in
            guard let workspace, workspace.returnControl == id, workspace.privacy == nil else { return }
            await Task.yield()
            guard !Task.isCancelled, workspace.returnControl == id, workspace.privacy == nil else { return }
            workspace.returnControl = nil
            focused = true
        }
    }
}

struct TodayDashboardView: View {
    @ObservedObject var activity: ActivityStore
    @ObservedObject var theme: ThemeStore
    let controller: AppController
    var example = false
    @AppStorage("dismissedRecapKey") private var dismissedRecapKey = ""
    @Environment(\.colorScheme) private var colorScheme

    private var stats: DailyActivity {
        guard example else { return activity.current }
        return DailyActivity(
            presses: 7_286, distance: 182_640,
            keys: ["退格": 842, "空格": 669, "I": 580, "A": 510, "回车": 425,
                   "E": 396, "N": 352, "S": 208, "G": 145, "R": 96],
            shortcuts: [ShortcutCatalog.copyID: 39, ShortcutCatalog.pasteID: 18, ShortcutCatalog.saveID: 7, ShortcutCatalog.undoID: 4],
            mouseClicks: MouseClicks(left: 1_788, right: 17, middle: 42),
            scroll: MouseScroll(verticalPoints: 86_400, horizontalPoints: 3_200, notches: 320)
        )
    }

    private var currentWeekKey: String {
        RhythmDay.week(containing: RankDay.date(activity.today) ?? .now).first ?? activity.today
    }

    private var activeRecapBanner: (key: String, text: String)? {
        guard let date = RankDay.date(activity.today) else { return nil }
        let cal = RankDay.calendar
        let comps = cal.dateComponents([.year, .month, .day, .weekday], from: date)
        if comps.day == 1, activity.hasLastMonthReport,
           let prevMonth = cal.date(byAdding: .month, value: -1, to: date) {
            let pComps = cal.dateComponents([.year, .month], from: prevMonth)
            let key = String(format: "M:%04d-%02d", pComps.year ?? 2026, pComps.month ?? 1)
            if dismissedRecapKey != key {
                return (key, L10n.t("上月个人键鼠月报已生成，包含数字生物钟与键盘热力图。",
                                    "Last month's review is ready with your chronotype and keyboard heatmap."))
            }
        }
        let hour = cal.component(.hour, from: .now)
        let key = "W:\(currentWeekKey)"
        guard dismissedRecapKey != key else { return nil }
        if comps.weekday == 6 && hour >= 18 && activity.hasCurrentWeekReport {
            return (key, L10n.t("本周个人键鼠周报已就绪，周末前不妨回顾一下本周节奏。",
                                "This week's review is ready — inspect your weekly rhythm and heatmap."))
        }
        if comps.weekday == 2 && activity.hasLastWeekReport {
            return (key, L10n.t("上周个人键鼠周报已生成，包含数字生物钟与键盘热力图。",
                                "Last week's review is ready with your biological clock and keyboard heatmap."))
        }
        return nil
    }

    private func distributionCard<Content: View>(_ metric: String, source: String? = nil, @ViewBuilder content: () -> Content) -> some View {
        Button { controller.openPrivacy("reverse", metric: metric, source:source ?? metric) } label: {
            content().contentShape(Rectangle()).overlay(alignment: .topTrailing) {
                Image(systemName: "chart.bar.xaxis").font(.caption).foregroundStyle(.secondary)
                    .padding(.top, 14).padding(.trailing, 36).accessibilityHidden(true)
            }
        }
        .buttonStyle(.plain)
        .modifier(ToolReturnFocus(workspace:controller.workspace,id:source ?? metric))
        .accessibilityHint(L10n.t("按应用查看操作分布","View distribution by app"))
        .help(L10n.t("按应用查看操作分布","View distribution by app"))
    }

    var body: some View {
        GeometryReader { viewport in
            dashboard(wide: viewport.size.width >= 804)
        }
    }

    private func showKey(_ key: String, from source: String) {
        controller.openPrivacy("reverse", metric: "key:" + key, source:source)
    }

    private func dashboard(wide: Bool) -> some View {
        let stats = stats
        let meters = stats.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        let fun = FunMetrics(activity: stats, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        let tags = example
            ? DayTagEngine.evaluate(TagDay(date: activity.today, activity: stats), history: [], theme: .general, live: true)
            : activity.tags(for: activity.today)
        let shortcutReport = ShortcutReport(stats.shortcuts)
        let activeTheme = theme.current
        let columns = wide ? AnyLayout(HStackLayout(alignment: .top, spacing: 14))
                           : AnyLayout(VStackLayout(alignment: .leading, spacing: 14))

        return ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if !example {
                    HStack(spacing:12) {
                        SidebarFocusCard(activeMinutes:RhythmDay(stats.rhythm).total.activeMinutes,
                                         unlockedShortcuts:activity.unlockedShortcuts.count,totalShortcuts:ShortcutCatalog.count,theme:activeTheme)
                        NativeTaskStrip(activity:activity,controller:controller)
                    }
                    NativeHomeRanking(activity:activity, controller:controller)
                    HStack(spacing:18) {
                        Button { controller.workspace.fromToday(.report) } label: {
                            Label(L10n.t("周期报告","Reports"),systemImage:"chart.bar.doc.horizontal")
                        }
                        Button { controller.workspace.fromToday(.companions) } label: {
                            Label(L10n.t("桌面伙伴","Companions"),systemImage:"pawprint")
                        }
                        Button { controller.workspace.fromToday(.friends) } label: {
                            Label(L10n.t("好友榜","Friends"),systemImage:"person.2")
                        }
                        Button { controller.workspace.fromToday(.atlas) } label: {
                            Label(L10n.t("快捷键图鉴","Shortcut Atlas"),systemImage:"keyboard")
                        }
                    }.buttonStyle(.link).font(.callout)
                }
                if example {
                    Text("以下为示例数据。关闭窗口后点击「开启统计」即可开始记录本机键鼠。")
                        .font(.callout).foregroundStyle(.secondary)
                }

                if !example {
                    FirstWeekNotice(store: activity) { days in
                        controller.workspace.insightDays = days
                        controller.workspace.insight = .profile
                    }
                }
                if !example, let warning = activity.permissionWarning ?? activity.storageWarning ?? activity.archiveWarning {
                    Text(warning).font(.callout).foregroundStyle(.orange)
                }

                if !example, let healthNotice = activity.health.activeBanner {
                    HStack(spacing: 10) {
                        Image(systemName: "hand.raised.fill").foregroundStyle(.orange)
                        Text(healthNotice).font(.callout)
                        Spacer()
                        Button(L10n.t("知道了", "Dismiss")) { activity.health.dismissBanner() }.buttonStyle(.link)
                    }
                    .padding(10)
                    .background(Color.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 9))
                }

                if !example, let recap = activeRecapBanner {
                    HStack(spacing: 10) {
                        Image(systemName: "doc.text.image").foregroundStyle(activeTheme.primary)
                        Text(recap.text).font(.callout)
                        Spacer()
                        Button(L10n.t("立即查看", "View")) {
                            dismissedRecapKey = recap.key
                            controller.workspace.fromToday(.report)
                        }
                        .buttonStyle(.borderedProminent)
                        Button {
                            dismissedRecapKey = recap.key
                        } label: {
                            Label(L10n.t("暂时隐藏回顾", "Dismiss recap"), systemImage: "xmark")
                                .labelStyle(.iconOnly)
                        }
                        .help(L10n.t("暂时隐藏回顾", "Dismiss recap"))
                        .buttonStyle(.plain)
                        .foregroundStyle(.secondary)
                    }
                    .padding(10)
                    .background(activeTheme.primary.opacity(0.12), in: RoundedRectangle(cornerRadius: 9))
                }

                if !example && activity.goals.dailyPressGoal > 0 {
                    let capReached = activity.handCareCapReachedToday
                    let goal = activity.goals.dailyPressGoal
                    let ratio = min(1.0, Double(stats.presses) / Double(max(1, goal)))
                    HStack(spacing: 12) {
                        Image(systemName: capReached ? "hand.raised.fill" : "target")
                            .foregroundStyle(capReached ? .orange : activeTheme.primary)
                        VStack(alignment: .leading, spacing: 3) {
                            HStack {
                                Text(capReached
                                     ? L10n.t("今日已达护手上限（\(activity.goals.handCarePressCap.formatted()) 键），注意让手指休息",
                                              "Hand-care cap reached (\(activity.goals.handCarePressCap.formatted()) keys) — take a gentle break")
                                     : L10n.t("今日轻目标进度 · 护手上限 \(activity.goals.handCarePressCap.formatted()) 键",
                                              "Daily Goal · Hand-care cap \(activity.goals.handCarePressCap.formatted()) keys"))
                                    .font(.caption.weight(.semibold))
                                Spacer()
                                Text("\(stats.presses.formatted()) / \(goal.formatted())")
                                    .font(.caption.monospacedDigit())
                                    .foregroundStyle(.secondary)
                            }
                            ProgressView(value: ratio)
                                .tint(capReached ? .orange : activeTheme.primary)
                        }
                    }
                    .padding(10)
                    .background((capReached ? Color.orange : activeTheme.primary).opacity(0.10),
                                in: RoundedRectangle(cornerRadius: 9))
                }

                // Row 1: 4 Gradient Glass KPI Cards
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: 4), spacing: 12) {
                    let keysCard = DashboardKPICard(
                        title: L10n.t("按键次数","Key presses"), value: stats.presses.formatted(),
                        subtitle: fun.fingerWeightText ?? L10n.t("今日累计敲击","Today’s total"),
                        symbol: "keyboard", watermark: "keyboard.fill",
                        accent: activeTheme.primary, theme: activeTheme
                    )
                    if !example, let key = stats.topKeys.first?.name {
                        distributionCard("key:"+key, source:"mostUsed") { keysCard }
                            .help(L10n.t("查看最常用键的应用分布","View the top key by app")+" · "+LocalizedKeyName.display(key))
                    } else { keysCard }

                    let distanceCard = DashboardKPICard(
                        title: L10n.t("光标移动", "Cursor Distance"), value: CursorDistance.formatted(meters: meters),
                        subtitle: fun.trackLapsText ?? L10n.t("按显示器物理尺寸换算", "Scaled by physical display size"),
                        symbol: "cursorarrow", watermark: "cursorarrow.motionlines",
                        accent: activeTheme.secondary, theme: activeTheme
                    )
                    if example { distanceCard } else {
                        distributionCard("meters") { distanceCard }
                            .help(L10n.t("按应用查看光标移动，距离按显示器物理尺寸换算。","View pointer distance by app, scaled by display size."))
                    }

                    let scrollDetail = stats.scroll?.formattedSummary()
                    let scrollCompact = stats.scroll?.formattedSummary(compact: true)
                    let mouseCard = DashboardKPICard(
                        title: L10n.t("鼠标点击", "Mouse Clicks"),
                        value: stats.mouseClicks.map { L10n.t("\($0.totalCount.formatted()) 次", "\($0.totalCount.formatted())") } ?? "—",
                        subtitle: {
                            var lines: [String] = []
                            if let clicks = stats.mouseClicks {
                                let mid = clicks.middleCount > 0 ? L10n.t(" · 中 \(clicks.middleCount.formatted())", " · M \(clicks.middleCount.formatted())") : ""
                                lines.append(L10n.t("左 \(clicks.left.formatted()) · 右 \(clicks.right.formatted())\(mid)",
                                                    "L \(clicks.left.formatted()) · R \(clicks.right.formatted())\(mid)"))
                            }
                            if let scrollCompact {
                                lines.append(scrollCompact)
                            }
                            return lines.isEmpty ? L10n.t("暂无点击与滚轮记录", "No clicks or scroll yet") : lines.joined(separator: "\n")
                        }(),
                        symbol: "computermouse", watermark: "computermouse.fill",
                        accent: activeTheme.tertiary, theme: activeTheme
                    )
                    if example { mouseCard } else {
                        distributionCard("clicks") { mouseCard }
                            .help(scrollDetail ?? L10n.t("按应用查看鼠标操作","Mouse activity by app"))
                    }
                    let risingCard = DashboardKPICard(
                        title: L10n.t("今日黑马键", "Dark Horse Key"),
                        value: fun.darkHorseKey.map { "\(LocalizedKeyName.display($0.name)) · \($0.count.formatted())" } ?? "—",
                        subtitle: fun.backspaceSummary ?? L10n.t("排除退格与空格后的高频键", "Top key excluding Space & Backspace"),
                        symbol: "sparkles", watermark: "sparkles",
                        accent: activeTheme.highlight, theme: activeTheme
                    )
                    if !example, let key = fun.darkHorseKey?.name {
                        distributionCard("key:"+key, source:"rising") { risingCard }
                    } else { risingCard }
                }

                columns {
                    // Left Wide Column
                    VStack(alignment: .leading, spacing: 14) {
                        dashboardCard {
                            HStack {
                                Label(L10n.t("今日键盘热力图","Today’s keyboard heatmap"), systemImage: "keyboard.badge.ellipsis").font(.headline)
                                Spacer()
                                if let burst = fun.peakBurst {
                                    Text("最忙 15 分钟 · \(burst.summary)")
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }
                            }
                            if stats.keys.isEmpty {
                                Text("开始敲击键盘后，这里会实时点亮你的键帽热力分布。")
                                    .font(.callout).foregroundStyle(.secondary)
                                    .frame(maxWidth: .infinity, minHeight: 150)
                            } else {
                                KeyboardHeatmapView(keys: stats.keys, theme: activeTheme, onDistribution: example ? nil : showKey, returnWorkspace:example ? nil : controller.workspace)
                            }
                        }

                        if !example {
                            let rhythm = RhythmDay(stats.rhythm)
                            let minutes = rhythm.total(before: RhythmDay.slot(at: .now)).activeMinutes
                            let emptyReason = minutes < 30
                                ? "观察中 · 已结束时段累计 \(minutes) 个活跃分钟，满 30 分钟后比较。"
                                : tags.rhythm == nil ? "观察中 · 可比历史记录不足 5 天。" : "今天的节奏和平时接近。"
                            dashboardCard {
                                RhythmPreview(day: rhythm,
                                              discovery: activity.settledKeyDiscovery ?? tags.rhythm?.discovery,
                                              emptyReason: emptyReason,
                                              embedded: true,
                                              primaryColor: activeTheme.primary,
                                              secondaryColor: activeTheme.secondary) {
                                    controller.workspace.fromToday(.rhythm)
                                }
                            }
                        }

                        HStack(alignment: .top, spacing: 12) {
                            TrackProgressGraphicCard(meters: meters, theme: activeTheme)
                            FunBadgesGraphicCard(fun: fun, theme: activeTheme)
                        }

                        dashboardCard {
                            DayTagPanel(title: "今日特色 & 长期习惯", report: tags, theme: example ? .general : activity.tagTheme, accent: activeTheme.primary)
                        }
                    }
                    .frame(maxWidth: .infinity)

                    // Right Secondary Column
                    VStack(alignment: .leading, spacing: 14) {
                        dashboardCard {
                            HStack {
                                Label(L10n.t("常用按键 Top 10","Top 10 keys"), systemImage: "list.number").font(.headline)
                                Spacer()
                                Menu {
                                    Button(L10n.t("键帽风云榜","Key charts")) { controller.openPrivacy("board",source:"board") }
                                    Button(L10n.t("个人周报","Weekly report")) { controller.openPrivacy("weekly",source:"weekly") }
                                } label: { Label(L10n.t("周榜","Weekly"),systemImage:"calendar") }
                                .fixedSize()
                                if let horse = fun.darkHorseKey {
                                    Text("黑马 \(horse.name)")
                                        .font(.caption.weight(.medium))
                                        .padding(.horizontal, 7).padding(.vertical, 2)
                                        .background(activeTheme.highlight.opacity(0.14), in: Capsule())
                                        .foregroundStyle(activeTheme.highlight)
                                }
                            }
                            if stats.topKeys.isEmpty {
                                Text(L10n.t("暂无按键数据","No key counts yet")).font(.callout).foregroundStyle(.secondary)
                            } else {
                                KeyFrequencyRows(keys: stats.topKeys, totalPresses: stats.presses,
                                                 accentColor: activeTheme.primary, onDistribution: example ? nil : showKey, returnWorkspace:example ? nil : controller.workspace)
                            }
                        }

                        ShortcutsAtlasCard(
                            uses: shortcutReport.uses,
                            countsShortcuts: example || activity.countsShortcuts,
                            unlockedCount: example ? max(4, activity.unlockedShortcuts.count) : activity.unlockedShortcuts.count,
                            totalCount: ShortcutCatalog.count,
                            theme: activeTheme,
                            openAtlas: { controller.workspace.fromToday(.atlas) }
                        )
                    }
                    .frame(width: wide ? 340 : nil)
                    .frame(maxWidth: wide ? 340 : .infinity)
                }
            }
            .padding(18)
        }
    }

    private func dashboardCard<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(Color.primary.opacity(0.08))
                .allowsHitTesting(false)
        }
    }
}

private struct DashboardKPICard: View {
    let title: String
    let value: String
    let subtitle: String
    let symbol: String
    let watermark: String
    let accent: Color
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            Image(systemName: watermark)
                .font(.system(size: 46, weight: .semibold))
                .foregroundStyle(accent.opacity(0.10))
                .offset(x: 6, y: 10)
                .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(title).font(.caption.weight(.medium)).foregroundStyle(.secondary)
                    Spacer()
                    Image(systemName: symbol).font(.callout).foregroundStyle(accent)
                }
                Text(value)
                    .font(.system(size: 22, weight: .bold))
                    .monospacedDigit()
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(14)
        .background(theme.cardGradient(accent: accent, colorScheme: colorScheme),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(accent.opacity(colorScheme == .dark ? 0.28 : 0.20))
                .allowsHitTesting(false)
        }
        .clipped()
    }
}

private struct TrackProgressGraphicCard: View {
    let meters: Double
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let laps = meters / 400.0
        let currentLapProgress = meters > 0 ? (laps.truncatingRemainder(dividingBy: 1) == 0 ? 1.0 : laps.truncatingRemainder(dividingBy: 1)) : 0
        let remainingToNextLap = max(0, Int((400.0 * (1.0 - currentLapProgress)).rounded()))

        HStack(spacing: 12) {
            ZStack {
                Circle()
                    .stroke(theme.secondary.opacity(0.20), lineWidth: 6)
                Circle()
                    .trim(from: 0, to: currentLapProgress)
                    .stroke(theme.secondary, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                Image(systemName: "figure.run")
                    .font(.callout.weight(.semibold))
                    .foregroundStyle(theme.secondary)
            }
            .frame(width: 48, height: 48)
            .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 4) {
                Text("操场跑圈进度")
                    .font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                Text("已跑 \(laps.formatted(.number.precision(.fractionLength(1)))) 圈")
                    .font(.headline.monospacedDigit())
                Text(meters == 0 ? "移动光标开始记圈" : "距下一圈还差 \(remainingToNextLap) 米")
                    .font(.caption2.monospacedDigit())
                    .foregroundStyle(.secondary)
                Capsule()
                    .fill(theme.secondary.opacity(0.18))
                    .frame(height: 4)
                    .overlay(alignment: .leading) {
                        GeometryReader { geo in
                            Capsule()
                                .fill(theme.secondary)
                                .frame(width: geo.size.width * currentLapProgress)
                        }
                    }
                    .frame(height: 4)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(Color.primary.opacity(0.08))
                .allowsHitTesting(false)
        }
    }
}

private struct FunBadgesGraphicCard: View {
    let fun: FunMetrics
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let copyTotal = fun.copyCount + fun.pasteCount
        let copyShare = copyTotal > 0 ? CGFloat(fun.copyCount) / CGFloat(copyTotal) : 0.5

        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Image(systemName: "arrow.uturn.backward.circle.fill")
                    .font(.title3)
                    .foregroundStyle(theme.highlight)
                VStack(alignment: .leading, spacing: 1) {
                    Text("退格悔改率").font(.caption2).foregroundStyle(.secondary)
                    Text(fun.backspaceSummary ?? "敲击满 100 键显示")
                        .font(.caption.weight(.semibold).monospacedDigit())
                        .lineLimit(1)
                }
            }

            HStack(spacing: 8) {
                Image(systemName: "doc.on.doc.fill")
                    .font(.callout)
                    .foregroundStyle(theme.primary)
                VStack(alignment: .leading, spacing: 3) {
                    HStack {
                        Text("⌘C \(fun.copyCount) : \(fun.pasteCount) ⌘V")
                            .font(.caption2.weight(.medium).monospacedDigit())
                        Spacer()
                        if let ratio = fun.copyPasteRatio {
                            Text("\(ratio.formatted(.number.precision(.fractionLength(1))))x")
                                .font(.caption2.monospacedDigit()).foregroundStyle(.secondary)
                        }
                    }
                    GeometryReader { geo in
                        HStack(spacing: 2) {
                            RoundedRectangle(cornerRadius: 2)
                                .fill(theme.primary)
                                .frame(width: max(4, (geo.size.width - 2) * copyShare))
                            RoundedRectangle(cornerRadius: 2)
                                .fill(theme.secondary)
                        }
                    }
                    .frame(height: 5)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(Color.primary.opacity(0.08))
                .allowsHitTesting(false)
        }
    }
}

private struct ShortcutsAtlasCard: View {
    let uses: [ShortcutUse]
    let countsShortcuts: Bool
    let unlockedCount: Int
    let totalCount: Int
    let theme: AppTheme
    let openAtlas: () -> Void
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label("今日快捷键与图鉴", systemImage: "command").font(.headline)
                Spacer()
                Button("查看图鉴 →", action: openAtlas)
                    .font(.caption)
                    .buttonStyle(.link)
            }

            if uses.isEmpty {
                Text(countsShortcuts ? "按下常用组合键后会在这里亮起。" : "可在设置中开启快捷键统计。")
                    .font(.caption).foregroundStyle(.secondary)
                    .padding(.vertical, 8)
            } else {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], spacing: 8) {
                    ForEach(Array(uses.prefix(4))) { use in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(use.shortcut.keys)
                                    .font(.caption.bold().monospaced())
                                    .padding(.horizontal, 6).padding(.vertical, 2)
                                    .background(theme.primary.opacity(0.14), in: RoundedRectangle(cornerRadius: 5))
                                    .foregroundStyle(theme.primary)
                                Spacer()
                                Text("\(use.count.formatted()) 次")
                                    .font(.caption2.monospacedDigit())
                                    .foregroundStyle(.secondary)
                            }
                            Text(use.shortcut.title)
                                .font(.caption)
                                .lineLimit(1)
                        }
                        .padding(8)
                        .background(Color.primary.opacity(0.045), in: RoundedRectangle(cornerRadius: 8))
                    }
                }
            }

            Divider()

            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Text("Apple 快捷键图鉴进度")
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Text("已点亮 \(unlockedCount) / \(totalCount)")
                        .font(.caption.weight(.medium).monospacedDigit())
                }
                ProgressView(value: Double(unlockedCount), total: Double(max(1, totalCount)))
                    .tint(theme.primary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(Color.primary.opacity(0.08))
                .allowsHitTesting(false)
        }
    }
}

// MARK: - Shared Reusable Components

struct ActivityMetricCard: View {
    let value: String
    let title: String
    let symbol: String
    let accent: Color
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: symbol).font(.system(size: 18, weight: .medium))
                .foregroundStyle(colorScheme == .dark ? .primary : accent)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 3) {
                Text(value).font(.system(size: 20, weight: .bold)).monospacedDigit().lineLimit(1)
                    .minimumScaleFactor(0.55)
                Text(title).font(.caption).foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 62, alignment: .leading)
        .padding(.horizontal, 10)
        .background(accent.opacity(colorScheme == .dark ? 0.20 : 0.10), in: RoundedRectangle(cornerRadius: 11))
        .accessibilityElement(children: .combine)
    }
}

extension MouseScroll {
    var finiteContinuousPoints: Double? {
        guard let continuousPoints, continuousPoints.isFinite, continuousPoints > 0 else { return nil }
        return continuousPoints
    }

    func formattedSummary(includeEstimatedDistance: Bool = true, compact: Bool = false) -> String? {
        let meters = totalMeters
        let hasValidMeters = meters.isFinite && meters > 0
        let hasNotches = notches > 0
        let continuous = finiteContinuousPoints
        guard hasNotches || continuous != nil || hasValidMeters else { return nil }

        var parts: [String] = []
        if hasNotches {
            parts.append(compact
                ? L10n.t("滚轮 \(notches.formatted()) 格", "Wheel \(notches.formatted())")
                : L10n.t("普通滚轮 \(notches.formatted()) 格", "Wheel \(notches.formatted()) notches"))
        }
        if let continuous {
            let places = continuous < 10 ? 2 : 1
            let num = continuous.formatted(.number.precision(.fractionLength(0...places)))
            parts.append(compact
                ? L10n.t("连续 \(num) 点", "Cont. \(num) pt")
                : L10n.t("连续滚动 \(num) 点", "Continuous \(num) pt"))
        }
        if includeEstimatedDistance, hasValidMeters {
            parts.append(Self.formattedEstimatedDistance(meters: meters))
        }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }

    static func formattedEstimatedDistance(meters: Double) -> String {
        guard meters.isFinite, meters > 0 else {
            return L10n.t("估算 0 米", "est. 0 m")
        }
        if meters < 0.01 {
            return L10n.t("估算小于 0.01 米", "est. < 0.01 m")
        }
        let places = meters < 1 ? 2 : 1
        let num = meters.formatted(.number.precision(.fractionLength(0...places)))
        return L10n.t("估算 \(num) 米", "est. \(num) m")
    }
}

struct MouseClickCountsRow: View {
    let counts: MouseClicks?

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "computermouse").foregroundStyle(.secondary)
                .accessibilityHidden(true)
            count("左键", value: counts?.left)
            Divider().frame(height: 14)
            count("右键", value: counts?.right)
            if let middle = counts?.middleCount, middle > 0 {
                Divider().frame(height: 14)
                count("中键", value: middle)
            }
        }
        .font(.callout.monospacedDigit())
        .frame(minHeight: 22)
        .help(counts == nil ? "暂无点击记录" : "按下后直接松开计一次点击")
    }

    private func count(_ title: String, value: Int?) -> some View {
        Text("\(title) \(value.map { "\($0.formatted()) 次" } ?? "—")")
            .foregroundStyle(value == nil ? .secondary : .primary)
            .frame(maxWidth: .infinity)
    }
}

struct WelcomeView: View {
    let controller: AppController

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "keyboard")
                .font(.system(size: 54, weight: .light)).foregroundStyle(.secondary).accessibilityHidden(true)
            Text(L10n.t("开启键鼠统计", "Track keyboard and mouse activity")).font(.title.bold())
            Text(L10n.t("开启输入监控后，只在本机累计按键、快捷键、点击、滚动和光标距离，不保存输入内容。随时从菜单栏暂停。", "Allow Input Monitoring for local totals. Typed text is never saved. Pause anytime in the menu bar."))
                .multilineTextAlignment(.center).foregroundStyle(.secondary)
            Button(L10n.t("查看示例", "See an example")) { controller.open(.example) }.buttonStyle(.link)
            HStack(spacing: 12) {
                Button(L10n.t("暂时跳过", "Skip")) {
                    controller.completeOnboarding(requestPermission: false)
                }
                Button(L10n.t("开始本机统计", "Start locally")) {
                    controller.completeOnboarding(requestPermission: true)
                }
                .buttonStyle(.borderedProminent)
                .keyboardShortcut(.defaultAction)
            }
            .padding(.top, 6)
        }
        .padding(32)
        .frame(width: 460, height: 340)
    }
}

private struct TodayButtonStyle: ButtonStyle {
    var selected = false
    var prominent = false
    var quiet = false
    var accent: Color = .rankBlue

    func makeBody(configuration: Configuration) -> some View {
        Feedback(configuration: configuration, style: self)
    }

    private struct Feedback: View {
        let configuration: Configuration
        let style: TodayButtonStyle
        @Environment(\.isEnabled) private var isEnabled
        @State private var hovered = false

        var body: some View {
            let emphasized = isEnabled && (hovered || configuration.isPressed)
            let strength = configuration.isPressed ? 0.30 : style.selected ? 0.22 : 0.14
            configuration.label
                .foregroundStyle(style.prominent ? Color.white : style.selected || emphasized ? style.accent : .primary)
                .background {
                    RoundedRectangle(cornerRadius: 8)
                        .fill(style.prominent || style.selected || emphasized
                              ? style.accent.opacity(style.prominent ? (emphasized ? 0.82 : 1) : strength)
                              : Color.primary.opacity(style.quiet ? 0 : 0.065))
                }
                .contentShape(RoundedRectangle(cornerRadius: 8))
                .opacity(isEnabled ? 1 : 0.40)
                .onHover { hovered = $0 }
        }
    }
}

struct DayTagPanel: View {
    let title: String
    let report: DayTagReport
    let theme: TagTheme
    var showAll = false
    var accent: Color = .rankBlue
    @State private var expanded = false
    @State private var showHabits = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(title).font(.subheadline.weight(.semibold))
                Spacer(minLength: 8)
                Text(theme.displayName).font(.caption).foregroundStyle(.secondary)
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    .background(Color.primary.opacity(0.065), in: Capsule())
            }
            if report.matches.isEmpty {
                Text(report.emptyReason)
                    .font(.caption).foregroundStyle(.secondary)
            } else {
                ForEach(showAll || expanded ? report.matches : Array(report.matches.prefix(1))) { tag in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack(spacing: 6) {
                            Label(tag.title, systemImage: tag.confirmed ? "tag.fill" : "clock")
                                .font(.callout.weight(.semibold))
                            if !tag.confirmed {
                                Text(L10n.t("观察中", "Observing")).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                        Text(tag.reason)
                            .font(.caption).foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                        if let observation = tag.observation {
                            Text(observation)
                                .font(.caption).foregroundStyle(.secondary)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        if let reference = tag.reference {
                            Text(reference).font(.caption).foregroundStyle(.secondary)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(8)
                    .background(.quaternary.opacity(0.45), in: RoundedRectangle(cornerRadius: 7))
                }
                if !showAll, report.matches.count > 1 {
                    Button { expanded.toggle() } label: {
                        Text(expanded ? L10n.t("收起标签", "Collapse") : L10n.t("查看其他标签", "More Tags"))
                            .font(.caption)
                            .padding(.horizontal, 8).frame(minHeight: 24)
                    }
                    .buttonStyle(TodayButtonStyle(selected: expanded, accent: accent))
                    .accessibilityAddTraits(expanded ? .isSelected : [])
                }
            }
            if !report.habits.isEmpty {
                DisclosureGroup(isExpanded: $showHabits) {
                    ForEach(report.habits) { habit in
                        VStack(alignment: .leading, spacing: 3) {
                            Text(habit.title).font(.callout.weight(.semibold))
                            Text(habit.detail).font(.caption).foregroundStyle(.secondary)
                        }
                        .padding(.top, 5)
                    }
                } label: {
                    let sep = L10n.isEnglish ? ", " : "、"
                    Text(L10n.t("长期习惯 · ", "Long-term Habits · ") + report.habits.map(\.title).joined(separator: sep))
                        .font(.caption)
                        .lineLimit(2)
                }
            }
            if showAll, let comparison = report.rhythm {
                RhythmComparisonView(comparison: comparison, accent: accent)
            }
        }
    }
}

struct KeyFrequencyRows: View {
    let keys: [DailyActivity.KeyFrequency]
    var totalPresses: Int? = nil
    var limit: Int? = nil
    var accentColor: Color = .rankBlue
    var onDistribution: ((String,String) -> Void)?
    var returnWorkspace: MainWorkspaceModel?

    var body: some View {
        let maximum = keys.first?.count ?? 1
        VStack(spacing: 5) {
            ForEach(Array(keys.prefix(limit ?? keys.count).enumerated()), id: \.element.id) { index, key in
                let share = totalPresses.flatMap { total in
                    total > 0 ? (Double(key.count) / Double(total)).formatted(.percent.precision(.fractionLength(1))) : nil
                }
                let value = key.count.formatted() + L10n.t(" 次"," times") + (share.map { " · \($0)" } ?? "")
                HStack(spacing: 8) {
                    rankBadge(index)
                    if let onDistribution {
                        Button { onDistribution(key.name,"top:"+key.name) } label: { Image(systemName:"chart.bar") }
                            .modifier(ToolReturnFocus(workspace:returnWorkspace,id:"top:"+key.name))
                            .accessibilityLabel(LocalizedKeyName.display(key.name)+L10n.t("，查看按键分布",", view distribution"))
                            .buttonStyle(.plain)
                            .help(L10n.t("查看按键分布","View key distribution"))
                    }
                    Text(LocalizedKeyName.display(key.name))
                        .fontWeight(index == 0 ? .semibold : .regular)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                        .padding(.horizontal, 5).padding(.vertical, 3)
                        .background(Color.primary.opacity(0.075), in: RoundedRectangle(cornerRadius: 5))
                        .frame(width: 78, alignment: .leading)
                    GeometryReader { geometry in
                        let fraction = CGFloat(key.count) / CGFloat(maximum)
                        Capsule().fill(accentColor.opacity(0.14))
                            .overlay(alignment: .leading) {
                                Capsule().fill(accentColor.opacity(index == 0 ? 1 : 0.62))
                                    .frame(width: geometry.size.width * fraction)
                            }
                    }
                    .frame(height: 5)
                    .accessibilityHidden(true)
                    Text(value)
                        .monospacedDigit()
                        .fixedSize()
                        .frame(minWidth: 58, alignment: .trailing)
                }
                .font(.caption)
                .help("\(key.name) · \(value)")
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("第 \(index + 1) 名，\(key.name)，\(value)")
            }
        }
    }

    @ViewBuilder
    private func rankBadge(_ index: Int) -> some View {
        let medalColor: Color? = switch index {
        case 0: Color(red: 0.92, green: 0.72, blue: 0.16)
        case 1: Color(red: 0.66, green: 0.72, blue: 0.80)
        case 2: Color(red: 0.80, green: 0.50, blue: 0.26)
        default: nil
        }
        if let medalColor {
            Text("\(index + 1)")
                .font(.caption2.bold().monospacedDigit())
                .foregroundStyle(.white)
                .frame(width: 18, height: 18)
                .background(medalColor, in: Circle())
        } else {
            Text("\(index + 1)")
                .monospacedDigit()
                .foregroundStyle(.secondary)
                .frame(width: 18, alignment: .center)
        }
    }
}

struct ShortcutRows: View {
    let uses: [ShortcutUse]
    var total: Int? = nil

    var body: some View {
        ForEach(uses) { use in
            let share = total.flatMap { count in
                count > 0 ? (Double(use.count) / Double(count)).formatted(.percent.precision(.fractionLength(1))) : nil
            }
            let value = "\(use.count.formatted()) 次" + (share.map { " · \($0)" } ?? "")
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text(use.shortcut.keys)
                    .fontWeight(.semibold)
                    .fixedSize(horizontal: true, vertical: false)
                    .padding(.horizontal, 5).padding(.vertical, 3)
                    .background(Color.primary.opacity(0.075), in: RoundedRectangle(cornerRadius: 5))
                Text(use.shortcut.title)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
                Spacer(minLength: 2)
                Text(value)
                    .monospacedDigit()
                    .fixedSize(horizontal: true, vertical: false)
            }
            .font(.callout)
            .help("\(use.shortcut.keys) \(use.shortcut.title) · \(value)")
            .accessibilityElement(children: .combine)
        }
    }
}

struct SettingsView: View {
    @AppStorage("weeklyTheme.visible.v1") private var showWeeklyTheme = true
    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    @ObservedObject var health: HealthReminderController
    @ObservedObject var theme: ThemeStore
    @ObservedObject var languageStore: LanguageStore
    @ObservedObject var controller: AppController
    var onOpenFriends: (() -> Void)? = nil
    @State private var startsAtLogin = SMAppService.mainApp.status == .enabled
    @State private var startupHint = ""
    @State private var removingPeer: ExternalDeviceSnapshot?
    @State private var settingsDiagnostic: ConnectionDiagnostic?
    @State private var endpointDraft: String?
    @State private var endpointNote = ""
    private var editedEndpoint: String { endpointDraft ?? friends.endpoint }
    @State private var testingConnection = false
    @State private var pendingImportData: Data?
    @State private var pendingImportPreview: LocalHistoryBackup?
    @State private var showImportModeAlert = false
    @State private var backupNotice = ""
    @State private var backupNoticeIsError = false
    @State private var checkingUpdate = false
    @State private var updateMessage = ""
    @State private var updateReleaseURL: URL?
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                appearanceCard

                HStack(alignment: .top, spacing: 16) {
                    VStack(alignment: .leading, spacing: 16) {
                        trackingSettingsCard
                        healthSettingsCard
                    }
                    .frame(maxWidth: .infinity)

                    VStack(alignment: .leading, spacing: 16) {
                        friendsSettingsCard
                        privacyNoticeCard
                        aboutCard
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .padding(22)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .sheet(
            isPresented: $showImportModeAlert,
            onDismiss: {
                pendingImportData = nil; pendingImportPreview = nil
            }
        ) {
            if let backup = pendingImportPreview { RestorePreview(store: activity, backup: backup, submit: performImport) }
        }
        .alert(
            L10n.t("移除外部设备快照？", "Remove device snapshot?"),
            isPresented: Binding(get: { removingPeer != nil }, set: { if !$0 { removingPeer = nil } }),
            presenting: removingPeer
        ) { peer in
            Button(L10n.t("取消", "Cancel"), role: .cancel) {}
            Button(L10n.t("移除", "Remove"), role: .destructive) { activity.removeExternalDevice(id: peer.id) }
        } message: { _ in
            Text(L10n.t("只影响本机展示。同步目录仍启用时可能再次导入。", "Only changes local views. Folder sync may import it again."))
        }
    }

    private var trackingSettingsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("统计", systemImage: "keyboard").font(.headline)

            TrackingStatusBanner(status: activity.status) {
                controller.toggleTrackingFromMenu()
            }

            if let warning = activity.permissionWarning {
                Text(warning)
                    .font(.caption)
                    .foregroundStyle(.orange)
            }

            Toggle(L10n.t("显示小组每周主题与纪念册", "Show weekly group theme and history"), isOn: $showWeeklyTheme)
            FloatingSettings(panel: controller.floating)
            InputCheck(store: activity) {
                controller.workspace.insightDays = 7
                controller.workspace.insight = .profile
            }
            Toggle("登录后启动", isOn: Binding(get: { startsAtLogin }, set: updateLogin))
            if !startupHint.isEmpty { Text(startupHint).font(.caption).foregroundStyle(.secondary) }
            Picker("菜单栏显示", selection: $controller.menuBarDisplayMode) {
                ForEach(MenuBarDisplayMode.allCases) { Text($0.rawValue).tag($0) }
            }
            HStack {
                Button(L10n.t("管理应用权限…","App permissions…")) { controller.openPrivacy("access", source:"access") }
                    .modifier(ToolReturnFocus(workspace:controller.workspace,id:"access"))
                Button(L10n.t("快捷键与时长…","Shortcuts and time…")) { controller.openPrivacy(source:"center") }
                    .modifier(ToolReturnFocus(workspace:controller.workspace,id:"center"))
            }
            Text("已收录 \(ShortcutCatalog.count) 个组合。每天的快捷键次数仅保存在本机。")
                .font(.caption).foregroundStyle(.secondary)
            Picker(L10n.t("标签工种主题", "Tag Role Theme"), selection: $activity.tagTheme) {
                ForEach(TagTheme.allCases) { Text($0.displayName).tag($0) }
            }
            Text(L10n.t("标签参考全部本机历史，最近 30 天权重更高。",
                        "Tags use all local history, weighing the last 30 days higher."))
                .font(.caption).foregroundStyle(.secondary)
            Divider()
            HStack(spacing: 8) {
                Text("本机设备名").font(.caption).foregroundStyle(.secondary)
                TextField("我的 Mac", text: $activity.deviceLabel)
                    .textFieldStyle(.roundedBorder)
            }
            if let issue = activity.archiveWarning {
                Text(issue).foregroundStyle(.orange)
                Button(L10n.t("重试归档", "Retry archive")) { activity.retryArchive() }
            }
            HStack {
                Button(L10n.t("数据检查", "Check history")) {
                    do {
                        let count = try activity.checkHistory()
                        backupNoticeIsError = count > 0
                        backupNotice = L10n.t(
                            "本机与归档重叠 \(count) 天，已检查日期、计数、时段与设备。",
                            "\(count) overlapping days. Dates, counters, slots and devices checked.")
                    } catch {
                        backupNoticeIsError = true;
                        backupNotice = L10n.t("数据校验未通过，原始记录已保留。", "Validation failed. Original records retained.")
                    }
                }
                if activity.hasRollback {
                    Button(L10n.t("预览回滚", "Preview rollback")) {
                        if let raw = try? activity.rollbackData() { prepareImport(raw) }
                    }
                }
            }
            Text("本机数据导出与备份（仅每日汇总，不含原始按键）")
                .font(.caption.weight(.medium))
            HStack(spacing: 8) {
                Button("导出 JSON 备份…") { exportJSONBackup() }
                Button("导入 JSON 备份…") { selectJSONBackup() }
                Button("导出 CSV 表格…") { exportCSVTable() }
            }
            Divider()
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Label(L10n.t("多设备同步目录（M2 自动合账）", "Multi-Device Sync Folder (Auto-Merge)"),
                          systemImage: "folder.badge.gearshape")
                        .font(.caption.weight(.semibold))
                    Spacer()
                    if activity.archivedYearsCount > 0 {
                        Text(L10n.t("冷归档 \(activity.archivedYearsCount) 年 / \(activity.archivedDayCount) 天",
                                    "Archived \(activity.archivedYearsCount)y / \(activity.archivedDayCount)d"))
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                }
                if let path = activity.syncFolderPath {
                    Text(path)
                        .font(.caption2.monospaced())
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .truncationMode(.middle)
                    HStack(spacing: 8) {
                        Button(L10n.t("立即同步", "Sync Now")) { activity.syncFolderNow() }
                        Button(L10n.t("更换目录…", "Change…")) { selectSyncFolder() }
                        Button(L10n.t("停止同步", "Stop"), role: .destructive) { activity.clearSyncFolder() }
                    }
                    if let syncedAt = activity.lastSyncAt {
                        Text(L10n.t("最近同步：\(syncedAt.formatted(.dateTime.hour().minute().second())) · 仅写入本机汇总，绝不混入好友榜",
                                    "Last sync: \(syncedAt.formatted(.dateTime.hour().minute().second())) · Isolated from Friends"))
                            .font(.caption2).foregroundStyle(.secondary)
                    }
                } else {
                    Text(L10n.t("指向 iCloud Drive / OneDrive / NAS 文件夹，自动写入 device-<id>.json 并合并其他设备快照。",
                                "Point to iCloud Drive / OneDrive / NAS to auto-sync device-<id>.json across devices."))
                        .font(.caption2).foregroundStyle(.secondary)
                    Button(L10n.t("选择同步目录…", "Choose Sync Folder…")) { selectSyncFolder() }
                }
                if let notice = activity.syncFolderNotice {
                    Text(notice).font(.caption2).foregroundStyle(.orange)
                }
            }
            if !activity.externalDevices.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Text("已合账的其他设备（仅本机合并展示，不上传好友榜）")
                        .font(.caption.weight(.medium))
                        .foregroundStyle(.secondary)
                    ForEach(activity.externalDevices) { ext in
                        HStack(spacing: 8) {
                            Text(ext.label).font(.caption.weight(.semibold))
                            if let platform = ext.platform {
                                Text(platform == "windows" ? "Win" : "Mac")
                                    .font(.caption2.weight(.semibold))
                                    .padding(.horizontal, 5).padding(.vertical, 1)
                                    .background(theme.current.primary.opacity(0.14), in: Capsule())
                            }
                            Text("\(ext.days.count) 天 · \(ext.totalPresses.formatted()) 键")
                                .font(.caption2.monospacedDigit())
                                .foregroundStyle(.secondary)
                            Spacer()
                            Button("移除",role:.destructive) { removingPeer=ext }
                            .font(.caption)
                        }
                        .padding(.horizontal, 8).padding(.vertical, 5)
                        .background(Color.primary.opacity(0.04), in: RoundedRectangle(cornerRadius: 6))
                    }
                }
            }
            if !backupNotice.isEmpty {
                Text(backupNotice)
                    .font(.caption)
                    .foregroundStyle(backupNoticeIsError ? .orange : .green)
            }
            Button(L10n.t("清除本机历史…","Clear local history…"), role: .destructive) { controller.openPrivacy("local", source:"local") }
                .modifier(ToolReturnFocus(workspace:controller.workspace,id:"local"))
            if let warning = activity.storageWarning {
                Text(warning).font(.caption).foregroundStyle(.orange)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 11))
        .overlay { RoundedRectangle(cornerRadius: 11).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private struct TrackingStatusBanner: View {
        let status: ActivityStore.Status
        let onToggle: () -> Void

        private var statusColor: Color {
            switch status {
            case .active: return .green
            case .paused: return .secondary
            case .unauthorized: return .orange
            case .unavailable: return .red
            }
        }

        private var statusTitle: String {
            switch status {
            case .active: return "正在统计本机键鼠输入"
            case .paused: return "统计已暂停（仍保留历史数据）"
            case .unauthorized: return "未授予「输入监控」系统权限"
            case .unavailable: return "输入监听暂不可用"
            }
        }

        private var statusDetail: String {
            switch status {
            case .active: return "MenuBar 下拉菜单中也可随时一键暂停或恢复。"
            case .paused: return "恢复后将重新开始累计今日与分时数据。"
            case .unauthorized: return "点击右侧「开启统计」前往系统设置授予输入监控权限。"
            case .unavailable: return "未能启动系统输入监听，请确认「输入监控」权限后点击重试。"
            }
        }

        private var buttonLabel: String {
            switch status {
            case .active: return "暂停统计"
            case .paused: return "恢复统计"
            case .unauthorized: return "开启统计"
            case .unavailable: return "重试监听"
            }
        }

        private var buttonIcon: String {
            switch status {
            case .active: return "pause.circle.fill"
            case .paused, .unauthorized: return "play.circle.fill"
            case .unavailable: return "arrow.clockwise.circle.fill"
            }
        }

        var body: some View {
            HStack(spacing: 12) {
                Circle()
                    .fill(statusColor)
                    .frame(width: 9, height: 9)
                VStack(alignment: .leading, spacing: 2) {
                    Text(statusTitle)
                        .font(.callout.weight(.semibold))
                    Text(statusDetail)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer(minLength: 8)
                Button(action: onToggle) {
                    Label(buttonLabel, systemImage: buttonIcon)
                }
                .buttonStyle(.borderedProminent)
            }
            .padding(11)
            .background(Color.primary.opacity(0.045), in: RoundedRectangle(cornerRadius: 10))
            .overlay {
                RoundedRectangle(cornerRadius: 10)
                    .strokeBorder(statusColor.opacity(0.28))
                    .allowsHitTesting(false)
            }
        }
    }

    private var healthSettingsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label(L10n.t("健康与护手轻目标", "Health & Daily Goals"), systemImage: "hand.raised.fill").font(.headline)
            HStack {
                Text(L10n.t("每日按键轻目标", "Daily Press Goal")).font(.callout)
                Spacer()
                Stepper(value: $activity.goals.dailyPressGoal, in: 1_000...50_000, step: 1_000) {
                    Text("\(activity.goals.dailyPressGoal.formatted())").monospacedDigit()
                }
            }
            HStack {
                Text(L10n.t("每日护手上限（温和提醒，不阻断输入）", "Hand-Care Cap (Gentle Nudge)")).font(.callout)
                Spacer()
                Stepper(value: $activity.goals.handCarePressCap, in: 5_000...100_000, step: 1_000) {
                    Text("\(activity.goals.handCarePressCap.formatted())").monospacedDigit()
                }
            }
            Divider()
            HStack {
                Toggle("连续输入护手提醒", isOn: $health.restReminderEnabled)
                Spacer()
                if health.restReminderEnabled {
                    Picker("间隔", selection: $health.restThresholdMinutes) {
                        Text("45 分钟").tag(45)
                        Text("60 分钟").tag(60)
                        Text("90 分钟").tag(90)
                    }
                    .labelsHidden()
                    .frame(width: 110)
                }
            }
            HStack {
                Toggle("晚间收工提醒", isOn: $health.lateNightEnabled)
                Spacer()
                if health.lateNightEnabled {
                    Picker("时间", selection: $health.lateNightHour) {
                        Text("21:00 后").tag(21)
                        Text("22:00 后").tag(22)
                        Text("23:00 后").tag(23)
                    }
                    .labelsHidden()
                    .frame(width: 110)
                }
            }
            Text("暂停统计、锁屏或休眠后会自动重置连续计时。").font(.caption).foregroundStyle(.secondary)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 11))
        .overlay { RoundedRectangle(cornerRadius: 11).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private var friendsSettingsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("好友榜", systemImage: "person.2.fill").font(.headline)
            if !friends.groups.isEmpty {
                ForEach(friends.groups) { session in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(session.membership.title)
                                .font(.callout.weight(.semibold))
                            if session.privacy.identityVerified, session.privacy.remote?.owner == true, !session.privacy.staleLeave {
                                Text("群主")
                                    .font(.caption2.weight(.medium))
                                    .padding(.horizontal, 6)
                                    .padding(.vertical, 2)
                                    .background(theme.current.primary.opacity(0.14), in: Capsule())
                            }
                            Spacer()
                            Text(friends.serviceOriginLabel(for: session.url))
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                        Text("昵称：\(session.membership.nickname)")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Button(L10n.t("管理共享与撤回…", "Sharing and withdrawal…")) { controller.openPrivacy("sharing", id:session.id, source:"sharing:"+session.id) }
                            .modifier(ToolReturnFocus(workspace:controller.workspace,id:"sharing:"+session.id))
                    }
                    .padding(10)
                    .background(Color.primary.opacity(0.045), in: RoundedRectangle(cornerRadius: 8))
                }
            }
            Divider()
            if FriendsServiceConfig.hasOfficialEndpoint {
                Picker("新小组服务模式", selection: $friends.serviceMode) {
                    ForEach(FriendsServiceMode.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
            }
            if !FriendsServiceConfig.hasOfficialEndpoint || friends.serviceMode == .custom {
                HStack(spacing: 8) {
                    TextField(L10n.t("服务地址","Server address"), text: Binding(
                        get:{ editedEndpoint }, set:{ endpointDraft = $0; settingsDiagnostic = nil; endpointNote = "" }
                    ))
                        .onAppear { activity.beginSensitive() }
                        .onDisappear { endpointDraft = nil; endpointNote = ""; activity.endSensitive() }
                        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didResignActiveNotification)) { _ in
                            endpointDraft = nil
                            settingsDiagnostic = nil
                            endpointNote = ""
                        }
                        .textFieldStyle(.roundedBorder)
                    Button(testingConnection ? "测试中…" : "测试连接") {
                        testingConnection = true
                        Task {
                            settingsDiagnostic = await friends.testConnection(to:editedEndpoint)
                            testingConnection = false
                        }
                    }
                    .disabled(testingConnection || editedEndpoint.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    Button(L10n.t("保存地址","Save address")) {
                        if friends.saveCustomEndpoint(editedEndpoint) {
                            endpointDraft = nil
                            endpointNote = L10n.t("地址已保存","Address saved")
                        } else {
                            endpointNote = L10n.t("地址无效，请检查协议及地址。","Check the address and protocol.")
                        }
                    }.disabled(testingConnection || endpointDraft == nil)
                }
                if !endpointNote.isEmpty {
                    Text(endpointNote).font(.caption)
                }
                Text("加入小组前填写好友榜服务地址。远程服务要求 HTTPS，本地联调填写 http://127.0.0.1:8765。")
                    .font(.caption).foregroundStyle(.secondary)
            } else {
                HStack {
                    Text("默认直连官方托管服务。")
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button(testingConnection ? "测试中…" : "测试连接") {
                        testingConnection = true
                        Task {
                            settingsDiagnostic = await friends.testConnection()
                            testingConnection = false
                        }
                    }
                    .disabled(testingConnection)
                }
            }
            if let settingsDiagnostic {
                Label(settingsDiagnostic.message,
                      systemImage: settingsDiagnostic.ok ? "checkmark.circle.fill" : "exclamationmark.triangle.fill")
                    .font(.caption)
                    .foregroundStyle(settingsDiagnostic.ok ? .green : .orange)
            }
            Text("逐键和快捷键次数仅保存在本机。").font(.caption).foregroundStyle(.secondary)
            if let notice = friends.notice { Text(notice).font(.caption).foregroundStyle(.orange) }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 11))
        .overlay { RoundedRectangle(cornerRadius: 11).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private var privacyNoticeCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("隐私与数据口径", systemImage: "lock.shield.fill").font(.headline)
            Text("• 应用统计默认关闭。主动开启后，仅在本机加密保存最少的软件身份、授权配置与每日汇总。逐键、快捷键和时长须另行授权。单独设置完全排除也会保存最少匹配规则。历史保留至手动清理，应用数据不上传、不进入个人导出。禁止保存或上传原始按键序列、逐次时间和坐标轨迹。")
            Text("• 统计日期统一按北京时间零点切分，仅计入应用运行且已授予系统「输入监控」权限的时段。")
            Text(L10n.t("• 暂停共享会保留旧成绩。撤回后本机立即停发，服务端删除以回执为准。","• Pausing keeps past scores. Withdrawal stops sending here. Server deletion requires a receipt."))
        }
        .font(.caption)
        .foregroundStyle(.secondary)
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 11))
        .overlay { RoundedRectangle(cornerRadius: 11).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private var cardSurface: Color {
        Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72)
    }

    private var appearanceCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label(languageStore.t("外观、主题与语言", "Appearance, Theme & Language"), systemImage: "paintpalette.fill").font(.headline)
                Spacer()
                Picker(languageStore.t("界面语言", "Language"), selection: $languageStore.language) {
                    ForEach(AppLanguage.allCases) { Text($0.label).tag($0) }
                }
                .labelsHidden()
                .frame(width: 120)
                Picker("外观模式", selection: $theme.appearance) {
                    ForEach(AppAppearance.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
                .labelsHidden()
                .frame(width: 220)
            }

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 132), spacing: 10)], spacing: 10) {
                ForEach(AppTheme.allCases) { item in
                    ThemeSwatchCard(item: item, selected: theme.current == item) {
                        theme.current = item
                    }
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 11))
    }

    private var aboutCard: some View {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0.0"
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label("版本与更新", systemImage: "arrow.down.circle").font(.headline)
                Spacer()
                Text("v\(version)").font(.caption.monospacedDigit()).foregroundStyle(.secondary)
            }
            HStack(spacing: 10) {
                Button(checkingUpdate ? "检查中…" : "检查更新") {
                    Task { await checkForUpdates(currentVersion: version) }
                }
                .disabled(checkingUpdate)
                if let url = updateReleaseURL {
                    Button("前往发布页") { NSWorkspace.shared.open(url) }
                        .buttonStyle(.borderedProminent)
                }
            }
            if !updateMessage.isEmpty {
                Text(updateMessage).font(.caption).foregroundStyle(.secondary)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 11))
        .overlay { RoundedRectangle(cornerRadius: 11).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private func selectSyncFolder() {
        let panel = NSOpenPanel()
        panel.canChooseFiles = false
        panel.canChooseDirectories = true
        panel.canCreateDirectories = true
        panel.allowsMultipleSelection = false
        guard let parent = NSApp.keyWindow, parent.attachedSheet == nil else { return }
        panel.beginSheetModal(for: parent) { response in
            guard response == .OK, let url = panel.url else { return }
            activity.configureSyncFolder(url: url, saveBookmark: true)
        }
    }

    private func exportJSONBackup() {
        backupNotice = ""
        backupNoticeIsError = false
        do {
            let data = try activity.exportBackupJSON()
            let panel = NSSavePanel()
            panel.allowedContentTypes = [.json]
            panel.nameFieldStringValue = "KeyMouseRank-backup-\(activity.today).json"
            guard let parent = NSApp.keyWindow, parent.attachedSheet == nil else { return }
            panel.beginSheetModal(for: parent) { response in
                guard response == .OK, let url = panel.url else { return }
                do {
                    try data.write(to: url, options: .atomic)
                    try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path)
                    backupNotice = "已导出备份：\(url.lastPathComponent)"
                } catch {
                    backupNoticeIsError = true
                    backupNotice = error.localizedDescription
                }
            }
        } catch {
            backupNoticeIsError = true
            backupNotice = "导出失败：\(error.localizedDescription)"
        }
    }

    private func selectJSONBackup() {
        backupNotice = ""
        backupNoticeIsError = false
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [.json]
        panel.allowsMultipleSelection = false
        guard let parent = NSApp.keyWindow, parent.attachedSheet == nil else { return }
        panel.beginSheetModal(for: parent) { response in
            guard response == .OK, let url = panel.url else { return }
            do {
                let data = try Data(contentsOf: url)
                prepareImport(data)
            } catch {
                backupNoticeIsError = true
                backupNotice = "无法读取备份文件。"
            }
        }
    }

    private func prepareImport(_ data: Data) {
        guard let preview = activity.inspectBackup(data) else {
            backupNoticeIsError = true
            backupNotice = L10n.t("版本不支持、日期或数据无效，已取消导入。", "Unsupported version or invalid backup. Import cancelled.")
            return
        }
        pendingImportData = data; pendingImportPreview = preview; showImportModeAlert = true
    }

    private func performImport(mode: BackupImportMode) {
        guard let data = pendingImportData else { return }
        pendingImportData = nil
        pendingImportPreview = nil
        do {
            let count = try activity.importBackupJSON(data, mode: mode)
            backupNoticeIsError = false
            backupNotice = "已成功导入 \(count) 天汇总记录。"
        } catch {
            backupNoticeIsError = true
            backupNotice = error.localizedDescription
        }
    }

    private func exportCSVTable() {
        backupNotice = ""
        backupNoticeIsError = false
        let csv = activity.exportSummaryCSV()
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.commaSeparatedText]
        panel.nameFieldStringValue = "KeyMouseRank-summary-\(activity.today).csv"
        guard let parent = NSApp.keyWindow, parent.attachedSheet == nil else { return }
        panel.beginSheetModal(for: parent) { response in
            guard response == .OK, let url = panel.url else { return }
            do {
                try Data(csv.utf8).write(to: url, options: .atomic)
                backupNotice = "已导出 CSV：\(url.lastPathComponent)"
            } catch {
                backupNoticeIsError = true
                backupNotice = "导出失败：\(error.localizedDescription)"
            }
        }
    }

    private func checkForUpdates(currentVersion: String) async {
        checkingUpdate = true
        updateMessage = ""
        updateReleaseURL = nil
        defer { checkingUpdate = false }
        guard let endpoint = Bundle.main.object(forInfoDictionaryKey: "ReleaseMetadataURL") as? String,
              let url = URL(string: endpoint), url.scheme == "https", url.host != nil else {
            updateMessage = "更新服务尚未配置。"
            return
        }
        do {
            let release = try await ReleaseMetadata.fetch(url)
            if Self.isVersionNewer(release.tag_name, than: currentVersion) {
                guard let releaseURL = URL(string: release.html_url), releaseURL.scheme == url.scheme,
                      (releaseURL.host == url.host || ReleaseMetadata.githubRelease(location: release.html_url)?.tag_name == release.tag_name),
                      releaseURL.user == nil, releaseURL.password == nil else {
                    updateMessage = "发布页地址无效。"
                    return
                }
                updateMessage = "发现新版本 \(release.tag_name)（当前 v\(currentVersion)）"
                updateReleaseURL = releaseURL
            } else {
                updateMessage = "当前已是最新版本（v\(currentVersion)）。"
            }
        } catch {
            updateMessage = "检查更新失败，请检查网络连接。"
        }
    }

    private static func isVersionNewer(_ remote: String, than local: String) -> Bool {
        func parts(_ text: String) -> [Int] {
            let cleaned = text.trimmingCharacters(in: .whitespacesAndNewlines)
                .replacingOccurrences(of: #"^[vV]"#, with: "", options: .regularExpression)
                .split(separator: "-", maxSplits: 1).first.map(String.init) ?? ""
            return cleaned.split(separator: ".").map { Int($0) ?? 0 }
        }
        let r = parts(remote)
        let l = parts(local)
        let count = max(r.count, l.count)
        for index in 0..<count {
            let rv = index < r.count ? r[index] : 0
            let lv = index < l.count ? l[index] : 0
            if rv != lv { return rv > lv }
        }
        return false
    }

    private func updateLogin(_ enabled: Bool) {
        do {
            if enabled { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() }
            let state = SMAppService.mainApp.status
            startsAtLogin = state == .enabled || state == .requiresApproval
            startupHint = state == .requiresApproval ? "请在系统设置的「登录项」中确认。" : ""
        } catch {
            startupHint = "无法更改登录项，请在系统设置中检查。"
        }
    }
}

private struct ThemeSwatchCard: View {
    let item: AppTheme
    let selected: Bool
    let action: () -> Void
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 5) {
                    ForEach(item.previewColors.indices, id: \.self) { index in
                        Circle()
                            .fill(item.previewColors[index])
                            .frame(width: 12, height: 12)
                    }
                    Spacer()
                    if selected {
                        Image(systemName: "checkmark.circle.fill")
                            .font(.caption)
                            .foregroundStyle(item.primary)
                    }
                }
                Text(item.rawValue)
                    .font(.callout.weight(.semibold))
                    .foregroundStyle(.primary)
                Text(item.subtitle)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            .padding(10)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(item.cardGradient(accent: item.primary, colorScheme: colorScheme),
                        in: RoundedRectangle(cornerRadius: 9))
            .overlay {
                RoundedRectangle(cornerRadius: 9)
                    .strokeBorder(selected ? item.primary : Color.primary.opacity(0.10),
                                  lineWidth: selected ? 2 : 1)
            }
        }
        .buttonStyle(.plain)
    }
}
