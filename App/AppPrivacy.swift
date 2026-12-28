import AppKit
import Carbon.HIToolbox
import CryptoKit
import Security

struct AppIdentity: Codable, Equatable {
    let signing: Data
    let install: Data
    let name: String

    // A display name is never an identity. Keep only hashes of signed identity and install evidence.
    static func identify(_ url: URL, process: pid_t? = nil) throws -> Self {
        guard url.isFileURL, url.pathExtension.lowercased() == "app",
              let bundle = Bundle(url: url), let identifier = bundle.bundleIdentifier else { throw PrivacyFailure.identity }
        var code: SecStaticCode?
        if let process {
            var guest: SecCode?
            guard SecCodeCopyGuestWithAttributes(nil, [kSecGuestAttributePid: process] as CFDictionary, [], &guest) == 0,
                  let guest, SecCodeCheckValidity(guest, [], nil) == 0,
                  SecCodeCopyStaticCode(guest, [], &code) == 0 else { throw PrivacyFailure.identity }
        } else {
            guard SecStaticCodeCreateWithPath(url as CFURL, [], &code) == 0 else { throw PrivacyFailure.identity }
        }
        var info: CFDictionary?
        var requirement: SecRequirement?
        var design: CFString?
        guard let code, SecStaticCodeCheckValidity(code, SecCSFlags(rawValue: kSecCSDoNotValidateResources), nil) == 0,
              SecCodeCopySigningInformation(code, SecCSFlags(rawValue: kSecCSSigningInformation), &info) == 0,
              let signing = info as? [String: Any], (signing[kSecCodeInfoIdentifier as String] as? String) == identifier,
              let certs = signing[kSecCodeInfoCertificates as String] as? [SecCertificate], !certs.isEmpty,
              SecCodeCopyDesignatedRequirement(code, [], &requirement) == 0, let requirement,
              SecRequirementCopyString(requirement, [], &design) == 0, let design else { throw PrivacyFailure.identity }
        var file = stat()
        guard lstat(url.path, &file) == 0, (file.st_mode & S_IFMT) == S_IFDIR else { throw PrivacyFailure.identity }
        let name = (bundle.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String)
            ?? (bundle.object(forInfoDictionaryKey: "CFBundleName") as? String) ?? url.deletingPathExtension().lastPathComponent
        let team = signing[kSecCodeInfoTeamIdentifier as String] as? String ?? ""
        let signer = "\(identifier)|\(team)|\(design)"
        return Self(signing: Data(SHA256.hash(data: Data(signer.utf8))),
                    install: Data(SHA256.hash(data: Data("\(file.st_ino)|\(file.st_birthtimespec.tv_sec)|\(file.st_birthtimespec.tv_nsec)".utf8))),
                    name: String(name.unicodeScalars.filter {
                        !CharacterSet.controlCharacters.contains($0) && !CharacterSet.newlines.contains($0)
                    }.prefix(90)))
    }
    func matches(_ other: Self) -> Bool { signing == other.signing && install == other.install }
}

struct AppDay: Codable, Equatable {
    var keys = 0, left = 0, middle = 0, right = 0, notches = 0
    var meters = 0.0, scroll = 0.0
    var focus: Double?, active: Double?
    var keyCounts: [String: Int]?
    var shortcuts: [String: Int]?
    var covered: Int?
    var partial = false

    mutating func count(_ press: KeyPress, detail: Bool, combinations: Bool) {
        keys += 1
        guard detail else { return }
        if keyCounts == nil { keyCounts = [:] }
        keyCounts?[press.name, default: 0] += 1
        guard combinations, !KeyboardKey.nonPrimaryNames.contains(press.name) else { return }
        covered = (covered ?? 0) + 1
        if shortcuts == nil { shortcuts = [:] }
        if let id = press.shortcutID, let shortcut = ShortcutCatalog.lookup(id) {
            shortcuts?[shortcut.keys, default: 0] += 1
        }
    }
    func snapshot(date: String, page: String) -> [String: Any] {
        var out: [String: Any] = ["date": date, "keys": keys, "left": left, "middle": middle, "right": right,
                                  "notches": notches, "meters": meters, "scroll": scroll, "partial": partial]
        guard page != "home" else { return out }
        if let focus { out["focus"] = Int(focus); out["active"] = Int(active ?? 0) }
        if page == "compare" { return out }
        out["hasKeys"] = keyCounts != nil; out["hasShort"] = covered != nil
        if let keyCounts {
            out["keyCovered"] = keyCounts.values.reduce(0, +)
            if page == "detail" || page == "reverse" { out["keyCounts"] = keyCounts }
        }
        if let covered {
            out["covered"] = covered
            if page == "detail" { out["shortcuts"] = shortcuts ?? [:] }
        }
        return out
    }
}

struct LocalApplication: Codable, Equatable {
    var identity: AppIdentity
    var mode = 2 // 0 excluded, 1 global only, 2 totals, 3 opt-in details
    var short = false, star = false
    var category = ""
    var rows: [String: AppDay] = [:]
    var distinct = Set<Data>()
    var disposable: Bool { mode == 2 && !star && category.isEmpty && rows.isEmpty }
}

// Only the encrypted manifest knows which random file belongs to which month.
struct HistoryPart: Codable, Equatable {
    let id: UUID
    let bytes: Int
    let counts: [String: Int]
    var file: String { "part-" + id.uuidString + ".sealed" }
}

// Stored only inside the encrypted policy. No per-event data, application
// identity, timestamps, free-form text, or persistable "running" permission.
struct TaskReceipt: Codable, Equatable {
    let id: String
    let kind: Int
    let number: Int
    let day: String
    var end: String?
    var seconds = 0.0
    var keys = 0, left = 0, middle = 0, right = 0, notches = 0, pauses = 0
    var meters = 0.0, scroll = 0.0
    var interrupted = false

    func view(detail: Bool) -> [String:Any] {
        var value: [String:Any] = ["id":id,"kind":kind,"number":number,"day":day,"seconds":seconds,
                                   "keys":keys,"clicks":left+middle+right,"interrupted":interrupted]
        if let end { value["end"] = end }
        if detail {
            value["left"] = left; value["middle"] = middle; value["right"] = right
            value["notches"] = notches; value["meters"] = meters; value["scroll"] = scroll
            value["pauses"] = pauses
        }
        return value
    }
}

struct AppPolicy: Codable, Equatable {
    var generation = UUID()
    var taskDraft: TaskReceipt?
    var taskHistory: [TaskReceipt]?
    var enabled = false, appPaused = false, duration = false, globalShort = true
    var hotkey = true, compact = false, logging = false
    var reset = false, recovery = false
    var conflict: String?
    var wipePending: Bool?
    var pauseUntil: Date?
    var manual = false
    var apps: [String: LocalApplication] = [:]
    var changes: [String: [String: Int]] = [:]

