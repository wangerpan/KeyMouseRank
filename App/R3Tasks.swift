import SwiftUI

private let taskSymbols = ["scope","chevron.left.forwardslash.chevron.right","pencil","paintbrush","book","person.3","gamecontroller","ellipsis.circle"]
private let taskColors:[Color] = [.teal,.blue,.orange,.purple,.green,.pink,.brown,.indigo]
private func taskName(_ index:Int) -> String {
    let kinds = [("专注","Focus"),("编程","Coding"),("写作","Writing"),("设计","Design"),
                 ("学习","Study"),("会议","Meeting"),("游戏","Gaming"),("其他","Other")]
    guard kinds.indices.contains(index) else { return "–" }
    return r3t(kinds[index].0,kinds[index].1)
}
private func taskTime(_ raw:Double) -> String {
    if raw > 0 && raw < 1 { return r3t("不足 1 秒","< 1 s") }
    let seconds = Int(raw)
    return String(format:"%02lld:%02lld:%02lld",seconds/3600,seconds/60%60,seconds%60)
}
private func receiptName(_ record:R3Data) -> String {
    taskName(record.r3Int("kind")) + " · #" + String(record.r3Int("number"))
}

struct NativeTaskStrip:View {
    @ObservedObject var activity:ActivityStore
    let controller:AppController
    private var label:String {
        if activity.privacy.blocked { return r3t("待核对","Review required") }
        if activity.privacy.timingTask { return r3t("计时中","Running") }
        return activity.privacy.state.taskDraft == nil ? r3t("未开始","Ready") : r3t("已暂停","Paused")
    }
    var body:some View {
        Button { controller.openPrivacy("tasks",source:"task-strip") } label: {
            HStack {
                Image(systemName:"stopwatch").font(.title2).foregroundStyle(.tint)
                VStack(alignment:.leading,spacing:4) {
                    Text(r3t("键鼠秒表","Stopwatch")).font(.headline)
                    Text(label).foregroundStyle(.secondary)
                }
                Spacer()
                Image(systemName:"chevron.right")
            }.padding().background(.quaternary.opacity(0.5),in:RoundedRectangle(cornerRadius:12))
        }.buttonStyle(.plain).modifier(ToolReturnFocus(workspace:controller.workspace,id:"task-strip"))
    }
}

private struct ReceiptFilter:Equatable {
    var period = "all"
    var from = RankDay.key(), to = RankDay.key()
    var cats = Set<Int>()
    var length = 0
    var longest = false
    var segment = 0
    var valid:Bool { period != "custom" || (from <= to && to <= RankDay.key() && TaskReview.day(from) != nil && TaskReview.day(to) != nil) }
    var payload:R3Data {
        ["period":period,"from":from,"to":to,"cats":Array(cats).sorted(),"len":length,"longest":longest,"segment":segment]
    }
}

enum TaskMeasure:String, CaseIterable {
    case seconds,pauses,keys,clicks,left,middle,right,meters,notches,scroll,keyRate,clickRate
    var title:String {
        switch self {
        case .seconds:return r3t("净时长","Net time")
        case .pauses:return r3t("暂停次数","Pauses")
        case .keys:return r3t("按键次数","Keys")
        case .clicks:return r3t("鼠标点击","Clicks")
        case .left:return r3t("左键","Left")
        case .middle:return r3t("中键","Middle")
        case .right:return r3t("右键","Right")
        case .meters:return r3t("光标移动 · 米","Cursor · m")
        case .notches:return r3t("滚轮格数","Wheel notches")
        case .scroll:return r3t("连续滚动 · 点","Continuous · pt")
        case .keyRate:return r3t("按键 / 分钟","Keys / min")
        case .clickRate:return r3t("点击 / 分钟","Clicks / min")
        }
    }
    func value(_ row:R3Data) -> Double? {
        if self == .keyRate || self == .clickRate {
            let seconds = row.r3Number("seconds")
            guard seconds >= 1 else { return nil }
            return row.r3Number(self == .keyRate ? "keys":"clicks")*60/seconds
        }
        return (row[rawValue] as? NSNumber)?.doubleValue
    }
    func display(_ x:Double?) -> String {
        guard let x else { return "–" }
        if self == .seconds { return taskTime(x) }
        if x>0 && x<0.1 { return "< 0.1" }
        return x.formatted(.number.precision(.fractionLength(0...1)))
    }
    func delta(_ row:R3Data,_ base:R3Data) -> String {
        if row.r3Text("id") == base.r3Text("id") { return r3t("基准","Baseline") }
        guard let a = value(row),let b = value(base) else { return r3t("不可比","N/A") }
        if a == b { return r3t("相同","Same") }
        return (a>b ? "+" : "−") + display(abs(a-b))
    }
}

