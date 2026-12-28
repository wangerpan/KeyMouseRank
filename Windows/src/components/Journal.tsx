import {useLayoutEffect,useRef,useState} from "react";
import {invoke} from "@tauri-apps/api/core";
import type {DashboardSnapshot,ShortcutDef} from "../types";
import {displayKeyName} from "../i18n";
import {computeDayTags} from "../utils/dayTags";
import {actionDates} from "../utils/medalActions";
import {medalName} from "../utils/journey";
import {at} from "./insightMetrics";
import {calendar,clock,grades,priorYear,shiftMonth,
  type Cells,type Entry,type JournalPosition,type Measure,type Tile} from "./journalModel";
import {KeyboardHeatmap,type KeyboardLayoutMode} from "./KeyboardHeatmap";
import {CompanionIcon} from "./CompanionIcon";
import {confirmAction} from "./TaskDialog";
import names from "../studio/insightBuddies.json";

type Destination = "weekly"|"keyWeek"|"board"|"apps"|"tasks"|"atlas"|"journey";
export type JournalProps = {
  snapshot:DashboardSnapshot; catalog:ShortcutDef[]; en:boolean;
  unavailable:boolean; revision:number; onHide:()=>void;
  position:JournalPosition; change:(next:JournalPosition)=>void;
  open:(target:Destination,day:string,id?:string)=>void;
};
type Scope = {today:string;history:number;revision:number};
type Reply = Scope & {days?:Cells;failedDays?:string[];row?:Entry|null};
type Read = {key:string;data?:Reply;failed?:boolean};
const matches=(s:Scope,r:Reply)=>r.history===s.history && r.today===s.today && r.revision===s.revision;
const roster:Record<string,{zh:string;en:string}>=names;
const measures:Measure[]=["keys","clicks","meters","notches"];

// Every read is bound to one visible view and one host epoch. No timer or all-history fetch.
function useRead(kind:string,day:string,scope:Scope,active:boolean,refresh=0) {
  const [result,set]=useState<Read>();
  const key=JSON.stringify([kind,day,scope.today,scope.history,scope.revision,active]);
  useLayoutEffect(()=>{
    let current=true;
    if(!active){set(undefined);return}
    const request=(action:string)=>invoke<Reply>("journal_read",{kind:action,day,history:scope.history});
    const run=async()=>{
      try{
        const data=await request(kind);
        if(!current)return;
        if(!matches(scope,data)||!matches(scope,await request("check")))throw Error("Changed");
        if(current)set({key,data});
      } catch { if(current)set({key,failed:true}); }
    };
    void run();
    return ()=>{current=false};
  },[key,refresh]);
  return result?.key===key&&active?result:{} as Partial<Read>;
}