    var archives: [String: HistoryPart]?
    var historicalCounts: [String: Int] {
        var counts = [String:Int]()
        for part in archives?.values ?? [:].values {
            for (id, count) in part.counts { counts[id, default: 0] += count }
        }
        return counts
    }
    mutating func clearRows() {
        archives = nil
        for key in apps.keys { apps[key]?.rows = [:] }
    }
    var excluded: Bool { apps.values.contains { $0.mode == 0 } }
    var running: Bool { enabled && !appPaused }
    var blocked: Bool { recovery || reset || conflict != nil || wipePending != nil }
    var paused: Bool { manual || pauseUntil != nil }
    func find(_ identity: AppIdentity) -> String? { apps.first { $0.value.identity.matches(identity) }?.key }
    mutating func restrict() {
        duration = false
        for id in apps.keys {
            if apps[id]?.mode == 3 { apps[id]?.mode = 2 }
            apps[id]?.short = false
        }
    }
    mutating func protectAfterInterruption() {
        generation = UUID()
        taskDraft?.interrupted = true
        recovery = true
        enabled = false
        globalShort = false
        logging = false
        restrict()
        prune()
    }
    mutating func prune() {
        let saved = historicalCounts
        apps = apps.filter { !$0.value.disposable || $0.key == conflict || saved[$0.key] != nil }
    }
    mutating func logChanges(from old: AppPolicy, action: String) {
        guard old.logging && logging, ["enable","disable","exclude","rule","forget","duration","globalShort","resolve"].contains(action) else { return }
        var kinds = Set<String>()
        if old.enabled != enabled { kinds.insert(enabled ? "enable" : "disable") }
        if old.globalShort != globalShort { kinds.insert("globalShort") }
        if old.duration != duration && enabled == old.enabled { kinds.insert("rule") }
        for id in Set(apps.keys).union(old.apps.keys) {
            let before = old.apps[id]?.mode ?? 2, after = apps[id]?.mode ?? 2
            if before == 0 && after != 0 { kinds.insert("release") }
            if after == 0 && before != 0 { kinds.insert("exclude") }
            if ["rule","forget"].contains(action), after != 0,
               (before == 0 ? 2 : before) != after || (old.apps[id]?.short ?? false) != (apps[id]?.short ?? false) {
                kinds.insert("rule")
            }
        }
        for kind in kinds { changes[RankDay.key(), default: [:]][kind, default: 0] += 1 }
    }
}

// A deletion proof exists only in memory and binds the exact selected fields, including coverage.
// Activity on an unrelated day or outside the selected type does not invalidate a preview.
struct AppDeletion: Equatable {
    let id: String, from: String, to: String, type: String
    let matches: [String: [String: AppDay]]
    init(_ request: [String: Any], state: AppPolicy) throws {
        guard let id = request["id"] as? String, id == "*" || state.apps[id] != nil,
              let from = request["from"] as? String, let to = request["to"] as? String, from <= to, to <= RankDay.key(),
              let start = RankDay.date(from), RankDay.key(start) == from,
              let end = RankDay.date(to), RankDay.key(end) == to,
              let type = request["type"] as? String, ["rows","keys","short"].contains(type) else { throw PrivacyFailure.outdated }
        self.id = id; self.from = from; self.to = to; self.type = type
        var hits = [String: [String: AppDay]]()
        for (key, app) in state.apps where id == "*" || key == id {
            for (day, row) in app.rows where day >= from && day <= to {
                if type == "rows" { hits[key, default: [:]][day] = row }
                else if row.covered != nil || (type == "keys" && row.keyCounts != nil) {
                    hits[key, default: [:]][day] = AppDay(keyCounts: type == "keys" ? row.keyCounts : nil,
                                                        shortcuts: row.shortcuts, covered: row.covered)
                }
            }
        }
        matches = hits
    }
    func apply(_ state: inout AppPolicy) {
        for (key, rows) in matches {
            for day in rows.keys {
                if type == "rows" { state.apps[key]?.rows[day] = nil }
                else {
                    if type == "keys" { state.apps[key]?.rows[day]?.keyCounts = nil }
                    state.apps[key]?.rows[day]?.shortcuts = nil
                    state.apps[key]?.rows[day]?.covered = nil
                }
            }
        }
    }
}

// Process lifetime, not a name or PID alone, determines cache membership.
// Entries never enter AppPolicy, the vault, or a UI response.
struct LiveProcess: Equatable {
    let pid: pid_t
    let birth: UInt64
    static func read(_ pid: pid_t) -> Self? {
        guard pid > 0 else { return nil }
        var info = proc_bsdinfo()
        let size = Int32(MemoryLayout.size(ofValue: info))
        guard proc_pidinfo(pid, PROC_PIDTBSDINFO, 0, &info, size) == size,
              info.pbi_pid == pid, info.pbi_start_tvsec > 0 else { return nil }
        return Self(pid: pid, birth: info.pbi_start_tvsec * 1_000_000 + info.pbi_start_tvusec)
    }
}

enum InputDecision {
    case accepted, denied
    case verify(pid_t, [LiveVerification])
}

struct LiveVerification {
    let process: LiveProcess
    let revision: Int
    let url: URL?
    var frontEpoch: UInt64 = 0
    func verify() -> AppIdentity? {
        guard let url, LiveProcess.read(process.pid) == process else { return nil }
        return try? AppIdentity.identify(url, process: process.pid)
    }
}

struct LiveIdentityCache {
    struct Entry {
        let process: LiveProcess
        let identity: AppIdentity?
        let until: UInt64
    }
    private var entries = [Entry]()
    func lookup(_ process: LiveProcess, now: UInt64) -> Entry? {
        entries.first { $0.process == process && now < $0.until }
    }
    mutating func put(_ process: LiveProcess, identity: AppIdentity?, now: UInt64) {
        entries.removeAll { $0.process.pid == process.pid || $0.until <= now }
        if entries.count >= 2 { entries.removeFirst() }
        let ttl: UInt64 = identity == nil ? 5 : 60
        entries.append(Entry(process: process, identity: identity, until: now + ttl * 1_000_000_000))
    }
}

