import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

// Native WebView2 modal semantics keep the main document inert and return focus on close.
export function TaskDialog({children, cancel, label}: {children:ReactNode; cancel:()=>void; label:string}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    if (document.querySelector("dialog[open]")) return;
    el.showModal();
    (el.querySelector<HTMLElement>("[data-safe]")??el.querySelector<HTMLElement>("input:not([disabled])"))?.focus();
    return () => el.close();
  }, []);
  return <dialog id={id} ref={ref} className="task-dialog" aria-label={label}
    onCancel={e=>{e.preventDefault();cancel();}}
    onKeyDown={e=>{
      if(e.key==="Tab"){
        const items=Array.from(ref.current?.querySelectorAll<HTMLElement>("button:enabled,input:enabled,select:enabled,textarea:enabled,[tabindex='0']")??[])
          .filter(item=>item.getClientRects().length>0);
        if(!items.length){e.preventDefault();return}
        if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus()}
        else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus()}
      }
      if(e.key==="Enter" && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
        e.preventDefault();
        ref.current?.querySelector<HTMLButtonElement>("[data-submit]")?.click();
      }
    }}>{children}</dialog>;
}

// Legacy callers await a boolean. The dialog and all of its events are still owned by React.
let cancelPending: (()=>void)|undefined;
export function cancelPendingAction(){
  cancelPending?.();
}
export function confirmAction(message:string, action:string, cancel:string, danger=true, hide?:{label:string;run:()=>void}):Promise<boolean> {
  if(cancelPending||document.querySelector("dialog[open]"))return Promise.resolve(false);
  return new Promise(resolve=>{
    const host=document.createElement("div");
    document.body.append(host);
    const root=createRoot(host);
    let done=false;
    const finish=(answer=false)=>{
      if(done)return;
      done=true;
      cancelPending=undefined;
      root.unmount();
      host.remove();
      resolve(answer);
    };
    cancelPending=()=>finish();
    flushSync(()=>root.render(<TaskDialog label={action} cancel={()=>finish()}>
      <strong>{action}</strong>
      <p>{message}</p>
      <div className="task-actions">
        {hide&&<button className="btn" style={{marginRight:"auto"}} onClick={()=>{finish();hide.run()}}>{hide.label}</button>}
        <button className={danger?"btn btn-danger":"btn btn-primary"} onClick={()=>finish(true)}>{action}</button>
        <button className="btn" data-safe onClick={()=>finish()}>{cancel}</button>
      </div>
    </TaskDialog>));
  });
}
