import SwiftUI
import WebKit
import AppKit
import XCTest
@testable import KeyMouseRank

final class KeyMouseRankTests: XCTestCase {
    private func makeTempFileURL(_ name: String = "activity.json") -> URL {
        let dir = FileManager.default.temporaryDirectory.appending(path: "kmr-tests-\(UUID().uuidString)", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appending(path: name)
    }

    func testInsightCasesSharedWithWindows() throws {
        struct Fixture: Decodable {
            let days, presses, night: Int
            let meters: Double
            let kind, label: String
            let k, p: Int?
        }
        let file = try XCTUnwrap(Bundle(for: KeyMouseRankTests.self).url(forResource: "insight_cases", withExtension: "json"))
        for c in try JSONDecoder().decode([Fixture].self, from: Data(contentsOf: file)) {
            var r = DailyActivity()
            r.presses = c.presses
            r.distance = c.meters
            r.observedSeconds = 1800
            r.rhythm = [84: RhythmBucket(presses: c.night), 20: RhythmBucket(presses: c.presses - c.night)]
            let dates = InsightPeriod.recent(c.days, today: "2026-12-14")
            let values = Dictionary(uniqueKeysWithValues: dates.map { ($0, InsightDay([r], factor: 1)) })
            let profile = HabitProfile(InsightPeriod(dates: dates, values: values), shortcutsEnabled: false)
            XCTAssertEqual(profile.title.rawValue, c.kind, c.label)
            XCTAssertEqual(Array(profile.axes.prefix(3)), [c.k, c.p, nil])
            XCTAssertEqual(profile.samples[0], dates)
        }
    }

    func testLegacyCoverageAndPlanWeek() throws {
        var a = DailyActivity()
        a.presses = 4000
        a.rhythm = [0: RhythmBucket(activeMinutes: 15), 1: RhythmBucket(activeMinutes: 14)]
        var b = a
        b.presses = 6000
        b.rhythm?[1]?.activeMinutes = 15
        XCTAssertEqual(InsightDay([a, a], factor: 1).coverage, .short)
        let combined = InsightDay([a, b], factor: 1)
        XCTAssertEqual(combined.coverage, .estimated)
        XCTAssertEqual(combined.metrics[.active], 30)
        XCTAssertEqual(combined.metrics[.presses], 10000)
        b.observedSeconds = 1799
        XCTAssertFalse(InsightDay([b], factor: 1).comparable)
        a.rhythm = nil
        a.shortcuts = ["copy": 12]
        XCTAssertEqual(InsightDay([a], factor: 1).coverage, .missing)
        let dates = RhythmDay.week(containing: try XCTUnwrap(RankDay.date("2026-12-13")))
        XCTAssertEqual(dates.first, "2026-12-07")
        let progress = PracticeBook.progress("copy", days: ["2026-12-13": a, "2026-12-14": a], week: dates)
        XCTAssertEqual(progress.0, 1)
        XCTAssertEqual(progress.1, 12)
        XCTAssertEqual(InsightPeriod.range("2024-01-01", "2024-12-31", today: "2025-01-01")?.count, 366)
        XCTAssertNil(InsightPeriod.range("2024-01-01", "2025-01-01", today: "2025-01-02"))
        XCTAssertNil(InsightPeriod.range("2024-02-30", "2024-03-01", today: "2025-01-01"))
        a.presses = 999990
        b.presses = 10
        let events = PersonalRecord.build([
            "2024-12-31": InsightDay([a], factor: 1), "2025-01-01": InsightDay([b], factor: 1),
        ])
        XCTAssertEqual(events.filter { $0.amount == 1e6 }.map(\.day), ["2025-01-01"])
    }

    @MainActor
    func testArchiveConflictAndRecoveryPreview() throws {
        let file = makeTempFileURL()
        let dir = file.deletingLastPathComponent()
        defer { try? FileManager.default.removeItem(at: dir) }
        let archive = dir.appendingPathComponent("archive-2024.json")
        let day = "2024-12-31"
        let seed = Data(#"{"days":{"2024-12-31":{"presses":42,"distance":3,"keys":{}}}}"#.utf8)
        let older = Data(#"{"2024-12-31":{"presses":41,"distance":4,"keys":{}}}"#.utf8)
        try seed.write(to: file)
        try older.write(to: archive)
        let store = ActivityStore(fileURL: file)
        store.save(synchronous: true)
        XCTAssertNotNil(store.archiveWarning)
        XCTAssertEqual(try Data(contentsOf: archive), older)
        XCTAssertEqual(try store.checkHistory(), 1)
        XCTAssertEqual(store.localPersonalDays()[day]?.presses, 42)
        try Data("bad archive".utf8).write(to: archive)
        store.retryArchive()
        XCTAssertThrowsError(try store.checkHistory())
        XCTAssertEqual(try String(contentsOf: archive, encoding: .utf8), "bad archive")
        try FileManager.default.removeItem(at: archive)
        try FileManager.default.createDirectory(at: archive, withIntermediateDirectories: false)
        store.retryArchive()
        XCTAssertNotNil(store.archiveWarning)
        XCTAssertEqual(store.localPersonalDays()[day]?.presses, 42)
        try FileManager.default.removeItem(at: archive)
        store.retryArchive()
        XCTAssertNil(store.archiveWarning)
        XCTAssertEqual(try store.checkHistory(), 0)
        let backup = LocalHistoryBackup(version: 1, exportedAt: "2026-01-01T00:00:00Z", days: [:])
        XCTAssertNil(store.inspectBackup(Data("bad".utf8)))
        XCTAssertFalse(store.hasRollback)
        try store.importBackupJSON(JSONEncoder().encode(backup), mode: .replace)
        XCTAssertNil(store.localPersonalDays()[day])
        XCTAssertEqual(try store.inspectBackup(store.rollbackData())?.days[day]?.presses, 42)
    }

    func testRankDayUsesBeijingTimeZone() {
        var utcCal = Calendar(identifier: .gregorian)
        utcCal.timeZone = TimeZone(secondsFromGMT: 0)!
        // 2026-12-03 16:30 UTC == 2026-12-04 00:30 Asia/Shanghai
        let date = utcCal.date(from: DateComponents(year: 2026, month: 12, day: 3, hour: 16, minute: 30))!
        XCTAssertEqual(RankDay.key(date), "2026-12-04")
        let prevLang = UserDefaults.standard.string(forKey: L10n.defaultsKey)
        defer {
            if let prevLang {
                UserDefaults.standard.set(prevLang, forKey: L10n.defaultsKey)
            } else {
                UserDefaults.standard.removeObject(forKey: L10n.defaultsKey)
            }
        }
        UserDefaults.standard.set(AppLanguage.zhHans.rawValue, forKey: L10n.defaultsKey)
        XCTAssertEqual(RankDay.label("2026-12-04"), "12月4日")
        UserDefaults.standard.set(AppLanguage.en.rawValue, forKey: L10n.defaultsKey)
        XCTAssertEqual(RankDay.label("2026-12-04"), "12/4")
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

    func testMouseScrollAndMiddleClickNormalizationAndInertiaFilter() throws {
        // Momentum phase != 0 must be filtered out
        XCTAssertNil(MouseScroll.sample(isContinuous: 1, momentumPhase: 2, deltaAxis1: 5, deltaAxis2: 0,
                                        pointDeltaAxis1: 42.0, pointDeltaAxis2: 0))

        // Discrete wheel: 2 notches vertical -> 108 pt
        let discrete = MouseScroll.sample(isContinuous: 0, momentumPhase: 0, deltaAxis1: -2, deltaAxis2: 0,
                                          pointDeltaAxis1: 0, pointDeltaAxis2: 0)
        XCTAssertEqual(discrete?.vertical ?? 0, 108.0, accuracy: 0.001)
        XCTAssertEqual(discrete?.horizontal ?? 0, 0.0, accuracy: 0.001)
        XCTAssertEqual(discrete?.notches, 2)

        // Continuous trackpad: absolute point delta
        let continuous = MouseScroll.sample(isContinuous: 1, momentumPhase: 0, deltaAxis1: 0, deltaAxis2: 0,
                                            pointDeltaAxis1: -36.5, pointDeltaAxis2: 12.0)
        XCTAssertEqual(continuous?.vertical ?? 0, 36.5, accuracy: 0.001)
        XCTAssertEqual(continuous?.horizontal ?? 0, 12.0, accuracy: 0.001)
        XCTAssertEqual(continuous?.notches, 0)

        var activity = DailyActivity()
        activity.presses = 400
        activity.mouseClicks = MouseClicks(left: 30, right: 5, middle: 9)
        activity.scroll = MouseScroll(verticalPoints: 8_640, horizontalPoints: 0, notches: 160)
        let fun = FunMetrics(activity: activity, estimatedMetersPerPoint: CursorDistance.referenceMetersPerPoint)
        XCTAssertEqual(fun.middleClicks, 9)
        XCTAssertGreaterThan(fun.scrollMeters, 3.0)
        XCTAssertNotNil(fun.scrollHeightText)
        XCTAssertNotNil(fun.inputBalanceLabel)
    }

    @MainActor
    func testMultiDeviceBackupV2AdditiveMergeRollbackAndSocialIsolation() throws {
        let fileURL = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at: fileURL.deletingLastPathComponent()) }

        let todayKey = RankDay.key()
        let initialJSON = """
        {
          "days": {
            "\(todayKey)": {
              "presses": 120,
              "distance": 400.0,
              "keys": { "A": 80 },
              "mouseClicks": { "left": 20, "right": 4 }
            }
          },
          "shared": {},
          "groupShared": {
            "group-a": {
              "\(todayKey)": { "day": "\(todayKey)", "presses": 120, "distance": 400.0 }
            }
          }
        }
        """.data(using: .utf8)!
        try initialJSON.write(to: fileURL)

        let store = ActivityStore(fileURL: fileURL)
        // Export v2 backup from local Mac
        let exported = try store.exportBackupJSON()
        let decodedExport = try JSONDecoder().decode(LocalHistoryBackup.self, from: exported)
        XCTAssertEqual(decodedExport.version, 2)
        XCTAssertEqual(decodedExport.platform, "macos")
        XCTAssertEqual(decodedExport.deviceId, store.deviceID)

        // Import Windows external backup via .externalDevice
        var winDay = DailyActivity()
        winDay.presses = 500
        winDay.distance = 900.0
        winDay.keys = ["A": 120, "空格": 90]
        winDay.mouseClicks = MouseClicks(left: 50, right: 10, middle: 4)
        winDay.scroll = MouseScroll(verticalPoints: 2_700, horizontalPoints: 0, notches: 50)
        winDay.rhythm = [36: RhythmBucket(presses: 500, meters: 8.0, activeMinutes: 10, mouseClicks: nil)]

        let winBackup = LocalHistoryBackup(
            version: 2,
            exportedAt: "2026-12-05T10:00:00Z",
            deviceId: "win-device-1",
            deviceLabel: "公司 Windows",
            platform: "windows",
            days: [todayKey: winDay],
            unlockedShortcuts: nil
        )
        try store.importBackupJSON(try JSONEncoder().encode(winBackup), mode: .externalDevice)

        XCTAssertEqual(store.externalDevices.count, 1)
        XCTAssertEqual(store.days[todayKey]?.presses, 620)
        XCTAssertEqual(store.days[todayKey]?.keys["A"], 200)
        XCTAssertEqual(store.days[todayKey]?.mouseClicks?.middleCount, 4)
        XCTAssertEqual(store.days[todayKey]?.scroll?.notches, 50)
        // Re-export must NOT include external device totals
        let reExported = try JSONDecoder().decode(LocalHistoryBackup.self, from: try store.exportBackupJSON())
        XCTAssertEqual(reExported.days[todayKey]?.presses, 120)
        // Friends shared scores must NEVER include external device totals
        XCTAssertEqual(store.scores(for: "group-a").first?.presses, 120)

        // Lossless removal reverts to local-only totals
        XCTAssertTrue(store.removeExternalDevice(id: "win-device-1"))
        XCTAssertTrue(store.externalDevices.isEmpty)
        XCTAssertEqual(store.days[todayKey]?.presses, 120)
    }

    func testAnnualReportMetricsAggregationAcrossYears() {
        var d2025 = DailyActivity()
        d2025.presses = 999
        var jan = DailyActivity()
        jan.presses = 1000
        jan.keys = ["E": 300]
        var dec = DailyActivity()
        dec.presses = 2500
        dec.keys = ["E": 400, "A": 500]
        dec.scroll = MouseScroll(verticalPoints: 720, horizontalPoints: 0, notches: 10)

        let metrics = AnnualReportMetrics.compute(
            year: 2026,
            days: ["2025-12-31": d2025, "2026-01-15": jan, "2026-12-05": dec, "2026-12-20": dec],
            today: "2026-12-05",
            unlockedShortcuts: ["old": "2025-11-01", "copy": "2026-03-02"],
            estimatedMetersPerPoint: CursorDistance.referenceMetersPerPoint
        )
        XCTAssertEqual(metrics.activeDays, 2)
        XCTAssertEqual(metrics.presses, 3500)
        XCTAssertEqual(metrics.unlockedCount, 1)
        XCTAssertEqual(metrics.monthlyPresses[0], 1000)
        XCTAssertEqual(metrics.monthlyPresses[11], 2500)
        XCTAssertEqual(metrics.topKeys.first?.name, "E")
    }

    func testWidgetSnapshotStoreRoundTripAndPermissions() throws {
        let snapURL = makeTempFileURL("widget_snapshot.json")
        defer { try? FileManager.default.removeItem(at: snapURL.deletingLastPathComponent()) }

        let snapshot = WidgetSnapshot(
            day: "2026-12-05",
            presses: 1234,
            cursorMeters: 25.5,
            scrollMeters: 12.0,
            streakDays: 4,
            recentDays: [WidgetDayBar(day: "2026-12-05", presses: 1234)],
            status: "统计中",
            updatedAt: Date(timeIntervalSince1970: 1_764_900_000)
        )
        try WidgetSnapshotStore.write(snapshot, to: snapURL)
        let loaded = WidgetSnapshotStore.read(from: snapURL)
        XCTAssertEqual(loaded, snapshot)
        let attrs = try FileManager.default.attributesOfItem(atPath: snapURL.path)
        XCTAssertEqual(attrs[.posixPermissions] as? Int, 0o600)
    }

    func testFriendRowV12PlatformAndKudosDecoding() throws {
        let json = """
        [
          {
            "id": "m1",
            "nickname": "Win队友",
            "presses": 2000,
            "distance": 4500.0,
            "platform": "windows",
            "kudosToday": 3,
            "kudosWeek": 9,
            "likedByMe": true
          },
          {
            "id": "m2",
            "nickname": "老版本队友"
          }
        ]
        """.data(using: .utf8)!
        let rows = try JSONDecoder().decode([FriendRow].self, from: json)
        XCTAssertEqual(rows.count, 2)
        XCTAssertEqual(rows[0].platform, "windows")
        XCTAssertEqual(rows[0].kudosToday, 3)
        XCTAssertEqual(rows[0].likedByMe, true)
        XCTAssertNil(rows[1].platform)
        XCTAssertNil(rows[1].likedByMe)
    }

    func testLocalizationCanonicalKeyDisplayAndLayoutModes() {
        XCTAssertEqual(LocalizedKeyName.display("回车", language: .en), "Return")
        XCTAssertEqual(LocalizedKeyName.display("空格", language: .en), "Space")
        XCTAssertEqual(LocalizedKeyName.display("退格", language: .en), "Backspace")
        XCTAssertEqual(LocalizedKeyName.display("小键盘 0", language: .en), "Num 0")
        XCTAssertEqual(LocalizedKeyName.display("回车", language: .zh), "回车")
        XCTAssertEqual(KeyboardHeatmapView.LayoutMode.allCases.count, 5)
    }

    @MainActor
    func testColdHotAnnualArchiveSplitAndBackupExport() throws {
        let fileURL = makeTempFileURL()
        let baseDir = fileURL.deletingLastPathComponent()
        defer { try? FileManager.default.removeItem(at: baseDir) }

        let todayKey = RankDay.key()
        let pastDayKey = "2024-06-15"
        let seed = """
        {
          "days": {
            "\(pastDayKey)": { "presses": 450, "distance": 1200.0, "keys": { "A": 100 } },
            "\(todayKey)": { "presses": 120, "distance": 300.0, "keys": { "E": 40 } }
          }
        }
        """.data(using: .utf8)!
        try seed.write(to: fileURL)

        let store = ActivityStore(fileURL: fileURL)
        store.save(synchronous: true)

        // Past year should be archived to archive-2024.json with 0600 permissions
        let archiveURL = baseDir.appending(path: "archive-2024.json")
        XCTAssertTrue(FileManager.default.fileExists(atPath: archiveURL.path))
        let attrs = try FileManager.default.attributesOfItem(atPath: archiveURL.path)
        XCTAssertEqual(attrs[.posixPermissions] as? Int, 0o600)

        // Hot activity.json should no longer retain 2024 day
        let hotJSON = try JSONSerialization.jsonObject(with: Data(contentsOf: fileURL)) as? [String: Any]
        let hotDays = hotJSON?["days"] as? [String: Any]
        XCTAssertNil(hotDays?[pastDayKey])
        XCTAssertNotNil(hotDays?[todayKey])

        // Combined days & Backup v2 export transparently include archived year
        XCTAssertEqual(store.days[pastDayKey]?.presses, 450)
        XCTAssertEqual(store.archivedYearsCount, 1)
        let backup = try JSONDecoder().decode(LocalHistoryBackup.self, from: try store.exportBackupJSON())
        XCTAssertEqual(backup.days[pastDayKey]?.presses, 450)
        XCTAssertEqual(backup.days[todayKey]?.presses, 120)
    }

    @MainActor
    func testSyncFolderPerDeviceWritePeerMergeAndSocialIsolation() throws {
        let fileURL = makeTempFileURL()
        let syncDir = fileURL.deletingLastPathComponent().appending(path: "sync_folder", directoryHint: .isDirectory)
        defer { try? FileManager.default.removeItem(at: fileURL.deletingLastPathComponent()) }
        try FileManager.default.createDirectory(at: syncDir, withIntermediateDirectories: true)

        let todayKey = RankDay.key()
        let seed = """
        {
          "days": {
            "\(todayKey)": { "presses": 200, "distance": 500.0, "keys": { "A": 50 } }
          },
          "groupShared": {
            "group-1": {
              "\(todayKey)": { "day": "\(todayKey)", "presses": 200, "distance": 500.0 }
            }
          }
        }
        """.data(using: .utf8)!
        try seed.write(to: fileURL)

        let store = ActivityStore(fileURL: fileURL)
        // Drop a peer device file into syncDir
        var winDay = DailyActivity()
        winDay.presses = 350
        winDay.distance = 800.0
        let peerBackup = LocalHistoryBackup(
            version: 2,
            exportedAt: "2026-12-12T10:00:00Z",
            deviceId: "win-peer-1",
            deviceLabel: "Office Windows",
            platform: "windows",
            days: [todayKey: winDay],
            unlockedShortcuts: nil
        )
        try JSONEncoder().encode(peerBackup).write(to: syncDir.appending(path: "device-win-peer-1.json"))

        store.configureSyncFolder(url: syncDir, saveBookmark: false)
        defer { store.clearSyncFolder() }

        let ownSyncFile = syncDir.appending(path: "device-\(store.deviceID).json")
        XCTAssertTrue(FileManager.default.fileExists(atPath: ownSyncFile.path))
        XCTAssertEqual(store.externalDevices.count, 1)
        XCTAssertEqual(store.days[todayKey]?.presses, 550)

        // Friends shared score and local backup export remain strictly isolated
        XCTAssertEqual(store.scores(for: "group-1").first?.presses, 200)
        let exported = try JSONDecoder().decode(LocalHistoryBackup.self, from: try store.exportBackupJSON())
        XCTAssertNotNil(HistorySafety.timestamp(exported.exportedAt))
        XCTAssertEqual(exported.days[todayKey]?.presses, 200)

        var next = peerBackup
        let duplicate = syncDir.appendingPathComponent("device-renamed.json")
        next.days[todayKey]?.presses = 600
        try JSONEncoder().encode(next).write(to: duplicate)
        store.syncFolderNow()
        XCTAssertNotNil(store.syncFolderNotice)
        XCTAssertEqual(store.days[todayKey]?.presses, 550)
        next.exportedAt = "2026-12-12T11:00:00Z"
        try JSONEncoder().encode(next).write(to: duplicate)
        store.syncFolderNow()
        XCTAssertEqual(store.externalDevices.count, 1)
        XCTAssertEqual(store.days[todayKey]?.presses, 800)
        try Data("corrupt".utf8).write(to: duplicate)
        store.syncFolderNow()
        XCTAssertEqual(store.days[todayKey]?.presses, 800)
        XCTAssertThrowsError(try store.importBackupJSON(JSONEncoder().encode(peerBackup), mode: .externalDevice))
        let success = store.lastSyncAt
        try FileManager.default.moveItem(at: syncDir, to: syncDir.appendingPathExtension("unavailable"))
        store.syncFolderNow()
        XCTAssertFalse(FileManager.default.fileExists(atPath: syncDir.path))
        XCTAssertEqual(store.lastSyncAt, success)
        XCTAssertNotNil(store.syncFolderNotice)
        XCTAssertEqual(store.scores(for: "group-1").first?.presses, 200)
    }

    @MainActor
    func testGrowthImagesAndOptionalFields() throws {
        let templates: [GrowthIllustration] = [.profile, .wear, .record, .year, .devices(0.4)]
        for art in templates {
            let card = GrowthCard(
                title: "Example", summary: "Summary", illustration: art,
                scores: [82, 60, nil, 100, 45], details: [("Date", "2026-12-13"), ("Count", "41000")])
            XCTAssertTrue(card.selected([]).isEmpty)
            XCTAssertEqual(card.selected([0]), ["2026-12-13"])
            XCTAssertEqual(card.selected([1]), ["41000"])
            let hidden = try XCTUnwrap(CardImage.png(card.poster([], theme: .ocean)))
            let withFields = try XCTUnwrap(CardImage.png(card.poster([0, 1], theme: .ocean)))
            XCTAssertNotEqual(hidden, withFields)
            for data in [hidden, withFields] {
                let bitmap = try XCTUnwrap(NSBitmapImageRep(data: data))
                XCTAssertEqual(bitmap.pixelsWide, 1080)
                XCTAssertEqual(bitmap.pixelsHigh, 1440)
            }
        }
    }

    func testMergedMeasurementsUseIndividualDistances() {
        var local = DailyActivity(), peer = DailyActivity()
        local.distance = 100
        local.screenDistance = CursorDistance(points: 90, meters: 2)
        local.rhythm = [4: RhythmBucket(presses: 40, activeMinutes: 9)]
        peer.distance = 50
        peer.rhythm = [4: RhythmBucket(presses: 60, activeMinutes: 12)]
        local.mergeAdditive(peer, estimatedMetersPerPoint: 0.1)
        XCTAssertEqual(local.cursorMeters(estimatedMetersPerPoint: 0.1), 8, accuracy: 1e-9)
        XCTAssertEqual(local.rhythm?[4]?.activeMinutes, 12)
        XCTAssertEqual(local.rhythm?[4]?.presses, 100)
    }

    func testV13FriendsModelsAndDailyGoalsRoundTrip() throws {
        let goals = DailyGoalsConfig(dailyPressGoal: 15_000, dailyCursorGoalMeters: 200,
                                     handCarePressCap: 30_000, sedentaryMinutesCap: 45, remindersEnabled: true)
        let encodedGoals = try JSONEncoder().encode(goals)
        XCTAssertEqual(try JSONDecoder().decode(DailyGoalsConfig.self, from: encodedGoals), goals)

        let monthlyJSON = """
        {
          "month": "2026-12",
          "members": [
            {
              "id": "m1",
              "nickname": "阿攀",
              "presses": 180000,
              "distance": 420000.0,
              "activeDays": 12,
              "kudosMonth": 15,
              "platform": "macos",
              "status": "coding"
            }
          ]
        }
        """.data(using: .utf8)!
        let monthly = try JSONDecoder().decode(MonthlyBoardResponse.self, from: monthlyJSON)
        XCTAssertEqual(monthly.month, "2026-12")
        XCTAssertEqual(monthly.members.first?.status, "coding")
        XCTAssertEqual(monthly.members.first?.activeDays, 12)
    }

    @MainActor
    func testSedentaryReminderTriggerCooldownAndBreakReset() {
        let controller = HealthReminderController()
        let prevEnabled = controller.restReminderEnabled
        let prevThreshold = controller.restThresholdMinutes
        let prevLateNight = controller.lateNightEnabled
        defer {
            controller.restReminderEnabled = prevEnabled
            controller.restThresholdMinutes = prevThreshold
            controller.lateNightEnabled = prevLateNight
        }

        controller.lateNightEnabled = false
        controller.restReminderEnabled = true
        controller.restThresholdMinutes = 45
        controller.resetStreak()
        controller.dismissBanner()

        let base = Date(timeIntervalSince1970: 1_765_600_000) // midday
        let day = RankDay.key(base)
        for minute in 0..<44 {
            controller.recordActivity(at: base.addingTimeInterval(Double(minute * 60)), day: day)
        }
        XCTAssertNil(controller.activeBanner)
        XCTAssertEqual(controller.currentContinuousMinutes, 44)

        // 45th continuous minute triggers sedentary banner once
        controller.recordActivity(at: base.addingTimeInterval(44 * 60), day: day)
        XCTAssertNotNil(controller.activeBanner)
        XCTAssertEqual(controller.currentContinuousMinutes, 0)
        controller.dismissBanner()

        // Activity immediately after in cooldown does not re-trigger
        controller.recordActivity(at: base.addingTimeInterval(45 * 60), day: day)
        XCTAssertNil(controller.activeBanner)

        // >= 3-minute natural break resets continuous window back to 1
        controller.recordActivity(at: base.addingTimeInterval(49 * 60), day: day)
        XCTAssertEqual(controller.currentContinuousMinutes, 1)
    }

    func testGitHubReleaseOnlyAcceptsStableProjectTags() {
        let base = "https://github.com/wangerpan/KeyMouseRank/releases/tag/"
        XCTAssertEqual(ReleaseMetadata.githubRelease(location: base + "v1.4.1")?.tag_name, "v1.4.1")
        for path in ["v1.4.1-beta", "v1.4.1/other", "../v1.4.1", "v1.4.1?next=x"] {
            XCTAssertNil(ReleaseMetadata.githubRelease(location: base + path))
        }
        XCTAssertNil(ReleaseMetadata.githubRelease(location: "https://github.com/other/app/releases/tag/v1.4.1"))
    }

    @MainActor
    func testExecutableReplacementTriggersPermissionWarning() throws {
        let fileURL = makeTempFileURL()
        let dir = fileURL.deletingLastPathComponent()
        defer { try? FileManager.default.removeItem(at: dir) }

        let execURL = dir.appending(path: "KeyMouseRank")
        try Data("v1".utf8).write(to: execURL)

        let store = ActivityStore(fileURL: fileURL, executableURL: execURL)
        XCTAssertNil(store.permissionWarning)

        store.checkExecutableIntegrity()
        XCTAssertNil(store.permissionWarning)

        try Data("v2".utf8).write(to: execURL, options: .atomic)
        store.checkExecutableIntegrity()
        XCTAssertNotNil(store.permissionWarning)
    }
}

extension KeyMouseRankTests {
    private struct JourneyCases: Decodable {
        let today: String
        let thresholds: [[Int]]
        let earned: [String: String]
    }

    private func journeyCases() throws -> JourneyCases {
        let file = try XCTUnwrap(Bundle(for: KeyMouseRankTests.self).url(forResource: "journey_cases", withExtension: "json"))
        return try JSONDecoder().decode(JourneyCases.self, from: Data(contentsOf: file))
    }

    func testV15JourneyBackfillAndCalendarBoundaries() throws {
        var days: [String: DailyActivity] = [:]
        let fixture = try journeyCases()
        let today = fixture.today
        for n in 1...100 {
            var row = DailyActivity()
            row.presses = 30
            row.keys = Dictionary(uniqueKeysWithValues: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".map { (String($0), 1) })
            if n == 100 { row.keys["Z"] = nil }
            row.mouseClicks = MouseClicks(left: 1)
            row.scroll = MouseScroll(verticalPoints: 54, notches: 1)
            days[HistoryTimeline.shift(today, by: -n)] = row
        }
        for key in [today, "2027-04-12", "2027-02-29", "2027-00-20", "0000-00-00"] {
            days[key] = days["2027-01-01"]
        }
        days["2026-12-31"] = DailyActivity()
        let state = JourneyState.calculate(days: days, today: today)
        XCTAssertEqual(state.dates.count, 100)
        XCTAssertEqual(state.level, 7)
        XCTAssertEqual(state.earned, fixture.earned)
        XCTAssertEqual(JourneyState.calculate(days: days, today: today), state)
        XCTAssertEqual(JourneyState.threshold(11), 465)
        let rolled = JourneyState.calculate(days: days, today: "2027-01-02")
        XCTAssertEqual(rolled.earned, ["days.1":"2027-01-01"])
        var click = DailyActivity()
        click.mouseClicks = MouseClicks(middle: 1)
        let mouseOnly = JourneyState.calculate(days: ["2027-04-10":click, today: click], today: today)
        XCTAssertEqual(mouseOnly.dates, ["2027-04-10"])
        var legacy = DailyActivity()
        legacy.screenDistance = CursorDistance(points: 50, meters: 0.12)
        var arrows = DailyActivity()
        arrows.keys = ["←": 1, "右": 1, "↑ 上": 1, "↓": 1]
        var empty = DailyActivity()
        empty.shortcuts = ["   ": 1]
        let mixed = JourneyState.calculate(days: ["2027-04-07": empty, "2027-04-08": legacy,
                                                  "2027-04-09": arrows], today: today)
        XCTAssertEqual(mixed.dates, ["2027-04-08", "2027-04-09"])
        XCTAssertEqual(mixed.earned["collection.18"], "2027-04-08")
        XCTAssertEqual(mixed.earned["collection.11"], "2027-04-09")
    }

    func testV15AllMedalsUseConfirmedEvidence() throws {
        let today = "2027-01-02"
        var row = DailyActivity()
        let names = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789").map(String.init)
            + ["← 左","→ 右","↓ 下","↑ 上","Tab","空格","退格","回车","Esc","[","]","/","反斜杠"]
        row.keys = Dictionary(uniqueKeysWithValues: names.map { ($0, 3) })
        row.presses = 3 * names.count
        row.distance = 20
        row.shortcuts = ["copy":1,"cut":1,"undo":1,"redo":1,"save":1]
        row.mouseClicks = MouseClicks(left: 1, right: 2)
        row.scroll = MouseScroll(notches: 2)
        var days: [String:DailyActivity] = [:]
        for i in 1...366 { days[HistoryTimeline.shift(today, by: -i)] = row }
        let automatic = JourneyState.calculate(days: days, today: today)
        XCTAssertEqual(automatic.earned.count, 31)
        XCTAssertEqual(automatic.earned["collection.27"], "2026-01-19")
        XCTAssertEqual(automatic.earned["collection.08"], "2027-01-01")
        XCTAssertEqual(automatic.earned["collection.45"], "2026-01-31")
        let actions = Dictionary(uniqueKeysWithValues: (Array(29...42) + Array(46...48)).map { ("collection.\($0)", today) })
        let full = JourneyState.calculate(days: days, today: today, actions: actions)
        XCTAssertEqual(full.earned.count, 48)
        XCTAssertEqual(full.dates, automatic.dates)
        XCTAssertEqual(full.level, automatic.level)
        XCTAssertTrue(JourneyState.calculate(days: [:], today: today, actions: ["collection.35":"2027-05-01","collection.29":"bad","days.7":today]).earned.isEmpty)
    }

    func testV15WeeksAndGrowthThresholds() throws {
        for (monday, expected) in [("2026-12-28",3),("2027-01-04",0),("2027-01-11",1),("2027-01-18",2),("2027-02-01",0)] {
            XCTAssertEqual(WeeklyTheme.cycleSlot(for: try XCTUnwrap(RankDay.date(monday))), expected)
        }
        let fixture = try journeyCases()
        let today = fixture.today
        var scroll = DailyActivity()
        scroll.scroll = MouseScroll(notches: 1)
        for pair in fixture.thresholds {
            let (count, level) = (pair[0], pair[1])
            let rows = Dictionary(uniqueKeysWithValues: (0..<count).map { (HistoryTimeline.shift(today,by:-$0-1),scroll) })
            let state = JourneyState.calculate(days: rows, today: today)
            XCTAssertEqual(state.level,level)
            XCTAssertNil(state.earned["letters.26"])
        }
    }

    func testV15PairResponseSeparation() throws {
        let wire = """
        {"enabled":true,"eligible":true,"serverDay":"2026-12-29","candidates":[],"games":[
        {"id":"one","opponentId":"two","nickname":"B","initiator":false,"startDay":"2026-12-31",
        "status":"pending","picks":[],"validDays":0}]}
        """
        let parsed = try PairState.decode(Data(wire.utf8))
        XCTAssertTrue(try XCTUnwrap(parsed.games.first).picks.isEmpty)
        for field in [#""opponentPicks":["same","same","same"]"#, #""score":1"#, #""outcomes":["same"]"#] {
            let leaked = wire.replacingOccurrences(of: "\"validDays\":0", with: "\"validDays\":0," + field)
            XCTAssertThrowsError(try PairState.decode(Data(leaked.utf8)))
        }
    }

    @MainActor func testV15BundledCardEditor() async throws {
        for i in 0..<48 { XCTAssertNotNil(NSImage(named:"Medal\(i)")) }
        let store = ActivityStore(fileURL: makeTempFileURL())
        let content = ShareView(activity: store, theme: .sakura, template: "closet")
        let host = NSHostingView(rootView: content)
        let window = NSWindow(contentRect: NSRect(x:0,y:0,width:980,height:680),styleMask:[.titled],backing:.buffered,defer:false)
        window.contentView = host
        window.isReleasedWhenClosed = false
        defer { window.close() }
        window.orderBack(nil)
        func web(_ view:NSView) -> WKWebView? {
            if let wk = view as? WKWebView { return wk }
            for child in view.subviews { if let wk = web(child) {return wk} }
            return nil
        }
        for _ in 0..<100 {
            try await Task.sleep(nanoseconds:100_000_000)
            if let wk = web(host), let count = try? await wk.evaluateJavaScript("document.querySelectorAll('[data-keycap]').length") as? Int, count > 0 {
                XCTAssertEqual(count, 8)
                let all = try await wk.evaluateJavaScript("""
                    document.querySelector('[data-act="showAlbum"]').click()
                    document.querySelectorAll('.album [data-keycap]').length
                    """)
                XCTAssertEqual(all as? Int, 102)
                let rendered = try await wk.evaluateJavaScript("document.querySelector('canvas').toDataURL().startsWith('data:image/png')")
                XCTAssertEqual(rendered as? Bool, true)
                _ = try await wk.evaluateJavaScript("""
                    document.querySelector('[data-act="back"]').click()
                    document.querySelector('[data-act="sc:open:buddy"]').click()
                    """)
                defer { ShareWindow.closeEditor() }
                for _ in 0..<70 {
                    try await Task.sleep(nanoseconds:100_000_000)
                    guard let editor = NSApp.windows.compactMap({$0 as? ShareWindow}).first,
                          let view = editor.contentView, let wk = web(view),
                          let loaded = try? await wk.evaluateJavaScript("!!document.querySelector('[data-act=\"sc:browse\"]')") as? Bool,
                          loaded else { continue }
                    XCTAssertTrue(editor.styleMask.contains([.closable,.titled,.resizable,.miniaturizable]))
                    XCTAssertNotNil(editor.standardWindowButton(.closeButton))
                    XCTAssertGreaterThanOrEqual(view.bounds.width, editor.contentMinSize.width)
                    XCTAssertGreaterThanOrEqual(view.bounds.height, editor.contentMinSize.height)
                    XCTAssertNil(editor.sheetParent)
                    XCTAssertNil(window.attachedSheet)
                    let templates = try await wk.evaluateJavaScript("""
                        window.editor.command("browse")
                        document.querySelectorAll('[data-thumb]').length
                        """)
                    XCTAssertEqual(templates as? Int, 17)
                    let noModals = try await wk.evaluateJavaScript("""
                        window.editor.command("back")
                        getComputedStyle(document.querySelector(".scPage .page-title")).display === "none" &&
                        getComputedStyle(document.querySelector(".scFooter")).display === "none" &&
                        document.querySelectorAll('dialog,[data-act="sc:exit"]').length === 0 && !!document.querySelector('select[data-sc="palette"]')
                        """)
                    XCTAssertEqual(noModals as? Bool, true)
                    let close = try XCTUnwrap(NSEvent.keyEvent(with: .keyDown, location: .zero,
                        modifierFlags: .command, timestamp: 0, windowNumber: editor.windowNumber, context: nil,
                        characters: "w", charactersIgnoringModifiers: "w", isARepeat: false, keyCode: 13))
                    XCTAssertTrue(editor.performKeyEquivalent(with: close))
                    XCTAssertFalse(editor.isVisible)
                    return
                }
                XCTFail("Share center did not open in a separate native window")
                return
            }
        }
        XCTFail("The local wardrobe did not finish rendering")
    }
}

extension KeyMouseRankTests {
    private func appSample(_ number: UInt8 = 1) -> AppIdentity {
        AppIdentity(signing: Data([number]), install: Data([number]), name: "Example Private \(number)")
    }
    @MainActor
    func testPrivacyOptInEvidenceAndExclusions() throws {
        let privacy = AppPrivacy(persistent: false)
        let mine = appSample(), other = appSample(2)
        XCTAssertFalse(privacy.state.enabled)
        XCTAssertThrowsError(try privacy.command(["action":"enable","duration":false,"revision":privacy.revision]))
        _ = try privacy.command(["action":"enable","duration":false,"revision":privacy.revision,"confirmed":true])
        let day = RankDay.key()
        XCTAssertTrue(privacy.accept(front:mine,receiver:mine,now:.now,cut:{}))
        XCTAssertTrue(privacy.state.apps.isEmpty)
        let key = try XCTUnwrap(KeyPress(code:8,flags:.maskCommand,isRepeat:false,fnHeld:false))
        func count() { privacy.record(day) { row, detail, short in row.count(key,detail:detail,combinations:short) } }
        count()
        let id = try XCTUnwrap(privacy.state.find(mine))
        XCTAssertNil(privacy.state.apps[id]?.rows[day]?.keyCounts)
        var rule: [String: Any] = ["action":"rule","id":id,"mode":3,"short":true,"confirmed":true,"revision":privacy.revision]
        XCTAssertThrowsError(try privacy.command(rule))
        rule["detail"] = true
        _ = try privacy.command(rule)
        XCTAssertTrue(privacy.accept(front:mine,receiver:mine,now:.now,cut:{}))
        count()
        XCTAssertEqual(privacy.state.apps[id]?.rows[day]?.keys,2)
        XCTAssertEqual(privacy.state.apps[id]?.rows[day]?.keyCounts,["C":1])
        XCTAssertEqual(privacy.state.apps[id]?.rows[day]?.covered,1)
        _ = try privacy.command(["action":"globalShort","value":false,"revision":privacy.revision])
        _ = try privacy.command(["action":"globalShort","value":true,"confirmed":true,"revision":privacy.revision])
        XCTAssertEqual(privacy.state.apps[id]?.short,false)
        _ = try privacy.command(["action":"exclude","id":id,"confirmed":true,"revision":privacy.revision])
        XCTAssertFalse(privacy.accept(front:mine,receiver:other,now:.now,cut:{}))
        XCTAssertFalse(privacy.accept(front:other,receiver:mine,now:.now,cut:{}))
        XCTAssertFalse(privacy.accept(front:other,receiver:nil,now:.now,cut:{}))
        let home = try XCTUnwrap(privacy.snapshot(["page":"home"])["apps"] as? [[String:Any]])
        XCTAssertEqual(home.count,1)
        XCTAssertEqual(home.first?["mode"] as? Int,0)
        XCTAssertEqual(home.first?["name"] as? String,"")
        XCTAssertNotEqual(home.first?["id"] as? String,id)
        let json = try JSONSerialization.data(withJSONObject:home)
        XCTAssertNil(json.range(of:Data(mine.name.utf8)))
        XCTAssertNil(json.range(of:Data("keyCounts".utf8)))
        _ = try privacy.command(["action":"disable","clear":false,"confirmed":true,"revision":privacy.revision])
        XCTAssertTrue(privacy.state.excluded)
        XCTAssertFalse(privacy.state.enabled)
        XCTAssertFalse(privacy.accept(front:mine,receiver:mine,now:.now,cut:{}))
    }

    @MainActor func testT40LocalCheckSurvivesReadsButNotNewDataOrPolicyChanges() throws {
        let dir = makeTempFileURL("audit")
        defer { try? FileManager.default.removeItem(at: dir.deletingLastPathComponent()) }
        let privacy = try AppPrivacy(testDirectory: dir)
        let mine = appSample(), now = Date.now
        func status() -> Bool? { privacy.snapshot(["page":"local"])["checked"] as? Bool }
        func check() throws { _ = try privacy.command(["action":"check"]) }
        _ = try privacy.command(["action":"enable","duration":true,"revision":privacy.revision,"confirmed":true])
        XCTAssertNil(status())
        try check()
        for _ in 0..<3 { XCTAssertEqual(status(),true) }
        XCTAssertNil(privacy.snapshot(["page":"home"])["checked"])
        XCTAssertTrue(privacy.accept(front:mine,receiver:mine,now:now,cut:{}))
        privacy.record(RankDay.key(now)) { row,_,_ in row.keys += 1 }
        XCTAssertEqual(status(),false)
        privacy.flush()
        XCTAssertEqual(status(),false)
        try check()
        XCTAssertEqual(status(),true)
        XCTAssertTrue(privacy.accept(front:mine,receiver:mine,now:now.addingTimeInterval(1),cut:{}))
        XCTAssertEqual(status(),false)
        try check()
        try privacy.pause(0)
        XCTAssertNil(status())
        try check()
        privacy.lock()
        XCTAssertNil(status())
        privacy.unlock()
        XCTAssertNil(status())
        privacy.finish()
    }

    @MainActor func testPrivacyDeletionPreviewAndCutoff() throws {
        let privacy = AppPrivacy(persistent: false)
        let app = appSample(), day = RankDay.key()
        var policy = AppPolicy(enabled:true)
        policy.apps["A"] = LocalApplication(identity:app,mode:3,short:true,rows:[day:AppDay(keys:7,keyCounts:["A":2],covered:1)])
        policy.apps["A"]?.rows["2001-01-01"] = AppDay(keys: 10, keyCounts: ["Old":10])
        try privacy.persist(policy)
        let recent = privacy.snapshot(["page":"detail","detailId":"A","currentDay":true])
        let apps = try XCTUnwrap(recent["apps"] as? [[String:Any]])
        let shown = try XCTUnwrap(apps.first?["rows"] as? [[String:Any]])
        XCTAssertEqual(shown.compactMap { $0["date"] as? String }, [day])
        XCTAssertEqual(apps.first?["recordCount"] as? Int, 2)
        var req: [String:Any] = ["action":"preview","from":day,"to":day,"type":"keys","id":"A","revision":privacy.revision]
        let preview = try XCTUnwrap(privacy.command(req)["preview"] as? [String:Any])
        req["token"] = preview["token"]
        req["action"] = "delete"; req["confirmed"] = true
        XCTAssertTrue(privacy.accept(front:app,receiver:app,now:.now,cut:{}))
        privacy.record(day) { row, _, _ in row.keyCounts?["A"] = 3; row.keys += 1 }
        XCTAssertThrowsError(try privacy.command(req))
        req["action"] = "preview"
        let next = try XCTUnwrap(privacy.command(req)["preview"] as? [String:Any])
        req["token"] = next["token"]; req["action"] = "delete"
        privacy.record(day) { row, _, _ in row.left += 1 }
        _ = try privacy.command(req)
        let row = try XCTUnwrap(privacy.state.apps["A"]?.rows[day])
        XCTAssertEqual(row.keys,8); XCTAssertEqual(row.left,1)
        XCTAssertNil(row.keyCounts); XCTAssertNil(row.covered)
        XCTAssertThrowsError(try privacy.command(req))
        try privacy.pause(5)
        let revision = privacy.revision
        privacy.expire(Date().addingTimeInterval(301))
        XCTAssertThrowsError(try privacy.command(["action":"compact","revision":revision,"value":true]))
        _ = try privacy.command(["action":"reset","confirmed":true,"revision":privacy.revision])
        XCTAssertThrowsError(try privacy.command(["action":"enable","duration":false,"confirmed":true,"revision":privacy.revision]))
        XCTAssertFalse(privacy.permitted)
        _ = try privacy.command(["action":"restore","revision":privacy.revision,"confirmed":true])
        XCTAssertTrue(privacy.permitted)
        XCTAssertFalse(privacy.state.enabled)
        _ = try privacy.command(["action":"enable","duration":false,"confirmed":true,"revision":privacy.revision])
        XCTAssertTrue(privacy.state.enabled)
    }

    @MainActor func testPrivacyForegroundTimingAndMidnight() throws {
        let privacy = AppPrivacy(persistent:false)
        try privacy.persist(AppPolicy(enabled:true,duration:true))
        let app = appSample(), background = appSample(2)
        let midnight = try XCTUnwrap(RankDay.date("2026-12-21"))
        for offset in [-2,-1,0,1,2] {
            let now = midnight.addingTimeInterval(Double(offset))
            let target = offset < 0 ? background : app
            XCTAssertTrue(privacy.accept(front:app,receiver:target,now:now,cut:{}))
            if offset == -1 || offset == 1 { privacy.record(RankDay.key(now)) { row,_,_ in row.left += 1 } }
        }
        let id = try XCTUnwrap(privacy.state.find(app))
        let earlier = try XCTUnwrap(privacy.state.apps[id]?.rows["2026-12-20"])
        let later = try XCTUnwrap(privacy.state.apps[id]?.rows["2026-12-21"])
        XCTAssertEqual(earlier.focus,2); XCTAssertEqual(earlier.active,0)
        XCTAssertEqual(later.focus,2); XCTAssertEqual(later.active,2)
        XCTAssertEqual(later.left,1)
        XCTAssertNil(privacy.state.apps[try XCTUnwrap(privacy.state.find(background))]?.rows["2026-12-20"]?.focus)
    }

    @MainActor func testFiveYearsOfApplicationHistoryAreLoadedByMonth() throws {
        let dir = makeTempFileURL("months")
        defer { try? FileManager.default.removeItem(at: dir.deletingLastPathComponent()) }
        let vault = try PrivacyVault(syntheticDirectory: dir)
        var state = try vault.begin()
        for n in 1...200 {
            state.apps["a\(n)"] = LocalApplication(identity: appSample(UInt8(n)))
        }
        for day in 1...1826 {
            let date = RankDay.key(Date.now.addingTimeInterval(-Double(day + 90) * 86400))
            state.apps["a\(day % 200 + 1)"]?.rows[date] = AppDay(keys: day, keyCounts: ["Z": day])
        }
        try vault.save(&state)
        let files = try XCTUnwrap(state.archives)
        XCTAssertGreaterThanOrEqual(files.count, 60)
        try vault.finish(state)
        var reopened = try vault.begin()
        reopened.prune()
        XCTAssertEqual(reopened.apps.count, 200)
        XCTAssertTrue(reopened.apps.values.allSatisfy { $0.rows.isEmpty })
        XCTAssertEqual(reopened.historicalCounts.values.reduce(0, +), 1826)
        reopened.apps["a1"]?.rows[RankDay.key()] = AppDay(keys: 9)
        try vault.save(&reopened)
        XCTAssertEqual(reopened.archives, files)
        let month = try XCTUnwrap(files.keys.sorted().first)
        let file = dir.appendingPathComponent(try XCTUnwrap(files[month]?.file))
        try vault.expand(&reopened, from: month, to: month)
        XCTAssertEqual(reopened.archives?.count, files.count - 1)
        XCTAssertTrue(reopened.apps.values.flatMap { $0.rows.keys }.allSatisfy { $0.hasPrefix(month) || $0 == RankDay.key() })
        for id in reopened.apps.keys {
            let retained = reopened.apps[id]!.rows.filter { !$0.key.hasPrefix(month) }
            reopened.apps[id]?.rows = retained
        }
        try vault.save(&reopened)
        XCTAssertFalse(FileManager.default.fileExists(atPath: file.path))
        var materialized = reopened
        try vault.expand(&materialized)
        XCTAssertEqual(materialized.apps.values.reduce(0) { $0 + $1.rows.count },
                       1827 - (files[month]?.counts.values.reduce(0, +) ?? 0))
        let part = dir.appendingPathComponent(try XCTUnwrap(reopened.archives?.values.first?.file))
        var bytes = try Data(contentsOf: part)
        bytes[0] ^= 1
        try bytes.write(to: part)
        XCTAssertThrowsError(try vault.check(reopened, includeHistory: true))
        XCTAssertThrowsError(try vault.expand(&reopened))
        reopened.clearRows()
        try vault.save(&reopened)
        XCTAssertFalse(FileManager.default.fileExists(atPath: part.path))
    }

    @MainActor func testPrivacyVaultCrashDoesNotRestoreConsent() throws {
        let directory = makeTempFileURL("isolated")
        defer { try? FileManager.default.removeItem(at: directory.deletingLastPathComponent()) }
        let vault = try PrivacyVault(syntheticDirectory:directory)
        var value = try vault.begin()
        value.enabled = true; value.duration = true; value.generation = UUID()
        value.apps["A"] = LocalApplication(identity:appSample(),mode:3,short:true,rows:["2026-12-20":AppDay(keys:21)])
        value.apps["B"] = LocalApplication(identity:appSample(2),mode:0)
        try vault.commit(value)
        try vault.finish(value)
        XCTAssertEqual(try vault.begin(),value)
        let recovered = try vault.begin() // no intervening clean shutdown
        XCTAssertTrue(recovered.recovery); XCTAssertFalse(recovered.globalShort)
        XCTAssertFalse(recovered.enabled); XCTAssertFalse(recovered.duration)
        XCTAssertEqual(recovered.apps["A"]?.mode,2)
        XCTAssertEqual(recovered.apps["A"]?.short,false)
        XCTAssertEqual(recovered.apps["B"]?.mode,0)
        let privacy = AppPrivacy(persistent:false)
        try privacy.persist(recovered)
        _ = try privacy.command(["action":"restore","confirmed":true,"revision":privacy.revision])
        XCTAssertFalse(privacy.state.globalShort)
        let file = directory.appendingPathComponent("daily.sealed")
        var bytes = try Data(contentsOf:file)
        XCTAssertNil(bytes.range(of:Data("Example Private".utf8)))
        XCTAssertNil(bytes.range(of:Data("2026-12-20".utf8)))
        bytes[bytes.count-1] ^= 1
        try bytes.write(to:file)
        XCTAssertThrowsError(try vault.begin())
    }

    @MainActor func testPrivacyWipeAndExportBoundary() throws {
        let activity = ActivityStore(fileURL:makeTempFileURL())
        let privacy = activity.privacy
        var value = AppPolicy(enabled:true,duration:true,logging:true)
        value.apps["A"] = LocalApplication(identity:appSample(),mode:3,short:true,star:true,rows:[RankDay.key():AppDay(keys:4)])
        value.apps["B"] = LocalApplication(identity:appSample(2),mode:0)
        try privacy.persist(value)
        let backup = try activity.exportBackupJSON()
        XCTAssertNil(backup.range(of:Data("Example Private".utf8)))
        func wipe(_ extended:Bool) -> [String:Any] { ["action":"wipe","confirmed":true,"revision":privacy.revision,"extended":extended] }
        XCTAssertThrowsError(try privacy.wipe(wipe(true)) { _ in throw PrivacyFailure.incomplete })
        XCTAssertTrue(privacy.blocked)
        XCTAssertThrowsError(try privacy.wipe(wipe(false)) { _ in XCTFail() })
        try privacy.wipe(wipe(true)) { extended in XCTAssertTrue(extended) }
        XCTAssertEqual(privacy.state.apps["A"]?.mode,2)
        XCTAssertEqual(privacy.state.apps["A"]?.rows.count,0)
        XCTAssertTrue(privacy.state.excluded)
        XCTAssertTrue(privacy.state.logging)
        XCTAssertFalse(privacy.state.duration)
        XCTAssertTrue(privacy.state.enabled)
    }
}

extension KeyMouseRankTests {
    @MainActor func testPrivacyNativeHomeAndCenter() async throws {
        let activity = ActivityStore(fileURL:makeTempFileURL())
        var policy = AppPolicy(enabled:true)
        policy.apps["only"] = LocalApplication(identity:appSample(),mode:0,rows:[RankDay.key():AppDay(keys:14)])
        try activity.privacy.persist(policy)
        let controller = AppController(activity:activity)
        let friends = controller.friends
        let panel = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,route:PrivacyRoute(page:"home"))
        let host = NSHostingView(rootView:panel)
        let window = NSWindow(contentRect:NSRect(x:0,y:0,width:810,height:600),styleMask:[.titled],backing:.buffered,defer:false)
        window.contentView = host
        window.isReleasedWhenClosed = false
        defer { window.close() }
        window.orderBack(nil)
        func web(_ view:NSView) -> WKWebView? {
            if let web = view as? WKWebView { return web }
            for child in view.subviews { if let web = web(child) { return web } }
            return nil
        }
        func loaded(_ selector:String) async throws -> WKWebView {
            for _ in 0..<550 {
                try await Task.sleep(nanoseconds:4_000_000)
                if let view = web(host) {
                    // This synthetic window is ordered behind the user's work. WebKit may
                    // suspend visibility even when the host is running on the main thread.
                    _ = try? await view.evaluateJavaScript("""
                        if (document.hidden && window.panel) {
                          Object.defineProperty(document,'hidden',{value:false});
                          document.dispatchEvent(new Event("visibilitychange"));
                        }
                    """)
                }
                if let view = web(host),
                   let ready = try? await view.evaluateJavaScript("!!document.querySelector('[data-do=\"\(selector)\"]')") as? Bool,
                   ready { return view }
            }
            if let view = web(host) {
                let diagnostic = try? await view.evaluateJavaScript("[document.readyState,typeof window.mountKMRPrivacy,typeof window.panel,document.visibilityState,!!window.webkit?.messageHandlers?.privacy].join('|')")
                XCTFail("Missing synthetic control " + selector + " " + String(describing: diagnostic))
            } else { XCTFail("Missing privacy WebView") }
            throw PrivacyFailure.unavailable
        }
        let readyAt = ProcessInfo.processInfo.systemUptime
        let home = try await loaded("rank:0")
        print("KMR_PERF home_ms", (ProcessInfo.processInfo.systemUptime-readyAt)*1000)
        XCTAssertFalse(home.configuration.websiteDataStore.isPersistent)
        let body = try await home.evaluateJavaScript("document.body.innerText") as? String ?? ""
        XCTAssertFalse(body.contains("Example Private"))
        XCTAssertTrue(body.contains("仅历史") || body.contains("History only"))
        let alias = (activity.privacy.snapshot(["page":"home"])["apps"] as? [[String:Any]])?.first?["id"] as? String
        XCTAssertNotNil(alias)
        let detailAt = ProcessInfo.processInfo.systemUptime
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,route:PrivacyRoute(page:"detail",id:alias))
        // Back is visible before the first native read has finished.
        let detail = try await loaded("reverse:clicks")
        print("KMR_PERF detail_ms", (ProcessInfo.processInfo.systemUptime-detailAt)*1000)
        let detailBody = try await detail.evaluateJavaScript("document.body.innerText") as? String ?? ""
        XCTAssertTrue(detailBody.contains("Example Private"))
        _ = try await detail.evaluateJavaScript("document.querySelector('[data-do=\"compare\"]').click()")
        let comparison = try await loaded("removeApp:0")
        let total = try await comparison.evaluateJavaScript("document.querySelector('.series > b').innerText") as? String
        XCTAssertTrue(total?.contains("14") == true)
        let trend = try await activity.privacyRequest(["page":"compare","action":"read","compareIds":["only"],
            "rangeStart":RankDay.key(),"rangeEnd":RankDay.key()],friends:friends)
        XCTAssertNil(trend["groups"])
        do {
            _ = try await activity.privacyRequest(["page":"compare","action":"compact","value":true],friends:friends)
            XCTFail("Comparison must be read only")
        } catch PrivacyFailure.denied {}
        // New host routes discard transient home aliases. Re-enter from the
        // sidebar, open a detail, then select the same sidebar destination.
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,
            route:PrivacyRoute(page:"apps",navigationID:UUID()))
        let list = try await loaded("detail:0")
        let expired = activity.privacy.snapshot(["page":"detail","detailId":alias ?? ""])
        XCTAssertTrue((expired["apps"] as? [[String:Any]])?.isEmpty == true)
        _ = try await list.evaluateJavaScript("document.querySelector('[data-do=\"detail:0\"]').click()")
        _ = try await loaded("reverse:clicks")
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,
            route:PrivacyRoute(page:"apps",navigationID:UUID()))
        let reopenedList = try await loaded("detail:0")
        XCTAssertTrue(reopenedList === list)
        let centerAt = ProcessInfo.processInfo.systemUptime
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,route:PrivacyRoute(page:"center"))
        let center = try await loaded("compact")
        print("KMR_PERF center_ms", (ProcessInfo.processInfo.systemUptime-centerAt)*1000)
        XCTAssertTrue(detail === center)
        _ = try await center.evaluateJavaScript("document.querySelector('[data-do=\"compact\"]').click()")
        for _ in 0..<30 {
            try await Task.sleep(nanoseconds:50_000_000)
            if activity.privacy.state.compact { break }
        }
        XCTAssertTrue(activity.privacy.state.compact)
        let focus = try await center.evaluateJavaScript("document.activeElement.dataset.do")
        XCTAssertEqual(focus as? String,"compact")
        // Exercise Swift's real snapshot and mutation bridge in an isolated store.
        let primary = try await center.evaluateJavaScript("getComputedStyle(document.documentElement).getPropertyValue('--primary')")
        XCTAssertFalse((primary as? String ?? "").isEmpty)
        for expected in [true,false] {
            _ = try await center.evaluateJavaScript("document.querySelector('[data-do=\"appPause\"]').click()")
            for _ in 0..<100 {
                let value = try await center.evaluateJavaScript("document.querySelector('[data-do=\"appPause\"]').getAttribute('aria-checked')")
                if (value as? String) == String(expected) { break }
                try await Task.sleep(nanoseconds:10_000_000)
            }
            XCTAssertEqual(activity.privacy.state.appPaused,expected)
            let snapshot = activity.privacy.snapshot(["page":"home"])
            XCTAssertEqual(snapshot["appPaused"] as? Bool,expected)
            XCTAssertTrue(activity.privacy.state.enabled)
        }
        #if KMR_FIXTURES
        try watch(activity.privacy,"start",0)
        activity.privacy.countTask { $0.keys=123 }
        try watch(activity.privacy,"pause",75)
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,route:PrivacyRoute(page:"tasks"))
        let clock = try await loaded("task:finish")
        let readOnly = try await clock.evaluateJavaScript(#"document.querySelector('[data-do="task:finish"]').disabled"#)
        XCTAssertEqual(readOnly as? Bool,true)
        try activity.fixtureWatchAvailable(true)
        defer { try? activity.fixtureWatchAvailable(false) }
        _ = try await clock.evaluateJavaScript("void window.panel.refresh()")
        // A concurrent native revision refresh may supersede our manual read.
        var enabled=false
        for _ in 0..<100 {
            let ready = try await clock.evaluateJavaScript(#"!!document.querySelector('[data-do="task:finish"]:enabled')"#)
            if ready as? Bool == true { enabled=true;break }
            try await Task.sleep(nanoseconds:10_000_000)
        }
        XCTAssertTrue(enabled)
        _ = try await clock.evaluateJavaScript("document.querySelector('[data-do=\"task:finish\"]').click()")
        let receipt = try await loaded("taskDelete")
        let text = try await receipt.evaluateJavaScript("document.querySelector('.ticket').innerText") as? String ?? ""
        XCTAssertTrue(text.contains("00:01:15") && text.contains("123"))
        XCTAssertNil(activity.privacy.state.taskDraft)
        XCTAssertEqual(activity.privacy.state.taskHistory?.count,1)
        try watch(activity.privacy,"start",100,kind:1)
        try watch(activity.privacy,"finish",125)
        func press(_ key:String) async throws {
            let view = try await loaded(key)
            _ = try await view.evaluateJavaScript("document.querySelector('[data-do=\"\(key)\"]').click()")
        }
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,
                                     route:PrivacyRoute(page:"tasks",metric:"review",navigationID:UUID()))
        let review = try await loaded("taskRow:1")
        let totals = try await review.evaluateJavaScript("document.querySelector('.tr-numbers').innerText") as? String
        XCTAssertTrue(totals?.contains("00:01:40")==true && totals?.contains("123")==true)
        try await press("taskPick")
        try await press("ticket:0")
        try await press("ticket:1")
        try await press("taskCompare")
        let taskComparison = try await loaded("taskView:0")
        let diff = try await taskComparison.evaluateJavaScript("document.querySelector('.tr-compare').innerText") as? String
        XCTAssertTrue(diff?.contains("+00:00:50")==true)
        host.rootView = PrivacyPanel(activity:activity,friends:friends,controller:controller,theme:.sakura,
                                     route:PrivacyRoute(page:"tasks",completionDay:RankDay.key(),navigationID:UUID()))
        let daily = try await loaded("ticket:1")
        let period = try await daily.evaluateJavaScript(#"document.querySelector('[data-field="taskPeriod"]').value"#)
        XCTAssertEqual(period as? String,"custom")
        #endif
    }
}

