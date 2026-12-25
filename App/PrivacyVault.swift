import Foundation
import CryptoKit
import Security

enum PrivacyFailure: LocalizedError {
    case unavailable, outdated, denied, identity, incomplete
    var errorDescription: String? {
        switch self {
        case .unavailable: return L10n.t("保护库不可用，统计已停止。请重新核对。", "Storage unavailable. Collection stopped. Review protection.")
        case .outdated: return L10n.t("状态或清理范围已变，未提交。请重新核对。", "The scope changed. Review before submitting.")
        case .denied: return L10n.t("未完成授权或操作条件已失效。", "Consent missing or no longer valid.")
        case .identity: return L10n.t("无法验证软件身份。请选择有有效签名的应用。", "Cannot verify identity. Choose a signed application.")
        case .incomplete: return L10n.t("本机清理尚未完成，请重试。", "Local cleanup incomplete. Retry.")
        }
    }
}

// Publish immutable encrypted history first, then atomically replace the authenticated manifest.
// The independent Keychain item anchors the policy generation and the last clean shutdown.
final class PrivacyVault {
    private struct Anchor: Codable, Equatable {
        var secret: Data
        var generation: UUID
        var running: Bool
        var replacing: Bool?
    }
    private var anchor: Anchor?
    private var liveParts: Set<String>?
    typealias Rows = [String: [String: AppDay]]
    private func validateParts(_ state: AppPolicy) throws {
        for (month, part) in state.archives ?? [:] {
            let path = directory.appendingPathComponent(part.file)
            try Self.secure(path, directory: false)
            let size = try path.resourceValues(forKeys: [.fileSizeKey]).fileSize
            guard size == part.bytes, part.bytes >= 28, month.count == 7, !part.counts.isEmpty,
                  part.counts.allSatisfy({ state.apps[$0.key] != nil && (1...31).contains($0.value) })
            else { throw PrivacyFailure.unavailable }
        }
    }
    // A failed publish may leave an unreferenced ciphertext. Never read or promote it.
    private func collect(_ state: AppPolicy) throws {
        let names = Set((state.archives ?? [:]).values.map(\.file))
        guard names != liveParts else { return }
        let files = try FileManager.default.contentsOfDirectory(atPath: directory.path)
        for name in files where !names.contains(name) && name.hasPrefix("part-") && name.hasSuffix(".sealed") {
            guard UUID(uuidString: String(name.dropFirst(5).dropLast(7))) != nil else { continue }
            let file = directory.appendingPathComponent(name)
            try Self.secure(file, directory: false)
            guard unlink(file.path) == 0 else { throw PrivacyFailure.unavailable }
        }
        guard fsync(writer) == 0 else { throw PrivacyFailure.unavailable }
        liveParts = names
    }
    func expand(_ state: inout AppPolicy, from: String = "", to: String = "9999-12", containing: String? = nil) throws {
        guard let parts = state.archives, !parts.isEmpty else { return }
        guard let item = anchor, item.running, try credentials() == item else { throw PrivacyFailure.unavailable }
        for (month, part) in parts where month >= String(from.prefix(7)) && month <= String(to.prefix(7)) {
            if let containing, part.counts[containing] == nil { continue }
            let file = directory.appendingPathComponent(part.file)
            try Self.secure(file, directory: false)
            let bytes = try Data(contentsOf: file)
            guard bytes.count == part.bytes else { throw PrivacyFailure.unavailable }
            let plain = try AES.GCM.open(AES.GCM.SealedBox(combined: bytes), using: SymmetricKey(data: item.secret),
                                         authenticating: Data((part.file + month).utf8))
            let rows = try JSONDecoder().decode(Rows.self, from: plain)
            guard rows.mapValues(\.count) == part.counts else { throw PrivacyFailure.unavailable }
            for (id, days) in rows {
                guard state.apps[id] != nil, days.keys.allSatisfy({ $0.hasPrefix(month + "-") && state.apps[id]?.rows[$0] == nil })
                else { throw PrivacyFailure.unavailable }
                state.apps[id]?.rows.merge(days) { old, _ in old }
            }
            state.archives?[month] = nil
        }
        if state.archives?.isEmpty == true { state.archives = nil }
    }
    // Keep yesterday hot too, for the last duration slice crossing Beijing midnight.
    func save(_ state: inout AppPolicy, now: Date = .now) throws {
        guard let item = anchor, item.running, try credentials() == item else { throw PrivacyFailure.unavailable }
        let cutoff = String(RankDay.key(now.addingTimeInterval(-86400)).prefix(7))
        var past = [String: Rows]()
        for (id, app) in state.apps {
            for (day, row) in app.rows where day < cutoff {
                past[String(day.prefix(7)), default: [:]][id, default: [:]][day] = row
                state.apps[id]?.rows.removeValue(forKey: day)
            }
        }
        for (month, rows) in past {
            guard state.archives?[month] == nil else { throw PrivacyFailure.unavailable }
            let id = UUID(), file = "part-" + id.uuidString + ".sealed"
            let box = try AES.GCM.seal(JSONEncoder().encode(rows), using: SymmetricKey(data: item.secret),
                                       authenticating: Data((file + month).utf8))
            guard let bytes = box.combined else { throw PrivacyFailure.unavailable }
            let url = directory.appendingPathComponent(file)
            try atomic(bytes, to: url)
            guard try Data(contentsOf: url) == bytes else { throw PrivacyFailure.unavailable }
            if state.archives == nil { state.archives = [:] }
            state.archives?[month] = HistoryPart(id: id, bytes: bytes.count, counts: rows.mapValues(\.count))
        }
        try commit(state)
    }
    private func activate(_ value: AppPolicy) throws -> AppPolicy {
        try validateParts(value)
        try collect(value)
        var state = value
        let today = RankDay.key()
        if state.archives?[String(today.prefix(7))] != nil {
            try expand(&state, from: today, to: today)
            try commit(state)
        }
        return state
    }
    private var directory: URL
    private var store: URL { directory.appendingPathComponent("daily.sealed") }
    private var writer: Int32 = -1
    private var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: "com.opc.keymouserank.privacy.v1",
         kSecAttrAccount as String: "user-vault",
         kSecAttrSynchronizable as String: false]
    }

    // Tests exercise real file permissions, atomic replacement and ciphertext using an
    // isolated directory and a volatile credential. Never fall back to it on Keychain error.
    private let synthetic: Bool
    private var volatileAnchor: Anchor?
    #if KMR_FIXTURES
    var rejectTestPublication = false
    var rejectTestReplacement = false
    #endif
    init(syntheticDirectory: URL? = nil) throws {
        synthetic = syntheticDirectory != nil
        guard !synthetic || ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil else { throw PrivacyFailure.unavailable }
        let fm = FileManager.default
        guard let base = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else { throw PrivacyFailure.unavailable }
        directory = syntheticDirectory ?? base.appendingPathComponent("KeyMouseRank-Private", isDirectory: true)
        try fm.createDirectory(at: directory, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        try Self.secure(directory, directory: true)
        let fd = open(directory.path, O_RDONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC)
        guard fd >= 0 else { throw PrivacyFailure.unavailable }
        guard flock(fd, LOCK_EX | LOCK_NB) == 0 else { close(fd); throw PrivacyFailure.unavailable }
        writer = fd
    }
    deinit { if writer >= 0 { close(writer) } }

    static func overlaps(_ url: URL) -> Bool {
        let folder = URL.applicationSupportDirectory.appendingPathComponent("KeyMouseRank-Private").resolvingSymlinksInPath().standardizedFileURL.pathComponents
        let other = url.resolvingSymlinksInPath().standardizedFileURL.pathComponents
        let prefix = min(folder.count, other.count)
        return zip(folder.prefix(prefix), other.prefix(prefix)).allSatisfy { $0.caseInsensitiveCompare($1) == .orderedSame }
    }
    private static func secure(_ location: URL, directory: Bool) throws {
        var info = stat()
        guard lstat(location.path, &info) == 0, info.st_uid == geteuid(),
              (info.st_mode & S_IFMT) == (directory ? S_IFDIR : S_IFREG),
              info.st_mode & 0o077 == 0, directory || info.st_nlink == 1 else { throw PrivacyFailure.unavailable }
        var url = location
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try url.setResourceValues(flags)
        url.removeAllCachedResourceValues()
        guard try url.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true else {
            throw PrivacyFailure.unavailable
        }
    }
    private func credentials() throws -> Anchor? {
        if synthetic { return volatileAnchor }
        var request = query
        request[kSecReturnData as String] = true
        var item: CFTypeRef?
        let result = SecItemCopyMatching(request as CFDictionary, &item)
        if result == errSecItemNotFound { return nil }
        guard result == errSecSuccess, let data = item as? Data else { throw PrivacyFailure.unavailable }
        return try JSONDecoder().decode(Anchor.self, from: data)
    }
    private func publish(_ value: Anchor, create: Bool = false) throws {
        #if KMR_FIXTURES
        if synthetic, rejectTestPublication { throw PrivacyFailure.unavailable }
        #endif
        if synthetic { volatileAnchor = value; anchor = value; return }
        let values: [String: Any] = [kSecValueData as String: try JSONEncoder().encode(value),
                                    kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        let result = create ? SecItemAdd(query.merging(values) { _, new in new } as CFDictionary, nil) :
            SecItemUpdate(query as CFDictionary, values as CFDictionary)
        guard result == errSecSuccess, try credentials() == value else { throw PrivacyFailure.unavailable }
        anchor = value
    }
    static func encode(_ state: AppPolicy, key: Data) throws -> Data {
        let box = try AES.GCM.seal(JSONEncoder().encode(state), using: SymmetricKey(data: key))
        guard let combined = box.combined else { throw PrivacyFailure.unavailable }
        return combined
    }
    static func decode(_ data: Data, key: Data) throws -> AppPolicy {
        let plaintext = try AES.GCM.open(AES.GCM.SealedBox(combined: data), using: SymmetricKey(data: key))
        return try JSONDecoder().decode(AppPolicy.self, from: plaintext)
    }
    private func load(_ key: Data) throws -> AppPolicy {
        try Self.secure(directory, directory: true)
        try Self.secure(store, directory: false)
        return try Self.decode(Data(contentsOf: store), key: key)
    }
    func begin() throws -> AppPolicy {
        let defaults = UserDefaults.standard
        let existing = try credentials()
        if var value = existing {
            guard value.replacing != true else { throw PrivacyFailure.incomplete }
            let interrupted = value.running || (!synthetic && defaults.bool(forKey: "kmr.privacy.reviewRequired"))
            value.running = true
            try publish(value)
            var state = try activate(load(value.secret))
            if interrupted || state.generation != value.generation {
                state.protectAfterInterruption()
                try commit(state)
            }
            return state
        }
        guard !FileManager.default.fileExists(atPath: store.path),
              synthetic || !defaults.bool(forKey: "kmr.privacy.initialized") else { throw PrivacyFailure.unavailable }
        var state = AppPolicy()
        state.globalShort = synthetic || (defaults.object(forKey: "countsShortcuts") as? Bool ?? true)
        // Missing control + active legacy collection is not proof that an exclusion never existed.
        if !synthetic && defaults.bool(forKey: "collectActivity") { state.protectAfterInterruption() }
        try initialize(state, replacing: false)
        return state
    }
    // Stored separately so the receipt format remains readable by v1.7.2.
    private struct Favorites: Codable, Equatable {
        let version: Int
        let revision: UUID
        let mask: UInt8
    }
    private var favoritesFile: URL { directory.appendingPathComponent("task-favorites-v1.sealed") }
    private let favoritesContext = Data("KeyMouseRank.task-favorites-v1".utf8)
    private func readFavorites(_ secret: Data) throws -> Favorites {
        try Self.secure(favoritesFile, directory:false)
        let box = try AES.GCM.SealedBox(combined:Data(contentsOf:favoritesFile))
        let bytes = try AES.GCM.open(box, using:SymmetricKey(data:secret), authenticating:favoritesContext)
        let data = try JSONDecoder().decode(Favorites.self,from:bytes)
        guard data.version == 1 else { throw PrivacyFailure.unavailable }
        return data
    }
    func favorites() -> UInt8 {
        guard let item=anchor, item.running else { return 0 }
        return (try? readFavorites(item.secret).mask) ?? 0
    }
    private func replaceFavorites(_ mask: UInt8, secret: Data) throws {
        let data=Favorites(version:1,revision:UUID(),mask:mask)
        let box=try AES.GCM.seal(JSONEncoder().encode(data),using:SymmetricKey(data:secret),authenticating:favoritesContext)
        guard let bytes=box.combined else { throw PrivacyFailure.unavailable }
        try atomic(bytes,to:favoritesFile)
        guard try readFavorites(secret) == data else { throw PrivacyFailure.unavailable }
    }
    func saveFavorites(_ mask: UInt8) throws {
        guard let item=anchor, item.running, try credentials() == item else { throw PrivacyFailure.unavailable }
        try replaceFavorites(mask,secret:item.secret)
    }
    func initialize(_ state: AppPolicy, replacing: Bool, favorites: UInt8 = 0) throws {
        let secret = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0) }
        let previous = try credentials()
        let add = previous == nil
        guard replacing || add else { throw PrivacyFailure.unavailable }
        let item = Anchor(secret: secret, generation: state.generation, running: true)
        if replacing {
            // Establish a durable stop before changing either the database or its key.
            // A failed reset can only be resumed by a new explicit reset.
            var stopped = previous ?? item
            stopped.running = true
            stopped.replacing = true
            try publish(stopped, create: add)
        } else {
            try publish(item, create: true)
        }
        #if KMR_FIXTURES
        if synthetic, rejectTestReplacement { throw PrivacyFailure.unavailable }
        #endif
        try replace(state, key: secret)
        if replacing {
            try replaceFavorites(favorites,secret:secret)
            try publish(item)
        }
        try collect(state)
        if !synthetic { UserDefaults.standard.set(true, forKey: "kmr.privacy.initialized") }
    }
    private func replace(_ state: AppPolicy, key: Data) throws {
        try Self.secure(directory, directory: true)
        try atomic(Self.encode(state, key: key), to: store)
        guard try load(key) == state else { throw PrivacyFailure.unavailable }
    }
    private func atomic(_ bytes: Data, to dest: URL) throws {
        try Self.secure(directory, directory: true)
        let pending = directory.appendingPathComponent("pending.sealed")
        // A previous failed swap contains encrypted data only. Never select it as the live policy.
        if unlink(pending.path) != 0 && errno != ENOENT { throw PrivacyFailure.unavailable }
        let fd = open(pending.path, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW | O_CLOEXEC, 0o600)
        guard fd >= 0 else { throw PrivacyFailure.unavailable }
        defer { close(fd); unlink(pending.path) }
        try bytes.withUnsafeBytes { buffer in
            var offset = 0
            while offset < buffer.count {
                let count = write(fd, buffer.baseAddress!.advanced(by: offset), buffer.count - offset)
                guard count > 0 else { throw PrivacyFailure.unavailable }
                offset += count
            }
        }
        try Self.secure(pending, directory: false)
        guard fcntl(fd, F_FULLFSYNC) == 0, rename(pending.path, dest.path) == 0,
              fsync(writer) == 0 else { throw PrivacyFailure.unavailable }
    }
    func commit(_ state: AppPolicy) throws {
        guard var item = anchor, item.running, try credentials() == item else { throw PrivacyFailure.unavailable }
        try Self.secure(store, directory: false)
        try replace(state, key: item.secret)
        if state.generation != item.generation {
            item.generation = state.generation
            try publish(item)
        }
        try collect(state)
    }
    func check(_ state: AppPolicy, includeHistory: Bool = false) throws {
        guard let item = anchor, item.running, item.generation == state.generation,
              try credentials() == item, try load(item.secret) == state else { throw PrivacyFailure.unavailable }
        if includeHistory {
            for month in (state.archives ?? [:]).keys {
                var view = state
                try expand(&view, from: month, to: month)
            }
        }
    }
    func suspend() { anchor = nil; liveParts = nil }
    func reopen(generation: UUID) throws -> AppPolicy {
        guard let item = try credentials(), item.generation == generation, item.running, item.replacing != true else { throw PrivacyFailure.unavailable }
        let state = try load(item.secret)
        guard state.generation == generation else { throw PrivacyFailure.unavailable }
        anchor = item
        return try activate(state)
    }
    func finish(_ state: AppPolicy) throws {
        try check(state)
        guard var item = anchor else { throw PrivacyFailure.unavailable }
        item.running = false
        try publish(item)
        if !synthetic { UserDefaults.standard.removeObject(forKey: "kmr.privacy.reviewRequired") }
        anchor = nil
    }
}
