import Foundation
import SwiftUI

enum AppLanguage: String, CaseIterable, Identifiable, Codable {
    case system = "system"
    case zhHans = "zh-Hans"
    case en = "en"

    var id: Self { self }

    var label: String {
        switch self {
        case .system: return L10n.t("跟随系统", "System")
        case .zhHans: return "简体中文"
        case .en: return "English"
        }
    }
}

enum ResolvedLanguage: String {
    case zh
    case en
}

enum L10n {
    static let defaultsKey = "appLanguage"

    static var storedLanguage: AppLanguage {
        let raw = UserDefaults.standard.string(forKey: defaultsKey) ?? ""
        return AppLanguage(rawValue: raw) ?? .system
    }

    static func resolve(_ language: AppLanguage = storedLanguage) -> ResolvedLanguage {
        switch language {
        case .zhHans:
            return .zh
        case .en:
            return .en
        case .system:
            let preferred = Locale.preferredLanguages.first?.lowercased() ?? "zh"
            return preferred.hasPrefix("zh") ? .zh : .en
        }
    }

    static var current: ResolvedLanguage {
        resolve()
    }

    static var isEnglish: Bool {
        current == .en
    }

    static func t(_ zh: String, _ en: String, language: ResolvedLanguage = current) -> String {
        language == .en ? en : zh
    }
}

enum LocalizedKeyName {
    private static let englishMap: [String: String] = [
        "回车": "Return",
        "空格": "Space",
        "退格": "Backspace",
        "向前删除": "Forward Del",
        "反引号": "`",
        "反斜杠": "\\",
        "⌃ Control": "⌃ Control",
        "⌥ Option": "⌥ Option",
        "⌘ Command": "⌘ Command",
        "⇧ Shift": "⇧ Shift",
        "Caps Lock": "Caps Lock",
        "← 左": "← Left",
        "→ 右": "→ Right",
        "↑ 上": "↑ Up",
        "↓ 下": "↓ Down",
        "小键盘 0": "Num 0",
        "小键盘 1": "Num 1",
        "小键盘 2": "Num 2",
        "小键盘 3": "Num 3",
        "小键盘 4": "Num 4",
        "小键盘 5": "Num 5",
        "小键盘 6": "Num 6",
        "小键盘 7": "Num 7",
        "小键盘 8": "Num 8",
        "小键盘 9": "Num 9",
        "小键盘 .": "Num .",
        "小键盘 +": "Num +",
        "小键盘 -": "Num -",
        "小键盘 *": "Num *",
        "小键盘 /": "Num /",
        "小键盘 =": "Num =",
        "小键盘回车": "Num Enter",
        "其他键": "Other"
    ]

    /// Maps canonical internal Chinese key names to display labels without changing stored or synced keys.
    static func display(_ canonical: String, language: ResolvedLanguage = L10n.current) -> String {
        guard language == .en else { return canonical }
        return englishMap[canonical] ?? canonical
    }
}

@MainActor
final class LanguageStore: ObservableObject {
    @Published var language: AppLanguage {
        didSet {
            UserDefaults.standard.set(language.rawValue, forKey: L10n.defaultsKey)
        }
    }

    init() {
        language = L10n.storedLanguage
    }

    var resolved: ResolvedLanguage {
        L10n.resolve(language)
    }

    func t(_ zh: String, _ en: String) -> String {
        L10n.t(zh, en, language: resolved)
    }

    func displayKey(_ canonical: String) -> String {
        LocalizedKeyName.display(canonical, language: resolved)
    }
}
