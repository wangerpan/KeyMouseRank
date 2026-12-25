// Only this adapter knows about the client. Never send game text, keys or pointer paths.
(() => {
  'use strict';
  const mac = window.webkit?.messageHandlers?.crusher;
  const win = window.__TAURI_INTERNALS__;
  const send = event => {
    if (mac) mac.postMessage(event);
    else if (win) win.invoke('crusher_event', {event}).catch(() => {});
  };

  // A completed release takes priority over a partial one. Ties follow the last action.
  const ranks = {away:0, toss:1, kick:2, press:1, crush:2, pop:1, silent:2, draft:1, done:2};
  let best = 'away', prior = 'away';
  function select(cue) {
    if (cue !== best) { best = cue; send(cue); }
  }
  const desk = win ? {
    postMessage(config) {
      if (config === 'quit') return send('quit');
      const {mode,bg,pass} = config;
      send(['layout',mode,bg,pass?'pass':'solid'].join(':'));
    },
    drag() { send('drag'); }
  } : null;
  if (win) {
    let over = true;
    window.crusherHit = (x,y) => {
      const next = window.deskProbe?.(x/devicePixelRatio,y/devicePixelRatio) ?? true;
      if (next !== over) { over = next; send(next?'take':'pass'); }
    };
    window.crusherResetHit = () => { over = true; };
  }
  globalThis.KMRGame = Object.freeze({
    desk,
    ready() { send('ready'); },
    checkpoint() { prior = best; },
    undo() { select(prior); },
    result(cue) {
      if (Object.hasOwn(ranks,cue) && ranks[cue] >= ranks[best]) select(cue);
    }
  });
  addEventListener('error',()=>send('failed'),{once:true});
})();

;
(()=>{'use strict';
const profiles=[{"id":"pot","name":"甩锅","title":"这个锅你先背一下","number":"01","intro":"开完会，黑锅精准降落在橡皮鳄背上。帮它把这口锅甩出去。","hint":"按住橙色手柄往下压，松手甩锅。也能直接提起锅沿。","moves":[["压手柄","短按轻弹。压弯撬棍，等弹簧吃满力再松开。"],["提锅沿","抓住黑锅往上提，朝任意方向甩出去。飞起来还能补拍。"],["点底座","让黑锅重新落回撬棍。"]],"space":"蓄力甩锅","back":"飞踹","enter":"补拍","delete":"送走黑锅"},{"id":"press","name":"压急件","title":"这些都很急","number":"02","intro":"加急、特急、十万火急。压到一样薄，就好排了。","hint":"点下方物件叠放，按住红手柄往下压。试试慢慢松手。","moves":[["选材","点底座的物件叠放，最多三层，点机舱取走最上层。"],["慢压","按住红手柄，观察铝罐起皱、纸箱折叠、金属卡住和水泥崩开。"],["重压","往下拖手柄，或点压力表快速压到底。"]],"space":"持续加压","back":"叼走顶层","enter":"一压到底","delete":"清空机舱"},{"id":"bubble","name":"捏气泡","title":"在吗？在吗？","number":"03","intro":"未读消息浮了一桌。慢慢捏，一口气扫完，或者留一颗发呆。","hint":"点破一颗，划过一排。按住鼓大再松手，试试连爆。","moves":[["捏一下","轻点只爆一颗。按久一点，让冲击波传到旁边。"],["揉大","从气泡边缘慢拖到另一颗上合并，快划则一路戳破。"],["安静一会","清空后不会自动再来。点小铃铛才会重新出现。"]],"space":"蓄力连爆","back":"咬破一颗","enter":"弹第一颗","delete":"全部静音"},{"id":"paper","name":"碎稿","title":"还是第一版好","number":"04","intro":"17:58，刚交上第十二稿，批注就到了。","hint":"点按盖章，向左撕，向右喂。来回搓成团，下拖进碎纸机。","moves":[["盖章","点按五次或按住蓄力，一击盖穿。"],["撕或喂","左拉扯破，右甩喂鳄。来回揉搓再松手。"],["粉碎","下拉送进机器，压住橙色手柄加速。方向键也可以操作。"]],"space":"蓄力盖章","back":"一口吞","enter":"作废章","delete":"粉碎"}];
const $=id=>document.getElementById(id),stage=$('stage'),ctx=stage.getContext('2d');
let c=ctx;
const {sin,cos,PI,abs,min,max,hypot,floor}=Math,TAU=PI*2;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u;
const smooth=t=>t*t*(3-2*t);
const rand=(a,b)=>lerp(a,b,Math.random());
function sequence(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function at(x,y,r,fn,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy);fn();c.restore()}
function group(fn){c.save();fn();c.restore()}
function shape(p,f,s,w=1){
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke(p)}
  return p;
}
function path(p,...a){return shape(new Path2D(p),...a)}
function line(p,s,w){return path(p,null,s,w)}
function rect(x,y,w,h,f,r=0,s,l){const p=new Path2D();p.roundRect(x,y,w,h,r);return shape(p,f,s,l)}
function oval(x,y,w,h,f,s,l){const p=new Path2D();p.ellipse(x,y,w,h,0,0,TAU);return shape(p,f,s,l)}
function cut(p,fn){group(()=>{c.clip(p);fn()})}
function grad(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
function v(y,h,...a){return grad(c.createLinearGradient(0,y,0,y+h),a)}
function u(x,w,...a){return grad(c.createLinearGradient(x,0,x+w,0),a)}
function glow(x,y,r,...a){return grad(c.createRadialGradient(x,y,0,x,y,r),a)}
function shadow(x,y,blur,fn,color='#080e0dc9'){
  group(()=>{const scale=hypot(c.getTransform().a,c.getTransform().b);
    c.shadowBlur=blur*scale;c.shadowOffsetX=x*scale;c.shadowOffsetY=y*scale;c.shadowColor=color;fn()})
}
const sans='"PingFang SC","Microsoft YaHei",system-ui,sans-serif',mono='Menlo,Consolas,monospace',song='"Songti SC","STSong","SimSun",serif';
function label(t,x,y,sz,fill,weight=600,align='left',font=sans){
  c.font=weight+' '+sz+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;c.fillText(t,x,y);
}
function baked(w,h,fn,z=1.5){
  const el=document.createElement('canvas');el.width=Math.ceil(w*z);el.height=Math.ceil(h*z);
  const prev=c;c=el.getContext('2d');c.scale(z,z);fn();c=prev;return el;
}
const grain=baked(224,224,()=>{
  const data=c.createImageData(224,224),r=sequence(57);
  for(let i=0;i<data.data.length;i+=4){
    const tone=r()>.54?28:247;
    data.data.set([tone,tone,tone,floor(100*r())],i);
  }
  c.putImageData(data,0,0);
},1);
function texture(x,y,w,h,opacity=.16){group(()=>{
  c.globalAlpha*=opacity;c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(x,y,w,h)
})}
function screw(x,y,r){
  at(x,y,r,()=>{
    oval(0,1,6.7,6.7,'#a1a69b');
    oval(0,0,6.8,6.8,'#161817');
    oval(0,0,5.5,5.5,u(-5,10,'#606354','#ebdec7','#555a57'));
    rect(-4,-1,8,2,'#252825',1);
  })
}
function striped(x,y,w,h,color){
  cut(rect(x,y,w,h,'#191c1b',1),()=>{
    for(let i=x-h;i<x+w;i+=h*1.44)path('M'+i+' '+(y+h)+'l'+h+' -'+h+'h'+(h*.72)+'l-'+h+' '+h+'Z',color)
  })
}

;
const foley = (() => {
  const MAX_VOICES = 10;
  let ctx = null, masterIn = null, noiseBuf = null, enabled = false, motorRig = null;
  const voices = [];

  const clamp = (v, lo, hi, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
  };
  const jit = (base, pct = 0.12) => base * (1 + (Math.random() - 0.5) * pct);
  const disc = (nodes) => nodes.forEach((n) => { try { n.disconnect(); } catch (_) {} });

  function ensureContext() {
    if (ctx && ctx.state !== 'closed') return true;
    const AC = typeof AudioContext !== 'undefined'
      ? AudioContext
      : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
    if (!AC) return false;
    try {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.65;
      comp.connect(master); master.connect(ctx.destination);
      masterIn = comp;
      const len = Math.floor(ctx.sampleRate * 1.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (_) {
      ctx = masterIn = noiseBuf = null;
      return false;
    }
  }

  function cutVoice(v) { v.srcs.forEach((s) => { try { s.stop(0); } catch (_) {} }); disc(v.nodes); }
  function stopMotorNow() {
    if (!motorRig) return;
    const m = motorRig; motorRig = null;
    try { m.osc.stop(0); } catch (_) {}
    try { m.noise.stop(0); } catch (_) {}
    disc(m.nodes);
  }
  function stop() { while (voices.length) cutVoice(voices.pop()); stopMotorNow(); }

  function enable(on) {
    if (!on) {
      enabled = false;
      stop();
      return false;
    }
    if (!ensureContext()) return (enabled = false);
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => { enabled = false; stop(); });
      }
      enabled = true;
    } catch (_) {
      enabled = false;
      stop();
    }
    return enabled;
  }

  function addNoise(v, t, dur, type, freq, q, gain, endFreq) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(jit(freq), t);
    if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    flt.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.005, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(flt); flt.connect(g); g.connect(masterIn);
    src.start(t, Math.random() * 0.6, dur + 0.01);
    v.srcs.push(src);
    v.nodes.push(src, flt, g);
    return src;
  }

  function addThud(v, t, dur, type, f0, f1, gain) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(jit(f0, 0.08), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(g); g.connect(masterIn);
    osc.start(t);
    osc.stop(t + dur + 0.01);
    v.srcs.push(osc);
    v.nodes.push(osc, g);
  }

  // [delay, dur, kind('n'|'t'), filter/oscType, f0, qOrF1, gain, endFreq]
  const HITS = {
    iron: [[0,.08,'n','bandpass',1080,1.2,.37],[0,.35,'t','triangle',183,89,.28],[.012,.42,'t','sine',414,376,.14],[.015,.51,'t','sine',877,827,.07]],
    bend: [[0,.12,'n','bandpass',335,3,.26,2120],[0,.19,'t','sine',122,276,.085]],
    pop: [[0,.084,'t','sine',452,1250,.28],[.005,.027,'n','highpass',2740,1,.14],[0,.057,'t','triangle',161,80,.14]],
    deep: [[0,.11,'t','sine',153,452,.34],[.015,.10,'n','bandpass',417,2,.27],[0,.16,'t','sine',113,52,.32]],
    crack: [[0,.165,'n','lowpass',1650,1,.45,220],[.026,.17,'t','triangle',96,36,.33],[.051,.09,'n','bandpass',971,.6,.3],[.092,.24,'n','bandpass',615,2,.35]],
    can: [[0,.099,'n','bandpass',2240,3,.41,319],[.027,.08,'n','bandpass',1743,1,.36],[.041,.12,'t','triangle',251,113,.16]],
    rewind: [[0,.32,'n','bandpass',380,1,.32,4410],[.05,.19,'t','sine',136,820,.115]],
    stamp:   [[0, 0.022, 'n', 'bandpass', 2200, 1.8, 0.32], [0, 0.075, 't', 'sine', 145, 46, 0.48], [0.003, 0.085, 'n', 'lowpass', 260, 0.8, 0.28]],
    tear:    [[0, 0.025, 'n', 'bandpass', 3200, 2.5, 0.24], [0.012, 0.13, 'n', 'bandpass', 1400, 1.6, 0.3, 2700]],
    crumple: [[0, 0.032, 'n', 'highpass', 2300, 1.0, 0.25], [0.028, 0.045, 'n', 'bandpass', 1700, 3.0, 0.22], [0.062, 0.07, 'n', 'bandpass', 1100, 2.2, 0.2, 2100]],
    bite:    [[0, 0.02, 'n', 'bandpass', 2300, 2.8, 0.3], [0, 0.055, 't', 'triangle', 220, 62, 0.42], [0.004, 0.06, 'n', 'lowpass', 460, 0.9, 0.24]],
    snap:    [[0, 0.014, 'n', 'highpass', 2500, 1.2, 0.34], [0, 0.03, 't', 'triangle', 190, 68, 0.26], [0.002, 0.045, 'n', 'bandpass', 1150, 2.0, 0.22]],
    lever:   [[0, 0.016, 'n', 'bandpass', 2900, 3.5, 0.24], [0, 0.065, 't', 'triangle', 165, 52, 0.38], [0.006, 0.07, 'n', 'bandpass', 720, 2.4, 0.22]],
    drop:    [[0, 0.022, 'n', 'bandpass', 920, 1.4, 0.24], [0, 0.09, 't', 'sine', 112, 40, 0.45], [0.004, 0.095, 'n', 'lowpass', 330, 0.8, 0.25]],
  };

  function hit(kind, power = 1) {
    const layers = HITS[kind];
    if (!layers || !enabled || !ctx || ctx.state === 'closed') return;
    const p = clamp(power, 0, 1, 1);
    if (p <= 0) return;
    while (voices.length >= MAX_VOICES) cutVoice(voices.shift());

    const t = ctx.currentTime;
    const v = { srcs: [], nodes: [] };
    let tail = null;
    for (let i = 0; i < layers.length; i++) {
      const [del, dur, mode, type, f0, qf1, g, endF] = layers[i];
      if (mode === 'n') tail = addNoise(v, t + del, dur, type, f0, qf1, g * p, endF);
      else addThud(v, t + del, dur, type, f0, qf1, g * p);
    }
    voices.push(v);
    if (tail) {
      tail.onended = () => {
        const idx = voices.indexOf(v);
        if (idx !== -1) voices.splice(idx, 1);
        disc(v.nodes);
      };
    }
  }

  function motor(power) {
    if (!enabled || !ctx || ctx.state === 'closed') return;
    const p = clamp(power, 0, 1, 0);
    const t = ctx.currentTime;

    if (p <= 0.002) {
      if (!motorRig || motorRig.stopping) return;
      const m = motorRig;
      m.stopping = true;
      m.gain.gain.cancelScheduledValues(t);
      m.gain.gain.setTargetAtTime(0.0001, t, 0.018);
      try { m.osc.stop(t + 0.07); } catch (_) {}
      try { m.noise.stop(t + 0.07); } catch (_) {}
      m.noise.onended = () => { if (motorRig === m) motorRig = null; disc(m.nodes); };
      return;
    }

    if (motorRig && motorRig.stopping) stopMotorNow();
    if (!motorRig) {
      const osc = ctx.createOscillator(), low = ctx.createBiquadFilter(), oscG = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(52, t);
      low.type = 'lowpass'; low.frequency.setValueAtTime(220, t);
      oscG.gain.value = 0.28;

      const noise = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), noiseG = ctx.createGain();
      noise.buffer = noiseBuf; noise.loop = true;
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(600, t); bp.Q.value = 1.4;
      noiseG.gain.value = 0.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      osc.connect(low); low.connect(oscG); oscG.connect(gain);
      noise.connect(bp); bp.connect(noiseG); noiseG.connect(gain);
      gain.connect(masterIn);
      osc.start(t); noise.start(t);
      motorRig = { osc, low, noise, bp, gain, stopping: false, nodes: [osc, low, oscG, noise, bp, noiseG, gain] };
    }

    const set = (param, val, tc = 0.04) => {
      param.cancelScheduledValues(t);
      param.setTargetAtTime(val, t, tc);
    };
    set(motorRig.osc.frequency, 52 + p * 34);
    set(motorRig.low.frequency, 210 + p * 280);
    set(motorRig.bp.frequency, 560 + p * 780);
    set(motorRig.gain.gain, 0.03 + p * 0.16, 0.035);
  }

  return { enable, hit, motor, stop };
})();

