import AppKit
import Combine
import SwiftUI
import WebKit

private final class CompanionPanel: NSPanel {
    var allowKeyFocus = false

    override var canBecomeKey: Bool { allowKeyFocus }
    override var canBecomeMain: Bool { false }
}

private final class CompanionContainerView: NSView {
    var onEffectiveAppearanceChange: (() -> Void)?

    override var isOpaque: Bool { false }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        onEffectiveAppearanceChange?()
    }
}

private final class CompanionInputOverlay: NSView {
    var onHover: ((Double) -> Void)?
    var onLeave: (() -> Void)?
    var onDragStart: (() -> Void)?
    var onDragMove: ((NSPoint, NSPoint) -> Void)?
    var onDragVelocity: ((Double) -> Void)?
    var onDragEnd: (() -> Void)?
    var onSingleClick: (() -> Void)?
    var onDoubleClick: (() -> Void)?
    var onBuildContextMenu: (() -> NSMenu?)?
    var onNudge: ((CGFloat, CGFloat) -> Void)?
    var onReleaseKeyboardFocus: (() -> Void)?

    private var trackingAreaRef: NSTrackingArea?
    private var pointerDown = false
    private var isDragging = false
    private var isHovered = false
    private var pushedCursor = false
    private var downMouseScreen: NSPoint = .zero
    private var downWindowOrigin: NSPoint = .zero
    private var lastMouseScreen: NSPoint = .zero
    private var lastDragTime: TimeInterval = 0
    private var lastDragSignalTime: TimeInterval = 0
    private var lastHoverTime: TimeInterval = 0
    private var lastHoverNorm: Double?
    private var pendingSingleClick: DispatchWorkItem?

    private static let dragThreshold: CGFloat = 5.0

    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        wantsLayer = true
        layer?.backgroundColor = NSColor.clear.cgColor
        layer?.isOpaque = false
        setAccessibilityElement(true)
        setAccessibilityRole(.button)
        updateAccessibilityCopy()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override var isOpaque: Bool { false }
    override var mouseDownCanMoveWindow: Bool { false }
    override var acceptsFirstResponder: Bool { true }

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override func becomeFirstResponder() -> Bool {
        let accepted = super.becomeFirstResponder()
        if accepted { needsDisplay = true }
        return accepted
    }

    override func resignFirstResponder() -> Bool {
        let resigned = super.resignFirstResponder()
        if resigned { needsDisplay = true }
        return resigned
    }

    override func draw(_ dirtyRect: NSRect) {
        guard window?.isKeyWindow == true, window?.firstResponder === self else { return }
        let ringRect = bounds.insetBy(dx: 2, dy: 2)
        guard ringRect.width > 4, ringRect.height > 4 else { return }
        let path = NSBezierPath(roundedRect: ringRect, xRadius: 14, yRadius: 14)
        path.lineWidth = 2
        NSColor.controlAccentColor.withAlphaComponent(0.75).setStroke()
        path.stroke()
    }

    func updateAccessibilityCopy() {
        setAccessibilityLabel(L10n.t("桌面伙伴悬浮窗", "Floating companion"))
        setAccessibilityHelp(
            L10n.t(
                "拖动移动位置，单击打招呼，双击打开桌面伙伴，右键打开设置菜单",
                "Drag to move, click to greet, double-click to open Companions, right-click for settings"))
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let existing = trackingAreaRef {
            removeTrackingArea(existing)
        }
        let area = NSTrackingArea(
            rect: .zero,
            options: [.mouseEnteredAndExited, .mouseMoved, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil)
        addTrackingArea(area)
        trackingAreaRef = area
    }

    override func mouseEntered(with event: NSEvent) {
        guard !isDragging else { return }
        isHovered = true
        emitHover(for: event, force: true)
    }

    override func mouseMoved(with event: NSEvent) {
        guard !isDragging else { return }
        isHovered = true
        emitHover(for: event, force: false)
    }

    override func mouseExited(with event: NSEvent) {
        guard !isDragging else { return }
        clearHoverIfNeeded()
    }

    override func mouseDown(with event: NSEvent) {
        guard event.buttonNumber == 0 else { return }
        if event.modifierFlags.contains(.control) {
            pendingSingleClick?.cancel()
            pendingSingleClick = nil
            showContextMenu(with: event)
            return
        }
        guard let window else { return }
        pointerDown = true
        isDragging = false
        downMouseScreen = NSEvent.mouseLocation
        downWindowOrigin = window.frame.origin
        lastMouseScreen = downMouseScreen
        lastDragTime = event.timestamp
        lastDragSignalTime = 0
        if event.clickCount >= 2 {
            pendingSingleClick?.cancel()
            pendingSingleClick = nil
        }
    }

    override func mouseDragged(with event: NSEvent) {
        guard pointerDown else { return }
        let nowScreen = NSEvent.mouseLocation
        let totalDx = nowScreen.x - downMouseScreen.x
        let totalDy = nowScreen.y - downMouseScreen.y
        if !isDragging {
            guard hypot(totalDx, totalDy) > Self.dragThreshold else { return }
            isDragging = true
            pendingSingleClick?.cancel()
            pendingSingleClick = nil
            pushClosedHandCursor()
            onDragStart?()
        }
        let proposedOrigin = NSPoint(x: downWindowOrigin.x + totalDx, y: downWindowOrigin.y + totalDy)
        onDragMove?(proposedOrigin, nowScreen)

        let stepDx = nowScreen.x - lastMouseScreen.x
        let dtMs = max(1.0, (event.timestamp - lastDragTime) * 1000.0)
        let velocity = max(-12.0, min(12.0, Double(stepDx) / dtMs))
        lastMouseScreen = nowScreen
        lastDragTime = event.timestamp
        if event.timestamp - lastDragSignalTime >= 0.016 {
            lastDragSignalTime = event.timestamp
            onDragVelocity?(velocity)
        }
    }

    override func mouseUp(with event: NSEvent) {
        guard pointerDown else { return }
        pointerDown = false
        if isDragging {
            isDragging = false
            popClosedHandCursor()
            onDragEnd?()
            let localPoint = convert(event.locationInWindow, from: nil)
            if bounds.contains(localPoint) {
                isHovered = true
                emitHover(for: event, force: true)
            } else {
                clearHoverIfNeeded()
            }
            return
        }

        if event.clickCount >= 2 {
            pendingSingleClick?.cancel()
            pendingSingleClick = nil
            onDoubleClick?()
        } else if event.clickCount == 1 {
            pendingSingleClick?.cancel()
            let task = DispatchWorkItem { [weak self] in
                self?.pendingSingleClick = nil
                self?.onSingleClick?()
            }
            pendingSingleClick = task
            let delay = min(0.5, max(0.18, NSEvent.doubleClickInterval))
            DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: task)
        }
    }

    override func rightMouseDown(with event: NSEvent) {
        pendingSingleClick?.cancel()
        pendingSingleClick = nil
        cancelDragIfNeeded()
        showContextMenu(with: event)
    }

    override func keyDown(with event: NSEvent) {
        let step: CGFloat = event.modifierFlags.contains(.shift) ? 28.0 : 12.0
        switch event.keyCode {
        case 123: onNudge?(-step, 0)
        case 124: onNudge?(step, 0)
        case 125: onNudge?(0, -step)
        case 126: onNudge?(0, step)
        case 36, 76, 49: onSingleClick?()
        case 53: onReleaseKeyboardFocus?()
        case 109 where event.modifierFlags.contains(.shift): showContextMenu(with: nil)
        default: super.keyDown(with: event)
        }
    }

    func clearHoverIfNeeded() {
        guard isHovered else { return }
        isHovered = false
        lastHoverNorm = nil
        onLeave?()
    }

    func cancelDragIfNeeded() {
        pendingSingleClick?.cancel()
        pendingSingleClick = nil
        let wasDragging = isDragging
        isDragging = false
        pointerDown = false
        popClosedHandCursor()
        if wasDragging {
            onDragEnd?()
        }
    }

