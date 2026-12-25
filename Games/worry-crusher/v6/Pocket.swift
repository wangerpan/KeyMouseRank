import AppKit
import WebKit

// Shared native surface. The embedding client owns session policy, never the game state.
final class PocketWindow: NSWindow {
    override var canBecomeKey: Bool { true }
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        if event.modifierFlags.intersection([.command, .option, .control, .shift]) == .command {
            switch event.charactersIgnoringModifiers {
            case "w": close(); return true
            #if POCKET_STANDALONE
            case "q": close(); return true
            #endif
            case "m" where styleMask.contains(.miniaturizable): miniaturize(nil); return true
            default: break
            }
        }
        return super.performKeyEquivalent(with: event)
    }
}

private final class Grip: NSView {
    override func resetCursorRects() { addCursorRect(bounds, cursor: .openHand) }
    override func mouseDown(with event: NSEvent) { window?.performDrag(with: event) }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

private final class Surface: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) { menu.removeAllItems() }
}

@MainActor
final class Pocket: NSObject, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    let panel = PocketWindow(contentRect: NSRect(x: 0, y: 0, width: 374, height: 208),
                             styleMask: .borderless, backing: .buffered, defer: false)
    private let grip = Grip(frame: NSRect(x: 143, y: 177, width: 88, height: 25))
    private var view: Surface!
    private let frost = NSVisualEffectView()
    private let valid = ["clear", "frost", "full"]
    private var timer: Timer?
    private var probing = false
    private var passes = false
    private var revision = 0
    private var lastPoint: NSPoint?
    private var lastCheck = 0.0
    private var mode = ""
    private var corner: NSPoint?
    private let page: URL?
    private var preferenceKey: String { onEvent == nil ? "background." : "worryCrusher.background." }
    private var active = true
    var onFocus: ((Bool) -> Void)?
    var onClose: (() -> Void)?
    var onEvent: ((String) -> Void)?

    init(page: URL?) {
        self.page = page
        super.init()
    }

    func present() {
        if panel.isMiniaturized { panel.deminiaturize(nil) }
        panel.makeKeyAndOrderFront(nil)
        if active {
            panel.makeFirstResponder(view)
            view.evaluateJavaScript("window.deskWake?.()")
        }
    }

    private func injectPreferences(_ controller: WKUserContentController) {
        controller.removeAllUserScripts()
        let preferences = ["work", "play"].reduce(into: [String: String]()) { table, key in
            if let name = UserDefaults.standard.string(forKey: preferenceKey + key), valid.contains(name) {
                table[key] = name
            }
        }
        if let bytes = try? JSONSerialization.data(withJSONObject: preferences),
           let json = String(data: bytes, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: "window.pocketPrefs=" + json,
                injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
    }

    func load() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "desk")
        if onEvent != nil { config.userContentController.add(self, name: "crusher") }
        injectPreferences(config.userContentController)
        view = Surface(frame: panel.contentView!.bounds, configuration: config)
        view.navigationDelegate = self
        view.setValue(false, forKey: "drawsBackground")
        panel.delegate = self
        panel.isReleasedWhenClosed = false
        panel.isRestorable = false
        panel.title = "松口气"
        panel.hasShadow = false
        panel.backgroundColor = .clear
        panel.isOpaque = false
        let container = panel.contentView!
        frost.frame = container.bounds
        frost.autoresizingMask = [.width, .height]
        frost.blendingMode = .behindWindow
        frost.material = .hudWindow
        frost.state = .active
        frost.wantsLayer = true
        frost.layer?.masksToBounds = true
        frost.isHidden = true
        container.addSubview(frost)
        view.autoresizingMask = [.width, .height]
        container.addSubview(view)
        grip.autoresizingMask = [.minYMargin]
        container.addSubview(grip)
        grip.toolTip = "拖动到顺手的位置"
        display("work")
        guard let page else { onEvent?("failed"); return }
        let scope = onEvent == nil ? page : page.deletingLastPathComponent()
        view.loadFileURL(page, allowingReadAccessTo: scope)
    }

    private func display(_ requested: String) {
        if requested == mode { return }
        let area = (panel.screen ?? NSScreen.main)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1200, height: 800)
        if mode == "work" || mode == "folded" {
            corner = NSPoint(x: panel.frame.maxX, y: panel.frame.minY)
        }
        mode = requested
        grip.isHidden = mode != "work"
        if mode == "play" {
            panel.level = .normal
            panel.styleMask = [.titled, .closable, .miniaturizable, .resizable]
            panel.hasShadow = true
            panel.title = "烦恼粉碎机"
            panel.contentMinSize = NSSize(width: 625, height: 462)
            panel.setContentSize(NSSize(width: min(1200, area.width * 0.91), height: min(760, area.height * 0.88)))
            panel.center()
        } else {
            panel.contentMinSize = .zero
            panel.styleMask = .borderless
            panel.level = .floating
            panel.hasShadow = false
            let p = corner ?? NSPoint(x: area.maxX - 24, y: area.minY + 22)
            let size = mode == "work" ? NSSize(width: 374, height: 208) : NSSize(width: 132, height: 98)
            let origin = NSPoint(x: min(area.maxX - size.width, max(area.minX, p.x - size.width)),
                                 y: min(area.maxY - size.height, max(area.minY, p.y)))
            panel.setFrame(NSRect(origin: origin, size: size), display: true)
        }
        panel.makeFirstResponder(view)
    }

    private func configure(_ background: String, _ pass: Bool) {
        frost.isHidden = background != "frost" || mode == "folded"
        frost.layer?.cornerRadius = mode == "work" ? 20 : 0
        panel.hasShadow = mode == "play" && background != "clear"
        passes = pass && (background == "clear" || mode == "folded")
        revision += 1
        lastPoint = nil
        panel.ignoresMouseEvents = false
        timer?.invalidate()
        timer = nil
        if passes {
            let t = Timer(timeInterval: 1.0 / 40, repeats: true) { [weak self] _ in
                MainActor.assumeIsolated { self?.probe() }
            }
            RunLoop.main.add(t, forMode: .common)
            timer = t
        }
    }

    // Only probe the pointer inside our own content. Never release a captured drag.
    private func probe() {
        guard passes, !probing, panel.isVisible, !panel.isMiniaturized else { return }
        let here = panel.mouseLocationOutsideOfEventStream
        let p = view.convert(here, from: nil)
        guard view.bounds.contains(p) else {
            lastPoint = nil
            if panel.ignoresMouseEvents { panel.ignoresMouseEvents = false }
            return
        }
        if NSEvent.pressedMouseButtons != 0 { return }
        if !grip.isHidden && grip.frame.contains(here) {
            panel.ignoresMouseEvents = false
            lastPoint = nil
            return
        }
        let now = ProcessInfo.processInfo.systemUptime
        if lastPoint == p && now - lastCheck < 0.13 { return }
        lastPoint = p
        lastCheck = now
        probing = true
        let version = revision
        let y = view.isFlipped ? p.y : view.bounds.height - p.y
        view.evaluateJavaScript("window.deskProbe?.(\(p.x),\(y))") { [weak self] answer, _ in
            guard let self else { return }
            self.probing = false
            guard self.revision == version, self.passes, NSEvent.pressedMouseButtons == 0 else { return }
            self.panel.ignoresMouseEvents = (answer as? Bool) == false
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive msg: WKScriptMessage) {
        guard active, msg.webView === view, msg.frameInfo.isMainFrame else { return }
        if msg.name == "crusher" {
            if let str = msg.body as? String { onEvent?(str) }
            return
        }
        guard msg.name == "desk" else { return }
        if msg.body as? String == "quit" { panel.close(); return }
        guard let config = msg.body as? [String: Any],
              let next = config["mode"] as? String, ["work","play","folded"].contains(next),
              let bg = config["bg"] as? String, valid.contains(bg) else { return }
        display(next)
        if config["save"] as? Bool == true && next != "folded" {
            UserDefaults.standard.set(bg, forKey: preferenceKey + next)
            injectPreferences(controller)
        }
        configure(bg, config["pass"] as? Bool ?? true)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let ok = active && webView === view && action.targetFrame?.isMainFrame == true && action.request.url?.standardizedFileURL == page?.standardizedFileURL
        decisionHandler(ok ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if active { onEvent?("failed") }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if active { onEvent?("failed") }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if active { onEvent?("failed") }
    }

    func pause() {
        if active { view.evaluateJavaScript("window.deskPark?.()") }
    }
    func windowDidResignKey(_ notification: Notification) { onFocus?(false); pause() }
    func windowWillMiniaturize(_ notification: Notification) { onFocus?(false); pause() }
    func windowDidBecomeKey(_ notification: Notification) {
        onFocus?(true)
        if active { view.evaluateJavaScript("window.deskResume?.()") }
    }

    private func dispose() {
        guard active else { return }
        active = false
        timer?.invalidate()
        passes = false
        revision += 1
        panel.ignoresMouseEvents = false
        view.navigationDelegate = nil
        let controller = view.configuration.userContentController
        for name in ["desk", "crusher"] { controller.removeScriptMessageHandler(forName: name) }
        view.stopLoading()
    }

    func showFailure(_ message: String) {
        dispose()
        display("play")
        panel.isOpaque = true
        panel.backgroundColor = .windowBackgroundColor
        let label = NSTextField(wrappingLabelWithString: message)
        label.alignment = .center
        let container = NSView()
        panel.contentView = container
        container.addSubview(label)
        label.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([label.centerXAnchor.constraint(equalTo: container.centerXAnchor),
                                     label.centerYAnchor.constraint(equalTo: container.centerYAnchor)])
    }

    func windowWillClose(_ notification: Notification) {
        onFocus?(false)
        dispose()
        panel.delegate = nil
        panel.contentView = nil
        onClose?()
    }
}

#if POCKET_STANDALONE
@main @MainActor final class Launch: NSObject, NSApplicationDelegate {
    private let surface = Pocket(page: Bundle.main.url(forResource: "desk", withExtension: "html"))
    func applicationDidFinishLaunching(_ notification: Notification) {
        surface.onClose = { NSApp.terminate(nil) }
        surface.load()
        surface.present()
        NSApp.activate(ignoringOtherApps: true)
    }

    @MainActor static func main() {
        let app = NSApplication.shared
        let host = Launch()
        app.delegate = host
        withExtendedLifetime(host) { app.run() }
    }
}
#endif
