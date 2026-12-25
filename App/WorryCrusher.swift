import AppKit

/// One ephemeral window. Neither the studio projection nor the activity store enters the web view.
@MainActor
final class WorryCrusher: NSObject {
    static let inviteKey = "worryCrusher.invite"
    static let linkKey = "worryCrusher.link"
    static var linked: Bool { UserDefaults.standard.object(forKey: linkKey) as? Bool ?? true }
    private let focused: (Bool) -> Void
    private let response: (String) -> Void
    private var surface: Pocket?
    var window: NSWindow? { surface?.panel }
    private var ready = false
    private(set) var cue = "away"
    private var timeout: DispatchWorkItem?
    private let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "worry-crusher")

    init(focused: @escaping (Bool) -> Void, response: @escaping (String) -> Void) {
        self.focused = focused
        self.response = response
    }

    func menuItem() -> NSMenuItem {
        let parent = NSMenuItem(title: L10n.t("摸鱼一下", "Take a break"), action: nil, keyEquivalent: "")
        let games = NSMenu()
        games.addItem(withTitle: L10n.t("烦恼粉碎机", "Worry Crusher"),
                      action: #selector(open), keyEquivalent: "").target = self
        parent.submenu = games
        return parent
    }

    @objc func open() {
        NSApp.activate(ignoringOtherApps: true)
        _ = prepare()
        surface?.present()
    }

    func prepare() -> NSWindow {
        if let window { return window }
        let game = Pocket(page: entry)
        surface = game
        cue = "away"
        game.onFocus = focused
        game.onClose = { [weak self] in self?.finish() }
        game.onEvent = { [weak self] in self?.receive($0) }
        let deadline = DispatchWorkItem { [weak self] in self?.failed() }
        timeout = deadline
        DispatchQueue.main.asyncAfter(deadline: .now() + 12, execute: deadline)
        game.load()
        return game.panel
    }

    private func receive(_ event: String) {
        switch event {
        case "ready":
            timeout?.cancel()
            ready = true
            cue = "away"
            response("start")
            if window?.isKeyWindow != true { surface?.pause() }
        case "away", "toss", "kick", "press", "crush", "pop", "silent", "draft", "done":
            if ready { cue = event }
        case "failed": failed()
        default: break
        }
    }

    private func failed() {
        timeout?.cancel()
        ready = false
        surface?.showFailure(L10n.t("小游戏暂时无法载入，请关闭窗口后重试。",
                                    "The game could not load. Close this window and try again."))
    }

    private func finish() {
        timeout?.cancel()
        timeout = nil
        let reply = ready && NSApp.isActive && window?.isMiniaturized != true
        ready = false
        surface = nil
        if reply && Self.linked { response(cue) }
    }
}