export function Journal({snapshot,position,change,unavailable,revision,en,onHide,open,catalog}:JournalProps){
  const t=(a:string,b:string)=>en?b:a;
  const lang=en?"en":"zh";
  const {today,historyRevision,current}=snapshot;
  const {metric,origin}=position;
  const date=position.day&&position.day<=today?position.day:today;
  const month=date.slice(0,7);
  const previous=priorYear(date);
  const panel=useRef<HTMLDivElement>(null);
  const restore=useRef<{cell?:string;detail?:boolean;scroll?:number}>();
  const [wide,setWide]=useState(false);
  const [active,show]=useState(!document.hidden);
  const [epoch,refresh]=useState(0);
  const [retrying,setRetrying]=useState(false);
  const [pulse,tick]=useState(0);
  const last=useRef(0);
  const visible=active&&!unavailable&&historyRevision!=null;
  const scope={today,history:historyRevision??-1,revision};
  const detail=wide||position.detail;
  const sameMonth=month===today.slice(0,7);
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setWide(entry.contentRect.width>=880));
    observer.observe(panel.current!);
    const wake=()=>{show(!document.hidden);refresh(n=>n+1)};
    const protect=()=>show(false);
    window.addEventListener("kmr-anonymize",protect);
    window.addEventListener("focus",wake);
    document.addEventListener("visibilitychange",wake);
    return ()=>{
      observer.disconnect();
      window.removeEventListener("kmr-anonymize",protect);
      window.removeEventListener("focus",wake);
      document.removeEventListener("visibilitychange",wake);
    };
  },[]);
  useLayoutEffect(()=>{
    if(position.day&&position.day>today)change({...position,day:today,origin:undefined});
  },[today]);
  // Refresh just today's tile or its open detail, coalescing host activity snapshots.
  useLayoutEffect(()=>{
    if(!visible||!sameMonth)return;
    const ms=Math.max(0,2500-(performance.now()-last.current));
    const id=window.setTimeout(()=>{last.current=performance.now();tick(n=>n+1)},ms);
    return ()=>window.clearTimeout(id);
  },[visible,sameMonth,current.presses,current.distance,current.mouseClicks?.left,current.mouseClicks?.right,
    current.mouseClicks?.middle,current.scroll?.notches,current.scroll?.continuousPoints]);
  const grid=useRead("month",month+"-01",scope,visible,epoch);
  const day=useRead("detail",date,scope,visible&&detail,date===today?epoch+pulse:epoch);
  const entry=day.data?.row;
  const tile=useRead("tile",today,scope,visible&&sameMonth&&(!detail||date!==today)&&pulse>0,epoch+pulse);
  const prior=useRead("anniversary",date,scope,visible&&!!entry&&!!previous,epoch);
  const failedDays=grid.data?.failedDays??[];
  const rows={...grid.data?.days};
  const live=detail&&date===today?day:tile;
  if(sameMonth&&live.data){
    if(live.data.row)rows[today]=live.data.row;
    else delete rows[today];
  }
  const grade=grades(rows,metric,today);
  const high=t("本月已记录最高","Highest completed day on record this month");
  const missing=t("无记录","No record");
  const partial=t("部分记录","Partial");
  const labels={keys:t("按键","Keys"),clicks:t("点击","Clicks"),meters:t("光标（米）","Cursor (m)"),notches:t("滚轮格数","Wheel ticks")};
  const value=(n:number|null|undefined,short=false)=>n==null?"—":n>0&&n<0.01?"<0.01":
    n.toLocaleString(en?"en-US":"zh-CN",{maximumFractionDigits:short?1:2,notation:short&&n>=10000?"compact":"standard"});
  // A successful reload emits activity-tick with a new history revision. The
  // previous scope must never install a response on the newly selected day.
  async function retryArchive(target:string){
    if(!visible||retrying||document.hidden)return;
    setRetrying(true);
    try {
      await invoke("journal_retry",{day:target,...scope});
    } catch {
      // A transient read may have failed without a broken file. Read again
      // through the same revision checks, without claiming recovery.
      refresh(n=>n+1);
    } finally {setRetrying(false)}
  }
  const fail=(target:string,monthError=false)=><div className="r3-alert" role="alert">
    {monthError?month+" · "+t("部分日期无法核实。","Some dates could not be verified."):
      target+" · "+t("未能核实本机记录。","Could not verify local history.")}
    <button className="btn" disabled={retrying} onClick={()=>void retryArchive(target)}>{t("重试","Retry")}</button></div>;
  const scroller=()=>panel.current?.closest(".content-scroll");
  function select(next:string,enter=false,focus=false,follow=false){
    if(next>today||next<"0001-01-01")return;
    restore.current=enter&&!wide?{detail:true}:focus?{cell:next}:undefined;
    change({day:follow?undefined:next,detail:enter,metric});
  }
  function back(){
    if(origin){
      restore.current={scroll:origin.scroll};
      change({day:origin.day,metric,detail:true,origin:origin.parent});
    }else {
      restore.current={cell:date};
      change({...position,detail:false});
    }
  }
  useLayoutEffect(()=>{
    const handle=(event:KeyboardEvent)=>{
      if(event.defaultPrevented||document.querySelector("dialog[open]"))return;
      if((origin||(!wide&&detail))&&(event.key==="Escape"||event.key==="BrowserBack"||(event.altKey&&event.key==="ArrowLeft"))){
        event.preventDefault();back();
      }
    };
    window.addEventListener("keydown",handle,true);
    return ()=>window.removeEventListener("keydown",handle,true);
  });
  useLayoutEffect(()=>{
    const to=restore.current;
    if(!to)return;
    if(to.scroll!=null){
      if(!day.data||(!prior.data&&entry&&previous&&!prior.failed))return;
      scroller()?.scrollTo(0,to.scroll);
      panel.current?.querySelector<HTMLElement>("[data-origin=anniversary]")?.focus({preventScroll:true});
    }else if(to.cell)panel.current?.querySelector<HTMLElement>('[data-journal-day="'+to.cell+'"]')?.focus();
    else if(to.detail){
      scroller()?.scrollTo(0,0);
      panel.current?.querySelector<HTMLElement>(".journal-date")?.focus({preventScroll:true});
    }
    restore.current=undefined;
  });
  async function enterPrivate(target:"apps"|"tasks"){
    const element=panel.current;
    const title=target==="tasks"?t("按结算日查看任务","View tasks by completion day"):t("打开应用统计","View app statistics");
    const accepted=await confirmAction(date+" · "+title+"\n"+t("将进入本机详情，可能显示名称或任务。","Local details may include names or tasks."),
      title,t("取消","Cancel"),false,{label:t("紧急隐藏","Hide now"),run:onHide});
    if(!accepted||!element?.isConnected||document.hidden)return;
    try{
      const now=await invoke<Reply>("journal_read",{kind:"check",day:date,history:scope.history});
      if(matches(scope,now)&&element.isConnected&&element.dataset.selection===date&&!document.hidden)open(target,date);
      else refresh(n=>n+1);
    } catch {refresh(n=>n+1)}
  }
  function summary(d:string,r?:Tile){
    const n=r?.[metric];
    return [d,labels[metric],n==null?missing:value(n),r?.status==="partial"?partial:"",
      d===today&&r?t("今日累计","Today so far"):grade(d).high?high:"",
      r?.first?displayKeyName(r.first,lang):"",r&&r.ties>1?t("并列 ","Tied ")+r.ties:""].filter(Boolean).join(" · ");
  }
  function dayCell(d:string){
    const row=rows[d], {level,high:isHigh}=grade(d),future=d>today;
    const failed=failedDays.includes(d);
    const text=future||!grid.data?d:failed?d+" · "+t("无法核实","Unavailable"):summary(d,row);
    return <button key={d} data-journal-day={d} className="journal-cell" data-level={level}
      tabIndex={d===date?0:-1} disabled={future} aria-label={text} title={text}
      aria-current={d===today?"date":undefined} aria-pressed={date===d}
      onKeyDown={event=>{
        const step=({ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7} as Record<string,number>)[event.key];
        if(step&&!event.altKey){event.preventDefault();select(at(d,step),false,true)}
      }} onClick={()=>select(d,true)}>
      <span><b>{Number(d.slice(-2))}</b>{!future&&row?.first&&<kbd>{displayKeyName(row.first,lang)}</kbd>}</span>
      {!future&&!!grid.data&&<strong>{value(row?.[metric],true)}</strong>}
      {!future&&!!grid.data&&<small>{failed?t("未核实","Error"):row?.status==="partial"?partial:isHigh?t("最高","Peak"):
        row&&row.ties>1?t("并列 ","Tie ")+row.ties:!row?missing:""}</small>}
    </button>;
  }
  const monthView=<section className="r3-card r3-stack">
    <div className="r3-row">
      <h2 aria-live="polite">{month}</h2>
      <button className="btn" disabled={month==="0001-01"} onClick={()=>select(shiftMonth(date,-1,today))}>{t("上月","Previous")}</button>
      <button className="btn" disabled={sameMonth} onClick={()=>select(shiftMonth(date,1,today))}>{t("下月","Next")}</button>
      <button className="btn" onClick={()=>select(today,false,true,true)}>{t("回到今天","Today")}</button>
    </div>
    <div className="segmented journal-measures">
      {measures.map(m=><button className={"seg-btn"+(metric===m?" active":"")} aria-pressed={metric===m}
        key={m} onClick={()=>change({...position,metric:m})}>{labels[m]}</button>)}
    </div>
    {failedDays.length>0&&fail(failedDays[0],true)}
    {grid.failed?fail(month+"-01"):<div className="journal-calendar" aria-busy={!grid.data}>
      {(en?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:Array.from("一二三四五六日")).map(k=><small key={k}>{k}</small>)}
      {calendar(date).map((d,i)=>d?dayCell(d):<span key={i}/>)}
    </div>}
    <small className="r3-muted">{t("颜色深浅仅比较当月已记录值。部分记录不分档，今天不计峰值。","Shading compares this month only. Partial days are ungraded. Today is excluded from peaks.")}</small>
    {tile.failed&&fail(today)}
    {!wide&&<button className="btn" onClick={()=>select(date,true)}>{date} · {t("打开手账","Open day")}</button>}
  </section>;
  function story(row:Entry){
    const unavailableRank={
      zero:t("已记录 0 次按键","Zero recorded presses"),
      unknown:t("只有未识别的键","Unidentified keys only"),
      partial:t("记录不完整，未排名","Partial record, no ranking"),
      mismatch:t("键频合计无法核实，未排名","Key totals could not be verified"),
      ranked:""
    }[row.status];
    const newKeys=catalog.filter(s=>row.unlocked?.includes(s.id));
    // Only local dated actions. Social and pair medals never enter this projection.
    const awards=Object.entries(actionDates()).filter(([id,d])=>d===date&&/^collection\.(29|30|3[789]|4[01678])$/.test(id));
    const tags=row.status==="partial"||row.keys==null?[]:computeDayTags({
      presses:row.keys,shortcuts:{total:row.shortcutTotal??0},rhythm:row.rhythm
    },row.meters??0,row.scrollMeters??0,lang).filter(t=>t.id!=="warming_up").slice(0,2);
    const layout=snapshot.settings.keyboardLayout as KeyboardLayoutMode|undefined;
    return <>
      <div className="r3-row">
        <strong>{date===today?t("今日暂列","Today so far"):t("按留存记录","Based on retained records")}</strong>
        {grade(date).high&&<span className="journal-note">{high} · {labels[metric]}</span>}
        {row.ties>1&&<span>{t("并列第一","Tied for first")} × {row.ties}</span>}
      </div>
      {unavailableRank&&<span className="r3-muted">{unavailableRank}</span>}
      {row.leaders.map(key=><button key={key} className="r3-row r3-link" data-origin={"key:"+key}
        onClick={()=>open("keyWeek",date,key)}>
        {roster[key]&&<CompanionIcon keyName={key} size={44}/>}
        <kbd>{displayKeyName(key,lang)}</kbd>
        <strong>{roster[key]?.[lang]}</strong>
        <span>{value(row.counts?.[key])}</span>
        <small>{t("查看整周","View full week")}</small>
      </button>)}
      <div className="journal-values">{measures.map(m=><div key={m}>
        <small>{labels[m]}</small><strong>{row[m]!=null&&m==="meters"?"≈ ":""}{value(row[m])}</strong>
      </div>)}</div>
      <div className="r3-muted">
        {row.buttons&&<div>{t("左键 ","Left ")+value(row.buttons.left)+t(" · 右键 "," · Right ")+value(row.buttons.right)+t(" · 中键 "," · Middle ")+value(row.buttons.middle)}</div>}
        <div>{t("连续滚动（等效点）","Continuous scroll (points)")} · {value(row.continuous)}</div>
        {row.keys!=null&&row.keys>=100&&<div>{t("手指累计按动约 ","Approx. key force ")}{value(row.keys*.05)} kg</div>}
      </div>
      {tags.length>0&&<div><strong>{tags.map(v=>v.title.replace(/^[^ ]+ /,"")).join(" · ")}</strong>
        <div>{tags[0].reason.replace("今日","当天").replace(" today","")}</div>
        <small className="r3-muted">{t("按留存记录生成","From retained records")}</small></div>}
      <div><strong>{t("最忙的 15 分钟","Busiest 15 minutes")}</strong>
        <div>{row.peak?clock(row.peak[0])+"–"+clock(row.peak[0]+1)+" · "+value(row.peak[1])+t(" 键"," keys"):
          t("当天没有可用分时数据","No usable time slots for this day")}</div>
      </div>
      {row.peak&&<div className="journal-rhythm" role="img" aria-label={t("全天按键分布，每 15 分钟一格","Key presses in 15-minute slots")}>
        {Array.from({length:96},(_,i)=>{
          const count=row.rhythm?.[i]?.presses;
          return <i key={i} style={{height:count?Math.max(2,42*count/row.peak![1]):1}}
            title={clock(i)+"–"+clock(i+1)+" · "+value(count)}/>;
        })}
      </div>}
      {row.counts&&<div style={{overflowX:"auto",minWidth:0}}><KeyboardHeatmap key={date} keys={row.counts}
        initialLayout={layout} lang={lang} compact/></div>}
      {(newKeys.length>0||awards.length>0)&&<div>
        <strong>{t("新点亮","Newly unlocked")}</strong>
        {newKeys.map(s=><button className="r3-link" data-origin={s.id} key={s.id} onClick={()=>open("atlas",date)}>{s.keys}</button>)}
        {awards.map(([id])=><button className="r3-link" data-origin={id} key={id} onClick={()=>open("journey",date)}>{medalName(id,en)}</button>)}
      </div>}
      {!previous?<div className="r3-muted">{t("上一年没有这一天","No such day last year")}</div>:
        prior.failed?fail(previous):prior.data?.row?<button className="r3-link" data-origin="anniversary"
          onClick={()=>{
            restore.current={detail:true};
            change({day:previous,detail:true,metric,origin:{day:position.day,scroll:scroller()?.scrollTop??0,parent:origin}});
          }}>
          <strong>{t("那年今日","One year earlier")} · {previous}</strong>
          <small>{value(prior.data.row.keys)} {t("键","keys")} · {prior.data.row.leaders.map(k=>displayKeyName(k,lang)).join(" / ")||"—"}</small>
        </button>:null}
    </>;
  }
  return <div ref={panel} data-selection={date} className={"journal-layout"+(wide?" journal-wide":"")}>
    {!visible?active&&<div className="r3-alert">{t("本机历史暂不可用，请核对存储与隐私状态。","Local history unavailable. Check storage and privacy.")}</div>:<>
      {(wide||!detail)&&monthView}
      {detail&&<section className="r3-card r3-stack" aria-busy={!day.data&&!day.failed}>
        <div className="r3-row">
          {(origin||!wide)&&<button className="btn" onClick={back}>{origin?t("返回原日","Back to selected day"):t("返回月历","Calendar")}</button>}
          <h2 className="journal-date" tabIndex={-1}>{date}</h2>
        </div>
        {day.failed?fail(date):day.data&&(entry?story(entry):<p>{t("这一天没有留存的全局记录。","No local activity record for this day.")}</p>)}
        <div className="r3-row">
          <button className="btn" data-origin="board" onClick={()=>open("board",date)}>{t("本日所在周榜","Key charts for this week")}</button>
          <button className="btn" data-origin="weekly" onClick={()=>open("weekly",date)}>{t("个人周报","Weekly report")}</button>
        </div>
        <small className="r3-muted">{t("打开本机详情可能显示名称或任务。","Opening local details may show names or tasks.")}</small>
        <div className="r3-row">
          <button className="btn" data-origin="apps" onClick={()=>void enterPrivate("apps")}>{t("应用统计","App statistics")}</button>
          <button className="btn" data-origin="tasks" onClick={()=>void enterPrivate("tasks")}>{t("任务记录 · 按结算日","Tasks by completion day")}</button>
        </div>
      </section>}
    </>}
  </div>;
}
