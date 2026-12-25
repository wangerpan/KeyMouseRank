import SwiftUI
import WebKit
import UniformTypeIdentifiers

struct PrivacyRoute: Equatable {
    var page: String
    var id: String?
    var metric: String?
    var focus: String?
    var completionDay: String?
    // Only explicit navigation gets an ID. Dashboard ticks keep the same home surface.
    var navigationID: UUID?
}

struct PrivacyPanel: View {
    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    let controller: AppController
    let theme: AppTheme
    let route: PrivacyRoute
    @Environment(\.colorScheme) private var scheme
    @State private var height: CGFloat = 176
    var body: some View {
        PrivacyBrowser(controller: controller, route: route, accent: theme.primary, dark: scheme == .dark,
                       english: L10n.isEnglish, revision: activity.privacyRevision,
                       measuredHeight: $height)
            .id("\(route.page == "home")-\(L10n.isEnglish)")
            .frame(height: route.page == "home" ? height : nil)
            .frame(maxWidth: .infinity, maxHeight: route.page == "home" ? height : .infinity)
    }
}

// This view has its own ephemeral origin. Never load the share editor, filesystem or remote pages.
private struct PrivacyBrowser: NSViewRepresentable {
    let controller: AppController
    let route: PrivacyRoute
    let accent: Color
    let dark: Bool
    let english: Bool
    let revision: Int
    @Binding var measuredHeight: CGFloat

