import "../studio/motion.js";
import { confirmAction } from "./TaskDialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { TrackingStatus } from "../types";
import { normalizeAppearanceId, normalizeThemeId } from "../utils/themes";

export type FloatingMode = "counts" | "buddy" | "both";

export interface CompanionGear {
  id: string;
  hat: string;
  neck: string;
  eyes: string;
  tone: number | string;
  finish: number;
}

interface KMRMotionUpdate {
  gear: CompanionGear | null;
  png: string | null;
  mode: FloatingMode;
  en: boolean;
  dark: boolean;
  active: boolean;
  rest: boolean;
  status: string;
  presses: number;
  meters: number;
  pressGoal: number;
  meterGoal: number;
  reduced: boolean;
  hidden: boolean;
}

type KMRMotionSignal = "greet" | "hover" | "leave" | "drag" | "land" | "celebrate";

interface KMRMotionInstance {
  update(data: KMRMotionUpdate): void;
  signal(name: KMRMotionSignal, value?: number): void;
  destroy(): void;
}

interface KMRMotionApi {
  mount(host: HTMLElement): KMRMotionInstance;
}

function getMotionApi(): KMRMotionApi | undefined {
  const candidate = (globalThis as typeof globalThis & { KMRMotion?: unknown }).KMRMotion;
  if (
    candidate &&
    typeof candidate === "object" &&
    "mount" in candidate &&
    typeof (candidate as KMRMotionApi).mount === "function"
  ) {
    return candidate as KMRMotionApi;
  }
  return undefined;
}

type Options = {
  enabled: boolean;
  size: number;
  pinned: boolean;
  clickThrough: boolean;
  opacity: number;
  mode?: FloatingMode | null;
  snapEdge?: boolean;
  reducedMotion?: boolean;
};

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
  mode?: FloatingMode;
  modeSet?: boolean;
  pinned?: boolean;
  clickThrough?: boolean;
  snapEdge?: boolean;
  reduced?: boolean;
  hidden?: boolean;
};

interface SavedCompanion {
  gear: CompanionGear | null;
  png: string | null;
  legend: string;
}

export function validateCompanionGear(raw: unknown): CompanionGear | null {
  if (!raw || typeof raw !== "object") return null;
  const g = raw as Record<string, unknown>;
  const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
  const rawTone =
    typeof g.tone === "number"
      ? g.tone
      : typeof g.tone === "string" && g.tone.trim().length > 0
        ? Number(g.tone.trim())
        : Number.NaN;
  const tone = Number.isInteger(rawTone) && rawTone >= 0 && rawTone <= 4 ? rawTone : null;
  const finish =
    g.finish === undefined || g.finish === null
      ? 0
      : typeof g.finish === "number" && Number.isInteger(g.finish) && g.finish >= 0 && g.finish <= 5
        ? g.finish
        : null;
  if (
    !nonEmpty(g.id) ||
    !nonEmpty(g.hat) ||
    !nonEmpty(g.neck) ||
    !nonEmpty(g.eyes) ||
    tone === null ||
    finish === null
  ) {
    return null;
  }
  return {
    id: g.id,
    hat: g.hat,
    neck: g.neck,
    eyes: g.eyes,
    tone,
    finish,
  };
}

function readSavedCompanion(): SavedCompanion | null {
  try {
    const saved = JSON.parse(localStorage.getItem("buddy.v1") ?? "null");
    if (!saved || typeof saved !== "object") return null;
    const gear = validateCompanionGear((saved as { gear?: unknown }).gear);
    const rawPng = (saved as { png?: unknown }).png;
    const png = typeof rawPng === "string" && rawPng.startsWith("data:image/png;base64,") ? rawPng : null;
    if (!gear && !png) return null;
    return {
      gear,
      png,
      legend: String((saved as { legend?: unknown }).legend ?? ""),
    };
  } catch {
    return null;
  }
}

export function modeToCode(mode: FloatingMode): number {
  return mode === "counts" ? 0 : mode === "buddy" ? 1 : 2;
}

function resolveStoredMode(companion: SavedCompanion | null): FloatingMode {
  if (!companion) return "counts";
  try {
    const vis = localStorage.getItem("buddy.visible.v1");
    if (vis === "false") return "counts";
    return localStorage.getItem("buddy.only.v1") === "true" ? "buddy" : "both";
  } catch {
    return "both";
  }
}

