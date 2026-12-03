import Carbon.HIToolbox
import CoreGraphics
import Foundation

struct Shortcut: Identifiable {
    let id: String
    let keys: String
    let title: String
    let keyParts: Set<String>
}

enum ShortcutCatalog {
    private struct Chord: Hashable {
        let key: Int
        let flags: UInt64

        var id: String { "\(flags):\(key)" }
    }

    private struct Definition {
        let chord: Chord
        let shortcut: Shortcut
    }

    private static let command = CGEventFlags.maskCommand
    private static let option = CGEventFlags.maskAlternate
    private static let control = CGEventFlags.maskControl
    private static let shift = CGEventFlags.maskShift
    private static let fn = CGEventFlags.maskSecondaryFn
    private static let standardModifiers: CGEventFlags = [control, option, shift, command]

    static var count: Int { definitions.count }

    static func match(keyCode: Int, flags: CGEventFlags, fnHeld: Bool) -> Shortcut? {
        var modifiers = flags.intersection(standardModifiers)
        // The function bit can also accompany arrow and function-key events.
        // For those events require the Fn key itself to have gone down.
        let reportsFn = flags.contains(fn) && (fnHeld || !functionKeyCodes.contains(keyCode))
        if reportsFn { modifiers.insert(fn) }
        guard !modifiers.isEmpty else { return nil }
        let key = reportsFn ? fnNavigationAliases[keyCode, default: keyCode] : keyCode
        return byChord[Chord(key: key, flags: modifiers.rawValue)]
    }

    static func lookup(_ id: Shortcut.ID) -> Shortcut? { byID[id] }

    static var copyID: Shortcut.ID { id(kVK_ANSI_C, command) }
    static var pasteID: Shortcut.ID { id(kVK_ANSI_V, command) }
    static var undoID: Shortcut.ID { id(kVK_ANSI_Z, command) }
    static var redoID: Shortcut.ID { id(kVK_ANSI_Z, [shift, command]) }
    static var saveID: Shortcut.ID { id(kVK_ANSI_S, command) }
    static var findID: Shortcut.ID { id(kVK_ANSI_F, command) }

    static func id(_ key: Int, _ modifiers: CGEventFlags) -> String {
        Chord(key: key, flags: modifiers.rawValue).id
    }

    private static let fnNavigationAliases = [
        kVK_Home: kVK_LeftArrow,
        kVK_End: kVK_RightArrow,
        kVK_PageUp: kVK_UpArrow,
        kVK_PageDown: kVK_DownArrow,
        kVK_ForwardDelete: kVK_Delete
    ]

    private static let functionKeyCodes: Set<Int> = [
        kVK_LeftArrow, kVK_RightArrow, kVK_DownArrow, kVK_UpArrow,
        kVK_Home, kVK_End, kVK_PageUp, kVK_PageDown, kVK_ForwardDelete,
        kVK_F1, kVK_F2, kVK_F3, kVK_F4, kVK_F5, kVK_F6, kVK_F7, kVK_F8, kVK_F9,
        kVK_F10, kVK_F11, kVK_F12, kVK_F13, kVK_F14, kVK_F15, kVK_F16, kVK_F17,
        kVK_F18, kVK_F19, kVK_F20
    ]

    private static let symbols: [Int: String] = [
        kVK_Space: "空格", kVK_Delete: "⌫", kVK_Escape: "⎋", kVK_Tab: "Tab",
        kVK_LeftArrow: "←", kVK_RightArrow: "→", kVK_UpArrow: "↑", kVK_DownArrow: "↓",
        kVK_ANSI_Grave: "`", kVK_ANSI_Backslash: "\\"
    ]

    private static func entry(_ key: Int, _ title: String, _ modifiers: CGEventFlags = command) -> Definition {
        let chord = Chord(key: key, flags: modifiers.rawValue)
        let modifierNames: [(CGEventFlags, String, String)] = [
            (fn, "Fn ", "Fn"), (control, "⌃", "⌃ Control"), (option, "⌥", "⌥ Option"),
            (shift, "⇧", "⇧ Shift"), (command, "⌘", "⌘ Command")
        ]
        let active = modifierNames.filter { modifiers.contains($0.0) }
        let prefix = active.map(\.1).joined()
        var parts = Set(active.map(\.2))
        if let primaryName = KeyboardKey.names[Int64(key)] {
            parts.insert(primaryName)
        }
        let keyName = symbols[key] ?? KeyboardKey.names[Int64(key)] ?? "键位 \(key)"
        return Definition(chord: chord, shortcut: Shortcut(id: chord.id, keys: prefix + keyName, title: title, keyParts: parts))
    }