    private func emitHover(for event: NSEvent, force: Bool) {
        let local = convert(event.locationInWindow, from: nil)
        let width = max(1.0, bounds.width)
        let norm = max(-1.0, min(1.0, (Double(local.x / width) * 2.0) - 1.0))
        let now = event.timestamp
        if !force, let prev = lastHoverNorm, abs(norm - prev) < 0.03, now - lastHoverTime < 0.033 {
            return
        }
        lastHoverNorm = norm
        lastHoverTime = now
        onHover?(norm)
    }

    private func showContextMenu(with event: NSEvent?) {
        guard let menu = onBuildContextMenu?() else { return }
        if let event {
            NSMenu.popUpContextMenu(menu, with: event, for: self)
        } else {
            menu.popUp(positioning: nil, at: NSPoint(x: bounds.midX, y: bounds.midY), in: self)
        }
    }

    private func pushClosedHandCursor() {
        guard !pushedCursor else { return }
        pushedCursor = true
        NSCursor.closedHand.push()
    }

    private func popClosedHandCursor() {
        guard pushedCursor else { return }
        pushedCursor = false
        NSCursor.pop()
    }
}

@MainActor
private final class MotionWebDelegate: NSObject, WKNavigationDelegate, WKUIDelegate {
    var onFinish: (() -> Void)?
    var onFailure: (() -> Void)?
    var onProcessTerminate: (() -> Void)?

    func webView(
        _ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        let allowed =
            navigationAction.navigationType == .other
            && navigationAction.request.url?.absoluteString == "about:blank"
        decisionHandler(allowed ? .allow : .cancel)
    }

    func webView(
        _ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
        decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
    ) {
        let url = navigationResponse.response.url?.absoluteString
        let allowed = navigationResponse.isForMainFrame && (url == nil || url == "about:blank")
        decisionHandler(allowed ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        onFinish?()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        onFailure?()
    }

    func webView(
        _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error
    ) {
        onFailure?()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        onProcessTerminate?()
    }

    func webView(
        _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        nil
    }
}

private struct CompanionAssetCache {
    private(set) var gearData: Data?
    private(set) var imageData: Data?
    private(set) var joyData: Data?
    private(set) var parsedGear: [String: Any]?
    private(set) var pngFallbackURI: String?
    private(set) var revision = 0

    var hasCompanion: Bool { parsedGear != nil || pngFallbackURI != nil }

    mutating func invalidate() {
        gearData = nil
        imageData = nil
        joyData = nil
        parsedGear = nil
        pngFallbackURI = nil
        revision += 1
    }

    @discardableResult
    mutating func reloadIfNeeded() -> Bool {
        let nextGearData = UserDefaults.standard.data(forKey: SavedBuddy.key)
        let nextImageData = UserDefaults.standard.data(forKey: SavedBuddy.imageKey)
        let nextJoyData = UserDefaults.standard.data(forKey: SavedBuddy.joyKey)
        if nextGearData == gearData && nextImageData == imageData && nextJoyData == joyData {
            return false
        }
        gearData = nextGearData
        imageData = nextImageData
        joyData = nextJoyData
        revision += 1

        if let data = nextGearData, data.count < 4096,
            let raw = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
            let id = raw["id"] as? String, !id.isEmpty,
            JSONSerialization.isValidJSONObject(raw)
        {
            parsedGear = raw
            pngFallbackURI = nil
        } else {
            parsedGear = nil
            if let png = nextImageData, png.count < 1_000_000,
                png.starts(with: [137, 80, 78, 71, 13, 10, 26, 10])
            {
                pngFallbackURI = "data:image/png;base64," + png.base64EncodedString()
            } else {
                pngFallbackURI = nil
            }
        }
        return true
    }
}

private struct FallbackSummary: View {
    let mode: String
    let imageData: Data?
    let joyData: Data?
    let hello: String
    let legend: String
    let greeting: Bool
    let hovered: Bool
    let status: String
    let active: Bool
    let rest: Bool
    let presses: Int
    let meters: Double
    let goals: DailyGoalsConfig
    let scale: CGFloat
    let reduced: Bool

    private func metric(_ icon: String, _ label: String, _ percent: Double?) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Label(label, systemImage: icon)
                .font(.system(size: 14 * scale, weight: .semibold).monospacedDigit())
                .lineLimit(1).minimumScaleFactor(0.65)
            if let percent {
                ProgressView(value: min(1, max(0, percent))).controlSize(.small)
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    private var stripCard: some View {
        VStack(alignment: .leading, spacing: 4) {
            if active && !rest {
                HStack(spacing: 12) {
                    metric(
                        "keyboard", presses.formatted(),
                        goals.dailyPressGoal > 0 ? Double(presses) / Double(goals.dailyPressGoal) : nil)
                    metric(
                        "cursorarrow", String(format: "%.1f m", meters),
                        goals.dailyCursorGoalMeters > 0 ? meters / goals.dailyCursorGoalMeters : nil)
                }
            } else {
                Label(status, systemImage: rest ? "hand.raised.fill" : "pause.circle")
                    .font(.system(size: 12 * scale, weight: .medium))
                    .foregroundStyle(rest ? .orange : .secondary)
                    .lineLimit(1).minimumScaleFactor(0.75)
            }
        }
        .padding(.horizontal, 12 * scale)
        .padding(.vertical, 8 * scale)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12 * scale))
    }

    var body: some View {
        if mode == "counts" {
            VStack(alignment: .leading, spacing: 4) {
                Label(status, systemImage: active && !rest ? "circle.fill" : (rest ? "hand.raised.fill" : "pause.circle"))
                    .font(.caption).foregroundStyle(rest ? .orange : .secondary)
                    .lineLimit(1).minimumScaleFactor(0.75)
                if active {
                    HStack(spacing: 14) {
                        metric(
                            "keyboard", presses.formatted(),
                            goals.dailyPressGoal > 0 ? Double(presses) / Double(goals.dailyPressGoal) : nil)
                        metric(
                            "cursorarrow", String(format: "%.1f m", meters),
                            goals.dailyCursorGoalMeters > 0 ? meters / goals.dailyCursorGoalMeters : nil)
                    }
                }
            }
            .padding(.horizontal, 14 * scale)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14 * scale))
        } else {
            let showStrip = (mode == "both") || hovered || !active || rest
            let activeBytes = (greeting && active && !rest ? joyData : nil) ?? imageData
            VStack(spacing: 4 * scale) {
                if greeting && active && !rest {
                    Text(hello)
                        .font(.system(size: 12 * scale, weight: .semibold))
                        .padding(.horizontal, 10 * scale)
                        .padding(.vertical, 4 * scale)
                        .background(.regularMaterial, in: Capsule())
                        .lineLimit(1)
                }
                Spacer(minLength: 0)
                if let bytes = activeBytes, let portrait = NSImage(data: bytes) {
                    Image(nsImage: portrait)
                        .resizable()
                        .scaledToFit()
                        .frame(maxWidth: 146 * scale, maxHeight: 146 * scale)
                        .scaleEffect(greeting && !reduced ? 1.05 : 1.0)
                        .animation(reduced ? nil : .easeOut(duration: 0.16), value: greeting)
                        .accessibilityLabel(legend)
                }
                if showStrip {
                    stripCard
                } else {
                    Color.clear.frame(height: 36 * scale)
                }
            }
            .padding(6 * scale)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color.clear)
        }
    }
}

@MainActor
final class FloatingPanel: NSObject, ObservableObject, NSWindowDelegate {
    struct Options: Codable, Equatable {
        var enabled = false
        var pinned = true
        var size = 1
        var opacity = 0.92
        var x = 0.8
        var y = 0.1
        var edgeSnap = true
        var reducedMotion = false
        var displayID: UInt32? = nil

        enum CodingKeys: String, CodingKey {
            case enabled, pinned, size, opacity, x, y, edgeSnap, reducedMotion, displayID
        }