@MainActor
final class AppPrivacy {
    private(set) var state = AppPolicy()
    // A monotonic anchor exists only while this process is actively timing.
    private var taskAnchor: TimeInterval?
    private var taskFavorites: UInt8 = 0
    var timingTask: Bool { taskAnchor != nil }
    private var vault: PrivacyVault?
    // Exactly one writer may own the vault. The main actor continues to count
    // in a copy-on-write ledger. No callback ever replaces that newer ledger.
    private final class PendingCommit: @unchecked Sendable {
        private(set) var succeeded = false
        private var vault: PrivacyVault?
        init(_ vault: PrivacyVault) { self.vault = vault }
        func write(_ snapshot: AppPolicy) {
            if let vault {
                do { try vault.commit(snapshot); succeeded = true } catch {}
            }
            vault = nil
        }
    }
    private var pendingCommit: PendingCommit?
    private let writer = DispatchQueue(label: "KeyMouseRank.private-aggregates", qos: .utility)
    private func settle() {
        guard let job = pendingCommit else { return }
        pendingCommit = nil
        // A synchronous barrier on this serial queue permits priority donation
        // when lock, shutdown or withdrawal must wait for an outstanding write.
        let succeeded = writer.sync { job.succeeded }
        if !succeeded { fail() }
    }
    func scheduleFlush() {
        checkpointTask()
        guard dirty, !locked, !failed, pendingCommit == nil, let vault else { return }
        // Partition changes mutate both the index and ledger. Keep the rare
        // rollover on the same barrier as withdrawal, clear, lock and exit.
        let month = String(RankDay.key(Date().addingTimeInterval(-86400)).prefix(7))
        if state.apps.values.contains(where: { $0.rows.keys.contains { $0 < month } }) {
            flush()
            return
        }
        let job = PendingCommit(vault), snapshot = state
        pendingCommit = job
        dirty = false
        writer.async { [weak self] in
            job.write(snapshot)
            DispatchQueue.main.async { [weak self] in
                if self?.pendingCommit === job { self?.settle() }
            }
        }
    }
    private let persistent: Bool
    // Session only. nil means no current check, false means newer data arrived.
    private var checked: Bool?
    private var dirty = false {
        didSet { if dirty && checked == true { checked = false } }
    }
    private(set) var revision = 1
    private(set) var failed = false
    private var lockedGeneration: UUID?
    private var candidates = [String: AppIdentity]()
    private var preview: (String, AppDeletion)?
    // Anonymous home rows refresh frequently. Index by app for those reads.
    // Only explicit drill-down and edits need the reverse lookup.
    private var aliasesByApp = [String: String]()
    private func resolveAlias(_ value: String) -> String {
        guard !value.isEmpty else { return value }
        return aliasesByApp.first(where: { $0.value == value })?.key ?? value
    }
    var onChange: (() -> Void)?
    private var identities = LiveIdentityCache()
    // Observation lets AppKit reuse its current application object. The
    // notification alone is never proof of the target of an input event.
    private final class ActivationStamp: @unchecked Sendable {
        private let lock = NSLock()
        private var counter: UInt64 = 0
        func advance() { lock.lock(); counter &+= 1; lock.unlock() }
        var value: UInt64 { lock.lock(); defer { lock.unlock() }; return counter }
    }
    private var activation: ActivationStamp?
    private var frontObservation: NSKeyValueObservation?
    private weak var frontReference: NSRunningApplication?
    private var frontProcess: LiveProcess?
    private func clearFront() {
        frontReference = nil
        frontProcess = nil
    }
    private func currentFrontPID() -> pid_t? {
        #if KMR_FIXTURES
        if syntheticFront && !persistent {
            if activation == nil { activation = ActivationStamp() }
            return getpid()
        }
        #endif
        let workspace = NSWorkspace.shared
        if frontObservation == nil {
            let stamp = ActivationStamp()
            activation = stamp
            frontObservation = workspace.observe(\.frontmostApplication, options: []) { _, _ in
                // Invalidate in-flight checks even on A → B → A before the
                // activation notification has reached the main run loop.
                stamp.advance()
            }
        }
        guard let app = workspace.frontmostApplication else { clearFront(); return nil }
        if app === frontReference, let process = frontProcess {
            guard LiveProcess.read(process.pid) == process else { clearFront(); return nil }
            return process.pid
        }
        let pid = app.processIdentifier
        frontReference = app
        frontProcess = LiveProcess.read(pid)
        return pid
    }
    private var checkingTime: UUID?
    private var sliceDay = BeijingDayCache()
    private var lastMatch: (AppIdentity, String)?
    private var hasExclusions = false
    private var conflictCandidate: AppIdentity?
    private var foreground: AppIdentity?
    private var recipient: AppIdentity?
    private var slice: (app: AppIdentity, last: Date, active: Bool, pending: Double)?
    private var boundary = RankDay.key()
    private var gap = true
    private var attributionGap = false
    func markGap() {
        gap = true
        guard !locked && !failed else { return }
        for key in state.apps.keys where state.apps[key]?.rows[boundary]?.partial == false {
            state.apps[key]?.rows[boundary]?.partial = true
            dirty = true
        }
    }
    var locked: Bool { lockedGeneration != nil }
    var blocked: Bool { failed || locked || state.blocked }
    var permitted: Bool { !blocked && !state.paused }
    var fault: String {
        if locked { return "locked" }
        if failed { return "storage" }
        if state.conflict != nil { return "identity" }
        if state.recovery || state.wipePending != nil { return "recovery" }
        return state.reset ? "reset" : ""
    }
    init(persistent: Bool) {
        self.persistent = persistent
        guard persistent else { return }
        do {
            let container = try PrivacyVault()
            vault = container
            state = try container.begin()
            taskFavorites = container.favorites()
            hasExclusions = state.excluded
        } catch { fail() }
    }
    #if KMR_FIXTURES
    convenience init(testDirectory: URL) throws {
        self.init(persistent: false)
        try attachTestVault(testDirectory)
    }
    func attachTestVault(_ testDirectory: URL) throws {
        guard !persistent, vault == nil else { throw PrivacyFailure.denied }
        let testVault = try PrivacyVault(syntheticDirectory: testDirectory)
        vault = testVault
        state = try testVault.begin()
        taskFavorites = testVault.favorites()
        hasExclusions = state.excluded
    }
    // The synthetic credential is intentionally bound to a single test vault.
    func restartFixture() throws -> AppPrivacy {
        guard !persistent, let vault, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil
        else { throw PrivacyFailure.denied }
        let fresh = AppPrivacy(persistent:false)
        fresh.vault = vault
        fresh.state = try vault.begin()
        fresh.taskFavorites = vault.favorites()
        fresh.hasExclusions = fresh.state.excluded
        self.vault = nil
        return fresh
    }
    func stageTestIdentity(_ identity: AppIdentity, for key: String) {
        guard !persistent, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil else { return }
        candidates[key] = identity
    }
    #endif
    func endSegment() {
        clearFront()
        checkingTime = nil
        slice = nil
        foreground = nil
        recipient = nil
    }
    // Selection and alias tokens belong to one surface. The identity conflict
    // must remain reviewable across navigation until explicitly resolved.
    func discardSurface() { candidates.removeAll(); preview = nil; aliasesByApp.removeAll() }
    func discardDrafts() { conflictCandidate = nil; discardSurface() }
    func changed() {
        if !permitted { interruptTask() }
        checked = nil
        revision += 1
        preview = nil
        endSegment()
        frontObservation?.invalidate()
        frontObservation = nil
        activation = nil
        identities = LiveIdentityCache()
        lastMatch = nil
        hasExclusions = state.excluded
        onChange?()
    }
    private func fail() {
        if persistent { UserDefaults.standard.set(true, forKey: "kmr.privacy.reviewRequired") }
        taskAnchor = nil
        taskFavorites = 0
        failed = true
        dirty = false
        state = AppPolicy()
        state.protectAfterInterruption()
        vault?.suspend()
        discardDrafts()
        changed()
    }
    func lock() {
        guard !locked else { return }
        interruptTask()
        endSegment()
        frontObservation?.invalidate()
        frontObservation = nil
        activation = nil
        flush()
        lockedGeneration = state.generation
        vault?.suspend()
        taskFavorites = 0
        state = AppPolicy()
        discardDrafts()
        changed()
    }
    func unlock() {
        guard let generation = lockedGeneration else { return }
        lockedGeneration = nil
        do {
            if let vault { state = try vault.reopen(generation: generation); taskFavorites = vault.favorites() }
            changed()
        } catch { fail() }
    }
    func flush() {
        settle()
        guard !failed, !locked, dirty else { return }
        do { try vault?.save(&state); dirty = false } catch { fail() }
    }
    func finish() {
        interruptTask()
        flush()
        guard !failed, state.wipePending == nil else { return }
        do {
            if let generation = lockedGeneration, let vault { state = try vault.reopen(generation: generation) }
            try vault?.finish(state)
        } catch { fail() }
    }
    func persist(_ pending: AppPolicy, replacing: Bool = false) throws {
        settle()
        guard !locked, !failed || replacing else { throw PrivacyFailure.unavailable }
        var next = pending
        if timingTask && (next.paused || next.blocked || next.taskDraft == nil) {
            interruptTask()
            if next.taskDraft != nil { next.taskDraft = state.taskDraft }
        }
        next.generation = UUID()
        if state.paused != next.paused || state.running != next.running || state.duration != next.duration || state.blocked != next.blocked {
            gap = true
        }
        for key in next.apps.keys where next.apps[key]?.rows[boundary] != nil {
            if gap || state.apps[key]?.mode != next.apps[key]?.mode || state.apps[key]?.short != next.apps[key]?.short {
                next.apps[key]?.rows[boundary]?.partial = true
            }
        }
        next.prune()
        do {
            if replacing {
                if persistent && vault == nil { vault = try PrivacyVault() }
                try vault?.initialize(next, replacing: true, favorites:taskFavorites)
            } else { try vault?.save(&next) }
            dirty = false; failed = false
            state = next
            changed()
        } catch { fail(); throw PrivacyFailure.unavailable }
    }
    func expire(_ now: Date = .now) {
        if let until = state.pauseUntil, until <= now {
            var next = state; next.pauseUntil = nil
            try? persist(next)
        }
        let day = RankDay.key(now)
        if day != boundary {
            if day < boundary { _ = ensureCurrent(day) }
            boundary = day; gap = !permitted || !state.running; attributionGap = false; changed()
        }
    }
    func pause(_ minutes: Int?) throws {
        if minutes == nil && blocked { throw PrivacyFailure.denied }
        var next = state
        next.manual = minutes == 0
        switch minutes {
        case -1: next.pauseUntil = RankDay.calendar.date(byAdding: .day, value: 1, to: RankDay.calendar.startOfDay(for: .now))
        case 5,15,60: next.pauseUntil = Date().addingTimeInterval(Double(minutes! * 60))
        case 0, nil: next.pauseUntil = nil
        default: throw PrivacyFailure.denied
        }
        try persist(next)
    }

