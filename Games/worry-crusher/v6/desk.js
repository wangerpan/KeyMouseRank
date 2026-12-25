// All stationary props and the raking light are painted once, in desk coordinates.
function clock(value='1758'){
  shadow(6,10,11,()=>rect(-87,-32,174,70,'#121719',10));
  rect(-87,-33,174,66,v(-33,66,'#606865','#282e2e','#14191a'),10,'#151818',2);
  rect(-81,-27,162,54,'#090d0e',6,'#7b7970');
  for(const [i,t] of [...value].entries()){
    const x=-56+i*35+(i>1?7:0);
    rect(x-16,-23,32,46,v(-23,46,'#34352f','#1c211e','#2b2d29'),3);
    label(t,x,2,37,'#ffdea2',700,'center',mono);
    rect(x-16,0,32,1.8,'#03080aa8');
  }
  for(let i of [-6,6])oval(0,i,2.1,2,'#ffb35f');
  line('M-75 -32H74','#dfd4b1a1',1.5);
  texture(-79,-25,155,49,.12);
}
function keyboard(){
  shadow(16,19,23,()=>rect(-390,-136,552,282,'#101719',13));
  rect(-390,-141,552,273,v(-141,273,'#77786f','#272f30','#363f42'),12,'#121a1c',3);
  rect(-380,-129,530,250,'#141c1e',7);
  const rows=[['8','9','0','–','=','⌫'],['I','O','P','[',']','\\'],['K','L',';',"'","return"],['M',',','.','/','shift'],['','⌘','⌥','◀','▼','▶']];
  rows.forEach((row,j)=>{
    let x=147;
    [...row].reverse().forEach((key,i)=>{
      const wide=i?49:[83,63,99,122,49][j];x-=wide;
      const y=-125+j*49,alt=wide>56||j===4,orange=!j&&!i;
      rect(x+1,y+1,wide-2,47,orange?'#753215':alt?'#1f2a2c':'#827e6f',6,'#080f11',1.5);
      rect(x+2,y+1,wide-6,40,orange?'#f88d46':alt?'#667071':'#f4ead7',6);
      rect(x+4,y+3,wide-10,35,v(y,39,...(orange?['#ce5d25','#ec7840']:alt?['#354144','#465053']:['#c9c3af','#e6dec9'])),5);
      label(key,x+wide*.5-1,y+20,wide>60?14:16,alt?'#fff4d7':'#272d2f',600,'center',mono);
    })
  });
}
function pencil(){
  shadow(4,5,4,()=>rect(-8,-117,16,237,'#715337',3));
  rect(-8,-116,16,229,u(-8,16,'#192220','#646c61','#22282a','#101615'),3);
  for(let y of [-100,-96,34,41,101])rect(-8,y,16,3,u(-8,16,'#97693d','#ffdc88','#805333'));
  path('M-8 110H8L2 132H-2Z',u(-8,16,'#946737','#ffe39d','#57391e'));
  rect(-1,130,2,5,'#191616');
  rect(-5,-109,4,60,u(-5,4,'#986d35','#f6d996','#946731'),2);
}
function mug(){
  shadow(13,18,23,()=>oval(0,0,85,85,'#1f231f'));
  oval(0,0,84,84,v(-84,168,'#906646','#543c28'),'#372618',2);
  oval(0,0,79,79,'#422e22','#b9875f');
  line('M50 -22C125 -41 130 42 55 35','#aaa38e',26);
  line('M51 -26C126 -43 123 34 57 30','#ede1c8',18);
  oval(1,5,73,73,'#b8b6a5');
  oval(0,0,74,74,v(-74,148,'#fffceb','#ccbea0','#eee0c3'),'#e3d6c1',1);
  oval(0,0,67,67,u(-67,134,'#8f8067','#ffefd0'));
  cut(oval(0,0,65,65,'#8b5a35'),()=>{
    oval(0,5,65,62,glow(-20,8,90,'#110c09','#291810','#703a1b'));
    line('M-62 -3Q-54 -53 -9 -57','#cf976255',3);
    const r=sequence(18);for(let i=0;i<240;i++){
      const a=r()**2*TAU+.2,d=60-r()*r()*14,b=r()**3*2.3+.25;
      oval(cos(a)*d,5+sin(a)*d,b,b,'#794325','#daa36888',.6)
    }
    path('M-44 -60H-4L58 10V28Z M-44 -49L42 35 19 54 -60 -30Z','#e4d6ad1b');
  })
}
function clip(x,y,a){
  at(x,y,a,()=>{
    for(const [dy,col,w] of [[2,'#090e11aa',4],[0,'#818784',3],[-1,'#f2deac',1.1]])
      at(0,dy,0,()=>line('M-5 12V-12Q-5 -20 1 -20Q7 -20 7 -12V15Q7 25 0 25Q-9 25 -9 16V-15Q-8 -26 1 -26Q11 -26 11 -15V11',col,w));
  })
}
function offDuty(){
  const age=time-enter,s=smooth(clamp(age/.64)),slam=clamp((age-.38)/.22);
  group(()=>{
    if(bg!=='full')return;
    c.globalAlpha=s;
    at(225,122,-.074,()=>clock('1800'));
    c.globalCompositeOperation='screen';
    rect(-145,-110,1485,980,glow(116,167,992,'#ffac3845','#f677282e','#e65c1400'));
    at(-235,-670,-.58,()=>{
      for(let n=-3;n<6;n++){
        const x=n*157-30*s;
        rect(x,0,86,2200,u(x,86,'#fc9f2d00','#ffaf391d','#ffc14520','#fa970000'))
      }
    });
    for(let n=1;n<38;n++){
      const x=500+446*sin(n*9.03+time*.04),y=662-((time*11+n*32)%634);
      oval(x,y,1.25,1.25,'#ffe4a170');
    }
  });
  at(px-6,py,-.12,()=>{
    const n=1-s;
    at(n*194,-n*94,n*.25,()=>{
      shadow(3,8,10,()=>rect(-144,-91,288,182,'#ede4cd',4));
      rect(-144,-91,288,182,v(-91,182,'#fff5d7','#f1e4c1'),4);
      rect(-144,-91,288,9,'#367765',2);
      label('考 勤 记 录',-122,-59,16,ink,750);
      label('OFF  DUTY',121,-58,12,'#3f685e',650,'right',mono);
      rect(-122,-39,244,1,ink);
      label('18:00',-124,-4,44,'#384e49',700,'left',mono);
      label('本次修改意见   /   无',-120,56,15,ink,550);
      texture(-142,-90,284,178,.16);
      if(slam>0)at(61,16,-.3,()=>{
        c.globalAlpha=clamp(slam*2);
        rect(-68,-42,136,84,null,7,'#ad361b',5);
        rect(-62,-36,124,72,null,5,'#ad361b',1.7);
        label('下班',0,0,51,'#b53215',900,'center',song);
        texture(-63,-38,127,75,.37)
      },1+(1-slam)**3*1.25);
    });
  });
}