struct R3Tasks: View {
    @ObservedObject var activity:ActivityStore
    @ObservedObject var friends:FriendsStore
    let controller:AppController
    let route:PrivacyRoute
    @State private var segment = 0
    @State private var kind = 0
    @State private var snapshot:R3Data = [:]
    @State private var busy = false
    @State private var operation = false
    @State private var ticket:String?
    @State private var offset = 0
    @State private var filter = ReceiptFilter()
    @State private var reviewOrigin:ReceiptFilter?
    @State private var pick = false
    @State private var chosen:[String] = []
    @State private var labels:[String:String] = [:]
    @State private var compare = false
    @State private var baseline:String?
    @State private var message:String?
    @State private var prompt:R3Prompt?
    @State private var countTrend = false
    @State private var generation = UUID()
    @State private var restored:String?
    @State private var scrollTarget:String?
    @FocusState private var focus:String?
    private var current:Bool {
        controller.workspace.privacy?.navigationID == route.navigationID && !activity.sessionHidden && !activity.presentation
    }
    private var summary:R3Data { snapshot.r3Item("taskSummary") }
    private var owner:MainWorkspaceModel { controller.workspace }
    private var draft:R3Data { snapshot.r3Item("draftTask") }
    private var available:Bool { activity.canControlTask && snapshot.r3Bool("available") && !operation && !busy }
    private var timer:Bool { segment == 0 && ticket == nil }
    private var invalid:Bool { snapshot.r3Bool("taskError") || snapshot["taskCount"] == nil || activity.privacy.blocked }
    private var savedCount:Int { snapshot.r3Int("taskCount") }
    private var selectedCount:Int { summary.r3Int("count") }
    private var favorites:Int { snapshot.r3Int("taskFavorites") }
    private var isRunning:Bool { snapshot.r3Bool("timing") }

    var body:some View {
        VStack(spacing:10) {
            Picker(r3t("键鼠秒表","Stopwatch"),selection:Binding(get:{ segment },set:selectTab)) {
                Text(r3t("计时","Timer")).tag(0)
                Text(r3t("任务记录","History")).tag(1)
                Text(r3t("复盘","Review")).tag(2)
            }.labelsHidden().pickerStyle(.segmented).padding(.horizontal,18).disabled(operation)
            if let message {
                HStack {
                    Text(message).foregroundStyle(.orange)
                    Spacer()
                    Button(r3t("重新读取","Reload")) { load() }
                }.padding(.horizontal,18)
            }
            if !activity.canControlTask && !activity.privacy.blocked {
                Text(r3t("全局暂停或监听不可用，可信历史仍可查看。请先恢复统计，再手动继续任务。","Read-only while paused or unavailable. Resume tracking, then continue manually."))
                    .foregroundStyle(.orange).font(.callout)
            }
            receiptBody
        }.padding(.top,10)
        .sheet(item:$prompt) { R3Confirmation(prompt:$0,controller:controller) }
        .onAppear {
            if route.metric == "review" { segment = 2; filter = ReceiptFilter(period:"week") }
            if route.metric == "history" { segment = 1 }
            if let day = route.completionDay {
                guard TaskReview.day(day) != nil,day <= RankDay.key() else { message = stale; return }
                segment = 1; filter = ReceiptFilter(period:"custom",from:day,to:day)
            }
            if let id = route.id { segment = 1; ticket = id }
            load()
        }
        .onDisappear {
            generation = UUID(); snapshot = [:];prompt = nil;labels = [:];chosen = []
            if current { owner.toolBack = nil }
        }
        .onChange(of:activity.privacyRevision) { _ in
            if !operation && current && snapshot.r3Int("revision") != activity.privacy.revision {
                prompt = nil; load()
            }
        }
        .onChange(of:activity.status) { _ in if !operation && current { prompt = nil; load() } }
        .onChange(of:activity.today) { _ in if !operation && current { prompt = nil; load() } }
    }