    private var frontPID: pid_t? { currentFrontPID() }
    #if KMR_FIXTURES
    var syntheticFront = false
    var observingFront: Bool { activation != nil }
    func simulateFrontSwitch() { if syntheticFront && !persistent { activation?.advance() } }
    #endif

    private func resolve(_ pid: pid_t, _ now: UInt64, tasks: inout [LiveVerification]) -> AppIdentity? {
        guard let process = LiveProcess.read(pid) else { return nil }
        if let hit = identities.lookup(process, now: now) { return hit.identity }
        let app = (process == frontProcess ? frontReference : nil) ?? NSRunningApplication(processIdentifier: pid)
        let url = app?.isTerminated == false && app?.processIdentifier == pid ? app?.bundleURL : nil
        tasks.append(LiveVerification(process: process, revision: revision, url: url,
                                      frontEpoch: activation?.value ?? 0))
        return nil
    }

    // Single main-actor pass for hot events. A cold result is never attributed
    // until a new pass checks the current policy and both process lifetimes.
    func route(mouse: Bool, target: pid_t, cut: () -> Void) -> InputDecision {
        guard permitted else { return .denied }
        guard state.running || hasExclusions else { return .accepted }
        let epoch = activation?.value ?? 0
        let pid = frontPID ?? 0
        let now = DispatchTime.now().uptimeNanoseconds
        var tasks: [LiveVerification] = []
        let front = resolve(pid, now, tasks: &tasks)
        let receiver = mouse && target != pid ? resolve(target, now, tasks: &tasks) : front
        guard frontPID == pid, activation?.value == epoch else { endSegment(); cut(); return .denied }
        if !tasks.isEmpty { return .verify(pid, tasks) }
        return attribute(front: front, receiver: receiver, now: .now, cut: cut) ? .accepted : .denied
    }

    @discardableResult
    func verified(_ task: LiveVerification, identity: AppIdentity?) -> Bool {
        guard task.revision == revision, task.frontEpoch == (activation?.value ?? 0),
              permitted, state.running || hasExclusions,
              LiveProcess.read(task.process.pid) == task.process else { return false }
        identities.put(task.process, identity: identity, now: DispatchTime.now().uptimeNanoseconds)
        return true
    }

    private func match(_ app: AppIdentity) -> String? {
        if let lastMatch, lastMatch.0.matches(app) { return lastMatch.1 }
        guard let id = state.find(app) else { return nil }
        lastMatch = (app, id)
        return id
    }
    private func check(_ app: AppIdentity) -> Bool {
        guard hasExclusions else { return true }
        if let id = match(app) { return state.apps[id]?.mode != 0 }
        if let conflict = state.apps.first(where: {
            $0.value.mode == 0 && !$0.value.distinct.contains(app.signing + app.install) && ($0.value.identity.signing == app.signing || $0.value.identity.install == app.install ||
                                  $0.value.identity.name == app.name)
        }) {
            var next = state
            conflictCandidate = app
            next.conflict = conflict.key
            try? persist(next)
            return false
        }
        return true
    }

