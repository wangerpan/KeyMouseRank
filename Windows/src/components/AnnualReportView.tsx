import { monday } from "../utils/insights";
import { shiftDay } from "../utils/metrics";
import { useMemo, useRef, useState } from "react";
import { displayKeyName, t, type ResolvedLang } from "../i18n";
import type { DailyActivity, DashboardSnapshot } from "../types";
import { computeFunSummary, cursorMeters, formatMeters, recentBeijingDays, scrollMeters, topKeys } from "../utils/metrics";
import { KeyboardHeatmap } from "./KeyboardHeatmap";

export function AnnualReportView({ snapshot, lang = "zh" }: { snapshot: DashboardSnapshot; lang?: ResolvedLang }) {
  const [period, setPeriod] = useState<"week" | "month" | "year">("year");
  const [mergeExternal, setMergeExternal] = useState(true);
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

  const [year, setYear] = useState(currentYear);
  const [includePeakDates, setIncludePeakDates] = useState(false);
  const [includeChronotype, setIncludeChronotype] = useState(false);
  const [includeDeviceLabel, setIncludeDeviceLabel] = useState(false);
  const [includeScroll, setIncludeScroll] = useState(false);
  const [includeMiddleClicks, setIncludeMiddleClicks] = useState(false);
  const [showMultiDeviceBadge, setShowMultiDeviceBadge] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
  const totalMiddleClicks = records.reduce((s, r) => s + (r.mouseClicks?.middle ?? 0), 0);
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

  const unlockedInYear = Object.values(snapshot.unlockedShortcuts).filter((d) => d.startsWith(yearPrefix)).length;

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

  const exportLongPng = async () => {
    const canvas = canvasRef.current ?? document.createElement("canvas");
    const scale = 3;
    const width = 460;
    const periodHeading =
      period === "week"
        ? t("本周键鼠周报（周一至周日）", "This Week (Mon–Sun)", lang)
        : period === "month"
          ? t(`${monthPrefix} 键鼠月报`, `${monthPrefix} Monthly Report`, lang)
          : t(`${year} 年度键鼠报告`, `${year} Year in Review`, lang);
    const periodBadge =
      period === "week"
        ? `KEYMOUSERANK · WEEKLY REVIEW`
        : period === "month"
          ? `KEYMOUSERANK · ${monthPrefix} MONTHLY REVIEW`
          : `KEYMOUSERANK · ${year} YEAR IN REVIEW`;

    const rows: [string, string][] = [
      [t("累计按键", "Total Keystrokes", lang), t(`${totalPresses.toLocaleString()} 次`, `${totalPresses.toLocaleString()} hits`, lang)],
      [t("光标里程", "Cursor Distance", lang), formatMeters(totalMeters)],
      [
        t("常用按键", "Top Keys", lang),
        top3.slice(0, 3).map((k) => `${displayKeyName(k.name, lang)}(${k.count})`).join("  ") || "—",
      ],
      [t("新解锁快捷键", "Unlocked Shortcuts", lang), `${unlockedInYear}`],
    ];
    if (includeScroll) rows.push([t("滚轮距离", "Scroll Distance", lang), formatMeters(totalScroll)]);
    if (includeMiddleClicks) rows.push([t("中键点击", "Middle Clicks", lang), `${totalMiddleClicks.toLocaleString()}`]);
    if (fun.fingerWeightText) rows.push([t("按压做功", "Finger Work", lang), fun.fingerWeightText]);
    if (fun.trackLapsText) rows.push([t("操场换算", "Track Laps", lang), fun.trackLapsText]);
    if (includeScroll && fun.scrollHeightText) rows.push([t("滚轮换算", "Scroll Eqv.", lang), fun.scrollHeightText]);
    if (includePeakDates && busiest) {
      rows.push([t("最拼的一天", "Busiest Day", lang), `${busiest[0]} (${busiest[1].presses.toLocaleString()})`]);
    }
    if (includeChronotype) {
      const peakH = hourly.indexOf(Math.max(...hourly));
      rows.push([
        t("最高产时段", "Peak Hour", lang),
        `${String(peakH).padStart(2, "0")}:00–${String((peakH + 1) % 24).padStart(2, "0")}:00`,
      ]);
    }

    const height = Math.max(520, 175 + rows.length * 38 + 46);
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale, scale);

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e3a5f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 12px monospace";
    ctx.fillText(periodBadge, 28, 38);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px 'Segoe UI', sans-serif";
    ctx.fillText(periodHeading, 28, 72);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "13px 'Segoe UI', sans-serif";
    const subParts = [
      t(`有效记录 ${yearEntries.length} 天`, `${yearEntries.length} active days`, lang),
      `${persona}`,
      includeDeviceLabel ? snapshot.settings.deviceLabel : null,
      showMultiDeviceBadge && mergeExternal && snapshot.externalDevices.length > 0
        ? t(`已合并 ${snapshot.externalDevices.length + 1} 台设备`, `Merged ${snapshot.externalDevices.length + 1} devices`, lang)
        : null,
    ].filter(Boolean);
    ctx.fillText(subParts.join(" · "), 28, 96);

    let y = 144;
    for (const [label, value] of rows) {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(28, y - 20, width - 56, 32);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px 'Segoe UI', sans-serif";
      ctx.fillText(label, 40, y);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(value, width - 40, y);
      ctx.textAlign = "left";
      y += 38;
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "11px monospace";
    ctx.fillText(
      t("零原始按键 · 纯本机汇总生成 · 3x PNG", "Zero raw keystrokes · Local aggregation · 3x PNG", lang),
      28,
      height - 22
    );

    const slug = period === "week" ? snapshot.today : period === "month" ? monthPrefix : String(year);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `keymouserank-report-${period}-${slug}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMsg(t("已导出 3x 报告长图", "Exported 3x PNG report", lang));
    }, "image/png");
  };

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
              <input type="checkbox" checked={mergeExternal} onChange={(e) => setMergeExternal(e.target.checked)} />
              {t("合并同步设备", "Include Synced Devices", lang)}
            </label>
          )}
          {period === "year" && (
            <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {availableYears.map((y) => (
                <option key={y} value={y}>{y} 年</option>
              ))}
            </select>
          )}
          <button className="btn btn-primary" disabled={yearEntries.length === 0} onClick={exportLongPng}>
            {t("导出 3x 长图", "Export 3x PNG", lang)}
          </button>
        </div>
      </div>

      {exportMsg && <div style={{ fontSize: 12, color: "#15803d" }}>{exportMsg}</div>}

      <div className="card row-bar" style={{ fontSize: 12.5, flexWrap: "wrap", gap: 8 }}>
        <span style={{ color: "var(--text-muted)" }}>{t("导出长图可选字段：", "Export options:", lang)}</span>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <label><input type="checkbox" checked={includeScroll} onChange={(e) => setIncludeScroll(e.target.checked)} /> {t("包含滚轮", "Include Scroll", lang)}</label>
          <label><input type="checkbox" checked={includeMiddleClicks} onChange={(e) => setIncludeMiddleClicks(e.target.checked)} /> {t("包含中键", "Include Middle Click", lang)}</label>
          {snapshot.externalDevices.length > 0 && (
            <label><input type="checkbox" checked={showMultiDeviceBadge} onChange={(e) => setShowMultiDeviceBadge(e.target.checked)} /> {t("标注多设备合并", "Multi-Device Badge", lang)}</label>
          )}
          <label><input type="checkbox" checked={includePeakDates} onChange={(e) => setIncludePeakDates(e.target.checked)} /> {t("最拼具体日期", "Peak Date", lang)}</label>
          <label><input type="checkbox" checked={includeChronotype} onChange={(e) => setIncludeChronotype(e.target.checked)} /> {t("最高产时段", "Peak Hour", lang)}</label>
          <label><input type="checkbox" checked={includeDeviceLabel} onChange={(e) => setIncludeDeviceLabel(e.target.checked)} /> {t("设备名称", "Device Label", lang)}</label>
        </div>
      </div>

      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-title">全年按键</div>
          <div className="kpi-value">{totalPresses.toLocaleString()}</div>
          <div className="kpi-sub">{fun.fingerWeightText ?? `${yearEntries.length} 个活跃日`}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">全年光标里程</div>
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
          <div className="kpi-value">{unlockedInYear} 个</div>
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
                const p = snapshot.days[day]?.presses ?? 0;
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

      <canvas ref={canvasRef} style={{ display: "none" }} />
    </div>
  );
}
