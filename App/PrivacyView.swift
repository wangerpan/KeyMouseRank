import SwiftUI
import UniformTypeIdentifiers

struct PrivacyRoute: Equatable {
    var page: String
    var id: String?
    var metric: String?
    var focus: String?
    var completionDay: String?
    var journalDay: String?
    // Only explicit navigation gets an ID. Dashboard ticks keep the same home surface.
    var navigationID: UUID?
}

typealias R3Data = [String:Any]
extension Dictionary where Key == String, Value == Any {
    func r3Text(_ key:String) -> String { self[key] as? String ?? "" }
    func r3Int(_ key:String) -> Int { self[key] as? Int ?? 0 }
    func r3Number(_ key:String) -> Double { (self[key] as? NSNumber)?.doubleValue ?? 0 }
    func r3Bool(_ key:String) -> Bool { self[key] as? Bool == true }
    func r3List(_ key:String) -> [R3Data] { self[key] as? [R3Data] ?? [] }
    func r3Item(_ key:String) -> R3Data { self[key] as? R3Data ?? [:] }
}
func r3t(_ cn:String,_ en:String) -> String { L10n.t(cn,en) }

extension ActivityStore {
    var nativeStatus:String {
        switch status {
        case .active:return r3t("统计中","Active")
        case .unauthorized:return r3t("待授权","Permission needed")
        case .paused:return r3t("已暂停","Paused")
        case .unavailable:return r3t("统计暂不可用","Unavailable")
        }
    }
}

struct R3Risk {
    let fault: Bool
    let sharing: Bool
    var attention: Bool { fault || sharing }
    @MainActor init(activity:ActivityStore,friends:FriendsStore) {
        fault = activity.privacy.blocked || activity.status == .unauthorized || activity.status == .unavailable
        sharing = !friends.privacyAvailable || friends.unconfirmedRemovals > 0 || friends.groups.contains { g in
            let p = g.privacy
            guard p.identityVerified, let remote = p.remote else { return true }
            return !p.pending.isEmpty || p.staleLeave || p.blocked || p.unsaved || p.pauseUnsaved == true ||
                p.unresolvedDissolve != nil || remote.sharing != g.sharing ||
                remote.challengeSharing != (g.challengeSharing == true) || remote.sharePlatform != (g.sharePlatform == true)
        }
    }
}

struct R3Card<Content:View>: View {
    let title:String
    let icon:String
    @ViewBuilder var bodyContent: () -> Content
    init(_ title:String,_ icon:String,@ViewBuilder content:@escaping () -> Content) {
        self.title = title; self.icon = icon; self.bodyContent = content
    }
    var body: some View {
        VStack(alignment:.leading,spacing:12) {
            Label(title,systemImage:icon).font(.headline)
            bodyContent()
        }
        .padding(16).frame(maxWidth:.infinity,alignment:.leading)
        .background(Color(nsColor:.controlBackgroundColor).opacity(0.6),in:RoundedRectangle(cornerRadius:12))
        .overlay(RoundedRectangle(cornerRadius:12).strokeBorder(.primary.opacity(0.09)))
    }
}

struct R3Prompt: Identifiable {
    let id = UUID()
    let title: String
    let detail: String
    var destructive = false
    var acknowledge: String? = nil
    var confirm: () -> Void
}

struct R3Confirmation: View {
    let prompt:R3Prompt
    let controller:AppController
    @Environment(\.dismiss) private var dismiss
    @FocusState private var cancel:Bool
    @State private var acknowledged = false
    var body: some View {
        VStack(alignment:.leading,spacing:16) {
            Label(prompt.title,systemImage:prompt.destructive ? "exclamationmark.triangle" : "checkmark.shield")
                .font(.title3.bold())
            Text(prompt.detail).fixedSize(horizontal:false,vertical:true)
            if let text = prompt.acknowledge { Toggle(text,isOn:$acknowledged) }
            HStack {
                Button { controller.emergencyHide() } label: { Label(r3t("紧急隐藏","Hide now"),systemImage:"eye.slash") }
                Spacer()
                Button(r3t("取消","Cancel")) { dismiss() }
                    .keyboardShortcut(.cancelAction).focused($cancel)
                Button(prompt.title, role: prompt.destructive ? .destructive : nil) {
                    dismiss()
                    guard !controller.activity.presentation && !controller.activity.sessionHidden else { return }
                    guard prompt.acknowledge == nil || acknowledged else { return }
                    prompt.confirm()
                }.disabled(prompt.acknowledge != nil && !acknowledged)
            }
        }.padding(24).frame(width:490)
            .onAppear { cancel = true }
    }
}