    // References: https://support.apple.com/zh-cn/102650 and Apple's linked window-tiling guide.
    private static let common = [
        entry(kVK_ANSI_X, "剪切"),
        entry(kVK_ANSI_C, "复制"),
        entry(kVK_ANSI_V, "粘贴"),
        entry(kVK_ANSI_Z, "撤销"),
        entry(kVK_ANSI_Z, "重做", [shift, command]),
        entry(kVK_ANSI_A, "全选"),
        entry(kVK_ANSI_F, "查找"),
        entry(kVK_ANSI_G, "查找下一项"),
        entry(kVK_ANSI_G, "查找上一项／前往文件夹", [shift, command]),
        entry(kVK_ANSI_H, "隐藏当前 App"),
        entry(kVK_ANSI_H, "隐藏其他 App", [option, command]),
        entry(kVK_ANSI_M, "最小化窗口"),
        entry(kVK_ANSI_M, "最小化所有窗口", [option, command]),
        entry(kVK_ANSI_O, "打开项目或文稿"),
        entry(kVK_ANSI_P, "打印"),
        entry(kVK_ANSI_Q, "退出 App"),
        entry(kVK_ANSI_S, "保存"),
        entry(kVK_ANSI_T, "新建标签页／字体"),
        entry(kVK_ANSI_W, "关闭窗口或标签页"),
        entry(kVK_ANSI_W, "关闭所有窗口", [option, command]),
        entry(kVK_Escape, "强制退出面板", [option, command]),
        entry(kVK_Space, "聚焦搜索／切换输入源"),
        entry(kVK_Space, "访达搜索", [option, command]),
        entry(kVK_Space, "表情与符号", [control, command]),
        entry(kVK_ANSI_E, "表情与符号", fn),
        entry(kVK_ANSI_F, "切换全屏", [control, command]),
        entry(kVK_Tab, "切换 App"),
        entry(kVK_ANSI_Grave, "切换 App 内窗口"),
        entry(kVK_ANSI_3, "全屏截图", [shift, command]),
        entry(kVK_ANSI_4, "区域截图", [shift, command]),
        entry(kVK_ANSI_5, "截图与录屏面板", [shift, command]),
        entry(kVK_ANSI_Comma, "打开当前 App 设置"),
        entry(kVK_ANSI_Q, "快速备忘录", fn),
        entry(kVK_ANSI_Q, "锁屏", [control, command]),
        entry(kVK_ANSI_Q, "注销", [shift, command]),
        entry(kVK_ANSI_Q, "直接注销", [option, shift, command])
    ]