    private var receiptBody:some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment:.leading,spacing:14) {
                    Color.clear.frame(height:0).id("first")
                    if snapshot.isEmpty && busy { ProgressView() }
                    else if invalid {
                        Text(r3t("记录暂不可读，请核对保护状态或重新筛选。","Records unavailable. Review protection or reset filters."))
                        Button(r3t("返回任务记录","Return to history")) { reset(1) }
                    } else if timer {
                        timerView
                    } else if ticket != nil {
                        receipt
                    } else if compare {
                        comparison
                    } else {
                        filters
                        if segment == 2 { review }
                        else { history }
                    }
                }.padding(.horizontal,18).padding(.bottom,18)
                    .disabled(busy || operation)
            }
            .onChange(of:scrollTarget) { id in
                guard let id else { return }
                proxy.scrollTo(id,anchor:id == "first" ? .top : .center)
                focus = id
                scrollTarget = nil
            }
        }
    }
    private var stale:String { r3t("记录或授权已变化，请核对最新状态。","Records or permissions changed. Check the latest state.") }
    private func updateBack() {
        guard current else { return }
        if ticket != nil || compare || reviewOrigin != nil {
            owner.toolBack = {
                guard !operation,current else { return }
                if let id = ticket {
                    ticket = nil;restored = id
                } else if compare {
                    compare = false;restored = "compare"
                } else if let origin = reviewOrigin {
                    segment = 2;filter = origin;offset = 0;clearSelection();reviewOrigin = nil
                }
                load()
            }
        } else { owner.toolBack = nil }
        owner.visibleTool = ticket == nil ? "tasks" : "receipt"
    }
    private func clearSelection() {
        chosen = [];labels = [:];compare = false;pick = false;baseline = nil
    }
    private func reset(_ index:Int) {
        segment = index;ticket = nil;offset = 0;reviewOrigin = nil
        filter = ReceiptFilter(period:index == 2 ? "week":"all")
        clearSelection();load()
    }
    private func selectTab(_ index:Int) {
        guard index != segment || compare || ticket != nil else { return }
        guard !chosen.isEmpty else { reset(index);return }
        confirmSelectionLoss { reset(index) }
    }
    private func confirmSelectionLoss(_ then:@escaping () -> Void) {
        prompt = R3Prompt(title:r3t("清除多选","Clear selection"),
                          detail:r3t("将清除已选结算单与基准，历史保留。","Clear selected receipts and baseline. History stays."),confirm:then)
    }
    private func change(_ patch:(inout ReceiptFilter) -> Void) {
        var next = filter; patch(&next)
        guard next != filter else { return }
        guard next.valid else { message = r3t("起止日期无效。","Invalid date range.");return }
        next.segment = 0
        let apply = { filter = next;offset = 0;clearSelection();load() }
        if chosen.isEmpty { apply() } else { confirmSelectionLoss(apply) }
    }
    private func drill(_ day:String? = nil,category:Int? = nil,longest:Bool = false) {
        reviewOrigin = filter
        if let day { filter.period = "custom"; filter.from = day;filter.to = day }
        if let category { filter.cats = [category] }
        filter.segment = 0;filter.longest = longest;segment = 1;offset = 0
        load()
    }
    private func load(keepMessage:Bool = false) {
        guard current,!operation else { return }
        updateBack()
        if !keepMessage { message = nil }
        let token = UUID()
        generation = token
        var query:R3Data = ["action":"read","page":"tasks","timerOnly":timer]
        if !timer {
            query["offset"] = offset; query["taskFilter"] = filter.payload
            query["receiptId"] = ticket
            if compare { query["taskIds"] = chosen }
        }
        busy = true
        Task { @MainActor in
            do {
                let next = try await activity.privacyRequest(query,friends:friends)
                guard current,token == generation else { return }
                snapshot = next; offset = next.r3Int("offset")
                if next.r3Bool("taskError") || next["taskCount"] == nil {
                    clearSelection();ticket = nil;message = stale
                }
                busy = false
                scrollTarget = restored ?? "first";restored = nil
            } catch {
                guard current,token == generation else { return }
                busy = false; snapshot = [:];message = stale
            }
        }
    }

    private func submit(_ op:String,id:String? = nil,mask:Int? = nil,danger:String? = nil) {
        guard available,current,let revision = snapshot["revision"] as? Int else { return }
        var request:R3Data = ["action":"task","page":"tasks","op":op,"confirmed":true,"revision":revision,
                              "kind":kind,"timerOnly":true]
        request["id"] = id;request["mask"] = mask
        let day = RankDay.key()
        let act = {
            guard current,available,day == RankDay.key(),activity.privacy.revision == revision else { message = stale;return }
            operation = true
            let adjacent = snapshot["nextTicket"] as? String ?? snapshot["previousTicket"] as? String
            Task { @MainActor in
                do {
                    guard current,activity.canControlTask,day == RankDay.key() else { throw PrivacyFailure.outdated }
                    _ = try await activity.privacyRequest(request,friends:friends)
                    guard current else { return }
                    operation = false
                    switch op {
                    case "finish":
                        segment = 1; filter = ReceiptFilter(); clearSelection(); ticket = id; offset = 0;reviewOrigin = nil
                    case "repeat":reset(0);return
                    case "clear":reset(1);return
                    case "delete":
                        ticket = (compare || filter.longest) ? nil : adjacent
                        clearSelection()
                    default:break
                    }
                    load()
                } catch {
                    guard current else { return }
                    operation = false;message = stale;load(keepMessage:true)
                }
            }
        }
        if let danger {
            let title = op == "discard" ? r3t("放弃任务","Discard") : op == "clear" ? r3t("清空全部","Clear all") : r3t("删除结算单","Delete receipt")
            prompt = R3Prompt(title:title,detail:danger,destructive:true,confirm:act)
        } else { act() }
    }

    @ViewBuilder private var timerView:some View {
        R3Card(r3t("键鼠秒表","Stopwatch"),"stopwatch") {
            if draft.isEmpty {
                LazyVGrid(columns:[GridItem(.adaptive(minimum:128))],spacing:10) {
                    ForEach((0..<8).sorted { isFavorite($0) && !isFavorite($1) },id:\.self) { i in
                        HStack {
                            Button { kind = i } label: {
                                Label(taskName(i),systemImage:taskSymbols[i]).frame(maxWidth:.infinity)
                            }.tint(kind == i ? Color.accentColor : Color.secondary)
                                .buttonStyle(.borderedProminent)
                            Button { submit("favorites",mask:favorites ^ (1 << i)) } label: {
                                Label(r3t("置顶","Pin") + taskName(i),systemImage:isFavorite(i) ? "star.fill":"star")
                            }.labelStyle(.iconOnly).buttonStyle(.plain).disabled(!available)
                        }
                    }
                }
                face([:])
                Button(r3t("开始任务","Start task") + " · " + taskName(kind)) { submit("start") }
                    .buttonStyle(.borderedProminent).disabled(!available)
            } else {
                TimelineView(.periodic(from:.now,by:1)) { _ in
                    let currentTask = activity.privacy.snapshot(["page":"tasks","timerOnly":true]).r3Item("draftTask")
                    if !currentTask.isEmpty { face(currentTask) }
                }
                let id = draft.r3Text("id")
                HStack {
                    Button(isRunning ? r3t("暂停","Pause") : r3t("继续","Resume")) { submit(isRunning ? "pause":"resume",id:id) }
                    Button(r3t("结束并结算","Finish")) { submit("finish",id:id) }.buttonStyle(.borderedProminent)
                    if !isRunning {
                        Button(r3t("放弃草稿","Discard draft")) {
                            submit("discard",id:id,danger:receiptName(draft)+r3t(" · 将永久删除未结草稿，已结算历史保留。"," · Discard unfinished task permanently. Receipts stay."))
                        }
                    }
                }.disabled(!available)
            }
            Text(r3t("复用有效全局输入，暂停时长不计。中断后需手动继续。仅在本机保存汇总，不记录输入内容。","Uses valid global input. Pauses excluded. Resume manually after interruptions. Local totals only."))
                .font(.callout).foregroundStyle(.secondary)
        }
        Button(r3t("查看任务记录","View task history") + " · \(savedCount)") { selectTab(1) }
    }
    private func isFavorite(_ k:Int) -> Bool { favorites & (1 << k) != 0 }
    private func face(_ r:R3Data) -> some View {
        let seconds = r.r3Number("seconds")
        return VStack(spacing:12) {
            if !r.isEmpty { Text(receiptName(r)+" · "+(isRunning ? r3t("运行中","Running") : r3t("已暂停","Paused"))) }
            ZStack {
                Circle().stroke(.quaternary,lineWidth:8)
                Circle().trim(from:0,to:CGFloat(seconds.truncatingRemainder(dividingBy:60)/60))
                    .stroke(.tint,style:StrokeStyle(lineWidth:8,lineCap:.round)).rotationEffect(.degrees(-90))
                Text(taskTime(seconds)).font(.title.bold().monospacedDigit()).minimumScaleFactor(0.65).lineLimit(1).padding(14)
            }.frame(width:176,height:176)
            if !r.isEmpty {
                Text(r3t("\(r.r3Int("keys")) 键 · \(r.r3Int("clicks")) 次点击","\(r.r3Int("keys")) keys · \(r.r3Int("clicks")) clicks"))
                if r.r3Bool("interrupted") { Text(r3t("曾中断","Interrupted")).foregroundStyle(.orange) }
            }
        }.frame(maxWidth:.infinity)
    }

    private var filters:some View {
        VStack(alignment:.leading,spacing:8) {
            HStack {
                Picker(r3t("结算日","End date"),selection:Binding(get:{filter.period},set:{ p in change { $0.period = p } })) {
                    Text(r3t("全部","All")).tag("all")
                    Text(r3t("今天","Today")).tag("today")
                    Text(r3t("本周","This week")).tag("week")
                    Text(r3t("本月","This month")).tag("month")
                    Text(r3t("自定义","Custom")).tag("custom")
                }.fixedSize()
                Menu {
                    ForEach(0..<8,id:\.self) { i in
                        Toggle(taskName(i),isOn:Binding(get:{filter.cats.contains(i)},set:{ flag in
                            change { f in
                                if flag { f.cats.insert(i) } else { f.cats.remove(i) }
                            }
                        }))
                    }
                } label: {
                    Text(filter.cats.isEmpty ? r3t("全部类别","All categories") : r3t("\(filter.cats.count) 类","\(filter.cats.count) categories"))
                }.fixedSize()
                Picker(r3t("净时长","Duration"),selection:Binding(get:{filter.length},set:{ value in change { $0.length = value } })) {
                    Text(r3t("不限时长","Any length")).tag(0)
                    Text("< 15 min").tag(1)
                    Text("15 – <30 min").tag(2)
                    Text("30 – <60 min").tag(3)
                    Text("≥ 60 min").tag(4)
                }.labelsHidden().fixedSize()
                Button(r3t("清除筛选","Clear filters")) { change { $0 = ReceiptFilter() } }
            }
            if filter.period == "custom" {
                HStack {
                    DatePicker(r3t("从","From"),selection:Binding(get:{ RankDay.date(filter.from) ?? Date() },
                        set:{ date in change { $0.from = RankDay.key(date) } }),in:...Date(),displayedComponents:.date)
                    DatePicker(r3t("至","To"),selection:Binding(get:{ RankDay.date(filter.to) ?? Date() },
                        set:{ date in change { $0.to = RankDay.key(date) } }),in:...Date(),displayedComponents:.date)
                }.environment(\.calendar,RankDay.calendar).environment(\.timeZone,RankDay.calendar.timeZone)
            }
            HStack {
                Text(r3t("仅本机 · 北京结算日","Local · Beijing dates") + " · " + summary.r3Text("from") + " – " + summary.r3Text("to"))
                    .font(.caption).foregroundStyle(.secondary)
                Spacer()
                Toggle(r3t("仅看最长任务","Longest only"),
                       isOn:Binding(get:{filter.longest},set:{ flag in change { $0.longest = flag } }))
            }
            if !draft.isEmpty {
                Button(r3t("查看未结任务 · 未计入汇总","View ongoing task · excluded from totals")) { selectTab(0) }.buttonStyle(.link)
            }
            if !filter.cats.isEmpty { Text(filter.cats.sorted().map(taskName).joined(separator:" · ")).font(.caption) }
        }
    }

    private func choose(_ row:R3Data) {
        let id = row.r3Text("id")
        if let index = chosen.firstIndex(of:id) {
            chosen.remove(at:index); labels[id] = nil
            if baseline == id { baseline = chosen.first }
        } else if chosen.count < 4 {
            chosen.append(id);labels[id] = receiptName(row)
            if baseline == nil { baseline = id }
        }
    }

    @ViewBuilder private var history:some View {
        let tickets = snapshot.r3List("tickets")
        R3Card(r3t("任务记录","History")+" · \(selectedCount) / \(savedCount)","list.bullet.rectangle") {
            HStack {
                Button(pick ? r3t("退出多选","Exit selection") : r3t("对比结算单","Compare receipts")) {
                    if pick { clearSelection() } else { pick = true }
                }.disabled(selectedCount < 2 && !pick)
                Spacer()
                Button(selectedCount == savedCount ? r3t("清空全部结算单","Clear all receipts") :
                        r3t("清空全部结算单（含未显示项）","Clear all including hidden receipts")) {
                    submit("clear",danger:r3t("永久清空全部 \(savedCount) 张结算单，包括筛选外的记录。保留未结草稿、常用类别与全局统计。","Permanently remove all \(savedCount) receipts including filtered records. Keep draft, favorites and global totals."))
                }.disabled(!available || savedCount == 0 || pick)
            }
            if selectedCount < 2 {
                Text(r3t("至少需要 2 张结算单，调整筛选或完成新任务后可对比。","Compare at least two receipts. Change filters or complete more tasks."))
                    .font(.callout).foregroundStyle(.secondary)
            }
            ForEach(tickets.indices,id:\.self) { i in
                let row = tickets[i]
                let id = row.r3Text("id")
                Divider()
                HStack {
                    if pick {
                        Toggle(r3t("选择","Select") + receiptName(row),isOn:Binding(get:{chosen.contains(id)},set:{ _ in choose(row) }))
                            .labelsHidden().disabled(chosen.count == 4 && !chosen.contains(id))
                    }
                    Button {
                        ticket = id;load()
                    } label: {
                        HStack {
                            Label(receiptName(row),systemImage:taskSymbols[row.r3Int("kind")])
                            Text(row.r3Text("end")).foregroundStyle(.secondary)
                            Spacer()
                            Text(taskTime(row.r3Number("seconds")))
                            Text(r3t("\(row.r3Int("keys")) 键 · \(row.r3Int("clicks")) 点击","\(row.r3Int("keys")) keys · \(row.r3Int("clicks")) clicks")).foregroundStyle(.secondary)
                            Image(systemName:"chevron.right")
                        }.monospacedDigit().contentShape(Rectangle())
                    }.buttonStyle(.plain).focused($focus,equals:id)
                }.id(id)
            }
            if selectedCount>10 {
                HStack {
                    Button(r3t("上一页","Previous")) { offset -= 10;load() }.disabled(offset == 0)
                    Text("\(offset/10+1) / \((selectedCount+9)/10)").monospacedDigit()
                    Button(r3t("下一页","Next")) { offset += 10;load() }.disabled(offset+10>=selectedCount)
                }
            }
        }
        if pick {
            R3Card(r3t("已选 \(chosen.count)/4","Selected \(chosen.count)/4"),"checkmark.circle") {
                ForEach(chosen,id:\.self) { id in
                    HStack {
                        Text(labels[id] ?? "–")
                        Spacer()
                        Button(r3t("移除选择","Deselect")) { choose(["id":id]) }
                    }
                }
                Button(r3t("开始对比","Compare")) { compare = true;load() }
                    .buttonStyle(.borderedProminent).disabled(chosen.count < 2)
                    .focused($focus,equals:"compare").id("compare")
            }
        }
    }

    private var receipt:some View {
        let row = snapshot.r3Item("receipt")
        return R3Card(receiptName(row),"doc.text") {
            HStack {
                Text(row.r3Text("day")+" – "+row.r3Text("end"))
                if row.r3Bool("interrupted") { Text(r3t("曾中断","Interrupted")).foregroundStyle(.orange) }
                Spacer()
                Button(r3t("上一张","Previous")) { ticket = snapshot["previousTicket"] as? String;load() }
                    .disabled(snapshot["previousTicket"] == nil)
                Text("\(snapshot.r3Int("ticketPosition")+1) / \(snapshot.r3Int("ticketTotal"))")
                Button(r3t("下一张","Next")) { ticket = snapshot["nextTicket"] as? String;load() }
                    .disabled(snapshot["nextTicket"] == nil)
            }
            LazyVGrid(columns:[GridItem(.adaptive(minimum:148))],spacing:14) {
                ForEach(TaskMeasure.allCases,id:\.self) { field in
                    VStack(alignment:.leading) {
                        Text(field.title).foregroundStyle(.secondary)
                        Text(field.display(field.value(row))).font(.title3.bold().monospacedDigit())
                    }.frame(maxWidth:.infinity,alignment:.leading).padding(10)
                        .background(.quaternary.opacity(0.35),in:RoundedRectangle(cornerRadius:8))
                }
            }
            Text(r3t("不足 1 秒不计算频率，暂停次数含保护中断。","No rates below one second. Pause count includes interruptions."))
                .font(.caption).foregroundStyle(.secondary)
            HStack {
                if draft.isEmpty {
                    Button(r3t("再来一次","Repeat")) { submit("repeat",id:ticket) }
                        .disabled(!available).buttonStyle(.borderedProminent)
                } else { Button(r3t("查看当前任务","View current task")) { selectTab(0) } }
                Spacer()
                Button(r3t("删除结算单","Delete receipt")) {
                    submit("delete",id:ticket,danger:receiptName(row)+" · "+row.r3Text("end")+"\n" +
                           r3t("永久删除此单，保留草稿、其他记录和全局统计。","Permanently delete this receipt. Keep the draft, other records and global statistics."))
                }.disabled(!available)
            }
        }
    }

    @ViewBuilder private var comparison:some View {
        let entries = snapshot.r3List("taskCompare")
        let base = entries.first { $0.r3Text("id") == baseline } ?? entries.first ?? [:]
        R3Card(r3t("结算单对比","Compare receipts"),"arrow.left.arrow.right") {
            HStack {
                Button(r3t("调整选择","Edit selection")) { owner.toolBack?() }
                Spacer()
                Picker(r3t("基准","Baseline"),selection:Binding(get:{baseline ?? ""},set:{ baseline = $0 })) {
                    ForEach(chosen,id:\.self) { id in Text(labels[id] ?? "–").tag(id) }
                }.fixedSize()
            }
            Text(r3t("差值为各项减去基准。点击类别看原单，正负不代表优劣。","Each value minus the baseline. Choose a category to view the receipt. Signs do not rate performance."))
                .font(.callout).foregroundStyle(.secondary)
            HStack {
                Color.clear.frame(width:104,height:1)
                ForEach(entries.indices,id:\.self) { i in
                    let row = entries[i]
                    VStack {
                        Button(receiptName(row)) { ticket = row.r3Text("id");load() }
                            .buttonStyle(.link).focused($focus,equals:row.r3Text("id")).id(row.r3Text("id"))
                        Text(row.r3Text("day") + " – " + row.r3Text("end")).font(.caption)
                        if row.r3Bool("interrupted") { Text(r3t("曾中断","Interrupted")).font(.caption).foregroundStyle(.orange) }
                    }.frame(maxWidth:.infinity)
                }
            }
            ForEach(TaskMeasure.allCases,id:\.self) { field in
                Divider()
                HStack {
                    Text(field.title).frame(width:104,alignment:.leading)
                    ForEach(entries.indices,id:\.self) { i in
                        let row = entries[i]
                        VStack {
                            Text(field.display(field.value(row))).fontWeight(.medium)
                            Text(field.delta(row,base)).font(.caption)
                                .foregroundStyle(row.r3Text("id") == baseline ? Color.accentColor : Color.secondary)
                        }.frame(maxWidth:.infinity).monospacedDigit()
                    }
                }
            }
        }
    }

    @ViewBuilder private var review:some View {
        let seconds = summary.r3Number("seconds")
        let groups = summary.r3List("groups").sorted {
            let a = $0.r3Number("seconds"), b = $1.r3Number("seconds")
            return a == b ? $0.r3Int("k") < $1.r3Int("k") : a > b
        }
        R3Card(r3t("任务复盘","Review"),"chart.bar") {
            Text(r3t("\(selectedCount) 份 · 净时长 ","\(selectedCount) receipts · Net time ") + taskTime(seconds)).font(.title2.weight(.semibold).monospacedDigit())
            if selectedCount > 0 {
                Text(r3t("平均时长 ","Average ") + taskTime(seconds/Double(selectedCount)))
                Text(r3t("\(summary.r3Int("keys")) 键 · \(summary.r3Int("clicks")) 次点击","\(summary.r3Int("keys")) keys · \(summary.r3Int("clicks")) clicks"))
                HStack {
                    Button(r3t("查看记录","View history")) { drill(longest:filter.longest) }
                    Button(r3t("最长任务","Longest tasks")+" · "+taskTime(summary.r3Number("longest"))+" × \(summary.r3Int("ties"))") { drill(longest:true) }
                }
            } else { Text(r3t("此范围暂无记录。","No receipts in this range.")) }
        }
        trend
        R3Card(r3t("分类汇总","Categories"),"chart.pie") {
            HStack(spacing:22) {
                if seconds>0 {
                    ZStack {
                        ForEach(groups.indices,id:\.self) { i in
                            let g = groups[i]
                            let part = g.r3Number("seconds") / seconds
                            let start = groups.prefix(i).reduce(0.0) { $0+$1.r3Number("seconds") } / seconds
                            if part>0 {
                                Circle().trim(from:CGFloat(start),to:CGFloat(min(start+part,1)))
                                    .stroke(taskColors[g.r3Int("k")],lineWidth:22)
                                    .rotationEffect(.degrees(-90))
                                    .onTapGesture { drill(category:g.r3Int("k")) }
                                    .accessibilityHidden(true)
                            }
                        }
                        Text("\(selectedCount)").font(.title.bold())
                    }.frame(width:112,height:112).padding(12)
                }
                VStack(alignment:.leading,spacing:10) {
                    ForEach(groups.indices,id:\.self) { i in
                        let g = groups[i]
                        let key = g.r3Int("k")
                        Button { drill(category:key) } label: {
                            VStack(alignment:.leading,spacing:4) {
                                HStack {
                                Label(taskName(key),systemImage:taskSymbols[key]).foregroundStyle(taskColors[key])
                                Spacer()
                                Text("× \(g.r3Int("count"))")
                                Text(taskTime(g.r3Number("seconds")))
                                Text(seconds>0 ? String(format:"%.1f%%",100*g.r3Number("seconds")/seconds) : "–")
                                }
                                categoryDetail(g)
                            }.monospacedDigit().contentShape(Rectangle())
                        }.buttonStyle(.plain)
                    }
                }
            }
            Text(r3t("按净时长计算占比，四舍五入至一位小数。","Net time shares rounded to one decimal place."))
                .font(.caption).foregroundStyle(.secondary)
        }
    }
    private func categoryDetail(_ item:R3Data) -> some View {
        let keys = item.r3Int("keys"),clicks = item.r3Int("clicks")
        let avg = taskTime(item.r3Number("seconds") / Double(max(item.r3Int("count"),1)))
        let maxTime = taskTime(item.r3Number("longest"))
        return Text(r3t("均值 \(avg) · 最长 \(maxTime) · \(keys) 键 · \(clicks) 点击",
                        "Avg \(avg) · Max \(maxTime) · \(keys) keys · \(clicks) clicks"))
            .font(.caption).foregroundStyle(.secondary)
    }
    private var trend:some View {
        let points = summary.r3List("trend")
        let field = countTrend ? "count":"time"
        let scale = max(points.map { $0.r3Number(field) }.max() ?? 0,1)
        return R3Card(r3t("每日趋势","Daily trend"),"chart.bar.xaxis") {
            HStack {
                Picker(r3t("指标","Measure"),selection:$countTrend) {
                    Text(r3t("净时长","Net time")).tag(false)
                    Text(r3t("完成数","Completed")).tag(true)
                }.pickerStyle(.segmented).labelsHidden().fixedSize()
                Spacer()
                Button(r3t("更早","Earlier")) { filter.segment += 1;load() }.disabled(filter.segment+1>=summary.r3Int("segments"))
                Button(r3t("更近","Later")) { filter.segment -= 1;load() }.disabled(filter.segment == 0)
            }
            ScrollView(.horizontal) {
                HStack(alignment:.bottom,spacing:10) {
                    ForEach(points.indices,id:\.self) { i in
                        let item = points[i]
                        let date = item.r3Text("date")
                        let x = item.r3Number(field)
                        Button { drill(date) } label: {
                            VStack {
                                Text(countTrend ? String(item.r3Int("count")) : taskTime(x))
                                RoundedRectangle(cornerRadius:4).fill(.tint).frame(width:18,height:max(1,72*x/scale))
                                Text(String(date.suffix(5)))
                            }.font(.caption.monospacedDigit()).frame(minWidth:60).contentShape(Rectangle())
                        }.buttonStyle(.plain).id(date)
                    }
                }
            }
        }
    }
}
