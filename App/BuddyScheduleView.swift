import SwiftUI

struct CompanionPage: View {
    let controller: AppController
    @ObservedObject var rotation: BuddyRotation
    let theme: AppTheme
    @State private var scheduling = false
    @State private var wardrobeID: String?

    init(controller: AppController, rotation: BuddyRotation, theme: AppTheme) {
        self.controller = controller
        self.rotation = rotation
        self.theme = theme
        _scheduling = State(initialValue:rotation.route != nil)
    }

    var body: some View {
        VStack(spacing:0) {
            Picker(r3t("桌面伙伴","Companions"),selection:$scheduling) {
                Text(r3t("伙伴衣橱","Wardrobe")).tag(false)
                Text(r3t("轮班","Rotation")).tag(true)
            }.labelsHidden().pickerStyle(.segmented).fixedSize().padding(.vertical,8)
            Divider()
            if rotation.display == .protected {
                Text(r3t("保护生效中，暂不显示伙伴信息。","Companion details are hidden while protection is active."))
                    .frame(maxWidth:.infinity,maxHeight:.infinity)
            } else if scheduling {
                BuddyScheduleView(controller:controller,rotation:rotation) { id in
                    wardrobeID = id
                    scheduling = false
                }
            } else {
                ShareView(activity:controller.activity,theme:theme,template:"closet",wardrobeID:wardrobeID)
                    .id(theme)
            }
        }
        .onAppear { if rotation.route != nil { scheduling = true } }
        .onChange(of:rotation.route) { if $0 != nil { scheduling = true } }
        .onChange(of:rotation.display) { if $0 == .protected { wardrobeID = nil } }
        .onDisappear { rotation.route = nil }
    }
}

