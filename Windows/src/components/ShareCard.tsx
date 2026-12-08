import { useRef, useState } from "react";
import type { DashboardSnapshot, ShortcutDef } from "../types";
import { computeFunSummary, cursorMeters, favoriteKeys, formatDayLabel, formatMeters, scrollMeters, topShortcuts } from "../utils/metrics";
import { KeyboardHeatmap } from "./KeyboardHeatmap";

type CardStyle = "classic" | "receipt" | "heatmap";

export function ShareCard({
  snapshot,
  catalog,
  nickname,
}: {
  snapshot: DashboardSnapshot;
  catalog: ShortcutDef[];
  nickname?: string | null;
}) {
  const stats = snapshot.current;
  const meters = cursorMeters(stats, snapshot.estimatedMetersPerPoint);
  const sMeters = scrollMeters(stats);
  const fun = computeFunSummary([stats], snapshot.estimatedMetersPerPoint);
  const fav = favoriteKeys(stats)[0] ?? "";
  const topShortcut = topShortcuts(stats.shortcuts, catalog)[0];

  const [style, setStyle] = useState<CardStyle>("classic");
  const [showKey, setShowKey] = useState(true);
  const [showDarkHorse, setShowDarkHorse] = useState(false);
  const [showShortcut, setShowShortcut] = useState(false);
  const [showNickname, setShowNickname] = useState(false);
  const [showPresses, setShowPresses] = useState(false);
  const [showDistance, setShowDistance] = useState(false);
  const [showScroll, setShowScroll] = useState(false);
  const [showLeftClicks, setShowLeftClicks] = useState(false);
  const [showRightClicks, setShowRightClicks] = useState(false);
  const [showMiddleClicks, setShowMiddleClicks] = useState(false);
  const [showBackspace, setShowBackspace] = useState(false);
  const [showCopyPaste, setShowCopyPaste] = useState(false);
  const [feedback, setFeedback] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const renderPngBlob = async (): Promise<Blob | null> => {
    const canvas = canvasRef.current ?? document.createElement("canvas");
    const scale = 3;
    const width = 440;
    const height = style === "receipt" ? 460 : 380;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(scale, scale);

    if (style === "receipt") {
      ctx.fillStyle = "#fbf8f1";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "#d4d0c5";
      ctx.strokeRect(12, 12, width - 24, height - 24);
      ctx.fillStyle = "#0a66c2";
      ctx.fillRect(150, 28, 140, 22);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("KEYMOUSERANK", width / 2, 43);
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 19px 'Segoe UI', sans-serif";
      ctx.fillText("今日收工小票", width / 2, 74);
      ctx.font = "12px monospace";
      ctx.fillStyle = "#64748b";
      ctx.fillText(
        `${formatDayLabel(snapshot.today)}${showNickname && nickname ? ` · ${nickname}` : ""}`,
        width / 2,
        94
      );
      const lines: [string, string][] = [
        ["总按键次数", `${stats.presses.toLocaleString()} 次`],
        ["光标移动里程", formatMeters(meters)],
      ];
      if (fun.trackLapsText) lines.push(["操场换算", fun.trackLapsText]);
      if (fun.fingerWeightText) lines.push(["按压做功", fun.fingerWeightText]);
      if (showScroll && sMeters > 0) lines.push(["滚轮刷屏", formatMeters(sMeters)]);
      if (showLeftClicks && stats.mouseClicks) lines.push(["左键点击", `${stats.mouseClicks.left} 次`]);
      if (showRightClicks && stats.mouseClicks) lines.push(["右键点击", `${stats.mouseClicks.right} 次`]);
      if (showMiddleClicks && stats.mouseClicks?.middle) lines.push(["中键点击", `${stats.mouseClicks.middle} 次`]);
      if (showKey && fav) lines.push(["最忙单键", `${fav} × ${stats.keys[fav] ?? 0}`]);
      if (showDarkHorse && fun.darkHorse) lines.push(["黑马键", `${fun.darkHorse.name} × ${fun.darkHorse.count}`]);
      if (showShortcut && topShortcut) lines.push(["最常用快捷键", `${topShortcut.def.keys} × ${topShortcut.count}`]);
      if (showBackspace && fun.backspaceSummary) lines.push(["反悔指数", fun.backspaceSummary]);
      if (showCopyPaste && fun.copyPasteSummary) lines.push(["剪贴板", fun.copyPasteSummary]);
      let y = 128;
      for (const [l, r] of lines) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#64748b";
        ctx.font = "12px 'Segoe UI', sans-serif";
        ctx.fillText(l, 32, y);
        ctx.textAlign = "right";
        ctx.fillStyle = "#0f172a";
        ctx.font = "600 12px 'Segoe UI', sans-serif";
        ctx.fillText(r, width - 32, y);
        y += 24;
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, style === "heatmap" ? "#0f172a" : "#e8f2fc");
      grad.addColorStop(1, style === "heatmap" ? "#1e293b" : "#ffffff");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = "center";
      ctx.fillStyle = style === "heatmap" ? "#f8fafc" : "#0f172a";
      ctx.font = "bold 22px 'Segoe UI', sans-serif";
      ctx.fillText(style === "heatmap" ? "今日键盘热力图" : "今日最忙的键", width / 2, 54);
      if (showKey && fav) {
        ctx.font = "bold 42px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#0a66c2";
        ctx.fillText(fav, width / 2, 128);
        ctx.font = "bold 24px 'Segoe UI', sans-serif";
        ctx.fillStyle = style === "heatmap" ? "#e2e8f0" : "#0f172a";
        ctx.fillText(`${(stats.keys[fav] ?? 0).toLocaleString()} 次`, width / 2, 166);
      }
      ctx.font = "14px 'Segoe UI', sans-serif";
      ctx.fillStyle = style === "heatmap" ? "#94a3b8" : "#475569";
      const extras: string[] = [formatDayLabel(snapshot.today)];
      if (showNickname && nickname) extras.push(nickname);
      if (showPresses) extras.push(`总按键 ${stats.presses.toLocaleString()} 次`);
      if (showDistance) extras.push(`光标 ${formatMeters(meters)}`);
      if (showScroll && sMeters > 0) extras.push(`滚轮 ${formatMeters(sMeters)}`);
      if (showLeftClicks && stats.mouseClicks) extras.push(`左键 ${stats.mouseClicks.left}`);
      if (showRightClicks && stats.mouseClicks) extras.push(`右键 ${stats.mouseClicks.right}`);
      if (showMiddleClicks && stats.mouseClicks?.middle) extras.push(`中键 ${stats.mouseClicks.middle}`);
      ctx.fillText(extras.join(" · "), width / 2, 224);
      if (showDarkHorse && fun.darkHorse) {
        ctx.fillText(`黑马键：${fun.darkHorse.name}（${fun.darkHorse.count} 次）`, width / 2, 258);
      }
      ctx.font = "12px monospace";
      ctx.fillText("KeyMouseRank for Windows", width / 2, height - 24);
    }

    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
  };

  const handleDownload = async () => {
    const blob = await renderPngBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `KeyMouseRank-${snapshot.today}.png`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback("已保存 3x 高清分享图");
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 16 }}>
      <div className="card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {(
            [
              ["classic", "经典海报"],
              ["receipt", "收工小票"],
              ["heatmap", "键盘热力图"],
            ] as [CardStyle, string][]
          ).map(([id, label]) => (
            <button key={id} className={`btn ${style === id ? "btn-primary" : ""}`} onClick={() => setStyle(id)}>
              {label}
            </button>
          ))}
        </div>

        {style === "classic" && (
          <div style={{ width: "100%", padding: 24, borderRadius: 12, textAlign: "center", background: "linear-gradient(135deg, #e8f2fc, #fff)", border: "1px solid rgba(10,102,194,0.22)" }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>今日最忙的键</div>
            {showKey && fav ? (
              <>
                <div style={{ fontSize: 34, fontWeight: 800, color: "#0a66c2", margin: "10px 0 4px" }}>{fav}</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{(stats.keys[fav] ?? 0).toLocaleString()} 次</div>
              </>
            ) : (
              <div style={{ color: "#64748b", margin: "16px 0" }}>已隐藏单键展示</div>
            )}
            {showDarkHorse && fun.darkHorse && (
              <div style={{ marginTop: 8, fontSize: 13 }}>黑马键：{fun.darkHorse.name}（{fun.darkHorse.count} 次）</div>
            )}
            {showShortcut && topShortcut && (
              <div style={{ marginTop: 6, fontSize: 13 }}>{topShortcut.def.keys} · {topShortcut.count} 次</div>
            )}
            {showBackspace && fun.backspaceSummary && <div style={{ marginTop: 4, fontSize: 12 }}>{fun.backspaceSummary}</div>}
            {showCopyPaste && fun.copyPasteSummary && <div style={{ marginTop: 4, fontSize: 12 }}>{fun.copyPasteSummary}</div>}
            <div style={{ marginTop: 12, fontSize: 12, color: "#475569" }}>
              {[
                formatDayLabel(snapshot.today),
                showNickname && nickname ? nickname : null,
                showPresses ? `总按键 ${stats.presses}` : null,
                showDistance ? `光标 ${formatMeters(meters)}` : null,
                showScroll && sMeters > 0 ? `滚轮 ${formatMeters(sMeters)}` : null,
                showLeftClicks && stats.mouseClicks ? `左键 ${stats.mouseClicks.left}` : null,
                showRightClicks && stats.mouseClicks ? `右键 ${stats.mouseClicks.right}` : null,
                showMiddleClicks && stats.mouseClicks?.middle ? `中键 ${stats.mouseClicks.middle}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </div>
        )}

        {style === "receipt" && (
          <div style={{ width: "100%", maxWidth: 380, padding: 20, borderRadius: 6, background: "#fbf8f1", border: "1px dashed rgba(0,0,0,0.2)", fontSize: 13 }}>
            <div style={{ textAlign: "center", marginBottom: 12 }}>
              <strong style={{ fontSize: 16 }}>今日收工小票</strong>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                {formatDayLabel(snapshot.today)} {showNickname && nickname ? `· ${nickname}` : ""}
              </div>
            </div>
            <div className="row-bar"><span>总按键次数</span><strong>{stats.presses.toLocaleString()} 次</strong></div>
            <div className="row-bar"><span>光标移动</span><strong>{formatMeters(meters)}</strong></div>
            {showScroll && sMeters > 0 && <div className="row-bar"><span>滚轮刷屏</span><strong>{formatMeters(sMeters)}</strong></div>}
            {showLeftClicks && stats.mouseClicks && <div className="row-bar"><span>左键点击</span><strong>{stats.mouseClicks.left} 次</strong></div>}
            {showRightClicks && stats.mouseClicks && <div className="row-bar"><span>右键点击</span><strong>{stats.mouseClicks.right} 次</strong></div>}
            {showMiddleClicks && stats.mouseClicks?.middle && <div className="row-bar"><span>中键点击</span><strong>{stats.mouseClicks.middle} 次</strong></div>}
            {showKey && fav && <div className="row-bar"><span>最忙单键</span><strong>{fav} × {stats.keys[fav]}</strong></div>}
          </div>
        )}

        {style === "heatmap" && (
          <div style={{ width: "100%", padding: 14, borderRadius: 12, background: "#0f172a", color: "#fff" }}>
            <div className="row-bar" style={{ marginBottom: 8 }}>
              <strong>今日键盘热力图</strong>
              <span style={{ fontSize: 12 }}>{stats.presses.toLocaleString()} 键</span>
            </div>
            <KeyboardHeatmap keys={stats.keys} compact showControls={false} />
          </div>
        )}

        <canvas ref={canvasRef} style={{ display: "none" }} />
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <strong>可选分享字段（扩展项默认关闭）</strong>
        <label><input type="checkbox" checked={showKey} onChange={(e) => setShowKey(e.target.checked)} /> 单键与次数</label>
        <label><input type="checkbox" checked={showDarkHorse} onChange={(e) => setShowDarkHorse(e.target.checked)} /> 黑马键</label>
        <label><input type="checkbox" checked={showShortcut} onChange={(e) => setShowShortcut(e.target.checked)} /> 最常用快捷键</label>
        <label><input type="checkbox" checked={showNickname} disabled={!nickname} onChange={(e) => setShowNickname(e.target.checked)} /> 小组昵称</label>
        <label><input type="checkbox" checked={showPresses} onChange={(e) => setShowPresses(e.target.checked)} /> 按键总次数</label>
        <label><input type="checkbox" checked={showDistance} onChange={(e) => setShowDistance(e.target.checked)} /> 光标移动距离</label>
        <label><input type="checkbox" checked={showScroll} disabled={sMeters <= 0} onChange={(e) => setShowScroll(e.target.checked)} /> 滚轮距离</label>
        <label><input type="checkbox" checked={showLeftClicks} disabled={!stats.mouseClicks} onChange={(e) => setShowLeftClicks(e.target.checked)} /> 左键次数</label>
        <label><input type="checkbox" checked={showRightClicks} disabled={!stats.mouseClicks} onChange={(e) => setShowRightClicks(e.target.checked)} /> 右键次数</label>
        <label><input type="checkbox" checked={showMiddleClicks} disabled={!stats.mouseClicks?.middle} onChange={(e) => setShowMiddleClicks(e.target.checked)} /> 中键次数</label>
        <label><input type="checkbox" checked={showBackspace} onChange={(e) => setShowBackspace(e.target.checked)} /> 退格悔改率</label>
        <label><input type="checkbox" checked={showCopyPaste} onChange={(e) => setShowCopyPaste(e.target.checked)} /> 复制粘贴比</label>

        <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
          <button className="btn btn-primary" onClick={handleDownload}>
            保存 3x 分享图
          </button>
          {feedback && <span style={{ fontSize: 12, color: "#15803d" }}>{feedback}</span>}
        </div>
      </div>
    </div>
  );
}