#if KMR_FIXTURES
extension KeyMouseRankTests {
    @MainActor @discardableResult
    private func action(_ p: AppPrivacy, _ kind: String, _ fields: [String:Any] = [:]) throws -> [String:Any] {
        try p.command(fields.merging(["action":kind,"confirmed":true,"revision":p.revision] as [String:Any]) { a,_ in a })
    }

    @MainActor func testR42_T01_T02_T03_T04_T05_T11_T21_T34_T36_T37() throws {
        let file = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        let a = ActivityStore(fileURL:file)
        let p = a.privacy, day = RankDay.key(), x = appSample(1), b = appSample(2)
        let key = try XCTUnwrap(KeyPress(code:8, flags:.maskCommand, isRepeat:false, fnHeld:false))
        a.activeSharedMemberIDs = ["M"]; a.activeChallengeMemberIDs = ["M"]
        XCTAssertFalse(p.state.enabled)
        p.stageTestIdentity(x,for:"x")
        try action(p,"cancelPick")
        XCTAssertThrowsError(try action(p,"enable",["duration":false,"excludeIds":["x"]]))
        XCTAssertFalse(p.state.excluded)
        p.stageTestIdentity(x,for:"x")
        try action(p,"enable",["duration":false,"excludeIds":["x"]])
        for _ in 0..<10 { XCTAssertFalse(a.applyFixture(x,receiver:x,key:key)) }
        XCTAssertEqual(a.localToday.presses,0)
        XCTAssertTrue(a.scores(for:"M").isEmpty && a.challengeScores(for:"M").isEmpty)
        for _ in 0..<100 { XCTAssertTrue(a.applyFixture(b,receiver:b,key:key)) }
        let id = try XCTUnwrap(p.state.find(b))
        XCTAssertNil(p.state.apps[id]?.rows[day]?.keyCounts)
        for (detail,release) in [(false,true),(true,false)] {
            XCTAssertThrowsError(try action(p,"rule",["id":"x","mode":3,"short":false,"detail":detail,"release":release]))
            XCTAssertEqual(p.state.apps["x"]?.mode,0)
        }
        try action(p,"rule",["id":id,"mode":3,"short":false,"detail":true])
        for _ in 0..<10 { XCTAssertTrue(a.applyFixture(b,receiver:b,key:key)) }
        XCTAssertNil(p.state.apps[id]?.rows[day]?.covered)
        try action(p,"rule",["id":id,"mode":3,"short":true])
        for _ in 0..<10 { XCTAssertTrue(a.applyFixture(b,receiver:b,key:key)) }
        try action(p,"rule",["id":"x","mode":3,"short":true,"release":true,"detail":true])
        XCTAssertEqual(p.snapshot([:])["shortcutCount"] as? Int,2)
        try action(p,"globalShort",["value":false]); try action(p,"globalShort",["value":true])
        XCTAssertFalse(p.state.apps.values.contains(where:\.short))
        try action(p,"rule",["id":id,"mode":2,"short":false])
        for _ in 0..<5 { XCTAssertTrue(a.applyFixture(b,receiver:b,key:key)) }
        let row = try XCTUnwrap(p.state.apps[id]?.rows[day])
        XCTAssertEqual(row.keys,125); XCTAssertEqual(row.keyCounts?["C"],20)
        XCTAssertEqual(row.covered,10); XCTAssertEqual(row.shortcuts?.values.reduce(0,+),10)
        try action(p,"rule",["id":id,"mode":1,"short":false,"category":"PRIVATE-CLASS"])
        for _ in 0..<10 { XCTAssertTrue(a.applyFixture(b,receiver:b,key:key)) }
        XCTAssertEqual(p.state.apps[id]?.rows[day]?.keys,125)
        XCTAssertEqual(a.localToday.presses,135)
        XCTAssertEqual(a.scores(for:"M").first?.presses,135)
        XCTAssertEqual(a.challengeScores(for:"M").first?.keyTotal,135)
        let outputs = [try a.exportBackupJSON(), Data(a.exportSummaryCSV().utf8),
                       try JSONEncoder().encode(a.scores(for:"M")), try JSONEncoder().encode(a.challengeScores(for:"M"))]
        for data in outputs {
            for secret in [id,b.name,"PRIVATE-CLASS","install","keyCounts","shortcutCount"] {
                XCTAssertNil(data.range(of:Data(secret.utf8)),secret)
            }
        }
    }

