const pw=332,ph=398,px=492,py=335,angle=-.047,slot=592,mouthX=752,mouthY=397;
const pages=new Map();
function sheet(first){
  if(pages.has(first))return pages.get(first);
  const paper=baked(460,414,()=>{
    c.translate(170,207);
    const graphite='#242e29',rust='#b84c27';
    rect(-166,-199,332,398,v(-199,398,'#fff8e2','#f4f1e5','#e8e6d9'),2,'#fffdf0',1);
    rect(-146,-177,13,13,graphite);
    line('M-143 -167l6 -7M-138 -167l3 -3','#f9f4dc',1.8);
    label('PLAN   /   项目组',-124,-170,11,graphite,650,'left',mono);
    label(first?'原 稿':'最 终 稿',142,-170,12,rust,700,'right');
    rect(-146,-154,290,1.7,graphite);
    label('项目方案',-146,-114,37,graphite,900,'left',song);
    label(first?'V.01':'V.12',144,-118,36,rust,800,'right',mono);
    rect(-146,-84,290,1,graphite);
    label(first?'原始版本  /  09:01':'修订记录  /  17:56',-145,-64,12,'#535b50',550,'left',mono);
    const r=sequence(88);
    for(let i=0;i<4;i++)rect(-145,-42+i*11,i===3?119:188+r()*63,4,'#838479',.7);
    rect(-145,14,146,96,'#cdcfc35c');
    for(let i=0;i<5;i++)rect(-136,23+18*i,126,1,'#7d8a7977');
    for(let i=0;i<8;i++){
      const h=14+5*i+23*r();
      rect(-135+i*16,100-h,10,h,i===7?rust:'#657a70')
    }
    for(let i=0;i<9;i++)rect(16,20+i*10,58+r()*64,3.6,'#8a8c82');
    rect(-145,128,290,.8,'#64645e');
    label(first?'初始版.pdf':'最终版_真的最终版.pdf',-144,147,12,'#444e47',600);
    label(first?'01 / 12':'12 / 12',144,147,12,'#454b44',650,'right',mono);
    rect(-145,170,84,6,graphite);
    for(let i=0;i<23;i++)rect(72+i*3,166,1+r()*1.5,12,graphite);
    // Fine crease and a folded corner.
    path('M-166 170L-133 199H-166Z','#b6ac93');
    path('M-166 170L-132 199L-134 168Z','#dedbc7','#e8dbc2');
    rect(-166,-199,332,398,u(-166,332,'#c1aa6110','#fff0','#aba99c18'));
    texture(-166,-199,332,398,.155);
    at(-91,-201,0,()=>{
      shadow(3,4,4,()=>rect(-29,-3,58,24,'#212628',4));
      rect(-29,-4,58,19,v(-4,19,'#5f615b','#212726','#444440','#171b1c'),3);
      line('M-25 -3H24','#c6c3ae',1);
      for(let i of [-1,1])line('M'+i*22+' -2q0 9 '+(-i*12)+' 24q'+(-i*12)+' 21 '+(-i*19)+' -2','#b4b6b0',2);
    });
    at(153,-2,.161,()=>{
      shadow(5,12,8,()=>path('M-96 -78H96V63L72 81H-96Z','#988355'),'#382c1680');
      path('M-96 -78H96V63L72 81H-96Z',v(-78,160,...(first?['#99c4b7','#c2ddba','#bad0a4']:['#f3b53f','#ffdc69','#fcd466','#efbc42'])));
      path('M72 81L75 60 96 63Z',first?'#e4f0d0':'#ffe68e');
      at(0,-78,-.05,()=>{rect(-46,-10,92,24,'#e2d0a294',1);texture(-45,-9,90,23,.3)});
      texture(-96,-78,188,146,.12);
      label(first?'昨天说':'还是',-73,-27,30,'#302719',800,'left',song);
      label(first?'删掉它。':'第一版好。',-74,14,32,'#302719',900,'left',song);
      line('M-75 43Q-20 32 61 40L-18 43','#b54220',2.8);
      line('M-24 50L49 46','#b54220',1.8);
    });
  },2);
  pages.set(first,paper);return paper;
}
const seal=baked(138,78,()=>{
  rect(4,5,130,67,null,5,'#bd2e19',5);
  rect(9,10,120,57,null,2,'#bd2e19',1.5);
  label('作 废',69,39,41,'#b62a17',900,'center',song);
  const r=sequence(553);
  for(let i=0;i<1000;i++)c.clearRect(r()*135,r()*78,r()*2,r()*1.8);
},2);
function documentFace(){
  c.drawImage(sheet(first),-170,-207,460,414);
  group(()=>{
    c.globalCompositeOperation='multiply';
    for(const m of marks)at(m.x,m.y,m.rot,()=>c.drawImage(seal,-69,-39,138,78),m.scale);
  });
}
function ball(x,y,r,rot){
  at(x,y,rot,()=>{
    const rng=sequence(951);
    let ring=[];
    for(let k=0;k<15;k++){
      const a=TAU*k/15,d=1-rng()*.21;ring.push([cos(a)*d,sin(a)*d]);
    }
    for(let j=0;j<3;j++){
      const next=ring.map(([x,y])=>[x*.55+rng()*.13-.08,y*.55+rng()*.15-.08]);
      function tri(a,b,d){
        const f=rng();
        path('M'+a+'L'+b+'L'+d+'Z',f>.88?'#e6b84d':v(a[1],1,'#fff5d7',f>.4?'#dadbc9':'#978f7b'),'#acaa98',.019)
      }
      ring.forEach((p,i)=>{
        let n=(i+1)%15;
        tri(p,ring[n],next[i]);tri(next[i],ring[n],next[n]);
        if(j===2)tri(next[i],next[n],[0,0])
      });
      ring=next;
    }
    line('M-.58 -.42l.38 .13m-.41 -.02l.19 .09M.2 .49l.33 -.16','#626259',.055);
  },r)
}
const machine=baked(674,200,()=>{
  c.translate(28,10);
  const body=v(0,145,'#333b37','#6f796e','#464f49','#2d3532','#131b1c');
  shadow(5,14,16,()=>rect(0,1,612,145,'#111b17',22));
  rect(0,0,612,145,body,21,'#151e1f',3);
  rect(0,70,612,67,v(70,68,'#404841','#343d39','#202827'),17,'#121917',2);
  rect(1,1,610,85,v(0,85,'#c6c4a9','#737c71','#626e64','#808577','#a7a895','#3c4846'),19,'#2a322d',2);
  rect(11,8,489,59,v(8,59,'#424842','#1e2724','#b5b296'),10,'#4b544e',1.5);
  rect(16,12,479,47,'#101718',9,'#111917',3);
  rect(25,15,459,13,v(15,13,'#1a1f1c','#535951'),4);
  striped(72,69,366,9,'#f4ad4e');
  rect(146,94,281,30,v(94,30,'#101412','#282d28'),5,'#717365');
  label('K M R    /    S H R E D D E R',286,109,11,'#d6d4b9',700,'center',mono);
  for(let i=0;i<10;i++){
    rect(31+i*10,96,5,25,'#141916',2,'#555b4f');
    rect(438+i*6,97,3,24,'#1a211f',2);
  }
  rect(509,10,93,119,v(8,122,'#474b41','#232b26','#535751'),13,'#adb09d',1);
  rect(538,19,36,101,'#131817',13,'#6a6b59',2);
  rect(546,21,19,96,u(546,19,'#232724','#858677','#515550','#111714'),9);
  for(let i=0;i<6;i++)rect(582,42+i*11,i%2===0?7:4,2,'#a39e7c');
  path('M518 83h11l-5 8Z M518 92h11l-5 8Z','#edb761');
  for(let [x,y] of [[18,74],[490,74],[13,112],[599,12],[597,126],[516,123]])screw(x,y,x+y);
  texture(9,7,594,125,.195);
},2);
function shredder(){
  const speed=action?.type==='grind'?1:0,hot=power*.75+speed*.25;
  at(252+hot*sin(time*130)*1.5,556,0,()=>{
    c.drawImage(machine,-28,-10,674,200);
    cut(rect(22,20,466,34,'#080e10',5),()=>{
      for(let i=0;i<38;i++){
        const x=23+i*12.5;
        rect(x,18,9.5,39,v(18,39,'#101818','#858679','#151916','#6c6e5e','#0d0f0e'));
        for(let j=-1;j<=1;j++){
          const y=22+((i*3+rotor)%17)+j*17;
          rect(x,y,10,6,v(y,6,'#c4bea3','#696a5e','#332e28'));
        }
      }
      rect(22,19,466,36,v(19,36,'#070705c9','#16191248','#0a0f0db0'));
    });
    if(speed||aim()==='grind')rect(20,20,471,32,'#ff7f1a35',6,'#ed8b39',2);
    const on=speed||aim()==='grind',cx=48;
    oval(cx,73,8,8,'#212824','#222823');
    oval(cx,73,5,5,on?'#ffbc48':'#94e4af');
    oval(cx,73,21,21,glow(cx,73,21,on?'#ffa01eaa':'#9cffac5a','#fff0'));
    at(555,35+power*64,0,()=>{
      shadow(2,6,4,()=>rect(-39,-18,78,37,'#692309',7));
      rect(-39,-20,78,35,v(-20,35,'#ffc383','#ff8938','#e5571c','#ae3513'),7,'#58270e',2);
      for(let i=-4;i<=4;i++)rect(i*7-1,-12,3,19,u(i*7-1,3,'#a03808','#ffaf62'),1);
      line('M-30 -16H31','#ffdc96',2);
    })
  });
}
