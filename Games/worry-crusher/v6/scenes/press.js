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