function writeStoredMode(mode: FloatingMode, dispatch = true) {
  try {
    localStorage.setItem("buddy.visible.v1", String(mode !== "counts"));
    localStorage.setItem("buddy.only.v1", String(mode === "buddy"));
  } catch {
    // Ignore storage errors
  }
  if (dispatch) {
    window.dispatchEvent(new Event("kmr-floating-pref"));
  }
}

export async function enableFloatingAfterOutfitSave(): Promise<void> {
  let buddyOnly = false;
  try {
    buddyOnly = localStorage.getItem("buddy.only.v1") === "true";
  } catch {
    buddyOnly = false;
  }
  const mode: FloatingMode = buddyOnly ? "buddy" : "both";
  writeStoredMode(mode, true);
  if ("__TAURI_INTERNALS__" in window) {
    try {
      await invoke("floating_options", { action: "mode", value: modeToCode(mode) });
      await invoke("floating_options", { action: "show" });
    } catch {
      // Outfit save already succeeded locally; floating panel activation is best-effort.
    }
  }
}

export function useCompanionPortrait(revision: number | string | undefined) {
  const [portrait, setPortrait] = useState<string>();
  useEffect(() => {
    const refresh = () => setPortrait(readSavedCompanion()?.png ?? undefined);
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === "buddy.v1") refresh();
    };
    window.addEventListener("kmr-outfit", refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("kmr-outfit", refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [revision]);
  return portrait;
}

export function CompanionDisplayControl({ en }: { en: boolean }) {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const optionsRef = useRef<Options | null>(null);
  const native = "__TAURI_INTERNALS__" in window;
  useEffect(() => {
    if (!native) return;
    let live = true;
    const recompute = (opts: Options | null) => {
      if (!live) return;
      const companion = readSavedCompanion();
      const mode = !companion ? "counts" : opts?.mode ?? resolveStoredMode(companion);
      setShown(Boolean(opts?.enabled && companion && mode !== "counts"));
    };
    const update = (options: Options) => {
      optionsRef.current = options;
      recompute(options);
    };
    const onPref = () => recompute(optionsRef.current);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("buddy.")) recompute(optionsRef.current);
    };
    void invoke<Options>("floating_options", { action: "get" }).then(update).catch(() => {});
    const off = listen<Options>("floating-settings", (e) => update(e.payload));
    window.addEventListener("kmr-outfit", onPref);
    window.addEventListener("kmr-floating-pref", onPref);
    window.addEventListener("storage", onStorage);
    return () => {
      live = false;
      void off.then((dispose) => dispose());
      window.removeEventListener("kmr-outfit", onPref);
      window.removeEventListener("kmr-floating-pref", onPref);
      window.removeEventListener("storage", onStorage);
    };
  }, [native]);
  if (!native) return null;
  async function show() {
    setBusy(true);
    try {
      let buddyOnly = false;
      try {
        buddyOnly = localStorage.getItem("buddy.only.v1") === "true";
      } catch {
        buddyOnly = false;
      }
      const nextMode: FloatingMode = buddyOnly ? "buddy" : "both";
      writeStoredMode(nextMode, true);
      await invoke("floating_options", { action: "mode", value: modeToCode(nextMode) });
      const next = await invoke<Options>("floating_options", { action: "show" });
      optionsRef.current = next;
      setShown(true);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="btn" disabled={busy || shown} onClick={show}>
      {shown
        ? en
          ? "On desktop"
          : "桌面显示中"
        : failed
          ? en
            ? "Retry"
            : "重试显示"
          : en
            ? "Show on desktop"
            : "在桌面显示"}
    </button>
  );
}

const DOUBLE_CLICK_MS = 280;

