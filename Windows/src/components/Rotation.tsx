import {useEffect, useRef, useState} from "react";
import {listen} from "@tauri-apps/api/event";
import {invoke} from "@tauri-apps/api/core";
import type {DashboardSnapshot,ShortcutDef} from "../types";
import type {CompanionRole} from "../studio/loader";
import {ShareCard} from "./ShareCard";
import {CompanionIcon} from "./CompanionIcon";
import {confirmAction,cancelPendingAction} from "./TaskDialog";
import {mustRestart,reordered,requestRotation,type Plan,type Preview,type Schedule,type Mode} from "./rotationModel";
import "./Rotation.css";

type Intent={target:string;id:number};
type Props={snapshot:DashboardSnapshot;catalog:ShortcutDef[];en:boolean;intent:Intent;close:()=>void};

export function Companions({snapshot,catalog,en,intent,close}:Props){
  const [tab,show]=useState(intent.target==="closet"?"closet":"schedule");
  const [role,dress]=useState<string>();
  const [saved,setSaved]=useState<Schedule>();
  const [failed,fail]=useState(false);
  const [version,reload]=useState(0);
  const consumed=useRef(-1);
  const t=(zh:string,english:string)=>en?english:zh;
  const native="__TAURI_INTERNALS__" in window;
  useEffect(()=>{
    show(intent.target==="closet"?"closet":"schedule");
    dress(undefined);
  },[intent]);
  useEffect(()=>{
    if(!native)return;
    let seq=0,active=true;
    const refresh=async()=>{
      const id=++seq;
      try{
        const next=await requestRotation("read");
        if(!active||id!==seq)return;
        if(next.history!==snapshot.historyRevision||next.today!==snapshot.today)throw Error();
        setSaved(next);
        fail(false);
      }catch{
        if(active&&id===seq){fail(true);setSaved(undefined)}
      }
    };
    const clear=()=>{
      seq++;
      cancelPendingAction();
      setSaved(undefined);
      dress(undefined);
      fail(true);
    };
    const events=[listen("rotation-changed",refresh),listen("rotation-painted",refresh),
      listen("floating-settings",refresh),listen("rotation-reset",clear)];
    const visible=()=>{if(!document.hidden)void refresh()};
    document.addEventListener("visibilitychange",visible);
    window.addEventListener("focus",visible);
    window.addEventListener("kmr-rotation-reset",clear);
    void refresh();
    return ()=>{
      active=false;
      seq++;
      events.forEach(stop=>void stop.then(fn=>fn()));
      document.removeEventListener("visibilitychange",visible);
      window.removeEventListener("focus",visible);
      window.removeEventListener("kmr-rotation-reset",clear);
    };
  },[native,snapshot.today,snapshot.historyRevision,version]);
  return <>
    <div className="segmented" style={{marginBottom:12}}>
      {(["closet","schedule"] as const).map(id=><button key={id} className={"seg-btn"+(id===tab?" active":"")} aria-pressed={id===tab}
        onClick={()=>show(id)}>{id==="closet"?t("衣橱","Closet"):t("轮班","Schedule")}</button>)}
    </div>
    {failed&&<div role="alert" className="r3-alert">{t("无法核实排班和穿搭，请确认保护状态。","Check protection before editing your schedule.")}
      <button className="btn" onClick={()=>reload(n=>n+1)}>{t("重新读取","Retry")}</button></div>}
    {!failed&&(tab==="closet"&&(!native||saved)?<ShareCard snapshot={snapshot} template="closet" catalog={catalog} close={close}
      schedule={saved} initialRole={role}/>:
      saved?<Rotation saved={saved} en={en} intent={intent} intentDone={consumed} refresh={()=>reload(n=>n+1)}
        closet={id=>{dress(id);show("closet")}}/>:
        !native?<p>{t("请在桌面客户端管理轮班。","Manage schedules in the desktop app.")}</p>:<progress/>)}
  </>;
}

