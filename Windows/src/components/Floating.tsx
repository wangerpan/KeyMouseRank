import { requestRotation, type Meta } from "./rotationModel";
import { confirmAction } from "./TaskDialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { TrackingStatus } from "../types";
import { normalizeAppearanceId, normalizeThemeId } from "../utils/themes";

export type FloatingMode = "counts" | "buddy" | "both";
type TalkMode = "all" | "some" | "off";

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
  activityPulse?: boolean;
  presses: number;
  meters: number;
  pressGoal: number;
  meterGoal: number;
  reduced: boolean;
  hidden: boolean;
  scale: number;
  talk: TalkMode;
  autoHide: boolean;
}

interface KMRMotionBounds {
  w: number;
  h: number;
}

interface KMRMotionPlace {
  x: number;
  y: number;
  left: boolean;
  right: boolean;
  top: boolean;
  bottom: boolean;
  shared: boolean;
}

type KMRMotionHit = "pat" | "trick" | "stats" | "";

type KMRMotionSignal =
  | "press"
  | "cancel"
  | "pat"
  | "trick"
  | "combo"
  | "jump"
  | "drag"
  | "push"
  | "hide"
  | "land"
  | "reunion"
  | "reset"
  | "wear"
  | "greet"
  | "celebrate"
  | "pat-invite"
  | `game-${string}`
  | "leave";

interface KMRMotionInstance {
  update(data: KMRMotionUpdate): void;
  measure(): KMRMotionBounds;
  place(rect: KMRMotionPlace): void;
  probe(x: number, y: number): KMRMotionHit;
  signal(name: KMRMotionSignal, value?: number): void;
  tucked(): boolean;
  destroy(): void;
}

interface KMRMotionApi {
  mount(host: HTMLElement): KMRMotionInstance;
}

interface SurfaceResponse extends KMRMotionPlace {
  px: number;
  py: number;
  push: number;
  doubleMs: number;
}

type SurfaceOp =
  | { op: "layout"; w: number; h: number }
  | { op: "poll"; hit: boolean }
  | { op: "begin"; x: number; y: number }
  | { op: "move" }
  | { op: "end" }
  | { op: "cancel" };

function sizeToScale(size: number | undefined): number {
  if (size === 0) return 0.86;
  if (size === 2) return 1.2;
  return 1;
}

function normalizeTalkCode(code: number | undefined): number {
  if (code === 1 || code === 2) return code;
  return 0;
}

function codeToTalk(code: number | undefined): TalkMode {
  if (code === 1) return "some";
  if (code === 2) return "off";
  return "all";
}

function parseSurfaceResponse(raw: unknown): SurfaceResponse | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return {
    x: num(r.x, 0),
    y: num(r.y, 0),
    left: Boolean(r.left),
    right: Boolean(r.right),
    top: Boolean(r.top),
    bottom: Boolean(r.bottom),
    shared: Boolean(r.shared),
    px: num(r.px, -1000),
    py: num(r.py, -1000),
    push: Math.max(0, Math.min(1, num(r.push, 0))),
    doubleMs: num(r.doubleMs, 0),
  };
}

function fallbackMeasure(mode: FloatingMode, scale: number): KMRMotionBounds {
  if (mode === "counts") {
    return { w: Math.round(200 * scale), h: Math.round(52 * scale) };
  }
  if (mode === "buddy") {
    return { w: Math.round(128 * scale), h: Math.round(128 * scale) };
  }
  return { w: Math.round(200 * scale), h: Math.round(188 * scale) };
}

function companionSignature(c: SavedCompanion | null): string {
  if (!c) return "";
  const g = c.gear;
  return JSON.stringify([
    g ? [g.id, g.hat, g.neck, g.eyes, g.tone, g.finish] : null,
    c.png ? c.png.length : 0,
    c.png ? c.png.slice(-24) : "",
    c.legend,
  ]);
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
  talk?: number;
  autoHide?: boolean;
};

