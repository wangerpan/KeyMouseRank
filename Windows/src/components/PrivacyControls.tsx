import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {flushSync} from "react-dom";
import {listen} from "@tauri-apps/api/event";
import {TaskDialog} from "./TaskDialog";
import {privacyRequest,type Status,type Translate} from "./privacyRequest";
import type {PrivacyAction,PrivacyOptions} from "./Privacy";

export type ToolProps={options:PrivacyOptions;onAction:(req:PrivacyAction)=>void|Promise<void>;taskTabs?:HTMLDivElement|null};

// The host owns all counters and permissions. Reads can be abandoned. Never retry a mutation implicitly.
export function usePage<T extends Status>(query:object,t:Translate,tick=0,maskTransition?:(s:T)=>T) {
  const key=JSON.stringify(query);
  const [data,setData]=useState<{key:string;value:T}>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const epoch=useRef(0),writing=useRef(false),readAgain=useRef(false);
  const alive=useRef(false),concealed=useRef(false);
  // A protection boundary permanently invalidates this mount. Only the anonymous
  // view mounted by usePrivacy after the host clears protection may read again.
  function conceal(){
    concealed.current=true;
    window.dispatchEvent(new Event("kmr-anonymize"));
    flushSync(invalidate);
  }
  const refresh=useRef<()=>void>(()=>{});
  const translator=useRef(t);
  translator.current=t;
  function invalidate(){
    epoch.current++;setData(undefined);
  }
  function mask(){
    epoch.current++;
    setData(previous=>previous&&maskTransition?{key:previous.key,value:maskTransition(previous.value)}:undefined);
  }
  async function run(request:{action:string;[key:string]:unknown},update=true):Promise<T|undefined>{
    const reading=request.action==="read";
    if(!alive.current||concealed.current)return;
    if(writing.current){if(reading)readAgain.current=true;return}
    const id=++epoch.current;
    if(!reading){writing.current=true;setBusy(true);setError("")}
    try{
      const result=await privacyRequest<T>({...query,...request});
      if(!alive.current||id!==epoch.current) {
        if(request.action==="pick") void privacyRequest({action:"cancelPick"}).catch(()=>{});
        return;
      }
      if(result?.protected||result?.fault==="locked"){conceal();return}
      if(!result?.today||result.revision==null)throw Error("Missing snapshot");
      if(update){setData({key,value:result})}
      return result;
    }catch(e){
      if(id!==epoch.current||!alive.current)return;
      const msg=String(e),tr=translator.current;
      setError(/dayConflict|北京时间次日/.test(msg)?tr("今日已有成绩，保持停发。请在北京次日重试。","Scores already exist. Retry after Beijing midnight."):
        /oldService|升级好友榜/.test(msg)?tr("请先升级好友榜服务，待办已保留。","Update the service. Requests retained."):
        /syncBusy|正在同步/.test(msg)?tr("同步中，请稍后再试。","Sync in progress. Try later."):
        tr("未能确认操作或数据，请核对最新状态后重试。","Could not verify. Check current state and retry."));
      invalidate();if(!reading)readAgain.current=true;
    }finally{
      if(!reading){
        writing.current=false;
        if(alive.current)setBusy(false);
        if(readAgain.current&&alive.current){readAgain.current=false;refresh.current()}
      }
    }
  }
  refresh.current=()=>{void run({action:"read"})};
  useLayoutEffect(()=>{
    alive.current=true;
    refresh.current();
    return ()=>{alive.current=false;epoch.current++};
  },[key]);
  useEffect(()=>{
    let closed=false, timer=0;
    const read=()=>{if(!closed&&!document.hidden)refresh.current()};
    const subscriptions=["privacy-hidden","privacy-session-locked","privacy-changed","friends-updated"].map(name=>
      listen(name,()=>{
        if(closed)return;
        if(name==="privacy-hidden"||name==="privacy-session-locked"){conceal();return}
        if(name==="privacy-changed"&&!writing.current){
          window.dispatchEvent(new Event("kmr-anonymize"));
          invalidate();
        }
        if(name!=="friends-updated"||!("page" in query)||query.page!=="tasks")read();
      }).catch(()=>undefined));
    const stop=()=>{clearInterval(timer);timer=0};
    const schedule=()=>{
      stop();
      if(tick&&!document.hidden)timer=window.setInterval(read,tick);
    };
    const visibility=()=>{schedule();read()};
    schedule();
    document.addEventListener("visibilitychange",visibility);
    return ()=>{closed=true;stop();document.removeEventListener("visibilitychange",visibility);subscriptions.forEach(p=>void p.then(f=>f?.()))}
  },[tick]);
  return {s:data?.key===key?data.value:data&&maskTransition?.(data.value),run,busy,error,setError,mask,retry:()=>{setError("");refresh.current()}};
}

export function Row({title,detail,children}:{title:ReactNode;detail?:ReactNode;children?:ReactNode}){
  return <div className="r3-row r3-item"><div className="r3-grow"><strong>{title}</strong>
    {detail&&<div className="r3-muted">{detail}</div>}</div>{children}</div>
}
export function Confirm({title,t,cancel,submit,busy,disabled,danger,children,hide,label}:{
  title:string;t:Translate;cancel:()=>void;submit:()=>void;busy:boolean;disabled?:boolean;danger?:boolean;
  children:ReactNode;hide:()=>void;label?:string;
}){
  return <TaskDialog label={title} cancel={()=>{if(!busy)cancel()}}>
    <strong>{title}</strong>{children}
    <div className="task-actions">
      <button className="btn" style={{marginRight:"auto"}} onClick={hide}>{t("紧急隐藏","Hide now")}</button>
      <button className={danger?"btn btn-danger":"btn btn-primary"} disabled={disabled||busy} onClick={submit}>{label??title}</button>
      <button data-safe className="btn" disabled={busy} onClick={cancel}>{t("取消","Cancel")}</button>
    </div>
  </TaskDialog>
}
