import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

// Native WebView2 modal semantics keep the main document inert and return focus on close.
export function TaskDialog({children, cancel, label}: {children:ReactNode; cancel:()=>void; label:string}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    if (document.querySelector("dialog[open]")) return;
    el.showModal();
    el.querySelector<HTMLElement>("input:not([disabled]),[data-safe]")?.focus();
    return () => el.close();
  }, []);
  return <dialog id={id} ref={ref} className="task-dialog" aria-label={label}
    onCancel={e=>{e.preventDefault();cancel();}}
    onKeyDown={e=>{
      if(e.key==="Enter" && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
        e.preventDefault();
        ref.current?.querySelector<HTMLButtonElement>("[data-submit]")?.click();
      }
    }}>{children}</dialog>;
}

// Single confirmation for simple actions. Escape and implicit focus always favor cancellation.
export function confirmAction(message:string, action:string, cancel:string, danger=true, hide?:{label:string;run:()=>void}):Promise<boolean> {
  if(document.querySelector("dialog[open]")) return Promise.resolve(false);
  return new Promise(resolve=>{
    const el = document.createElement("dialog");
    el.className = "task-dialog";
    el.setAttribute("aria-label",action);
    const heading = document.createElement("strong");
    heading.textContent = action;
    const detail = document.createElement("p");
    detail.textContent = message;
    const row = document.createElement("div");
    row.className = "task-actions";
    const submit = document.createElement("button");
    submit.className = danger ? "btn btn-danger" : "btn btn-primary";
    submit.textContent = action;
    submit.onclick = () => el.close("confirmed");
    const safe = document.createElement("button");
    safe.className = "btn";
    safe.textContent = cancel;
    safe.autofocus = true;
    safe.onclick = () => el.close("cancelled");
    row.append(submit, safe);
    if (hide) {
      const conceal = document.createElement("button");
      conceal.className="btn";
      conceal.textContent=hide.label;
      conceal.style.marginRight="auto";
      conceal.onclick=()=>{el.close("cancelled");hide.run()};
      row.prepend(conceal);
    }
    el.append(heading, detail, row);
    el.onclose = () => { el.remove(); resolve(el.returnValue === "confirmed"); };
    document.body.append(el);
    el.showModal();
  });
}
