import SwiftUI
import UniformTypeIdentifiers

/// One permission surface owns all its transient choices. AppPrivacy and FriendsStore
/// remain the only writers, including retries and destructive cleanup.
struct R3PrivacyCenter:View {
    @ObservedObject var activity:ActivityStore
    @ObservedObject var friends:FriendsStore
    let controller:AppController
    let route:PrivacyRoute
    @State private var selected = ""
    @State private var prompt:R3Prompt?
    @State private var feedback:String?
    @State private var busy = false
    @State private var snapshot:R3Data = [:]
    @State private var query = ""
    @State private var enableDuration = false
    @State private var proposedExclusions = [String:String]()
    @State private var removingHistory = false
    @State private var filter = -1
    @State private var favorites = false
    @State private var groupFilter:String?
    @State private var cleanupApp = "*"
    @State private var cleanupKind = "rows"
    @State private var from = Date()
    @State private var to = Date()
    @State private var extended = false
    @State private var previewID:String?
    private var tab:String { selected.isEmpty ? route.page : selected }
    private var active:Bool {
        !activity.presentation && !activity.sessionHidden && controller.workspace.privacy?.navigationID == route.navigationID
    }
    private var restricted:Bool { !activity.canControlTask || activity.privacy.blocked }
    private var state:AppPolicy { activity.privacy.state }
    private var risk:R3Risk { R3Risk(activity:activity,friends:friends) }
    private var groupIDs:[String] { friends.groups.map(\.id) }
    private var modes:[String] {
        [r3t("完全排除","Excluded"),r3t("仅全局","Global only"),r3t("仅总量","Totals"),r3t("逐键","Per-key")]
    }
    private var apps:[R3Data] {
        snapshot.r3List("apps").sorted { $0.r3Text("name").localizedStandardCompare($1.r3Text("name")) == .orderedAscending }
    }
    private func fetch() {
        guard active else { return }
        snapshot = activity.privacySnapshot(["page":tab],friends:friends)
        if let pending = state.wipePending { extended = pending }
    }
    private func go(_ page:String) {
        guard tab != page, !busy else { return }
        activity.privacy.discardSurface()
        query = ""; filter = -1; favorites = false
        snapshot = [:]; feedback = nil; prompt = nil; previewID = nil
        proposedExclusions = [:]; enableDuration = false; removingHistory = false
        selected = page
        if page != "sharing" { groupFilter = nil }
        controller.workspace.visibleTool = page
        fetch()
    }
    var body:some View {
        VStack(spacing:10) {
            Picker(r3t("隐私中心","Privacy Center"),selection:Binding(get:{tab},set:go)) {
                Text(r3t("隐私概览","Overview")).tag("center")
                Text(r3t("应用权限","App permissions")).tag("access")
                Text(r3t("数据共享","Sharing")).tag("sharing")
                Text(r3t("本机数据","Local data")).tag("local")
            }.labelsHidden().pickerStyle(.segmented).padding(.horizontal,18).disabled(busy)
            if let feedback {
                HStack {
                    Text(feedback).font(.callout).foregroundStyle(.orange)
                    Spacer()
                    Button(r3t("刷新","Refresh")) { self.feedback = nil; fetch() }
                }.padding(.horizontal,18)
            }
            if busy { ProgressView().controlSize(.small) }
            ScrollView {
                LazyVStack(alignment:.leading,spacing:14) {
                    if risk.attention { alerts }
                    if snapshot.isEmpty {
                        ProgressView()
                    } else {
                        switch tab {
                        case "center": overview
                        case "access": permissions
                        case "sharing": sharing
                        default: local
                        }
                    }
                }.padding(.horizontal,18).padding(.bottom,18).disabled(busy)
            }.id(tab)
        }.padding(.top,10)
        .sheet(item:$prompt) { R3Confirmation(prompt:$0,controller:controller) }
        .onAppear {
            if let id = route.id {
                if route.page == "sharing" { groupFilter = id }
                if route.page == "local" { cleanupApp = id }
                if route.page == "access",let app = state.apps[id] { query = app.identity.name }
            }
            fetch()
        }
        .onChange(of:activity.privacyRevision) { _ in
            if activity.privacy.blocked {
                proposedExclusions = [:]; query = ""; previewID = nil; enableDuration = false
            }
            fetch()
        }
        .onChange(of:activity.status) { _ in fetch() }
        .onChange(of:activity.today) { _ in prompt = nil; fetch() }
        .onDisappear { activity.privacy.discardSurface(); snapshot = [:]; prompt = nil }
    }
    @ViewBuilder private var alerts:some View {
        if risk.sharing && tab != "sharing" {
            Button(r3t("好友共享有待核对事项，前往数据共享","Review outstanding sharing issues")) { go("sharing") }.buttonStyle(.link)
        }
        if risk.fault {
            R3Card(r3t("统计与保护需要核对","Review tracking & protection"),"exclamationmark.shield") {
                if state.wipePending != nil {
                    Button(r3t("清理中断，按原范围继续","Resume interrupted cleanup")) { go("local") }
                } else if activity.privacy.failed {
                    Text(r3t("无法核实加密库，已停止相关读写。","Encrypted storage unavailable. Access stopped."))
                    Button(r3t("重试核对","Retry verification")) { send("check") }
                    if tab != "local" { Button(r3t("本机数据","Local data")) { go("local") } }
                } else if let id = state.conflict {
                    let name = state.apps[id]?.identity.name ?? ""
                    Text(r3t("身份发生变化，原排除规则待核实。","Identity changed. Check the exclusion for ") + name)
                    Button(r3t("同时保护新身份","Exclude the new identity too")) {
                        ask("resolve",r3t("同时保护","Protect both"),name,["id":id,"choice":"protect"])
                    }
                    Button(r3t("确认是不同应用","Treat as a different app")) {
                        ask("resolve",r3t("确认不同应用","Confirm different app"),
                            name + r3t(" 的新身份将不再受原排除规则保护。"," will no longer be covered by this exclusion."),
                            ["id":id,"choice":"different","release":true],danger:true)
                    }.disabled(activity.status == .unauthorized || activity.status == .unavailable || state.paused)
                } else if state.recovery || state.reset {
                    let exclusions = snapshot["restoreExclusions"] as? [String] ?? []
                    Text(r3t("先核实完全排除规则。恢复不会自动开启旧权限。","Review exclusions first. Consent stays restricted."))
                    Text(exclusions.joined(separator:" · "))
                    Button(r3t("核对并恢复保护","Review & restore")) {
                        ask("restore",r3t("恢复保护","Restore protection"),r3t("核对排除范围后解除保护限制，未授权时段不会补计。","Resume after verifying exclusions. No backfill.") + "\n" + exclusions.joined(separator:" · "))
                    }
                } else {
                    Button(r3t("检查系统输入监控权限","Check Input Monitoring")) { activity.requestPermission() }
                    Text(r3t("监听不可用，历史只读，仍可收紧权限。","Tracking unavailable. Trusted history is read-only. You can restrict access."))
                }
            }
        }
    }
    private var overview:some View {
        Group {
            R3Card(r3t("输入与统计","Input & tracking"),"keyboard") {
                Text(activity.nativeStatus)
                Text(r3t("只读统计，不保存输入原文、按键顺序、坐标轨迹或窗口标题。","Read only. No typed text, keystroke sequences, cursor paths or window titles."))
                HStack {
                    Button(activity.status == .active ? r3t("暂停全部","Pause all") : r3t("恢复统计","Resume")) { controller.choosePause() }.disabled(risk.fault)
                    Button(r3t("应用权限","App permissions")) { go("access") }
                    Button(r3t("共享与撤回","Sharing & withdrawal")) { go("sharing") }
                    Button(r3t("本机数据","Local data")) { go("local") }
                }
            }
            R3Card(r3t("保护与显示","Protection & appearance"),"eye.slash") {
                Text(r3t("紧急隐藏仅由你主动开启。隐藏会中断任务，全局统计可继续。锁屏和休眠会单独中断统计。","Hide is manual. It interrupts tasks but may keep counting. Lock and sleep suspend tracking separately."))
                Button(r3t("紧急隐藏","Hide now")) { controller.emergencyHide() }
                if !activity.privacy.failed {
                    switchRow("hotkey",r3t("快捷键隐藏  ⌥⇧H","Hide with ⌥⇧H"),state.hotkey)
                    switchRow("compact",r3t("首页紧凑隐私栏","Compact privacy bar"),state.compact)
                    switchRow("logging",r3t("仅本机记录权限变更次数","Log daily change counts locally"),state.logging)
                }
            }
        }
    }
    private func switchRow(_ key:String,_ title:String,_ value:Bool) -> some View {
        Toggle(title,isOn:Binding(get:{value},set:{ new in
            let args:R3Data = ["value":new]
            if key == "duration" && new {
                ask(key,title,r3t("仅在本机按应用保存前台和活跃时长，不记录使用时间线。","Save foreground and active duration per app locally, without a timeline."),args,expand:true)
            } else if key == "globalShort" {
                ask(key,title,new ? r3t("仅开启全局快捷键。逐应用快捷键需单独授权。","Global shortcuts only. App shortcuts require separate consent.") :
                     r3t("关闭后所有应用的快捷键授权一同撤销。","Also revokes every app's shortcut consent."),args,expand:new)
            } else if key == "logging" && new {
                ask(key,title,r3t("按北京日期保留变更类型与次数，无应用名称。","Keep daily change counts by category, with no app names."),args,expand:true)
            } else { send(key,args,expand:key == "appPause" && !new) }
        })).toggleStyle(.switch).controlSize(.small)
            .disabled(state.wipePending != nil || (restricted && ((key == "appPause" && value) || (!value && ["duration","globalShort","logging"].contains(key)))))
    }
    @ViewBuilder private var permissions:some View {
        if !activity.privacy.failed && state.wipePending == nil {
            R3Card(r3t("按应用统计","App statistics"),"square.grid.2x2") {
                Text(r3t("默认关闭。开启后统计所有未排除软件的每日总量，应用身份与汇总在本机加密保存至手动清理，不上传、不导出。","Off by default. Encrypted app identifiers and daily totals for all eligible apps stay here until cleared. No uploads or exports."))
                if state.enabled {
                    switchRow("appPause",r3t("仅暂停应用统计","Pause app stats only"),state.appPaused)
                    switchRow("duration",r3t("按应用统计时长","Count time per app"),state.duration)
                    HStack {
                        Button(r3t("关闭并保留历史","Turn off, keep history")) { disable(false) }
                        Button(r3t("关闭并清除应用记录","Turn off & erase history")) { removingHistory = true }
                    }
                    if removingHistory {
                        Text(r3t("全部应用日记录将永久删除，保留完全排除、全局历史、任务和共享设置。","Erase all daily app data permanently. Keep exclusions, global history, tasks and group settings.")).foregroundStyle(.orange)
                        HStack {
                            Button(r3t("取消","Cancel")) { removingHistory = false }
                            Button(r3t("继续核对清理…","Review deletion…")) { removingHistory = false; disable(true) }
                        }
                    }
                } else {
                    enableControls
                }
                switchRow("globalShort",r3t("全局快捷键统计","Global shortcut statistics"),state.globalShort)
                Divider()
                Text(r3t("完全排除优先于全局、应用、任务与共享统计。即使应用统计已关，也会保存最小身份并匹配前台与鼠标接收应用。","Exclusions apply to all counters, tasks and sharing. Even when app stats are off, minimal identity is used to match foreground and mouse targets."))
                    .font(.callout).foregroundStyle(.secondary)
                Button(r3t("添加完全排除…","Add exclusion…")) { pick() }
            }
            R3Card(r3t("逐款授权","Per-app access"),"lock.shield") {
                HStack {
                    TextField(r3t("搜索应用","Search apps"),text:$query)
                    Picker(r3t("权限","Mode"),selection:$filter) {
                        Text(r3t("所有权限","All modes")).tag(-1)
                        ForEach(modes.indices,id:\.self) { Text(modes[$0]).tag($0) }
                    }.labelsHidden().frame(width:125)
                    Toggle(r3t("仅收藏","Favorites"),isOn:$favorites)
                }
                if apps.isEmpty { Text(r3t("暂无应用规则","No app rules yet")).foregroundStyle(.secondary) }
                ForEach(apps.filter { item in
                    (filter < 0 || filter == item.r3Int("mode")) && (!favorites || item.r3Bool("star")) &&
                    (query.isEmpty || item.r3Text("name").localizedCaseInsensitiveContains(query) ||
                     item.r3Text("category").localizedCaseInsensitiveContains(query))
                }.map { $0.r3Text("id") },id:\.self) { id in
                    if let app = state.apps[id] { rule(id,app) }
                }
            }
        }
    }
    @ViewBuilder private var enableControls:some View {
        VStack(alignment:.leading,spacing:10) {
            Toggle(r3t("另行授权前台与活跃时长","Also authorize foreground and active time"),isOn:$enableDuration)
            Button(r3t("选择开启时排除的应用…","Select apps to exclude at activation…")) { pick(staged:true) }
            ForEach(proposedExclusions.keys.sorted(),id:\.self) { id in
                HStack {
                    Text(proposedExclusions[id] ?? "")
                    Button(r3t("移除选择","Deselect")) { proposedExclusions[id] = nil }
                }
            }
            Button(r3t("开启应用统计","Enable app totals")) {
                let exclusions = proposedExclusions.values.sorted().joined(separator:" · ")
                let detail = enableDuration ? r3t("同时授权按应用保存前台与活跃时长。","Also allow foreground and active time per app.") : r3t("不记录时长。","No time tracking.")
                let extra = exclusions.isEmpty ? "" : "\n" + r3t("同时完全排除 ","New full exclusions · ") + exclusions
                let notice = r3t("所有未排除应用从现在开始保存本机每日汇总。逐键和快捷键保持关闭。","Keep daily totals for all eligible apps locally from now. Per-key and shortcut tracking stay off.")
                ask("enable",r3t("授权应用总量","Allow totals"),notice+detail+extra,
                    ["duration":enableDuration,"excludeIds":Array(proposedExclusions.keys)],expand:true)
            }.buttonStyle(.borderedProminent)
        }.disabled(restricted)
    }
    private func disable(_ clear:Bool) {
        ask("disable",r3t("关闭应用统计","Turn off app stats"),
            (clear ? r3t("不可撤销地删除全部应用记录并","Erase all app history permanently and ") : r3t("保留已有应用记录，","Keep existing app history. ")) +
            r3t("撤销逐键、快捷键及时长授权。保留排除与全局历史。","Revoke per-key, shortcut and time access. Exclusions and global history stay."),
            ["clear":clear],danger:clear)
    }
    @ViewBuilder private func rule(_ id:String,_ app:LocalApplication) -> some View {
        let name = app.identity.name
        Divider()
        HStack {
            Button { changeRule(id,app,app.mode,app.short,star:!app.star) } label: {
                Label(r3t("收藏","Favorite"),systemImage:app.star ? "star.fill" : "star")
            }.labelStyle(.iconOnly).buttonStyle(.plain)
            Text(name).lineLimit(1)
            if !app.category.isEmpty { Text(app.category).foregroundStyle(.secondary) }
            Spacer()
            if app.short { Text(r3t("含快捷键","Shortcuts")).font(.caption) }
            Menu(modes[app.mode]) {
                ForEach(modes.indices,id:\.self) { mode in
                    Button(modes[mode]) { changeRule(id,app,mode,false) }
                        .disabled(mode == app.mode || (mode > app.mode && restricted) || (mode == 3 && !state.enabled))
                }
                if app.mode == 3 {
                    Button(app.short ? r3t("撤销快捷键","Revoke shortcuts") : r3t("授权快捷键","Allow shortcuts")) { changeRule(id,app,3,!app.short) }
                        .disabled(!app.short && (!state.globalShort || restricted))
                }
            }.fixedSize()
            Menu {
                Button(r3t("忘记并完全排除","Forget & exclude")) { forget(id,app,true) }
                Button(r3t("忘记应用和规则","Forget app and rule")) { forget(id,app,false) }
                    .disabled(restricted && app.mode < 2)
            } label: { Label(r3t("更多操作","More actions"),systemImage:"ellipsis.circle") }.labelStyle(.iconOnly).fixedSize()
        }
        R3CategoryField(initial:app.category) { name in changeRule(id,app,app.mode,app.short,category:name) }
            .id(id + app.category)
    }
    private func changeRule(_ id:String,_ app:LocalApplication,_ mode:Int,_ shortcuts:Bool,star:Bool? = nil,category:String? = nil) {
        var args:R3Data = ["id":id,"mode":mode,"short":shortcuts,"detail":mode == 3,"release":app.mode == 0 && mode != 0]
        if let star { args["star"] = star }
        if let category { args["category"] = category }
        if star != nil || category != nil { send("rule",args); return }
        let label = modes[mode] + (shortcuts ? r3t("及快捷键"," & shortcuts") : "")
        let desc = mode == 0 ? r3t("停止全部新增统计，保留既有历史。","Stop all new counting and keep history.") :
            mode == 3 ? r3t("逐键与快捷键频率可能暴露习惯，仅在本机加密保存。","Key and shortcut counts may reveal habits. Stored locally in encrypted form.") :
            r3t("保留历史，停止新明细。","Keep history and stop new details.")
        let release = mode > 0 && app.mode == 0 ? r3t("将解除完全排除。","Removes full exclusion. ") : ""
        ask("rule",r3t("修改权限","Change access"),app.identity.name+" · "+label+"\n"+release+desc,args,
            expand:mode > app.mode || (shortcuts && !app.short))
    }
    private func forget(_ id:String,_ app:LocalApplication,_ keep:Bool) {
        ask("forget",r3t("忘记应用","Forget app"),app.identity.name+"\n"+r3t("删除全部本机记录、分类和收藏，不可撤销。","Remove local history, category and favorite permanently. ") +
            (keep ? r3t("保留完全排除。","Keep full exclusion.") : r3t("移除规则，今后按默认权限统计。","Remove the rule and use default access from now on.")),
            ["id":id,"keepExcluded":keep,"release":!keep],danger:true,expand:!keep && app.mode < 2)
    }
    private func pick(staged:Bool = false) {
        guard let window = controller.mainWindow, window.isKeyWindow, window.attachedSheet == nil else { return }
        let revision = activity.privacy.revision
        let picker = NSOpenPanel()
        picker.allowedContentTypes = [.applicationBundle]; picker.canChooseDirectories = false
        picker.allowsMultipleSelection = staged
        picker.directoryURL = URL(fileURLWithPath:"/Applications")
        Task { @MainActor in
            guard await picker.beginSheetModal(for:window) == .OK, let url = picker.url,
                  active,tab == "access", window === controller.mainWindow else { return }
            do {
                if staged {
                    var batch = proposedExclusions
                    for selected in picker.urls {
                        guard active, tab == "access", !restricted, activity.privacy.revision == revision else { throw PrivacyFailure.outdated }
                        let item = try await activity.privacyRequest(["action":"pick","revision":revision],friends:friends,selectedApplication:selected).r3Item("candidate")
                        guard let id = item["id"] as? String,let name = item["name"] as? String else { throw PrivacyFailure.denied }
                        batch[id] = name
                    }
                    if active, tab == "access", !restricted, activity.privacy.revision == revision { proposedExclusions = batch }
                    return
                }
                let result = try await activity.privacyRequest(["action":"pick","revision":revision],friends:friends,selectedApplication:url)
                guard active,tab == "access",activity.privacy.revision == revision else { return }
                let candidate = result.r3Item("candidate")
                ask("exclude",r3t("完全排除","Exclude everywhere"),candidate.r3Text("name") + "\n" +
                    r3t("保存最小身份用于排除，不再计入全局、应用、任务和共享。保留已有记录。","Keep minimal identity to exclude future activity from all counters and sharing. Existing history stays."),["id":candidate.r3Text("id")])
            } catch { feedback = staleMessage }
        }
    }

