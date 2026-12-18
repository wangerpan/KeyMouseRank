import type { DailyActivity, MouseScroll, ShortcutDef } from "../types";

export const REF_METERS_PER_POINT = 0.0254 / 72;
export const EXCLUDED_DARK_HORSE_KEYS = new Set([
  "退格",
  "空格",
  "⌃ Control",
  "⇧ Shift",
  "Alt",
  "Win",
  "Caps Lock",
  "其他键",
]);

export function cursorMeters(record: DailyActivity, estMetersPerPt: number): number {
  const measured = record.screenDistance;
  const mMeters = measured?.meters ?? 0;
  const mPoints = measured?.points ?? 0;
  return mMeters + Math.max(0, record.distance - mPoints) * estMetersPerPt;
}

export function scrollMeters(record: DailyActivity): number {
  const sc = record.scroll;
  if (!sc) return 0;
  return (sc.verticalPoints + sc.horizontalPoints) * REF_METERS_PER_POINT;
}

export function formatMeters(meters: number): string {
  if (meters <= 0) return "0 米";
  if (meters < 0.01) return "小于 0.01 米";
  const decimals = meters < 1 ? 2 : 1;
  return `约 ${meters.toFixed(decimals)} 米`;
}

export function scrollDiscreteNotches(sc?: MouseScroll): number {
  if (!sc) return 0;
  return sc.discreteNotches ?? sc.notches;
}

export function formatContinuousPoints(points: number): string {
  if (points > 0 && points < 0.01) return "<0.01";
  if (Number.isInteger(points)) return points.toLocaleString();
  return points.toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}

/**
 * Format bilingual scroll breakdown without double-counting continuous points
 * against high-precision equivalent notches, and without duplicating "约"/"est.".
 */
export function formatScrollDetails(
  record: DailyActivity,
  lang: "zh" | "en" = "zh",
): string | null {
  const sc = record.scroll;
  if (!sc) return null;
  const meters = scrollMeters(record);
  const hasContinuous = sc.continuousPoints != null && sc.continuousPoints > 0;
  const isNewRecord = sc.discreteNotches != null;
  const notches = scrollDiscreteNotches(sc);
  if (notches <= 0 && !hasContinuous && meters <= 0) return null;

  const parts: string[] = [];
  if (notches > 0) {
    if (!isNewRecord && hasContinuous) {
      parts.push(
        lang === "en"
          ? `Wheel ${notches.toLocaleString()} eq. ${notches === 1 ? "notch" : "notches"}`
          : `滚轮/等效 ${notches.toLocaleString()} 格`,
      );
    } else {
      parts.push(
        lang === "en"
          ? `Wheel ${notches.toLocaleString()} ${notches === 1 ? "notch" : "notches"}`
          : `滚轮 ${notches.toLocaleString()} 格`,
      );
    }
  }
  if (hasContinuous) {
    const pts = formatContinuousPoints(sc.continuousPoints!);
    parts.push(
      lang === "en" ? `Continuous ${pts} eq. pts` : `连续滚动 ${pts} 等效点`,
    );
  }
  if (meters > 0) {
    const dist =
      meters < 0.01
        ? lang === "en"
          ? "<0.01 m"
          : "小于 0.01 米"
        : `${meters.toFixed(meters < 1 ? 2 : 1)} ${lang === "en" ? "m" : "米"}`;
    parts.push(lang === "en" ? `est. ${dist}` : `估算 ${dist}`);
  }
  return parts.length ? parts.join(" · ") : null;
}

export function formatDayLabel(day: string): string {
  const parts = day.split("-");
  if (parts.length !== 3) return day;
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

export function recentBeijingDays(count: number, today: string): string[] {
  const [y, m, d] = today.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const dt = new Date(utc - i * 86400_000);
    out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}

export function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + delta * 86400_000);
  return dt.toISOString().slice(0, 10);
}

