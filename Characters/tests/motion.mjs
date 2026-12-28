// Optional argument: the previous motion.js to compare on the same Canvas implementation.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const source = new URL("../../Windows/src/studio/motion.js",import.meta.url);
const baseline = process.argv[2];

// Only instrument the copies in the test browser. Freeze input, frame time and hide/peek choices.
function testCopy(path, key) {
  const code = readFileSync(path,"utf8");
  const marker = "return {update,measure,place,probe,signal,";
  if (!code.includes(marker)) throw new Error("Missing KMRMotion mount return");
  return code.replace(marker, `return {
    // Advance only this synthetic instance into its existing rest pose.
    settle(){
      cancelLoop();
      if(seq?.passive)seq.start-=37000;
      lastInput=nowMs()-37000;
      tick();
    },
    pending:()=>Boolean(rafId||timerId),
    pixels(){
      if(!frame||!frame.ink)return null;
      const {a,b,m,d,tx,ty,ink}=frame,px=ink.pixels,alpha=(i,j)=>px[(j*dim+i)*4+3];
      const pt=(i,j)=>({x:a*(i+.5)+m*(j+.5)+tx,y:b*(i+.5)+d*(j+.5)+ty});
      let clear=null,opaque=null;
      for(let j=ink.t;j<ink.t+ink.h&&(!clear||!opaque);j++)
        for(let i=ink.l;i<ink.l+ink.w&&(!clear||!opaque);i++){
          const p=pt(i,j);
          if(p.x<0||p.x>W||p.y<0||p.y>H)continue;
          if(!clear&&alpha(i,j)<24)clear=p;
          if(!opaque&&i>ink.l&&i<ink.l+ink.w-1&&j>ink.t&&j<ink.t+ink.h-1&&
            alpha(i,j)>=24&&alpha(i-1,j)>=24&&alpha(i+1,j)>=24&&alpha(i,j-1)>=24&&alpha(i,j+1)>=24)opaque=p;
        }
      return {clear,opaque};
    },
    info:()=>({body:buddy(id), outfit:signature(id), lines:dialogue[id], fx:waveName[id], tip:tipMap[id], rig:rigMap[id]}),
    sample(kind,v,t,canvas){
      const now=10000+t*1000;
      aim={x:0.42,y:-0.35};
      quiet=false;lastInput=9999;over=false;near=false;
      seq={kind,v,start:10000,length:1000,delay:0,ms:450+v*380,from:0,level:v};
      tucked=['hide','peek'].includes(kind)?{v,previous:v,since:9200,reveal:0}:null;
      down=kind==='press'?{start:now-t*1600}:null;
      if(down||kind==='idle'||kind==='peek')seq=null;
      const frame=computeFramePose(now);
      if(canvas)paintBuddy(canvas,state.gear,frame);
      return frame;
    },
    update,measure,place,probe,signal,`) + "\nwindow."+key+"=KMRMotion;";
}

