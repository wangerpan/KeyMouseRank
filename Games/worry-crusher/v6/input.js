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
