import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Confirm,Row,type ToolProps,usePage} from "./PrivacyControls";
import {untrusted,type Status,type Translate} from "./privacyRequest";

interface Receipt {
  id:string;number:number;day:string;end?:string;kind:number;seconds:number;keys:number;clicks:number;
  left:number;right:number;middle:number;meters:number;notches:number;scroll:number;pauses:number;interrupted:boolean;
}
interface Totals{count:number;keys:number;clicks:number;seconds:number;longest:number;ties:number}
interface Summary extends Totals {
  from:string;to:string;segment:number;segments:number;
  groups:(Totals&{k:number})[];trend:{date:string;time:number;count:number}[];
}
interface Snapshot extends Status {
  taskCount:number;taskFavorites:number;taskError?:boolean;available:boolean;timing:boolean;
  draftTask?:Receipt;tickets?:Receipt[];taskSummary?:Summary;offset:number;
  taskCompare?:Receipt[];receipt?:Receipt;ticketTotal:number;ticketPosition:number;previousTicket?:string;nextTicket?:string;
}
type Filter={period:string;from?:string;to?:string;cats:number[];len:number;longest:boolean;segment:number};
type View={tab:number;filter:Filter;offset:number;receiptId?:string;pick?:boolean;chosen:string[];compare?:boolean;baseline?:string;revision?:number};
type Dialog={title:string;op:string;revision:number;id?:string;mask?:number;filter?:Filter;next?:View;body?:string};
const initial=(tab:number):View=>({tab,filter:{period:tab===2?"week":"all",cats:[],len:0,longest:false,segment:0},offset:0,chosen:[]});
function clock(s:number){
  return [Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(x=>String(x).padStart(2,"0")).join(":");
}
const duration=(s:number)=>s>0&&s<1?"< 1 s":clock(s);
const colors=["#16857a","#3577ea","#cc691b","#9458cf","#39914b","#bc486d","#9d7042","#64748b"];

// Interpolation is display-only. The native monotonic clock owns every saved duration.
function Dial({s,label}:{s:Snapshot;label:string}){
  const [elapsed,setElapsed]=useState(0);
  useLayoutEffect(()=>{
    setElapsed(0);
    if(!s.timing)return;
    const at=performance.now();
    let id=0;
    const sync=()=>{
      clearInterval(id);
      if(!document.hidden)id=window.setInterval(()=>setElapsed((performance.now()-at)/1000),500);
    };
    sync();document.addEventListener("visibilitychange",sync);
    return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",sync)};
  },[s]);
  const seconds=(s.draftTask?.seconds??0)+elapsed;
  return <div className="r3-dial">
    <svg viewBox="0 0 200 200" aria-hidden="true" fill="none" strokeWidth="6">
      <circle cx="100" cy="100" r="94" stroke="var(--border)"/>
      <circle cx="100" cy="100" r="94" stroke="var(--primary)" pathLength="60" strokeLinecap="round" transform="rotate(-90 100 100)" strokeDasharray={seconds%60+" 60"}/>
      <circle cx="100" cy="100" r="84" stroke="var(--text-muted)" pathLength="60" strokeWidth="3" strokeDasharray=".1 .9"/>
    </svg>
    <div><div className="r3-muted">{label}</div><strong role="timer">{clock(seconds)}</strong></div>
  </div>
}

function Values({items,base,t,names,view}:{items:Receipt[];base?:string;t:Translate;names:string[];view?:(id:string)=>void}){
  const baseline=items.find(r=>r.id===base)??items[0];
  const labels=[t("净时长","Net time"),t("暂停次数","Pauses"),t("按键","Keys"),t("点击","Clicks"),t("左键","Left"),
    t("中键","Middle"),t("右键","Right"),t("光标","Cursor")+" (m)",t("滚轮格数","Notches"),t("连续滚动","Scroll"),
    t("按键 / 分钟","Keys / min"),t("点击 / 分钟","Clicks / min")];
  const values=(r:Receipt)=>[r.seconds,r.pauses,r.keys,r.clicks,r.left,r.middle,r.right,r.meters,r.notches,r.scroll,
    r.seconds<1?null:r.keys*60/r.seconds,r.seconds<1?null:r.clicks*60/r.seconds];
  const fmt=(i:number,n:number)=>i===0?duration(n):n.toLocaleString(undefined,{maximumFractionDigits:1});
  const baseValues=values(baseline);
  return <div className="r3-values">{items.map(r=>
    <div key={r.id} className={"r3-card"+(view&&r===baseline?" r3-baseline":"")}>
      {view&&<><button className="btn" data-task={r.id} onClick={()=>view(r.id)}>{names[r.kind]} #{r.number}</button>
        <p>{r.end} {r===baseline&&t("基准","Baseline")}</p></>}
      {values(r).map((n,i)=>{
        const b=baseValues[i];
        const diff=n==null||b==null?null:n-b;
        return <div key={i} className="r3-item r3-row">
          <span className="r3-muted r3-grow">{labels[i]}</span><b>{n==null?"—":fmt(i,n)}</b>
          {view&&r!==baseline&&<small>{diff==null?t("不可比","N/A"):!diff?t("相同","Equal"):
            (diff>0?"+":"−")+(i>0&&Math.abs(diff)<0.1?"<0.1":fmt(i,Math.abs(diff)))}</small>}
        </div>
      })}
    </div>)}</div>
}

function Review({summary:a,names,t,drill,segment}:{summary:Summary;names:string[];t:Translate;drill:(f:Partial<Filter>)=>void;segment:(n:number)=>void}){
  const [metric,setMetric]=useState<"time"|"count">("time");
  const max=Math.max(...a.trend.map(d=>d[metric]),1);
  const groups=[...a.groups].sort((x,y)=>y.seconds-x.seconds||x.k-y.k);
  let pct=0;
  const arcs=groups.map(g=>{
    const start=pct,length=a.seconds?100*g.seconds/a.seconds:0;
    pct+=length;
    return {g,start,length};
  });
  return <>
    <div className="r3-values">{[t("已完成","Tasks"),t("净时长","Time"),t("按键","Keys"),t("点击","Clicks")].map((label,i)=>
      <div className="r3-card" key={label}>{label}<h2>{[a.count,duration(a.seconds),a.keys,a.clicks][i]}</h2></div>)}</div>
    <section className="r3-card r3-stack">
      <div className="r3-row"><strong className="r3-grow">{t("每日趋势","Daily trend")}</strong>
        <div className="segmented">{(["time","count"] as const).map(k=><button key={k} className={"seg-btn"+(metric===k?" active":"")} onClick={()=>setMetric(k)}>{k==="time"?t("净时长","Net time"):t("完成数","Count")}</button>)}</div></div>
      <div className="r3-trend">{a.trend.map((day,i)=>{
        const label=day.date+" · "+(metric==="time"?duration(day.time):day.count);
        return <button className="r3-link" data-task={day.date} title={label} aria-label={label} key={day.date} onClick={()=>drill({period:"custom",from:day.date,to:day.date})}>
          <i style={{height:Math.max(2,day[metric]*100/max)}}/><small>{i%Math.ceil(a.trend.length/7)===0?day.date.slice(-2):" "}</small></button>
      })}</div>
      <div className="r3-row"><button className="btn" disabled={a.segment+1>=a.segments} onClick={()=>segment(a.segment+1)}>{t("更早","Earlier")}</button>
        {a.trend[0]?.date} — {a.trend[a.trend.length-1]?.date}
        <button className="btn" disabled={!a.segment} onClick={()=>segment(a.segment-1)}>{t("更近","Later")}</button></div>
    </section>
    <section className="r3-card">
      <Row title={t("分类汇总","Category totals")} detail={t("单次平均","Average")+" · "+duration(a.seconds/a.count)}>
        <button className="btn" data-task="longest" onClick={()=>drill({longest:true})}>{t("最长任务","Longest")+" · "+duration(a.longest)} × {a.ties}</button></Row>
      <div className="r3-row">
        {a.seconds>0?<svg className="r3-donut" viewBox="0 0 120 120">
          {arcs.map(({g,start,length})=>length>0&&<circle key={g.k} cx="60" cy="60" r="46" fill="none"
            stroke={colors[g.k]} strokeWidth={18} pathLength={100} strokeDasharray={length+" "+(100-length)}
            transform={"rotate("+(start*3.6-90)+" 60 60)"} pointerEvents="visiblePainted" style={{cursor:"pointer"}}
            onClick={()=>drill({cats:[g.k]})}><title>{names[g.k]} · {length.toFixed(1)}%</title></circle>)}
          <text x={60} y={65} textAnchor="middle" fill="currentColor">{groups.length} {t("类","types")}</text>
        </svg>:t("时长为零，无法计算占比","No share for zero time")}
        <div className="r3-grow">{groups.map(g=><button key={g.k} data-task={"kind"+g.k} className="r3-link r3-item r3-row" onClick={()=>drill({cats:[g.k]})}>
          <strong style={{borderLeft:"4px solid "+colors[g.k],paddingLeft:8}}>{names[g.k]}</strong>
          {a.seconds?(100*g.seconds/a.seconds).toFixed(1)+"%":"—"} · {g.count} {t("项","tasks")} · {duration(g.seconds)}
          <small>{t("平均","Avg")} {duration(g.seconds/g.count)} · {t("最长","Max")} {duration(g.longest)} · {g.keys} {t("键","keys")} · {g.clicks} {t("点击","clicks")}</small>
        </button>)}</div>
      </div>
      <button className="btn" data-task="all" onClick={()=>drill({})}>{t("查看任务记录","View all tasks")}</button>
    </section>
  </>
}

export function Stopwatch({options,onAction,taskTabs}:ToolProps){
  const t=(a:string,b:string)=>options.en?b:a;
  const names=[t("专注","Focus"),t("编程","Coding"),t("写作","Writing"),t("设计","Design"),t("学习","Study"),t("会议","Meeting"),t("游戏","Gaming"),t("其他","Other")];
  const [v,setView]=useState<View>(()=>options.id?{...initial(1),receiptId:options.id}:options.from?
    {...initial(1),filter:{...initial(1).filter,period:"custom",from:options.from,to:options.to}}:initial(0));
  const [kind,setKind]=useState(0);
  const [dialog,setDialog]=useState<Dialog>();
  const parent=useRef<View>();
  const saved=useRef<{scroll:number;id?:string}[]>([]);
  const returnTo=useRef<{scroll:number;id?:string}>();
  const {tab,offset,chosen,filter,compare,receiptId,pick}=v;
  const {s,run,busy,retry,error,setError}=usePage<Snapshot>(tab===0?{page:"tasks",timerOnly:true}:
    {page:"tasks",taskFilter:filter,offset,receiptId,taskIds:compare?chosen:undefined},t,tab===0?3000:0);
  const nested=receiptId||compare||parent.current;
  const callback=useRef(onAction);callback.current=onAction;
  const taskView=receiptId?"receipt":compare?"compare":parent.current?"history":undefined;
  useLayoutEffect(()=>{callback.current({action:"header",page:taskView?"receipt":"tasks",taskView})},[taskView]);
  const position=()=>document.querySelector<HTMLElement>(".content-scroll");
  function push(next:View){
    saved.current.push({scroll:position()?.scrollTop||0,id:(document.activeElement as HTMLElement)?.dataset.task});
    setView(next);position()?.scrollTo(0,0);
  }
  function back(){
    if(!nested||busy||dialog)return;
    returnTo.current=saved.current.pop();
    if(receiptId)setView({...v,receiptId:undefined});
    else if(compare)setView({...v,compare:false});
    else if(parent.current){setView(parent.current);parent.current=undefined}
  }
  useLayoutEffect(()=>{
    const pop=(e:Event)=>{if(nested){e.preventDefault();back()}};
    window.addEventListener("kmr-tool-back",pop);
    return ()=>window.removeEventListener("kmr-tool-back",pop);
  });
  function reset(next:View){
    saved.current=[];parent.current=undefined;returnTo.current=undefined;
    setView(next);position()?.scrollTo(0,0);
  }
  useLayoutEffect(()=>{
    if(!s){
      if(dialog)setDialog(undefined);
      return;
    }
    if(dialog&&s.revision!==dialog.revision){setDialog(undefined);setError(t("任务已变化，请重新核对。","Tasks changed. Review again."))}
    if(v.revision!=null&&v.revision!==s.revision&&chosen.length){
      setView({...v,chosen:[],compare:false,baseline:undefined,receiptId:undefined,pick:false,revision:undefined});
      setError(t("所选记录已变化，请重新选择。","Selection changed. Select again."));
    }
    if(returnTo.current){
      const {scroll,id}=returnTo.current;
      returnTo.current=undefined;
      position()?.scrollTo(0,scroll);
      if(id)position()?.querySelector<HTMLElement>('[data-task="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
    }
  },[s]);
  useEffect(()=>{
    if(!s||tab===0)return;
    let disposed=false;
    const timer=window.setInterval(async()=>{
      if(document.hidden||busy)return;
      const stamp=await run({action:"read",timerOnly:true},false);
      if(!disposed&&stamp&&(stamp.revision!==s.revision||stamp.today!==s.today||stamp.available!==s.available||stamp.fault!==s.fault||stamp.timing!==s.timing))retry();
    },5000);
    return ()=>{disposed=true;clearInterval(timer)};
  },[s,busy,tab]);
  const tabs=[t("计时","Timer"),t("任务记录","History"),t("复盘","Review")];
  const navigation=!receiptId&&!compare&&<div className="r3-tabs r3-hub" role="tablist" aria-label={t("键鼠秒表","Stopwatch")}>
    {tabs.map((name,i)=><button key={i} role="tab" aria-selected={tab===i} disabled={busy}
      onClick={()=>{if(i!==tab){if(!s||s.taskError||s.taskCount==null||untrusted(s))reset(initial(i));else change(initial(i))}}}>{name}</button>)}
  </div>;
  const header=taskTabs?createPortal(navigation,taskTabs):taskTabs===null?null:navigation;
  if(!s||s.taskError||s.taskCount==null||untrusted(s)){
    return <>{header}<div className="r3-card" aria-busy={!s&&!error}>{(s||error)&&<>
      <p role="alert">{error||t("任务数据无法核实，已收起。","Task data hidden pending verification.")}</p>
      <button className="btn" onClick={()=>{reset(initial(1));retry()}}>{t("重新核对","Recheck")}</button>
    </>}</div></>
  }
  const item=s.draftTask,r=s.receipt,a=s.taskSummary;
  const revision=s.revision;
  const readonly=busy||!s.available;
  const label=(r:Receipt)=>names[r.kind]+" #"+r.number;
  const op=async(operation:string,id?:string,mask?:number)=>{
    if(!s.available||busy)return;
    const extra=operation==="finish"?{timerOnly:false,offset:0,receiptId:id}:operation==="repeat"?{timerOnly:true}:
      operation==="delete"?{taskIds:undefined,receiptId:undefined}:{};
    const result=await run({action:"task",op:operation,id,kind,mask,revision,confirmed:true,...extra});
    setDialog(undefined);
    if(!result)return;
    if(operation==="finish")reset({...initial(1),receiptId:id});
    if(operation==="repeat")reset(initial(0));
    if(operation==="delete")reset({...v,compare:false,chosen:[],pick:false,receiptId:compare?undefined:s.nextTicket??s.previousTicket});
    if(operation==="clear")reset(initial(1));
  };
  const ask=(op:string,title:string,extra:Partial<Dialog>)=>setDialog({op,title,revision,...extra});
  function change(next:View,drill=false){
    if(chosen.length){ask("switch",t("放弃本次多选？","Clear selection?"),{body:t("切换后清空所选结算单，不删除任何记录。","Only the current selection will be cleared."),next});return}
    setDialog(undefined);
    if(drill){parent.current=v;push(next)}else reset(next);
  }
  const d=dialog, f=d?.filter;
  const patch=(x:Partial<Filter>)=>setDialog({...d!,filter:{...f!,...x}});
  const count=a?.count??0;
  const rows=s.taskCompare;
  const select=(ticket:Receipt)=>{
    if(!pick){push({...v,receiptId:ticket.id});return}
    setView({...v,revision,chosen:chosen.includes(ticket.id)?chosen.filter(k=>k!==ticket.id):[...chosen,ticket.id]});
  };
  const interrupted=t("曾中断，仅含已保存的进度。","Interrupted. Saved progress only.");
  const validDates=!f||f.period!=="custom"||!!f.from&&!!f.to&&f.from<=f.to&&f.to<=s.today;
  const filterSummary=[a&&a.from+" — "+a.to,...filter.cats.map(k=>names[k]),filter.longest&&t("仅最长","Longest only")].filter(Boolean).join(" · ");
  return <>{header}<div className="r3-stack">
    {error&&<div className="r3-alert" role="alert">{error}</div>}
    {!s.available&&<div className="r3-alert">{t("当前仅可查看。恢复全局输入后，须手动继续。","Read only. Resume tasks manually after restoring input.")}
      {s.fault==="permission"?<button className="btn" onClick={()=>onAction({action:"settings"})}>{t("检查权限","Check permission")}</button>:s.paused&&<button className="btn" onClick={()=>onAction({action:"pause"})}>{t("恢复统计","Resume counting")}</button>}</div>}
    {r?<><Row title={label(r)} detail={r.day+" → "+r.end+" · "+t("北京结算日","Beijing date")}>
      <button className="btn" disabled={!s.previousTicket} onClick={()=>setView({...v,receiptId:s.previousTicket})}>{t("上一条","Previous")}</button>
      {s.ticketPosition+1} / {s.ticketTotal}
      <button className="btn" disabled={!s.nextTicket} onClick={()=>setView({...v,receiptId:s.nextTicket})}>{t("下一条","Next")}</button>
    </Row>
    {r.interrupted&&<div className="r3-alert">{interrupted}</div>}
    <Values items={[r]} t={t} names={names}/>
    <div className="r3-row"><button className="btn" onClick={back}>{compare?t("返回对比","Back to comparison"):t("返回任务记录","Back to history")}</button>
      {item?<button className="btn" onClick={()=>reset(initial(0))}>{t("查看当前任务","Current task")}</button>:
        <button className="btn btn-primary" disabled={readonly} onClick={()=>op("repeat",r.id)}>{t("再来一次","Repeat task")}</button>}
      <button className="btn btn-danger" disabled={readonly} onClick={()=>ask("delete",t("删除结算单","Delete receipt"),{id:r.id,body:label(r)+" · "+r.end+" · "+duration(r.seconds)+t("。此操作不可撤销，将重算本机复盘。"," · Irreversible. Local review will be recalculated.")})}>{t("删除结算单","Delete receipt")}</button>
    </div></>:compare&&rows?.length?<>
      <div className="r3-row"><button className="btn" onClick={back}>{t("调整选择","Edit selection")}</button>
        <label>{t("对比基准","Baseline")} <select value={v.baseline} onChange={e=>setView({...v,baseline:e.target.value})}>
          {rows.map(item=><option value={item.id} key={item.id}>{label(item)}</option>)}</select></label>
      </div>
      <Values items={rows} base={v.baseline} view={id=>push({...v,receiptId:id})} t={t} names={names}/>
      <div className="r3-muted">{t("差值为各项减去基准，按原值计算。不足一秒不计算频率。","Differences use raw values minus the baseline. Rates omitted under one second.")}</div>
    </>:tab===0?<section className="r3-card r3-stack">
      <Dial s={s} label={item?(s.timing?t("计时中","Running"):t("已暂停","Paused")):t("准备开始","Ready")}/>
      <div className="r3-row" style={{justifyContent:"center"}}>
        {item?<><strong>{label(item)} · {item.day}</strong>
          <button className="btn btn-primary" disabled={readonly||item.day>s.today} onClick={()=>op(s.timing?"pause":"resume",item.id)}>{s.timing?t("暂停计时","Pause timer"):t("继续计时","Resume timer")}</button>
          <button className="btn" disabled={readonly||item.day>s.today} onClick={()=>op("finish",item.id)}>{t("结束并结算","Finish & save")}</button>
          {!s.timing&&<button className="btn btn-danger" disabled={readonly} onClick={()=>ask("discard",t("放弃任务","Discard task"),{id:item.id,body:label(item)+t("。永久删除此草稿，不生成结算单。"," · Delete this draft permanently without a receipt.")})}>{t("放弃","Discard")}</button>}
        </>:<>
          <select aria-label={t("任务类别","Category")} value={kind} onChange={e=>setKind(+e.target.value)}>
            {names.map((name,i)=>({name,i,pinned:!!(s.taskFavorites&(1<<i))})).sort((x,y)=>Number(y.pinned)-Number(x.pinned)).map(({name,i,pinned})=>
              <option key={i} value={i}>{pinned?t("常用 · ","Favorite · "):""}{name}</option>)}</select>
          <button className="btn" disabled={readonly} onClick={()=>ask("favorites",t("常用类别","Favorites"),{mask:s.taskFavorites})}>{t("常用类别","Favorites")}</button>
          <button className="btn btn-primary" disabled={readonly} onClick={()=>op("start")}>{t("开始计时","Start timer")}</button>
        </>}
      </div>
      {item?.interrupted&&<div className="r3-alert">{interrupted}</div>}
      {item&&item.day>s.today&&<div className="r3-alert">{t("系统日期早于开始日，请校正后重试。","Correct the system date before resuming.")}</div>}
      {item&&<Values items={[item]} t={t} names={names}/>}
      <div className="r3-muted">{t("仅使用有效全局输入，完全排除的软件及本应用前台操作不计。净时长含阅读与空闲，扣除暂停。仅本机加密保存，锁屏、隐藏或中断后手动继续。","Eligible global input only. Exclusions and this app in front are skipped. Net time includes idle time and excludes pauses. Encrypted locally. Resume manually after interruptions.")}</div>
    </section>:<>
      <div className="r3-row">
        <span className="r3-grow">{t("北京结算日","Beijing end date")} · {filterSummary}</span>
        <button className="btn" onClick={()=>ask("filter",t("筛选","Filters"),{filter:{...filter,from:a?.from??s.today,to:a?.to??s.today}})}>{t("筛选","Filters")}</button>
        <button className="btn" onClick={()=>change(initial(tab))}>{t("清除筛选","Reset filters")}</button>
        <button className="btn" disabled={!pick&&count<2} onClick={()=>tab===2?change({...v,tab:1,pick:true},true):setView({...v,pick:!pick,chosen:[]})}>
          {pick?t("退出多选","Exit selection"):t("对比结算单","Compare receipts")}</button>
      </div>
      {item&&<div className="r3-muted">{t("未结算任务不计入汇总。","The unfinished task is excluded.")}</div>}
      {!count?<div className="r3-card">{t("没有匹配的结算单","No matching receipts")}</div>:tab===2&&a?<Review summary={a} names={names} t={t}
        segment={segment=>setView({...v,filter:{...filter,segment}})}
        drill={patch=>change({...v,tab:1,offset:0,filter:{...filter,...patch,segment:0}},true)}/>:
        <section className="r3-card">
          {s.tickets?.map(item=><Row key={item.id} title={label(item)+" · "+duration(item.seconds)} detail={[item.end,item.keys+" "+t("键","keys"),item.clicks+" "+t("点击","clicks"),item.interrupted&&interrupted].filter(Boolean).join(" · ")}>
            <button className="btn" data-task={item.id} aria-pressed={pick?chosen.includes(item.id):undefined} disabled={pick&&chosen.length>=4&&!chosen.includes(item.id)} onClick={()=>select(item)}>
              {!pick?t("查看原单","View receipt"):chosen.includes(item.id)?t("取消选择","Deselect"):t("选择","Select")}</button></Row>)}
          <div className="r3-row">
            <button className="btn" disabled={!s.offset} onClick={()=>setView({...v,offset:s.offset-10})}>{t("上一页","Previous")}</button>
            {Math.floor(s.offset/10)+1} / {Math.ceil(count/10)}
            <button className="btn" disabled={s.offset+10>=count} onClick={()=>setView({...v,offset:s.offset+10})}>{t("下一页","Next")}</button>
            <button className="btn btn-danger" disabled={readonly} onClick={()=>ask("clear",t("清空全部结算单","Clear all receipts"),{body:t("永久删除全部结算单（包含未筛选项），保留当前任务、常用类别及全局历史。共 ","Permanently remove all receipts including filtered-out items. Keep draft, favorites and global history. Total ")+s.taskCount})}>{t("清空全部结算单","Clear all receipts")}</button>
          </div>
        </section>}
      {pick&&<div className="r3-selection r3-card r3-row">
        <strong>{t("已选","Selected")} {chosen.length}/4</strong>
        {chosen.map((id,i)=><button className="btn" key={id} onClick={()=>setView({...v,chosen:chosen.filter(k=>k!==id)})}>{t("移除第 ","Remove #")}{i+1}{t(" 项","")}</button>)}
        <button className="btn btn-primary" data-task="compare" disabled={chosen.length<2} onClick={()=>push({...v,compare:true,baseline:chosen.includes(v.baseline??"")?v.baseline:chosen[0]})}>{t("开始对比","Compare")}</button>
      </div>}
    </>}
    {d&&d.revision===revision&&<Confirm t={t} title={d.title} label={t("确认","Confirm")} busy={busy} hide={()=>void onAction({action:"hide"})} cancel={()=>setDialog(undefined)} disabled={!validDates}
      danger={["delete","discard","clear"].includes(d.op)} submit={()=>{
        if(f)change({...initial(tab),filter:{...f,segment:0}});
        else if(d.next){setDialog(undefined);reset(d.next)}
        else void op(d.op,d.id,d.mask);
      }}>
      {d.body&&<p>{d.body}</p>}
      {f&&<div className="r3-options">
        <select aria-label={t("日期","Period")} value={f.period} onChange={e=>patch({period:e.target.value})}>
          {["all","today","week","month","custom"].map((period,i)=><option key={period} value={period}>{[t("全部","All"),t("今天","Today"),t("本周","This week"),t("本月","This month"),t("自定义","Custom")][i]}</option>)}</select>
        {f.period==="custom"&&<div className="r3-row"><input aria-label={t("开始日","From")} type="date" value={f.from} max={s.today} onChange={e=>patch({from:e.target.value})}/>
          <input aria-label={t("结束日","To")} type="date" value={f.to} max={s.today} onChange={e=>patch({to:e.target.value})}/></div>}
        <select aria-label={t("净时长","Duration")} value={f.len} onChange={e=>patch({len:+e.target.value})}>
          {[t("不限时长","Any duration"),"< 15 min","15 ≤ min < 30","30 ≤ min < 60","≥ 60 min"].map((x,i)=><option value={i} key={i}>{x}</option>)}</select>
        <label><input type="checkbox" checked={f.longest} onChange={e=>patch({longest:e.target.checked})}/>{t("仅最长任务","Longest only")}</label></div>}
      {(f||d.op==="favorites")&&<div className="r3-row">{names.map((name,k)=><label key={k}><input type="checkbox" checked={f?f.cats.includes(k):!!(d.mask!&(1<<k))}
        onChange={e=>f?patch({cats:e.target.checked?[...f.cats,k]:f.cats.filter(i=>i!==k)}):setDialog({...d,mask:d.mask!^(1<<k)})}/>{name}</label>)}</div>}
    </Confirm>}
  </div></>
}