    // The session event target is trusted only if the system supplied an actual receiver.
    // Unknown targets contribute at most to global counts and never bypass an exclusion.
    func accept(front: AppIdentity?, receiver: AppIdentity?, now: Date, cut: () -> Void) -> Bool {
        guard permitted else { return false }
        return attribute(front: front, receiver: receiver, now: now, cut: cut)
    }
    private func attribute(front: AppIdentity?, receiver: AppIdentity?, now: Date, cut: () -> Void) -> Bool {
        if foreground != front || recipient != receiver { cut() }
        if slice?.app != front { slice = nil }
        foreground = front; recipient = receiver
        // An unknown recipient can affect any app. Flag existing records once
        // per day without creating a row or changing the input routing decision.
        if state.running && !attributionGap && (front == nil || receiver == nil) {
            attributionGap = true
            markGap()
        }
        guard let front, check(front) else {
            recipient = nil; slice = nil
            return front == nil && !hasExclusions
        }
        guard let receiver else { return !hasExclusions }
        guard receiver == front || check(receiver) else { recipient = nil; return false }
        if state.running && state.duration { time(front, now) }
        return true
    }

    func sampleTime(_ now: Date) {
        let epoch = activation?.value ?? 0
        guard permitted, state.running, state.duration,
              let pid = frontPID else { slice = nil; checkingTime = nil; return }
        var tasks: [LiveVerification] = []
        let current = resolve(pid, DispatchTime.now().uptimeNanoseconds, tasks: &tasks)
        guard frontPID == pid, activation?.value == epoch else { endSegment(); return }
        if let current {
            guard check(current) else { endSegment(); return }
            time(current, now)
            return
        }
        slice = nil
        guard checkingTime == nil, let task = tasks.first else { return }
        let ticket = UUID()
        checkingTime = ticket
        DispatchQueue.global(qos: .utility).async { [weak self] in
            let result = task.verify()
            DispatchQueue.main.async { [weak self] in
                guard let self, self.checkingTime == ticket, self.revision == task.revision else { return }
                self.checkingTime = nil
                guard self.state.duration, self.frontPID == pid,
                      self.verified(task, identity: result), let result, self.check(result) else { return }
                if self.slice == nil { self.time(result, .now) }
            }
        }
    }
    private func time(_ app: AppIdentity, _ now: Date) {
        guard var s = slice, s.app == app, now >= s.last, now.timeIntervalSince(s.last) < 3 else {
            slice = (app, now, false, 0); return
        }
        while s.last < now {
            let start = s.last
            let end = Date(timeIntervalSince1970: (floor(start.timeIntervalSince1970 / 60) + 1) * 60)
            s.last = min(now, end)
            let elapsed = s.last.timeIntervalSince(start)
            if elapsed > 0 {
                update(app, day: sliceDay.key(start)) { row, _, _ in
                    row.focus = (row.focus ?? 0) + elapsed
                    row.active = (row.active ?? 0) + (s.active ? elapsed : 0)
                }
                if !s.active { s.pending += elapsed }
            }
            if s.last == end { s.active = false; s.pending = 0 }
        }
        slice = s
    }
    private func ensureCurrent(_ day: String) -> Bool {
        guard let vault, let parts = state.archives, !parts.isEmpty,
              parts[String(day.prefix(7))] != nil else { return true }
        settle()
        guard !failed else { return false }
        do {
            try vault.expand(&state, from: day, to: day)
            dirty = true
            return true
        } catch { fail(); return false }
    }
    private func update(_ app: AppIdentity, day: String, _ mutate: (inout AppDay, Bool, Bool) -> Void) {
        guard state.running, permitted, ensureCurrent(day) else { return }
        let id = match(app) ?? UUID().uuidString
        if state.apps[id] == nil {
            state.apps[id] = LocalApplication(identity: app)
            lastMatch = (app, id)
        }
        let mode = state.apps[id]!.mode
        guard mode >= 2 else { return }
        let short = mode == 3 && state.globalShort && state.apps[id]!.short
        if state.apps[id]?.rows[day] == nil {
            state.apps[id]?.rows[day] = AppDay(partial: gap || boundary != day)
        }
        mutate(&state.apps[id]!.rows[day]!, mode == 3, short)
        dirty = true
    }
    func record(_ day: String, _ mutate: (inout AppDay, Bool, Bool) -> Void) {
        guard let receiver = recipient else { return }
        var prior = 0.0
        if state.duration, let segment = slice, segment.app == receiver, !segment.active {
            prior = segment.pending
            slice?.pending = 0; slice?.active = true
        }
        update(receiver, day: day) { row, detail, short in
            if prior > 0 { row.active = min(row.focus ?? 0, (row.active ?? 0) + prior) }
            mutate(&row, detail, short)
        }
    }