    @MainActor func testSessionInterruptionsNeverRequestEmergencyHide() {
        let file = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        let a = ActivityStore(fileURL: file)
        let front = appSample(), key = KeyPress(modifier: "A")
        var dismissals = 0
        a.onHideShortcut = { XCTFail("A session change is not a hide shortcut") }
        a.onSessionUnavailable = { dismissals += 1 }
        for reason: ActivityStore.SessionInterruption in [.locked, .sleep, .inactive] {
            a.setSessionInterruption(reason, active: true)
            XCTAssertTrue(a.sessionHidden && a.privacy.locked)
            XCTAssertFalse(a.presentation)
            XCTAssertFalse(a.applyFixture(front, receiver: front, key: key))
            a.setSessionInterruption(reason, active: false)
            XCTAssertFalse(a.sessionHidden || a.privacy.locked || a.presentation)
            XCTAssertTrue(a.applyFixture(front, receiver: front, key: key))
        }
        XCTAssertEqual(dismissals, 3)
        XCTAssertEqual(a.localToday.presses, 3)
    }

    @MainActor func testOverlappingSessionInterruptionsPreserveManualHideAndPause() {
        let file = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        let a = ActivityStore(fileURL: file)
        var dismissals = 0
        a.onSessionUnavailable = { dismissals += 1 }
        for pause in [false, true] {
            a.presentPrivately(true, pause: pause)
            a.setSessionInterruption(.locked, active: true)
            a.setSessionInterruption(.sleep, active: true)
            a.setSessionInterruption(.inactive, active: true)
            a.setSessionInterruption(.sleep, active: false)
            a.setSessionInterruption(.locked, active: false)
            a.presentPrivately(false)
            XCTAssertTrue(a.sessionHidden && a.privacy.locked && a.presentation)
            a.setSessionInterruption(.inactive, active: false)
            XCTAssertFalse(a.sessionHidden || a.privacy.locked)
            XCTAssertTrue(a.presentation)
            XCTAssertEqual(a.presentationPaused, pause)
            let front = appSample()
            XCTAssertEqual(a.applyFixture(front, receiver: front, key: KeyPress(modifier:"A")), !pause)
            a.presentPrivately(false)
        }
        XCTAssertEqual(dismissals, 2)
    }

