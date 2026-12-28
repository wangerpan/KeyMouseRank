import { invoke } from "@tauri-apps/api/core";
import type { Gear } from "../studio/loader";

export type Mode="fixed"|"random"|"week"|"queue"|"champion";
export type Plan={mode:Mode;fixed:string;fallback:string;favorites:string[];excluded:string[];week:string[];queue:string[]};
type Picked={day:string;id:string|null;reason:string};
export type Preview={days:Picked[];problem?:string};
export type Meta={today:string;history:number;revision:string;protection:number;fixed:Gear|null;configured:boolean};
export type Schedule=Meta & Preview & {
  plan:Plan; outfits:Record<string,Gear>; pin:{day:string;id:string}|null; start:string;
  damaged:boolean;enabled:boolean;mode:"both"|"counts"|"buddy";
};
export const requestRotation=<T=Schedule>(action:string,state?:Meta,args:object={})=>{
  const stamp=state && {today:state.today,history:state.history,revision:state.revision,protection:state.protection};
  return invoke<T>("rotation_request",{request:{action,...stamp,...args}});
};
export function lookFor(state:Schedule|undefined,id:string): Gear {
  const saved=state?.outfits[id];
  return saved?.id===id?saved:{id,hat:"none",neck:"none",eyes:"none",tone:0,finish:0};
}
export function reordered(list:string[],at:number,delta:number){
  const copy=list.slice();
  const to=at+delta;
  if(at>=0&&at<list.length&&to>=0&&to<list.length)copy.splice(to,0,...copy.splice(at,1));
  return copy;
}
export function mustRestart(plan:Plan,saved:Plan){
  return plan.mode==="queue" && (saved.mode!=="queue"||plan.queue.join(",")!==saved.queue.join(","));
}
