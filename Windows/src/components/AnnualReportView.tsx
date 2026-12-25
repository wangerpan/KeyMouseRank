import { ShareCard } from "./ShareCard";
import { monday } from "../utils/insights";
import { shiftDay } from "../utils/metrics";
import { useMemo, useState } from "react";
import { t, type ResolvedLang } from "../i18n";
import type { DailyActivity, DashboardSnapshot } from "../types";
import { computeFunSummary, cursorMeters, formatMeters, recentBeijingDays, scrollMeters, topKeys } from "../utils/metrics";
import { KeyboardHeatmap } from "./KeyboardHeatmap";

export interface ReportScope {
  period:"week"|"month"|"year";
  mergeExternal:boolean;
  year?:number;
}

export function AnnualReportView({ snapshot, scope, setScope, openWeek, lang = "zh" }: {
  scope:ReportScope; setScope:(value:ReportScope)=>void;
  openWeek?:()=>void; snapshot: DashboardSnapshot; lang?: ResolvedLang
}) {
  const {period,mergeExternal}=scope;
  const setPeriod=(value:ReportScope["period"])=>setScope({...scope,period:value});
  const currentYear = Number(snapshot.today.slice(0, 4));
  const sourceDays = mergeExternal ? snapshot.days : snapshot.localDays;
  const availableYears = useMemo(() => {
    const yrs = new Set<number>([currentYear]);
    for (const day of Object.keys(sourceDays)) {
      const y = Number(day.slice(0, 4));
      if (y > 2000 && y <= currentYear) yrs.add(y);
    }
    return [...yrs].sort((a, b) => b - a);
  }, [sourceDays, currentYear]);

  const year = scope.year && availableYears.includes(scope.year) ? scope.year : currentYear;
  const [sharing,setSharing] = useState(false);
  const yearPrefix = `${year}-`;
  const monthPrefix = snapshot.today.slice(0, 7);
  const weekSet = useMemo(() => new Set(recentBeijingDays(7,shiftDay(monday(snapshot.today),6))), [snapshot.today]);
  const yearEntries = useMemo(() => {
    return Object.entries(sourceDays)
      .filter(([d, rec]) => {
        const matchesPeriod =
          period === "week"
            ? weekSet.has(d)
            : period === "month"
              ? d.startsWith(monthPrefix)
              : d.startsWith(yearPrefix);
        return matchesPeriod && (rec.presses > 0 || cursorMeters(rec, snapshot.estimatedMetersPerPoint) > 0);
      })
      .sort(([a], [b]) => a.localeCompare(b));
  }, [sourceDays, period, weekSet, monthPrefix, yearPrefix, snapshot.estimatedMetersPerPoint]);

  const records = useMemo(() => yearEntries.map(([, r]) => r), [yearEntries]);
  const fun = useMemo(() => computeFunSummary(records, snapshot.estimatedMetersPerPoint), [records, snapshot.estimatedMetersPerPoint]);

  const totalPresses = records.reduce((s, r) => s + r.presses, 0);
  const totalMeters = records.reduce((s, r) => s + cursorMeters(r, snapshot.estimatedMetersPerPoint), 0);
  const totalScroll = records.reduce((s, r) => s + scrollMeters(r), 0);
  const combinedKeys = useMemo(() => {
    const out: Record<string, number> = {};
    for (const r of records) {
      for (const [k, v] of Object.entries(r.keys)) {
        out[k] = (out[k] ?? 0) + v;
      }
    }
    return out;
  }, [records]);

  const top3 = useMemo(() => {
    const synthetic: DailyActivity = { presses: totalPresses, distance: 0, keys: combinedKeys, shortcuts: {} };
    return topKeys(synthetic, 5);
  }, [totalPresses, combinedKeys]);

  const hourly = useMemo(() => {
    const bins = new Array<number>(24).fill(0);
    for (const r of records) {
      if (!r.rhythm) continue;
      for (const [slotStr, b] of Object.entries(r.rhythm)) {
        const hour = Math.min(23, Math.floor(Number(slotStr) / 4));
        bins[hour] += b.presses;
      }
    }
    return bins;
  }, [records]);
  const maxHour = Math.max(1, ...hourly);

  const busiest = yearEntries.reduce<[string, DailyActivity] | null>(
    (best, cur) => (!best || cur[1].presses > best[1].presses ? cur : best),
    null
  );
  const lightest = yearEntries.reduce<[string, DailyActivity] | null>(
    (best, cur) => (!best || cur[1].presses < best[1].presses ? cur : best),
    null
  );

  const unlockedInPeriod = Object.values(snapshot.unlockedShortcuts).filter(d => period==="week" ? weekSet.has(d) : d.startsWith(period==="month" ? monthPrefix : yearPrefix)).length;

  const persona = useMemo(() => {
    const night = hourly.slice(21).reduce((a, b) => a + b, 0) + hourly.slice(0, 5).reduce((a, b) => a + b, 0);
    const morning = hourly.slice(6, 12).reduce((a, b) => a + b, 0);
    const all = Math.max(1, hourly.reduce((a, b) => a + b, 0));
    if (night / all >= 0.35) return "深夜键鼠常驻客";
    if (morning / all >= 0.42) return "清晨火力全开派";
    if (totalScroll >= 500) return "滚轮阅览大师";
    if (totalPresses >= 1_000_000) return "百万敲击殿堂";
    return "稳健节奏输出派";
  }, [hourly, totalScroll, totalPresses]);

  // 52-week grid of Beijing year
  const yearWeeks = useMemo(() => {
    const startUtc = Date.UTC(year, 0, 1);
    const endUtc = Date.UTC(year, 11, 31);
    const days: string[] = [];
    for (let t = startUtc; t <= endUtc; t += 86400_000) {
      days.push(new Date(t).toISOString().slice(0, 10));
    }
    const weeks: string[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }
    return weeks;
  }, [year]);
  const maxYearPress = Math.max(1, ...yearEntries.map(([, r]) => r.presses));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="row-bar" style={{ flexWrap: "wrap", gap: 8 }}>
        <div>
          <strong style={{ fontSize: 18 }}>
            {period === "week"
              ? t("本周键鼠周报（周一至周日）", "This Week (Mon–Sun)", lang)
              : period === "month"
                ? t(`${monthPrefix} 键鼠月报`, `${monthPrefix} Monthly Report`, lang)
                : t(`${year} 年度键鼠报告`, `${year} Year in Review`, lang)}
          </strong>
          <span className="badge-platform mac" style={{ marginLeft: 8 }}>{persona}</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <div className="segmented">
            <button className={`seg-btn ${period === "week" ? "active" : ""}`} onClick={() => setPeriod("week")}>
              {t("周报", "Week", lang)}
            </button>
            <button className={`seg-btn ${period === "month" ? "active" : ""}`} onClick={() => setPeriod("month")}>
              {t("月报", "Month", lang)}
            </button>
            <button className={`seg-btn ${period === "year" ? "active" : ""}`} onClick={() => setPeriod("year")}>
              {t("年度", "Year", lang)}
            </button>
          </div>
          {snapshot.externalDevices.length > 0 && (
            <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}>
              <input type="checkbox" checked={mergeExternal} onChange={(e) => setScope({...scope,mergeExternal:e.target.checked})} />
              {t("合并同步设备", "Include Synced Devices", lang)}
            </label>
          )}
          {period === "year" && (
            <select className="select" value={year} onChange={(e) => setScope({...scope,year:Number(e.target.value)})}>
              {availableYears.map((y) => (
                <option key={y} value={y}>{y} 年</option>
              ))}
            </select>
          )}
          {openWeek && <button className="btn" data-origin="weekly" onClick={openWeek}>{t("本机周报","Local week",lang)}</button>}
          <button className="btn btn-primary" disabled={yearEntries.length === 0} onClick={()=>setSharing(true)}>
            {t("分享报告", "Share report", lang)}
          </button>
        </div>
      </div>

      {sharing && <ShareCard snapshot={snapshot} template={period==="year"?"annual":period} year={String(year)}
        merged={mergeExternal} close={()=>setSharing(false)}/>}

      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-title">区间按键</div>
          <div className="kpi-value">{totalPresses.toLocaleString()}</div>
          <div className="kpi-sub">{fun.fingerWeightText ?? `${yearEntries.length} 个活跃日`}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">区间光标里程</div>
          <div className="kpi-value">{formatMeters(totalMeters)}</div>
          <div className="kpi-sub">{fun.trackLapsText ?? "物理尺寸换算"}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">全年滚轮距离</div>
          <div className="kpi-value">{formatMeters(totalScroll)}</div>
          <div className="kpi-sub">{fun.scrollHeightText ?? "累计滚动里程"}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">全年解锁快捷键</div>
          <div className="kpi-value">{unlockedInPeriod} 个</div>
          <div className="kpi-sub">最长工作日连胜 {snapshot.streak.longestStreak} 天</div>
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 8 }}>
          <strong>{year} 年 52 周活跃全图</strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            有效天数 {yearEntries.length} 天
            {busiest && lightest ? ` · 最拼 ${busiest[0]}（${busiest[1].presses.toLocaleString()} 键） vs 最轻松 ${lightest[0]}` : ""}
          </span>
        </div>
        <div className="contrib-grid">
          {yearWeeks.map((week, wi) => (
            <div className="contrib-col" key={wi}>
              {week.map((day) => {
                const p = sourceDays[day]?.presses ?? 0;
                const alpha = p === 0 ? 0 : Math.min(1, 0.2 + (p / maxYearPress) * 0.8);
                return (
                  <div
                    key={day}
                    className="contrib-cell"
                    title={`${day}: ${p.toLocaleString()} 键`}
                    style={{
                      width: 10,
                      height: 10,
                      background: p === 0 ? "var(--surface-muted)" : `rgba(var(--primary-rgb), ${alpha.toFixed(2)})`,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <strong style={{ display: "block", marginBottom: 10 }}>全年键盘磨损热力图</strong>
          <KeyboardHeatmap keys={combinedKeys} compact />
        </div>
        <div className="card">
          <strong>24 小时数字生物钟</strong>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 100, marginTop: 12 }}>
            {hourly.map((val, h) => (
              <div
                key={h}
                title={`${String(h).padStart(2, "0")}:00 · ${val.toLocaleString()} 键`}
                style={{
                  flex: 1,
                  height: `${Math.max(4, (val / maxHour) * 100)}%`,
                  background: val === Math.max(...hourly) && val > 0 ? "var(--highlight)" : "var(--primary)",
                  opacity: val === 0 ? 0.15 : 0.85,
                  borderRadius: "3px 3px 0 0",
                }}
              />
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--text-muted)" }}>
            年度 Top 3 键帽：{top3.map((k) => `${k.name}（${k.count.toLocaleString()}）`).join(" · ") || "暂无"}
          </div>
        </div>
      </div>

    </div>
  );
}