    @MainActor func testR42_T05ab_T08_T24_T39_T46_sensitiveAndPause() throws {
        let file = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at:file.deletingLastPathComponent()) }
        let a = ActivityStore(fileURL:file), front = appSample(), back = appSample(2)
        let p = a.privacy, key = KeyPress(modifier:"A")
        try action(p,"enable",["duration":true])
        a.activeSharedMemberIDs=["m"]; a.activeChallengeMemberIDs=["m"]
        for _ in 0..<3 {
            a.beginSensitive(); a.beginSensitive()
            XCTAssertFalse(a.applyFixture(front,receiver:front,key:key))
            a.endSensitive()
            XCTAssertFalse(a.applyFixture(front,receiver:back,key:nil))
            a.endSensitive()
        }
        XCTAssertTrue(a.scores(for:"m").isEmpty && a.challengeScores(for:"m").isEmpty && p.state.apps.isEmpty)
        try action(p,"appPause",["value":true])
        a.beginSensitive(); a.presentPrivately(true)
        XCTAssertFalse(a.applyFixture(front,receiver:front,key:key))
        a.endSensitive()
        XCTAssertTrue(a.applyFixture(front,receiver:front,key:key))
        XCTAssertEqual(a.localToday.presses,1)
        XCTAssertTrue(p.state.apps.isEmpty)
        a.presentPrivately(true,pause:true)
        XCTAssertFalse(a.applyFixture(front,receiver:front,key:key))
        try p.pause(5)
        a.presentPrivately(false)
        XCTAssertFalse(a.applyFixture(front,receiver:front,key:key))
        p.expire(.now.addingTimeInterval(301))
        XCTAssertTrue(p.state.appPaused)
        try action(p,"appPause",["value":false])
        p.stageTestIdentity(back,for:"B")
        try action(p,"exclude",["id":"B"])
        XCTAssertFalse(a.applyFixture(front,receiver:back,key:nil))
        XCTAssertFalse(a.applyFixture(back,receiver:front,key:nil))
        XCTAssertFalse(a.applyFixture(front,receiver:nil,key:nil))
        XCTAssertEqual(a.localToday.mouseClicks?.totalCount ?? 0,0)
        XCTAssertEqual(a.challengeScores(for:"m").first?.leftClicks,0)
        try action(p,"rule",["id":"B","mode":2,"release":true,"short":false])
        XCTAssertTrue(a.applyFixture(front,receiver:nil,key:nil))
        XCTAssertNil(p.state.find(front))
        XCTAssertTrue(a.applyFixture(front,receiver:back,key:nil))
        XCTAssertEqual(a.localToday.mouseClicks?.totalCount,2)
        XCTAssertEqual(p.state.apps[try XCTUnwrap(p.state.find(back))]?.rows[RankDay.key()]?.left,1)
        XCTAssertEqual(a.challengeScores(for:"m").first?.leftClicks,2)
    }

    @MainActor func testR42_T07_T31_T49_fiftySwitchesAndIdentityChanges() throws {
        let day=RankDay.key(), a=appSample(), b=AppIdentity(signing:Data([3]),install:Data([4]),name:a.name)
        let new=AppIdentity(signing:Data([5]),install:a.install,name:"renamed")
        let p=AppPrivacy(persistent:false)
        var policy=AppPolicy(enabled:true,duration:true)
        policy.apps["A"]=LocalApplication(identity:a,mode:3)
        try p.persist(policy)
        var cuts=0
        let key=KeyPress(modifier:"A")
        for n in 0..<50 {
            let app=n%2==0 ? a : b
            XCTAssertTrue(p.accept(front:app,receiver:app,now:.now,cut:{cuts+=1}))
            p.record(day){row,d,s in row.count(key,detail:d,combinations:s)}
        }
        XCTAssertEqual(cuts,50)
        XCTAssertTrue(p.accept(front:nil,receiver:nil,now:.now,cut:{}))
        p.record(day){_,_,_ in XCTFail("Stale target")}
        XCTAssertEqual(p.state.apps["A"]?.rows[day]?.keyCounts?["A"],25)
        let copy=try XCTUnwrap(p.state.find(b))
        XCTAssertEqual(p.state.apps[copy]?.rows[day]?.keys,25)
        XCTAssertNil(p.state.apps[copy]?.rows[day]?.keyCounts)
        for choice in ["wait","protect","different","remove"] {
            let engine=AppPrivacy(persistent:false)
            policy.apps["A"]?.mode=0
            try engine.persist(policy)
            XCTAssertFalse(engine.accept(front:new,receiver:new,now:.now,cut:{}))
            XCTAssertEqual(engine.fault,"identity")
            XCTAssertNil(engine.snapshot([:])["excludedCount"])
            XCTAssertEqual((engine.snapshot(["page":"apps"])["apps"] as? [[String:Any]])?.count, 0)
            if choice=="wait" { XCTAssertFalse(engine.permitted); continue }
            if choice != "protect" {
                XCTAssertThrowsError(try action(engine,"resolve",["id":"A","choice":choice]))
            }
            try action(engine,"resolve",["id":"A","choice":choice,"release":true])
            XCTAssertFalse(engine.permitted)
            try action(engine,"restore")
            XCTAssertEqual(engine.accept(front:new,receiver:new,now:.now,cut:{}),choice != "protect")
            XCTAssertFalse(engine.state.apps.values.contains { $0.mode==3 })
        }
    }

    @MainActor func testR42_T02a_T30_T46b_T50_staticReadingAndActiveMinutes() throws {
        let p=AppPrivacy(persistent:false), a=appSample(), b=appSample(2)
        let day=RankDay.key(), base=try XCTUnwrap(RankDay.date(day)).addingTimeInterval(3600)
        try action(p,"enable",["duration":false])
        func read(_ app:AppIdentity,_ second:Int,_ length:Int, _ input:Int?=nil, _ target:AppIdentity?=nil) {
            for t in 0...length {
                let now=base.addingTimeInterval(Double(second+t))
                XCTAssertTrue(p.accept(front:app,receiver:target ?? app,now:now,cut:{}))
                if t==input { p.record(day){row,_,_ in row.notches += 1} }
            }
        }
        read(a,0,600)
        XCTAssertTrue(p.state.apps.isEmpty)
        try action(p,"duration",["value":true])
        read(a,600,600)
        let aid=try XCTUnwrap(p.state.find(a))
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.focus,600)
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.active,0)
        try action(p,"duration",["value":false]); read(a,1200,600)
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.focus,600)
        try action(p,"duration",["value":true]); read(a,1800,15,3)
        try action(p,"appPause",["value":true]); read(a,1815,10)
        try action(p,"appPause",["value":false]); read(a,1825,15); read(b,1840,20,2)
        let bid=try XCTUnwrap(p.state.find(b))
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.focus,630)
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.active,15)
        XCTAssertEqual(p.state.apps[bid]?.rows[day]?.focus,20)
        XCTAssertEqual(p.state.apps[bid]?.rows[day]?.active,20)
        read(a,1860,60,11,b)
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.focus,690)
        XCTAssertEqual(p.state.apps[aid]?.rows[day]?.active,15)
        XCTAssertEqual(p.state.apps[bid]?.rows[day]?.notches,2)
        XCTAssertEqual(p.state.apps[bid]?.rows[day]?.focus,20)
        try action(p,"rule",["id":aid,"mode":3,"short":true,"star":true,"detail":true])
        try action(p,"forget",["id":aid,"keepExcluded":true])
        XCTAssertEqual(p.state.apps[aid]?.mode,0)
        XCTAssertTrue(p.state.apps[aid]?.rows.isEmpty == true)
        XCTAssertFalse(p.accept(front:a,receiver:a,now:base,cut:{}))
        try action(p,"forget",["id":aid,"keepExcluded":false,"release":true])
        read(a,1920,10)
        let fresh=try XCTUnwrap(p.state.find(a))
        XCTAssertNotEqual(fresh,aid)
        XCTAssertEqual(p.state.apps[fresh]?.mode,2)
        XCTAssertEqual(p.state.apps[fresh]?.star,false)
        XCTAssertEqual(p.state.apps[fresh]?.rows[day]?.focus,10)
    }
}
#endif

