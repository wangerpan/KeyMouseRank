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
  revision?: number;
  nested?: boolean;
  taskView?: "compare"|"history"|"receipt";
  action: "weekShare" | "weekClose" | "header" | "navigate" | "back" | "pause" | "hide" | "friends" | "settings" | "reset";
};

import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {flushSync} from "react-dom";
import {NativeInsights} from "./NativeInsights";
import {Stopwatch} from "./Stopwatch";
import {Sharing} from "./Sharing";
import {Row,Confirm,usePage,type ToolProps} from "./PrivacyControls";
import {privacyRequest,groupRisk,untrusted,type Status} from "./privacyRequest";

type AppRow={date:string;keys:number;left:number;right:number;middle:number;meters:number;hasKeys?:boolean;hasShort?:boolean};
type Candidate={name:string;id:string};
type AppRecord=Candidate&{mode:number;short:boolean;star:boolean;category:string;conflict?:boolean;recordCount:number;rows?:AppRow[]};
type Cleanup={count:number;appCount:number;token:string};
type RotationScope={revision:string;outfits:number;favorites:number;excluded:number;queued:number;damaged:boolean};
interface Ledger extends Status {
  rotationScope?:RotationScope;
  enabled:boolean;appPaused:boolean;compact:boolean;duration:boolean;globalShort:boolean;logging:boolean;
  rowCount:number;appCount:number;excludedCount:number;detailCount:number;shortcutCount:number;folder:boolean;
  apps:AppRecord[];bytes?:number;checked?:boolean;log?:{date:string;kind:string;count:number}[];
  taskStatus?:string;taskCount?:number;candidate?:Candidate;preview?:Cleanup;restoreExclusions?:string[];
}
type Draft={action:string;title:string;body:string;revision:number;danger?:boolean;agree?:boolean;app?:AppRecord;scope?:object;
  rotationScope?:RotationScope;today?:string;
  mode?:number;short?:boolean;category?:string;star?:boolean;from?:string;to?:string;type?:string;choice?:string;
  duration?:boolean;candidates?:Candidate[];extended?:boolean;preview?:Cleanup;keepExcluded?:boolean;clear?:boolean;stage?:boolean;rowCount?:number};

// Keep the safety bar and the current ranking in place during name changes.
// This projection is used only for the same home view. Protection invalidates it.
const anonymousHome=(s:Ledger):Ledger=>({...s,apps:s.apps.map(app=>({...app,name:""}))});

export function Privacy(props:ToolProps) {
  const page=props.options.page;
  if(page==="tasks"||page==="receipt")return <Stopwatch {...props}/>;
  if(["home","center","access","sharing","local"].includes(page))return <PrivacyCenter {...props}/>;
  return <NativeInsights {...props}/>;
}

