// node docs/v1.7.1/preview.cjs <output.html> — build a self-contained synthetic demo.
const fs = require("node:fs");
const path = require("node:path");
const {randomUUID} = require("node:crypto");
const source = ext => fs.readFileSync(path.join(__dirname,"../../Tests/fixtures/v173/privacy."+ext),"utf8");
const nonce = randomUUID();
function demo() {
  const date = i=>new Date(Date.UTC(2026,11,22-i)).toISOString().slice(0,10);
  const apps=["画布工作室","轻舟笔记","星图浏览器","云雀终端","旧版日历","白板"].map((name,j)=>{
    const rows=[];
    for(let i=0;i<365;i++){
      if ((j===4 && i<12) || (j===1 && (i===9 || i===10)) || (j===3 && i%7===4)) continue;
      const f=1+0.26*Math.sin((i+1)*0.82+j*4)+0.2*Math.sin(i/3)+0.17*Math.cos(i*2+j);
      const workday=i%7===2 || i%7===3 ? .38 : 1;
      const keys=Math.round([1950,1320,720,2520,215,332][j]*f*workday*(1-i/800));
      const left=Math.round(keys*[.48,.10,.55,.04,.25,.88][j]);
      rows.push({date:date(i),keys,left,right:Math.floor(left/12),middle:Math.floor(left/80),
        meters:left*.28,notches:Math.floor(left/5),scroll:left*11,partial:i===6 && j===0,
        ...(i<60 && j!==2 ? {focus:Math.floor(2.7*keys),active:keys}: {})});
    }
    return {id:"demo"+j,name,mode:j===4?0:2,rows};
  });
  const root=document.getElementById("app"), theme=document.getElementById("theme");
  let ui;
  function close() {
    ui?.destroy();
    root.innerHTML='<div class="covered">对比已关闭。点击上方「重新体验」即可从示例开始。</div>';
  }
  async function start(){
    ui?.destroy();
    const dark=document.body.classList.contains("night");
    ui=mountKMRPrivacy(root,{page:"compare",id:"demo0",period:"d30",from:date(29),to:date(0),dark},async q=>{
      if (q.action==="hide" || q.action==="back") { close(); return; }
      if (q.action!=="read" || q.page!=="compare") throw Error("Read only");
      return {today:date(0),revision:1,enabled:true,duration:true,fault:"",apps:apps.map(a=>({...a,
        rows:q.compareIds.includes(a.id)?a.rows.filter(r=>r.date>=q.rangeStart && r.date<=q.rangeEnd):[]}))};
    });
    await ui.refresh();
    const select=root.querySelector('[data-field="addApp"]');
    select.value="1";
    select.dispatchEvent(new Event("change",{bubbles:true}));
  }
  document.getElementById("start").onclick=start;
  theme.onclick=()=>{
    const dark=document.body.classList.toggle("night");
    theme.textContent=dark?"浅色":"深色";
    root.querySelector(".kmrp")?.classList.toggle("dark",dark);
  };
  start();
}
// Optional --tasks uses the same UI and a deterministic, in-memory mock.
function stopwatch() {
  const root=document.getElementById("app"), theme=document.getElementById("theme");
  const today="2026-12-22";
  let view, draftTask, began, history, revision, handle, seq;
  function close() {
    clearInterval(handle);
    view?.destroy();
    root.innerHTML='<div class="covered">体验已关闭。点击「重新体验」可从示例开始。</div>';
  }
  const make=(kind,day,seconds)=>({kind,number:++seq,id:"demo"+seq,day,seconds,pauses:0});
  const totals=item=>{
    const seconds=item.seconds+(item===draftTask && began!=null?(performance.now()-began)/1000:0);
    const left=Math.floor(seconds*.48),right=Math.floor(seconds*.057),middle=Math.floor(seconds*.011);
    return {...item,seconds,keys:Math.floor(seconds*2.7),left,right,middle,clicks:left+right+middle,
      meters:seconds*.039,notches:Math.floor(seconds*.66),scroll:Math.floor(seconds*7.2)};
  };
  function start() {
    close();
    revision=1;seq=0;draftTask=null;began=null;
    history=[{...make(1,"2026-12-21",2138),end:"2026-12-21",pauses:2},{...make(4,today,825),end:today}].reverse();
    view=mountKMRPrivacy(root,{page:"tasks",dark:document.body.classList.contains("night")},async q=>{
      if(["hide","back"].includes(q.action)) {close();return}
      if(q.action==="task"){
        if(q.revision!==revision) throw Error();
        switch(q.op) {
          case "start":draftTask=make(q.kind,today,0);began=performance.now();break;
          case "pause":draftTask=totals(draftTask);draftTask.pauses++;began=null;break;
          case "resume":began=performance.now();break;
          case "finish":history.unshift({...totals(draftTask),end:today});began=null;draftTask=null;break;
          case "discard":draftTask=null;break;
          case "delete":history=history.filter(r=>r.id!==q.id);break;
          case "clear":history=[];break;
          default:throw Error();
        }
        revision++;
      }
      const offset=Math.min(q.offset||0,Math.floor(Math.max(0,history.length-1)/10)*10);
      return {today,revision,offset,available:true,fault:"",apps:[],timing:began!=null,
        draftTask:draftTask?totals(draftTask):null,taskCount:history.length,
        tickets:history.slice(offset,offset+10).map(totals),receipt:history.map(totals).find(r=>r.id===q.receiptId)};
    });
    handle=setInterval(()=>{if(began!=null) view.refresh()},1000);
  }
  document.getElementById("start").onclick=start;
  theme.onclick=()=>{
    const dark=document.body.classList.toggle("night");
    theme.textContent=dark?"浅色":"深色";
    root.querySelector(".kmrp")?.classList.toggle("dark",dark);
  };
  start();
}
const watch=process.argv.includes("--tasks");
fs.writeFileSync(process.argv[2],`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
<title>键鼠趣味榜 V1.7.1 · ${watch?"键鼠秒表与结算":"应用对比与趋势"}</title>
<style>
body{margin:0;background:#f3f6fb;color:#182749;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Microsoft YaHei",sans-serif}
body.night{background:#101a2e;color:#e6efff;color-scheme:dark}
body>div{max-width:990px;padding:0 16px 16px;margin:auto}
header{display:flex;align-items:center;flex-wrap:wrap;gap:10px;border-bottom:1px solid #8794a735;padding:16px 0;margin-bottom:20px}
header span{flex:1 1 200px;font-size:13px;opacity:.82}
header button{background:transparent;border:1px solid #8397b864;border-radius:8px;color:inherit;cursor:pointer;padding:6px 11px}
.covered{padding:80px 10px;text-align:center}
${source("css")}
</style></head>
<body><div><header><strong>键鼠趣味榜　V1.7.1</strong><span>${watch?"离线体验 · 数字自动模拟，不读取键鼠，刷新后重置":"离线体验 · 全部为合成数据，不监听键鼠，不保存设置"}</span>
<button id="theme">深色</button><button id="start">重新体验</button></header><main id="app"></main></div>
<script nonce="${nonce}">${source("js")}
(${(watch?stopwatch:demo).toString()})();</script></body></html>`);