#if KMR_FIXTURES
extension KeyMouseRankTests {
    @MainActor func testR42_T12_T17_T18_T21_T23_T29_T45_182Rows() throws {
        let p=AppPrivacy(persistent:false)
        var policy=AppPolicy(enabled:true)
        let dates=(0..<36).map { RankDay.key(Date.now.addingTimeInterval(-86400.0*Double($0))) }
        for i in 0..<7 {
            var app=LocalApplication(identity:appSample(UInt8(i+1)),mode:3,short:true)
            for day in dates.prefix(i==0 ? 35 : (i<=3 ? 25 : 24)) {
                app.rows[day]=AppDay(keys:8,keyCounts:["A":3],shortcuts:["test":2],covered:2)
            }
            policy.apps["\(i)"]=app
        }
        try p.persist(policy)
        func total() -> Int { p.snapshot(["page":"summary"])["rowCount"] as? Int ?? -1 }
        func prepare(_ kind:String,_ from:String,_ to:String,_ count:Int) throws -> [String:Any] {
            var fields:[String:Any]=["type":kind,"from":from,"to":to,"id":"0","revision":p.revision]
            let reply = try action(p,"preview",fields)
            let preview = try XCTUnwrap(reply["preview"] as? [String:Any])
            XCTAssertEqual(preview["count"] as? Int,count)
            fields["token"]=preview["token"]
            return fields
        }
        XCTAssertEqual(total(),182)
        let zero=try prepare("rows",dates[35],dates[35],0)
        XCTAssertThrowsError(try action(p,"delete",zero))
        XCTAssertThrowsError(try prepare("rows",dates[0],dates[1],0))
        let cancelled=try prepare("rows",dates[1],dates[1],1)
        XCTAssertEqual(total(),182)
        let short=try prepare("short",dates[0],dates[0],1)
        let unrelated=appSample(2)
        XCTAssertTrue(p.accept(front:unrelated,receiver:unrelated,now:.now,cut:{}))
        p.record(dates[0]) { row,_,_ in row.left += 1 }
        try action(p,"delete",short)
        XCTAssertNil(p.state.apps["0"]?.rows[dates[0]]?.covered)
        XCTAssertEqual(p.state.apps["0"]?.rows[dates[0]]?.keyCounts?["A"],3)
        XCTAssertEqual(p.state.apps["0"]?.rows[dates[0]]?.keys,8)
        XCTAssertThrowsError(try action(p,"delete",cancelled))
        try p.pause(5)
        let stale=try prepare("short",dates[1],dates[1],1)
        p.expire(.now.addingTimeInterval(301))
        XCTAssertThrowsError(try action(p,"delete",stale))
        XCTAssertEqual(total(),182)
        let old=try prepare("rows",dates[0],dates[0],1)
        p.expire(.now.addingTimeInterval(86400))
        XCTAssertThrowsError(try action(p,"delete",old))
        try action(p,"delete",prepare("rows",dates[0],dates[0],1))
        XCTAssertEqual(total(),181)
        let scoped=try prepare("rows",dates[34],dates[0],34)
        try action(p,"delete",scoped)
        XCTAssertEqual(total(),147)
        XCTAssertThrowsError(try action(p,"delete",scoped))
        XCTAssertEqual(p.state.apps["1"]?.rows[dates[0]]?.left,1)
        let item=try prepare("rows",dates[34],dates[0],0)
        p.lock()
        XCTAssertNil(p.snapshot(["page":"local"])["rowCount"])
        XCTAssertThrowsError(try action(p,"delete",item))
    }

