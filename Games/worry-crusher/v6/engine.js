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
