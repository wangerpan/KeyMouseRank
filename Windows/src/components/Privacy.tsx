import { useLayoutEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { clearProgress } from "../utils/insights";
import { clearJourneyPreferences } from "../utils/journey";
import { clearActions } from "../utils/medalActions";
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
  page: "home" | "center" | "access" | "local" | "sharing" | "apps" | "detail" | "reverse";
  en?: boolean;
  dark?: boolean;
  id?: string;
  metric?: string;
  from?: string;
  to?: string;
  focus?: string;
}

export type PrivacyAction = Partial<PrivacyOptions> & {
  action: "navigate" | "back" | "pause" | "hide" | "friends" | "settings" | "reset";
};

declare function mountKMRPrivacy(
  root: HTMLElement,
  options: PrivacyOptions,
  send: (request: {action: string}) => Promise<unknown>
): {refresh(): void; destroy(): void; conceal(): void; update(snapshot: object): void};

export function Privacy({options, onAction}: {
  options: PrivacyOptions;
  onAction: (request: PrivacyAction) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const callback = useRef(onAction);
  callback.current = onAction;
  const {page, en, dark, id, metric, from, to, focus} = options;
  useLayoutEffect(() => {
    let disposed = false;
    let pendingRefresh: number | undefined;
    const view = mountKMRPrivacy(element.current!, {page, en, dark, id, metric, from, to, focus}, async request => {
      if (disposed && request.action !== "cancelPick") return;
      if (["navigate", "back", "pause", "hide", "friends", "settings", "resetDone"].includes(request.action)) {
        callback.current(request.action === "resetDone" ? {action:"reset"} : request as PrivacyAction);
        return;
      }
      const snapshot = await invoke<WipeSnapshot>("privacy_request", {request});
      if (snapshot.wipeReceipt) await acknowledgePrivacyWipe(snapshot);
      return snapshot;
    });
    const subscriptions = ["privacy-changed", "friends-updated", "privacy-hidden", "activity-tick"].map(name =>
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
        if (name === "privacy-hidden") view.conceal();
        else view.refresh();
      }).catch(() => undefined)
    );
    return () => {
      disposed = true;
      window.clearTimeout(pendingRefresh);
      view.destroy();
      subscriptions.forEach(subscription => void subscription.then(stop => stop?.()));
    };
  }, [page, en, dark, id, metric, from, to, focus]);
  return <div ref={element} style={{minWidth: 0, width: "100%"}} />;
}

