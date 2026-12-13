import Foundation

struct WidgetDayBar: Codable, Equatable, Identifiable {
    let day: String
    let presses: Int

    var id: String { day }
}

struct WidgetSnapshot: Codable, Equatable {
    static let appGroupID = "group.com.opc.keymouserank"
    static let fileName = "widget_snapshot.json"

    let day: String
    let presses: Int
    let cursorMeters: Double
    let scrollMeters: Double
    let streakDays: Int
    let recentDays: [WidgetDayBar]
    let status: String
    let updatedAt: Date
    var dailyPressGoal: Int?
    var handCarePressCap: Int?
    var language: String?
}

enum WidgetSnapshotStore {
    static func snapshotURL() -> URL {
        if let groupURL = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: WidgetSnapshot.appGroupID) {
            return groupURL.appending(path: WidgetSnapshot.fileName)
        }
        return URL.applicationSupportDirectory
            .appending(path: "KeyMouseRank", directoryHint: .isDirectory)
            .appending(path: WidgetSnapshot.fileName)
    }

    static func write(_ snapshot: WidgetSnapshot, to url: URL? = nil) throws {
        let target = url ?? snapshotURL()
        try FileManager.default.createDirectory(
            at: target.deletingLastPathComponent(),
            withIntermediateDirectories: true,
            attributes: [.posixPermissions: 0o700]
        )
        let data = try JSONEncoder().encode(snapshot)
        try data.write(to: target, options: .atomic)
        try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: target.path)
    }

    static func read(from url: URL? = nil) -> WidgetSnapshot? {
        let target = url ?? snapshotURL()
        guard let data = try? Data(contentsOf: target) else { return nil }
        return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
    }
}
