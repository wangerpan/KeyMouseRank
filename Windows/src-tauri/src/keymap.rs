use serde::Serialize;

pub const UNKNOWN_KEY: &str = "其他键";

pub fn is_non_primary_key(name: &str) -> bool {
    matches!(
        name,
        "⌃ Control" | "⇧ Shift" | "Alt" | "Win" | "Caps Lock" | UNKNOWN_KEY
    )
}

/// Maps Win32 Virtual-Key code + Raw Input E0 extended flag to unified KeyMouseRank key names,
/// matching macOS `KeyboardKey.names` so cross-platform keycap & matching-key challenges stay aligned.
pub fn vk_to_key_name(vk: u16, is_e0: bool) -> &'static str {
    match vk {
        // Letters A-Z (0x41 - 0x5A)
        0x41 => "A",
        0x42 => "B",
        0x43 => "C",
        0x44 => "D",
        0x45 => "E",
        0x46 => "F",
        0x47 => "G",
        0x48 => "H",
        0x49 => "I",
        0x4A => "J",
        0x4B => "K",
        0x4C => "L",
        0x4D => "M",
        0x4E => "N",
        0x4F => "O",
        0x50 => "P",
        0x51 => "Q",
        0x52 => "R",
        0x53 => "S",
        0x54 => "T",
        0x55 => "U",
        0x56 => "V",
        0x57 => "W",
        0x58 => "X",
        0x59 => "Y",
        0x5A => "Z",

        // Top-row digits 0-9 (0x30 - 0x39)
        0x30 => "0",
        0x31 => "1",
        0x32 => "2",
        0x33 => "3",
        0x34 => "4",
        0x35 => "5",
        0x36 => "6",
        0x37 => "7",
        0x38 => "8",
        0x39 => "9",

        // Numpad
        0x60 => "小键盘 0",
        0x61 => "小键盘 1",
        0x62 => "小键盘 2",
        0x63 => "小键盘 3",
        0x64 => "小键盘 4",
        0x65 => "小键盘 5",
        0x66 => "小键盘 6",
        0x67 => "小键盘 7",
        0x68 => "小键盘 8",
        0x69 => "小键盘 9",
        0x6A => "小键盘 *",
        0x6B => "小键盘 +",
        0x6D => "小键盘 -",
        0x6E => "小键盘 .",
        0x6F => "小键盘 /",
        0x0C => "Clear",

        // Return (E0 means numpad enter)
        0x0D => {
            if is_e0 {
                "小键盘回车"
            } else {
                "回车"
            }
        }

        // Control & editing
        0x08 => "退格",
        0x09 => "Tab",
        0x1B => "Esc",
        0x20 => "空格",
        0x2E => "向前删除",

        // Navigation
        0x21 => "Page Up",
        0x22 => "Page Down",
        0x23 => "End",
        0x24 => "Home",
        0x25 => "← 左",
        0x26 => "↑ 上",
        0x27 => "→ 右",
        0x28 => "↓ 下",

        // Function keys F1-F12
        0x70 => "F1",
        0x71 => "F2",
        0x72 => "F3",
        0x73 => "F4",
        0x74 => "F5",
        0x75 => "F6",
        0x76 => "F7",
        0x77 => "F8",
        0x78 => "F9",
        0x79 => "F10",
        0x7A => "F11",
        0x7B => "F12",

        // OEM punctuation (US ANSI standard layout)
        0xBA => ";",
        0xBB => "=",
        0xBC => ",",
        0xBD => "-",
        0xBE => ".",
        0xBF => "/",
        0xC0 => "反引号",
        0xDB => "[",
        0xDC => "反斜杠",
        0xDD => "]",
        0xDE => "'",

        // Modifiers
        0x10 | 0xA0 | 0xA1 => "⇧ Shift",
        0x11 | 0xA2 | 0xA3 => "⌃ Control",
        0x12 | 0xA4 | 0xA5 => "Alt",
        0x5B | 0x5C => "Win",
        0x14 => "Caps Lock",

        _ => UNKNOWN_KEY,
    }
}

