// Client UI tests with a synthetic host. No filesystem, native input or network access.
const assert=require("node:assert/strict");
const path=require("node:path");
const {build}=require("../Windows/node_modules/esbuild");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../Windows/src");
const entry=String.raw`
import {App} from "./App";
import {createRoot} from "react-dom/client";
import {Privacy} from "./components/Privacy";
import {privacyRequest} from "./components/privacyRequest";
import {confirmAction,cancelPendingAction} from "./components/TaskDialog";
window.promptTest=()=>confirmAction("Example record","Delete item","Cancel");
window.cancelPrompt=cancelPendingAction;
const root=createRoot(document.getElementById("app"));
let n=0;
window.enter=(page,options={})=>root.render(<Privacy key={++n} options={{page,...options}} onAction={request=>{
  window.actions.push(request);
  if(request.action==="hide")root.render(<div>Protected</div>);
}}/>);
window.ask=privacyRequest;window.shell=()=>{const app=document.getElementById("app");app.removeAttribute("class");app.removeAttribute("style");root.render(<App/>)};
`;
function init(){
  const today="2026-12-23";
  window.__TAURI_INTERNALS__={};
  const current={presses:500,distance:5000,keys:{A:500},mouseClicks:{left:3,right:1,middle:2},shortcuts:{},scroll:{verticalPoints:120,horizontalPoints:0,notches:1}};
  window.stubs={
    get_snapshot:{historyRevision:0,clearGeneration:0,status:"active",today,current,days:{[today]:current},localDays:{[today]:current},externalDevices:[],
      streak:{currentStreak:3,longestStreak:8},unlockedShortcuts:{},estimatedMetersPerPoint:0.001,settings:{language:"zh",collectActivity:true}},
    get_shortcut_catalog:[],consume_pending_invite:null,
    friends_snapshot:{workspace:{groups:[],activeGroupId:null},activeGroupId:null,challengesByGroup:{},offlineByGroup:{},managedMembersByGroup:{}},
    floating_options:{enabled:false}
  };
  const group={id:"A",title:"Example group",sharing:true,challengeSharing:false,sharePlatform:false,canSend:true,
    privacy:{identityVerified:true,remote:{sharing:true,challengeSharing:false,sharePlatform:false,memberCount:2,roleVersion:4,owner:false},pending:[]}};
  const receipts=Array.from({length:23},(_,n)=>({id:"T"+n,number:n+1,kind:1,keys:30+n,clicks:5,seconds:n<1?0.2:150,
    day:today,end:today,pauses:2,left:2,middle:1,right:2,meters:1,notches:20,scroll:2.3}));
  window.data={revision:2,history:0,days:{},today,groups:[group],enabled:true,globalShort:true,taskCount:23,taskFavorites:0,
    available:true,apps:[{name:"Example app",id:"X",mode:2,category:"",star:false,recordCount:1,rows:[{date:today,keys:33,left:2,right:3,middle:1,meters:8}]}],
    detailCount:0,excludedCount:0,rowCount:1,log:[],bytes:62};
  window.events={};window.actions=[];window.calls=[];
  window.retries=[];
  window.retryYear=async args=>{
    window.retries.push(args);
    if(!window.repaired || args.history!==stubs.get_snapshot.historyRevision || args.revision!==2)throw Error("still broken");
    window.oldFailure=false;window.mixed=false;
    stubs.get_snapshot={...stubs.get_snapshot,historyRevision:args.history+1};
    for(const fn of events["activity-tick"])fn({});
  };
  window.journal=async ({kind,day,history})=>{
    window.jcalls.push({kind,day,history});
    const meta={today:stubs.get_snapshot.today,revision:2,history};
    if(day===window.emptyDay)return {...meta,row:null};
    if(kind==="anniversary"&&window.oldFailure)throw Error("fixture");
    if(kind==="check")return meta;
    const tile={first:"A",ties:2,keys:26,status:"ranked",clicks:day.startsWith("2026-09")?22:5};
    if(day.startsWith("2026-11"))await new Promise(resolve=>setTimeout(resolve,280));
    if(kind==="detail"&&day==="2025-12-22"&&history===0&&window.mixed&&!window.releaseOld){
      await new Promise(resolve=>window.releaseOld=resolve);
      return {...meta,row:{...tile,keys:999,leaders:[]}};
    }
    if(kind==="month"&&window.mixed&&day==="2025-12-01")
      return {...meta,days:{"2025-12-22":tile},failedDays:["2025-12-21"]};
    if(kind==="month")return {...meta,days:{[day]:tile}};
    return {...meta,row:{...tile,leaders:["A","B"],counts:{A:8,B:8},peak:[95,7]}};
  };
  window.receive=async q=>{
    window.calls.push(q);if(q.action==="wipeAck")return {};
    const s=structuredClone(window.data);
    if(q.page==="home"&&!q.reveal)s.apps[0].name="";
    if(q.anonymousNames)s.apps.forEach(app=>{app.name=""});
    if(q.page==="apps"&&!q.anonymousNames&&window.delayReveal)await new Promise(resolve=>window.deliverNames=resolve);
    if(q.action==="preview")s.preview={token:"preview-test",count:1,appCount:1};
    if(q.action==="pick")s.candidate={id:"picked",name:"Excluded app"};
    if(q.page==="tasks"&&!q.timerOnly){
      s.taskSummary={count:23,seconds:150,keys:53,clicks:14,longest:150,ties:1,groups:[{k:1,count:23,seconds:150,keys:53,clicks:14,longest:150}],trend:[{date:today,time:150,count:23}],segment:0,segments:1,from:today,to:today};
      s.offset=q.offset||0;s.tickets=receipts.slice(s.offset,s.offset+10);
      const selected=q.taskIds?.map(id=>receipts.find(x=>x.id===id));s.taskCompare=selected;
      if(q.receiptId){
        const a=selected||receipts,i=a.findIndex(x=>x.id===q.receiptId);
        s.receipt=a[i];s.ticketPosition=i;s.ticketTotal=a.length;s.previousTicket=a[i-1]?.id;s.nextTicket=a[i+1]?.id;
      }
    }
    return s;
  }
}
async function main(){
  const output=await build({stdin:{contents:entry,resolveDir:root,loader:"tsx"},outfile:"client.js",bundle:true,write:false,jsx:"automatic",
    plugins:[{name:"fake-native-boundary",setup(build){
      build.onResolve({filter:/^@tauri-apps\/api\/(core|event|webviewWindow)$/},args=>({path:args.path,namespace:"fake"}));
      build.onLoad({filter:/.*/,namespace:"fake"},()=>({contents:`
        export const listen=async(name,cb)=>{(window.events[name]??=new Set()).add(cb);return ()=>window.events[name].delete(cb)};
        export const invoke=async(name,args)=>name==="privacy_request"?window.receive(args.request):name==="journal_read"?window.journal(args):name==="journal_retry"?window.retryYear(args):window.stubs[name];
        export const emitTo=async()=>{};
        export const getCurrentWebviewWindow=()=>({listen});
        export const isTauri=()=>true;
      `}));
    }}]});
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try{
    const page=await browser.newPage({viewport:{width:760,height:690}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(3200);
    await page.route("**/*",r=>r.fulfill({contentType:"text/html",body:'<div class="content-scroll" id="app" style="height:600px"></div>'}));
    await page.goto("https://example.invalid/");
    await page.addStyleTag({path:path.join(root,"styles.css")});
    await page.evaluate(init);
    for(const file of output.outputFiles){
      if(file.path.endsWith(".css"))await page.addStyleTag({content:file.text});
      else await page.addScriptTag({content:file.text});
    }
    const enter=(pageName,options={})=>page.evaluate(([p,o])=>window.enter(p,o),[pageName,options]);
    const btn=name=>page.getByRole("button",{name,exact:true});
    const click=name=>btn(name).click();
    const tab=name=>page.getByRole("tab",{name,exact:true}).click();
    const call=()=>page.evaluate(()=>window.calls.filter(x=>x.action!=="cancelPick").at(-1));
    const check=async(name,test)=>{await test();assert.deepEqual(errors,[]);console.log("PASS",name)};
    const agree=()=>page.locator("dialog input[type=checkbox]").last().check();
    await check("U74-03 anonymous ranking, explicit reveal and blur",async()=>{
      await enter("home");await page.getByText("应用 01",{exact:false}).waitFor();
      assert.equal(await page.getByText("Example app").count(),0);
      await click("临时显示名称");await click("确认");
      await page.getByText("Example app",{exact:false}).waitFor();
      assert(await page.evaluate(()=>{window.dispatchEvent(new Event("blur"));return document.querySelector(".r3-pinned")&&!document.body.innerText.includes("Example app")}));
      await page.getByText("应用 01",{exact:false}).waitFor();
      await click("临时显示名称");await click("确认");
      await page.getByText("Example app",{exact:false}).waitFor();
      assert(await page.evaluate(()=>{window.dispatchEvent(new Event("kmr-anonymize"));return !document.body.innerText.includes("Example app")}));
      await page.getByText("应用 01",{exact:false}).waitFor();
    });
    await check("U74-13 hide and lock invalidate reveal and further reads",async()=>{
      for(const signal of ["privacy-hidden","privacy-session-locked"]){
        await enter("home");await click("临时显示名称");await click("确认");
        await page.getByText("Example app",{exact:false}).waitFor();
        const before=await page.evaluate(signal=>{
          for(const fn of window.events[signal])fn({});
          for(const fn of window.events["privacy-changed"])fn({});
          return window.calls.length;
        },signal);
        await page.getByText("Example app",{exact:false}).waitFor({state:"hidden"});
        assert.equal(await page.evaluate(()=>window.calls.length),before);
      }
    });
    await check("U74-08 restricted permission, cancel and exclusion",async()=>{
      await page.evaluate(()=>window.data.paused=true);
      await enter("access");await click("编辑权限");
      assert.equal(await page.locator('dialog option[value="3"]').isDisabled(),true);
      await page.keyboard.press("Escape");await click("添加完全排除");
      await agree();await click("确认");
      assert.equal((await call()).action,"exclude");assert.equal((await call()).id,"picked");
      await page.evaluate(()=>window.data.paused=false);
    });
    await check("U74-08 default totals, optional time and exclusions, confirmed cleanup",async()=>{
      await page.evaluate(()=>window.data.enabled=false);
      await enter("center");await click("开启应用统计");await agree();await click("确认");
      assert.deepEqual((await call()).excludeIds,[]);assert.equal((await call()).duration,false);
      await click("开启应用统计");await click("选择要排除的软件");await page.getByText("Excluded app").waitFor();
      await page.locator("dialog input").first().check();await agree();await click("确认");
      assert.deepEqual((await call()).excludeIds,["picked"]);assert.equal((await call()).duration,true);
      await page.evaluate(()=>window.data.enabled=true);
      await enter("center");await click("关闭应用统计");await page.locator("dialog input").first().check();
      await click("核对清理范围");assert(await btn("关闭并永久清空").isDisabled());
      assert.equal((await call()).action,"read");
      await agree();await click("关闭并永久清空");
      assert.equal((await call()).action,"disable");assert.equal((await call()).clear,true);
    });
    await check("U74-07 pause, withdrawal and reauthorization",async()=>{
      await enter("sharing");await click("暂停共享");await click("确认");
      assert.equal((await call()).op,"pauseSharing");
      await page.evaluate(()=>{const g=window.data.groups[0];g.sharing=false;g.privacy.remote.sharing=false;g.privacy.pending=[{kind:"disable",requiresReview:false}]});
      await enter("sharing");await click("重试撤回");assert.equal((await call()).op,"retryDisable");
      assert.equal(await btn("重新授权基础成绩").count(),0);
      await page.evaluate(()=>{const p=window.data.groups[0].privacy;p.pending=[];p.withdrawn=true});
      await enter("sharing");await click("重新授权基础成绩");assert(await btn("确认").isDisabled());
      await agree();await click("确认");assert.equal((await call()).op,"enable");
    });
    await check("U74-08 scoped cleanup and wipe acknowledgment",async()=>{
      await enter("local");await click("按日期清理");await click("预览范围");
      await agree();await click("确认");assert.equal((await call()).token,"preview-test");
      await page.evaluate(async()=>{
        window.data.wipeReceipt="test";
        localStorage.setItem("buddy.v1","test");
        await Promise.all([window.ask({action:"read"}),window.ask({action:"read"})]);
        delete window.data.wipeReceipt;
      });
      assert.equal(await page.evaluate(()=>localStorage.getItem("buddy.v1")),null);
      assert.equal(await page.evaluate(()=>window.calls.filter(q=>q.action==="wipeAck").length),1);
    });
    await check("U74-05,09 comparison across pages, baseline and back",async()=>{
      await enter("tasks");await tab("任务记录");await click("对比结算单");
      await btn("选择").first().click();await click("下一页");await btn("选择").first().click();
      await click("下一页");await btn("选择").last().click();await click("开始对比");
      await page.locator("select").selectOption("T10");assert.deepEqual((await call()).taskIds,["T0","T10","T22"]);
      assert.equal(await page.locator(".r3-values .r3-item").count(),36);
      await click("编程 #1");await click("下一条");await click("返回对比");
      assert.equal(await page.locator("select").inputValue(),"T10");
      await click("调整选择");await btn("取消选择").waitFor();
      assert.equal((await call()).offset,20);
    });
    await check("U74-05 review, drill-down and stop guard",async()=>{
      await enter("tasks");await tab("复盘");await click("查看任务记录");
      await btn("查看原单").first().waitFor();
      await page.evaluate(()=>window.dispatchEvent(new Event("kmr-tool-back",{cancelable:true})));
      await btn("查看任务记录").waitFor();
      await page.evaluate(()=>{window.data.paused=true;window.data.available=false});
      await enter("tasks");await btn("开始计时").waitFor();assert(await btn("开始计时").isDisabled());
      await tab("任务记录");await btn("查看原单").first().click();
      assert(await btn("再来一次").isDisabled());assert(await btn("删除结算单").isDisabled());
    });
    await check("U74-13 safe focus, Escape and hide",async()=>{
      await enter("local");await click("按日期清理");await click("预览范围");
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),"取消");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(()=>!!document.activeElement.closest("dialog")),true);
      await page.keyboard.press("Escape");assert.equal(await page.locator("dialog[open]").count(),0);
      await click("按日期清理");await click("紧急隐藏");
      await page.getByText("Protected").waitFor();
      assert.equal(await page.getByText("Example app").count(),0);
    });
    await check("U74-10,13 React confirmations favor cancellation and clear synchronously",async()=>{
      await page.evaluate(()=>{window.reply=window.promptTest()});
      assert.equal(await page.evaluate(()=>document.activeElement.innerText),"Cancel");
      assert.equal(await page.evaluate(()=>window.promptTest()),false);
      await page.keyboard.press("Escape");
      assert.equal(await page.evaluate(()=>window.reply),false);
      assert.equal(await page.evaluate(()=>{
        window.reply=window.promptTest();window.cancelPrompt();
        return document.body.innerText.includes("Example record");
      }),false);
      assert.equal(await page.evaluate(()=>window.reply),false);
      await page.evaluate(()=>{window.reply=window.promptTest()});
      await click("Delete item");
      assert.equal(await page.evaluate(()=>window.reply),true);
    });
    await check("U74-01,02,03,09,11 main window, sidebar and focus",async()=>{
      await page.evaluate(()=>{window.data.paused=false;window.data.available=true;window.shell()});
      await page.locator(".r3-pinned").waitFor();
      assert.equal(await page.locator(".nav-group").count(),3);
      assert.equal(await page.locator(".nav-btn").count(),7);
      assert.equal(await page.locator(".sidebar .r3-footer").count(),1);
      // Suspending visual polling must not block native reminder/celebration ticks.
      assert.deepEqual(await page.evaluate(()=>{
        const previous=window.stubs;
        let count=0;
        window.stubs=new Proxy(previous,{get(o,k){
          if(k==="get_snapshot")count++;
          return Reflect.get(o,k);
        }});
        const reads=[];
        try{
          Object.defineProperty(document,"hidden",{value:true,configurable:true});
          document.dispatchEvent(new Event("visibilitychange"));
          for(const cb of events["activity-tick"])cb({});
          reads.push(count);
          delete document.hidden;
          document.dispatchEvent(new Event("visibilitychange"));
          reads.push(count);
          for(const cb of events["activity-tick"])cb({});
          reads.push(count);
          return reads;
        }finally{
          delete document.hidden;
          window.stubs=previous;
        }
      }),[1,1,2]);
      const strip=page.locator(".r3-pinned");
      await strip.getByRole("button",{name:"隐私中心",exact:true}).click();
      await tab("数据共享");
      await click("返回");
      await strip.waitFor();
      await page.waitForFunction(()=>document.activeElement.dataset.origin==="center");
      const sidebar=page.locator("aside");
      await sidebar.getByText("隐私中心",{exact:true}).click();
      assert.equal(await btn("返回").count(),0);
      await tab("应用权限");await btn("编辑权限").waitFor();
      const tabsY=(await page.locator(".r3-hub").boundingBox()).y;
      await sidebar.getByText("键鼠秒表",{exact:true}).click();
      await tab("任务记录");await btn("查看原单").first().waitFor();
      assert.equal(await page.locator(".content-scroll .r3-hub").count(),0);
      assert.equal((await page.locator(".r3-hub").boundingBox()).y,tabsY);
      const scrollAreas=await page.locator("main").evaluate(area=>{
        area.querySelector(".content-scroll").scrollTo(0,1800);
        return Array.from(area.querySelectorAll("*")).filter(x=>
          x.clientHeight>0&&x.scrollHeight>x.clientHeight&&/auto|scroll/.test(getComputedStyle(x).overflowY)).length;
      });
      assert.equal(scrollAreas,1);
      assert.equal((await page.locator(".r3-hub").boundingBox()).y,tabsY);
      await btn("查看原单").first().click();
      await btn("返回").waitFor();
      await page.keyboard.press("Escape");
      await btn("查看原单").first().waitFor();
      await sidebar.getByText("今日概览",{exact:true}).click();
      await strip.waitFor();
      await page.evaluate(()=>document.querySelector(".content-scroll").scrollTo(0,2000));
      const visible=await strip.boundingBox();
      assert(visible.y>=0&&visible.y<460);
    });
    await check("V175 · unrecorded day, zero, missing metric, chart navigation and English",async()=>{
      await page.setViewportSize({width:1100,height:762});
      await page.evaluate(()=>{
        const s=stubs.get_snapshot;
        const zero={presses:0,distance:0,keys:{},shortcuts:{}};
        stubs.get_snapshot={...s,settings:{...s.settings,language:"en"},days:{...s.days,"2026-12-21":zero}};
        for(const cb of events["activity-tick"])cb({});
      });
      await page.locator("aside").getByText("Insights",{exact:true}).click();
      await click("History");
      await click("Last 7 days");
      const grid=page.getByRole("group",{name:"Activity calendar"});
      const bars=page.getByRole("group",{name:"Daily trend"});
      for(const chart of [grid,bars]){
        const buttons=chart.getByRole("button");
        assert.equal(await chart.locator('[tabindex="0"]').count(),1);
        assert.match(await buttons.nth(-2).getAttribute("title"),/No record/);
        assert.match(await buttons.nth(-3).getAttribute("title"),/0 press/);
        await buttons.last().focus();
        await page.keyboard.press(chart===grid?"ArrowUp":"ArrowLeft");
        await page.keyboard.press(chart===grid?"Enter":"Space");
        assert.equal(await buttons.nth(-2).getAttribute("aria-pressed"),"true");
        await page.getByText("No record for this day.",{exact:true}).waitFor();
      }
      const select=page.getByRole("combobox",{name:"Trend metric"});
      for(const metric of ["middle","left","right","active","scroll"]){
        await select.selectOption(metric);
        assert.match(await bars.getByRole("button").nth(-3).getAttribute("title"),/Not recorded/);
      }
      await select.selectOption("presses");
      await bars.getByRole("button").last().click();
      await page.getByText("Open day in journal",{exact:true}).waitFor();
      const trends=bars.locator("../..");
      assert(!/[\u4e00-\u9fff]/.test(await trends.innerText()));
      await page.evaluate(()=>{
        const s=stubs.get_snapshot;
        stubs.get_snapshot={...s,settings:{...s.settings,language:"zh"},days:{[s.today]:s.current}};
        for(const cb of events["activity-tick"])cb({});
      });
      await click("最近 7 天");
      await page.locator("aside").getByText("今日概览",{exact:true}).click();
    });
    await check("R74 01–02,05,08–14 · local journal, focus, consent, late reads and week origin",async()=>{
      await page.setViewportSize({width:1320,height:880});
      await page.locator("aside").getByText("统计洞察",{exact:true}).click();
      await click("历史趋势");
      await click("最近 7 天");
      await page.evaluate(()=>{window.calls=[];window.jcalls=[]});
      await click("看这天的手账");
      await page.locator("[data-origin=anniversary]").waitFor();
      assert(await page.getByText("并列第一 × 2").count());
      assert.equal(await page.locator("[data-journal-day]:disabled").count(),8);
      assert(!await page.evaluate(()=>window.calls.some(c=>["apps","tasks","week"].includes(c.page))));
      const cell=day=>page.locator('[data-journal-day="'+day+'"]');
      await cell("2026-12-23").focus();
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(()=>document.activeElement?.dataset?.journalDay==="2026-12-22");
      await page.evaluate(()=>window.mixed=true);
      await page.locator("[data-origin=anniversary]").click();
      await page.getByText("2025-12-22",{exact:true}).waitFor();
      await page.locator(".journal-layout [role=alert]").waitFor();
      assert.match(await cell("2025-12-21").getAttribute("title"),/无法核实/);
      assert.match(await cell("2025-12-22").getAttribute("title"),/26/);
      assert.equal(await cell("2025-12-22").isEnabled(),true);
      await click("重试");
      await page.waitForFunction(()=>window.retries.length===1);
      assert.equal(await page.evaluate(()=>window.retries[0].day),"2025-12-21");
      await page.locator(".journal-layout [role=alert]").waitFor();
      await page.evaluate(()=>window.repaired=true);
      await click("重试");
      await page.waitForFunction(()=>stubs.get_snapshot.historyRevision===1);
      await page.locator(".journal-layout [role=alert]").waitFor({state:"detached"});
      await page.locator("[data-origin=anniversary]").waitFor();
      await page.evaluate(()=>window.releaseOld());
      await page.waitForTimeout(60);
      assert.equal(await page.locator(".journal-values strong").first().innerText(),"26");
      await page.locator("[data-origin=anniversary]").click();
      await page.getByText("2024-12-22",{exact:true}).waitFor();
      await page.keyboard.press("Escape");
      await page.getByText("2025-12-22",{exact:true}).waitFor();
      await click("返回原日");
      await page.getByText("2026-12-22",{exact:true}).waitFor();
      await click("点击");
      await click("上月");await click("上月");await click("上月");
      await page.getByText("2026-09-22",{exact:true}).waitFor();
      await page.waitForTimeout(330);
      assert.equal(await page.locator('[data-journal-day="2026-09-22"]').getAttribute("aria-pressed"),"true");
      assert.equal(await page.locator(".journal-values strong").nth(1).innerText(),"22");
      await page.evaluate(()=>{
        window.oldFailure=true;
        stubs.get_snapshot=Object.assign({},stubs.get_snapshot,{historyRevision:1,today:"2026-12-24"});
        for(const cb of events["activity-tick"])cb({});
      });
      await page.locator(".journal-layout [role=alert]").waitFor();
      assert.equal(await page.locator(".journal-date").innerText(),"2026-09-22");
      assert.equal(await page.locator(".journal-values strong").first().innerText(),"26");
      assert.match(await page.locator(".journal-layout [role=alert]").innerText(),/2025-09-22/);
      await click("重试");
      await page.waitForFunction(()=>window.retries.length===3);
      assert.deepEqual(await page.evaluate(()=>window.retries[2]),{
        day:"2025-09-22",today:"2026-12-24",revision:2,history:1
      });
      await page.locator("[data-origin=anniversary]").waitFor();
      await page.evaluate(()=>{
        window.emptyDay="2026-09-22";
        stubs.get_snapshot=Object.assign({},stubs.get_snapshot,{historyRevision:2,today:"2026-12-23"});
        for(const cb of events["activity-tick"])cb({});
      });
      await page.getByText("这一天没有留存的全局记录。").waitFor();
      assert.equal(await page.locator("[data-origin=anniversary]").count(),0);
      assert(!await page.evaluate(()=>window.calls.some(c=>["apps","tasks","week"].includes(c.page))));
      await page.locator("[data-origin=apps]").click();
      await page.keyboard.press("Escape");
      assert(!await page.evaluate(()=>window.calls.some(c=>c.page==="apps")));
      await page.locator("[data-origin=tasks]").click();
      await page.locator("dialog .btn-primary").click();
      await btn("查看原单").first().waitFor();
      assert((await page.evaluate(()=>JSON.stringify(window.calls.find(q=>q.page==="tasks"&&!q.timerOnly)))).includes("2026-09-22"));
      await click("返回");
      await page.locator("[data-origin=board]").click();
      await page.waitForFunction(()=>window.calls.some(q=>q.page==="week"&&q.rangeEnd==="2026-09-27"));
      await click("返回");
      await page.locator("[data-origin=weekly]").click();
      await page.waitForFunction(()=>window.calls.filter(q=>q.page==="week"&&q.rangeEnd==="2026-09-27").length>=2);
      await click("返回");
      await btn("点击").waitFor();
      assert.equal(await btn("点击").getAttribute("aria-pressed"),"true");
      await click("趋势");
      await page.waitForFunction(()=>document.activeElement?.hasAttribute("data-open-journal"));
      assert((await btn("最近 7 天").getAttribute("class")).includes("btn-primary"));
      await page.setViewportSize({width:790,height:720});
      await click("手账");
      await cell("2026-12-23").click();
      await page.locator("[data-origin=apps]").click();
      await page.locator("dialog .btn-primary").click();
      await page.waitForFunction(()=>window.calls.some(q=>q.page==="apps"&&q.rangeStart==="2026-12-23"&&q.rangeEnd==="2026-12-23"));
      const hidden=async()=>{
        await btn("临时显示名称").waitFor();
        assert.equal(await page.locator("button").filter({hasText:"应用 1"}).count(),1);
        assert(!await page.locator(".content-scroll").innerHTML().then(html=>html.includes("Example app")));
      };
      await hidden();
      assert(await page.evaluate(()=>window.calls.findLast(q=>q.page==="apps").anonymousNames));
      await click("临时显示名称");
      await page.getByText("Example app",{exact:true}).waitFor();
      await page.getByRole("searchbox").fill("Example");
      await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
      await hidden();
      assert.equal(await page.getByRole("searchbox").inputValue(),"");
      await page.evaluate(()=>window.delayReveal=true);
      await click("临时显示名称");
      await page.waitForFunction(()=>window.deliverNames);
      await page.evaluate(()=>{window.delayReveal=false;for(const cb of events["privacy-changed"])cb({});window.deliverNames()});
      await hidden();
      await click("返回");
      await click("返回月历");
      await page.waitForFunction(()=>document.activeElement?.dataset?.journalDay==="2026-12-23");
      await cell("2026-12-01").focus();
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(()=>document.activeElement?.dataset?.journalDay==="2026-11-30");
      await page.keyboard.press("Enter");
      await page.getByText("2026-11-30",{exact:true}).waitFor();
      await page.evaluate(()=>{window.data.protected=true;for(const fn of window.events["privacy-hidden"])fn({})});
      await page.waitForTimeout(400);
      assert.equal(await page.locator(".journal-layout").count(),0);
      assert(!await page.locator("body").innerText().then(t=>t.includes("2026-11-30")));
    });
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
