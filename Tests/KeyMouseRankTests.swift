import XCTest
@testable import KeyMouseRank

final class KeyMouseRankTests: XCTestCase {
    private func makeTempFileURL(_ name: String = "activity.json") -> URL {
        let dir = FileManager.default.temporaryDirectory.appending(path: "kmr-tests-\(UUID().uuidString)", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appending(path: name)
    }

    func testRankDayUsesBeijingTimeZone() {
        var utcCal = Calendar(identifier: .gregorian)
        utcCal.timeZone = TimeZone(secondsFromGMT: 0)!
        // 2026-12-03 16:30 UTC == 2026-12-04 00:30 Asia/Shanghai
        let date = utcCal.date(from: DateComponents(year: 2026, month: 12, day: 3, hour: 16, minute: 30))!
        XCTAssertEqual(RankDay.key(date), "2026-12-04")
        XCTAssertEqual(RankDay.label("2026-12-04"), "12月4日")
    }

    func testDailyActivityLegacyDecodingCompatibility() throws {
        let legacyJSON = """
        {
          "presses": 420,
          "distance": 1234.5,
          "keys": {"A": 120, "退格": 80}
        }
        """.data(using: .utf8)!

        let decoded = try JSONDecoder().decode(DailyActivity.self, from: legacyJSON)
        XCTAssertEqual(decoded.presses, 420)
        XCTAssertEqual(decoded.distance, 1234.5)
        XCTAssertTrue(decoded.shortcuts.isEmpty)
        XCTAssertNil(decoded.mouseClicks)
        XCTAssertNil(decoded.rhythm)
        XCTAssertEqual(decoded.favoriteKeys, ["A"])
    }

    func testFunMetricsZeroAndContrastCalculations() {
        let empty = DailyActivity()
        let emptyFun = FunMetrics(activity: empty, estimatedMetersPerPoint: CursorDistance.referenceMetersPerPoint)
        XCTAssertNil(emptyFun.backspaceRate)
        XCTAssertNil(emptyFun.copyPasteRatio)
        XCTAssertNil(emptyFun.clickRatioSummary)
        XCTAssertNil(emptyFun.darkHorseKey)
        XCTAssertNil(emptyFun.peakBurst)

        var active = DailyActivity()
        active.presses = 200
        active.keys = ["退格": 30, "空格": 40, "E": 50]
        active.mouseClicks = MouseClicks(left: 40, right: 15)
        active.shortcuts = [
            ShortcutCatalog.copyID: 12,
            ShortcutCatalog.pasteID: 6
        ]
        let fun = FunMetrics(activity: active, estimatedMetersPerPoint: CursorDistance.referenceMetersPerPoint)
        XCTAssertEqual(fun.backspaceRate ?? 0, 0.15, accuracy: 0.001)
        XCTAssertEqual(fun.darkHorseKey?.name, "E")
        XCTAssertEqual(fun.copyPasteRatio ?? 0, 2.0, accuracy: 0.001)
        XCTAssertEqual(fun.clickRatioSummary, "左右键比 2.7 : 1")

        var leftOnly = DailyActivity()
        leftOnly.mouseClicks = MouseClicks(left: 60, right: 0)
        let leftOnlyFun = FunMetrics(activity: leftOnly, estimatedMetersPerPoint: CursorDistance.referenceMetersPerPoint)
        XCTAssertTrue(leftOnlyFun.clickRatioSummary?.contains("左键劳模") == true)
    }

    func testWorkdayStreakExemptsWeekends() {
        // 2026-12-04 (Fri), 2026-12-05 (Sat), 2026-12-06 (Sun), 2026-12-07 (Mon)
        var day = DailyActivity()
        day.presses = 600
        let days: [String: DailyActivity] = [
            "2026-12-04": day,
            "2026-12-07": day
        ]
        let streak = WorkdayStreakStats.compute(
            days: days,
            today: "2026-12-07",
            estimatedMetersPerPoint: CursorDistance.referenceMetersPerPoint
        )
        XCTAssertEqual(streak.currentStreak, 2)
        XCTAssertEqual(streak.longestStreak, 2)
        XCTAssertEqual(streak.weekendBonusDays, 0)
    }

    func testGroupInvitationValidation() {
        // Valid custom HTTPS with explicit port
        let custom = URL(string: "keymouserank://join?server=https%3A%2F%2Frank.example.com%3A8443&invite=ABCD2345")!
        let parsedCustom = GroupInvitation.parse(custom)
        XCTAssertNotNil(parsedCustom)
        XCTAssertEqual(parsedCustom?.code, "ABCD2345")
        XCTAssertEqual(parsedCustom?.endpoint?.port, 8443)
        XCTAssertEqual(parsedCustom?.landingLink?.absoluteString, "https://rank.example.com:8443/join/ABCD2345")

        // Valid short official link without server param
        let short = URL(string: "keymouserank://join?invite=EFGH3456")!
        XCTAssertEqual(GroupInvitation.parse(short)?.code, "EFGH3456")

        // Reject plain HTTP on non-loopback host
        let insecure = URL(string: "keymouserank://join?server=http%3A%2F%2F192.168.1.10%3A8765&invite=ABCD2345")!
        XCTAssertNil(GroupInvitation.parse(insecure))

        // Allow loopback HTTP for local debug
        let local = URL(string: "keymouserank://join?server=http%3A%2F%2F127.0.0.1%3A8765&invite=ABCD2345")!
        XCTAssertEqual(GroupInvitation.parse(local)?.landingLink?.scheme, "keymouserank")
    }

    @MainActor
    func testBackupExportImportMergeReplaceAndValidation() throws {
        let fileURL = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at: fileURL.deletingLastPathComponent()) }