export function FloatingView() {
  const [data, setData] = useState<Summary>();
  const [companion, setCompanion] = useState<SavedCompanion | null>(() => readSavedCompanion());
  const [storedMode, setStoredMode] = useState<FloatingMode>(() => resolveStoredMode(readSavedCompanion()));
  const [nativeHidden, setNativeHidden] = useState(false);
  const [docHidden, setDocHidden] = useState(() => document.hidden);
  const [sysDark, setSysDark] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches,
  );
  const [sysReduced, setSysReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const [dragging, setDragging] = useState(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<KMRMotionInstance | null>(null);
  const syncedLegacyRef = useRef(false);
  const lastSummaryModeRef = useRef<FloatingMode | undefined>(undefined);
  const draggingRef = useRef(false);
  const lastNativeDragRef = useRef(0);
  const downRef = useRef<{ pointerId: number; x: number; y: number; time: number; dragging: boolean } | null>(
    null,
  );
  const lastClickRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const lastHoverRef = useRef(Number.NaN);
  const clickTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const stateRef = useRef({ canSignalActivity: false, clickThrough: false, hasCompanion: false });

  const clearClickTimer = useCallback(() => {
    if (clickTimerRef.current != null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
  }, []);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current != null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const endDrag = useCallback(() => {
    clearSettleTimer();
    downRef.current = null;
    if (draggingRef.current) {
      draggingRef.current = false;
      setDragging(false);
      motionRef.current?.signal("land", 0);
    }
  }, [clearSettleTimer]);

  // Ensure transparent window background across html/body/#root.
  useEffect(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const root = document.getElementById("root");
    if (root) root.style.background = "transparent";

    const darkMq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const reducedMq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onDark = () => setSysDark(Boolean(darkMq?.matches));
    const onReduced = () => setSysReduced(Boolean(reducedMq?.matches));
    const onVis = () => setDocHidden(document.hidden);
    const onBlur = () => {
      if (!draggingRef.current) downRef.current = null;
    };

    darkMq?.addEventListener("change", onDark);
    reducedMq?.addEventListener("change", onReduced);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);

    return () => {
      darkMq?.removeEventListener("change", onDark);
      reducedMq?.removeEventListener("change", onReduced);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      clearClickTimer();
      clearSettleTimer();
    };
  }, [clearClickTimer, clearSettleTimer]);

  // Mount standalone motion renderer once onto transparent host.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const api = getMotionApi();
    if (!api) return;
    const instance = api.mount(host);
    motionRef.current = instance;
    return () => {
      motionRef.current = null;
      instance.destroy();
    };
  }, []);

  // Listen to cross-window localStorage updates (outfit saves, mode preferences).
  useEffect(() => {
    const refreshBuddy = () => {
      const next = readSavedCompanion();
      setCompanion(next);
      setStoredMode(resolveStoredMode(next));
    };
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith("buddy.")) {
        refreshBuddy();
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("kmr-outfit", refreshBuddy);
    window.addEventListener("kmr-floating-pref", refreshBuddy);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("kmr-outfit", refreshBuddy);
      window.removeEventListener("kmr-floating-pref", refreshBuddy);
    };
  }, []);

  // Listen to native Tauri events pushed specifically to the floating window.
  useEffect(() => {
    let alive = true;
    const unlisteners = Promise.all([
      listen<Summary>("floating-summary", ({ payload }) => {
        if (!alive) return;
        document.documentElement.dataset.theme = normalizeThemeId(payload.theme);
        document.documentElement.dataset.appearance = normalizeAppearanceId(payload.appearance);
        setNativeHidden(Boolean(payload.hidden));
        setData(payload);

        const curCompanion = readSavedCompanion();
        setCompanion(curCompanion);
        if (!payload.modeSet) {
          const desired = resolveStoredMode(curCompanion);
          setStoredMode(desired);
          if (!syncedLegacyRef.current) {
            syncedLegacyRef.current = true;
            void invoke("floating_control", { action: "sync_mode", value: modeToCode(desired) }).catch(
              () => {},
            );
          }
        } else if (payload.mode) {
          if (!curCompanion && payload.mode !== "counts") {
            lastSummaryModeRef.current = "counts";
            setStoredMode("counts");
            void invoke("floating_control", { action: "sync_mode", value: 0 }).catch(() => {});
          } else {
            if (lastSummaryModeRef.current !== payload.mode) {
              lastSummaryModeRef.current = payload.mode;
              const currentStored = resolveStoredMode(curCompanion);
              if (payload.mode !== currentStored) {
                writeStoredMode(payload.mode, false);
              }
            }
            setStoredMode(payload.mode);
          }
        }
      }),
      listen<boolean>("floating-hidden", ({ payload }) => {
        if (!alive) return;
        setNativeHidden(Boolean(payload));
        if (payload) endDrag();
      }),
      listen<number>("floating-drag", ({ payload }) => {
        if (!alive) return;
        clearClickTimer();
        clearSettleTimer();
        lastNativeDragRef.current = performance.now();
        if (!draggingRef.current) {
          draggingRef.current = true;
          setDragging(true);
        }
        const vx = typeof payload === "number" && Number.isFinite(payload) ? payload : 0;
        motionRef.current?.signal("drag", vx);
      }),
      listen("floating-drag-end", () => {
        if (!alive) return;
        endDrag();
      }),
      listen("floating-celebrate", () => {
        if (!alive) return;
        if (stateRef.current.canSignalActivity) {
          motionRef.current?.signal("celebrate", 0);
        }
      }),
    ]);

    void unlisteners
      .then(() => {
        if (alive) {
          void invoke("floating_control", { action: "ready" }).catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
      void unlisteners.then((fns) => fns.forEach((dispose) => dispose()));
    };
  }, [clearClickTimer, clearSettleTimer, endDrag]);

  const hidden = docHidden || nativeHidden || !data;
  const effectiveMode: FloatingMode = !companion
    ? "counts"
    : data?.modeSet && data.mode
      ? data.mode
      : storedMode;
  const active = data?.status === "active";
  const rest = Boolean(data?.rest);
  const dark =
    data?.appearance === "dark" || ((data?.appearance ?? "system") === "system" && sysDark);
  const reduced = Boolean(data?.reduced || sysReduced);
  const en = Boolean(data?.en);
  const statusText = !data
    ? ""
    : data.status === "paused"
      ? en
        ? "Paused"
        : "已暂停"
      : data.status === "unavailable"
        ? en
          ? "Input unavailable"
          : "统计暂不可用"
        : rest
          ? en
            ? "Time for a break"
            : "可以休息一下了"
          : en
            ? "Today · Local"
            : "本机今日 · 统计中";

  stateRef.current = {
    canSignalActivity: Boolean(active && !rest && !hidden),
    clickThrough: Boolean(data?.clickThrough),
    hasCompanion: Boolean(companion),
  };

  // Push aggregate state & settings into the standalone motion renderer.
  useEffect(() => {
    const inst = motionRef.current;
    if (!inst) return;
    inst.update({
      gear: companion?.gear ?? null,
      png: companion?.gear ? null : (companion?.png ?? null),
      mode: effectiveMode,
      en,
      dark,
      active,
      rest,
      status: statusText,
      presses: typeof data?.presses === "number" && Number.isFinite(data.presses) ? data.presses : 0,
      meters: typeof data?.meters === "number" && Number.isFinite(data.meters) ? data.meters : 0,
      pressGoal: data?.pressGoal ?? 0,
      meterGoal: data?.meterGoal ?? 0,
      reduced,
      hidden,
    });
  }, [
    companion,
    effectiveMode,
    en,
    dark,
    active,
    rest,
    statusText,
    data?.presses,
    data?.meters,
    data?.pressGoal,
    data?.meterGoal,
    reduced,
    hidden,
  ]);

  return (
    <div
      role="application"
      aria-label={en ? "KeyMouseRank floating companion" : "键鼠趣味榜悬浮伙伴"}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        background: "transparent",
        overflow: "hidden",
        userSelect: "none",
        WebkitUserSelect: "none",
        touchAction: "none",
        opacity: hidden ? 0 : (data?.opacity ?? 1),
        cursor: data?.clickThrough ? "default" : dragging ? "grabbing" : "grab",
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || stateRef.current.clickThrough) return;
        clearClickTimer();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
        downRef.current = {
          pointerId: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          time: performance.now(),
          dragging: false,
        };
      }}
      onPointerMove={(e) => {
        if (stateRef.current.clickThrough) return;
        if (draggingRef.current && (e.buttons & 1) === 0) {
          endDrag();
        }
        if (downRef.current && !downRef.current.dragging && (e.buttons & 1) === 0) {
          downRef.current = null;
        }
        const down = downRef.current;
        if (down && !down.dragging && (e.buttons & 1) !== 0) {
          const dx = e.clientX - down.x;
          const dy = e.clientY - down.y;
          if (Math.hypot(dx, dy) > 5) {
            clearClickTimer();
            down.dragging = true;
            draggingRef.current = true;
            setDragging(true);
            try {
              if (e.currentTarget.hasPointerCapture(down.pointerId)) {
                e.currentTarget.releasePointerCapture(down.pointerId);
              }
            } catch {
              // Ignore if pointer capture was already released
            }
            const dt = Math.max(8, performance.now() - down.time);
            const vx = Math.max(-4, Math.min(4, dx / dt));
            motionRef.current?.signal("drag", vx);
            const startedAt = performance.now();
            void getCurrentWindow()
              .startDragging()
              .catch(() => {})
              .finally(() => {
                clearSettleTimer();
                settleTimerRef.current = window.setTimeout(() => {
                  settleTimerRef.current = null;
                  if (draggingRef.current && lastNativeDragRef.current < startedAt) {
                    endDrag();
                  }
                }, 140);
              });
          }
          return;
        }
        if (!draggingRef.current && !down) {
          const rect = e.currentTarget.getBoundingClientRect();
          const normX = Math.max(
            -1,
            Math.min(1, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1),
          );
          if (Number.isNaN(lastHoverRef.current) || Math.abs(normX - lastHoverRef.current) > 0.015) {
            lastHoverRef.current = normX;
            motionRef.current?.signal("hover", normX);
          }
        }
      }}
      onPointerUp={(e) => {
        if (e.button !== 0 || stateRef.current.clickThrough) return;
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore if pointer capture was already released
        }
        if (draggingRef.current || downRef.current?.dragging) {
          endDrag();
          return;
        }
        const down = downRef.current;
        downRef.current = null;
        if (!down) return;
        const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        if (dist <= 5) {
          const now = performance.now();
          const prev = lastClickRef.current;
          if (
            prev &&
            now - prev.time <= DOUBLE_CLICK_MS &&
            Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= 8
          ) {
            clearClickTimer();
            lastClickRef.current = null;
            void invoke("floating_open_closet").catch(() => {});
          } else {
            lastClickRef.current = { time: now, x: e.clientX, y: e.clientY };
            clearClickTimer();
            clickTimerRef.current = window.setTimeout(() => {
              clickTimerRef.current = null;
              if (!draggingRef.current && stateRef.current.canSignalActivity) {
                motionRef.current?.signal("greet", 0);
              }
            }, DOUBLE_CLICK_MS + 20);
          }
        }
      }}
      onPointerCancel={(e) => {
        clearClickTimer();
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore if pointer capture was already released
        }
        if (draggingRef.current || downRef.current?.dragging) {
          endDrag();
        } else {
          downRef.current = null;
        }
      }}
      onPointerLeave={() => {
        if (!draggingRef.current) {
          lastHoverRef.current = Number.NaN;
          motionRef.current?.signal("leave", 0);
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (stateRef.current.clickThrough) return;
        clearClickTimer();
        void invoke("floating_control", {
          action: "menu",
          value: stateRef.current.hasCompanion ? 1 : 0,
        }).catch(() => {});
      }}
    >
      <div
        ref={hostRef}
        style={{
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          background: "transparent",
        }}
      />
    </div>
  );
}