    // Review and retry use the original operation. Verification cannot enable a grant.
    @ViewBuilder private var sharing:some View {
        R3Card(r3t("我的好友榜共享","My group sharing"),"person.2") {
            Text(r3t("暂停仅停止新增，撤回请求删除本人成绩。无需其他组员确认。应用汇总和任务永不发送。","Pause stops new scores. Withdraw requests removal of your scores. No member vote. Apps and tasks never leave this device."))
            Text(activity.syncFolderPath == nil ? r3t("个人同步目录已关","Personal sync off") : r3t("个人同步目录已开","Personal sync on"))
                .foregroundStyle(.secondary)
            if !friends.privacyAvailable { Text(r3t("小组状态待核实","Group status unavailable")).foregroundStyle(.orange) }
            if friends.unconfirmedRemovals > 0 {
                Text(r3t("已断开、服务端删除未确认 \(friends.unconfirmedRemovals) 组","Disconnected without deletion proof · \(friends.unconfirmedRemovals)")).foregroundStyle(.orange)
            }
            if groupFilter != nil {
                if !groupIDs.contains(groupFilter ?? "") { Text(r3t("原小组已失效","Group no longer available")) }
                Button(r3t("查看所有小组","Show all groups")) { groupFilter = nil }
            }
            Button(r3t("前往好友榜或找回身份","Groups & membership recovery")) { controller.open(.friends) }
        }
        ForEach(friends.groups.filter { groupFilter == nil || groupFilter == $0.id }) { group in groupCard(group) }
    }

