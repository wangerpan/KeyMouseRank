// Offline UI acceptance checks. Run from the repository root with Playwright on NODE_PATH.
// All snapshots, dates and permissions are synthetic. No app database or service is used.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

async function runShared() {
  const D = "2026-12-20", Y = "2026-12-19";
  const doc = document.querySelector("#app"), results = [];
  const row = {date:D,keys:125,left:5,right:1,middle:0,meters:2,notches:3,scroll:10,focus:30,active:15,
    keyCounts:{K:20},shortcuts:{"Ctrl+A":3},covered:12,partial:false,hasKeys:true,hasShort:true};
  const app = {id:"idA",name:"App-A",mode:3,short:true,star:false,category:"",rows:[row]};
  const group = {id:"g1",title:"Group-1",sharing:true,challengeSharing:true,sharePlatform:true,offline:false,
    privacy:{identityVerified:true,pending:[],blocked:false,staleLeave:false,remote:{
      owner:false,roleVersion:4,memberCount:6,sharing:true,challengeSharing:true,sharePlatform:true}},
    scores:[{day:D,presses:987,distance:4}],challengeScores:[{day:D,topKey:"K",keyTotal:555,meters:2}]};
  const base = {revision:4,today:D,enabled:true,duration:true,paused:false,appPaused:false,globalShort:true,
    fault:"",logging:false,hotkey:true,compact:false,folder:true,rowCount:2,appCount:2,detailCount:1,shortcutCount:1,excludedCount:1,
    groups:[group],apps:[app,{...app,id:"idB",name:"App-B",mode:2,short:false,rows:[{...row,keys:100,focus:20,active:20,keyCounts:{K:10}}]},
      {...app,id:"idX",name:"App-X",mode:0,short:false,rows:[],recordCount:0}]};
  let data, requests, ui, reply, live;
  const clone = x=>JSON.parse(JSON.stringify(x));
  const ok = (v,label="assertion")=>{if(!v) throw Error(label)};
  const body = ()=>doc.innerText;
  const popup = ()=>doc.querySelector("dialog").innerText;
  const has = (...items)=>items.forEach(k=>ok(body().includes(k),"missing "+k));
  const lacks = (...items)=>items.forEach(k=>ok(!body().includes(k),"unexpected "+k));
  const cmd = name=>requests.filter(r=>r.action===name).at(-1);
  const current = ()=>doc.querySelector("dialog[open]") || doc.querySelector(".view");
  const btn = name=>current()?.querySelector(`[data-do="${name}"]`);
  const field = name=>current()?.querySelector(`[data-field="${name}"]`);
  const click = async name=>{
    const el=btn(name);ok(el && !el.disabled,"unavailable "+name);el.click();await settle();
  };
  const set = async (name,value)=>{
    const el=field(name);ok(el && !el.disabled,"unavailable field "+name);
    if(el.type==="checkbox") el.checked=value;else el.value=value;
    el.dispatchEvent(new Event("change",{bubbles:true}));await settle();
  };
  const settle = async ()=>{for(let i=0;i<100;i++) await Promise.resolve()};
  const snapshot = request=>{
    const d=clone(data);
    if(request.page==="home"&&!request.reveal)d.apps.forEach(app=>app.name="");
    if(request.page==="detail")d.apps=d.apps.filter(a=>a.id===request.detailId);
    if(request.page==="compare") {
      if (!request.rangeStart || !request.rangeEnd) return {...d,apps:[]};
      d.apps=d.apps.filter(a=>a.rows.length).map(a=>({id:a.id,name:a.name,mode:a.mode,
        rows:request.compareIds.includes(a.id)?a.rows:[]}));
    }
    if(request.rangeStart)d.apps.forEach(a=>a.rows=a.rows.filter(r=>r.date>=request.rangeStart && r.date<=request.rangeEnd));
    return d;
  };
  const send = async request=>{
    requests.push(request); live=request;
    const response=snapshot(request);
    if(request.action==="pick")response.candidate={id:"pickX",name:"Synthetic-X"};
    if(request.action==="preview")response.preview={count:1,appCount:1,token:"fixture"};
    if(request.action==="check")response.checked=true;
    if(reply)return reply(request,response);
    return response;
  };
  const page = async (page,options={})=>{
    ui?.destroy();ui=mountKMRPrivacy(doc,{page,id:page==="detail"?"idA":undefined,...options},send);
    await settle();
  };
  const publish = async changes=>{Object.assign(data,changes);ui.update(snapshot(live));await settle()};
  const test = async (ids,evidence,limit,fn)=>{
    ui?.destroy();data=clone(base);requests=[];reply=null;
    try{await fn();results.push({ids,evidence,limit})}
    catch(e){results.push({ids,evidence,limit,error:String(e.message)})}
  };
  const input="输入监听、设备及原生事件路由";
  const storage="双端原生持久化和加密库";
  const service="身份、持久队列和服务端回执";
  const native="原生窗口、系统权限和真实键鼠";
  await test("T01 T02 T02.a T36","关闭起点，选 X 后取消，再选并开启。只提交一次，时长和逐键未提交授权",input,async()=>{
    data.enabled=false;data.duration=false;data.apps=[];
    await page("center");ok(btn("enable").getAttribute("aria-checked")==="false");
    await click("enable");await click("pick");await click("cancel");ok(cmd("cancelPick")&&!cmd("enable"));
    await click("enable");lacks("Synthetic-X");ok(!field("duration").checked&&!field("agree").checked);
    await click("pick");await set("agree",true);await click("submit");
    const q=cmd("enable");ok(q.excludeIds.join()==="pickX" && !q.duration && !q.detail && !q.short);
    await page("access");await click("pick");has("Synthetic-X","前台");await click("submit");ok(cmd("exclude").id==="pickX");
  });
  await test("T03 T04 T21","详情按键覆盖 20/125、组合 12/125 分列，组合清理后旧按键仍可读",input,async()=>{
    await page("detail");has("20 / 125","12 / 125","Ctrl+A");
    Object.assign(data.apps[0].rows[0],{covered:null,shortcuts:null});
    await publish({});has("20 / 125");lacks("Ctrl+A","12 / 125");
    await page("access");await click("rule:1");await click("mode:3");await set("detail",true);await click("submit");ok(cmd("rule").short===false);
  });
  await test("T05 T20 T20.a T48.b","四档及八项影响，切换重置确认，停发时基础 2 组挑战 1 组，待撤回组排除",service,async()=>{
    data.groups[0].privacy.blocked=true;
    data.groups.push({...clone(data.groups[0]),id:"g2",challengeSharing:false});
    await page("access");await click("rule:2");await click("mode:2");
    ok(current().querySelectorAll("tbody tr").length===8);has("仅打开软件阅读","已授权 2 组","已授权 1 组","接续后只计新增");
    await set("release",true);await click("mode:1");lacks("仅打开软件阅读");ok(!field("release").checked);
    await click("mode:2");ok(btn("submit").disabled);await click("cancel");
    data.groups[1].privacy.pending=[{kind:"disable"}];await publish({});
    await click("rule:2");await click("mode:2");has("已授权 1 组");lacks("已授权 2 组");await click("cancel");ok(!cmd("rule"));
  });
  await test("T37 T37.a T29","双重勾选与跨窗撤权，重开不保留原确认和组合",storage,async()=>{
    await page("access");await click("rule:2");await click("mode:3");await set("detail",true);ok(btn("submit").disabled);
    await set("release",true);ok(!btn("submit").disabled);await publish({revision:5,duration:false});has("未提交");ok(!cmd("rule"));
    await click("cancel");await click("rule:2");await click("mode:3");
    ok(!field("detail").checked&&!field("release").checked&&!field("short").checked);
  });
  await test("T50 T50.a T50.b T46.b","纯阅读 600 秒和 0 活跃，前台与后台滚动分开，两应用停留 50 秒、活跃 35 秒",input,async()=>{
    await page("apps");await set("metric","focus");has("50 秒");await set("metric","active");has("35 秒");
    Object.assign(data.apps[0].rows[0],{focus:600,active:0,keys:0,left:0,right:0,notches:0,scroll:0,meters:0});
    await page("detail");has("600 秒","0 秒","0 点");await page("reverse",{metric:"scroll"});has("App-B","10 点");lacks("App-A");
    await page("center");await click("duration");ok(cmd("duration").value===false);
    await publish({duration:false});await click("duration");ok(btn("submit").disabled);has("阅读");
  });
  await test("T31 T31.a T49 T49.a T46 T46.a","同名不同 ID，冲突保留暂停，三种处置与解除风险，排除解释接收方",input,async()=>{
    data.apps[1].name="App-A";await page("access");has("鼠标接收");await click("rule:1");await click("submit");ok(cmd("rule").id==="idB"&&!cmd("rule").short);
    data.apps[2].conflict=true;await publish({fault:"identity"});await click("resolve:2");ok(btn("submit").disabled);
    await set("choice","protect");ok(!btn("submit").disabled);
    for(const choice of ["different","remove"]) {await set("choice",choice);has("全局","共享","阅读");ok(btn("submit").disabled);await set("release",true)}
    await click("submit");ok(cmd("resolve").release&&!cmd("restore"));
  });
  await test("T30 T30.a","排除并清理与彻底忘记分别提交，遗忘提示静读与失去排除",storage,async()=>{
    await page("local");await click("excludeClean:0");await click("submit");ok(cmd("forget").keepExcluded);
    Object.assign(data.apps[0],{mode:0,rows:[]});await publish({revision:5});await click("forget:0");
    has("移除身份","阅读");ok(btn("submit").disabled);await set("release",true);await click("submit");ok(!cmd("forget").keepExcluded&&cmd("forget").release);
  });

  await test("T06 T06.a T13 T16","北京昨日、今日、全部和无效日期请求边界，跨日详情数据仅展示指定日期",input+"、五年性能实测",async()=>{
    data.apps[0].rows.push({...row,date:Y,keys:201,partial:true});
    await page("apps");has("部分记录");ok(cmd("read").currentDay);
    await set("period","yesterday");ok(cmd("read").rangeStart===Y && cmd("read").rangeEnd===Y);has("201 次");
    await click("detail:0");has("201 次");lacks("125 次");await set("period","all");has("326 次");
    await set("period","custom");const count=requests.length;await set("from","");ok(count===requests.length && btn("delete:0").disabled);
  });
  await test("T08 T08.a T34","仅失去输入权限时可以暂停应用、关时长、撤组合，组合撤权提示受影响数与重开风险",input,async()=>{
    data.fault="permission";await page("center");await click("appPause");await click("duration");await click("globalShort");
    has("1 款","逐键不变","重开不自动恢复");await click("submit");ok(cmd("appPause").value&&!cmd("duration").value&&!cmd("globalShort").value);
    await publish({fault:"",globalShort:false,appPaused:true,duration:false});has("应用暂停","时长未开");
  });
  await test("T11 T11.a","好友发送预览白名单，额外应用名、分类、键频均不进入预览",service+"、导出、诊断和组件",async()=>{
    Object.assign(data.groups[0].scores[0],{category:"test-secret",app:"App-X",keyCounts:{unshared:50}});
    await page("sharing");await click("previewGroup:0");has("987","555");lacks("test-secret","App-X","unshared");
  });
  await test("T25 T25.a","开关独立确认，日志只显示日期、固定类型与次数，拒绝未知类型及附加字段",storage,async()=>{
    await page("local");await click("logging");await click("submit");ok(cmd("logging").value);
    await publish({logging:true,log:[{date:D,kind:"exclude",count:1,text:"PRIVATE"},{date:D,kind:"release",count:1},{date:D,kind:"PRIVATE",count:2}]});
    has("设置排除","解除排除");lacks("PRIVATE");await click("logging");ok(!cmd("logging").value);
    await click("clearLog");await click("submit");ok(cmd("clearLog").confirmed);
  });
  await test("T14 T14.a T44 T44.a","本机未保存与历史待办区别，重启快照无虚假重试，未核实身份不显示已撤回",service+"、磁盘故障",async()=>{
    const p=data.groups[0].privacy;p.pending=[{kind:"disablePlatform",issue:"未匹配"}];p.unsaved=true;
    await page("sharing");has("未保存","未提交","1 项","未匹配");ok(!btn("group:0:retryDisable"));
    p.unsaved=false;p.identityVerified=false;p.remote=null;await publish({});has("身份待核对","1 项");lacks("本次停发","未保存");
  });
  await test("T14.b T23 T23.a T32 T32.a T32.b T35 T35.a","7 款 182 条历史、排除异常、库不可读、重建与异常快捷键恢复边界",storage+"、迁移和目录权限",async()=>{
    data.appCount=7;data.rowCount=182;await page("home");await click("reveal");has("App-A");
    await publish({fault:"identity",checked:true});has("182 条","排除保护待核对");lacks("App-A","应用 01");ok(!btn("reveal"));
    await page("local");has("182 条");lacks("本机检查已完成");
    await publish({fault:"storage"});lacks("182 条","App-A");has("不能确认系统备份");
    await click("recover");await click("reset");ok(btn("submit").disabled);await click("cancel");
    await page("sharing");lacks("基础成绩 · 可发送");await page("center");await publish({fault:"recovery"});await click("recover");has("全局快捷键保持关闭");
  });
  await test("T26 T26.a","重置后排除与恢复分开，跨日保护不消失，恢复需主动勾选",storage,async()=>{
    Object.assign(data,{fault:"reset",enabled:false,paused:true});await page("access");await click("pick");await click("submit");ok(cmd("exclude")&&!cmd("restore"));
    ok(btn("enable").disabled && !cmd("enable") && !cmd("restore"));
    await page("center");await publish({today:"2026-12-21",paused:false,restoreExclusions:["Synthetic-X"]});
    has("原排除规则已失效");ok(btn("enable").disabled);await click("recover");ok(btn("submit").disabled);has("Synthetic-X");
    await set("agree",true);await click("submit");ok(cmd("restore")&&!cmd("enable"));
    await publish({fault:"",revision:7});await click("enable");await set("agree",true);await click("submit");ok(cmd("enable"));
  });
  await test("T17 T18 T18.a T45 T45.a","单款组合固定日期，未命中和无关增量、版本变化、跨日、令牌拒绝、锁屏丢弃草稿",storage,async()=>{
    data.apps[0].rows.push({...row,date:Y});await page("detail");await click("delete:0");await set("type","short");
    await publish({revision:5});await click("submit");ok(field("type").value==="short"&&field("from").value===D);
    reply=(r,d)=>r.action==="preview"?{...d,preview:{count:0}}:d;
    await click("submit");ok(btn("submit").disabled);await set("type","short");reply=null;await click("submit");
    data.apps[1].rows[0].keys++;await publish({});ok(!btn("submit").disabled);has("不可撤销");
    await publish({today:"2026-12-21"});has("失效");await click("submit");ok(field("to").value===D);
    await click("submit");reply=(r,d)=>{if(r.action==="delete")throw Error("scope changed");return d};
    await click("submit");has("未提交");const q=cmd("delete");ok(q.id==="idA"&&q.from===D&&q.to===D&&q.type==="short"&&q.token==="fixture");
    await publish({fault:"locked"});ok(!doc.querySelector("dialog[open]"));lacks("App-A");
  });
  await test("T12 T12.a T48 T48.a T48.c T40","清空记录、关闭清空、普通及扩展清理，失败只续原范围，体检与完成卡随新数据作废",storage+"、外部备份和重启",async()=>{
    await page("local");await click("clearAll");await click("submit");await click("submit");ok(cmd("delete").id==="*"&&!cmd("disable"));
    await page("center");await click("enable");await set("clear",true);await click("submit");ok(!cmd("disable"));await click("submit");ok(cmd("disable").clear);
    await page("local");await click("check");has("本机检查已完成");await click("wipe");has("30 个北京自然日","挑战键频");
    await set("agree",true);reply=(r,d)=>r.action==="wipe"?{...d,duration:false,detailCount:0,shortcutCount:0,apps:[],rowCount:0}:d;
    await click("submit");ok(!cmd("wipe").extended);has("本机历史已清除");
    await publish({rowCount:1});lacks("本机历史已清除","本机检查已完成");
    await publish({wipePending:true});has("上次清理未完成");await click("wipe");ok(field("extended").checked&&field("extended").disabled);
    has("已在途","Group-1");await set("agree",true);await click("submit");ok(cmd("wipe").extended);lacks("本机历史和本机好友累计已清除");
  });
  await test("T48.d","两组保留授权，接续后仅甲可发送，乙仍停发",service,async()=>{
    data.groups.push({...clone(group),id:"g2",title:"Group-2"});data.groups.forEach(g=>g.privacy.blocked=true);
    await page("sharing");has("2 组已授权","2 组停发");await click("group:0:resume");ok(!cmd("group"));await click("submit");ok(cmd("group").groupId==="g1");
    data.groups[0].privacy.blocked=false;await publish({});has("1 组停发","1 组基础成绩可发送");
  });

  await test("T22 T22.a T47 T47.a","两项待办单组计数，按项目重试与预览，整组等待三项均不得报已关",service,async()=>{
    const g=data.groups[0],p=g.privacy;
    for (const kinds of [["disableChallenge","disablePlatform"],["disablePlatform","disableChallenge"]]) {
      p.pending=kinds.map(kind=>({kind}));await page("sharing");has("1 组 · 2 项");await click("group:0:retryChallenge");ok(cmd("group").op==="retryChallenge");
      p.pending=[{kind:"disablePlatform"}];await publish({});has("1 组 · 1 项");await click("previewGroup:0");has("555","987");await click("cancel");
      p.pending=[{kind:"disableChallenge"}];await publish({});await click("previewGroup:0");has("987");lacks("555");await click("cancel");
    }
    p.pending.push({kind:"disable"});await publish({});ok(body().split("服务端 · 撤回待确认").length===4);
    p.pending=[];g.challengeSharing=g.sharePlatform=false;p.remote.challengeSharing=p.remote.sharePlatform=false;
    await publish({});for(const op of ["enableChallenge","enablePlatform"]){await click("group:0:"+op);ok(btn("submit").disabled);await click("cancel")}
  });
  await test("R2-A","概览进入权限，收藏不改变完全排除或逐键授权，关闭统计可取消",storage,async()=>{
    await page("center");await click("manage");await click("modes");has("基础汇总","完全排除");
    for(const i of [2,0]){
      const a=data.apps[i];await click("favorite:"+i);
      const request=cmd("rule");ok(request.id===a.id && request.star && request.mode===a.mode && request.short===!!a.short && !request.release && !request.detail);
    }
    await click("enable");await click("cancel");ok(!cmd("disable"));
  });
  await test("R2-G","折叠与待办排序仍指向原小组，未核实身份不显示旧成绩",service,async()=>{
    const b={...clone(group),id:"g2",title:"Group-2",sharedToday:27183};data.groups.push(b);
    await page("sharing");ok(!btn("previewGroup:1"));await click("foldGroup:1");ok(btn("previewGroup:1"));
    await click("foldGroup:1");b.privacy.pending=[{kind:"disablePlatform"}];b.privacy.identityVerified=false;
    await publish({});ok(btn("previewGroup:1"));lacks("27,183","27183");
    ok(body().indexOf("Group-2")<body().indexOf("Group-1"));
    await click("group:1:verify");ok(cmd("group").groupId==="g2");
  });
  await test("R2-P01","角色变更后保持停发，旧退出单独放弃",service,async()=>{
    const g=data.groups[0],p=g.privacy;
    await page("sharing");await click("moreGroup:0");await click("group:0:leave");
    ok(btn("submit").disabled);await set("agree",true);await click("submit");
    ok(cmd("group").op==="leave" && cmd("group").roleVersion===4);
    p.staleLeave=true;p.pending=[{kind:"leave"}];p.sharingPaused=true;p.remote.owner=true;
    await publish({});has("退出尚未完成");ok(!btn("group:0:resume"));
    await click("group:0:discardLeave");await click("submit");p.pending=[];p.staleLeave=false;await publish({});
    has("共享已暂停");await click("group:0:resume");await click("cancel");ok(cmd("group").op==="discardLeave");
    await click("moreGroup:0");ok(btn("group:0:transfer"));btn("moreGroup:0").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));ok(document.activeElement===btn("moreGroup:0"));
    await click("previewGroup:0");lacks("555","987");
  });
  await test("R2-P02","旧请求仍有两项或一项未核实时阻止直接移除",service,async()=>{
    const g=data.groups[0],p=g.privacy;
    p.withdrawn=true;g.sharing=false;p.remote.sharing=false;
    p.pending=[{kind:"disableChallenge",requiresReview:true},{kind:"disablePlatform",requiresReview:true}];
    await page("sharing");
    for(let count of [2,1]){
      ok(!btn("group:0:enable"));await click("moreGroup:0");await click("group:0:remove");
      has("还有 "+count+" 项撤回未确认","无法自动重试");ok(btn("submit").disabled);
      await click("cancel");p.pending.pop();await publish({});
    }
    await click("group:0:enable");ok(btn("submit").disabled);await click("cancel");
    await click("moreGroup:0");await click("group:0:remove");ok(!field("agree"));await click("submit");ok(!cmd("group").acknowledge);
  });
  await test("R2-P03","实际排除清单变化后必须重新同意",storage,async()=>{
    data.fault="reset";data.restoreExclusions=[];await page("center");await click("recover");
    has("当前没有完全排除规则");await set("agree",true);
    await publish({restoreExclusions:["Protected App"]});has("原确认失效");ok(!btn("submit"));await click("cancel");
    await click("recover");has("Protected App");ok(btn("submit").disabled);
  });
  await test("R2-I01","接续冲突后可以立即撤回并重试",service,async()=>{
    const g=data.groups[0],p=g.privacy;p.sharingPaused=true;
    await page("sharing");await click("group:0:resume");
    reply=(r,d)=>{if(r.op==="resume")throw Error("dayConflict");return d};
    await click("submit");has("北京时间次日");ok(btn("group:0:disable"));await click("group:0:disable");await set("agree",true);await click("submit");
    ok(cmd("group").op==="disable");p.pending=[{kind:"disable"}];g.offline=true;g.sharing=false;
    await publish({});ok(!btn("group:0:resume"));await click("group:0:retryDisable");ok(cmd("group").op==="retryDisable");
  });
  await test("R2-I02","暂停保存重试只提交暂停，整组撤回优先",service,async()=>{
    const g=data.groups[0],p=g.privacy;
    await page("sharing");await click("group:0:pauseSharing");has("不补发");await click("cancel");ok(!cmd("group"));
    await click("group:0:pauseSharing");await click("submit");ok(cmd("group").op==="pauseSharing");
    p.pauseUnsaved=p.sharingPaused=true;await publish({});has("重试保存");
    p.pending=[{kind:"disable"}];g.offline=true;await publish({});has("重试我的撤回");lacks("重试保存","继续共享");
  });
  await test("R2-I03","受限菜单提供可操作入口",service,async()=>{
    const p=data.groups[0].privacy;data.fault="reset";data.restoreExclusions=[];
    await page("sharing");await click("moreGroup:0");ok(!btn("group:0:leave"));await click("recover");has("核对保护与恢复");
    await click("cancel");p.sharingPaused=p.pauseUnsaved=true;await publish({fault:""});
    await click("moreGroup:0");ok(!btn("group:0:leave"));await click("group:0:pauseSharing");await click("submit");ok(cmd("group").op==="pauseSharing");
    p.pauseUnsaved=false;await publish({});await click("moreGroup:0");ok(btn("group:0:leave"));
  });
  await test("T27 T27.a T28","移除前保留或重试待办，强制移除需风险确认；整组确认后无需重复撤回",service,async()=>{
    const p=data.groups[0].privacy;p.pending=[{kind:"disable"}];await page("sharing");
    await click("moreGroup:0");await click("group:0:remove");ok(btn("submit").disabled);await click("cancel");ok(!cmd("group"));
    await click("moreGroup:0");await click("group:0:remove");await click("retryAll");ok(cmd("group").op==="retry");
    await click("moreGroup:0");await click("group:0:remove");await set("agree",true);await click("submit");ok(cmd("group").acknowledge);
    p.pending=[];p.withdrawn=true;data.groups[0].sharing=false;p.remote.sharing=false;await publish({});await click("moreGroup:0");await click("group:0:remove");ok(!field("agree")&&!btn("retryAll"));
    await click("cancel");p.withdrawn=false;data.groups[0].sharing=true;p.remote.sharing=true;await publish({});await click("group:0:disableChallenge");has("自定义挑战","双人赛");await click("cancel");
    await click("group:0:disable");has("双向点赞","个人状态");
  });
  await test("T41 T41.a T42 T42.a T43 T43.a","成员退组时角色、人数变化作废，旧退出隔离，恢复身份后基础、挑战与平台独立待核",service,async()=>{
    const p=data.groups[0].privacy;await page("sharing");await click("moreGroup:0");await click("group:0:leave");p.remote.owner=true;p.remote.roleVersion++;
    await publish({});has("未提交");await click("cancel");await click("moreGroup:0");ok(!btn("group:0:leave"));await click("group:0:dissolve");p.remote.memberCount++;await publish({});has("未提交");await click("cancel");
    p.pending=[{kind:"leave"}];p.staleLeave=true;await publish({});await click("moreGroup:0");ok(!btn("group:0:dissolve"));btn("moreGroup:0").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));await click("group:0:discardLeave");await click("submit");ok(cmd("group").op==="discardLeave");
    p.identityVerified=false;await publish({});lacks("群主","解散小组");
    p.pending=[];p.staleLeave=false;p.recovered=true;p.identityVerified=true;p.remote={owner:false,roleVersion:8,memberCount:7};data.groups[0].sharing=false;
    await publish({});has("恢复身份不会恢复共享");ok(body().split("服务端 · 待核对").length===4);
    p.remote.sharing=true;await publish({});ok(body().split("服务端 · 待核对").length===3);lacks("解散小组","基础成绩 · 可发送");
  });
  await test("T09 T19 T24 T33 T05.b T51 T51.a","显名切页重匿名，详情、检索、授权弹窗紧急隐藏，晚到快照不重绘",native+"、系统快捷键和独立窗口同步",async()=>{
    await page("home");lacks("App-A","Group-1");await click("reveal");has("App-A");await click("center");lacks("App-A");
    await page("apps");await set("q","App-A");await click("detail:0");await click("key:0");await click("back");await click("back");ok(field("q").value==="App-A");
    await click("rule:0");await click("hide");ok(cmd("hide"));await publish({});ok(!doc.innerText&&!doc.querySelector("input"));
    await page("home");lacks("App-A");await publish({appPaused:true,unconfirmedRemovals:1});has("应用暂停","服务端删除未确认");
  });
  await test("T52 T52.a","单条仅历史、纯点击与纯停留、无虚假排名或趋势、暂停与关闭分别标记",input,async()=>{
    const [a,b]=data.apps;a.mode=0;data.apps=[a];await page("home");has("仅历史");lacks("App-A");
    Object.assign(a.rows[0],{keys:0,meters:0});Object.assign(b.rows[0],{keys:0,meters:0,left:0,right:0,middle:0});data.apps.push(b);await publish({});
    has("有值 0 款 · 今日有记录 2 款");ok(!btn("rank:0"));await click("metric:clicks");has("有值 1 款");await publish({paused:true});has("已暂停");
    await publish({paused:false,enabled:false});has("历史排行");await page("apps");lacks("较昨日","持平");
  });
  await test("T15 T38 T38.a","窄窗警告与紧凑栏，取消返回原控件，普通开关重复切换后不转移焦点",native+"、读屏、缩放与主题",async()=>{
    doc.style.width="332px";data.groups[0].privacy.pending=[{kind:"disable"}];Object.assign(data,{appPaused:true,paused:true,pauseUntil:1797700000});
    await page("home");has("1 项","定时至","应用暂停");ok(doc.scrollWidth<=doc.clientWidth);
    await page("center");await publish({paused:false,pauseUntil:null});lacks("定时至");await click("enable");await click("cancel");ok(document.activeElement===btn("enable"));
    for(const k of ["hotkey","appPause","compact"])for(let i=0;i<2;i++){await click(k);ok(document.activeElement===btn(k),"lost focus "+k)}
    doc.style.width="";
  });
  await test("F4-H04","首页提示、就近菜单、隐私概览的暂停与恢复，检查命令值、回执和重挂载",storage,async()=>{
    reply=(q,d)=>{if(q.action==="appPause")data.appPaused=d.appPaused=q.value;return d};
    for(const source of ["notice","menu","center"]){
      await page(source==="center"?"center":"home",{platform:"win",nativeBar:true});
      if(source!=="center")await click("more");
      await click("appPause");ok(cmd("appPause").value===true,"pause "+source);
      if(source!=="center")has("恢复应用统计");
      else ok(btn("appPause").getAttribute("aria-checked")==="true");
      if(source==="menu"){
        await click("more");
        doc.querySelector('.command-menu [data-do="appPause"]').click();await settle();
      }else await click("appPause");
      ok(cmd("appPause").value===false&&!data.appPaused,"resume "+source);
      ok(!data.paused && data.enabled && !data.groups[0].privacy.sharingPaused);
      await page("center");ok(btn("appPause").getAttribute("aria-checked")==="false");
    }
    ok(requests.filter(q=>q.action==="appPause").length===6);
  });
  await test("F4-H04-G","清理、身份冲突、重设和恢复中禁止恢复。全局暂停与应用暂停互不替代",storage,async()=>{
    data.appPaused=true;
    for(const fault of ["identity","recovery","reset",""]){
      data.fault=fault;data.wipePending=fault?null:false;
      await page("home",{platform:"win"});ok(!btn("appPause"));await click("more");
      ok(!btn("appPause")||btn("appPause").disabled);
      await page("center");ok(!btn("appPause")||btn("appPause").disabled);
    }
    ok(!cmd("appPause"));data.wipePending=null;data.paused=true;
    await page("home");has("应用暂停");await click("pause");ok(cmd("pause")&&!cmd("appPause"));
  });
  await test("F4-H05-H06","显名必须先确认，使用原生参数，零值不显名，切换指标、失焦、离页和迟到响应不恢复名称",native,async()=>{
    let allow=false,finish;
    reply=(q,d)=>q.action==="confirmReveal"?allow:d;
    data.apps.forEach(a=>a.rows.forEach(r=>r.meters=0));
    await page("home",{platform:"win",nativeBar:true});await click("reveal");lacks("App-A");ok(!cmd("read").reveal);
    allow=true;await click("reveal");ok(cmd("read").reveal===true);has("App-A");
    await click("metric:meters");lacks("App-A");ok(!btn("reveal"));
    await click("metric:keys");lacks("App-A");await click("reveal");has("App-A");
    reply=(q,d)=>q.reveal?new Promise(resolve=>finish=()=>resolve(d)):d;
    const pending=ui.refresh();await settle();window.dispatchEvent(new Event("blur"));finish();await pending;
    lacks("App-A");await ui.refresh();ok(!cmd("read").reveal);
    reply=(q,d)=>q.action==="confirmReveal"?true:d;
    await click("reveal");await click("rank:0");ok(cmd("navigate").focus==="reveal");lacks("App-A");
  });
  await test("F4-H04-M","Mac 原生菜单回传索引，Windows 菜单刷新保留焦点，边界变化后失效",native,async()=>{
    data.appPaused=true;reply=(q,d)=>q.action==="menu"?q.items.findIndex(i=>i.label==="恢复应用统计"):d;
    await page("home",{platform:"mac",nativeBar:true});await click("more");
    ok(cmd("appPause")?.value===false&&!doc.querySelector(".command-menu"),"native action");
    await page("home",{platform:"win",nativeBar:true});await click("more");
    const first=document.activeElement.dataset.do;
    data.apps[0].rows[0].keys++;await publish({});ok(document.activeElement.dataset.do===first && !!doc.querySelector(".command-menu"),"tick");
    await publish({revision:5});ok(!doc.querySelector(".command-menu"),"invalidated");
  });
  await test("F4-T03","带应用直接进入对比，跨月取 30 天且首屏日期、合计与选中应用一致",storage,async()=>{
    data.apps[0].rows.push({...row,date:"2026-11-29",keys:9});
    await page("compare",{nativeBar:true});ok(!field("addApp").disabled);has("2026-11-21");
    await page("compare",{id:"idA",nativeBar:true});has("2026-11-21","2026-12-20","134 次");
    const reads=requests.filter(q=>q.compareIds?.length);
    ok(reads.length===2&&reads.every(q=>q.compareIds.join()==="idA"));
    ok(reads[0].rangeStart==="2026-12-01"&&reads[1].rangeEnd==="2026-11-30");
  });
  await test("F4-T11","撤回确认的双端顺序、默认取消、原位还焦，角色变化使旧确认失效",service,async()=>{
    for(const platform of ["mac","win"]){
      await page("sharing",{nativeBar:true,platform});await click("group:0:disable");
      const actions=[...current().querySelectorAll("footer button")].map(b=>b.dataset.do);
      ok(actions.join()===(platform==="mac"?"cancel,submit":"submit,cancel"),"order");
      ok(btn("cancel")===document.activeElement && btn("submit").disabled,"safe focus");
      if(platform==="mac")ok(cmd("modal").open===true);
      current().dispatchEvent(new Event("cancel",{cancelable:true}));await settle();
      ok(document.activeElement===btn("group:0:disable")&&!cmd("group"),"restore");
      if(platform==="mac")ok(cmd("modal").open===false);
      await click("group:0:disable");await set("agree",true);
      data.groups[0].privacy.remote.roleVersion++;await publish({});has("原确认失效");ok(!btn("submit"));
    }
  });
  await test("F4-X06","发送预览跨窗即清，重查和重新聚焦不复原，授权不一致时禁止继续共享",service,async()=>{
    await page("sharing",{platform:"win",nativeBar:true});
    await click("previewGroup:0");ok(doc.querySelector("dialog[open]"));
    window.dispatchEvent(new Event("blur"));await ui.refresh();
    ok(!doc.querySelector("dialog[open]")&&!doc.querySelector("dialog").textContent);
    data.groups[0].privacy.sharingPaused=true;data.groups[0].privacy.remote.sharing=false;
    await publish({});ok(!btn("group:0:resume") && !btn("group:0:enable"));has("服务端未授权");
  });
  await test("F4-X02","从原小组进入共享后展开、焦点定位，目标消失提示，禁止静默转到其他组",service,async()=>{
    data.groups.push({...clone(group),id:"g2",title:"Group-2"});
    await page("sharing",{id:"g2"});ok(document.activeElement===btn("moreGroup:1"));
    ok(btn("foldGroup:1").getAttribute("aria-expanded")==="true");
    await click("group:1:pauseSharing");await click("submit");ok(cmd("group").groupId==="g2");
    await page("sharing",{id:"gone"});has("找不到原小组");ok(!cmd("group").groupId.includes("g1"));
  });
  await test("T07","连续 50 次更新两个同名应用顺序与计数，以最后一次显示的 ID 提交权限修改",input,async()=>{
    data.apps[1].name=data.apps[0].name;await page("apps");
    for(let i=0;i<50;i++){data.apps.reverse();data.apps[0].rows=[{...row,keys:i+1}];await publish({})}
    await click("rule:0");await click("submit");ok(cmd("rule").id==="idA");
  });
  await test("T10","离线双组，重进共享页后连续两次重试原组，另一组待办仍在",service,async()=>{
    const g=data.groups[0];g.offline=true;g.sharing=false;g.privacy.pending=[{kind:"disable"}];
    data.groups.push({...clone(g),id:"g2",title:"Group-2"});await page("sharing");has("2 组 · 2 项");
    await page("sharing");await click("group:1:retryDisable");await click("group:1:retryDisable");
    ok(requests.filter(r=>r.op==="retryDisable"&&r.groupId==="g2").length===2);has("2 组 · 2 项");
  });
  await test("T40 T50","数据不变时连续刷新和重进保留体检状态，新增后提示，换权限或故障时撤下",storage,async()=>{
    data.duration=false;data.paused=true;
    reply=(r,d)=>{if(r.action==="check")data.checked=true;return d};
    await page("local");lacks("本机检查已完成");await click("check");has("本机检查已完成");
    for(let i=0;i<3;i++){await ui.refresh();has("本机检查已完成")}
    await page("local");has("本机检查已完成");
    data.apps[0].rows[0].keys++;
    await publish({checked:false});lacks("本机检查已完成");has("核对后数据已更新");
    await click("check");has("本机检查已完成");lacks("核对后数据已更新");
    await publish({revision:5,checked:undefined});lacks("本机检查已完成","核对后数据已更新");
    await publish({fault:"storage",checked:true});lacks("本机检查已完成");
  });
  await test("T06 T06.a","今日从列表进入详情和操作分布，跨北京零点即时刷新，返回仍跟随今日",input,async()=>{
    const next="2026-12-21";
    for(const target of ["detail","reverse","nested"]){
      data=clone(base);
      await page("apps");
      if(target!=="reverse")await click("detail:0");
      if(target!=="detail")await click(target==="nested"?"key:0":"reverse");
      ok(field("period").value==="today"&&cmd("read").currentDay,"lost today: "+target);
      data.today=next;data.apps[0].rows.push({...row,date:next,keys:311,left:42,keyCounts:{K:61}});
      await ui.refresh();await settle();
      has((target==="detail"?311:target==="reverse"?42:61)+" 次");
      lacks("125 次");ok(cmd("read").currentDay && !cmd("read").rangeStart);
      await click("back");has("311 次");ok(field("period").value==="today");
    }
  });
  await test("T06 T13","自定义当天跨日保持固定，昨日跟随日历，全部范围保留",input,async()=>{
    for(const period of ["custom","yesterday","all"]){
      data=clone(base);data.apps[0].rows.push({...row,date:Y,keys:201});
      await page("apps");await set("period",period);await click("detail:0");
      ok(field("period").value===period,"lost "+period);
      data.today="2026-12-21";data.apps[0].rows.push({...row,date:data.today,keys:311});
      await ui.refresh();await settle();
      if(period==="all"){has("637 次");ok(!cmd("read").rangeStart)}
      else {has("125 次");ok(cmd("read").rangeStart===D && cmd("read").rangeEnd===D)}
    }
  });
  await test("T16","相同快照保留控件和焦点，换页和隐藏立即清空，迟到读取无法恢复。",native,async()=>{
    await page("center");
    const toggle=btn("compact");
    ok(toggle,"missing identity check control");
    toggle.focus();
    for(let i=0;i<10;i++)await publish({});
    ok(btn("compact")===toggle && document.activeElement===toggle,"refresh replaced the focused control");
    await publish({compact:true});
    ok(btn("compact").getAttribute("aria-checked")==="true","new toggle value missing");
    const costs=[];
    for(let i=0;i<30;i++){
      const start=performance.now();
      await page(["home","center","apps","detail","access","local"][i%6]);
      ok(current().getBoundingClientRect().height>0,"empty page");
      costs.push(performance.now()-start);
    }
    let finish;
    reply=(_,value)=>new Promise(resolve=>{finish=()=>resolve(value)});
    const read=ui.refresh();
    await settle();
    ui.conceal();
    finish();await read;await settle();
    ok(current().childElementCount===0,"late response rendered");
    costs.sort((a,b)=>a-b);
    results.push({ids:"T16.timings",evidence:"Synthetic render and layout, 30 switches",
      p50:costs[14],p95:costs[28],max:costs[29],limit:native});
  });
  await test("C01","列表按 ID 添加同名应用，4 款上限、移除和键盘读图，返回保留来源",input,async()=>{
    data.apps[1].name="App-A";
    data.apps.push({...app,id:"c",name:"C",mode:0},{...app,id:"d",name:"D"},{...app,id:"e",name:"E"});
    await page("apps");await click("compare");
    ok(!cmd("read").compareIds.length);lacks("App-X");
    for(const i of [1,0,2,3])await set("addApp",String(i));
    ok(field("addApp").disabled && cmd("read").compareIds.join()==="idB,idA,c,d","selection");
    has("仅历史","App-A · 2","App-A · 1","125 次","100 次");
    await set("metric","clicks");has("6 次");
    await click("point:-1");has(Y,"未记录");
    await set("point","29");ok(field("point").getAttribute("aria-valuetext")===D);
    await click("removeApp:0");ok(cmd("read").compareIds.join()==="idA,c,d");
    ok(!field("addApp").disabled && !body().includes("100 次"));
    await click("back");ok(btn("compare") && document.activeElement===btn("compare"));
    ok(requests.every(q=>q.action==="read"),"unexpected mutation");
  });
  await test("C02","零值、未记录、部分记录和按月汇总。曲线缺日断开，不显示未授权时长或逐键",storage,async()=>{
    data.apps[0].rows=[{...row,keys:0,focus:undefined,active:undefined},
      {...row,date:"2026-12-18",keys:7,partial:true,focus:undefined,active:undefined},
      {...row,date:"2026-11-28",keys:11,focus:undefined,active:undefined}];
    data.duration=false;
    await page("detail");await click("compare");
    has("18 次","有记录 3/30 天","其中 1 天部分记录","0 次");lacks("Ctrl+A");
    ok(doc.querySelector(".plot path").getAttribute("d").split("M").length===4,"bridged gap");
    await click("point:-1");has("未记录");lacks("0 次");
    await set("bucket","month");has("7 次","有记录 2/20 天");
    await click("point:-1");has("11 次","有记录 1/10 天");
    await set("metric","active");has("时长未开","此项未记录");lacks("0 秒");
    ok(!field("point"));
  });
  await test("C03","按月读取、日增量、北京跨日和清理版本切换，全程无界外日期",storage,async()=>{
    data.apps[0].rows.push({...row,date:"2026-02-13",keys:71});
    await page("detail");await click("compare");await set("period","d365");
    has("196 次");ok(field("bucket").value==="month");
    const queries=requests.filter(q=>q.page==="compare");
    ok(queries.every(q=>q.rangeStart.slice(0,7)===q.rangeEnd.slice(0,7) && q.rangeStart<=q.rangeEnd && q.rangeEnd<=D));
    const before=requests.length;
    data.apps[0].rows[0].keys=135;await ui.refresh();has("206 次");
    ok(requests.length===before+1 && cmd("read").rangeStart===D,"reload history on tick");
    data.today="2026-12-21";data.apps[0].rows.push({...row,date:data.today,keys:1});
    await ui.refresh();has("207 次",data.today);
    data.revision++;data.apps[0].rows=data.apps[0].rows.slice(-1);
    await ui.refresh();has("1 次");lacks("207 次","71 次");
    data.apps.shift();data.revision++;await ui.refresh();lacks("App-A","1 次");ok(!btn("removeApp:0"));
  });
  await test("C04","日期越界不读取旧值，单日、固定历史与快速切换",input,async()=>{
    data.apps[0].rows.push({...row,date:Y,keys:78});
    await page("detail");await click("compare");await set("period","custom");
    const before=requests.length;
    await set("from","2024-01-01");has("最多查看 366 天");lacks("203 次");
    ok(requests.length===before);
    await set("from",Y);await set("to",Y);has("78 次");lacks("125 次");
    data.today="2026-12-21";await ui.refresh();has("78 次");
    let release;
    reply=(_,value)=>new Promise(done=>{release=()=>done(value)});
    await set("period","d30");lacks("78 次");
    reply=null;await set("period","d7");has("203 次","2026-12-15");
    release();await settle();has("203 次","2026-12-15");
  });
  await test("C05","存储故障、恢复、重置与紧急隐藏均撤下对比，不复活迟到数据",native,async()=>{
    for(const fault of ["identity","recovery","storage","reset"]){
      data=clone(base);await page("detail");await click("compare");has("125 次");
      data.fault=fault;await ui.refresh();lacks("125 次","App-A","App-B");
      data.fault="";await ui.refresh();ok(!btn("removeApp:0"));lacks("125 次");
    }
    await set("addApp","0");has("125 次");
    let release;
    reply=(_,value)=>new Promise(done=>{release=()=>done(value)});
    const pending=ui.refresh();await settle();reply=null;
    await click("hide");release();await pending;ok(current().childElementCount===0);
  });
  await test("C06","小窗英文深色界面、应用名转义与清理打断跨月加载",native,async()=>{
    data.apps[0].name="<img src=x onerror=x>";
    data.apps[0].rows.push({...row,date:"2026-11-29",keys:90});
    await page("detail",{dark:true,en:true});await click("compare");
    doc.style.width="340px";
    try{
      has("215 times","<img src=x onerror=x>");
      ok(!doc.querySelector("img"),"unsafe name");
      ok(doc.scrollWidth<=doc.clientWidth+1,"overflow");
      ok(doc.querySelector(".tick span").getBoundingClientRect().height<20,"axis labels must not stack");
      let changed=false;
      reply=(q,next)=>{
        if(q.page==="compare" && !changed) {
          changed=true;data.revision++;data.apps[0].rows=[{...row,keys:2}];
        }
        return next;
      };
      await set("period","d90");has("2 times");lacks("125 times","90 times","215 times");
    }finally{doc.style.width=""}
  });
  await test("C07","4 款应用各 365 天，按日图表连续 30 次刷新只读当日，合计和焦点保持一致",input,async()=>{
    data.apps=Array.from({length:4},(_,i)=>({...app,name:"Trend "+i,id:"s"+i,
      rows:Array.from({length:365},(_,j)=>({...row,keys:i+1,date:new Date(Date.UTC(2026,11,20-j)).toISOString().slice(0,10)}))}));
    await page("apps");await click("compare");
    for(const i of [0,1,2,3]) await set("addApp",String(i));
    await set("period","d365");await set("bucket","day");await set("point","15");
    has("365 次","730 次","1,095 次","1,460 次");ok(field("point").max==="364");
    const before=requests.length,costs=[];
    field("point").focus();
    for(let i=1;i<=30;i++){
      data.apps[0].rows[0].keys=1+i;
      const start=performance.now();
      await ui.refresh();ok(current().getBoundingClientRect().height>0);
      costs.push(performance.now()-start);
      ok(field("point").value==="15" && document.activeElement===field("point"),"cursor lost");
    }
    ok(requests.length===before+30 && requests.slice(before).every(r=>r.rangeStart===D && r.rangeEnd===D && r.compareIds.length===4));
    has("395 次","730 次","1,095 次","1,460 次");
    costs.sort((a,b)=>a-b);
    results.push({ids:"C07.timings",evidence:"Synthetic 4 × 365 days, 30 incremental reads with layout",
      p50:costs[14],p95:costs[28],max:costs[29],limit:native});
  });
  const sampleTask={id:"job-a",kind:2,number:12,day:Y,seconds:79,keys:123,clicks:10,left:7,middle:1,right:2,
    notches:8,meters:14.01,scroll:30,pauses:2,interrupted:false};
  const setupTasks=()=>{
    data.available=true;data.timing=false;data.taskCount=0;data.tickets=[];
    reply=(q)=>{
      if(q.action==="task"){
        ok(q.confirmed && q.page==="tasks" && q.revision===data.revision);
        if(q.op==="start") {data.draftTask={...sampleTask,kind:q.kind};data.timing=true}
        if(q.op==="pause") data.timing=false;
        if(q.op==="resume") data.timing=true;
        if(q.op==="finish") {
          data.tickets.unshift({...data.draftTask,end:D});
          data.taskCount++;data.timing=false;delete data.draftTask;
        }
        if(q.op==="delete" || q.op==="clear") {data.tickets=[];data.taskCount=0}
        if(q.op==="discard") delete data.draftTask;
        data.revision++;
      }
      const result=clone(data);
      if(q.page==="tasks") {
        result.apps=[];
        result.receipt=result.tickets.find(x=>x.id===q.receiptId);
        result.offset=q.offset||0;
        result.tickets=result.tickets.slice(result.offset,result.offset+10);
      }
      return result;
    };
  };
  await test("S01","选择类别、启停、跨日结算、单据明细及确认删除",native,async()=>{
    setupTasks();await page("tasks");
    await set("kind","3");await click("task:start");has("设计 #12","00:01:19","123 次","10 次");
    ok(cmd("task").kind===3);await click("task:pause");has("已暂停");
    await click("task:resume");await click("task:finish");
    has("任务结算单","设计 #12",Y,D,"暂停 2 次","14.01 米","8 格","30 点","93.42");
    ok(cmd("task").id==="job-a");await click("back");has("任务记录","设计 #12");
    await click("ticket:0");await click("taskDelete");await click("cancel");
    has("任务结算单");await click("taskDelete");await click("submit");
    lacks("设计 #12","123 次");ok(cmd("task").op==="delete");
  });
  await test("S02","禁用输入禁止开跑，恢复后不自启，未结算任务和批量清理相互独立",input,async()=>{
    setupTasks();data.available=false;await page("tasks");ok(btn("task:start").disabled);
    data.available=true;await ui.refresh();await click("task:start");
    data.draftTask.interrupted=true;data.available=false;data.timing=false;
    data.tickets=[{...sampleTask,id:"old",number:6}];data.taskCount=1;
    await ui.refresh();ok(btn("task:resume").disabled);has("任务曾中断");
    await click("taskTab:1");ok(btn("task:clear").disabled);await click("ticket:0");
    ok(btn("taskDelete").disabled);await click("back");data.available=true;await ui.refresh();
    await click("task:clear");has("未结算任务会保留");await click("submit");
    ok(!btn("ticket:0"));await click("taskTab:0");has("00:01:19");
    data.available=true;await ui.refresh();ok(btn("task:resume") && !btn("task:pause"));
    await click("task:discard");await click("cancel");has("00:01:19");
    await click("task:discard");await click("submit");has("00:00:00");
  });
  await test("S03","重复提交、失效确认和隐藏后的迟到快照",storage,async()=>{
    setupTasks();await page("tasks");
    btn("task:start").click();btn("task:start").click();await settle();
    ok(requests.filter(r=>r.op==="start").length===1);
    await click("task:pause");await click("task:discard");
    data.revision++;await ui.refresh();ok(!btn("submit"));await click("cancel");
    let finish;reply=(_,value)=>new Promise(done=>{finish=()=>done(value)});
    const read=ui.refresh();await settle();reply=null;await click("hide");
    finish();await read;ok(current().childElementCount===0);
  });
  await test("S04","记录分页、窄窗深色、零时长频率与失败保护",native,async()=>{
    setupTasks();data.tickets=Array.from({length:11},(_,i)=>({...sampleTask,id:String(i),number:11-i,seconds:0}));
    data.taskCount=11;await page("tasks",{dark:true,en:true});
    await click("taskTab:1");await click("tickets:10");has("Writing #1");ok(!btn("ticket:1"));
    await click("ticket:0");has("Under 1 second","00:00:00");lacks("NaN","Infinity");
    doc.style.width="350px";
    try{ok(doc.scrollWidth<=doc.clientWidth+1,"watch overflow")}finally{doc.style.width=""}
    data.fault="storage";await ui.refresh();lacks("Writing","123 times");
  });
  await test("S05","首页仅有状态，本机清理覆盖草稿和结算单",storage,async()=>{
    data.taskStatus="running";data.taskCount=3;
    await page("home");has("秒表计时中");lacks("编程 #","写作 #","00:01:19");
    await page("local");has("已结算 3 项");
    await click("wipe");has("秒表草稿与全部任务结算单");
  });
  // Native tests verify the aggregations. This fake bridge verifies query
  // scope, rendering, keyboard paths and invalidation against synthetic IDs.
  function setupReview() {
    const rows=Array.from({length:23},(_,i)=>({...sampleTask,id:"s"+i,number:23-i,kind:i%4,
      day:i?D:Y,end:D,seconds:i<2?3600:i===2?0.9:600,meters:50+i*0.001,
      keys:1000-i*10,interrupted:i===1}));
    data.available=true;data.taskFavorites=0;data.timing=false;
    reply=q=>{
      if(q.action==="task"){
        ok(q.confirmed && q.revision===data.revision);
        if(q.op==="delete")rows.splice(rows.findIndex(x=>x.id===q.id),1);
        if(q.op==="favorites")data.taskFavorites=q.mask;
        data.revision++;
      }
      const out={...data,taskCount:rows.length};
      if(q.timerOnly)return out;
      const f=q.taskFilter||{}, all=rows.filter(r=>(!f.cats?.length||f.cats.includes(r.kind))&&
        (!f.longest||r.seconds===3600)&&(!f.to||r.end<=f.to)&&(!f.from||r.end>=f.from));
      const sum=list=>({count:list.length,seconds:list.reduce((n,x)=>n+x.seconds,0),
        keys:list.reduce((n,x)=>n+x.keys,0),clicks:10*list.length,longest:Math.max(0,...list.map(x=>x.seconds))});
      const a=sum(all);
      out.taskSummary={...a,ties:all.filter(x=>x.seconds===a.longest).length,from:f.from||Y,to:f.to||D,segments:1,segment:0,
        groups:[...new Set(all.map(x=>x.kind))].map(k=>({k,...sum(all.filter(x=>x.kind===k))})),
        trend:[{date:Y,time:0,count:0},{date:D,time:a.seconds,count:a.count}]};
      const order=q.taskIds?.map(id=>all.find(x=>x.id===id))||all;
      if(q.taskIds)out.taskCompare=order;
      out.offset=q.offset||0;
      if(q.receiptId) {
        const i=order.findIndex(x=>x.id===q.receiptId);
        if(i<0)return {...out,taskError:true};
        out.receipt=order[i];out.ticketPosition=i;out.ticketTotal=order.length;
        out.previousTicket=order[i-1]?.id;out.nextTicket=order[i+1]?.id;
        if(!q.taskIds)out.offset=Math.floor(i/10)*10;
      }
      out.tickets=all.slice(out.offset,out.offset+10);
      return clone(out);
    };
    return rows;
  }
  await test("R73-A","复盘和分类反查，保留并列、零结果、单条和跨午夜日期条件",native,async()=>{
    setupReview();await page("tasks");ok(live.timerOnly);
    await click("taskTab:2");ok(live.taskFilter.period==="week");
    has("分类汇总","份并列","每日趋势");await ui.refresh();ok(live.timerOnly,"only poll revision");
    await click("taskMetric:1");await click("taskDay:0");ok(live.taskFilter.from===Y && live.taskFilter.to===Y);
    has("没有匹配的结算单");ok(btn("taskPick").disabled && btn("taskReset"));
    await click("back");await click("taskRow:1");ok(live.taskFilter.cats.join()==="1");
    await click("back");await click("taskLongest");ok(live.taskFilter.longest);
    await click("taskFilters");ok(field("longest").checked);await click("submit");has("最长任务","2 / 23");
    await click("taskFilters");await set("cat1",true);await click("submit");
    ok(live.taskFilter.longest && btn("taskPick").disabled);has("1 / 23");
    await click("taskReset");has("23 / 23");await click("taskDates");await set("startDay",D);
    await set("endDay",Y);ok(btn("submit").disabled);await set("endDay","2026-12-21");ok(btn("submit").disabled);
    await click("cancel");await page("tasks",{from:Y,to:Y});has("没有匹配的结算单");
    await click("taskReset");has("23 / 23");
  });
  await test("R73-B","三页四选、基准换向、原单顺序、取消筛选和删除失效",storage,async()=>{
    setupReview();await page("tasks",{metric:"review",platform:"win"});
    await click("taskPick");await click("ticket:0");ok(btn("taskCompare").disabled);
    await click("ticket:2");await click("tickets:10");await click("ticket:1");
    await click("tickets:20");await click("ticket:0");ok(btn("ticket:2").disabled && btn("task:clear").disabled);
    await set("taskPeriod","today");has("会清空已选项目");await click("cancel");has("4/4");
    await click("taskCompare");ok(live.taskIds.join()==="s0,s2,s11,s20");
    has("增加不足 0.1","不可比");lacks("+0 米","−0 米","NaN","Infinity");
    await set("taskBasis","2");has("减少不足 0.1");
    await click("taskView:0");ok(btn("taskPrev").disabled);await click("taskNext");ok(live.receiptId==="s2");
    await click("back");ok(field("taskBasis").value==="2");
    await click("taskEdit");has("4/4","3 / 3");await click("taskCompare");ok(field("taskBasis").value==="2");
    await click("taskView:1");await click("taskDelete");await click("submit");
    ok(!cmd("task").taskIds&&!btn("taskCompare")&&!field("taskBasis"));has("22 / 22");lacks("4/4");
  });
  await test("R73-C","收藏置顶、原单翻页、失效重查、只读和遮挡清除",storage,async()=>{
    setupReview();await page("tasks");await click("taskFavorites");await set("cat4",true);
    await set("cat1",true);await click("submit");ok(cmd("task").mask===18 && field("kind").options[0].value==="1");
    await click("taskTab:1");await click("ticket:9");await click("taskNext");ok(live.receiptId==="s10");
    await click("back");has("2 / 3");data.available=false;data.fault="permission";await ui.refresh();
    ok(btn("task:clear").disabled);await click("taskPick");await click("ticket:0");await click("ticket:1");
    await click("taskCompare");await click("taskView:0");ok(btn("taskDelete").disabled&&btn("task:repeat").disabled);
    data.taskError=true;data.revision++;await ui.refresh();has("无法核对");lacks("专注 #","写作 #");
    data.taskError=false;await ui.refresh();has("无法核对");await click("taskRetry");has("23 / 23");
    await click("taskPick");await click("ticket:0");await click("taskFilters");ui.conceal();
    ok(!doc.querySelector("dialog[open]")&&!doc.textContent.includes("专注 #"));await ui.refresh();ok(!body().trim());
  });
  await test("R73-D","全零时长、筛选后清空失效、隐藏期间的延迟对比回包",storage,async()=>{
    const rows=setupReview();rows.forEach(r=>r.seconds=0);
    await page("tasks",{metric:"review"});
    has("总时长为零","无法计算占比","00:00:00");lacks("NaN","Infinity");
    await click("taskRow:1");await click("task:clear");has("23 份结算单","未显示项");
    ok(document.activeElement===btn("cancel"),"safe default");
    rows.push({...rows[0],id:"extra",number:24});data.revision++;await ui.refresh();
    ok(!btn("submit") && !cmd("task"),"outdated confirmation");await click("cancel");
    await click("taskPick");await click("ticket:0");await click("ticket:1");
    const original=reply;
    let release;reply=q=>q.taskIds?new Promise(resolve=>{release=()=>resolve(original(q))}):original(q);
    await click("taskCompare");ok(!!release);
    await click("hide");ok(!cmd("hide").taskIds && !cmd("hide").receiptId,"minimize hide payload");
    release();await settle();ok(!doc.innerText.trim()&&!doc.querySelector(".tr-compare"));
  });
  ui.destroy();return results;
}
module.exports = runShared;


