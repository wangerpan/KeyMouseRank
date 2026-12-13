import AppKit
import SwiftUI

enum AppAppearance: String, CaseIterable, Identifiable {
    case system = "跟随系统"
    case light = "浅色"
    case dark = "深色"

    var id: Self { self }

    var displayName: String {
        switch self {
        case .system: return L10n.t("跟随系统", "System")
        case .light: return L10n.t("浅色", "Light")
        case .dark: return L10n.t("深色", "Dark")
        }
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .light: return .light
        case .dark: return .dark
        }
    }
}

enum AppTheme: String, CaseIterable, Identifiable {
    case ocean = "深海极客"
    case cyber = "赛博霓虹"
    case matcha = "森系抹茶"
    case amber = "暖阳琥珀"
    case sakura = "樱花物语"

    var id: Self { self }

    var displayName: String {
        switch self {
        case .ocean: return L10n.t("深海极客", "Ocean Tech")
        case .cyber: return L10n.t("赛博霓虹", "Cyber Neon")
        case .matcha: return L10n.t("森系抹茶", "Forest Matcha")
        case .amber: return L10n.t("暖阳琥珀", "Warm Amber")
        case .sakura: return L10n.t("樱花物语", "Sakura Whisper")
        }
    }

    var subtitle: String {
        switch self {
        case .ocean: return "钴蓝 × 青绿 · 冷静专注"
        case .cyber: return "电光紫 × 霓虹粉 · 科技电竞"
        case .matcha: return "翡翠绿 × 暖茶 · 护眼清新"
        case .amber: return "落日橙 × 琥珀金 · 温暖活力"
        case .sakura: return "樱花粉 × 柔紫 · 轻盈柔和"
        }
    }

    var primary: Color {
        switch self {
        case .ocean: return Color(red: 0.18, green: 0.44, blue: 0.94)
        case .cyber: return Color(red: 0.56, green: 0.30, blue: 0.96)
        case .matcha: return Color(red: 0.16, green: 0.64, blue: 0.44)
        case .amber: return Color(red: 0.90, green: 0.48, blue: 0.14)
        case .sakura: return Color(red: 0.90, green: 0.38, blue: 0.58)
        }
    }

    var secondary: Color {
        switch self {
        case .ocean: return Color(red: 0.10, green: 0.70, blue: 0.66)
        case .cyber: return Color(red: 0.08, green: 0.76, blue: 0.88)
        case .matcha: return Color(red: 0.44, green: 0.74, blue: 0.34)
        case .amber: return Color(red: 0.92, green: 0.70, blue: 0.18)
        case .sakura: return Color(red: 0.58, green: 0.44, blue: 0.92)
        }
    }

    var highlight: Color {
        switch self {
        case .ocean: return Color(red: 0.94, green: 0.44, blue: 0.24)
        case .cyber: return Color(red: 0.96, green: 0.24, blue: 0.62)
        case .matcha: return Color(red: 0.86, green: 0.56, blue: 0.20)
        case .amber: return Color(red: 0.88, green: 0.26, blue: 0.30)
        case .sakura: return Color(red: 0.96, green: 0.56, blue: 0.36)
        }
    }

    var tertiary: Color {
        switch self {
        case .ocean: return Color(red: 0.42, green: 0.38, blue: 0.92)
        case .cyber: return Color(red: 0.34, green: 0.48, blue: 0.98)
        case .matcha: return Color(red: 0.18, green: 0.56, blue: 0.66)
        case .amber: return Color(red: 0.74, green: 0.36, blue: 0.62)
        case .sakura: return Color(red: 0.32, green: 0.64, blue: 0.88)
        }
    }

    var previewColors: [Color] { [primary, secondary, highlight] }

    var lightPosterBackground: Color {
        switch self {
        case .ocean: return Color(red: 0.86, green: 0.92, blue: 0.99)
        case .cyber: return Color(red: 0.93, green: 0.91, blue: 0.99)
        case .matcha: return Color(red: 0.86, green: 0.96, blue: 0.91)
        case .amber: return Color(red: 0.99, green: 0.93, blue: 0.84)
        case .sakura: return Color(red: 0.99, green: 0.91, blue: 0.95)
        }
    }

    var darkCardBackground: Color {
        switch self {
        case .ocean: return Color(red: 0.08, green: 0.13, blue: 0.24)
        case .cyber: return Color(red: 0.11, green: 0.08, blue: 0.20)
        case .matcha: return Color(red: 0.07, green: 0.16, blue: 0.13)
        case .amber: return Color(red: 0.17, green: 0.11, blue: 0.07)
        case .sakura: return Color(red: 0.16, green: 0.08, blue: 0.13)
        }
    }

    func heatColor(intensity: Double) -> Color {
        if intensity <= 0 { return Color.primary.opacity(0.065) }
        if intensity < 0.38 { return primary.opacity(0.22 + intensity * 0.65) }
        if intensity < 0.72 { return secondary.opacity(0.55 + (intensity - 0.38) * 0.90) }
        return highlight.opacity(0.78 + (intensity - 0.72) * 0.78)
    }

    func cardGradient(accent: Color, colorScheme: ColorScheme) -> LinearGradient {
        let topOpacity = colorScheme == .dark ? 0.20 : 0.12
        let bottomOpacity = colorScheme == .dark ? 0.06 : 0.03
        return LinearGradient(
            colors: [accent.opacity(topOpacity), accent.opacity(bottomOpacity)],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
    }
}

@MainActor
final class ThemeStore: ObservableObject {
    @Published var current: AppTheme {
        didSet { UserDefaults.standard.set(current.rawValue, forKey: "appTheme") }
    }
    @Published var appearance: AppAppearance {
        didSet { UserDefaults.standard.set(appearance.rawValue, forKey: "appAppearance") }
    }

    init() {
        let savedTheme = UserDefaults.standard.string(forKey: "appTheme") ?? ""
        current = AppTheme(rawValue: savedTheme) ?? .ocean
        let savedAppearance = UserDefaults.standard.string(forKey: "appAppearance") ?? ""
        appearance = AppAppearance(rawValue: savedAppearance) ?? .system
    }
}

struct ThemeAmbientBackground: View {
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let strength = colorScheme == .dark ? 0.14 : 0.09
        ZStack {
            Color(nsColor: .windowBackgroundColor)
            RadialGradient(
                colors: [theme.primary.opacity(strength), .clear],
                center: .topLeading,
                startRadius: 20,
                endRadius: 520
            )
            RadialGradient(
                colors: [theme.secondary.opacity(strength * 0.85), .clear],
                center: .bottomTrailing,
                startRadius: 20,
                endRadius: 480
            )
        }
        .ignoresSafeArea()
    }
}