        init(
            enabled: Bool = false, pinned: Bool = true, size: Int = 1, opacity: Double = 0.92,
            x: Double = 0.8, y: Double = 0.1, edgeSnap: Bool = true, reducedMotion: Bool = false,
            displayID: UInt32? = nil
        ) {
            self.enabled = enabled
            self.pinned = pinned
            self.size = size
            self.opacity = opacity
            self.x = x
            self.y = y
            self.edgeSnap = edgeSnap
            self.reducedMotion = reducedMotion
            self.displayID = displayID
        }

        init(from decoder: Decoder) throws {
            let c = try decoder.container(keyedBy: CodingKeys.self)
            enabled = try c.decodeIfPresent(Bool.self, forKey: .enabled) ?? false
            pinned = try c.decodeIfPresent(Bool.self, forKey: .pinned) ?? true
            size = try c.decodeIfPresent(Int.self, forKey: .size) ?? 1
            opacity = try c.decodeIfPresent(Double.self, forKey: .opacity) ?? 0.92
            x = try c.decodeIfPresent(Double.self, forKey: .x) ?? 0.8
            y = try c.decodeIfPresent(Double.self, forKey: .y) ?? 0.1
            edgeSnap = try c.decodeIfPresent(Bool.self, forKey: .edgeSnap) ?? true
            reducedMotion = try c.decodeIfPresent(Bool.self, forKey: .reducedMotion) ?? false
            displayID = try c.decodeIfPresent(UInt32.self, forKey: .displayID)
        }
    }

    private enum ScreenEdge { case left, right, top, bottom }

    private static let key = "floating.v1"
    private static let edgeSnapThreshold: CGFloat = 14.0

    private let activity: ActivityStore
    private var panel: CompanionPanel?
    private var containerView: CompanionContainerView?
    private var webView: WKWebView?
    private var webDelegate: MotionWebDelegate?
    private var fallbackHost: NSHostingView<FallbackSummary>?
    private var inputOverlay: CompanionInputOverlay?

    private var timer: AnyCancellable?
    private var cancellables: Set<AnyCancellable> = []
    private var appearanceObservation: NSKeyValueObservation?

    private var sessionHidden = false
    private var systemSleeping = false
    private var screenLocked = false
    private var dragging = false
    private var isWritingDefaults = false
    private var suppressReposition = false

    private var assetCache = CompanionAssetCache()
    private var webLoaded = false
    private var webReady = false
    private var webProcessTerminations = 0
    private var useFallback = false
    private var needsPostMountSync = false

    private var fallbackGreeting = false
    private var fallbackHovered = false
    private var fallbackGreetingTask: DispatchWorkItem?
    private var lastAppliedSize: NSSize = .zero
    private var lastAppliedMode: String = ""
    private var lastAppliedX: Double = .nan
    private var lastAppliedY: Double = .nan
    private var lastAppliedDisplayID: UInt32?
    private var lastKnownShowBuddy = false
    private var lastKnownBuddyOnly = false
    private var lastKnownEnglish = false

    private var milestoneBaseline: (level: Int, earned: Set<String>)?
    private var lastMilestoneCheck: Date = .distantPast
    private var lastMilestoneRevision = -1
    private var lastMilestonePresses = -1
    private var lastMilestoneActionsCount = -1
    private var lastMilestoneToday = ""

    @Published var options = Options() {
        didSet {
            persistOptions()
            if !suppressReposition {
                apply()
            } else {
                syncPanelAppearanceOnly()
            }
        }
    }

    @Published var clickThrough = false {
        didSet {
            panel?.ignoresMouseEvents = clickThrough
            if clickThrough {
                inputOverlay?.clearHoverIfNeeded()
                inputOverlay?.cancelDragIfNeeded()
            }
        }
    }

    private var scale: CGFloat {
        let index = min(2, max(0, options.size))
        return [0.86, 1.0, 1.2][index]
    }

    private var isEffectivelyHidden: Bool {
        !options.enabled || sessionHidden || systemSleeping || screenLocked
    }

    private var showBuddyFlag: Bool {
        UserDefaults.standard.bool(forKey: SavedBuddy.visibleKey)
    }

    private var buddyOnlyFlag: Bool {
        UserDefaults.standard.bool(forKey: SavedBuddy.modeKey)
    }

    private var effectiveMode: String {
        guard showBuddyFlag, assetCache.hasCompanion else { return "counts" }
        return buddyOnlyFlag ? "buddy" : "both"
    }

    private var isReducedMotion: Bool {
        NSWorkspace.shared.accessibilityDisplayShouldReduceMotion || options.reducedMotion
    }

    private var isDarkAppearance: Bool {
        let appearance = panel?.effectiveAppearance ?? NSApp.effectiveAppearance
        return appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
    }

    init(_ store: ActivityStore) {
        activity = store
        super.init()

        if let data = UserDefaults.standard.data(forKey: Self.key),
            let loaded = try? JSONDecoder().decode(Options.self, from: data),
            (0...2).contains(loaded.size), (0.5...1).contains(loaded.opacity),
            loaded.x.isFinite, loaded.y.isFinite
        {
            options = loaded
        }

        assetCache.reloadIfNeeded()

        // Upgrade migration: previously saved gear with visible flag absent and enabled panel shows both.
        if options.enabled
            && UserDefaults.standard.object(forKey: SavedBuddy.visibleKey) == nil
            && assetCache.hasCompanion
        {
            isWritingDefaults = true
            UserDefaults.standard.set(true, forKey: SavedBuddy.visibleKey)
            if UserDefaults.standard.object(forKey: SavedBuddy.modeKey) == nil {
                UserDefaults.standard.set(false, forKey: SavedBuddy.modeKey)
            }
            isWritingDefaults = false
        }

        lastKnownShowBuddy = showBuddyFlag
        lastKnownBuddyOnly = buddyOnlyFlag
        lastKnownEnglish = L10n.isEnglish

        registerObservers()
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
        NSWorkspace.shared.notificationCenter.removeObserver(self)
        DistributedNotificationCenter.default().removeObserver(self)
    }

    func reset() {
        clickThrough = false
        var next = options
        next.x = 0.8
        next.y = 0.1
        next.displayID = nil
        options = next
        placeAtomically(on: NSScreen.main ?? NSScreen.screens.first)
    }

    private func registerObservers() {
        let nc = NotificationCenter.default
        nc.addObserver(
            self, selector: #selector(screensChanged),
            name: NSApplication.didChangeScreenParametersNotification, object: nil)
        nc.addObserver(
            self, selector: #selector(handleBuddySaved),
            name: SavedBuddy.didSaveNotification, object: nil)
        nc.addObserver(
            self, selector: #selector(handleBuddyCleared),
            name: SavedBuddy.didClearNotification, object: nil)
        nc.addObserver(
            self, selector: #selector(handleDefaultsChanged),
            name: UserDefaults.didChangeNotification, object: nil)

        let wsnc = NSWorkspace.shared.notificationCenter
        wsnc.addObserver(
            self, selector: #selector(handleSystemWillSleep),
            name: NSWorkspace.willSleepNotification, object: nil)
        wsnc.addObserver(
            self, selector: #selector(handleSystemDidWake),
            name: NSWorkspace.didWakeNotification, object: nil)
        wsnc.addObserver(
            self, selector: #selector(handleReduceMotionChanged),
            name: NSWorkspace.accessibilityDisplayOptionsDidChangeNotification, object: nil)

        let dnc = DistributedNotificationCenter.default()
        dnc.addObserver(
            self, selector: #selector(handleScreenLocked),
            name: Notification.Name("com.apple.screenIsLocked"), object: nil)
        dnc.addObserver(
            self, selector: #selector(handleScreenUnlocked),
            name: Notification.Name("com.apple.screenIsUnlocked"), object: nil)
        dnc.addObserver(
            self, selector: #selector(handleAppearanceChanged),
            name: Notification.Name("AppleInterfaceThemeChangedNotification"), object: nil)

        appearanceObservation = NSApp.observe(\.effectiveAppearance, options: [.new]) { [weak self] _, _ in
            Task { @MainActor [weak self] in
                self?.syncState()
            }
        }

        activity.$status
            .removeDuplicates()
            .receive(on: RunLoop.main)
            .sink { [weak self] _ in
                self?.syncState()
            }
            .store(in: &cancellables)

        activity.$sessionHidden
            .removeDuplicates()
            .sink { [weak self] hidden in
                self?.sessionHidden = hidden
                self?.apply()
            }
            .store(in: &cancellables)
    }