async function main(){
  const {chromium}=require("playwright");
  const browser=await chromium.launch({channel:"chrome",headless:true,args:["--disable-background-networking"]});
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1080,height:730}});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.setContent('<!doctype html><html><body><div id="app"></div></body></html>');
    for(const file of ["css","js"]){
      const source=path.join(root,"Tests/fixtures/v173/privacy."+file);
      if(file==="css")await p.addStyleTag({path:source});else await p.addScriptTag({path:source});
    }
    const results=await p.evaluate(runShared);
    await runWindowsHost(p,results);
    for(const x of results)console.log(x.error||"ok",x.ids);
    if(errors.length)console.log(errors);
    if(results.some(x=>x.error)||errors.length)process.exitCode=1;
    if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(results,null,2));
  } finally { await browser.close() }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});


// Render the real React input guard and curtain. Replace only the native message channel.
async function runWindowsHost(p, results) {
  const es = require(path.join(root,"Windows/node_modules/esbuild"));
  const {outputFiles}=await es.build({
    stdin:{loader:"tsx",resolveDir:path.join(root,"Windows"),contents:`
      import {createRoot} from "react-dom/client";
      import {usePrivacy,useSensitive,PrivacyCover} from "./src/usePrivacy";
      import {Privacy} from "./src/components/Privacy";
      const root=createRoot(document.getElementById("app"));
      function Gate({show}){const ready=useSensitive(show);return ready && show?<input/>:null}
      function Session() {
        const guard=usePrivacy(()=>window.dismissals++,()=>{});
        if (!guard.state) return null;
        return guard.state.protected ? <PrivacyCover guard={guard} total={55} en={false}/> : <main>匿名首页</main>;
      }
      window.sessionTest=()=>root.render(<Session/>);
      window.tool=opts=>root.render(<Privacy key={opts.page} options={opts} onAction={q=>log.push(q)}/>);
      window.gate=show=>root.render(<Gate show={show}/>);
      window.cover=(total,groups)=>root.render(<PrivacyCover guard={{
        state:{groups,unconfirmedRemovals:1},run:(action,args)=>window.log.push({action,...args})
      }} total={total} en={false}/>);
    `},
    jsx:"automatic",bundle:true,write:false,outdir:"out",
    plugins:[{name:"offline",setup(build){
      build.onResolve({filter:/^@tauri-apps\/api\//},x=>({path:x.path,namespace:"bridge"}));
      build.onLoad({filter:/.*/,namespace:"bridge"},()=>({loader:"js",contents:`
        window.hostEvents ??= {};
        export const listen=async(name,cb)=>{
          window.hostEvents[name]=cb;
          return ()=>{if(window.hostEvents[name]===cb)delete window.hostEvents[name]};
        };
        export const invoke=async(name,{request})=>{
          window.log.push(request);
          if (window.holdSummary && request.page==="summary")
            return new Promise(done=>window.finishSummary=done);
          if (window.hostData) {
            const d=window.hostData;
            if (request.action==="appPause") d.appPaused=request.value;
            const copy=structuredClone(d);
            if (request.page==="home" && !request.reveal) copy.apps.forEach(app=>app.name="");
            return copy;
          }
          if(request.value)await new Promise(done=>window.release=done);
          return {};
        }
      `}));
    }}]
  });
  await p.evaluate(()=>{window.__TAURI_INTERNALS__={};window.log=[]});
  for(const file of outputFiles) if(file.path.endsWith(".js")) await p.addScriptTag({content:file.text});
  p.setDefaultTimeout(2500);
  for(const item of ["recovery","invitation","endpoint"]) {
    await p.evaluate(()=>{window.release=null;gate(true)});
    await p.waitForFunction(()=>window.release!=null);
    if(await p.locator("input").count())throw Error("input visible before guard: "+item);
    await p.evaluate(()=>release());
    await p.locator("input").fill("synthetic-"+item);
    await p.keyboard.press("Tab");
    await p.evaluate(()=>gate(false));
    await p.waitForFunction(()=>log.at(-1)?.value===false && !document.querySelector("input"));
  }
  if(!await p.evaluate(()=>log.every((q,i)=>q.action==="sensitive" && q.value===(i%2===0)) && log.length===6))
    throw Error("sensitive boundary");
  results.push({ids:"T05.a", evidence:"Windows 实际 useSensitive 组件三轮打开、输入、跳焦、关闭，原生保护回执前没有可输入控件",limit:"三处真实表单、粘贴和输入监听缓冲须原生验证"});
  await p.evaluate(()=>cover(321,[]));
  await p.getByText(/321/).waitFor();
  await p.evaluate(()=>cover(876,[{title:"Group-Private",privacy:{pending:[{}],identityVerified:false}}]));
  await p.getByText(/待撤回 1/).waitFor();
  const body=await p.locator("body").innerText();
  if(!body.includes("321") || body.includes("876") || body.includes("Group-Private"))throw Error("freeze");
  await p.getByRole("button",{name:"实时更新数字"}).click();
  await p.getByText(/876 次按键/).waitFor();
  await p.evaluate(()=>cover(899,[]));
  await p.getByText(/899 次按键/).waitFor();
  await p.getByRole("button",{name:"冻结显示数字"}).click();
  await p.evaluate(()=>cover(900,[{title:"Group-Private",sharing:false,privacy:{
    pending:[],identityVerified:true,staleLeave:false,remote:{sharing:true,challengeSharing:false,sharePlatform:false}
  }}]));
  await p.getByText(/待撤回 0 · 待核对 1/).waitFor();
  await p.getByText(/899 次按键 · 显示已冻结/).waitFor();
  if((await p.locator("body").innerText()).includes("Group-Private"))throw Error("identity visible");
  await p.getByRole("button",{name:"退出演示保护"}).click();
  await p.getByRole("button",{name:"取消"}).click();
  if(await p.evaluate(()=>log.some(q=>q.action==="endShow")))throw Error("unexpected exit");
  await p.getByRole("button",{name:"同时暂停全部"}).click();
  if(!await p.evaluate(()=>log.at(-1).action==="showPause" && log.at(-1).value))throw Error("pause");
  results.push({ids:"T39",evidence:"Windows 真实遮挡组件初始冻结、实时、再冻结，放弃退出后匿名待核对更新，取消仍遮挡，同时暂停单独发请求",limit:"macOS SwiftUI、原生计数、多窗口与退出后的暂停"});
  await p.evaluate(()=>{
    window.log=[]; window.dismissals=0;
    window.hostData={protected:false,paused:false,hotkey:true,fault:"",apps:[]};
    sessionTest();
  });
  await p.getByText("匿名首页").waitFor();
  await p.evaluate(()=>{window.holdSummary=true; hostEvents["privacy-session-locked"]()});
  await p.getByText("隐私保护中").waitFor();
  if(await p.getByText("演示保护中").count())throw Error("unexpected presentation on lock");
  await p.evaluate(()=>{window.holdSummary=false; hostEvents["privacy-changed"]()});
  await p.getByText("匿名首页").waitFor();
  await p.evaluate(()=>finishSummary({protected:true,paused:true,fault:"locked"}));
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  if(!await p.getByText("匿名首页").count() || await p.evaluate(()=>dismissals!==1||log.some(q=>q.action!=="read")))
    throw Error("session events changed presentation or stale lock restored");
  await p.evaluate(()=>{
    hostData.protected=true;
    window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyH",altKey:true,shiftKey:true}));
  });
  await p.getByText("演示保护中").waitFor();
  await p.evaluate(()=>{hostData.fault="locked"; hostEvents["privacy-session-locked"]()});
  await p.getByText("隐私保护中").waitFor();
  await p.evaluate(()=>{hostData.fault=""; hostEvents["privacy-changed"]()});
  await p.getByText("演示保护中").waitFor();
  if(await p.evaluate(()=>log.filter(q=>q.action==="hide").length!==1||log.some(q=>q.action==="endShow")))
    throw Error("manual hide did not survive lock");
  results.push({ids:"T39-session",evidence:"Windows 会话不触发紧急隐藏，迟到回执无效，手动快捷键保护跨锁屏保留",limit:"模拟 Tauri 消息"});
  await p.addStyleTag({path:path.join(root,"Windows/src/styles.css")});
  await p.evaluate(()=>{
    window.hostData={today:"2026-12-20",revision:7,enabled:true,appPaused:true,groups:[],paused:false,excludedCount:0,detailCount:0,appCount:1,rowCount:1,
      apps:[{id:"idX",name:"Synthetic-X",mode:2,rows:[{date:"2026-12-20",keys:5}]}]};
    tool({page:"home"});
  });
  const find=name=>p.getByRole("button",{name,exact:true});
  const more=()=>p.locator("summary").click();
  await more();
  await find("恢复应用统计").click();
  await p.waitForFunction(()=>hostData.appPaused===false);
  await more();
  await find("仅暂停应用统计").click();
  await p.waitForFunction(()=>hostData.appPaused===true);
  await find("临时显示名称").click();
  await p.keyboard.press("Escape");
  if((await p.locator("body").innerText()).includes("Synthetic-X"))throw Error("cancelled reveal");
  await find("临时显示名称").click();
  await p.getByRole("dialog").getByRole("button",{name:"确认",exact:true}).click();
  await p.getByText("Synthetic-X",{exact:true}).waitFor();
  await p.evaluate(()=>window.dispatchEvent(new Event("kmr-anonymize")));
  if((await p.locator("body").innerText()).includes("Synthetic-X"))throw Error("stale reveal");
  await find("临时显示名称").click();
  await p.getByRole("dialog").getByRole("button",{name:"确认",exact:true}).click();
  await p.getByText("Synthetic-X",{exact:true}).waitFor();
  await p.evaluate(()=>hostEvents["privacy-session-locked"]());
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  if((await p.locator("body").innerText()).includes("Synthetic-X"))throw Error("session left a visible app name");
  await p.evaluate(()=>tool({page:"center"}));
  await find("恢复应用统计").click();
  await p.waitForFunction(()=>hostData.appPaused===false);
  if(!await p.evaluate(()=>log.filter(q=>q.action==="appPause").map(q=>q.value).join()==="false,true,false"))throw Error("pause directions");
  await p.evaluate(()=>{
    window.hostData={today:"2026-12-23",revision:8,history:2,enabled:true,days:{
      "2026-12-15":{keys:12,counts:{A:12},meters:2.25}
    },apps:[]};
    tool({page:"board",en:true});
  });
  await p.locator('[data-insight="rankA"]').first().click();
  await p.getByText("30 days",{exact:true}).click();
  if(await p.getByRole("slider",{name:"Inspect date"}).getAttribute("max")!=="29") throw Error("weekly host trend");
  await p.evaluate(()=>tool({page:"weekly",en:true}));
  await find("Share report").click();
  await p.waitForFunction(()=>log.some(q=>q.action==="weekShare" && q.from==="2026-12-14" && q.to==="2026-12-20" && !q.apps));
  results.push({ids:"W-Win",evidence:"React host weekly board, trend and restricted share request",limit:"Tauri bridge simulated"});
  results.push({ids:"F4-Win",evidence:"真实 React 隐私宿主、菜单及显名确认，Esc 取消、跨窗口匿名、三处暂停方向",limit:"Tauri 通道模拟，WebView2 实机待验"});
}