pub fn is_modifier_vk(vk: u16) -> bool {
    matches!(
        vk,
        0x10 | 0xA0 | 0xA1 | 0x11 | 0xA2 | 0xA3 | 0x12 | 0xA4 | 0xA5 | 0x5B | 0x5C | 0x14
    )
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutDef {
    pub id: &'static str,
    pub keys: &'static str,
    pub title: &'static str,
    pub category: &'static str,
}

pub const COPY_SHORTCUT_ID: &str = "win:ctrl:C";
pub const PASTE_SHORTCUT_ID: &str = "win:ctrl:V";

pub const WINDOWS_SHORTCUTS: &[ShortcutDef] = &[
    // 通用编辑
    ShortcutDef { id: "win:ctrl:C", keys: "Ctrl+C", title: "复制", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:V", keys: "Ctrl+V", title: "粘贴", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl+shift:V", keys: "Ctrl+Shift+V", title: "无格式粘贴", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:X", keys: "Ctrl+X", title: "剪切", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:Z", keys: "Ctrl+Z", title: "撤销", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:Y", keys: "Ctrl+Y", title: "重做", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl+shift:Z", keys: "Ctrl+Shift+Z", title: "恢复 / 重做", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:A", keys: "Ctrl+A", title: "全选", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:S", keys: "Ctrl+S", title: "保存", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl+shift:S", keys: "Ctrl+Shift+S", title: "另存为 / 全部保存", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:F", keys: "Ctrl+F", title: "查找", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:H", keys: "Ctrl+H", title: "替换", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:G", keys: "Ctrl+G", title: "查找下一项 / 跳转行", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:O", keys: "Ctrl+O", title: "打开项目或文件", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:P", keys: "Ctrl+P", title: "打印 / 快速打开", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:B", keys: "Ctrl+B", title: "粗体 / 切换侧边栏", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:I", keys: "Ctrl+I", title: "斜体", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:U", keys: "Ctrl+U", title: "下划线", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:K", keys: "Ctrl+K", title: "插入链接 / 快捷命令前缀", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:Backspace", keys: "Ctrl+Backspace", title: "删除前一个词", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:Delete", keys: "Ctrl+Delete", title: "删除后一个词", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:Home", keys: "Ctrl+Home", title: "跳转到文首", category: "通用编辑" },
    ShortcutDef { id: "win:ctrl:End", keys: "Ctrl+End", title: "跳转到文末", category: "通用编辑" },
    ShortcutDef { id: "win:shift:Delete", keys: "Shift+Delete", title: "永久删除（跳过回收站）", category: "通用编辑" },

    // 窗口与标签
    ShortcutDef { id: "win:ctrl:N", keys: "Ctrl+N", title: "新建窗口或文档", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl+shift:N", keys: "Ctrl+Shift+N", title: "新建无痕窗口 / 文件夹", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:T", keys: "Ctrl+T", title: "新建标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:W", keys: "Ctrl+W", title: "关闭当前标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl+shift:T", keys: "Ctrl+Shift+T", title: "恢复关闭的标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:Tab", keys: "Ctrl+Tab", title: "切换到下一个标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl+shift:Tab", keys: "Ctrl+Shift+Tab", title: "切换到上一个标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:L", keys: "Ctrl+L", title: "聚焦浏览器地址栏", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:D", keys: "Ctrl+D", title: "添加书签 / 选中下一匹配项", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:R", keys: "Ctrl+R", title: "刷新当前页面", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:J", keys: "Ctrl+J", title: "下载记录 / 合并行", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:1", keys: "Ctrl+1", title: "切换到第 1 个标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:2", keys: "Ctrl+2", title: "切换到第 2 个标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:3", keys: "Ctrl+3", title: "切换到第 3 个标签页", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:Plus", keys: "Ctrl+=", title: "放大视图", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:Minus", keys: "Ctrl+-", title: "缩小视图", category: "窗口与标签" },
    ShortcutDef { id: "win:ctrl:0", keys: "Ctrl+0", title: "重置缩放比例", category: "窗口与标签" },
    ShortcutDef { id: "win:alt:Tab", keys: "Alt+Tab", title: "切换应用窗口", category: "窗口与标签" },
    ShortcutDef { id: "win:alt+shift:Tab", keys: "Alt+Shift+Tab", title: "反向切换应用窗口", category: "窗口与标签" },
    ShortcutDef { id: "win:alt:F4", keys: "Alt+F4", title: "关闭当前应用", category: "窗口与标签" },
    ShortcutDef { id: "win:alt:Space", keys: "Alt+Space", title: "窗口菜单 / 启动器", category: "窗口与标签" },
    ShortcutDef { id: "win:alt:Left", keys: "Alt+←", title: "后退 / 返回上一级", category: "窗口与标签" },
    ShortcutDef { id: "win:alt:Right", keys: "Alt+→", title: "前进 / 下一级", category: "窗口与标签" },
    ShortcutDef { id: "win:alt:Enter", keys: "Alt+Enter", title: "查看属性 / 切换全屏", category: "窗口与标签" },

    // 系统与效率
    ShortcutDef { id: "win:win:D", keys: "Win+D", title: "显示 / 隐藏桌面", category: "系统与效率" },
    ShortcutDef { id: "win:win:E", keys: "Win+E", title: "打开文件资源管理器", category: "系统与效率" },
    ShortcutDef { id: "win:win:L", keys: "Win+L", title: "锁定屏幕", category: "系统与效率" },
    ShortcutDef { id: "win:win:V", keys: "Win+V", title: "剪贴板历史", category: "系统与效率" },
    ShortcutDef { id: "win:win+shift:S", keys: "Win+Shift+S", title: "系统区域截图", category: "系统与效率" },
    ShortcutDef { id: "win:win:I", keys: "Win+I", title: "打开 Windows 设置", category: "系统与效率" },
    ShortcutDef { id: "win:win:R", keys: "Win+R", title: "打开运行对话框", category: "系统与效率" },
    ShortcutDef { id: "win:win:S", keys: "Win+S", title: "打开系统搜索", category: "系统与效率" },
    ShortcutDef { id: "win:win:X", keys: "Win+X", title: "打开快捷功能菜单", category: "系统与效率" },
    ShortcutDef { id: "win:win:A", keys: "Win+A", title: "打开快速设置面板", category: "系统与效率" },
    ShortcutDef { id: "win:win:N", keys: "Win+N", title: "通知中心与日历", category: "系统与效率" },
    ShortcutDef { id: "win:win:M", keys: "Win+M", title: "最小化所有窗口", category: "系统与效率" },
    ShortcutDef { id: "win:win:Tab", keys: "Win+Tab", title: "打开任务视图", category: "系统与效率" },
    ShortcutDef { id: "win:win:Period", keys: "Win+.", title: "表情与符号面板", category: "系统与效率" },
    ShortcutDef { id: "win:win:Left", keys: "Win+←", title: "窗口左半屏贴靠", category: "系统与效率" },
    ShortcutDef { id: "win:win:Right", keys: "Win+→", title: "窗口右半屏贴靠", category: "系统与效率" },
    ShortcutDef { id: "win:win:Up", keys: "Win+↑", title: "最大化当前窗口", category: "系统与效率" },
    ShortcutDef { id: "win:win:Down", keys: "Win+↓", title: "还原 / 最小化窗口", category: "系统与效率" },
    ShortcutDef { id: "win:win+ctrl:D", keys: "Win+Ctrl+D", title: "新建虚拟桌面", category: "系统与效率" },
    ShortcutDef { id: "win:win+ctrl:Left", keys: "Win+Ctrl+←", title: "切换左侧虚拟桌面", category: "系统与效率" },
    ShortcutDef { id: "win:win+ctrl:Right", keys: "Win+Ctrl+→", title: "切换右侧虚拟桌面", category: "系统与效率" },
    ShortcutDef { id: "win:win+ctrl:F4", keys: "Win+Ctrl+F4", title: "关闭当前虚拟桌面", category: "系统与效率" },
    ShortcutDef { id: "win:ctrl+shift:Esc", keys: "Ctrl+Shift+Esc", title: "打开任务管理器", category: "系统与效率" },
    ShortcutDef { id: "win:prtsc", keys: "PrtSc", title: "系统截图 / 截屏键", category: "系统与效率" },
    ShortcutDef { id: "win:alt:PrtSc", keys: "Alt+PrtSc", title: "截取当前活动窗口", category: "系统与效率" },

    // 开发与文档
    ShortcutDef { id: "win:ctrl:Slash", keys: "Ctrl+/", title: "切换行注释", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl+shift:P", keys: "Ctrl+Shift+P", title: "打开命令面板", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl+shift:F", keys: "Ctrl+Shift+F", title: "全局文本搜索", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl:Backtick", keys: "Ctrl+`", title: "切换集成终端", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl:Comma", keys: "Ctrl+,", title: "打开应用设置", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl:Left", keys: "Ctrl+←", title: "光标左移一词", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl:Right", keys: "Ctrl+→", title: "光标右移一词", category: "开发与文档" },
    ShortcutDef { id: "win:ctrl+shift:K", keys: "Ctrl+Shift+K", title: "删除当前行", category: "开发与文档" },
    ShortcutDef { id: "win:f2", keys: "F2", title: "重命名文件 / 符号", category: "开发与文档" },
    ShortcutDef { id: "win:f5", keys: "F5", title: "刷新 / 启动调试", category: "开发与文档" },
    ShortcutDef { id: "win:f11", keys: "F11", title: "切换全屏模式", category: "开发与文档" },
    ShortcutDef { id: "win:f12", keys: "F12", title: "开发者工具 / 转到定义", category: "开发与文档" },
];

pub fn match_shortcut(vk: u16, ctrl: bool, shift: bool, alt: bool, win_key: bool) -> Option<&'static ShortcutDef> {
    let id = match (ctrl, shift, alt, win_key, vk) {
        // 通用编辑
        (true, false, false, false, 0x43) => "win:ctrl:C",
        (true, false, false, false, 0x56) => "win:ctrl:V",
        (true, true, false, false, 0x56) => "win:ctrl+shift:V",
        (true, false, false, false, 0x58) => "win:ctrl:X",
        (true, false, false, false, 0x5A) => "win:ctrl:Z",
        (true, false, false, false, 0x59) => "win:ctrl:Y",
        (true, true, false, false, 0x5A) => "win:ctrl+shift:Z",
        (true, false, false, false, 0x41) => "win:ctrl:A",
        (true, false, false, false, 0x53) => "win:ctrl:S",
        (true, true, false, false, 0x53) => "win:ctrl+shift:S",
        (true, false, false, false, 0x46) => "win:ctrl:F",
        (true, false, false, false, 0x48) => "win:ctrl:H",
        (true, false, false, false, 0x47) => "win:ctrl:G",
        (true, false, false, false, 0x4F) => "win:ctrl:O",
        (true, false, false, false, 0x50) => "win:ctrl:P",
        (true, false, false, false, 0x42) => "win:ctrl:B",
        (true, false, false, false, 0x49) => "win:ctrl:I",
        (true, false, false, false, 0x55) => "win:ctrl:U",
        (true, false, false, false, 0x4B) => "win:ctrl:K",
        (true, false, false, false, 0x08) => "win:ctrl:Backspace",
        (true, false, false, false, 0x2E) => "win:ctrl:Delete",
        (true, false, false, false, 0x24) => "win:ctrl:Home",
        (true, false, false, false, 0x23) => "win:ctrl:End",
        (false, true, false, false, 0x2E) => "win:shift:Delete",

        // 窗口与标签
        (true, false, false, false, 0x4E) => "win:ctrl:N",
        (true, true, false, false, 0x4E) => "win:ctrl+shift:N",
        (true, false, false, false, 0x54) => "win:ctrl:T",
        (true, false, false, false, 0x57) => "win:ctrl:W",
        (true, true, false, false, 0x54) => "win:ctrl+shift:T",
        (true, false, false, false, 0x09) => "win:ctrl:Tab",
        (true, true, false, false, 0x09) => "win:ctrl+shift:Tab",
        (true, false, false, false, 0x4C) => "win:ctrl:L",
        (true, false, false, false, 0x44) => "win:ctrl:D",
        (true, false, false, false, 0x52) => "win:ctrl:R",
        (true, false, false, false, 0x4A) => "win:ctrl:J",
        (true, false, false, false, 0x31) => "win:ctrl:1",
        (true, false, false, false, 0x32) => "win:ctrl:2",
        (true, false, false, false, 0x33) => "win:ctrl:3",
        (true, false, false, false, 0xBB) => "win:ctrl:Plus",
        (true, false, false, false, 0xBD) => "win:ctrl:Minus",
        (true, false, false, false, 0x30) => "win:ctrl:0",
        (false, false, true, false, 0x09) => "win:alt:Tab",
        (false, true, true, false, 0x09) => "win:alt+shift:Tab",
        (false, false, true, false, 0x73) => "win:alt:F4",
        (false, false, true, false, 0x20) => "win:alt:Space",
        (false, false, true, false, 0x25) => "win:alt:Left",
        (false, false, true, false, 0x27) => "win:alt:Right",
        (false, false, true, false, 0x0D) => "win:alt:Enter",

        // 系统与效率
        (false, false, false, true, 0x44) => "win:win:D",
        (false, false, false, true, 0x45) => "win:win:E",
        (false, false, false, true, 0x4C) => "win:win:L",
        (false, false, false, true, 0x56) => "win:win:V",
        (false, true, false, true, 0x53) => "win:win+shift:S",
        (false, false, false, true, 0x49) => "win:win:I",
        (false, false, false, true, 0x52) => "win:win:R",
        (false, false, false, true, 0x53) => "win:win:S",
        (false, false, false, true, 0x58) => "win:win:X",
        (false, false, false, true, 0x41) => "win:win:A",
        (false, false, false, true, 0x4E) => "win:win:N",
        (false, false, false, true, 0x4D) => "win:win:M",
        (false, false, false, true, 0x09) => "win:win:Tab",
        (false, false, false, true, 0xBE) => "win:win:Period",
        (false, false, false, true, 0x25) => "win:win:Left",
        (false, false, false, true, 0x27) => "win:win:Right",
        (false, false, false, true, 0x26) => "win:win:Up",
        (false, false, false, true, 0x28) => "win:win:Down",
        (true, false, false, true, 0x44) => "win:win+ctrl:D",
        (true, false, false, true, 0x25) => "win:win+ctrl:Left",
        (true, false, false, true, 0x27) => "win:win+ctrl:Right",
        (true, false, false, true, 0x73) => "win:win+ctrl:F4",
        (true, true, false, false, 0x1B) => "win:ctrl+shift:Esc",
        (false, false, false, false, 0x2C) => "win:prtsc",
        (false, false, true, false, 0x2C) => "win:alt:PrtSc",

        // 开发与文档
        (true, false, false, false, 0xBF) => "win:ctrl:Slash",
        (true, true, false, false, 0x50) => "win:ctrl+shift:P",
        (true, true, false, false, 0x46) => "win:ctrl+shift:F",
        (true, false, false, false, 0xC0) => "win:ctrl:Backtick",
        (true, false, false, false, 0xBC) => "win:ctrl:Comma",
        (true, false, false, false, 0x25) => "win:ctrl:Left",
        (true, false, false, false, 0x27) => "win:ctrl:Right",
        (true, true, false, false, 0x4B) => "win:ctrl+shift:K",
        (false, false, false, false, 0x71) => "win:f2",
        (false, false, false, false, 0x74) => "win:f5",
        (false, false, false, false, 0x7A) => "win:f11",
        (false, false, false, false, 0x7B) => "win:f12",

        _ => return None,
    };
    WINDOWS_SHORTCUTS.iter().find(|s| s.id == id)
}