;
const pw=332,ph=398,px=492,py=335,angle=-.047,slot=592,mouthX=752,mouthY=397;
const pages=new Map();
function sheet(first){
  if(pages.has(first))return pages.get(first);
  const paper=baked(460,414,()=>{
    c.translate(170,207);
    const graphite='#242e29',rust='#b84c27';
    rect(-166,-199,332,398,v(-199,398,'#fff8e2','#f4f1e5','#e8e6d9'),2,'#fffdf0',1);
    rect(-146,-177,13,13,graphite);
    line('M-143 -167l6 -7M-138 -167l3 -3','#f9f4dc',1.8);
    label('PLAN   /   项目组',-124,-170,11,graphite,650,'left',mono);
    label(first?'原 稿':'最 终 稿',142,-170,12,rust,700,'right');
    rect(-146,-154,290,1.7,graphite);
    label('项目方案',-146,-114,37,graphite,900,'left',song);
    label(first?'V.01':'V.12',144,-118,36,rust,800,'right',mono);
    rect(-146,-84,290,1,graphite);
    label(first?'原始版本  /  09:01':'修订记录  /  17:56',-145,-64,12,'#535b50',550,'left',mono);
    const r=sequence(88);
    for(let i=0;i<4;i++)rect(-145,-42+i*11,i===3?119:188+r()*63,4,'#838479',.7);
    rect(-145,14,146,96,'#cdcfc35c');
    for(let i=0;i<5;i++)rect(-136,23+18*i,126,1,'#7d8a7977');
    for(let i=0;i<8;i++){
      const h=14+5*i+23*r();
      rect(-135+i*16,100-h,10,h,i===7?rust:'#657a70')
    }
    for(let i=0;i<9;i++)rect(16,20+i*10,58+r()*64,3.6,'#8a8c82');
    rect(-145,128,290,.8,'#64645e');
    label(first?'初始版.pdf':'最终版_真的最终版.pdf',-144,147,12,'#444e47',600);
    label(first?'01 / 12':'12 / 12',144,147,12,'#454b44',650,'right',mono);
    rect(-145,170,84,6,graphite);
    for(let i=0;i<23;i++)rect(72+i*3,166,1+r()*1.5,12,graphite);
    // Fine crease and a folded corner.
    path('M-166 170L-133 199H-166Z','#b6ac93');
    path('M-166 170L-132 199L-134 168Z','#dedbc7','#e8dbc2');
    rect(-166,-199,332,398,u(-166,332,'#c1aa6110','#fff0','#aba99c18'));
    texture(-166,-199,332,398,.155);
    at(-91,-201,0,()=>{
      shadow(3,4,4,()=>rect(-29,-3,58,24,'#212628',4));
      rect(-29,-4,58,19,v(-4,19,'#5f615b','#212726','#444440','#171b1c'),3);
      line('M-25 -3H24','#c6c3ae',1);
      for(let i of [-1,1])line('M'+i*22+' -2q0 9 '+(-i*12)+' 24q'+(-i*12)+' 21 '+(-i*19)+' -2','#b4b6b0',2);
    });
    at(153,-2,.161,()=>{
      shadow(5,12,8,()=>path('M-96 -78H96V63L72 81H-96Z','#988355'),'#382c1680');
      path('M-96 -78H96V63L72 81H-96Z',v(-78,160,...(first?['#99c4b7','#c2ddba','#bad0a4']:['#f3b53f','#ffdc69','#fcd466','#efbc42'])));
      path('M72 81L75 60 96 63Z',first?'#e4f0d0':'#ffe68e');
      at(0,-78,-.05,()=>{rect(-46,-10,92,24,'#e2d0a294',1);texture(-45,-9,90,23,.3)});
      texture(-96,-78,188,146,.12);
      label(first?'昨天说':'还是',-73,-27,30,'#302719',800,'left',song);
      label(first?'删掉它。':'第一版好。',-74,14,32,'#302719',900,'left',song);
      line('M-75 43Q-20 32 61 40L-18 43','#b54220',2.8);
      line('M-24 50L49 46','#b54220',1.8);
    });
  },2);
  pages.set(first,paper);return paper;
}
const seal=baked(138,78,()=>{
  rect(4,5,130,67,null,5,'#bd2e19',5);
  rect(9,10,120,57,null,2,'#bd2e19',1.5);
  label('作 废',69,39,41,'#b62a17',900,'center',song);
  const r=sequence(553);
  for(let i=0;i<1000;i++)c.clearRect(r()*135,r()*78,r()*2,r()*1.8);
},2);
function documentFace(){
  c.drawImage(sheet(first),-170,-207,460,414);
  group(()=>{
    c.globalCompositeOperation='multiply';
    for(const m of marks)at(m.x,m.y,m.rot,()=>c.drawImage(seal,-69,-39,138,78),m.scale);
  });
}
function ball(x,y,r,rot){
  at(x,y,rot,()=>{
    const rng=sequence(951);
    let ring=[];
    for(let k=0;k<15;k++){
      const a=TAU*k/15,d=1-rng()*.21;ring.push([cos(a)*d,sin(a)*d]);
    }
    for(let j=0;j<3;j++){
      const next=ring.map(([x,y])=>[x*.55+rng()*.13-.08,y*.55+rng()*.15-.08]);
      function tri(a,b,d){
        const f=rng();
        path('M'+a+'L'+b+'L'+d+'Z',f>.88?'#e6b84d':v(a[1],1,'#fff5d7',f>.4?'#dadbc9':'#978f7b'),'#acaa98',.019)
      }
      ring.forEach((p,i)=>{
        let n=(i+1)%15;
        tri(p,ring[n],next[i]);tri(next[i],ring[n],next[n]);
        if(j===2)tri(next[i],next[n],[0,0])
      });
      ring=next;
    }
    line('M-.58 -.42l.38 .13m-.41 -.02l.19 .09M.2 .49l.33 -.16','#626259',.055);
  },r)
}
const machine=baked(674,200,()=>{
  c.translate(28,10);
  const body=v(0,145,'#333b37','#6f796e','#464f49','#2d3532','#131b1c');
  shadow(5,14,16,()=>rect(0,1,612,145,'#111b17',22));
  rect(0,0,612,145,body,21,'#151e1f',3);
  rect(0,70,612,67,v(70,68,'#404841','#343d39','#202827'),17,'#121917',2);
  rect(1,1,610,85,v(0,85,'#c6c4a9','#737c71','#626e64','#808577','#a7a895','#3c4846'),19,'#2a322d',2);
  rect(11,8,489,59,v(8,59,'#424842','#1e2724','#b5b296'),10,'#4b544e',1.5);
  rect(16,12,479,47,'#101718',9,'#111917',3);
  rect(25,15,459,13,v(15,13,'#1a1f1c','#535951'),4);
  striped(72,69,366,9,'#f4ad4e');
  rect(146,94,281,30,v(94,30,'#101412','#282d28'),5,'#717365');
  label('K M R    /    S H R E D D E R',286,109,11,'#d6d4b9',700,'center',mono);
  for(let i=0;i<10;i++){
    rect(31+i*10,96,5,25,'#141916',2,'#555b4f');
    rect(438+i*6,97,3,24,'#1a211f',2);
  }
  rect(509,10,93,119,v(8,122,'#474b41','#232b26','#535751'),13,'#adb09d',1);
  rect(538,19,36,101,'#131817',13,'#6a6b59',2);
  rect(546,21,19,96,u(546,19,'#232724','#858677','#515550','#111714'),9);
  for(let i=0;i<6;i++)rect(582,42+i*11,i%2===0?7:4,2,'#a39e7c');
  path('M518 83h11l-5 8Z M518 92h11l-5 8Z','#edb761');
  for(let [x,y] of [[18,74],[490,74],[13,112],[599,12],[597,126],[516,123]])screw(x,y,x+y);
  texture(9,7,594,125,.195);
},2);
function shredder(){
  const speed=action?.type==='grind'?1:0,hot=power*.75+speed*.25;
  at(252+hot*sin(time*130)*1.5,556,0,()=>{
    c.drawImage(machine,-28,-10,674,200);
    cut(rect(22,20,466,34,'#080e10',5),()=>{
      for(let i=0;i<38;i++){
        const x=23+i*12.5;
        rect(x,18,9.5,39,v(18,39,'#101818','#858679','#151916','#6c6e5e','#0d0f0e'));
        for(let j=-1;j<=1;j++){
          const y=22+((i*3+rotor)%17)+j*17;
          rect(x,y,10,6,v(y,6,'#c4bea3','#696a5e','#332e28'));
        }
      }
      rect(22,19,466,36,v(19,36,'#070705c9','#16191248','#0a0f0db0'));
    });
    if(speed||aim()==='grind')rect(20,20,471,32,'#ff7f1a35',6,'#ed8b39',2);
    const on=speed||aim()==='grind',cx=48;
    oval(cx,73,8,8,'#212824','#222823');
    oval(cx,73,5,5,on?'#ffbc48':'#94e4af');
    oval(cx,73,21,21,glow(cx,73,21,on?'#ffa01eaa':'#9cffac5a','#fff0'));
    at(555,35+power*64,0,()=>{
      shadow(2,6,4,()=>rect(-39,-18,78,37,'#692309',7));
      rect(-39,-20,78,35,v(-20,35,'#ffc383','#ff8938','#e5571c','#ae3513'),7,'#58270e',2);
      for(let i=-4;i<=4;i++)rect(i*7-1,-12,3,19,u(i*7-1,3,'#a03808','#ffaf62'),1);
      line('M-30 -16H31','#ffdc96',2);
    })
  });
}

;
// All stationary props and the raking light are painted once, in desk coordinates.
function clock(value='1758'){
  shadow(6,10,11,()=>rect(-87,-32,174,70,'#121719',10));
  rect(-87,-33,174,66,v(-33,66,'#606865','#282e2e','#14191a'),10,'#151818',2);
  rect(-81,-27,162,54,'#090d0e',6,'#7b7970');
  for(const [i,t] of [...value].entries()){
    const x=-56+i*35+(i>1?7:0);
    rect(x-16,-23,32,46,v(-23,46,'#34352f','#1c211e','#2b2d29'),3);
    label(t,x,2,37,'#ffdea2',700,'center',mono);
    rect(x-16,0,32,1.8,'#03080aa8');
  }
  for(let i of [-6,6])oval(0,i,2.1,2,'#ffb35f');
  line('M-75 -32H74','#dfd4b1a1',1.5);
  texture(-79,-25,155,49,.12);
}
function keyboard(){
  shadow(16,19,23,()=>rect(-390,-136,552,282,'#101719',13));
  rect(-390,-141,552,273,v(-141,273,'#77786f','#272f30','#363f42'),12,'#121a1c',3);
  rect(-380,-129,530,250,'#141c1e',7);
  const rows=[['8','9','0','–','=','⌫'],['I','O','P','[',']','\\'],['K','L',';',"'","return"],['M',',','.','/','shift'],['','⌘','⌥','◀','▼','▶']];
  rows.forEach((row,j)=>{
    let x=147;
    [...row].reverse().forEach((key,i)=>{
      const wide=i?49:[83,63,99,122,49][j];x-=wide;
      const y=-125+j*49,alt=wide>56||j===4,orange=!j&&!i;
      rect(x+1,y+1,wide-2,47,orange?'#753215':alt?'#1f2a2c':'#827e6f',6,'#080f11',1.5);
      rect(x+2,y+1,wide-6,40,orange?'#f88d46':alt?'#667071':'#f4ead7',6);
      rect(x+4,y+3,wide-10,35,v(y,39,...(orange?['#ce5d25','#ec7840']:alt?['#354144','#465053']:['#c9c3af','#e6dec9'])),5);
      label(key,x+wide*.5-1,y+20,wide>60?14:16,alt?'#fff4d7':'#272d2f',600,'center',mono);
    })
  });
}
function pencil(){
  shadow(4,5,4,()=>rect(-8,-117,16,237,'#715337',3));
  rect(-8,-116,16,229,u(-8,16,'#192220','#646c61','#22282a','#101615'),3);
  for(let y of [-100,-96,34,41,101])rect(-8,y,16,3,u(-8,16,'#97693d','#ffdc88','#805333'));
  path('M-8 110H8L2 132H-2Z',u(-8,16,'#946737','#ffe39d','#57391e'));
  rect(-1,130,2,5,'#191616');
  rect(-5,-109,4,60,u(-5,4,'#986d35','#f6d996','#946731'),2);
}
function mug(){
  shadow(13,18,23,()=>oval(0,0,85,85,'#1f231f'));
  oval(0,0,84,84,v(-84,168,'#906646','#543c28'),'#372618',2);
  oval(0,0,79,79,'#422e22','#b9875f');
  line('M50 -22C125 -41 130 42 55 35','#aaa38e',26);
  line('M51 -26C126 -43 123 34 57 30','#ede1c8',18);
  oval(1,5,73,73,'#b8b6a5');
  oval(0,0,74,74,v(-74,148,'#fffceb','#ccbea0','#eee0c3'),'#e3d6c1',1);
  oval(0,0,67,67,u(-67,134,'#8f8067','#ffefd0'));
  cut(oval(0,0,65,65,'#8b5a35'),()=>{
    oval(0,5,65,62,glow(-20,8,90,'#110c09','#291810','#703a1b'));
    line('M-62 -3Q-54 -53 -9 -57','#cf976255',3);
    const r=sequence(18);for(let i=0;i<240;i++){
      const a=r()**2*TAU+.2,d=60-r()*r()*14,b=r()**3*2.3+.25;
      oval(cos(a)*d,5+sin(a)*d,b,b,'#794325','#daa36888',.6)
    }
    path('M-44 -60H-4L58 10V28Z M-44 -49L42 35 19 54 -60 -30Z','#e4d6ad1b');
  })
}
function clip(x,y,a){
  at(x,y,a,()=>{
    for(const [dy,col,w] of [[2,'#090e11aa',4],[0,'#818784',3],[-1,'#f2deac',1.1]])
      at(0,dy,0,()=>line('M-5 12V-12Q-5 -20 1 -20Q7 -20 7 -12V15Q7 25 0 25Q-9 25 -9 16V-15Q-8 -26 1 -26Q11 -26 11 -15V11',col,w));
  })
}
function offDuty(){
  const age=time-enter,s=smooth(clamp(age/.64)),slam=clamp((age-.38)/.22);
  group(()=>{
    if(bg!=='full')return;
    c.globalAlpha=s;
    at(225,122,-.074,()=>clock('1800'));
    c.globalCompositeOperation='screen';
    rect(-145,-110,1485,980,glow(116,167,992,'#ffac3845','#f677282e','#e65c1400'));
    at(-235,-670,-.58,()=>{
      for(let n=-3;n<6;n++){
        const x=n*157-30*s;
        rect(x,0,86,2200,u(x,86,'#fc9f2d00','#ffaf391d','#ffc14520','#fa970000'))
      }
    });
    for(let n=1;n<38;n++){
      const x=500+446*sin(n*9.03+time*.04),y=662-((time*11+n*32)%634);
      oval(x,y,1.25,1.25,'#ffe4a170');
    }
  });
  at(px-6,py,-.12,()=>{
    const n=1-s;
    at(n*194,-n*94,n*.25,()=>{
      shadow(3,8,10,()=>rect(-144,-91,288,182,'#ede4cd',4));
      rect(-144,-91,288,182,v(-91,182,'#fff5d7','#f1e4c1'),4);
      rect(-144,-91,288,9,'#367765',2);
      label('考 勤 记 录',-122,-59,16,ink,750);
      label('OFF  DUTY',121,-58,12,'#3f685e',650,'right',mono);
      rect(-122,-39,244,1,ink);
      label('18:00',-124,-4,44,'#384e49',700,'left',mono);
      label('本次修改意见   /   无',-120,56,15,ink,550);
      texture(-142,-90,284,178,.16);
      if(slam>0)at(61,16,-.3,()=>{
        c.globalAlpha=clamp(slam*2);
        rect(-68,-42,136,84,null,7,'#ad361b',5);
        rect(-62,-36,124,72,null,5,'#ad361b',1.7);
        label('下班',0,0,51,'#b53215',900,'center',song);
        texture(-63,-38,127,75,.37)
      },1+(1-slam)**3*1.25);
    });
  });
}

// Each set has its own lighting, tools and work surface. Cache the static painting.
let backdrop=null;
function sceneDesk(){
  const r=sequence(144);
  const cold=which==='bubble',weld=which==='press',wood=which==='pot';
  const tones=wood?['#ae8154','#6c4d35','#382a23','#241d1c']:cold?['#395473','#203551','#122635','#081722']:weld?['#666d69','#3b4b48','#192e32','#0e2021']:['#778361','#3d5648','#203734','#152427'];
  rect(-260,-175,1720,1140,glow(460,240,951,...tones));
  if(wood){
    for(let i=0;i<1560;i++){
      const y=r()*1150-176,x=r()*1740-260;
      at(x,y,r()*.015,()=>rect(0,0,r()*421,1+r()*2,r()<.6?'#f8cf9011':'#170e0719'))
    }
    for(let y=-63;y<960;y+=159){
      rect(-260,y,1740,3,'#20110a99');rect(-260,y+3,1740,1,'#ffdc9280')
    }
  }else{
    for(let i=-200;i<1510;i+=31)rect(i,-180,1,1180,'#e0eac414');
    for(let i=-150;i<970;i+=31)rect(-260,i,1740,1,'#e0eac414');
  }
  for(let i=0;i<340;i++)at(1620*r()-220,1060*r()-120,r()*6,()=>rect(0,0,r()**3*224,.8,r()>.55?'#fffacc21':'#070e1245'));
  at(-72,367,-.24,keyboard,.94);
  if(!weld)at(1117,169,.34,mug,.98);
  at(128,510,.19,pencil,.89);
  clip(951,131,-.53);clip(998,119,.43);clip(1165,488,-.53);
  if(which==='paper'){
    at(225,122,-.074,()=>clock());
    at(490,340,-.127,()=>{
      const outline='M-211 -191Q-211 -202 -200 -202H-181L-172 -222H-84L-65 -202H179V215H-211Z';
      shadow(6,10,14,()=>path(outline,'#6f4623'));
      path(outline,v(-216,430,'#c49458','#e4bb7b','#b98b59'),'#ad8050',2);
      for(let i=0;i<4;i++)at(-12,3,.018*i,()=>{
        shadow(1,2,4,()=>rect(-174,-197,348,399,'#e2dfc8'));
        rect(172,-166+i*69,23,43,['#b97752','#dfb45e','#75968d','#c98251'][i],2)
      })
    });
  }else{
    at(weld?1006:188,weld?155:166,weld?.07:-.117,()=>{
      shadow(6,12,12,()=>rect(-119,-56,239,114,'#332419',3));
      rect(-119,-56,239,114,v(-56,114,'#fdf0cd','#f1dfb4','#d7c59d'),3);
      rect(-118,-56,237,5,cold?'#658db1':'#bd4f26');
      label('OFFICE   /   0'+(sceneIndex+1),-99,-29,13,'#6c6554',700,'left',mono);
      label(['16:58','09:01','22:37'][sceneIndex],96,-29,13,'#9a381e',650,'right',mono);
      rect(-100,-13,199,1,'#554a37');
      label(profile.title,0,18,which==='pot'?22:26,'#2c2920',900,'center',song);
      rect(-40,-67,80,21,'#bfa9739e',1);
    });
  }
  group(()=>{
    c.globalCompositeOperation='screen';
    rect(-260,-177,1740,1144,glow(187,147,773,cold?'#b9efff40':'#ffe2ad3a','#ffcb7800'));
    at(-50,0,-.59,()=>{for(let x=-420;x<700;x+=137)rect(x,-200,99,1500,u(x,99,'#f5cb8104','#ffdf9e18','#f2c48605'))});
  });
  rect(-260,-180,1740,1144,glow(580,307,874,'#0000','#0000','#03090ab8'));
  texture(-260,-175,1720,1130,.18);
}
function paintGround(){
  if(work){
    if(bg==='clear')return;
    const tone=which==='bubble'?'#46566a':which==='pot'?'#806044':'#506359';
    rect(45,43,1110,614,bg==='frost'?'#273b395e':glow(429,275,790,tone,'#1c2929'),60,'#ffe8c251',3);
    texture(80,70,1040,554,.1);return;
  }
  if(bg!=='full')return;
  backdrop??=baked(1720,1120,()=>at(260,175,0,sceneDesk),1.45);
  rect(-3000,-1500,6800,3900,'#121a19');
  c.drawImage(backdrop,-260,-175,1720,1120);
  for(let i=0;i<3;i++)at(1097+14*i,161,-.1,()=>{
    const sway=sin(time*1.8+i)*12;
    line('M0 0q'+(15+sway)+' -29 '+sway+' -54t0 -38',v(-92,94,'#fff0','#ffedc522','#fff3'),3-i*.6)
  })
}

