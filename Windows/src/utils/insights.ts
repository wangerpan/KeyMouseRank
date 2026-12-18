import { cursorMeters, scrollDiscreteNotches, scrollMeters, recentBeijingDays, shiftDay } from "./metrics.ts";
import type { DailyActivity, InsightSource } from "../types";

export const metrics = [
  "presses",
  "cursor",
  "scroll",
  "shortcuts",
  "left",
  "right",
  "middle",
  "clicks",
  "notches",
  "minutes",
] as const;
export type Metric = (typeof metrics)[number];
type Counts = Partial<Record<Metric, number>>;
const modifiers = new Set([
  "⌘ Command",
  "⇧ Shift",
  "⌃ Control",
  "⌥ Option",
  "Alt",
  "Win",
  "Caps Lock",
  "fn",
  "其他键",
]);
const sum = (a: number[]) => a.reduce((v, n) => v + n, 0);
export const weekday = (day: string) => (new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7;
export const monday = (day: string) => shiftDay(day, -weekday(day));
export const recent = (today: string, n: number, offset = 0) =>
  recentBeijingDays(n, shiftDay(today, -1 - offset)).reverse();
export function range(first: string, last: string, today: string) {
  if (
    ![first, last].every(
      (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && shiftDay(d, 0) === d,
    )
  )
    return [];
  const count = 1 + (Date.parse(last) - Date.parse(first)) / 86400000;
  return count > 0 && count <= 366 && last < today ? recentBeijingDays(count, last).reverse() : [];
}
export function recorded(r: DailyActivity) {
  return !!(
    r.presses ||
    r.distance ||
    r.screenDistance?.meters ||
    r.mouseClicks?.left ||
    r.mouseClicks?.right ||
    r.mouseClicks?.middle ||
    r.scroll?.notches ||
    r.scroll?.discreteNotches ||
    r.scroll?.continuousPoints ||
    scrollMeters(r) ||
    Object.values(r.shortcuts).some((n) => n > 0)
  );
}
export function combine(records: DailyActivity[], factor: number) {
  const slots = Array<number>(96).fill(0),
    legacy = slots.slice(),
    hours = Array<number>(24).fill(0);
  const values: Counts = {},
    keys: Record<string, number> = Object.create(null);
  let timed = false,
    observed = 0,
    observedShortcuts = 0,
    measured = false,
    hasSeconds = false,
    keyDataComplete = true;
  function add(k: Metric, n?: number) {
    if (n != null) values[k] = (values[k] ?? 0) + n;
  }
  for (const r of records.filter(recorded)) {
    add("presses", r.presses);
    add("cursor", cursorMeters(r, factor));
    if (r.mouseClicks) {
      const { left, right, middle } = r.mouseClicks;
      add("left", left);
      add("right", right);
      add("middle", middle);
      add("clicks", left + right + (middle ?? 0));
    }
    if (r.scroll) {
      add("scroll", scrollMeters(r));
      add("notches", scrollDiscreteNotches(r.scroll));
    }
    if (r.shortcutKeysObserved != null || Object.keys(r.shortcuts).length)
      add("shortcuts", sum(Object.values(r.shortcuts)));
    observed += r.shortcutKeysObserved ?? 0;
    if ((r.shortcutKeysObserved ?? 0) > 0) observedShortcuts += sum(Object.values(r.shortcuts));
    if (r.presses > 0 && !Object.keys(r.keys).length) keyDataComplete = false;
    for (const [k, n] of Object.entries(r.keys)) keys[k] = (keys[k] ?? 0) + n;
    if (r.observedSeconds != null) {
      hasSeconds = true;
      measured ||= r.observedSeconds >= 1800;
    }
    if (!r.rhythm) continue;
    timed = true;
    for (const [i, b] of Object.entries(r.rhythm)) {
      const slot = Number(i);
      if (!Number.isInteger(slot) || slot < 0 || slot > 95) continue;
      const minutes = Math.min(15, Math.max(0, b.activeMinutes));
      slots[slot] = Math.max(slots[slot], minutes);
      if (r.observedSeconds == null) legacy[slot] = Math.max(legacy[slot], minutes);
      hours[Math.floor(slot / 4)] += b.presses;
    }
  }
  if (timed) values.minutes = sum(slots);
  const estimated = !measured && sum(legacy) >= 30;
  return {
    values,
    keys,
    keyDataComplete,
    observedShortcuts,
    hours: timed ? hours : null,
    observed,
    estimated,
    comparable: measured || estimated,
    missing: !hasSeconds && !timed,
  };
}
export type InsightDay = ReturnType<typeof combine>;
export type DayIndex = Record<string, InsightDay>;
export function buildIndex(sources: InsightSource[], today: string, factor: number) {
  const days: Record<string, DailyActivity[]> = Object.create(null);
  for (const source of new Map(sources.map((s) => [s.deviceId, s])).values()) {
    for (const [d, row] of Object.entries(source.days)) if (d < today && recorded(row)) (days[d] ??= []).push(row);
  }
  return Object.fromEntries(Object.entries(days).map(([d, rows]) => [d, combine(rows, factor)])) as DayIndex;
}
export function period(index: DayIndex, dates: string[]) {
  const days = dates.filter((d) => index[d]),
    usable = days.filter((d) => index[d].comparable);
  const timed = days.filter((d) => index[d].hours != null);
  const hourly = timed.length
    ? Array.from({ length: 24 }, (_, h) => sum(timed.map((d) => index[d].hours![h])) / timed.length)
    : null;
  const counts: Record<string, number> = Object.create(null);
  for (const d of days)
    for (const [k, v] of Object.entries(index[d].keys)) if (!modifiers.has(k)) counts[k] = (counts[k] ?? 0) + v;
  const total = sum(Object.values(counts));
  const shares =
    total && days.every((d) => index[d].keyDataComplete)
      ? Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, (100 * n) / total]))
      : {};
  function sample(metric: Metric, avg = false) {
    const numbers = (avg ? usable : days).flatMap((d) => index[d].values[metric] ?? []);
    return { n: numbers.length, value: numbers.length ? sum(numbers) / (avg ? numbers.length : 1) : null };
  }
  return {
    index,
    dates,
    days,
    usable,
    timed,
    hourly,
    shares,
    sample,
    estimated: usable.filter((d) => index[d].estimated).length,
  };
}
export type Period = ReturnType<typeof period>;
export function profile(p: Period, shortcuts: boolean) {
  const samples = Array.from({ length: 6 }, () => [] as string[]);
  const ratios = Array.from({ length: 6 }, () => [0, 0]);
  const peaks: number[] = [],
    letters: Record<string, number> = {};
  for (const d of p.usable) {
    const { values, keys, observed, observedShortcuts, hours } = p.index[d];
    const add = (i: number, n: number, den = 1) => {
      samples[i].push(d);
      ratios[i][0] += n;
      ratios[i][1] += den;
    };
    if (values.presses != null) add(0, values.presses);
    if (values.cursor != null) add(1, values.cursor);
    if (shortcuts && observed > 0 && values.shortcuts != null) add(2, observedShortcuts, observed);
    if (hours && sum(hours) > 0) {
      peaks.push(hours.indexOf(Math.max(...hours)));
      add(3, 0);
      add(5, sum(hours.slice(0, 5)) + sum(hours.slice(21)), sum(hours));
    }
    if (Object.keys(keys).length) {
      const alphabet = Object.keys(keys).filter((k) => /^[A-Z]$/.test(k));
      for (const k of alphabet) letters[k] = (letters[k] ?? 0) + keys[k];
      add(4, alphabet.filter((k) => keys[k] >= 5).length);
    }
  }
  const modes = Array.from({ length: 24 }, (_, i) => peaks.filter((h) => h === i).length);
  const peak = peaks.length ? modes.indexOf(Math.max(...modes)) : null;
  if (peak != null)
    ratios[3][0] = peaks.filter((h) => Math.abs(h - peak) <= 1 || Math.abs(h - peak) === 23).length;
  const ratio = (i: number) => (samples[i].length >= 5 && ratios[i][1] > 0 ? ratios[i][0] / ratios[i][1] : null);
  const axes = [10000, 150, 0.04, 1, 26].map((scale, i) =>
    ratio(i) == null ? null : Math.round(100 * Math.min(1, ratio(i)! / scale)),
  );
  const [k, m, s, r] = axes,
    night = ratio(5);
  const kind =
    k == null || m == null
      ? "forming"
      : (night ?? 0) >= 0.35 && k >= m && k >= 20
        ? "night"
        : m >= k + 15
          ? "navigator"
          : (s ?? 0) >= 80
            ? "shortcuts"
            : (r ?? 0) >= 80
              ? "rhythm"
              : k >= m + 15
                ? "keyboard"
                : "balanced";
  return {
    kind,
    axes,
    samples,
    ratios,
    peak,
    night,
    top: Object.keys(letters)
      .sort()
      .sort((a, b) => letters[b] - letters[a])[0],
  };
}
export type Milestone = {
  id: string;
  day: string;
  category: number;
  value: number;
  metric?: Metric;
  key?: string;
};
export function milestones(index: DayIndex) {
  const best: Counts = {},
    totals: Counts = {},
    letters = new Set<string>(),
    events: Milestone[] = [];
  let space = 0;
  const goals: Partial<Record<Metric, number[]>> = {
    presses: [1e5, 1e6, 1e7],
    cursor: [1e4, 1e5, 1e6],
    scroll: [1000, 8848.86],
  };
  Object.keys(index)
    .sort()
    .forEach((day, i) => {
      const { values, keys } = index[day];
      for (const metric of ["presses", "cursor", "scroll", "shortcuts"] as const) {
        const n = values[metric];
        if (!n) continue;
        if (n > (best[metric] ?? 0)) {
          if (best[metric]) events.push({ id: metric + day, day, category: 0, value: n, metric });
          best[metric] = n;
        }
        const before = totals[metric] ?? 0;
        totals[metric] = before + n;
        for (const value of goals[metric] ?? [])
          if (before < value && before + n >= value)
            events.push({ id: metric + value, day, category: 1, value, metric });
      }
      if ([7, 30, 100, 365].includes(i + 1)) events.push({ id: "days" + (i + 1), day, category: 2, value: i + 1 });
      const n = keys["空格"] ?? keys.Space ?? 0;
      for (const value of [10000, 100000])
        if (space < value && space + n >= value)
          events.push({ id: "space" + value, day, category: 3, value, key: "空格" });
      space += n;
      const prior = letters.size;
      for (const [k, v] of Object.entries(keys)) if (v > 0 && /^[A-Z]$/.test(k)) letters.add(k);
      if (prior < 26 && letters.size === 26)
        events.push({ id: "letters", day, category: 3, value: 26, key: "A–Z" });
    });
  return events.reverse();
}

export type Practice = {
  version: 1;
  platform: "windows";
  favorites: string[];
  weeks: Record<string, Record<string, number>>;
};
const practiceKey = "practice.windows.v1";
export function loadPractice(): Practice {
  try {
    const p = JSON.parse(localStorage.getItem(practiceKey) ?? "null");
    if (p?.version === 1 && p.platform === "windows" && Array.isArray(p.favorites) && p.weeks) return p;
  } catch {
    /* A damaged preference never changes input aggregates. */
  }
  return { version: 1, platform: "windows", favorites: [], weeks: {} };
}
export function savePractice(p: Practice) {
  const weeks = Object.fromEntries(
    Object.keys(p.weeks)
      .sort()
      .slice(-12)
      .map((k) => [k, p.weeks[k]]),
  );
  localStorage.setItem(practiceKey, JSON.stringify({ ...p, weeks }));
}
export function clearProgress(today: string) {
  const p = loadPractice(),
    week = monday(today);
  savePractice({ ...p, weeks: { [week]: p.weeks[week] ?? {} } });
  localStorage.removeItem("records.read.v1");
  localStorage.removeItem("firstWeek.seen.v1");
  localStorage.removeItem("firstWeek.later.v1");
}
