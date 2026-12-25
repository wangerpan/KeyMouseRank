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
