import { useState } from "react";
import type { DashboardSnapshot, ShortcutDef } from "../types";
import { computeFunSummary, cursorMeters, formatMeters, scrollMeters, topKeys, topShortcuts } from "../utils/metrics";
import { KeyboardHeatmap } from "./KeyboardHeatmap";

export function TodayView({
  snapshot,
  catalog,
  onToggleTracking,
  onOpenAtlas,
}: {
  snapshot: DashboardSnapshot;
  catalog: ShortcutDef[];
  onToggleTracking: () => void;
  onOpenAtlas?: () => void;
}) {
  const [funExpanded, setFunExpanded] = useState(true);
  const stats = snapshot.current;
  const meters = cursorMeters(stats, snapshot.estimatedMetersPerPoint);
  const sMeters = scrollMeters(stats);
  const fun = computeFunSummary([stats], snapshot.estimatedMetersPerPoint);
  const rankedKeys = topKeys(stats, 6);
  const maxKey = rankedKeys[0]?.count ?? 1;
  const shortcutList = topShortcuts(stats.shortcuts, catalog).slice(0, 5);
  const middle = stats.mouseClicks?.middle ?? 0;
  const totalClicks = (stats.mouseClicks?.left ?? 0) + (stats.mouseClicks?.right ?? 0) + middle;
  const unlockedCount = Object.keys(snapshot.unlockedShortcuts).length;
  const catalogTotal = catalog.length || 85;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {snapshot.storageWarning && (
        <div className="card" style={{ borderColor: "rgba(234, 88, 12, 0.35)", color: "#ea580c" }}>
          {snapshot.storageWarning}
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
          <strong>输入监听暂不可用：</strong>
          {snapshot.inputError ?? "未能注册系统全局输入设备，请重启应用或检查是否以受限权限运行。"}
        </div>
      )}

      {snapshot.status === "paused" && (
        <div
          className="card row-bar"
          style={{
            background: "rgba(234, 88, 12, 0.09)",
            borderColor: "rgba(234, 88, 12, 0.28)",
          }}
        >
          <span>当前处于暂停统计状态。开启后仅在内存累计全局键鼠汇总，不落盘原始按键与坐标轨迹。</span>
          <button className="btn btn-primary" onClick={onToggleTracking}>
            开启统计
          </button>
        </div>
      )}

      <div className="grid-4">
        <div className="kpi-card accent-primary">
          <div className="kpi-title">按键次数</div>
          <div className="kpi-value">{stats.presses.toLocaleString()}</div>
          <div className="kpi-sub">{fun.fingerWeightText ?? "今日累计敲击"}</div>
        </div>
        <div className="kpi-card accent-secondary">
          <div className="kpi-title">光标移动</div>
          <div className="kpi-value">{formatMeters(meters)}</div>
          <div className="kpi-sub">{fun.trackLapsText ?? "按显示器物理 DPI 换算"}</div>
        </div>
        <div className="kpi-card accent-highlight">
          <div className="kpi-title">鼠标点击与滚轮</div>
          <div className="kpi-value">{stats.mouseClicks ? `${totalClicks.toLocaleString()} 次` : "—"}</div>
          <div className="kpi-sub">
            {stats.mouseClicks
              ? `左 ${stats.mouseClicks.left} · 右 ${stats.mouseClicks.right}${middle > 0 ? ` · 中 ${middle}` : ""}`
              : "暂无点击记录"}
            {sMeters > 0 ? ` · 滚轮 ${formatMeters(sMeters)}` : ""}
          </div>
        </div>
        <div className="kpi-card accent-tertiary">
          <div className="kpi-title">今日黑马键</div>
          <div className="kpi-value">{fun.darkHorse ? `${fun.darkHorse.name} · ${fun.darkHorse.count}` : "—"}</div>
          <div className="kpi-sub">{fun.backspaceSummary ?? "排除退格与空格后的高频键"}</div>
        </div>
      </div>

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
              <KeyboardHeatmap keys={stats.keys} />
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
            <strong style={{ fontSize: 15 }}>常用按键 Top 6</strong>
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 9 }}>
              {rankedKeys.length === 0 ? (
                <span style={{ color: "var(--text-muted)" }}>暂无按键记录</span>
              ) : (
                rankedKeys.map((item) => (
                  <div key={item.name}>
                    <div className="row-bar" style={{ fontSize: 13 }}>
                      <span style={{ fontWeight: 600 }}>{item.name}</span>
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