    // Only immutable bundle resources are shared. Nonces, website
    // storage, handlers and all user data stay scoped to the current surface.
    private static let resources = ["css", "js"].reduce(into: [String: String]()) { result, ext in
        guard let url = Bundle.main.url(forResource: "privacy", withExtension: ext) else { return }
        result[ext] = try? String(contentsOf: url, encoding: .utf8)
    }
    private static let weeklyScripts = ["art","weeks"].compactMap { name -> String? in
        guard let url = Bundle.main.url(forResource:name, withExtension:"js") else { return nil }
        return try? String(contentsOf:url, encoding:.utf8)
    }.joined(separator:"\n;\n")
    func makeCoordinator() -> Bridge { Bridge(self) }
    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "privacy")
        let web = WKWebView(frame: .zero, configuration: config)
        web.allowsBackForwardNavigationGestures = false
        web.setValue(false, forKey: "drawsBackground")
        web.navigationDelegate = context.coordinator
        context.coordinator.web = web
        do {
            func resource(_ ext: String) throws -> String {
                guard let text = Self.resources[ext] else { throw PrivacyFailure.unavailable }
                return text
            }
            let nonce = UUID().uuidString
            let html = """
            <!doctype html><html lang="\(english ? "en" : "zh-CN")"><head>
            <meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; script-src 'nonce-\(nonce)'">
            <style>body{margin:0;padding:\(route.page == "home" ? 0 : 18)px;font:14px -apple-system;color-scheme:\(dark ? "dark" : "light")}
            \(try resource("css"))</style></head><body><div id="app"></div>
            <script nonce="\(nonce)">\(route.page == "home" ? "" : Self.weeklyScripts)
            \(try resource("js"))</script></body></html>
            """
            web.loadHTMLString(html, baseURL: nil)
        } catch {
            web.loadHTMLString("<p>无法载入本机隐私中心。 Privacy resources unavailable.</p>", baseURL: nil)
        }
        return web
    }
    func updateNSView(_ view: WKWebView, context: Context) {
        let previous = context.coordinator.owner
        context.coordinator.owner = self
        if route != previous.route {
            if previous.route.page != "home" {
                ShareWindow.closeWeekly()
                controller.activity.privacy.discardDrafts()
            }
            if context.coordinator.ready { context.coordinator.mount(view) }
        } else {
            if dark != previous.dark || accent != previous.accent { context.coordinator.updateAppearance() }
            if revision != previous.revision { context.coordinator.refresh() }
        }
    }
    static func dismantleNSView(_ view: WKWebView, coordinator: Bridge) {
        if coordinator.owner.route.page != "home" { ShareWindow.closeWeekly() }
        coordinator.active = false
        coordinator.activeMenu?.cancelTracking()
        if let observer = coordinator.inactiveObserver { NotificationCenter.default.removeObserver(observer) }
        coordinator.timer?.invalidate()
        view.stopLoading()
        view.evaluateJavaScript("window.panel?.destroy()")
        view.configuration.userContentController.removeScriptMessageHandler(forName: "privacy", contentWorld: .page)
        view.navigationDelegate = nil
        if coordinator.owner.route.page != "home" { coordinator.owner.controller.activity.privacy.discardDrafts() }
    }

    @MainActor
    final class Bridge: NSObject, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
        var owner: PrivacyBrowser
        weak var web: WKWebView?
        var active = true
        var ready = false
        var surface = UUID().uuidString
        var timer: Timer?
        var inactiveObserver: NSObjectProtocol?
        weak var activeMenu: NSMenu?
        private var chosenItem = -1
        @objc private func selectItem(_ sender: NSMenuItem) { chosenItem = sender.tag }
        func updateAppearance() {
            guard active, ready, let web, let rgb = NSColor(owner.accent).usingColorSpace(.sRGB) else { return }
            let color = "rgb(\(Int((rgb.redComponent*255).rounded())),\(Int((rgb.greenComponent*255).rounded())),\(Int((rgb.blueComponent*255).rounded())))"
            web.callAsyncJavaScript("""
                document.documentElement.style.setProperty('--primary', accent);
                document.body.style.colorScheme = dark ? 'dark' : 'light';
                window.panel?.appearance(dark);
                """, arguments:["accent":color,"dark":owner.dark], in:nil, in:.page, completionHandler:nil)
        }
        init(_ owner: PrivacyBrowser) { self.owner = owner }
        func refresh() {
            guard active, web?.window?.isVisible == true else { return }
            web?.evaluateJavaScript("window.panel?.refresh()")
        }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.request.url?.absoluteString == "about:blank" && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
        }
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            guard active else { return }
            ready = true
            mount(webView)
        }
        func mount(_ webView: WKWebView) {
            surface = UUID().uuidString
            if owner.route.page != "home" {
                owner.controller.workspace.toolBack = { [weak self] in
                    guard let self, self.active else { return }
                    self.web?.evaluateJavaScript("window.panel?.back()")
                }
            }
            if inactiveObserver == nil {
                inactiveObserver = NotificationCenter.default.addObserver(forName: NSWindow.didResignKeyNotification, object: nil, queue: .main) { [weak self] event in
                    MainActor.assumeIsolated {
                        guard let self, self.active, let window = event.object as? NSWindow, window === self.web?.window else { return }
                        self.web?.evaluateJavaScript("window.panel?.clearNames()")
                    }
                }
            }
            var options: [String: Any] = ["nativeBar":true,"platform":"mac","page":owner.route.page, "dark":owner.dark, "en":owner.english, "surface":surface]
            options["id"] = owner.route.id
            options["metric"] = owner.route.metric
            options["focus"] = owner.route.focus
            if owner.route.page == "tasks", let day = owner.route.completionDay {
                options["from"] = day
                options["to"] = day
            }
            webView.callAsyncJavaScript("""
                const node = document.getElementById('app');
                window.panel?.destroy();
                window.panelSize?.disconnect();
                const send = r => window.webkit.messageHandlers.privacy.postMessage({...r, surface:options.surface});
                window.panel = mountKMRPrivacy(node, options, send);
                if (options.page === 'home') {
                  window.panelSize = new ResizeObserver(() => send({action:'size',height:Math.ceil(node.getBoundingClientRect().height)}));
                  window.panelSize.observe(node);
                } else {
                  window.scrollTo(0,0);
                }
                """, arguments: ["options":options], in: nil, in: .page, completionHandler: nil)
            updateAppearance()
            timer?.invalidate()
            timer = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in
                MainActor.assumeIsolated {
                    if self?.web?.window?.occlusionState.contains(.visible) == true { self?.refresh() }
                }
            }
        }
        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                                   replyHandler: @escaping (Any?, String?) -> Void) {
            let host = owner.controller, token = surface
            guard active, message.webView === web, message.frameInfo.isMainFrame,
                  !host.activity.sessionHidden, !host.activity.presentation,
                  var request = message.body as? [String: Any], request.removeValue(forKey: "surface") as? String == token,
                  let action = request["action"] as? String else {
                replyHandler(nil, "Unavailable"); return
            }
            switch action {
            case "modal":
                if owner.route.page != "home", host.workspace.privacy == owner.route {
                    host.workspace.toolModal = request["open"] as? Bool == true
                }
            case "header":
                if owner.route.page != "home", host.workspace.privacy == owner.route,
                   let page = request["page"] as? String { host.workspace.visibleTool = page }
            case "confirmReveal":
                guard owner.route.page == "home", let window = web?.window, window.isKeyWindow, window.attachedSheet == nil else {
                    replyHandler(false,nil); return
                }
                let alert = NSAlert()
                alert.messageText = L10n.t("临时显示应用名称？","Show app names temporarily?")
                alert.informativeText = L10n.t("仅在当前排行显示。切换指标、离开页面、窗口失焦或紧急隐藏时会收起。","Names appear in this ranking until you switch metrics, leave, hide or change windows.")
                alert.addButton(withTitle:L10n.t("取消","Cancel")).keyEquivalent = "\u{1b}"
                alert.addButton(withTitle:L10n.t("临时显示","Show names")).keyEquivalent = "\r"
                alert.beginSheetModal(for:window) { [weak self] response in
                    replyHandler(response == .alertSecondButtonReturn && self?.active == true && self?.surface == token && NSApp.isActive, nil)
                }
                return
            case "menu":
                guard let web, let rows = request["items"] as? [[String:Any]], rows.count <= 12,
                      let x = request["x"] as? Double, let y = request["y"] as? Double else { replyHandler(-1,nil); return }
                let menu = NSMenu()
                menu.autoenablesItems = false
                for (i,row) in rows.enumerated() {
                    guard let label = row["label"] as? String else { continue }
                    let item = menu.addItem(withTitle:label,action:#selector(selectItem(_:)),keyEquivalent:"")
                    item.target = self
                    item.tag = i
                    item.isEnabled = row["disabled"] as? Bool != true
                }
                chosenItem = -1
                activeMenu = menu
                let point = NSPoint(x:max(0,x-menu.size.width),y:web.isFlipped ? y : web.bounds.height-y)
                menu.popUp(positioning:nil,at:point,in:web)
                activeMenu = nil
                replyHandler(active && token == surface && !host.activity.presentation && !host.activity.sessionHidden ? chosenItem : -1,nil)
                return
            case "size":
                if let height = request["height"] as? Int, height > 0 && height < 3000 {
                    if owner.measuredHeight != CGFloat(height + 2) { owner.measuredHeight = CGFloat(height + 2) }
                }
            case "weekShare":
                guard host.workspace.visibleTool == "weekly", owner.route.page != "home",
                      let start = request["from"] as? String, let end = request["to"] as? String,
                      request["history"] as? Int == host.activity.historyRevision,
                      let data = try? host.activity.weeklyProjection(start, end)
                else { replyHandler(nil,"Stale"); return }
                ShareWindow.present(ShareView(activity:host.activity, theme:host.theme.current,
                    template:"localWeek", weeklyData:data, reportRange:[start,end]))
            case "weekClose": ShareWindow.closeWeekly()
            case "hide": host.emergencyHide()
            case "friends": host.open(.friends)
            case "settings": host.open(.settings)
            case "pause": host.choosePause()
            case "resetDone": host.open(.today)
            case "navigate":
                guard let page = request["page"] as? String else { replyHandler(nil,"Invalid page"); return }
                if page == "tasks", let day=request["from"] as? String {
                    guard request["to"] as? String == day, TaskReview.day(day) != nil, day <= RankDay.key()
                        else { replyHandler(nil,"Invalid day"); return }
                    host.openPrivacy(page, homeFocus:request["focus"] as? String, completionDay:day)
                } else {
                    host.openPrivacy(page, id:request["id"] as? String, metric:request["metric"] as? String,
                                     homeFocus:request["focus"] as? String)
                }
            case "back": host.workspace.privacy = nil
            default:
                Task { @MainActor [weak self] in
                    do {
                        guard self?.active == true, self?.surface == token else { throw PrivacyFailure.denied }
                        var selection: URL?
                        if action == "pick" {
                            try host.activity.privacy.validate(request)
                            guard let window = self?.web?.window, window.attachedSheet == nil,
                                  host.activity.privacy.state.wipePending == nil else { throw PrivacyFailure.denied }
                            let picker = NSOpenPanel()
                            picker.canChooseDirectories = false
                            picker.allowedContentTypes = [.applicationBundle]
                            picker.directoryURL = URL(fileURLWithPath:"/Applications")
                            if await picker.beginSheetModal(for:window) == .OK { selection = picker.url }
                            guard self?.active == true, self?.surface == token, self?.web?.window === window else {
                                throw PrivacyFailure.outdated
                            }
                        }
                        let result = try await host.activity.privacyRequest(request, friends: host.friends, selectedApplication:selection)
                        guard self?.active == true, self?.surface == token else { throw PrivacyFailure.denied }
                        replyHandler(result, nil)
                    } catch {
                        if action == "group" {
                            let reason = error.localizedDescription
                            let marker = reason.contains("北京时间次日") ? "dayConflict" :
                                reason.contains("正在同步") ? "syncBusy" :
                                reason.contains("升级好友榜") ? "oldService" : "unconfirmed"
                            replyHandler(nil,marker)
                            return
                        }
                        replyHandler(nil, (error as? PrivacyFailure)?.localizedDescription ??
                                     L10n.t("未完成，请重新核对", "Action incomplete. Review and retry."))
                    }
                }
                return
            }
            replyHandler(NSNull(), nil)
        }
    }
}

