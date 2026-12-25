import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { acknowledgePrivacyWipe } from "./components/Privacy";
import { TaskDialog } from "./components/TaskDialog";

interface Summary {
  today: string;
  revision: number;
  protected: boolean;
  fault: string;
  paused: boolean;
  showPause: boolean;
  hotkey: boolean;
  wipeReceipt?: string;
  unconfirmedRemovals?: number;
  groups?: Array<{sharing?: boolean; privacy: {blocked: boolean; identityVerified: boolean; staleLeave: boolean; pending: unknown[];
    unsaved?: boolean; remote?: {sharing?: boolean; challengeSharing?: boolean; sharePlatform?: boolean} | null}}>;
}

const native = "__TAURI_INTERNALS__" in window;
const request = (action: string, data: object = {}) =>
  invoke<Summary>("privacy_request", {request: {action, page:"summary", ...data}});

// Do not make sensitive fields interactive until the native input gate is closed.
// Serialize transitions so a delayed unmount cannot re-enable input on another form.
let transitions = Promise.resolve();
let guards = 0;
export function useSensitive(active: boolean) {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    if (!active || !native) { setReady(!native); return; }
    let alive = true;
    guards++;
    transitions = transitions.then(async () => {
      if (!alive) return;
      await request("sensitive", {value:true});
      if (alive) setReady(true);
    }).catch(() => { if (alive) setReady(false); });
    return () => {
      alive = false;
      guards--;
      transitions = transitions.then(async () => {
        if (!guards) await request("sensitive", {value:false});
      }).catch(() => {});
    };
  }, [active]);
  return !active || ready;
}