        let store = ActivityStore(fileURL: fileURL)
        var day1 = DailyActivity()
        day1.presses = 800
        day1.distance = 2000
        day1.mouseClicks = MouseClicks(left: 50, right: 10)
        day1.keys = ["A": 200]

        let backup = LocalHistoryBackup(
            version: 1,
            exportedAt: "2026-12-03T10:00:00Z",
            days: ["2026-12-01": day1],
            unlockedShortcuts: [ShortcutCatalog.copyID: "2026-12-01"]
        )
        let data = try JSONEncoder().encode(backup)
        let importedCount = try store.importBackupJSON(data, mode: .replace)
        XCTAssertEqual(importedCount, 1)
        XCTAssertEqual(store.days["2026-12-01"]?.presses, 800)

        // Merge keeps higher press count
        var day1Lower = day1
        day1Lower.presses = 300
        var day2 = DailyActivity()
        day2.presses = 1200
        let secondBackup = LocalHistoryBackup(
            version: 1,
            exportedAt: "2026-12-03T11:00:00Z",
            days: ["2026-12-01": day1Lower, "2026-12-02": day2],
            unlockedShortcuts: [ShortcutCatalog.copyID: "2026-11-30"]
        )
        try store.importBackupJSON(try JSONEncoder().encode(secondBackup), mode: .merge)
        XCTAssertEqual(store.days["2026-12-01"]?.presses, 800)
        XCTAssertEqual(store.days["2026-12-02"]?.presses, 1200)
        XCTAssertEqual(store.unlockedShortcuts[ShortcutCatalog.copyID], "2026-11-30")

        // CSV format check
        let csv = store.exportSummaryCSV()
        XCTAssertTrue(csv.contains("date,presses,cursor_meters,left_clicks,right_clicks,active_minutes,shortcuts"))
        XCTAssertTrue(csv.contains("2026-12-01,800,"))

        // Invalid backup must throw without mutating existing state
        let invalidBackup = LocalHistoryBackup(
            version: 1,
            exportedAt: "2026-12-03T12:00:00Z",
            days: ["2026-02-30": day1],
            unlockedShortcuts: nil
        )
        XCTAssertThrowsError(try store.importBackupJSON(try JSONEncoder().encode(invalidBackup), mode: .replace))
        XCTAssertEqual(store.days["2026-12-01"]?.presses, 800)
    }

    @MainActor
    func testMultiGroupLegacyMigrationAndIsolation() throws {
        let fileURL = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at: fileURL.deletingLastPathComponent()) }

        let todayKey = RankDay.key()
        let legacyJSON = """
        {
          "days": {},
          "shared": {
            "\(todayKey)": { "day": "\(todayKey)", "presses": 150, "distance": 500.0 }
          },
          "challenge": {
            "\(todayKey)": {
              "keys": { "E": 90 },
              "meters": 220.0,
              "clicks": { "left": 12, "right": 3 }
            }
          }
        }
        """.data(using: .utf8)!
        try legacyJSON.write(to: fileURL)

        let store = ActivityStore(fileURL: fileURL)
        store.migrateLegacyGroupData(to: "group-a")

        XCTAssertEqual(store.scores(for: "group-a").first?.presses, 150)
        XCTAssertTrue(store.scores(for: "group-b").isEmpty)
        XCTAssertEqual(store.todayChallengeMeters(for: "group-a"), 220.0, accuracy: 0.01)
        XCTAssertEqual(store.todayChallengeMeters(for: "group-b"), 0.0, accuracy: 0.01)

        store.clearSharedScores(for: "group-a")
        XCTAssertTrue(store.scores(for: "group-a").isEmpty)
        XCTAssertTrue(store.challengeScores(for: "group-a").isEmpty)
    }

    func testFullSizeKeyboardNumpadCoversAllNumpadKeys() {
        let allNumpadKeys = Set(KeyboardHeatmapView.numpadRows.flatMap { $0 }.map(\.keyName))
        let expected: Set<String> = [
            "Clear", "小键盘 =", "小键盘 /", "小键盘 *",
            "小键盘 7", "小键盘 8", "小键盘 9", "小键盘 -",
            "小键盘 4", "小键盘 5", "小键盘 6", "小键盘 +",
            "小键盘 1", "小键盘 2", "小键盘 3", "小键盘回车",
            "小键盘 0", "小键盘 ."
        ]
        XCTAssertEqual(allNumpadKeys, expected)
    }
}
