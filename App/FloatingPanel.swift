import AppKit
import Combine
import SwiftUI
import WebKit

private final class CompanionPanel: NSPanel {
    var allowKeyFocus = false

    override var canBecomeKey: Bool { allowKeyFocus }
    override var canBecomeMain: Bool { false }

    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect {
        frameRect
    }
}

private final class CompanionContainerView: NSView {
    var onEffectiveAppearanceChange: (() -> Void)?

    override var isOpaque: Bool { false }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        onEffectiveAppearanceChange?()
    }
}

private enum ProbeHit: String, Equatable {
    case none = ""
    case pat = "pat"
    case trick = "trick"
    case stats = "stats"

    var isBuddy: Bool { self == .pat || self == .trick }
}

private struct PlaceState: Equatable {
    let x: Double
    let y: Double
    let left: Bool
    let right: Bool
    let top: Bool
    let bottom: Bool
    let shared: Bool
}

private struct PayloadFingerprint: Equatable {
    let assetRevision: Int
    let mode: String
    let en: Bool
    let dark: Bool
    let active: Bool
    let rest: Bool
    let status: String
    let presses: Int
    let metersDeci: Int
    let pressGoal: Int
    let meterGoalDeci: Int
    let reduced: Bool
    let hidden: Bool
    let scaleIndex: Int
    let talk: String
    let autoHide: Bool
}

private final class CompanionInputOverlay: NSView {
    var onResolvePointerDown: ((NSPoint) -> (hit: ProbeHit, tucked: Bool))?
    var onPressStart: ((ProbeHit) -> Void)?
    var onPressCancel: (() -> Void)?
    var onSingleClick: ((ProbeHit) -> Void)?
    var onDoubleClick: (() -> Void)?
    var onTripleClick: (() -> Void)?
    var onLongPressJump: ((Double) -> Void)?
    var onTuckedReunionClick: (() -> Void)?
    var onDragStart: ((Bool) -> Void)?
    var onDragMove: ((NSPoint, NSPoint) -> Void)?
    var onDragVelocity: ((Double) -> Void)?
    var onDragEnd: ((Bool) -> Void)?
    var onFallbackHover: ((Bool) -> Void)?
    var onBuildContextMenu: (() -> NSMenu?)?
    var onInteractionEnd: (() -> Void)?
    weak var openMenu: NSMenu?
    var interacting: Bool { isPointerDown || isDragging || openMenu != nil || pendingTapTask != nil }
    var onNudge: ((CGFloat, CGFloat) -> Void)?
    var onKeyboardAction: (() -> Void)?
    var onReleaseKeyboardFocus: (() -> Void)?

    var focusRingRect: NSRect? {
        didSet {
            if window?.isKeyWindow == true && window?.firstResponder === self {
                needsDisplay = true
            }
        }
    }

    private(set) var isPointerDown = false
    private(set) var isDragging = false

    private var trackingAreaRef: NSTrackingArea?
    private var downHit: ProbeHit = .none
    private var downTucked = false
    private var pressSignalActive = false
    private var pushedCursor = false
    private var fallbackHovered = false
    private var downMouseScreen: NSPoint = .zero
    private var downTimestamp: TimeInterval = 0
    private var lastMouseScreen: NSPoint = .zero
    private var lastDragTime: TimeInterval = 0
    private var lastDragSignalTime: TimeInterval = 0
    private var pendingTapCount = 0
    private var pendingTapHit: ProbeHit = .none
    private var pendingTapTask: DispatchWorkItem?