    @MainActor func testR42_T12a_T25a_T35_T48abc_wipeRestoreAndLog() throws {
        for extended in [false,true] {
            let url=makeTempFileURL()
            defer { try? FileManager.default.removeItem(at:url.deletingLastPathComponent()) }
            let a=ActivityStore(fileURL:url), p=a.privacy, day=RankDay.key(), app=appSample()
            a.activeSharedMemberIDs=["m"]; a.activeChallengeMemberIDs=["m"]
            var policy=AppPolicy(enabled:true,duration:true,logging:true)
            policy.apps["a"]=LocalApplication(identity:app,mode:3,short:true)
            try p.persist(policy)
            XCTAssertTrue(a.applyFixture(app,receiver:app,key:KeyPress(modifier:"A")))
            let backup=try a.exportBackupJSON()
            let revision=p.revision
            let fields:[String:Any]=["id":"a","keepExcluded":true,"revision":revision]
            try action(p,"forget",fields)
            XCTAssertThrowsError(try action(p,"forget",fields))
            try action(p,"forget",["id":"a","keepExcluded":false,"release":true])
            try action(p,"logging",["value":false])
            XCTAssertEqual(p.state.changes[day],["exclude":1,"release":1])
            XCTAssertNil(try JSONEncoder().encode(p.state.changes).range(of:Data(app.name.utf8)))
            let x=appSample(3)
            p.stageTestIdentity(x,for:"X")
            try action(p,"exclude",["id":"X"])
            XCTAssertTrue(a.applyFixture(app,receiver:app,key:KeyPress(modifier:"C")))
            try p.pause(15)
            func wipe() -> [String:Any] {["confirmed":true,"revision":p.revision,"extended":extended]}
            XCTAssertThrowsError(try p.wipe(wipe()) { _ in throw PrivacyFailure.incomplete })
            XCTAssertThrowsError(try a.importBackupJSON(backup,mode:.replace))
            try p.wipe(wipe()) { scope in a.clearLocalHistory(extended:scope) }
            XCTAssertEqual(a.scores(for:"m").first?.presses ?? 0,extended ? 0 : 2)
            XCTAssertEqual(a.challengeScores(for:"m").first?.keyTotal ?? 0,extended ? 0 : 2)
            XCTAssertTrue(p.state.excluded && p.state.enabled && p.state.paused)
            XCTAssertFalse(p.state.duration)
            XCTAssertTrue(p.state.changes.isEmpty)
            _ = try a.importBackupJSON(backup,mode:.replace)
            XCTAssertTrue(p.state.apps.values.allSatisfy { $0.rows.isEmpty && $0.mode != 3 && !$0.short })
            XCTAssertEqual(a.scores(for:"m").first?.presses ?? 0,extended ? 0 : 2)
            XCTAssertTrue(p.state.excluded && p.state.paused)
            try p.pause(nil)
            try action(p,"duration",["value":true])
            let start=try XCTUnwrap(RankDay.date(day)).addingTimeInterval(60)
            for offset in 0...600 {
                XCTAssertTrue(p.accept(front:app,receiver:app,now:start.addingTimeInterval(Double(offset)),cut:{}))
            }
            XCTAssertEqual(p.snapshot([:])["rowCount"] as? Int,1)
            let row=try XCTUnwrap(p.state.apps[try XCTUnwrap(p.state.find(app))]?.rows[day])
            XCTAssertEqual(row.focus,600)
            XCTAssertEqual(row.keys,0)
            try action(p,"disable",["clear":true])
            XCTAssertFalse(p.state.enabled || p.state.duration)
            XCTAssertTrue(p.state.excluded)
            XCTAssertEqual(p.snapshot([:])["rowCount"] as? Int,0)
        }
    }

    @MainActor func testR42_T14ab_T26a_T32a_T35a_interruptedReplacement() throws {
        let dir=makeTempFileURL("test-vault")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let v=try PrivacyVault(syntheticDirectory:dir)
        var policy=try v.begin()
        policy.enabled=true; policy.apps["a"]=LocalApplication(identity:appSample(),mode:3,short:true)
        try v.save(&policy)
        XCTAssertThrowsError(try PrivacyVault(syntheticDirectory:dir))
        let location=dir.appendingPathComponent("daily.sealed")
        let bytes=try Data(contentsOf:location)
        XCTAssertThrowsError(try PrivacyVault.decode(bytes,key:Data(repeating:7,count:32)))
        try v.finish(policy)
        v.rejectTestPublication=true
        XCTAssertThrowsError(try v.begin())
        let clean=AppPolicy(globalShort:false,reset:true)
        XCTAssertThrowsError(try v.initialize(clean,replacing:true))
        XCTAssertEqual(try Data(contentsOf:location),bytes)
        v.rejectTestPublication=false
        XCTAssertEqual(try v.begin(),policy)
        v.rejectTestReplacement=true
        XCTAssertThrowsError(try v.initialize(clean,replacing:true))
        XCTAssertEqual(try Data(contentsOf:location),bytes)
        XCTAssertThrowsError(try v.begin())
        v.rejectTestReplacement=false
        try v.initialize(clean,replacing:true)
        try v.finish(clean)
        let p=AppPrivacy(persistent:false)
        try p.persist(v.begin())
        XCTAssertFalse(p.permitted)
        try p.pause(5)
        p.stageTestIdentity(appSample(),for:"a")
        try action(p,"exclude",["id":"a"])
        XCTAssertThrowsError(try action(p,"enable",["duration":false]))
        p.expire(.now.addingTimeInterval(301))
        XCTAssertFalse(p.permitted)
        XCTAssertThrowsError(try action(p,"enable",["duration":false]))
        try action(p,"restore")
        XCTAssertTrue(p.permitted)
        XCTAssertFalse(p.state.enabled)
        try action(p,"enable",["duration":false])
        XCTAssertFalse(p.accept(front:appSample(),receiver:appSample(),now:.now,cut:{}))
        XCTAssertFalse(p.state.globalShort)
    }
}
#endif

#if KMR_FIXTURES
extension KeyMouseRankTests {
    @MainActor func testFrontObservationRequiresCurrentScope() throws {
        let p = AppPrivacy(persistent:false)
        p.syntheticFront = true
        let pid = getpid()
        func attempt() { _ = p.route(mouse:true,target:pid,cut:{}) }
        attempt()
        XCTAssertFalse(p.observingFront)
        try p.persist(AppPolicy(enabled:true))
        attempt()
        XCTAssertTrue(p.observingFront)
        try p.pause(0)
        attempt()
        XCTAssertFalse(p.observingFront)
        try p.pause(nil)
        attempt()
        XCTAssertTrue(p.observingFront)
        p.lock()
        attempt()
        XCTAssertFalse(p.observingFront)
        p.unlock()
        try p.persist(AppPolicy())
        attempt()
        XCTAssertFalse(p.observingFront)
        var onlyExclusion = AppPolicy()
        onlyExclusion.apps["private"] = LocalApplication(identity:appSample(),mode:0)
        try p.persist(onlyExclusion)
        attempt()
        XCTAssertTrue(p.observingFront)
        try p.persist(AppPolicy())
        XCTAssertFalse(p.observingFront)
    }

    @MainActor func testLifetimeCacheAndStaleVerification() throws {
        let me = try XCTUnwrap(LiveProcess.read(getpid()))
        let newer = LiveProcess(pid: me.pid, birth: me.birth + 1)
        let app = appSample()
        var cache = LiveIdentityCache()
        cache.put(me, identity: nil, now: 0)
        XCTAssertNotNil(cache.lookup(me, now: 4_999_999_999))
        XCTAssertNil(cache.lookup(me, now: 5_000_000_000))
        XCTAssertNil(cache.lookup(newer, now: 1))
        cache.put(me, identity: app, now: 0)
        XCTAssertEqual(cache.lookup(me, now: 59_999_999_999)?.identity, app)
        XCTAssertNil(cache.lookup(me, now: 60_000_000_000))
        let p = AppPrivacy(persistent: false)
        try p.persist(AppPolicy(enabled:true))
        let task = LiveVerification(process: me, revision:p.revision, url:nil)
        XCTAssertFalse(p.verified(LiveVerification(process:newer,revision:p.revision,url:nil),identity:app))
        try p.pause(0)
        XCTAssertFalse(p.verified(task, identity:app))
        try p.pause(nil)
        XCTAssertFalse(p.verified(task, identity:app))
        p.syntheticFront = true
        guard case let .verify(_, tasks) = p.route(mouse:true,target:me.pid,cut:{}) else { return XCTFail() }
        let obsolete = try XCTUnwrap(tasks.first)
        p.simulateFrontSwitch()
        p.simulateFrontSwitch()
        XCTAssertFalse(p.verified(obsolete,identity:app))
        guard case let .verify(_, again) = p.route(mouse:true,target:me.pid,cut:{}) else { return XCTFail() }
        let fresh = try XCTUnwrap(again.first)
        XCTAssertTrue(p.verified(fresh,identity:nil))
        for _ in 0..<100 {
            guard case .accepted = p.route(mouse:true,target:me.pid,cut:{}) else { return XCTFail() }
        }
        XCTAssertTrue(p.state.apps.isEmpty)
        var policy = p.state
        policy.apps["exclude"] = LocalApplication(identity: app, mode: 0)
        try p.persist(policy)
        XCTAssertFalse(p.verified(fresh,identity:app))
        guard case let .verify(_, second) = p.route(mouse:true,target:me.pid,cut:{}) else { return XCTFail() }
        XCTAssertTrue(p.verified(try XCTUnwrap(second.first),identity:nil))
        guard case .denied = p.route(mouse:true,target:me.pid,cut:{}) else { return XCTFail() }
        var days = BeijingDayCache()
        for offset in [0, 1, -1, 366, -366, 0] {
            let date = Date.now.addingTimeInterval(86400 * Double(offset))
            XCTAssertEqual(days.key(date),RankDay.key(date))
        }
    }

