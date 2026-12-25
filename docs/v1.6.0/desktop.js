(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#'+name+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(el => {
    if(el.tagName==='I')el.outerHTML=icon(el.dataset.icon);
    else el.innerHTML=icon(el.dataset.icon);
  });
  const {companions,buddy,paintBuddy,signature,closet}=KMRArt;
  const player=KMRMotion.mount($('actor'));
  const memory=CompanionReturn.create();
  const prefs={link:true,shown:true,through:false,counts:false,quiet:false,
    talk:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,invite:false};
  const outfits=new Map();
  let id='Backspace',page='play',win=false,session='',seq=0,frame=null,source=null,position=null;
  let storyTimer,candyTimer,tapTimer,taps=0,down=null,inviteAfter=0;
  const gear=()=>outfits.get(id)||signature(id);
  const available=()=>prefs.shown&&!prefs.counts&&!prefs.through;
  const linked=()=>prefs.link&&available()&&!prefs.quiet;
  const reduced=()=>prefs.calm||prefs.quiet;
  const updateArt=()=>window.refreshArt(reduced());
  const label=()=>frame?'回到游戏':'来玩一下';
  const clock=()=>{
    const time=new Date();
    $('time').textContent=[time.getHours(),time.getMinutes()].map(i=>String(i).padStart(2,'0')).join(':');
  };
  clock();setInterval(clock,10000);

  function pose(){
    const host=$('actor');
    const {w,h}=player.measure();
    player.place({x:(host.clientWidth-w)/2,y:(host.clientHeight-h)/2+24});
  }
  function refresh(){
    document.body.classList.toggle('win',win);
    document.body.classList.toggle('calm',reduced());
    $('tray').querySelector('span').textContent=win?'系统托盘':'菜单栏';
    $('tray').title=win?'打开系统托盘':'打开菜单栏';
    $('mac').setAttribute('aria-pressed',!win);
    $('windows').setAttribute('aria-pressed',win);
    $('linkage').setAttribute('aria-checked',prefs.link);
    $('name').textContent=buddy(id).zh;
    $('current').textContent=!prefs.shown?'已隐藏':prefs.counts?'仅数字':prefs.quiet?'安静模式':prefs.through?'鼠标穿透':'当前伙伴';
    $('petMenu').querySelector('span').textContent=prefs.counts?'仅数字':buddy(id).zh;
    const playing=!$('game').hidden;
    $('pet').hidden=!prefs.shown||playing;
    for(const k of ['client','dock','restore','home'])$(k).inert=playing;
    for(const key of ['touch','petMenu'])$(key).hidden=prefs.through;
    const small=matchMedia('(max-width:860px),(max-height:570px)').matches;
    player.update({gear:gear(),mode:prefs.counts?'counts':'buddy',presses:326,meters:12,scale:small?.81:1.12,
      talk:'off',active:true,reduced:reduced(),hidden:!prefs.shown||!$('game').hidden});
    pose();
    paintBuddy($('mini'),gear(),'calm','',1,164);
    if(page==='closet'){
      paintBuddy($('mirror'),gear(),'calm','',1,580);
      $('who').textContent=buddy(id).zh+' · '+buddy(id).legend;
      $('temper').textContent=KMRMotion.profile(id).persona.title;
      for(const k of ['hat','eyes','neck'])$(k).value=gear()[k];
    }
    $('running').hidden=!frame||!$('game').hidden;
    $('start').querySelector('span').textContent=label();
    if(position)place(position.x,position.y);
    updateArt();
  }
  function renderRoster(){
    const q=$('search').value.toLowerCase().trim();
    let count=0;
    for(const btn of $('roster').children){
      const b=buddy(btn.dataset.id);
      btn.hidden=![b.key,b.legend,b.zh,b.en,b.id].some(v=>v.toLowerCase().includes(q));
      btn.setAttribute('aria-pressed',b.id===id);
      if(btn.hidden)continue;
      count++;
      const look=outfits.get(b.id)||signature(b.id);
      if(btn.dataset.gear!==JSON.stringify(look)){
        paintBuddy(btn.firstChild,look,'calm','',1,168);
        btn.dataset.gear=JSON.stringify(look);
      }
    }
    $('amount').textContent=count?'选择伙伴 · '+count:'没找到伙伴';
  }
  function select(next){
    if(id!==next)forget();
    id=next;
    openClient('play');
    if(available()&&!reduced())player.signal('greet');
  }
  const first=['Backspace','Space','Enter','Esc'];
  for(const key of new Set([...first,...companions.map(b=>b.id)])){
    const b=buddy(key),btn=document.createElement('button');
    btn.append(document.createElement('canvas'),b.zh);
    btn.dataset.id=b.id;btn.title=b.key+' · '+b.zh;
    btn.onclick=()=>select(key);
    $('roster').append(btn);
  }
  $('search').oninput=renderRoster;
  for(const key of ['hat','eyes','neck']){
    for(const [value,name] of closet[key])$(key).add(new Option(name,value));
    $(key).onchange=()=>{
      outfits.set(id,{...gear(),[key]:$(key).value});refresh();
      if(!reduced())player.signal('wear');
    };
  }
  $('reset').onclick=()=>{outfits.delete(id);refresh()};
  function openClient(next=page){
    dismiss();
    $('client').hidden=false;
    $('restore').hidden=true;
    page=next;
    for(const el of document.querySelectorAll('[data-page]')){
      const on=el.dataset.page===next;
      el.setAttribute('aria-pressed',on);$(el.dataset.page).hidden=!on;
    }
    if(page==='album')renderRoster();
    refresh();
  }
  for(const el of document.querySelectorAll('[data-page]'))el.onclick=()=>openClient(el.dataset.page);
  $('choose').onclick=()=>{ $('search').value=''; openClient('album') };
  $('home').onclick=$('restore').onclick=()=>openClient();
  $('hide').onclick=$('min').onclick=()=>{
    $('client').hidden=true;$('restore').hidden=false;
  };
  $('zoom').onclick=()=>$('client').classList.toggle('big');
  $('mac').onclick=()=>{win=false;refresh()};
  $('windows').onclick=()=>{win=true;refresh()};

  // The short return animation and the next interaction have separate lifetimes.
  const beats={
    away:['你先忙，我趴会儿。','','pat',1,''],
    nibble:['才塞个牙缝。','还挺香的，哼。','trick',3,'♥'],
    huge:['这么大？再来一口！','嘴角还有纸屑吗？','reunion',1,'♥'],
    shot:['小场面，一发搞定！','才没摇尾巴呢。','reunion',0,'★'],
    feast:['嗝，勉强够吃。','别戳肚子，真没撑！','pat',2,'♥'],
    paper:['吸溜！星星味儿的！','尾巴上还有星星吗？','combo',3,'✦'],
    clear:['一桌都归我啦！','最后那口最香。','trick',2,'★']
  };
  function moment(s){
    if(!s)return 'away';
    if(s.mode==='roll'&&s.wish)return 'paper';
    if(s.bite===5)return s.mode==='merge'?'feast':'shot';
    if(s.count===5)return 'clear';
    return s.level>=4||s.bite>1?'huge':'nibble';
  }
  function clearStory(){
    $('trail').replaceChildren();clearTimeout(storyTimer);$('say').hidden=true;$('burst').replaceChildren();
    delete $('pet').dataset.act;
    $('say').style.pointerEvents='';$('say').onclick=null;$('say').style.cursor='';
  }
  function forget(){
    clearStory();clearTimeout(candyTimer);$('candy').hidden=true;
    memory.take(performance.now());
    clearTimeout(tapTimer);taps=0;down=null;player.signal('reset');
  }
  function act(line,kind,v,symbol='',key='touch'){
    clearStory();
    if(!available()||prefs.quiet)return;
    $('pet').dataset.act=key;
    if(!prefs.calm){
      player.preview(kind,v,0);
      if(symbol)for(let i=0;i<5;i++){
        const mark=document.createElement('b');mark.textContent=symbol;
        mark.style.cssText='--x:'+((i-2)*38-8)+'px;--y:'+(-82-Math.sin(i*.79)*42)+'px;animation-delay:'+i*.055+'s';
        $('burst').append(mark);
      }
    }
    if(prefs.talk&&line){
      $('say').textContent=line;$('say').hidden=false;
      const rect=$('say').getBoundingClientRect();
      $('say').style.marginLeft=(parseFloat($('say').style.marginLeft)||0)+Math.max(0,8-rect.left)-Math.max(0,rect.right+8-innerWidth)+'px';
    }
    storyTimer=setTimeout(clearStory,1950);
  }
  // Connect the closing game to the actual resting place, including after a drag.
  function flySweet(){
    if(reduced())return;
    const r=$('pet').getBoundingClientRect(), x=r.left-47, y=r.top+20;
    const fromX=innerWidth*.61, fromY=innerHeight*.52;
    const distance=Math.min(125,Math.hypot(x-fromX,y-fromY)*.36);
    const point=t=>'translate('+(fromX+(x-fromX)*t-21)+'px,'+
      (fromY+(y-fromY)*t-16-Math.sin(t*Math.PI)*distance)+'px) rotate('+(t*285-40)+'deg)';
    for(let i=0;i<4;i++){
      const flake=i?document.createElement('b'):$('candy').firstElementChild.cloneNode(true);
      if(i)flake.textContent='✦';
      $('trail').append(flake);
      const animation=flake.animate(Array.from({length:17},(_,k)=>({
        transform:point(k/16),opacity:k===16?0:1
      })),{duration:415,delay:45*i,fill:'both',easing:'ease-in'});
      animation.onfinish=()=>flake.remove();
    }
  }
  function backHome(result){
    if(!linked()){forget();return}
    if(id==='Backspace'){
      const key=moment(result),[line,,kind,v,symbol]=beats[key];
      act(line,kind,v,symbol,key);
      if(result?.wish||result?.count===5)flySweet();
    }else if(result){
      flySweet();$('candy').hidden=false;
      candyTimer=setTimeout(()=>{$('candy').hidden=true;memory.take(performance.now())},600000);
    }
  }
  function greet(kind='pat'){
    if(!available()||prefs.quiet)return;
    const snap=linked()?memory.take(performance.now()):null;
    $('candy').hidden=true;clearTimeout(candyTimer);
    if(snap){
      act(id==='Backspace'?beats[moment(snap)][1]:'小鳄鱼托我给你的。','pat',1,'♥','remember');
      return;
    }
    const v=Math.floor(Math.random()*4),lines=KMRMotion.profile(id).dialogue[kind];
    if(prefs.invite&&prefs.talk&&!frame&&id==='Backspace'&&kind==='pat'&&performance.now()>=inviteAfter){
      inviteAfter=performance.now()+1800000;
      act('有烦恼给我尝尝吗？ ›','near',1);
      $('say').style.pointerEvents='auto';$('say').style.cursor='pointer';$('say').onclick=start;
      return;
    }
    const line=lines?.[v];
    act(Array.isArray(line)?line[0]:typeof line==='string'?line:buddy(id).hello[0],kind,v);
  }
  $('candy').onclick=()=>greet();
  function place(x,y){
    x=Math.max(88,Math.min(innerWidth-88,x));
    y=Math.max(win?130:166,Math.min(innerHeight-(win?147:107),y));
    position={x,y};$('pet').style.left=x+'px';$('pet').style.top=y+'px';
    $('say').style.marginLeft='0';
  }
  const touch=$('touch');
  touch.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||!available())return;
    const r=$('pet').getBoundingClientRect();
    down={x:e.clientX,y:e.clientY,px:r.left,py:r.top,time:performance.now()};
    clearTimeout(tapTimer);touch.setPointerCapture(e.pointerId);
    if(!reduced())player.signal('press');
  };
  touch.onpointermove=e=>{
    if(!down)return;
    const dx=e.clientX-down.x,dy=e.clientY-down.y;
    if(!down.drag&&Math.hypot(dx,dy)<6)return;
    clearStory();down.drag=true;
    if(!reduced())player.signal('drag',e.movementX);
    place(down.px+dx,down.py+dy);
  };
  touch.onpointercancel=()=>{down=null;taps=0;player.signal('cancel')};
  touch.onpointerup=e=>{
    if(!down||e.button!==0)return;
    const p=down;down=null;
    if(p.drag){taps=0;player.signal(reduced()?'cancel':'land');return}
    const held=performance.now()-p.time;
    player.signal('cancel');
    if(held>=450){taps=0;if(!reduced())player.signal('jump',held);return}
    if(++taps===3){taps=0;if(!reduced())player.signal('combo');return}
    tapTimer=setTimeout(()=>{
      const n=taps;taps=0;
      if(n===2)openClient('closet');
      else greet(p.y<=p.py?'pat':'trick');
    },260);
  };
  touch.onclick=e=>{if(e.detail===0)greet()};
  touch.oncontextmenu=e=>{
    e.preventDefault();touch.onpointercancel();
    menu('petMenu',e);
  };

  function start(){
    dismiss();forget();
    $('game').hidden=false;
    if(!frame){
      session=String(++seq);
      memory.begin(session);
      frame=document.createElement('iframe');
      frame.title='烦恼粉碎机第四版';
      frame.setAttribute('sandbox','allow-scripts');
      frame.srcdoc=gameSource.replace('__SESSION__',session).replace('__CALM__',String(reduced()));
      $('game').append(frame);
    }
    refresh();
    frame.focus();
  }
  window.addEventListener('message',e=>{
    if(!frame||e.source!==frame.contentWindow||e.data?.type!=='bite'||e.data.session!==session)return;
    memory.report(session,e.data);
  });
  function quit(){
    if(!frame)return;
    const snapshot=memory.close(session,performance.now());
    frame.remove();frame=null;session='';$('game').hidden=true;
    $('game').classList.remove('big');
    dismiss();refresh();backHome(snapshot);
  }
  $('hero').onclick=$('running').onclick=start;
  $('quit').onclick=$('back').onclick=quit;
  $('shelve').onclick=()=>{
    frame.contentWindow.postMessage('pause','*');$('game').hidden=true;refresh();
  };
  $('enlarge').onclick=()=>$('game').classList.toggle('big');
  function toggle(key){
    prefs[key]=!prefs[key];forget();refresh();
  }
  $('linkage').onclick=()=>toggle('link');

  const popup=$('popup');
  function dismiss(){
    if(source)$(source).setAttribute('aria-expanded','false');
    source=null;popup.hidden=true;
  }
  function row(text,fn,pic='',note='',cls=''){
    const el=document.createElement('button');
    if(pic)el.innerHTML=icon(pic);
    el.append(text);
    if(note){
      const aside=document.createElement('aside');aside.textContent=note;el.append(aside);
    }
    el.className=cls;
    el.onclick=()=>{dismiss();fn()};popup.append(el);
    return el;
  }
  function note(text,tag='small'){
    const el=document.createElement(tag);el.textContent=text;popup.append(el);
  }
  function entry(anchor){
    const b=row(frame?'回到游戏':'摸鱼一下',()=>menu(anchor,'games'),'pad','','choice');
    b.insertAdjacentHTML('beforeend',icon('arrow'));
  }
  const previews=[
    ['小小一口','launch',1,1,1,false],
    ['大烦恼','launch',1,1,5,false],
    ['一发清桌','launch',5,5,5,true],
    ['五合一大餐','merge',5,5,5,true],
    ['纸卷心愿','roll',1,1,5,true],
    ['中途退出 · 还没吃']
  ];
  function preview([,mode,count,bite,level,wish]){
    forget();
    const key='preview'+(++seq);
    memory.begin(key);
    if(mode)memory.report(key,{mode,count,bite,level,wish});
    backHome(memory.close(key,performance.now()));
  }
  function menu(anchor,view){
    const pointer=typeof view==='object'?view:null;
    if(source===anchor&&(!view||pointer)){dismiss();return}
    dismiss();source=anchor;
    $(anchor).setAttribute('aria-expanded','true');
    popup.replaceChildren();
    function setting(key,title){
      const btn=row(title,()=>{toggle(key);menu(anchor,'options')},'',prefs[key]?'开启':'关闭');
      btn.setAttribute('role','switch');btn.setAttribute('aria-checked',prefs[key]);
    }
    if(view==='games'){
      note('摸鱼一下','b');
      row('烦恼粉碎机',start,'pad',frame?'继续':'开始','choice');
      if(frame)row('结束本局',quit,'x');
    }else if(view==='options'||anchor==='settings'){
      note('伙伴联动设置','b');
      setting('link','游戏结束后回应');
      setting('talk','伙伴对白');
      setting('quiet','安静模式');
      setting('calm','减弱动态效果');
      setting('invite','摸头时偶尔邀玩');
      note('仅在主动摸橡皮鳄的头时邀请，半小时内最多一次。');
      note('','hr');
      setting('shown','显示悬浮窗');
      setting('counts','仅显示数字');
      setting('through','鼠标穿透');
      note('此处只影响原型，数字为演示值。');
    }else if(anchor==='demo'){
      note('预演关窗后的反应','b');
      if(frame)note('本局还在，结束后可预演其他结果。');
      else if(!linked())note('当前联动已关闭或伙伴无法互动。可在联动设置中调整。');
      else {
        for(const item of previews)row(item[0],()=>preview(item),'present');
        note(id==='Backspace'?'动作结束再摸摸它，听一句回味。':'吃过烦恼后，点伙伴脚边的糖。');
      }
      note('','hr');
      row(id==='Backspace'?'换成'+buddy('Space').zh:'换回橡皮鳄',()=>select(id==='Backspace'?'Space':'Backspace'),'swap');
      row('联动设置',()=>menu('demo','options'),'sliders');
      note('右键点伙伴或打开'+(win?'系统托盘':'菜单栏')+'，也能进入「摸鱼一下」。');
      note('模拟桌面与窗口，不会更改正式应用的设置或统计规则。');
    }else if(!$('game').hidden){
      row('返回游戏',start,'pad');
      row('结束并返回',quit,'x');
    }else{
      const tray=anchor==='tray';
      note(tray?'键鼠趣味榜':buddy(id).zh,'b');
      if(tray)row('打开桌面伙伴',()=>openClient('play'),'paw');
      else {
        row('装扮桌面伙伴…',()=>openClient('closet'),'tee');
        if(available())row('打个招呼',()=>greet(),'paw');
      }
      entry(anchor);
      note('','hr');
      row('联动设置',()=>menu(anchor,'options'),'sliders');
      row(prefs.shown?'隐藏悬浮窗':'显示悬浮窗',()=>toggle('shown'),prefs.shown?'dash':'paw');
      if(prefs.through)row('关闭鼠标穿透',()=>toggle('through'));
      if(prefs.counts)row('切回伙伴',()=>toggle('counts'));
    }
    popup.hidden=false;
    const r=$(anchor).getBoundingClientRect();
    const x=pointer?pointer.clientX:r.left+r.width/2, y=pointer?pointer.clientY:r.top;
    const width=popup.offsetWidth,height=popup.offsetHeight;
    let left=Math.max(6,Math.min(x-width/2,innerWidth-width-6));
    if(anchor==='petMenu'&&x>width+98)left=x-width-88;
    popup.style.left=left+'px';
    popup.style.top=Math.max(6,Math.min(innerHeight-height-6,
      y>height+12?y-height-6:(pointer?y:r.bottom)+6))+'px';
    popup.querySelector('button')?.focus({preventScroll:true});
  }
  for(const anchor of ['tray','petMenu','settings','demo'])$(anchor).onclick=()=>menu(anchor);
  document.addEventListener('pointerdown',e=>{
    if(source&&!popup.contains(e.target)&&!$(source).contains(e.target))dismiss();
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&source){const b=$(source);dismiss();b.focus()}
  });
  window.addEventListener('blur',dismiss);
  window.addEventListener('resize',()=>{dismiss();refresh()});
  openClient('play');
})();
