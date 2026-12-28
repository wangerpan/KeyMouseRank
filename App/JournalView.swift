import SwiftUI

// macOS 13 has no SwiftUI scrollPosition binding. Keep only the offset, never
// the old window, a focused control, a rendered snapshot or an app identity.
final class HistoryScrollPosition {
    var point = CGPoint.zero
}

struct HistoryScrollKeeper: NSViewRepresentable {
    let position: HistoryScrollPosition
    final class Marker: NSView {
        var position: HistoryScrollPosition?
        weak var clip: NSClipView?
        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            guard window != nil else {
                if let clip { position?.point = clip.bounds.origin }
                clip = nil
                return
            }
            DispatchQueue.main.async { [weak self] in
                guard let self, window != nil, let scroll = enclosingScrollView, let position else { return }
                clip = scroll.contentView
                guard position.point != .zero else { return }
                scroll.contentView.scroll(to:position.point)
                scroll.reflectScrolledClipView(scroll.contentView)
            }
        }
    }
    func makeNSView(context:Context) -> Marker {
        let marker = Marker()
        marker.position = position
        return marker
    }
    func updateNSView(_ nsView:Marker, context:Context) {}
}

struct JournalSelection {
    var day = RankDay.key()
    var following = true
    var detail = false
    var metric = HistoryMetric.presses
    var layout = KeyboardHeatmapView.LayoutMode.macbook.rawValue
    var trail = [(day:String, following:Bool, position:HistoryScrollPosition)]()
    var position = HistoryScrollPosition()
    var calendarPosition = HistoryScrollPosition()

    mutating func select(_ date: String, follow: Bool = false, open: Bool = false) {
        if day != date { position = HistoryScrollPosition() }
        day = date
        following = follow
        detail = open
        trail.removeAll()
    }

    mutating func reconcile(_ today: String) {
        guard following || day > today else { return }
        if day != today { select(today, follow:following, open:detail) }
    }

    mutating func visit(_ date: String) {
        trail.append((day,following,position))
        position = HistoryScrollPosition()
        day = date
        following = false
        detail = true
    }

    mutating func back(_ today: String) {
        guard let entry = trail.popLast() else { detail = false; return }
        day = entry.day
        following = entry.following
        position = entry.position
        reconcile(today)
    }
}

private struct JournalQuery: Equatable {
    let source: ObjectIdentifier
    let today, day: String
    let history, privacy, attempt: Int
    let scale: Double
    let detail: Bool
    let warning: String?

    func reusesMonth(_ other: JournalQuery) -> Bool {
        source == other.source && today == other.today && day.prefix(7) == other.day.prefix(7) &&
            history == other.history && privacy == other.privacy && attempt == other.attempt &&
            scale == other.scale && warning == other.warning
    }
}

private struct JournalResponse {
    let query: JournalQuery
    var month: JournalMonth
    let detail: JournalDetail?
    let actions: [String:String]
}

struct JournalView: View {
    @ObservedObject var activity: ActivityStore
    let controller: AppController?
    let theme: AppTheme
    @Binding var selection: JournalSelection
    @State private var response: JournalResponse?
    @State private var attempt = 0
    @State private var prompt: R3Prompt?
    @State private var active = true
    @FocusState private var gridFocused: Bool
    @FocusState private var actionFocus: String?
    private var day: String { selection.day }
    private var metric: HistoryMetric { selection.metric }
    private var today: String { RankDay.key() }

    private func request(wide: Bool) -> JournalQuery {
        JournalQuery(source:ObjectIdentifier(activity), today:today, day:day, history:activity.historyRevision,
                     privacy:activity.privacy.revision, attempt:attempt, scale:activity.estimatedMetersPerPoint,
                     detail:wide || selection.detail, warning:activity.archiveWarning)
    }