    @MainActor private func watch(_ p: AppPrivacy, _ op: String, _ point: Double, id: String? = nil,
                                  kind: Int = 2, available: Bool = true) throws {
        var q:[String:Any] = ["page":"tasks","action":"task","op":op,"kind":kind,
                              "confirmed":true,"revision":p.revision]
        q["id"] = id ?? p.state.taskDraft?.id
        try p.taskCommand(q,available:available,at:point)
    }

    @MainActor func testTaskClockFilterBoundaryAndTotals() throws {
        let file=makeTempFileURL()
        defer { try? FileManager.default.removeItem(at:file.deletingLastPathComponent()) }
        let a=ActivityStore(fileURL:file), p=a.privacy, normal=appSample(), secret=appSample(2)
        var policy=AppPolicy()
        policy.apps["x"]=LocalApplication(identity:secret,mode:0)
        try p.persist(policy)
        let key=KeyPress(modifier:"A")
        XCTAssertThrowsError(try watch(p,"start",0,available:false))
        XCTAssertThrowsError(try watch(p,"start",0,kind:8))
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:key))
        try watch(p,"start",100)
        let id=try XCTUnwrap(p.state.taskDraft?.id)
        XCTAssertThrowsError(try watch(p,"start",101))
        XCTAssertFalse(a.applyFixture(secret,receiver:normal,key:key))
        XCTAssertFalse(a.applyFixture(normal,receiver:secret,key:nil))
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:key))
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:nil))
        a.fixtureMouseBurst(at:.now)
        try watch(p,"pause",102.5)
        let paused=p.state.taskDraft
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:key))
        a.fixtureMouseBurst(at:.now)
        XCTAssertEqual(paused,p.state.taskDraft)
        XCTAssertThrowsError(try watch(p,"resume",110,id:"stale"))
        try watch(p,"resume",130)
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:key))
        try watch(p,"finish",133.5)
        XCTAssertThrowsError(try watch(p,"finish",133.5,id:id))
        let r=try XCTUnwrap(p.state.taskHistory?.first)
        XCTAssertNil(p.state.taskDraft)
        XCTAssertEqual(r.seconds,6,accuracy:0.001)
        XCTAssertEqual([r.keys,r.left,r.right,r.middle,r.pauses,r.notches],[2,1,1,1,1,2])
        XCTAssertGreaterThan(r.meters,0)
        XCTAssertEqual(p.state.apps.count,1)
        XCTAssertFalse(p.state.enabled)
        for page in ["home","summary","apps","local","detail","sharing","compare"] {
            let bytes=try JSONSerialization.data(withJSONObject:p.snapshot(["page":page]))
            XCTAssertNil(bytes.range(of:Data(id.utf8)))
        }
        for bytes in [try a.exportBackupJSON(),Data(a.exportSummaryCSV().utf8),try JSONEncoder().encode(a.scores(for:"user"))] {
            XCTAssertNil(bytes.range(of:Data(id.utf8)))
        }
        let detail=p.snapshot(["page":"tasks","receiptId":id])
        XCTAssertEqual((detail["receipt"] as? [String:Any])?["clicks"] as? Int,3)
        XCTAssertNil(detail["groups"])
    }

    @MainActor func testTaskClockLockRecoveryAndDeletion() throws {
        let dir=makeTempFileURL("watch-vault")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let p=try AppPrivacy(testDirectory:dir), now=ProcessInfo.processInfo.systemUptime
        try watch(p,"start",now)
        p.countTask { $0.keys+=5 }
        p.scheduleFlush()
        p.lock()
        XCTAssertFalse(p.timingTask)
        XCTAssertNil(p.snapshot(["page":"tasks"])["draftTask"])
        p.unlock()
        XCTAssertEqual(p.state.taskDraft?.keys,5)
        XCTAssertTrue(p.state.taskDraft?.interrupted == true)
        try watch(p,"resume",now+100)
        try p.pause(0)
        XCTAssertFalse(p.timingTask)
        XCTAssertThrowsError(try watch(p,"resume",now+200))
        try p.pause(nil)
        XCTAssertFalse(p.timingTask)
        try watch(p,"finish",now+201)
        let id=try XCTUnwrap(p.state.taskHistory?.first?.id)
        try watch(p,"start",now+202)
        p.countTask { $0.left+=4 }
        p.finish()
        let restored=try p.restartFixture()
        XCTAssertFalse(restored.timingTask)
        XCTAssertEqual(restored.state.taskDraft?.left,4)
        XCTAssertEqual(restored.state.taskHistory?.count,1)
        try watch(restored,"resume",now)
        try action(restored,"reset")
        XCTAssertFalse(restored.timingTask)
        XCTAssertNil(restored.snapshot(["page":"tasks"])["draftTask"])
        try action(restored,"restore")
        XCTAssertEqual(restored.state.taskDraft?.left,4)
        XCTAssertEqual(restored.state.taskHistory?.count,1)
        try watch(restored,"delete",now+203,id:id)
        XCTAssertEqual(restored.state.taskHistory?.count,0)
        XCTAssertThrowsError(try watch(restored,"delete",now+203,id:id))
        try watch(restored,"discard",now+204)
        for i in 0..<12 {
            try watch(restored,"start",Double(i))
            try watch(restored,"finish",Double(i+1))
        }
        XCTAssertEqual((restored.snapshot(["page":"tasks","offset":10])["tickets"] as? [[String:Any]])?.count,2)
        try watch(restored,"start",now)
        try watch(restored,"clear",now)
        XCTAssertTrue(restored.timingTask)
        XCTAssertNil(restored.state.taskHistory)
        try restored.wipe(["confirmed":true,"extended":false,"revision":restored.revision]) { _ in }
        XCTAssertNil(restored.state.taskDraft)
        XCTAssertFalse(restored.timingTask)
        restored.finish()
    }


    @MainActor func testTaskReviewExclusionAcrossHideAndReopen() throws {
        let dir=makeTempFileURL("exclusion-watch")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let a=ActivityStore(fileURL:dir), blocked=appSample(2), normal=appSample()
        var policy=AppPolicy(enabled:true)
        policy.apps["secret"]=LocalApplication(identity:blocked,mode:0)
        try a.privacy.persist(policy)
        try a.fixtureWatchAvailable(true)
        defer { try? a.fixtureWatchAvailable(false) }
        let now=ProcessInfo.processInfo.systemUptime
        try watch(a.privacy,"start",now)
        try action(a.privacy,"appPause",["value":true])
        XCTAssertTrue(a.privacy.timingTask)
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:KeyPress(modifier:"A")))
        XCTAssertFalse(a.applyFixture(blocked,receiver:normal,key:KeyPress(modifier:"B")))
        a.presentPrivately(true)
        XCTAssertFalse(a.privacy.timingTask)
        a.presentPrivately(false)
        XCTAssertFalse(a.privacy.timingTask)
        try watch(a.privacy,"resume",now)
        XCTAssertFalse(a.applyFixture(normal,receiver:blocked,key:KeyPress(modifier:"B")))
        XCTAssertTrue(a.applyFixture(normal,receiver:normal,key:KeyPress(modifier:"A")))
        try watch(a.privacy,"finish",now+1)
        XCTAssertEqual(a.privacy.state.taskHistory?.last?.keys,2)
        let p=try AppPrivacy(testDirectory:dir.deletingLastPathComponent().appendingPathComponent("fixture"))
        try p.persist(a.privacy.state)
        p.finish()
        let restored=try p.restartFixture()
        XCTAssertFalse(restored.accept(front:blocked,receiver:blocked,now:.now,cut:{}))
        XCTAssertEqual(restored.state.taskHistory?.last?.keys,2)
        restored.finish()
    }

    @MainActor func testTaskReviewSettlementAndFiltering() throws {
        let p=AppPrivacy(persistent:false)
        var policy=AppPolicy()
        let d="2024-01-01"
        policy.taskHistory=[
            TaskReceipt(id:"a",kind:1,number:1,day:"2023-12-31",end:d,seconds:900,keys:120,left:8,middle:1,right:3),
            TaskReceipt(id:"b",kind:4,number:2,day:d,end:d,seconds:300,keys:30,left:3,interrupted:true)
        ]
        policy.taskDraft=TaskReceipt(id:"draft",kind:0,number:3,day:d,keys:500)
        try p.persist(policy)
        var f=TaskReview.Filter(period:"custom",from:d,to:d,cats:[1,4],len:0,longest:false,segment:0)
        func read(_ ids:[String]?=nil, _ target:String?=nil) throws -> [String:Any] {
            try TaskReview(history:p.state.taskHistory!,draftID:"draft",today:d,
                request:.init(taskFilter:f,taskIds:ids,receiptId:target,offset:0)).read()
        }
        let response=try read(["a","b"],"b")
        let a=try XCTUnwrap(response["taskSummary"] as? [String:Any])
        XCTAssertEqual(a["count"] as? Int,2)
        XCTAssertEqual(a["keys"] as? Int,150)
        XCTAssertEqual(a["clicks"] as? Int,15)
        XCTAssertEqual(a["seconds"] as? Double,1200)
        XCTAssertEqual((a["groups"] as? [[String:Any]])?.first?["seconds"] as? Double,900)
        XCTAssertEqual(response["previousTicket"] as? String,"a")
        XCTAssertNil(response["nextTicket"])
        XCTAssertEqual((response["receipt"] as? [String:Any])?["interrupted"] as? Bool,true)
        for ids in [["a"],["a","a"],["a","missing"],["b","draft"]] { XCTAssertThrowsError(try read(ids)) }
        f.cats=[4]
        XCTAssertThrowsError(try read(["a","b"]))
        f.from="2023-12-31"; f.to=f.from; f.cats=[]
        XCTAssertEqual((try read()["taskSummary"] as? [String:Any])?["count"] as? Int,0)
        f.to="2024-01-02"; XCTAssertThrowsError(try read())
        f.to="2023-12-30"; XCTAssertThrowsError(try read())
        f.period="week"
        XCTAssertEqual((try read()["taskSummary"] as? [String:Any])?["from"] as? String,d)
        var invalid=policy.taskHistory!
        invalid.append(invalid[0])
        XCTAssertThrowsError(try TaskReview.validate(invalid,draftID:nil,today:d))
        invalid.removeLast()
        invalid[0].end="2023-02-29"
        XCTAssertThrowsError(try TaskReview.validate(invalid,draftID:nil,today:d))
        invalid[0].end=d;invalid[0].meters = .infinity
        XCTAssertThrowsError(try TaskReview.validate(invalid,draftID:nil,today:d))
    }

    @MainActor func testTaskReviewRollbackAndInvalidPreference() throws {
        let dir=makeTempFileURL("pref-watch")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let p=try AppPrivacy(testDirectory:dir)
        let now=ProcessInfo.processInfo.systemUptime
        try p.taskCommand(["action":"task","page":"tasks","confirmed":true,"revision":p.revision,
                           "op":"favorites","mask":16],available:true,at:now)
        try watch(p,"start",now)
        try watch(p,"finish",now+1)
        var copy=p.state
        copy.taskDraft=TaskReceipt(id:"future",kind:1,number:2,day:"2099-12-31",keys:7)
        try p.persist(copy)
        XCTAssertThrowsError(try watch(p,"finish",now+2))
        XCTAssertThrowsError(try watch(p,"resume",now+2))
        XCTAssertEqual(p.state.taskDraft?.keys,7)
        XCTAssertFalse(p.timingTask)
        p.finish()
        let file=dir.appendingPathComponent("task-favorites-v1.sealed")
        XCTAssertTrue(FileManager.default.fileExists(atPath:file.path))
        try Data("invalid".utf8).write(to:file)
        let restored=try p.restartFixture()
        let snapshot=restored.snapshot(["page":"tasks"])
        XCTAssertEqual(snapshot["taskFavorites"] as? Int,0)
        XCTAssertEqual(snapshot["taskCount"] as? Int,1)
        XCTAssertEqual(restored.state.taskDraft?.id,"future")
        restored.finish()
    }

    @MainActor func testTaskReviewPagesAndBands() throws {
        let lengths=[0.0,0.9,1,899,900,1800,3600,3600]
        let rows=(0..<2300).map { i in
            TaskReceipt(id:"r\(i)",kind:i%8,number:i+1,day:"2024-01-01",end:"2024-01-01",
                        seconds:lengths[i%8],keys:1,left:2)
        }
        func read(_ count:Int, _ band:Int=0, _ maxOnly:Bool=false, _ id:String?=nil) throws -> [String:Any] {
            let f=TaskReview.Filter(period:"all",cats:[],len:band,longest:maxOnly,segment:0)
            return try TaskReview(history:Array(rows.prefix(count)),draftID:nil,today:"2024-04-02",
                request:.init(taskFilter:f,taskIds:nil,receiptId:id,offset:99999)).read()
        }
        for (i,expected) in [8,4,1,1,2].enumerated() {
            XCTAssertEqual((try read(8,i)["taskSummary"] as? [String:Any])?["count"] as? Int,expected)
        }
        XCTAssertEqual((try read(8,0,true)["taskSummary"] as? [String:Any])?["ties"] as? Int,2)
        let last=try read(23)
        XCTAssertEqual(last["offset"] as? Int,20)
        XCTAssertEqual((last["tickets"] as? [[String:Any]])?.count,3)
        let page=try read(23,0,false,"r13")
        XCTAssertEqual(page["offset"] as? Int,0)
        XCTAssertEqual(page["nextTicket"] as? String,"r12")
        XCTAssertEqual(try read(23,0,false,"r12")["offset"] as? Int,10)
        let long=try read(2300), a=try XCTUnwrap(long["taskSummary"] as? [String:Any])
        XCTAssertEqual(a["count"] as? Int,2300)
        XCTAssertEqual(a["clicks"] as? Int,4600)
        XCTAssertEqual((long["tickets"] as? [[String:Any]])?.count,10)
        XCTAssertEqual((a["trend"] as? [[String:Any]])?.count,31)
        XCTAssertEqual(a["segments"] as? Int,3)
    }

    @MainActor func testTaskReviewProtectedFavoritesRepeatAndWipe() throws {
        for extended in [false,true] {
            let dir=makeTempFileURL("review-vault")
            defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
            var p=try AppPrivacy(testDirectory:dir)
            let now=ProcessInfo.processInfo.systemUptime
            let page=["page":"tasks","timerOnly":true] as [String:Any]
            try p.taskCommand(["action":"task","page":"tasks","confirmed":true,"revision":p.revision,
                               "op":"favorites","mask":18],available:true,at:now)
            try watch(p,"start",now)
            p.countTask { $0.keys=99 }
            try watch(p,"finish",now+1)
            let old=try XCTUnwrap(p.state.taskHistory?.last)
            try watch(p,"repeat",now+2,id:old.id)
            XCTAssertEqual(p.state.taskDraft?.kind,old.kind)
            XCTAssertEqual(p.state.taskDraft?.keys,0)
            XCTAssertNotEqual(p.state.taskDraft?.id,old.id)
            XCTAssertThrowsError(try watch(p,"repeat",now+2,id:old.id))
            let stale:[String:Any]=["page":"tasks","action":"task","op":"clear","confirmed":true,"revision":p.revision]
            try watch(p,"finish",now+3)
            XCTAssertThrowsError(try p.taskCommand(stale,available:true,at:now+3))
            let removed=try XCTUnwrap(p.state.taskHistory?.last)
            try watch(p,"delete",now+3,id:removed.id)
            try watch(p,"start",now+4)
            XCTAssertEqual(p.state.taskDraft?.number,removed.number)
            XCTAssertNotEqual(p.state.taskDraft?.id,removed.id)
            try watch(p,"finish",now+5)
            XCTAssertThrowsError(try watch(p,"repeat",now+6,id:removed.id))
            XCTAssertThrowsError(try watch(p,"delete",now+6,id:removed.id))
            XCTAssertThrowsError(try watch(p,"clear",now+6,available:false))
            try watch(p,"start",now)
            p.lock(); XCTAssertNil(p.snapshot(page)["taskFavorites"]);p.unlock()
            XCTAssertFalse(p.timingTask)
            try watch(p,"clear",now)
            XCTAssertNil(p.snapshot(["page":"home"])["taskFavorites"])
            XCTAssertNil(p.snapshot(page)["tickets"])
            p.finish();p=try p.restartFixture()
            XCTAssertEqual(p.snapshot(page)["taskFavorites"] as? Int,18)
            try action(p,"reset");try action(p,"restore")
            XCTAssertNotNil(p.state.taskDraft)
            XCTAssertEqual(p.snapshot(page)["taskFavorites"] as? Int,18)
            try p.wipe(["confirmed":true,"extended":extended,"revision":p.revision]) { _ in }
            p.finish();p=try p.restartFixture()
            XCTAssertNil(p.state.taskDraft)
            XCTAssertEqual(p.snapshot(page)["taskFavorites"] as? Int,0)
            p.finish()
        }
    }

    @MainActor func testTaskClockDayChangeAndStaleConfirmations() throws {
        let p=AppPrivacy(persistent:false)
        try watch(p,"start",100)
        p.countTask { $0.keys+=1 }
        let version=p.revision
        p.expire(.now.addingTimeInterval(86400))
        p.countTask { $0.keys+=2 }
        let stale:[String:Any]=["page":"tasks","action":"task","op":"finish","confirmed":true,
                                "revision":version,"id":try XCTUnwrap(p.state.taskDraft?.id)]
        XCTAssertThrowsError(try p.taskCommand(stale,available:true,at:102))
        try watch(p,"finish",103)
        XCTAssertEqual(p.state.taskHistory?.first?.keys,3)
        XCTAssertEqual(p.state.taskHistory?.first?.seconds,3)
        let clean = try JSONEncoder().encode(p.state.taskHistory)
        XCTAssertNil(clean.range(of:Data("keyCounts".utf8)))
        XCTAssertNil(clean.range(of:Data("timestamp".utf8)))
    }

    @MainActor func testComparisonCoverageAfterUnknownAttribution() throws {
        let p = AppPrivacy(persistent:false), app = appSample(), start = Date()
        try p.persist(AppPolicy(enabled:true))
        for delta in [1,2] {
            let now = start.addingTimeInterval(86400 * Double(delta)), day = RankDay.key(now)
            p.expire(now)
            XCTAssertTrue(p.accept(front:app,receiver:app,now:now,cut:{}))
            p.record(day) { row,_,_ in row.keys += 1 }
            XCTAssertEqual(p.state.apps.values.first?.rows[day]?.partial,false)
            for _ in 0..<10 {
                XCTAssertTrue(p.accept(front:delta==1 ? nil : app,receiver:nil,now:now,cut:{}))
                p.record(day) { _,_,_ in XCTFail("Unknown receiver must not get a row") }
            }
            XCTAssertEqual(p.state.apps.count,1)
            XCTAssertEqual(p.state.apps.values.first?.rows[day]?.partial,true)
            XCTAssertEqual(p.state.apps.values.first?.rows[day]?.keys,1)
        }
    }

    @MainActor func testWeeklyReadAndExportScope() throws {
        let url = makeTempFileURL()
        defer { try? FileManager.default.removeItem(at:url.deletingLastPathComponent()) }
        var day = DailyActivity()
        day.presses = 39
        day.keys = ["A":39]
        day.mouseClicks = MouseClicks(left:1,right:3,middle:2)
        var external = day
        external.presses = 500
        external.keys = ["Z":500]
        let date = "2024-01-01"
        let device = ExternalDeviceSnapshot(deviceId:"test",label:"External",importedAt:"2024-01-02",days:[date:external])
        try JSONSerialization.data(withJSONObject:[
            "days": JSONSerialization.jsonObject(with:JSONEncoder().encode([date:day])),
            "externalDevices":JSONSerialization.jsonObject(with:JSONEncoder().encode(["test":device]))
        ]).write(to:url)
        let store = ActivityStore(fileURL:url)
        let result = try store.weeklyRead(["rangeStart":date,"rangeEnd":"2024-01-07"])
        let days = try XCTUnwrap(result["days"] as? [String:[String:Any]])
        XCTAssertEqual(days.count,1)
        XCTAssertEqual(days[date]?["keys"] as? Int,39)
        XCTAssertEqual(days[date]?["clicks"] as? Int,6)
        XCTAssertNil(days[date]?["notches"])
        let packet = try store.weeklyProjection(date,"2024-01-07")
        let data = try XCTUnwrap(JSONSerialization.jsonObject(with:packet) as? [String:Any])
        XCTAssertEqual(Set(data.keys),["template","from","to","days","en","platform","partial","totals"])
        let totals = try XCTUnwrap(data["totals"] as? [String:[String:Int]])
        XCTAssertEqual(totals["keys"],["value":39,"days":1])
        XCTAssertEqual(data["partial"] as? Bool,true)
        XCTAssertThrowsError(try store.weeklyProjection(date,"2024-01-06"))
        XCTAssertThrowsError(try store.weeklyRead(["rangeStart":date,"rangeEnd":"2025-01-01"]))
    }

    @MainActor func testComparisonBoundsAndProjection() throws {
        let dir = makeTempFileURL("compare")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let p = try AppPrivacy(testDirectory:dir)
        var policy = AppPolicy(enabled:true)
        let full = AppDay(keys:8, focus:12, active:0, keyCounts:["A":3], shortcuts:["test":2], covered:2, partial:true)
        policy.apps["a"] = LocalApplication(identity:appSample(), mode:3, short:true,
            rows:["2023-12-31":full,"2024-01-01":full,"2024-12-31":AppDay()])
        policy.apps["b"] = LocalApplication(identity:appSample(2), mode:0, rows:["2024-01-01":full])
        policy.apps["private"] = LocalApplication(identity:appSample(3), mode:0)
        try p.persist(policy)
        XCTAssertFalse(p.state.archives?.isEmpty ?? true)
        let original = p.state
        let query:[String:Any] = ["action":"read","page":"compare","compareIds":["a"],
                                  "rangeStart":"2024-01-01","rangeEnd":"2024-12-31"]
        func read(_ patch:[String:Any] = [:]) throws -> [[String:Any]] {
            try XCTUnwrap(p.snapshot(query.merging(patch) { _,new in new })["apps"] as? [[String:Any]])
        }
        let one = try read(["page":"reverse","weeklyKey":"A"])
        XCTAssertEqual(one.count,1)
        let selected = try XCTUnwrap(one.first?["rows"] as? [[String:Any]])
        XCTAssertEqual(selected.count,1)
        XCTAssertEqual(Set(selected[0].keys),["date","value"])
        XCTAssertEqual(selected[0]["value"] as? Int,3)
        XCTAssertTrue(try read(["page":"reverse","weeklyKey":"B"]).isEmpty)
        let apps = try read()
        XCTAssertEqual(apps.compactMap { $0["id"] as? String }, ["a","b"])
        XCTAssertEqual(Set(apps[0].keys), ["id","name","rows","mode"])
        XCTAssertEqual((apps[1]["rows"] as? [[String:Any]])?.count,0)
        let rows = try XCTUnwrap(apps[0]["rows"] as? [[String:Any]])
        XCTAssertEqual(rows.count,2)
        let row = try XCTUnwrap(rows.first { $0["date"] as? String == "2024-01-01" })
        XCTAssertEqual(Set(row.keys),["date","keys","left","right","middle","meters","notches","scroll","focus","active","partial"])
        XCTAssertEqual(row["partial"] as? Bool,true)
        XCTAssertEqual(row["active"] as? Int,0)
        XCTAssertNil(rows.first { $0["date"] as? String == "2024-12-31" }?["focus"])
        for ids in [[],["unknown"]] {
            XCTAssertTrue(try read(["compareIds":ids]).allSatisfy { ($0["rows"] as? [[String:Any]])?.isEmpty == true })
        }
        for patch:[String:Any] in [["compareIds":["a","a"]],["compareIds":["a","b","c","d","e"]],
            ["rangeStart":"2023-12-31"],["rangeStart":"2024-02-30"],["rangeEnd":"9999-12-31"],
            ["rangeStart":"2025-01-01"],["currentDay":true],["action":"other"],["rangeEnd":NSNull()]] {
            XCTAssertTrue(try read(patch).isEmpty)
        }
        XCTAssertEqual(p.state,original)
        var blocked = original
        blocked.recovery = true
        try p.persist(blocked)
        XCTAssertTrue(try read().isEmpty)
    }

    @MainActor func testPeriodicVaultBarrierAndFailure() throws {
        let dir = makeTempFileURL("pending")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let p = try AppPrivacy(testDirectory:dir)
        let a = appSample(), day = RankDay.key()
        try p.persist(AppPolicy(enabled:true))
        func record() {
            XCTAssertTrue(p.accept(front:a,receiver:a,now:.now,cut:{}))
            p.record(day) { row,_,_ in row.keys += 1 }
        }
        record()
        p.scheduleFlush()
        for _ in 0..<1000 { record() }
        p.lock()
        p.unlock()
        XCTAssertEqual(p.state.apps.values.first?.rows[day]?.keys,1001)
        record()
        p.scheduleFlush()
        try p.wipe(["revision":p.revision,"confirmed":true,"extended":false]) { _ in }
        p.lock()
        p.unlock()
        XCTAssertTrue(p.state.apps.values.allSatisfy { $0.rows.isEmpty })
        record()
        try FileManager.default.removeItem(at:dir.appendingPathComponent("daily.sealed"))
        p.scheduleFlush()
        p.flush()
        XCTAssertTrue(p.failed && p.blocked)
        XCTAssertFalse(p.accept(front:a,receiver:a,now:.now,cut:{}))
    }

    @MainActor func testPacedInputPumpAndExactDistance() async throws {
        for rate in [100, 1000] {
            let url = makeTempFileURL()
            defer { try? FileManager.default.removeItem(at:url.deletingLastPathComponent()) }
            let store = ActivityStore(fileURL:url)
            try store.privacy.persist(AppPolicy(enabled:true,duration:true))
            let seconds = 3
            let cpu = clock(), start = ProcessInfo.processInfo.systemUptime
            try await store.runSyntheticMotion(appSample(), rate:rate, seconds:seconds)
            let elapsed = ProcessInfo.processInfo.systemUptime - start
            let usage = Double(clock()-cpu) / Double(CLOCKS_PER_SEC) * 100 / elapsed
            print("KMR_PERF pump rate=\(rate) wall=\(elapsed) core=\(usage) points=\(store.fixtureDistance)")
            XCTAssertEqual(store.fixtureDistance,Double(rate * seconds))
            let row = try XCTUnwrap(store.privacy.state.apps.values.first?.rows[RankDay.key()])
            XCTAssertGreaterThan(row.meters,0)
            XCTAssertEqual(row.keys,0)
            XCTAssertNil(row.keyCounts)
        }
    }

    @MainActor func testR42_T16_highRateAndDenseHistory() throws {
        let dir=makeTempFileURL("history")
        defer { try? FileManager.default.removeItem(at:dir.deletingLastPathComponent()) }
        let v=try PrivacyVault(syntheticDirectory:dir)
        var state=try v.begin()
        state.enabled=true
        let dates=(100..<1926).map { RankDay.key(Date.now.addingTimeInterval(-86400.0*Double($0))) }
        for i in 1...200 {
            var app=LocalApplication(identity:appSample(UInt8(i)))
            for d in dates { app.rows[d]=AppDay(keys:i,left:i) }
            state.apps["a\(i)"]=app
        }
        let day=RankDay.key()
        try v.save(&state)
        try v.finish(state)
        let start=ProcessInfo.processInfo.systemUptime
        state=try v.begin()
        let opened=ProcessInfo.processInfo.systemUptime
        XCTAssertEqual(state.historicalCounts.values.reduce(0,+),365200)
        XCTAssertTrue(state.apps.values.allSatisfy { $0.rows.isEmpty })
        let manifest=state.archives
        let p=AppPrivacy(persistent:false)
        try p.persist(state)
        let app=appSample(3)
        let key=KeyPress(modifier:"A")
        let before=ProcessInfo.processInfo.systemUptime
        for _ in 0..<100 {
            XCTAssertTrue(p.accept(front:app,receiver:app,now:.now,cut:{}))
            for _ in 0..<1000 { p.record(day) { row,d,s in row.count(key,detail:d,combinations:s) } }
            p.endSegment()
            p.record(day) { _,_,_ in XCTFail("No receiver after boundary") }
        }
        let counted=ProcessInfo.processInfo.systemUptime
        XCTAssertEqual(p.state.apps["a3"]?.rows[day]?.keys,100000)
        let home=p.snapshot(["page":"home"])
        let queried=ProcessInfo.processInfo.systemUptime
        XCTAssertEqual(home["rowCount"] as? Int,365201)
        XCTAssertEqual((home["apps"] as? [[String:Any]])?.count,1)
        state=p.state
        try v.save(&state)
        XCTAssertEqual(state.archives,manifest)
        for _ in 0..<10 {
            v.suspend()
            state=try v.reopen(generation:state.generation)
            XCTAssertEqual(state.apps["a3"]?.rows[day]?.keys,100000)
        }
        try v.finish(state)
        print("T16_MAC ms open=\(Int((opened-start)*1000)) input=\(Int((counted-before)*1000)) home=\(Int((queried-counted)*1000)) histories=365200 count=100000 reloads=10")
    }
}
#endif
