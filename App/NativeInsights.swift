import SwiftUI

private typealias IM = InsightMetrics
private typealias AppRecord = InsightMetrics.Application
private typealias Reading = InsightMetrics.Snapshot
private func tr(_ cn:String,_ en:String) -> String { L10n.t(cn,en) }
private func keyLabel(_ key:String) -> String { LocalizedKeyName.display(key) }
private let measures = [
    "keys":("按键次数","Key presses"), "clicks":("鼠标点击","Clicks"), "meters":("光标移动","Cursor"),
    "left":("左键","Left"), "middle":("中键","Middle"), "right":("右键","Right"),
    "notches":("滚轮格数","Wheel"), "scroll":("连续滚动","Continuous scroll"),
    "active":("输入活跃","Active time"), "focus":("前台停留","Foreground")
]
private func metricTitle(_ name:String) -> String {
    guard let label = measures[name] else { return keyLabel(String(name.dropFirst(4))) }
    return tr(label.0,label.1)
}
private func number(_ n:Double) -> String {
    n > 0 && n < 0.01 ? "<0.01" : n.formatted(.number.precision(.fractionLength(0...2)))
}
private func reading(_ n:Double?, _ metric:String) -> String {
    guard let n else { return tr("未记录","Not recorded") }
    if metric == "focus" || metric == "active" {
        if n > 0 && n < 1 { return tr("不足 1 秒","< 1s") }
        let sec = Int(min(n,1e12))
        return String(format:"%02d:%02d:%02d",sec/3600,sec/60%60,sec%60)
    }
    let unit = ["meters":tr("米","m"),"scroll":tr("点","pts"),"notches":tr("格","notches")][metric] ?? tr("次","")
    return number(n) + (unit.isEmpty ? "" : " " + unit)
}
private func signed(_ value:Double) -> String { (value < 0 ? "−" : value > 0 ? "+" : "") + number(abs(value)) }
struct BuddyLabel: Decodable {
    let id:String, zh:String, en:String
    let line:[String], hello:[String]
    var name:String { tr(zh,en) }
    static let catalog: [String:BuddyLabel] = {
        guard let url = Bundle.main.url(forResource:"insightBuddies",withExtension:"json"),
              let bytes = try? Data(contentsOf:url),
              let map = try? JSONDecoder().decode([String:BuddyLabel].self,from:bytes) else { return [:] }
        return map
    }()
}
private struct InsightState {
    var q: IM.Query
    var metric = "keys"
    var search = "", category = "", bucket = "day", sort = "total"
    var stars = false
    var mode = -1, tab = 0, sign = 0, size = 7, cursor = -1
    var focus: String?
    init(_ page:String, id:String? = nil, metric:String? = nil) {
        q = IM.Query(page:page,id:id,period:page == "compare" ? "d30":"today",scan:page == "keyWeek")
        self.metric = metric ?? (page == "reverse" ? "left":"keys")
        if page == "compare", let id { q.ids = [id] }
    }
}

struct NativeInsights: View {
    let activity: ActivityStore
    let friends: FriendsStore
    let controller: AppController
    let theme: AppTheme
    let route: PrivacyRoute
    @State private var state: InsightState
    @State private var trail = [InsightState]()
    @State private var snapshot: Reading?
    @State private var loadedQuery: IM.Query?
    @State private var chart: IM.Board?
    @State private var retry = 0
    @State private var error = ""
    @State private var invalid = false
    @State private var busy = false
    @State private var restoring: String?
    @State private var generation = 0
    @State private var journalReveal = false
    @FocusState private var focused: String?
    private var page:String { state.q.page }
    private var metric:String { state.metric }
    private var loaded: Bool {
        guard let snapshot, loadedQuery == state.q, canRead else { return false }
        return snapshot.revision == activity.privacy.revision && (snapshot.history == nil || snapshot.history == activity.historyRevision)
    }
    private var today:String { loaded ? (snapshot?.today ?? RankDay.key()) : RankDay.key() }
    private var week:IM.Week { IM.Week(today,state.q.pinned) }
    private var range:(String,String) { state.q.dates(today) }
    private var canRead:Bool {
        !activity.presentation && !activity.sessionHidden && controller.workspace.privacy?.navigationID == route.navigationID
    }

