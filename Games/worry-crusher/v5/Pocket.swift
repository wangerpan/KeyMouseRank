import AppKit
import WebKit

// Small, self-contained prototype. No access to the main app, global input, or the network.
final class PocketWindow: NSWindow {
    override var canBecomeKey: Bool { true }
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        if event.modifierFlags.intersection([.command, .option, .control, .shift]) == .command {
            switch event.charactersIgnoringModifiers {
            case "w", "q": close(); return true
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
final class Pocket: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    let panel = PocketWindow(contentRect: NSRect(x: 0, y: 0, width: 340, height: 180),
                             styleMask: .borderless, backing: .buffered, defer: false)
    private let grip = Grip(frame: NSRect(x: 129, y: 152, width: 77, height: 25))
    private var view: Surface!
    private var mode = ""
    private var corner: NSPoint?
    private let page = Bundle.main.url(forResource: "desk", withExtension: "html")!

    func applicationDidFinishLaunching(_ notification: Notification) {
        load()
        panel.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func load() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "desk")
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
        panel.contentView = view
        view.addSubview(grip)
        grip.toolTip = "拖动到顺手的位置"
        display("work")
        view.loadFileURL(page, allowingReadAccessTo: page)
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
            panel.title = "烦恼粉碎机 · 还是第一版好"
            panel.contentMinSize = NSSize(width: 625, height: 462)
            panel.setContentSize(NSSize(width: min(1200, area.width * 0.91), height: min(760, area.height * 0.88)))
            panel.center()
        } else {
            panel.contentMinSize = .zero
            panel.styleMask = .borderless
            panel.level = .floating
            panel.hasShadow = false
            let p = corner ?? NSPoint(x: area.maxX - 24, y: area.minY + 22)
            let size = mode == "work" ? NSSize(width: 340, height: 180) : NSSize(width: 132, height: 98)
            let origin = NSPoint(x: min(area.maxX - size.width, max(area.minX, p.x - size.width)),
                                 y: min(area.maxY - size.height, max(area.minY, p.y)))
            panel.setFrame(NSRect(origin: origin, size: size), display: true)
        }
        panel.makeFirstResponder(view)
    }

    func userContentController(_ controller: WKUserContentController, didReceive msg: WKScriptMessage) {
        guard msg.webView === view, msg.frameInfo.isMainFrame, let value = msg.body as? String else { return }
        switch value {
        case "work", "folded", "play": display(value)
        case "quit": panel.close()
        default: break
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let ok = action.targetFrame?.isMainFrame == true && action.request.url?.standardizedFileURL == page.standardizedFileURL
        decisionHandler(ok ? .allow : .cancel)
    }

    func windowDidResignKey(_ notification: Notification) {
        view.evaluateJavaScript("window.deskPark?.()")
    }
    func windowDidBecomeKey(_ notification: Notification) {
        view.evaluateJavaScript("window.deskResume?.()")
    }
    func windowWillClose(_ notification: Notification) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "desk")
        NSApp.terminate(nil)
    }
}

#if !POCKET_TEST
@main struct Launch {
    @MainActor static func main() {
        let app = NSApplication.shared
        let host = Pocket()
        app.delegate = host
        withExtendedLifetime(host) { app.run() }
    }
}
#endif