struct PrivacyPanel: View {
    @ObservedObject var activity:ActivityStore
    @ObservedObject var friends:FriendsStore
    let controller:AppController
    let theme:AppTheme
    let route:PrivacyRoute
    var body: some View {
        switch route.page {
        case "center","access","sharing","local":
            R3PrivacyCenter(activity:activity,friends:friends,controller:controller,route:route)
        case "tasks","receipt":
            R3Tasks(activity:activity,friends:friends,controller:controller,route:route)
        default:
            NativeInsights(activity:activity,friends:friends,controller:controller,theme:theme,route:route)
        }
    }
}

struct NativeSafetyBar: View {
    @ObservedObject var activity:ActivityStore
    @ObservedObject var friends:FriendsStore
    let controller:AppController
    @State private var error = false
    private func open(_ page:String) { controller.openPrivacy(page,source:"safety") }
    var body: some View {
        let risk = R3Risk(activity:activity,friends:friends)
        let config = activity.privacy.state
        let on = config.enabled && !config.appPaused && activity.status == .active
        VStack(alignment:.leading,spacing:7) {
            HStack {
                Label(r3t("隐私与安全","Privacy & Security"),systemImage:risk.attention ? "exclamationmark.shield" : "checkmark.shield")
                    .font(.headline)
                Spacer()
                Button(r3t("隐私中心","Privacy Center")) { open("center") }
                    .modifier(ToolReturnFocus(workspace:controller.workspace,id:"safety"))
                Menu {
                    if config.wipePending != nil {
                        Button(r3t("继续清理","Retry cleanup")) { open("local") }
                    } else if risk.fault {
                        Button(r3t("检查权限与保护","Review protection")) { open("center") }
                    } else {
                        Button(activity.status == .active ? r3t("暂停全部","Pause all") : r3t("恢复统计","Resume")) { controller.choosePause() }
                        if config.enabled {
                            Button(config.appPaused ? r3t("恢复应用统计","Resume apps") : r3t("仅暂停应用统计","Pause apps only")) {
                                send("appPause",!config.appPaused)
                            }.disabled(config.appPaused && activity.status != .active)
                        }
                    }
                    Button(config.compact ? r3t("标准隐私栏","Standard bar") : r3t("紧凑隐私栏","Compact bar")) { send("compact",!config.compact) }
                    Button(r3t("紧急隐藏","Hide now")) { controller.emergencyHide() }
                    Divider()
                    Button(r3t("应用权限","App permissions")) { open("access") }
                    Button(r3t("数据共享","Sharing")) { open("sharing") }
                    Button(r3t("本机数据","Local data")) { open("local") }
                } label: { Label(r3t("更多隐私操作","Privacy options"),systemImage:"ellipsis.circle") }
                    .labelStyle(.iconOnly).fixedSize()
            }
            if risk.fault || risk.sharing || error {
                HStack {
                    if risk.fault || error {
                        Button(config.wipePending != nil ? r3t("清理未完成，继续清理","Retry cleanup") :
                                r3t("检查权限与保护","Review access & protection")) { error = false; open(config.wipePending == nil ? "center" : "local") }
                    }
                    if risk.sharing {
                        Button(r3t("共享有待办，前往处理","Review sharing alerts")) { open("sharing") }
                    }
                }.buttonStyle(.link).tint(.orange)
            }
            if !config.compact && !activity.privacy.blocked {
                HStack(spacing:12) {
                    Button(on ? r3t("应用统计中","Apps active") : config.enabled ? r3t("应用暂停","Apps paused") : r3t("应用统计已关","Apps off")) { open("access") }
                    Divider().frame(height:12)
                    Button(r3t("应用汇总仅存本机","App totals stay local")) { open("local") }
                    Divider().frame(height:12)
                    Button(r3t("好友榜授权 \(friends.groups.filter(\.sharing).count) 组","Sharing · \(friends.groups.filter(\.sharing).count)")) { open("sharing") }
                    Spacer()
                    Text(activity.syncFolderPath == nil ? r3t("个人同步关","Sync off") : r3t("个人同步开","Sync on")).foregroundStyle(.secondary)
                }.buttonStyle(.link).font(.callout)
                let count = config.apps.values.filter { $0.mode == 3 }.count
                let excluded = config.apps.values.filter { $0.mode == 0 }.count
                let duration = config.duration ? r3t("时长已开","Time on") : r3t("时长已关","Time off")
                Text(r3t("逐键 \(count) 款 · 完全排除 \(excluded) 款","Per-key \(count) · Excluded \(excluded)") + " · " + duration)
                    .font(.caption).foregroundStyle(.secondary)
            }
        }.padding(12).background(.tint.opacity(0.07),in:RoundedRectangle(cornerRadius:12))
    }
    private func send(_ action:String,_ value:Bool) {
        let revision = activity.privacy.revision
        let token = controller.workspace.homeID
        Task { @MainActor in
            guard controller.workspace.homeID == token,controller.workspace.section == "today",
                  action != "appPause" || value || activity.status == .active else { return }
            do {
                _ = try await activity.privacyRequest(["action":action,"value":value,"revision":revision],friends:friends)
                error = false
            } catch { self.error = true }
        }
    }
}

