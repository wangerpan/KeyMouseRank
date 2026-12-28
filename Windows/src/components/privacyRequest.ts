import { invoke } from "@tauri-apps/api/core";
import { clearProgress } from "../utils/insights";
import { clearJourneyPreferences } from "../utils/journey";
import { clearActions } from "../utils/medalActions";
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
  window.dispatchEvent(new Event("kmr-rotation-reset"));
  if (["buddy.v1", "buddy.visible.v1", "buddy.only.v1"].some(key=>localStorage.getItem(key)!==null))
    throw new Error("Companion cleanup incomplete");
  const result = invoke<WipeSnapshot>("privacy_request", {request:{action:"wipeAck",token:wipeReceipt}})
    .then(current=>{if(current?.wipeReceipt) throw new Error("Cleanup still pending")})
    .finally(() => acknowledgements.delete(wipeReceipt));
  acknowledgements.set(wipeReceipt, result);
  return result;
}

export async function privacyRequest<T>(request:object):Promise<T> {
  const result = await invoke<T & Partial<WipeSnapshot>>("privacy_request",{request});
  if (result?.wipeReceipt) {
    if(!result.today) throw new Error("Invalid cleanup date");
    await acknowledgePrivacyWipe({today:result.today,wipeReceipt:result.wipeReceipt});
  }
  return result;
}

export type Scope = "sharing"|"challengeSharing"|"sharePlatform";
type Grants = Record<Scope,boolean>;
export type Group = Grants & {
  id:string;title:string;offline:boolean;canSend:boolean;canSendChallenge:boolean;sharedToday?:number;
  scores?:Record<string,string|number>[];challengeScores?:Record<string,string|number>[];pairCount?:number;
  members?:{id:string;nickname:string}[];
  privacy:{
    identityVerified:boolean;unsaved:boolean;pauseUnsaved:boolean;staleLeave:boolean;blocked:boolean;
    sharingPaused:boolean;withdrawn:boolean;recovered:boolean;
    pending:{kind:string;issue?:string;requiresReview:boolean}[];
    remote?:Partial<Grants>&{owner:boolean;memberCount:number;roleVersion:number};
  }
}
export interface Status {
  revision:number;today:string;fault:string;protected:boolean;paused:boolean;showPause:boolean;hotkey:boolean;
  wipePending?:boolean|null;groups?:Group[];unconfirmedRemovals?:number;groupsPending?:boolean;
}
export function groupRisk(g:Group) {
  const p=g.privacy,r=p.remote;
  return !p.identityVerified||!r||p.staleLeave||p.blocked||p.unsaved||p.pauseUnsaved||
    p.pending.length>0||(["sharing","challengeSharing","sharePlatform"] as const).some(k=>r[k]!==g[k]);
}
export function requiresReview(s:Status) {
  return (!!s.fault&&s.fault!=="preview")||s.wipePending!=null||!!s.unconfirmedRemovals||
    !!s.groupsPending||(!s.groups&&s.fault!=="preview")||!!s.groups?.some(groupRisk);
}
export function untrusted(s:Status){
  return s.protected||s.wipePending!=null||!!(s.fault && s.fault!=="permission");
}
export type Translate = (cn:string,en:string)=>string;
