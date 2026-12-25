import { useMemo, useState } from "react";
import { displayKeyName, t, type ResolvedLang } from "../i18n";
import type { DashboardSnapshot, ShortcutDef } from "../types";
import { computeFunSummary, cursorMeters, formatMeters, formatScrollDetails, recentBeijingDays, topKeys, topShortcuts } from "../utils/metrics";
import { KeyboardHeatmap, type KeyboardLayoutMode } from "./KeyboardHeatmap";

const DISMISSED_RECAP_KEY = "kmr_dismissed_recap_key";

function DistributionIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-9m7 9V4m7 16V8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/></svg>;
}

export function TodayView({
  snapshot,
  catalog,
  lang = "zh",
  onDismissSedentary,
  onOpenReport,
  onOpenAtlas,
  onWeekly,
  onDistribution,
}: {
  snapshot: DashboardSnapshot;
  catalog: ShortcutDef[];
  lang?: ResolvedLang;
  onDismissSedentary?: () => void;
  onOpenReport?: () => void;
  onOpenAtlas?: () => void;
  onWeekly?: (page:"board"|"weekly")=>void;
  onDistribution: (metric:string) => void;
}) {
  const [funExpanded, setFunExpanded] = useState(true);
  const [dismissedRecap, setDismissedRecap] = useState<string>(() => {
    try {
      return localStorage.getItem(DISMISSED_RECAP_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const stats = snapshot.current;
  const meters = cursorMeters(stats, snapshot.estimatedMetersPerPoint);
  const scrollSummary = formatScrollDetails(stats, lang);
  const fun = computeFunSummary([stats], snapshot.estimatedMetersPerPoint);
  const rankedKeys = topKeys(stats, 10);
  const maxKey = rankedKeys[0]?.count ?? 1;
  const shortcutList = topShortcuts(stats.shortcuts, catalog).slice(0, 5);
  const middle = stats.mouseClicks?.middle ?? 0;
  const totalClicks = (stats.mouseClicks?.left ?? 0) + (stats.mouseClicks?.right ?? 0) + middle;
  const unlockedCount = Object.keys(snapshot.unlockedShortcuts).length;
  const catalogTotal = catalog.length || 85;

  const recapPrompt = useMemo(() => {
    const todayStr = snapshot.today;
    const [yStr, mStr, dStr] = todayStr.split("-");
    const year = Number(yStr);
    const month = Number(mStr);
    const dayNum = Number(dStr);
    if (!year || !month || !dayNum) return null;

    // 1st of month in Beijing time -> check last month activity
    if (dayNum === 1) {
      const prevM = month === 1 ? 12 : month - 1;
      const prevY = month === 1 ? year - 1 : year;
      const prevPrefix = `${prevY}-${String(prevM).padStart(2, "0")}`;
      const activePrevMonth = Object.entries(snapshot.days).filter(
        ([k, v]) => k.startsWith(prevPrefix) && v.presses > 0
      ).length;
      const key = `M:${prevPrefix}`;
      if (activePrevMonth >= 3 && dismissedRecap !== key) {
        return {
          key,
          text: t(
            "上月个人键鼠月报已就绪，点击查看完整生物钟与键盘热力图。",
            "Last month's report is ready with your chronotype and keyboard heatmap.",
            lang
          ),
        };
      }
    }

    // Weekday in Beijing time (Sunday=0 .. Saturday=6)
    const bjNow = new Date(Date.now() + 8 * 3600_000);
    const weekday = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
    const bjHour = bjNow.getUTCHours();
    const weekDays = recentBeijingDays(7, todayStr);
    const activeInWindow = weekDays.filter((d) => (snapshot.days[d]?.presses ?? 0) > 0).length;
    const weekKey = `W:${weekDays[0] ?? todayStr}`;
    if (dismissedRecap !== weekKey && activeInWindow >= 3) {
      if (weekday === 5 && bjHour >= 18) {
        return {
          key: weekKey,
          text: t(
            "本周个人键鼠周报已生成，周末前不妨回顾一下本周节奏。",
            "This week's review is ready — inspect your weekly rhythm and heatmap.",
            lang
          ),
        };
      }
      if (weekday === 1) {
        return {
          key: weekKey,
          text: t(
            "上周个人键鼠周报已生成，点击查看最近 7 日总结。",
            "Last week's review is ready — view your 7-day summary.",
            lang
          ),
        };
      }
    }
    return null;
  }, [snapshot.today, snapshot.days, dismissedRecap, lang]);

  const dismissRecapBanner = (key: string) => {
    setDismissedRecap(key);
    try {
      localStorage.setItem(DISMISSED_RECAP_KEY, key);
    } catch {
      // ignore storage failure
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {snapshot.storageWarning && (
        <div className="card" style={{ borderColor: "rgba(234, 88, 12, 0.35)", color: "#ea580c" }}>
          {snapshot.storageWarning}
        </div>
      )}

      {snapshot.sedentaryBannerActive && (
        <div
          className="card row-bar"
          style={{
            background: "rgba(234, 88, 12, 0.10)",
            borderColor: "rgba(234, 88, 12, 0.35)",
          }}
        >
          <span>
            {t(
              `🖐️ 连续输入已达 ${snapshot.settings.goals?.sedentaryMinutesCap ?? 50} 分钟，起身喝口水、活动一下手腕吧。`,
              `🖐️ Continuous input reached ${snapshot.settings.goals?.sedentaryMinutesCap ?? 50} min — take a gentle wrist break.`,
              lang
            )}
          </span>
          <button className="btn" onClick={() => onDismissSedentary?.()}>
            {t("知道了", "Dismiss", lang)}
          </button>
        </div>
      )}

      {recapPrompt && (
        <div
          className="card row-bar"
          style={{
            background: "rgba(var(--primary-rgb), 0.10)",
            borderColor: "rgba(var(--primary-rgb), 0.28)",
          }}
        >
          <span>📄 {recapPrompt.text}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                dismissRecapBanner(recapPrompt.key);
                onOpenReport?.();
              }}
            >
              {t("立即查看", "View", lang)}
            </button>
            <button className="btn" onClick={() => dismissRecapBanner(recapPrompt.key)}>
              {t("关闭", "Dismiss", lang)}
            </button>
          </div>
        </div>
      )}

      {(snapshot.status === "unavailable" || snapshot.inputError) && (
        <div
          className="card"
          style={{
            background: "rgba(220, 38, 38, 0.08)",
            borderColor: "rgba(220, 38, 38, 0.32)",
            color: "#ef4444",
          }}
        >
          <strong>{t("输入监听暂不可用。","Input unavailable. ",lang)}</strong>
          {snapshot.inputError ?? t("请重启应用或检查是否以受限权限运行。","Restart the app or check whether it runs with restricted permissions.",lang)}
        </div>
      )}

      <div className="grid-4">
        <button className="kpi-card accent-primary" data-origin="mostUsed" disabled={!rankedKeys[0]}
          title={t("最常用键的应用分布","Top key by app",lang)} onClick={()=>rankedKeys[0] && onDistribution("key:"+rankedKeys[0].name)}>
          <span className="kpi-title">{t("按键次数", "Key Presses", lang)} {rankedKeys[0] && <DistributionIcon/>}</span>
          <span className="kpi-value">{stats.presses.toLocaleString()}</span>
          <span className="kpi-sub">{fun.fingerWeightText ?? t("今日累计敲击", "Today's total", lang)}</span>
        </button>
        <button className="kpi-card accent-secondary" data-origin="meters" onClick={()=>onDistribution("meters")}>
          <span className="kpi-title">{t("屏幕光标移动", "Screen Cursor Distance", lang)} <DistributionIcon/></span>
          <span className="kpi-value">{formatMeters(meters)}</span>
          <span className="kpi-sub">{fun.trackLapsText ?? t("按显示器物理 DPI 换算", "Scaled by display DPI", lang)}</span>
        </button>
        <button className="kpi-card accent-highlight" data-origin="clicks" onClick={()=>onDistribution("clicks")}>
          <span className="kpi-title">{t("鼠标点击与滚轮", "Clicks & Scroll", lang)} <DistributionIcon/></span>
          <span className="kpi-value">{stats.mouseClicks ? `${totalClicks.toLocaleString()}` : "—"}</span>
          <span className="kpi-sub">
            {stats.mouseClicks
              ? `${t("左", "L", lang)} ${stats.mouseClicks.left} · ${t("右", "R", lang)} ${stats.mouseClicks.right}${middle > 0 ? ` · ${t("中", "M", lang)} ${middle}` : ""}`
              : t("暂无点击记录", "No clicks yet", lang)}
          </span>
          {scrollSummary && (
            <span className="kpi-sub" style={{ marginTop: 2, lineHeight: 1.4 }}>
              {scrollSummary}
            </span>
          )}
        </button>
        <button className="kpi-card accent-tertiary" data-origin="rising" disabled={!fun.darkHorse}
          title={t("黑马键的应用分布","Rising key by app",lang)} onClick={()=>fun.darkHorse && onDistribution("key:"+fun.darkHorse.name)}>
          <span className="kpi-title">{t("今日黑马键", "Dark Horse Key", lang)} {fun.darkHorse && <DistributionIcon/>}</span>
          <span className="kpi-value">
            {fun.darkHorse ? `${displayKeyName(fun.darkHorse.name, lang)} · ${fun.darkHorse.count}` : "—"}
          </span>
          <span className="kpi-sub">{fun.backspaceSummary ?? t("排除退格与空格后的高频键", "Top key excluding Space & Backspace", lang)}</span>
        </button>
      </div>

      {(() => {
        const goals = snapshot.settings.goals;
        if (!goals || goals.dailyPressGoal <= 0) return null;
        const capReached = goals.handCarePressCap > 0 && stats.presses >= goals.handCarePressCap;
        const ratio = Math.min(100, Math.round((stats.presses / goals.dailyPressGoal) * 100));
        return (
          <div
            className="card"
            style={{
              padding: "10px 14px",
              borderColor: capReached ? "rgba(234, 88, 12, 0.35)" : "var(--border)",
            }}
          >
            <div className="row-bar" style={{ marginBottom: 6, fontSize: 12.5 }}>
              <strong style={{ color: capReached ? "#ea580c" : "var(--text)" }}>
                {capReached
                  ? t(`🖐️ 今日已达护手上限（${goals.handCarePressCap.toLocaleString()} 键），建议让手腕休息`, `🖐️ Hand-care cap (${goals.handCarePressCap.toLocaleString()}) reached — take a break`, lang)
                  : t(`🎯 今日轻目标 · 护手上限 ${goals.handCarePressCap.toLocaleString()} 键`, `🎯 Daily Goal · Hand-care cap ${goals.handCarePressCap.toLocaleString()}`, lang)}
              </strong>
              <span style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                {stats.presses.toLocaleString()} / {goals.dailyPressGoal.toLocaleString()} ({ratio}%)
              </span>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: "var(--surface-muted)", overflow: "hidden" }}>
              <div
                style={{
                  width: `${ratio}%`,
                  height: "100%",
                  background: capReached ? "#ea580c" : "var(--primary)",
                }}
              />
            </div>
          </div>
        );
      })()}

      <div className="grid-2">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card">
            <div className="row-bar" style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: 15 }}>今日键盘热力图</strong>
              {fun.peakBurst && (
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  最忙 15 分钟 · {fun.peakBurst.interval} · {fun.peakBurst.presses.toLocaleString()} 键
                </span>
              )}
            </div>
            {Object.keys(stats.keys).length === 0 ? (
              <div style={{ color: "var(--text-muted)", padding: "28px 0", textAlign: "center" }}>
                开启统计并在任意窗口敲击键盘或移动鼠标后，这里会实时点亮热力分布。
              </div>
            ) : (
              <KeyboardHeatmap
                onKey={key=>onDistribution("key:"+key)}
                keys={stats.keys}
                initialLayout={(snapshot.settings.keyboardLayout as KeyboardLayoutMode) || "macbook"}
                lang={lang}
              />
            )}
          </div>

          <div className="card">
            <div
              className="row-bar"
              style={{ cursor: "pointer" }}
              onClick={() => setFunExpanded((v) => !v)}
            >
              <strong>今日趣味洞察</strong>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {funExpanded ? "收起 ▲" : "展开 ▼"}
              </span>
            </div>
            {funExpanded && (
              <div style={{ marginTop: 10, display: "grid", gap: 6, fontSize: 13 }}>
                {fun.darkHorse && (
                  <div className="row-bar">
                    <span style={{ color: "var(--text-muted)" }}>黑马键（除退格/空格）</span>
                    <span>{fun.darkHorse.name} · {fun.darkHorse.count.toLocaleString()} 次</span>
                  </div>
                )}
                {fun.backspaceSummary && (
                  <div className="row-bar">
                    <span style={{ color: "var(--text-muted)" }}>反悔指数</span>
                    <span>{fun.backspaceSummary}</span>
                  </div>
                )}
                {fun.copyPasteSummary && (
                  <div className="row-bar">
                    <span style={{ color: "var(--text-muted)" }}>剪贴板比例</span>
                    <span>{fun.copyPasteSummary}</span>
                  </div>
                )}
                {fun.clickRatioSummary && (
                  <div className="row-bar">
                    <span style={{ color: "var(--text-muted)" }}>左右键比例</span>
                    <span>{fun.clickRatioSummary}</span>
                  </div>
                )}
                {fun.scrollHeightText && (
                  <div className="row-bar">
                    <span style={{ color: "var(--text-muted)" }}>滚轮换算</span>
                    <span>{fun.scrollHeightText}</span>
                  </div>
                )}
                {fun.inputBalanceLabel && (
                  <div className="row-bar">
                    <span style={{ color: "var(--text-muted)" }}>键鼠倾向</span>
                    <span>{fun.inputBalanceLabel}</span>
                  </div>
                )}
                {!fun.darkHorse && !fun.scrollHeightText && (
                  <span style={{ color: "var(--text-muted)" }}>继续使用键盘和鼠标后会自动解锁反差趣味统计。</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card">
            <div className="row-bar" style={{flexWrap:"wrap",gap:6}}>
            <strong style={{ fontSize: 15 }}>{t("常用按键 Top 10","Top 10 keys",lang)}</strong>
            {onWeekly && <span style={{display:"flex",gap:6,flexWrap:"wrap"}}><button className="btn" data-origin="board" onClick={()=>onWeekly("board")}>{t("键帽风云榜","Key charts",lang)}</button>
            <button className="btn" data-origin="weekly" onClick={()=>onWeekly("weekly")}>{t("个人周报","Weekly report",lang)}</button></span>}
            </div>
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 9 }}>
              {rankedKeys.length === 0 ? (
                <span style={{ color: "var(--text-muted)" }}>{t("暂无按键记录","No key counts yet",lang)}</span>
              ) : (
                rankedKeys.map((item) => (
                  <div key={item.name}>
                    <div className="row-bar" style={{ fontSize: 13 }}>
                      <button className="btn" data-origin={"top:"+item.name} onClick={()=>onDistribution("key:"+item.name)}
                        title={t("查看按键分布","View key distribution",lang)}>
                        <DistributionIcon/>
                        {displayKeyName(item.name,lang)}</button>
                      <span style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                        {item.count.toLocaleString()} 次
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.max(4, (item.count / maxKey) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="row-bar">
              <strong style={{ fontSize: 15 }}>常用快捷键</strong>
              <span style={{ fontSize: 12, color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                已解锁 {unlockedCount} / {catalogTotal}
              </span>
            </div>
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              {shortcutList.length === 0 ? (
                <span style={{ color: "var(--text-muted)" }}>暂无快捷键记录（使用 Ctrl/Win/Alt 组合键后将自动累计）</span>
              ) : (
                shortcutList.map((s) => (
                  <div className="row-bar" key={s.def.id} style={{ fontSize: 13 }}>
                    <span>
                      <kbd className="kbd-pill" style={{ marginRight: 6 }}>{s.def.keys}</kbd>
                      {s.def.title}
                    </span>
                    <span style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>{s.count} 次</span>
                  </div>
                ))
              )}
              {onOpenAtlas && (
                <button className="btn" style={{ marginTop: 4 }} onClick={onOpenAtlas}>
                  查看全部 {catalogTotal} 组快捷键图鉴 →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
