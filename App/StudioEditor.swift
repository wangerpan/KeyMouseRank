import AppKit
import SwiftUI
import UniformTypeIdentifiers
import WebKit

// Headless, nonpersistent canvas only. Never installed in the window hierarchy.
// No message handlers, inputs, user events, clipboard, filesystem or remote URLs.
@MainActor
final class CardRasterizer: NSObject, ObservableObject, WKNavigationDelegate {
    private var canvas: WKWebView?
    private var startup: CheckedContinuation<Void, Error>?
    private enum Failure: Error { case unavailable }
    private static let scripts: String? = {
        let scripts = ["art","cardCanvas"].compactMap { name -> String? in
            guard let url = Bundle.main.url(forResource: name, withExtension: "js") else { return nil }
            return try? String(contentsOf: url, encoding: .utf8)
        }
        return scripts.count == 2 ? scripts.joined(separator: "\n;\n") : nil
    }()

    private func prepare() async throws -> WKWebView {
        if let canvas, startup == nil { return canvas }
        while startup != nil {
            try await Task.sleep(nanoseconds: 10_000_000)
        }
        if let canvas { return canvas }
        guard let scripts = Self.scripts else { throw Failure.unavailable }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.userContentController.addUserScript(WKUserScript(source: scripts, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        let context = WKWebView(frame: .zero, configuration: config)
        context.navigationDelegate = self
        canvas = context
        try await withCheckedThrowingContinuation { continuation in
            startup = continuation
            context.loadHTMLString("""
            <!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'">
            """, baseURL: nil)
            Task { [weak self, weak context] in
                try? await Task.sleep(nanoseconds: 6_000_000_000)
                if let self, let context, self.canvas === context, self.startup != nil { self.clear() }
            }
        }
        return context
    }
    func clear() {
        canvas?.navigationDelegate = nil
        canvas?.stopLoading()
        canvas = nil
        startup?.resume(throwing: Failure.unavailable)
        startup = nil
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        startup?.resume()
        startup = nil
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { clear() }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { clear() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { clear() }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
    }
    func raster(_ data: Data, _ settings: StudioSettings) async throws -> Drawing {
        let ctx = try await prepare()
        try Task.checkCancellation()
        let options = try JSONEncoder().encode(settings)
        let result = try await ctx.callAsyncJavaScript(
            "return JSON.stringify(drawKMRCard(JSON.parse(source),JSON.parse(choice)))",
            arguments: ["source": String(decoding: data, as: UTF8.self), "choice": String(decoding: options, as: UTF8.self)],
            in: nil, contentWorld: .page)
        try Task.checkCancellation()
        guard let json = result as? String, json.utf8.count < 48_000_000 else { throw Failure.unavailable }
        return try JSONDecoder().decode(Drawing.self, from: Data(json.utf8))
    }
    func thumbnails(_ ids: [String], _ style: String) async throws -> [String:NSImage] {
        let ctx = try await prepare()
        try Task.checkCancellation()
        let results = try await ctx.callAsyncJavaScript(
            "return ids.map(id => drawKMRCompanion(id, style))", arguments:["ids":ids,"style":style],
            in:nil,contentWorld:.page)
        guard let values = results as? [String], values.count == ids.count else { throw Failure.unavailable }
        var images = [String:NSImage]()
        for (key, value) in zip(ids,values) { images[key] = pngData(value).flatMap(NSImage.init(data:)) }
        return images
    }
    func companion(_ key: String) async throws -> NSImage? {
        let ctx = try await prepare()
        try Task.checkCancellation()
        let value = try await ctx.callAsyncJavaScript("return drawKMRCompanion(key)", arguments:["key":key],in:nil,contentWorld:.page)
        return (value as? String).flatMap(pngData).flatMap(NSImage.init(data:))
    }
    func portrait(_ gear: StudioGear, joy: Bool = false) async throws -> Data {
        let ctx = try await prepare()
        try Task.checkCancellation()
        let encoded = try JSONEncoder().encode(gear)
        let value = try await ctx.callAsyncJavaScript("""
            const art = globalThis.KMRArt, look = JSON.parse(encoded);
            if (!art.buddy(look.id)) return null;
            const canvas = document.createElement('canvas');
            art.paintBuddy(canvas, look, pose, '', 1, 256);
            return canvas.toDataURL('image/png');
            """,arguments:["encoded":String(decoding:encoded,as:UTF8.self),"pose":joy ? "joy" : "calm"],in:nil,contentWorld:.page)
        try Task.checkCancellation()
        guard let str = value as? String, let png = pngData(str), png.count < 1_000_000 else { throw Failure.unavailable }
        return png
    }
}

private func pngData(_ value: String) -> Data? {
    let prefix = "data:image/png;base64,"
    guard value.hasPrefix(prefix), let data = Data(base64Encoded:String(value.dropFirst(prefix.count))),
          data.starts(with:[137,80,78,71,13,10,26,10]) else { return nil }
    return data
}

struct CompanionIcon: View {
    let keyName: String
    var size: CGFloat = 48
    @State private var image: NSImage?
    var body: some View {
        Group {
            if let image { Image(nsImage:image).resizable().scaledToFit() }
            else { Image(systemName:"keyboard").foregroundStyle(.secondary) }
        }.frame(width:size,height:size).accessibilityHidden(true)
        .task(id:keyName) {
            image = nil
            let painter = CardRasterizer()
            defer { painter.clear() }
            let rendered = try? await painter.companion(keyName)
            if !Task.isCancelled { image = rendered }
        }
    }
}

struct StudioGear: Codable, Equatable {
    var id, hat, neck, eyes: String
    var tone, finish: Int
    subscript(_ field: String) -> String {
        get {
            switch field {
            case "hat":return hat
            case "eyes":return eyes
            case "neck":return neck
            case "tone":return String(tone)
            case "finish":return String(finish)
            default:return id
            }
        }
        set {
            switch field {
            case "hat":hat = newValue
            case "eyes":eyes = newValue
            case "neck":neck = newValue
            case "tone":tone = Int(newValue) ?? 0
            case "finish":finish = Int(newValue) ?? 0
            case "id":id = newValue
            default:break
            }
        }
    }
}
struct StudioSettings: Codable, Equatable {
    var id, palette, style: String?
    var dark: Bool?
    var key: Int?
    var marks: [Int]?
    var on: [String]?
    var gear: StudioGear?
}
struct Drawing: Decodable {
    struct Option: Decodable, Identifiable {
        let id, label: String
        var group, parent, search: String?
        var checked, disabled: Bool?
        var score: Int?
        var items: [Option]?
    }
    struct Look: Decodable {
        let gear, signature: StudioGear
        let roles, options: [Option]
        let joy, legend, detail: String
        let hello: [String]
        let count: Int
    }
    let id: String?
    let fields, templates, medals: [Option]
    let marks: [Int]
    let limit: Int
    let ties: [String]
    let alt, off, png: String
    let outfit: Look?
}

struct StudioEditor: View {
    let source: Data
    let mode, appearance: String
    let rotation: BuddyRotation?
    let initialRole: String?
    let valid: () -> Bool
    let close: () -> Void
    let saved: (String) -> Void
    let openCard: () -> Void
    @State private var stamp: BuddyRotation.Stamp?
    @State private var prompt: R3Prompt?
    @StateObject private var painter = CardRasterizer()
    @State private var selection = StudioSettings()
    @State private var model: Drawing?
    @State private var image: NSImage?
    @State private var output: Data?
    @State private var request = UUID()
    @State private var active = false
    @State private var busy = true
    @State private var notice = ""
    @State private var search = ""
    @State private var filter = ""
    @State private var zoom = false
    @State private var album = false
    @State private var variant = "plain"
    @State private var page = 0
    @State private var thumbnails = [String:NSImage]()
    @AppStorage(WorryCrusher.linkKey) private var gameLink = true
    @AppStorage(WorryCrusher.inviteKey) private var gameInvite = false
    private var controller: AppController? { NSApp.delegate as? AppController }
    private var weekly: Bool { mode == "localWeek" }
    private var closet: Bool { mode == "closet" }
    private var t: (String,String)->String { { L10n.t($0,$1) } }

    private func update(_ transform: (inout StudioSettings)->Void) {
        transform(&selection)
        busy = true
        output = nil
        notice = ""
        request = UUID()
    }

    private func render(_ token: UUID) async {
        do {
            var config = selection
            if closet, config.gear == nil, let initialRole, BuddyRoster.all.contains(initialRole) {
                config.gear = rotation?.plan.look(initialRole)
            }
            config.dark = appearance.hasSuffix("/dark")
            if config.palette == nil { config.palette = String(appearance.prefix(while: { $0 != "/" })) }
            let result = try await painter.raster(source,config)
            guard active, token == request, !Task.isCancelled else { return }
            model = result
            output = pngData(result.png)
            image = output.flatMap(NSImage.init(data:))
            if image == nil { output = nil }
            if result.id == "buddy", image != nil { MedalActions.mark(42,day:RankDay.key()) }
        } catch {
            guard active, token == request, !Task.isCancelled else { return }
            output = nil
            model = nil
            image = nil
            notice = t("图片生成失败，请重试","Image unavailable. Try again.")
        }
        busy = false
    }

    var body: some View {
        VStack(spacing:0) {
            header.padding(12)
            Divider()
            if let model {
                HStack(spacing:0) {
                    ScrollView {
                        VStack(spacing:14) {
                            if let image, !busy {
                                Button { zoom.toggle() } label: {
                                    Image(nsImage:image).resizable().scaledToFit()
                                        .frame(maxWidth:closet ? 230 : .infinity, maxHeight:zoom ? nil : 360)
                                        .accessibilityLabel(model.alt)
                                }.buttonStyle(.plain).help(t("缩放预览","Zoom preview"))
                            } else if !model.off.isEmpty {
                                Text(model.off).foregroundStyle(.secondary)
                                if model.id == "buddy" {
                                    Button(t("打开衣橱","Wardrobe")) { controller?.openCompanions() }
                                }
                            }
                            if let look = model.outfit {
                                outfitSummary(look)
                                albumGrid(look)
                            }
                        }.frame(maxWidth:.infinity).padding()
                    }.background(Color.secondary.opacity(0.05))
                    Divider()
                    ScrollView {
                        VStack(alignment:.leading,spacing:13) {
                            if let look = model.outfit { wardrobe(look) }
                            else { cardOptions(model) }
                        }.padding().frame(maxWidth:.infinity,alignment:.leading)
                    }.frame(minWidth:220,idealWidth:280,maxWidth:320)
                }
            } else if busy { ProgressView().frame(maxWidth:.infinity,maxHeight:.infinity) }
            else { Button(t("重试","Retry")) { update { _ in } }.frame(maxHeight:.infinity) }
            Divider()
            controls.padding(12)
        }
        .onAppear { active = true; stamp = rotation?.stamp }
        .sheet(item:$prompt) { value in
            if let controller { R3Confirmation(prompt:value,controller:controller) }
        }
        .task(id:request) { await render(request) }
        .onChange(of:appearance) { _ in update { $0.palette = nil } }
        .onDisappear {
            active = false
            prompt = nil
            stamp = nil
            search = ""
            thumbnails = [:]
            request = UUID()
            image = nil
            output = nil
            model = nil
            painter.clear()
        }
    }
    private var header: some View {
        HStack {
            if closet { Label(t("伙伴衣橱","Wardrobe"),systemImage:"tshirt").font(.headline) }
            else if weekly { Label(t("本机周报","Weekly report"),systemImage:"calendar").font(.headline) }
            else if let model {
                Picker(t("模板","Template"),selection: Binding(get:{model.id ?? "classic"},set:{ v in
                    update { $0 = StudioSettings(id:v,palette:$0.palette) }
                })) {
                    ForEach(model.templates) { Text($0.label).tag($0.id) }
                }.fixedSize()
                Picker(t("配色","Palette"),selection: Binding(get:{selection.palette ?? String(appearance.prefix(while:{$0 != "/"}))},
                    set:{ v in update { $0.palette = v } })) {
                    ForEach(AppTheme.allCases) { color in Text(color.displayName).tag(String(describing:color)) }
                }.fixedSize()
            }
            Spacer()
            if !closet {
                Button { controller?.emergencyHide() } label: { Label(t("紧急隐藏","Hide now"),systemImage:"eye.slash") }
            }
            if weekly { Button(t("关闭","Close"),action:close).keyboardShortcut(.cancelAction) }
        }
    }
    private var controls: some View {
        HStack {
            Text(notice.isEmpty ? (closet ? "" : t("只在本机生成，不会自动发送","Local only. Nothing is sent.")) : notice)
                .font(.callout).foregroundStyle(.secondary)
            Spacer()
            Button(t("恢复默认","Reset")) { update { $0 = StudioSettings(id:$0.id,palette:$0.palette) } }
            if closet {
                Button(t("伙伴名片","Companion card"),action:openCard)
                Button(t("设为固定伙伴…","Set fixed…")) { askToSave(fixed:true) }.disabled(output == nil)
                Button(t("保存这位的穿搭","Save this look")) { askToSave(fixed:false) }
                    .buttonStyle(.borderedProminent).disabled(output == nil)
            } else {
                Button(t("保存 PNG…","Save PNG…"),action:saveImage)
                    .keyboardShortcut("s",modifiers:.command).disabled(output == nil)
                Button(t("复制图片","Copy image")) {
                    guard active, let output, valid() else { close(); return }
                    notice = CardImage.copy(output)
                }.buttonStyle(.borderedProminent).disabled(output == nil)
            }
        }
    }

    @ViewBuilder private func cardOptions(_ m: Drawing) -> some View {
        Text(t("选择分享内容","Choose content")).font(.headline)
        ForEach(m.fields) { f in
            Toggle(f.label,isOn:Binding(get:{f.checked == true},set:{ enabled in
                update { s in
                    s.on = m.fields.filter { field in
                        field.id == f.id ? enabled : field.checked == true && field.parent != f.id
                    }.map(\.id)
                    if f.id == "pins" { s.marks = nil }
                    if f.id == "top" { s.key = 0 }
                }
            })).disabled(f.disabled == true || busy)
        }
        if m.ties.count > 1 {
            Picker(t("并列第一","Top key"),selection:Binding(get:{selection.key ?? 0}, set:{ n in update { $0.key = n } })) {
                ForEach(m.ties.indices,id:\.self) { i in Text(m.ties[i]).tag(i) }
            }
        }
        if m.id == "badge" {
            Picker(t("背景","Background"),selection:Binding(get:{selection.style ?? "night"}, set:{ x in update { $0.style = x } })) {
                Text(t("深色","Dark")).tag("night")
                Text(t("浅色","Light")).tag("paper")
                Text(t("主题色","Theme")).tag("theme")
            }
        }
        ForEach(m.medals) { medal in
            if let id = Int(medal.id) {
                let on = m.marks.contains(id)
                Toggle(medal.label,isOn:Binding(get:{on},set:{ checked in
                    update { s in s.marks = m.limit == 1 ? [id] : checked ? m.marks + [id] : m.marks.filter { $0 != id } }
                })).disabled(busy || (!on && m.limit > 1 && m.marks.count >= m.limit))
            }
        }
    }
    private func outfitSummary(_ look: Drawing.Look) -> some View {
        VStack(spacing:10) {
            Text((model?.alt ?? "") + " · " + look.count.formatted()).font(.headline)
            Text(look.detail).font(.callout).foregroundStyle(.secondary)
            HStack {
                Button(t("专属造型","Signature")) { update { $0.gear = look.signature } }
                Button(t("卸下配饰","Remove accessories")) {
                    var gear = look.gear
                    gear.hat = "none"; gear.eyes = "none"; gear.neck = "none"
                    update { $0.gear = gear }
                }
            }
        }
    }
    private func gearSelection(_ key: String, look: Drawing.Look) -> Binding<String> {
        Binding(get:{ look.gear[key] },set:{ value in
            var gear = key == "id" ? (rotation?.plan.look(value) ?? .plain(value)) : look.gear
            gear[key] = value
            update { $0.gear = gear }
        })
    }
    private func matches(_ look: Drawing.Look) -> [Drawing.Option] {
        look.roles.filter {
            (filter.isEmpty || $0.group == filter) && (search.isEmpty || ($0.label + $0.id + ($0.search ?? "")).localizedCaseInsensitiveContains(search))
        }
    }
    @ViewBuilder private func albumGrid(_ look: Drawing.Look) -> some View {
        let options = matches(look)
        let visible = album ? options : Array(options.dropFirst(8 * page).prefix(8))
        let ids = visible.map(\.id)
        Divider()
        Picker(t("造型","Look"),selection:$variant) {
            Text(t("原貌","Original")).tag("plain")
            Text(t("招牌装扮","Signature")).tag("styled")
            Text(t("剪影","Silhouette")).tag("outline")
        }.pickerStyle(.segmented)
        HStack {
            Button(album ? t("分页","Pages") : t("全部伙伴","Album")) { album.toggle() }
            Spacer()
            if !album {
                Button { page -= 1 } label: { Image(systemName:"chevron.left") }
                    .accessibilityLabel(t("上一页","Previous")).disabled(page == 0)
                Text("\(page+1) / \(max(1,(options.count+7)/8))").monospacedDigit()
                Button { page += 1 } label: { Image(systemName:"chevron.right") }
                    .accessibilityLabel(t("下一页","Next")).disabled((page+1)*8 >= options.count)
            }
        }
        LazyVGrid(columns:[GridItem(.adaptive(minimum:68))],spacing:12) {
            ForEach(visible) { role in
                Button { gearSelection("id",look:look).wrappedValue = role.id } label: {
                    VStack {
                        if let thumb = thumbnails[role.id] {
                            Image(nsImage:thumb).resizable().scaledToFit().frame(width:54,height:54)
                        } else { Color.clear.frame(width:54,height:54) }
                        Text(role.id).font(.caption).lineLimit(1)
                    }.padding(5).frame(maxWidth:.infinity)
                        .background(role.id == look.gear.id ? Color.accentColor.opacity(0.18) : Color.clear,
                                    in:RoundedRectangle(cornerRadius:9))
                }.buttonStyle(.plain).accessibilityLabel(role.label).help(role.label)
            }
        }
        .task(id:ids + [variant]) {
            thumbnails.removeAll()
            for i in stride(from:0,to:ids.count,by:8) {
                guard !Task.isCancelled, let images = try? await painter.thumbnails(Array(ids.dropFirst(i).prefix(8)),variant),
                      !Task.isCancelled else { return }
                thumbnails.merge(images) { _, new in new }
            }
        }
        .onChange(of:search) { _ in page = 0 }
        .onChange(of:filter) { _ in page = 0 }
    }
    @ViewBuilder private func wardrobe(_ look: Drawing.Look) -> some View {
        let roles = matches(look)
        let recent = look.roles.filter { ($0.score ?? 0) > 0 }.sorted { ($0.score ?? 0) > ($1.score ?? 0) }
        TextField(t("搜索键帽或伙伴","Search companions"),text:$search).textFieldStyle(.roundedBorder)
        Picker(t("分组","Group"),selection:$filter) {
            Text(t("全部","All") + " · \(look.roles.count)").tag("")
            ForEach(Set(look.roles.compactMap(\.group)).sorted(),id:\.self) { key in Text(key).tag(key) }
        }
        if !recent.isEmpty {
            HStack {
                Text(t("常用","Recent")).font(.caption)
                ForEach(recent.prefix(3)) { r in
                    Button(r.id) { gearSelection("id",look:look).wrappedValue = r.id }
                }
            }
        }
        if roles.isEmpty { Text(t("没有匹配的伙伴","No matches")).foregroundStyle(.secondary) }
        else {
            Picker(t("伙伴","Companion"),selection:gearSelection("id",look:look)) {
                if !roles.contains(where: { $0.id == look.gear.id }) {
                    Text(t("选择伙伴","Choose a companion")).tag(look.gear.id)
                }
                ForEach(roles) { r in Text(r.label).tag(r.id) }
            }
        }
        ForEach(look.options) { o in
            Picker(o.label,selection:gearSelection(o.id,look:look)) {
                ForEach(o.items ?? []) { item in Text(item.label).tag(item.id).disabled(item.disabled == true) }
            }
        }
        Divider()
        Button { controller?.openGame() } label: { Label(t("烦恼粉碎机","Worry Crusher"),systemImage:"gamecontroller") }
        Toggle(t("游戏联动","Game integration"),isOn:$gameLink)
        Toggle(t("摸头邀玩","Invite to play"),isOn:$gameInvite)
    }
    private func askToSave(fixed: Bool) {
        guard let rotation, let look = model?.outfit, let stamp, stamp == rotation.stamp,
              active, valid(), rotation.editable else {
            notice = PrivacyFailure.outdated.localizedDescription
            return
        }
        let updatesFixed = rotation.plan.fixed == look.gear.id
        if !fixed && !updatesFixed { saveLook(fixed:false); return }
        let token = request
        var message = BuddyRoster.label(look.gear.id) + "\n"
        message += fixed ?
            t("保存这套穿搭并切换至固定模式，同时更新原分享模板。","Save this look, switch to fixed mode and update the existing sharing template.") :
            t("更新原固定搭配及分享模板，轮班与今天固定保持不变。","Update your fixed look and sharing template. Your schedule and today’s pin stay unchanged.")
        if fixed && (rotation.plan.mode != .fixed || !updatesFixed) && rotation.plan.pin != nil {
            message += t("保存后将取消今天固定。"," Saving cancels today’s pin.")
        }
        prompt = R3Prompt(title:fixed ? t("设为固定伙伴","Set fixed companion") : t("更新固定搭配","Update fixed look"),
                          detail:message) {
            guard token == request else { return }
            saveLook(fixed:fixed)
        }
    }

    private func saveLook(fixed: Bool) {
        guard active,valid(),let rotation,let stamp,let png = output,let look = model?.outfit,
              let joy = pngData(look.joy),let encoded = try? JSONEncoder().encode(look.gear),
              let gear = try? JSONSerialization.jsonObject(with:encoded) as? [String:Any],
              encoded.count < 1024, look.hello.count == 2, png.count < 1_000_000, joy.count < 1_000_000 else {
            notice = t("无法保存，请重试","Unable to save. Try again.")
            return
        }
        do {
            try rotation.saveLook(look,png:png,joy:joy,setFixed:fixed,from:stamp)
            MedalActions.outfit(gear,day:RankDay.key())
            saved(look.gear.id)
        } catch { notice = error.localizedDescription }
    }
    private func saveImage() {
        guard active,output != nil,valid(),let parent = NSApp.keyWindow,parent.attachedSheet == nil else { return }
        let id = request
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.png]
        panel.nameFieldStringValue = "KeyMouseRank.png"
        panel.beginSheetModal(for:parent) { [weak parent] response in
            guard response == .OK, parent?.isVisible == true, let url = panel.url, active,
                  id == request, let output, valid() else { return }
            notice = CardImage.save(output,to:url)
        }
    }
}