    func validate(_ request: [String: Any]) throws {
        expire()
        guard !locked, !failed, request["revision"] as? Int == revision else { throw PrivacyFailure.outdated }
    }
    func command(_ request: [String: Any], selectedApplication: URL? = nil) throws -> [String: Any] {
        expire()
        guard !locked, let action = request["action"] as? String else { throw PrivacyFailure.denied }
        if action == "read" { return [:] }
        if action == "cancelPick" { candidates.removeAll(); return [:] }
        settle()
        if action == "check" {
            do {
                if failed, persistent {
                    if vault == nil { vault = try PrivacyVault() }
                    guard let vault else { throw PrivacyFailure.unavailable }
                    var value = try vault.begin()
                    value.protectAfterInterruption()
                    try vault.commit(value)
                    state = value
                    failed = false
                    changed()
                }
                flush()
                guard !failed else { throw PrivacyFailure.unavailable }
                guard let vault else { return [:] }
                try vault.check(state, includeHistory: true)
                checked = true
                return ["checked": true]
            } catch { fail(); throw PrivacyFailure.unavailable }
        }
        let confirmed = request["confirmed"] as? Bool == true
        if action == "reset" && failed && confirmed && request["revision"] as? Int == revision {
            if (try? command(["action":"check"])) != nil { throw PrivacyFailure.outdated }
            var replacement = AppPolicy()
            replacement.globalShort = false; replacement.reset = true
            try persist(replacement, replacing: true)
            return [:]
        }
        try validate(request)
        guard state.wipePending == nil else { throw PrivacyFailure.incomplete }
        let flag = request["value"] as? Bool
        guard confirmed || ["appPause","compact","hotkey","pick","preview"].contains(action) ||
                (flag == false && ["duration","logging","globalShort"].contains(action)) else { throw PrivacyFailure.denied }
        if state.blocked && !["pick","exclude","resolve","restore","rule","reset","forget","preview","delete","compact","hotkey","clearLog"].contains(action) &&
            !(flag == false && ["globalShort","duration","logging"].contains(action)) { throw PrivacyFailure.denied }
        let requested = request["id"] as? String ?? ""
        let id = resolveAlias(requested)
        var next = state
        func exclude(_ id: String) throws {
            let chosen = candidates[id] ?? next.apps[id]?.identity
            guard let chosen else { throw PrivacyFailure.outdated }
            let key = next.find(chosen) ?? id
            if next.apps[key] == nil { next.apps[key] = LocalApplication(identity: chosen) }
            next.apps[key]?.mode = 0; next.apps[key]?.short = false
            if let conflict = next.conflict, let old = next.apps[conflict]?.identity,
               chosen.signing == old.signing || chosen.name == old.name || chosen.install == old.install {
                next.conflict = nil; next.reset = true
            }
        }
        switch action {
        case "pick":
            // Only the host can supply a file selected in the initiating window.
            guard let url = selectedApplication else { return [:] }
            let identity = try AppIdentity.identify(url)
            let key = state.find(identity) ?? candidates.first { $0.value.matches(identity) }?.key ?? UUID().uuidString
            candidates[key] = identity
            return ["candidate":["id":key,"name":identity.name]]
        case "resolve":
            guard id == state.conflict, let choice = request["choice"] as? String else { throw PrivacyFailure.denied }
            switch choice {
            case "remove" where request["release"] as? Bool == true: next.apps[id]?.mode = 2
            case "protect", "different":
                guard let candidate = conflictCandidate else { throw PrivacyFailure.identity }
                if choice == "protect" {
                    let key = UUID().uuidString
                    next.apps[key] = LocalApplication(identity: candidate, mode: 0)
                } else {
                    guard request["release"] as? Bool == true else { throw PrivacyFailure.denied }
                    next.apps[id]?.distinct.insert(candidate.signing + candidate.install)
                }
            default: throw PrivacyFailure.denied
            }
            conflictCandidate = nil; next.conflict = nil; next.reset = true
        case "exclude":
            try exclude(id)
            candidates[id] = nil
        case "enable":
            guard !state.enabled, let duration = request["duration"] as? Bool else { throw PrivacyFailure.denied }
            if let selection = request["excludeIds"] {
                guard let all = selection as? [String] else { throw PrivacyFailure.denied }
                for key in all { try exclude(key) }
            }
            next.enabled = true; next.duration = duration; next.appPaused = false
            candidates.removeAll()
        case "disable":
            guard let clear = request["clear"] as? Bool else { throw PrivacyFailure.denied }
            next.enabled = false; next.appPaused = false; next.restrict()
            if clear { next.clearRows() }
        case "appPause","duration","globalShort","logging","hotkey","compact":
            guard let flag else { throw PrivacyFailure.denied }
            switch action {
            case "appPause" where next.enabled: next.appPaused = flag
            case "duration" where next.enabled: next.duration = flag
            case "globalShort":
                next.globalShort = flag
                if !flag { for key in next.apps.keys { next.apps[key]?.short = false } }
            case "logging": next.logging = flag
            case "hotkey": next.hotkey = flag
            case "compact": next.compact = flag
            default: throw PrivacyFailure.denied
            }
        case "rule":
            guard var current = state.apps[id], let mode = request["mode"] as? Int, (0...3).contains(mode),
                  let short = request["short"] as? Bool,
                  mode != 3 || (state.enabled && !state.blocked && (current.mode == 3 || request["detail"] as? Bool == true)),
                  current.mode != 0 || mode == 0 || request["release"] as? Bool == true,
                  !short || (mode == 3 && state.globalShort) else { throw PrivacyFailure.denied }
            current.short = short; current.mode = mode
            if let star = request["star"] as? Bool { current.star = star }
            if let category = request["category"] as? String { current.category = String(category.filter { !$0.isNewline }.prefix(24)) }
            next.apps[id] = current
            if next.conflict == id && mode != 0 { next.conflict = nil; next.reset = true }
        case "forget":
            guard let current = state.apps[id], let keep = request["keepExcluded"] as? Bool,
                  current.mode != 0 || keep || request["release"] as? Bool == true else { throw PrivacyFailure.denied }
            do { try vault?.expand(&next, containing: id) }
            catch { fail(); throw PrivacyFailure.unavailable }
            next.apps[id] = keep ? LocalApplication(identity: current.identity, mode: 0) : nil
            if !keep {
                let evidence = current.identity.signing + current.identity.install
                for other in next.apps.keys { next.apps[other]?.distinct.remove(evidence) }
            }
            if !keep && next.conflict == id { next.conflict = nil; next.reset = true }
        case "clearLog": next.changes = [:]
        case "preview","delete":
            var scope = request
            scope["id"] = id
            let bounds = try AppDeletion(scope, state: state)
            do { try vault?.expand(&next, from: bounds.from, to: bounds.to, containing: id == "*" ? nil : id) }
            catch { fail(); throw PrivacyFailure.unavailable }
            let selection = try AppDeletion(scope, state: next)
            if action == "preview" {
                let token = UUID().uuidString
                preview = (token, selection)
                return ["preview":["token":token,"count":selection.matches.values.reduce(0) { $0 + $1.count },
                                   "appCount":selection.matches.count] as [String: Any]]
            }
            let proof = preview
            preview = nil
            guard let proof, proof.0 == request["token"] as? String, proof.1 == selection,
                  !selection.matches.isEmpty else { throw PrivacyFailure.outdated }
            selection.apply(&next)
        case "reset":
            next = AppPolicy(globalShort: state.globalShort, reset: true, pauseUntil: state.pauseUntil, manual: state.manual)
            // A healthy app-permission reset keeps independent global task totals.
            next.taskDraft = state.taskDraft
            next.taskHistory = state.taskHistory
            discardDrafts()
        case "restore":
            guard state.conflict == nil, state.recovery || state.reset else { throw PrivacyFailure.denied }
            next.recovery = false; next.reset = false
        default: throw PrivacyFailure.denied
        }
        next.logChanges(from: state, action: action)
        try persist(next, replacing: action == "reset")
        return [:]
    }
    func buddyPlan() throws -> BuddyPlan? {
        guard !blocked, let vault else { throw PrivacyFailure.unavailable }
        return try vault.buddy()
    }
    func saveBuddy(_ plan: BuddyPlan, replacing previous: UUID?) throws {
        guard !blocked, let vault else { throw PrivacyFailure.unavailable }
        try vault.saveBuddy(plan,replacing:previous)
    }
    func wipe(_ request: [String: Any], clear: (Bool) throws -> Void) throws {
        try validate(request)
        guard request["confirmed"] as? Bool == true, let extended = request["extended"] as? Bool,
              state.wipePending == nil || extended == state.wipePending else { throw PrivacyFailure.denied }
        var next = state
        next.wipePending = extended
        try persist(next)
        try clear(extended)
        next.restrict()
        next.changes = [:]
        next.clearRows()
        next.taskDraft = nil; next.taskHistory = nil
        try vault?.saveFavorites(0)
        try vault?.wipeBuddy()
        taskFavorites = 0
        next.wipePending = nil
        try persist(next)
    }
    private func homeAlias(_ id: String) -> String {
        if let alias = aliasesByApp[id] { return alias }
        let alias = UUID().uuidString
        aliasesByApp[id] = alias
        return alias
    }

    struct RankingRow: Equatable {
        let id: String
        let name: String
        let mode: Int
        let value: Double
    }