;
// Separate pivots for the feet, jaw, skull, hat, tail and sleeves.
// (0,0) is the left incisor when closed. The incoming paper is behind the teeth.
const ink='#132926',rim='#fff2b5';
function sleeve(x,y,r){
  at(x,y,r,()=>{
    path('M-22 4Q-28 -32 -4 -34Q25 -37 23 10L9 13Z',v(-34,48,'#fbebbf','#b5b9a5','#707e78'),ink,3);
    rect(-25,-17,52,19,v(-17,19,'#f6edd4','#a8a99a'),6,ink,2.5);
    line('M-18 -12H12','#fffbe6',2);
    path('M-19 4Q-22 29 -5 26Q1 31 9 26Q22 26 18 3Z',v(2,23,'#2b7561','#45a983','#186153'),ink,3);
    line('M-6 25l-1 -9M8 25v-9',ink,2.2);
    for(let i=-1;i<=1;i++)oval(i*12,22,3.5,3.8,'#e8e0c4',ink,1);
  });
}
function visor(){
  const fabric=v(-54,12,'#74708a','#524f6a','#36374e','#242437');
  path('M-67 1Q-61 -59 -2 -56Q59 -52 67 8L60 17L-67 8Z',fabric,ink,4);
  line('M-66 -3Q-57 -56 -3 -54Q31 -52 43 -32','#bcad9b',2.8);
  line('M-1 -55Q-30 -46 -27 -5M2 -54Q36 -35 30 1','#272636',2.5);
  oval(-2,-56,9,4,'#6c6170',ink,2);
  for(let x of [39,50,60])oval(x,-14,2,2,ink,'#a5a09c');
  // Low brim and an embroidered Backspace symbol.
  path('M-67 -5Q-145 -3 -122 10Q-89 23 -27 12L63 13L63 4Q-6 -6 -67 -5Z','#272539',ink,3.4);
  path('M-66 -9Q-141 -6 -123 6Q-94 12 -28 6L61 10V1Z',fabric,ink,2);
  line('M-121 4q18 6 87 0','#bbb4a2',1.6);
  at(-5,-27,-.05,()=>line('M-18 0 -9 -10H14V10H-9Z M-4 -5 6 5 M-4 5 6 -5','#f8dba3',3.4));
}
function eyeball(x,y,side,b){
  at(x,y,-b.anger*side*.32-.03,()=>{
    if(b.raging){
      path('M-23 -14L23 -7Q19 26 -6 23Q-21 21 -23 -14Z','#ffe99a',ink,3);
      oval(-5,5,10,13,'#a52b13');oval(-6,6,4,10,'#361611');oval(-10,1,3,3,'#fff');
      line('M-25 -15H24','#331d12',7);return;
    }
    if(b.blink||b.smile>.61){
      line('M-19 6Q-7 '+(b.blink?10:-16)+' 19 5',ink,5);return;
    }
    const lid=lerp(-4,-20,b.open);
    const shape='M-22 '+lid+' Q-28 24 -2 23Q22 24 22 '+lid+'Z';
    cut(path(shape,v(-12,31,'#fff7cb','#f0d89b'),ink,3.6),()=>{
      const px=-8+b.dx*8,py=4+b.dy*5;
      oval(px,py,10.6,16,ink);
      oval(px-3,py-4,3.7,3.7,'#fffcd9');
      rect(-26,lid,60,5,'#45281b40')
    });
    line('M-23 '+(lid-1)+'q22 -2 47 0',ink,5);
    line('M-17 23q10 9 26 2','#164c42',2.6);
    line('M-13 30q8 4 14 1','#28614c',1.6);
    line('M-20 '+(lid-6)+'q14 -3 28 -1','#94deb0',2);
  });
}
function croc(x,y,scale,b,between){
  const {t,jaw,press,spring,fury,tail,arm}=b;
  const breath=sin(t*2.9)*.016;
  at(x,y,0,()=>{
    if(!folded)at(163,90,0,()=>oval(0,0,239,239,glow(0,0,239,'#030a08e0','#071510ac','#0f151200')),1,.25);
    at(168,93,0,()=>{
      const ty=-16+sin(t*3)*8-tail*39-fury*27;
      if(b.sweep>0){
        // Swing the same tail around its hip. Extend and fold back along the arc.
        const q=1-b.sweep,k=sin(q*PI);
        const tipX=132-(quiet?283:821)*k,tipY=-44-198*sin(q*PI*1.2);
        at(67,-50,0,()=>{
          const d='M-25 -5Q109 148 '+tipX+' '+tipY+'Q107 260 12 46Z';
          path(d,v(-146,240,'#84cda8','#2d9475','#115947'),ink,4);
          line('M-8 1Q103 147 '+tipX+' '+tipY,'#84c5a0',3)
        })
      }else at(67,-50,.05*sin(t*2.1)-.18*fury,()=>{
        const z=1+tail*.72;
        at(0,0,0,()=>{
          path('M-16 -4Q80 53 129 '+ty+'Q128 63 15 51Z',v(-16,69,'#77d69f','#20816b','#103b38'),ink,3.5);
          line('M53 18Q101 20 125 '+(ty+5),'#6bc49b',3);
          for(let i=0;i<3;i++)at(55+i*21,11-i*i*(4+tail*2),-.12-i*.18,()=>path('M-10 1L-5 -15L8 1','#285e52',ink,2));
        },z,1);
      });
      at(0,0,-.025*spring,()=>{
        path('M-98 -90L82 -101Q133 -67 102 -9Q78 10 -48 3Z',v(-75,76,'#165847','#368876','#124e41'),ink,4);
        path('M-100 -96L12 -97L73 -51 56 -8Q-18 8 -88 -4Z',v(-94,91,'#686855','#e9dfbf','#9aa598'),ink,3);
        line('M-65 -6l-6 -19M15 -9l20 -34','#767569',2.5);
        at(-36,-51,sin(t*3)*.065+.33*spring+.35*fury+(b.raging?sin(t*25)*.71:0),()=>{
          path('M-6 3L-11 44 0 57 12 44 7 3Z',u(-11,24,'#712f26','#ca613c','#8c3d2f'),ink,3);
          line('M-8 30L9 21M-8 40L10 31','#efb062',3);
          path('M-13 -4H12L7 10H-6Z','#ce6945',ink,3);
        });
        oval(49,-2,31,10,'#164338',ink,3);
      },1+press*.35,1-press*.66);
      const h=-93+press*62-spring*27+(breath*95)+b.dy*4;
      sleeve(-108-arm*50,-18-arm*65+press*8,.35+arm*1.7);
      at(-168+press*-18-b.lunge*52,h,b.tilt+.012*sin(t*3),()=>{
        const gape=jaw*61;
        path('M25 0L104 -23 139 15 90 34 35 18Z',v(-10,66,'#291a1f','#762728'),ink,3);
        if(jaw>.12){
          path('M1 4Q50 '+(-gape)+' 108 -19L132 5L41 '+gape+'Q38 9 1 4Z','#451e24');
          oval(66,20+13*jaw,27,9,'#af5546',ink,2);
        }
        // Lower jaw opens around the hinge at the cheek.
        at(123,11,-.48*jaw,()=>{
          at(-123,-11,0,()=>{
            path('M2 1Q-4 20 45 39Q114 67 165 31L190 6Z',v(5,48,'#d5ce91','#ffecb5','#86ac71'),ink,4);
            path('M9 2Q57 -2 103 9Q69 27 9 4Z','#bf5a4e',ink,2);
            for(let i=0;i<4;i++)at(24+26*i,11+i*2,.1,()=>path('M-10 0L-1 -19Q0 -21 9 1Z','#f9eac8',ink,2.5));
            line('M25 21Q62 45 106 41','#fff0af',3);
          });
        });
        between?.();
        // The cap moves a beat after the skull.
        at(146,13,.39*jaw,()=>{
          at(-146,-13,0,()=>{
            for(let i=0;i<5;i++)at(12+i*26,1+i*1.3,.09,()=>path('M-10 -6L0 17Q2 18 10 -6Z','#fff0d0',ink,2.5));
            const head='M-4 -9Q-3 -26 16 -36L54 -52L78 -100Q86 -119 113 -119H238Q274 -119 275 -88V9Q275 43 241 44L144 45Q130 43 131 6Q88 12 10 3Q-4 1 -4 -9Z';
            cut(path(head,v(-120,170,'#6db894','#3ca87d','#218069','#145749')),()=>{
              path('M213 -133H290V60H178Z',u(178,95,'#cc6651','#f19978','#ca5f51'),ink,3);
              path('M-10 -3Q50 3 142 -6L165 14H285V67H-10Z','#091d2645');
              path('M37 -62L126 -136H294L268 -93H76Z','#c0f6b242');
              line('M221 -64l27 35M252 -63l-33 34','#ffe1be',9);
              line('M6 -16L22 -29 61 -45M69 -56L87 -91','#9febb1',4.5);
              line('M212 -94L199 -32','#f2edaf94',2.5);
              for(let i=0;i<5;i++)oval(148+i*9,-12+(i%2)*7,2+i%2,2+i%2,'#154e44');
              for(const side of [-1,1])eyeball(130+side*30,-62,side,b);
              oval(24,-18,5,4,ink);oval(43,-20,4,3,ink);
              line('M121 7Q131 8 139 -2M134 -4l9 5',ink,3);
              texture(-8,-120,290,174,.115);
            });
            path(head,null,ink,4.3);
            line('M83 -99Q90 -114 114 -114H232Q255 -115 264 -104',rim,2.6);
            if(ended&&!work)shades();
            if(b.goggles){
              for(const x of [100,160])at(x,-61,0,()=>{
                rect(-31,-26,61,55,'#ffb04235',15,'#332e20',6);
                rect(-29,-25,58,51,null,14,'#eba732',3);
                line('M-19 3L-6 -16M-14 11L3 -13','#fff8',4)
              });
              line('M192 -64L260 -72','#2d2a27',14);
              line('M197 -66L259 -73','#896749',3)
            }
            if(b.sweat){at(180,-52+19*sin(time*8),.1,()=>path('M0 0Q21 26 0 26Q-18 23 0 0Z','#a5e1e2',ink,2.3))}
            if(b.raging){
              at(185,-91,.24*sin(time*19),()=>{
                line('M-15 -4q12 1 12 -12M3 -16q1 11 13 11M16 2q-14 0 -14 13M-5 14q0 -11 -11 -11','#ff5729',6)
              })
            }
            const lift=b.hat||0;
            at(146+10*b.tilt+lift*60,-111-abs(spring)*13-b.anger*5-lift*65,
              -.07-arm*.12+spring*.1+lift*1.23,visor);
          })
        })
      },1+press*.16-spring*.06,1-press*.46+spring*.12);
      sleeve(55-b.grab*144,-21-b.grab*44+press*5,-.25-b.grab*.85+spring*.19);
    });
  },scale);
}
function shades(){
  const u=clamp((time-enter-.3)/.4);
  if(!u)return;
  at(130,-63-180*(1-u)**3+5*sin(PI*u*3),-.015,()=>{
    const lens=v(-20,42,'#384c4d','#0a171a','#121a20');
    line('M-62 -16H93M-10 -8H10','#0a1515',7);
    for(const x of [-30,30])at(x,0,0,()=>{
      const p='M-26 -15H26L20 12Q18 25 -8 23Q-26 23 -26 -15Z';
      cut(path(p,lens,'#121612',4),()=>{
        path('M-14 25L9 -22H19L-5 25Z M2 25L24 -17H28L7 25Z','#b8ddde65');
        line('M-21 -12H17','#ffd89c',1.8)
      })
    });
  })
}

;
// Simulation uses desk coordinates. In the compact window only the view and hit area change.
let ended=false,first=false,work=false,folded=false,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
let time=0,rotor=0,power=0,lever=false,sound=false;
let action=null,hand=null,hover=null,marks=[],bits=[],impulse=0,flash=0,stamp=null;
let message='',until=0,release=-5,elastic=0,blink=0,eye=0,freeze=0,enter=-1,arrival=0;
let screenX=0,screenY=0,zoom=1,mouseX=455,mouseY=359,viewW,viewH;
// Optional local adapter, absent when launched on its own.
const session=window.KMRGame;
const native=window.webkit?.messageHandlers?.desk||session?.desk;
const useLocalPrefs=!native||native===session?.desk;
const ready=()=>!action&&!folded&&!ended;
const pet=()=>hand?.kind==='head'||hand?.kind==='tail';
const charge=()=>hand?clamp((time-hand.start-.085)/.61):0;
function caption(txt,duration=2.2){
  if(work)return;
  message=txt;until=time+duration;$('live').textContent=txt;
}
function hit(kind,strength=1){
  if(sound&&!work&&!document.hidden)foley.hit(kind,strength)
}
function pulse(strength=1){
  impulse=max(impulse,strength*(quiet?.11:work?.37:1));flash=max(flash,strength*(quiet?0:.12));
}
function burst(x,y,count,force=1,kind='paper',dir=0){
  const colors=['#e9debf','#faf1d7','#c4c8ae','#f0d59a','#e9ae3c','#fdf1d1'];
  for(let i=0;i<count*(quiet?.19:work?.4:1);i++){
    const a=rand(-PI,PI),spd=rand(45,520)*force,strip=kind==='strip',inked=kind==='ink';
    const w=inked?rand(1.4,4):strip?rand(4,10):rand(4,18);
    const vx=strip?rand(-95,95):cos(a)*spd+dir,vy=strip?rand(70,256):sin(a)*spd*.86-130*force;
    bits.push({x,y,vx,vy,life:rand(.65,1.6),rot:strip?rand(-.34,.34):rand(-3,3),spin:strip?rand(-2.5,2.5):rand(-10,10),w,
      h:strip?rand(26,92):w*rand(.6,1.7),strip,inked,
      color:inked?'#b52a16':colors[floor(rand(0,colors.length))],floor:rand(502,728)});
  }
  if(bits.length>300)bits.splice(0,bits.length-300);
}
function particles(dt){
  bits=bits.filter(b=>b.life>0);
  for(const b of bits){
    b.life-=dt;
    b.vx*=Math.exp(-dt*1.5);b.vy+=(b.inked?840:520)*dt;
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.spin*dt;
    if(b.y>b.floor&&b.vy>0&&!b.strip){
      b.vy*=-.29;b.y=b.floor;b.spin*=.44;b.vx*=.57;
    }
    at(b.x,b.y,b.rot,()=>{
      c.globalAlpha*=clamp(b.life*3.7);
      if(b.strip){
        const a=sin(b.rot)*10;
        const s='M0 0q'+a+' 16 0 '+b.h*.53+'t0 '+b.h*.47;
        line(s,'#0e110e59',b.w+1.5);line(s,b.color,b.w);line('M0 0l'+a*.25+' 8','#54473588',2.5)
      }else{
        const h=b.h*(.13+.87*abs(sin(b.rot)));
        rect(1,2,b.w,h,'#04101144');rect(0,0,b.w,h,b.color);
        if(b.w>10)rect(1,h*.4,b.w*.7,1,'#493d3580');
      }
    })
  }
}
function pose(){
  const t=action?.t||0,isMeal=['feed','ball'].includes(action?.type);
  const delta=time-release,spring=quiet?0:sin(delta*27)*Math.exp(-delta*5)*elastic;
  const appetite=aim()==='feed'||aim()==='ball',waiting=appetite||hover==='paper'&&hand;
  const press=hand?.kind==='head'?clamp(.18+charge()*.6+hand.dy/170,.1,1):0;
  const tail=hand?.kind==='tail'?clamp(.16+hand.dx/120+charge()*.39):0;
  const petting=press+tail,hit=clamp((blink-time)*9);
  const grinding=action?.type==='grind';
  const bite=isMeal&&t>.34;
  const excited=appetite||isMeal||petting>.5;
  const jaw=isMeal?(t<.34?clamp(.52+t*2):max(0,1-(t-.34)*21)+.16*abs(sin(t*22))):
    appetite?.86:tail*.7+max(spring,0)*.42+(grinding?power*.26:0);
  const fury=(isMeal?1:0)+tail*.45+.14*marks.length;
  return {t:time,press,tail,arm:grinding?.5+power*.42:waiting?.27:.06+max(0,spring),spring,
    jaw,blink:time<blink||(time+1.45)%4.37<.118||press>.74,anger:clamp(fury+petting+hit+.5*power),
    smile:grinding&&t>.72||time-enter<.35?1:0,open:excited?.86:time<eye?.48:0,
    dx:clamp((mouseX-890)/240,-.75,.72),dy:clamp((mouseY-371)/189,-.8,.64),
    grab:bite?.93*sin((t-.34)/.66*PI):grinding?power*.4:0,
    tilt:(ended?.09:0)+(bite?sin((t-.36)*22)*.178*(1-t)*2:0)+spring*.115+sin(time*2.3)*.018+tail*.15,
    lunge:isMeal?sin(t*PI)*.88:appetite?.37+sin(time*11)*.06:0,fury}
}
function talk(){
  if(work||hand||raging()||time>until||!message)return;
  const size=message.length>12?16:18;
  const w=message.length*size+36;
  const tx=which==='pot'&&g.state!=='loaded'?clamp(actorX+120,313,930):clamp(actorX+120,385,952);
  const ty=which==='pot'&&g.state==='seat'?184:which==='press'?127:clamp(actorY-actorScale*248,121,360);
  at(tx,ty,0,()=>{
    c.globalAlpha=clamp((until-time)*5);
    shadow(3,5,8,()=>rect(-w/2,-24,w,48,'#242921',9));
    rect(-w/2,-24,w,48,'#242921',9,'#f3dcb095',1.3);
    path('M-24 22l6 13 12 -13','#242921');
    label(message,0,0,size,'#fff0cc',600,'center')
  })
}