    private static let finderAndSystem = [
        entry(kVK_ANSI_D, "复制文件／前往桌面"),
        entry(kVK_ANSI_E, "弹出磁盘"),
        entry(kVK_ANSI_I, "项目简介／斜体"),
        entry(kVK_ANSI_R, "显示原件／刷新"),
        entry(kVK_ANSI_C, "打开计算机位置", [shift, command]),
        entry(kVK_ANSI_D, "打开桌面文件夹", [shift, command]),
        entry(kVK_ANSI_F, "打开最近使用", [shift, command]),
        entry(kVK_ANSI_H, "打开个人文件夹", [shift, command]),
        entry(kVK_ANSI_I, "打开 iCloud 云盘", [shift, command]),
        entry(kVK_ANSI_K, "打开网络位置", [shift, command]),
        entry(kVK_ANSI_L, "打开下载文件夹", [option, command]),
        entry(kVK_ANSI_N, "新建文件夹", [shift, command]),
        entry(kVK_ANSI_N, "将所选项目归入文件夹", [control, command]),
        entry(kVK_ANSI_O, "打开文稿文件夹", [shift, command]),
        entry(kVK_ANSI_P, "访达预览／页面设置", [shift, command]),
        entry(kVK_ANSI_R, "打开隔空投送", [shift, command]),
        entry(kVK_ANSI_T, "切换访达标签栏", [shift, command]),
        entry(kVK_ANSI_T, "添加项目到程序坞", [control, shift, command]),
        entry(kVK_ANSI_U, "打开实用工具", [shift, command]),
        entry(kVK_ANSI_D, "切换程序坞显示", [option, command]),
        entry(kVK_ANSI_T, "添加到访达边栏", [control, command]),
        entry(kVK_ANSI_P, "切换访达路径栏", [option, command]),
        entry(kVK_ANSI_S, "切换访达边栏", [option, command]),
        entry(kVK_ANSI_Slash, "切换访达状态栏"),
        entry(kVK_ANSI_J, "显示访达视图设置"),
        entry(kVK_ANSI_K, "连接服务器／插入链接"),
        entry(kVK_ANSI_A, "为所选项目创建替身", [control, command]),
        entry(kVK_ANSI_N, "新建窗口或文稿"),
        entry(kVK_ANSI_N, "新建智能文件夹", [option, command]),
        entry(kVK_ANSI_T, "切换工具栏", [option, command]),
        entry(kVK_ANSI_V, "移动项目／粘贴样式", [option, command]),
        entry(kVK_ANSI_Y, "快速查看"),
        entry(kVK_ANSI_Y, "快速查看幻灯片", [option, command]),
        entry(kVK_ANSI_1, "访达图标视图"),
        entry(kVK_ANSI_2, "访达列表视图"),
        entry(kVK_ANSI_3, "访达分栏视图"),
        entry(kVK_ANSI_4, "访达画廊视图"),
        entry(kVK_ANSI_LeftBracket, "上一个文件夹"),
        entry(kVK_ANSI_RightBracket, "下一个文件夹"),
        entry(kVK_UpArrow, "上一级文件夹／文首"),
        entry(kVK_UpArrow, "在新窗口打开上一级", [control, command]),
        entry(kVK_DownArrow, "打开项目／文末"),
        entry(kVK_Delete, "移到废纸篓"),
        entry(kVK_Delete, "清倒废纸篓", [shift, command]),
        entry(kVK_Delete, "直接清倒废纸篓", [option, shift, command]),
        entry(kVK_ANSI_H, "显示桌面", fn),
        entry(kVK_F11, "显示桌面", fn),
        entry(kVK_UpArrow, "调度中心", control),
        entry(kVK_DownArrow, "显示当前 App 的所有窗口", control),
        entry(kVK_ANSI_A, "切换程序坞显示", fn),
        entry(kVK_ANSI_C, "控制中心", fn),
        entry(kVK_ANSI_D, "听写", fn),
        entry(kVK_ANSI_N, "通知中心", fn),
        entry(kVK_ANSI_A, "打开应用列表", [fn, shift]),
        entry(kVK_ANSI_6, "让 Siri 查看选区", [shift, command]),
        entry(kVK_Space, "让 Siri 查看当前窗口", [shift, command]),
        entry(kVK_Space, "上一个输入源", control),
        entry(kVK_Space, "下一个输入源", [control, option])
    ]

