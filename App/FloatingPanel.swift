import AppKit
import Combine
import SwiftUI

private struct FloatingSummary: View {
    let status: String
    let active: Bool
    let presses: Int
    let meters: Double
    let goals: DailyGoalsConfig
    let scale: CGFloat

    private func value(_ icon: String, _ label: String, _ percent: Double?) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Label(label, systemImage: icon)
                .font(.system(size: 15 * scale, weight: .medium).monospacedDigit())
                .lineLimit(1).minimumScaleFactor(0.65)
            if let percent {
                ProgressView(value: min(1, percent)).controlSize(.small)
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Label(status, systemImage: active ? "circle.fill" : "pause.circle")
                .font(.caption).foregroundStyle(.secondary)
            if active {
                HStack(spacing: 14) {
                    value(
                        "keyboard", presses.formatted(),
                        goals.dailyPressGoal > 0 ? Double(presses) / Double(goals.dailyPressGoal) : nil)
                    value(
                        "cursorarrow", String(format: "%.1f m", meters),
                        goals.dailyCursorGoalMeters > 0 ? meters / goals.dailyCursorGoalMeters : nil)
                }
            }
        }
        .padding(.horizontal, 14)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
    }
}

@MainActor
final class FloatingPanel: NSObject, ObservableObject, NSWindowDelegate {
    struct Options: Codable {
        var enabled = false, pinned = true
        var size = 1, opacity = 0.92
        var x = 0.8, y = 0.1
    }
    private static let key = "floating.v1"
    private let activity: ActivityStore
    private var panel: NSPanel?
    private var timer: AnyCancellable?
    private var session: AnyCancellable?
    private var hidden = false
    private var dragging = false
    private var finish: DispatchWorkItem?
    @Published var options = Options() {
        didSet {
            UserDefaults.standard.set(try? JSONEncoder().encode(options), forKey: Self.key)
            apply()
        }
    }
    @Published var clickThrough = false {
        didSet { panel?.ignoresMouseEvents = clickThrough }
    }
    private var scale: CGFloat { [0.86, 1, 1.2][options.size] }

    init(_ store: ActivityStore) {
        activity = store
        super.init()
        if let data = UserDefaults.standard.data(forKey: Self.key),
            let loaded = try? JSONDecoder().decode(Options.self, from: data),
            (0...2).contains(loaded.size), (0.5...1).contains(loaded.opacity)
        {
            options = loaded
        }
        NotificationCenter.default.addObserver(
            self, selector: #selector(screensChanged),
            name: NSApplication.didChangeScreenParametersNotification, object: nil)
        session = store.$sessionHidden.removeDuplicates().sink { [weak self] hidden in
            self?.hidden = hidden
            self?.apply()
        }
    }

    func reset() {
        clickThrough = false
        var next = options
        next.x = 0.8
        next.y = 0.1
        options = next
        place(on: NSScreen.main)
    }

    @objc private func screensChanged() { place(on: panel?.screen ?? NSScreen.main) }

    private func apply() {
        guard options.enabled, !hidden else {
            timer = nil
            panel?.orderOut(nil)
            if !options.enabled { clickThrough = false }
            return
        }
        if panel == nil {
            let window = NSPanel(
                contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.isOpaque = false
            window.backgroundColor = .clear
            window.hidesOnDeactivate = false
            window.isMovableByWindowBackground = true
            window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
            window.delegate = self
            panel = window
        }
        panel?.level = options.pinned ? .floating : .normal
        panel?.alphaValue = options.opacity
        panel?.ignoresMouseEvents = clickThrough
        panel?.setContentSize(NSSize(width: 272 * scale, height: 84 * scale))
        screensChanged()
        refresh()
        panel?.orderFrontRegardless()
        if timer == nil {
            timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect().sink { [weak self] _ in
                self?.refresh()
            }
        }
    }

    private func refresh() {
        guard let panel, !hidden, !dragging else { return }
        let row = activity.localToday
        let goals = activity.goals
        let active = activity.status == .active
        let status: String
        switch activity.status {
        case .active:
            status =
                goals.handCarePressCap > 0 && row.presses >= goals.handCarePressCap
                ? L10n.t("可以休息一下了", "Time for a break") : L10n.t("本机今日 · 统计中", "Today · Local")
        case .unauthorized: status = L10n.t("需输入监控权限", "Input permission required")
        case .paused: status = L10n.t("已暂停", "Paused")
        case .unavailable: status = L10n.t("统计暂不可用", "Input unavailable")
        }
        let view = FloatingSummary(
            status: status, active: active, presses: active ? row.presses : 0,
            meters: active ? row.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint) : 0,
            goals: goals, scale: scale)
        if let host = panel.contentView as? NSHostingView<FloatingSummary> {
            host.rootView = view
        } else {
            let host = NSHostingView(rootView: view)
            host.sizingOptions = []
            panel.contentView = host
        }
    }