let sceneIndex=0,which='pot',profile,scene,g,bg='full',actorX=752,actorY=397,actorScale=1;
let heat=0,rageAt=-10,shift=false,shiftUsed=false,shiftAt=0,relief=-5,phase='idle';
let rings=[],chips=[],special='',previous=null,rewind=null,rewinds=0,recordUntil=0,grabFrame=0;
let last=0,paused=false,hintUntil=0,selectedHint='';
const raging=()=>time-rageAt<1.23;
const defined=(n,v)=>{if(stage.dataset[n]!==String(v))stage.dataset[n]=v};
function aHint(s,duration=2.35){selectedHint=s;hintUntil=time+duration}
function secret(id,s){
  special=id;defined('secret',id);caption(s,2.08);eye=time+.32;
}
function mood(level){
  heat=clamp(heat+level);
  if(heat>=.98&&!raging()&&time-rageAt>2.37)rage(false);
}
function rage(manual){
  if(folded||ended||raging())return;
  rageAt=time;heat=1;relief=-5;
  hit('snap');pulse(.6);
  if(manual)scene.rage();
}
function releaseMood(){relief=time;heat*=.38}
function feelings(dt){
  const age=time-rageAt;
  if(shift&&!shiftUsed&&time-shiftAt>.24){shiftUsed=true;fullPower()}
  heat=max(0,heat-dt*(age<1.23?.07:age<2.1?.98:.155));
  phase=raging()?'rage':age<1.9?'pant':age<2.65||time-relief<.94?'relief':heat>.63?'strain':heat>.21?'irritated':'idle';
  defined('mood',phase)
}
function character(x,y,scale,extra={},between){
  actorX=x;actorY=y;actorScale=scale;
  const b=Object.assign(pose(),extra),age=time-rageAt;
  const active=raging(),k=quiet?.25:1;
  if(phase==='irritated'){
    b.anger=max(.55,b.anger);b.tilt-=.085;b.tail+=.17;b.dy=-.42;
  }
  if(phase==='strain'){
    b.sweat=true;b.anger=1;b.open=.47;b.arm=max(.45,b.arm);
    b.spring+=k*.055*sin(time*58);b.tilt-=.08;
  }
  if(active){
    b.raging=true;b.anger=1;b.blink=false;b.smile=0;
    b.fury=1;b.tail+=.3;b.hat=k*clamp(age*8)*clamp((1.23-age)*4);
    b.arm=.81+.49*sin(age*26);b.grab=.62+.37*cos(age*25);
    b.jaw=max(b.jaw,(.48+.34*sin(age*19))*(which==='paper'?.38:1));
    b.tilt+=.105*k*sin(age*22);b.spring+=.23*k*abs(sin(age*15));
    if(which==='bubble')b.tail+=1.27*abs(sin(age*9));
    if(which==='pot')b.lunge+=.5*abs(sin(age*11));
    if(which==='press'){
      y=max(297,y-51*k*abs(sin(age*10)));
      b.hat*=clamp((y-264)/95,.32,1);
    }
    if(!quiet)at(x+scale*148,y-scale*8,0,()=>{
      for(let i=0;i<14;i++)at(0,0,i*TAU/14+age*.65,()=>{
        const d=165+12*sin(age*26+i);
        path('M'+d+' 0l'+(27+22*sin(i*7+age*18))+' -6v12Z',i%2?'#ffda87':'#f57942')
      })
    },scale);
  }else if(phase==='pant'){
    b.sweat=true;b.press=max(b.press,.18);b.jaw=.22+.14*sin(time*18);b.blink=true;b.arm=.1;
  }else if(phase==='relief'){
    b.smile=1;b.tilt+=.07;b.spring+=.14*sin(time*6)
  }
  actorY=y;
  croc(x,y,scale,b,between)
}
function characterHit(x,y){
  const a=(x-actorX)/actorScale,b=(y-actorY)/actorScale;
  if(a>270&&a<383&&b>4&&b<103)return 'tail';
  if(a>-5&&a<282&&b<104&&b>max(-169, a<76?-34-a*1.65:-169))return 'head';
  return ''
}
function ring(x,y,color,r=115,d=.35){
  rings.push({x,y,color,r,d,age:0})
}
function scatter(x,y,palette,count=18,strength=1){
  for(let i=0;i<count*(quiet?.19:work?.56:1);i++){
    const a=rand(-PI*.96,-PI*.04),speed=rand(92,544)*strength;
    chips.push({x,y,vx:cos(a)*speed,vy:sin(a)*speed,rot:rand(0,TAU),spin:rand(-12,12),
      size:rand(3,14),life:rand(.55,1.47),color:palette[i%palette.length],ground:rand(562,620)});
  }
  if(chips.length>200)chips.splice(0,chips.length-200)
}
function fx(dt){
  for(const p of chips){
    p.life-=dt;p.vy+=1090*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=dt*p.spin;
    if(p.y>p.ground&&p.vy>0){p.y=p.ground;p.vy*=-.35;p.vx*=.74}
    at(p.x,p.y,p.rot,()=>{
      c.globalAlpha=clamp(p.life*2.7);
      path('M-1 0L-.45 -.58 .85 -.63 1 .35 0 .72Z',p.color);
      path('M-1 0L.22 -.1 0 .72Z','#151a294a')
    },p.size)
  }
  chips=chips.filter(b=>b.life>0);
  for(const r of rings){
    r.age+=dt;
    const p=clamp(r.age/r.d),radius=12+r.r*(1-(1-p)**2);
    group(()=>{c.globalAlpha=(1-p)*(quiet?.36:1);oval(r.x,r.y,radius,radius,null,r.color,2+5*(1-p))})
  }
  rings=rings.filter(r=>r.age<r.d)
}
function mat(x,y,w,h){
  at(x,y,0,()=>oval(0,0,1,1,glow(0,0,1,'#0c110fd4','#0c16118a','#11171600')),w,h)
}
function iconButton(x,y,s,text,selected=false){
  at(x,y,0,()=>{
    shadow(1,4,5,()=>rect(-s/2,-18,s,38,'#111b1a',9));
    rect(-s/2,-20,s,37,v(-20,37,...selected?['#ffbf68','#ed8531']:['#52615d','#27332f']),8,'#151b19',2);
    line('M'+(-s/2+6)+' -18h'+(s-12),'#fff4c742',2);
    label(text,0,-1,15,selected?'#332610':'#fff5d9',650,'center')
  })
}
function remember(){
  if(rewind||folded)return;
  session?.checkpoint();
  previous={data:JSON.parse(JSON.stringify({g,first,marks,ended})),frames:[],trim:0};
  recordUntil=time+2.86;grabFrame=-1;record();
}
function record(){
  if(!previous||rewind||time-grabFrame<.077||time>recordUntil)return;
  const h=work?139:230,w=Math.round(h*clamp(viewW/viewH,.4,2.5));
  const im=document.createElement('canvas');im.width=w;im.height=h;
  im.getContext('2d').drawImage(stage,0,0,w,h);previous.frames.push(im);grabFrame=time;
  // Thin out intermediate frames while preserving the start and end of the gesture.
  if(previous.frames.length>28)previous.frames.splice(1+((previous.trim++*7)%26),1)
}
function undo(){
  if(!previous||rewind||hand)return;
  session?.undo();
  foley.stop();hit('rewind');const {data,frames}=previous;previous=null;
  rewind={until:time+(quiet?.09:.48),frames};rewinds++;
  g=data.g;first=data.first;marks=data.marks;ended=data.ended;action=null;
  document.body.classList.toggle('ended',ended);
  until=hintUntil=heat=freeze=0;rageAt=-10;bits=[];chips=[];rings=[];stamp=null;power=0;
  defined('page',first?'1':'12');defined('marks',marks.length);
  defined('action','undo');defined('undo',rewinds)
}
function draw(dt){
  time+=dt;
  const s=stage.width/viewW;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,stage.width,stage.height);
  if(rewind){
    const p=clamp((rewind.until-time)/(quiet?.09:.48));
    if(p>0&&rewind.frames.length){
      const im=rewind.frames[floor((rewind.frames.length-1)*p)];
      c.drawImage(im,0,0,stage.width,stage.height);return
    }
    rewind=null;defined('action','idle');
    if(rewinds>=3)secret('rewind','你俩到底站哪边？');
    else caption('你认真的？',1.25)
  }
  c.scale(s,s);c.translate(screenX,screenY);c.scale(zoom,zoom);
  if(folded){
    const p=pose();p.blink=true;p.arm=0;croc(752,397,1,p);return
  }
  scene.update(dt);feelings(dt);
  impulse*=Math.exp(-dt*12);flash*=Math.exp(-dt*16);
  paintGround();
  group(()=>{
    if(work){
      c.clip(rect(45,43,1110,614,null,60));
      c.translate(600,385);c.scale(.881,.881);c.translate(-600,-350);
    }
    if(which==='paper'){
      c.translate(600,350);c.scale(.85,.85);c.translate(-605,-405);
    }
    c.translate(sin(time*171)*9*impulse,cos(time*153)*12*impulse);
    scene.render();
    particles(dt);fx(dt);
    if(!work){
      talk();
      if(flash>.016)rect(80,92,1030,512,glow(540,362,509,'rgba(255,217,157,'+flash+')','#ffd69900'))
    }
  });
  record();
  const hint=raging()&&time<until&&message&&!hand?message:time<hintUntil?selectedHint:ended?'下班了。点「碎稿」再来一份。':profile.hint;
  if(!work&&$('hint').textContent!==hint)$('hint').textContent=hint
}
function frame(ts){
  requestAnimationFrame(frame);
  if(paused||document.hidden||$('manual').open||menuOpen()){last=0;return}
  const ms=ts-last;
  const idle=!hand&&!action&&!rewind&&!shift&&impulse<.02&&time-release>1&&!bits.length&&!chips.length&&time-enter>1&&phase==='idle'&&!scene.busy();
  if(last&&ms<(folded?175:idle?(work?55:29):10))return;
  last=ts;draw(ms>120?.016:min(ms/1000,.066))
}

;
const bubblePhysics = (function () {
  'use strict';

  const MAX_DT = 0.1, MAX_SUBSTEP = 1 / 120, MAX_SPEED = 1200;
  const HOME_SPRING = 12, DAMPING = 2.6, PAIR_RESTITUTION = 0.75, WALL_RESTITUTION = 0.75;

  function clampSpeed(item) {
    const speedSq = item.vx * item.vx + item.vy * item.vy;
    if (speedSq > MAX_SPEED * MAX_SPEED) {
      const scale = MAX_SPEED / Math.sqrt(speedSq);
      item.vx *= scale;
      item.vy *= scale;
    }
  }

  function deterministicNormal(i, j) {
    const angle = (i + 1) * 2.399963229728653 + j * 0.7853981633974483;
    return [Math.cos(angle), Math.sin(angle)];
  }

  function clampAxis(item, posKey, velKey, min, max) {
    if (min > max) {
      item[posKey] = (min + max) * 0.5;
      item[velKey] = 0;
    } else if (item[posKey] < min) {
      item[posKey] = min;
      if (item[velKey] < 0) item[velKey] = -item[velKey] * WALL_RESTITUTION;
    } else if (item[posKey] > max) {
      item[posKey] = max;
      if (item[velKey] > 0) item[velKey] = -item[velKey] * WALL_RESTITUTION;
    }
  }

  function resolvePair(a, b, i, j) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const minDist = a.r + b.r;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist) return;

    let nx, ny, dist;
    if (distSq <= 1e-12) {
      [nx, ny] = deterministicNormal(i, j);
      dist = 0;
    } else {
      dist = Math.sqrt(distSq);
      nx = dx / dist;
      ny = dy / dist;
    }

    const invMa = 1 / (a.r * a.r), invMb = 1 / (b.r * b.r), invMassSum = invMa + invMb;
    const overlap = minDist - dist;

    a.x -= nx * overlap * (invMa / invMassSum);
    a.y -= ny * overlap * (invMa / invMassSum);
    b.x += nx * overlap * (invMb / invMassSum);
    b.y += ny * overlap * (invMb / invMassSum);

    const velAlongNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (velAlongNormal < 0) {
      const impulse = (-(1 + PAIR_RESTITUTION) * velAlongNormal) / invMassSum;
      a.vx -= nx * impulse * invMa;
      a.vy -= ny * impulse * invMa;
      b.vx += nx * impulse * invMb;
      b.vy += ny * impulse * invMb;
    }
  }

  function step(items, dt, box) {
    if (!Array.isArray(items) || items.length === 0 || !box) return;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) return;

    const clampedDt = dt > MAX_DT ? MAX_DT : dt;
    const substeps = Math.max(1, Math.ceil(clampedDt / MAX_SUBSTEP));
    const subDt = clampedDt / substeps;
    const dampFactor = Math.exp(-DAMPING * subDt);
    const n = items.length;

    for (let s = 0; s < substeps; s++) {
      for (let i = 0; i < n; i++) {
        const item = items[i];
        item.vx = (item.vx + (item.homeX - item.x) * HOME_SPRING * subDt) * dampFactor;
        item.vy = (item.vy + (item.homeY - item.y) * HOME_SPRING * subDt) * dampFactor;
        clampSpeed(item);
        item.x += item.vx * subDt;
        item.y += item.vy * subDt;
      }

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          resolvePair(items[i], items[j], i, j);
        }
      }

      for (let i = 0; i < n; i++) {
        const item = items[i];
        clampAxis(item, 'x', 'vx', box.left + item.r, box.right - item.r);
        clampAxis(item, 'y', 'vy', box.top + item.r, box.bottom - item.r);
        clampSpeed(item);
      }
    }
  }

  function wave(items, x, y, radius, strength) {
    if (!Array.isArray(items) || items.length === 0) return;
    if (!Number.isFinite(radius) || radius <= 0) return;
    if (!Number.isFinite(strength) || strength === 0) return;

    const radiusSq = radius * radius;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const dx = item.x - x;
      const dy = item.y - y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= radiusSq) continue;

      let nx, ny, dist;
      if (distSq <= 1e-18) {
        [nx, ny] = deterministicNormal(i, 0);
        dist = 0;
      } else {
        dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
      }

      const t = 1 - dist / radius;
      const impulse = strength * (t * t * (3 - 2 * t));
      item.vx += nx * impulse;
      item.vy += ny * impulse;
      clampSpeed(item);
    }
  }

  function sweep(items, x1, y1, x2, y2, pad = 0) {
    if (!Array.isArray(items) || items.length === 0) return [];
    const dx = x2 - x1, dy = y2 - y1, a = dx * dx + dy * dy;
    const hits = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const r = item.r + pad;
      if (r < 0) continue;

      const fx = x1 - item.x, fy = y1 - item.y, c = fx * fx + fy * fy - r * r;

      if (c <= 0) {
        hits.push({ item: item, t: 0, index: i });
        continue;
      }
      if (a <= 0) continue;

      const hb = fx * dx + fy * dy;
      const disc4 = hb * hb - a * c;
      if (disc4 < 0) continue;

      const tEnter = (-hb - Math.sqrt(disc4)) / a;
      if (tEnter >= 0 && tEnter <= 1) {
        hits.push({ item: item, t: tEnter, index: i });
      }
    }

    return hits.sort((u, v) => u.t - v.t || u.index - v.index).map((h) => h.item);
  }

  return { step, wave, sweep };
})();

