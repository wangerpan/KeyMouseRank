// Exercise the actual React editor offline. The fake Tauri owner only approves
// test data. Clipboard and download sinks count calls without touching the OS.
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
const {build}=require("../Windows/node_modules/esbuild");
const root=path.resolve(__dirname,"../Windows/src");
(async()=>{
 const bundle=await build({
   stdin:{loader:"tsx",resolveDir:root,contents:`
     import {createRoot} from "react-dom/client";
     import {ShareWindow,shareWeek} from "./components/ShareCard";
     window.openWeek=shareWeek;
     import "./styles.css";
     createRoot(document.getElementById("root")).render(<ShareWindow/>);
   `},bundle:true,jsx:"automatic",write:false,outdir:"out",
   plugins:[{name:"test-host",setup(b){
     b.onResolve({filter:/^@tauri-apps\/api\//},x=>({path:x.path,namespace:"fake"}));
     b.onLoad({filter:/.*/,namespace:"fake"},()=>({loader:"js",contents:`
       export const invoke=async(name,params)=>{if(name==="privacy_request")return window.sample(params.request)};
       export const listen=async(name,callback)=>{window.events[name]=callback;return ()=>delete window.events[name]};
       export const emitTo=async(_,key,data)=>{window.eventLog.push({key,data})};
       export const getCurrentWebviewWindow=()=>({listen,once:listen});
       export const getCurrentWindow=getCurrentWebviewWindow;
     `}));
   }}]
 });
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
   const p=await browser.newPage({offline:true,viewport:{width:760,height:540}});
   p.setDefaultTimeout(4000);
   const errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   await p.setContent('<!doctype html><html><body><div id="root"></div></body></html>');
   await p.evaluate(()=>{
     Object.assign(window,{__TAURI_INTERNALS__:{},events:{},eventLog:[],sinks:[]});
     Object.defineProperty(navigator,"clipboard",{value:{write:async()=>sinks.push("copy")}});
     window.ClipboardItem=class {};
     HTMLAnchorElement.prototype.click=()=>sinks.push("save");
     Object.defineProperty(window,"crypto",{value:{randomUUID:()=>String(eventLog.length)}});
     window.data={template:"localWeek",en:false,days:5,partial:true,from:"2026-12-21",to:"2026-12-25",
       totals:{keys:{days:5,value:2345},clicks:{days:5,value:7890}}};
     window.draw=(data=window.data)=>events["share-data"]({payload:{data,appearance:"sakura/dark"}});
     window.reply=(approved=true)=>events["week-result-"+eventLog.filter(x=>x.key==="week-validate").at(-1).data.nonce]({payload:approved});
   });
   for(const file of bundle.outputFiles)if(file.path.endsWith(".js"))await p.addScriptTag({content:file.text});else await p.addStyleTag({content:file.text});
   const button=name=>p.getByRole("button",{name,exact:true});
   const check=name=>p.getByRole("checkbox",{name});
   const count=n=>p.waitForFunction(n=>eventLog.filter(x=>x.key==="week-validate").length===n,n);
   const frame=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   await p.waitForFunction(()=>events["share-data"]);
   await p.evaluate(()=>draw());
   const img=p.locator(".kmr-image img");
   await img.waitFor();
   assert.match(await img.getAttribute("alt"),/2,345/);
   assert.doesNotMatch(await img.getAttribute("alt"),/7,890/);
   assert.equal(await check("光标移动").isDisabled(),true);
   await check("按键次数").uncheck();
   assert.equal(await button("复制图片").isDisabled(),true);
   assert.equal(await button("保存 PNG").isDisabled(),true);
   await check("鼠标点击").check();
   await img.waitFor();
   assert.match(await img.getAttribute("alt"),/7,890/);
   await button("复制图片").click();await count(1);
   await check("按键次数").check();
   await p.evaluate(()=>reply());await frame();
   assert.deepEqual(await p.evaluate(()=>sinks),[]);
   await button("保存 PNG").click();await count(2);
   await p.evaluate(()=>reply(false));await frame();
   assert.deepEqual(await p.evaluate(()=>sinks),[]);
   await button("复制图片").click();await count(3);await p.evaluate(()=>reply());
   await p.waitForFunction(()=>sinks.length===1);
   await button("保存 PNG").click();await count(4);await p.evaluate(()=>reply());
   await p.waitForFunction(()=>sinks.length===2);
   await button("复制图片").click();await count(5);
   await p.evaluate(()=>events["privacy-session-locked"]());
   await frame();await p.evaluate(()=>reply());await frame();
   assert.deepEqual(await p.evaluate(()=>sinks),["copy","save"]);
   assert.equal(await img.count(),0);
   await p.evaluate(()=>draw());await img.waitFor();
   assert.equal(await check("鼠标点击").isChecked(),false);
   await button("保存 PNG").click();await count(6);await button("关闭").click();
   await p.evaluate(()=>reply());await frame();
   assert.deepEqual(await p.evaluate(()=>sinks),["copy","save"]);
   console.log("U74-04/10/13/14 · weekly selection, fields, delayed confirmation, lock, close and output passed");
   await p.evaluate(()=>{
     const day={day:data.to,presses:5,keys:{A:5}};
     window.base={theme:"ocean",today:day.day,current:day,days:[day],localDays:[],dates:[day.day],keyTotals:{A:3500},levelTitle:"test",earned:{"days.1":day.day},extras:{}};
     draw({...base,template:"closet"});
   });
   await p.locator(".kmr-album").waitFor();
   assert.equal(await p.locator(".kmr-album button").count(),8);
   await p.locator(".kmr-tools").getByRole("button",{name:"全部伙伴"}).click();
   await p.waitForFunction(()=>document.querySelectorAll(".kmr-album img").length===102);
   await p.getByRole("searchbox").fill("Backspace");
   assert.equal(await p.locator(".kmr-album button").count(),1);
   await p.locator(".kmr-album button").click();
   await button("保存搭配").waitFor();
   await p.evaluate(()=>draw({...base,template:"classic"}));
   await p.locator('select[aria-label="模板"]').waitFor();
   assert.equal(await p.locator('select[aria-label="模板"] option').count(),17);
   assert.equal(await p.locator("iframe").count(),0);
   assert.equal(await p.evaluate(()=>typeof window.mountKMRStudio),"undefined");
   const decisions=await p.evaluate(async()=>{
     const today="2026-12-25",from="2026-12-21";
     const snapshot={today,historyRevision:9,settings:{language:"zh",theme:"sakura",appearance:"light"}};
     const source={today,history:9,revision:38,days:{[today]:{keys:456,clicks:1234,privateName:"test"}}};
     window.sample=()=>structuredClone(source);
     const start=async()=>{
       await openWeek(snapshot,from,today,38);
       await events["share-ready"]();
       return eventLog.filter(x=>x.key==="share-data").at(-1).data.data;
     };
     const data=await start();
     const nonce="a".repeat(36);
     const verify=async()=>{
       await events["week-validate"]({payload:{nonce,from,to:today,totals:data.totals}});
       return eventLog.filter(x=>x.key==="week-result-"+nonce).at(-1).data;
     };
     source.days[today].keys+=10;
     const results=[await verify()]; // today's totals stay frozen
     source.revision++;
     results.push(await verify()); // revocation
     results.push(await start().then(()=>true,()=>false)); // old source cannot reopen
     source.revision--;
     source.days[today].keys-=10;
     await start(); source.history++; results.push(await verify());
     source.history--; await start();source.protected=true;results.push(await verify());
     source.protected=false;await start();source.today="2026-12-26";results.push(await verify());
     return {results,fields:Object.keys(data).sort(),totals:data.totals};
   });
   assert.deepEqual(decisions.results,[true,false,false,false,false,false]);
   assert.deepEqual(decisions.fields,["days","en","from","partial","template","to","totals"]);
   assert.deepEqual(decisions.totals,{keys:{days:1,value:456},clicks:{days:1,value:1234}});
   console.log("U74-04/14 · weekly main-window authorization, freeze, day change and allowlist passed");
   assert.deepEqual(errors,[]);
   console.log("U74-06/10 · wardrobe, 102 drawings, search, 17 templates passed");
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