// Each set has its own lighting, tools and work surface. Cache the static painting.
let backdrop=null;
function sceneDesk(){
  const r=sequence(144);
  const cold=which==='bubble',weld=which==='press',wood=which==='pot';
  const tones=wood?['#ae8154','#6c4d35','#382a23','#241d1c']:cold?['#395473','#203551','#122635','#081722']:weld?['#666d69','#3b4b48','#192e32','#0e2021']:['#778361','#3d5648','#203734','#152427'];
  rect(-260,-175,1720,1140,glow(460,240,951,...tones));
  if(wood){
    for(let i=0;i<1560;i++){
      const y=r()*1150-176,x=r()*1740-260;
      at(x,y,r()*.015,()=>rect(0,0,r()*421,1+r()*2,r()<.6?'#f8cf9011':'#170e0719'))
    }
    for(let y=-63;y<960;y+=159){
      rect(-260,y,1740,3,'#20110a99');rect(-260,y+3,1740,1,'#ffdc9280')
    }
  }else{
    for(let i=-200;i<1510;i+=31)rect(i,-180,1,1180,'#e0eac414');
    for(let i=-150;i<970;i+=31)rect(-260,i,1740,1,'#e0eac414');
  }
  for(let i=0;i<340;i++)at(1620*r()-220,1060*r()-120,r()*6,()=>rect(0,0,r()**3*224,.8,r()>.55?'#fffacc21':'#070e1245'));
  at(-72,367,-.24,keyboard,.94);
  if(!weld)at(1117,169,.34,mug,.98);
  at(128,510,.19,pencil,.89);
  clip(951,131,-.53);clip(998,119,.43);clip(1165,488,-.53);
  if(which==='paper'){
    at(225,122,-.074,()=>clock());
    at(490,340,-.127,()=>{
      const outline='M-211 -191Q-211 -202 -200 -202H-181L-172 -222H-84L-65 -202H179V215H-211Z';
      shadow(6,10,14,()=>path(outline,'#6f4623'));
      path(outline,v(-216,430,'#c49458','#e4bb7b','#b98b59'),'#ad8050',2);
      for(let i=0;i<4;i++)at(-12,3,.018*i,()=>{
        shadow(1,2,4,()=>rect(-174,-197,348,399,'#e2dfc8'));
        rect(172,-166+i*69,23,43,['#b97752','#dfb45e','#75968d','#c98251'][i],2)
      })
    });
  }else{
    at(weld?1006:188,weld?155:166,weld?.07:-.117,()=>{
      shadow(6,12,12,()=>rect(-119,-56,239,114,'#332419',3));
      rect(-119,-56,239,114,v(-56,114,'#fdf0cd','#f1dfb4','#d7c59d'),3);
      rect(-118,-56,237,5,cold?'#658db1':'#bd4f26');
      label('OFFICE   /   0'+(sceneIndex+1),-99,-29,13,'#6c6554',700,'left',mono);
      label(['16:58','09:01','22:37'][sceneIndex],96,-29,13,'#9a381e',650,'right',mono);
      rect(-100,-13,199,1,'#554a37');
      label(profile.title,0,18,which==='pot'?22:26,'#2c2920',900,'center',song);
      rect(-40,-67,80,21,'#bfa9739e',1);
    });
  }
  group(()=>{
    c.globalCompositeOperation='screen';
    rect(-260,-177,1740,1144,glow(187,147,773,cold?'#b9efff40':'#ffe2ad3a','#ffcb7800'));
    at(-50,0,-.59,()=>{for(let x=-420;x<700;x+=137)rect(x,-200,99,1500,u(x,99,'#f5cb8104','#ffdf9e18','#f2c48605'))});
  });
  rect(-260,-180,1740,1144,glow(580,307,874,'#0000','#0000','#03090ab8'));
  texture(-260,-175,1720,1130,.18);
}
function paintGround(){
  if(work){
    if(bg==='clear')return;
    const tone=which==='bubble'?'#46566a':which==='pot'?'#806044':'#506359';
    rect(45,43,1110,614,bg==='frost'?'#273b395e':glow(429,275,790,tone,'#1c2929'),60,'#ffe8c251',3);
    texture(80,70,1040,554,.1);return;
  }
  if(bg!=='full')return;
  backdrop??=baked(1720,1120,()=>at(260,175,0,sceneDesk),1.45);
  rect(-3000,-1500,6800,3900,'#121a19');
  c.drawImage(backdrop,-260,-175,1720,1120);
  for(let i=0;i<3;i++)at(1097+14*i,161,-.1,()=>{
    const sway=sin(time*1.8+i)*12;
    line('M0 0q'+(15+sway)+' -29 '+sway+' -54t0 -38',v(-92,94,'#fff0','#ffedc522','#fff3'),3-i*.6)
  })
}