;
function castPan(){
  return baked(570,247,()=>{
    c.translate(285,102);
    for(const sign of [-1,1])at(193*sign,17,0,()=>{
      line('M0 -22Q114 -62 47 7L5 26','#171a1b',22);
      line('M0 -24Q114 -64 47 5L5 24','#656967',10);
      line('M-1 -26Q81 -55 58 -20','#d9cba5',3);
    },sign,1);
    const curve='M-221 -5C-209 45 -159 101 -64 113Q0 123 64 113C155 105 202 60 221 -5Z';
    cut(path(curve,v(-10,129,'#383f40','#252b2f','#101619','#080b0a'), '#121513',5),()=>{
      rect(-228,0,456,135,u(-190,375,'#0b1014a1','#a0b8bd38','#00000019','#04070a70','#72797760'));
      for(let i=2;i<=68;i+=4)line('M-229 '+i+'q185 110 452 0','#ded5af0b',1.5);
      texture(-224,0,448,122,.26);
      line('M-212 18q25 47 106 76','#92acaa7c',3);
      line('M171 50l-24 17m40 -23l-38 31','#c4b89e5c',1.7);
      for(const x of [-169,169])screw(x,38,x);
    });
    oval(0,-6,222,50,'#12171b','#101619',5);
    oval(0,-10,221,49,v(-55,90,'#0d0f12','#34383b','#0a0c0b'),'#7c8783',6);
    line('M-214 -20Q-154 -65 39 -56M-213 3C-157 48 88 54 187 17','#eee2c4',3);
    oval(0,-9,210,40,glow(32,-3,230,'#101214','#141817','#333d3c'));
    rect(-76,52,152,49,v(50,47,'#e0ad6e','#c78444','#90552c'),6,'#161818',3);

    screw(-63,76,1);screw(63,76,.37);
  },1.8);
}

;
// Variable leverage, gravity and angular motion. Contact with the spring launches the pan.
function potScene(){
  const X=554,Y=247,ground=584;
  const initial=()=>({state:'loaded',x:X,y:Y,vx:0,vy:0,r:0,w:0,bend:0,release:0,taps:0,bumps:0,
    fly:0,kick:0,roll:0,spring:0,back:0,pats:0});
  const loaded=()=>g.state==='loaded';
  const metal=['#bf7142','#eab04c','#858f8a','#e2e4d2'];
  const bowl=castPan();
  function brick(x,y,r,t,color){
    at(x,y,r,()=>{
      shadow(4,5,6,()=>rect(-83,-21,166,49,'#26231b',5));
      rect(-83,-25,166,45,v(-25,47,color,'#ba8f5d','#725536'),5,'#301d13',2.5);
      rect(-79,-19,158,34,'#e1c28b',4);texture(-80,-21,160,36,.23);
      if(!work)label(t,0,-2,18,'#44291d',800,'center');
      else striped(-46,-6,92,11,'#c48044');
    });
  }
  function pan(){
    const carried=loaded()||g.state==='lift',bounce=g.bend;
    at(g.x,g.y,g.r,()=>{
      c.drawImage(bowl,-285,-102,570,247);
      if(work)striped(-39,68,78,13,'#b78042');
      else label('责 任 到 人',0,77,20,'#332514',900,'center',song);
      if(carried){
        const vib=quiet?0:bounce*2*sin(time*82);
        brick(-84,-10+vib,-.086,'你怎么没提醒？','#f5c889');
        brick(81,-9-vib,.044,'先解决问题','#fcba8c');
        brick(5,-52+vib,.06,'我以为你知道','#eaba6b');
      }
    })
  }
  function leverArm(){
    const d=g.bend-.24*g.spring,p=285+d*153;
    at(767,551,0,()=>{
      shadow(5,9,12,()=>rect(-101,0,392,40,'#111b19',8));
      rect(-102,-7,393,38,v(-7,36,'#b19a71','#726951','#3c433c'),7,'#171c1b',3);
      striped(-36,3,223,13,'#e4984a');screw(-82,9,.3);screw(265,9,.5);
    });
    rect(975,370,26,176,u(975,26,'#36312b','#e3dfc3','#42433e'),5);
    for(let i=0;i<9;i++){
      const y=p+28+(503-p)*i/9;
      line('M963 '+y+'l48 '+((503-p)/16+1),'#252924',13);
      line('M963 '+y+'l48 '+((503-p)/16+1),'#988f78',9);
      line('M963 '+(y-2)+'l48 '+((503-p)/16+1),'#f9dfac',2.6)
    }
    path('M686 542L734 353Q767 292 798 350L851 542Z',u(682,170,'#4d4d45','#838772','#595f54','#242c28'),'#1c211d',4);
    path('M716 526L761 389 820 526Z','#202926','#aeaa8c',3);
    const bar='M616 '+(334-d*77)+'Q686 '+(368-42*d)+' 766 363Q889 '+(358+d*116)+' 1030 '+p;
    line(bar,'#141b1d',29);line(bar,'#96998d',19);line(bar,'#ddd2b8',6);
    oval(766,363,32,32,v(326,65,'#d0b77c','#624927'),'#1e2623',4);
    oval(766,363,21,21,'#26302c');at(766,363,d,()=>screw(0,0,2),2.3);
    at(980,p+4,-.145+.24*d,()=>{
      shadow(3,6,7,()=>rect(-89,-29,176,58,'#7b2910',13));
      rect(-89,-32,176,56,v(-34,57,'#ffd28c','#fc8129','#d95115','#8b2c0d'),13,'#472819',3);
      for(let i=0;i<3;i++)for(const j of [-1,1])rect(j*(53+i*11),-25,5,41,'#73280e9c',2);
      if(work)line('M-27 -14L0 7 26 -14','#561e0e',6);
      else label(d>.86?'松手！':'下 压',0,-2,22,'#4b210e',850,'center')
    });
    for(let i=0;i<4;i++)rect(861,346+i*38,13,28,d>(i+1)*.226?(i===3?'#ff4e14':'#ffd071'):'#141f1b88',4,'#beaa84');
    if(!hand&&loaded())at(982,221+sin(time*4)*5,0,()=>line('M-17 -8L0 5 17 -8M-17 6L0 19 17 6','#ffbd63',5));
  }
  function launch(level,vx=-1){
    session?.result('toss');
    g.state='flying';g.fly=0;g.bumps=0;g.release=time;
    g.vx=vx*(208+level*660);g.vy=-(339+level*494);g.w=vx*(3+level*12);
    g.r=clamp(g.r,-1.2,1.2);g.kick=level>.76?.53:0;
    pulse(.64+level*.74);hit('iron',.77);hit('snap');ring(g.x,g.y,'#ffcc72',159);
    scatter(g.x,g.y,metal,24,1.24);mood(.33+level*.76);
    caption(level>.76?'连锅带意见，退回。':'腰，总算是我的了。');
    aHint('锅还在飞，点它补一拍。点底座再来。',3.3)
  }
  function dropBack(){
    Object.assign(g,initial(),{back:time+.67});pulse(.58);hit('iron');mood(.54);
    secret('returned','你怎么又给我了？')
  }
  function swat(dir=-1){
    session?.result('toss');
    g.state='flying';g.vy=-524;g.vx=dir*618;g.w=dir*12;g.bumps=0;
    g.taps++;g.fly=0;pulse(.66);hit('iron');scatter(g.x,g.y,metal,12);mood(.41);
    if(g.taps>=3)secret('drummer','打击乐也归我？')
  }
  function update(dt){
    const h=hand;
    if(h?.kind==='handle'){
      const last=g.bend;
      g.bend=clamp(max(.09+charge()*.91,h.dy/157));
      if(floor(last*4)<floor(g.bend*4)){hit('bend',.58);pulse(.12)}
    }else g.bend=0;
    const elapsed=time-g.release;
    g.spring=g.release?sin(elapsed*31)*Math.exp(-elapsed*5):0;
    if(loaded()){
      g.x=X+(quiet?0:1.4*sin(time*42));g.y=Y-60*g.bend+2*sin(time*4);
      g.r=-.07-.19*g.bend+.014*sin(time*13);
    }else if(g.state==='lift'||g.state==='grab'){
      if(h){g.x=clamp(h.ox+h.dx*.88,231,964);g.y=clamp(h.oy+h.dy*.73,112,485);g.r=clamp(h.dx/231,-1.29,1.29)}
    }else if(g.state==='flying'){
      g.fly+=dt;g.vy+=1510*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.r+=g.w*dt;
      const radius=114+94*abs(sin(g.r)),low=ground-radius;
      if(g.x<156||g.x>1044){
        g.x=clamp(g.x,156,1044);g.vx*=-.78;g.w*=-.74;hit('iron',.53);pulse(.36);
        scatter(g.x,g.y,metal,8)
      }
      if(g.y<184&&g.vy<0){g.y=184;g.vy*=-.56;hit('iron',.49)}
      if(g.y>low&&g.vy>0){
        g.y=low;g.vy*=-.53;g.vx*=.72;g.w*=.71;g.bumps++;
        pulse(.54/g.bumps);hit('iron',.65/g.bumps);scatter(g.x,g.y+89,metal,12/g.bumps)
      }
      if(g.kick&&g.fly>=g.kick){
        session?.result('kick');
        g.kick=0;g.vx=g.x<554?-696:696;g.vy=-472;g.w=13;g.bumps=0;g.roll=time;
        hit('bite');pulse(1);ring(g.x,g.y,'#ffc374');caption('这脚算我的。')
      }
      if(g.bumps>=3||g.fly>2.5){g.state='rest';g.r=Math.atan2(sin(g.r),cos(g.r));releaseMood();g.roll=0;g.kick=0;caption('终于下班。锅也下。')}
    }else if(g.state==='rest'){
      g.x=lerp(g.x,g.x<567?340:870,1-Math.exp(-dt*6));g.y=lerp(g.y,465,1-Math.exp(-dt*11));
      g.r=lerp(g.r,0,1-Math.exp(-dt*8));
    }else if(g.state==='seat'){g.r=.135*sin(time*3.9);g.y=461+5*sin(time*7.8)}
    defined('action',g.state);defined('load',Math.round(g.bend*100));
  }
  function actor(){
    const carried=loaded()||g.state==='lift';
    const raised=clamp((Y-g.y)/115),stuck=carried?1-raised:0;
    const flying=g.state==='flying',sitting=g.state==='seat';
    const kick=g.roll?clamp(1-abs(time-g.roll)/.31):0;
    let x=carried?329:sitting?g.x-117:g.x>562?217:657;
    if(flying)x=lerp(329,612,clamp(g.fly*2));
    x=lerp(x,g.x-121,kick);
    const y=sitting?391:471-(flying?67*max(0,sin(PI*clamp(g.fly/.46))):0);
    const b={};
    if(!pet()){
      Object.assign(b,{press:.34*stuck,tilt:-.09*stuck+.06*sin(time*4),anger:g.back>time?1:stuck*.17,
        arm:stuck*.82+.14,sweat:stuck>.2,smile:sitting?1:0,open:raised*.72,jaw:raised*.18,
        dx:clamp((g.x-x-110)/200,-.8,.9),dy:carried?-.88:0});
      if(kick){b.tilt=.28;b.tail=1;b.arm=1}
      if(sitting){b.blink=true;b.tilt=g.r-.17}
    }
    character(x+(quiet?0:1.8*stuck*sin(time*43)),y,sitting?.76:1,b);
  }
  function render(){
    mat(585,588,540,61);leverArm();
    if(g.state==='flying'||g.state==='rest')mat(g.x,580,186,25);
    if(g.state==='seat'||g.state==='flying'){actor();pan()}
    else{pan();actor()}
    if(!loaded()&&g.state!=='lift'&&!work)iconButton(389,583,148,'再背一口',true);
  }
  function over(x,y){
    const dx=x-g.x,dy=y-g.y;
    const along=dx*cos(g.r)+dy*sin(g.r),across=dy*cos(g.r)-dx*sin(g.r);
    if(!loaded()&&abs(along)<253&&across> -57&&across<108&&y<543)return 'pot';
    if((abs(x-980)<99&&abs(y-(285+g.bend*153))<53)||(abs(x-985)<41&&y>304&&y<540))return 'handle';
    if(y>543&&y<607&&x>291&&x<1079)return 'base';
    if(abs(along)<258&&across> -81&&across<109)return 'pot';
    return ''
  }
  function down(h){
    if(h.kind==='base'){if(loaded()){g.pats++;hit('iron',.36);if(g.pats>=3){g.state='seat';secret('seat','拿来当摇椅。')}}else dropBack();return}
    if(h.kind==='handle'){if(!loaded())Object.assign(g,initial());hit('lever');return}
    h.ox=g.x;h.oy=g.y;h.state=g.state;g.state=loaded()?'lift':'grab';hit('iron',.3)
  }
  function up(h){
    if(h.kind==='handle'){launch(clamp(max(.24,h.dy/150,charge())));return}
    if(h.kind!=='pot')return;
    if(h.state==='flying'&&h.maxD<27){swat(g.x>600?-1:1);return}
    if(g.state==='grab'&&h.dy>70&&abs(mouseX-actorX-176)<204){dropBack();return}
    if(h.maxD<18&&h.state==='rest'){g.state='seat';secret('seat','这锅躺着还行。');hit('bend');return}
    if(h.maxD<16&&h.state==='loaded'&&++g.taps>=3){g.state='seat';secret('seat','我就地躺平。');return}
    if(h.maxD<16&&h.state==='loaded'){g.state='loaded';g.release=time;mood(.28);hit('iron');return}
    launch(clamp(max(.27,h.maxD/263,h.speed/1750)),h.dx>0?1:-1)
  }
  function rageMove(){if(g.state==='gone')Object.assign(g,initial());if(loaded())launch(1);else swat(g.x>600?-1:1)}
  return {initial,update,render,over,down,up,busy:()=>g.state==='flying'||g.state==='seat',space:()=> 'handle',
    key(code){if(code==='Delete'){session?.result('toss');g.state='gone';g.x=-500;g.y=-600;caption('签收人不在。');hit('iron');releaseMood()}
      else if(code==='Enter'&&!loaded()&&g.state!=='gone')swat();else {if(g.state==='gone')Object.assign(g,initial());launch(code==='Enter'?.58:1)}},
    cancel(){if(['lift','grab'].includes(g.state))g.state=hand?.state||'loaded';g.bend=0},rage:rageMove};
}