    private func groupCard(_ g: FriendsStore.GroupSession) -> some View {
        let p = g.privacy
        let remote = p.identityVerified ? p.remote : nil
        let offline = friends.offlineByGroup[g.id] == true
        let canExpand = !restricted && !offline && remote != nil && p.pending.isEmpty && !p.staleLeave && !p.unsaved &&
            p.pauseUnsaved != true && !p.paused && !p.blocked && p.unresolvedDissolve == nil
        let whole = p.pending.contains { $0.kind == "disable" || $0.kind == "leave" }
        return R3Card(g.membership.title,"person.2.fill") {
            HStack {
                if let remote {
                    Text((remote.owner ? r3t("群主","Owner") : r3t("成员","Member")) + " · \(remote.memberCount)")
                } else { Text(r3t("身份待核实","Verify identity")) }
                if offline { Text(r3t("离线","Offline")) }
                if p.paused { Text(r3t("共享已暂停","Paused")).foregroundStyle(.orange) }
                Spacer()
                Button(r3t("核实身份与授权","Verify access")) { groupAction(g,"verify") }
                groupMenu(g,remote)
            }
            if p.staleLeave {
                Text(r3t("角色或人数已变化，旧退出未完成。","Membership changed. Previous exit is incomplete."))
                Button(r3t("放弃旧退出","Discard stale exit")) { groupAction(g,"discardLeave") }.disabled(remote == nil)
            }
            if p.unsaved || p.pauseUnsaved == true {
                Text(r3t("本次已停发，设置未保存。请在退出前重试。","Stopped for this run. Retry saving before quitting.")).foregroundStyle(.orange)
                if p.pauseUnsaved == true {
                    Button(r3t("重试保存暂停","Retry saving pause")) { groupAction(g,"pauseSharing") }
                }
            }
            if !p.pending.isEmpty {
                Text(r3t("撤回待确认 · \(p.pending.count) 项","Pending withdrawals · \(p.pending.count)")).foregroundStyle(.orange)
                ForEach(p.pending.indices,id:\.self) { i in
                    let item = p.pending[i]
                    HStack {
                        Text(opLabel(item.kind))
                        Spacer()
                        if !p.staleLeave {
                            Button(item.requiresReview || p.unsaved ? r3t("核对范围","Review scope") : r3t("重试原请求","Retry")) {
                                let retries = ["disable":"retryDisable","disableChallenge":"retryChallenge","disablePlatform":"retryPlatform","leave":"retryLeave"]
                                groupAction(g,item.requiresReview || p.unsaved ? item.kind : retries[item.kind] ?? "retry")
                            }.disabled(remote == nil)
                        }
                    }
                }
            }
            if g.sharing && !whole && p.pauseUnsaved != true {
                if p.paused || p.blocked {
                    Button(opLabel("resume")) { groupAction(g,"resume") }
                        .disabled(restricted || offline || remote?.sharing != true || !p.pending.isEmpty || p.unsaved || p.staleLeave)
                } else {
                    Button(opLabel("pauseSharing")) { groupAction(g,"pauseSharing") }
                }
            }
            scope(g,"enable","disable",g.sharing,remote?.sharing,canExpand,whole)
            scope(g,"enableChallenge","disableChallenge",g.challengeSharing == true,remote?.challengeSharing,
                  canExpand && g.canShare,whole)
            scope(g,"enablePlatform","disablePlatform",g.sharePlatform == true,remote?.sharePlatform,
                  canExpand && g.canShare,whole)
            if previewID == g.id { scorePreview(g) }
            Button(previewID == g.id ? r3t("收起预览","Close preview") : r3t("查看发送预览","Preview eligible data")) {
                previewID = previewID == g.id ? nil : g.id
            }.buttonStyle(.link)
        }
    }
    private func scope(_ g:FriendsStore.GroupSession,_ allow:String,_ revoke:String,_ local:Bool,_ remote:Bool?,
                       _ canExpand:Bool,_ whole:Bool) -> some View {
        let pending = whole || g.privacy.pending.contains { $0.kind == revoke }
        let name = allow == "enable" ? r3t("基础成绩","Base scores") : allow == "enablePlatform" ? r3t("平台标识","Platform") : r3t("挑战成绩","Challenges")
        let on = r3t("开","On"), off = r3t("关","Off")
        let status = pending ? r3t("待回执","Pending") : remote.map { $0 ? on : off } ?? r3t("待核实","Unknown")
        return HStack {
            Text(name).fontWeight(.medium)
            Text(r3t("本机","Local") + " · " + (local ? on : off) + "   " + r3t("服务端","Server") + " · " + status).foregroundStyle(.secondary)
            Spacer()
            if !pending && (local || remote == true) {
                Button(opLabel(revoke)) { groupAction(g,revoke) }
            } else if !pending && canExpand && remote == false {
                Button(opLabel(allow)) { groupAction(g,allow) }.buttonStyle(.borderedProminent)
            }
        }
    }
    private func groupMenu(_ g:FriendsStore.GroupSession,_ remote:FriendsStore.RemotePrivacy?) -> some View {
        Menu {
            if let role = remote, role.owner {
                Button(r3t("刷新可转让成员","Load members")) { groupAction(g,"members") }
                ForEach((friends.managedMembersByGroup[g.id] ?? []).filter { $0.id != g.id }) { member in
                    Button(r3t("转让给 ","Transfer to ") + member.nickname) {
                        groupAction(g,"transfer",target:member.id,name:member.nickname)
                    }
                }
                Button(opLabel("dissolve")) { groupAction(g,"dissolve") }
            } else if remote != nil && !g.privacy.staleLeave {
                Button(opLabel("leave")) { groupAction(g,"leave") }
            }
            Button(opLabel("remove")) { groupAction(g,"remove") }
        } label: { Label(r3t("小组操作","Group actions"),systemImage:"ellipsis.circle") }.labelStyle(.iconOnly).fixedSize()
    }
    @ViewBuilder private func scorePreview(_ g:FriendsStore.GroupSession) -> some View {
        if g.canShare && activity.canSendScores && friends.offlineByGroup[g.id] != true {
            Text(r3t("当前符合发送条件，不代表送达。","Eligible for sending. Delivery is unconfirmed.")).foregroundStyle(.secondary)
            let scores = activity.scores(for:g.id)
            ForEach(scores.indices,id:\.self) { i in
                let s = scores[i]
                Text("\(s.day)  ·  \(s.presses)  ·  " + String(format:"%.2f m",s.distance))
            }
            if g.canChallenge && g.privacy.remote?.challengeSharing == true {
                let rows = activity.challengeScores(for:g.id)
                ForEach(rows.indices,id:\.self) { i in
                    let s = rows[i]
                    Text("\(s.day)  ·  \(s.topKey ?? "–") × \(s.keyCount)  ·  \(s.altKey ?? "–") × \(s.altKeyCount)  ·  \(s.keyTotal)  ·  \(s.leftClicks)/\(s.rightClicks)")
                    let distance = String(format: "%.2f m", s.meters)
                    let scrollDistance = s.scrollMeters.map { String(format: "%.2f m", $0) } ?? "–"
                    let notches = s.scrollNotches.map { String($0) } ?? "–"
                    Text(verbatim: "\(distance) · \(scrollDistance) · \(notches)")
                }
            }
            if g.sharePlatform == true && g.privacy.remote?.sharePlatform == true { Text("macOS") }
        } else {
            Text(r3t("本组暂无可发成绩或需先核实。","No eligible scores or verification needed."))
        }
    }
    private func opLabel(_ op:String) -> String {
        switch op {
        case "pauseSharing":return r3t("暂停共享","Pause sharing")
        case "resume":return r3t("继续共享","Resume sharing")
        case "enable":return r3t("授权基础成绩","Allow base scores")
        case "enableChallenge":return r3t("授权挑战成绩","Allow challenge scores")
        case "enablePlatform":return r3t("授权平台标识","Allow platform")
        case "disable":return r3t("撤回我的共享","Withdraw my sharing")
        case "disableChallenge":return r3t("撤回挑战成绩","Withdraw challenges")
        case "disablePlatform":return r3t("撤回平台标识","Withdraw platform")
        case "leave":return r3t("退出小组","Leave group")
        case "dissolve":return r3t("解散小组","Dissolve group")
        case "transfer":return r3t("转让群主","Transfer ownership")
        case "discardLeave":return r3t("放弃旧退出","Discard old exit")
        default:return r3t("仅本机移除","Disconnect locally")
        }
    }
    private func groupAction(_ g:FriendsStore.GroupSession,_ op:String,target:String? = nil,name:String = "") {
        var args:R3Data = ["groupId":g.id,"op":op]
        if ["verify","members"].contains(op) || op.hasPrefix("retry") { send("group",args);return }
        if let role = g.privacy.remote {
            args["roleVersion"] = role.roleVersion;args["memberCount"] = role.memberCount
        }
        args["targetMemberId"] = target
        args["acknowledge"] = op == "remove"
        let copy:String
        switch op {
        case "pauseSharing":copy = r3t("保留授权与已上传记录，停止新增并作废未发批次。在途请求可能送达。","Keep grants and uploaded scores. Discard queued batches. In-flight requests may arrive.")
        case "resume":copy = r3t("联网核对后仅累计继续后的新活动。","Verify online first. Only future activity counts.")
        case "enable":copy = r3t("向本组共享北京日期、按键总数和光标米数。仅授权后新增成绩。","Share Beijing day, total keys and cursor meters for new activity.")
        case "enableChallenge":copy = r3t("向本组发送常用键及备选、次数、有效按键总数、光标米数、滚动估距、格数与左右点击。双人赛另行确认。","Share top and alternate keys, counts, valid key totals, cursor meters, scroll estimates, notches and left/right clicks. Duels require consent.")
        case "enablePlatform":copy = r3t("本组成员可看到你的 macOS 平台标识。","Members may see your macOS platform.")
        case "transfer":copy = r3t("新群主将能管理和解散本组。你转为普通成员。","The new owner can manage or dissolve this group. You become a member.") + "\n" + name
        case "dissolve":copy = r3t("所有成员将失去本组和组内成绩，无法撤销。","All members lose this group and its records permanently.")
        case "remove":copy = r3t("断开本机连接，未决请求可能无法继续。服务器上的记录与授权可能保留，无法从此处恢复。","Disconnect only. Pending retries may be lost. Server records and permissions may remain. This cannot be undone here.")
        case "discardLeave":copy = r3t("取消过期退出请求，旧成绩可能仍在，保持停发。","Discard the stale exit. Prior records may remain. Sending stays off.")
        case "disablePlatform":copy = r3t("停止展示并请求删除本人平台标识，保留成绩。","Request deletion of my platform, keeping scores.")
        case "disableChallenge":copy = r3t("停发并请求删除本人挑战记录，影响相关双人赛，保留基础成绩。","Withdraw my challenge records and associated duels. Base scores stay.")
        default:copy = r3t("停止发送并请求删除我在本组的基础、挑战、关联双人赛与平台标识。其他成员的个人成绩保留。删除不可撤销，以服务回执为准。","Stop and request deletion of my base, challenge, related duels and platform data. Other members keep their own scores. Irreversible once confirmed by the service.")
        }
        let expand = op.hasPrefix("enable") || op == "resume"
        let count = g.privacy.remote.map { String($0.memberCount) } ?? "–"
        ask("group",opLabel(op),g.membership.title + " · " + count + "\n" + copy,args,danger:!expand && op != "pauseSharing",expand:expand)
    }

