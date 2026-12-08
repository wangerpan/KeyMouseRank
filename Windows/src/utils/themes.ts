export type ThemeId = "ocean" | "cyber" | "matcha" | "amber" | "sakura";
export type AppearanceId = "system" | "light" | "dark";

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  subtitle: string;
  preview: [string, string, string];
}

export const MACOS_THEMES: ThemeMeta[] = [
  {
    id: "ocean",
    name: "深海极客",
    subtitle: "钴蓝 × 青绿 · 冷静专注",
    preview: ["rgb(46, 112, 240)", "rgb(26, 179, 168)", "rgb(240, 112, 61)"],
  },
  {
    id: "cyber",
    name: "赛博霓虹",
    subtitle: "电光紫 × 霓虹粉 · 科技电竞",
    preview: ["rgb(143, 77, 245)", "rgb(20, 194, 224)", "rgb(245, 61, 158)"],
  },
  {
    id: "matcha",
    name: "森系抹茶",
    subtitle: "翡翠绿 × 暖茶 · 护眼清新",
    preview: ["rgb(41, 163, 112)", "rgb(112, 189, 87)", "rgb(219, 143, 51)"],
  },
  {
    id: "amber",
    name: "暖阳琥珀",
    subtitle: "落日橙 × 琥珀金 · 温暖活力",
    preview: ["rgb(230, 122, 36)", "rgb(235, 179, 46)", "rgb(224, 66, 77)"],
  },
  {
    id: "sakura",
    name: "樱花物语",
    subtitle: "樱花粉 × 柔紫 · 轻盈柔和",
    preview: ["rgb(230, 97, 148)", "rgb(148, 112, 235)", "rgb(245, 143, 92)"],
  },
];

export const APPEARANCE_OPTIONS: { id: AppearanceId; label: string }[] = [
  { id: "system", label: "跟随系统" },
  { id: "light", label: "浅色" },
  { id: "dark", label: "深色" },
];

export function normalizeThemeId(raw?: string | null): ThemeId {
  switch (raw) {
    case "cyber":
      return "cyber";
    case "matcha":
    case "forest":
      return "matcha";
    case "amber":
    case "sunset":
      return "amber";
    case "sakura":
      return "sakura";
    case "ocean":
    case "graphite":
    default:
      return "ocean";
  }
}

export function normalizeAppearanceId(raw?: string | null): AppearanceId {
  if (raw === "light" || raw === "dark") return raw;
  return "system";
}

export function getThemeMeta(raw?: string | null): ThemeMeta {
  const id = normalizeThemeId(raw);
  return MACOS_THEMES.find((t) => t.id === id) ?? MACOS_THEMES[0];
}