export function topKeys(record: DailyActivity, limit = 10): { name: string; count: number }[] {
  return Object.entries(record.keys)
    .filter(([name, count]) => count > 0 && name !== "其他键")
    .sort((a, b) => (b[1] === a[1] ? a[0].localeCompare(b[0]) : b[1] - a[1]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

export function favoriteKeys(record: DailyActivity): string[] {
  const values = Object.values(record.keys);
  const maxVal = values.length ? Math.max(...values) : 0;
  if (maxVal <= 0) return [];
  return Object.keys(record.keys)
    .filter((k) => record.keys[k] === maxVal)
    .sort();
}

export function darkHorseKey(keys: Record<string, number>): { name: string; count: number } | null {
  const candidates = Object.entries(keys)
    .filter(([name, count]) => count > 0 && !EXCLUDED_DARK_HORSE_KEYS.has(name))
    .sort((a, b) => (b[1] === a[1] ? a[0].localeCompare(b[0]) : b[1] - a[1]));
  return candidates[0] ? { name: candidates[0][0], count: candidates[0][1] } : null;
}

export interface FunSummary {
  trackLapsText: string | null;
  fingerWeightText: string | null;
  scrollHeightText: string | null;
  backspaceSummary: string | null;
  copyPasteSummary: string | null;
  clickRatioSummary: string | null;
  peakBurst: { interval: string; presses: number; perMin: number } | null;
  inputBalanceLabel: string | null;
  darkHorse: { name: string; count: number } | null;
}

export function computeFunSummary(days: DailyActivity[], estMetersPerPt: number): FunSummary {
  const presses = days.reduce((s, d) => s + d.presses, 0);
  const meters = days.reduce((s, d) => s + cursorMeters(d, estMetersPerPt), 0);
  const sMeters = days.reduce((s, d) => s + scrollMeters(d), 0);
  const backspace = days.reduce((s, d) => s + (d.keys["退格"] ?? 0), 0);
  const copy = days.reduce((s, d) => s + (d.shortcuts["win:ctrl:C"] ?? 0), 0);
  const paste = days.reduce((s, d) => s + (d.shortcuts["win:ctrl:V"] ?? 0), 0);
  const left = days.reduce((s, d) => s + (d.mouseClicks?.left ?? 0), 0);
  const right = days.reduce((s, d) => s + (d.mouseClicks?.right ?? 0), 0);
  const middle = days.reduce((s, d) => s + (d.mouseClicks?.middle ?? 0), 0);
  const hasClicks = days.some((d) => d.mouseClicks != null);

  const combinedKeys: Record<string, number> = {};
  let bestBurst: { slot: number; presses: number; mins: number } | null = null;
  for (const d of days) {
    for (const [k, v] of Object.entries(d.keys)) {
      combinedKeys[k] = (combinedKeys[k] ?? 0) + v;
    }
    if (d.rhythm) {
      for (const [slotStr, b] of Object.entries(d.rhythm)) {
        if (b.presses > 0 && (!bestBurst || b.presses > bestBurst.presses)) {
          bestBurst = { slot: Number(slotStr), presses: b.presses, mins: Math.max(1, b.activeMinutes) };
        }
      }
    }
  }

  let trackLapsText: string | null = null;
  if (meters >= 40) {
    const laps = meters / 400;
    trackLapsText = laps < 1 ? `约 ${Math.round(laps * 100)}% 圈标准操场` : `约 ${laps.toFixed(1)} 圈标准 400 米操场`;
  }

  let fingerWeightText: string | null = null;
  if (presses >= 100) {
    const kg = presses * 0.05;
    fingerWeightText = kg >= 1000 ? `手指累计按动约 ${(kg / 1000).toFixed(1)} 吨` : `手指累计按动约 ${Math.round(kg)} 公斤`;
  }

  let scrollHeightText: string | null = null;
  if (sMeters >= 0.5) {
    const floors = sMeters / 3;
    const distText = sMeters < 0.01 ? "小于 0.01 米" : `${sMeters.toFixed(sMeters < 1 ? 2 : 1)} 米`;
    scrollHeightText =
      floors >= 1 ? `滚轮估算累计 ${distText}（约爬了 ${floors.toFixed(1)} 层楼）` : `滚轮估算累计 ${distText}`;
  }

  let backspaceSummary: string | null = null;
  if (presses >= 100 && backspace > 0) {
    const rate = backspace / presses;
    const comment = rate < 0.05 ? "落键无悔" : rate < 0.1 ? "精雕细琢" : "写了又改";
    backspaceSummary = `退格悔改率 ${(rate * 100).toFixed(1)}% · ${comment}`;
  }

  let copyPasteSummary: string | null = null;
  if (copy + paste >= 10 && paste > 0) {
    const ratio = copy / paste;
    const tag =
      ratio >= 1.5 ? "不少复制没等到粘贴" : ratio <= 0.7 ? "一份内容反复粘贴" : "复制粘贴很均衡";
    copyPasteSummary = `Ctrl+C : Ctrl+V = ${ratio.toFixed(1)} : 1 · ${tag}`;
  }

  let clickRatioSummary: string | null = null;
  if (hasClicks && left + right >= 50) {
    if (right === 0) {
      clickRatioSummary = `左键 ${left.toLocaleString()} 次 · 右键 0 次（左键劳模）`;
    } else {
      const ratio = left / right;
      clickRatioSummary = `左右键比 ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)} : 1`;
    }
  }

  let peakBurst: FunSummary["peakBurst"] = null;
  if (bestBurst) {
    const startMin = bestBurst.slot * 15;
    const endMin = startMin + 15;
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    peakBurst = {
      interval: `${fmt(startMin)}–${fmt(endMin)}`,
      presses: bestBurst.presses,
      perMin: Math.round(bestBurst.presses / bestBurst.mins),
    };
  }

  let inputBalanceLabel: string | null = null;
  const clicksTotal = left + right + middle;
  if (presses >= 100 || clicksTotal >= 50 || sMeters >= 5) {
    if (sMeters >= 30 && sMeters > presses * 0.025 && sMeters > meters * 0.35) {
      inputBalanceLabel = "滚轮浏览达人";
    } else if (presses >= Math.max(300, clicksTotal * 5)) {
      inputBalanceLabel = "键盘输出派";
    } else if (clicksTotal >= 100 && clicksTotal * 2.5 >= Math.max(1, presses)) {
      inputBalanceLabel = "鼠标操作派";
    } else {
      inputBalanceLabel = "键鼠均衡派";
    }
  }

  return {
    trackLapsText,
    fingerWeightText,
    scrollHeightText,
    backspaceSummary,
    copyPasteSummary,
    clickRatioSummary,
    peakBurst,
    inputBalanceLabel,
    darkHorse: darkHorseKey(combinedKeys),
  };
}

export function topShortcuts(
  shortcuts: Record<string, number>,
  catalog: ShortcutDef[]
): { def: ShortcutDef; count: number }[] {
  const byId = new Map(catalog.map((s) => [s.id, s]));
  return Object.entries(shortcuts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({
      def: byId.get(id) ?? { id, keys: id, title: "快捷键", category: "其他" },
      count,
    }));
}
