import {useLayoutEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {flushSync} from "react-dom";
import {listen} from "@tauri-apps/api/event";
import {displayKeyName} from "../i18n";
import {Privacy,type PrivacyOptions} from "./Privacy";
import type {ToolProps} from "./PrivacyControls";
import {privacyRequest} from "./privacyRequest";
import {CompanionIcon} from "./CompanionIcon";
import names from "../studio/insightBuddies.json";
import {
  at, days, dates, dayCount, monday, period, weeklyViews, metrics, weeklyMetrics, globals,
  readInsights, InvalidRange, board, changes, summary, keyTotals, keyCount, value, sum,
  type Application, type Snapshot, type Query, type Day,
} from "./insightMetrics";

type Page=PrivacyOptions["page"];
type State=Query&{
  page:Page;metric:string;search:string;category:string;stars:boolean;mode:number;
  tab:number;size:number;sign:number;sort:string;bucket:string;cursor:number;
};
type Buddy={id:string;zh:string;en:string;line:string[];hello:string[]};
const buddies:Record<string,Buddy>=names;
const initial=(o:PrivacyOptions):State=>({
  pinned:o.from && o.from===o.to && ["board","weekly","keyWeek"].includes(o.page)?monday(o.from):undefined,
  page:o.page,id:o.id,scan:o.page==="keyWeek",metric:o.metric??(o.page==="reverse"?"left":"keys"),
  period:o.from&&o.to?"custom":o.page==="compare"?"d30":"today",from:o.from??"",to:o.to??"",
  ids:o.page==="compare"&&o.id?[o.id]:[],search:"",category:"",stars:false,mode:-1,
  tab:0,size:7,sign:0,sort:"total",bucket:"day",cursor:-1
});
const titles:Record<string,[string,string]>={
  keys:["按键次数","Key presses"],clicks:["鼠标点击","Clicks"],meters:["光标移动","Cursor"],
  left:["左键","Left"],right:["右键","Right"],middle:["中键","Middle"],
  notches:["滚轮格数","Wheel"],scroll:["连续滚动","Continuous scroll"],active:["输入活跃","Active time"],focus:["前台停留","Foreground"]
};
const number=(x:number)=>x>0&&x<0.01?"<0.01":x.toLocaleString(undefined,{maximumFractionDigits:2});
const signed=(x:number)=>(x>0?"+":x<0?"−":"")+number(Math.abs(x));
const colors=["var(--primary)","var(--secondary)","var(--highlight)","var(--tertiary)"];
const grid={display:"grid",gap:10,gridTemplateColumns:"repeat(auto-fit,minmax(min(140px,100%),1fr))"};
const flex={width:"100%",textAlign:"left",whiteSpace:"normal",justifyContent:"space-between",flexWrap:"wrap"} as const;
const tnum={fontVariantNumeric:"tabular-nums",minWidth:0};
type Line={name:string;values:(number|null)[];coverage?:string[]};
type Path={view:State;scroll:number;focus?:string};
const card=(title:string,children:ReactNode)=><section className="r3-card r3-stack"><h3 style={{margin:0}}>{title}</h3>{children}</section>;
const tile=(title:string,amount:ReactNode,note?:string)=><span style={{display:"grid",gap:5,minWidth:0,textAlign:"left",padding:10,background:"var(--surface-muted)",borderRadius:8}}>
  <span className="r3-muted">{title}</span><strong style={{fontSize:16}}>{amount}</strong>{note&&<small>{note}</small>}
</span>;

export function NativeInsights({options,onAction}:ToolProps){
  const t=(a:string,b:string)=>options.en?b:a;
  const [v,set]=useState(()=>initial(options));
  const {page,id,metric,search,category,stars,mode,tab,sign,sort}=v;
  const patch=(p:Partial<State>)=>set(current=>({...current,...p}));
  const [loaded,load]=useState<{data:Snapshot;key:string}>();
  const [error,fail]=useState<"dates"|"load"|"save">();
  const [writing,write]=useState(false);
  const [retry,reload]=useState(0);
  const callback=useRef(onAction);
  callback.current=onAction;
  const stack=useRef<Path[]>([]);
  const returning=useRef<Path>();
  const root=useRef<HTMLDivElement>(null);
  const epoch=useRef(0);
  const protectedView=useRef(false);
  const journalApps=options.page==="apps"&&!!options.from&&options.from===options.to;
  const [journalReveal,reveal]=useState(false);
  const anonymous=journalApps&&!journalReveal;
  const manages=page==="access"||page==="local";
  const {period:span,from,to,pinned,ids,scan}=v;
  const query:Query={page,id,period:span,from,to,pinned,ids,scan};
  const key=JSON.stringify([query,anonymous]);
  const s=loaded?.key===key?loaded.data:undefined;
  const today=s?.today??loaded?.data.today;
  const p=today?period(today,pinned):undefined;
  const [lo,hi]=today?dates(v,today):["",""];
  const history=s?.days;
  const weekly=weeklyViews.includes(page);
  const chart=useMemo(()=>history&&p?board(history,p,scan,page==="keyWeek"?id:undefined):undefined,
    [history,p?.start,p?.end,scan,page,id]);

  function resetJournal(){
    if(!journalApps||protectedView.current)return;
    epoch.current++;
    stack.current=[];returning.current=undefined;
    load(undefined);fail(undefined);reveal(false);set(initial(options));reload(n=>n+1);
  }
  useLayoutEffect(()=>{
    if(!journalApps)return;
    let active=true;
    const clear=()=>{if(active)flushSync(resetJournal)};
    const visibility=()=>{if(document.hidden)clear()};
    // Keep this listener stable while a change discards and reloads the query.
    const changed=listen("privacy-changed",clear).catch(()=>undefined);
    window.addEventListener("blur",clear);
    window.addEventListener("kmr-anonymize",clear);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      active=false;
      void changed.then(stop=>stop?.());
      window.removeEventListener("blur",clear);
      window.removeEventListener("kmr-anonymize",clear);
      document.removeEventListener("visibilitychange",visibility);
    };
  },[journalApps,options.from]);

  useLayoutEffect(()=>{
    const header={action:"header" as const,page,nested:stack.current.length>0};
    void callback.current(header);
    const back=(event:Event)=>{
      const last=stack.current.pop();
      if(last){event.preventDefault();returning.current=last;load(undefined);set(last.view)}
    };
    window.addEventListener("kmr-tool-back",back);
    return ()=>window.removeEventListener("kmr-tool-back",back);
  },[page]);
  useLayoutEffect(()=>{
    if(!s||!returning.current)return;
    const last=returning.current;returning.current=undefined;
    const container=root.current?.closest(".content-scroll");
    if(container)container.scrollTop=last.scroll;
    const target=Array.from(root.current?.querySelectorAll<HTMLElement>("[data-insight]")??[]).find(b=>b.dataset.insight===last.focus);
    (target??root.current)?.focus({preventScroll:true});
  },[s]);
  useLayoutEffect(()=>{
    if(manages||protectedView.current)return;
    let active=true,reading=false,concealed=false,cache:Snapshot|undefined;
    let timer:number|undefined;
    const token=++epoch.current;
    const alive=()=>active&&!concealed&&epoch.current===token;
    fail(undefined);write(false);
    async function refresh(){
      if(!alive()||reading||document.hidden)return;
      reading=true;
      try{
        const next=await readInsights(query,async request=>{
          if(!alive())throw Error("Expired");
          const result=await privacyRequest<Snapshot>(anonymous?{...request,anonymousNames:true}:request);
          if(!alive())throw Error("Expired");
          if(anonymous&&result.apps)result.apps=result.apps.map((a,i)=>({...a,name:t("应用 ","App ")+(i+1)}));
          return result;
        },cache);
        if(!alive())return;
        if(page==="compare"&&ids.some(i=>!next.apps?.some(a=>a.id===i))){
          patch({ids:ids.filter(i=>next.apps?.some(a=>a.id===i))});return
        }
        cache=next;
        load({data:next,key});fail(undefined);
      }catch(reason){
        if(alive()){cache=undefined;load(undefined);fail(reason instanceof InvalidRange?"dates":"load")}
      }finally{reading=false}
    }
    function invalidate(){
      if(!alive())return;
      epoch.current++;cache=undefined;load(undefined);
      if(page==="weekly")void callback.current({action:"weekClose"});
      reload(n=>n+1);
    }
    function conceal(){
      if(!active)return;
      protectedView.current=true;concealed=true;epoch.current++;cache=undefined;load(undefined);stack.current=[];returning.current=undefined;
      set(initial(options));void callback.current({action:"weekClose"});
    }
    const subscriptions=[...(journalApps?[]:["privacy-changed"]),"privacy-hidden","privacy-session-locked","activity-tick"].map(name=>
      listen(name,()=>{
        if(!alive())return;
        if(name==="activity-tick"){
          if(timer==null&&!document.hidden)timer=window.setTimeout(()=>{timer=undefined;void refresh()},3000);
        }else if(name==="privacy-changed")invalidate();
        else conceal();
      }).catch(()=>undefined));
    document.addEventListener("visibilitychange",refresh);
    void refresh();
    return ()=>{
      active=false;epoch.current++;
      if(page==="weekly")void callback.current({action:"weekClose"});
      document.removeEventListener("visibilitychange",refresh);window.clearTimeout(timer);
      subscriptions.forEach(unsub=>void unsub.then(stop=>stop?.()));
    };
  },[key,retry,options.en]);
  function go(destination:Page,app?:string,m?:string){
    const container=root.current?.closest(".content-scroll");
    const focus=(document.activeElement as HTMLElement|null)?.dataset.insight;
    const view=page==="detail"&&s?.apps?.[0]?{...v,id:s.apps[0].id}:v;
    stack.current.push({view,scroll:container?.scrollTop??0,focus});
    const next=initial({page:destination,id:app,metric:m});
    next.pinned=pinned;
    if(["detail","reverse"].includes(destination)){
      if(weekly&&p){next.period="custom";next.from=p.start;next.to=p.end}
      else {next.period=span;next.from=from;next.to=to}
    }
    if(container)container.scrollTop=0;
    load(undefined);set(next);
  }
  if(protectedView.current)return null;
  if(manages)return <Privacy options={{...options,page,id}} onAction={onAction}/>;
  const label=(k:string)=>displayKeyName(k,options.en?"en":"zh");
  const buddy=(k:string)=>buddies[k]?.[options.en?"en":"zh"]??"";
  const measure=(m:string)=>titles[m]?t(...titles[m]):label(m.slice(4));
  const missing=t("未记录","Not recorded");
  const read=(x:number|null|undefined,m=metric)=>{
    if(x==null)return missing;
    if(m==="active"||m==="focus"){
      if(x>0&&x<1)return t("不足 1 秒","<1s");
      return [Math.floor(x/3600),Math.floor(x/60)%60,Math.floor(x)%60].map(n=>String(n).padStart(2,"0")).join(":");
    }
    const units:Record<string,string>={meters:t("米","m"),notches:t("格","notches"),scroll:t("点","pts")};
    return number(x)+" "+(units[m]??t("次",""));
  };
  const empty=<div className="r3-muted">{t("此范围没有可用记录","No available records in this range")}</div>;
  const action=(text:string,run:()=>void,disabled=false,origin=text)=><button type="button" className="btn" data-insight={origin} disabled={disabled} onClick={run}>{text}</button>;
  const access=(app?:string)=>action(t("应用权限","Permissions"),()=>go("access",app),false,"access"+(app??""));
  const select=(text:string,items:string[][],chosen:string,change:(key:string)=>void,disabled=false)=>
    <label className="r3-row">{text}<select value={chosen} disabled={disabled} onChange={e=>change(e.target.value)}>
      {items.map(([key,title])=><option key={key} value={key}>{title}</option>)}
    </select></label>;
  const tabs=(items:string[],selected:number,change:(i:number)=>void)=><div className="r3-tabs" role="tablist">
    {items.map((title,i)=><button role="tab" key={i} aria-selected={selected===i} onClick={()=>change(i)}>{title}</button>)}
  </div>;
  const measures=(metrics:string[])=>select(t("指标","Metric"),metrics.map(m=>[m,measure(m)]),metric,metric=>patch({metric}));
  const searchBox=(text:string)=><input className="r3-grow" value={search} type="search" placeholder={text} aria-label={text}
    autoComplete="off" onChange={e=>patch({search:e.target.value})}/>;
  const filters=(apps:Application[],permissions:boolean)=>{
    const categories=[...new Set(apps.map(a=>a.category??"").filter(Boolean))].sort();
    return <div className="r3-row">
      {searchBox(t("搜索应用","Find app"))}
      {select(t("分类","Category"),[["",t("全部","All")],...categories.map(c=>[c,c])],category,category=>patch({category}))}
      {permissions&&<>
        {select(t("权限","Permissions"),[["-1",t("全部","All")],...modes.map((m,i)=>[String(i),m])],String(mode),m=>patch({mode:Number(m)}))}
        <label><input type="checkbox" checked={stars} onChange={e=>patch({stars:e.target.checked})}/>{t("仅收藏","Favorites")}</label>
      </>}
      {action(t("清除筛选","Reset filters"),()=>patch({search:"",category:"",mode:-1,stars:false,sign:0}))}
    </div>
  };
  const modes=[t("完全排除","Excluded"),t("仅全局","Global only"),t("总量","Totals"),t("逐键","Per key")];
  const matches=(a:Application)=>(!category||category===a.category)&&(mode<0||mode===a.mode)&&(!stars||a.star)&&a.name.toLowerCase().includes(search.toLowerCase());
  const historyOnly=(a:Application)=>!s?.enabled||a.mode<2?t("仅历史","History only"):"";
  function datePicker(){
    const options=page==="compare"?[7,30,90,365].map(n=>["d"+n,t("近 "+n+" 天",n+" days")]):
      [["today",t("今日","Today")],["yesterday",t("昨日","Yesterday")],["week",t("本周","This week")],["lastWeek",t("上周","Last week")],
        ["month",t("本月","This month")],["year",t("今年","This year")],["all",t("全部","All")]];
    return <div className="r3-row">
      {select(t("北京日期","Beijing dates"),[...options,["custom",t("自定义","Custom")]],span,
      period=>patch({period,from:lo||hi,to:hi,cursor:-1}))}
      {span==="custom"?<>
        <label>{t("开始","From")} <input type="date" value={from} max={today} onChange={e=>patch({from:e.target.value,cursor:-1})}/></label>
        <label>{t("结束","To")} <input type="date" value={to} max={today} onChange={e=>patch({to:e.target.value,cursor:-1})}/></label>
      </>:<span className="r3-muted">{[lo,hi].filter(Boolean).join(" – ")}</span>}
      <small className="r3-muted">{t("仅本机","This device")}</small>
    </div>
  }
  function weekPicker(current:ReturnType<typeof period>){
    const recent=days(monday(today!),14).map((_,i)=>at(monday(today!),-7*i));
    if(!recent.includes(current.start))recent.push(current.start);
    const pin=(pinned:string)=>patch({pinned,cursor:-1});
    return <><div className="r3-row">
      {action(t("前一周","Previous"),()=>pin(at(current.start,-7)))}
      {select(t("北京周","Beijing week"),recent.map(d=>[d,d]),current.start,pin)}
      {action(t("后一周","Next"),()=>pin(at(current.start,7)),current.live)}
      <span className="r3-muted r3-grow">{current.end} · {t("仅本机","This device")}</span>
      {action(t("上周","Last week"),()=>pin(recent[1]))}
      {page==="board"&&action(t("个人周报","Weekly report"),()=>go("weekly"))}
      {page==="weekly"&&action(t("键帽风云榜","Key charts"),()=>go("board"))}
    </div>
    {current.live&&<div className="r3-muted">{t("本周进行中，变化仅比较已结束的同星期日期，榜单暂不结算。","Compare completed weekdays only. Ranks provisional.")}</div>}
    </>
  }
  function plot(labels:string[],lines:Line[]){
    const count=labels.length,index=v.cursor<0?count-1:Math.min(count-1,v.cursor);
    if(index<0)return null;
    const top=Math.max(1,...lines.flatMap(l=>l.values.map(x=>x??0)));
    const x=(i:number)=>count===1?350:700*i/(count-1);
    const y=(n:number)=>140-140*n/top;
    const point=(cursor:number)=>patch({cursor});
    return <div style={{padding:"8px 0"}}>
      <svg viewBox="0 0 700 140" preserveAspectRatio="none" aria-hidden="true" style={{display:"block",overflow:"visible",height:148,width:"100%"}}
        onClick={e=>{const r=e.currentTarget.getBoundingClientRect();point(Math.round((count-1)*(e.clientX-r.left)/r.width))}}>
        {[0,70,140].map(j=><path key={j} d={"M0 "+j+"H700"} stroke="var(--border)"/>)}
        {lines.map((l,i)=><g key={i} fill={colors[i]}>
          <path fill="none" stroke={colors[i]} strokeDasharray={["none","7 4","2 4","10 3 2 3"][i]} strokeWidth="2.3" vectorEffect="non-scaling-stroke"
            d={l.values.map((n,j)=>n==null?"":(l.values[j-1]==null?"M":"L")+x(j)+" "+y(n)).join(" ")}/>
          {l.values.map((n,j)=>n!=null&&(count<=35||l.values[j-1]==null||l.values[j+1]==null)&&<circle key={j} r={3} cx={x(j)} cy={y(n)}/>)}
        </g>)}
        <path d={"M"+x(index)+" 0V140"} stroke="var(--text-muted)"/>
      </svg>
      <div className="r3-row r3-muted" style={{justifyContent:"space-between",paddingTop:8}}>
        <span>{labels[0]}</span><strong>{labels[index]}</strong><span>{labels[count-1]}</span>
      </div>
      {count>1&&<input type="range" min="0" max={count-1} aria-label={t("查看各期数值","Inspect date")} aria-valuetext={labels[index]} value={index}
        onChange={e=>point(Number(e.target.value))} style={{width:"100%",accentColor:"var(--primary)"}}/>}
      <div aria-live="polite">{lines.map((line,i)=><div key={i} className="r3-row">
        <strong style={{color:colors[i]}}>{i+1}</strong><span className="r3-grow">{line.name}</span>
        <strong>{read(line.values[index])}</strong><small>{line.coverage?.[index]}</small>
      </div>)}</div>
    </div>
  }
  function keyTable(data:Snapshot,b:ReturnType<typeof board>){
    const names=[t("冠军榜","Top keys"),t("飙升榜","Risers"),t("新晋榜","Debuts"),t("连冠榜","Streaks")];
    const descriptions=[t("相同次数并列排名。","Ties share a place."),t("按两周之间上升位数排序。","Ranked by places gained."),
      t("首次进入前十，需有可核实的连续留存记录。","First top ten in verifiable retained history."),
      t("连续至少两周位列前三，遇缺周中断。","Top three for consecutive weeks. Gaps end a streak.")];
    const visible=b.tabs[tab].filter(r=>[r.key,label(r.key),buddies[r.key]?.id,buddy(r.key)].some(k=>k?.toLowerCase().includes(search.toLowerCase())));
    const leaders=visible.filter(r=>r.rank<=3);
    return card(b.full?t("键帽风云榜","Key charts"):t("已记录排名","Recorded ranking"),<>
      {tabs(names,tab,tab=>patch({tab,scan:tab>=2}))}
      <div className="r3-muted">{descriptions[tab]}</div>
      {searchBox(t("搜索键名或伙伴","Key or buddy"))}
      {!search&&!tab&&leaders.length===3&&leaders.every((r,i)=>r.rank===i+1)&&<div style={grid}>
        {[1,0,2].map(i=>{
          const r=leaders[i];
          return <button key={r.key} className="btn" data-insight={"podium"+r.key} style={{height:"auto",background:i?"var(--surface-muted)":"var(--primary-soft)"}}
            onClick={()=>go("keyWeek",r.key)}>
            {tile("#"+r.rank+"  "+label(r.key),read(r.total,"keys"),buddy(r.key))}
          </button>
        })}
      </div>}
      {!visible.length?(tab===2&&!b.verified?t("前史不完整，无法确认新晋。","Incomplete history. Debuts unverified."):
        tab&&!b.comparable?t("记录不足，无法比较完整的两周。","Two complete weeks required."):empty):
        <div className="r3-muted">{t("名次与键帽 · 本周走势 · 本期 / 上期 · 名次变化","Key · Daily trend · Current / Previous · Places")}</div>}
      <div>{visible.map(r=>{
        const values=p!.dates.map(d=>keyCount(data.days?.[d],r.key)),peak=Math.max(1,...values.map(n=>n??0));
        return <button type="button" key={r.key} data-insight={"rank"+r.key} className="btn r3-row" style={{...flex,minHeight:44,marginBottom:6}}
          onClick={()=>go("keyWeek",r.key)}>
          <b style={{minWidth:38}}>#{r.rank}</b><kbd>{label(r.key)}</kbd>
          <span className="r3-muted r3-grow">{tab===3?t("连续 "+r.streak+" 周",r.streak+" weeks"):buddy(r.key)}</span>
          <span style={{display:"flex",gap:3,height:24,width:58,alignItems:"flex-end"}} aria-hidden="true">
            {values.map((x,i)=><span key={i} style={{background:"var(--primary)",width:5,borderRadius:3,height:22*(x??0)/peak}}/>)}
          </span>
          <span style={{minWidth:110}}>{number(r.total)} / {r.before==null?"—":number(r.before)}</span>
          <span style={{minWidth:50}}>{r.gain==null?"—":signed(r.gain)}</span>
        </button>
      })}</div>
    </>)
  }
  function keyDetail(data:Snapshot,b:ReturnType<typeof board>){
    if(!id)return empty;
    const row=b.rows.find(r=>r.key===id),who=buddies[id],points=days(at(p!.end,1-v.size),v.size);
    const counts=p!.dates.map(d=>keyCount(data.days?.[d],id));
    return card(label(id),<>
      {who&&<div className="r3-row">
        <CompanionIcon keyName={id} size={86}/><div className="r3-grow">
          <h3>{buddy(id)}</h3><div>{who.hello[options.en?1:0]}</div>
          <div className="r3-muted">{who.line[options.en?1:0]}</div>
        </div>
      </div>}
      <div style={grid}>
        {tile(t("本期次数","Count"),row?number(row.total):counts.every(x=>x===0)?0:"—")}
        {tile(t("本期名次","Rank"),row?"#"+row.rank:"—")}
        {tile(t("单日最高","Peak day"),b.peak?number(b.peak.count):"—",b.peak?.date)}
        {tile(t("最佳完整周名次","Best full week"),b.best?"#"+b.best:"—")}
      </div>
      {row&&action(t("查看应用分布（显示名称）","App breakdown · shows names"),()=>go("distribution",id))}
      {tabs([7,30,90].map(n=>n+t(" 天"," days")),[7,30,90].indexOf(v.size),i=>patch({size:[7,30,90][i],cursor:-1}))}
      {plot(points,[{name:label(id),values:points.map(d=>keyCount(data.days?.[d],id))}])}
    </>)
  }
  function report(data:Snapshot,b:ReturnType<typeof board>){
    const source=data.days??{},ds=p!.dates,days=ds.map(d=>source[d]).filter(Boolean);
    const peak=ds.filter(d=>(value(source[d],"keys")??0)>0).sort((a,b)=>Number(source[b].keys)-Number(source[a].keys))[0];
    const winners=b.rows.filter(r=>r.rank===1).map(r=>label(r.key)),rise=b.risers[0],lead=rise??b.rows[0];
    const share=async()=>{
      const revision=epoch.current;
      try{
        const fresh=await privacyRequest<Snapshot>({action:"read",page:"week"});
        if(revision!==epoch.current)return;
        if(fresh.protected||fresh.today!==data.today||fresh.history!==data.history||fresh.revision!==data.revision)throw Error("Expired");
        await callback.current({action:"weekShare",revision:data.revision,history:data.history,from:p!.start,to:p!.end});
      }catch{if(revision===epoch.current)fail("save")}
    };
    const order=["1234567890","QWERTYUIOP","ASDFGHJKL","ZXCVBNM"].map(a=>Array.from(a));
    const counts=new Map(b.rows.map(r=>[r.key,r.total]));
    const heat=(key:string)=>{
      const total=counts.get(key);
      return <button key={key} type="button" disabled={!total} data-insight={"heat"+key} className="btn"
        style={{height:"auto",minWidth:0,flex:1,padding:"8px 3px",background:total?"rgba(var(--primary-rgb),"+(.1+.54*total/b.rows[0].total)+")":"var(--surface-muted)"}}
        aria-label={label(key)+" · "+read(total,"keys")} title={read(total,"keys")} onClick={()=>go("keyWeek",key)}>{label(key)}</button>
    };
    return <>
      {card(t("这一周发生了什么","Your week"),<>
        {!days.length?empty:<div className="r3-row">
          {lead&&<CompanionIcon keyName={lead.key} size={68}/>}
          <div className="r3-grow">
            {rise&&<strong>{t(label(rise.key)+" 上升 "+rise.gain+" 位，来到第 "+rise.rank+" 名",
              label(rise.key)+" climbed "+rise.gain+" places to #"+rise.rank)}</strong>}
            {!!winners.length&&<div>{t("最常用的键 ","Most used ")}{winners.join(" / ")}</div>}
            {peak&&<div>{t("按键最多 ","Busiest ")}{peak} · {read(value(source[peak],"keys"),"keys")}</div>}
            <small className="r3-muted">{days.length}{t(" 天有记录"," recorded days")}</small>
          </div>
          <button className="btn btn-primary" onClick={()=>void share()}>{t("分享周报","Share report")}</button>
        </div>}
        {action(t("查看本机应用变化（显示名称）","Local app changes · shows names"),()=>go("changes"))}
      </>)}
      {!!days.length&&card(t("每日读数","Daily readings"),<>
        <div style={grid}>{globals.map(m=>{
          const row=summary(days,m);
          return <button key={m} aria-pressed={metric===m} className="btn" style={{height:"auto",background:m===metric?"var(--primary-soft)":undefined}}
            onClick={()=>patch({metric:m})}>{tile(measure(m),read(row.total,m),row.recorded+t(" 天"," days"))}</button>
        })}</div>
        {plot(ds,[{name:measure(metric),values:ds.map(d=>value(source[d],metric))}])}
      </>)}
      {!!b.rows.length&&card(t("键盘热力图","Keyboard heatmap"),<>
        {order.map((keys,i)=><div style={{display:"flex",gap:6}} key={i}>{keys.map(heat)}</div>)}
        <div style={{...grid,gridTemplateColumns:"repeat(auto-fit,minmax(84px,1fr))"}}>{b.rows.filter(r=>!order.flat().includes(r.key)).map(r=>heat(r.key))}</div>
      </>)}
    </>
  }
  function distribution(data:Snapshot){
    const rows=(data.enabled?data.apps??[]:[]).filter(a=>a.mode===3).map(app=>({app,total:summary(app.rows,"value").total??0})).filter(r=>r.total>0)
      .sort((a,b)=>b.total-a.total);
    const total=sum(rows.map(r=>r.total)),global=chart?.rows.find(k=>k.key===id)?.total;
    return card(label(id??"")+" · "+t("应用分布","App breakdown"),<>
      <div style={grid}>{tile(t("全局","Global"),read(global,"keys"))}{tile(t("可见明细","Visible total"),read(total||null,"keys"))}{access()}</div>
      <span className="r3-muted">{t("占比仅计可见明细。点应用核对其全部按键总量。","Shares use visible detail only. Open an app for total keystrokes.")}</span>
      {!rows.length&&empty}
      {rows.map(r=><button type="button" className="btn r3-row" style={flex} key={r.app.id} data-insight={r.app.id} onClick={()=>go("changeDay",r.app.id)}>
        <strong>{r.app.name}</strong><span>{number(r.total)} · {number(100*r.total/total)}%</span></button>)}
    </>)
  }

  function changeView(data:Snapshot){
    const {rows,up,down,magnitude}=changes(data.apps??[],p!,metric);
    type Change=typeof rows[number];
    const time=metric==="active"||metric==="focus";
    const reasons:Record<string,string>={identity:t("身份变化","Identity changed"),monday:t("暂无已结束日期","No completed days"),
      empty:time&&!data.duration?t("未授权时长","Time permission off"):t("无留存记录","No retained data"),
      missing,partial:t("记录不完整","Partial coverage"),baseline:t("上期为零","Previous total zero"),zero:t("本期为零","Current total zero")};
    const delta=(r:Change)=>r.reason?reasons[r.reason]:r.diff===0?t("持平","Unchanged"):signed(r.diff!)+" · "+signed(r.rate!)+"%";
    const share=(r:Change)=>r.points==null?"":number(r.previousShare)+"% → "+number(r.share)+"% · "+signed(r.points)+t(" 个百分点"," pp");
    const mover=(r:Change|undefined,title:string)=>r?
      <button className="btn" data-insight={title} style={{height:"auto"}} onClick={()=>go("changeDay",r.app.id,metric)}>
        {tile(title,r.app.name,delta(r))}</button>:tile(title,"—",t("不可比","Not comparable"));
    const ds=p!.compared,prior=p!.previous;
    const top=card(t("应用变化分析","App changes"),<>
      <div className="r3-row">{measures(weeklyMetrics)}{access()}</div>
      {time&&!data.duration&&<span className="r3-muted">{t("时长未开启，仅显示已有历史。","Time tracking off. Retained history only.")}</span>}
      <small className="r3-muted">{ds.length?[ds,prior].map(x=>x[0]+" – "+x[x.length-1]).join(" / "):reasons.monday}</small>
      {!!ds.length&&page==="changes"&&<div style={grid}>{mover(up,t("增加最多","Largest gain"))}{mover(down,t("减少最多","Largest drop"))}</div>}
    </>);
    const coverage=(s:ReturnType<typeof summary>)=>s.recorded+"/"+ds.length+t(" 天"," days");
    if(page==="changeDay"){
      const r=rows.find(r=>r.app.id===id);
      if(!r)return <>{top}{empty}</>;
      const daily=(d:string)=>value(r.byDay[d],metric),text=(d:string)=>d+" · "+read(daily(d))+(r.byDay[d]?.partial?t("（部分）"," (partial)"):"");
      const current=t("本期","Current"),previous=t("上期","Previous");
      return <>{top}{card(r.app.name,<>
        <div style={grid}>
          {!!ds.length&&<>{tile(current,read(r.a.total),coverage(r.a))}{tile(previous,read(r.b.total),coverage(r.b))}{tile(t("变化","Change"),delta(r),share(r))}</>}
          {p!.live&&tile(t("今日","Today"),read(r.today))}
        </div>
        {plot(ds,[{name:current,values:ds.map(daily)},{name:previous,values:prior.map(daily)}])}
        {ds.map((d,i)=><button className="btn r3-row" key={d} style={flex} onClick={()=>patch({cursor:i})}>
          <span>{text(d)}</span><span>{text(prior[i])}</span></button>)}
        {action(t("查看应用详情","App details"),()=>go("detail",r.app.id))}
      </>)}</>
    }
    const visible=rows.filter(r=>matches(r.app)&&[true,(r.diff??0)>0,(r.diff??0)<0,!!r.reason][sign]);
    const total=(r:Change)=>(ds.length?r.a.total:r.today)??-1;
    visible.sort((a,b)=>sort==="diff"?magnitude(a,b):sort==="name"?a.app.name.localeCompare(b.app.name):total(b)-total(a)||a.app.id.localeCompare(b.app.id));
    return <>{top}{card(t("按应用核对","By app"),<>
      {filters(rows.map(r=>r.app),false)}
      <div className="r3-row">
      {tabs([t("全部","All"),t("增加","Up"),t("减少","Down"),t("不可比","Unavailable")],sign,sign=>patch({sign}))}
      {select(t("排序","Sort"),[["total",t("本期总量","Current")],["diff",t("变化绝对值","Magnitude")],["name",t("名称","Name")]],sort,sort=>patch({sort}))}
      </div>
      {!visible.length&&empty}
      {visible.map(r=><button key={r.app.id} className="btn r3-row" style={{...flex,height:"auto"}} data-insight={r.app.id}
         onClick={()=>go("changeDay",r.app.id,metric)}>
        <span className="r3-grow"><strong>{r.app.name} {historyOnly(r.app)}</strong>
          <small style={{display:"block"}}>{share(r)}</small>{p!.live&&<small>{t("今日 ","Today ")}{read(r.today)}</small>}</span>
        {!!ds.length&&<><span>{t("本期 ","Current ")}{read(r.a.total)} · {coverage(r.a)}<br/>{t("上期 ","Previous ")}{read(r.b.total)} · {coverage(r.b)}</span>
          <strong>{delta(r)}</strong></>}
      </button>)}
    </>)}</>
  }
  const inRange=(row:Day)=>row.date>=lo&&row.date<=hi;
  async function star(app:Application){
    if(writing||!s||app.conflict)return;
    const token=epoch.current;
    write(true);
    try{
      const result=await privacyRequest<Snapshot>({action:"rule",id:app.id,mode:app.mode,short:!!app.short,confirmed:true,
        star:!app.star,revision:s.revision,page:"apps",currentDay:true,anonymousNames:anonymous});
      if(!result.today||result.protected)throw Error("Expired");
      if(epoch.current===token)reload(n=>n+1);
    }catch{if(epoch.current===token)fail("save")}
    finally{if(epoch.current===token)write(false)}
  }
  function appList(data:Snapshot){
    const reverse=page==="reverse",apps=data.apps??[];
    const keys=new Set<string>();
    if(reverse){
      if(metric.startsWith("key:"))keys.add(metric);
      for(const app of apps)if(app.mode===3)for(const row of app.rows.filter(inRange))
        for(const key of Object.keys(row.keyCounts??{}))keys.add("key:"+key);
    }
    const options=reverse?[...metrics.filter(m=>!["keys","active","focus"].includes(m)),...[...keys].sort()]:metrics;
    const all=apps.filter(a=>!metric.startsWith("key:")||a.mode===3).map(app=>{
      const rows=app.rows.filter(inRange),x=summary(rows,metric);
      const y=app.rows.find(d=>d.date===at(data.today,-1)),previous=value(y,metric);
      const trend=span==="today"&&x.total&&previous?
        x.partial||y?.partial?t("部分记录","Partial"):t("较昨日 ","vs yesterday ")+signed(100*(x.total-previous)/previous)+"%":"";
      return {app,rows,total:x.total,rank:0,trend}
    }).filter(r=>r.rows.length).sort((a,b)=>(b.total??-1)-(a.total??-1));
    all.forEach((r,i)=>{if(r.total)r.rank=all[i-1]?.total===r.total?all[i-1].rank:i+1});
    const visible=all.filter(r=>reverse?!!r.total:matches(r.app));
    if(!reverse)visible.sort((a,b)=>Number(!!b.app.star)-Number(!!a.app.star));
    const total=sum(all.map(r=>r.total??0));
    return card(reverse?t("操作分布","Distribution"):t("应用统计","App statistics"),<>
      {journalApps&&!reverse&&<div className="r3-row">
        <small className="r3-muted r3-grow">{t("切出窗口或返回手账后恢复匿名。","Leaving this window or returning hides names.")}</small>
        {journalReveal?action(t("恢复匿名","Hide names"),resetJournal):
          action(t("临时显示名称","Show names"),()=>{if(document.hasFocus()&&!document.hidden)reveal(true)})}
      </div>}
      <div className="r3-row">
        {measures(options)}
        {!reverse&&<>
          {action(t("操作分布","Distribution"),()=>go("reverse"))}
          {action(t("对比与趋势","Compare"),()=>go("compare"))}
          {action(t("变化分析","Changes"),()=>go("changes"))}
        </>}
        {access()}
      </div>
      {!reverse&&filters(apps,true)}
      <div className="r3-muted">{measure(metric)} · {read(all.some(r=>r.total!=null)?total:null)} · {
        metric.startsWith("key:")?t("仅计可见逐键明细","Visible key counts only"):t("筛选不改变名次与占比","Filters keep ranks and shares")}</div>
      {!visible.length&&empty}
      {visible.map(({app,total:x,rank,trend})=><div className="r3-row" key={app.id}>
        <button className="btn r3-row r3-grow" style={{...flex,height:"auto"}} data-insight={app.id} onClick={()=>go("detail",app.id)}>
          <strong>{rank?"#"+rank:"—"}</strong>
          <span className="r3-grow" style={{display:"grid",gap:4}}><strong>{app.name}</strong>
            <small className="r3-muted">{[app.category,modes[app.mode],historyOnly(app),trend].filter(Boolean).join(" · ")}</small>
            {x!=null&&!!all[0].total&&<progress style={{width:"100%"}} value={x} max={all[0].total}/>}</span>
          <span>{read(x)}<br/><small>{total&&x!=null?number(100*x/total)+"%":"—"}</small></span>
        </button>
        {!reverse&&<>
          <button className="btn" onClick={()=>void star(app)} aria-pressed={!!app.star}
            disabled={writing||app.conflict} aria-label={t("切换收藏 ","Toggle favorite ")+app.name}>
            <svg width="16" height="16" role="presentation" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill={app.star?"currentColor":"none"}>
              <path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg>
          </button>
          {action(t("管理","Manage"),()=>go("access",app.id),false,"access"+app.id)}
        </>}
      </div>)}
    </>)
  }
  function details(data:Snapshot){
    const app=data.apps?.[0];
    if(!app)return empty;
    const rows=app.rows.filter(inRange),keys=app.mode===3?keyTotals(rows,"keyCounts"):[];
    const shortcuts=app.mode===3&&app.short&&data.globalShort?keyTotals(rows,"shortcuts"):[];
    const covered=summary(rows,"covered").total;
    return <>
      {card(app.name,<>
        <div className="r3-row">
          <span className="r3-grow">{modes[app.mode]} {historyOnly(app)}</span>
          {action(t("查看趋势","View trend"),()=>go("compare",app.id))}
          {access(app.id)}
          {action(t("清理记录","Clean up"),()=>go("local",app.id),!rows.length)}
        </div>
        {!rows.length?empty:<div style={grid}>{metrics.map(m=>{
          const x=summary(rows,m);
          const info=tile(measure(m),read(x.total,m),x.recorded+t(" 天"," days"));
          return ["keys","active","focus"].includes(m)?<div key={m}>{info}</div>:
            <button key={m} className="btn" data-insight={m} style={{height:"auto"}} onClick={()=>go("reverse",undefined,m)}>{info}</button>
        })}</div>}
      </>)}
      {!!rows.length&&card(t("键盘热力图与常用键","Keyboard heatmap and frequency"),<>
        {app.mode!==3?t("当前未授权逐键","Per-key counts off"):!keys.length?empty:<>
          <small>{t("按键覆盖 ","Keys covered ")}{number(sum(keys.map(k=>k[1])))} / {read(summary(rows,"keys").total,"keys")}</small>
          <div style={{...grid,gridTemplateColumns:"repeat(auto-fit,minmax(88px,1fr))"}}>{keys.map(([k,count])=>
            <button key={k} className="btn" data-insight={"key:"+k} style={{height:"auto",background:"rgba(var(--primary-rgb),"+(.04+.38*count/keys[0][1])+")"}}
              onClick={()=>go("reverse",undefined,"key:"+k)}>{tile(label(k),number(count))}</button>
          )}</div>
        </>}
      </>)}
      {!!rows.length&&card(t("快捷键","Shortcuts"),<>
        {!app.short||!data.globalShort||app.mode!==3?t("当前未授权快捷键","Shortcuts off"):<>
          <small>{t("按键覆盖 ","Keys covered ")}{read(covered,"keys")}</small>
          {!shortcuts.length?covered?t("触发 0 次","0 triggered"):empty:shortcuts.map(([k,x])=>
            <div className="r3-row" key={k}><kbd className="r3-grow">{k}</kbd><strong>{read(x,"keys")}</strong></div>)}
        </>}
      </>)}
    </>
  }
  function compare(data:Snapshot){
    const apps=data.apps??[],selection=ids.map(i=>apps.find(a=>a.id===i)).filter((a):a is Application=>!!a);
    const names=(app:Application)=>{
      const same=apps.filter(a=>a.name===app.name);
      return same.length>1?app.name+" · "+(same.indexOf(app)+1):app.name;
    };
    const choices=apps.filter(a=>!ids.includes(a.id)),n=dayCount(lo,hi),ds=days(lo,n);
    const periods=new Map<string,string[]>();
    for(const d of ds){
      const key=v.bucket==="day"?d:d.slice(0,7);
      if(!periods.has(key))periods.set(key,[]);
      periods.get(key)!.push(d);
    }
    const coverage=(x:ReturnType<typeof summary>,n:number)=>x.recorded+"/"+n+t(" 天"," days")+
      (x.partial?" · "+x.partial+t(" 天部分记录"," partial"):"");
    const series=selection.map(app=>{
      const source=new Map(app.rows.map(row=>[row.date,row]));
      const points=[...periods.values()].map(group=>{
        const data=summary(group.map(d=>source.get(d)),metric);
        return {amount:data.total,coverage:coverage(data,group.length)};
      });
      return {name:names(app),values:points.map(x=>x.amount),coverage:points.map(x=>x.coverage)};
    });
    return card(t("对比与趋势","Compare & trends"),<>
      <div className="r3-row">
        {select(t("应用 ","Apps ")+ids.length+"/4",[["",t("添加应用","Add app")],...choices.map(a=>[a.id,names(a)])],"",
          id=>{if(id&&ids.length<4)patch({ids:[...ids,id]})},ids.length>=4||!choices.length)}
        {measures(metrics)}
        {select(t("汇总","Group by"),[["day",t("按日","Daily")],["month",t("按月","Monthly")]],v.bucket,bucket=>patch({bucket,cursor:-1}))}
      </div>
      {!selection.length?(choices.length?t("选择最多四款应用以对比趋势。","Add up to four apps to compare."):empty):<>
        <div style={grid}>{selection.map((app,i)=>{
          const total=summary(app.rows,metric);
          return <div key={app.id} style={{borderTop:"3px solid "+colors[i],minWidth:0}}>
            {tile((i+1)+" · "+names(app),read(total.total),coverage(total,n))}
            <button className="btn" aria-label={t("移除 ","Remove ")+app.name} onClick={()=>patch({ids:ids.filter(id=>id!==app.id)})}>{t("移除","Remove")}</button>
          </div>
        })}</div>
        {plot([...periods.keys()],series)}
        <span className="r3-muted">{t("空缺表示未记录，零值落在基线上。按月只合计当前范围内有记录的日期。",
          "Gaps are missing records. Zero is on the baseline. Monthly totals only include recorded days in range.")}</span>
      </>}
    </>)
  }
  function content(data:Snapshot){
    switch(page){
      case "board":return chart&&keyTable(data,chart);
      case "keyWeek":return chart&&keyDetail(data,chart);
      case "weekly":return chart&&report(data,chart);
      case "distribution":return distribution(data);
      case "changes":case "changeDay":return changeView(data);
      case "apps":case "reverse":return appList(data);
      case "detail":return details(data);
      case "compare":return compare(data);
      default:return empty;
    }
  }
  return <div className="r3-stack" style={tnum} ref={root} tabIndex={-1}>
    {weekly?p&&weekPicker(p):datePicker()}
    {error&&<div className="r3-alert" role="alert">{error==="dates"?
      t("请核对日期。不能选未来日期，对比最多 366 天。","Check dates. No future days, maximum 366 days for comparison."):
      <>{t("未能确认最新数据或操作，请重新核对。","Unable to verify data or action. Please retry.")}
       {action(t("重新核对","Retry"),()=>reload(n=>n+1))}</>}</div>}
    {s&&!["board","keyWeek","weekly"].includes(page)&&(!s.enabled||s.paused||s.appPaused||s.fault)&&
      <div className="r3-muted">{t("当前暂停累计，仅显示已留存的记录。","Not counting. Showing retained history.")}</div>}
    {s?content(s):!error&&<div className="r3-card" style={{minHeight:128}} aria-busy="true"/>}
  </div>
}
