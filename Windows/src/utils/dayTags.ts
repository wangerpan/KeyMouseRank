import type { DailyActivity } from "../types";
import type { ResolvedLang } from "../i18n";

export interface DayTagBadge {
  id: string;
  title: string;
  reason: string;
  accent: "primary" | "secondary" | "highlight" | "tertiary";
}

export function computeDayTags(
  stats: Pick<DailyActivity,"presses"|"shortcuts"> & {
    rhythm?: Record<string, Pick<NonNullable<DailyActivity["rhythm"]>[string],"presses"|"activeMinutes">>
  },
  cursorMetersValue: number,
  scrollMetersValue: number,
  lang: ResolvedLang
): DayTagBadge[] {
  const tags: DayTagBadge[] = [];
  const totalShortcuts = Object.values(stats.shortcuts).reduce((a, b) => a + b, 0);
  const rhythm = stats.rhythm ?? {};
  const activeMinutes = Object.values(rhythm).reduce((a, b) => a + b.activeMinutes, 0);

  if (stats.presses >= 8000) {
    tags.push({
      id: "symphony",
      title: lang === "en" ? "⌨️ Key Symphony" : "⌨️ 键盘交响家",
      reason:
        lang === "en"
          ? `${stats.presses.toLocaleString()} presses today`
          : `今日累计敲击 ${stats.presses.toLocaleString()} 次`,
      accent: "primary",
    });
  } else if (stats.presses >= 2500) {
    tags.push({
      id: "steady",
      title: lang === "en" ? "🎹 Steady Typist" : "🎹 稳健输出手",
      reason:
        lang === "en"
          ? `${stats.presses.toLocaleString()} steady presses`
          : `今日稳定敲击 ${stats.presses.toLocaleString()} 次`,
      accent: "primary",
    });
  }

  if (totalShortcuts >= 80 || (stats.presses >= 500 && totalShortcuts / Math.max(1, stats.presses) >= 0.04)) {
    tags.push({
      id: "shortcut_wizard",
      title: lang === "en" ? "⚡ Shortcut Wizard" : "⚡ 快捷键魔术师",
      reason:
        lang === "en"
          ? `${totalShortcuts} shortcut triggers`
          : `今日触发 ${totalShortcuts} 次快捷键组合`,
      accent: "tertiary",
    });
  }

  if (scrollMetersValue >= 20) {
    tags.push({
      id: "scroll_surfer",
      title: lang === "en" ? "🌊 Scroll Surfer" : "🌊 滚轮冲浪手",
      reason:
        lang === "en"
          ? `Scrolled ~${scrollMetersValue.toFixed(1)} m`
          : `今日滚轮浏览约 ${scrollMetersValue.toFixed(1)} 米`,
      accent: "secondary",
    });
  } else if (cursorMetersValue >= 150) {
    tags.push({
      id: "cursor_ranger",
      title: lang === "en" ? "🖱️ Cursor Ranger" : "🖱️ 光标游侠",
      reason:
        lang === "en"
          ? `Cursor traveled ${cursorMetersValue.toFixed(0)} m`
          : `光标已巡航 ${cursorMetersValue.toFixed(0)} 米`,
      accent: "secondary",
    });
  }

  const nightPresses = Object.entries(rhythm)
    .filter(([slotStr]) => {
      const slot = Number(slotStr);
      return slot >= 84 || slot < 20; // >= 21:00 or < 05:00 Beijing
    })
    .reduce((sum, [, b]) => sum + b.presses, 0);

  if (nightPresses >= 1500 && stats.presses > 0 && nightPresses / stats.presses >= 0.3) {
    tags.push({
      id: "night_owl",
      title: lang === "en" ? "🌙 Night Owl" : "🌙 夜猫子输出",
      reason:
        lang === "en"
          ? `${Math.round((nightPresses / stats.presses) * 100)}% output after 21:00`
          : `21:00 后输出占比达 ${Math.round((nightPresses / stats.presses) * 100)}%`,
      accent: "highlight",
    });
  }

  if (tags.length === 0 && activeMinutes > 0) {
    tags.push({
      id: "warming_up",
      title: lang === "en" ? "🌱 Warming Up" : "🌱 轻松热身中",
      reason:
        lang === "en"
          ? `${activeMinutes} active minutes recorded`
          : `已记录 ${activeMinutes} 个活跃分钟`,
      accent: "secondary",
    });
  }

  return tags;
}