    // Keep at most five entries on refresh. History metadata and past rows are
    // irrelevant here. Only issue opaque aliases for the visible entries.
    func homeRanking(metric: String, reveal: Bool) -> (total: Int, rows: [RankingRow]) {
        let today = checkedSnapshotDay()
        guard !blocked else { return (0, []) }
        var total = 0
        var best = [(id: String, value: Double)]()
        for (id, app) in state.apps {
            guard let row = app.rows[today] else { continue }
            total += 1
            let value: Double
            switch metric {
            case "meters": value = row.meters
            case "clicks": value = Double(row.left) + Double(row.middle) + Double(row.right)
            default: value = Double(row.keys)
            }
            guard value.isFinite && value > 0 else { continue }
            let index = best.firstIndex { value > $0.value || (value == $0.value && id < $0.id) } ?? best.count
            if index >= 5 { continue }
            best.insert((id, value), at:index)
            if best.count > 5 { best.removeLast() }
        }
        let rows = best.compactMap { entry -> RankingRow? in
            guard let app = state.apps[entry.id] else { return nil }
            return RankingRow(id:homeAlias(entry.id), name:reveal ? app.identity.name : "",
                              mode:app.mode, value:entry.value)
        }
        return (total, rows)
    }

    private func checkedSnapshotDay() -> String {
        let today = RankDay.key()
        if timingTask, let r=state.taskDraft, r.day > today {
            interruptTask()
            flush()
        }
        return today
    }

    func snapshot(_ request: [String: Any]) -> [String: Any] {
        let page = request["page"] as? String ?? "summary"
        let today = checkedSnapshotDay()
        var out: [String: Any] = ["today":today,"revision":revision,"fault":fault,"paused":state.paused,
                                  "hotkey":state.hotkey,"compact":state.compact,"apps":[]]
        guard !locked && !failed else { return out }
        if page == "tasks" {
            if !blocked { taskView(request, into:&out) }
            return out
        }
        if !blocked && ["home","local","center"].contains(page) {
            out["taskStatus"] = timingTask ? "running" : (state.taskDraft == nil ? "idle" : "held")
            if page == "local" { out["taskCount"] = state.taskHistory?.count ?? 0 }
        }
        if page == "local", let checked { out["checked"] = checked }
        if let pending = state.wipePending { out["wipePending"] = pending }
        if let until = state.pauseUntil { out["pauseUntil"] = Int(until.timeIntervalSince1970) }
        out["enabled"] = state.enabled; out["duration"] = state.duration; out["appPaused"] = state.appPaused
        out["globalShort"] = state.globalShort; out["logging"] = state.logging
        let detail = request["detailId"] as? String ?? ""
        let key = resolveAlias(detail)
        var view = state
        var start = "", end = "9999-12-31"
        // A comparison is an explicit bounded read. Empty selection lists only
        // identities with history, never unmatched exclusions or daily records.
        let comparing = page == "compare"
        var selected = Set<String>()
        if comparing {
            guard !blocked, request["action"] as? String == "read", request["currentDay"] == nil,
                  let ids = request["compareIds"] as? [String], ids.count <= 4,
                  ids.allSatisfy({ !$0.isEmpty && $0.utf8.count <= 128 }), Set(ids).count == ids.count,
                  let low = request["rangeStart"] as? String, let high = request["rangeEnd"] as? String,
                  low.utf8.count == 10, high.utf8.count == 10,
                  let a = RankDay.date(low), let b = RankDay.date(high), RankDay.key(a) == low, RankDay.key(b) == high,
                  low <= high, high <= today, (RankDay.calendar.dateComponents([.day], from: a, to: b).day ?? 366) < 366
            else { return out }
            start = low; end = high
            selected = Set(ids.filter { state.apps[$0] != nil })
        } else if ["apps", "detail", "reverse"].contains(page) {
            if request["currentDay"] as? Bool == true {
                start = page == "apps" ? RankDay.key(Date.now.addingTimeInterval(-86400)) : today
                end = today
            } else if request["rangeStart"] != nil || request["rangeEnd"] != nil {
                guard let low = request["rangeStart"] as? String, let high = request["rangeEnd"] as? String,
                      let a = RankDay.date(low), let b = RankDay.date(high), RankDay.key(a) == low, RankDay.key(b) == high,
                      low <= high, high <= today else { return out }
                start = low; end = high
            }
        }
        if (comparing || ["apps", "detail", "reverse", "local"].contains(page)) && (!blocked || ["detail","local"].contains(page)) {
            if let parts = view.archives, parts.contains(where: { month, part in
                month >= String(start.prefix(7)) && month <= String(end.prefix(7)) &&
                (!comparing || selected.contains { part.counts[$0] != nil })
            }) {
                settle()
                guard !failed else { return snapshot([:]) }
                let target = comparing && selected.count == 1 ? selected.first : (page == "detail" ? key : nil)
                do { try vault?.expand(&view, from: start, to: end, containing: target) }
                catch { fail(); return snapshot([:]) }
            }
        }
        let historical = view.historicalCounts
        let apps = view.apps.values
        if state.conflict == nil && !state.recovery && state.wipePending == nil {
            out["detailCount"] = apps.filter { $0.mode == 3 }.count
            out["shortcutCount"] = apps.filter(\.short).count
            out["excludedCount"] = apps.filter { $0.mode == 0 }.count
        }
        out["appCount"] = view.apps.filter { !$0.value.rows.isEmpty || historical[$0.key] != nil }.count
        out["rowCount"] = apps.reduce(0) { $0 + $1.rows.count } + historical.values.reduce(0, +)
        if (state.reset || state.recovery) && ["access","center","local","sharing"].contains(page) {
            out["restoreExclusions"] = apps.filter { $0.mode == 0 }.map { $0.identity.name }.sorted()
        }
        if page == "log" || page == "local" {
            out["log"] = state.changes.keys.sorted(by: >).flatMap { date in
                state.changes[date]!.map { ["date":date, "kind":$0.key, "count":$0.value] as [String: Any] }
            }
            out["bytes"] = try? JSONEncoder().encode(state).count + (state.archives?.values.reduce(0) { $0 + $1.bytes } ?? 0)
        }
        guard ["access","home","local","apps","reverse","detail","identity","compare"].contains(page),
              !blocked || ["detail","local","identity","access"].contains(page) else { return out }
        var items = [[String: Any]]()
        for (id, app) in view.apps.sorted(by: { $0.key < $1.key }) {
            if page == "apps", request["weeklyTotals"] as? Bool == true,
               (app.mode < 2 || (app.rows.isEmpty && historical[id] == nil)) { continue }
            let singleKey = page == "reverse" ? request["weeklyKey"] as? String : nil
            if singleKey != nil && (app.mode != 3 || !state.enabled) { continue }
            if page == "detail" && key != id { continue }
            if page == "identity" && state.conflict != id { continue }
            var value: [String: Any] = ["mode":app.mode]
            if page == "home" {
                guard let row = app.rows[today] else { continue }
                value["id"] = homeAlias(id)
                value["name"] = request["reveal"] as? Bool == true ? app.identity.name : ""
                value["rows"] = [row.snapshot(date: today, page: page)]
            } else {
                value["id"] = id
                value["name"] = request["anonymousNames"] as? Bool == true
                    ? L10n.t("应用 \(items.count + 1)", "App \(items.count + 1)") : app.identity.name
                if comparing {
                    guard !app.rows.isEmpty || historical[id] != nil else { continue }
                } else {
                    value["category"] = app.category; value["star"] = app.star; value["short"] = app.short
                    value["recordCount"] = app.rows.count + (historical[id] ?? 0); value["conflict"] = id == state.conflict
                }
                let omitRows = ["access","identity"].contains(page) || (comparing && !selected.contains(id))
                value["rows"] = omitRows ? [] : app.rows.compactMap { day, row -> [String: Any]? in
                    guard day >= start && day <= end else { return nil }
                    if let singleKey {
                        guard let count = row.keyCounts?[singleKey], count > 0 else { return nil }
                        return ["date": day, "value": count]
                    }
                    if page == "apps", request["weeklyTotals"] as? Bool == true {
                        var totals = row.snapshot(date:day,page:"compare")
                        if let focus = row.focus {
                            totals["focus"] = focus
                            totals["active"] = row.active ?? 0
                        }
                        return totals
                    }
                    return row.snapshot(date:day,page:page)
                }
            }
            if singleKey != nil && (value["rows"] as? [[String: Any]])?.isEmpty != false { continue }
            items.append(value)
        }
        out["apps"] = items
        return out
    }
}