struct BuddyScheduleView: View {
    let controller: AppController
    @ObservedObject var rotation: BuddyRotation
    let wardrobe: (String) -> Void
    @State private var draft = BuddyPlan()
    @State private var base: BuddyRotation.Stamp?
    @State private var search = ""
    @State private var filter = 0
    @State private var page = 0
    @State private var notice = ""
    @State private var problem = false
    @State private var prompt: R3Prompt?
    @State private var saving: Task<Void,Never>?
    @State private var previewID: String?
    @State private var images = [String:NSImage]()
    @StateObject private var painter = CardRasterizer()
    private let ids = BuddyRoster.all.sorted()
    private var dirty: Bool { draft != rotation.plan }
    private var day: String { base?.day ?? RankDay.key() }
    private var available: [String] { draft.eligible.sorted() }
    private var weekdays: [String] {
        L10n.isEnglish ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] : ["周一","周二","周三","周四","周五","周六","周日"]
    }
    private var prepared: BuddyPlan { draft.prepared(from:rotation.plan,today:day) }
    private var matches: [String] {
        ids.filter { id in
            if filter == 1 && !draft.favorites.contains(id) || filter == 2 && !draft.excluded.contains(id) { return false }
            guard let key = BuddyRoster.byID[id], let item = BuddyLabel.catalog[key] else { return false }
            let terms = [id, key, LocalizedKeyName.display(key), item.zh, item.en].joined(separator:" ")
            return search.isEmpty || terms.localizedCaseInsensitiveContains(search)
        }
    }
    private var displayed: [String] { Array(matches.dropFirst(page*8).prefix(8)) }
    private var preview: [(String,BuddyPlan.Pick)] {
        let next = prepared
        return (0...6).map { index in
            let date = HistoryTimeline.shift(day,by:index)
            if index == 0 && next.mode == .champion && !dirty { return (date,rotation.pick) }
            if next.mode == .champion && !next.consent && (index > 0 || next.pin == nil) {
                return (date,.init(id:index == 0 ? next.fallback : nil,reason:.future))
            }
            return (date,next.pick(day:date,today:day,visible:rotation.display == .visible))
        }
    }

    var body: some View {
        VStack(spacing:0) {
            ScrollView {
                VStack(alignment:.leading,spacing:14) {
                    summary
                    if rotation.invalid {
                        Label(r3t("无法核实轮班设置，仅保留原固定搭配。请检查本机保护库。","Rotation unavailable. Keeping your original fixed look. Review local protection."),
                              systemImage:"exclamationmark.triangle").foregroundStyle(.orange)
                    } else {
                        arrangement
                        previewCard
                        roles
                    }
                }.padding(16)
            }
            Divider()
            HStack {
                Text(notice.isEmpty ? (dirty ? r3t("尚未保存","Unsaved changes") : r3t("本机设置","On this Mac only")) : notice)
                    .font(.callout).foregroundStyle(problem ? Color.orange : Color.secondary).fixedSize(horizontal:false,vertical:true)
                Spacer()
                Button(r3t("取消","Cancel")) { reset() }.keyboardShortcut(.cancelAction)
                Button(r3t("保存排班","Save rotation"),action:save)
                    .buttonStyle(.borderedProminent)
                    .disabled(!dirty || !rotation.editable || saving != nil)
            }.padding(12)
        }
        .onAppear { reset(); handleRoute() }
        .onChange(of:rotation.route) { _ in handleRoute() }
        .onChange(of:draft.mode) { mode in
            if mode != .fixed {
                if draft.fallback == nil, let fixed = draft.fixed, draft.eligible.contains(fixed) {
                    draft.fallback = fixed
                }
                draft.fixed = rotation.plan.fixed
            }
        }
        .onChange(of:rotation.plan.revision) { _ in
            if base?.revision != rotation.plan.revision {
                if dirty { fail(PrivacyFailure.outdated.localizedDescription) }
                else { reset() }
            }
        }
        .onChange(of:controller.activity.today) { _ in
            prompt = nil
            reset()
            fail(r3t("北京日期已变，请重新核对排班。","The Beijing date changed. Review the schedule again."))
        }
        .onChange(of:search) { _ in page = 0 }
        .onChange(of:filter) { _ in page = 0 }
        .onDisappear {
            prompt = nil
            saving?.cancel()
            saving = nil
            painter.clear()
            images.removeAll()
            previewID = nil
            search = ""
            draft = BuddyPlan()
        }
        .sheet(item:$prompt) { R3Confirmation(prompt:$0,controller:controller) }
    }

    private var displayLabel: String {
        switch rotation.display {
        case .off: return rotation.hasCompanion ? r3t("已排班，浮窗已关闭","Scheduled, window off") : r3t("浮窗已关闭","Window off")
        case .digits: return r3t("浮窗仅显示数字","Counters only")
        case .visible: return rotation.pick.id == nil ? r3t("未显示伙伴","No companion displayed") : r3t("桌面显示中","On desktop")
        case .protected: return r3t("已隐藏","Hidden")
        }
    }
    private var summary: some View {
        R3Card(r3t("今天值班","On duty today"),"calendar.badge.clock") {
            HStack(spacing:14) {
                if let id = rotation.pick.id, let key = BuddyRoster.byID[id] { CompanionIcon(keyName:key,size:68) }
                VStack(alignment:.leading,spacing:5) {
                    Text(rotation.pick.id.map { BuddyRoster.label($0) } ?? rotation.pick.reason.label).font(.title3.bold())
                    Text([rotation.plan.mode.title, rotation.pick.id == nil ? "" : rotation.pick.reason.label, displayLabel]
                        .filter { !$0.isEmpty }.joined(separator:" · "))
                    Text(rotation.plan.mode != .fixed || rotation.plan.pin != nil ?
                         r3t("下次切换 · 北京时间 \(HistoryTimeline.shift(RankDay.key(),by:1)) 00:00",
                             "Next change · \(HistoryTimeline.shift(RankDay.key(),by:1)) 00:00 Beijing time") :
                         r3t("长期固定，不自动切换","No scheduled change"))
                        .font(.callout).foregroundStyle(.secondary)
                }
                Spacer()
            }
            HStack {
                if let id = rotation.pick.id {
                    Button(r3t("为这位换装","Dress this companion")) { wardrobe(id) }.disabled(dirty)
                    if rotation.plan.pin == nil {
                        Button(r3t("今天固定…","Pin for today…")) { requestPin(id) }.disabled(!rotation.editable)
                    }
                }
                if rotation.plan.pin != nil {
                    Button(r3t("取消今天固定","Unpin today")) { pin(nil,expected:rotation.stamp) }
                }
            }
        }
    }

    private var arrangement: some View {
        R3Card(r3t("排班方式","Rotation mode"),"arrow.triangle.2.circlepath") {
            Picker(r3t("切换方式","Mode"),selection:$draft.mode) {
                ForEach(BuddyPlan.Mode.allCases,id:\.self) { mode in Text(mode.title).tag(mode) }
            }.pickerStyle(.segmented).labelsHidden()
            if draft.mode == .fixed {
                rolePicker(r3t("固定伙伴","Fixed companion"),selection:$draft.fixed,choices:ids)
                Text(r3t("主动更改固定伙伴也会更新原分享模板使用的搭配。","Changing the fixed companion also changes the look available to your existing sharing templates."))
                    .font(.callout).foregroundStyle(.secondary)
            } else {
                rolePicker(r3t("后备伙伴","Fallback"),selection:$draft.fallback,choices:available)
                Text(r3t("当日无人可选时用后备伙伴，保留原固定搭配。","The fallback covers missing picks. Your fixed look stays separate."))
                    .font(.callout).foregroundStyle(.secondary)
            }
            switch draft.mode {
            case .fixed: EmptyView()
            case .random:
                Text(r3t("从下方收藏中每日选一位，连续两天可能相同。","Picks from your favorites below. A companion may appear two days in a row."))
            case .weekly: weekly
            case .queue: queue
            case .champion:
                Text(championCopy)
                if rotation.plan.mode != .champion {
                    Text(r3t("保存时单独征求同意。预览使用示意伙伴。","Confirmation is required on save. Preview uses an example."))
                        .foregroundStyle(.secondary)
                }
            }
            if draft.unpins(rotation.plan) {
                warning(r3t("保存后将取消今天固定。","Saving cancels today’s pin."))
            }
            if let issue = draft.issue() { warning(issue) }
            if !conflicts.isEmpty {
                warning(conflicts.joined(separator:" · "))
                Button(r3t("从草稿移除冲突项","Remove conflicts from draft")) {
                    let allowed = draft.eligible
                    draft.queue.removeAll { !allowed.contains($0) }
                    for (offset,slot) in draft.week.enumerated() {
                        if case .role(let id) = slot, !allowed.contains(id) { draft.week[offset] = .fallback }
                    }
                    if !allowed.contains(draft.fallback ?? "") { draft.fallback = nil }
                }
            }
        }
    }

    private func rolePicker(_ title: String, selection: Binding<String?>, choices: [String]) -> some View {
        Picker(title,selection:selection) {
            Text(r3t("请选择","Choose")).tag(String?.none)
            if let old = selection.wrappedValue, !choices.contains(old) {
                Text(BuddyRoster.label(old) + r3t("（不可用）"," (unavailable)")).tag(Optional(old))
            }
            ForEach(choices,id:\.self) { id in Text(BuddyRoster.label(id)).tag(Optional(id)) }
        }.frame(maxWidth:400)
    }
    private func warning(_ text: String) -> some View {
        Label(text,systemImage:"exclamationmark.triangle").foregroundStyle(.orange).font(.callout)
    }
    private var conflicts: [String] {
        let allowed = draft.eligible
        var result = [String]()
        if let fallback = draft.fallback, !allowed.contains(fallback) { result.append(r3t("后备伙伴冲突","Fallback conflict")) }
        for (offset,id) in draft.queue.enumerated() where !allowed.contains(id) {
            result.append(r3t("轮流第 \(offset+1) 位","Queue #\(offset+1)"))
        }
        for (offset,slot) in draft.week.enumerated() {
            if case .role(let id) = slot, !allowed.contains(id) { result.append(weekdays[offset]) }
        }
        return result
    }
    private var weekly: some View {
        ForEach(0..<7,id:\.self) { index in
            HStack {
                Picker(weekdays[index],selection:$draft.week[index]) {
                    Text(r3t("用固定后备伙伴","Use fixed fallback")).tag(BuddyPlan.Slot.fallback)
                    Text(r3t("随机收藏","Shuffle favorites")).tag(BuddyPlan.Slot.random)
                    if case .role(let old) = draft.week[index], !draft.eligible.contains(old) {
                        Text(BuddyRoster.label(old) + r3t("（不可用）"," (unavailable)")).tag(BuddyPlan.Slot.role(old))
                    }
                    ForEach(available,id:\.self) { id in Text(BuddyRoster.label(id)).tag(BuddyPlan.Slot.role(id)) }
                }.frame(maxWidth:360)
                if case .role(let id) = draft.week[index], !draft.eligible.contains(id) {
                    warning(r3t("当日改用后备","Fallback on this day"))
                }
                if draft.week[index] == .random && draft.randomPool.isEmpty { warning(r3t("请补充收藏","Add favorites")) }
            }
        }
    }
    @ViewBuilder private var queue: some View {
        if draft.restarts(rotation.plan) {
            warning(r3t("保存后从 \(day) 的第一位重新开始。","Saving restarts at the first companion on \(day)."))
        } else if let start = draft.start { Text(r3t("起始日 · ","Starts · ") + start) }
        ForEach(draft.queue.indices,id:\.self) { index in
            let id = draft.queue[index]
            HStack {
                Text(String(index + 1)).monospacedDigit().foregroundStyle(.secondary)
                Text(BuddyRoster.label(id))
                if !draft.eligible.contains(id) { warning(r3t("不可用","Unavailable")) }
                Spacer()
                Button { draft.queue.swapAt(index,index-1) } label: { Image(systemName:"arrow.up") }
                    .accessibilityLabel(r3t("上移","Move up") + " " + BuddyRoster.label(id)).disabled(index == 0)
                Button { draft.queue.swapAt(index,index+1) } label: { Image(systemName:"arrow.down") }
                    .accessibilityLabel(r3t("下移","Move down") + " " + BuddyRoster.label(id)).disabled(index == draft.queue.count-1)
                Button(r3t("移除","Remove")) { draft.queue.remove(at:index) }
            }
        }
        Text(r3t("从下方名单加入。今天固定不会暂停轮流顺序。","Add companions from the list below. A pin never pauses the queue."))
            .font(.callout).foregroundStyle(.secondary)
    }
    private var championCopy: String {
        r3t("只取本机昨天的全局按键排名。伙伴造型可能让旁人猜到常用键。不会启用按应用逐键统计。",
            "Only yesterday’s local overall key ranking is used. Others may guess a frequent key from the character. Per-app key tracking stays unchanged.")
    }

    private var previewCard: some View {
        R3Card(r3t("七天预览 · 北京时间","Seven-day preview · Beijing time"),"calendar") {
            Text(r3t("保存后从 \(day) 生效","Effective on save · \(day)")).foregroundStyle(.secondary)
            ForEach(preview,id:\.0) { date,pick in
                HStack {
                    Text(weekdays[BuddyPlan.weekday(date)] + " " + date).monospacedDigit()
                    Spacer()
                    if let id = pick.id {
                        Button(BuddyRoster.label(id)) { previewID = id }.buttonStyle(.link)
                    }
                    Text(pick.reason == .future && pick.id != nil ? r3t("示意","Example") : pick.reason.label)
                        .foregroundStyle(.secondary)
                }
            }
            if let previewID, let key = BuddyRoster.byID[previewID] {
                HStack {
                    CompanionIcon(keyName:key,size:56)
                    Text(BuddyRoster.label(previewID))
                    Button(r3t("收起","Close")) { self.previewID = nil }
                }
            }
        }
        .onChange(of:draft) { _ in
            previewID = nil
            if dirty && base == rotation.stamp { notice = ""; problem = false }
        }
    }

    private var roles: some View {
        R3Card(r3t("轮班名单","Companion list"),"person.2") {
            Text(r3t("收藏只用于轮班。排除仅限制自动选择，仍可手动固定。","Favorites are local to rotation. Excluded roles are still available for manual picks."))
                .font(.callout).foregroundStyle(.secondary)
            HStack {
                TextField(r3t("搜索伙伴或按键","Search by name or key"),text:$search).textFieldStyle(.roundedBorder)
                Picker(r3t("筛选","Filter"),selection:$filter) {
                    Text(r3t("全部","All")).tag(0)
                    Text(r3t("收藏","Favorites") + " \(draft.favorites.count)").tag(1)
                    Text(r3t("已排除","Excluded") + " \(draft.excluded.count)").tag(2)
                }.pickerStyle(.segmented).labelsHidden().fixedSize()
            }
            if matches.isEmpty { Text(r3t("没有符合条件的伙伴。","No matching companions.")) }
            ForEach(displayed,id:\.self) { id in
                roleRow(id)
            }
            HStack {
                Text(r3t("可自动选择的收藏 · \(draft.randomPool.count)","Eligible favorites · \(draft.randomPool.count)"))
                Spacer()
                Button { page -= 1 } label: { Image(systemName:"chevron.left") }
                    .disabled(page == 0).accessibilityLabel(r3t("上一页","Previous page"))
                Text("\(page+1) / \(max(1,(matches.count+7)/8))").monospacedDigit()
                Button { page += 1 } label: { Image(systemName:"chevron.right") }
                    .disabled((page+1)*8 >= matches.count).accessibilityLabel(r3t("下一页","Next page"))
            }
        }
        .task(id:displayed) {
            let ids = displayed
            images = [:]
            guard !ids.isEmpty, let result = try? await painter.thumbnails(ids,"plain"), !Task.isCancelled else { return }
            images = result
        }
        .onChange(of:matches.count) { count in page = min(page,max(0,(count-1)/8)) }
    }
    private func roleRow(_ id: String) -> some View {
        let manual = BuddyRoster.manual.contains(id)
        let included = draft.queue.contains(id)
        let favorite = draft.favorites.contains(id)
        return HStack {
            Group {
                if let img = images[id] { Image(nsImage:img).resizable().scaledToFit() }
                else { Image(systemName:"keyboard") }
            }.frame(width:36,height:36).accessibilityHidden(true)
            Text(BuddyRoster.label(id))
            Spacer()
            Button {
                if favorite { draft.favorites.remove(id) } else { draft.favorites.insert(id) }
            } label: {
                Image(systemName:favorite ? "star.fill" : "star")
            }.accessibilityLabel((favorite ? r3t("取消收藏","Remove favorite") : r3t("收藏","Add favorite")) + " " + BuddyRoster.label(id))
            if manual {
                Text(r3t("仅手动","Manual only")).foregroundStyle(.secondary)
            } else {
                Toggle(r3t("不参加自动轮班","Exclude"),isOn:Binding(get:{ draft.excluded.contains(id) },set:{ excluded in
                    if excluded { draft.excluded.insert(id) } else { draft.excluded.remove(id) }
                }))
            }
            Menu(r3t("选择","Choose")) {
                Button(r3t("今天固定…","Pin for today…")) { requestPin(id) }
                Button(r3t("设为固定伙伴","Set fixed companion")) { draft.mode = .fixed; draft.fixed = id }
                Button(r3t("为这位换装","Dress this companion")) { wardrobe(id) }.disabled(dirty)
                if draft.eligible.contains(id) {
                    Button(r3t("用作后备","Set fallback")) { draft.fallback = id }
                    Button(r3t("加入轮流名单","Add to queue")) { draft.queue.append(id); draft.mode = .queue }.disabled(included)
                    Menu(r3t("指定星期","Assign weekday")) {
                        ForEach(0..<7,id:\.self) { index in
                            Button(weekdays[index]) { draft.week[index] = .role(id); draft.mode = .weekly }
                        }
                    }
                }
            }.fixedSize()
        }
    }

    private func reset() {
        saving?.cancel()
        saving = nil
        draft = rotation.plan
        base = rotation.stamp
        previewID = nil
        notice = ""
        problem = false
    }
    private func fail(_ text: String) { problem = true; notice = text }
    private func complete() { reset(); notice = r3t("已保存，排班已生效。","Rotation saved and active.") }
    private func save() {
        guard let base, base == rotation.stamp else { fail(PrivacyFailure.outdated.localizedDescription); return }
        guard conflicts.isEmpty else { fail(r3t("请先处理名单冲突。","Resolve conflicts first.")); return }
        if let issue = draft.issue() { fail(issue); return }
        let champion = draft.mode == .champion && rotation.plan.mode != .champion
        let updating = draft.fixed != rotation.plan.fixed
        if champion || updating || draft.unpins(rotation.plan) || draft.restarts(rotation.plan) || draft.excluded != rotation.plan.excluded {
            var details = [r3t("从北京日期 \(day) 起生效。","Effective on \(day), Beijing time.")]
            if champion { details.append(championCopy) }
            if updating {
                details.append(r3t("固定伙伴与可分享搭配将更新为 ","The fixed companion and shareable look will change to ") + BuddyRoster.label(draft.fixed))
            }
            if draft.unpins(rotation.plan) { details.append(r3t("取消今天固定。","Today’s pin will be removed.")) }
            if draft.restarts(rotation.plan) { details.append(r3t("从轮流名单第一位重新开始。","Restart at the first queue entry.")) }
            if draft.excluded != rotation.plan.excluded {
                details.append(r3t("保存排除及名单变更。","Apply exclusions and the reviewed list changes."))
            }
            prompt = R3Prompt(title:r3t("保存排班","Save rotation"),detail:details.joined(separator:"\n"),
                              acknowledge:champion ? r3t("我同意按昨日冠军展示伙伴","Use yesterday’s winner on my desktop") : nil) {
                submit(base,approve:champion)
            }
        } else { submit(base,approve:false) }
    }
    private func submit(_ expected: BuddyRotation.Stamp, approve: Bool) {
        let value = draft
        saving = Task { @MainActor in
            defer { saving = nil }
            do {
                var image: Data?
                if let id = value.fixed, id != rotation.plan.fixed {
                    image = try await painter.portrait(rotation.checked(value.look(id)))
                }
                try Task.checkCancellation()
                guard value == draft else { throw PrivacyFailure.outdated }
                try rotation.save(value,from:expected,approveChampion:approve,image:image)
                complete()
            } catch { if !Task.isCancelled { fail(error.localizedDescription) } }
        }
    }

    private func handleRoute() {
        guard let route = rotation.route else { return }
        rotation.route = nil
        guard let id = route.pin else { return }
        guard route.stamp == rotation.stamp else { fail(PrivacyFailure.outdated.localizedDescription); return }
        requestPin(id)
    }
    private func requestPin(_ id: String) {
        let expected = rotation.stamp
        let detail = BuddyRoster.label(id) + "\n" +
            r3t("只固定到北京时间明天零点，保留长期模式与分享搭配。排除只影响自动轮班。",
                "Until midnight in Beijing. Your rotation and shareable look stay unchanged. Exclusions apply to automatic picks only.")
        prompt = R3Prompt(title:r3t("今天固定","Pin for today"),detail:detail) { pin(id,expected:expected) }
    }
    private func pin(_ id: String?, expected: BuddyRotation.Stamp) {
        do {
            let wasDirty = dirty
            guard base == expected else { throw PrivacyFailure.outdated }
            try rotation.pin(id,from:expected)
            if wasDirty {
                draft.revision = rotation.plan.revision
                draft.pin = rotation.plan.pin
                base = rotation.stamp
            } else { reset() }
            notice = id == nil ? r3t("已取消今天固定。","Pin removed.") : r3t("今天固定已生效。","Pinned for today.")
        } catch { fail(error.localizedDescription) }
    }
}