struct NativeHomeRanking: View {
    @ObservedObject var activity:ActivityStore
    let controller:AppController
    @State private var metric = "keys"
    @State private var visible = false
    @State private var confirm:R3Prompt?
    @State private var epoch = UUID()
    @Environment(\.scenePhase) private var phase

    // Seed the first layout anonymously, once per mounted surface. A parent
    // update must not rebuild the ranking or bring back revealed names.
    @MainActor private final class Ranking: ObservableObject {
        @Published var rows:[AppPrivacy.RankingRow] = []
        @Published var total = 0
        init(_ activity:ActivityStore, _ controller:AppController) {
            guard Self.allowed(activity, controller) else { return }
            let initial = activity.privacy.homeRanking(metric:"keys", reveal:false)
            rows = initial.rows
            total = initial.total
        }
        static func allowed(_ activity:ActivityStore, _ controller:AppController) -> Bool {
            controller.workspace.section == "today" && !activity.privacy.blocked &&
            !activity.sessionHidden && !activity.presentation
        }
    }
    @StateObject private var ranking:Ranking
    private var rows:[AppPrivacy.RankingRow] { ranking.rows }

    init(activity:ActivityStore, controller:AppController) {
        self.activity = activity
        self.controller = controller
        _ranking = StateObject(wrappedValue:Ranking(activity, controller))
    }
    private func hide() {
        epoch = UUID()
        visible = false
        confirm = nil
        if !rows.isEmpty { ranking.rows = [] }
        if ranking.total != 0 { ranking.total = 0 }
    }
    private func load() {
        guard Ranking.allowed(activity, controller) else { hide();return }
        let current = activity.privacy.homeRanking(metric:metric, reveal:visible)
        if ranking.total != current.total { ranking.total = current.total }
        if rows != current.rows { ranking.rows = current.rows }
    }
    private func requestReveal() {
        if visible { hide(); load(); return }
        let token = epoch, rev = activity.privacy.revision
        confirm = R3Prompt(title:r3t("临时显示名称","Show app names"),
                           detail:r3t("仅本次首页排行显示。切换指标、窗口失焦或离开后收回。","Applies here only. Changing metrics, leaving or losing focus hides names.")) {
            guard token == epoch, NSApp.isActive, activity.privacy.revision == rev, controller.workspace.section == "today" else { return }
            visible = true; load()
        }
    }
    var body: some View {
        R3Card(r3t("今日应用排行","Today by app"),"chart.bar") {
            if activity.privacy.blocked {
                Text(r3t("请先核对保护状态","Check protection status first")).foregroundStyle(.orange)
            } else {
                Picker(r3t("指标","Metric"),selection:$metric) {
                    Text(r3t("按键次数","Keys")).tag("keys")
                    Text(r3t("鼠标点击","Clicks")).tag("clicks")
                    Text(r3t("光标移动","Cursor")).tag("meters")
                }.pickerStyle(.segmented).labelsHidden()
                if rows.isEmpty {
                    Text(ranking.total > 0 ? r3t("此项暂无正值","No activity for this metric") :
                            activity.privacy.state.enabled ? r3t("今天暂无记录","No records today") : r3t("按应用统计未开启","App stats are off"))
                        .foregroundStyle(.secondary)
                }
                ForEach(rows.indices,id:\.self) { i in
                    let app = rows[i]
                    let label = visible && !app.name.isEmpty ? app.name : r3t("应用 ","App ") + String(i+1)
                    Button {
                        controller.openPrivacy("detail",id:app.id,source:"ranking")
                    } label: {
                        HStack {
                            Text(label).lineLimit(1).frame(width:100,alignment:.leading)
                            if app.mode < 2 || !activity.privacy.state.enabled {
                                Text(r3t("仅历史","History only")).font(.caption).foregroundStyle(.secondary)
                            }
                            ProgressView(value:app.value,total:max(rows.first?.value ?? 0,0.01))
                            Text(metric == "meters" ? String(format:"%.1f m",app.value) : String(format:"%.0f",app.value)).monospacedDigit()
                            Image(systemName:"chevron.right").foregroundStyle(.secondary)
                        }
                    }.buttonStyle(.plain)
                }
                HStack {
                    Text(r3t("今日有记录 \(ranking.total) 款 · 详情和列表会显示名称","\(ranking.total) recorded · Details and lists show names"))
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    if !rows.isEmpty {
                        Button(visible ? r3t("隐藏名称","Hide names") : r3t("临时显名","Show names")) { requestReveal() }
                    }
                    Button(r3t("变化分析","Changes")) { controller.openPrivacy("changes",source:"ranking") }
                    Button(r3t("查看全部","View all")) { controller.openPrivacy("apps",source:"ranking") }
                        .modifier(ToolReturnFocus(workspace:controller.workspace,id:"ranking"))
                }.buttonStyle(.link)
            }
        }
        .sheet(item:$confirm) { R3Confirmation(prompt:$0,controller:controller) }
        .onAppear { load() }
        .onChange(of:activity.privacyRevision) { _ in hide();load() }
        .task {
            while !Task.isCancelled {
                do { try await Task.sleep(nanoseconds:1_500_000_000) } catch { break }
                guard let window = controller.mainWindow,window.isVisible,!window.isMiniaturized,window.occlusionState.contains(.visible) else { continue }
                load()
            }
        }
        .onChange(of:activity.today) { _ in hide();load() }
        .onChange(of:metric) { _ in hide(); load() }
        .onChange(of:phase) { phase in if phase != .active { hide() } }
        .onReceive(NotificationCenter.default.publisher(for:NSWindow.didResignKeyNotification)) { notification in
            if visible && (notification.object as? NSWindow)?.sheetParent == nil { hide();load() }
        }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didResignActiveNotification)) { _ in hide() }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didBecomeActiveNotification)) { _ in load() }
        .onDisappear {
            hide()
            if controller.workspace.privacy?.page != "detail" { activity.privacy.discardSurface() }
        }
    }
}
struct PrivacyCurtain: View {
    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    @State private var asking = false
    @State private var frozen: Int?
    var body: some View {
        VStack(spacing: 18) {
            Image(systemName: "eye.slash.fill").font(.largeTitle)
            if activity.sessionHidden {
                Text(L10n.t("会话已锁定", "Session locked"))
            } else {
                Text(L10n.t("演示保护中", "Presentation protection")).font(.title)
                Text("\(frozen ?? activity.current.presses) " + (frozen == nil
                     ? L10n.t("次按键 · 实时更新", "key presses · live")
                     : L10n.t("次按键 · 数字已冻结", "key presses · display frozen")))
                Button(frozen == nil ? L10n.t("冻结显示数字", "Freeze display") : L10n.t("实时更新数字", "Show live total")) {
                    frozen = frozen == nil ? activity.current.presses : nil
                }
                Text(activity.status == .active ? L10n.t("统计仍在继续", "Counting continues") : L10n.t("当前未新增统计", "Counting stopped"))
                if activity.privacy.blocked { Text(L10n.t("保护状态待核对", "Review protection")).foregroundStyle(.orange) }
                if friends.privacyAvailable {
                    let pending = friends.groups.reduce(0) { $0 + $1.privacy.pending.count }
                    let unknown = friends.groups.filter { group in
                        let p = group.privacy
                        return !p.identityVerified || p.staleLeave || p.blocked || p.unsaved ||
                            (!group.sharing && p.remote?.sharing == true && p.pending.isEmpty) ||
                            p.remote?.sharing == nil || p.remote?.challengeSharing == nil || p.remote?.sharePlatform == nil
                    }.count
                    Text(L10n.t("待撤回 \(pending) 项 · 待核对 \(unknown) 组 · 未确认移除 \(friends.unconfirmedRemovals) 组",
                                "\(pending) pending withdrawals · \(unknown) to verify · \(friends.unconfirmedRemovals) unconfirmed removals"))
                } else {
                    Text(L10n.t("小组共享状态待核对", "Group sharing status unknown")).foregroundStyle(.orange)
                }
                if !activity.presentationPaused {
                    Button(L10n.t("同时暂停全部", "Pause counting too")) { activity.presentPrivately(true, pause: true) }
                }
                Button(L10n.t("退出演示保护", "End protection")) { asking = true }
                    .alert(L10n.t("退出保护并返回匿名首页？", "Return to anonymous home?"), isPresented: $asking) {
                        Button(L10n.t("取消", "Cancel"), role: .cancel) {}
                        Button(L10n.t("退出保护", "End protection"), role: .destructive) { activity.presentPrivately(false) }
                    }
                Text(L10n.t("只遮挡本应用，不影响其他窗口或已导出的文件。", "Only protects this app. Other apps and saved files remain visible."))
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
        .onAppear { frozen = activity.current.presses }
        .onChange(of: activity.sessionHidden) { hidden in
            if hidden { asking = false; frozen = activity.current.presses }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
