function resize(){
  viewW=innerWidth;viewH=innerHeight;
  stage.width=Math.round(viewW*min(devicePixelRatio,2));stage.height=Math.round(viewH*min(devicePixelRatio,2));
  if(folded){
    zoom=min(140/425,viewW/425,viewH/313);screenX=viewW/2-925*zoom;screenY=viewH/2-359*zoom
  }else if(work){
    zoom=min(.36,viewW/936,viewH/496);screenX=viewW/2-704*zoom;screenY=viewH/2-322*zoom
  }else{
    // Fit the actionable area, extending the desk behind it for wide displays.
    const h=innerHeight<480?55:78;
    zoom=min(viewW/1060,(viewH-h)/655);
    screenX=viewW/2-600*zoom;screenY=(viewH-h)/2-395*zoom+h*.53;
  }
  draw(0)
}
function cancel(){
  const old=hand;hand=null;lever=false;
  if(old&&old.id>=0&&stage.hasPointerCapture(old.id))stage.releasePointerCapture(old.id);
  hover=null;stage.style.cursor='default';
}
function audio(on){
  sound=foley.enable(on&&!work);
  $('volume').setAttribute('aria-pressed',sound);
  const s=sound?'关闭音效':'开启音效';
  $('volume').title=s;$('volume').setAttribute('aria-label',s);
}
function reset(){
  ended=false;document.body.classList.remove('ended');
  cancel();foley.stop();action=null;marks=[];bits=[];first=false;stamp=null;
  enter=-1;message='';freeze=hintUntil=impulse=flash=power=elastic=0;until=blink=eye=0;
  Object.assign(stage.dataset,{page:'12',marks:'0',action:'idle'})
}
function layout(){
  document.body.className=[native?'native':'',work?'work':'',folded?'folded':''].join(' ');
  $('play').setAttribute('aria-pressed',!work);$('work').setAttribute('aria-pressed',work);
  stage.dataset.mode=folded?'folded':work?'work':'play';
  stage.setAttribute('aria-label',folded?'点一下展开':work?'按扁橡皮鳄，拉尾巴，向右丢纸团，Esc 收起':'还是第一版好。点按盖章、左撕、右喂、下拉粉碎，按问号了解更多。');
  document.title=work?'松口气':'烦恼粉碎机 · 还是第一版好';
  native?.postMessage(stage.dataset.mode);
  resize()
}
function mode(small){
  work=small;folded=false;audio(false);reset();layout();
}
function fold(value){
  if(!work||folded===value)return;
  cancel();action=null;stamp=null;bits=[];impulse=elastic=0;
  if(stage.dataset.action!=='idle'){marks=[];stage.dataset.marks='0'}
  stage.dataset.action='idle';folded=value;layout()
}
function over(x,y){
  if(folded)return 'wake';
  if(!work&&x>=748&&x<872&&y>550&&y<707)return 'lever';
  if(!work&&x>=253&&x<=748&&y>=550&&y<700)return 'machine';
  if((x>742&&x<1050&&y>227&&y<510))return 'head';
  if(x>=1040&&x<1152&&y>388&&y<502)return 'tail';
  if(x>286&&x<704&&y>111&&y<552||!work&&x>=697&&x<753&&y>211&&y<405)return 'paper';
  return '';
}
function position(e){
  mouseX=(e.clientX-screenX)/zoom;mouseY=(e.clientY-screenY)/zoom;
  hover=over(mouseX,mouseY);
  stage.style.cursor=hand?'grabbing':hover?(folded?'pointer':'grab'):'default';
}
function down(kind,id){
  if(hand||!kind)return;
  if(folded){fold(false);return}
  if(ended&&kind!=='head'&&kind!=='tail')return;
  if(kind==='lever'||kind==='machine'){
    if(!action)start('grind',1,{x:px,y:py,a:angle,s:1});
    if(action?.type!=='grind')return;
    lever=kind==='lever';kind='lever';
  }else if(action)return;
  hand={kind,id,x:mouseX,y:mouseY,dx:0,dy:0,start:time,rubs:0,turn:0,old:0,sign:0,fray:0,maxD:0};
  if(kind==='head'||kind==='tail')eye=time+.15;
  if(kind==='paper')hit('drop',.24)
}
function move(e){
  if(hand&&hand.id!==e.pointerId)return;
  position(e);
  if(!hand)return;
  const h=hand,dx=mouseX-h.x,dy=mouseY-h.y;
  h.dx=dx;h.dy=dy;h.maxD=max(h.maxD,hypot(dx,dy));
  if(h.kind==='lever'&&dy>5)lever=true;
  if(h.kind==='paper'){
    // Hysteresis lets a player change their mind without accidentally making a ball.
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
}
function up(){
  if(!hand)return;
  const h=hand,p=charge();
  if(h.kind==='paper'){
    const dir=aim(),pos=loosePaper(),force=clamp(.55+pos.mag/310+p*.16,.55,1.3);
    if(dir==='stamp')doStamp(h.x,h.y,p);
    else start(dir,force,pos);
  }else if(pet()){
    elastic=clamp(.52+.5*p+h.maxD/210,0,1.5);release=time;blink=time+.12;
    pulse(.6*elastic);hit('snap',.82);
    if(h.maxD>84||p>.5)caption(h.kind==='tail'?'这是尾巴，不能撤回。':'我也想把这稿子拍扁。',1.8)
  }
  cancel()
}
stage.onpointerdown=e=>{
  if(e.button!==0||hand)return;
  resume();
  e.preventDefault();stage.focus({preventScroll:true});position(e);down(hover,e.pointerId);
  if(hand)stage.setPointerCapture(e.pointerId)
};
stage.onpointermove=move;
stage.onpointerup=e=>{if(e.pointerId===hand?.id){move(e);up()}};
stage.onpointercancel=stage.onlostpointercapture=e=>{if(hand?.id===e.pointerId)cancel()};
stage.onpointerleave=()=>{if(!hand){hover=null;mouseX=455;mouseY=360}};
stage.oncontextmenu=e=>e.preventDefault();
$('work').onclick=()=>{if(!work)mode(true)};
$('play').onclick=$('expand').onclick=()=>{if(work)mode(false)};
$('replay').onclick=$('again').onclick=()=>{reset();hit('drop');enter=time;arrival=-1};
$('volume').onclick=()=>{audio(!sound);hit('lever',.62)};
$('fold').onclick=()=>fold(true);
$('quit').onclick=()=>native?.postMessage('quit');
$('calm').checked=quiet;$('calm').onchange=e=>quiet=e.target.checked;
function help(){
  if(work)return;
  cancel();foley.stop();$('manual').showModal()
}
$('help').onclick=help;$('close').onclick=()=>$('manual').close();
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||$('manual').open)return;
  if(e.code==='Escape'){
    if(hand)cancel();else if(work)fold(true);else mode(true);
    return
  }
  if(folded)return;
  if(e.key==='?'){help();return}
  if(e.code==='KeyR'){reset();return}
  if(hand)return;
  const cmd={ArrowLeft:'tear',ArrowRight:'feed',ArrowDown:'grind'}[e.code];
  if(cmd&&(!work||cmd!=='grind')){
    e.preventDefault();start(cmd);return
  }
  if(e.code==='Space'&&!e.target.closest?.('button')&&ready()){
    e.preventDefault();mouseX=px;mouseY=py;down('paper',-1)
  }
});
document.addEventListener('keyup',e=>{if(e.code==='Space'&&hand?.id===-1)up()});
function park(){
  cancel();foley.stop();paused=true;if(work)fold(true)
}
function resume(){paused=false;last=0}
window.addEventListener('blur',park);
window.addEventListener('focus',resume);
document.addEventListener('visibilitychange',()=>document.hidden?park():resume());
window.addEventListener('resize',resize);
if(native){window.deskPark=park;window.deskResume=resume}
mode(!!native||location.hash==='#work');requestAnimationFrame(frame);