function PrivacyCenter({options:{page,en,id},onAction}:ToolProps) {
  const t=(a:string,b:string)=>en?b:a;
  const [metric,setMetric]=useState("keys");
  const [reveal,setReveal]=useState(false);
  const [metricRevision,setMetricRevision]=useState<number>();
  const [d,setDraft]=useState<Draft>();
  const [q,setQ]=useState(""),[mode,setMode]=useState(""),[category,setCategory]=useState(""),[stars,setStars]=useState(false);
  const home=page==="home";
  const [all,setAll]=useState(!id);
  const {s,run,error,setError,busy,retry,mask}=usePage<Ledger>({page,reveal:home&&reveal},t,home?3000:0,home?anonymousHome:undefined);
  const draftRef=useRef(d);draftRef.current=d;
  function cancel(){
    if(["enable","exclude"].includes(draftRef.current?.action??""))void privacyRequest({action:"cancelPick"}).catch(()=>{});
    setDraft(undefined);
  }
  useLayoutEffect(()=>{
    const clear=()=>{
      // These events come directly from the host, outside React's commit cycle.
      // Remove both visible and accessible labels before returning to the caller.
      if(!reveal&&draftRef.current?.action!=="reveal")return;
      flushSync(()=>{
        if(draftRef.current?.action==="reveal")setDraft(undefined);
        if(reveal){mask();setReveal(false);setMetricRevision(undefined)}
      });
    };
    const visibility=()=>{if(document.hidden)clear()};
    window.addEventListener("blur",clear);
    window.addEventListener("kmr-anonymize",clear);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      window.removeEventListener("blur",clear);
      window.removeEventListener("kmr-anonymize",clear);
      document.removeEventListener("visibilitychange",visibility);
    };
  },[reveal]);
  useEffect(()=>()=>{if(draftRef.current)void privacyRequest({action:"cancelPick"}).catch(()=>{})},[]);
  useLayoutEffect(()=>{
    if(d&&(!s||d.revision!==s.revision)){
      cancel();setError(t("状态已变化，原确认已失效。","State changed. Review again."));
    }
    if(reveal&&(!s&&!!error||s&&(untrusted(s)||s.revision!==metricRevision)))setReveal(false);
  },[s,error]);
  const hideNames=()=>{if(reveal){mask();setReveal(false);setMetricRevision(undefined)}};
  const hide=()=>void onAction({action:"hide"});
  const nav=(dest:PrivacyOptions["page"],title:string,app?:string)=>
    <button className="btn" data-origin={dest+(app||"")} onClick={()=>onAction({action:"navigate",page:dest,id:app,metric})}>{title}</button>;
  const notice=error&&<div role="alert" className="r3-alert">{error} <button className="btn" onClick={retry}>{t("重新核对","Recheck")}</button></div>;
  if(!s)return notice||<div className="r3-card" style={{minHeight:home?125:66}} aria-busy="true"/>;
  const {revision,today,groups}=s;
  const apps=all||page==="sharing"?s.apps:s.apps.filter(a=>a.id===id);
  const showAll=!all&&page!=="sharing"&&<div className="r3-row">
    {!apps.length&&<span className="r3-alert">{t("原软件已不可用。","App no longer available.")}</span>}
    <button className="btn" onClick={()=>setAll(true)}>{t("查看全部应用","All apps")}</button></div>;
  const uncertain=untrusted(s),restricted=uncertain||s.paused||!!s.fault;
  const confirm=(action:string,title:string,body:string,props:Partial<Draft>={})=>setDraft({action,title,body,revision,...props});
  const toggle=(action:string,value:boolean)=>void run({action,revision,value,confirmed:true});
  const pending=t("待核对","Review needed");
  const summary=s.fault==="permission"?t("监听不可用","Monitoring unavailable"):uncertain?pending:s.paused?t("全局已暂停","Counting paused"):
    !s.enabled?t("仅全局统计","Global only"):s.appPaused?t("应用统计已暂停","App counting paused"):t("全局与应用统计中","Counting globally and by app");
  const local=t("本机数据","Local data"),access=t("应用权限","App permissions"),center=t("隐私中心","Privacy center"),sharing=t("数据共享","Sharing");
  const attention=!groups||groups.some(groupRisk)||!!s.unconfirmedRemovals;
  const pause=<button className="btn" onClick={()=>onAction({action:"pause"})}>{s.paused?t("恢复全局统计","Resume counting"):t("暂停全部","Pause all")}</button>;
  const onlyApps=s.enabled&&!uncertain&&<button className="btn" disabled={busy||s.appPaused&&restricted} onClick={()=>toggle("appPause",!s.appPaused)}>
    {s.appPaused?t("恢复应用统计","Resume apps"):t("仅暂停应用统计","Pause apps only")}</button>;
  const changeCompact=<button className="btn" disabled={busy} onClick={()=>toggle("compact",!s.compact)}>{s.compact?t("标准隐私栏","Standard bar"):t("紧凑隐私栏","Compact bar")}</button>;
  const statusDetail=uncertain?pending:t("逐键 "+s.detailCount+" 款 · 排除 "+s.excludedCount+" 款",s.detailCount+" detailed · "+s.excludedCount+" excluded");
  const privacyText=t("应用身份和每日汇总仅在本机加密保存，保留至手动清理。不记录输入内容、按键顺序或坐标轨迹，不上传或导出。","App identities and daily totals are encrypted locally until deleted. No typed text, key sequences, movement trails, upload or export.");
  const timeText=t("按应用统计前台和活跃时长。关闭后保留既有历史。","Measure app foreground and active time. Disabling retains recorded time.");
  const excludes=t("完全排除优先于全局、应用、任务、成长和共享增量。关闭应用统计后仍需识别软件以匹配排除。","Exclusions override global, app, task, growth and sharing increments. Matching remains active when app statistics are off.");
  const modeNames=[t("完全排除","Exclude"),t("仅全局","Global only"),t("基础汇总","Totals"),t("详细统计","Detailed")];
  const protection=(s.fault||s.wipePending!=null)&&<div className="r3-alert r3-row" role="alert">
    <strong className="r3-grow">{s.wipePending!=null?t("上次清理未完成，统计保持暂停。","Cleanup incomplete. Counting paused."):
      s.fault==="storage"?t("加密库不可用，未恢复授权。","Encrypted store unavailable. Permissions remain restricted."):
      s.fault==="identity"?t("软件身份冲突，保持暂停。","App identity changed. Counting paused."):summary}</strong>
    {s.wipePending!=null?page!=="local"&&nav("local",t("继续清理","Retry cleanup")):
      s.fault==="permission"?<button className="btn" onClick={()=>onAction({action:"settings"})}>{t("检查权限","Check permission")}</button>:
      s.fault==="identity"?page!=="access"&&nav("access",access):
      home?nav("center",center):s.fault==="storage"?<button className="btn" onClick={retry}>{pending}</button>:
      <button className="btn" onClick={()=>confirm("restore",t("核对并解除限制","Review and restore"),
        t("请核对排除清单。恢复后不自动恢复逐键、快捷键和时长。","Check exclusions before restoring. Detail, shortcuts and timing are not restored automatically.")+" · "+(s.restoreExclusions??[]).join("、"),{scope:{globalShort:false}})}>{t("核对保护","Check protection")}</button>}
  </div>;
  const risk=attention&&page!=="sharing"&&<div className="r3-alert r3-row" role="status">
    <span className="r3-grow">{!groups?t("小组状态待核对","Groups unavailable"):
      groups.some(g=>g.privacy.unsaved||g.privacy.pauseUnsaved)?t("本次停发，设置尚未保存","Stopped, changes not saved"):
      groups.some(g=>g.privacy.pending.length)?t("共享已停发，有撤回待确认","Withdrawal pending"):t("共享或删除状态待核对","Check sharing or removal")}</span>
    {nav("sharing",t("处理待办","Review sharing"))}</div>;
  const enabledTitle=s.enabled?t("关闭应用统计","Disable app statistics"):t("开启应用统计","Enable app statistics");
  const accessControls=<>
    <Row title={t("按应用统计","App activity")} detail={privacyText}>
      <button className="btn btn-primary" disabled={busy||uncertain||(!s.enabled&&restricted)} onClick={()=>s.enabled?
        confirm("disable",enabledTitle,t("停止新增数据，撤销逐键、快捷键和时长授权。保留全局统计、排除、仅全局规则与独立变更日志。仍为排除识别软件。默认保留历史。","Stop app totals and revoke detail, shortcuts and time. Global counting, exclusions, global-only rules and logs remain. Keep history unless selected below."),{clear:false}):
        confirm("enable",enabledTitle,t("覆盖现在与以后可识别的所有软件。默认仅记录每日按键、点击、移动和滚动总量，不补计，不恢复旧授权。已有排除和仅全局规则保留。","Covers all identifiable apps now and in future. Daily keys, clicks, movement and scrolling totals only. No backfill or restored grants. Existing exclusions remain.")+" "+privacyText,{candidates:[]})}>{enabledTitle}</button>
      {onlyApps}
    </Row>
    <Row title={t("应用时长","App time")} detail={timeText}>
      <button className="btn" disabled={!s.enabled||busy||(!s.duration&&restricted)||uncertain} onClick={()=>s.duration?toggle("duration",false):confirm("duration",t("开启应用时长","Enable time"),timeText,{scope:{value:true}})}>{s.duration?t("停止时长","Stop timing"):t("开启时长","Enable timing")}</button>
    </Row>
    <Row title={t("全局快捷键","Global shortcuts")} detail={t("按日累计支持的快捷键次数，关闭时一并撤销所有应用的快捷键授权。","Count supported shortcuts daily. Disabling revokes all per-app shortcut grants.")}>
      <button className="btn" disabled={busy||(!s.globalShort&&restricted)||uncertain} onClick={()=>confirm("globalShort",s.globalShort?t("关闭全局快捷键","Disable shortcuts"):t("开启全局快捷键","Enable shortcuts"),t("保留历史。开启后各软件仍须单独授权。关闭将一并撤销各应用快捷键。","History stays. Enabling requires separate app grants. Disabling revokes those grants."),{scope:{value:!s.globalShort}})}>{s.globalShort?t("关闭","Disable"):t("开启","Enable")}</button>
    </Row></>;
  async function pick(){
    const a=await run({action:"pick",revision});
    if(!a?.candidate)return;
    const candidate=a.candidate;
    if(d){
      if(draftRef.current!==d)return;
      setDraft({...d,candidates:[...(d.candidates??[]).filter(x=>x.id!==candidate.id),candidate],agree:false});
    }else confirm("exclude",t("完全排除","Exclude")+" · "+candidate.name,excludes+" "+t("保留历史，保存最小匹配规则。","History stays. A minimal matching rule is stored."),{scope:{id:candidate.id}});
  }
  const cleanup=(app?:AppRecord)=>{
    const days=(app?[app]:apps).flatMap(a=>a.rows?.map(r=>r.date)??[]).sort();
    confirm("delete",t("清理","Clean up")+" · "+(app?.name||t("全部应用","All apps")),t("按北京时间删除，保留权限、排除、分类、全局历史和好友共享。","Deletes by Beijing date. Permissions, exclusions, categories, global history and sharing stay."),{danger:true,app,from:days[0]??today,to:days[days.length-1]??today,type:"rows"});
  };
  const patch=(fields:Partial<Draft>)=>setDraft({...d!,agree:false,...fields});
  const expanding=!!d?.app&&d.mode!==undefined&&(d.mode>d.app.mode||(!d.app.short&&d.short));
  const invalid=!d||d.revision!==revision||!!(d.action==="rule"&&expanding&&restricted)||
    (restricted&&(d.action==="enable"||d.action==="forget"&&!d.keepExcluded&&d.app!.mode<2))||
    (d.action==="delete"&&(!d.from||!d.to||d.from>d.to||d.to>today))||
    (d.action==="disable"&&d.stage&&s.rowCount!==d.rowCount)||(d.action==="wipe"&&(d.extended&&!groups||
    d.today!==s.today||d.rotationScope?.revision!==s.rotationScope?.revision))||(d.action==="resolve"&&!d.choice);
  const needAgree=d&&!(d.action==="disable"&&d.clear&&!d.stage)&&d.action!=="reveal"&&!(d.action==="delete"&&!d.preview);
  async function submit(){
    if(!d||invalid||busy||(needAgree&&!d.agree))return;
    const {action,app,mode,category,star,short,from,to,type,choice}=d;
    if(action==="reveal"){
      if(!document.hidden&&document.hasFocus()){mask();setMetricRevision(revision);setReveal(true)}
      cancel();return;
    }
    if(action==="disable"&&d.clear&&!d.stage){
      patch({stage:true,danger:true,rowCount:s?.rowCount});
      return;
    }
    const scope={id:app?.id??"*",from,to,type};
    if(action==="delete"&&!d.preview){
      const result=await run({action:"preview",revision,...scope});
      if(result?.preview?.count&&result.preview.token)patch({preview:result.preview});
      else if(result){setError(t("范围内没有匹配记录。","No matching records."));cancel()}
      return;
    }
    const payload=action==="disable"?{clear:!!d.clear}:action==="delete"?{...scope,token:d.preview?.token}:
      action==="enable"?{duration:!!d.duration,excludeIds:d.candidates?.map(a=>a.id)??[]}:
      action==="rule"?{id:app!.id,mode,category,star,short:mode===3&&!!short,release:app!.mode===0&&mode!==0,detail:mode===3}:
      action==="forget"?{id:app!.id,keepExcluded:!!d.keepExcluded,release:!d.keepExcluded}:
      action==="resolve"?{id:app!.id,choice,release:choice!=="protect"}:
      action==="wipe"?{extended:!!d.extended,rotationScope:d.rotationScope,today:d.today}:d.scope;
    const result=await run({action,revision,confirmed:true,...payload});
    if(result){cancel();if(action==="wipe"||action==="reset")onAction({action:"reset"})}
  }
  const allDataLabels=[t("整日记录","Entire daily totals"),t("逐键与快捷键","Keys and shortcuts"),t("仅快捷键","Shortcuts only")];
  const dialog=d&&d.revision===revision&&<Confirm title={d.title} t={t} busy={busy} cancel={cancel} hide={hide} danger={d.danger} submit={submit} disabled={invalid||!!(needAgree&&!d.agree)}
    key={String(!!d.stage||!!d.preview)}
    label={d.action==="disable"&&d.clear?(d.stage?t("关闭并永久清空","Disable and delete permanently"):t("核对清理范围","Review deletion")):d.action==="delete"&&!d.preview?t("预览范围","Preview scope"):t("确认","Confirm")}>
    <p>{d.body}</p>
    {d.action==="wipe"&&d.rotationScope&&<p className="r3-muted">{t("全部日期","All dates")} · {d.rotationScope.damaged?
      t("轮班数据无法读取，清理将一并移除原件。","Unreadable schedule data will also be removed."):
      t("穿搭 "+d.rotationScope.outfits+" 套，轮班收藏 "+d.rotationScope.favorites+" 位，排除 "+d.rotationScope.excluded+" 位，轮流名单 "+d.rotationScope.queued+" 位。",
      d.rotationScope.outfits+" outfits, "+d.rotationScope.favorites+" favorites, "+d.rotationScope.excluded+" exclusions, "+d.rotationScope.queued+" in rotation.")}</p>}
    <fieldset className="r3-options" disabled={busy}>
      {d.action==="disable"&&(!d.stage?<label><input type="checkbox" checked={!!d.clear} onChange={e=>patch({clear:e.target.checked})}/>{t("另行核对并清空全部应用记录","Also review and delete all app records")}</label>:
        <div className="r3-alert">{d.rowCount} {t("条日记录。将永久清空所有应用、全部日期的汇总、明细与时长，不可撤销。","daily records. Permanently delete all totals, details and time across every app and date. Irreversible.")}</div>)}
      {d.action==="enable"&&<>
        <button className="btn" onClick={pick}>{t("选择要排除的软件","Choose exclusions")}</button>
        {d.candidates?.map(a=><Row title={a.name} key={a.id}><button className="btn" onClick={()=>patch({candidates:d.candidates?.filter(x=>x.id!==a.id)})}>{t("移除","Remove")}</button></Row>)}
        <label><input type="checkbox" checked={!!d.duration} onChange={e=>patch({duration:e.target.checked})}/>{timeText}</label></>}
      {d.action==="rule"&&<>
        <select aria-label={access} value={d.mode} onChange={e=>patch({mode:+e.target.value,short:false})}>
          {modeNames.map((label,i)=><option value={i} key={i} disabled={(restricted&&i>d.app!.mode)||(!s.enabled&&i===3)}>{label}</option>)}
        </select>
        <p>{d.mode===0?excludes:d.mode===1?t("只计全局，历史保留。","Global only. History kept."):d.mode===2?t("按日汇总，不记录逐键。","Daily totals without individual keys."):t("同意为此软件额外记录每个按键的每日次数，可能暴露使用习惯。","Allow daily per-key counts for this app. This may reveal habits.")}</p>
        {d.app?.mode===0&&d.mode!==0&&<p className="r3-alert">{t("将解除完全排除，授权范围内的全局、应用、任务、成长与共享增量可能恢复。","Removing the exclusion may resume global, app, task, growth and sharing increments.")}</p>}
        {d.mode===3&&<label><input type="checkbox" checked={!!d.short} disabled={!s.globalShort||restricted&&!d.app?.short} onChange={e=>patch({short:e.target.checked})}/>{t("另行允许每日快捷键次数","Also allow daily shortcut counts")}</label>}
        <label>{t("分类","Category")} <input maxLength={20} value={d.category} onChange={e=>patch({category:e.target.value})}/></label>
        <label><input type="checkbox" checked={!!d.star} onChange={e=>patch({star:e.target.checked})}/>{t("收藏","Favorite")}</label></>}
      {d.action==="resolve"&&<select aria-label={access} value={d.choice??""} onChange={e=>patch({choice:e.target.value})}><option value="">{t("保持暂停","Remain paused")}</option>
        <option value="protect">{t("保护新身份","Protect new identity")}</option><option value="different">{t("确认其他软件","Treat as different")}</option><option value="remove">{t("解除旧排除","Remove old exclusion")}</option></select>}
      {d.action==="delete"&&(d.preview?<p className="r3-alert">{d.from} — {d.to} · {allDataLabels[["rows","keys","short"].indexOf(d.type!)]} · {d.preview.appCount} {t("款应用","apps")} · {d.preview.count} {t("条日记录，不可撤销","rows, irreversible")}</p>:
        <div className="r3-row">
          <input aria-label={t("开始日","Start")} type="date" value={d.from} max={today} onChange={e=>patch({from:e.target.value})}/>
          <input aria-label={t("结束日","End")} type="date" value={d.to} max={today} onChange={e=>patch({to:e.target.value})}/>
          <select aria-label={t("范围","Scope")} value={d.type} onChange={e=>patch({type:e.target.value})}>{["rows","keys","short"].map((x,i)=><option value={x} key={x}>{allDataLabels[i]}</option>)}</select></div>)}
      {d.action==="wipe"&&<label><input type="checkbox" checked={!!d.extended} disabled={s.wipePending!=null||!groups} onChange={e=>patch({extended:e.target.checked})}/>{t("同时清除本机好友累计，保留成员、服务端成绩与撤回待办，继续共享前需复核。","Also clear local group scores. Keep membership, remote scores and pending requests. Verify before resuming.")}{d.extended&&groups?.map(g=>g.title).join(" · ")}</label>}
      {needAgree&&<label><input type="checkbox" checked={!!d.agree} onChange={e=>patch({agree:e.target.checked})}/>{t("已核对并同意以上范围和后果","I agree to this scope and its consequences")}</label>}
    </fieldset>
  </Confirm>;
  if(home){
    const rank=uncertain?[]:apps.flatMap(app=>{
      const r=app.rows?.find(r=>r.date===today);
      if(!r)return [];
      const value=metric==="clicks"?r.left+r.middle+r.right:metric==="keys"?r.keys:r.meters;
      return value>0?[{app,value}]:[];
    }).sort((a,b)=>b.value-a.value);
    return <>
      <div className="r3-pinned r3-card">
        <div className="r3-row">
          <button className="r3-grow r3-link" data-origin="access" onClick={()=>onAction({action:"navigate",page:"access"})}><strong>{summary}</strong>{!s.compact&&<small>{statusDetail}</small>}</button>
          {!s.compact&&nav("local",t("仅本机","Local")+" · "+(s.rowCount??"—"))}
          {nav("sharing",sharing+" · "+(groups?.filter(g=>g.sharing).length??"—"))}
          {nav("center",center)}
          <details className="r3-menu" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.currentTarget.open=false}}}>
            <summary aria-label={t("更多操作","More actions")} className="btn"><svg width="16" height="14" viewBox="0 0 16 14" fill="currentColor"><circle cx="2" cy="7" r="1.5"/><circle cx="8" cy="7" r="1.5"/><circle cx="14" cy="7" r="1.5"/></svg></summary>
            <div onClick={e=>e.currentTarget.parentElement?.removeAttribute("open")}>{!uncertain&&pause}{onlyApps}{changeCompact}
              {nav("access",access)}{nav("local",local)}<button className="btn" onClick={hide}>{t("紧急隐藏","Hide now")}</button></div>
          </details>
        </div>
        {protection}{risk}{notice}
      </div>
      {(s.taskStatus==="running"||s.taskStatus==="held")&&<div className="r3-row" style={{marginBlock:12}}>
        {nav("tasks",s.taskStatus==="running"?t("秒表计时中","Stopwatch running"):t("秒表已暂停","Stopwatch paused"))}</div>}
      <section className="r3-card r3-stack" style={{marginBlock:14}}>
        <div className="r3-row"><strong className="r3-grow">{t("今日应用排行","Today by app")}</strong>
          <div className="segmented">{["keys","clicks","meters"].map((x,i)=><button key={x} className={"seg-btn"+(metric===x?" active":"")} onClick={()=>{setMetric(x);if(x!==metric)hideNames()}}>{[t("按键次数","Keys"),t("鼠标点击","Clicks"),t("光标移动","Distance")][i]}</button>)}</div></div>
        {rank.slice(0,5).map(({app,value},i)=><button key={app.id} data-origin={"detail"+app.id} className="r3-row r3-link" onClick={()=>onAction({action:"navigate",page:"detail",id:app.id,metric})}>
          <span className="r3-grow">{reveal&&metricRevision===revision&&app.name?app.name:t("应用 ","App ")+String(i+1).padStart(2,"0")}</span><progress value={value} max={rank[0].value}/>{value.toLocaleString()}{metric==="meters"?" m":""}</button>)}
        {!rank.length&&<div className="r3-muted">{uncertain?pending:s.enabled?t("今天还没有可排行的应用记录","No app activity to rank today"):t("应用统计未开启","App counting off")}</div>}
        <div className="r3-row"><span className="r3-grow r3-muted">{t("离开排行即匿名，进入详情或列表会显示名称。","Names clear on exit. Lists and details show names.")}</span>
          {!!rank.length&&<button className="btn" onClick={()=>reveal?hideNames():confirm("reveal",t("临时显示名称","Reveal names"),t("仅限本次排行。切换指标、离开或失焦立即收回。","Only for this ranking. Names clear on metric change, navigation or blur."))}>{reveal?t("隐藏名称","Hide names"):t("临时显示名称","Show names")}</button>}
          {nav("changes",t("变化分析","Changes"))}{nav("apps",t("查看全部","View all"))}</div>
      </section>{dialog}</>;
  }
  const wipe=<button className="btn btn-danger" disabled={busy} onClick={()=>confirm("wipe",t("清除本机历史","Clear local history"),t("永久删除本机历史、归档、回滚、应用记录、任务草稿与结算单、常用类别、日志、成就进度、伙伴穿搭、轮班、收藏与排除、今天固定、昨日冠军授权和过往计划。撤销应用明细和时长授权。保留应用排除、仅全局、分类、应用收藏、暂停和应用开关。","Permanently delete local history, archives, rollbacks, app records, drafts, receipts, favorites for tasks, logs, progress, outfits, schedules, buddy favorites and exclusions, today’s override, top-key consent and past plans. Revoke app detail and time grants. Keep exclusions, global-only rules, categories, app favorites, pauses and app switch."),{danger:true,extended:!!s.wipePending,today:s.today,rotationScope:s.rotationScope})}>{s.wipePending!=null?t("按原范围重试","Retry original scope"):t("清除本机历史","Clear local history")}</button>;
  return <div className="r3-stack">
    {protection}{risk}{notice}{showAll}
    {page==="center"&&<>
      <section className="r3-card">
        <Row title={summary} detail={statusDetail}>{!uncertain&&pause}{changeCompact}</Row>
        <Row title={t("紧急隐藏","Hide now")} detail={t("仅主动触发。隐藏后全局统计按原授权继续，秒表中断。","Manual only. Eligible global counts continue. Tasks are interrupted.")}>
          <button className="btn" role="switch" aria-checked={s.hotkey} disabled={busy} onClick={()=>toggle("hotkey",!s.hotkey)}>Alt + Shift + H · {s.hotkey?t("开","On"):t("关","Off")}</button></Row>
        {accessControls}
      </section>
      <div className="r3-row">{nav("access",access)}{nav("sharing",sharing)}{nav("local",local)}</div>
    </>}
    {page==="access"&&<>
      {!uncertain&&<section className="r3-card">{accessControls}</section>}
      <section className="r3-card r3-stack">
        <div className="r3-row"><strong className="r3-grow">{access}</strong>
          <button className="btn" disabled={busy||s.wipePending!=null||s.fault==="storage"} onClick={pick}>{t("添加完全排除","Add exclusion")}</button></div>
        <div className="r3-muted">{excludes}</div>
        <div className="r3-row">
          <input type="search" placeholder={t("搜索应用","Search apps")} value={q} autoComplete="off" onChange={e=>setQ(e.target.value)}/>
          <select aria-label={access} value={mode} onChange={e=>setMode(e.target.value)}><option value="">{t("所有权限","All permissions")}</option>{modeNames.map((m,i)=><option value={i} key={i}>{m}</option>)}</select>
          <select aria-label={t("分类","Category")} value={category} onChange={e=>setCategory(e.target.value)}><option value="">{t("所有分类","All categories")}</option>{Array.from(new Set(apps.map(a=>a.category).filter(Boolean))).map(c=><option key={c}>{c}</option>)}</select>
          <label><input type="checkbox" checked={stars} onChange={e=>setStars(e.target.checked)}/>{t("仅收藏","Favorites")}</label>
        </div>
        {apps.filter(a=>(!mode||a.mode===+mode)&&(!stars||a.star)&&(!category||a.category===category)&&a.name.toLowerCase().includes(q.toLowerCase())).map(a=>
          <Row key={a.id} title={a.name} detail={[modeNames[a.mode],a.category,a.short&&t("快捷键","Shortcuts")].filter(Boolean).join(" · ")}>
            {a.conflict?<button className="btn" onClick={()=>confirm("resolve",a.name,t("软件身份冲突。解除排除后可能恢复统计，不转移旧授权或历史。保存后仍暂停。","Identity conflict. Removing the exclusion may resume counts. Existing grants and history do not transfer. Review before resuming."),{app:a})}>{pending}</button>:
            <button className="btn" disabled={busy||uncertain} onClick={()=>confirm("rule",a.name,t("仅影响此后统计，历史单独清理。","Future counts only. Delete history separately."),{app:a,mode:a.mode,short:a.short,category:a.category,star:a.star})}>{t("编辑权限","Edit permissions")}</button>}
          </Row>)}
      </section>
    </>}
    {page==="local"&&<section className="r3-card">
      {s.wipePending!=null?wipe:<>
      <Row title={t("本机数据体检","Local data check")} detail={s.checked===true?t("本机检查已完成","Local check completed"):pending}>
        {s.bytes!=null&&<span>{Math.ceil(s.bytes/1024)} KB · {s.rowCount} {t("条日记录","daily records")}</span>}
        <button className="btn" disabled={busy} onClick={()=>run({action:"check",revision})}>{t("立即核对","Check now")}</button></Row>
      {s.fault==="storage"&&<Row title={t("加密库无法读取","Encrypted store unavailable")} detail={t("请先尝试核对或从备份恢复。","Try checking the store or recovering a backup first.")}>
        <button className="btn btn-danger" onClick={()=>confirm("reset",t("放弃损坏原库并重建","Replace damaged store"),t("永久放弃无法读取的本机应用记录、权限、排除、秒表草稿和全部结算单。后续保持暂停，需重新核对。","Permanently abandon unreadable local app records, permissions, exclusions, stopwatch draft and receipts. Counting remains paused until reviewed."),{danger:true})}>{t("放弃损坏原库并重建","Replace damaged store")}</button></Row>}
      {!uncertain&&<>
      <Row title={t("任务记录","Task history")} detail={s.taskCount}>{nav("tasks",t("键鼠秒表","Stopwatch"))}</Row>
      <Row title={t("应用记录与保护","App records")} detail={privacyText}><button className="btn" disabled={!(all?s.rowCount:apps[0]?.recordCount)} onClick={()=>cleanup(all?undefined:apps[0])}>{t("按日期清理","Clean by date")}</button></Row>
      {apps.map(a=><Row key={a.id} title={a.name} detail={modeNames[a.mode]+" · "+a.recordCount}>
        <button className="btn" disabled={!a.recordCount} onClick={()=>cleanup(a)}>{t("清理","Clean")}</button>
        {[true,false].map(keep=><button key={String(keep)} className="btn" disabled={!keep&&a.mode<2&&restricted}
          onClick={()=>confirm("forget",a.name,keep?t("永久删除此软件的历史与设置，仅保留完全排除匹配规则。","Permanently delete history and settings. Keep only the exclusion."):t("永久删除此软件的历史与设置，包括排除。后续可能重新计入全局、应用、任务、成长和共享。","Delete history and settings including exclusions. Future counts may resume globally and for apps, tasks, growth and sharing."),{danger:true,app:a,keepExcluded:keep})}>
          {keep?t("排除并清理","Exclude & clean"):t("彻底忘记","Forget")}</button>)}</Row>)}
      <Row title={t("权限变更日志","Permission log")} detail={t("仅保留北京日期、类别与次数。停用保留已有日志。","Only Beijing dates, categories and counts. Disabling keeps old entries.")}>
        <button className="btn" onClick={()=>s.logging?toggle("logging",false):confirm("logging",t("记录权限变化","Log changes"),t("在本机保留至手动清理。","Keep locally until removed."),{scope:{value:true}})}>{s.logging?t("停用","Disable"):t("启用","Enable")}</button>
        <button className="btn" disabled={!s.log?.length} onClick={()=>confirm("clearLog",t("清空日志","Clear log"),t("永久删除本机权限变更日志，不修改权限。","Permanently delete local permission logs only."),{danger:true})}>{t("清空日志","Clear log")}</button></Row>
      {s.log?.map(l=><div key={l.date+l.kind}>{l.date} · {l.kind} × {l.count}</div>)}
      <Row title={t("清除本机历史","Clear local history")}>{wipe}</Row>
      <Row title={t("重置应用授权","Reset app permissions")}><button className="btn btn-danger" disabled={restricted} onClick={()=>confirm("reset",t("重置应用授权","Reset app permissions"),t("永久移除应用记录、权限、日志和全部排除。保留全局历史和任务，暂停至复核。","Permanently remove app history, permissions, log and all exclusions. Global history and tasks remain. Review before resuming."),{danger:true})}>{t("重置","Reset")}</button></Row>
      </>}</>}
    </section>}
    {page==="sharing"&&<Sharing s={s} t={t} id={id} busy={busy} run={run} onAction={onAction}/>}
    {dialog}
  </div>;
}
