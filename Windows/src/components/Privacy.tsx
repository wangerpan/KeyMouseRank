import { useLayoutEffect, useRef } from "react";
import { confirmAction } from "./TaskDialog";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { clearProgress } from "../utils/insights";
import { clearJourneyPreferences } from "../utils/journey";
import { clearActions } from "../utils/medalActions";
import "../studio/weeks.js";
import "../studio/privacy.js";
import "../studio/privacy.css";

// A crash between clearing native history and clearing this WebView's preferences
// leaves a receipt. Keep it pending until both pieces have completed.
type WipeSnapshot = {wipeReceipt?: string | null; today: string};
const acknowledgements = new Map<string, Promise<void>>();
export async function acknowledgePrivacyWipe({wipeReceipt, today}: WipeSnapshot): Promise<void> {
  if (!wipeReceipt) return;
  const active = acknowledgements.get(wipeReceipt);
  if (active) return active;
  clearProgress(today); // Includes first-week prompts. Keeps the current plan.
  clearJourneyPreferences();
  clearActions();
  ["buddy.v1", "buddy.visible.v1", "buddy.only.v1"].forEach(key => localStorage.removeItem(key));
  const result = invoke<void>("privacy_request", {request:{action:"wipeAck",token:wipeReceipt}})
    .finally(() => acknowledgements.delete(wipeReceipt));
  acknowledgements.set(wipeReceipt, result);
  return result;
}

export interface PrivacyOptions {
  page: "home" | "center" | "access" | "local" | "sharing" | "apps" | "detail" | "reverse" | "tasks" | "compare" | "receipt" | "board" | "keyWeek" | "changes" | "changeDay" | "weekly" | "distribution";
  nativeBar?: boolean;
  platform?: "win";
  en?: boolean;
  dark?: boolean;
  id?: string;
  metric?: string;
  from?: string;
  to?: string;
  focus?: string;
}

export type PrivacyAction = Partial<PrivacyOptions> & {
  history?: number;
  action: "weekShare" | "weekClose" | "header" | "navigate" | "back" | "pause" | "hide" | "friends" | "settings" | "reset";
};

declare function mountKMRPrivacy(
  root: HTMLElement,
  options: PrivacyOptions,
  send: (request: {action: string}) => Promise<unknown>
): {appearance(dark:boolean):void; back():void; clearNames():void; refresh(): void; destroy(): void; conceal(): void; update(snapshot: object): void};

export function Privacy({options, onAction}: {
  options: PrivacyOptions;
  onAction: (request: PrivacyAction) => void | Promise<void>;
}) {
  const element = useRef<HTMLDivElement>(null);
  const mounted = useRef<ReturnType<typeof mountKMRPrivacy> | null>(null);
  const callback = useRef(onAction);
  callback.current = onAction;
  const {page, en, dark, id, metric, from, to, focus} = options;
  useLayoutEffect(() => {
    let disposed = false;
    let pendingRefresh: number | undefined;
    let art:Promise<unknown>|undefined;
    const view = mountKMRPrivacy(element.current!, {platform:"win",nativeBar:true,page, en, dark, id, metric, from, to, focus}, async request => {
      if (request.action === "weekClose") return callback.current({action:"weekClose"});
      if (disposed && request.action !== "cancelPick") return;
      if (request.action === "weekShare") return callback.current(request as PrivacyAction);
      if (request.action === "confirmReveal") {
        return confirmAction(en ? "Only for this ranking. Names disappear on metric change, navigation, concealment or loss of focus." : "仅在当前排行显示。切换指标、离页、隐藏或窗口失焦时会收起名称。",
          en ? "Show names" : "临时显示名称", en ? "Cancel" : "取消", false,
          {label: en ? "Hide now" : "紧急隐藏", run:()=>callback.current({action:"hide"})});
      }
      if (["header","navigate", "back", "pause", "hide", "friends", "settings", "resetDone"].includes(request.action)) {
        callback.current(request.action === "resetDone" ? {action:"reset"} : request as PrivacyAction);
        return;
      }
      if ((request as {page?:string}).page==="week") {
        art ??= import("../studio/weeklyArt");
        await art;
        if (disposed) return;
      }
      const snapshot = await invoke<WipeSnapshot>("privacy_request", {request});
      if (snapshot.wipeReceipt) await acknowledgePrivacyWipe(snapshot);
      return snapshot;
    });
    mounted.current=view;
    window.addEventListener("kmr-tool-back", view.back);
    window.addEventListener("kmr-anonymize", view.clearNames);
    const subscriptions = ["privacy-changed", "friends-updated", "privacy-hidden", "privacy-session-locked", "activity-tick"].map(name =>
      listen(name, () => {
        if (disposed) return;
        if (name === "activity-tick") {
          if (pendingRefresh == null) {
            pendingRefresh = window.setTimeout(() => {
              pendingRefresh = undefined;
              if (!disposed && !element.current?.querySelector("dialog[open], input:focus, select:focus")) view.refresh();
            }, 3000);
          }
          return;
        }
        if (name === "privacy-hidden" || name === "privacy-session-locked") view.conceal();
        else view.refresh();
      }).catch(() => undefined)
    );
    return () => {
      disposed = true;
      mounted.current=null;
      window.removeEventListener("kmr-tool-back",view.back);
      window.removeEventListener("kmr-anonymize",view.clearNames);
      window.clearTimeout(pendingRefresh);
      view.destroy();
      subscriptions.forEach(subscription => void subscription.then(stop => stop?.()));
    };
  }, [page, en, id, metric, from, to, focus]);
  useLayoutEffect(()=>{mounted.current?.appearance(!!dark)},[dark]);
  return <div ref={element} style={{minWidth: 0, width: "100%"}} />;
}

