// React acceptance with a synthetic read-only host. No live data or global input.
"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const {build}=require("../Windows/node_modules/esbuild");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../Windows/src");
function host(){
  window.calls=[];window.actions=[];window.events={};
  const today="2026-12-23",days={};
  for(let n=1;n<=23;n++)days["2026-12-"+String(n).padStart(2,"0")]={
    keys:45,clicks:3,meters:12,notches:6,counts:{A:16,B:16,C:12,"其他键":1}
  };
  const applications=Array.from({length:5},(_,i)=>({
    name:"Sample "+i,id:"app"+i,mode:i<2?3:2,star:false,short:i===0,recordCount:23,category:i<3?"Office":"Design",
    rows:Object.keys(days).map((date,n)=>({date,keys:n<13?40:50+i,left:2,right:3,middle:1,notches:4,scroll:1,meters:21,partial:false,
      keyCounts:i<2?{A:2+i}:undefined,covered:i===0?20:undefined,shortcuts:i===0?{"Ctrl+A":3}:undefined}))
  }));
  window.hostRead=async request=>{
    window.calls.push(request);
    const {page,rangeStart,rangeEnd,currentDay}=request;
    const allow=d=>currentDay?d===today:!rangeStart||d>=rangeStart&&d<=rangeEnd;
    const meta={today,revision:3,enabled:true,duration:false,globalShort:true};
    if(window.failure)return {...meta,wipePending:false,apps:applications};
    if(page==="week")return {...meta,history:8,days:Object.fromEntries(Object.entries(days).filter(([d])=>!window.noData&&allow(d)))};
    if(page==="calendar")return meta;
    const apps=(window.noData?[]:applications).filter(a=>page!=="detail"||request.detailId===a.id).map(app=>{
      const rows=page==="compare"&&!request.compareIds.includes(app.id)?[]:app.rows.filter(r=>allow(r.date));
      if(request.weeklyKey)return {...app,rows:rows.map(r=>({date:r.date,value:r.keyCounts?.[request.weeklyKey]??0}))};
      return {...app,rows};
    });
    if(window.hold&&page==="detail")await new Promise(resolve=>{window.releaseRead=resolve});
    if(request.action!=="read")throw Error("Unexpected write");
    return {...meta,apps};
  };
}
async function main(){
  const bundle=await build({stdin:{contents:`
    import {createRoot} from "react-dom/client";
    import {Privacy} from "./components/Privacy";
    const root=createRoot(document.getElementById("app"));let i=0;
    window.openTool=(page,props={})=>root.render(<Privacy key={++i} options={{page,...props}} onAction={q=>{window.actions.push(q)}}/>);
  `,resolveDir:root,loader:"tsx"},write:false,bundle:true,jsx:"automatic",plugins:[{name:"mock-host",setup(b){
    b.onResolve({filter:/^@tauri-apps\/api\/(core|event)$/},args=>({path:args.path,namespace:"host"}));
    b.onLoad({filter:/.*/,namespace:"host"},()=>({contents:`
      export const invoke=async(name,{request})=>window.hostRead(request);
      export const listen=async(name,cb)=>{window.events[name]=cb;return ()=>{if(window.events[name]===cb)delete window.events[name]}};
    `}));
  }}]});
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try{
    const page=await browser.newPage({viewport:{width:720,height:850}});
    const errors=[];page.on("pageerror",err=>errors.push(err.message));
    await page.route("**/*",route=>route.abort());
    page.setDefaultTimeout(3500);
    await page.setContent('<div id="app" class="content-scroll" style="height:800px"></div>');
    await page.addStyleTag({path:path.join(root,"styles.css")});
    await page.evaluate(host);
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const enter=async (dest,props={})=>page.evaluate(([d,p])=>window.openTool(d,p),[dest,props]);
    const back=async()=>assert.equal(await page.evaluate(()=>window.dispatchEvent(new Event("kmr-tool-back",{cancelable:true}))),false);
    const click=text=>page.getByRole("button",{name:text,exact:true}).click();
    const act=id=>page.locator('[data-insight="'+id+'"]').first().click();
    const has=text=>page.getByText(text,{exact:false}).first().waitFor();
    const body=()=>page.locator("#app").innerText();
    await enter("apps");
    await has("Sample 0");
    await page.getByRole("searchbox").fill("Sample 0");
    assert.doesNotMatch(await body(),/Sample 4/);
    await act("app0");await has("Ctrl+A");
    await act("key:A");await has("仅计可见逐键明细");
    assert.match(await body(),/60%/);assert.doesNotMatch(await body(),/Sample 4/);
    await back();await has("Ctrl+A");await back();await has("Sample 0");
    assert.equal(await page.getByRole("searchbox").inputValue(),"Sample 0");
    await click("对比与趋势");await has("选择最多四款应用");
    for(let i=0;i<4;i++){
      await page.getByLabel(/应用 [0-4]\/4/).selectOption("app"+i);
      await has("移除");
    }
    assert.equal(await page.getByLabel("应用 4/4").isDisabled(),true);
    assert.equal(await page.getByRole("button",{name:/移除/}).count(),4);
    await page.getByLabel("汇总").selectOption("month");
    await has("2026-12");
    assert.equal(await page.locator("svg path[stroke-dasharray]").count(),4);
    const batches=await page.evaluate(()=>calls.filter(c=>c.page==="compare"));
    assert(batches.every(b=>b.compareIds.length<=4&&b.rangeStart.slice(0,7)===b.rangeEnd.slice(0,7)));
    await page.getByLabel("北京日期").selectOption("custom");
    await page.getByLabel("开始").fill("2024-01-01");
    await has("366");
    await enter("changes");
    await has("增加最多");await has("+25%");
    await act("app0");await has("查看应用详情");
    await back();await has("按应用核对");
    await page.getByLabel("指标").selectOption("focus");await has("未授权时长");
    await click("后一周");await has("本周进行中");
    await enter("board");
    await has("冠军榜");await has("#3");
    await page.getByRole("tab",{name:"连冠榜"}).click();await has("连续 2 周");
    await page.getByRole("searchbox").fill("登山");
    await act("rankA");await has("最佳完整周名次");
    await page.getByRole("tab",{name:"90 天"}).click();
    assert.equal(await page.locator('input[type="range"]').getAttribute("max"),"89");
    await click("查看应用分布（显示名称）");await has("可见明细");await has("60%");
    await act("app1");await has("查看应用详情");await back();await has("可见明细");await back();
    await has("最佳完整周名次");await back();await has("连冠榜");
    assert.equal(await page.getByRole("searchbox").inputValue(),"登山");
    await click("个人周报");await has("键盘热力图");await has("A / B");
    await click("分享周报");
    const share=await page.evaluate(()=>actions.filter(a=>a.action==="weekShare"));
    assert.deepEqual(share,[{action:"weekShare",revision:3,from:"2026-12-14",to:"2026-12-20",history:8}]);
    await click("后一周");await has("本周进行中");
    for(const width of [560,1040]){
      await page.setViewportSize({width,height:760});
      for(const en of [false,true]){
        await enter("weekly",{en});
        await has(en?"Keyboard heatmap":"键盘热力图");
        assert(await page.evaluate(()=>document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth+1),"Weekly report overflow");
        await enter("changes",{en});
        await has(en?"Largest gain":"增加最多");
        assert(await page.evaluate(()=>document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth+1),"Changes overflow");
      }
    }
    await page.evaluate(()=>window.noData=true);await enter("weekly",{en:true});await has("No available records");
    assert.equal(await page.getByRole("button",{name:"Share report"}).count(),0);
    await page.evaluate(()=>{window.noData=false;window.failure=true});
    await enter("apps");await has("未能确认");assert.doesNotMatch(await body(),/Sample/);
    await page.evaluate(()=>{window.failure=false;window.hold=true});
    await enter("detail",{id:"app0"});
    await page.waitForFunction(()=>!!window.releaseRead);
    await page.evaluate(()=>{window.events["privacy-session-locked"]();window.releaseRead()});
    await page.waitForFunction(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    assert.doesNotMatch(await body(),/Sample|Ctrl\+A/);
    assert.deepEqual(errors,[]);
    console.log("React U74-04/08/09: apps, filters, details, 4-way comparison, reverse, changes, weeks, private share request, empty and interrupted reads passed");
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