    private func persistOptions() {
        isWritingDefaults = true
        UserDefaults.standard.set(try? JSONEncoder().encode(options), forKey: Self.key)
        isWritingDefaults = false
    }

    @objc private func screensChanged() {
        guard !dragging, !isEffectivelyHidden else { return }
        placeAtomically(on: preferredScreen())
    }

    @objc private func handleSystemWillSleep() {
        systemSleeping = true
        apply()
    }

    @objc private func handleSystemDidWake() {
        systemSleeping = false
        apply()
    }

    @objc private func handleScreenLocked() {
        screenLocked = true
        apply()
    }

    @objc private func handleScreenUnlocked() {
        screenLocked = false
        apply()
    }

    @objc private func handleReduceMotionChanged() {
        syncState()
    }

    @objc private func handleAppearanceChanged() {
        syncState()
    }

    @objc private func handleBuddySaved() {
        assetCache.invalidate()
        assetCache.reloadIfNeeded()
        lastKnownShowBuddy = showBuddyFlag
        lastKnownBuddyOnly = buddyOnlyFlag
        if !options.enabled {
            var next = options
            next.enabled = true
            options = next
        } else {
            apply()
        }
    }

    @objc private func handleBuddyCleared() {
        assetCache.invalidate()
        assetCache.reloadIfNeeded()
        milestoneBaseline = nil
        lastKnownShowBuddy = showBuddyFlag
        lastKnownBuddyOnly = buddyOnlyFlag
        fallbackGreeting = false
        fallbackGreetingTask?.cancel()
        fallbackGreetingTask = nil
        apply()
    }

    @objc private func handleDefaultsChanged() {
        guard !isWritingDefaults else { return }
        let assetsChanged = assetCache.reloadIfNeeded()
        let showChanged = showBuddyFlag != lastKnownShowBuddy
        let onlyChanged = buddyOnlyFlag != lastKnownBuddyOnly
        let langChanged = L10n.isEnglish != lastKnownEnglish

        if !assetsChanged && !showChanged && !onlyChanged && !langChanged {
            return
        }
        lastKnownShowBuddy = showBuddyFlag
        lastKnownBuddyOnly = buddyOnlyFlag
        lastKnownEnglish = L10n.isEnglish
        if langChanged {
            inputOverlay?.updateAccessibilityCopy()
        }
        if !assetCache.hasCompanion {
            fallbackGreeting = false
        }
        if showChanged || onlyChanged || assetsChanged {
            apply()
        } else {
            syncState()
        }
    }

    private func ensurePanelCreated() {
        guard panel == nil else { return }
        let window = CompanionPanel(
            contentRect: NSRect(origin: .zero, size: logicalWindowSize(for: effectiveMode)),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false)
        window.isReleasedWhenClosed = false
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.hidesOnDeactivate = false
        window.isMovable = false
        window.isMovableByWindowBackground = false
        window.becomesKeyOnlyIfNeeded = true
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        window.delegate = self

        let container = CompanionContainerView(frame: NSRect(origin: .zero, size: window.frame.size))
        container.autoresizingMask = [.width, .height]
        container.wantsLayer = true
        container.layer?.backgroundColor = NSColor.clear.cgColor
        container.layer?.isOpaque = false
        container.onEffectiveAppearanceChange = { [weak self] in
            self?.syncState()
        }

        let overlay = CompanionInputOverlay(frame: container.bounds)
        overlay.autoresizingMask = [.width, .height]
        overlay.onHover = { [weak self] norm in self?.handleHover(norm) }
        overlay.onLeave = { [weak self] in self?.handleLeave() }
        overlay.onDragStart = { [weak self] in self?.handleDragStart() }
        overlay.onDragMove = { [weak self] origin, pointer in self?.handleDragMove(proposedOrigin: origin, pointer: pointer) }
        overlay.onDragVelocity = { [weak self] velocity in self?.handleDragVelocity(velocity) }
        overlay.onDragEnd = { [weak self] in self?.handleDragEnd() }
        overlay.onSingleClick = { [weak self] in self?.handleSingleClick() }
        overlay.onDoubleClick = { [weak self] in self?.openCompanionsTab() }
        overlay.onBuildContextMenu = { [weak self] in self?.buildContextMenu() }
        overlay.onNudge = { [weak self] dx, dy in self?.nudgeBy(dx: dx, dy: dy) }
        overlay.onReleaseKeyboardFocus = { [weak self] in self?.releaseKeyboardFocus() }

        window.contentView = container
        container.addSubview(overlay)

        panel = window
        containerView = container
        inputOverlay = overlay

        setupStageView()
    }

    private func setupStageView() {
        guard let container = containerView, let overlay = inputOverlay else { return }
        guard !useFallback else {
            ensureFallbackHost()
            return
        }
        guard webView == nil else { return }

        guard let motionURL = Bundle.main.url(forResource: "motion", withExtension: "js"),
            let motionSource = try? String(contentsOf: motionURL, encoding: .utf8),
            !motionSource.isEmpty
        else {
            activateFallback()
            return
        }

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.suppressesIncrementalRendering = false
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.preferences.isElementFullscreenEnabled = false
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.userContentController.addUserScript(
            WKUserScript(source: motionSource, injectionTime: .atDocumentEnd, forMainFrameOnly: true))

        let web = WKWebView(frame: container.bounds, configuration: config)
        web.autoresizingMask = [.width, .height]
        web.underPageBackgroundColor = .clear
        web.setValue(false, forKey: "drawsBackground")
        web.wantsLayer = true
        web.layer?.backgroundColor = NSColor.clear.cgColor
        web.layer?.isOpaque = false

        let delegate = MotionWebDelegate()
        delegate.onFinish = { [weak self] in self?.mountMotionStage() }
        delegate.onFailure = { [weak self] in self?.activateFallback() }
        delegate.onProcessTerminate = { [weak self] in self?.handleWebProcessTerminated() }
        web.navigationDelegate = delegate
        web.uiDelegate = delegate

        container.addSubview(web, positioned: .below, relativeTo: overlay)
        webView = web
        webDelegate = delegate

        loadMotionHTML()
    }

    private func loadMotionHTML() {
        guard let webView, !useFallback else { return }
        webLoaded = true
        webReady = false
        let html = """
        <!doctype html>
        <html>
        <head>
        <meta charset="utf-8">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
        <style>
        html,body,#stage{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent!important;-webkit-user-select:none;user-select:none}
        </style>
        </head>
        <body><div id="stage"></div></body>
        </html>
        """
        webView.loadHTMLString(html, baseURL: nil)
    }

    private func mountMotionStage() {
        guard let webView, !useFallback else { return }
        let payload = makePayload()
        needsPostMountSync = false
        webView.callAsyncJavaScript(
            """
            const host = document.getElementById('stage');
            if (!host || !globalThis.KMRMotion || typeof globalThis.KMRMotion.mount !== 'function') {
                return false;
            }
            if (window.__kmrInstance && typeof window.__kmrInstance.destroy === 'function') {
                try { window.__kmrInstance.destroy(); } catch (_) {}
            }
            window.__kmrInstance = globalThis.KMRMotion.mount(host);
            if (!window.__kmrInstance || typeof window.__kmrInstance.update !== 'function') {
                return false;
            }
            window.__kmrInstance.update(payload);
            return true;
            """,
            arguments: ["payload": payload],
            in: nil,
            in: .page
        ) { [weak self] result in
            guard let self else { return }
            if case .success(let value) = result, (value as? Bool) == true {
                self.webReady = true
                self.webProcessTerminations = 0
                if self.needsPostMountSync {
                    self.needsPostMountSync = false
                    self.syncState()
                }
            } else {
                self.activateFallback()
            }
        }
    }