    @ViewBuilder private var local:some View {
        if !activity.privacy.failed {
            R3Card(r3t("本机加密数据","Encrypted local data"),"lock.doc") {
                HStack {
                    Text(r3t("应用日记录 \(snapshot.r3Int("rowCount")) 条","\(snapshot.r3Int("rowCount")) daily records"))
                    Text(ByteCountFormatter.string(fromByteCount:Int64(snapshot.r3Int("bytes")),countStyle:.file))
                    Spacer()
                    Button(r3t("核对完整性","Check integrity")) { send("check") }
                }
                if let status = snapshot["checked"] as? Bool {
                    Text(status ? r3t("本次核对通过","Verified") : r3t("数据已变化，可重新核对","Changed since check"))
                }
                Text(r3t("保留至手动清理。应用汇总和任务不进入同步、个人导出、好友榜或分享卡。","Keep until manually cleared. Apps and tasks are excluded from sync, exports, groups and cards."))
                    .font(.callout).foregroundStyle(.secondary)
                if state.wipePending == nil { deletionControls }
            }
            let changes = snapshot.r3List("log")
            if !changes.isEmpty {
                R3Card(r3t("权限变更记录","Permission changes"),"clock.arrow.circlepath") {
                    DisclosureGroup(r3t("按北京日期查看","By Beijing day")) {
                        ForEach(changes.indices,id:\.self) { i in
                            let item = changes[i]
                            Text(item.r3Text("date")+" · "+item.r3Text("kind")+" × "+String(item.r3Int("count")))
                        }
                    }
                    Button(r3t("清空变更记录","Clear log")) {
                        ask("clearLog",r3t("清空变更记录","Clear log"),r3t("永久删除全部变更次数，保留权限和统计。","Erase all change counts permanently. Permissions and totals stay."),danger:true)
                    }
                }
            }
            R3Card(r3t("清空本机历史","Clear local history"),"trash") {
                Toggle(r3t("一并清理本机好友成绩和未发批次","Include local group scores and unsent batches"),isOn:$extended)
                    .disabled(state.wipePending != nil || !friends.privacyAvailable)
                if extended {
                    ForEach(friends.groups) { g in
                        Text(g.membership.title + " · " + (g.sharing ? r3t("保留授权，停发待核对","Grants stay, verify before resuming") : r3t("已停发","Stopped")))
                    }
                }
                Button(state.wipePending != nil ? r3t("继续原清理","Continue cleanup") : r3t("核对范围…","Review scope…")) {
                    let main = r3t("永久清除个人历史、归档、回滚、应用记录、全部任务与未结草稿、常用类别、变更日志、成就与计划进度、伙伴穿搭。撤销逐键、快捷键与时长，保留完全排除、应用开关和暂停、分类及收藏。","Permanently erase personal history, archives, rollback, app rows, tasks, draft, favorite categories, log, progress and outfits. Revoke detail and time consent. Keep exclusions, app switch, pauses, categories and favorites.")
                    let extra = extended ? r3t("还将清除本机小组累计、挑战键频与待发批次。在途请求可能送达。","Also clear local group totals, challenge key counts and queued scores. In-flight requests may arrive.") :
                        r3t("保留本机小组累计，已授权成绩仍可能同步。","Local group totals stay. Eligible scores may still sync.")
                    let retained = r3t("保留好友授权、撤回待办、服务端记录、外部快照与已导出文件。","Group grants, pending withdrawals, server data, external snapshots and exports remain.")
                    let plan = activity.rotation.plan
                    let rotation = r3t("同时清空全部伙伴轮班、收藏、排除、临时指定与冠军同意。",
                                       "Also erase all rotations, companion favorites, exclusions, pins and winner consent.")
                    let counts = activity.rotation.editable
                        ? r3t("穿搭 \(plan.looks.count) 套，轮班收藏 \(plan.favorites.count) 位，排除 \(plan.excluded.count) 位。",
                              "\(plan.looks.count) looks, \(plan.favorites.count) favorites, \(plan.excluded.count) exclusions.")
                        : r3t("当前无法核实伙伴数量。","Companion counts unavailable.")
                    ask("wipe",r3t("清空本机历史","Erase local history"),[main,rotation + " " + counts,extra,retained].joined(separator:"\n"),["extended":extended],danger:true)
                }.disabled(extended && !friends.privacyAvailable)
            }
        }
        if state.wipePending == nil {
            R3Card(r3t("重置应用授权","Reset app permissions"),"arrow.counterclockwise") {
                Button(activity.privacy.failed ? r3t("放弃损坏原库并重建…","Discard damaged store…") : r3t("重置授权…","Review reset…")) {
                    let affected = activity.privacy.failed ?
                    r3t("永久放弃损坏的原库及其应用统计、任务、草稿、常用类别、授权与排除。","Permanently discard the damaged store including app totals, tasks, draft, favorites, permissions and exclusions.") :
                    r3t("永久删除本机应用记录、授权、排除、分类、收藏和变更日志。保留任务与全局历史。","Permanently delete app records, grants, exclusions, categories, favorites and log. Tasks and global history stay.")
                    ask("reset",r3t("重置授权","Reset access"),affected + "\n" + r3t("将暂停保护，恢复前请重新添加排除。","Tracking stops. Add exclusions before resuming."),danger:true)
                }.disabled(!activity.privacy.failed && state.excluded && restricted)
            }
        }
    }
    @ViewBuilder private var deletionControls:some View {
        Picker(r3t("清理对象","Scope"),selection:$cleanupApp) {
            Text(r3t("全部应用","All apps")).tag("*")
            ForEach(apps.map { $0.r3Text("id") },id:\.self) { id in
                Text(state.apps[id]?.identity.name ?? "–").tag(id)
            }
        }
        HStack {
            DatePicker(r3t("从","From"),selection:$from,in:...Date(),displayedComponents:.date)
            DatePicker(r3t("至","To"),selection:$to,in:...Date(),displayedComponents:.date)
        }.environment(\.timeZone,RankDay.calendar.timeZone).environment(\.calendar,RankDay.calendar)
        Picker(r3t("清理类型","Data"),selection:$cleanupKind) {
            Text(r3t("全部日记录","Daily records")).tag("rows")
            Text(r3t("逐键与快捷键","Keys & shortcuts")).tag("keys")
            Text(r3t("仅快捷键","Shortcuts only")).tag("short")
        }.pickerStyle(.segmented)
        Button(r3t("预览清理范围…","Preview deletion…")) {
            send("preview",["id":cleanupApp,"from":RankDay.key(from),"to":RankDay.key(to),"type":cleanupKind])
        }.disabled(RankDay.key(from)>RankDay.key(to) || (cleanupApp != "*" && state.apps[cleanupApp] == nil))
    }
    private func deletion(_ range:R3Data,_ preview:R3Data) {
        guard let token = preview["token"] as? String,preview.r3Int("count") > 0 else {
            feedback = r3t("所选范围没有可清理记录。","Nothing to remove in this range.");return
        }
        var args = range;args["token"] = token
        let title = state.apps[range.r3Text("id")]?.identity.name ?? r3t("全部应用","All apps")
        let scope = range.r3Text("from") + " – " + range.r3Text("to")
        let details = range.r3Text("type") == "rows" ? r3t("删除汇总、明细和时长。","Remove totals, details and time.") :
        range.r3Text("type") == "keys" ? r3t("删除逐键和快捷键，保留总量和时长。","Remove key and shortcut details. Keep totals and time.") :
        r3t("仅删除快捷键明细。","Remove only shortcut details.")
        let consequence = r3t("影响 \(preview.r3Int("appCount")) 款应用的 \(preview.r3Int("count")) 条日记录。保留权限、分类、收藏、变更日志、全局历史和好友共享，不可撤销。",
                              "Affects \(preview.r3Int("appCount")) apps and \(preview.r3Int("count")) daily records. Keep permissions, categories, favorites, log, global history and group sharing. Irreversible.")
        ask("delete",r3t("删除记录","Delete records"),[title,scope,details,consequence].joined(separator:"\n"),args,danger:true)
    }
    private var staleMessage:String {
        r3t("状态已变化或操作未确认，请重新核对。","State changed or result unconfirmed. Review before retrying.")
    }
    private func boundary(_ group:String?) -> [Data] {
        let encoder = JSONEncoder()
        encoder.outputFormatting = .sortedKeys
        return friends.groups.filter { group == nil || $0.id == group }.map { item in
            let flags = [item.sharing,item.challengeSharing == true,item.sharePlatform == true,item.canShare,
                         item.canChallenge,friends.offlineByGroup[item.id] == true,friends.privacyAvailable]
            var data = (try? encoder.encode([item.id,item.membership.title])) ?? Data()
            data.append((try? encoder.encode(item.privacy)) ?? Data())
            data.append(Data(flags.map { $0 ? 1 : 0 }))
            return data
        }
    }
    private func ask(_ action:String,_ title:String,_ detail:String,_ args:R3Data = [:],danger:Bool = false,expand:Bool = false) {
        let groupID = args["groupId"] as? String
        let checkGroups = ["group","wipe","restore","rule"].contains(action)
        let groupState = checkGroups ? boundary(groupID) : []
        let revision = activity.privacy.revision, day = RankDay.key(), status = activity.status, page = tab
        let buddyStamp = action == "wipe" ? activity.rotation.stamp : nil
        let acknowledgement:String?
        if args.r3Bool("release") {
            acknowledgement = r3t("我同意解除原有保护，并已核对新的统计范围。","I agree to lift the existing protection and have reviewed the new scope.")
        } else if action == "group" && args.r3Text("op") == "remove" {
            acknowledgement = r3t("远端记录可能保留，断开后无法自动重试。","Remote records may remain. Automatic retries will stop.")
        } else if action == "group" && args.r3Text("op") != "pauseSharing" {
            acknowledgement = r3t("我已核对本组、操作范围和后果。","I have checked the group, scope and consequences.")
        } else if expand || action == "restore" {
            acknowledgement = r3t("我同意以上范围。","I consent to the scope above.")
        } else if ["reset","wipe"].contains(action) || (action == "disable" && args.r3Bool("clear")) {
            acknowledgement = r3t("我已核对范围，理解此操作无法撤销。","I understand the scope and that this cannot be undone.")
        } else { acknowledgement = nil }
        prompt = R3Prompt(title:title,detail:detail,destructive:danger,acknowledge:acknowledgement) {
            guard active, tab == page, day == RankDay.key(), status == activity.status,
                  buddyStamp == nil || buddyStamp == activity.rotation.stamp,
                  revision == activity.privacy.revision, !checkGroups || groupState == boundary(groupID) else {
                feedback = staleMessage;return
            }
            send(action,args,expand:expand)
        }
    }
    private func send(_ action:String,_ args:R3Data = [:],expand:Bool = false) {
        guard !busy,active else { return }
        let page = tab, rev = activity.privacy.revision
        let buddyStamp = action == "wipe" ? activity.rotation.stamp : nil
        let checkedGroups = ["group","wipe","restore","rule"].contains(action)
        let groupID = args["groupId"] as? String
        let groupState = checkedGroups ? boundary(groupID) : []
        var request = args
        request["action"] = action
        request["page"] = page
        request["confirmed"] = true
        request["revision"] = rev
        busy = true;feedback = nil;previewID = nil
        Task { @MainActor in
            defer { busy = false }
            guard active,tab == page,activity.privacy.revision == rev, !expand || !restricted,
                  buddyStamp == nil || buddyStamp == activity.rotation.stamp,
                  !checkedGroups || groupState == boundary(groupID) else {
                feedback = staleMessage; return
            }
            do {
                let result = try await activity.privacyRequest(request,friends:friends)
                guard active,tab == page else { return }
                if action == "disable" || action == "enable" {
                    enableDuration = false; proposedExclusions = [:]; removingHistory = false
                }
                snapshot = result
                if action == "wipe" { controller.workspace.selectedTab = .today }
                if action == "preview" { deletion(args,result.r3Item("preview")) }
            } catch {
                guard active, tab == page else { return }
                fetch()
                let reason = error.localizedDescription
                if reason.contains("北京时间次日") { feedback = r3t("请在北京时间次日重试。","Retry tomorrow in Beijing.") }
                else if reason.contains("正在同步") { feedback = r3t("同步中，请稍后再试。","Sync in progress. Please retry later.") }
                else if reason.contains("升级好友榜") { feedback = r3t("服务版本过低，请先升级好友榜。","Update the group service first.") }
                else { feedback = staleMessage }
            }
        }
    }
}

private struct R3CategoryField:View {
    let initial:String
    var submit:(String)->Void
    @State private var draft:String?
    var body:some View {
        HStack {
            TextField(r3t("分类（最多 24 字）","Category (24 characters)"),
                      text:Binding(get:{draft ?? initial},set:{draft = String($0.prefix(24))}))
                .frame(maxWidth:220)
            if let draft, draft != initial {
                Button(r3t("保存分类","Save category")) { submit(draft);self.draft = nil }
                Button(r3t("取消","Cancel")) { self.draft = nil }
            }
        }
    }
}