export function FloatingSettings({ en }: { en: boolean }) {
  const [state, setState] = useState<Options>();
  const [companion, setCompanion] = useState<SavedCompanion | null>(() => readSavedCompanion());
  const [mode, setMode] = useState<FloatingMode>(() => resolveStoredMode(readSavedCompanion()));
  const [suggestions, setSuggestions] = useState(() => {
    try {
      return localStorage.getItem("buddy.suggestions.v1") !== "false";
    } catch {
      return true;
    }
  });
  const [error, setError] = useState("");
  const t = (zh: string, english: string) => (en ? english : zh);

  const applyOptions = useCallback((next: Options) => {
    setState(next);
    const curCompanion = readSavedCompanion();
    setCompanion(curCompanion);
    if (next.mode) {
      const effective: FloatingMode = !curCompanion ? "counts" : next.mode;
      if (effective !== resolveStoredMode(curCompanion)) {
        writeStoredMode(effective, false);
      }
      setMode(effective);
    } else {
      setMode(resolveStoredMode(curCompanion));
    }
  }, []);

  const update = useCallback(
    (action: string, value?: number) => {
      setError("");
      void invoke<Options>("floating_options", { action, value })
        .then(applyOptions)
        .catch((e) => setError(String(e)));
    },
    [applyOptions],
  );

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) return;
    update("get");
    const off = listen<Options>("floating-settings", (e) => applyOptions(e.payload));
    const fail = listen("floating-failed", () =>
      setError(
        en ? "Window unavailable. Please retry." : "悬浮窗不可用，请检查后重试。",
      ),
    );
    const refreshLocal = () => {
      const curCompanion = readSavedCompanion();
      setCompanion(curCompanion);
      setMode(resolveStoredMode(curCompanion));
      try {
        setSuggestions(localStorage.getItem("buddy.suggestions.v1") !== "false");
      } catch {
        // Ignore storage errors
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("buddy.")) refreshLocal();
    };
    window.addEventListener("kmr-outfit", refreshLocal);
    window.addEventListener("kmr-floating-pref", refreshLocal);
    window.addEventListener("storage", onStorage);
    return () => {
      void off.then((fn) => fn());
      void fail.then((fn) => fn());
      window.removeEventListener("kmr-outfit", refreshLocal);
      window.removeEventListener("kmr-floating-pref", refreshLocal);
      window.removeEventListener("storage", onStorage);
    };
  }, [en, applyOptions, update]);

  if (!state) return error ? <p role="alert">{error}</p> : null;

  const toggleEnabled = async (enable: boolean) => {
    setError("");
    try {
      if (enable && !state.mode) {
        const desired = resolveStoredMode(readSavedCompanion());
        await invoke<Options>("floating_options", { action: "mode", value: modeToCode(desired) });
      }
      const next = await invoke<Options>("floating_options", { action: enable ? "show" : "hide" });
      applyOptions(next);
    } catch (e) {
      setError(String(e));
    }
  };

  return (
    <section className="card">
      <label>
        <input
          type="checkbox"
          checked={state.enabled}
          onChange={(e) => void toggleEnabled(e.target.checked)}
        />{" "}
        {t("桌面实时悬浮窗", "Live floating window")}
      </label>
      <label>
        <input
          type="checkbox"
          checked={suggestions}
          onChange={(e) => {
            const next = e.target.checked;
            setSuggestions(next);
            try {
              localStorage.setItem("buddy.suggestions.v1", String(next));
            } catch {
              // Ignore storage errors
            }
          }}
        />
        {t("根据最近七天推荐键帽", "Suggest characters from the last 7 days")}
      </label>
      {state.enabled && (
        <label>
          {t("悬浮窗内容", "Window content")}{" "}
          <select
            value={mode}
            onChange={(e) => {
              const nextMode = e.target.value as FloatingMode;
              setMode(nextMode);
              writeStoredMode(nextMode, true);
              update("mode", modeToCode(nextMode));
            }}
          >
            <option value="counts">{t("数字", "Counters")}</option>
            <option value="buddy" disabled={!companion}>
              {t("伙伴", "Buddy")}
            </option>
            <option value="both" disabled={!companion}>
              {t("伙伴与数字", "Both")}
            </option>
          </select>
          {!companion && (
            <small>{t("请先在桌面伙伴中保存搭配。", "Save a companion outfit first.")}</small>
          )}
        </label>
      )}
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
              checked={Boolean(state.snapEdge)}
              onChange={(e) => update("snap", Number(e.target.checked))}
            />{" "}
            {t("边缘吸附", "Snap edges")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={Boolean(state.reducedMotion)}
              onChange={(e) => update("reduced", Number(e.target.checked))}
            />{" "}
            {t("减弱动效", "Reduce motion")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.clickThrough}
              onChange={async (e) => {
                const enable = e.target.checked;
                if (
                  !enable ||
                  (await confirmAction(
                    t("可从托盘取消穿透，重启后自动取消。", "Restore clicks from the tray or restart."),
                    t("开启鼠标穿透", "Enable click through"),
                    t("取消", "Cancel"),
                    false,
                  ))
                ) {
                  update("pass", Number(enable));
                }
              }}
            />{" "}
            {t("鼠标穿透", "Click through")}
          </label>
          <button className="btn" onClick={() => update("reset")}>
            {t("重置位置", "Reset position")}
          </button>
          {state.clickThrough && (
            <button className="btn" onClick={() => update("pass", 0)}>
              {t("取消穿透", "Restore clicks")}
            </button>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