    private func handleWebProcessTerminated() {
        webReady = false
        guard !useFallback else { return }
        if webProcessTerminations < 1 {
            webProcessTerminations += 1
            loadMotionHTML()
        } else {
            activateFallback()
        }
    }

    private func activateFallback() {
        useFallback = true
        webReady = false
        if let webView {
            webView.stopLoading()
            webView.navigationDelegate = nil
            webView.uiDelegate = nil
            webView.removeFromSuperview()
            self.webView = nil
            self.webDelegate = nil
        }
        ensureFallbackHost()
        syncState()
    }

    private func ensureFallbackHost() {
        guard let container = containerView, let overlay = inputOverlay else { return }
        if fallbackHost == nil {
            let host = NSHostingView(rootView: makeFallbackView())
            host.sizingOptions = []
            host.frame = container.bounds
            host.autoresizingMask = [.width, .height]
            host.wantsLayer = true
            host.layer?.backgroundColor = NSColor.clear.cgColor
            host.layer?.isOpaque = false
            container.addSubview(host, positioned: .below, relativeTo: overlay)
            fallbackHost = host
        }
    }

    private func syncPanelAppearanceOnly() {
        panel?.level = options.pinned ? .floating : .normal
        panel?.alphaValue = options.opacity
        panel?.ignoresMouseEvents = clickThrough
    }

    private func apply() {
        if isEffectivelyHidden {
            timer = nil
            inputOverlay?.clearHoverIfNeeded()
            inputOverlay?.cancelDragIfNeeded()
            releaseKeyboardFocus()
            if webReady {
                pushPayloadToWeb(makePayload())
            }
            panel?.orderOut(nil)
            if !options.enabled {
                clickThrough = false
            }
            return
        }

        assetCache.reloadIfNeeded()
        ensurePanelCreated()
        guard let panel else { return }

        syncPanelAppearanceOnly()

        let mode = effectiveMode
        let targetSize = logicalWindowSize(for: mode)
        let positionChanged =
            options.x != lastAppliedX
            || options.y != lastAppliedY
            || options.displayID != lastAppliedDisplayID
        if !dragging && (targetSize != lastAppliedSize || mode != lastAppliedMode || positionChanged || !panel.isVisible) {
            lastAppliedSize = targetSize
            lastAppliedMode = mode
            lastAppliedX = options.x
            lastAppliedY = options.y
            lastAppliedDisplayID = options.displayID
            placeAtomically(size: targetSize, on: preferredScreen())
        }

        if !useFallback && !webLoaded {
            loadMotionHTML()
        }

        syncState()
        panel.orderFrontRegardless()

        if timer == nil {
            timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect().sink { [weak self] _ in
                self?.handleTick()
            }
        }
    }

    private func handleTick() {
        guard !isEffectivelyHidden else { return }
        if assetCache.reloadIfNeeded() {
            apply()
            return
        }
        let state = currentSnapshot()
        if !dragging {
            syncState(snapshot: state)
        }
        checkMilestonesIfNeeded(active: state.active, rest: state.rest, mode: state.mode)
    }

    private struct ActivitySnapshot {
        let mode: String
        let active: Bool
        let rest: Bool
        let status: String
        let presses: Int
        let meters: Double
        let goals: DailyGoalsConfig
    }

