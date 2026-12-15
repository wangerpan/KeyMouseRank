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
        let file = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("insight_cases.json")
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
