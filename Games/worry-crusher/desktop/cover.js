// Only the shared character and the cast-iron prop are needed by the studio.
const hero=stage.parentElement,pan=castPan();
let time=0,quiet=false,loop=0,start=-2000;
function draw(now){
  if(!stage.isConnected||!hero.clientWidth||document.hidden)return;
  time=quiet?0:now*.001;
  const t=time,p=quiet?1:clamp((now-start)/1040);
  const pop=sin(PI*p)**2, bob=sin(3*t),fume=pop>.45;
  c.setTransform(2,0,0,2,0,0);
  c.clearRect(0,0,540,360);
  c.lineJoin=c.lineCap='round';
  texture(0,0,540,360,.09);
  for(const [x,y,r,text] of [[94,179,44,en?'Ping!':'在吗？'],[457,109,40,'99+']]){
    at(x,y+6*sin(3*t+x),-.11,()=>{
      oval(0,0,r,r,glow(-13,-19,r*1.4,'#fff9','#96cfe06b','#244660ad','#a8ffffa1'),'#e1f7f6b5',2);
      oval(-14,-r*.59,9,4,'#fffd');
      label(text,0,4,20,'#fff9e2',800,'center');
    },1-pop*.15);
  }
  at(282-148*pop,48+3*bob-57*pop,-.085-.33*pop,()=>{
    c.drawImage(pan,-285,-102,570,247);
    striped(-36,69,72,11,'#b78343');
    rect(-119,-49,238,61,v(-48,65,'#ffe4a9','#d69750'),5,'#201821',4);
    label(en?'Your turn':'这个锅你先背',0,-19,30,'#4d2b19',900,'center',song);
  },.61);
  croc(134-15*pop,224+3*bob-14*pop,1.01,{
    t,jaw:.06+.62*pop,tilt:-.02+.05*pop,dx:-.35,dy:-.45,spring:.06*bob,
    anger:.49+.5*pop,smile:0,open:.31+.6*pop,blink:false,hat:0,
    grab:.34*pop,tail:.1+.3*pop,press:.13-.13*pop,arm:.1+.94*pop,
    lunge:.18*pop,fury:.1+.82*pop,raging:fume,sweat:!fume
  });
  if(!quiet&&(p<1||hero.matches(':hover')))loop=requestAnimationFrame(draw)
}
function wake(){
  cancelAnimationFrame(loop);
  quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  loop=requestAnimationFrame(draw);
}
function react(){start=performance.now();wake()}
hero.addEventListener('pointerenter',react);
const observer=new ResizeObserver(wake);
observer.observe(stage);
wake();
return ()=>{observer.disconnect();cancelAnimationFrame(loop);hero.removeEventListener('pointerenter',react)};