    private func currentSnapshot() -> ActivitySnapshot {
        let row = activity.localToday
        let goals = activity.goals
        let active = activity.status == .active
        let rest: Bool
        let status: String
        switch activity.status {
        case .active:
            rest = goals.handCarePressCap > 0 && row.presses >= goals.handCarePressCap
            status =
                rest
                ? L10n.t("可以休息一下了", "Time for a break")
                : L10n.t("本机今日 · 统计中", "Today · Local")
        case .unauthorized:
            rest = false
            status = L10n.t("需输入监控权限", "Input permission required")
        case .paused:
            rest = false
            status = L10n.t("已暂停", "Paused")
        case .unavailable:
            rest = false
            status = L10n.t("统计暂不可用", "Input unavailable")
        }
        return ActivitySnapshot(
            mode: effectiveMode,
            active: active,
            rest: rest,
            status: status,
            presses: active ? row.presses : 0,
            meters: active ? row.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint) : 0,
            goals: goals)
    }

    private func makePayload(snapshot: ActivitySnapshot? = nil) -> [String: Any] {
        let s = snapshot ?? currentSnapshot()
        let gearValue: Any = assetCache.parsedGear ?? NSNull()
        let pngValue: Any = (assetCache.parsedGear == nil ? assetCache.pngFallbackURI : nil) ?? NSNull()
        return [
            "gear": gearValue,
            "png": pngValue,
            "mode": s.mode,
            "en": L10n.isEnglish,
            "dark": isDarkAppearance,
            "active": s.active,
            "rest": s.rest,
            "status": s.status,
            "presses": s.presses,
            "meters": s.meters,
            "pressGoal": s.goals.dailyPressGoal,
            "meterGoal": s.goals.dailyCursorGoalMeters,
            "reduced": isReducedMotion,
            "hidden": isEffectivelyHidden,
        ]
    }

    private func makeFallbackView(snapshot: ActivitySnapshot? = nil) -> FallbackSummary {
        let s = snapshot ?? currentSnapshot()
        let words = UserDefaults.standard.stringArray(forKey: SavedBuddy.helloKey)
        let hello = L10n.t(words?.first ?? "你好！", words?.last ?? "Hello!")
        let legend = UserDefaults.standard.string(forKey: SavedBuddy.legendKey) ?? ""
        return FallbackSummary(
            mode: s.mode,
            imageData: assetCache.imageData,
            joyData: assetCache.joyData,
            hello: hello,
            legend: legend,
            greeting: fallbackGreeting,
            hovered: fallbackHovered,
            status: s.status,
            active: s.active,
            rest: s.rest,
            presses: s.presses,
            meters: s.meters,
            goals: s.goals,
            scale: scale,
            reduced: isReducedMotion)
    }

    private func syncState(snapshot: ActivitySnapshot? = nil) {
        let s = snapshot ?? currentSnapshot()
        if useFallback {
            ensureFallbackHost()
            fallbackHost?.rootView = makeFallbackView(snapshot: s)
            return
        }
        guard webReady else {
            needsPostMountSync = true
            return
        }
        pushPayloadToWeb(makePayload(snapshot: s))
    }

    private func pushPayloadToWeb(_ payload: [String: Any]) {
        guard let webView, webReady, !useFallback else { return }
        webView.callAsyncJavaScript(
            "if (window.__kmrInstance && typeof window.__kmrInstance.update === 'function') { window.__kmrInstance.update(payload); }",
            arguments: ["payload": payload],
            in: nil,
            in: .page,
            completionHandler: nil)
    }

    private func sendSignal(_ name: String, value: Double = 0) {
        guard let webView, webReady, !useFallback else { return }
        webView.callAsyncJavaScript(
            "if (window.__kmrInstance && typeof window.__kmrInstance.signal === 'function') { window.__kmrInstance.signal(name, value); }",
            arguments: ["name": name, "value": value],
            in: nil,
            in: .page,
            completionHandler: nil)
    }

    // MARK: - Interaction Handlers

    private func handleHover(_ norm: Double) {
        guard !isEffectivelyHidden, !clickThrough else { return }
        if useFallback {
            if !fallbackHovered {
                fallbackHovered = true
                syncState()
            }
        } else {
            sendSignal("hover", value: norm)
        }
    }

    private func handleLeave() {
        if useFallback {
            if fallbackHovered {
                fallbackHovered = false
                syncState()
            }
        } else {
            sendSignal("leave", value: 0)
        }
    }

    private func handleDragStart() {
        dragging = true
    }

    private func handleDragMove(proposedOrigin: NSPoint, pointer: NSPoint) {
        guard let panel, dragging else { return }
        let adjusted = snappedOriginDuringDrag(proposedOrigin: proposedOrigin, size: panel.frame.size, pointer: pointer)
        panel.setFrameOrigin(adjusted)
    }

    private func handleDragVelocity(_ velocity: Double) {
        guard dragging, !isEffectivelyHidden else { return }
        sendSignal("drag", value: velocity)
    }

    private func handleDragEnd() {
        guard let panel else {
            dragging = false
            return
        }
        let targetScreen = screenForFrame(panel.frame, pointer: NSEvent.mouseLocation)
        if let targetScreen {
            let finalRect = clampedFrame(
                origin: panel.frame.origin,
                size: panel.frame.size,
                on: targetScreen,
                snap: options.edgeSnap)
            if finalRect.origin != panel.frame.origin {
                panel.setFrameOrigin(finalRect.origin)
            }
            persistNormalizedPosition(for: finalRect, on: targetScreen)
        }
        dragging = false
        sendSignal("land", value: 0)
    }

    private func handleSingleClick() {
        let s = currentSnapshot()
        guard !isEffectivelyHidden, s.active, !s.rest, s.mode != "counts" else { return }
        if useFallback {
            triggerFallbackGreeting()
        } else {
            sendSignal("greet", value: 0)
        }
    }

    private func triggerFallbackGreeting() {
        fallbackGreeting = true
        syncState()
        fallbackGreetingTask?.cancel()
        let task = DispatchWorkItem { [weak self] in
            self?.fallbackGreeting = false
            self?.syncState()
        }
        fallbackGreetingTask = task
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.6, execute: task)
    }

    private func openCompanionsTab() {
        if let controller = NSApp.delegate as? AppController {
            controller.openCompanions()
        } else {
            NotificationCenter.default.post(name: SavedBuddy.openCompanionsNotification, object: nil)
        }
    }

    private func nudgeBy(dx: CGFloat, dy: CGFloat) {
        guard let panel, !isEffectivelyHidden else { return }
        let proposed = NSPoint(x: panel.frame.origin.x + dx, y: panel.frame.origin.y + dy)
        guard let screen = screenForFrame(NSRect(origin: proposed, size: panel.frame.size), pointer: nil) else {
            return
        }
        let clamped = clampedFrame(origin: proposed, size: panel.frame.size, on: screen, snap: false)
        panel.setFrameOrigin(clamped.origin)
        persistNormalizedPosition(for: clamped, on: screen)
    }

    private func enableKeyboardFocus() {
        guard let panel, let inputOverlay, !isEffectivelyHidden, !clickThrough else { return }
        panel.allowKeyFocus = true
        panel.makeKey()
        panel.makeFirstResponder(inputOverlay)
        inputOverlay.needsDisplay = true
    }

    private func releaseKeyboardFocus() {
        guard let panel else { return }
        if panel.isKeyWindow {
            panel.resignKey()
        }
        panel.allowKeyFocus = false
        inputOverlay?.needsDisplay = true
    }

    // MARK: - Milestones & Celebration

    private func checkMilestonesIfNeeded(active: Bool, rest: Bool, mode: String) {
        guard activity.storageWarning == nil && activity.archiveWarning == nil else { return }
        let now = Date()
        let today = activity.today
        let revision = activity.historyRevision
        let presses = activity.localToday.presses
        let actions = MedalActions.earned

        guard let baseline = milestoneBaseline else {
            var local = activity.localPersonalDays()
            local[today] = activity.localToday
            let state = JourneyState.calculate(days: local, today: today, actions: actions)
            milestoneBaseline = (state.level, Set(state.earned.keys))
            lastMilestoneCheck = now
            lastMilestoneRevision = revision
            lastMilestonePresses = presses
            lastMilestoneActionsCount = actions.count
            lastMilestoneToday = today
            return
        }

        let changed =
            presses != lastMilestonePresses
            || actions.count != lastMilestoneActionsCount
            || revision != lastMilestoneRevision
            || today != lastMilestoneToday
        guard changed else { return }

        let interval: TimeInterval = actions.count > lastMilestoneActionsCount ? 5.0 : 60.0
        guard now.timeIntervalSince(lastMilestoneCheck) >= interval else { return }

        var local = activity.localPersonalDays()
        local[today] = activity.localToday
        let state = JourneyState.calculate(days: local, today: today, actions: actions)
        let nextEarned = Set(state.earned.keys)
        let gainedLevel = state.level > baseline.level
        let gainedMedal = !nextEarned.subtracting(baseline.earned).isEmpty
        let regressed = state.level < baseline.level || nextEarned.count < baseline.earned.count

        milestoneBaseline = (state.level, nextEarned)
        lastMilestoneCheck = now
        lastMilestoneRevision = revision
        lastMilestonePresses = presses
        lastMilestoneActionsCount = actions.count
        lastMilestoneToday = today

        if !regressed && (gainedLevel || gainedMedal) && active && !rest && !isEffectivelyHidden && mode != "counts" {
            sendSignal("celebrate", value: 0)
        }
    }

    // MARK: - Multi-Screen Placement & Snapping

    private func logicalWindowSize(for mode: String) -> NSSize {
        let baseHeight: CGFloat = (mode == "counts") ? 84.0 : 230.0
        return NSSize(
            width: (272.0 * scale).rounded(),
            height: (baseHeight * scale).rounded())
    }

    private func screenID(for screen: NSScreen) -> UInt32? {
        (screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value
    }

    private func preferredScreen() -> NSScreen? {
        if let savedID = options.displayID,
            let match = NSScreen.screens.first(where: { screenID(for: $0) == savedID })
        {
            return match
        }
        if let current = panel?.screen, NSScreen.screens.contains(where: { $0 === current }) {
            return current
        }
        return NSScreen.main ?? NSScreen.screens.first
    }

    private func screenForFrame(_ rect: NSRect, pointer: NSPoint?) -> NSScreen? {
        var bestScreen: NSScreen?
        var bestArea: CGFloat = 0
        for screen in NSScreen.screens {
            let intersection = rect.intersection(screen.frame)
            if !intersection.isNull {
                let area = intersection.width * intersection.height
                if area > bestArea {
                    bestArea = area
                    bestScreen = screen
                }
            }
        }
        if let bestScreen { return bestScreen }
        if let pointer, let match = NSScreen.screens.first(where: { $0.frame.contains(pointer) }) {
            return match
        }
        return preferredScreen()
    }

    private func hasAdjacentScreen(to screen: NSScreen, edge: ScreenEdge) -> Bool {
        let f = screen.frame
        let tol: CGFloat = 4.0
        for other in NSScreen.screens where other !== screen {
            let o = other.frame
            let overlapY = min(f.maxY, o.maxY) - max(f.minY, o.minY) > 10
            let overlapX = min(f.maxX, o.maxX) - max(f.minX, o.minX) > 10
            switch edge {
            case .left:
                if overlapY && abs(o.maxX - f.minX) <= tol { return true }
            case .right:
                if overlapY && abs(o.minX - f.maxX) <= tol { return true }
            case .top:
                if overlapX && abs(o.minY - f.maxY) <= tol { return true }
            case .bottom:
                if overlapX && abs(o.maxY - f.minY) <= tol { return true }
            }
        }
        return false
    }

    private func snappedOriginDuringDrag(proposedOrigin: NSPoint, size: NSSize, pointer: NSPoint) -> NSPoint {
        guard let screen = NSScreen.screens.first(where: { $0.frame.contains(pointer) }) ?? preferredScreen() else {
            return proposedOrigin
        }
        let visible = screen.visibleFrame
        var origin = proposedOrigin

        if !hasAdjacentScreen(to: screen, edge: .top) {
            let maxY = visible.maxY - size.height
            if origin.y > maxY { origin.y = maxY }
        }
        if !hasAdjacentScreen(to: screen, edge: .bottom) {
            if origin.y < visible.minY { origin.y = visible.minY }
        }
        if !hasAdjacentScreen(to: screen, edge: .left) {
            if origin.x < visible.minX { origin.x = visible.minX }
        }
        if !hasAdjacentScreen(to: screen, edge: .right) {
            let maxX = visible.maxX - size.width
            if origin.x > maxX { origin.x = maxX }
        }

        if options.edgeSnap {
            let t = Self.edgeSnapThreshold
            if !hasAdjacentScreen(to: screen, edge: .left), abs(origin.x - visible.minX) <= t {
                origin.x = visible.minX
            } else if !hasAdjacentScreen(to: screen, edge: .right),
                abs((origin.x + size.width) - visible.maxX) <= t
            {
                origin.x = visible.maxX - size.width
            }
            if !hasAdjacentScreen(to: screen, edge: .bottom), abs(origin.y - visible.minY) <= t {
                origin.y = visible.minY
            } else if !hasAdjacentScreen(to: screen, edge: .top),
                abs((origin.y + size.height) - visible.maxY) <= t
            {
                origin.y = visible.maxY - size.height
            }
        }

        return origin
    }

    private func clampedFrame(origin: NSPoint, size: NSSize, on screen: NSScreen, snap: Bool) -> NSRect {
        let visible = screen.visibleFrame
        let maxOriginX = max(visible.minX, visible.maxX - size.width)
        let maxOriginY = max(visible.minY, visible.maxY - size.height)
        var x = min(maxOriginX, max(visible.minX, origin.x))
        var y = min(maxOriginY, max(visible.minY, origin.y))

        if snap {
            let t = Self.edgeSnapThreshold
            if !hasAdjacentScreen(to: screen, edge: .left), abs(x - visible.minX) <= t {
                x = visible.minX
            } else if !hasAdjacentScreen(to: screen, edge: .right), abs(x - maxOriginX) <= t {
                x = maxOriginX
            }
            if !hasAdjacentScreen(to: screen, edge: .bottom), abs(y - visible.minY) <= t {
                y = visible.minY
            } else if !hasAdjacentScreen(to: screen, edge: .top), abs(y - maxOriginY) <= t {
                y = maxOriginY
            }
        }

        return NSRect(x: x.rounded(), y: y.rounded(), width: size.width, height: size.height)
    }

    private func placeAtomically(size: NSSize? = nil, on screen: NSScreen?) {
        guard let panel, let screen, !dragging else { return }
        let targetSize = size ?? logicalWindowSize(for: effectiveMode)
        let visible = screen.visibleFrame
        let dx = max(0, visible.width - targetSize.width)
        let dy = max(0, visible.height - targetSize.height)
        let nx = min(1.0, max(0.0, options.x.isFinite ? options.x : 0.8))
        let ny = min(1.0, max(0.0, options.y.isFinite ? options.y : 0.1))
        let origin = NSPoint(
            x: (visible.minX + dx * CGFloat(nx)).rounded(),
            y: (visible.minY + dy * CGFloat(1.0 - ny)).rounded())
        let rect = NSRect(origin: origin, size: targetSize)
        if panel.frame != rect {
            panel.setFrame(rect, display: true)
        }
    }

    private func persistNormalizedPosition(for frame: NSRect, on screen: NSScreen) {
        let visible = screen.visibleFrame
        let dx = visible.width - frame.width
        let dy = visible.height - frame.height
        var next = options
        if dx > 0 {
            next.x = min(1.0, max(0.0, Double((frame.minX - visible.minX) / dx)))
        }
        if dy > 0 {
            next.y = min(1.0, max(0.0, Double((visible.maxY - frame.maxY) / dy)))
        }
        next.displayID = screenID(for: screen)
        lastAppliedX = next.x
        lastAppliedY = next.y
        lastAppliedDisplayID = next.displayID
        if next != options {
            suppressReposition = true
            options = next
            suppressReposition = false
        }
    }

    // MARK: - NSWindowDelegate

    func windowDidResignKey(_ notification: Notification) {
        panel?.allowKeyFocus = false
        inputOverlay?.needsDisplay = true
    }

    func windowDidChangeBackingProperties(_ notification: Notification) {
        if webReady, let webView, !useFallback {
            webView.callAsyncJavaScript(
                "window.dispatchEvent(new Event('resize'));",
                arguments: [:],
                in: nil,
                in: .page,
                completionHandler: nil)
        }
        syncState()
    }

    // MARK: - Context Menu

    private func buildContextMenu() -> NSMenu {
        let menu = NSMenu()
        menu.autoenablesItems = false
        let snap = currentSnapshot()

        let openItem = NSMenuItem(
            title: L10n.t("装扮桌面伙伴…", "Customize companion…"),
            action: #selector(menuOpenCompanions),
            keyEquivalent: "")
        openItem.target = self
        menu.addItem(openItem)

        let greetItem = NSMenuItem(
            title: L10n.t("打个招呼", "Say hello"),
            action: #selector(menuGreet),
            keyEquivalent: "")
        greetItem.target = self
        greetItem.isEnabled = snap.active && !snap.rest && snap.mode != "counts"
        menu.addItem(greetItem)

        menu.addItem(.separator())

        // Mode submenu
        let modeParent = NSMenuItem(title: L10n.t("显示内容", "Display"), action: nil, keyEquivalent: "")
        let modeMenu = NSMenu()
        modeMenu.autoenablesItems = false
        let hasCompanion = assetCache.hasCompanion
        let currentModeTag = showBuddyFlag && hasCompanion ? (buddyOnlyFlag ? 1 : 2) : 0
        let modeEntries: [(String, Int, Bool)] = [
            (L10n.t("仅数字", "Counters only"), 0, true),
            (L10n.t("仅伙伴", "Buddy only"), 1, hasCompanion),
            (L10n.t("伙伴与数字", "Buddy and counters"), 2, hasCompanion),
        ]
        for (title, tag, enabled) in modeEntries {
            let item = NSMenuItem(title: title, action: #selector(menuSetMode(_:)), keyEquivalent: "")
            item.target = self
            item.tag = tag
            item.isEnabled = enabled
            item.state = (tag == currentModeTag) ? .on : .off
            modeMenu.addItem(item)
        }
        modeParent.submenu = modeMenu
        menu.addItem(modeParent)

        // Size submenu
        let sizeParent = NSMenuItem(title: L10n.t("大小", "Size"), action: nil, keyEquivalent: "")
        let sizeMenu = NSMenu()
        let sizeEntries: [(String, Int)] = [
            (L10n.t("紧凑 (86%)", "Small (86%)"), 0),
            (L10n.t("标准 (100%)", "Regular (100%)"), 1),
            (L10n.t("宽松 (120%)", "Large (120%)"), 2),
        ]
        for (title, tag) in sizeEntries {
            let item = NSMenuItem(title: title, action: #selector(menuSetSize(_:)), keyEquivalent: "")
            item.target = self
            item.tag = tag
            item.state = (options.size == tag) ? .on : .off
            sizeMenu.addItem(item)
        }
        sizeParent.submenu = sizeMenu
        menu.addItem(sizeParent)

        // Opacity submenu
        let opacityParent = NSMenuItem(title: L10n.t("透明度", "Opacity"), action: nil, keyEquivalent: "")
        let opacityMenu = NSMenu()
        let currentPercent = Int((options.opacity * 100.0).rounded())
        for percent in [100, 92, 85, 75, 60, 50] {
            let item = NSMenuItem(title: "\(percent)%", action: #selector(menuSetOpacity(_:)), keyEquivalent: "")
            item.target = self
            item.tag = percent
            item.state = abs(currentPercent - percent) <= 1 ? .on : .off
            opacityMenu.addItem(item)
        }
        opacityParent.submenu = opacityMenu
        menu.addItem(opacityParent)

        menu.addItem(.separator())

        let pinItem = NSMenuItem(
            title: L10n.t("置顶显示", "Pin on top"),
            action: #selector(menuTogglePinned),
            keyEquivalent: "")
        pinItem.target = self
        pinItem.state = options.pinned ? .on : .off
        menu.addItem(pinItem)

        let snapItem = NSMenuItem(
            title: L10n.t("贴近边缘吸附", "Gentle edge snap"),
            action: #selector(menuToggleEdgeSnap),
            keyEquivalent: "")
        snapItem.target = self
        snapItem.state = options.edgeSnap ? .on : .off
        menu.addItem(snapItem)

        let motionItem = NSMenuItem(
            title: L10n.t("减少动态效果", "Reduce motion"),
            action: #selector(menuToggleReducedMotion),
            keyEquivalent: "")
        motionItem.target = self
        motionItem.state = options.reducedMotion ? .on : .off
        menu.addItem(motionItem)

        menu.addItem(.separator())

        let keyboardItem = NSMenuItem(
            title: L10n.t("方向键微调位置", "Nudge with arrow keys"),
            action: #selector(menuKeyboardMove),
            keyEquivalent: "")
        keyboardItem.target = self
        menu.addItem(keyboardItem)

        let passItem = NSMenuItem(
            title: L10n.t("开启鼠标穿透…", "Enable click-through…"),
            action: #selector(menuEnableClickThrough),
            keyEquivalent: "")
        passItem.target = self
        menu.addItem(passItem)

        let resetItem = NSMenuItem(
            title: L10n.t("重置位置", "Reset position"),
            action: #selector(menuResetPosition),
            keyEquivalent: "")
        resetItem.target = self
        menu.addItem(resetItem)

        menu.addItem(.separator())

        let hideItem = NSMenuItem(
            title: L10n.t("关闭悬浮窗", "Hide floating window"),
            action: #selector(menuHidePanel),
            keyEquivalent: "")
        hideItem.target = self
        menu.addItem(hideItem)

        return menu
    }

    @objc private func menuOpenCompanions() { openCompanionsTab() }
    @objc private func menuGreet() { handleSingleClick() }

    @objc private func menuSetMode(_ sender: NSMenuItem) {
        let show = sender.tag != 0
        let solo = sender.tag == 1
        isWritingDefaults = true
        UserDefaults.standard.set(show, forKey: SavedBuddy.visibleKey)
        UserDefaults.standard.set(solo, forKey: SavedBuddy.modeKey)
        isWritingDefaults = false
        lastKnownShowBuddy = show
        lastKnownBuddyOnly = solo
        apply()
    }

    @objc private func menuSetSize(_ sender: NSMenuItem) {
        guard (0...2).contains(sender.tag) else { return }
        options.size = sender.tag
    }

    @objc private func menuSetOpacity(_ sender: NSMenuItem) {
        let value = min(1.0, max(0.5, Double(sender.tag) / 100.0))
        options.opacity = value
    }

    @objc private func menuTogglePinned() { options.pinned.toggle() }
    @objc private func menuToggleEdgeSnap() { options.edgeSnap.toggle() }
    @objc private func menuToggleReducedMotion() {
        options.reducedMotion.toggle()
        syncState()
    }

    @objc private func menuKeyboardMove() { enableKeyboardFocus() }

    @objc private func menuEnableClickThrough() {
        let alert = NSAlert()
        alert.messageText = L10n.t("开启鼠标穿透？", "Enable click through?")
        alert.informativeText = L10n.t(
            "右键点击菜单栏图标或在设置中可取消穿透。重启后自动取消。",
            "Right-click the menu bar icon or use Settings to restore clicks. Resets on restart.")
        alert.addButton(withTitle: L10n.t("开启", "Enable"))
        alert.addButton(withTitle: L10n.t("取消", "Cancel"))
        alert.window.level = .floating
        NSApp.activate(ignoringOtherApps: true)
        if alert.runModal() == .alertFirstButtonReturn {
            clickThrough = true
        }
    }

    @objc private func menuResetPosition() { reset() }
    @objc private func menuHidePanel() { options.enabled = false }
}

struct CompanionDisplayControl: View {
    @ObservedObject var panel: FloatingPanel
    @AppStorage(SavedBuddy.key) private var gear = Data()
    @AppStorage(SavedBuddy.imageKey) private var image = Data()
    @AppStorage(SavedBuddy.visibleKey) private var showBuddy = false
    @AppStorage(SavedBuddy.modeKey) private var buddyOnly = false

    private var hasCompanion: Bool { !gear.isEmpty || !image.isEmpty }

    var body: some View {
        if hasCompanion {
            if panel.options.enabled && showBuddy {
                Menu {
                    Button { buddyOnly = true } label: {
                        if buddyOnly {
                            Label(L10n.t("仅显示伙伴", "Buddy only"), systemImage: "checkmark")
                        } else {
                            Text(L10n.t("仅显示伙伴", "Buddy only"))
                        }
                    }
                    Button { buddyOnly = false } label: {
                        if !buddyOnly {
                            Label(L10n.t("伙伴与数字", "Buddy and counters"), systemImage: "checkmark")
                        } else {
                            Text(L10n.t("伙伴与数字", "Buddy and counters"))
                        }
                    }
                    Divider()
                    Button(L10n.t("关闭悬浮窗", "Hide floating window")) { panel.options.enabled = false }
                } label: {
                    Label(L10n.t("桌面显示中", "On desktop"), systemImage: "checkmark.circle")
                }.fixedSize()
            } else {
                Button(L10n.t("在桌面显示", "Show on desktop")) {
                    let keepBuddyOnly =
                        (UserDefaults.standard.object(forKey: SavedBuddy.modeKey) as? Bool == true)
                        && (UserDefaults.standard.object(forKey: SavedBuddy.visibleKey) as? Bool != false)
                    buddyOnly = keepBuddyOnly
                    showBuddy = true
                    if !panel.options.enabled { panel.options.enabled = true }
                }
            }
        }
    }
}

struct FloatingSettings: View {
    @ObservedObject var panel: FloatingPanel
    @State private var confirming = false
    @AppStorage(SavedBuddy.key) private var savedGear = Data()
    @AppStorage(SavedBuddy.imageKey) private var savedImage = Data()
    @AppStorage(SavedBuddy.visibleKey) private var showBuddy = false
    @AppStorage(SavedBuddy.modeKey) private var buddyOnly = false
    @AppStorage("buddy.suggestions.v1") private var suggestions = true

    var body: some View {
        Toggle(L10n.t("桌面实时悬浮窗", "Live floating window"), isOn: $panel.options.enabled)
        Toggle(L10n.t("根据最近七天推荐键帽", "Suggest characters from the last 7 days"), isOn: $suggestions)
        if panel.options.enabled {
            Picker(L10n.t("悬浮窗内容", "Window content"), selection: Binding(
                get: { showBuddy ? (buddyOnly ? 1 : 2) : 0 },
                set: { showBuddy = $0 != 0; buddyOnly = $0 == 1 }
            )) {
                Text(L10n.t("数字", "Counters")).tag(0)
                Text(L10n.t("伙伴", "Buddy")).tag(1)
                Text(L10n.t("伙伴与数字", "Both")).tag(2)
            }.pickerStyle(.segmented)
            if showBuddy && savedGear.isEmpty && savedImage.isEmpty {
                Text(L10n.t("请先在桌面伙伴中保存搭配。", "Save a companion outfit first.")).font(.caption)
            }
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
                Toggle(L10n.t("贴边吸附", "Edge snap"), isOn: $panel.options.edgeSnap)
                Toggle(L10n.t("减少动态", "Reduce motion"), isOn: $panel.options.reducedMotion)
            }
            HStack {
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