    private func place(on screen: NSScreen?) {
        guard let panel, let frame = screen?.visibleFrame, !dragging else { return }
        let dx = max(0, frame.width - panel.frame.width)
        let dy = max(0, frame.height - panel.frame.height)
        panel.setFrameOrigin(
            NSPoint(
                x: frame.minX + dx * min(1, max(0, options.x)),
                y: frame.minY + dy * (1 - min(1, max(0, options.y)))))
    }

    func windowWillMove(_ notification: Notification) { dragging = true }
    func windowDidMove(_ notification: Notification) {
        guard dragging else { return }
        finish?.cancel()
        let task = DispatchWorkItem { [weak self] in self?.endDrag() }
        finish = task
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25, execute: task)
    }

    private func endDrag() {
        guard let panel, let frame = (panel.screen ?? NSScreen.main)?.visibleFrame else {
            dragging = false
            return
        }
        if NSEvent.pressedMouseButtons & 1 != 0 {
            windowDidMove(Notification(name: NSWindow.didMoveNotification))
            return
        }
        dragging = false
        var next = options
        next.x = min(1, max(0, (panel.frame.minX - frame.minX) / max(1, frame.width - panel.frame.width)))
        next.y = min(1, max(0, (frame.maxY - panel.frame.maxY) / max(1, frame.height - panel.frame.height)))
        options = next
    }
}

struct FloatingSettings: View {
    @ObservedObject var panel: FloatingPanel
    @State private var confirming = false
    var body: some View {
        Toggle(L10n.t("桌面实时悬浮窗", "Live floating window"), isOn: $panel.options.enabled)
        if panel.options.enabled {
            HStack {
                Picker(L10n.t("大小", "Size"), selection: $panel.options.size) {
                    Text(L10n.t("紧凑", "Small")).tag(0)
                    Text(L10n.t("标准", "Regular")).tag(1)
                    Text(L10n.t("宽松", "Large")).tag(2)
                }.frame(maxWidth: 170)
                Slider(value: $panel.options.opacity, in: 0.5...1, step: 0.01) { Text(L10n.t("透明度", "Opacity")) }
                Text(panel.options.opacity.formatted(.percent)).monospacedDigit()
            }
            HStack {
                Toggle(L10n.t("置顶", "Pin"), isOn: $panel.options.pinned)
                Toggle(
                    L10n.t("鼠标穿透", "Click through"),
                    isOn: Binding(
                        get: { panel.clickThrough },
                        set: {
                            if $0 { confirming = true } else { panel.clickThrough = false }
                        }))
                Button(L10n.t("重置位置", "Reset position")) { panel.reset() }
            }
            .alert(L10n.t("开启鼠标穿透？", "Enable click through?"), isPresented: $confirming) {
                Button(L10n.t("开启", "Enable")) { panel.clickThrough = true }
                Button(L10n.t("取消", "Cancel"), role: .cancel) {}
            } message: {
                Text(
                    L10n.t("右键点击菜单栏图标可取消穿透。重启后自动取消。", "Right-click the menu bar icon to restore clicks. Resets on restart."))
            }
        }
    }
}