    private static let textEditing = [
        entry(kVK_ANSI_B, "粗体"),
        entry(kVK_ANSI_U, "下划线"),
        entry(kVK_ANSI_D, "查询选中文字", [control, command]),
        entry(kVK_ANSI_Semicolon, "拼写与语法", [shift, command]),
        entry(kVK_ANSI_Semicolon, "查找拼写错误"),
        entry(kVK_Delete, "删除前一个词", option),
        entry(kVK_ANSI_H, "向后删一字", control),
        entry(kVK_ANSI_D, "向前删一字", control),
        entry(kVK_Delete, "向前删除", fn),
        entry(kVK_ANSI_K, "剪切到行尾", control),
        entry(kVK_ANSI_Y, "粘贴行内剪切内容", control),
        entry(kVK_UpArrow, "向上翻页", fn),
        entry(kVK_DownArrow, "向下翻页", fn),
        entry(kVK_LeftArrow, "滚动到文首", fn),
        entry(kVK_RightArrow, "滚动到文末", fn),
        entry(kVK_LeftArrow, "移到行首"),
        entry(kVK_RightArrow, "移到行尾"),
        entry(kVK_LeftArrow, "移到前一个词", option),
        entry(kVK_RightArrow, "移到后一个词", option),
        entry(kVK_UpArrow, "选中至文首", [shift, command]),
        entry(kVK_DownArrow, "选中至文末", [shift, command]),
        entry(kVK_LeftArrow, "选中至行首", [shift, command]),
        entry(kVK_RightArrow, "选中至行尾", [shift, command]),
        entry(kVK_UpArrow, "向上扩选", shift),
        entry(kVK_DownArrow, "向下扩选", shift),
        entry(kVK_LeftArrow, "向左扩选", shift),
        entry(kVK_RightArrow, "向右扩选", shift),
        entry(kVK_UpArrow, "向上扩选至段落边界", [option, shift]),
        entry(kVK_DownArrow, "向下扩选至段落边界", [option, shift]),
        entry(kVK_LeftArrow, "向左按词扩选", [option, shift]),
        entry(kVK_RightArrow, "向右按词扩选", [option, shift]),
        entry(kVK_ANSI_A, "移到行首或段首", control),
        entry(kVK_ANSI_E, "移到行尾或段尾", control),
        entry(kVK_ANSI_F, "向前移一字", control),
        entry(kVK_ANSI_B, "向后移一字", control),
        entry(kVK_ANSI_L, "让光标或选区居中", control),
        entry(kVK_ANSI_P, "上移一行", control),
        entry(kVK_ANSI_N, "下移一行", control),
        entry(kVK_ANSI_O, "在光标后插入新行", control),
        entry(kVK_ANSI_T, "交换光标两侧字符", control),
        entry(kVK_ANSI_LeftBracket, "左对齐", [shift, command]),
        entry(kVK_ANSI_RightBracket, "右对齐", [shift, command]),
        entry(kVK_ANSI_Backslash, "居中对齐", [shift, command]),
        entry(kVK_ANSI_F, "跳到搜索框", [option, command]),
        entry(kVK_ANSI_C, "复制样式", [option, command]),
        entry(kVK_ANSI_V, "粘贴并匹配样式", [option, shift, command]),
        entry(kVK_ANSI_I, "切换检查器", [option, command]),
        entry(kVK_ANSI_S, "另存为／复制文稿", [shift, command]),
        entry(kVK_ANSI_Minus, "缩小", [shift, command]),
        entry(kVK_ANSI_Equal, "放大", [shift, command]),
        entry(kVK_ANSI_Equal, "放大"),
        entry(kVK_ANSI_Slash, "打开帮助菜单", [shift, command])
    ]

    private static let accessibility = [
        entry(kVK_ANSI_8, "反转颜色", [control, option, command]),
        entry(kVK_ANSI_Comma, "降低对比度", [control, option, command]),
        entry(kVK_ANSI_Period, "提高对比度", [control, option, command]),
        entry(kVK_F2, "聚焦菜单栏", control),
        entry(kVK_F2, "聚焦菜单栏", [fn, control]),
        entry(kVK_F3, "聚焦程序坞", control),
        entry(kVK_F3, "聚焦程序坞", [fn, control]),
        entry(kVK_F4, "聚焦活动或下一个窗口", control),
        entry(kVK_F4, "聚焦活动或下一个窗口", [fn, control]),
        entry(kVK_F5, "聚焦窗口工具栏", control),
        entry(kVK_F5, "聚焦窗口工具栏", [fn, control]),
        entry(kVK_F6, "聚焦浮动窗口", control),
        entry(kVK_F6, "聚焦上一个面板", [control, shift]),
        entry(kVK_F7, "切换 Tab 焦点范围", control),
        entry(kVK_F7, "切换 Tab 焦点范围", [fn, control]),
        entry(kVK_F8, "聚焦状态菜单", control),
        entry(kVK_F8, "聚焦状态菜单", [fn, control]),
        entry(kVK_ANSI_Grave, "切换到 App 内上一个窗口", [shift, command]),
        entry(kVK_ANSI_Grave, "聚焦窗口抽屉", [option, command]),
        entry(kVK_Tab, "聚焦上一个控件", shift),
        entry(kVK_Tab, "移出当前文本框", control),
        entry(kVK_Tab, "聚焦上一个控件分组", [control, shift]),
        entry(kVK_LeftArrow, "聚焦左侧控件", control),
        entry(kVK_RightArrow, "聚焦右侧控件", control),
        entry(kVK_F5, "辅助功能快捷键面板", [option, command])
    ]