    private static let dragThreshold: CGFloat = 5.0
    private static let longPressThresholdMs: Double = 450.0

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

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        if window == nil {
            cancelInteraction(notifyCancel: true)
        }
    }

    override func draw(_ dirtyRect: NSRect) {
        guard window?.isKeyWindow == true, window?.firstResponder === self else { return }
        let baseRect = focusRingRect ?? bounds
        let ringRect = baseRect.insetBy(dx: 2, dy: 2)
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
                "拖动移动位置，单击互动，长按蓄力弹跳，双击打开桌面伙伴，三击触发彩蛋，右键打开设置菜单",
                "Drag to move, click to interact, hold to jump, double-click to open Companions, triple-click for combo, right-click for settings"))
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let existing = trackingAreaRef {
            removeTrackingArea(existing)
        }
        let area = NSTrackingArea(
            rect: .zero,
            options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil)
        addTrackingArea(area)
        trackingAreaRef = area
    }

    override func mouseEntered(with event: NSEvent) {
        guard !isDragging else { return }
        if !fallbackHovered {
            fallbackHovered = true
            onFallbackHover?(true)
        }
    }

    override func mouseExited(with event: NSEvent) {
        guard !isDragging else { return }
        clearFallbackHoverIfNeeded()
    }

    override func mouseDown(with event: NSEvent) {
        guard event.buttonNumber == 0 else { return }
        if event.modifierFlags.contains(.control) {
            cancelInteraction(notifyCancel: true)
            showContextMenu(with: event)
            return
        }
        if isPointerDown {
            cancelInteraction(notifyCancel: true)
        }
        let local = convert(event.locationInWindow, from: nil)
        let topLeft = NSPoint(x: local.x, y: bounds.height - local.y)
        let resolved = onResolvePointerDown?(topLeft) ?? (.none, false)
        guard resolved.hit != .none else { return }

        pendingTapTask?.cancel()
        pendingTapTask = nil
        if !resolved.hit.isBuddy || resolved.tucked {
            pendingTapCount = 0
            pendingTapHit = .none
        }

        isPointerDown = true
        isDragging = false
        downHit = resolved.hit
        downTucked = resolved.tucked
        pressSignalActive = false
        downMouseScreen = NSEvent.mouseLocation
        downTimestamp = event.timestamp
        lastMouseScreen = downMouseScreen
        lastDragTime = event.timestamp
        lastDragSignalTime = 0

        if resolved.hit.isBuddy && !resolved.tucked {
            pressSignalActive = true
            onPressStart?(resolved.hit)
        }
    }

    override func mouseDragged(with event: NSEvent) {
        guard isPointerDown else { return }
        if (NSEvent.pressedMouseButtons & 1) == 0 {
            cancelInteraction(notifyCancel: true)
            return
        }
        let nowScreen = NSEvent.mouseLocation
        let totalDx = nowScreen.x - downMouseScreen.x
        let totalDy = nowScreen.y - downMouseScreen.y
        if !isDragging {
            guard hypot(totalDx, totalDy) >= Self.dragThreshold else { return }
            isDragging = true
            pressSignalActive = false
            clearPendingTap()
            pushClosedHandCursor()
            onDragStart?(downTucked)
        }
        onDragMove?(NSPoint(x: totalDx, y: totalDy), nowScreen)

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
        guard isPointerDown else { return }
        defer { onInteractionEnd?() }
        let wasDragging = isDragging
        let hit = downHit
        let tucked = downTucked
        let hadPress = pressSignalActive
        let holdMs = max(0.0, (event.timestamp - downTimestamp) * 1000.0)

        isPointerDown = false
        isDragging = false
        pressSignalActive = false
        downHit = .none
        downTucked = false

        if wasDragging {
            popClosedHandCursor()
            onDragEnd?(false)
            return
        }

        guard hit.isBuddy else {
            clearPendingTap()
            return
        }

        if tucked {
            clearPendingTap()
            onTuckedReunionClick?()
            return
        }

        if holdMs >= Self.longPressThresholdMs {
            clearPendingTap()
            onLongPressJump?(holdMs)
            return
        }

        let nextCount = pendingTapCount + 1
        if nextCount >= 3 {
            clearPendingTap()
            onTripleClick?()
            return
        }

        if hadPress {
            onPressCancel?()
        }

        pendingTapCount = nextCount
        pendingTapHit = hit
        let isDouble = (nextCount == 2)
        let delay = tapDisambiguationDelay(forDouble: isDouble)
        let task = DispatchWorkItem { [weak self] in
            guard let self else { return }
            let resolvedHit = self.pendingTapHit
            self.pendingTapTask = nil
            defer { self.onInteractionEnd?() }
            self.pendingTapCount = 0
            self.pendingTapHit = .none
            if isDouble {
                self.onDoubleClick?()
            } else if resolvedHit.isBuddy {
                self.onSingleClick?(resolvedHit)
            }
        }
        pendingTapTask = task
        DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: task)
    }

    override func rightMouseDown(with event: NSEvent) {
        cancelInteraction(notifyCancel: true)
        showContextMenu(with: event)
    }

    override func keyDown(with event: NSEvent) {
        let step: CGFloat = event.modifierFlags.contains(.shift) ? 28.0 : 12.0
        switch event.keyCode {
        case 123: onNudge?(-step, 0)
        case 124: onNudge?(step, 0)
        case 125: onNudge?(0, -step)
        case 126: onNudge?(0, step)
        case 36, 76, 49: onKeyboardAction?()
        case 53: onReleaseKeyboardFocus?()
        case 109 where event.modifierFlags.contains(.shift): showContextMenu(with: nil)
        default: super.keyDown(with: event)
        }
    }

    func clearFallbackHoverIfNeeded() {
        guard fallbackHovered else { return }
        fallbackHovered = false
        onFallbackHover?(false)
    }

    func cancelInteraction(notifyCancel: Bool) {
        clearPendingTap()
        let wasDragging = isDragging
        let hadPress = pressSignalActive
        isPointerDown = false
        isDragging = false
        pressSignalActive = false
        downHit = .none
        downTucked = false
        popClosedHandCursor()
        if wasDragging {
            onDragEnd?(true)
        } else if hadPress && notifyCancel {
            onPressCancel?()
        }
    }

    private func clearPendingTap() {
        pendingTapTask?.cancel()
        pendingTapTask = nil
        pendingTapCount = 0
        pendingTapHit = .none
    }

    private func tapDisambiguationDelay(forDouble: Bool) -> TimeInterval {
        let sys = min(0.5, max(0.18, NSEvent.doubleClickInterval))
        return forDouble ? min(0.35, sys) : sys
    }

    private func showContextMenu(with event: NSEvent?) {
        guard let menu = onBuildContextMenu?() else { return }
        openMenu = menu
        defer { openMenu = nil; onInteractionEnd?() }
        if let event {
            NSMenu.popUpContextMenu(menu, with: event, for: self)
        } else {
            let anchor = focusRingRect ?? bounds
            menu.popUp(positioning: nil, at: NSPoint(x: anchor.midX, y: anchor.midY), in: self)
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
    private(set) var gear: StudioGear?
    private(set) var parsedGear: [String:Any]?
    var imageData: Data?
    var joyData: Data?
    private(set) var revision = 0
    var hasCompanion: Bool { gear != nil }

    mutating func replace(with next: StudioGear?) {
        guard next != gear else { return }
        gear = next
        imageData = nil
        joyData = nil
        revision += 1
        parsedGear = next.map {
            ["id":$0.id, "hat":$0.hat, "eyes":$0.eyes, "neck":$0.neck, "tone":$0.tone, "finish":$0.finish]
        }
    }
}

private struct FallbackSummary: View {
    let mode: String
    let imageData: Data?
    let joyData: Data?
    let hello: String
    let legend: String
    let greeting: Bool
    let talk: String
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
            let showStrip = (mode == "both")
            let showBubble = greeting && talk != "off"
            let activeBytes = (greeting ? joyData : nil) ?? imageData
            VStack(spacing: 4 * scale) {
                if showBubble {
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
        var talk = "all"
        var autoHide = false

        enum CodingKeys: String, CodingKey {
            case enabled, pinned, size, opacity, x, y, edgeSnap, reducedMotion, displayID, talk, autoHide
        }

        init(
            enabled: Bool = false, pinned: Bool = true, size: Int = 1, opacity: Double = 0.92,
            x: Double = 0.8, y: Double = 0.1, edgeSnap: Bool = true, reducedMotion: Bool = false,
            displayID: UInt32? = nil, talk: String = "all", autoHide: Bool = false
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
            self.talk = Self.normalizedTalk(talk)
            self.autoHide = autoHide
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
            let rawTalk = try c.decodeIfPresent(String.self, forKey: .talk) ?? "all"
            talk = Self.normalizedTalk(rawTalk)
            autoHide = try c.decodeIfPresent(Bool.self, forKey: .autoHide) ?? false
        }

        static func normalizedTalk(_ value: String) -> String {
            switch value {
            case "all", "some", "off": return value
            default: return "all"
            }
        }
    }

    private enum ScreenEdge { case left, right, top, bottom }

    private static let key = "floating.v1"
    private static let edgeSnapThreshold: CGFloat = 14.0
    private static let probeInterval: TimeInterval = 1.0 / 30.0
    private static let pushHideThreshold: Double = 0.6

    private let activity: ActivityStore
    private var panel: CompanionPanel?
    private var containerView: CompanionContainerView?
    private var webView: WKWebView?
    private var webDelegate: MotionWebDelegate?
    private var fallbackHost: NSHostingView<FallbackSummary>?
    private var inputOverlay: CompanionInputOverlay?

    private var timer: AnyCancellable?
    private var probeTimer: Timer?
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

    private var mountGeneration = 0
    private var measureGeneration = 0
    private var probeGeneration = 0
    private var probeInFlight = false
    private var probeWasActive = false
    private var lastProbeHit: ProbeHit = .none
    private var lastKnownTucked = false

    private var measuredSize: NSSize = NSSize(width: 128, height: 128)
    private var hasMeasuredSize = false
    private var currentVisRect: NSRect = .zero
    private var lastPlacedState: PlaceState?
    private var lastPushedFingerprint: PayloadFingerprint?
    private var lastMeasuredAssetRevision = -1
    private var lastMeasuredMode = ""
    private var lastMeasuredScaleIndex = -1
    private var pendingTransition = false
    private var deferredChange = false
    private var lastDay: String?
    private var shield = false
    private var fallbackTask: Task<Void,Never>?
    private var fallbackRevision = -1
    @Published private(set) var configured = false

    private var dragStartVisOrigin: NSPoint = .zero
    private var dragStartedTucked = false
    private var currentPushRatio: Double = 0
    private var lastPushSignalTime: TimeInterval = 0

    private var fallbackGreeting = false
    private var fallbackGreetingTask: DispatchWorkItem?
    private var lastAppliedMode: String = ""
    private var lastAppliedScaleIndex: Int = -1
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
            guard options != oldValue else { return }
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
            guard clickThrough != oldValue else { return }
            probeGeneration += 1
            probeInFlight = false
            if clickThrough {
                stopProbeTimer(sendLeaveProbe: true)
                inputOverlay?.clearFallbackHoverIfNeeded()
                inputOverlay?.cancelInteraction(notifyCancel: true)
                panel?.ignoresMouseEvents = true
            } else {
                updateMouseIgnoreForCurrentState()
                updateProbeTimerState()
            }
        }
    }

    private var scale: CGFloat {
        let index = min(2, max(0, options.size))
        return [0.86, 1.0, 1.2][index]
    }

    private var requestedDisplay: BuddyRotation.Display {
        if sessionHidden || systemSleeping || screenLocked || shield || !activity.rotation.usable { return .protected }
        if !options.enabled { return .off }
        return showBuddyFlag ? .visible : .digits
    }

    private var isEffectivelyHidden: Bool {
        // Also called from the existing pointer probe. Never read defaults,
        // history or the roster on that path.
        !options.enabled || sessionHidden || systemSleeping || screenLocked || shield ||
            (lastKnownShowBuddy && lastKnownBuddyOnly && !assetCache.hasCompanion)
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

        activity.rotation.changed = { [weak self] in self?.apply() }
        measuredSize = defaultVisibleSize(for: effectiveMode)

        // Upgrade migration: previously saved gear with visible flag absent and enabled panel shows both.
        if options.enabled
            && UserDefaults.standard.object(forKey: SavedBuddy.visibleKey) == nil
            && activity.rotation.usable && activity.rotation.legacy != nil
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
        lastKnownTucked = false
        var next = options
        next.x = 0.5
        next.y = 0.85
        next.displayID = nil
        suppressReposition = true
        options = next
        suppressReposition = false
        lastAppliedX = next.x
        lastAppliedY = next.y
        lastAppliedDisplayID = next.displayID
        if webReady && !useFallback {
            sendSignal("reset", value: 0)
        }
        placeAtomically(on: NSScreen.main ?? NSScreen.screens.first, forcePlace: true)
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

        activity.$sessionHidden.combineLatest(activity.$presentation,activity.$buddyShielded)
            .map { $0 || $1 || $2 }
            .removeDuplicates()
            .sink { [weak self] hidden in
                guard let self else { return }
                sessionHidden = hidden
                if hidden { apply() }
                else { DispatchQueue.main.async { [weak self] in self?.apply() } }
            }.store(in:&cancellables)

        activity.$privacyRevision.map { [weak self] _ in self?.activity.privacy.blocked ?? true }
            .removeDuplicates().sink { [weak self] blocked in
                self?.shield = blocked
                self?.apply()
            }.store(in:&cancellables)

        activity.$historyRevision.dropFirst().sink { [weak self] _ in
            guard let self else { return }
            // Source replacement or removal must preempt a menu or long press.
            // A normal date rollover can wait for the current gesture to finish.
            if lastDay == RankDay.key(), activity.rotation.plan.mode == .champion || assetCache.gear?.needsUnlocks == true {
                withdraw()
            }
            DispatchQueue.main.async { [weak self] in self?.apply() }
        }.store(in:&cancellables)
        activity.$storageWarning.combineLatest(activity.$archiveWarning)
            .map { [$0,$1] }.removeDuplicates().dropFirst()
            .sink { [weak self] _ in
                self?.withdraw()
                DispatchQueue.main.async { [weak self] in self?.apply(reload:true) }
            }.store(in:&cancellables)
        nc.publisher(for:NSApplication.didBecomeActiveNotification)
            .sink { [weak self] _ in self?.apply(reload:true) }.store(in:&cancellables)
    }

    private func persistOptions() {
        isWritingDefaults = true
        UserDefaults.standard.set(try? JSONEncoder().encode(options), forKey: Self.key)
        isWritingDefaults = false
    }

    @objc private func screensChanged() {
        guard !dragging, !isEffectivelyHidden else { return }
        placeAtomically(on: preferredScreen(), forcePlace: true)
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
        apply()
    }

    @objc private func handleBuddyCleared() {
        milestoneBaseline = nil
        withdraw()
        apply(reload:true)
    }

    @objc private func handleDefaultsChanged() {
        guard !isWritingDefaults else { return }
        let displayChanged = showBuddyFlag != lastKnownShowBuddy || buddyOnlyFlag != lastKnownBuddyOnly
        let languageChanged = L10n.isEnglish != lastKnownEnglish
        lastKnownShowBuddy = showBuddyFlag
        lastKnownBuddyOnly = buddyOnlyFlag
        lastKnownEnglish = L10n.isEnglish
        if languageChanged { inputOverlay?.updateAccessibilityCopy() }
        if displayChanged { apply() }
        else if languageChanged { syncState() }
    }

    private func replaceGear(_ gear: StudioGear?) {
        guard gear != assetCache.gear else { return }
        let animate = panel?.isVisible == true && !isReducedMotion && webReady && !useFallback &&
            gear != nil && assetCache.gear != nil && gear?.id != assetCache.gear?.id
        fallbackGreetingTask?.cancel()
        fallbackGreetingTask = nil
        fallbackGreeting = false
        fallbackTask?.cancel()
        fallbackTask = nil
        measureGeneration += 1
        probeGeneration += 1
        probeInFlight = false
        lastProbeHit = .none
        lastPlacedState = nil
        hasMeasuredSize = false
        assetCache.replace(with:gear)
        pendingTransition = animate
        inputOverlay?.cancelInteraction(notifyCancel:false)
        if gear == nil { lastKnownTucked = false }
    }

    private func withdraw() {
        deferredChange = false
        panel?.orderOut(nil)
        timer = nil
        stopProbeTimer(sendLeaveProbe:false)
        inputOverlay?.openMenu?.cancelTracking()
        inputOverlay?.clearFallbackHoverIfNeeded()
        inputOverlay?.cancelInteraction(notifyCancel:true)
        releaseKeyboardFocus()
        replaceGear(nil)
        pendingTransition = false
        mountGeneration += 1
        measureGeneration += 1
        webView?.stopLoading()
        webView?.navigationDelegate = nil
        webView?.uiDelegate = nil
        webView?.removeFromSuperview()
        webView = nil
        webDelegate = nil
        webLoaded = false
        webReady = false
        fallbackHost?.removeFromSuperview()
        fallbackHost = nil
        lastPushedFingerprint = nil
        lastPlacedState = nil
    }

    private func finishDeferredChange() {
        if deferredChange && !dragging && inputOverlay?.interacting != true { apply() }
    }

    private func transition() {
        guard !isReducedMotion, !isEffectivelyHidden, panel?.isVisible == true, let layer = webView?.layer else { return }
        let fade = CABasicAnimation(keyPath:"opacity")
        fade.duration = 0.32
        fade.fromValue = 0.35
        fade.toValue = 1.0
        layer.add(fade,forKey:"companionTransition")
    }

    // MARK: - Panel & WebView Lifecycle

    private func ensurePanelCreated() {
        guard panel == nil else { return }
        let initialSize = hostWindowSize(
            for: effectiveMode,
            visSize: currentVisibleSize(),
            in: (preferredScreen() ?? NSScreen.main ?? NSScreen.screens.first)?.visibleFrame
                ?? NSRect(x: 0, y: 0, width: 1440, height: 900))
        let window = CompanionPanel(
            contentRect: NSRect(origin: .zero, size: initialSize),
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
        overlay.onResolvePointerDown = { [weak self] point in
            self?.resolvePointerDown(at: point) ?? (.none, false)
        }
        overlay.onPressStart = { [weak self] hit in self?.handlePressStart(hit) }
        overlay.onPressCancel = { [weak self] in self?.handlePressCancel() }
        overlay.onSingleClick = { [weak self] hit in self?.handleSingleClick(hit) }
        overlay.onDoubleClick = { [weak self] in self?.handleDoubleClick() }
        overlay.onTripleClick = { [weak self] in self?.handleTripleClick() }
        overlay.onLongPressJump = { [weak self] ms in self?.handleLongPressJump(durationMs: ms) }
        overlay.onTuckedReunionClick = { [weak self] in self?.handleTuckedReunionClick() }
        overlay.onDragStart = { [weak self] tucked in self?.handleDragStart(tucked: tucked) }
        overlay.onDragMove = { [weak self] delta, pointer in self?.handleDragMove(delta: delta, pointer: pointer) }
        overlay.onDragVelocity = { [weak self] velocity in self?.handleDragVelocity(velocity) }
        overlay.onDragEnd = { [weak self] cancelled in self?.handleDragEnd(cancelled: cancelled) }
        overlay.onFallbackHover = { [weak self] _ in self?.handleFallbackHover() }
        overlay.onBuildContextMenu = { [weak self] in self?.buildContextMenu() }
        overlay.onInteractionEnd = { [weak self] in self?.finishDeferredChange() }
        overlay.onNudge = { [weak self] dx, dy in self?.nudgeBy(dx: dx, dy: dy) }
        overlay.onKeyboardAction = { [weak self] in self?.handleKeyboardAction() }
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
        mountGeneration += 1
        probeGeneration += 1
        probeInFlight = false
        webLoaded = true
        webReady = false
        lastPushedFingerprint = nil
        lastPlacedState = nil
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
        mountGeneration += 1
        let expectedGen = mountGeneration
        let snap = currentSnapshot()
        let payload = makePayload(snapshot: snap)
        let fp = makeFingerprint(snapshot: snap)
        let measuredAssetRev = assetCache.revision
        let measuredMode = snap.mode
        let measuredScaleIdx = options.size
        needsPostMountSync = false

        webView.callAsyncJavaScript(
            """
            const host = document.getElementById('stage');
            if (!host || !globalThis.KMRMotion || typeof globalThis.KMRMotion.mount !== 'function') {
                return { ok: false };
            }
            if (window.__kmrInstance && typeof window.__kmrInstance.destroy === 'function') {
                try { window.__kmrInstance.destroy(); } catch (_) {}
            }
            window.__kmrInstance = globalThis.KMRMotion.mount(host);
            if (!window.__kmrInstance || typeof window.__kmrInstance.update !== 'function') {
                return { ok: false };
            }
            window.__kmrInstance.update(payload);
            let m = null;
            if (typeof window.__kmrInstance.measure === 'function') {
                try { m = window.__kmrInstance.measure(); } catch (_) {}
            }
            return {
                ok: true,
                w: (m && Number.isFinite(m.w)) ? Number(m.w) : 0,
                h: (m && Number.isFinite(m.h)) ? Number(m.h) : 0
            };
            """,
            arguments: ["payload": payload],
            in: nil,
            in: .page
        ) { [weak self] result in
            guard let self, self.mountGeneration == expectedGen, !self.useFallback else { return }
            guard self.assetCache.revision == measuredAssetRev, self.effectiveMode == measuredMode else {
                self.mountMotionStage()
                return
            }
            if case .success(let value) = result,
                let dict = value as? [String: Any],
                (dict["ok"] as? Bool) == true
            {
                self.webReady = true
                self.webProcessTerminations = 0
                self.lastPushedFingerprint = fp
                self.lastMeasuredAssetRevision = measuredAssetRev
                self.lastMeasuredMode = measuredMode
                self.lastMeasuredScaleIndex = measuredScaleIdx
                if let w = dict["w"] as? Double, let h = dict["h"] as? Double, w > 0, h > 0 {
                    self.applyMeasuredSize(NSSize(width: w, height: h))
                } else {
                    self.placeAtomically(on: self.preferredScreen(), forcePlace: true)
                }
                if self.needsPostMountSync {
                    self.needsPostMountSync = false
                    self.syncState(force: true)
                }
                if self.pendingTransition {
                    self.pendingTransition = false
                    self.transition()
                }
                self.updateMouseIgnoreForCurrentState()
                self.updateProbeTimerState()
            } else {
                self.activateFallback()
            }
        }
    }

    private func handleWebProcessTerminated() {
        webReady = false
        probeGeneration += 1
        probeInFlight = false
        stopProbeTimer(sendLeaveProbe: false)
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
        mountGeneration += 1
        measureGeneration += 1
        probeGeneration += 1
        probeInFlight = false
        stopProbeTimer(sendLeaveProbe: false)
        if let webView {
            webView.callAsyncJavaScript(
                "if (window.__kmrInstance && typeof window.__kmrInstance.destroy === 'function') { try { window.__kmrInstance.destroy(); } catch (_) {} }",
                arguments: [:],
                in: nil,
                in: .page,
                completionHandler: nil)
            webView.stopLoading()
            webView.navigationDelegate = nil
            webView.uiDelegate = nil
            webView.configuration.userContentController.removeAllUserScripts()
            webView.removeFromSuperview()
            self.webView = nil
            self.webDelegate = nil
        }
        ensureFallbackHost()
        updateMouseIgnoreForCurrentState()
        placeAtomically(on: preferredScreen(), forcePlace: true)
        syncState(force: true)
    }

    private func ensureFallbackHost() {
        guard let container = containerView, let overlay = inputOverlay else { return }
        if let gear = assetCache.gear, fallbackRevision != assetCache.revision {
            let revision = assetCache.revision
            fallbackRevision = revision
            fallbackTask = Task { [weak self] in
                let painter = CardRasterizer()
                defer { painter.clear() }
                let portrait = try? await painter.portrait(gear)
                let joy = try? await painter.portrait(gear,joy:true)
                guard let self, !Task.isCancelled, !isEffectivelyHidden, useFallback,
                      revision == assetCache.revision else { return }
                assetCache.imageData = portrait
                assetCache.joyData = joy
                syncState(force:true)
            }
        }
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
        updateMouseIgnoreForCurrentState()
    }

    private func updateMouseIgnoreForCurrentState() {
        guard let panel else { return }
        if clickThrough {
            panel.ignoresMouseEvents = true
            return
        }
        if useFallback || !webReady {
            panel.ignoresMouseEvents = false
            return
        }
        if dragging || inputOverlay?.isPointerDown == true {
            panel.ignoresMouseEvents = false
            return
        }
        panel.ignoresMouseEvents = (lastProbeHit == .none)
    }

    private func apply(reload: Bool = false) {
        let display = requestedDisplay
        let next = activity.rotation.refresh(display,reload:reload)
        lastDay = RankDay.key()
        if configured != activity.rotation.hasCompanion { configured = activity.rotation.hasCompanion }
        if display == .protected || display == .off || (display == .visible && buddyOnlyFlag && next == nil) {
            withdraw()
            if !options.enabled { clickThrough = false }
            return
        }
        if display == .visible && next != assetCache.gear && (dragging || inputOverlay?.interacting == true) {
            deferredChange = true
            return
        }
        deferredChange = false
        replaceGear(next)
        ensurePanelCreated()
        guard let panel else { return }
        if webView == nil && !useFallback { setupStageView() }

        syncPanelAppearanceOnly()

        let mode = effectiveMode
        let modeChanged = (mode != lastAppliedMode)
        let scaleChanged = (options.size != lastAppliedScaleIndex)
        let positionChanged =
            options.x != lastAppliedX
            || options.y != lastAppliedY
            || options.displayID != lastAppliedDisplayID

        if modeChanged && lastAppliedMode == "buddy" && mode != "buddy" && lastKnownTucked {
            lastKnownTucked = false
            if webReady && !useFallback {
                sendSignal("reset", value: 0)
            }
        }

        if !dragging && (modeChanged || scaleChanged || positionChanged || !panel.isVisible) {
            lastAppliedMode = mode
            lastAppliedScaleIndex = options.size
            lastAppliedX = options.x
            lastAppliedY = options.y
            lastAppliedDisplayID = options.displayID
            if !hasMeasuredSize || useFallback {
                measuredSize = defaultVisibleSize(for: mode)
            }
            placeAtomically(on: preferredScreen(), forcePlace: false)
        }

        if !useFallback && !webLoaded {
            loadMotionHTML()
        }

        syncState()
        panel.orderFrontRegardless()
        updateProbeTimerState()

        if timer == nil {
            timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect().sink { [weak self] _ in
                self?.handleTick()
            }
        }
    }

    private func handleTick() {
        guard !isEffectivelyHidden else { return }
        if deferredChange { finishDeferredChange(); return }
        let state = currentSnapshot()
        if !dragging && inputOverlay?.isPointerDown != true {
            syncState(snapshot: state)
        }
        if state.mode != "counts" {
            checkMilestonesIfNeeded(active: state.active, rest: state.rest, mode: state.mode)
        }
    }

    // MARK: - Snapshot & Payload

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

    private func makeFingerprint(snapshot s: ActivitySnapshot) -> PayloadFingerprint {
        PayloadFingerprint(
            assetRevision: assetCache.revision,
            mode: s.mode,
            en: L10n.isEnglish,
            dark: isDarkAppearance,
            active: s.active,
            rest: s.rest,
            status: s.status,
            presses: s.presses,
            metersDeci: s.mode == "buddy" ? 0 : Int((s.meters * 10.0).rounded()),
            pressGoal: s.goals.dailyPressGoal,
            meterGoalDeci: Int((s.goals.dailyCursorGoalMeters * 10.0).rounded()),
            reduced: isReducedMotion,
            hidden: isEffectivelyHidden,
            scaleIndex: options.size,
            talk: Options.normalizedTalk(options.talk),
            autoHide: options.autoHide)
    }

    private func makePayload(snapshot: ActivitySnapshot? = nil, activityPulse: Bool = false) -> [String: Any] {
        let s = snapshot ?? currentSnapshot()
        let gearValue: Any = s.mode == "counts" ? NSNull() : (assetCache.parsedGear ?? NSNull())
        let numbers = s.mode != "buddy" && !isEffectivelyHidden
        return [
            "gear": gearValue,
            "png": NSNull(),
            "mode": s.mode,
            "en": L10n.isEnglish,
            "dark": isDarkAppearance,
            "active": s.active,
            "rest": s.rest,
            "status": s.status,
            "presses": numbers ? s.presses : 0,
            "meters": numbers ? s.meters : 0,
            "pressGoal": numbers ? s.goals.dailyPressGoal : 0,
            "meterGoal": numbers ? s.goals.dailyCursorGoalMeters : 0,
            "activityPulse": activityPulse,
            "reduced": isReducedMotion,
            "hidden": isEffectivelyHidden,
            "scale": Double(scale),
            "talk": Options.normalizedTalk(options.talk),
            "autoHide": options.autoHide,
        ]
    }

    private func makeFallbackView(snapshot: ActivitySnapshot? = nil) -> FallbackSummary {
        let s = snapshot ?? currentSnapshot()
        let role = assetCache.gear?.id
        let words = role.flatMap { BuddyRoster.byID[$0] }.flatMap { BuddyLabel.catalog[$0]?.hello }
        let hello = L10n.t(words?.first ?? "你好！", words?.last ?? "Hello!")
        let legend = BuddyRoster.label(role)
        return FallbackSummary(
            mode: s.mode,
            imageData: assetCache.imageData,
            joyData: assetCache.joyData,
            hello: hello,
            legend: legend,
            greeting: fallbackGreeting,
            talk: Options.normalizedTalk(options.talk),
            status: s.status,
            active: s.active,
            rest: s.rest,
            presses: s.presses,
            meters: s.meters,
            goals: s.goals,
            scale: scale,
            reduced: isReducedMotion)
    }

    private func syncState(snapshot: ActivitySnapshot? = nil, force: Bool = false) {
        guard !isEffectivelyHidden else { return }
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

        let fp = makeFingerprint(snapshot: s)
        let needsMeasure =
            assetCache.revision != lastMeasuredAssetRevision
            || s.mode != lastMeasuredMode
            || options.size != lastMeasuredScaleIndex
        guard force || fp != lastPushedFingerprint || needsMeasure else { return }

        let pulse = lastPushedFingerprint.map {
            fp.mode == "buddy" && $0.mode == fp.mode && $0.assetRevision == fp.assetRevision &&
                $0.active && fp.active && !$0.hidden && !fp.hidden &&
                !$0.rest && !fp.rest && fp.presses > $0.presses
        } ?? false
        lastPushedFingerprint = fp
        let payload = makePayload(snapshot: s, activityPulse: pulse)

        if needsMeasure {
            let assetRev = assetCache.revision
            let mode = s.mode
            let scaleIdx = options.size
            let animateChange = pendingTransition
            pendingTransition = false
            pushPayloadAndMeasure(
                payload,
                assetRevision: assetRev,
                mode: mode,
                scaleIndex: scaleIdx,
                animateChange: animateChange)
        } else {
            pushPayloadToWeb(payload)
            if pendingTransition {
                pendingTransition = false
                transition()
            }
        }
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

    private func pushPayloadAndMeasure(
        _ payload: [String: Any],
        assetRevision: Int,
        mode: String,
        scaleIndex: Int,
        animateChange: Bool
    ) {
        guard let webView, webReady, !useFallback else { return }
        measureGeneration += 1
        let expectedGen = measureGeneration
        lastMeasuredAssetRevision = assetRevision
        lastMeasuredMode = mode
        lastMeasuredScaleIndex = scaleIndex

        webView.callAsyncJavaScript(
            """
            const inst = window.__kmrInstance;
            if (!inst || typeof inst.update !== 'function') return null;
            inst.update(payload);
            if (typeof inst.measure !== 'function') return null;
            const m = inst.measure();
            if (!m || !Number.isFinite(m.w) || !Number.isFinite(m.h)) return null;
            return { w: Number(m.w), h: Number(m.h) };
            """,
            arguments: ["payload": payload],
            in: nil,
            in: .page
        ) { [weak self] result in
            guard let self, self.measureGeneration == expectedGen, self.webReady, !self.useFallback else { return }
            if case .success(let value) = result,
                let dict = value as? [String: Any],
                let w = dict["w"] as? Double,
                let h = dict["h"] as? Double,
                w > 0, h > 0
            {
                self.applyMeasuredSize(NSSize(width: w, height: h))
            } else {
                self.placeAtomically(on: self.preferredScreen(), forcePlace: true)
            }
            if animateChange {
                self.transition()
            }
        }
    }

    private func applyMeasuredSize(_ rawSize: NSSize) {
        let clamped = NSSize(
            width: max(32.0, rawSize.width.rounded()),
            height: max(32.0, rawSize.height.rounded()))
        measuredSize = clamped
        hasMeasuredSize = true
        if !dragging && !isEffectivelyHidden {
            placeAtomically(on: preferredScreen(), forcePlace: true)
        }
    }

    private func sendPlace(_ state: PlaceState, force: Bool = false) {
        guard let webView, webReady, !useFallback else { return }
        guard force || state != lastPlacedState else { return }
        lastPlacedState = state
        let arg: [String: Any] = [
            "x": state.x,
            "y": state.y,
            "left": state.left,
            "right": state.right,
            "top": state.top,
            "bottom": state.bottom,
            "shared": state.shared,
        ]
        webView.callAsyncJavaScript(
            "if (window.__kmrInstance && typeof window.__kmrInstance.place === 'function') { window.__kmrInstance.place(info); }",
            arguments: ["info": arg],
            in: nil,
            in: .page,
            completionHandler: nil)
    }

    func gameCue(_ cue: String) {
        guard !isEffectivelyHidden, !clickThrough, effectiveMode != "counts",
              !lastKnownTucked, webReady, !useFallback else { return }
        sendSignal("game-" + cue)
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

    // MARK: - 30Hz Local Hit-Test Probe & Dynamic Click-Through

    private func updateProbeTimerState() {
        let shouldPoll = !isEffectivelyHidden && !clickThrough && webReady && !useFallback
        if shouldPoll {
            if probeTimer == nil {
                let t = Timer(timeInterval: Self.probeInterval, repeats: true) { [weak self] timer in
                    guard let self else {
                        timer.invalidate()
                        return
                    }
                    Task { @MainActor [weak self] in
                        self?.pollPointerProbe()
                    }
                }
                RunLoop.main.add(t, forMode: .common)
                probeTimer = t
            }
        } else {
            stopProbeTimer(sendLeaveProbe: webReady && !useFallback)
        }
    }

    private func stopProbeTimer(sendLeaveProbe: Bool) {
        probeTimer?.invalidate()
        probeTimer = nil
        probeGeneration += 1
        probeInFlight = false
        if sendLeaveProbe && probeWasActive && webReady && !useFallback {
            probeWasActive = false
            sendNegativeProbe()
        }
        lastProbeHit = .none
    }

    private func sendNegativeProbe() {
        guard let webView, webReady, !useFallback else { return }
        webView.callAsyncJavaScript(
            "if (window.__kmrInstance && typeof window.__kmrInstance.probe === 'function') { window.__kmrInstance.probe(-9999, -9999); }",
            arguments: [:],
            in: nil,
            in: .page,
            completionHandler: nil)
    }

    private func pollPointerProbe() {
        guard !isEffectivelyHidden, !clickThrough, webReady, !useFallback, let panel, let webView else {
            return
        }

        // Detect mouse capture loss while pointer is down without installing any global monitor.
        if inputOverlay?.isPointerDown == true {
            if (NSEvent.pressedMouseButtons & 1) == 0 {
                inputOverlay?.cancelInteraction(notifyCancel: true)
            }
            return
        }
        guard !dragging else { return }

        let mouse = NSEvent.mouseLocation
        // The bridge rejects coordinates outside the canvas. Send a single leave
        // there, while preserving the full input cadence on entry and during drag.
        if !panel.frame.contains(mouse) {
            if lastProbeHit != .none {
                lastProbeHit = .none
                if !clickThrough {
                    panel.ignoresMouseEvents = true
                }
            }
            if probeWasActive && !probeInFlight {
                probeWasActive = false
                sendNegativeProbe()
            }
            return
        }

        guard !probeInFlight else { return }
        probeInFlight = true
        probeWasActive = true

        let localX = Double(mouse.x - panel.frame.minX)
        let localY = Double(panel.frame.maxY - mouse.y)
        let expectedGen = probeGeneration

        webView.callAsyncJavaScript(
            """
            const inst = window.__kmrInstance;
            if (!inst || typeof inst.probe !== 'function') return null;
            const hit = inst.probe(x, y) || '';
            const tucked = typeof inst.tucked === 'function' ? Boolean(inst.tucked()) : false;
            return { hit: String(hit), tucked };
            """,
            arguments: ["x": localX, "y": localY],
            in: nil,
            in: .page
        ) { [weak self] result in
            guard let self else { return }
            self.probeInFlight = false
            guard self.probeGeneration == expectedGen,
                !self.isEffectivelyHidden,
                !self.clickThrough,
                !self.dragging,
                self.inputOverlay?.isPointerDown != true,
                let panel = self.panel
            else {
                return
            }
            if case .success(let value) = result, let dict = value as? [String: Any] {
                let rawHit = (dict["hit"] as? String) ?? ""
                let hit = ProbeHit(rawValue: rawHit) ?? .none
                self.lastProbeHit = hit
                if let tucked = dict["tucked"] as? Bool {
                    self.lastKnownTucked = tucked
                }
                let ignore = hit == .none
                if panel.ignoresMouseEvents != ignore { panel.ignoresMouseEvents = ignore }
            }
        }
    }

    // MARK: - Interaction Handlers

    private func resolvePointerDown(at topLeftPoint: NSPoint) -> (hit: ProbeHit, tucked: Bool) {
        guard !isEffectivelyHidden, !clickThrough else { return (.none, false) }
        probeGeneration += 1
        probeInFlight = false
        panel?.ignoresMouseEvents = false

        if useFallback || !webReady {
            let mode = effectiveMode
            return (mode == "counts" ? .stats : .trick, false)
        }
        return (lastProbeHit, lastKnownTucked)
    }

    private func handlePressStart(_ hit: ProbeHit) {
        guard !isEffectivelyHidden, !clickThrough, hit.isBuddy else { return }
        if !useFallback && webReady {
            sendSignal("press", value: 0)
        }
    }

    private func handlePressCancel() {
        guard !useFallback, webReady else { return }
        sendSignal("cancel", value: 0)
    }

    private func handleSingleClick(_ hit: ProbeHit) {
        guard !isEffectivelyHidden, !clickThrough, hit.isBuddy, effectiveMode != "counts" else { return }
        if useFallback {
            triggerFallbackGreeting()
        } else if webReady {
            let invite = hit == .pat && UserDefaults.standard.bool(forKey: WorryCrusher.inviteKey)
            sendSignal(invite ? "pat-invite" : hit.rawValue, value: 0)
        }
    }

    private func handleDoubleClick() {
        guard !isEffectivelyHidden, !clickThrough, effectiveMode != "counts" else { return }
        openCompanionsTab()
    }

    private func handleTripleClick() {
        guard !isEffectivelyHidden, !clickThrough, effectiveMode != "counts" else { return }
        if useFallback {
            triggerFallbackGreeting()
        } else if webReady {
            sendSignal("combo", value: 0)
        }
    }

    private func handleLongPressJump(durationMs: Double) {
        guard !isEffectivelyHidden, !clickThrough, effectiveMode != "counts" else { return }
        if useFallback {
            triggerFallbackGreeting()
        } else if webReady {
            sendSignal("jump", value: durationMs)
        }
    }

    private func handleTuckedReunionClick() {
        guard !isEffectivelyHidden, !clickThrough, effectiveMode != "counts" else { return }
        lastKnownTucked = false
        if !useFallback && webReady {
            sendSignal("reunion", value: 0)
        }
    }

    private func handleFallbackHover() {
        // In V1.5.1, hover never reveals statistics in buddy-only mode.
    }

    private func handleDragStart(tucked: Bool) {
        dragging = true
        probeGeneration += 1
        probeInFlight = false
        panel?.ignoresMouseEvents = false
        dragStartVisOrigin = currentVisRect.origin
        dragStartedTucked = tucked
        currentPushRatio = 0
        lastPushSignalTime = 0
    }

    private func handleDragMove(delta: NSPoint, pointer: NSPoint) {
        guard let panel, dragging else { return }
        let visSize = currentVisibleSize()
        let proposedVisOrigin = NSPoint(
            x: dragStartVisOrigin.x + delta.x,
            y: dragStartVisOrigin.y + delta.y)
        let proposedVisRect = NSRect(origin: proposedVisOrigin, size: visSize)
        guard let screen = screenForDrag(proposedVisRect: proposedVisRect, pointer: pointer) else { return }

        let visible = screen.visibleFrame
        let hasLeftAdj = hasAdjacentScreen(to: screen, edge: .left, matching: proposedVisRect)
        let hasRightAdj = hasAdjacentScreen(to: screen, edge: .right, matching: proposedVisRect)
        let hasTopAdj = hasAdjacentScreen(to: screen, edge: .top, matching: proposedVisRect)
        let hasBottomAdj = hasAdjacentScreen(to: screen, edge: .bottom, matching: proposedVisRect)

        var visOrigin = proposedVisOrigin

        if !hasTopAdj {
            let maxY = visible.maxY - visSize.height
            if visOrigin.y > maxY { visOrigin.y = maxY }
        }
        if !hasBottomAdj {
            if visOrigin.y < visible.minY { visOrigin.y = visible.minY }
        }
        if !hasLeftAdj {
            if visOrigin.x < visible.minX { visOrigin.x = visible.minX }
        }
        if !hasRightAdj {
            let maxX = visible.maxX - visSize.width
            if visOrigin.x > maxX { visOrigin.x = maxX }
        }

        if options.edgeSnap {
            let t = Self.edgeSnapThreshold
            if !hasLeftAdj, abs(visOrigin.x - visible.minX) <= t {
                visOrigin.x = visible.minX
            } else if !hasRightAdj, abs((visOrigin.x + visSize.width) - visible.maxX) <= t {
                visOrigin.x = visible.maxX - visSize.width
            }
            if !hasBottomAdj, abs(visOrigin.y - visible.minY) <= t {
                visOrigin.y = visible.minY
            } else if !hasTopAdj, abs((visOrigin.y + visSize.height) - visible.maxY) <= t {
                visOrigin.y = visible.maxY - visSize.height
            }
        }

        let nextVisRect = NSRect(
            x: visOrigin.x.rounded(),
            y: visOrigin.y.rounded(),
            width: visSize.width,
            height: visSize.height)
        currentVisRect = nextVisRect

        let crossingSharedEdge =
            (hasLeftAdj && nextVisRect.minX < visible.minX)
            || (hasRightAdj && nextVisRect.maxX > visible.maxX)
            || (hasTopAdj && nextVisRect.maxY > visible.maxY)
            || (hasBottomAdj && nextVisRect.minY < visible.minY)

        let nextPanelRect = computeHostFrame(
            for: nextVisRect,
            in: visible,
            mode: effectiveMode,
            clampToVisible: !crossingSharedEdge)
        if panel.frame.size == nextPanelRect.size {
            if panel.frame.origin != nextPanelRect.origin {
                panel.setFrameOrigin(nextPanelRect.origin)
            }
        } else {
            panel.setFrame(nextPanelRect, display: true)
        }
        updateFocusRingRect(visRect: nextVisRect, panelRect: nextPanelRect)

        let place = makePlaceState(visRect: nextVisRect, panelRect: nextPanelRect, on: screen)
        sendPlace(place)

        // Edge push detection (buddy mode only, non-shared edges, not already tucked)
        if effectiveMode == "buddy" && !dragStartedTucked && webReady && !useFallback {
            let leftOver = !hasLeftAdj ? max(0, visible.minX - proposedVisOrigin.x) : 0
            let rightOver = !hasRightAdj ? max(0, (proposedVisOrigin.x + visSize.width) - visible.maxX) : 0
            let bottomOver = !hasBottomAdj ? max(0, visible.minY - proposedVisOrigin.y) : 0
            let topOver = !hasTopAdj ? max(0, (proposedVisOrigin.y + visSize.height) - visible.maxY) : 0
            let maxOver = max(max(leftOver, rightOver), max(bottomOver, topOver))
            let fullDist = max(48.0 * scale, min(visSize.width, visSize.height) * 0.65)
            let ratio = min(1.0, max(0.0, Double(maxOver / fullDist)))
            let now = ProcessInfo.processInfo.systemUptime
            if ratio > 0 {
                let changedSignificantly = abs(ratio - currentPushRatio) >= 0.02 || currentPushRatio == 0 || ratio >= 1.0
                if changedSignificantly && (now - lastPushSignalTime >= 0.016 || currentPushRatio == 0 || ratio >= 1.0) {
                    currentPushRatio = ratio
                    lastPushSignalTime = now
                    sendSignal("push", value: ratio)
                } else {
                    currentPushRatio = ratio
                }
            } else if currentPushRatio > 0 {
                currentPushRatio = 0
                lastPushSignalTime = now
                sendSignal("push", value: 0)
            }
        }
    }

    private func handleDragVelocity(_ velocity: Double) {
        guard dragging, !isEffectivelyHidden, !useFallback, webReady else { return }
        sendSignal("drag", value: velocity)
    }

    private func handleDragEnd(cancelled: Bool) {
        let wasTucked = dragStartedTucked
        let pushRatio = currentPushRatio
        dragStartedTucked = false
        currentPushRatio = 0
        dragging = false

        guard let panel else { return }

        if cancelled {
            if !isEffectivelyHidden {
                placeAtomically(on: preferredScreen(), forcePlace: true)
            }
            if !useFallback && webReady {
                sendSignal("cancel", value: 0)
            }
            updateMouseIgnoreForCurrentState()
            return
        }

        let targetScreen = screenForFrame(currentVisRect, pointer: NSEvent.mouseLocation)
        var finalPlace: PlaceState?
        if let targetScreen {
            let finalVis = clampedVisibleRect(
                origin: currentVisRect.origin,
                size: currentVisibleSize(),
                on: targetScreen,
                snap: options.edgeSnap)
            currentVisRect = finalVis
            let finalPanel = computeHostFrame(
                for: finalVis,
                in: targetScreen.visibleFrame,
                mode: effectiveMode,
                clampToVisible: true)
            if panel.frame != finalPanel {
                panel.setFrame(finalPanel, display: true)
            }
            updateFocusRingRect(visRect: finalVis, panelRect: finalPanel)
            let place = makePlaceState(visRect: finalVis, panelRect: finalPanel, on: targetScreen)
            finalPlace = place
            sendPlace(place, force: true)
            persistNormalizedPosition(for: finalVis, on: targetScreen)
        }

        if !useFallback && webReady {
            if wasTucked {
                lastKnownTucked = false
                sendSignal("reunion", value: 0)
            } else if effectiveMode == "buddy",
                pushRatio >= Self.pushHideThreshold,
                let p = finalPlace,
                !p.shared,
                (p.left || p.right || p.top || p.bottom)
            {
                lastKnownTucked = true
                sendSignal("hide", value: 0)
            } else {
                if pushRatio > 0 {
                    sendSignal("push", value: 0)
                }
                sendSignal("land", value: 0)
            }
        }

        updateMouseIgnoreForCurrentState()
    }

    private func handleKeyboardAction() {
        let s = currentSnapshot()
        guard !isEffectivelyHidden, s.mode != "counts" else { return }
        if useFallback {
            triggerFallbackGreeting()
        } else if webReady {
            if lastKnownTucked {
                lastKnownTucked = false
                sendSignal("reunion", value: 0)
            } else {
                sendSignal("greet", value: 0)
            }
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
        let visSize = currentVisibleSize()
        let proposedOrigin = NSPoint(x: currentVisRect.origin.x + dx, y: currentVisRect.origin.y + dy)
        guard let screen = screenForFrame(NSRect(origin: proposedOrigin, size: visSize), pointer: nil) else {
            return
        }
        let clampedVis = clampedVisibleRect(origin: proposedOrigin, size: visSize, on: screen, snap: false)
        currentVisRect = clampedVis
        let panelRect = computeHostFrame(for: clampedVis, in: screen.visibleFrame, mode: effectiveMode, clampToVisible: true)
        if panel.frame != panelRect {
            panel.setFrame(panelRect, display: true)
        }
        updateFocusRingRect(visRect: clampedVis, panelRect: panelRect)
        let place = makePlaceState(visRect: clampedVis, panelRect: panelRect, on: screen)
        sendPlace(place)
        if lastKnownTucked && !useFallback && webReady {
            lastKnownTucked = false
            sendSignal("reset", value: 0)
        }
        persistNormalizedPosition(for: clampedVis, on: screen)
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

    // MARK: - Multi-Screen Placement, Sizing & Snapping

    private func defaultVisibleSize(for mode: String) -> NSSize {
        if useFallback {
            switch mode {
            case "counts":
                return NSSize(width: (240.0 * scale).rounded(), height: (84.0 * scale).rounded())
            case "buddy":
                return NSSize(width: (168.0 * scale).rounded(), height: (168.0 * scale).rounded())
            default:
                return NSSize(width: (248.0 * scale).rounded(), height: (224.0 * scale).rounded())
            }
        }
        switch mode {
        case "counts":
            return NSSize(width: (200.0 * scale).rounded(), height: (52.0 * scale).rounded())
        case "buddy":
            return NSSize(width: (128.0 * scale).rounded(), height: (128.0 * scale).rounded())
        default:
            return NSSize(width: (200.0 * scale).rounded(), height: (188.0 * scale).rounded())
        }
    }

    private func currentVisibleSize() -> NSSize {
        if useFallback || !hasMeasuredSize {
            return defaultVisibleSize(for: effectiveMode)
        }
        return measuredSize
    }

    private func hostWindowSize(for mode: String, visSize: NSSize, in visible: NSRect) -> NSSize {
        if useFallback {
            return NSSize(
                width: min(visible.width, visSize.width).rounded(),
                height: min(visible.height, visSize.height).rounded())
        }
        let targetW: CGFloat
        let targetH: CGFloat
        if mode == "counts" {
            targetW = max(visSize.width + 48.0 * scale, 260.0 * scale)
            targetH = max(visSize.height + 40.0 * scale, 110.0 * scale)
        } else {
            targetW = max(visSize.width + 64.0 * scale, 420.0 * scale)
            targetH = max(visSize.height + 64.0 * scale, 760.0 * scale)
        }
        return NSSize(
            width: min(visible.width, max(visSize.width, targetW)).rounded(),
            height: min(visible.height, max(visSize.height, targetH)).rounded())
    }

    private func computeHostFrame(
        for visRect: NSRect,
        in visible: NSRect,
        mode: String,
        clampToVisible: Bool
    ) -> NSRect {
        let winSize = hostWindowSize(for: mode, visSize: visRect.size, in: visible)
        if useFallback {
            return NSRect(origin: visRect.origin, size: winSize)
        }

        var winX = visRect.midX - winSize.width / 2.0
        var winY: CGFloat

        if mode == "counts" {
            winY = visRect.midY - winSize.height / 2.0
        } else {
            let jumpHeadroom = 4.5 * visRect.height
            let spaceAbove = visible.maxY - visRect.minY
            let spaceBelow = visRect.maxY - visible.minY
            let nearTop = (visRect.maxY >= visible.maxY - 2.0) || (spaceAbove < jumpHeadroom && spaceBelow > spaceAbove)

            if nearTop {
                let desiredAboveTop = min(
                    max(36.0 * scale, winSize.height - jumpHeadroom),
                    (winSize.height - visRect.height) * 0.5)
                winY = visRect.maxY + desiredAboveTop - winSize.height
            } else {
                let desiredBelowFeet = min(
                    max(48.0 * scale, winSize.height - jumpHeadroom),
                    (winSize.height - visRect.height) * 0.5)
                winY = visRect.minY - desiredBelowFeet
            }
        }

        if clampToVisible {
            let minX = max(visible.minX, visRect.maxX - winSize.width)
            let maxX = min(visible.maxX - winSize.width, visRect.minX)
            if minX <= maxX {
                winX = min(maxX, max(minX, winX))
            } else {
                winX = visible.minX
            }

            let minY = max(visible.minY, visRect.maxY - winSize.height)
            let maxY = min(visible.maxY - winSize.height, visRect.minY)
            if minY <= maxY {
                winY = min(maxY, max(minY, winY))
            } else {
                winY = visible.minY
            }
        } else {
            winX = min(visRect.minX, max(visRect.maxX - winSize.width, winX))
            winY = min(visRect.minY, max(visRect.maxY - winSize.height, winY))
        }

        return NSRect(x: winX.rounded(), y: winY.rounded(), width: winSize.width, height: winSize.height)
    }

    private func makePlaceState(visRect: NSRect, panelRect: NSRect, on screen: NSScreen) -> PlaceState {
        let visible = screen.visibleFrame
        let tol: CGFloat = 1.0
        let left = abs(visRect.minX - visible.minX) <= tol
        let right = abs(visRect.maxX - visible.maxX) <= tol
        let top = abs(visRect.maxY - visible.maxY) <= tol
        let bottom = abs(visRect.minY - visible.minY) <= tol

        let shared =
            (left && hasAdjacentScreen(to: screen, edge: .left, matching: visRect))
            || (right && hasAdjacentScreen(to: screen, edge: .right, matching: visRect))
            || (top && hasAdjacentScreen(to: screen, edge: .top, matching: visRect))
            || (bottom && hasAdjacentScreen(to: screen, edge: .bottom, matching: visRect))

        let localX = Double((visRect.minX - panelRect.minX).rounded())
        let localY = Double((panelRect.maxY - visRect.maxY).rounded())
        return PlaceState(
            x: max(0.0, localX),
            y: max(0.0, localY),
            left: left,
            right: right,
            top: top,
            bottom: bottom,
            shared: shared)
    }

    private func updateFocusRingRect(visRect: NSRect, panelRect: NSRect) {
        let localRect = NSRect(
            x: visRect.minX - panelRect.minX,
            y: visRect.minY - panelRect.minY,
            width: visRect.width,
            height: visRect.height)
        inputOverlay?.focusRingRect = localRect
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

    private func screenForDrag(proposedVisRect: NSRect, pointer: NSPoint) -> NSScreen? {
        if let match = NSScreen.screens.first(where: { $0.frame.contains(pointer) }) {
            return match
        }
        return screenForFrame(proposedVisRect, pointer: pointer)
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

    private func hasAdjacentScreen(to screen: NSScreen, edge: ScreenEdge, matching rect: NSRect? = nil) -> Bool {
        let f = screen.frame
        let ref = rect ?? f
        let tol: CGFloat = 4.0
        for other in NSScreen.screens where other !== screen {
            let o = other.frame
            let overlapY = min(ref.maxY, o.maxY) - max(ref.minY, o.minY) > 4
            let overlapX = min(ref.maxX, o.maxX) - max(ref.minX, o.minX) > 4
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

    private func clampedVisibleRect(origin: NSPoint, size: NSSize, on screen: NSScreen, snap: Bool) -> NSRect {
        let visible = screen.visibleFrame
        let clampedW = min(visible.width, size.width)
        let clampedH = min(visible.height, size.height)
        let maxOriginX = max(visible.minX, visible.maxX - clampedW)
        let maxOriginY = max(visible.minY, visible.maxY - clampedH)
        var x = min(maxOriginX, max(visible.minX, origin.x))
        var y = min(maxOriginY, max(visible.minY, origin.y))

        let candidate = NSRect(x: x, y: y, width: clampedW, height: clampedH)
        if snap {
            let t = Self.edgeSnapThreshold
            if !hasAdjacentScreen(to: screen, edge: .left, matching: candidate), abs(x - visible.minX) <= t {
                x = visible.minX
            } else if !hasAdjacentScreen(to: screen, edge: .right, matching: candidate), abs(x - maxOriginX) <= t {
                x = maxOriginX
            }
            if !hasAdjacentScreen(to: screen, edge: .bottom, matching: candidate), abs(y - visible.minY) <= t {
                y = visible.minY
            } else if !hasAdjacentScreen(to: screen, edge: .top, matching: candidate), abs(y - maxOriginY) <= t {
                y = maxOriginY
            }
        }

        return NSRect(x: x.rounded(), y: y.rounded(), width: clampedW.rounded(), height: clampedH.rounded())
    }

    private func placeAtomically(on screen: NSScreen?, forcePlace: Bool) {
        guard let panel, let screen, !dragging else { return }
        let visible = screen.visibleFrame
        let rawVisSize = currentVisibleSize()
        let visSize = NSSize(
            width: min(visible.width, rawVisSize.width).rounded(),
            height: min(visible.height, rawVisSize.height).rounded())
        let dx = max(0, visible.width - visSize.width)
        let dy = max(0, visible.height - visSize.height)
        let nx = min(1.0, max(0.0, options.x.isFinite ? options.x : 0.8))
        let ny = min(1.0, max(0.0, options.y.isFinite ? options.y : 0.1))
        let visOrigin = NSPoint(
            x: (visible.minX + dx * CGFloat(nx)).rounded(),
            y: (visible.minY + dy * CGFloat(1.0 - ny)).rounded())
        let visRect = NSRect(origin: visOrigin, size: visSize)
        currentVisRect = visRect

        let panelRect = computeHostFrame(
            for: visRect,
            in: visible,
            mode: effectiveMode,
            clampToVisible: true)
        if panel.frame != panelRect {
            panel.setFrame(panelRect, display: true)
        }
        updateFocusRingRect(visRect: visRect, panelRect: panelRect)

        let place = makePlaceState(visRect: visRect, panelRect: panelRect, on: screen)
        sendPlace(place, force: forcePlace)
    }

    private func persistNormalizedPosition(for visRect: NSRect, on screen: NSScreen) {
        let visible = screen.visibleFrame
        let dx = visible.width - visRect.width
        let dy = visible.height - visRect.height
        var next = options
        if dx > 0 {
            next.x = min(1.0, max(0.0, Double((visRect.minX - visible.minX) / dx)))
        }
        if dy > 0 {
            next.y = min(1.0, max(0.0, Double((visible.maxY - visRect.maxY) / dy)))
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
        if let screen = preferredScreen(), !dragging {
            placeAtomically(on: screen, forcePlace: true)
        }
        syncState(force: true)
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
        let schedule = menu.addItem(withTitle:L10n.t("打开轮班…","Open rotation…"), action:#selector(menuOpenRotation),keyEquivalent:"")
        schedule.target = self
        if let id = assetCache.gear?.id, activity.rotation.editable {
            let item = menu.addItem(withTitle:L10n.t("今天固定此伙伴…","Pin for today…"),action:#selector(menuPin(_:)),keyEquivalent:"")
            item.target = self
            item.representedObject = BuddyRotation.Route(stamp:activity.rotation.stamp,pin:id)
        }
        if activity.rotation.plan.pin != nil {
            let item = menu.addItem(withTitle:L10n.t("取消今天固定","Unpin for today"),action:#selector(menuUnpin(_:)),keyEquivalent:"")
            item.target = self
            item.representedObject = activity.rotation.stamp
        }

        let greetItem = NSMenuItem(
            title: L10n.t("打个招呼", "Say hello"),
            action: #selector(menuGreet),
            keyEquivalent: "")
        greetItem.target = self
        greetItem.isEnabled = snap.mode != "counts"
        menu.addItem(greetItem)
        if let controller = NSApp.delegate as? AppController {
            menu.addItem(controller.crusher.menuItem())
        }

        menu.addItem(.separator())

        // Mode submenu
        let modeParent = NSMenuItem(title: L10n.t("显示内容", "Display"), action: nil, keyEquivalent: "")
        let modeMenu = NSMenu()
        modeMenu.autoenablesItems = false
        let hasCompanion = configured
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

        // Talk frequency submenu
        let talkParent = NSMenuItem(title: L10n.t("对白频率", "Speech bubbles"), action: nil, keyEquivalent: "")
        let talkMenu = NSMenu()
        let currentTalk = Options.normalizedTalk(options.talk)
        let talkEntries: [(String, String, Int)] = [
            (L10n.t("每次", "Always"), "all", 0),
            (L10n.t("偶尔", "Sometimes"), "some", 1),
            (L10n.t("关闭", "Off"), "off", 2),
        ]
        for (title, value, tag) in talkEntries {
            let item = NSMenuItem(title: title, action: #selector(menuSetTalk(_:)), keyEquivalent: "")
            item.target = self
            item.tag = tag
            item.state = (currentTalk == value) ? .on : .off
            talkMenu.addItem(item)
        }
        talkParent.submenu = talkMenu
        menu.addItem(talkParent)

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

        let autoHideItem = NSMenuItem(
            title: L10n.t("贴边自动躲藏", "Auto-hide at edge"),
            action: #selector(menuToggleAutoHide),
            keyEquivalent: "")
        autoHideItem.target = self
        autoHideItem.state = options.autoHide ? .on : .off
        menu.addItem(autoHideItem)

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
    @objc private func menuGreet() { handleKeyboardAction() }

    @objc private func menuOpenRotation() {
        guard !isEffectivelyHidden else { return }
        (NSApp.delegate as? AppController)?.openRotation()
    }

    @objc private func menuPin(_ item: NSMenuItem) {
        guard !isEffectivelyHidden, let route = item.representedObject as? BuddyRotation.Route else { return }
        (NSApp.delegate as? AppController)?.openRotation(request:route)
    }

    @objc private func menuUnpin(_ item: NSMenuItem) {
        guard !isEffectivelyHidden, let stamp = item.representedObject as? BuddyRotation.Stamp else { return }
        do { try activity.rotation.pin(nil,from:stamp) }
        catch { menuOpenRotation() }
    }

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

    @objc private func menuSetTalk(_ sender: NSMenuItem) {
        let values = ["all", "some", "off"]
        guard values.indices.contains(sender.tag) else { return }
        options.talk = values[sender.tag]
    }

    @objc private func menuSetOpacity(_ sender: NSMenuItem) {
        let value = min(1.0, max(0.5, Double(sender.tag) / 100.0))
        options.opacity = value
    }

    @objc private func menuTogglePinned() { options.pinned.toggle() }
    @objc private func menuToggleEdgeSnap() { options.edgeSnap.toggle() }
    @objc private func menuToggleAutoHide() { options.autoHide.toggle() }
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
    @AppStorage(SavedBuddy.visibleKey) private var showBuddy = false
    @AppStorage(SavedBuddy.modeKey) private var buddyOnly = false

    var body: some View {
        if panel.configured {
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
            if showBuddy && !panel.configured {
                Text(L10n.t("请先在桌面伙伴中设置固定伙伴或轮班。", "Set a fixed companion or a rotation first.")).font(.caption)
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
                Picker(L10n.t("对白频率", "Speech bubbles"), selection: $panel.options.talk) {
                    Text(L10n.t("每次", "Always")).tag("all")
                    Text(L10n.t("偶尔", "Sometimes")).tag("some")
                    Text(L10n.t("关闭", "Off")).tag("off")
                }.frame(maxWidth: 200)
                Toggle(L10n.t("贴边自动躲藏", "Auto-hide at edge"), isOn: $panel.options.autoHide)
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