type EditorProps={saved:Schedule;en:boolean;intent:Intent;intentDone:{current:number};refresh:()=>void;closet:(id:string)=>void};
const modes:Mode[]=["fixed","random","week","queue","champion"];
function Rotation({saved,en,intent,intentDone,refresh,closet}:EditorProps){
  const t=(zh:string,english:string)=>en?english:zh;
  const titles:Record<Mode,string>={fixed:t("固定伙伴","Fixed buddy"),random:t("每日随机","Daily random"),
    week:t("每周排班","Weekly"),queue:t("轮流上班","Rotation"),champion:t("昨日冠军","Yesterday’s top key")};
  const reasons:Record<string,string>={...titles,pin:t("今天固定","Today only"),fallback:t("用固定伙伴","Fallback"),
    tie:t("并列第一中选取","Selected from tied leaders"),later:t("届时确定","To be decided"),example:t("示意，未授权","Example only"),
    noWinner:t("无可用冠军，用回退","No eligible winner · fallback"),empty:t("无可用收藏，用回退","No eligible favorites · fallback"),
    unavailable:t("角色不可用，用回退","Unavailable · fallback")};
  const errors:Record<string,string>={
    fixed:t("请选择固定伙伴。","Choose a fixed buddy."),fallback:t("请选择允许自动轮班的回退伙伴。","Choose an eligible fallback."),
    empty:t("请至少收藏一位可轮班伙伴。","Add at least one eligible favorite."),queue:t("请先添加轮班伙伴。","Add buddies to the rotation."),
    conflict:t("请先处理排除冲突。","Resolve the exclusions first."),blocked:t("保护中，无法操作。","Protected. Changes are unavailable."),
    stale:t("日期、保护或排班已变化，请重新读取。","Date, protection or schedule changed. Reload to review."),
    invalid:t("请核对角色与资源。","Check the selected characters."),storage:t("未能核实保存，请重新读取。","Save not verified. Reload to review.")};
  const weekdays=en?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:["周一","周二","周三","周四","周五","周六","周日"];
  const [roles,setRoles]=useState<CompanionRole[]>([]);
  const [draft,setDraft]=useState<{stamp:Schedule;plan:Plan}>();
  const [preview,setPreview]=useState<Preview>();
  const [query,search]=useState("");
  const [selected,select]=useState("");
  const [error,fail]=useState("");
  const [message,notice]=useState("");
  const [busy,setBusy]=useState(false);
  const sequence=useRef(0);
  const mounted=useRef(false);
  const plan=draft?.plan??saved.plan;
  const stamp=draft?.stamp??saved;
  const stale=stamp.revision!==saved.revision||stamp.history!==saved.history||stamp.today!==saved.today||stamp.protection!==saved.protection;
  const actual=saved.days[0];
  const current=actual?.id;
  const find=(id:string)=>roles.find(r=>r.id===id);
  const name=(id?:string|null)=>{
    if(!id)return t("未设置","Not set");
    const r=find(id);
    return r?r.legend+" · "+(en?r.en:r.zh):id;
  };
  const auto=(id:string)=>!!find(id)&&!find(id)?.manual&&!plan.excluded.includes(id);
  const label=(id:string)=>name(id)+(find(id)?.manual?t(" · 仅手动"," · Manual"):plan.excluded.includes(id)?t(" · 已排除"," · Excluded"):"");
  const todayReason=actual?.reason==="later"?t("恢复展示时确定","Decided when visible"):reasons[actual?.reason];
  const activeId=selected||current||plan.fixed||roles[0]?.id||"";
  const filtered=roles.filter(r=>[r.zh,r.en,r.key,r.legend,r.id].join(" ").normalize("NFKC").toLowerCase().includes(query.trim().normalize("NFKC").toLowerCase()));
  const member=(ids:string[],id:string)=>ids.includes(id)?ids.filter(k=>id!==k):[...ids,id];
  const restart=mustRestart(plan,saved.plan);
  const cancelsPin=saved.pin&&(plan.mode!==saved.plan.mode||plan.fixed!==saved.plan.fixed);
  const changes:string[]=[];
  if(plan.fallback&&!auto(plan.fallback))changes.push(t("回退","Fallback")+" · "+name(plan.fallback));
  plan.queue.forEach((id,i)=>{if(!auto(id))changes.push(t("轮流位置 ","Rotation ")+(i+1)+" · "+name(id))});
  plan.week.forEach((id,i)=>{if(id&&id!=="random"&&!auto(id))changes.push(weekdays[i]+" · "+name(id))});
  const edit=(update:Partial<Plan>)=>{
    setDraft({stamp,plan:{...plan,...update}});
    setPreview(undefined);notice("");fail("");
  };
  const discard=()=>{setDraft(undefined);setPreview(undefined);search("");select("");fail("");notice("")};
  const errorText=(e:unknown)=>errors[String(e)]||errors.storage;
  useEffect(()=>{
    mounted.current=true;
    let active=true;
    void import("../studio/loader").then(m=>{if(active)setRoles(m.roleList())}).catch(()=>{if(active)fail("角色资源不可用 · Artwork unavailable")});
    return ()=>{active=false;mounted.current=false;sequence.current++};
  },[]);
  useEffect(()=>{
    if(!draft||stale)return;
    const id=++sequence.current;
    void requestRotation<Preview>("preview",draft.stamp,{plan:draft.plan}).then(value=>{
      if(id===sequence.current)setPreview(value);
    }).catch(e=>{if(id===sequence.current)fail(errorText(e))});
    return ()=>{sequence.current++};
  },[draft,stale,en]);
  async function write(action:string,args:object){
    if(busy||!mounted.current)return;
    fail("");notice("");setBusy(true);
    try{
      await requestRotation(action,stamp,args);
      if(!mounted.current)return;
      discard();
      notice(action==="pin"?t("已固定至北京零点。","Kept until midnight in Beijing."):action==="unpin"?t("已恢复排班。","Schedule resumed."):
        saved.enabled?t("排班已保存。","Schedule saved."):t("排班已保存，浮窗仍关闭。","Schedule saved. Overlay stays off."));
      refresh();
    }catch(e){if(mounted.current)fail(errorText(e))}
    finally{if(mounted.current)setBusy(false)}
  }
  async function pin(id:string) {
    if(!id||draft)return;
    if(await confirmAction(name(id)+" · "+t("仅到北京零点，排班按原顺序继续。","Only until Beijing midnight. Your schedule keeps its original order.")+
      (!auto(id)?t("自动轮班的排除规则不影响本次手选。","Automatic exclusions do not affect this manual choice."):""),
      t("今天固定","Keep today"),t("取消","Cancel"),false))await write("pin",{id,confirmed:true});
  }
  useEffect(()=>{
    if(!roles.length||intentDone.current===intent.id)return;
    intentDone.current=intent.id;
    if(draft&&(intent.target==="pin"||intent.target==="unpin")){fail(t("请先保存或取消当前草稿。","Save or cancel the draft first."));return}
    if(intent.target==="pin"&&current)void pin(current);
    if(intent.target==="unpin"&&saved.pin)void write("unpin",{});
  },[roles,intent]);
  async function save(){
    if(!draft||stale||preview?.problem||busy)return;
    const consent=plan.mode==="champion"&&saved.plan.mode!=="champion";
    if(consent&&!await confirmAction(t("只取本机昨天的全局按键排名。伙伴造型可能让旁人猜到常用键。不会启用按应用逐键统计。","Use yesterday’s local global ranking only. The buddy may reveal a frequent key to others. App key counts stay unchanged."),
      t("允许按昨日冠军排班","Allow yesterday’s top key"),t("取消","Cancel"),false))return;
    const notes=[
      restart?t("从今天第一位重新开始轮流。","Restart from the first buddy today."):"",
      cancelsPin?t("同时取消今天固定。","Cancel today's override."):"",
      plan.fixed!==saved.plan.fixed?t("新的长期固定伙伴也用于分享中心。","The new fixed buddy is also used for sharing."):"",
      plan.excluded.some(id=>!saved.plan.excluded.includes(id))?t("新排除的伙伴不再参加自动轮班。","New exclusions apply to all automatic shifts."):""
    ].filter(Boolean);
    if(notes.length&&!await confirmAction(notes.join(" "),t("确认排班变更","Confirm schedule changes"),t("取消","Cancel"),false))return;
    await write("save",{plan,confirmed:true,consent});
  }
  const picker=(value:string,labelText:string,change:(id:string)=>void,week=false,fixed=false)=>
    <label className="rot-row">{labelText}
      <select className="select" aria-label={labelText} value={value} onChange={e=>change(e.target.value)}>
        <option value="">{week?t("用固定伙伴","Use fallback"):t("请选择","Choose a buddy")}</option>
        {week&&<option value="random">{t("随机收藏","Random favorite")}</option>}
        {value&&value!=="random"&&!find(value)&&<option disabled value={value}>{value} · {t("不可用","Unavailable")}</option>}
        {roles.map(r=><option key={r.id} disabled={!fixed&&!auto(r.id)} value={r.id}>{label(r.id)}</option>)}
      </select>
    </label>;
  const days=draft?(stale?[]:preview?.days??[]):saved.days;
  const canEdit=!stale&&!busy&&!saved.damaged&&!!roles.length;
  return <section className="rot-page">
    <div className="r3-card rot-row rot-current">
      {current&&<CompanionIcon keyName={current} variant="plain" size={68}/>}
      <div className="r3-grow"><strong>{titles[saved.plan.mode]} · {actual?.reason==="later"?todayReason:name(current)}</strong>
        <p>{saved.today} · {actual?.reason!=="later"&&todayReason} {saved.plan.mode!=="fixed"||saved.pin?t(" · 下次切换 北京零点"," · Next change at Beijing midnight"):t(" · 长期固定"," · No scheduled change")}</p>
        <small>{!saved.enabled?(saved.configured?t("已排班，浮窗已关闭","Scheduled. Overlay off."):t("浮窗已关闭","Overlay off")):
          saved.mode==="counts"?t("仅显示数字","Counters only"):current?t("桌面显示中","On desktop"):t("未显示伙伴，请检查排班。","No buddy displayed. Check your schedule.")}</small>
      </div>
      {saved.pin&&<button className="btn" disabled={busy||!!draft} onClick={()=>void write("unpin",{})}>{t("取消今天固定","Resume schedule")}</button>}
      {(!saved.enabled||saved.mode==="counts")&&saved.configured&&
        <button className="btn" disabled={busy} onClick={async()=>{
          try{
            if(saved.mode==="counts")await invoke("floating_options",{action:"mode",value:2});
            if(!saved.enabled)await invoke("floating_options",{action:"show"});
          }catch{fail(t("浮窗未能开启，请重试。","Could not show overlay. Retry."))}
        }}>{t("在桌面显示伙伴","Show buddy on desktop")}</button>}
    </div>
    {saved.damaged&&<p role="alert">{t("排班资料无法核实，已保留原件，仅沿用可识别的原固定伙伴。","Schedule cannot be verified. Previous data is preserved. Only the recognized fixed look can be used.")}</p>}
    <fieldset className="r3-card rot-form" disabled={!canEdit}>
      <legend>{t("轮班方式","Schedule mode")}</legend>
      <div className="rot-row">{modes.map(id=><label key={id}><input type="radio" name="buddy-mode" checked={plan.mode===id} onChange={()=>edit({mode:id})}/>{titles[id]}</label>)}</div>
      {plan.mode==="fixed"?picker(plan.fixed,t("长期固定伙伴","Fixed buddy"),fixed=>edit({fixed}),false,true):
        picker(plan.fallback,t("回退伙伴","Fallback buddy"),fallback=>edit({fallback}))}
      {plan.mode==="champion"&&<small>{t("伙伴可能透露昨日常用键。仅在伙伴允许展示时读取昨天本机的全局榜首。无合格第一名时用回退伙伴。","The buddy can reveal a frequent key. Only yesterday’s local leaders are checked when visible. Otherwise use your fallback.")}</small>}
      {plan.mode==="week"&&<div className="rot-week">{weekdays.map((day,i)=><div key={day}>
        {picker(plan.week[i],day,id=>edit({week:plan.week.map((v,j)=>i===j?id:v)}),true)}
      </div>)}</div>}
      {plan.mode==="queue"&&<>
        <small>{restart?t("保存后从今天第一位重新开始。","Saving starts with the first buddy today."):t("起始日 ","Start date ")+saved.start}</small>
        {plan.queue.map((id,i)=><div className="rot-row" key={id}><span className="r3-grow">{i+1} · {label(id)}</span>
          {[-1,1].map(n=><button className="btn" key={n} disabled={i+n<0||i+n>=plan.queue.length}
            onClick={()=>edit({queue:reordered(plan.queue,i,n)})}>{n<0?t("上移","Move up"):t("下移","Move down")}</button>)}
          <button className="btn" onClick={()=>edit({queue:member(plan.queue,id)})}>{t("移除","Remove")}</button>
        </div>)}</>}
      {plan.mode==="random"&&<small>{t("每天从未排除的收藏中选择一位，允许连续两天相同。","Choose from eligible favorites each day. Repeats are possible.")}</small>}
      {cancelsPin&&<small>{t("保存会取消今天固定。","Saving cancels today's override.")}</small>}
    </fieldset>
    <div className="r3-card rot-form">
      <strong>{draft?t("七天预览 · 保存后从今天生效","Seven days · starts today after saving"):t("未来七天 · 北京时间","Seven days · Beijing time")}</strong>
      <div className="rot-days">{days.map((d,i)=><button key={d.day} className="btn" disabled={!d.id}
        aria-label={d.day+" "+name(d.id)+" "+reasons[d.reason]} onClick={()=>{search("");select(d.id!)}}>
        <strong>{i===0?t("今天 ","Today "):""}{d.day.slice(5)}</strong>
        {(d.id||d.reason==="example")&&<CompanionIcon size={42} keyName={d.id||"A"} variant="plain"/>}
        {d.id&&<span>{name(d.id)}</span>}
        <small>{d.reason==="later"&&i===0?t("恢复展示时确定","When visible"):reasons[d.reason]}</small>
      </button>)}</div>
    </div>
    <fieldset className="r3-card rot-form" disabled={!canEdit}>
      <legend>{t("轮班名单与穿搭","Buddies and outfits")}</legend>
      <div className="rot-row">
        <input type="search" className="select" aria-label={t("搜索轮班伙伴","Search buddies")} placeholder={t("名字或按键","Name or key")} value={query}
          onChange={e=>search(e.target.value)}/>
        <select className="select" aria-label={t("轮班伙伴","Schedule buddy")} value={filtered.some(r=>r.id===activeId)?activeId:""}
          onChange={e=>select(e.target.value)}>
          <option disabled value="">{filtered.length?t("请选择伙伴","Choose a buddy"):t("没有匹配的伙伴","No matches")}</option>
          {filtered.map(r=><option key={r.id} value={r.id}>{label(r.id)}</option>)}
        </select>
      </div>
      <div className="rot-row"><CompanionIcon keyName={activeId} variant="plain" size={58}/><strong>{name(activeId)}</strong>
        <label><input type="checkbox" checked={plan.favorites.includes(activeId)} onChange={()=>edit({favorites:member(plan.favorites,activeId)})}/>{t("轮班收藏","Schedule favorite")}</label>
        <label><input type="checkbox" disabled={find(activeId)?.manual} checked={!!find(activeId)?.manual||plan.excluded.includes(activeId)} onChange={()=>edit({excluded:member(plan.excluded,activeId)})}/>{t("不参加自动轮班","Exclude from automatic shifts")}</label>
      </div>
      <div className="rot-row">
        {plan.mode==="queue"&&<button className="btn" disabled={!auto(activeId)||plan.queue.includes(activeId)} onClick={()=>edit({queue:[...plan.queue,activeId]})}>{t("加入轮流名单","Add to rotation")}</button>}
        <button className="btn" disabled={!!draft} onClick={()=>void pin(activeId)}>{t("今天固定","Keep today")}</button>
        <button className="btn" disabled={!!draft} onClick={()=>closet(activeId)}>{t("为这位换装","Dress this buddy")}</button>
        {draft&&<small>{t("手动固定或换装前请先保存或取消排班编辑。","Save or cancel schedule edits before pinning or dressing.")}</small>}
      </div>
      {([["favorites",t("轮班收藏","Favorites")],["excluded",t("已排除","Excluded")]] as const).map(([key,title])=>
        <div className="rot-row" key={key}><small>{title} · {plan[key].length}</small>
          {plan[key].map(id=><button key={id} className="btn" onClick={()=>{search("");select(id)}}>{name(id)}</button>)}
        </div>)}
    </fieldset>
    {changes.length>0&&roles.length>0&&<div className="r3-alert rot-row">
      <span>{t("排除或不可用项影响","Affected slots")} · {changes.join(" · ")}</span>
      <button className="btn" disabled={!canEdit} onClick={()=>edit({
        fallback:auto(plan.fallback)?plan.fallback:"",queue:plan.queue.filter(auto),
        week:plan.week.map(id=>id==="random"||auto(id)?id:"")
      })}>{t("从草稿移除冲突项","Remove conflicts from draft")}</button>
    </div>}
    <div className="rot-row rot-actions">
      {stale||error?<><span role="alert">{stale?errors.stale:error}</span>
        <button className="btn" onClick={()=>{discard();refresh()}}>{t("重新读取","Reload")}</button></>:
        <span role="status">{preview?.problem?errors[preview.problem]:message}</span>}
      <button className="btn btn-primary" disabled={!canEdit||!draft||!preview||!!preview.problem} onClick={()=>void save()}>{t("保存排班","Save schedule")}</button>
      <button className="btn" disabled={busy||!draft} onClick={discard}>{t("取消","Cancel")}</button>
    </div>
  </section>;
}