extension AppPrivacy {
    private func checkpointTask(at now: TimeInterval = ProcessInfo.processInfo.systemUptime) {
        guard let start = taskAnchor else { return }
        state.taskDraft?.seconds += max(0,now-start)
        taskAnchor = now
        dirty = true
    }
    func interruptTask(at now: TimeInterval = ProcessInfo.processInfo.systemUptime) {
        guard timingTask else { return }
        checkpointTask(at:now)
        taskAnchor = nil
        revision += 1
        state.taskDraft?.interrupted = true
        state.taskDraft?.pauses += 1
    }
    // Only aggregate increments reach this code, after the global input gate.
    func countTask(_ apply: (inout TaskReceipt) -> Void) {
        guard timingTask, permitted, state.taskDraft != nil else { return }
        apply(&state.taskDraft!)
        dirty = true
    }
    func taskCommand(_ request: [String:Any], available: Bool,
                     at now: TimeInterval = ProcessInfo.processInfo.systemUptime) throws {
        settle()
        try validate(request)
        guard !blocked, request["page"] as? String == "tasks", request["action"] as? String == "task",
              request["confirmed"] as? Bool == true, let op = request["op"] as? String else {
            throw PrivacyFailure.denied
        }
        let id = request["id"] as? String
        guard op == "pause" || (available && permitted) else { throw PrivacyFailure.denied }
        if ["delete","clear","repeat","start","resume","finish"].contains(op) {
            try TaskReview.validate(state.taskHistory ?? [], draftID:state.taskDraft?.id, today:RankDay.key())
        }
        let current = id != nil && id == state.taskDraft?.id
        let canStart = permitted && available && !timingTask
        switch op {
        case "favorites":
            guard let value=request["mask"] as? Int, let mask=UInt8(exactly:value) else { throw PrivacyFailure.denied }
            defer { revision += 1; preview = nil }
            do { try vault?.saveFavorites(mask); taskFavorites=mask }
            catch { taskFavorites=vault?.favorites() ?? 0; throw PrivacyFailure.unavailable }
            return
        case "start", "repeat":
            guard canStart, state.taskDraft == nil, (state.taskHistory?.last?.number ?? 0) < TaskReview.limit else { throw PrivacyFailure.outdated }
            let source = op == "repeat" ? state.taskHistory?.first(where:{ $0.id == id })?.kind : request["kind"] as? Int
            guard let kind=source, (0..<8).contains(kind) else { throw PrivacyFailure.denied }
            state.taskDraft = TaskReceipt(id:UUID().uuidString, kind:kind,
                number:(state.taskHistory?.last?.number ?? 0)+1, day:RankDay.key())
            taskAnchor = now
        case "pause" where current && timingTask:
            checkpointTask(at:now)
            taskAnchor = nil
            state.taskDraft?.pauses += 1
        case "resume" where current && canStart:
            guard let r=state.taskDraft, r.end == nil, r.day <= RankDay.key(),
                  TaskReview.day(r.day) != nil, TaskReview.valid(r) else { throw PrivacyFailure.outdated }
            taskAnchor = now
        case "finish" where current:
            let end = RankDay.key()
            guard let r=state.taskDraft, r.end == nil, r.day <= end, TaskReview.day(r.day) != nil,
                  TaskReview.valid(r), r.seconds + max(0,now-(taskAnchor ?? now)) <= Double(TaskReview.limit) else {
                interruptTask(at:now)
                flush()
                throw PrivacyFailure.outdated
            }
            checkpointTask(at:now)
            taskAnchor = nil
            guard var completed = state.taskDraft else { throw PrivacyFailure.outdated }
            completed.end = end
            if state.taskHistory == nil { state.taskHistory = [] }
            state.taskHistory?.append(completed)
            state.taskDraft = nil
        case "discard" where current && !timingTask:
            state.taskDraft = nil
        case "delete":
            guard let id, let index = state.taskHistory?.firstIndex(where: { $0.id == id }) else { throw PrivacyFailure.outdated }
            state.taskHistory?.remove(at:index)
        case "clear" where state.taskHistory?.isEmpty == false:
            state.taskHistory = nil
        default: throw PrivacyFailure.outdated
        }
        dirty = true
        flush()
        guard !failed else { throw PrivacyFailure.unavailable }
        revision += 1
        preview = nil
    }
    func taskReview(_ request: [String:Any]) throws -> TaskReview {
        let query = try JSONDecoder().decode(TaskReview.Query.self, from:JSONSerialization.data(withJSONObject:request))
        return TaskReview(history:state.taskHistory ?? [],draftID:state.taskDraft?.id,today:RankDay.key(),request:query)
    }
    private func taskView(_ request: [String:Any], into out: inout [String:Any]) {
        out["timing"] = timingTask
        if var item = state.taskDraft {
            if let start = taskAnchor { item.seconds += max(0,ProcessInfo.processInfo.systemUptime-start) }
            guard TaskReview.valid(item), TaskReview.day(item.day) != nil, item.end == nil else {
                out["taskError"] = true
                return
            }
            out["draftTask"] = item.view(detail:true)
        }
        out["taskFavorites"] = Int(taskFavorites)
        out["taskCount"] = state.taskHistory?.count ?? 0
        if request["timerOnly"] as? Bool != true {
            do { out.merge(try taskReview(request).read()) { _, v in v } }
            catch { out["taskError"] = true }
        }
    }
}
