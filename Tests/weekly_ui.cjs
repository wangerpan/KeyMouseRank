// Synthetic Beijing calendar labels only. Run in Chromium or with WEEKLY_UI=1 in privacy_ui_wk.cjs.
"use strict";
const path=require("node:path");
async function weeklySuite() {
  const W=globalThis.KMRWeeks,doc=document.getElementById("app"),results=[];
  const ok=(v,ids)=>{if (!v) throw Error(ids+" · "+doc.textContent.slice(0,90));results.push({ids});};
  const today="2026-12-23",p=W.period(today);
  const ds=[...p.previous,...p.dates];
  const days=Object.fromEntries(ds.map((d,i)=>[d,{keys:500+i,counts:{A:40,B:i<7?5:32,C:26,D:20,E:15,F:14,G:10,H:9,I:8,J:7,K:6,"其他键":900},clicks:8,notches:0,meters:12.55}]));
  function matchTotals(input) {
    for(const row of Object.values(input)) row.keys=Object.values(row.counts).reduce((a,b)=>a+b,0);
  }
  matchTotals(days);
  const live=W.period(today,"current");
  ok(p.start==="2026-12-14" && p.previous[0]==="2026-12-07" && W.period("2027-01-06").start==="2026-12-28","北京周与跨年");
  ok(live.compared.length===2 && live.previous.at(-1)==="2026-12-15" && W.period("2026-12-21","current").compared.length===0,"周中与周一");
  const b=W.board(days,p,true);
  ok(b.rows[0].key==="A" && b.risers[0].key==="B" && b.risers[0].gain===9 && b.tabs[2][0].key==="B","未知键排除、名次和新晋");
  ok(b.tabs[3].length===2 && b.tabs[3].every(x=>x.streak===2),"连续前三");
  const copy=x=>JSON.parse(JSON.stringify(x)),tie=copy(days);
  for (const d of p.dates) Object.assign(tie[d].counts,{B:40,K:7});
  matchTotals(tie);
  const ties=W.board(tie,p,true).rows;
  ok(ties[1].rank===1 && ties[2].rank===3 && ties[10].rank===10,"并列第一与第十");
  const zero=copy(days);
  zero[ds[0]]={keys:0,counts:{}};
  ok(W.board(zero,p,true).verified && W.summary(zero,p.previous,"keys").recorded===7,"真零不算缺日");
  delete zero[ds[0]];
  ok(W.board(zero,p,true).tabs.slice(1).every(r=>!r.length) && W.summary(zero,p.previous,"keys").recorded===6,"缺日无变动结论");
  const earlier=copy(days);earlier["2026-11-20"]=earlier[ds[0]];
  ok(!W.board(earlier,p,true).verified && W.board(earlier,p,true).tabs[3].length===2,"缺周中断首次判断");
  ok(W.keyFacts(days,p,"A").peak.date===ds[0] && W.keyFacts(days,p,"B").best===2,"最高日取最早、最佳周");
  const apps=[0,1].map(i=>({id:"app"+i,mode:3,category:i?"work":"code",name:i?"Other":"Editor <X>",recordCount:14,
    rows:ds.map((date,j)=>({date,keys:i?(j<7?7:3):(j<7?3:8),meters:4.23,scroll:2,notches:3,left:1,right:2,middle:5,partial:false}))}));
  const a=W.changes(apps,p,"keys");
  ok(a.up.diff===35 && a.down.diff===-28 && a.up.points.toFixed(1)==="42.7","增减摘要及百分点");
  ok(W.changes(apps,p,"clicks").rows[0].a.total===56 && W.changes(apps,p,"focus").rows[0].a.total===null,"三键点击和时长缺权");
  const gap=copy(apps);gap[1].rows[0].partial=true;
  ok(W.changes(gap,p,"keys").rows[1].reason==="partial" && W.changes(gap,p,"keys").rows[0].points==null,"覆盖不全与占比分母");
  gap[0].conflict=true;
  ok(!W.changes(gap,p,"keys").up,"身份变化不可比");
  gap[0].conflict=false;
  for (const row of gap[0].rows.slice(0,7)) row.keys=0;
  ok(W.changes(gap,p,"keys").rows[0].reason==="baseline","零基准不算增幅");
  const incomplete=copy(days);incomplete[p.start].keys++;
  ok(!W.board(incomplete,p,true).comparable,"不完整键直方图不能证明名次变化");
  ok(!W.board(days,live,true).tabs.slice(1).flat().length,"进行中不发排名结论");
  const first=Object.fromEntries(p.dates.map(d=>[d,days[d]]));
  ok(!W.board(first,p,true).tabs[2].length,"首次记录周不算新晋");
  const nowZero=copy(apps);
  for (const row of nowZero[0].rows.slice(7)) row.keys=0;
  ok(W.changes(nowZero,p,"keys").rows[0].reason==="zero","本期为零不制造下降");
  const inactive=copy(apps);inactive[1].mode=1;
  ok(W.changes(inactive,p,"keys").rows.length===1,"仅全局不进入应用分母");
  inactive[1].mode=0;
  ok(W.changes(inactive,p,"keys").rows[0].share===100,"完全排除不进入应用分母");
  const meta={today,history:4,revision:3};
  let chunks=0;
  const history=await W.read({page:"keyWeek"},async q=>{
    if(!q.rangeStart)return meta;
    chunks++;return {...meta,days:chunks===1?first:days,earlier:chunks===1};
  },()=>true,{});
  ok(chunks===2 && history.days[ds[0]].keys>0,"分段核对较早归档");
  let rejected=false;
  try{await W.read({page:"weekly"},async q=>q.rangeStart?{...meta,history:5,days}:meta,()=>true,{});}catch{rejected=true;}
  ok(rejected,"历史替换使迟到快照失效");
  rejected=false;
  try{await W.read({page:"distribution",id:"A"},async q=>q.weeklyKey?{...meta,revision:5}:meta,()=>true,{});}catch{rejected=true;}
  ok(rejected,"逐键撤权丢弃过期回复");
  const snapshot={today,revision:4,history:3,enabled:true,apps:[],duration:false};
  let log=[],fail=false,ui;
  const send=async q=>{
    log.push(q);
    if (q.action!=="read") return;
    if (fail) throw Error("Synthetic failure");
    if (q.page==="week") return {...snapshot,days:copy(days)};
    if (q.page==="reverse")return {...snapshot,apps:apps.map((x,i)=>({...x,rows:[{date:p.start,value:i?1294:2497}]}))};
    return {...snapshot,apps:copy(apps)};
  };
  const wait=()=>new Promise(resolve=>setTimeout(resolve,18));
  const body=()=>doc.innerText;
  const button=name=>doc.querySelector(`[data-do="${name}"]`);
  const click=async name=>{if(!button(name))throw Error(name+" missing "+body().slice(0,160));button(name).click();await wait();};
  const input=async (key,val,type="change")=>{const el=doc.querySelector(`[data-field="${key}"]`);el.value=val;el.dispatchEvent(new Event(type,{bubbles:true}));await wait();};
  const mount=async (page,platform="mac",en=false)=>{ui?.destroy();ui=mountKMRPrivacy(doc,{page,platform,en},send);await wait();};
  await mount("board");
  ok(doc.querySelectorAll("canvas").length===3 && button("wkKey:A"),"冠军伙伴");
  await click("wkTab:1");await input("q","B","input");await click("wkKey:B");
  ok(body().includes("最佳完整周名次"),"飙升到键详情");
  await click("wkMeet");
  ok(doc.querySelector("dialog[open] canvas") && !button("submit"),"伙伴单层对话框");
  await click("cancel");await click("wkSize:90");
  ok(doc.querySelectorAll(".wk-stick").length===90,"伙伴和九十日趋势");
  button("wkPoint:89").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));
  ok(button("wkPoint:88").getAttribute("aria-pressed")==="true","方向键逐日核对");
  await click("wkGo:distribution");
  const reverse=log.find(r=>r.page==="reverse");
  ok(reverse?.weeklyKey==="B" && reverse.rangeStart===p.start && reverse.rangeEnd===p.end && body().includes("65.9%"),"反查限定原周及明细分母");
  await click("wkApp:0");
  ok(body().includes("按键次数") && body().includes("Editor <X>") && !doc.querySelector("x"),"应用总量与名称转义");
  await click("back");await click("back");await click("back");
  ok(doc.querySelector('[data-field="q"]').value==="B" && button("wkTab:1").getAttribute("aria-pressed")==="true","返回保留筛选");
  await click("wkTab:2");ok(!!button("wkKey:B"),"新晋");
  await click("wkTab:3");ok(!button("wkKey:B"),"连冠筛选");
  await click("wkClear");await click("wkGo:weekly");
  ok(body().includes("每日读数") && !body().includes("Editor"),"周报仅全局");
  await click("wkShare");
  ok(log.some(q=>q.action==="weekShare" && q.from===p.start && !q.id && !q.apps),"只传日期和修订");
  await click("wkGo:changes");
  ok(log.some(q=>q.action==="weekClose") && body().includes("增加最多"),"离开周报关闭预览");
  for(const k of ["clicks","meters","notches","scroll","active","focus","keys"]){
    await input("wkMetric",k);
    ok(doc.querySelector('[data-field="wkMetric"]').value===k && !!doc.querySelector("button.wk-change"),"应用指标 "+k);
  }
  await click("wkSign:2");await input("wkCategory","work");
  ok(doc.querySelectorAll("button.wk-change").length===1 && body().includes("Editor"),"分类不改变摘要");
  await input("wkMetric","active");ok(body().includes("时长未开启"),"时长授权");
  await click("wkNext");ok(body().includes("2026-12-22") && body().includes("今日"),"进行中对齐");
  fail=true;await ui.refresh();
  ok(!body().includes("Editor") && !body().includes("Other"),"读取失败收起");
  fail=false;await ui.refresh();ui.conceal();ok(!body().trim(),"隐藏清理");
  await mount("weekly","win",true);
  ok(body().includes("Your week") && !!button("wkShare"),"Fluent 英文周报");
  await click("wkMetric:clicks");await click("wkPoint:0");
  ok(doc.querySelector(".wk-reading").textContent.includes(p.start),"周报切指标后按日定位");
  await click("wkKey:A");await click("wkSize:30");
  ok(doc.querySelectorAll(".wk-stick").length===30,"周报键帽到三十日趋势");
  await click("wkGo:distribution");
  snapshot.enabled=false;snapshot.revision++;
  await ui.refresh();
  ok(!body().includes("Editor") && !body().includes("65.9%"),"收紧权限立即收起贡献行");
  ui.destroy();
  let png="",calls=[];
  const editor=mountKMRStudio(doc,{platform:"win",template:"localWeek",from:p.start,to:p.end,days:7,partial:false,
    totals:{keys:{value:49,days:7},meters:{value:3,days:1}},fake:"Private"},(act,image)=>{calls.push(act);png=image;});
  const canvas=doc.querySelector("canvas");
  ok(canvas.getAttribute("aria-label").includes("49") && !canvas.getAttribute("aria-label").includes("Private") && !canvas.getAttribute("aria-label").includes("光标移动"),"分享最小字段");
  doc.querySelector("input").click();editor.command("save");
  ok(!calls.length && canvas.hidden,"取消勾选禁止生成");
  doc.querySelector('[value="meters"]').click();editor.command("save");
  ok(png.startsWith("data:image/png") && !canvas.getAttribute("aria-label").includes("按键次数"),"允许字段 PNG");
  editor.command("hide");
  ok(calls.at(-1)==="hide" && !doc.querySelector("canvas") && !doc.textContent,"预览紧急隐藏");
  editor.dispose();ok(!doc.querySelector("canvas"),"销毁分享预览");
  return results;
}
module.exports=weeklySuite;
if (require.main===module) (async()=>{
  const browser=await require("playwright").chromium.launch({channel:"chrome",headless:true});
  try {
    const page=await browser.newPage({offline:true,viewport:{width:965,height:805}});
    page.on("pageerror",e=>{console.error(e);process.exitCode=1;});
    await page.setContent('<!doctype html><div id="app"></div>');
    const asset=name=>path.resolve(__dirname,name==="art.js"?"../Windows/src/studio":"fixtures/v173",name);
    await page.addStyleTag({path:asset("privacy.css")});
    for (const script of ["art","weeks","privacy","studio"]) await page.addScriptTag({path:asset(script+".js")});
    const result=await page.evaluate(weeklySuite);
    console.log(result.length,"weekly checks passed");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
