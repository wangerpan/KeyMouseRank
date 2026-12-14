import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { TrackingStatus } from "../types";
import { normalizeAppearanceId, normalizeThemeId } from "../utils/themes";

type Options = { enabled: boolean; size: number; pinned: boolean; clickThrough: boolean; opacity: number };
type Summary = {
  en: boolean;
  status: TrackingStatus;
  size: number;
  opacity: number;
  theme: string;
  appearance: string;
  presses: number | null;
  meters: number | null;
  pressGoal: number;
  meterGoal: number;
  rest: boolean;
};

export function FloatingView() {
  const [data, setData] = useState<Summary>();
  useEffect(() => {
    document.body.style.background = "transparent";
    const cancel = listen<Summary>("floating-summary", ({ payload }) => {
      document.documentElement.dataset.theme = normalizeThemeId(payload.theme);
      document.documentElement.dataset.appearance = normalizeAppearanceId(payload.appearance);
      setData(payload);
    });
    return () => {
      void cancel.then((dispose) => dispose());
    };
  }, []);
  if (!data) return null;
  const t = (zh: string, en: string) => (data.en ? en : zh);
  const title =
    data.status === "paused"
      ? t("已暂停", "Paused")
      : data.status === "unavailable"
        ? t("统计暂不可用", "Input unavailable")
        : data.rest
          ? t("可以休息一下了", "Time for a break")
          : t("本机今日 · 统计中", "Today · Local");
  return (
    <div
      className="floating-readout"
      style={{ opacity: data.opacity, fontSize: [13, 15, 18][data.size] }}
      onMouseDown={(e) => {
        if (e.button === 0) void getCurrentWindow().startDragging();
      }}
    >
      <small>{title}</small>
      {data.presses != null && data.meters != null && (
        <div>
          <div>
            {data.presses.toLocaleString()} {t("键", "keys")}
            {data.pressGoal > 0 && <progress value={data.presses} max={data.pressGoal} />}
          </div>
          <div>
            {data.meters.toFixed(1)} m{data.meterGoal > 0 && <progress value={data.meters} max={data.meterGoal} />}
          </div>
        </div>
      )}
    </div>
  );
}

export function FloatingSettings({ en }: { en: boolean }) {
  const [state, setState] = useState<Options>(),
    [error, setError] = useState("");
  const t = (zh: string, english: string) => (en ? english : zh);
  const update = (action: string, value?: number) => {
    setError("");
    void invoke<Options>("floating_options", { action, value })
      .then(setState)
      .catch((e) => setError(String(e)));
  };
  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) return;
    update("get");
    const off = listen<Options>("floating-settings", (e) => setState(e.payload));
    const fail = listen("floating-failed", () =>
      setError(t("悬浮窗不可用，请检查后重试。", "Window unavailable. Please retry.")),
    );
    return () => {
      void off.then((fn) => fn());
      void fail.then((fn) => fn());
    };
  }, [en]);
  if (!state) return error ? <p role="alert">{error}</p> : null;
  return (
    <section className="card">
      <label>
        <input
          type="checkbox"
          checked={state.enabled}
          onChange={(e) => update(e.target.checked ? "show" : "hide")}
        />{" "}
        {t("桌面实时悬浮窗", "Live floating window")}
      </label>
      {state.enabled && (
        <div className="grow-row">
          <select
            className="select"
            value={state.size}
            aria-label={t("大小", "Size")}
            onChange={(e) => update("size", +e.target.value)}
          >
            {[t("紧凑", "Small"), t("标准", "Regular"), t("宽松", "Large")].map((v, i) => (
              <option key={i} value={i}>
                {v}
              </option>
            ))}
          </select>
          <label>
            {t("透明度", "Opacity")}{" "}
            <input
              type="range"
              min="0.5"
              max="1"
              step="0.01"
              value={state.opacity}
              onChange={(e) => update("opacity", +e.target.value)}
            />{" "}
            {Math.round(100 * state.opacity)}%
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.pinned}
              onChange={(e) => update("pin", Number(e.target.checked))}
            />{" "}
            {t("置顶", "Pin")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.clickThrough}
              onChange={(e) => {
                if (
                  !e.target.checked ||
                  window.confirm(
                    t(
                      "可从托盘取消穿透，重启后自动取消。确定启用？",
                      "Restore clicks from the tray or restart. Enable click through?",
                    ),
                  )
                )
                  update("pass", Number(e.target.checked));
              }}
            />{" "}
            {t("鼠标穿透", "Click through")}
          </label>
          <button className="btn" onClick={() => update("reset")}>
            {t("重置位置", "Reset position")}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