struct PrivacyCurtain: View {
    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    @State private var asking = false
    @State private var frozen: Int?
    var body: some View {
        VStack(spacing: 18) {
            Image(systemName: "eye.slash.fill").font(.largeTitle)
            if activity.sessionHidden {
                Text(L10n.t("会话已锁定", "Session locked"))
            } else {
                Text(L10n.t("演示保护中", "Presentation protection")).font(.title)
                Text("\(frozen ?? activity.current.presses) " + (frozen == nil
                     ? L10n.t("次按键 · 实时更新", "key presses · live")
                     : L10n.t("次按键 · 数字已冻结", "key presses · display frozen")))
                Button(frozen == nil ? L10n.t("冻结显示数字", "Freeze display") : L10n.t("实时更新数字", "Show live total")) {
                    frozen = frozen == nil ? activity.current.presses : nil
                }
                Text(activity.status == .active ? L10n.t("统计仍在继续", "Counting continues") : L10n.t("当前未新增统计", "Counting stopped"))
                if activity.privacy.blocked { Text(L10n.t("保护状态待核对", "Review protection")).foregroundStyle(.orange) }
                if friends.privacyAvailable {
                    let pending = friends.groups.reduce(0) { $0 + $1.privacy.pending.count }
                    let unknown = friends.groups.filter { group in
                        let p = group.privacy
                        return !p.identityVerified || p.staleLeave || p.blocked || p.unsaved ||
                            (!group.sharing && p.remote?.sharing == true && p.pending.isEmpty) ||
                            p.remote?.sharing == nil || p.remote?.challengeSharing == nil || p.remote?.sharePlatform == nil
                    }.count
                    Text(L10n.t("待撤回 \(pending) 项 · 待核对 \(unknown) 组 · 未确认移除 \(friends.unconfirmedRemovals) 组",
                                "\(pending) pending withdrawals · \(unknown) to verify · \(friends.unconfirmedRemovals) unconfirmed removals"))
                } else {
                    Text(L10n.t("小组共享状态待核对", "Group sharing status unknown")).foregroundStyle(.orange)
                }
                if !activity.presentationPaused {
                    Button(L10n.t("同时暂停全部", "Pause counting too")) { activity.presentPrivately(true, pause: true) }
                }
                Button(L10n.t("退出演示保护", "End protection")) { asking = true }
                    .alert(L10n.t("退出保护并返回匿名首页？", "Return to anonymous home?"), isPresented: $asking) {
                        Button(L10n.t("取消", "Cancel"), role: .cancel) {}
                        Button(L10n.t("退出保护", "End protection"), role: .destructive) { activity.presentPrivately(false) }
                    }
                Text(L10n.t("只遮挡本应用，不影响其他窗口或已导出的文件。", "Only protects this app. Other apps and saved files remain visible."))
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
        .onAppear { frozen = activity.current.presses }
        .onChange(of: activity.sessionHidden) { hidden in
            if hidden { asking = false; frozen = activity.current.presses }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
