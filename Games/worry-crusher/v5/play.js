// Simulation uses desk coordinates. In the compact window only the view and hit area change.
let ended=false,first=false,work=false,folded=false,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
let time=0,rotor=0,power=0,lever=false,sound=false;
let action=null,hand=null,hover=null,marks=[],bits=[],impulse=0,flash=0,stamp=null;
let message='',until=0,release=-5,elastic=0,blink=0,eye=0,freeze=0,enter=-1,arrival=0;
let screenX=0,screenY=0,zoom=1,mouseX=455,mouseY=359,viewW,viewH;
const native=window.webkit?.messageHandlers?.desk;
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
  else if(n===2)caption('这章盖得，比审批快。',1.45)
}
function finish(){
  const a=action;
  action=null;hintUntil=0;
  const returns={tear:'拼回去？我不干。',grind:'碎得挺均匀。',feed:'第十二版，纸有点老。',ball:'揉完，顺口多了。',bust:'这次我替你签字。'};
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
    jaw,blink:time<blink||time%4.37<.118||press>.74,anger:clamp(fury+petting+hit+.5*power),
    smile:grinding&&t>.72||time-enter<.35?1:0,open:excited?.86:time<eye?.48:0,
    dx:clamp((mouseX-890)/240,-.75,.72),dy:clamp((mouseY-371)/189,-.8,.64),
    grab:bite?.93*sin((t-.34)/.66*PI):grinding?power*.4:0,
    tilt:(ended?.09:0)+(bite?sin((t-.36)*22)*.178*(1-t)*2:0)+spring*.115+sin(time*2.3)*.018+tail*.15,
    lunge:isMeal?sin(t*PI)*.88:appetite?.37+sin(time*11)*.06:0,fury}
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
function talk(){
  if(work||hand||time>until||!message)return;
  const size=message.length>12?16:18;
  const w=message.length*size+36;
  at(891,177,0,()=>{
    c.globalAlpha=clamp((until-time)*5);
    shadow(3,5,8,()=>rect(-w/2,-24,w,48,'#242921',9));
    rect(-w/2,-24,w,48,'#242921',9,'#f3dcb095',1.3);
    path('M-24 22l6 13 12 -13','#242921');
    label(message,0,0,size,'#fff0cc',600,'center')
  })
}
function desktop(){
  rect(240,79,928,486,glow(598,190,581,'#475951','#283a37','#202c2b'),52,'#a9b2a087',3);
  texture(259,107,875,413,.1);
  at(493,338,-.14,()=>{
    rect(-165,-180,315,374,'#b59d70',12);
    rect(-154,-173,310,355,'#f9efd5',12);
    rect(155,-100,26,62,'#d18551',4);
  });
  if(native){
    for(let i=-1;i<=1;i++)oval(705+i*19,121,5,5,'#f5f1cd7a')
  }
  if(hover==='paper'||hand?.kind==='paper'){
    for(let i=0;i<2;i++)at(672+25*i+sin(time*7)*5,347,0,()=>line('M0 -14l13 14 -13 14','#fed281',7));
  }
}
function draw(dt){
  time+=dt;
  advance(dt);
  power=lerp(power,lever?1:0,1-Math.exp(-dt*(lever?6:11)));
  const on=action?.type==='grind';
  if(on&&hintUntil>time){
    const content=lever?'手柄压到底，松手减速':'按住橙色手柄，加速粉碎';
    if($('hint').textContent!==content)$('hint').textContent=content
  }
  if(sound)foley.motor(on?.48+.52*power:0);
  rotor=(rotor+dt*(on?96+power*225:0))%17;
  impulse*=Math.exp(-dt*13);flash*=Math.exp(-dt*16);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,stage.width,stage.height);
  const s=stage.width/viewW;
  c.scale(s,s);
  c.translate(screenX,screenY);c.scale(zoom,zoom);
  if(folded){
    const p=pose();p.blink=true;p.arm=0;
    croc(752,397,1,p);
    return
  }
  group(()=>{
    c.translate(sin(time*171)*8*impulse,cos(time*153)*12*impulse);
    if(work){
      desktop();c.clip(rect(241,78,928,487,null,52))
    }else{
      background(time);shredder();
      if(first&&!action&&time-enter>1.2&&time-enter<1.36&&until<=time)caption('找到了。昨天让你删的那版。',3);
    }
    if(ended){
      if(time-enter>=.54&&time-enter-dt<.54){hit('stamp');pulse(.64)}
      offDuty()
    }else paper();
    const view=c.getTransform();
    croc(mouthX,mouthY,1,pose(),()=>{
      if(['feed','ball'].includes(action?.type)&&action.t>=.32)group(()=>{c.setTransform(view);meal()})
    });
    sealDown();
    particles(dt);
    if(!work){
      talk();
      if(flash>.012)rect(50,0,1150,760,glow(px,py,560,'rgba(255,212,140,'+flash+')','#ffc57e00'));
    }
  });
}
let last=0,paused=false,hintUntil=0;
function aHint(message,duration=3){
  if(work)return;
  $('hint').textContent=message;hintUntil=time+duration;
}
function frame(ts){
  requestAnimationFrame(frame);
  if(paused||document.hidden||$('manual').open){last=0;return}
  const ms=ts-last;
  const idle=!hand&&!action&&time-release>1&&!bits.length&&time-enter>1;
  if(last&&ms<(folded?168:idle?(work?61:29):10))return;
  const hinting=!work&&!ended&&hintUntil>time;
  if(hinting===$('hint').hidden){
    $('hint').hidden=!hinting;
    $('guide').classList.toggle('hinting',hinting)
  }
  const dt=last?min(ms/1000,.065):.016;
  last=ts;draw(dt);
}
