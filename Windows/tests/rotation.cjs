// Exercise the actual React editors and overlay against a synthetic IPC boundary.
// This deliberately tests UI and message isolation, not native windows or the vault.
const assert = require("node:assert/strict");
const path = require("node:path");
const {build} = require("esbuild");
const {chromium} = require("playwright");
const src = path.join(__dirname,"../src");
const entry = `
import {createRoot} from "react-dom/client";
import {Companions} from "./components/Rotation";
import {FloatingView} from "./components/Floating";
import "./styles.css";
const root=createRoot(document.getElementById("root"));
const snapshot={today:state.today,historyRevision:0,settings:{theme:"ocean",appearance:"light",language:"zh"},current:{},localDays:{},status:"active"};
window.enter=(target="schedule",id=1,en=false)=>root.render(<Companions snapshot={snapshot} catalog={[]} intent={{target,id}} close={()=>{}} en={en}/>);
window.overlay=()=>root.render(<FloatingView/>);
window.enter();`;
function init(){
  window.__TAURI_INTERNALS__={};
  window.events={};window.requests=[];window.signals=[];window.frames=[];
  window.gear=id=>({id,hat:"none",neck:"none",eyes:"none",tone:0,finish:0});
  window.state={today:"2026-12-28",history:0,revision:"0",protection:1,fixed:gear("A"),
    enabled:false,configured:true,mode:"both",outfits:{A:gear("A"),B:{...gear("B"),hat:"wool"}},
    plan:{mode:"fixed",fixed:"A",favorites:["A","B"],fallback:"C",excluded:[],queue:["A","B","C"],week:Array(7).fill("")},
    days:Array.from({length:7},(_,n)=>({day:new Date(Date.UTC(2026,11,28+n)).toISOString().slice(0,10),id:"A",reason:"fixed"}))};
  window.fire=(name,payload)=>{for(const handle of window.events[name]??[])handle({payload})};
  window.host=async(name,args)=>{
    if(name==="floating_control")return null;
    if(name!=="rotation_request")throw Error("Unexpected "+name);
    const q=args.request;requests.push(q);
    if(q.action==="preview")return {days:structuredClone(state.days),problem:q.plan.mode==="queue"&&!q.plan.queue.length?"queue":null};
    if(q.action==="save"){
      if(window.reject)throw "storage";
      state.plan=q.plan;
    }
    if(q.action==="pin")state.pin={day:q.today,id:q.id};
    if(q.action==="unpin")state.pin=null;
    if(q.action==="outfit")state.outfits[q.gear.id]=q.gear;
    if(q.action!=="read"){state.revision=String(Number(state.revision)+1);fire("rotation-changed")}
    return structuredClone(state);
  };
  window.KMRMotion={mount:()=>({
    update:x=>frames.push(x),signal:x=>signals.push(x),place:()=>{},destroy:()=>{},
    measure:()=>({w:120,h:120}),probe:()=>"",tucked:()=>false
  })};
  let serial=0;
  window.frame=(id,hold=false,reduced=false)=>fire("floating-summary",{frame:++serial,
    mode:"buddy",theme:"ocean",appearance:"light",en:true,gear:gear(id),status:"active",hold,reduced});
}
async function run(){
  const js=await build({stdin:{contents:entry,resolveDir:src,loader:"tsx"},outfile:"client.js",bundle:true,write:false,jsx:"automatic",
    plugins:[{name:"synthetic-host",setup(build){
      build.onResolve({filter:/^@tauri-apps\/api\/(core|event|webviewWindow)$/},args=>({path:args.path,namespace:"fake"}));
      build.onLoad({filter:/.*/,namespace:"fake"},()=>({contents:`
        export const listen=async(name,cb)=>{(window.events[name]??=new Set()).add(cb);return ()=>window.events[name].delete(cb)};
        export const invoke=(name,args)=>window.host(name,args);
        export const emitTo=async()=>{};
        export const getCurrentWebviewWindow=()=>({listen});
        export const isTauri=()=>true;`}));
    }}]});
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try{
    const page=await browser.newPage({viewport:{width:740,height:680}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(3600);
    await page.route("**/*",r=>r.fulfill({contentType:"text/html",body:'<div id="root" style="height:100%;overflow:auto"></div>'}));
    await page.goto("https://example.invalid/");
    await page.evaluate(init);
    for(const f of js.outputFiles)if(f.path.endsWith(".css"))await page.addStyleTag({content:f.text});
    await page.addScriptTag({content:js.outputFiles.find(f=>f.path.endsWith(".js")).text});
    const button=(name,p=page)=>p.getByRole("button",{name,exact:true});
    const mode=name=>page.getByRole("radio",{name,exact:true}).check();
    const combo=name=>page.getByRole("combobox",{name,exact:true});
    const next=()=>page.evaluate(()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f))));
    const dialog=page.getByRole("dialog");
    await page.waitForFunction(()=>document.querySelectorAll("select[aria-label=轮班伙伴] option").length===103);
    assert.equal(await page.getByRole("radio").count(),5);
    assert.equal(await page.locator(".rot-days button").count(),7);
    await mode("每日随机");await mode("每周排班");
    await combo("周六").selectOption("random");await combo("周日").selectOption("Digit0");
    await mode("轮流上班");await button("下移").first().click();
    await button("取消").click();
    assert.equal(await page.evaluate(()=>requests.some(q=>q.action==="save")),false);
    await mode("昨日冠军");await button("保存排班").click();
    await dialog.waitFor();await page.keyboard.press("Escape");await next();
    assert.equal(await page.evaluate(()=>requests.some(q=>q.action==="save")),false);
    await button("保存排班").click();await button("允许按昨日冠军排班",dialog).click();
    await page.waitForFunction(()=>state.plan.mode==="champion");
    await page.getByText("排班已保存，浮窗仍关闭。").waitFor();
    assert.equal(await page.evaluate(()=>requests.find(q=>q.action==="save").consent),true);
    await combo("轮班伙伴").selectOption("B");await button("今天固定").click();
    assert.match(await dialog.innerText(),/B ·/);
    await button("今天固定",dialog).click();
    await button("取消今天固定").click();
    await page.waitForFunction(()=>state.pin===null);
    await mode("每日随机");await page.evaluate(()=>window.reject=true);
    await button("保存排班").click();await page.getByText("未能核实保存，请重新读取。").waitFor();
    assert.equal(await page.evaluate(()=>state.plan.mode),"champion");
    await button("取消").click();await page.evaluate(()=>window.reject=false);
    await combo("轮班伙伴").selectOption("B");await button("为这位换装").click();
    await page.locator(".kmr-album").waitFor();
    assert.equal(await page.locator('select[aria-label="伙伴"]').inputValue(),"B");
    assert.equal(await page.locator('.kmr-options label select').first().inputValue(),"wool");
    await button("保存这位的穿搭").click();await page.waitForFunction(()=>requests.some(q=>q.action==="outfit"));
    assert.equal(await page.evaluate(()=>localStorage.getItem("buddy.v1")),null);
    assert.equal(await page.evaluate(()=>state.plan.mode),"champion");
    await page.evaluate(()=>enter("schedule",2,true));
    await page.getByRole("radio",{name:"Weekly"}).waitFor();
    await page.setViewportSize({width:390,height:650});
    await next();
    assert.equal(await page.evaluate(()=>document.getElementById("root").scrollWidth<=390),true);
    await page.evaluate(()=>overlay());await page.waitForFunction(()=>events["floating-summary"]?.size);
    await page.evaluate(()=>frame("A"));await next();
    await page.evaluate(()=>frame("B",true));await next();
    assert.equal(await page.evaluate(()=>frames.at(-1)?.gear?.id),"A");
    await page.evaluate(()=>frame("C"));await next();
    await page.evaluate(()=>frame("C"));await next();
    await page.evaluate(()=>frame("D",false,true));await next();
    assert.equal(await page.evaluate(()=>signals.filter(x=>x==="wear").length),1);
    await page.evaluate(()=>fire("floating-hidden",30));await next();
    await page.evaluate(()=>frame("B"));await next();
    assert.equal(await page.evaluate(()=>frames.at(-1).gear),null);
    assert.deepEqual(errors,[]);
    console.log("React rotation, guarded changes, per-role outfit, preview, pin, reduced motion and hide passed.");
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