export function usePrivacy(conceal: () => void, open: (page?:"weekly"|"tasks",id?:string) => void) {
  const [state, setState] = useState<Summary | undefined>(native ? undefined :
    {today:"",revision:0,protected:false,fault:"preview",paused:true,showPause:false,hotkey:false});
  const [pauseOpen, setPauseOpen] = useState(false);
  const [error, setError] = useState(false);
  const sequence = useRef(0);
  const current = useRef(state);
  current.current = state;
  const callbacks = useRef({conceal, open});
  callbacks.current = {conceal, open};
  function cover(sessionLocked = false) {
    sequence.current++;
    document.querySelectorAll<HTMLDialogElement>("dialog[open]").forEach(dialog => dialog.close("cancelled"));
    setPauseOpen(false);
    callbacks.current.conceal();
    // A session boundary must never flash presentation controls while the native read is pending.
    setState(previous => previous && {...previous, protected:true,
      fault: sessionLocked ? "locked" : previous.fault});
  }
  async function run(action: string, data: object = {}) {
    if (action === "hide") cover();
    if (!native) {
      if (action === "endShow") setState(value=>value && {...value,protected:false});
      else if (action !== "hide") setError(true);
      return;
    }
    const seq = ++sequence.current;
    try {
      const next = await request(action, data);
      if (seq !== sequence.current) return;
      if (next.wipeReceipt) await acknowledgePrivacyWipe(next);
      if (seq !== sequence.current) return;
      if (next.protected && !current.current?.protected) cover(next.fault === "locked");
      setState(next);
      setError(false);
    } catch {
      if (seq === sequence.current) setError(true);
    }
  }
  useEffect(() => {
    if (!native) return;
    const read = () => void run("read");
    const listeners = [
      listen("privacy-hidden", () => {cover(); read();}),
      listen("privacy-session-locked", () => {cover(true); read();}),
      listen("privacy-dismissed", () => {
        document.querySelectorAll<HTMLDialogElement>("dialog[open]").forEach(dialog=>dialog.close("cancelled"));
        callbacks.current.conceal();
        setPauseOpen(false);
        void request("cancelPick").catch(()=>{});
      }),
      listen("privacy-changed", read),
      listen<string>("week-hide", e => {
        if (e.payload==="hide" || (e.payload==="hideShortcut" && current.current?.hotkey)) void run("hide");
      }),
      listen<string|null>("open-stopwatch", e => {
        if (current.current && !current.current.protected) callbacks.current.open("tasks",e.payload??undefined);
      }),
      listen("open-weekly", () => { if (current.current && !current.current.protected) callbacks.current.open("weekly"); }),
      listen("open-privacy", () => { if (!current.current?.protected) callbacks.current.open(); }),
      listen("friends-updated", read)
    ];
    const key = (event: KeyboardEvent) => {
      if (!current.current?.protected && current.current?.hotkey && event.code === "KeyH" &&
          event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        event.stopImmediatePropagation();
        void run("hide");
      }
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("focus", read);
    read();
    return () => {
      sequence.current++;
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("focus", read);
      listeners.forEach(p => void p.then(stop => stop()));
    };
  }, []);
  function pause() {
    if (state?.paused && state.fault && state.fault!=="permission") callbacks.current.open();
    else if (state?.paused) void run("resume");
    else setPauseOpen(true);
  }
  return {state, run, error, pause, pauseOpen, setPauseOpen};
}

export function PrivacyCover({guard, en, total}: {
  guard: ReturnType<typeof usePrivacy>; en: boolean; total: number
}) {
  const [frozen, setFrozen] = useState<number | null>(total);
  const [confirm, setConfirm] = useState(false);
  const locked = guard.state?.fault === "locked";
  useLayoutEffect(() => {
    if (locked) {setFrozen(total); setConfirm(false);}
  },[locked,total]);
  const {state, run} = guard;
  const t = (zh: string, english: string) => en ? english : zh;
  if (!state || state.fault === "locked") return <main aria-live="polite">{t("隐私保护中","Privacy protected")}</main>;
  const items = state.groups?.reduce((count,g) => count + g.privacy.pending.length,0);
  const unknown = state.groups?.filter(({privacy: p,sharing}) => !p.identityVerified || p.staleLeave || p.blocked || p.unsaved ||
    (!sharing && p.remote?.sharing === true && p.pending.length === 0) ||
    p.remote?.sharing == null || p.remote.challengeSharing == null || p.remote.sharePlatform == null).length;
  return <main style={{minHeight:"100vh",display:"grid",placeContent:"center",justifyItems:"center",gap:15}}>
    <h1>{t("演示保护中","Presentation protection")}</h1>
    <p>{(frozen ?? total).toLocaleString()} {frozen === null ? t("次按键 · 实时更新","key presses · live") :
      t("次按键 · 显示已冻结","key presses · display frozen")}</p>
    <button className="btn" onClick={()=>setFrozen(frozen === null ? total : null)}>
      {frozen === null ? t("冻结显示数字","Freeze display") : t("实时更新数字","Show live total")}
    </button>
    <strong role="status">{state.fault ? t("保护状态待核对","Review protection") : state.paused ?
      t("当前未新增统计","Counting paused") : t("统计仍在继续","Counting continues")}</strong>
    <p>{t("待撤回","Pending")} {items ?? "—"} · {t("待核对","To review")} {unknown ?? "—"} · {t("未确认移除","Unconfirmed")} {state.unconfirmedRemovals ?? "—"}</p>
    {!state.showPause && <button className="btn" onClick={()=>void run("showPause",{value:true})}>{t("同时暂停全部","Pause counting too")}</button>}
    <button className="btn" onClick={()=>setConfirm(true)}>{t("退出演示保护","End protection")}</button>
    <small>{t("仅遮挡本应用，不影响其他窗口或已导出的文件。","Only protects this app. Other apps and saved files remain visible.")}</small>
    {confirm && <TaskDialog label={t("退出演示保护","End protection")} cancel={()=>setConfirm(false)}>
      <strong>{t("退出保护并返回匿名首页？","Return to anonymous home?")}</strong>
      <div className="task-actions">
        <button data-safe className="btn" onClick={()=>setConfirm(false)}>{t("取消","Cancel")}</button>
        <button className="btn btn-primary" onClick={()=>void run("endShow")}>{t("确认退出","End protection")}</button>
      </div>
    </TaskDialog>}
  </main>;
}

export function PauseOptions({guard, en}: {guard:ReturnType<typeof usePrivacy>; en:boolean}) {
  const close = () => guard.setPauseOpen(false);
  const t = (zh:string, english:string) => en ? english : zh;
  if (!guard.pauseOpen) return null;
  return <TaskDialog label={t("暂停统计","Pause counting")} cancel={close}>
    <strong>{t("暂停全部统计","Pause all counting")}</strong>
    <p>{t("保留历史，已授权的成绩同步与撤回独立处理。","History stays. Authorized sharing and withdrawals are independent.")}</p>
    {[5,15,60,-1,0].map(minutes=><button className="btn" key={minutes} onClick={()=>{
      close();void guard.run("pause",{minutes});
    }}>{minutes === 0 ? t("直到手动恢复","Until I resume") : minutes === -1 ?
      t("至北京时间明天零点","Until midnight in Beijing") : minutes + t(" 分钟"," minutes")}</button>)}
    <button className="btn" data-safe onClick={close}>{t("取消","Cancel")}</button>
    <button className="btn" onClick={()=>void guard.run("hide")}>{t("紧急隐藏","Hide now")}</button>
  </TaskDialog>;
}
