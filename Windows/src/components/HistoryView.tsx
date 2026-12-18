import { viewedMetric } from "../utils/medalActions";
import { useEffect, useMemo, useState } from "react";
import type { DailyActivity, DashboardSnapshot } from "../types";
import { computeFunSummary, cursorMeters, formatContinuousPoints, formatDayLabel, formatMeters, formatScrollDetails, recentBeijingDays, scrollDiscreteNotches, scrollMeters, topKeys } from "../utils/metrics";
import { KeyboardHeatmap } from "./KeyboardHeatmap";

type Metric = "presses" | "distance" | "scroll" | "left" | "right" | "middle" | "active";

export function HistoryView({ snapshot }: { snapshot: DashboardSnapshot }) {
  const [range, setRange] = useState<7 | 30 | 0>(30);
  const [metric, setMetric] = useState<Metric>("presses");
  useEffect(() => viewedMetric(metric, snapshot.today), [metric, snapshot.today]);
  const [selectedDay, setSelectedDay] = useState<string>(snapshot.today);

  const allSortedDays = useMemo(
    () => Object.keys(snapshot.days).filter((d) => d <= snapshot.today).sort(),
    [snapshot.days, snapshot.today]
  );

  const rangeDays = useMemo(() => {
    if (range === 0) return allSortedDays;
    return recentBeijingDays(range, snapshot.today).reverse();
  }, [range, allSortedDays, snapshot.today]);

  const recordsInRange: DailyActivity[] = useMemo(
    () => rangeDays.map((d) => snapshot.days[d]).filter(Boolean),
    [rangeDays, snapshot.days]
  );

  const fun = useMemo(
    () => computeFunSummary(recordsInRange, snapshot.estimatedMetersPerPoint),
    [recordsInRange, snapshot.estimatedMetersPerPoint]
  );

  const metricVal = (rec: DailyActivity | undefined, m: Metric): number => {
    if (!rec) return 0;
    switch (m) {
      case "presses": return rec.presses;
      case "distance": return cursorMeters(rec, snapshot.estimatedMetersPerPoint);
      case "scroll": return scrollMeters(rec);
      case "left": return rec.mouseClicks?.left ?? 0;
      case "right": return rec.mouseClicks?.right ?? 0;
      case "middle": return rec.mouseClicks?.middle ?? 0;
      case "active": return Object.values(rec.rhythm ?? {}).reduce((s, b) => s + b.activeMinutes, 0);
    }
  };

  const chartDays = rangeDays.slice(-30);
  const maxChartVal = Math.max(1, ...chartDays.map((d) => metricVal(snapshot.days[d], metric)));

  // 16-week contribution calendar
  const contribWeeks = useMemo(() => {
    const days112 = recentBeijingDays(112, snapshot.today).reverse();
    const weeks: string[][] = [];
    for (let i = 0; i < days112.length; i += 7) {
      weeks.push(days112.slice(i, i + 7));
    }
    return weeks;
  }, [snapshot.today]);

  const maxContrib = Math.max(
    1,
    ...contribWeeks.flat().map((d) => snapshot.days[d]?.presses ?? 0)
  );

  const detailRecord = snapshot.days[selectedDay];
  const detailKeys = detailRecord ? topKeys(detailRecord, 8) : [];
  const totalPresses = recordsInRange.reduce((s, r) => s + r.presses, 0);
  const totalDist = recordsInRange.reduce((s, r) => s + cursorMeters(r, snapshot.estimatedMetersPerPoint), 0);
  const totalScroll = recordsInRange.reduce((s, r) => s + scrollMeters(r), 0);
  const totalScrollNotches = recordsInRange.reduce((s, r) => s + scrollDiscreteNotches(r.scroll), 0);
  const totalContinuousPoints = recordsInRange.reduce(
    (s, r) => s + (r.scroll?.continuousPoints != null && r.scroll.continuousPoints > 0 ? r.scroll.continuousPoints : 0),
    0
  );
  const scrollSubParts: string[] = [];
  if (totalScrollNotches > 0) {
    scrollSubParts.push(`滚轮 ${totalScrollNotches.toLocaleString()} 格`);
  }
  if (totalContinuousPoints > 0) {
    scrollSubParts.push(`连续滚动 ${formatContinuousPoints(totalContinuousPoints)} 等效点`);
  }
  if (fun.scrollHeightText) {
    scrollSubParts.push(fun.scrollHeightText);
  }
  const scrollSubText = scrollSubParts.length ? scrollSubParts.join(" · ") : "累计垂直/水平滚动";
  const totalClicks = recordsInRange.reduce(
    (s, r) => s + (r.mouseClicks?.left ?? 0) + (r.mouseClicks?.right ?? 0) + (r.mouseClicks?.middle ?? 0),
    0
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="row-bar">
        <div>
          <strong style={{ fontSize: 17 }}>历史统计</strong>
          {snapshot.externalDevices.length > 0 && (
            <span className="badge-platform mac">已合账 {snapshot.externalDevices.length} 台其他设备</span>
          )}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {([7, 30, 0] as const).map((r) => (
            <button
              key={r}
              className={`btn ${range === r ? "btn-primary" : ""}`}
              onClick={() => setRange(r)}
            >
              {r === 7 ? "最近 7 天" : r === 30 ? "最近 30 天" : "全部记录"}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 8 }}>
          <strong>活跃贡献图 · 近 16 周</strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            工作日连胜 {snapshot.streak.currentStreak} 天 · 最长 {snapshot.streak.longestStreak} 天
            {snapshot.streak.weekendBonusDays > 0 ? ` · 周末加练 ${snapshot.streak.weekendBonusDays} 天` : ""}
          </span>
        </div>
        <div className="contrib-grid">
          {contribWeeks.map((week, wi) => (
            <div className="contrib-col" key={wi}>
              {week.map((day) => {
                const p = snapshot.days[day]?.presses ?? 0;
                const alpha = p === 0 ? 0 : Math.min(1, 0.2 + (p / maxContrib) * 0.8);
                return (
                  <div
                    key={day}
                    className="contrib-cell"
                    title={`${day} · ${p.toLocaleString()} 键`}
                    onClick={() => setSelectedDay(day)}
                    style={{
                      background: p === 0 ? "var(--surface-muted)" : `rgba(var(--primary-rgb), ${alpha.toFixed(2)})`,
                      outline: selectedDay === day ? "2px solid var(--highlight)" : undefined,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-title">区间按键</div>
          <div className="kpi-value">{totalPresses.toLocaleString()}</div>
          <div className="kpi-sub">{fun.fingerWeightText ?? `覆盖 ${recordsInRange.length} 天`}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">区间屏幕光标</div>
          <div className="kpi-value">{formatMeters(totalDist)}</div>
          <div className="kpi-sub">{fun.trackLapsText ?? "物理尺寸换算"}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">区间滚轮（估算）</div>
          <div className="kpi-value">{formatMeters(totalScroll)}</div>
          <div className="kpi-sub">{scrollSubText}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">区间点击</div>
          <div className="kpi-value">{totalClicks.toLocaleString()} 次</div>
          <div className="kpi-sub">{fun.clickRatioSummary ?? "左 / 右 / 中键合计"}</div>
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 12 }}>
          <strong>每日趋势（点击柱条查看单日明细）</strong>
          <select className="select" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            <option value="presses">按键次数</option>
            <option value="distance">屏幕光标距离</option>
            <option value="scroll">滚轮距离（估算）</option>
            <option value="left">左键点击</option>
            <option value="right">右键点击</option>
            <option value="middle">中键点击</option>
            <option value="active">活跃分钟</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 120, paddingTop: 10 }}>
          {chartDays.map((d) => {
            const val = metricVal(snapshot.days[d], metric);
            const h = Math.max(3, (val / maxChartVal) * 100);
            const active = d === selectedDay;
            return (
              <div
                key={d}
                title={`${d}: ${metric === "distance" || metric === "scroll" ? formatMeters(val) : val.toFixed(0)}`}
                onClick={() => setSelectedDay(d)}
                style={{
                  flex: 1,
                  height: `${h}%`,
                  background: active ? "var(--highlight)" : "var(--primary)",
                  opacity: val === 0 ? 0.15 : active ? 1 : 0.72,
                  borderRadius: "4px 4px 0 0",
                  cursor: "pointer",
                }}
              />
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
          <strong>单日明细 · {formatDayLabel(selectedDay)}（{selectedDay}）</strong>
          {detailRecord && (
            <span style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.4 }}>
              按键 {detailRecord.presses.toLocaleString()} · 屏幕光标 {formatMeters(cursorMeters(detailRecord, snapshot.estimatedMetersPerPoint))} ·{" "}
              {formatScrollDetails(detailRecord, "zh") ?? `滚轮估算 ${formatMeters(scrollMeters(detailRecord))}`}
            </span>
          )}
        </div>
        {!detailRecord ? (
          <div style={{ color: "var(--text-muted)" }}>当天暂无统计记录。</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <KeyboardHeatmap keys={detailRecord.keys} compact />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
              {detailKeys.map((k) => (
                <div key={k.name} className="row-bar" style={{ padding: "6px 10px", background: "var(--surface-muted)", borderRadius: 8, fontSize: 12 }}>
                  <strong>{k.name}</strong>
                  <span>{k.count.toLocaleString()} 次</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
