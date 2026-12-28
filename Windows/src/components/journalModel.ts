import {at, validDate} from "./insightMetrics.ts";

export type Measure = "keys" | "clicks" | "meters" | "notches";
export type Tile = Partial<Record<Measure,number|null>> & {
  status:"partial"|"mismatch"|"ranked"|"unknown"|"zero";
  first?:string;
  ties:number;
};
export type Entry = Tile & {
  leaders:string[];
  counts?:Record<string,number>;
  buttons?:{left:number;right:number;middle?:number};
  continuous?:number;
  scrollMeters?:number;
  shortcutTotal?:number;
  rhythm?:Record<string,{presses:number;activeMinutes:number}>;
  peak?:[number,number];
  unlocked?:string[];
};
export type Cells = Record<string, Tile>;
type JournalOrigin = {day?:string;scroll:number;parent?:JournalOrigin};
export type JournalPosition = {
  day?:string; // absent means follow today
  metric:Measure;
  detail:boolean;
  origin?:JournalOrigin;
};

export function calendar(day:string) {
  const first=day.slice(0,7)+"-01";
  const offset=(new Date(first+"T00:00:00Z").getUTCDay()+6)%7;
  const last=new Date(first+"T00:00:00Z");
  last.setUTCMonth(last.getUTCMonth()+1,0);
  const size=last.getUTCDate();
  return Array.from({length:Math.ceil((offset+size)/7)*7},(_,i)=>
    i>=offset&&i<offset+size?at(first,i-offset):"");
}
export function shiftMonth(day:string, delta:number, today:string) {
  const date=new Date(day.slice(0,7)+"-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth()+delta+1,0);
  date.setUTCDate(Math.min(Number(day.slice(-2)),date.getUTCDate()));
  const next=date.toISOString().slice(0,10);
  return !validDate(next)||next<"0001-01-01"?day:next>today?today:next;
}
export function priorYear(day:string) {
  const prior=String(Number(day.slice(0,4))-1).padStart(4,"0")+day.slice(4);
  return validDate(prior)&&prior>="0001-01-01"?prior:null;
}
export function grades(rows:Cells,metric:Measure,today:string) {
  const valid=(date:string)=>rows[date]?.status!=="partial"?rows[date]?.[metric]??0:0;
  const dates=Object.keys(rows).filter(d=>d<=today);
  const max=Math.max(0,...dates.map(valid));
  const ended=Math.max(0,...dates.filter(d=>d<today).map(valid));
  return (d:string)=>{
    const n=valid(d);
    return {level:n>0&&max>0?Math.ceil(4*(n/max)):0, high:d<today&&ended>0&&n===ended};
  };
}
export const clock=(slot:number)=>String(Math.floor(slot/4)).padStart(2,"0")+":"+String((slot%4)*15).padStart(2,"0");
