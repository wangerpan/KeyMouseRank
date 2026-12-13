export type AppLanguage = "system" | "zh-Hans" | "en";
export type ResolvedLang = "zh" | "en";

export function resolveLang(language?: string | null): ResolvedLang {
  if (language === "en") return "en";
  if (language === "zh-Hans" || language === "zh") return "zh";
  const nav = typeof navigator !== "undefined" ? (navigator.language || "zh") : "zh";
  return nav.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function t(zh: string, en: string, lang: ResolvedLang): string {
  return lang === "en" ? en : zh;
}

const KEY_EN_MAP: Record<string, string> = {
  回车: "Enter",
  空格: "Space",
  退格: "Backspace",
  向前删除: "Delete",
  反引号: "`",
  反斜杠: "\\",
  "⌃ Control": "Ctrl",
  "⌥ Option": "Alt",
  "⇧ Shift": "Shift",
  "← 左": "Left",
  "→ 右": "Right",
  "↑ 上": "Up",
  "↓ 下": "Down",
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
  小键盘回车: "Num Enter",
  其他键: "Other",
};

export function displayKeyName(canonical: string, lang: ResolvedLang): string {
  if (lang === "zh") return canonical;
  return KEY_EN_MAP[canonical] ?? canonical;
}

export const MEMBER_STATUS_OPTIONS = [
  { id: "coding", emoji: "💻", zh: "专注编码", en: "Coding" },
  { id: "grinding", emoji: "🔥", zh: "疯狂赶需求", en: "Shipping" },
  { id: "meeting", emoji: "🎙️", zh: "开会沟通中", en: "In Meeting" },
  { id: "chilling", emoji: "☕", zh: "摸鱼充电中", en: "Chilling" },
  { id: "focus", emoji: "🎧", zh: "勿扰冲刺", en: "Deep Focus" },
] as const;

export function statusOptionLabel(status: string | null | undefined, lang: ResolvedLang): string | null {
  if (!status) return null;
  const hit = MEMBER_STATUS_OPTIONS.find((s) => s.id === status);
  if (!hit) return null;
  return `${hit.emoji} ${lang === "en" ? hit.en : hit.zh}`;
}