    // https://support.apple.com/guide/mac-help/mchl9674d0b0/mac
    private static let windowTiling = [
        entry(kVK_ANSI_F, "窗口填满桌面", [fn, control]),
        entry(kVK_ANSI_C, "窗口居中", [fn, control]),
        entry(kVK_LeftArrow, "窗口贴左", [fn, control]),
        entry(kVK_RightArrow, "窗口贴右", [fn, control]),
        entry(kVK_UpArrow, "窗口贴上", [fn, control]),
        entry(kVK_DownArrow, "窗口贴下", [fn, control]),
        entry(kVK_ANSI_R, "还原窗口位置与大小", [fn, control]),
        entry(kVK_LeftArrow, "左右排列两个窗口", [fn, control, shift]),
        entry(kVK_RightArrow, "右左排列两个窗口", [fn, control, shift]),
        entry(kVK_UpArrow, "上下排列两个窗口", [fn, control, shift]),
        entry(kVK_DownArrow, "下上排列两个窗口", [fn, control, shift]),
        entry(kVK_LeftArrow, "左半屏与右侧两角", [fn, control, option, shift]),
        entry(kVK_RightArrow, "右半屏与左侧两角", [fn, control, option, shift]),
        entry(kVK_UpArrow, "上半屏与下方两角", [fn, control, option, shift]),
        entry(kVK_DownArrow, "下半屏与上方两角", [fn, control, option, shift])
    ]

    struct Category: Identifiable {
        let id: String
        let title: String
        let shortcuts: [Shortcut]
    }

    static var categorized: [Category] {
        [
            Category(id: "common", title: "通用高频", shortcuts: common.map(\.shortcut)),
            Category(id: "finder", title: "访达与系统", shortcuts: finderAndSystem.map(\.shortcut)),
            Category(id: "editing", title: "文本编辑", shortcuts: textEditing.map(\.shortcut)),
            Category(id: "tiling", title: "窗口平铺", shortcuts: windowTiling.map(\.shortcut)),
            Category(id: "a11y", title: "辅助功能", shortcuts: accessibility.map(\.shortcut))
        ]
    }

    static var recommendedIDs: [Shortcut.ID] {
        [
            id(kVK_Delete, option),                   // ⌥⌫ 删除前一个词
            id(kVK_Tab, command),                     // ⌘Tab 切换 App
            id(kVK_ANSI_W, command),                  // ⌘W 关闭窗口或标签页
            id(kVK_ANSI_Grave, command),              // ⌘` 切换 App 内窗口
            id(kVK_ANSI_4, [shift, command]),         // ⇧⌘4 区域截图
            id(kVK_ANSI_F, [fn, control]),            // Fn⌃F 窗口填满桌面
            id(kVK_LeftArrow, [fn, control]),         // Fn⌃← 窗口贴左
            id(kVK_RightArrow, [fn, control]),        // Fn⌃→ 窗口贴右
            id(kVK_ANSI_V, [option, shift, command]), // ⌥⇧⌘V 粘贴并匹配样式
            id(kVK_ANSI_L, [option, command]),        // ⌥⌘L 打开下载文件夹
            id(kVK_ANSI_Q, [control, command]),       // ⌃⌘Q 锁屏
            id(kVK_LeftArrow, option)                 // ⌥← 移到前一个词
        ]
    }

    static var allShortcuts: [Shortcut] { definitions.map(\.shortcut) }

    private static let definitions = common + finderAndSystem + textEditing + accessibility + windowTiling
    private static let byChord = Dictionary(uniqueKeysWithValues: definitions.map { ($0.chord, $0.shortcut) })
    private static let byID = Dictionary(uniqueKeysWithValues: definitions.map { ($0.shortcut.id, $0.shortcut) })
}

struct ShortcutUse: Identifiable {
    let shortcut: Shortcut
    let count: Int

    var id: Shortcut.ID { shortcut.id }
}

struct ShortcutReport {
    let uses: [ShortcutUse]

    init(_ counts: [Shortcut.ID: Int]) {
        uses = counts.compactMap { id, count in
            guard count > 0, let shortcut = ShortcutCatalog.lookup(id) else { return nil }
            return ShortcutUse(shortcut: shortcut, count: count)
        }.sorted {
            $0.count == $1.count ? $0.shortcut.keys < $1.shortcut.keys : $0.count > $1.count
        }
    }
}
