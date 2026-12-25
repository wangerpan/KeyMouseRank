// Coordinates are in the right-hand 540 × 360 section of the cover.
let clock=0,reduce=false,chew=0,loop=0;
const hero=$('hero');
function draw(time){
  loop=0;
  if(!hero.clientWidth || document.hidden || !$('game').hidden)return;
  clock=reduce?0:time*.001;
  const t=clock, bob=sin(3.1*t), p=reduce?0:clamp((time-chew)/780);
  const rush=chew&&p<1?sin(PI*p)**2:0;
  const bite=chew&&p<1?clamp(1-abs(p-.55)*6):0;
  const jaw=.77+.06*bob+.24*rush-bite*.95;
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,540,360);
  c.lineJoin=c.lineCap='round';
  oval(306,308,154-10*bob,14,'#175d6728');
  for(const [x,y,r] of [[88,66,14],[468,85,21],[114,282,17],[485,275,12],[222,89,9],[56,144,10]])
    star(x,y,r+sin(t*4+x)*2,'#ffda58',.22*sin(t+x));
  for(const [x,y,d,k] of [[104,105,-.7,1],[163,117,-.22,.8],[223,303,1,.7],[462,125,1.2,.8],[515,178,.6,1],[47,234,-.5,.7]])
    at(x,y+5*sin(x+t*2),d+.2*bob,k,k,()=>box(-5,-8,10,16,2,palette[x%5],ink,2));
  for(let i=0;i<3;i++) at(429,155,.20*i-.57,1,1,()=>line('M12 0h'+(i===1?48:31),'#ffffff',6));
  nuisance({x:146+7*sin(t*1.8),y:48+6*bob,turn:.32-.08*bob,r:34,size:1,name:'未读'});
  const b={x:168+5*sin(t*2)-52*rush,y:217+6*bob+10*rush,a:-.12+.036*bob-.06*rush,
    sx:.98+.07*rush,sy:.98+.016*bob-.08*rush,facing:1,now:t,blink:false,
    mood:bite>.12?'happy':'hungry',jaw,lookX:-55,lookY:17,
    tail:-.33+.22*sin(t*5),run:.5*bob,tie:.37+.19*sin(t*4),hatX:0,hatY:-3-4*bob-18*rush,
    hatAngle:.12+.06*bob+.18*rush,swallow:bite,lift:.3+.23*rush};
  back(b);
  const x=119+6*sin(t*2.5)+54*rush;
  if(!chew||p<.53||p>.72)nuisance({x,y:198+9*sin(t*3),turn:-.28-.07*bob+.34*rush,
    r:57*(p>.72?out((p-.72)/.28):1)-17*rush,size:5,name:'加班'});
  front(b);
  if(rush>.3)for(let i=0;i<6;i++)star(144+cos(i)*76,209+sin(i)*77,12*rush,'#ffdc47',i+t,true);
  if(!reduce)loop=requestAnimationFrame(draw);
}
function wake(){
  cancelAnimationFrame(loop);loop=requestAnimationFrame(draw);
}
hero.addEventListener('pointerenter',()=>{chew=performance.now();wake()});
document.addEventListener('visibilitychange',wake);
window.refreshArt=calm=>{reduce=calm;wake()};