;
function pressScene(){
  const names=['铝罐','纸箱','铁箱','水泥','打卡机'];
  const tags=['临时通知','加急周报','明早上线','年度指标','全勤奖'];
  const heights=[99,87,95,98,133],hardness=[.15,.27,.72,.84,.55];
  const hues=['#d5643c','#ca9257','#6b888c','#939589','#ba8051'];
  const base=491,mid=452;
  const unit=i=>({i,amount:0,buckled:0,broken:false});
  const initial=()=>({items:[unit(1),unit(0)],auto:false,force:0,y:225,empty:0,impact:0,done:false,
    dent:0,coffee:0,toss:0,chewing:0,crack:0,boost:false,stamp:0,load:0});
  function height(o){return lerp(heights[o.i],o.i===3?6:12,o.amount)}
  function add(i){
    if(g.force>.03||g.auto)return;
    if(g.items.length>=3||g.items.some(o=>o.i===4)&&g.items.length>1){aHint('装满了，点机舱取下最上层。');return}
    g.items.push(unit(i));hit('drop');g.load=time;g.done=false;
    if(g.items.length===3&&g.items.every(x=>x.i===i)){
      secret('bulk','同一个活，报三次？');g.boost=true
    }
  }
  function pop(eat){
    if(g.force>.05||g.auto)return;
    const m=g.items.pop();g.boost=false;if(m){hit(eat?'snap':'lever');g.chewing=eat?time+.35:0;
      g.snack=m;g.from=base-g.items.reduce((a,o)=>a+height(o),0);
      if(eat){caption('少一件。')}}
    g.done=false
  }
  function impacts(o,i,y){
    session?.result('press');
    o.broken=true;g.crack=.052+hardness[o.i]*.087;
    const n=o.i,metal=n===2||n===4;
    const colors=n===3?['#bbbbae','#888875','#656c63','#c7bba1']:metal?['#aeb5b0','#fab741','#e69635']:['#f7d788',hues[n],'#ede1c4'];
    const amount=n===3?75:metal?45:19;
    for(let d of [-1,1])scatter(mid+d*78,y,colors,amount/2,(.77+hardness[n]*.6));
    hit(['can','crumple','iron','crack','lever'][n]);pulse(.47+hardness[n]);mood(.41+.4*g.force);
    ring(mid,y,metal?'#ffe8b8':'#f4dbb6',125);
    if(n===4)secret('timecard','今天免打卡。')
  }
  function onBottom(){
    if(g.items.length)session?.result('crush');
    g.done=true;g.impact=time;hit('drop');pulse(.75);
    if(!g.items.length){
      if(++g.empty>=2){g.empty=0;g.stamp=1;secret('clock','顺便帮我压个东西。')}
      else caption('空气也很急？')
    }else if(g.items.length===3)caption('现在都一样急了。');
    else caption('急件，已压缩。');
  }
  function update(dt){
    const h=hand?.kind==='ram'?hand:null;
    const boost=g.auto||g.boost||h?.dy>120||raging();
    const active=g.auto||!!h;
    if(g.chewing>0&&time>g.chewing){
      session?.result('press');
      g.chewing=0;scatter(795,398,[hues[g.snack.i],'#eedab5']);pulse(.53);hit('bite')
    }
    if(g.crack>0&&!quiet&&active)g.crack-=dt;
    else if(active&&!g.done){
      g.force=clamp(g.force+dt*(boost?1.87:.68));
    }else if(!active)g.force=max(0,g.force-dt*2.35);
    if(g.done&&time-g.impact>.21)g.auto=false;
    const F=clamp(g.force);
    const rawHeight=g.items.reduce((t,o)=>t+heights[o.i],0);
    let touch=clamp((297-rawHeight)*.0017,.023,.35);
    let load=clamp((F-touch)/(1-touch));
    let y=base;
    for(const [idx,o] of g.items.entries()){
      const hard=hardness[o.i],ratio=clamp(load/(.29+hard*.76));
      const flex=o.i===3?.086:o.i===2?.17:.62;
      let crush=ratio<.78?flex*ratio:lerp(.78*flex,1,smooth((ratio-.78)/.22));
      if(ratio>.845&&!o.broken&&active)impacts(o,idx,y-height(o)*.6);
      if(o.broken)crush=max(crush,1);
      // Cardboard springs back further than the permanent creases in tin.
      if(active)o.buckled=max(o.buckled,crush*(o.i===1?.41:o.i===3?.01:.79));
      o.amount=lerp(o.amount,max(crush,o.buckled),1-Math.exp(-dt*(o.broken?48:22)));
      y-=height(o)
    }
    if(active&&F>=1&&!g.done)onBottom();
    const stop=g.items.length?y:base;
    g.y=lerp(min(stop-12,193),stop,clamp(F/(g.items.length?touch:1)));
    if(F===0&&g.done){
      g.done=false;g.boost=false;
      if(g.items.length){
        g.coffee=time+1.38;g.toss=g.items[0].i;g.items=[];g.empty=0;releaseMood();
        aHint('点底座选下一批。也可以让它空压两次。')
      }else if(g.stamp){g.stamp=0;add(4)}
    }
    if(sound)foley.motor(active&&!g.done?.22+.66*F:0);
    defined('action',g.done?'flat':active?'pressing':F?'retract':'idle');
    defined('load',Math.round(g.force*100));defined('items',g.items.map(o=>o.i).join(''));
  }
  function object(o,y){
    const n=o.i,h=height(o),f=o.amount,w=[62,107,93,108,85][n]+f*16;
    at(mid,y,0,()=>{
      if(n===0){
        const kink=3+f*35;
        const d='M-'+(w-8)+' '+(-h)+'H'+(w-8)+'L'+w+' '+(-h*.82)+'l-'+kink+' '+h*.27+'L'+w+' -4H-'+w+'L-'+(w-kink*.8)+' '+(-h*.48)+'Z';
        cut(path(d,u(-w,2*w,'#6d2717','#f5ad72','#e16632','#bc4120','#672c26'),'#311d16',2),()=>{
          for(let i=0;i<4;i++)path('M-'+w+' '+(-h*.3+i*3)+'l'+w*2+' -33v5l-'+w*2+' 33Z','#ffe8af55');
          if(h>48&&!work)label(tags[n],0,-h*.55,21,'#ffecd0',900,'center',song);
          for(let i=0;i<7*f;i++){
            const y=-h*(.15+.1*i);
            path('M-'+w+' '+y+'l'+w+' -6 '+w+' 5 -64 9Z',v(y-6,14,'#361b15ae','#f9d5af7c'))
          }
        });
        for(let y of [-h,0])rect(-w,y-4,2*w,7,v(y-4,7,'#bab4a9','#f6f4d7','#727579'),3,'#373b3e');
      }else if(n===1){
        const h2=h/2;
        path('M-'+w+' 0l-'+(4+f*24)+' -'+h2+'L-'+w+' -'+h+'H'+w+'l'+(4+f*24)+' '+h2+'L'+w+' 0Z',
          v(-h,h,'#e9ba79','#a76636','#d39c59','#8c5d37'),'#50301a',2);
        rect(-19,-h,38,h,'#e9bc77ad');
        rect(-w,-h,w*2,9,'#e6b173',2,'#83532c');
        if(h>40){
          rect(-w+13,-h+17,100,31,'#f4ddb5',2);
          if(!work)label(tags[n],-w+63,-h+33,18,'#713120',750,'center');
          label('↑↑',w-42,-h*.47,25,'#4d301e',900,'center')
        }
        line('M-'+(w+f*14)+' -'+h2+'h'+(2*w+f*32),'#6838158a',1+4*f)
      }else if(n===3){
        rect(-w,-h,2*w,h,v(-h,h,'#c2c0aa','#8e938b','#6d7067'),3,'#44483e',2);
        texture(-w,-h,2*w,h,.63);
        if(!work&&h>59)label(tags[n],0,-h/2,24,'#464942',900,'center');
        for(let k=0;k<floor(f*105);k++){
          const x=-97+(k*37)%192;
          line('M'+x+' -'+h+'l-8 '+(h*.31)+' 13 '+(h*.34)+' -17 '+(h*.36),'#3f443e',2)
        }
      }else{
        rect(-w,-h,2*w,h,v(-h,h,hues[n],'#40504d','#222d2c'),6,'#141913',3);
        if(h>38){
          rect(-w+12,-h+10,2*w-24,h-20,'#ced5bd37',4,'#19251f',2);
          oval(-w+42,-h/2,18,18,'#212920','#bbbfb1',3);screw(-w+42,-h/2,f*25);
          if(!work)label(tags[n],25,-h/2,18,'#fff2c7',700,'center');
          if(n===4){rect(-46,-h-16,92,22,'#ece4bf');rect(-27,-h-7,54,2,'#333')}
        }
        if(f>.05)line('M-'+w+' -'+h*.64+'l61 '+h*.2+' 12 -12 92 11','#161d20',5)
      }
    })
  }
  function frameArt(){
    for(const x of [270,634]){
      rect(x-24,122,48,404,u(x-24,48,'#283231','#e5e4d3','#555e5b','#192325','#87908a'),6,'#192424',3);
      for(let i=0;i<26;i++)rect(x-19,i*13+161,i%5===0?14:8,1.7,'#17221f');
    }
    rect(209,81,492,88,v(81,88,'#f8b259','#b55524','#7a381a'),14,'#472817',4);
    rect(229,92,447,57,v(92,57,'#3e4946','#26302e'),7,'#8c5a37',3);
    for(let x of [246,657])for(let y of [107,135])screw(x,y,x+y);
    striped(277,105,81,30,'#e69d44');striped(542,105,81,30,'#e69d44');
    
    rect(214,492,489,55,v(492,55,'#a99b77','#444b42','#151c1c'),8,'#161916',3);
    striped(274,504,353,21,'#efa848');screw(244,516,1);screw(672,515,.2)
  }
  const fixture=baked(539,518,()=>at(-184,-60,0,frameArt),1.65);
  function render(){
    mat(mid,591,348,65);
    c.drawImage(fixture,184,60,539,518);
    label(work?'P / 06':'急件处理处',452,120,23,'#f9e8b8',750,'center',song);
    let y=base;
    for(const [idx,o] of g.items.entries()){
      const bob=(idx===g.items.length-1&&g.load>0)?clamp(1-(time-g.load)/.19):0;
      object(o,y-43*bob**2);y-=height(o)
    }
    const z=g.y;
    rect(394,158,116,z-155,u(394,116,'#222827','#c3c9c2','#fff6d9','#505955','#202823','#838a80'),3,'#1e2724',3);
    rect(315,z-39,274,40,v(z-39,40,'#adb3a1','#495953','#171f20'),4,'#202925',2);
    striped(326,z-32,251,19,'#ed9e46');rect(316,z-5,271,5,'#e1d1aa');
    if(!g.items.length&&g.force<.03&&!work){
      label('从下方放入急件',mid,345,19,'#fff0cf',650,'center')
    }
    for(let i=0;i<4;i++)iconButton(286+i*111,574,100,(work?'':'+ ')+names[i],g.items.some(o=>o.i===i));
    const F=g.force;
    at(772,198,0,()=>{
      shadow(4,9,8,()=>oval(0,0,60,60,'#292d2a'));
      oval(0,0,60,60,v(-60,120,'#bac4bc','#374447'),'#172224',4);
      oval(0,0,50,50,'#f2e6bd','#252c27',4);
      for(let i=0;i<13;i++)at(0,0,(i-6)*.29,()=>rect(-1.6,-43,3.2,9,i>8?'#c4502c':'#3d4b40'));
      at(0,0,-1.76+3.52*F+sin(time*91)*F*.052,()=>path('M-4 10L0 -42 4 10Z','#bd3619'));
      screw(0,0,1);label('MPa',0,23,14,ink,700,'center',mono)
    });
    const yy=313+F*153;
    line('M687 492L747 '+yy,'#16211c',23);line('M687 492L747 '+yy,'#b5ab92',13);
    oval(687,491,23,23,'#384341',ink,3);screw(687,491,1+F*4);
    shadow(3,6,7,()=>oval(747,yy,39,39,glow(733,yy-17,55,'#ffdfb3','#ff5631','#c13213','#791b12'),'#421e11',3));
    line('M725 '+(yy-13)+'q4 -10 13 -11','#ffe9d1',4);
    const taking=g.chewing>time;
    const arm=F>.02;
    if(taking){
      const p=clamp(1-(g.chewing-time)/.35);
      at(lerp(mid,808,p),lerp(g.from,439,p)-107*sin(p*PI),p*.4,()=>at(-mid,0,0,()=>object(g.snack,0)),1-.78*p)
    }
    const jump=quiet?0:clamp(min((time-rageAt)*6,(1.23-time+rageAt)*4));
    character(816-141*jump,421+jump*(yy-524),.83,pet()?{goggles:true}:{goggles:true,dy:arm?.6:0,arm:arm?1:.23,
      jaw:taking?.8:F*.3,grab:arm?.9:0,sweat:F>.52,tilt:arm?-.1+F*.2:.025,smile:g.coffee>time?1:0});
    if(g.coffee>time&&g.items.length===0){
      const q=clamp((g.coffee-time)/1.38),x=lerp(936,mid,clamp((q-.7)/.3));
      at(x,551-95*sin(clamp((q-.7)/.3)*PI),.07,()=>{
        rect(-78,-5,156,14,hues[g.toss],4,'#303531',2);
        if(q<.7)at(-4,-9,.13,mug,.49);
      });
      if(q<.7&&g.toss===2&&special!=='coaster')secret('coaster','正好缺个杯垫。')
    }
  }
  function over(x,y){
    if(y>543&&y<609&&x>227&&x<679)return 'tray';
    if(hypot(x-772,y-198)<64)return 'gauge';
    if(x>=670&&x<801&&y>265&&y<523)return 'ram';
    if(x>304&&x<600&&y>g.y&&y<494)return 'take';
    if(x>=216&&x<687&&y>=80&&y<543)return 'ram';
    return ''
  }
  function down(h){
    if(h.kind==='tray'){add(clamp(Math.round((h.x-286)/111),0,3));return}
    if(h.kind==='take'){pop(false);return}
    if(h.kind==='gauge'){g.auto=true;hit('lever');return}
    if(h.kind==='ram')hit('lever')
  }
  function key(code){
    if(code==='Backspace')pop(true);
    else if(code==='Delete'&&!g.auto){g.items=[];g.boost=false;hit('can');caption('先都放一边。')}
    else g.auto=true
  }
  return {initial,update,render,over,down,key,space:()=> 'ram',busy:()=>!!(g.auto||g.force||g.coffee>time),
    rage(){if(g.items.length===0)add(2);g.auto=true},
    up(h){if(h.kind==='ram'&&!g.done&&time-h.start<.16)g.auto=true}};
}