    var body: some View {
        GeometryReader { frame in
            let wide = frame.size.width >= 835
            let query = request(wide:wide)
            Group {
                if !activity.journalReadable {
                    R3Card(r3t("暂时无法核实本机记录","Local history unavailable"),"exclamationmark.shield") {
                        Text(r3t("请检查本机存储及隐私保护状态。","Review local storage and privacy protection."))
                    }.padding(18)
                } else if active, let response, response.query == query {
                    HStack(alignment:.top,spacing:14) {
                        if wide || !selection.detail {
                            calendar(response,wide:wide)
                                .frame(width:wide ? max(410, (frame.size.width-50)*0.49) : nil)
                        }
                        if query.detail {
                            detail(response,wide:wide).id(day)
                        }
                    }.padding(.horizontal,18).padding(.vertical,12)
                } else if active {
                    ProgressView().controlSize(.small).frame(maxWidth:.infinity,maxHeight:.infinity)
                }
            }
            .task(id:query) {
                guard !Task.isCancelled, active, activity.journalReadable else { response = nil; return }
                selection.reconcile(today)
                guard query == request(wide:wide) else { return }
                load(query)
            }
            .onChange(of:activity.current) { _ in
                guard active, query.day.prefix(7) == query.today.prefix(7), response?.query == query else { return }
                load(query, refreshToday:true)
            }
        }
        .sheet(item:$prompt) { item in
            if let controller { R3Confirmation(prompt:item,controller:controller) }
        }
        .onChange(of:activity.journalReadable) { readable in
            response = nil; prompt = nil
            if readable { attempt += 1 }
        }
        .onChange(of:activity.today) { _ in selection.reconcile(today) }
        .onChange(of:activity.historyRevision) { _ in prompt = nil }
        .onChange(of:activity.privacyRevision) { _ in prompt = nil }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didResignActiveNotification)) { _ in
            active = false; prompt = nil; response = nil; gridFocused = false; actionFocus = nil
        }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didBecomeActiveNotification)) { _ in
            selection.reconcile(today); active = true; attempt += 1
        }
        .onDisappear {
            response = nil; prompt = nil; gridFocused = false; actionFocus = nil
        }
    }

    // All lookups are synchronous in-memory reads on ActivityStore's actor.
    // A task has no suspension point between validating the view and publishing.
    private func load(_ query: JournalQuery, refreshToday: Bool = false) {
        guard active, activity.journalReadable, query.day <= query.today, query.today == today else { return }
        var month: JournalMonth
        if let prior = response, query.reusesMonth(prior.query) {
            month = prior.month
            if refreshToday {
                do {
                    month.summaries[today] = try activity.journalSummary(today)
                    month.failed.remove(today)
                } catch { month.failed.insert(today); month.summaries[today] = nil }
            }
        } else {
            month = JournalMonth(day:query.day,today:query.today,read:activity.journalSummary)
        }
        var detail: JournalDetail?
        var actions = [String:String]()
        if query.detail, month.summaries[query.day] != nil {
            if refreshToday && query.day != today {
                detail = response?.detail
                actions = response?.actions ?? [:]
            } else {
                do {
                    detail = try activity.journalDetail(query.day)
                    if detail != nil { actions = activity.journalActionDates(query.day) }
                } catch { month.failed.insert(query.day) }
            }
        }
        guard active, activity.journalReadable, query.day == day, query.today == today,
              query.history == activity.historyRevision, query.privacy == activity.privacy.revision else { return }
        response = JournalResponse(query:query, month:month, detail:detail, actions:actions)
    }

    private func select(_ date:String, open:Bool = false) {
        guard date <= today, HistorySafety.validDay(date) else { return }
        selection.select(date,open:open)
        gridFocused = true
    }

    private func move(_ direction: MoveCommandDirection) {
        let delta: Int
        switch direction {
        case .left: delta = -1
        case .right: delta = 1
        case .up: delta = -7
        case .down: delta = 7
        default: return
        }
        select(InsightMetrics.at(day,delta))
    }

    private func calendar(_ state:JournalResponse, wide:Bool) -> some View {
        let month = state.month
        let scale = month.scale(metric,today:today)
        let dates = month.calendar
        let weekdays = L10n.isEnglish ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] : ["一","二","三","四","五","六","日"]
        return ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment:.leading,spacing:12) {
                    monthControls
                    if !month.failed.isEmpty { readFailure(day) }
                    LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:4),count:7),spacing:5) {
                        ForEach(weekdays,id:\.self) { Text($0).font(.caption.bold()).foregroundStyle(.secondary) }
                        ForEach(0..<dates.offset,id:\.self) { _ in Color.clear.frame(height:1).accessibilityHidden(true) }
                        ForEach(dates.dates,id:\.self) { date in
                            calendarCell(date,month:month,scale:scale)
                        }
                    }
                    .padding(3)
                    .focusable().focused($gridFocused)
                    .onMoveCommand(perform:move)
                    .onChange(of:day) { newDay in
                        if gridFocused { proxy.scrollTo(newDay) }
                    }
                    .onAppear {
                        if actionFocus == nil { gridFocused = true }
                    }
                    .accessibilityLabel(r3t("北京日期月历","Beijing calendar"))
                    .accessibilityValue(day)
                    calendarLegend
                    if gridFocused {
                        Button(r3t("打开所选日期","Open date")) { select(day,open:true); gridFocused = false }
                            .keyboardShortcut(.return,modifiers:[])
                            .frame(width:0,height:0).clipped().accessibilityHidden(true)
                    }
                }
                .frame(maxWidth:.infinity,alignment:.leading)
                .background(HistoryScrollKeeper(position:selection.calendarPosition).accessibilityHidden(true))
                .accessibilityElement(children:.contain)
            }
        }
    }

    private var monthControls: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack {
                Button { select(JournalCalendar.shift(day,months:-1,today:today)) } label: { Image(systemName:"chevron.left") }
                    .accessibilityLabel(r3t("上月","Previous month"))
                Text(String(day.prefix(7))).font(.title2.bold()).monospacedDigit()
                Button { select(JournalCalendar.shift(day,months:1,today:today)) } label: { Image(systemName:"chevron.right") }
                    .accessibilityLabel(r3t("下月","Next month")).disabled(day.prefix(7) >= today.prefix(7))
                Spacer()
                Button(r3t("回到今天","Today")) { selection.select(today,follow:true); gridFocused = true }
            }
            Picker(r3t("月历指标","Calendar metric"),selection:$selection.metric) {
                ForEach(JournalSummary.metrics) { Text($0.displayName).tag($0) }
            }.labelsHidden().pickerStyle(.segmented)
        }
    }

    private var calendarLegend: some View {
        VStack(alignment:.leading,spacing:5) {
            HStack(spacing:5) {
                ForEach(1...4,id:\.self) { n in
                    RoundedRectangle(cornerRadius:3).fill(color(n)).frame(width:15,height:12)
                }
                Text(r3t("仅与本月已记录值比较","Compared within this month only"))
            }
            Label(r3t("本月已记录最高 · 仅已结束日","Recorded high · completed days only"),systemImage:"crown.fill")
            Text(r3t("— 未记录   ◐ 部分记录   ·   方向键选日，回车打开","— Not recorded   ◐ Partial   ·   Arrows to move, Return to open"))
                .fixedSize(horizontal:false,vertical:true)
        }.font(.caption).foregroundStyle(.secondary)
    }

    private func color(_ n:Int) -> Color {
        n == 0 ? Color.primary.opacity(0.04) : theme.primary.opacity(0.055 + 0.10 * Double(n))
    }

    private func calendarCell(_ date:String, month:JournalMonth, scale:JournalMonth.Scale) -> some View {
        let summary = month.summaries[date]
        let number = summary?.values[metric]
        let level = scale.level(summary,metric:metric)
        let partial = summary?.partial == true
        let peak = date < today && !partial && level > 0 && number == scale.finishedPeak
        let future = date > today
        let failed = month.failed.contains(date)
        let reading = number.map { metric.formatted($0) } ?? r3t("未记录","Not recorded")
        let caption = future ? r3t("未来","Future") : failed ? r3t("读取失败","Read failed") : reading
        let key = summary?.first.map { LocalizedKeyName.display($0) } ?? ""
        let ties = (summary?.ties ?? 0) > 1 ? r3t("并列 \(summary?.ties ?? 0)","Tie \(summary?.ties ?? 0)") : ""
        let status = [date, metric.displayName, caption,
                      partial ? r3t("部分记录","Partial") : "",
                      level > 0 ? r3t("强度 \(level) 档","Level \(level) of 4") : "",
                      peak ? r3t("本月已记录最高","Recorded monthly high") : "",
                      date == today ? r3t("今天","Today") : "", key,ties].filter { !$0.isEmpty }.joined(separator:" · ")
        return VStack(alignment:.leading,spacing:3) {
            HStack(spacing:2) {
                Text(String(date.suffix(2))).font(.caption.weight(.semibold))
                    .foregroundStyle(date == today ? theme.primary : Color.primary)
                Spacer(minLength:0)
                if failed { Image(systemName:"exclamationmark.triangle") }
                else if partial { Image(systemName:"circle.lefthalf.filled") }
                else if peak { Image(systemName:"crown.fill") }
            }
            Text(future ? "" : failed ? "!" : number == nil ? "—" : compact(number ?? 0))
                .font(.caption.monospacedDigit().bold())
            Text(ties.isEmpty ? key : "\(key) \(ties)").foregroundStyle(.secondary)
        }
        .font(.caption2).lineLimit(1).minimumScaleFactor(0.55)
        .padding(5).frame(maxWidth:.infinity,minHeight:61,alignment:.topLeading)
        .background(color(level),in:RoundedRectangle(cornerRadius:8))
        .overlay(RoundedRectangle(cornerRadius:8).strokeBorder(day == date ? theme.primary : .clear,lineWidth:2))
        .opacity(future ? 0.5 : 1).contentShape(Rectangle())
        .id(date).help(status)
        .onTapGesture { select(date,open:true) }
        .accessibilityElement(children:.ignore).accessibilityLabel(status)
        .accessibilityAddTraits(day == date ? [.isButton,.isSelected] : .isButton)
        .accessibilityAction { select(date,open:true) }
        .disabled(future)
    }

    private func compact(_ value:Double) -> String {
        if metric == .distance {
            if value > 0 && value < 0.01 { return "<0.01 m" }
            return "≈" + value.formatted(.number.precision(.fractionLength(0...2))) + " m"
        }
        return value.formatted(.number.precision(.fractionLength(0)))
    }

    private func readFailure(_ date: String) -> some View {
        HStack {
            Label(r3t("部分归档无法读取","Some archives are unavailable"),systemImage:"exclamationmark.triangle")
                .foregroundStyle(.orange)
            Spacer()
            Button(r3t("重试","Retry")) {
                activity.retryJournalArchive(date)
                attempt += 1
            }
        }.font(.caption)
    }

    private func detail(_ state: JournalResponse, wide:Bool) -> some View {
        let selected = state.month.summaries[day]
        let scale = state.month.scale(metric,today:today)
        let peak = day < today && scale.level(selected,metric:metric) > 0 && selected?.values[metric] == scale.finishedPeak
        return VStack(alignment:.leading,spacing:10) {
            HStack {
                if !selection.trail.isEmpty || !wide {
                    Button {
                        selection.back(today)
                        gridFocused = true
                    } label: {
                        Label(selection.trail.isEmpty ? r3t("月历","Calendar") : r3t("返回原日","Back to date"),systemImage:"chevron.backward")
                    }.keyboardShortcut(.cancelAction)
                }
                Text(day).font(.title2.bold()).monospacedDigit()
                Spacer()
                if state.detail != nil {
                    Text(day == today ? r3t("今日累计","Today so far") : r3t("按留存记录","As recorded"))
                        .font(.caption).foregroundStyle(.secondary)
                }
            }
            ScrollView {
                VStack(alignment:.leading,spacing:14) {
                    if peak {
                        Label(metric.displayName + r3t(" · 本月已记录最高"," · Recorded monthly high"),systemImage:"crown.fill")
                            .font(.callout.bold()).foregroundStyle(theme.primary)
                    }
                    if state.month.failed.contains(day) { readFailure(day) }
                    else if let entry = state.detail { leaders(entry.champion) }
                    else {
                        Label(r3t("当天没有本机全局记录","No local global record for this date"),systemImage:"calendar")
                            .foregroundStyle(.secondary)
                    }
                    if controller != nil { links }
                    if let entry = state.detail {
                        numbers(entry)
                        rhythm(entry)
                        newItems(entry,actions:state.actions)
                        anniversary(entry.anniversary)
                    }
                }
                .frame(maxWidth:.infinity,alignment:.leading)
                .padding(.bottom,14)
                .background(HistoryScrollKeeper(position:selection.position).accessibilityHidden(true))
                .accessibilityElement(children:.contain)
            }
        }
    }

    private func leaders(_ champion:JournalChampion) -> some View {
        let title = day == today ? r3t("今日暂列","Today so far") : r3t("当日代表键","Keys of the day")
        return R3Card(title,"keyboard") {
            if champion.leaders.isEmpty {
                Text(reason(champion.status)).foregroundStyle(.secondary)
            } else {
                if champion.leaders.count > 1 {
                    Text(r3t("\(champion.leaders.count) 键并列第一","\(champion.leaders.count) keys tied for first")).font(.callout)
                }
                LazyVStack(alignment:.leading,spacing:8) {
                    ForEach(champion.leaders,id:\.self) { key in
                        Button { navigate("keyWeek",key:key) } label: {
                            HStack(spacing:10) {
                                if let buddy = BuddyLabel.catalog[key] {
                                    CompanionIcon(keyName:key,size:48)
                                    VStack(alignment:.leading,spacing:4) {
                                        Text(LocalizedKeyName.display(key)).font(.headline)
                                        Text(buddy.name).foregroundStyle(.secondary)
                                    }
                                } else {
                                    Text(LocalizedKeyName.display(key)).font(.headline)
                                        .padding(10).background(.primary.opacity(0.08),in:RoundedRectangle(cornerRadius:7))
                                }
                                Spacer()
                                Text(champion.count.formatted() + r3t(" 次"," presses")).monospacedDigit()
                                Image(systemName:"chevron.right").foregroundStyle(.secondary)
                            }.contentShape(Rectangle())
                        }.buttonStyle(.plain).help(r3t("查看整周单键详情","Inspect this key for the week"))
                    }
                }
            }
        }
    }

    private func reason(_ status:JournalChampion.Status) -> String {
        switch status {
        case .zero: return r3t("已记录 0 次按键","Recorded zero presses")
        case .unknown: return r3t("只记录到未识别的键","Only unidentified keys were recorded")
        case .partial: return r3t("仅有部分记录，无法确定代表键","Partial coverage. A leader cannot be verified.")
        case .invalid: return r3t("键频与按键总数不符，已收起排名和热图","Key counts do not match the total. Ranking and heatmap withheld.")
        default: return r3t("无法核实代表键","No verified leading key")
        }
    }

    private func numbers(_ entry:JournalDetail) -> some View {
        let record = entry.record
        let item = HistoryDay(record:record,estimatedMetersPerPoint:activity.estimatedMetersPerPoint)
        let list: [HistoryMetric] = [.presses,.clicks,.left,.right,.middle,.distance,.notches,.continuousScroll,.scroll]
        let fun = FunMetrics(activity:record,estimatedMetersPerPoint:activity.estimatedMetersPerPoint)
        return R3Card(r3t("当天数字","Daily totals"),"chart.bar") {
            LazyVGrid(columns:[GridItem(.adaptive(minimum:130),spacing:10,alignment:.leading)],alignment:.leading,spacing:12) {
                ForEach(list) { m in
                    VStack(alignment:.leading,spacing:2) {
                        Text(m.displayName).font(.caption).foregroundStyle(.secondary)
                        Text(m.formatted(JournalSummary.value(m, in:item))).font(.body.weight(.semibold)).monospacedDigit()
                    }.accessibilityElement(children:.combine).help(m.helpText ?? "")
                }
            }
            if let line = fun.trackLapsText {
                Text(r3t(line,"About \((fun.meters / 400).formatted(.number.precision(.fractionLength(0...2)))) laps of a 400 m track"))
                    .font(.callout).foregroundStyle(.secondary)
            }
            if JournalSummary.safeCount(fun.presses) != nil, let line = fun.fingerWeightText {
                Text(r3t(line,"About \((Double(fun.presses) * 0.05).formatted(.number.precision(.fractionLength(0...1)))) kg of key actuation force in total"))
                    .font(.callout).foregroundStyle(.secondary)
            }
            if let line = fun.scrollHeightText {
                Text(r3t(line,"About \((fun.scrollMeters / 3).formatted(.number.precision(.fractionLength(0...1)))) floors of scrolling"))
                    .font(.callout).foregroundStyle(.secondary)
            }
            if !entry.heatmap.isEmpty {
                let tags = entry.tags(day:day,theme:activity.tagTheme)
                if let first = tags.first {
                    Divider()
                    Text(tags.map(\.title).joined(separator:" · ")).font(.headline)
                    Text(first.reason).font(.callout)
                    Text(r3t("按留存记录生成","Based on retained records")).font(.caption).foregroundStyle(.secondary)
                }
            }
        }
    }

    private func rhythm(_ entry:JournalDetail) -> some View {
        let fun = FunMetrics(activity:entry.record,estimatedMetersPerPoint:activity.estimatedMetersPerPoint)
        return R3Card(r3t("键盘与节奏","Keyboard & rhythm"),"waveform.path.ecg") {
            if let burst = fun.peakBurst {
                Text(r3t("按键最多的 15 分钟","Busiest 15 minutes")).font(.caption).foregroundStyle(.secondary)
                Text(burst.intervalLabel + " · " + burst.presses.formatted() + r3t(" 次"," presses"))
                    .monospacedDigit().font(.headline)
                if let rhythm = entry.record.rhythm {
                    HStack(alignment:.bottom,spacing:1) {
                        ForEach(0..<96,id:\.self) { slot in
                            let count = rhythm[slot]?.presses ?? 0
                            Rectangle().fill(count > 0 ? theme.primary : .secondary.opacity(0.2))
                                .frame(height:max(1, 48 * CGFloat(count) / CGFloat(burst.presses)))
                                .help(RhythmDay.intervalLabel(slot) + " · " + (rhythm[slot]?.presses.formatted() ?? "—"))
                        }
                    }.frame(height:48).accessibilityHidden(true)
                    HStack { Text("00:00"); Spacer(); Text("12:00"); Spacer(); Text("24:00") }
                        .font(.caption2).foregroundStyle(.secondary)
                }
            } else {
                Text(r3t("当天没有可用分时数据","No usable time slots for this date")).foregroundStyle(.secondary)
            }
            if !entry.heatmap.isEmpty {
                Divider()
                ScrollView(.horizontal) {
                    KeyboardHeatmapView(keys:entry.heatmap,theme:theme,localLayout:$selection.layout)
                        .frame(minWidth:520).padding(.bottom,8)
                }
            }
        }
    }

    @ViewBuilder private func newItems(_ entry:JournalDetail, actions:[String:String]) -> some View {
        let medals = MedalActions.journalTitles(on:day,dates:actions)
        if !entry.shortcuts.isEmpty || !medals.isEmpty {
            R3Card(r3t("新点亮","Newly unlocked"),"sparkles") {
                if !entry.shortcuts.isEmpty {
                    Text(entry.shortcuts.map(\.keys).joined(separator:" · "))
                    Button(r3t("回快捷键图鉴核对","Verify in Shortcut Atlas")) {
                        controller?.workspace.openJournalCollection(.atlas)
                    }
                }
                if !medals.isEmpty {
                    Text(medals.joined(separator:" · "))
                    Button(r3t("查看成长与徽章","View growth & medals")) {
                        controller?.workspace.openJournalCollection(.journey)
                    }
                }
            }
        }
    }

    @ViewBuilder private func anniversary(_ prior:JournalDetail.Anniversary) -> some View {
        switch prior {
        case .missing: EmptyView()
        case .noDate:
            Text(r3t("上一年没有这一天","No matching date last year")).foregroundStyle(.secondary)
        case let .failed(date):
            R3Card(r3t("那年今日","On this day") + " · " + date,"clock.arrow.circlepath") { readFailure(date) }
        case let .available(date,total,ranking):
            R3Card(r3t("那年今日","On this day") + " · " + date,"clock.arrow.circlepath") {
                if let total {
                    Text(total.formatted() + r3t(" 次按键"," key presses")).font(.headline)
                } else {
                    Text(r3t("按键总数无法核实","Unverified key total")).font(.headline)
                }
                Text(ranking.leaders.isEmpty ? reason(ranking.status) :
                     ranking.leaders.map { LocalizedKeyName.display($0) }.joined(separator:" · "))
                Button(r3t("查看这一天","Open this day")) { selection.visit(date) }
            }
        }
    }

    private var links: some View {
        LazyVGrid(columns:[GridItem(.adaptive(minimum:136))],alignment:.leading,spacing:8) {
            Button { confirm("tasks") } label: {
                Label(r3t("当天结算单","Task receipts"),systemImage:"doc.text")
            }.focused($actionFocus,equals:"tasks")
            Button { confirm("apps") } label: {
                Label(r3t("应用统计","App statistics"),systemImage:"square.grid.2x2")
            }.focused($actionFocus,equals:"apps")
            Button { navigate("board") } label: {
                Label(r3t("键帽风云榜","Key charts"),systemImage:"chart.bar")
            }
            Button { navigate("weekly") } label: {
                Label(r3t("个人周报","Weekly report"),systemImage:"calendar")
            }
        }
    }

    private func confirm(_ destination:String) {
        guard let expected = response?.query else { return }
        let note = destination == "tasks" ? r3t("按北京结算日查看整张单。","Receipts are grouped by Beijing completion date.") : ""
        prompt = R3Prompt(title:destination == "apps" ? r3t("进入应用统计","Open app statistics") : r3t("进入当天结算单","Open task receipts"),
                          detail:day + " · " + r3t("将进入本机详情，可能显示名称或任务。","Local details may show app names or tasks. ") + note) {
            guard response?.query == expected, expected.privacy == activity.privacy.revision,
                  expected.history == activity.historyRevision, expected.day == day, expected.today == today else { return }
            navigate(destination)
        }
    }

    private func navigate(_ destination:String, key:String? = nil) {
        guard let controller, active, activity.journalReadable, day <= today,
              controller.workspace.selectedTab == .history, controller.workspace.privacy == nil else { return }
        controller.openPrivacy(destination,id:key,source:"journal",completionDay:destination == "tasks" ? day : nil,
                               journalDay:destination == "tasks" ? nil : day)
    }
}