const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  const page = await browser.newPage();
  await page.setContent('<div style="width:420px;height:760px"></div>');
  await page.addScriptTag({path:fileURLToPath(new URL("../../Windows/src/studio/art.js",import.meta.url))});
  await page.addScriptTag({content:testCopy(source,"current")});
  if (baseline) await page.addScriptTag({content:testCopy(baseline,"previous")});
  const stats = await page.evaluate(() => {
    const host=document.querySelector("div");
    const instances=[window.current,window.previous].filter(Boolean).map(api=>api.mount(host));
    const canvases=instances.map(()=>{
      const c=document.createElement("canvas");
      c.width=c.height=192;
      c.getContext("2d",{willReadFrequently:true});
      return c;
    });
    const equal=(values,msg)=>{
      if(values.length===2 && JSON.stringify(values[0])!==JSON.stringify(values[1]))
        throw Error(msg+" "+JSON.stringify(values).slice(0,1200));
    };
    const stats={roles:0,lines:0,options:0,frames:0,images:0};
    for(const b of KMRArt.companions){
      stats.roles++;
      const profile=window.current.profile(b.id);
      const kinds=Object.keys(profile.actions);
      stats.options+=Object.values(profile.actions).flat().length;
      stats.lines+=Object.values(profile.dialogue).flat().length;
      for(const gear of [{...KMRArt.baseOutfit(),id:b.id},KMRArt.signature(b.id)]){
        for(const inst of instances) {
          inst.update({gear,mode:"buddy",active:true,hidden:false,reduced:false,talk:"off"});
          inst.place({x:0,y:500,left:true});
        }
        const info=instances.map(inst=>inst.info());
        for (const record of info) record.body=Object.fromEntries(Object.entries(record.body).sort());
        equal(info,b.id+" actor, outfit or dialogue");
        equal(instances.map(i=>i.measure()),b.id+" contour");
        for(const kind of [...kinds,"wear","idle","press","greet","celebrating","typing"]){
          for(let v=0;v<(kinds.includes(kind)?4:1);v++){
            for(const t of [.04,.21,.42,.68,.83,.96]){
              const label=`${b.id} ${kind}[${v}] ${t}`;
              const paint=t===.42;
              const frames=instances.map((inst,i)=>inst.sample(kind,v,t,paint?canvases[i]:null));
              equal(frames,label);
              stats.frames++;
              if(!paint)continue;
              const pixels=canvases.map(c=>new Uint32Array(c.getContext("2d").getImageData(0,0,c.width,c.height).data.buffer));
              if(!pixels[0].some(v=>v))throw Error(label+" empty drawing");
              if(pixels[1]&&pixels[0].some((v,i)=>v!==pixels[1][i]))throw Error(label+" different pixels");
              stats.images++;
            }
          }
        }
      }
    }
    instances.forEach(inst=>inst.destroy());
    return stats;
  });
  console.log(baseline ? "Matched previous animation" : "Rendered animation",stats);
  await page.evaluate(()=>{
    const host=document.querySelector("div");
    const inst=window.current.mount(host);
    const gear=KMRArt.signature("A");
    const check=(value,msg)=>{ if(!value)throw Error(msg) };
    inst.update({gear,mode:"buddy",active:true,hidden:false,reduced:false,autoHide:false,talk:"off"});
    inst.place({x:110,y:220});
    inst.settle();
    check(!inst.pending(),"no continuous repaint while asleep");
    inst.signal("hover",0.5);
    check(inst.pending(),"wake on hover");
    inst.signal("leave");
    inst.settle();
    inst.update({activityPulse:true});
    check(inst.pending(),"wake on activity");
    inst.signal("press");
    inst.signal("drag",0.3);
    check(inst.pending(),"drag remains animated");
    inst.signal("cancel");
    inst.signal("reset");
    inst.settle();
    inst.update({autoHide:true});
    inst.place({x:0,y:200,left:true});
    inst.settle();
    check(inst.tucked()&&inst.pending(),"edge hide and peek schedule");
    inst.update({hidden:true});
    check(!inst.pending(),"hidden cancels rendering");
    inst.update({hidden:false,reduced:true,autoHide:false});
    inst.signal("reset");
    check(!inst.pending(),"reduced motion stays still");
    inst.update({reduced:false});
    check(inst.pending(),"restore animation preference");
    inst.destroy();
    check(!inst.pending(),"no callbacks after teardown");
  });
  console.log("Rest, hover, activity, drag, edge, concealment and reduced motion passed");
  await page.evaluate(()=>{
    const host=document.querySelector("div");
    const inst=window.current.mount(host);
    const check=(value,msg)=>{ if(!value)throw Error(msg) };
    inst.update({gear:KMRArt.signature("A"),mode:"buddy",active:true,hidden:false,reduced:false,autoHide:false,talk:"off"});
    inst.place({x:110,y:220});
    inst.settle();
    const pts=inst.pixels();
    check(pts?.clear&&pts?.opaque,"locate transparent and interior opaque pixels");
    check(inst.probe(pts.clear.x,pts.clear.y)==="","transparent pixel misses");
    inst.signal("leave");
    inst.settle();
    check(!inst.pending(),"asleep before opaque hit");
    const {opaque}=inst.pixels();
    const zone=inst.probe(opaque.x,opaque.y);
    check(zone==="pat"||zone==="trick","interior opaque pixel hits");
    check(inst.pending(),"immediate reactive wakeup on hit");
    inst.signal("leave");
    inst.settle();
    check(!inst.pending(),"settles after leave");
    inst.update({activityPulse:true});
    check(inst.pending(),"typing wakes animation");
    inst.update({hidden:true});
    check(!inst.pending(),"immediate hide cancels pending timers during typing");
    inst.update({hidden:false});
    check(inst.pending(),"re-show resumes animation");
    inst.destroy();
    check(!inst.pending(),"clean teardown");
  });
  console.log("Hit testing, reactive wakeup and hide cancellation passed");
  // Drive the production scheduler with a browser clock. The hit-mask reads
  // count full vector renders, including any caused by an unexpected callback.
  const start=new Date("2026-01-01T00:00:00Z");
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(start.getTime()+10000));
  await page.evaluate(()=>{
    window.reads=0;
    const original=CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData=function(...args){
      if(args[2]===256&&args[3]===256)window.reads++;
      return original.apply(this,args);
    };
    window.check=(v,msg)=>{if(!v)throw Error(msg)};
    window.inst=current.mount(document.querySelector("div"));
    inst.update({gear:KMRArt.signature("A"),mode:"both",active:true,hidden:false,
      reduced:false,autoHide:false,talk:"off",presses:11,meters:0});
    inst.place({x:110,y:220});
  });
  await page.clock.runFor(11000);
  await page.evaluate(()=>{
    check(reads>0&&reads<26,"bounded initial idle renders "+reads);
    window.reads=0;
    for(let i=0;i<1000;i++){
      inst.probe(-1,-1);
      inst.update({presses:11,meters:i/100});
    }
    const root=document.querySelector(".kmr-motion-root");
    check(root.getAttribute("aria-label").includes("10.0 m"),"updated distance label");
  });
  await page.clock.runFor(20000);
  await page.evaluate(()=>check(reads===0,"cursor-only must not animate"));
  await page.clock.runFor(6000);
  await page.evaluate(()=>{
    check(!inst.pending()&&reads===1,"one transition to sleep on original deadline "+reads);
    window.reads=0;
  });
  for(let i=1;i<=12;i++){
    await page.evaluate(n=>{
      inst.update({presses:n+11,meters:n});
      const label=document.querySelector(".kmr-motion-root").getAttribute("aria-label");
      check(label.includes((n+11)+" ")&&label.includes(n+" m"),"always update totals "+n);
    },i);
    await page.clock.runFor(1000);
  }
  const burst=await page.evaluate(()=>{
    check(reads>=12&&reads<=27,"continuous input render budget "+reads);
    inst.update({presses:0,meters:0});
    check(document.querySelector(".kmr-motion-root").dataset.state!=="typing","daily reset");
    inst.update({presses:1});
    check(document.querySelector(".kmr-motion-root").dataset.state==="typing","new activity");
    inst.signal("press");
    inst.signal("drag",0.3);
    inst.update({presses:2});
    check(document.querySelector(".kmr-motion-root").dataset.state==="dragging","drag takes priority");
    inst.signal("cancel");
    inst.update({hidden:true});
    const root=document.querySelector(".kmr-motion-root");
    check(root.hidden&&!root.hasAttribute("aria-label")&&!inst.pending(),"concealed and silent");
    const n=reads;
    window.reads=0;
    return n;
  });
  await page.clock.runFor(40000);
  await page.evaluate(()=>{
    check(reads===0&&!inst.pending(),"no late draws after hiding");
    inst.update({hidden:false,presses:5000});
    const root=document.querySelector(".kmr-motion-root");
    check(root.dataset.state!=="typing","no catch-up after hiding");
    inst.update({active:false,presses:5100});
    check(!inst.pending(),"paused");
    inst.update({active:true,presses:5200});
    check(root.dataset.state!=="typing","no catch-up after pause");
    inst.update({mode:"counts",presses:5500});
    check(!inst.pending()&&root.getAttribute("aria-label").includes("5,500"),"counts only");
    inst.update({mode:"buddy",autoHide:true,activityPulse:true});
    check(root.dataset.state!=="typing"&&!root.getAttribute("aria-label").includes("5,500"),"mode switch");
    inst.place({x:0,y:200,left:true});
  });
  for(let i=0;i<5;i++){
    await page.evaluate(()=>inst.update({activityPulse:true}));
    await page.clock.runFor(1000);
    await page.evaluate(()=>check(!inst.tucked(),"do not tuck during continuous activity"));
  }
  await page.clock.runFor(2400);
  await page.evaluate(()=>{
    check(inst.tucked()&&inst.pending(),"edge inactivity deadline");
  });
  await page.clock.runFor(39000);
  await page.evaluate(()=>{
    check(inst.tucked()&&!inst.pending(),"rest at edge after last peek");
    window.reads=0;
  });
  await page.clock.runFor(10000);
  await page.evaluate(()=>{
    check(reads===0,"no edge redraws at rest");
    inst.signal("hover",0.3);
    check(inst.pending(),"wake from resting peek");
    inst.signal("reunion",0);
    check(!inst.tucked()&&inst.pending(),"reunion after edge sleep");
    inst.destroy();
    check(!inst.pending(),"dispose");
  });
  console.log("Idle, cursor, concealment, totals, pause, edge and drag passed. Renders per 12s key burst:",burst);
} finally {
  await browser.close();
}