;
function bubbleScene(){
  const box={left:166,right:805,top:89,bottom:598};
  const points=[[386,182,68],[523,166,51],[669,166,71],[247,301,53],[381,325,66],[542,319,86],
    [712,324,63],[256,439,66],[393,467,57],[514,486,54],[640,470,61],[743,519,38],
    [342,555,31],[578,562,26],[778,226,25],[479,237,23]];
  const lines=['在吗？','收到？','方便吗','？','回一下','进度呢？','人呢','看一下','急！','好了吗','再催下','@你','…','？','!','…'];
  const colors=['#a4e5de','#f1ce9a','#e7b5cc','#99caf6','#bebcf4'];
  function initial(){
    const items=points.map(([x,y,r],id)=>({x,y,r,id,homeX:x,homeY:y,vx:0,vy:0,phase:id*.87}));
    return {items,pending:[],pings:0,streak:0,last:-3,alone:-1,helmet:0,exhale:0,bell:0,lip:0,sweep:-1,quietAt:-1,tail:-1}
  }
  const nearest=(x,y)=>g.items.find(b=>hypot(x-b.x,y-b.y)<=b.r+4);
  function queue(b,delay,chain){
    if(!b||g.pending.some(p=>p.id===b.id))return;
    g.pending.push({id:b.id,due:time+delay,chain})
  }
  function pop(b,force,chain=0){
    const index=g.items.indexOf(b);if(index<0)return;
    g.items.splice(index,1);g.pending=g.pending.filter(x=>x.id!==b.id);
    g.streak=time-g.last<.37?g.streak+1:1;g.last=time;
    const tint=colors[b.id%5];
    const wave=force>.8?239:153;
    bubblePhysics.wave(g.items,b.x,b.y,wave,117+force*334);
    ring(b.x,b.y,tint,b.r*(1.2+force),.35);
    if(force>.76)ring(b.x,b.y,'#f5fdff',b.r*.96,.22);
    scatter(b.x,b.y,[tint,'#ddf4ff','#98c6e0'],force>.76?15:7,.43+force*.36);
    hit(b.r>70?'deep':'pop',.58+force*.4);
    pulse(force>.76?.58:.16);mood(.175+force*.14);
    if(chain>0){
      for(const other of g.items){
        const d=hypot(b.x-other.x,b.y-other.y);
        if(d<b.r+other.r+92)queue(other,.041+d*.00045,chain-1)
      }
    }
    session?.result(g.items.length?'pop':'silent');
    if(g.items.length===1)g.alone=time;
    if(g.items.length===0){
      g.quietAt=time;g.alone=-1;caption('终于没人找我了。',2);releaseMood();
      aHint('安静了。想再捏一轮，点桌铃。',120);
    }
    if(g.streak>=5&&g.tail<time&&g.items.length)g.tail=time+.58
  }
  function update(dt){
    const h=hand?.kind==='orb'?hand:null;
    const held=g.items.find(b=>b.id===h?.idOrb);
    const moving=g.items.filter(b=>!h?.drag||b!==held);
    bubblePhysics.step(moving,dt,box);
    if(held&&h?.drag){
      held.x=clamp(mouseX,123,1033);held.y=clamp(mouseY,111,584);held.vx=held.vy=0;
    }
    if(g.items.length===1&&g.alone>0&&time-g.alone>3.45){
      g.alone=-1;secret('read','你不回，我也不回。');g.exhale=time+2.5
    }
    for(const e of g.pending.slice()){
      if(e.due>time)continue;
      g.pending=g.pending.filter(p=>p.id!==e.id);
      const b=g.items.find(t=>t.id===e.id);if(b)pop(b,.83,e.chain)
    }
    if(g.morsel&&time>=g.morsel.end){
      const b=g.items.find(b=>b.id===g.morsel.id);
      if(b){b.x=806;b.y=380;pop(b,.71);hit('bite')}
      g.morsel=null
    }
    if(g.quietAt>0&&time-g.quietAt>2.1&&g.quietAt>g.last-.1&&g.helmet<time)g.streak=0;
    defined('items',g.items.length);defined('action',!g.items.length?'silent':g.pending.length?'chain':h?.drag?'merge':h?'pinch':'idle')
  }
  function orb(b,pressure,ghost=false){
    const tint=colors[b.id%colors.length];
    const squash=1-.18*pressure,scale=b.r*(1+.27*pressure);
    const breathe=quiet?0:.018*sin(time*2.6+b.phase);
    at(b.x,b.y,0,()=>{
      if(!ghost)mat(4,92,93,24);
      const body=oval(0,0,98,98,glow(-37,-42,142,'#f7fbff84',tint+'8d','#1e466bd9','#315771f2',tint+'e6'),tint,2.9);
      cut(body,()=>{
        oval(12,10,112,105,glow(20,38,112,'#0d224574','#fff0',tint+'80'));
        path('M-87 -34Q-54 -102 13 -87Q-19 -72 -49 -42Z','#fffff830');
        path('M-40 83Q57 94 86 -9Q86 86 -40 83Z',tint+'cb');
        line('M-89 0Q-80 -65 -25 -81','#fffffbb2',4);
        at(-52,-62,-.6,()=>oval(0,0,21,7,'#fffef5ce'));
        oval(-26,-77,6,5,'#ffffffbd');
        line('M45 75Q73 62 82 31','#fff9e79d',4);
        if(ghost)return;
        if(work){
          for(let i=-1;i<=1;i++)oval(i*34,0,8,8,'#fffdf1');
        }else{
          const text=lines[b.id];
          shadow(1,3,5,()=>label(text,0,6,text.length>=4?33:text.length>1?38:49,'#fffdf1',800,'center'), '#0b1b39c9')
        }
      });
      if(pressure>0){
        oval(0,0,33,33,glow(0,0,33,'#0d25483b','#ffffff49','#edf8fe00'));
        const arc=new Path2D();arc.arc(0,0,105,-PI/2,TAU*pressure-PI/2);shape(arc,null,'#ffe5b6',7)
      }
      if(!ghost&&!work&&b.r>50&&b.id%2===0){
        oval(64,-71,22,22,'#e76142','#f59975',2);
        label(b.id===2?'9+':'1',64,-71,22,'#fff2d9',750,'center',mono)
      }
    },scale/100*(1+breathe),scale/100*(squash-breathe))
  }
  function bell(){
    at(943,546,sin(time*51)*clamp(g.bell-time)*.15,()=>{
      mat(0,32,109,24);oval(0,21,84,24,'#141f25','#7b8a86',2);
      rect(-7,-53,14,27,'#bc9b5e');oval(0,-52,27,9,'#cf9a46',ink,3);
      path('M-69 10Q-67 -42 0 -42Q67 -42 69 10Q4 37 -69 10Z',
        u(-70,140,'#825927','#f7d883','#b3833b','#765632','#f9c56e'),ink,3);
      line('M-52 -8q13 -23 41 -23','#fff7cd',4);
      if(!work)label('再来',0,1,18,'#36291c',800,'center')
    });
  }
  function render(){
    const h=hand?.kind==='orb'?hand:null,helmet=g.helmet>time;
    const t=clamp((g.tail-time)/.58);
    const empty=!g.items.length;
    if(empty&&!work&&time-g.quietAt>.45){
      at(466,325,-.06,()=>{
        shadow(4,7,12,()=>rect(-178,-88,356,176,'#151e25',13));
        rect(-178,-88,356,176,v(-88,176,'#fbf0cf','#e8d9bd'),13,'#d9c7a4');
        label('消息免打扰',0,-24,29,'#222f37',900,'center',song);
        label('已读。明天再回。',0,28,20,'#526360',550,'center');
      })
    }
    const relaxed=empty||helmet||g.exhale>time;
    const b=pet()?{}:{sweep:t,arm:relaxed?.02:g.streak>=3?1:.24,grab:t,blink:helmet,
      press:empty&&!raging()?.46:0,smile:relaxed?1:0,tilt:relaxed?.14:-.06,
      jaw:g.lip>time?.78:0,tail:t*.52,sweat:!empty&&g.items.length>10,open:clamp(g.streak*.13)};
    character(815,385+10*sin(t*PI),.84,b);
    for(const o of g.items){
      if(o.id===h?.idOrb)continue;
      if(g.morsel?.id===o.id){
        const p=clamp(1-(g.morsel.end-time)/.22);
        orb({...o,x:lerp(o.x,804,p),y:lerp(o.y,379,p)-47*sin(p*PI),r:o.r*(1-.66*p)},0)
      }else orb(o,0)
    }
    const held=g.items.find(x=>x.id===h?.idOrb);
    if(held)orb(held,h.drag?0:charge());
    if(helmet)orb({id:0,x:916,y:345,r:125,phase:0},0,true);
    bell()
  }
  function over(x,y){
    if(hypot(x-943,y-546)<81)return 'bell';
    if(nearest(x,y))return 'orb';
    return ''
  }
  function down(h){
    if(h.kind==='bell'){
      if(g.items.length){g.bell=time+.76;g.lip=time+.31;hit('iron',.48);bubblePhysics.wave(g.items,780,435,570,768);
        if(++g.pings>=3){secret('ding','催我？先催你。');g.helmet=time+1.58}}
      else{g=initial();hintUntil=until=0;hit('pop');g.bell=time+.66}
      return
    }
    const b=nearest(h.x,h.y);if(!b)return;
    h.idOrb=b.id;h.edge=hypot(h.x-b.x,h.y-b.y)>.61*b.r;
  }
  function move(h,x,y){
    if(h.kind!=='orb'||h.maxD<16)return;
    if(!h.swept&&!h.drag&&(time-h.start>.21||h.edge&&h.speed<660))h.drag=true;
    if(h.drag)return;
    h.swept=true;
    for(const o of bubblePhysics.sweep(g.items,x,y,mouseX,mouseY,5))pop(o,.46)
  }
  function up(h){
    if(h.kind!=='orb'||h.swept)return;
    const o=g.items.find(t=>t.id===h.idOrb);if(!o)return;
    if(h.drag){
      if(mouseX>797&&mouseY<484){g.helmet=time+3.2;secret('helmet','隔音还不错。');hit('deep');o.x=o.homeX;o.y=o.homeY;return}
      const dest=g.items.find(a=>a!==o&&hypot(a.x-mouseX,a.y-mouseY)<a.r+o.r*.58);
      if(dest){
        g.items.splice(g.items.indexOf(o),1);dest.r=min(99,hypot(dest.r,o.r));
        ring(dest.x,dest.y,'#f6ddb3',dest.r);hit('deep');mood(.15);
        if(dest.r>89)secret('merged','九十九条，算一条。');
      }
      return
    }
    const p=charge();pop(o,.34+.75*p,p>.77?6:p>.42?1:0)
  }
  function sweep(){
    g.tail=time+.65;
    for(const o of g.items)queue(o,(820-o.x)/1670+.055,0)
  }
  return {initial,update,render,over,down,move,up,
    cancel(){const o=g.items.find(b=>b.id===hand?.idOrb);if(o&&hand.drag){o.x=o.homeX;o.y=o.homeY}},
    busy:()=>g.pending.length||g.tail>time||g.helmet>time||g.bell>time,space(){
      const b=g.items[0];if(!b)return 'bell';mouseX=b.x;mouseY=b.y;return 'orb'
    },
    key(code){
      const b=g.items[0];if(!b){g=initial();hintUntil=0;return}
      if(code==='Delete')sweep();
      else{if(code==='Backspace'){g.lip=time+.245;g.morsel={id:g.items.reduce((a,b)=>a.x>b.x?a:b).id,end:time+.22};hit('snap',.5)}
        else pop(b,.4)}
    },rage:sweep}
}

;
function aim(){
  if(hand?.kind!=='paper')return '';
  const {dx,dy,rubs}=hand,ax=abs(dx),ay=abs(dy);
  if(rubs>=2)return 'ball';
  if(!work&&dy>40&&dy>ax*.76)return 'grind';
  if(ax>22||ay>32)return dx<0||dy< -ax?'tear':'feed';
  return 'stamp';
}
function loosePaper(){
  const drag=hand?.kind==='paper',dir=aim(),h=drag?hand:null;
  const dx=h?.dx||0,dy=h?.dy||0,mag=hypot(dx,dy);
  const jump=stamp?max(0,1-(time-stamp.t)/.18):0;
  let x=px+clamp(dx*.66,-205,222),y=py+clamp(dy*.69,-152,168);
  let a=angle+clamp(dx*.0008,-.22,.22)+jump*.05,s=1;
  if(dir==='stamp')s-=.047*charge();
  if(dir==='grind'){x=lerp(x,505,.77);a*=.34}
  if(dir==='feed')s-=.28*clamp(mag/242);
  if(dir==='ball'){x=px+dx*.74;y=py+dy*.78;s=1-.105*min(5,h.rubs)}
  return {x,y,a,s,mag};
}
function start(type,p=1,pos=loosePaper()){
  if(!ready())return;
  until=0;hintUntil=0;
  const durations={tear:.66,feed:1.02,ball:.85,grind:2.35,bust:.68};
  action={type,p,pos,t:0,elapsed:0,duration:durations[type],stage:0};
  if(type==='grind'){hit('lever');aHint('按住橙色手柄，加速粉碎')}
  if(type==='tear'){hit('tear');pulse(.88);burst(px,py,42,1)}
  if(type==='ball')hit('crumple');
  if(type==='feed')hit('snap',.6);
  stage.dataset.action=type;
}
function doStamp(x,y,energy){
  if(!ready())return;
  const n=marks.length,full=energy>.82||n>=4;
  let lx=clamp(x-px,-113,125),ly=clamp(y-py,-147,149);
  if(n&&hypot(lx-marks[n-1].x,ly-marks[n-1].y)<20){
    lx+=rand(-39,39);ly+=rand(-32,32);
  }
  if(full){lx=0;ly=0}
  const m={x:lx,y:ly,rot:rand(-.45,.23),scale:full?2.05:1+energy*.55};
  marks.push(m);
  stamp={t:time,x:px+lx,y:py+ly,m};stage.dataset.marks=marks.length;
  burst(stamp.x,stamp.y,full?68:25,full?1.25:.68,'ink');hit('stamp',full?1:.67);pulse(full?1.48:.66);
  blink=time+.145;
  if(!full&&!work)aHint('连点盖穿  ·  也可以按住蓄力',1.4);
  if(full)start('bust',1,{x:px,y:py,a:angle,s:1});
  else if(n===2)secret('approved','这章盖得，比审批快。')
}
function finish(){
  const a=action;
  action=null;hintUntil=0;
  const returns={tear:'拼回去？我不干。',grind:'碎得挺均匀。',feed:'第十二版，纸有点老。',ball:'揉完，顺口多了。',bust:'这次我替你签字。'};
  session?.result(first?'done':'draft');
  first=!first;enter=time;arrival=first?1:-1;marks=[];stamp=null;
  stage.dataset.page=first?'1':'12';stage.dataset.action='idle';stage.dataset.marks='0';
  if(!first&&!work){
    ended=true;
    document.body.classList.add('ended');
    stage.dataset.page='done';
    burst(489,306,75,1.34);
  }
  if(first)caption(returns[a.type],1.12);
  else caption(['现在是第零版。','没稿了。下班。','彻底没有修改意见了。'][floor(rand(0,3))],2.55);
  eye=time+.41;hit('drop',.42);
}
function advance(dt){
  if(!action)return;
  const a=action;
  if(freeze>0&&!quiet){freeze-=dt;return}
  a.elapsed+=dt;
  a.t=clamp(a.t+dt*(a.type==='grind'?1+power*1.58:1)/a.duration);
  const t=a.t;
  if(a.type==='grind'){
    // The thicker taped section catches briefly. Pulling the handle powers through it.
    if(t>=.48&&!a.caught){
      a.caught=true;freeze=.106*(1-power);hit('lever',.81);pulse(.52);
      burst(590,587,26,.68,'paper',114);
    }
    if(t>=.546&&!a.ripped){
      a.ripped=true;hit('tear');pulse(.81+power*.46);
      burst(586,588,48,1.08,'paper',152);
    }
    if(t>.135&&t<.93){
      if(a.stage===0){a.stage=1;hit('tear',.65);pulse(.5);caption('这回，逐字处理。',1.05)}
      // Emit strips with mass proportional to the distance already fed.
      const want=floor((t-.135)*147);
      for(;a.stage<want;a.stage++)burst(rand(347,663),626,1,.5,'strip');
      if(!quiet)impulse=max(impulse,.09+power*.27);
    }
    if(t>.93&&a.stage<222){a.stage=222;hit('snap');pulse(.83);burst(505,598,62,1.12)}
  }else if(a.type==='feed'||a.type==='ball'){
    if(!a.stage&&t>=.34){
      a.stage=1;hit('bite');pulse(1.06*a.p);freeze=.043;burst(mouthX+14,mouthY,52,a.p,'paper',-131)
    }
    if(a.stage===1&&t>.65&&a.p>.78){
      a.stage=2;hit('tear');pulse(.78);burst(mouthX+10,mouthY,34,1,'paper',-145)
    }
  }else if(a.type==='tear'&&a.stage===0&&t>.18){
    a.stage=1;hit('snap');pulse(.72);burst(px,py+140,62,1.2,'paper',-57)
  }else if(a.type==='bust'&&a.stage===0&&t>.23){
    a.stage=1;hit('tear');pulse(1.4);freeze=.05;burst(px,py,146,1.96)
  }
  if(t>=1)finish()
}
// Ragged fracture grows down the page as tension rises. Both halves retain the ink.
const seam=(()=>{const r=sequence(873);return Array.from({length:85},(_,i)=>sin(i*.15)*11+r()*14-7)})();
function ripping(progress,fly){
  const n=floor(80*progress),pivot=n*5-199;
  const edge=new Path2D();edge.moveTo(seam[0],-199);
  for(let i=1;i<=n;i++)edge.lineTo(seam[i],i*5-199);
  at(px,py,angle,()=>{
    // Only the separated area stretches outwards. The intact part stays pinned.
    if(progress<1)cut(rect(-174,pivot-.4,460,210-pivot),face);
    for(const side of [-1,1]){
      const mask=new Path2D(edge);
      mask.lineTo(301*side,pivot);mask.lineTo(301*side,-212);
      mask.lineTo(seam[0],-212);mask.closePath();
      at(side*fly*213,fly*fly*330+(side===1?-82:42)*fly,side*fly*.72,()=>{
        c.globalAlpha=1-smooth(clamp((fly-.35)/.65));
        const skew=side===1?-.062:.206;
        c.transform(1,0,skew,1,-pivot*skew,0);
        cut(mask,()=>{
          face();shape(edge,null,'#fffae4',6);shape(edge,null,'#b5a990',1.25);
          if(!work)rect(side<0?-40:0,-193,40,388,u(-38,76,'#fff0','#fff5cf88','#4d392218','#fff0'));
        });
      });
    }
  });
}
function face(){
  if(!work){documentFace();return}
  rect(-151,-176,302,352,v(-176,352,'#f9efd3','#bfc2aa'),8,'#f8efd5',4);
  rect(-122,-139,244,7,'#60685c');
  label(first?'V.01':'V.12',0,-65,83,first?'#376553':'#a66435',700,'center',mono);
  for(let i=0;i<4;i++)rect(-119,18+i*29,182+i%2*51,10,'#7f8879');
  if(marks.length)at(3,24,-.22,()=>{
    rect(-113,-42,226,92,null,5,'#a85131',12);
    line('M-71 4h142','#a85131',13);
  },1+.1*marks.length)
}
function paper(){
  if(action){
    const {type,t,p,pos}=action;
    if(type==='tear'){ripping(lerp(clamp((pos.mag||165)/162),1,clamp(t/.14)),t);return}
    if(type==='bust'){
      if(t<.254)at(px,py,angle,face,1-.2*t);
      return
    }
    if(type==='grind'){
      const pull=clamp(t/.14),infeed=clamp((t-.14)/.79);
      if(t<.94)cut(rect(130,-50,785,slot+50),()=>{
        at(lerp(pos.x,500,pull)+sin(t*140)*2,lerp(pos.y,slot-ph/2,pull)+infeed*ph,
          lerp(pos.a,0,pull)+sin(t*160)*.006,()=>{
            shadow(4,8,9,face);
            for(let i=-146;i<160;i+=27)rect(i,-198,17,396,u(i,17,'#342a2100','#6853371a','#fff7ca2b','#392a1600'));
          },1-.12*pull,1);
      });
      return
    }
    // Draw flight before the snout, then let the two jaws trap the remains.
    if(t<.32)meal();
    return
  }
  const {x,y,a,s,mag}=loosePaper(),dir=aim();
  if(dir==='tear'){ripping(clamp(mag/162,.12,.99),0);return}
  if(dir==='ball'){ball(x,y,48*s+18,time*3+hand.dx*.009);return}
  const e=clamp((time-enter)/.28),lift=hand?.kind==='paper'&&mag>9?7:0;
  const q=(1-e)**2;
  at(x+q*148*arrival,y-q*38,a+q*.13,()=>{
    c.globalAlpha=1-q;
    if(work)face();else shadow(4+lift,6+lift,7+lift,face,'#13100e87');
    if(dir==='stamp'){
      const x=clamp(hand.x-px,-110,112),y=clamp(hand.y-py,-142,142);
      const t=charge();oval(x,y,48,48,glow(x,y,48,'#6b220a57','#57211700'));
      let p=new Path2D();p.arc(x,y,35,-PI/2,TAU*t-PI/2);
      shape(p,null,t>.82?'#c72910':'#d66421',8);
      if(t>.82)label('松手',x,y,20,'#ac2912',850,'center');
    }
  },s*(1+.03*q));
}
function meal(){
  const {pos,type,t,p}=action;
  const f=1-(1-clamp(t/.34))**2,g=clamp((t-.36)/.47);
  if(g===1)return;
  const x=lerp(pos.x,mouthX+19,f)+g*55,y=lerp(pos.y,mouthY-6,f)-sin(f*PI)*104+sin(t*31)*g*(1-g)*95;
  const size=(1-g)*lerp(pos.s,.5,f);
  if(type==='ball')ball(x,y,(1-g)*49,3*t);
  else at(x,y,pos.a+f*.13+sin(t*31)*.38*g*p,face,size,size*(1-.52*f));
}
function sealDown(){
  if(!stamp||work)return;
  const u=(time-stamp.t)/.235;
  if(u>1)return;
  at(stamp.x+u*u*39,stamp.y-u*u*119,stamp.m.rot,()=>{
    c.globalAlpha*=1-u*u;
    shadow(5,7,8,()=>rect(-68,-20,136,56,'#60251a',5));
    rect(-68,-29,136,57,v(-29,57,'#ce8752','#813b1c','#a86535'),7,'#532616',2);
    oval(0,3,27,19,'#461e0f');
    oval(0,-12,23,29,'#773720');
    oval(0,-26,35,28,glow(-10,-40,43,'#ffcb80','#943b1a','#381811'),'#6c321b',2);
  },.93+u*.55);
}

