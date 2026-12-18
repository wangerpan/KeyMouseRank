import { useMemo, useState } from "react";
import type { DashboardSnapshot, RhythmBucket } from "../types";
import { t, type ResolvedLang } from "../i18n";
import { cursorMeters, formatScrollDetails, scrollMeters } from "../utils/metrics";
import { computeDayTags } from "../utils/dayTags";

function slotLabel(slot: number): string {
  const mins = slot * 15;
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function RhythmView({ snapshot, lang }: { snapshot: DashboardSnapshot; lang: ResolvedLang }) {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const stats = snapshot.current;
  const rhythm = stats.rhythm ?? {};

  const slots = useMemo(() => {
    const arr: { slot: number; bucket: RhythmBucket }[] = [];
    for (let i = 0; i < 96; i++) {
      const b = rhythm[String(i)] ?? { presses: 0, meters: 0, activeMinutes: 0 };
      arr.push({ slot: i, bucket: b });
    }
    return arr;
  }, [rhythm]);

  const maxPresses = useMemo(() => Math.max(1, ...slots.map((s) => s.bucket.presses)), [slots]);
  const totalActiveMin = useMemo(() => slots.reduce((s, x) => s + x.bucket.activeMinutes, 0), [slots]);
  const peakSlot = useMemo(
    () => slots.reduce((best, cur) => (cur.bucket.presses > best.bucket.presses ? cur : best), slots[0]),
    [slots]
  );

  const cMeters = cursorMeters(stats, snapshot.estimatedMetersPerPoint);
  const sMeters = scrollMeters(stats);
  const scrollSummary = formatScrollDetails(stats, lang);
  const dayTags = useMemo(() => computeDayTags(stats, cMeters, sMeters, lang), [stats, cMeters, sMeters, lang]);

  const goals = snapshot.settings.goals ?? {
    dailyPressGoal: 12000,
    dailyCursorGoalMeters: 150,
    handCarePressCap: 25000,
    sedentaryMinutesCap: 50,
    remindersEnabled: true,
  };
  const capReached = goals.handCarePressCap > 0 && stats.presses >= goals.handCarePressCap;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="grid-3">
        <div className="kpi-card accent-primary">
          <div className="kpi-title">{t("今日活跃时长", "Active Time Today", lang)}</div>
          <div className="kpi-value">
            {totalActiveMin} <span style={{ fontSize: 15, fontWeight: 600 }}>{t("分钟", "min", lang)}</span>
          </div>
          <div className="kpi-sub">
            {t("按 15 分钟节律槽聚合 · 零逐次时间戳", "15-min slots · zero per-event timestamps", lang)}
          </div>
        </div>
        <div className="kpi-card accent-secondary">
          <div className="kpi-title">{t("最高效率时段", "Peak 15-Min Window", lang)}</div>
          <div className="kpi-value">
            {peakSlot && peakSlot.bucket.presses > 0 ? `${slotLabel(peakSlot.slot)}` : "—"}
          </div>
          <div className="kpi-sub">
            {peakSlot && peakSlot.bucket.presses > 0
              ? `${peakSlot.bucket.presses.toLocaleString()} ${t("次按键", "presses", lang)}`
              : t("暂无输入高峰", "No activity yet", lang)}
          </div>
        </div>
        <div className="kpi-card accent-highlight">
          <div className="kpi-title">{t("护手与轻目标状态", "Goal & Hand-Care Status", lang)}</div>
          <div className="kpi-value" style={{ color: capReached ? "#ea580c" : "var(--text)" }}>
            {Math.min(100, Math.round((stats.presses / Math.max(1, goals.dailyPressGoal)) * 100))}%
          </div>
          <div className="kpi-sub">
            {capReached
              ? t(`已达护手上限 (${goals.handCarePressCap.toLocaleString()}) · 建议休息`, "Hand-care cap reached — take a break", lang)
              : `${stats.presses.toLocaleString()} / ${goals.dailyPressGoal.toLocaleString()} ${t("键", "keys", lang)}`}
          </div>
        </div>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="row-bar">
          <strong style={{ fontSize: 15 }}>{t("24 小时数字生物钟（15 分钟粒度）", "24h Biological Clock (15-Min Slots)", lang)}</strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {hoveredSlot !== null
              ? `${slotLabel(hoveredSlot)}–${slotLabel(hoveredSlot + 1)} · ${slots[hoveredSlot].bucket.presses.toLocaleString()} ${t("键", "presses", lang)} · ${slots[hoveredSlot].bucket.activeMinutes} ${t("分", "m", lang)}`
              : t("悬停柱条查看时段聚合计数", "Hover any bar to inspect slot count", lang)}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 2,
            height: 130,
            padding: "10px 6px 4px",
            borderRadius: 10,
            background: "var(--surface-muted)",
          }}
        >
          {slots.map(({ slot, bucket }) => {
            const pct = bucket.presses > 0 ? Math.max(6, Math.round((bucket.presses / maxPresses) * 100)) : 3;
            const bg =
              bucket.presses === 0
                ? "var(--border)"
                : bucket.presses / maxPresses > 0.72
                  ? "var(--highlight)"
                  : bucket.presses / maxPresses > 0.35
                    ? "var(--secondary)"
                    : "var(--primary)";
            return (
              <div
                key={slot}
                onMouseEnter={() => setHoveredSlot(slot)}
                onMouseLeave={() => setHoveredSlot(null)}
                style={{
                  flex: 1,
                  height: `${pct}%`,
                  background: bg,
                  borderRadius: "3px 3px 0 0",
                  cursor: "pointer",
                  opacity: hoveredSlot === slot ? 0.75 : 1,
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-muted)" }}>
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>24:00</span>
        </div>
        {scrollSummary && (
          <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.4 }}>
            {t("今日滚动：", "Today's scroll: ", lang)}
            {scrollSummary}
          </div>
        )}
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <strong style={{ fontSize: 15 }}>{t("今日画像标签（DayTags）", "Daily Portrait Tags (DayTags)", lang)}</strong>
        {dayTags.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
            {t("再积累一点输入即可点亮今日画像标签。", "Record a little more activity to unlock today's tags.", lang)}
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {dayTags.map((tag) => (
              <div
                key={tag.id}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid var(--border)",
                  background: "var(--surface-muted)",
                  minWidth: 180,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13 }}>{tag.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{tag.reason}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