type Summary = {
  frame:number;
  activityPulse?:boolean;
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
  gear?: CompanionGear | null;
  hold?: boolean;
  immediate?: boolean;
  pinned?: boolean;
  clickThrough?: boolean;
  snapEdge?: boolean;
  reduced?: boolean;
  hidden?: boolean;
  talk?: number;
  autoHide?: boolean;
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

function readLegacyCompanion(): SavedCompanion | null {
  try {
    const saved = JSON.parse(localStorage.getItem("buddy.v1") ?? "null");
    if (!saved || typeof saved !== "object") return null;
    const raw = (saved as { gear?: Partial<CompanionGear> }).gear;
    const gear = raw && validateCompanionGear({
      id:raw.id,
      hat:typeof raw.hat==="string"&&raw.hat.trim()?raw.hat:"none",
      neck:typeof raw.neck==="string"&&raw.neck.trim()?raw.neck:"none",
      eyes:typeof raw.eyes==="string"&&raw.eyes.trim()?raw.eyes:"none",
      tone:Number.isInteger(Number(raw.tone))&&Number(raw.tone)>=0&&Number(raw.tone)<=4?Number(raw.tone):0,
      finish:typeof raw.finish==="number"&&Number.isInteger(raw.finish)&&raw.finish>=0&&raw.finish<=5?raw.finish:0,
    });
    const rawPng = (saved as { png?: unknown }).png;
    const png = typeof rawPng === "string" && rawPng.startsWith("data:image/png;base64,") ? rawPng : null;
    if (!gear && !png) return null;
    return {
      gear:gear??null,
      png,
      legend: String((saved as { legend?: unknown }).legend ?? ""),
    };
  } catch {
    return null;
  }
}

// The main window keeps only the explicit, host-verified fixed look. The
// configured flag allows a schedule without changing that sharing preference.
let fixedLook: SavedCompanion | null = null;
let configured = false;
export function fixedGear() {
  return ("__TAURI_INTERNALS__" in window ? fixedLook : readLegacyCompanion())?.gear;
}
function readSavedCompanion(): SavedCompanion | null {
  if (!("__TAURI_INTERNALS__" in window)) return readLegacyCompanion();
  return fixedLook ?? (configured ? {gear:null,png:null,legend:""} : null);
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

export function useCompanionPortrait(history: number | undefined, blocked:boolean, today?:string) {
  const [portrait, setPortrait] = useState<string>();
  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {setPortrait(readLegacyCompanion()?.png ?? undefined);return}
    let generation=0;
    let live=true;
    const reset=()=>{
      generation++;
      fixedLook=null;
      configured=false;
      setPortrait(undefined);
      window.dispatchEvent(new Event("kmr-outfit"));
    };
    const refresh=async()=>{
      if(!live||blocked||history==null) return;
      const seq=++generation;
      const legacy=readLegacyCompanion();
      try {
        const next=await requestRotation<Meta>("init",undefined,{history,legacy:legacy?.gear,legacyMode:resolveStoredMode(legacy)});
        if(!live||seq!==generation||next.history!==history||next.today!==today)return;
        const gear=next.fixed;
        fixedLook=gear?{gear,png:null,legend:gear.id}:null;
        configured=next.configured;
        window.dispatchEvent(new Event("kmr-outfit"));
        setPortrait(undefined);
        if(!gear)return;
        const {portraitOf}=await import("../studio/loader");
        if(live&&seq===generation)setPortrait(portraitOf(gear));
      }catch{if(live&&seq===generation)reset()}
    };
    reset();
    void refresh();
    const off=[listen("rotation-changed",refresh),listen("rotation-reset",reset)];
    window.addEventListener("kmr-rotation-reset",reset);
    return ()=>{
      live=false;
      generation++;
      window.removeEventListener("kmr-rotation-reset",reset);
      off.forEach(handle=>void handle.then(fn=>fn()));
    };
  }, [history,blocked,today]);
  return blocked?undefined:portrait;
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

const DEFAULT_DOUBLE_CLICK_MS = 280;
const LONG_PRESS_MS = 450;
const DRAG_THRESHOLD_PX = 5;
const POLL_INTERVAL_MS = 33;
const HIDE_PUSH_THRESHOLD = 0.6;

interface ActivePointer {
  pointerId: number;
  startX: number;
  startY: number;
  lastScreenX: number;
  downAt: number;
  lastMoveAt: number;
  hit: "pat" | "trick" | "stats";
  wasTucked: boolean;
  dragging: boolean;
  pressed: boolean;
  lastPush: number;
}

interface ClickChain {
  count: number;
  hit: "pat" | "trick";
  x: number;
  y: number;
  time: number;
}

interface QueuedSurfaceOp {
  op: SurfaceOp;
  onDone?: (res: SurfaceResponse | null) => void;
}

export function FloatingView() {
  const [data, setData] = useState<Summary>();
  const lastFrame = useRef(0);
  const [companion, setCompanion] = useState<SavedCompanion | null>(null);
  const [nativeHidden, setNativeHidden] = useState(false);
  const [docHidden, setDocHidden] = useState(() => document.hidden);
  const [sysDark, setSysDark] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches,
  );
  const [sysReduced, setSysReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const [dragging, setDragging] = useState(false);
  const [motionFailed, setMotionFailed] = useState(false);
  const [fallbackPlace, setFallbackPlace] = useState<KMRMotionPlace>({
    x: 0,
    y: 0,
    left: false,
    right: false,
    top: false,
    bottom: false,
    shared: false,
  });
  const [fallbackBounds, setFallbackBounds] = useState<KMRMotionBounds>({ w: 200, h: 52 });

  const hostRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<KMRMotionInstance | null>(null);
  const motionFailedRef = useRef(false);
  const aliveRef = useRef(true);

  const companionSigRef = useRef<string>(companionSignature(companion));
  const lastVisibleId = useRef<string>();
  const doubleMsRef = useRef(DEFAULT_DOUBLE_CLICK_MS);
  const lastPlaceRef = useRef<KMRMotionPlace | null>(null);
  const lastSurfaceRef = useRef<SurfaceResponse | null>(null);
  const lastLayoutRef = useRef<KMRMotionBounds | null>(null);
  const lastHitRef = useRef(false);
  const pointerNearRef = useRef(false);
  const surfaceInFlightRef = useRef(false);
  const surfaceEpoch = useRef(0);
  const pendingLayoutRef = useRef<KMRMotionBounds | null>(null);
  const gestureQueueRef = useRef<QueuedSurfaceOp[]>([]);
  const draggingRef = useRef(false);
  const downRef = useRef<ActivePointer | null>(null);
  const clickChainRef = useRef<ClickChain | null>(null);
  const statsClickRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const clickTimerRef = useRef<number | null>(null);
  const stateRef = useRef({
    canSignalActivity: false,
    clickThrough: false,
    hasCompanion: false,
    hidden: true,
    mode: "counts" as FloatingMode,
    scale: 1,
  });

  const clearClickTimer = useCallback(() => {
    if (clickTimerRef.current != null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
  }, []);

  const applySurfacePlace = useCallback((res: SurfaceResponse) => {
    lastSurfaceRef.current = res;
    if (res.doubleMs > 0) {
      doubleMsRef.current = Math.max(180, Math.min(600, Math.round(res.doubleMs)));
    }
    const prev = lastPlaceRef.current;
    if (
      prev &&
      prev.x === res.x &&
      prev.y === res.y &&
      prev.left === res.left &&
      prev.right === res.right &&
      prev.top === res.top &&
      prev.bottom === res.bottom &&
      prev.shared === res.shared
    ) {
      return;
    }
    const next: KMRMotionPlace = {
      x: res.x,
      y: res.y,
      left: res.left,
      right: res.right,
      top: res.top,
      bottom: res.bottom,
      shared: res.shared,
    };
    lastPlaceRef.current = next;
    const inst = motionRef.current;
    if (inst && typeof inst.place === "function") {
      inst.place(next);
    } else if (motionFailedRef.current) {
      setFallbackPlace(next);
    }
  }, []);

  const probeAt = useCallback((x: number, y: number): KMRMotionHit => {
    const inst = motionRef.current;
    if (inst && typeof inst.probe === "function") {
      return inst.probe(x, y);
    }
    if (x <= -999 || y <= -999) return "";
    const place = lastPlaceRef.current ?? { x: 0, y: 0 };
    const bounds = lastLayoutRef.current ?? fallbackMeasure(stateRef.current.mode, stateRef.current.scale);
    if (x < place.x || x > place.x + bounds.w || y < place.y || y > place.y + bounds.h) {
      return "";
    }
    if (stateRef.current.mode === "counts") return "stats";
    if (stateRef.current.mode === "both") {
      const statsHeight = Math.round(56 * stateRef.current.scale);
      if (y >= place.y + bounds.h - statsHeight) return "stats";
      const buddyHeight = Math.max(1, bounds.h - statsHeight);
      return y - place.y <= buddyHeight * 0.42 ? "pat" : "trick";
    }
    return y - place.y <= bounds.h * 0.42 ? "pat" : "trick";
  }, []);

  const isTucked = useCallback((): boolean => {
    const inst = motionRef.current;
    if (inst && typeof inst.tucked === "function") {
      return Boolean(inst.tucked());
    }
    return false;
  }, []);

  const flushSurface = useCallback(() => {
    if (!aliveRef.current || surfaceInFlightRef.current) return;
    if (!("__TAURI_INTERNALS__" in window)) return;

    let item: QueuedSurfaceOp | null = null;
    if (gestureQueueRef.current.length > 0) {
      item = gestureQueueRef.current.shift() ?? null;
    } else if (pendingLayoutRef.current && !draggingRef.current && !downRef.current) {
      const nextLayout = pendingLayoutRef.current;
      pendingLayoutRef.current = null;
      item = { op: { op: "layout", w: nextLayout.w, h: nextLayout.h } };
    }
    if (!item) return;

    surfaceInFlightRef.current = true;
    const currentItem = item;
    const epoch=surfaceEpoch.current;
    void invoke<unknown>("floating_control", { action: "surface", surface: currentItem.op })
      .then((raw) => {
        if(epoch!==surfaceEpoch.current)return;
        const res = parseSurfaceResponse(raw);
        if (aliveRef.current && res) {
          applySurfacePlace(res);
        }
        if (aliveRef.current) {
          currentItem.onDone?.(res);
        }
      })
      .catch(() => {
        if (aliveRef.current && epoch===surfaceEpoch.current) {
          currentItem.onDone?.(null);
        }
      })
      .finally(() => {
        surfaceInFlightRef.current = false;
        if (aliveRef.current) {
          flushSurface();
        }
      });
  }, [applySurfacePlace]);

  const enqueueGesture = useCallback(
    (op: SurfaceOp, onDone?: (res: SurfaceResponse | null) => void) => {
      const queue = gestureQueueRef.current;
      if (op.op === "move") {
        const last = queue[queue.length - 1];
        if (last && last.op.op === "move") {
          last.onDone = onDone;
          flushSurface();
          return;
        }
      } else if (op.op === "cancel") {
        while (queue.length > 0 && queue[queue.length - 1]?.op.op === "move") {
          queue.pop();
        }
      }
      queue.push({ op, onDone });
      flushSurface();
    },
    [flushSurface],
  );

  const syncLayout = useCallback(
    (force = false) => {
      const inst = motionRef.current;
      const raw =
        inst && typeof inst.measure === "function"
          ? inst.measure()
          : fallbackMeasure(stateRef.current.mode, stateRef.current.scale);
      const w = Math.max(24, Math.min(2000, Math.round(Number.isFinite(raw.w) ? raw.w : 128)));
      const h = Math.max(24, Math.min(2000, Math.round(Number.isFinite(raw.h) ? raw.h : 128)));
      const prev = lastLayoutRef.current;
      if (!force && prev && prev.w === w && prev.h === h) return;
      const next = { w, h };
      lastLayoutRef.current = next;
      if (motionFailedRef.current) {
        setFallbackBounds(next);
      }
      pendingLayoutRef.current = next;
      flushSurface();
    },
    [flushSurface],
  );

  const notifyPointerAway = useCallback(() => {
    if (pointerNearRef.current) {
      pointerNearRef.current = false;
      probeAt(-1000, -1000);
    }
    lastHitRef.current = false;
  }, [probeAt]);

  const cancelGesture = useCallback(() => {
    clearClickTimer();
    clickChainRef.current = null;
    statsClickRef.current = null;
    const activeDown = downRef.current;
    const wasDragging = draggingRef.current || Boolean(activeDown?.dragging);
    const wasPressed = Boolean(activeDown?.pressed);
    if (!activeDown && !wasDragging) return;
    downRef.current = null;
    if (draggingRef.current) {
      draggingRef.current = false;
      setDragging(false);
    }
    if (wasPressed || wasDragging) {
      motionRef.current?.signal("cancel", 0);
    }
    enqueueGesture({ op: "cancel" });
  }, [clearClickTimer, enqueueGesture]);

  const pollSurface = useCallback(() => {
    if (!aliveRef.current || surfaceInFlightRef.current) return;
    if (
      stateRef.current.hidden ||
      stateRef.current.clickThrough ||
      downRef.current !== null ||
      draggingRef.current ||
      gestureQueueRef.current.length > 0 ||
      pendingLayoutRef.current !== null
    ) {
      return;
    }
    if (!("__TAURI_INTERNALS__" in window)) return;

    surfaceInFlightRef.current = true;
    const hit = lastHitRef.current;
    const epoch=surfaceEpoch.current;
    void invoke<unknown>("floating_control", {
      action: "surface",
      surface: { op: "poll", hit },
    })
      .then((raw) => {
        if (epoch!==surfaceEpoch.current || !aliveRef.current || stateRef.current.hidden || stateRef.current.clickThrough) return;
        const res = parseSurfaceResponse(raw);
        if (!res) return;
        applySurfacePlace(res);
        if (downRef.current !== null || draggingRef.current) return;
        // Keep full-rate hit tests inside the canvas. The outer proximity
        // margin only needs a single leave, including the native away sentinel.
        if (res.px < 0 || res.py < 0 || res.px > window.innerWidth || res.py > window.innerHeight) {
          notifyPointerAway();
        } else {
          pointerNearRef.current = true;
          const nextHit = probeAt(res.px, res.py);
          lastHitRef.current = nextHit !== "";
        }
      })
      .catch(() => {})
      .finally(() => {
        surfaceInFlightRef.current = false;
        if (aliveRef.current) {
          flushSurface();
        }
      });
  }, [applySurfacePlace, flushSurface, notifyPointerAway, probeAt]);

  // Ensure transparent window background across html/body/#root and handle global blur/visibility.
  useEffect(() => {
    aliveRef.current = true;
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const root = document.getElementById("root");
    if (root) root.style.background = "transparent";

    const darkMq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const reducedMq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onDark = () => setSysDark(Boolean(darkMq?.matches));
    const onReduced = () => setSysReduced(Boolean(reducedMq?.matches));
    const onVis = () => {
      setDocHidden(document.hidden);
      if (document.hidden) {
        cancelGesture();
        notifyPointerAway();
      }
    };
    const onBlur = () => {
      cancelGesture();
    };

    darkMq?.addEventListener("change", onDark);
    reducedMq?.addEventListener("change", onReduced);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);

    return () => {
      aliveRef.current = false;
      darkMq?.removeEventListener("change", onDark);
      reducedMq?.removeEventListener("change", onReduced);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      clearClickTimer();
      if (downRef.current || draggingRef.current) {
        downRef.current = null;
        draggingRef.current = false;
        if ("__TAURI_INTERNALS__" in window) {
          void invoke("floating_control", { action: "surface", surface: { op: "cancel" } }).catch(() => {});
        }
      }
    };
  }, [cancelGesture, clearClickTimer, notifyPointerAway]);

  // Mount standalone motion renderer once onto transparent host.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const api = getMotionApi();
    if (!api) {
      motionFailedRef.current = true;
      setMotionFailed(true);
      return;
    }
    try {
      const instance = api.mount(host);
      motionRef.current = instance;
      motionFailedRef.current = false;
      setMotionFailed(false);
      return () => {
        motionRef.current = null;
        instance.destroy();
      };
    } catch {
      motionFailedRef.current = true;
      setMotionFailed(true);
      return undefined;
    }
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "worryCrusher.link" && event.newValue === "off") motionRef.current?.signal("game-start");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Listen to native Tauri events pushed specifically to the floating window.
  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) return;
    let alive = true;
    const unlisteners = Promise.all([
      listen<Summary>("floating-summary", ({ payload }) => {
        if (!alive || !Number.isSafeInteger(payload.frame) || payload.frame<=lastFrame.current) return;
        lastFrame.current=payload.frame;
        document.documentElement.dataset.theme = normalizeThemeId(payload.theme);
        document.documentElement.dataset.appearance = normalizeAppearanceId(payload.appearance);
        setNativeHidden(Boolean(payload.hidden));
        setData(payload);

        // Hold the last drawing through an ordinary gesture, edge snap or
        // native menu. Each subsequent summary supersedes any queued change.
        const gear = validateCompanionGear(payload.gear);
        const next = gear ? {gear, png:null, legend:gear.id} : null;
        const nextSig = companionSignature(next);
        if (nextSig === companionSigRef.current) return;
        if (next && !payload.immediate && (payload.hold || downRef.current || draggingRef.current)) return;
        surfaceEpoch.current++;
        gestureQueueRef.current=[];
        pendingLayoutRef.current=null;
        cancelGesture();
        lastHitRef.current=false;
        lastLayoutRef.current=null;
        companionSigRef.current=nextSig;
        setCompanion(next);
      }),
      listen<number>("floating-hidden", ({ payload }) => {
        if (!alive || !Number.isSafeInteger(payload) || payload<=lastFrame.current) return;
        lastFrame.current=payload;
        setNativeHidden(true);
        surfaceEpoch.current++;
        gestureQueueRef.current=[];
        pendingLayoutRef.current=null;
        setCompanion(null);
        setData(undefined);
        companionSigRef.current="";
        lastVisibleId.current=undefined;
        cancelGesture();
        notifyPointerAway();
      }),
      listen("floating-reset", () => {
        if (!alive) return;
        cancelGesture();
        motionRef.current?.signal("reset", 0);
        syncLayout(true);
      }),
      listen<string>("crusher-cue", ({payload}) => {
        if (!alive) return;
        const state = stateRef.current;
        if (payload === "start" || (state.canSignalActivity && !state.clickThrough &&
            localStorage.getItem("worryCrusher.link") !== "off")) {
          motionRef.current?.signal(`game-${payload}`);
        }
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
  }, [cancelGesture, notifyPointerAway, syncLayout]);

  const hidden = docHidden || nativeHidden || !data || (data.mode==="buddy" && !companion);
  const effectiveMode: FloatingMode = companion ? data?.mode ?? "counts" : data?.mode==="buddy" ? "buddy" : "counts";
  const active = data?.status === "active";
  const rest = Boolean(data?.rest);
  const dark =
    data?.appearance === "dark" || ((data?.appearance ?? "system") === "system" && sysDark);
  const reduced = Boolean(data?.reduced || sysReduced);
  const en = Boolean(data?.en);
  const scale = sizeToScale(data?.size);
  const talk = codeToTalk(data?.talk);
  const autoHide = Boolean(data?.autoHide);
  const clickThrough = Boolean(data?.clickThrough);
  const presses = typeof data?.presses === "number" && Number.isFinite(data.presses) ? data.presses : 0;
  const meters = typeof data?.meters === "number" && Number.isFinite(data.meters) ? data.meters : 0;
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
    clickThrough,
    hasCompanion: Boolean(companion),
    hidden,
    mode: effectiveMode,
    scale,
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
      activityPulse:data?.activityPulse,
      presses,
      meters,
      pressGoal: data?.pressGoal ?? 0,
      meterGoal: data?.meterGoal ?? 0,
      reduced,
      hidden,
      scale,
      talk,
      autoHide,
    });
  }, [
    companion,
    effectiveMode,
    en,
    dark,
    active,
    rest,
    statusText,
    data?.activityPulse ? data.frame : 0,
    presses,
    meters,
    data?.pressGoal,
    data?.meterGoal,
    reduced,
    hidden,
    scale,
    talk,
    autoHide,
  ]);

  // The existing wear animation lasts 870 ms. Never play it on first
  // presentation, a resume, a repeated frame or a same-role outfit change.
  useEffect(() => {
    const id=!hidden && effectiveMode!=="counts" ? companion?.gear?.id : undefined;
    if(id && lastVisibleId.current && id!==lastVisibleId.current && !reduced) {
      motionRef.current?.signal("wear", -1);
    }
    lastVisibleId.current=id;
  }, [companion,hidden,effectiveMode,reduced]);

  // Measure resting visible bounds and bridge to Rust only when layout-affecting props change.
  const hasData = Boolean(data);
  useEffect(() => {
    if (!hasData) return;
    syncLayout(false);
  }, [hasData, companion, effectiveMode, scale, motionFailed, syncLayout]);

  // Pause polling & cancel active interaction when hidden or globally click-through.
  useEffect(() => {
    if (hidden || clickThrough) {
      cancelGesture();
      notifyPointerAway();
      return;
    }
    pollSurface();
    const timer = window.setInterval(pollSurface, POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [hidden, clickThrough, cancelGesture, notifyPointerAway, pollSurface]);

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
        cursor: clickThrough ? "default" : dragging ? "grabbing" : "grab",
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || stateRef.current.clickThrough || stateRef.current.hidden) return;
        if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
        const hit = probeAt(e.clientX, e.clientY);
        if (!hit) return;

        clearClickTimer();
        lastHitRef.current = true;
        pointerNearRef.current = true;
        const tucked = isTucked();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
        const now = performance.now();
        const pressed = hit === "pat" || hit === "trick";
        downRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastScreenX: e.screenX,
          downAt: now,
          lastMoveAt: now,
          hit,
          wasTucked: tucked,
          dragging: false,
          pressed,
          lastPush: 0,
        };
        if (pressed) {
          motionRef.current?.signal("press", 0);
        }
        enqueueGesture({ op: "begin", x: e.clientX, y: e.clientY });
      }}
      onPointerMove={(e) => {
        if (stateRef.current.clickThrough || stateRef.current.hidden) return;
        const down = downRef.current;
        if (!down) return;
        if (down.pointerId !== e.pointerId) return;
        if ((e.buttons & 1) === 0) {
          cancelGesture();
          return;
        }

        const now = performance.now();
        if (!down.dragging) {
          const dist = Math.hypot(e.clientX - down.startX, e.clientY - down.startY);
          if (dist < DRAG_THRESHOLD_PX) return;
          clearClickTimer();
          clickChainRef.current = null;
          statsClickRef.current = null;
          down.dragging = true;
          down.pressed = false;
          draggingRef.current = true;
          setDragging(true);
        }

        const dt = Math.max(8, now - down.lastMoveAt);
        const vx = Math.max(-4, Math.min(4, (e.screenX - down.lastScreenX) / dt));
        down.lastScreenX = e.screenX;
        down.lastMoveAt = now;
        motionRef.current?.signal("drag", vx);
        enqueueGesture({ op: "move" }, (res) => {
          const activeDown = downRef.current;
          if (!res || !activeDown || !activeDown.dragging) return;
          if (stateRef.current.mode === "buddy") {
            const nextPush = res.shared ? 0 : res.push;
            if (
              Math.abs(nextPush - activeDown.lastPush) > 0.005 ||
              (nextPush === 0 && activeDown.lastPush !== 0)
            ) {
              activeDown.lastPush = nextPush;
              motionRef.current?.signal("push", nextPush);
            }
          }
        });
      }}
      onPointerUp={(e) => {
        if (e.button !== 0 || stateRef.current.clickThrough) return;
        const down = downRef.current;
        if (!down || down.pointerId !== e.pointerId) return;
        downRef.current = null;
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore if pointer capture was already released
        }

        if (down.dragging || draggingRef.current) {
          draggingRef.current = false;
          setDragging(false);
          const wasTucked = down.wasTucked;
          const fallbackPush = down.lastPush;
          enqueueGesture({ op: "end" }, (res) => {
            const finalPush = res ? res.push : fallbackPush;
            const isShared = res ? res.shared : Boolean(lastSurfaceRef.current?.shared);
            if (stateRef.current.mode === "buddy" && finalPush >= HIDE_PUSH_THRESHOLD && !isShared) {
              motionRef.current?.signal("hide", finalPush);
            } else if (wasTucked) {
              motionRef.current?.signal("reunion", 0);
            } else {
              motionRef.current?.signal("land", 0);
            }
          });
          return;
        }

        // Not dragged: notify Rust to clear begin state without persisting position.
        enqueueGesture({ op: "end" });

        const now = performance.now();
        const holdMs = Math.max(0, now - down.downAt);
        const dblMs = doubleMsRef.current;

        if (down.hit === "stats") {
          const prev = statsClickRef.current;
          if (prev && now - prev.time <= dblMs && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= 12) {
            statsClickRef.current = null;
            void invoke("floating_open_closet").catch(() => {});
          } else {
            statsClickRef.current = { x: e.clientX, y: e.clientY, time: now };
          }
          return;
        }

        if (down.wasTucked) {
          clickChainRef.current = null;
          motionRef.current?.signal("reunion", 0);
          return;
        }

        if (holdMs >= LONG_PRESS_MS) {
          clickChainRef.current = null;
          motionRef.current?.signal("jump", Math.round(holdMs));
          return;
        }

        // Short tap on pat/trick: cancel press squash while disambiguating single/double/triple click.
        motionRef.current?.signal("cancel", 0);
        const prev = clickChainRef.current;
        const continuing =
          prev !== null &&
          now - prev.time <= dblMs &&
          Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= 12;
        const nextCount = continuing ? prev.count + 1 : 1;

        if (nextCount === 1) {
          clickChainRef.current = { count: 1, hit: down.hit, x: e.clientX, y: e.clientY, time: now };
          clearClickTimer();
          clickTimerRef.current = window.setTimeout(() => {
            clickTimerRef.current = null;
            const pending = clickChainRef.current;
            clickChainRef.current = null;
            if (pending && !draggingRef.current && !downRef.current && !stateRef.current.hidden) {
              const invite = pending.hit === "pat" && localStorage.getItem("worryCrusher.invite") === "on";
              motionRef.current?.signal(invite ? "pat-invite" : pending.hit, 0);
            }
          }, dblMs);
        } else if (nextCount === 2) {
          clickChainRef.current = { count: 2, hit: down.hit, x: e.clientX, y: e.clientY, time: now };
          clearClickTimer();
          const tripleWait = Math.max(180, Math.min(320, Math.round(dblMs * 0.92)));
          clickTimerRef.current = window.setTimeout(() => {
            clickTimerRef.current = null;
            clickChainRef.current = null;
            if (!draggingRef.current && !downRef.current && !stateRef.current.hidden) {
              void invoke("floating_open_closet").catch(() => {});
            }
          }, tripleWait);
        } else {
          clearClickTimer();
          clickChainRef.current = null;
          motionRef.current?.signal("combo", 0);
        }
      }}
      onPointerCancel={(e) => {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore if pointer capture was already released
        }
        cancelGesture();
      }}
      onLostPointerCapture={(e) => {
        if (downRef.current && downRef.current.pointerId === e.pointerId) {
          cancelGesture();
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (stateRef.current.clickThrough || stateRef.current.hidden) return;
        const isMouse = e.button === 2 || e.clientX !== 0 || e.clientY !== 0;
        if (isMouse && !probeAt(e.clientX, e.clientY)) return;
        cancelGesture();
        void invoke("floating_control", {
          action: "menu",
          value: stateRef.current.hasCompanion ? 1 : 0,
        }).catch(() => {});
      }}
      onKeyDown={(e) => {
        if (stateRef.current.clickThrough || stateRef.current.hidden) return;
        if (e.key === "Escape") {
          cancelGesture();
        } else if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          e.preventDefault();
          cancelGesture();
          void invoke("floating_control", {
            action: "menu",
            value: stateRef.current.hasCompanion ? 1 : 0,
          }).catch(() => {});
        } else if ((e.key === "Enter" || e.key === " ") && stateRef.current.mode !== "counts") {
          e.preventDefault();
          motionRef.current?.signal(isTucked() ? "reunion" : "pat", 0);
        }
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
      {motionFailed && !hidden && (
        <div
          style={{
            position: "fixed",
            left: fallbackPlace.x,
            top: fallbackPlace.y,
            width: fallbackBounds.w,
            height: fallbackBounds.h,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            pointerEvents: "none",
            color: dark ? "#f5f7fb" : "#1f2430",
          }}
        >
          {effectiveMode !== "counts" && companion && (
            companion.png ? (
              <img
                src={companion.png}
                alt={companion.legend || (en ? "Companion" : "桌面伙伴")}
                draggable={false}
                style={{
                  maxWidth: Math.round(128 * scale),
                  maxHeight: Math.round(128 * scale),
                  objectFit: "contain",
                  display: "block",
                }}
              />
            ) : (
              <div
                style={{
                  padding: "6px 10px",
                  borderRadius: 12,
                  background: dark ? "rgba(28,32,42,0.88)" : "rgba(255,255,255,0.92)",
                  fontSize: Math.round(13 * scale),
                  fontWeight: 600,
                }}
              >
                {companion.legend || companion.gear?.id || (en ? "Buddy" : "伙伴")}
              </div>
            )
          )}
          {effectiveMode !== "buddy" && (
            <div
              style={{
                width: "100%",
                padding: "6px 10px",
                borderRadius: 12,
                background: dark ? "rgba(24,28,38,0.88)" : "rgba(255,255,255,0.92)",
                boxSizing: "border-box",
                fontSize: Math.round(12 * scale),
                lineHeight: 1.3,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                <span>{en ? `${presses} keys` : `${presses} 键`}</span>
                <span>{en ? `${meters.toFixed(1)} m` : `${meters.toFixed(1)} 米`}</span>
              </div>
              <div style={{ opacity: 0.72, fontSize: Math.round(10 * scale), marginTop: 2 }}>
                {statusText}
              </div>
            </div>
          )}
        </div>
      )}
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
              checked={Boolean(state.autoHide)}
              onChange={(e) => update("auto_hide", Number(e.target.checked))}
            />{" "}
            {t("自动躲藏", "Auto-hide")}
          </label>
          <label>
            {t("对白频率", "Dialogue")}{" "}
            <select
              className="select"
              value={normalizeTalkCode(state.talk)}
              aria-label={t("对白频率", "Dialogue")}
              onChange={(e) => update("talk", +e.target.value)}
            >
              <option value={0}>{t("每次", "Always")}</option>
              <option value={1}>{t("偶尔", "Occasionally")}</option>
              <option value={2}>{t("关闭", "Off")}</option>
            </select>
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