function paperScene(){
  function update(dt){
    advance(dt);power=lerp(power,lever?1:0,1-Math.exp(-dt*(lever?6:11)));
    const on=action?.type==='grind';
    if(on&&hintUntil>time)selectedHint=lever?'手柄压到底，松手减速':'按住橙色手柄，加速粉碎';
    if(sound)foley.motor(on?.48+.52*power:0);
    rotor=(rotor+dt*(on?96+power*225:0))%17;
    if(!work&&first&&!action&&time-enter>1.2&&time-enter<1.36&&until<=time)caption('找到了。昨天让你删的那版。',3);
    if(ended&&time-enter>=.54&&time-enter-dt<.54){hit('stamp');pulse(.64)}
  }
  function render(){
    if(!work)shredder();
    else at(493,338,-.14,()=>{
      rect(-165,-180,315,374,'#b59d70',12);rect(-154,-173,310,355,'#f9efd5',12);
      rect(155,-100,26,62,'#d18551',4)
    });
    if(ended)offDuty();else paper();
    const view=c.getTransform();
    character(mouthX,mouthY,1,{},()=>{
      if(['feed','ball'].includes(action?.type)&&action.t>=.32)group(()=>{c.setTransform(view);meal()})
    });
    sealDown();
  }
  function over(x,y){
    if(!work&&x>=748&&x<872&&y>550&&y<707)return 'lever';
    if(!work&&x>=253&&x<=748&&y>=550&&y<700)return 'machine';
    if(x>302&&x<676&&y>119&&y<546||!work&&x>=650&&x<753&&y>224&&y<435)return 'paper';
    return ''
  }
  function down(h){
    if(h.kind==='machine'||h.kind==='lever'){
      if(!action)start('grind',1,{x:px,y:py,a:angle,s:1});lever=h.kind==='lever';
    }else hit('drop',.24)
  }
  function move(h){
    const {dx,dy}=h;
    if(h.kind==='lever'&&dy>5)lever=true;
    if(h.kind!=='paper')return;
    const stride=work?33:26;
    if((!h.sign&&abs(dx)>stride)||(h.sign&&(h.old-dx)*h.sign>stride)){
      if(h.sign&&abs(h.old-h.turn)>stride){
        h.rubs++;h.turn=h.old;hit('crumple',min(.93,.25+h.rubs*.14));pulse(.14);
        if(h.rubs>1)burst(px+dx*.7,py+dy*.7,5,.36);
      }
      h.sign=h.sign?-h.sign:Math.sign(dx);h.old=dx
    }
    if((dx-h.old)*h.sign>0)h.old=dx;
    if(aim()==='tear'&&h.maxD>h.fray+34){
      h.fray=h.maxD;hit('tear',.4);pulse(.17);burst(px,py+clamp(h.maxD/160)*290-150,6,.33)
    }
  }
  function up(h){
    if(h.kind!=='paper'||!ready())return;
    const dir=aim(),pos=loosePaper(),p=charge(),force=clamp(.55+pos.mag/310+p*.16,.55,1.3);
    if(h.maxD>185&&pos.mag<35&&h.rubs<2){
      if(++g.tease>=2){start('feed',1.28);secret('snatch','不给？我自己拿。')}
      else{eye=time+.68;caption('都到嘴边了。',1.2);mood(.32)}
      return
    }
    if(dir==='stamp'){mood(.3);doStamp(h.x,h.y,p)}
    else{
      mood(force*.52);start(dir,force,pos);
      if(h.rubs>=5)secret('waste','你在做纸丸子？')
    }
  }
  function key(code){
    const op={Backspace:'feed',Delete:work?'bust':'grind',ArrowLeft:'tear',ArrowRight:'feed',ArrowDown:work?'bust':'grind'}[code];
    if(op){start(op,1.23);mood(.54)}
    else {doStamp(px,py,0);mood(.32)}
  }
  return {initial:()=>({tease:0}),render,update,over,down,move,up,key,busy:()=>!!action,
    space(){mouseX=px;mouseY=py;return 'paper'},rage:()=>start('feed',1.3)}
}

;
const backgrounds={clear:'透明',frost:'磨砂',full:'完整'};
const factories=[potScene,pressScene,bubbleScene,paperScene];
const scenes=factories.map(factory=>factory());
let passthrough=true;
const prefs={work:'clear',play:'full'};
for(const key of Object.keys(prefs)){
  let saved=window.pocketPrefs?.[key];
  if(useLocalPrefs)try{saved=localStorage.getItem('crusher6.'+key)}catch{}
  if(Object.hasOwn(backgrounds,saved))prefs[key]=saved;
}
function resize(){
  viewW=innerWidth;viewH=innerHeight;
  stage.width=Math.round(viewW*min(devicePixelRatio,2));stage.height=Math.round(viewH*min(devicePixelRatio,2));
  if(folded){
    zoom=min(140/425,viewW/425,viewH/313);screenX=viewW/2-925*zoom;screenY=viewH/2-359*zoom
  }else if(work){
    zoom=min(.334,viewW/1120,viewH/620);screenX=viewW/2-600*zoom;screenY=viewH/2-350*zoom
  }else{
    const small=innerHeight<=580||viewW<=825;
    const top=small?55:76,bottom=small?82:112;
    zoom=min(viewW/1144,(max(92,viewH-top-bottom))/554);
    screenX=viewW/2-600*zoom;screenY=top+(viewH-top-bottom)*.5-347*zoom;
  }
  if(scene)draw(0)
}
function cancel(interrupted=true){
  const old=hand;
  if(interrupted&&old&&!pet())scene.cancel?.();
  hand=null;lever=false;
  if(old&&old.id>=0&&stage.hasPointerCapture(old.id))stage.releasePointerCapture(old.id);
  hover=null;stage.style.cursor='default'
}
function audio(on){
  sound=foley.enable(on&&!work);
  $('volume').setAttribute('aria-pressed',String(sound));
  const s=sound?'关闭音效':'开启音效';
  $('volume').title=s;$('volume').setAttribute('aria-label',s)
}
function reset(){
  cancel();foley.stop();ended=false;document.body.classList.remove('ended');
  action=null;marks=[];bits=[];first=false;stamp=null;rings=[];chips=[];
  enter=-1;message='';freeze=hintUntil=impulse=flash=power=elastic=0;until=blink=eye=0;
  shift=false;phase='idle';heat=0;rageAt=relief=-10;
  special='';previous=rewind=null;rewinds=0;g=scene.initial();
  Object.assign(stage.dataset,{page:'12',marks:'0',action:'idle',secret:'',items:'',load:'',undo:'0'});
}
function button(label,title,fn){
  const el=document.createElement('button');el.type='button';el.title=title;el.setAttribute('aria-label',title);
  el.innerHTML=label;el.onclick=()=>{closeMenus();fn();stage.focus({preventScroll:true})};
  return el
}
function menuOpen(){return !$('choices').hidden||!$('backs').hidden}
function closeMenus(){
  $('choices').hidden=$('backs').hidden=true;
  document.body.classList.remove('menu')
}
function popup(id,x,y){
  const node=$(id),was=!node.hidden;closeMenus();
  if(was)return;
  cancel();shift=false;foley.stop();node.hidden=false;document.body.classList.add('menu');
  node.style.left=clamp(x,5,max(5,viewW-node.offsetWidth-5))+'px';
  node.style.top=clamp(y,5,max(5,viewH-node.offsetHeight-5))+'px'
}
function deck(){
  profiles.forEach((p,i)=>{
    const label='<b>'+(i+1)+'</b>'+p.name;
    $('rack').append(button(label,p.title,()=>choose(i)));
    $('choices').append(button(label,p.name,()=>choose(i)))
  });
  for(const [id,title] of Object.entries(backgrounds)){
    $('backs').append(button(title+'<b></b>',title+'背景',()=>setBg(id,true)))
  }
}
function setBg(id,save=false){
  bg=id;
  const key=work?'work':'play';prefs[key]=bg;
  if(save&&useLocalPrefs)try{localStorage.setItem('crusher6.'+key,bg)}catch{}
  document.body.dataset.bg=bg;stage.dataset.bg=bg;
  $('layers').querySelector('span').textContent=backgrounds[bg];
  $('miniLayer').textContent=backgrounds[bg][0];
  for(const b of document.querySelectorAll('.layer')){
    b.title='背景 · '+backgrounds[bg];b.setAttribute('aria-label',b.title)
  }
  [...$('backs').children].forEach((el,i)=>{
    const selected=Object.keys(backgrounds)[i]===bg;
    el.setAttribute('aria-pressed',selected);el.querySelector('b').textContent=selected?'✓':''
  });
  native?.postMessage({mode:folded?'folded':key,bg,save,pass:passthrough});
  resize()
}
function layout(){
  document.body.classList.toggle('native',!!native);
  document.body.classList.toggle('work',work);document.body.classList.toggle('folded',folded);
  $('play').setAttribute('aria-pressed',!work);$('work').setAttribute('aria-pressed',work);
  stage.dataset.mode=folded?'folded':work?'work':'play';
  stage.setAttribute('aria-label',folded?'点一下展开':work?'按住橡皮鳄或拖动道具，右键换场景，Esc 收起':profile.title+'。'+profile.hint);
  document.title=work?'松口气':'烦恼粉碎机 · '+profile.title;
  setBg(prefs[work?'work':'play'])
}
function choose(i){
  if(!profiles[i])return;
  cancel();closeMenus();sceneIndex=i;profile=profiles[i];which=profile.id;scene=scenes[i];backdrop=null;
  reset();defined('scene',which);
  for(const id of ['choices','rack'])[...$(id).children].forEach((el,n)=>el.setAttribute('aria-pressed',n===i));
  $('index').textContent='OFFICE   /   '+profile.number;$('heading').textContent=profile.title;
  $('intro').textContent=profile.intro;
  $('moves').innerHTML=profile.moves.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('');
  $('hotkeys').innerHTML=[['空格',profile.space],['Enter',profile.enter],['⌫',profile.back],['Delete',profile.delete]].map(([a,b])=>'<span><b>'+a+'</b>'+b+'</span>').join('');
  layout()
}
function mode(small){
  closeMenus();work=small;folded=false;audio(false);reset();layout();stage.focus({preventScroll:true})
}
function fold(value){
  if(!work||folded===value)return;
  closeMenus();cancel();shift=false;
  folded=value;layout()
}
function deskPoint(x,y){
  x=(x-screenX)/zoom;y=(y-screenY)/zoom;
  if(work){x=(x-600)/.881+600;y=(y-385)/.881+350}
  if(which==='paper'){x=(x-600)/.85+605;y=(y-350)/.85+405}
  return [x,y]
}
function over(x,y){
  if(folded)return 'wake';
  const prop=scene.over(x,y);
  return (ended?'':prop)||characterHit(x,y)
}
function position(e){
  [mouseX,mouseY]=deskPoint(e.clientX,e.clientY);hover=over(mouseX,mouseY);
  stage.style.cursor=hand?'grabbing':hover?(folded?'pointer':'grab'):'default'
}
function down(kind,id){
  if(hand||!kind||rewind)return;
  if(folded){fold(false);return}
  if(ended&&kind!=='head'&&kind!=='tail')return;
  if(action&&!(action.type==='grind'&&kind==='lever'))return;
  if(!action&&!['head','tail'].includes(kind))remember();
  hand={kind,id,x:mouseX,y:mouseY,dx:0,dy:0,start:time,rubs:0,turn:0,old:0,sign:0,fray:0,maxD:0,speed:0,stamp:performance.now()};
  if(pet())eye=time+.15;else scene.down(hand);
}
function move(e){
  if(hand&&hand.id!==e.pointerId)return;
  const [x,y]=[mouseX,mouseY];position(e);
  if(!hand)return;
  const h=hand,now=performance.now(),d=hypot(mouseX-x,mouseY-y);
  if(d>0){
    h.speed=d*1000/max(now-h.stamp,8);h.stamp=now;
    h.dx=mouseX-h.x;h.dy=mouseY-h.y;h.maxD=max(h.maxD,hypot(h.dx,h.dy));
    if(!pet())scene.move?.(h,x,y)
  }
}
function up(){
  if(!hand)return;
  const h=hand,p=charge();
  if(pet()){
    elastic=clamp(.52+.5*p+h.maxD/210,0,1.5);release=time;blink=time+.12;
    pulse(.6*elastic);hit('snap',.82);mood(.21+p*.57);
    if(h.maxD>84||p>.5)caption(h.kind==='tail'?'这是尾巴，不能撤回。':'你按的是我的工伤。',1.8)
  }else scene.up(h);
  cancel(false)
}
stage.onpointerdown=e=>{
  if(e.button!==0||hand)return;
  e.preventDefault();resume();
  if(menuOpen()){closeMenus();return}
  stage.focus({preventScroll:true});position(e);down(hover,e.pointerId);
  if(hand)stage.setPointerCapture(e.pointerId)
};
stage.onpointermove=move;
stage.onpointerup=e=>{if(e.pointerId===hand?.id){move(e);up()}};
stage.onpointercancel=stage.onlostpointercapture=e=>{if(hand?.id===e.pointerId)cancel()};
stage.onpointerleave=()=>{if(!hand){hover=null;mouseX=455;mouseY=360}};
stage.oncontextmenu=e=>{
  e.preventDefault();if(!folded)popup('choices',e.clientX,e.clientY)
};
$('picker').onclick=e=>popup('choices',e.clientX-15,e.clientY+21);
for(const b of document.querySelectorAll('.layer'))b.onclick=e=>popup('backs',e.clientX-38,e.clientY+24);
$('work').onclick=()=>{if(!work)mode(true)};
$('play').onclick=$('expand').onclick=()=>{if(work)mode(false)};
$('replay').onclick=$('again').onclick=$('miniAgain').onclick=()=>{closeMenus();reset();hit('drop');stage.focus()};
$('volume').onclick=()=>{audio(!sound);hit('lever',.62);stage.focus()};
$('fold').onclick=()=>fold(true);
$('quit').onclick=()=>native?.postMessage('quit');
$('calm').checked=quiet;$('calm').onchange=e=>quiet=e.target.checked;
$('pass').checked=passthrough;$('pass').onchange=e=>{passthrough=e.target.checked;setBg(bg)};
function help(){if(!work){cancel();closeMenus();shift=false;foley.stop();$('manual').showModal()}}
$('help').onclick=help;$('close').onclick=()=>$('manual').close();
$('manual').onclose=()=>stage.focus();
function fullPower(){
  if(hand||rewind||raging()||action||ended)return;
  remember();rage(true)
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||$('manual').open||paused||document.hidden)return;
  if(e.code==='Escape'){
    e.preventDefault();
    if(menuOpen())closeMenus();
    else if(hand)cancel();
    else if(work)fold(true);else mode(true);return
  }
  if(menuOpen()||folded)return;
  if(e.metaKey||e.ctrlKey){
    if(!e.shiftKey&&e.code==='KeyZ'){e.preventDefault();undo()}
    return
  }
  if(e.key==='?'){help();return}
  if(e.code==='KeyR'){reset();return}
  if(hand||rewind)return;
  if(/^Digit[1-4]$/.test(e.code)){choose(+e.code.slice(-1)-1);return}
  if(e.key==='Shift'){shift=true;shiftAt=time;shiftUsed=false;return}
  if(ended||action||e.target.closest?.('button')&&['Space','Enter'].includes(e.code))return;
  if(e.code==='Space'){
    e.preventDefault();down(scene.space(),-1);return
  }
  if(['Enter','Backspace','Delete'].includes(e.code)||which==='paper'&&['ArrowLeft','ArrowRight','ArrowDown'].includes(e.code)){
    e.preventDefault();remember();scene.key(e.code)
  }
});
document.addEventListener('keyup',e=>{
  if(e.code==='Space'&&hand?.id===-1)up();
  if(e.key==='Shift')shift=false
});
function park(){
  stage.dataset.paused='true';
  closeMenus();cancel();shift=false;foley.stop();paused=true;if(work)fold(true)
}
function resume(){stage.dataset.paused='false';paused=false;last=0}
window.addEventListener('blur',park);window.addEventListener('focus',resume);
document.addEventListener('visibilitychange',()=>document.hidden?park():resume());
window.addEventListener('resize',()=>{closeMenus();resize()});
if(native){
  window.deskPark=park;window.deskResume=resume;
  window.deskWake=()=>{fold(false);resume()};
  if(native.drag){
    $('grip').style.pointerEvents='auto';
    $('grip').onpointerdown=e=>{if(e.button===0)native.drag()};
  }
  window.deskProbe=(x,y)=>{
    if(hand||menuOpen()||$('manual').open||!passthrough)return true;
    if(folded)return x>=7&&x<=viewW-4&&y>=3&&y<=viewH-6;
    const node=document.elementFromPoint(x,y);
    if(node?.closest('button,#grip,nav,dialog'))return true;
    return !!over(...deskPoint(x,y))
  }
}
document.documentElement.classList.toggle('embedded',window.top!==window);
work=!!native||location.hash==='#work';deck();choose(0);requestAnimationFrame(frame);
session?.ready();

})();