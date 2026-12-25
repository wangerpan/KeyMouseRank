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
