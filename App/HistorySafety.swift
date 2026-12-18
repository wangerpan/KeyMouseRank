import Foundation

struct RestoreSummary: Equatable {
    var added = 0, replaced = 0, conflicts = 0, skipped = 0
}

enum HistorySafety {
    static func validDay(_ day: String) -> Bool {
        day.utf8.count == 10 && RankDay.date(day).map { RankDay.key($0) == day } == true
    }

    static func validate(_ days: [String: DailyActivity], year: Int? = nil) throws {
        for (day, r) in days {
            guard validDay(day), year == nil || Int(day.prefix(4)) == year else { throw BackupError.invalidDayKey(day) }
            let distances = [
                r.distance, r.observedSeconds, r.scroll?.verticalPoints, r.scroll?.horizontalPoints,
                r.scroll?.continuousPoints, r.screenDistance?.points, r.screenDistance?.meters,
            ].compactMap { $0 }
            guard distances.allSatisfy({ $0.isFinite && $0 >= 0 && $0 < Double(Int.max) }),
                r.presses >= 0, (r.shortcutKeysObserved ?? 0) >= 0, (r.scroll?.notches ?? 0) >= 0,
                validClicks(r.mouseClicks), r.keys.values.allSatisfy({ $0 >= 0 }),
                r.shortcuts.values.allSatisfy({ $0 >= 0 }),
                (r.rhythm ?? [:]).allSatisfy({ slot, bucket in
                    (0..<96).contains(slot) && bucket.presses >= 0 && bucket.meters.isFinite && bucket.meters >= 0
                        && (0...15).contains(bucket.activeMinutes) && validClicks(bucket.mouseClicks)
                })
            else { throw BackupError.invalidValues(day) }
        }
    }

    private static func validClicks(_ clicks: MouseClicks?) -> Bool {
        guard let clicks else { return true }
        return clicks.left >= 0 && clicks.right >= 0 && clicks.middleCount >= 0
    }

    // A larger keyboard count alone does not establish that a snapshot includes every counter.
    static func contains(_ candidate: DailyActivity, _ older: DailyActivity) -> Bool {
        if candidate == older { return true }
        func covers(_ a: Any, _ b: Any) -> Bool {
            if let x = a as? NSNumber, let y = b as? NSNumber { return x.compare(y) != .orderedAscending }
            guard let x = a as? [String: Any], let y = b as? [String: Any] else { return false }
            return y.allSatisfy { key, value in x[key].map { covers($0, value) } ?? false }
        }
        guard let a = try? JSONSerialization.jsonObject(with: JSONEncoder().encode(candidate)),
            let b = try? JSONSerialization.jsonObject(with: JSONEncoder().encode(older))
        else { return false }
        return covers(a, b)
    }

    static func timestamp(_ text: String) -> Date? {
        let parser = ISO8601DateFormatter()
        if let date = parser.date(from: text) { return date }
        parser.formatOptions.insert(.withFractionalSeconds)
        return parser.date(from: text)
    }

    static func write(_ bytes: Data, to url: URL, createDirectory: Bool = true, verify: (Data) throws -> Void = { _ in })
        throws
    {
        let fm = FileManager.default
        if createDirectory {
            try fm.createDirectory(
                at: url.deletingLastPathComponent(), withIntermediateDirectories: true,
                attributes: [.posixPermissions: 0o700])
        }
        let tmp = url.deletingLastPathComponent().appendingPathComponent(".\(UUID().uuidString).tmp")
        guard fm.createFile(atPath: tmp.path, contents: nil, attributes: [.posixPermissions: 0o600])
        else { throw CocoaError(.fileWriteUnknown) }
        defer { try? fm.removeItem(at: tmp) }
        let handle = try FileHandle(forWritingTo: tmp)
        defer { try? handle.close() }
        try handle.write(contentsOf: bytes)
        try handle.synchronize()
        let read = try Data(contentsOf: tmp)
        guard read == bytes else { throw CocoaError(.fileWriteUnknown) }
        try verify(read)
        guard rename(tmp.path, url.path) == 0 else { throw CocoaError(.fileWriteUnknown) }
    }

    static func archive(_ entries: [String: DailyActivity], year: Int, at url: URL) throws -> [String: DailyActivity] {
        let decoder = JSONDecoder()
        var merged: [String: DailyActivity] = [:]
        var old: Data?
        do {
            let raw = try Data(contentsOf: url)
            merged = try decoder.decode([String: DailyActivity].self, from: raw)
            try validate(merged, year: year)
            old = raw
        } catch let e as CocoaError where e.code == .fileReadNoSuchFile {}
        var changed = false
        for (day, value) in entries {
            if let previous = merged[day] {
                if contains(previous, value) { continue }
                guard contains(value, previous) else { throw BackupError.invalidValues(day) }
            }
            merged[day] = value
            changed = true
        }
        try validate(merged, year: year)
        if changed {
            if let old { try write(old, to: url.appendingPathExtension("previous")) }
            try write(JSONEncoder().encode(merged), to: url) { raw in
                guard try decoder.decode([String: DailyActivity].self, from: raw) == merged
                else { throw BackupError.invalidFormat }
            }
        }
        guard try decoder.decode([String: DailyActivity].self, from: Data(contentsOf: url)) == merged
        else { throw BackupError.invalidFormat }
        return merged
    }
}