    init(activity:ActivityStore, friends:FriendsStore, controller:AppController, theme:AppTheme, route:PrivacyRoute) {
        self.activity = activity; self.friends = friends; self.controller = controller; self.theme = theme; self.route = route
        let previous = controller.workspace.returningInsight as? (InsightState,[InsightState])
        var initial = InsightState(route.page,id:route.id,metric:route.metric)
        if let day = route.journalDay { initial.q.selectJournalDay(day) }
        _state = State(initialValue:previous?.0 ?? initial)
        _trail = State(initialValue:previous?.1 ?? [])
        _restoring = State(initialValue:previous?.0.focus)
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment:.leading,spacing:16) {
                    Color.clear.frame(height:0).id("insights-top")
                    if state.q.isWeekly {
                        if route.journalDay != nil {
                            Text(tr("已切换到整周 · 北京时间","Showing the full Beijing week")).font(.callout).foregroundStyle(.secondary)
                        }
                        weekPicker
                    }
                    else { datePicker }
                    if !error.isEmpty {
                        R3Card(error,"exclamationmark.circle") {
                            if !invalid { Button(tr("重新核对","Retry")) { reload() } }
                        }
                    }
                    if loaded, let current = snapshot {
                        if (!state.q.isGlobal || page == "distribution") && (!current.enabled || current.paused) {
                            Text(tr("当前暂停累计，仅显示已留存的记录。","Not counting. Showing retained history."))
                                .foregroundStyle(.secondary)
                        }
                        sections(current)
                    } else if error.isEmpty {
                        ProgressView().controlSize(.small).frame(maxWidth:.infinity,minHeight:100)
                    }
                }
                .monospacedDigit().frame(maxWidth:.infinity,alignment:.leading)
                .padding(18)
            }
            .onChange(of:page) { _ in proxy.scrollTo("insights-top",anchor:.top) }
            .onChange(of:loaded) { ready in
                guard ready, let anchor = restoring else { return }
                restoring = nil
                proxy.scrollTo(anchor,anchor:.center)
                focused = anchor
            }
        }
        .onAppear { controller.workspace.returningInsight = nil; installBack() }
        .onChange(of:state.q) { _ in ShareWindow.closeWeekly() }
        .onDisappear {
            generation += 1
            if controller.workspace.privacy?.navigationID == route.navigationID { controller.workspace.toolBack = nil }
            ShareWindow.closeWeekly()
        }
        .onReceive(activity.$privacyRevision.dropFirst().removeDuplicates()) { _ in
            clearJournalNames()
            reload()
        }
        .onReceive(NotificationCenter.default.publisher(for:NSWindow.didResignKeyNotification)) { event in
            if event.object as? NSWindow === controller.mainWindow { clearJournalNames() }
        }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didResignActiveNotification)) { _ in
            clearJournalNames()
        }
        .onReceive(activity.$historyRevision.dropFirst().removeDuplicates()) { _ in
            if state.q.isGlobal { reload() }
        }
        .task(id:LoadKey(query:state.q,epoch:retry)) {
            let token = generation
            snapshot = nil; chart = nil; error = ""; invalid = false
            await refresh(token:token,updated:false)
            while !Task.isCancelled {
                do { try await Task.sleep(nanoseconds:3_000_000_000) } catch { return }
                guard token == generation, canRead, !busy, NSApp.isActive, snapshot != nil else { continue }
                if state.q.isWeekly && !week.live && today == RankDay.key() { continue }
                await refresh(token:token,updated:true)
            }
        }

    }
    private struct LoadKey:Equatable { let query: IM.Query; let epoch:Int }
    @MainActor private func refresh(token:Int,updated:Bool) async {
        let q = state.q
        guard canRead else { return }
        do {
            let data = try await IM.read(q,cached:updated ? snapshot:nil) { query in
                guard token == generation, canRead, state.q == q else { throw CancellationError() }
                var request = query
                if journalApps && !journalReveal { request["anonymousNames"] = true }
                return try await activity.privacyRequest(request,friends:friends)
            }
            var result: IM.Board?
            if ["board","weekly","keyWeek","distribution"].contains(q.page) {
                let p = IM.Week(data.today,q.pinned)
                result = await Task.detached(priority:.userInitiated) {
                    IM.Board(data.historyDays,p,scan:q.scan,key:q.page == "keyWeek" ? q.id:nil)
                }.value
            }
            guard token == generation, !Task.isCancelled, canRead, state.q == q else { return }
            guard data.today == RankDay.key(), data.revision == activity.privacy.revision,
                  data.history == nil || data.history == activity.historyRevision else { throw IM.ReadError.unavailable }
            if page == "compare" {
                let valid = data.apps.map(\.id)
                if q.ids.contains(where:{ !valid.contains($0) }) { state.q.ids.removeAll { !valid.contains($0) }; return }
            }
            loadedQuery = q; snapshot = data; chart = result; error = ""; invalid = false
        } catch {
            guard !Task.isCancelled, token == generation, state.q == q, canRead else { return }
            snapshot = nil; chart = nil
            if case IM.ReadError.invalidRange = error { invalid = true }
            self.error = invalid ? tr("请核对日期。不能选未来日期，对比最多 366 天。","Check dates. No future days, maximum 366 days for comparison.") :
                tr("无法核对最新数据，请重试或检查隐私设置。","Unable to verify data. Retry or review privacy settings.")
        }
    }
    private func reload() {
        generation += 1; snapshot = nil; chart = nil; retry += 1
    }
    private var journalApps: Bool { route.page == "apps" && route.journalDay != nil }
    private func clearJournalNames() {
        guard journalApps, canRead, let day = route.journalDay else { return }
        journalReveal = false
        focused = nil; restoring = nil
        trail = []
        var initial = InsightState("apps")
        initial.q.selectJournalDay(day)
        state = initial
        installBack()
        reload()
    }
    private func installBack() {
        controller.workspace.visibleTool = page
        if trail.isEmpty { controller.workspace.toolBack = nil }
        else {
            controller.workspace.toolBack = {
                guard canRead, let previous = trail.popLast() else { return }
                restoring = previous.focus
                state = previous
                installBack()
            }
        }
    }
    private func open(_ destination:String,id:String? = nil,metric:String? = nil,anchor:String? = nil) {
        var previous = state
        previous.focus = anchor ?? focused
        if page == "detail" { previous.q.id = snapshot?.apps.first?.id }
        trail.append(previous)
        var next = InsightState(destination,id:id,metric:metric)
        next.q.pinned = state.q.pinned
        if ["detail","reverse"].contains(destination) {
            if state.q.isWeekly {
                next.q.period = "custom"
                next.q.from = week.start; next.q.to = week.end
            } else {
                next.q.period = state.q.period
                next.q.from = state.q.from; next.q.to = state.q.to
            }
        }
        state = next; installBack()
    }
    private func manage(_ destination:String="access",app:String? = nil) {
        var current = state
        if page == "detail" { current.q.id = snapshot?.apps.first?.id }
        current.focus = app
        if !journalApps { controller.workspace.returningInsight = (current,trail) }
        controller.openPrivacy(destination,id:app,source:destination == "access" ? "app-access":"app-local")
    }
    private func pin(_ date:String) {
        state.q.pinned = date; state.cursor = -1
    }
    @ViewBuilder private func sections(_ data:Reading) -> some View {
        switch page {
        case "board": if let chart { boardView(data,chart) }
        case "keyWeek": if let chart { keyView(data,chart) }
        case "weekly": if let chart { report(data,chart) }
        case "distribution": distribution(data)
        case "changes","changeDay": changeView(data)
        case "apps","reverse": appList(data)
        case "detail": detail(data)
        case "compare": comparison(data)
        default: EmptyView()
        }
    }

    private var weekPicker:some View {
        let current = IM.monday(today)
        let recent = (0..<14).map { IM.at(current,-7*$0) }
        let options = recent.contains(week.start) ? recent : recent + [week.start]
        return VStack(alignment:.leading,spacing:10) {
            HStack {
                Button { pin(IM.at(week.start,-7)) } label: { Image(systemName:"chevron.left") }
                    .accessibilityLabel(tr("前一周","Previous week"))
                Picker(tr("北京周","Beijing week"),selection:Binding(get:{ week.start },set:pin)) {
                    ForEach(options,id:\.self) { Text($0).tag($0) }
                }.fixedSize()
                Button { pin(IM.at(week.start,7)) } label: { Image(systemName:"chevron.right") }
                    .accessibilityLabel(tr("后一周","Next week")).disabled(week.live)
                Text(week.end).foregroundStyle(.secondary)
                Spacer()
                Button(tr("上周","Last week")) { pin(IM.at(current,-7)) }
                if page == "board" { Button(tr("个人周报","Report")) { open("weekly") } }
                if page == "weekly" { Button(tr("风云榜","Key charts")) { open("board") } }
            }
            Text(week.live ?
                 tr("本周进行中，变化仅比较已结束的同星期日期，榜单暂不结算。","Current week. Compare completed weekdays only. Ranks provisional.") :
                 tr("仅本机 · 北京时间","This device · Beijing time")).font(.caption).foregroundStyle(.secondary)
        }
    }
    private func dateBinding(_ path:WritableKeyPath<IM.Query,String>) -> Binding<Date> {
        Binding(get:{ RankDay.date(state.q[keyPath:path]) ?? Date() },
                set:{ state.q[keyPath:path] = RankDay.key($0); state.cursor = -1 })
    }
    private var datePicker:some View {
        let periods = page == "compare" ?
            [("d7",tr("近 7 天","7 days")),("d30",tr("近 30 天","30 days")),("d90",tr("近 90 天","90 days")),("d365",tr("近 365 天","365 days"))] :
            [("today",tr("今日","Today")),("yesterday",tr("昨日","Yesterday")),("week",tr("本周","This week")),("lastWeek",tr("上周","Last week")),
             ("month",tr("本月","This month")),("year",tr("今年","This year")),("all",tr("全部","All"))]
        return VStack(alignment:.leading) {
            HStack {
                Picker(tr("北京日期","Beijing dates"),selection:Binding(get:{ state.q.period },set:{ new in
                    if new == "custom" { let (a,b) = range; state.q.from = a.isEmpty ? b : a; state.q.to = b }
                    state.q.period = new; state.cursor = -1
                })) {
                    ForEach(periods,id:\.0) { Text($0.1).tag($0.0) }
                    Text(tr("自定义","Custom")).tag("custom")
                }.fixedSize()
                if state.q.period != "custom" { Text([range.0,range.1].filter{ !$0.isEmpty }.joined(separator:" – ")).foregroundStyle(.secondary) }
                Spacer()
                Text(tr("仅本机","This device")).font(.caption).foregroundStyle(.secondary)
            }
            if state.q.period == "custom" {
                HStack {
                    DatePicker(tr("开始","From"),selection:dateBinding(\.from),displayedComponents:.date)
                    DatePicker(tr("结束","To"),selection:dateBinding(\.to),displayedComponents:.date)
                }.environment(\.timeZone,RankDay.zone).fixedSize()
            }
        }
    }
    private func metricPicker(_ list:[String]) -> some View {
        Picker(tr("指标","Metric"),selection:$state.metric) {
            ForEach(list,id:\.self) { Text(metricTitle($0)).tag($0) }
        }.fixedSize()
    }
    private func filters(_ apps:[AppRecord],permissions:Bool) -> some View {
        let categories = Set(apps.map(\.category).filter{ !$0.isEmpty }).sorted()
        return VStack(alignment:.leading,spacing:8) {
            HStack {
                TextField(tr("搜索应用","Find app"),text:$state.search)
                Picker(tr("分类","Category"),selection:$state.category) {
                    Text(tr("全部","All")).tag("")
                    ForEach(categories,id:\.self) { Text($0).tag($0) }
                }.fixedSize()
                Button(tr("清除筛选","Reset filters")) {
                    state.category = ""; state.search = ""; state.mode = -1; state.sign = 0; state.stars = false
                }
            }
            if permissions {
                HStack {
                    Picker(tr("权限","Permissions"),selection:$state.mode) {
                        Text(tr("全部","All")).tag(-1)
                        ForEach(0..<4,id:\.self) { Text(modeTitle($0)).tag($0) }
                    }.fixedSize()
                    Toggle(tr("仅收藏","Favorites"),isOn:$state.stars)
                }
            }
        }
    }
    private func modeTitle(_ mode:Int) -> String {
        [tr("完全排除","Excluded"),tr("仅全局","Global only"),tr("总量","Totals"),tr("逐键","Per key")][min(3,max(0,mode))]
    }
    private func matches(_ app:AppRecord) -> Bool {
        (state.search.isEmpty || app.name.localizedCaseInsensitiveContains(state.search)) &&
        (state.category.isEmpty || state.category == app.category) &&
        (state.mode < 0 || state.mode == app.mode) && (!state.stars || app.star)
    }
    private var empty: some View {
        Text(tr("此范围没有可用记录","No available records in this range")).foregroundStyle(.secondary).padding(.vertical,8)
    }
    private func tile(_ title:String,_ detail:String,_ note:String = "") -> some View {
        VStack(alignment:.leading,spacing:5) {
            Text(title).font(.caption).foregroundStyle(.secondary)
            Text(detail).font(.headline).textSelection(.disabled)
            if !note.isEmpty { Text(note).font(.caption).foregroundStyle(.secondary) }
        }.frame(maxWidth:.infinity,alignment:.leading).padding(10).background(.primary.opacity(0.045),in:RoundedRectangle(cornerRadius:8))
    }
    private func historyTag(_ app:AppRecord) -> String {
        app.mode < 2 || snapshot?.enabled == false ? tr("仅历史","History only") : ""
    }
    private func boardView(_ data:Reading,_ board:IM.Board) -> some View {
        let titles = [tr("冠军榜","Top keys"),tr("飙升榜","Risers"),tr("新晋榜","Debuts"),tr("连冠榜","Streaks")]
        let labels = [tr("相同次数并列排名。","Ties share a place."),tr("按两周之间上升位数排序。","Ranked by places gained."),
                      tr("首次进入前十，需有可核实的连续留存记录。","First top ten in verifiable retained history."),
                      tr("连续至少两周位列前三，遇缺周中断。","Top three for consecutive weeks. Gaps end a streak.")]
        let entries = board.list(state.tab).filter { r in
            let b = BuddyLabel.catalog[r.id]
            return state.search.isEmpty || [r.id,keyLabel(r.id),b?.id ?? "",b?.name ?? ""].contains { $0.localizedCaseInsensitiveContains(state.search) }
        }
        let podium = entries.filter { $0.rank <= 3 }
        return R3Card(board.full ? tr("键帽风云榜","Key charts"):tr("已记录排名","Recorded ranking"),"trophy") {
            Picker(tr("榜单","Ranking"),selection:Binding(get:{ state.tab },set:{ state.tab = $0; state.q.scan = $0 >= 2 })) {
                ForEach(titles.indices,id:\.self) { Text(titles[$0]).tag($0) }
            }.labelsHidden().pickerStyle(.segmented)
            Text(labels[state.tab]).font(.caption).foregroundStyle(.secondary)
            TextField(tr("搜索键名或伙伴","Key or buddy"),text:$state.search)
            if state.tab == 0 && state.search.isEmpty && podium.map(\.rank) == [1,2,3] {
                HStack(alignment:.bottom) {
                    ForEach([1,0,2],id:\.self) { i in
                        let r = podium[i]
                        Button { open("keyWeek",id:r.id,anchor:r.id) } label: {
                            tile("#\(r.rank)  " + keyLabel(r.id),reading(r.total,"keys"),BuddyLabel.catalog[r.id]?.name ?? "")
                                .padding(.top,i == 0 ? 18:0)
                                .background(theme.primary.opacity(i == 0 ? 0.13:0.04),in:RoundedRectangle(cornerRadius:8))
                        }.buttonStyle(.plain)
                    }
                }
            }
            if entries.isEmpty {
                if state.tab == 2 && !board.verified { Text(tr("前史不完整，无法确认新晋。","Incomplete history. Debuts unverified.")) }
                else if state.tab > 0 && !board.comparable { Text(tr("记录不足，无法比较完整的两周。","Two complete weeks required.")) }
                else { empty }
            } else {
                Text(tr("名次与键帽 · 本周走势 · 本期 / 上期 · 名次变化","Key · Daily trend · Current / Previous · Places")).font(.caption).foregroundStyle(.secondary)
                LazyVStack(spacing:4) {
                    ForEach(entries) { r in rankRow(r,data) }
                }
            }
        }
    }
    private func rankRow(_ row: IM.Rank,_ data: Reading) -> some View {
        let values = week.dates.map { data.historyDays[$0]?.count(row.id) }
        let limit = max(values.compactMap { $0 }.max() ?? 0,1)
        return Button { open("keyWeek",id:row.id,anchor:row.id) } label: {
            HStack {
                Text("#\(row.rank)").foregroundStyle(theme.primary).frame(width:38)
                Text(keyLabel(row.id)).bold()
                Text(state.tab == 3 ? tr("连续 \(row.streak) 周","\(row.streak) weeks") : BuddyLabel.catalog[row.id]?.name ?? "")
                    .font(.caption).foregroundStyle(.secondary)
                Spacer()
                HStack(alignment:.bottom,spacing:3) {
                    ForEach(values.indices,id:\.self) { i in
                        Capsule().fill(theme.primary).frame(width:5,height:CGFloat((values[i] ?? 0)/limit)*22)
                    }
                }.frame(width:60,height:24,alignment:.bottom)
                Text(number(row.total) + " / " + (row.before.map(number) ?? "—")).frame(minWidth:110,alignment:.trailing)
                Text(row.gain.map { signed(Double($0)) } ?? "—").frame(width:54)
            }.padding(.vertical,8).contentShape(Rectangle())
        }.buttonStyle(.plain).id(row.id).focused($focused,equals:row.id)
    }
    private func keyView(_ data:Reading,_ board:IM.Board) -> some View {
        let id = state.q.id ?? ""
        let entry = board.rows.first { $0.id == id }
        let dates = IM.days(IM.at(week.end,1-state.size),state.size)
        let fallback = week.dates.allSatisfy { data.historyDays[$0]?.complete == true } ? "0":"—"
        return R3Card(keyLabel(id),"keyboard") {
            if let buddy = BuddyLabel.catalog[id] {
                HStack {
                    CompanionIcon(keyName:id,size:86)
                    VStack(alignment:.leading,spacing:4) {
                        Text(buddy.name).font(.title3.bold())
                        Text((L10n.isEnglish ? buddy.hello.last : buddy.hello.first) ?? "")
                        Text((L10n.isEnglish ? buddy.line.last : buddy.line.first) ?? "").foregroundStyle(.secondary)
                    }
                }
            }
            LazyVGrid(columns:[GridItem(.adaptive(minimum:132))]) {
                tile(tr("本期次数","Count"),entry.map { number($0.total) } ?? fallback)
                tile(tr("本期名次","Rank"),entry.map { "#\($0.rank)" } ?? "—")
                tile(tr("单日最高","Peak day"),board.peak.map { number(Double($0.1)) } ?? "—",board.peak?.0 ?? "")
                tile(tr("最佳完整周名次","Best full week"),board.best.map { "#\($0)" } ?? "—")
            }
            if entry != nil {
                Button(tr("查看应用分布（显示名称）","App breakdown · shows names")) { open("distribution",id:id) }
            }
            Picker(tr("截至 ","Through ") + week.end,selection:$state.size) {
                ForEach([7,30,90],id:\.self) { Text(tr("\($0) 天","\($0) days")).tag($0) }
            }.pickerStyle(.segmented).onChange(of:state.size) { _ in state.cursor = -1 }
            plot(dates,[Line(name:keyLabel(id),values:dates.map { data.historyDays[$0]?.count(id) })])
        }
    }
    private func share(_ data: Reading) {
        guard canRead, page == "weekly", data.today == RankDay.key(), data.history == activity.historyRevision,
              data.revision == activity.privacy.revision, controller.workspace.visibleTool == "weekly",
              let projection = try? activity.weeklyProjection(week.start,week.end) else {
            error = tr("预览已失效，请重新打开。","Preview expired. Reopen the report."); return
        }
        ShareWindow.present(ShareView(activity:activity,theme:theme,template:"localWeek",weeklyData:projection,reportRange:[week.start,week.end]))
    }
    @ViewBuilder private func report(_ data:Reading,_ board:IM.Board) -> some View {
        let days = week.dates.compactMap { data.historyDays[$0] }
        let peak = days.filter { ($0.value("keys") ?? 0) > 0 }.max { ($0.value("keys") ?? 0) < ($1.value("keys") ?? 0) }
        let winners = board.rows.filter { $0.rank == 1 }.map { keyLabel($0.id) }
        R3Card(tr("这一周发生了什么","Your week"),"calendar") {
            if days.isEmpty { empty }
            else {
                HStack {
                    if let key = (board.risers.first ?? board.rows.first)?.id { CompanionIcon(keyName:key,size:66) }
                    VStack(alignment:.leading,spacing:6) {
                        if let rise = board.risers.first {
                            Text(tr("\(keyLabel(rise.id)) 上升 \(rise.gain ?? 0) 位，来到第 \(rise.rank) 名",
                                    "\(keyLabel(rise.id)) climbed \(rise.gain ?? 0) places to #\(rise.rank)")).font(.headline)
                        }
                        if !winners.isEmpty { Text(tr("最常用的键  ","Most used  ") + winners.joined(separator:" / ")).bold() }
                        if let peak { Text(tr("按键最多  ","Busiest  ") + peak.date + " · " + reading(peak.value("keys"),"keys")) }
                        Text(tr("\(days.count) 天有记录","\(days.count) recorded days")).font(.caption).foregroundStyle(.secondary)
                    }
                    Spacer()
                    Button(tr("分享周报","Share report")) { share(data) }.buttonStyle(.borderedProminent)
                }
                LazyVGrid(columns:[GridItem(.adaptive(minimum:125))]) {
                    ForEach(IM.global,id:\.self) { m in
                        let record = IM.Summary(days,m)
                        Button { state.metric = m } label: {
                            tile(metricTitle(m),reading(record.total,m),tr("\(record.recorded) 天","\(record.recorded) days"))
                                .background(theme.primary.opacity(metric == m ? 0.14:0),in:RoundedRectangle(cornerRadius:8))
                        }.buttonStyle(.plain)
                    }
                }
                plot(week.dates,[Line(name:metricTitle(metric),values:week.dates.map { data.historyDays[$0]?.value(metric) })])
            }
            Button(tr("查看本机应用变化（显示名称）","Local app changes · shows names")) { open("changes") }
        }
        if !board.rows.isEmpty {
            R3Card(tr("键盘热力图","Keyboard heatmap"),"keyboard") {
                let order = ["1234567890","QWERTYUIOP","ASDFGHJKL","ZXCVBNM"].map { $0.map(String.init) }
                let counts = Dictionary(uniqueKeysWithValues:board.rows.map { ($0.id,$0.total) })
                ForEach(order.indices,id:\.self) { i in
                    HStack {
                        ForEach(order[i],id:\.self) { id in heatKey(id,counts,board) }
                    }
                }
                LazyVGrid(columns:[GridItem(.adaptive(minimum:84))]) {
                    ForEach(board.rows.filter { !order.joined().contains($0.id) }) { row in heatKey(row.id,counts,board) }
                }
            }
        }
    }
    private func heatKey(_ id:String,_ counts:[String:Double],_ board:IM.Board) -> some View {
        let label = keyLabel(id)
        let total = counts[id]
        let color = theme.primary.opacity(total.map { 0.10 + 0.54*$0/max(1,board.rows.first?.total ?? 1) } ?? 0.035)
        return Button { open("keyWeek",id:id,anchor:id) } label: {
            Text(label).font(.system(.body,design:.rounded).weight(.semibold))
                .padding(.vertical,8).frame(maxWidth:.infinity).background(color,in:RoundedRectangle(cornerRadius:6))
        }.buttonStyle(.plain).disabled(total == nil).id(id).focused($focused,equals:id)
            .help(label + " · " + reading(total,"keys")).accessibilityValue(reading(total,"keys"))
    }
    private func distribution(_ data:Reading) -> some View {
        let key = state.q.id ?? ""
        let apps = data.enabled ? data.apps.filter { $0.mode == 3 } : []
        let visible = apps.map { ($0,IM.Summary($0.rows,"value").total ?? 0) }.filter { $0.1 > 0 }.sorted { $0.1 > $1.1 }
        let total = visible.reduce(0.0) { $0+$1.1 }
        let global = chart?.rows.first { $0.id == key }?.total
        return R3Card(keyLabel(key) + tr(" · 应用分布"," · App breakdown"),"square.grid.2x2") {
            HStack {
                tile(tr("全局","Global"),reading(global,"keys"))
                tile(tr("可见明细","Visible total"),reading(total > 0 ? total:nil,"keys"))
                Button(tr("应用权限","Permissions")) { manage() }
            }
            Text(tr("占比只按可见明细计算。进入应用后查看该软件的全部按键总量。","Shares use visible detail only. Open an app for its total keystrokes."))
                .font(.caption).foregroundStyle(.secondary)
            if visible.isEmpty { empty }
            ForEach(visible,id:\.0.id) { item in
                Button { open("changeDay",id:item.0.id,anchor:item.0.id) } label: {
                    HStack {
                        Text(item.0.name); Spacer()
                        Text(number(item.1) + "  ·  " + number(item.1*100/total) + "%")
                    }.contentShape(Rectangle())
                }.buttonStyle(.plain).id(item.0.id).focused($focused,equals:item.0.id)
            }
        }
    }

    private func changeText(_ row:IM.Change,_ data:Reading) -> String {
        switch row.reason {
        case "identity": return tr("身份变化","Identity changed")
        case "monday": return tr("暂无已结束日期","No completed days")
        case "empty": return !data.duration && ["active","focus"].contains(metric) ? tr("未授权时长","Time permission off"):tr("无留存记录","No retained data")
        case "missing": return tr("未记录","Not recorded")
        case "partial": return tr("记录不完整","Partial coverage")
        case "baseline": return tr("上期为零","Previous total zero")
        case "zero": return tr("本期为零","Current total zero")
        default:
            if let diff = row.diff, let rate = row.rate {
                return diff == 0 ? tr("持平","Unchanged") : signed(diff) + "  ·  " + signed(rate) + "%"
            }
            return tr("不可比","Not comparable")
        }
    }
    private func shareText(_ row:IM.Change) -> String {
        guard let x = row.share, let y = row.previousShare else { return "" }
        return number(y) + "% → " + number(x) + "% " + signed(x-y) + tr(" 个百分点"," pp")
    }
    private func changeMatches(_ r:IM.Change) -> Bool {
        guard matches(r.app) else { return false }
        switch state.sign {
        case 1: return (r.diff ?? 0) > 0
        case 2: return (r.diff ?? 0) < 0
        case 3: return r.diff == nil
        default: return true
        }
    }
    private func sortedChanges(_ rows:[IM.Change]) -> [IM.Change] {
        let visible = rows.filter(changeMatches)
        if state.sort == "name" { return visible.sorted { $0.app.name.localizedCompare($1.app.name) == .orderedAscending } }
        if state.sort == "diff" { return visible.sorted(by:IM.Change.magnitude) }
        let liveOnly = week.compared.isEmpty
        return visible.sorted { a,b in
            let x = liveOnly ? a.today:a.current.total
            let y = liveOnly ? b.today:b.current.total
            return x == y ? a.id < b.id : (x ?? -1) > (y ?? -1)
        }
    }
    @ViewBuilder private func changeView(_ data:Reading) -> some View {
        let rows = IM.changes(data.apps,week,metric)
        let ordered = rows.sorted(by:IM.Change.magnitude)
        R3Card(tr("应用变化分析","App changes"),"chart.bar.xaxis") {
            HStack {
                metricPicker(IM.weekly)
                Spacer()
                Button(tr("应用权限","Permissions")) { manage() }
            }
            if ["focus","active"].contains(metric) && !data.duration {
                Text(tr("时长未开启，仅显示已有历史。","Time tracking off. Retained history only."))
            }
            if let d = week.compared.last, let prev = week.previous.last {
                Text(week.start + " – " + d + "  /  " + week.previous[0] + " – " + prev)
                    .font(.caption).foregroundStyle(.secondary)
                if page == "changes" {
                    HStack {
                        mover(ordered.first { ($0.diff ?? 0)>0 },tr("增加最多","Largest gain"),data)
                        mover(ordered.first { ($0.diff ?? 0)<0 },tr("减少最多","Largest drop"),data)
                    }
                }
            } else { Text(tr("周一暂无已结束日期，仅列今日数据。","No completed weekdays yet. Today only.")) }
        }
        if page == "changeDay" {
            if let row = rows.first(where:{ $0.id == state.q.id }) { dailyChanges(row,data) }
            else { empty }
        } else {
            R3Card(tr("按应用核对","By app"),"list.bullet") {
                filters(rows.map(\.app),permissions:false)
                HStack {
                    Picker(tr("方向","Direction"),selection:$state.sign) {
                        Text(tr("全部","All")).tag(0); Text(tr("增加","Up")).tag(1)
                        Text(tr("减少","Down")).tag(2); Text(tr("不可比","Unavailable")).tag(3)
                    }.pickerStyle(.segmented).labelsHidden()
                    Picker(tr("排序","Sort"),selection:$state.sort) {
                        Text(tr("本期总量","Current")).tag("total")
                        Text(tr("变化绝对值","Magnitude")).tag("diff")
                        Text(tr("名称","Name")).tag("name")
                    }.fixedSize()
                }
                let visible = sortedChanges(rows)
                if visible.isEmpty { empty }
                ForEach(visible) { r in
                    Button { open("changeDay",id:r.id,metric:metric,anchor:r.id) } label: {
                        HStack {
                            VStack(alignment:.leading) {
                                Text(r.app.name + " " + historyTag(r.app)).bold()
                                if r.share != nil { Text(shareText(r)).font(.caption) }
                                if week.live { Text(tr("今日 ","Today ") + reading(r.today,metric)).font(.caption) }
                            }
                            Spacer()
                            if !week.compared.isEmpty {
                                VStack(alignment:.trailing) {
                                    Text(tr("本期 ","Current ") + reading(r.current.total,metric))
                                    Text(tr("上期 ","Previous ") + reading(r.previous.total,metric)).foregroundStyle(.secondary)
                                }
                                Text(changeText(r,data)).frame(minWidth:108,alignment:.trailing)
                            }
                        }.padding(.vertical,4).contentShape(Rectangle())
                    }.buttonStyle(.plain).id(r.id).focused($focused,equals:r.id)
                    Divider()
                }
            }
        }
    }
    @ViewBuilder private func mover(_ row:IM.Change?,_ label:String,_ data:Reading) -> some View {
        if let row {
            Button { open("changeDay",id:row.id,metric:metric) } label: {
                tile(label,row.app.name,changeText(row,data))
            }.buttonStyle(.plain)
        } else { tile(label,"—",tr("不可比","Not comparable")) }
    }
    private func dailyChanges(_ row:IM.Change,_ data:Reading) -> some View {
        R3Card(row.app.name,"calendar") {
            HStack {
                if !week.compared.isEmpty {
                    tile(tr("本期","Current"),reading(row.current.total,metric),"\(row.current.recorded)/\(week.compared.count)")
                    tile(tr("上期","Previous"),reading(row.previous.total,metric),"\(row.previous.recorded)/\(week.previous.count)")
                    tile(tr("变化","Change"),changeText(row,data),shareText(row))
                }
                if week.live { tile(tr("今日","Today"),reading(row.today,metric)) }
            }
            if !week.compared.isEmpty {
                let series = [Line(name:tr("本期","Current"),values:week.compared.map { row.byDay[$0]?.value(metric) }),
                              Line(name:tr("上期","Previous"),values:week.previous.map { row.byDay[$0]?.value(metric) })]
                plot(week.compared,series)
                ForEach(week.compared.indices,id:\.self) { i in
                    HStack {
                        changeDay(week.compared[i],row); Spacer(); changeDay(week.previous[i],row)
                    }
                }
            }
            Button(tr("查看软件详情","App details")) { open("detail",id:row.id) }
        }
    }
    private func changeDay(_ date:String,_ row:IM.Change) -> some View {
        Text(date + "  " + reading(row.byDay[date]?.value(metric),metric) +
             (row.byDay[date]?.partial == true ? tr("（部分）"," (partial)"):""))
    }

    private struct AppTotal: Identifiable {
        let app: AppRecord
        let total: Double?
        let rows: [IM.Day]
        var rank:Int?
        var id:String { app.id }
    }
    private func totals(_ data:Reading) -> [AppTotal] {
        let (from,to) = range
        var list: [AppTotal] = []
        for app in data.apps {
            if metric.hasPrefix("key:") && app.mode != 3 { continue }
            let rows = app.rows.filter { $0.date >= from && $0.date <= to }
            if rows.isEmpty { continue }
            let n = IM.Summary(rows,metric)
            list.append(AppTotal(app:app,total:n.total,rows:rows))
        }
        list.sort { ($0.total ?? -1) > ($1.total ?? -1) }
        for i in list.indices where (list[i].total ?? 0) > 0 {
            let rank = i > 0 && list[i-1].total == list[i].total ? list[i-1].rank : i+1
            list[i].rank = rank
        }
        return list
    }
    private func star(_ app:AppRecord,_ data:Reading) {
        guard !busy, canRead, !app.conflict else { return }
        busy = true
        Task { @MainActor in
            defer { busy = false }
            guard canRead, data.today == RankDay.key() else { return }
            do {
                _ = try await activity.privacyRequest(["action":"rule","page":"apps","revision":data.revision,
                    "confirmed":true,"id":app.id,"mode":app.mode,"short":app.short,"star":!app.star,"currentDay":true],friends:friends)
                if canRead { reload() }
            } catch {
                self.error = tr("收藏未保存，请重试。","Favorite not saved. Retry.")
            }
        }
    }
    private func trend(_ entry:AppTotal) -> String {
        guard state.q.period == "today", let value = entry.total, value > 0,
              let prev = entry.app.rows.first(where:{ $0.date == IM.at(today,-1) }),
              let was = prev.value(metric), was > 0 else { return "" }
        if prev.partial || entry.rows.first?.partial == true { return tr("部分记录","Partial") }
        return tr("较昨日 ","vs yesterday ") + signed(100*(value-was)/was) + "%"
    }
    private func appList(_ data: Reading) -> some View {
        let reverse = page == "reverse"
        let all = totals(data)
        let visible = reverse ? all.filter { ($0.total ?? 0) > 0 } : all.filter { matches($0.app) }.sorted { $0.app.star && !$1.app.star }
        let found = all.compactMap(\.total)
        let total = found.reduce(0,+)
        let options = appMetrics(data)
        return R3Card(reverse ? tr("操作分布","Distribution"):tr("应用统计","App statistics"),"chart.bar") {
            if journalApps && !reverse {
                HStack {
                    Text(tr("切出窗口或返回手账后恢复匿名。","Leaving this window or returning hides names."))
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button(journalReveal ? tr("恢复匿名","Hide names") : tr("临时显示名称","Show names")) {
                        if journalReveal { clearJournalNames() }
                        else if NSApp.isActive && canRead { journalReveal = true; reload() }
                    }
                }
            }
            HStack {
                metricPicker(options)
                Spacer()
                if !reverse {
                    Button(tr("操作分布","Distribution")) { open("reverse") }.disabled(data.apps.isEmpty)
                    Button(tr("对比与趋势","Compare")) { open("compare") }
                    Button(tr("变化分析","Changes")) { open("changes") }
                }
                Button(tr("应用权限","Permissions")) { manage() }
            }
            if !reverse { filters(data.apps,permissions:true) }
            Text(metricTitle(metric) + "  ·  " + reading(found.isEmpty ? nil:total,metric) + "  ·  " +
                 (metric.hasPrefix("key:") ? tr("仅计可见逐键明细","Visible key counts only"):tr("筛选不改变名次与占比","Filters keep ranks and shares")))
                .font(.caption).foregroundStyle(.secondary)
            if visible.isEmpty { empty }
            LazyVStack(spacing:10) {
                ForEach(visible) { item in appRow(item,total:total,limit:found.first ?? 0,data:data) }
            }
        }
    }
    private func appMetrics(_ data:Reading) -> [String] {
        guard page == "reverse" else { return IM.metrics }
        let (from,to) = range
        var extra = Set<String>()
        if metric.hasPrefix("key:") { extra.insert(metric) }
        for app in data.apps where app.mode == 3 {
            for row in app.rows where row.date >= from && row.date <= to {
                for key in row.keyCounts.keys { extra.insert("key:"+key) }
            }
        }
        return IM.metrics.filter { !["keys","active","focus"].contains($0) } + extra.sorted()
    }
    private func appRow(_ item:AppTotal,total:Double,limit:Double,data:Reading) -> some View {
        let app = item.app
        let share = total > 0 ? item.total.map { number($0 * 100/total) + "%" } : nil
        let subtitle = [app.category,modeTitle(app.mode),historyTag(app),trend(item)].filter{ !$0.isEmpty }.joined(separator:" · ")
        return HStack {
            Button { open("detail",id:item.id,anchor:item.id) } label: {
                HStack {
                    Text(item.rank.map { "#\($0)" } ?? "—").fontWeight(.medium).frame(width:38)
                    VStack(alignment:.leading,spacing:4) {
                        Text(app.name).font(.headline)
                        Text(subtitle).font(.caption).foregroundStyle(.secondary)
                        if let value = item.total, limit > 0 { ProgressView(value:value,total:limit).tint(theme.primary) }
                    }
                    Spacer()
                    VStack(alignment:.trailing) {
                        Text(reading(item.total,metric)).bold()
                        Text(share ?? "—").font(.caption).foregroundStyle(.secondary)
                    }
                }.contentShape(Rectangle())
            }.buttonStyle(.plain).id(item.id).focused($focused,equals:item.id)
            if page != "reverse" {
                Button { star(app,data) } label: { Image(systemName:app.star ? "star.fill":"star") }
                    .disabled(busy || app.conflict).accessibilityLabel(tr("切换收藏 ","Toggle favorite ") + app.name)
                Button(tr("管理","Manage")) { manage(app:item.id) }
            }
        }
    }
    @ViewBuilder private func detail(_ data:Reading) -> some View {
        if let app = data.apps.first {
            let (from,to) = range
            let rows = app.rows.filter { $0.date >= from && $0.date <= to }
            R3Card(app.name,"app") {
                HStack {
                    Text([modeTitle(app.mode),historyTag(app)].filter { !$0.isEmpty }.joined(separator:" · ")).foregroundStyle(.secondary)
                    Spacer()
                    Button(tr("查看趋势","View trend")) { open("compare",id:app.id) }
                    Button(tr("应用权限","Permissions")) { manage(app:app.id) }
                    Button(tr("清理记录","Clean up")) { manage("local",app:app.id) }.disabled(rows.isEmpty)
                }
                if rows.isEmpty { empty }
                else {
                    LazyVGrid(columns:[GridItem(.adaptive(minimum:128))]) {
                        ForEach(IM.metrics,id:\.self) { m in
                            let x = IM.Summary(rows,m)
                            let card = tile(metricTitle(m),reading(x.total,m),tr("\(x.recorded) 天","\(x.recorded) days"))
                            if ["keys","active","focus"].contains(m) { card }
                            else {
                                Button { open("reverse",metric:m,anchor:m) } label: { card }
                                    .buttonStyle(.plain).id(m).focused($focused,equals:m)
                            }
                        }
                    }
                }
            }
            if !rows.isEmpty {
                let keys = app.mode == 3 ? IM.keyTotals(rows,\.keyCounts) : []
                let shortcuts = app.mode == 3 && app.short && data.globalShort ? IM.keyTotals(rows,\.shortcuts) : []
                R3Card(tr("键盘热力图与常用键","Keyboard heatmap and frequency"),"keyboard") {
                    if !keys.isEmpty {
                        Text(tr("按键覆盖 ","Keys covered ") + number(keys.reduce(0.0) { $0+$1.total }) + " / " + reading(IM.Summary(rows,"keys").total,"keys"))
                        LazyVGrid(columns:[GridItem(.adaptive(minimum:88))]) {
                            ForEach(keys) { k in
                                Button { open("reverse",metric:"key:"+k.id,anchor:k.id) } label: {
                                    tile(keyLabel(k.id),number(k.total)).background(theme.primary.opacity(0.04+0.38*k.total/keys[0].total),in:RoundedRectangle(cornerRadius:8))
                                }.buttonStyle(.plain).id(k.id).focused($focused,equals:k.id)
                            }
                        }
                    } else { Text(app.mode == 3 ? tr("无可用记录","No records"):tr("当前未授权逐键","Per-key counts off")) }
                }
                R3Card(tr("快捷键","Shortcuts"),"command") {
                    let covered = IM.Summary(rows,"covered").total
                    if app.mode != 3 || !app.short || !data.globalShort { Text(tr("当前未授权快捷键","Shortcuts off")) }
                    else {
                        Text(tr("按键覆盖 ","Keys covered ") + reading(covered,"keys"))
                        if shortcuts.isEmpty { Text((covered ?? 0) > 0 ? tr("触发 0 次","0 triggered"):tr("未记录","Not recorded")) }
                        ForEach(shortcuts) { k in HStack { Text(k.id); Spacer(); Text(reading(k.total,"keys")) } }
                    }
                }
            }
        } else { empty }
    }

    private struct Line {
        let name:String
        let values:[Double?]
        var coverage:[String] = []
    }
    private var colors:[Color] { [theme.primary,theme.secondary,theme.highlight,theme.tertiary] }
    private func plot(_ labels:[String],_ lines:[Line]) -> some View {
        let peak = max(1,lines.flatMap(\.values).compactMap { $0 }.max() ?? 0)
        let count = labels.count
        let index = state.cursor < 0 ? count-1 : min(state.cursor,count-1)
        let palette = colors
        return VStack(alignment:.leading) {
            if index >= 0 {
                Canvas { context,size in
                    let x:(Int)->CGFloat = { count < 2 ? size.width/2 : size.width*CGFloat($0)/CGFloat(count-1) }
                    for i in 0...2 {
                        let y = size.height*CGFloat(i)*0.5
                        var grid = Path()
                        grid.move(to:CGPoint(x:0,y:y)); grid.addLine(to:CGPoint(x:size.width,y:y))
                        context.stroke(grid,with:.color(.secondary.opacity(0.25)))
                    }
                    for (i,line) in lines.enumerated() {
                        var path = Path(), connected = false
                        let color = palette[i%4]
                        for (j,value) in line.values.enumerated() {
                            guard let value else { connected = false;continue }
                            let pt = CGPoint(x:x(j),y:size.height*CGFloat(1-value/peak))
                            if connected { path.addLine(to:pt) } else { path.move(to:pt) }
                            if !connected || count <= 35 {
                                context.fill(Path(ellipseIn:CGRect(x:pt.x-3,y:pt.y-3,width:6,height:6)),with:.color(color))
                            }
                            connected = true
                        }
                        let dashes:[[CGFloat]] = [[],[7,4],[2,4],[10,3,2,3]]
                        context.stroke(path,with:.color(color),style:StrokeStyle(lineWidth:2,dash:dashes[i%4]))
                    }
                    var trace = Path()
                    trace.move(to:CGPoint(x:x(index),y:0)); trace.addLine(to:CGPoint(x:x(index),y:size.height))
                    context.stroke(trace,with:.color(.secondary))
                }.frame(height:135).padding(.vertical,4).accessibilityHidden(true)
                HStack {
                    Text(labels[0]); Spacer(); Text(labels[index]).bold(); Spacer(); Text(labels[count-1])
                }.font(.caption)
                if count > 1 {
                    Slider(value:Binding(get:{ Double(index) },set:{ state.cursor = Int($0) }),in:0...Double(count-1),step:1)
                        .accessibilityLabel(tr("查看各期数值","Inspect period")).accessibilityValue(labels[index])
                }
                ForEach(lines.indices,id:\.self) { i in
                    let line = lines[i]
                    HStack {
                        Text("\(i+1)").foregroundStyle(palette[i%4]).bold()
                        Text(line.name)
                        Spacer()
                        Text(reading(line.values[index],metric)).bold()
                        if index < line.coverage.count { Text(line.coverage[index]).font(.caption).foregroundStyle(.secondary) }
                    }
                }
            }
        }
    }
    private func remove(_ id:String) {
        state.q.ids.removeAll { $0 == id }
    }
    private func coverage(_ s:IM.Summary,_ total:Int) -> String {
        tr("\(s.recorded)/\(total) 天","\(s.recorded)/\(total) days") +
        (s.partial > 0 ? tr(" · 部分 \(s.partial) 天"," · \(s.partial) partial") : "")
    }
    private func appName(_ app:AppRecord,_ data:Reading) -> String {
        let names = data.apps.filter { $0.name == app.name }
        if names.count > 1, let index = names.firstIndex(where: { $0.id == app.id }) { return "\(app.name) · \(index+1)" }
        return app.name
    }
    private func comparison(_ data:Reading) -> some View {
        let selected = state.q.ids.compactMap { id in data.apps.first { $0.id == id } }
        let choices = data.apps.filter { !state.q.ids.contains($0.id) }
        let dates = IM.days(range.0,max(0,min(366,IM.dayCount(range.0,range.1))))
        let groups = Dictionary(grouping:dates) { state.bucket == "month" ? String($0.prefix(7)) : $0 }
        let labels = groups.keys.sorted()
        let series:[Line] = selected.map { app in
            let source = Dictionary(app.rows.map { ($0.date,$0) },uniquingKeysWith:{ old,_ in old })
            let totals = labels.map { IM.Summary((groups[$0] ?? []).map { source[$0] },metric) }
            let stats = zip(labels,totals).map { coverage($0.1,groups[$0.0]?.count ?? 0) }
            return Line(name:appName(app,data),values:totals.map(\.total),coverage:stats)
        }
        return R3Card(tr("对比与趋势","Compare & trends"),"chart.xyaxis.line") {
            HStack {
                Menu(tr("添加应用 ","Add app ") + "\(selected.count)/4") {
                    ForEach(choices) { app in
                        Button(appName(app,data)) { if state.q.ids.count < 4 { state.q.ids.append(app.id) } }
                    }
                }.fixedSize().disabled(selected.count >= 4 || choices.isEmpty)
                metricPicker(IM.metrics)
                Picker(tr("汇总","Group by"),selection:$state.bucket) {
                    Text(tr("按日","Daily")).tag("day"); Text(tr("按月","Monthly")).tag("month")
                }.pickerStyle(.segmented).onChange(of:state.bucket) { _ in state.cursor = -1 }
            }
            if selected.isEmpty {
                Text(choices.isEmpty ? tr("暂无应用记录","No app records"):tr("选择最多四款应用以对比趋势。","Add up to four apps to compare.")).foregroundStyle(.secondary)
            } else {
                LazyVGrid(columns:[GridItem(.adaptive(minimum:160))]) {
                    ForEach(selected.indices,id:\.self) { i in
                        let app = selected[i]
                        let total = IM.Summary(app.rows,metric)
                        HStack {
                            tile("\(i+1) · " + appName(app,data),reading(total.total,metric),coverage(total,dates.count))
                            Button { remove(app.id) } label: { Image(systemName:"xmark") }.accessibilityLabel(tr("移除 ","Remove ") + app.name)
                        }
                    }
                }
                plot(labels,series)
                Text(tr("空缺表示未记录，零值落在基线上。按月只合计当前范围内有记录的日期。",
                        "Gaps are missing records. Zero is on the baseline. Monthly totals only include recorded days in range."))
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}

