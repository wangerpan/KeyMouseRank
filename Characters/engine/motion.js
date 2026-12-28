(() => {
'use strict';
const $=id=>document.getElementById(id);
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const pi=Math.PI;
/*@roster*/
/*@profiles*/
/*@shifts*/
const buddy=id=>companions.find(d=>d.id===id);
function signature(id){
 const [hat,eyes,neck,tone]=buddy(id).look;
 return {id,hat,eyes,neck,tone,finish:0};
}
/*@wardrobe*/

function paintBuddy(canvas,gear,fx={},piece=''){
 const {id,hat,neck,eyes,tone}=gear,b=buddy(id);
 const p=canvas.getContext('2d');
 const unit=piece?160:fx.mini?179.2:256;
 p.setTransform(1,0,0,1,0,0);
 p.clearRect(0,0,canvas.width,canvas.height);
 p.scale(canvas.width/unit,canvas.height/unit);
 p.lineJoin=p.lineCap='round';
 if(fx.mini)p.translate(9.6,9.6);
 if(!piece&&!fx.mini)p.translate(48,64);
 const [pale,mid,deep,bottom]=b.colors;
 let {beat=0,lift=0,swing=0,lean=0,smile=false,blink=false,rest=false,
        wink=false,look=0,lookY=0,action=0,travel=0,hop=0,drop=0,thump=0,
        breath=0,hover=0,typing=0,party=0,nap=0,drift=0,grab=0,shadow=false}=fx;
 const awake=smile||wink||hover>.4||lift>.2||typing>0;
 const joy=smile; let motion=beat;
 const press=fx.press||0, reach=fx.reach||0, flair=fx.flair||0, wave=fx.wave||0, shy=fx.shy||0;
 const [cloth,shade,thread]=dyeBox[tone];
 const ink='#262139',snow='#fffdf1',white='#ffffff',shine='#ffffffb8',honey='#ffbc32';
 const gradient=(x,y,u,v,...cols)=>{
   const grad=p.createLinearGradient(x,y,u,v);cols.forEach((c,i)=>grad.addColorStop(i/(cols.length-1),c));return grad;
 };
 const fade=(y,end,...colors)=>gradient(0,y,0,end,...colors);
 const brass=gradient(36,26,115,93,'#fffecd','#ffa418','#fff58c','#ffc141');
 const edge=2.6;
 const shape=(d,c,line=ink,w=edge)=>{
   const q=typeof d==='string'?new Path2D(d):d;
   if(c){p.fillStyle=c;p.fill(q)}
   if(line){p.strokeStyle=line;p.lineWidth=w;p.stroke(q)}
 };
 const line=(d,c=ink,w=edge)=>shape(d,null,c,w);
 const disk=(x,y,a,h,...colors)=>{const q=new Path2D();q.ellipse(x,y,a,h,0,0,Math.PI*2);shape(q,...colors)};
 const dot=(x,y,r,...colors)=>disk(x,y,r,r,...colors);
 const box=(x,y,w,h,r,...colors)=>{const q=new Path2D();q.roundRect(x,y,w,h,r);shape(q,...colors)};
 const at=(x,y,deg,k,draw)=>{
   p.save();p.translate(x,y);p.rotate(deg*Math.PI/180);p.scale(k,k);draw();p.restore();
 };
 const mirror=draw=>{for(const n of [0,1]){p.save();if(n){p.translate(160,0);p.scale(-1,1)}draw(n);p.restore()}};
 const gleam=(x,y,k,c=white,stroke=null)=>at(x,y,0,k,()=>shape('M0 -10Q1 -2 9 0Q1 2 0 10Q-1 2 -9 0Q-1 -2 0 -10Z',c,stroke,2));
 const star=(x,y,k,c,stroke=ink)=>at(x,y,0,k,()=>shape('M0 -11L3.5 -4L11 -3L5.5 2L7 10L0 6L-7 10L-5.5 2L-11 -3L-3.5 -4Z',c,stroke,1.9));
 const bubble=(x,y,r)=>{dot(x,y,r,fade(y-r,y+r,'#dbffff','#57dafa'),'#26729a',1.6);dot(x-r*.28,y-r*.3,r*.25,white,null)};
 const glaze=(x,y,r,...cols)=>{
   const g=p.createRadialGradient(x,y,0,x,y,r);
   cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g;
 };
 const enamel=(x,y,r)=>glaze(x,y,r,pale,mid,deep,bottom);
 const layer=(d,draw)=>{p.save();p.clip(new Path2D(d));draw();p.restore()};
 const icing=(d,w=2.7)=>line(d,shine,w);
 const navy='#233160',plum='#402340',mint='#0e5654',cocoa='#542836';
 function spot(x,y,a,h,angle=-25,color=shine){
   at(x,y,angle,1,()=>disk(0,0,a,h,color,null));
 }
 // The face may move and tilt with its owner. Lenses always share the eye transform.
 function portrait(x,y,k,tilt,style){
   at(x,y,tilt,k,()=>{
     p.scale(1-.22*press,1+.65*press);
     for(const sign of [-1,1]){
       const ex=19*sign+look,closed=rest||blink||(!awake&&style==='cloud');
       disk(sign*28,10,7.5,4,style==='peak'?'#ffb592':'#ff9095',null);
       if(fx.dizzy){
         line('M-8 -1Q-8 -10 1 -9Q10 -8 8 1Q6 8 -1 7Q-7 5 -5 -1Q-3 -5 2 -2',ink,2.8);
       }else if(closed||joy||(wink&&sign===1)){
         at(ex,1,0,1,()=>line(closed?'M-7 -1Q0 6 7 -1':'M-7 3Q0 -7 7 3',ink,3.9));
       }else{
         const cat=style==='cat',wide=style==='bee'||style==='fish',r=wide?8.5:cat?6.2:6.9;
         if(style==='pearl'||cat)line(`M${ex} -4l${sign*9} -3`,ink,2.6);
         disk(ex,lookY,r,style==='snake'?8:9.6,fade(-7,9,'#16132f','#2b213a',cat?'#a75a33':'#595786'),ink,1.3);
         dot(ex-1.8,lookY-3.5,wide?3.2:2.65,white,null);
         dot(ex+2.4,lookY+3.9,1.45,style==='snake'?'#ceff65':'#aceaff',null);
       }
       if(style==='peak')at(ex,-13,sign*-14,1,()=>line('M-5 0H5',cocoa,3));
       if(style==='snake')at(ex,-13,sign*12,1,()=>line('M-4 1Q0 -3 4 1',mint,2.7));
     }
     if(shy>.18||press>.54){
       line('M-6 13Q0 6 6 13',plum,2.5);
       for(const sign of [-1,1]) at(19*sign,-15+2*shy,sign*22,1,()=>line('M-5 0H5',cocoa,2.3));
       disk(27,7,3,4,'#abecff',navy,1.1);
     }else if(style==='cat'||style==='lucky'){
       if(style==='cat')shape('M-4 7Q0 5 4 7Q0 14 -4 7Z','#f26b72',cocoa,1.7);
       line('M-9 11Q-4 17 0 10Q4 17 9 11',ink,2.7);
     }else if(style==='snake'){
       if(!rest){
         const tip=21+(neck==='none'?10:3)*motion;
         line(`M0 13Q6 ${tip} 17 ${tip}l5 -3M17 ${tip}l5 3`,'#a62255',5);
         line(`M0 13Q6 ${tip} 17 ${tip}`,'#ff7a99',2.5);
       }
       line('M-10 9Q0 17 10 9',ink,2.8);
     }else if(rest||style==='cloud'&&!awake||style==='pearl'&&!awake){
       line('M-6 9Q0 15 6 9',ink,2.7);
     }else if(style==='fish'&&!awake){
       disk(0,9,4.5,5.5,'#ff7e74',plum,2.2);dot(0,8,2,plum,null);
     }else{
       shape('M-8 7Q0 10 8 7C7 22 -7 22 -8 7Z',plum,ink,2);
       disk(0,15,4.5,2.9,'#ff7389',null);
     }
     p.rotate((press*7+flair*4)*Math.PI/180);p.translate(-80,-76+thump*2+grab+press*4);eyewear();
   });
 }
 // Headwear rests on a crown line, neckwear on a collar line, independently of face scale.
 function dress(head,collar){
   const mount=([x,y,k,a=0],anchor,draw)=>{
     const cap=anchor===48;
     const deg=cap?-swing*.38+thump*6+grab*3:swing*.32+thump*5+beat*2;
     at(x,y+(cap?-2*grab-5*thump+press*13+flair*6:press*3),a+deg+(cap?1:-1)*flair*9,k,()=>{p.scale(cap?1:1+.23*press,1);p.translate(-80,-anchor);draw()});
   };
   if(neck!=='none')mount(collar,104,scarf);
   if(hat!=='none')mount(head,48,headwear);
 }
 function body(path,x=55,y=36,r=121,edgeColor=bottom){
   shape(path,enamel(x,y,r),edgeColor,3);
 }
 function paw(x,y,angle=0,k=1,color=snow){
   at(x,y,angle,k,()=>{shape('M-9 -6C-20 14 17 16 9 -6Q0 -16 -9 -6Z',fade(-10,10,white,color,'#ffce94'),cocoa,2.3);
     line('M-4 4V8M2 5V9','#c57145',1.6)});
 }
 function wing(x,y,angle,k=1,flip=1){
   at(x,y,angle,k,()=>{p.scale(flip,1);shape('M1 0C-17 3 -36 -17 -34 -35Q-21 -20 -5 -22C14 -20 15 -4 1 0Z',fade(-28,1,snow,pale,mid),bottom);
     line('M-19 -18Q-13 -10 -6 -10',deep,1.9);icing('M-13 -18L-6 -18',2)});
 }
 function finishFace(x,y,k,style='bee',tilt=0,h=null,n=null){
   portrait(x,y,k,tilt,style);
   const z=Math.min(k*.92,(y-21)/51,.78);
   dress(h||[x,y-21,z,tilt],n||[x,y+22,Math.min(.7,k*.9),tilt]);
 }
 function cord(path,w,x=54,y=27,r=132,edgeColor=bottom){
   line(path,edgeColor,w+5);line(path,enamel(x,y,r),w);
   p.save();p.translate(-w*.18,-w*.19);line(path,'#ffffff53',w*.16);p.restore();
 }
 function pinwheel(x,y,k,angle,material=brass){
   at(x,y,angle,k,()=>{for(let j=0;j<4;j++)at(0,0,j*90,1,()=>shape('M0 0Q-8 -16 2 -20Q16 -16 0 0Z',material,cocoa,1.8));dot(0,0,5,snow,cocoa,2)});
 }
 function boot(x,y,facing=1,angle=0){
   at(x,y,angle,1,()=>{p.scale(facing,1);shape('M-8 -7Q3 -13 7 -6Q22 -5 14 5Q11 9 -9 6Z',fade(-7,7,'#ffcf54','#ed6730'),cocoa);icing('M6 -3H10',2)});
 }
 function leaf(x,y,k,a,g='#43ca7f'){
   at(x,y,a,k,()=>{shape('M0 1Q-29 -11 -14 -32Q11 -26 0 1Z',fade(-34,0,'#eeff96',g,'#16756b'),mint,2.4);line('M-11 -23L-1 -3',mint,1.6)});
 }
 function kittenEar(x,y,angle,k=1){
   at(x,y,angle,k,()=>{shape('M-16 4Q-13 -24 1 -32Q13 -23 16 6Z',fade(-31,6,pale,mid),bottom,2.6);
    shape('M-9 -1L0 -20L9 -1Z','#ff8c89',null)});
 }
 function jewel(x,y,r,c=mid){
   dot(x,y,r,glaze(x-r*.3,y-r*.6,r*1.6,white,c,deep),bottom,2.4);spot(x-r*.3,y-r*.5,r*.23,r*.12);
 }

/*@drawings*/
function extraHats(){
  if(hat==='cowboy'){
    const crown='M53 42L58 17Q62 11 72 13Q80 16 88 13Q98 11 102 17L107 42Q80 46 53 42Z';
    const brim='M35 37Q52 46 80 46Q108 46 125 37Q127 45 117 49Q98 52 80 52Q62 52 43 49Q33 45 35 37Z';
    shape('M35 37Q52 33 80 35Q108 33 125 37Q108 47 80 47Q52 47 35 37Z',fade(34,47,'#8f4a2d','#5e2d20'),cocoa,2.4);
    shape(crown,fade(11,45,'#f7ca8c','#c97840','#7a3c26'),cocoa,2.5);
    layer(crown,()=>{
      shape('M64 13Q68 25 65 34Q60 26 60 15ZM96 13Q92 25 95 34Q100 26 100 15Z','#5e281a52',null);
      icing('M61 21Q63 14 71 15M90 15Q97 14 99 20',2.5);
      spot(66,24,4,2,-30);
    });
    const band='M54 33Q80 38 106 33L107 42Q80 46 53 42Z';
    shape(band,fade(33,46,thread,cloth,shade),ink,2.2);
    line('M57 38Q65 40 71 40M89 40Q95 40 103 38',snow,1.7);
    box(73,35,14,10,3,brass,cocoa,2);
    box(76,37.5,8,5,1.5,shade,cocoa,1.4);
    line('M75 40H80',brass,1.8);
    dot(76,37,1.4,white,null);
    shape(brim,fade(37,52,'#f2b974','#bf6d39','#783b26'),cocoa,2.5);
    layer(brim,()=>{
      line('M37 42Q58 49 80 49Q102 49 123 42',cloth,2.2);
      icing('M43 46Q64 50 93 49',2.4);
      spot(44,42,4.5,1.7,18);
      spot(116,42,4.5,1.7,-18);
    });
    return true;
  }
  if(hat==='wizard'){
    const brim='M35 46Q48 38 80 39Q112 38 125 46Q114 52 80 52Q46 52 35 46Z';
    const cone='M51 44Q59 22 81 10Q99 6 115 15Q104 16 98 24Q104 33 109 44Q80 48 51 44Z';
    shape(brim,fade(39,52,cloth,shade,ink),ink,2.5);
    line('M42 48Q74 51 106 49',shine,2.2);
    shape(cone,fade(8,47,thread,cloth,shade),ink,2.5);
    layer(cone,()=>{
      shape('M88 11Q98 16 98 25Q105 18 114 15Q100 6 88 11Z','#1d133845',null);
      shape('M74 20C67 20 65 29 72 32C75 33 78 32 79 30C74 31 70 28 71 23C71.5 21.5 72.5 20.5 74 20Z',brass,null);
      star(89,22,.46,fade(-10,10,'#fff5a0',honey,'#d9781e'),cocoa);
      dot(66,31,1.6,honey,null);
      dot(96,33,1.5,snow,null);
      icing('M60 35Q66 21 82 13',2.7);
      spot(77,15,4,1.7,-24);
    });
    shape('M52 37Q80 42 108 37L109 44Q80 48 51 44Z',fade(37,48,'#fff49e',honey,'#c4681c'),cocoa,2.1);
    shape('M80 38L85 43L80 48L75 43Z',thread,shade,1.8);
    dot(79,41.5,1.4,white,null);
    gleam(119,13,.46,'#fff49e',cocoa);
    return true;
  }
  if(hat==='bucket'){
    const brim='M51 35Q80 39 109 35L124 46Q110 52 80 52Q50 52 36 46Z';
    const crown='M51 36L56 18Q80 13 104 18L109 36Q80 40 51 36Z';
    disk(80,48,40,4.2,shade,ink,2);
    shape(brim,fade(35,52,cloth,shade),ink,2.5);
    layer(brim,()=>{
      line('M46 42Q80 46 114 42',thread,1.5);
      line('M40 46Q80 50 120 46',snow,1.4);
      icing('M46 47Q68 50 96 49',2.2);
    });
    shape(crown,fade(14,39,thread,cloth,shade),ink,2.5);
    layer(crown,()=>{
      line('M59 20Q80 16 101 20',shade,1.6);
      icing('M60 25Q64 18 79 17',2.6);
      spot(71,21,4.5,1.8,-10);
    });
    shape('M52 30Q80 34 108 30L109 36Q80 40 51 36Z',fade(30,39,snow,'#ead8aa','#bda06b'),cocoa,2);
    for(const x of [61,74,87])box(x,31.5,4.5,5.5,1.5,cloth,ink,1.4);
    for(const x of [65,73]){dot(x,25,2.4,brass,cocoa,1.4);dot(x,25,1,ink,null)}
    at(103,33,18,1,()=>{
      shape('M2 1Q10 -5 12 2Q8 7 2 3Z','#40e3cc',mint,1.5);
      shape('M1 2Q9 1 11 7Q5 9 1 4Z',honey,cocoa,1.4);
      dot(-2,0,4.6,fade(-4,5,'#ff5c54','#ff5c54',snow,'#dce4f0'),ink,1.8);
      dot(-3.5,-1.5,1.4,white,null);
      line('M-6 2Q-11 8 -6 10Q-2 10 -3 6',snow,1.8);
    });
    return true;
  }
  if(hat==='chef'){
    const puff='M51 38C40 31 42 15 56 17C59 7 75 7 80 13C85 7 101 7 104 17C118 15 120 31 109 38Z';
    const band='M52 35Q80 39 108 35L106 50Q80 53 54 50Z';
    shape(puff,glaze(69,17,44,white,snow,'#e9f0fa','#c3d0e8'),ink,2.5);
    layer(puff,()=>{
      shape('M46 31Q64 36 80 33Q96 36 114 31L112 41H48Z','#b6c4e06e',null);
      line('M64 35Q63 24 67 18M80 36V18M96 35Q97 24 93 18','#9fb0d1',2);
      icing('M50 26Q49 18 58 19M63 14Q69 10 75 14M87 12Q94 10 99 15',2.6);
      spot(68,14,4.2,2,-16,white);
    });
    shape(band,fade(35,53,thread,cloth,shade),ink,2.4);
    layer(band,()=>{
      line('M53 38Q80 42 107 38',snow,2.2);
      line('M54 48Q80 51 106 48',thread,1.8);
      line('M66 39V49M94 39V49',shade,1.4);
      icing('M57 42Q71 44 86 43',2);
    });
    dot(60,44,2.8,brass,cocoa,1.5);
    dot(59.3,43.3,1,white,null);
    return true;
  }
  if(hat==='aviator'){
    const dome='M46 46Q45 16 80 15Q115 16 114 46Q80 42 46 46Z';
    mirror(()=>{
      shape('M49 34Q39 37 39 48Q41 53 48 51L54 43Z',fade(34,52,thread,cloth,shade),ink,2.3);
      line('M43 49Q46 51 50 47',snow,2.2);
      dot(45,45,2.4,brass,cocoa,1.5);
    });
    shape(dome,fade(15,46,thread,cloth,shade),ink,2.5);
    layer(dome,()=>{
      shape('M75 15H85V44H75Z',fade(15,44,'#a8613b','#6b3826'),cocoa,1.8);
      line('M80 18V42','#ffdba1',1.4);
      icing('M54 27Q59 19 71 18',2.5);
      spot(63,22,4,1.8,-22);
    });
    shape('M47 44Q64 41 80 42Q96 41 113 44Q112 50 104 49Q92 47 80 48Q68 47 56 49Q48 50 47 44Z',fade(41,50,white,snow,'#e8d4b5'),cocoa,2.1);
    line('M46 31H54M106 31H114',cocoa,4.2);
    line('M76 31Q80 29 84 31',cocoa,3.2);
    for(const x of [65,95]){
      disk(x,31,12.5,8.4,brass,cocoa,2.3);
      disk(x,31,9.5,5.8,fade(25,37,'#e8ffff','#66d2f5','#2c649c'),ink,1.8);
      line(`M${x-6} 31l4 -4M${x-1} 33l5 -5`,white,1.8);
      spot(x-4,28.5,2.3,1.2,-25,white);
    }
    return true;
  }
  return false;
}

function extraEyes(){
  if(eyes==='heart'){
    line('M75 74Q80 70 85 74M40 71H47M113 71H120',shade,2.8);
    const outer='M0 -9C-6 -16 -17 -12 -16 -2C-16 6 -7 11 0 14C7 11 16 6 16 -2C17 -12 6 -16 0 -9Z';
    const inner='M0 -5.5C-4.5 -11 -12 -8.5 -11.5 -1.5C-11.5 4.2 -5 8 0 10.2C5 8 11.5 4.2 11.5 -1.5C12 -8.5 4.5 -11 0 -5.5Z';
    for(const x of [61,99]){
      at(x,76,0,1,()=>{
        shape(outer,fade(-14,14,thread,cloth,shade),ink,2.2);
        shape(inner,fade(-10,11,'#ffd9ee9e','#ff6ea85c','#b0489448'),shade,1.7);
        icing('M-13 -4C-12 -10 -7 -11 -3 -8',2);
        line('M-8 -1L-3 -6M-5 3L1 -3',white,1.9);
        spot(-6,-5,2.4,1.2,-30,white);
      });
    }
    dot(47,69,1.8,brass,ink,1.1);
    dot(113,69,1.8,brass,ink,1.1);
    return true;
  }
  if(eyes==='goggles'){
    const chassis='M44 74C44 63 55 62 80 62C105 62 116 63 116 74C116 86 108 90 97 90C89 90 85 83 80 83C75 83 71 90 63 90C52 90 44 86 44 74Z';
    const visor='M49 74C49 67 57 66 80 66C103 66 111 67 111 74C111 82 105 86 96 86C89 86 85 79.5 80 79.5C75 79.5 71 86 64 86C55 86 49 82 49 74Z';
    box(40,70,7,12,2.5,shade,ink,2);
    box(113,70,7,12,2.5,shade,ink,2);
    line('M42 72v8M118 72v8',brass,1.8);
    shape(chassis,fade(62,90,thread,cloth,shade),ink,2.4);
    for(const x of [66,80,94])line(`M${x-3} 64H${x+3}`,ink,2);
    shape(visor,gradient(49,66,111,86,'#fff4a3b8','#ff8569b8','#7d57e8b8','#29d5f5b8'),ink,2.2);
    layer(visor,()=>{
      shape('M51 86L66 64H74L59 86ZM85 86L100 64H106L91 86Z','#ffffff54',null);
      line('M53 77L62 68M89 77L98 68',white,2.1);
      spot(58,70,4,1.6,-25,white);
      spot(96,70,4,1.6,-25,white);
    });
    icing('M50 65Q65 63 80 63.5',2.2);
    return true;
  }
  if(eyes==='half'){
    line('M75 73Q80 69 85 73M40 70H46M114 70H120','#b87a24',2.4);
    line('M76 72.5Q80 69.5 84 72.5','#ffe98f',1.2);
    for(const x of [61,99]){
      const s=x<80?-1:1;
      at(x,76,0,1,()=>{
        shape('M-13.5 -3Q-13.5 11 0 11Q13.5 11 13.5 -3L12.5 -7Q0 -9 -12.5 -7Z',fade(-8,11,'#ffffff42','#9ce3ff54','#6bb8ed38'),null);
        line('M-13.5 -2Q-13.5 11 0 11Q13.5 11 13.5 -2','#b87a24',2.2);
        line('M-12.5 2Q-8 9.5 0 9.8','#ffe98f',1.1);
        const brow=s<0
          ?'M-16 -2C-16 -10 -7 -12 1 -11C8 -10.5 14 -8 14 -3Q13 -1 11 -2C6 -6 -7 -6 -13 -1.5Q-15 -0.5 -16 -2Z'
          :'M16 -2C16 -10 7 -12 -1 -11C-8 -10.5 -14 -8 -14 -3Q-13 -1 -11 -2C-6 -6 7 -6 13 -1.5Q15 -0.5 16 -2Z';
        shape(brow,fade(-12,-1,thread,cloth,shade),ink,2);
        icing(s<0?'M-12 -6Q-5 -9 4 -8.5':'M-4 -8.5Q5 -9 12 -6',1.8);
        dot(s*12.5,-5,1.4,'#ffdf73',null);
        line('M-8 1L-3 -4M-4 4L0 0',white,1.8);
      });
    }
    dot(76,77,1.5,snow,ink,1);
    dot(84,77,1.5,snow,ink,1);
    return true;
  }
  if(eyes==='pixel'){
    const frame='M41 67H119V72H114V81H110V85H88V81H84V73H76V81H72V85H50V81H46V72H41Z';
    shape(frame,fade(67,85,thread,cloth,shade),ink,2.2);
    box(43,68.2,12,2.2,.4,shine,null);
    box(86,68.2,14,2.2,.4,shine,null);
    for(const x of [61,99]){
      const l=x-12;
      shape(`M${l} 71H${l+24}V79H${l+21}V82H${l+3}V79H${l}Z`,fade(71,82,'#343d6e','#1a1b36','#0f0f21'),ink,1.6);
      box(l+3,72.5,3.5,3.5,.3,white,null);
      box(l+6.5,76,3.5,3.5,.3,'#c8f5ff',null);
      box(l+10,72.5,3.5,3.5,.3,'#a0e2ff99',null);
    }
    return true;
  }
  if(eyes==='pilot'){
    line('M41 70H45M115 70H119M75 73Q80 70 85 73','#b87a24',2.5);
    line('M76 72.5Q80 70 84 72.5','#ffe98f',1.1);
    box(67,64,26,4.8,2.2,fade(64,69,thread,cloth,shade),ink,1.9);
    icing('M70 65.8H86',1.5);
    const left='M46 70C47 65 65 65 75 70C76 76 73 84 66 87C57 90 46 86 45 77Z';
    const right='M114 70C113 65 95 65 85 70C84 76 87 84 94 87C103 90 114 86 115 77Z';
    for(const [d,x] of [[left,61],[right,99]]){
      shape(d,fade(66,89,thread,cloth,shade,'#181833'),'#9c651c',2.7);
      shape(d,null,'#ffe885',1.1);
      layer(d,()=>{
        shape(`M${x-17} 79Q${x} 75 ${x+17} 79V91H${x-17}Z`,'#16183075',null);
        shape(`M${x-14} 75L${x-3} 65H${x+3}L${x-8} 77Z`,'#ffffff4a',null);
        line(`M${x-9} 75l5 -5M${x-4} 78l6 -6`,white,1.8);
        spot(x-6,71,3.5,1.5,-24,white);
      });
    }
    dot(76,76.5,1.5,snow,ink,1);
    dot(84,76.5,1.5,snow,ink,1);
    return true;
  }
  return false;
}

function extraNeck(){
  if(neck==='bell'){
    const collar='M37 97Q80 106 123 97Q129 102 122 109Q80 116 38 109Q31 102 37 97Z';
    shape(collar,fade(97,114,thread,cloth,shade),ink,2.3);
    layer(collar,()=>{
      line('M41 103Q80 110 119 103',snow,1.5);
      icing('M43 100Q68 105 95 103',2);
    });
    shape('M80 109Q66 104 65 113Q72 117 80 112Q88 117 95 113Q94 104 80 109Z',fade(106,116,thread,cloth,shade),ink,1.9);
    dot(80,113,3.2,brass,cocoa,1.7);
    dot(80,124,10.5,glaze(76,120,13,'#fffee0','#ffe466','#f09c22','#964d19'),cocoa,2.3);
    line('M70 123Q80 126 90 123',cocoa,2);
    line('M71 121.3Q80 124 89 121.3','#fff6a8',1.5);
    line('M75 128Q80 130 85 128',cocoa,2.2);
    dot(80,127.5,2.4,cocoa,null);
    spot(76,119,3.4,1.9,-30,white);
    gleam(65,122,.38,'#fff49e',cocoa);
    gleam(95,120,.32,white,cocoa);
    return true;
  }
  if(neck==='phones'){
    const band='M40 107Q44 96 80 96Q116 96 120 107Q118 113 111 112Q109 104 80 104Q51 104 49 112Q42 113 40 107Z';
    shape(band,fade(96,113,thread,cloth,shade),ink,2.3);
    layer(band,()=>{
      line('M52 100Q80 98 108 100',shine,2.2);
      line('M66 96V104M94 96V104',shade,1.5);
    });
    mirror(n=>{
      box(43,108,7,9,2.5,fade(108,117,'#eff5ff','#97a6c2','#53607a'),ink,1.8);
      at(50,121,-20,1,()=>{
        disk(5,0,7.5,12.5,fade(-12,12,'#5e587a','#332f4a',ink),ink,2.2);
        line('M5 -8Q8 0 5 8','#7f799e',1.6);
        const cup='M-11 -11C-15 -4 -15 4 -11 11C-3 14 4 12 6 9V-9C4 -12 -3 -14 -11 -11Z';
        shape(cup,fade(-12,12,thread,cloth,shade),ink,2.3);
        disk(-4,0,5.2,7.8,null,fade(-8,8,'#fff7b0',honey,'#c9781c'),1.8);
        dot(-4,0,2.7,n?cloth:thread,ink,1.4);
        icing('M-11 -7Q-13 0 -11 7',2);
        spot(-6,-5,2.6,1.3,-25,white);
      });
    });
    return true;
  }
  if(neck==='watch'){
    const ribbon='M39 96Q80 111 121 96Q125 100 119 104Q80 117 41 104Q35 100 39 96Z';
    shape(ribbon,fade(96,114,thread,cloth,shade),ink,2.2);
    icing('M45 101Q72 109 98 106',1.9);
    line('M47 105Q80 116 113 105',cocoa,3);
    line('M47 105Q80 116 113 105',honey,1.4);
    shape('M80 105Q66 100 66 109Q73 113 80 108Q87 113 94 109Q94 100 80 105Z',fade(102,112,thread,cloth,shade),ink,1.9);
    dot(80,108.5,2.8,null,cocoa,2.8);
    dot(80,108.5,2.8,null,honey,1.3);
    box(77.5,109.5,5,3.5,1.4,fade(109,113,'#fff8b5',honey,'#c4721c'),cocoa,1.5);
    dot(80,123.5,11.5,glaze(76,119.5,14.5,'#fffde0','#ffd559','#d98a22','#7d4418'),cocoa,2.3);
    dot(80,123.5,9.3,null,cloth,1.4);
    dot(80,123.5,8.2,fade(115,132,white,snow,'#e6dfd0'),'#996024',1.4);
    for(const [x,y] of [[80,117.2],[86.3,123.5],[80,129.8],[73.7,123.5]])dot(x,y,1.1,shade,null);
    line('M80 123.5L75.7 119.5M80 123.5L84.6 118.6',ink,1.8);
    dot(80,123.5,1.6,cloth,null);
    icing('M74 119.5Q77 115.5 83 116.5',1.9);
    gleam(94.5,117.5,.4,white,cocoa);
    return true;
  }
  if(neck==='longtie'){
    shape('M42 96Q62 100 78 103L65 113Q51 109 42 96ZM118 96Q98 100 82 103L95 113Q109 109 118 96Z',fade(96,113,white,snow,'#d6e1f2'),ink,2.2);
    line('M49 100L64 109M111 100L96 109','#b5c4de',1.5);
    const blade='M75 107H85L89 127L80 135L71 127Z';
    shape(blade,fade(107,135,thread,cloth,shade),ink,2.2);
    layer(blade,()=>{
      line('M71 114L87 109M70 122L89 116M71 130L89 124',snow,2.4);
      line('M71 118L88 113M70 126L89 120',shade,2);
      icing('M75 111L74 126',2);
    });
    box(73,117.5,14.5,3.6,1.5,gradient(73,117,88,121,'#fff9bd',honey,'#fff299','#d48220'),cocoa,1.4);
    line('M75 119H84',white,1);
    line('M80 109V113',shade,2);
    shape('M73 100Q80 98 87 100L85 109Q80 111 75 109Z',fade(99,110,thread,cloth,shade),ink,2.2);
    spot(78,103,2.6,1.3,-18,white);
    return true;
  }
  if(neck==='wreath'){
    line('M41 103Q80 121 119 103',mint,4.5);
    const leaf=(x,y,deg,k=1)=>at(x,y,deg,k,()=>{
      shape('M0 0Q-6 -7 0 -14Q6 -7 0 0Z',fade(-14,0,'#d0ff8f','#35c278','#13785d'),mint,1.7);
      line('M0 -2V-10','#e8ffbd',1.2);
    });
    for(const [x,y,a,k] of [
      [44,105,-62,.78],[51,109,-122,.82],[64,114,-145,.88],[75,118,-156,.92],
      [85,118,156,.92],[96,114,145,.88],[109,109,122,.82],[116,105,62,.78]
    ])leaf(x,y,a,k);
    const bloom=(x,y,k,dyed)=>at(x,y,0,k,()=>{
      const fill=dyed?glaze(0,-4,8,thread,cloth,shade):glaze(0,-4,8,white,snow,'#ffc7dc');
      const rim=dyed?ink:plum;
      for(let i=0;i<5;i++)at(0,0,72*i,1,()=>disk(0,-5.3,3.7,4.8,fill,rim,1.7));
      dot(0,0,3.6,fade(-3,3,'#fff79e',honey,'#d9781e'),cocoa,1.4);
      dot(-1,-1,1.1,white,null);
    });
    for(const [x,y,k,d] of [[44,104,.82,1],[116,104,.82,1],[61,112,.9,0],[99,112,.9,0],[80,116,1.02,1]])
      bloom(x,y,k,d);
    for(const [x,y,c] of [[52,106,honey],[108,106,honey],[70,118,thread],[90,118,thread]])
      dot(x,y,2,c,ink,1.1);
    gleam(68,126,.35,white,mint);
    gleam(92,126,.35,white,mint);
    return true;
  }
  return false;
}

 function headwear(){
   extraHats();
   const yarn=fade(16,55,thread,cloth,shade);
   if(hat==='beret')at(80,40,-11,1,()=>{
     box(-3,-30,8,14,4,shade);
     shape('M-37 8Q-54 -6 -33 -15Q-5 -27 25 -20Q48 -13 32 5Z',fade(-24,11,thread,cloth,shade));
     box(-35,3,68,9,4,shade,ink,2);
     line('M-32 -7Q-23 -14 -8 -16',shine,2.5);star(19,-6,.72,brass);
   });
   if(hat==='wool'){
     shape('M44 44Q43 15 80 14Q117 15 116 44Z',yarn);
     line('M58 42Q58 26 74 17M80 40V21M102 42Q101 26 87 17',shade,2);
     box(40,37,80,16,7,fade(36,53,thread,cloth));
     for(let i=49;i<115;i+=7)line('M'+i+' 41v7',shade,1.45);
     dot(80,13,9.2,snow);dot(77,11,3,white,null);
   }
   if(hat==='cap'){
     shape('M43 47Q44 18 78 17Q112 17 115 47Z',yarn);
     line('M62 44Q63 29 80 18Q98 28 98 44',shade,2);
     box(74,14,12,6,3,thread,ink,2);
     shape('M42 46Q86 40 123 47Q136 53 116 57Q96 59 42 49Z',cloth);
     star(80,33,.81,white,shade);
   }
   if(hat==='bow')at(101,43,14,1,()=>{
     shape('M0 -4Q-34 -35 -29 -3Q-32 24 0 6Q36 23 27 -5Q30 -33 0 -4Z',fade(-18,13,thread,cloth,shade));
     line('M-18 -7L-6 0L-18 5M18 -7L6 0L18 5',shade,2);
     dot(0,0,8,thread,ink,2.2);dot(-2,-3,2,white,null);
   });
   if(hat==='crown'){
     shape('M52 47L45 17L65 31L80 12L95 31L115 17L108 47Z',brass,'#713d26',2.6);
     for(const [x,y] of [[45,17],[80,12],[115,17]])dot(x,y,4.5,honey,'#713d26',2);
     box(51,41,58,10,5,brass,'#713d26',2);
     shape('M80 25L87 34L80 43L73 34Z',cloth,shade,2);dot(79,32,2,snow,null);
   }
 }
 function scarf(){
   extraNeck();
   if(neck==='knit'||neck==='leaf'){
     if(neck==='knit'){
       pivot(110,107,swing*1.8-12*lift-10*beat);
       shape('M105 106Q107 119 114 137L135 129L117 103Z',fade(102,134,shade,cloth),ink,2.2);
       line('M114 129L129 123M112 123L125 118',snow,2.7);
       for(let x=0;x<5;x++)line('M'+(115+4*x)+' '+(136-1.5*x)+'l1.5 3',shade,2.2);
       p.restore();
     }
     shape('M38 96Q80 103 122 96Q133 99 123 110Q80 115 37 110Q27 100 38 96Z',fade(96,112,thread,cloth,shade),ink,2.2);
     line('M40 100Q66 105 93 103',shine,1.8);
     if(neck==='leaf'){
       shape('M111 107Q85 112 88 95Q108 91 111 107Q113 89 130 94Q133 110 111 107Z',fade(91,112,'#cbff9c','#31bd79'),'#075652',2);
       dot(111,108,5,brass,ink,1.8);
     }else{
       for(const x of [47,52,95,100])line('M'+x+' 101l-1 8',snow,2.3);
       dot(111,106,8,brass,'#673d24',1.9);line('M109 108H113M111 108V111','#70401d',1.6);
     }
   }
   if(neck==='tie'||neck==='sailor'){
     if(neck==='sailor'){
       shape('M37 95L76 104L58 120ZM123 95L84 104L102 120Z',cloth,ink,2.2);
       line('M47 101L59 114L70 106M113 101L101 114L90 106',white,2);
     }
     at(80,106,0,neck==='tie'?.82:.57,()=>{
       shape('M0 -4Q-32 -24 -26 -1Q-33 24 0 5Q33 24 26 -1Q32 -24 0 -4Z',fade(-12,12,thread,cloth,shade));
       box(-6,-7,12,14,4,thread,ink,2);
     });
   }
   if(neck==='camera'){
     line('M40 92Q45 109 64 112L113 112Q121 109 122 95',ink,3);
     at(116,113,-9,1,()=>{
       box(-8,-15,14,6,2,cloth,ink,2);
       box(-19,-11,38,25,6,fade(-11,13,thread,cloth,shade),ink,2);
       box(-15,-8,7,4,1,white,null);dot(2,1,10,brass,ink,1.7);dot(2,1,7,'#345ca0',ink,1.9);dot(0,-1,3,'#d1fbff',null);
     });
   }
 }
 function eyewear(){
   if(['heart','goggles','half','pixel','pilot'].includes(eyes))return extraEyes();
   const rim=eyes==='sun'?ink:shade;
   if(eyes==='none')return;
   if(eyes!=='monocle')line('M75 76Q80 72 85 76M39 73H46M114 73H121',rim,3);
   else line('M112 80Q120 88 117 103Q130 104 126 89','#be8d25',1.8);
   for(const x of eyes==='monocle'?[99]:[61,99]){
     const lens=eyes==='sun'?fade(66,89,'#455d8c','#121e36'):'#84d4ff36';
     if(eyes==='round'||eyes==='monocle'){
       dot(x,76,14.6,lens,eyes==='monocle'?'#a86820':rim,3.5);
       if(eyes==='monocle')dot(x,76,14.4,null,'#ffe486',1.4);
     }else if(eyes==='star')star(x,76,1.53,'#ffd56878',shade);
     else box(x-15,65,30,23,eyes==='sun'?9:6,lens,rim,3.4);
     line('M'+(x-9)+' 73l4 -4',white,2.1);
     if(eyes==='sun')line('M'+(x-5)+' 76l6 -6','#b9edff',1.8);
   }
 }
 if(piece){
   const [x,y,k,draw]={hat:[hat==='bow'?101:80,hat==='bow'?42:32,1.54,headwear],eyes:[80,78,1.59,eyewear],neck:[80,112,1.29,scarf]}[piece];
   at(80,80,0,k,()=>{p.translate(-x,-y);draw()});return;
 }

/*@drawMap*/
 function pivot(x,y,degrees,sx=1,sy=1){
   p.save();p.translate(x,y);p.rotate(degrees*Math.PI/180);p.scale(sx,sy);p.translate(-x,-y);
 }
 const air=lift*14+hop;
 p.save();
 p.translate(lean,drop-air);
 pivot(80,36,swing+beat*1.2,1+thump*.083-lift*.023,1+lift*.035-thump*.09);
 pivot(80,138,0,1-breath*.4,1+breath);
 const rigKind=rigMap[id];
 const posed=rigKind&&(press||reach||flair||wave||shy);
 if(posed){
  if(rigKind==='wing'){motion+=wave*.45+reach*.3+flair*.5;lift+=reach*.45+flair*.35;swing+=wave*8+flair*4-shy*4;thump+=press*.28;}
  else if(rigKind==='fin'){motion+=wave*.5+reach*.25+flair*.42;lift+=reach*.25+flair*.2;swing+=wave*10+flair*4-shy*3;thump+=press*.25;}
  else if(rigKind==='paw'){motion+=wave*.4+reach*.45+flair*.38;lift+=reach*.48+flair*.28;swing+=wave*7+flair*4-shy*5;thump+=press*.32;}
  else if(rigKind==='mech'){motion+=wave*.48+reach*.3+flair*.52;lift+=reach*.35+flair*.3;swing+=wave*6+flair*5-shy*3;thump+=press*.35;}
  else{motion+=wave*.42+reach*.32+flair*.55;lift+=reach*.35+flair*.4;swing+=wave*8+flair*5-shy*4;thump+=press*.24;}
  p.save();
  p.translate(wave*3,shy*5-reach*6-flair*5+press*4);
  pivot(80,96,wave*6+flair*7-shy*6,1+press*.1-shy*.05,1-press*.12+reach*.08-shy*.07);
 }
 draw[id]();
 if(posed){p.restore();p.restore();}
 if(fx.cling){
  const k=fx.cling;
  /*@cling*/
  if(rigKind==='paw')for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,pale);
  if(rigKind==='wing')for(const side of [-1,1])wing(76+side*38,68+side*beat*6-6*k,side*(18+wave*12),1.05*k,side);
  if(rigKind==='fin')for(const side of [-1,1])at(72+side*36,58+side*6*wave,-side*16,k,()=>{shape('M-12 9Q-13-19 0-12Q16-10 12 10Z',mid,bottom,2.2);line('M-4 -7V4M3 -5V5',pale,1.8)});
  if(rigKind==='mech')for(const side of [-1,1])at(76+side*38,66+side*beat*5-6*k,side*-14,k,()=>{box(-11,-11,22,18,6,brass,ink,2.2);line('M-6 -3H6M-6 2H6',snow,1.8)});
  if(rigKind==='spark')at(74,44-4*k,wave*10,k,()=>{gleam(0,0,1.45,white,mid);star(24,8,.55,honey,bottom)});
 }
 p.restore();p.restore();p.restore();
}
// Each profile either specifies its rig and movement settings or has bespoke choreography.
const CORE=new Set();
const rigMap={},waveName={},tipMap={},dialogue={};
for(const [id,p] of Object.entries(profiles)){
 if(p.motion.rig)rigMap[id]=p.motion.rig;
 else CORE.add(id);
 waveName[id]=p.motion.fx;
 tipMap[id]=p.motion.tip;
 dialogue[id]=p.dialogue;
}
const pressureStops=[[0,1,1,0],[200,.95,1.03,0],[450,.8,1.1,1.5],[800,.65,1.2,2],[1200,.45,1.3,2.5],[1600,.30,1.45,3]];
function pressure(ms){
 const a=pressureStops;
 let i=1;
 while(i<5&&ms>a[i][0])i++;
 const t=clamp((ms-a[i-1][0])/(a[i][0]-a[i-1][0]));
 const [,h,w,j]=a[i].map((p,k)=>a[i-1][k]*(1-t)+p*t);
 return {h,w,j};
}
const sin=Math.sin,cos=Math.cos,abs=Math.abs;
const pulse=x=>sin(pi*clamp(x)),loop=(x,n=1)=>sin(2*pi*n*x);
const neutral=()=>({sx:1,sy:1,x:0,y:0,rot:0,arc:0,beat:0,reach:0,wave:0,flair:0,swing:0,amount:0,party:0,bursts:[]});
function applyLimb(f,m,a,w,b,c){
 const k=m.amp;
 if(m.limb==='beat')f.beat=(f.beat||0)+.48*k*b;
 else if(m.limb==='wave')f.wave=(f.wave||0)+.55*k*c;
 else if(m.limb==='reach')f.reach=Math.max(f.reach||0,.72*k*a);
 else if(m.limb==='lift'){f.lift=Math.max(f.lift||0,.65*k*a);f.y-=.05*k*a}
 else if(m.limb==='lean'){f.lean=(f.lean||0)+9*k*w;f.swing=(f.swing||0)+4*k*w}
}
const durations={near:1000,hover:1300,pat:1230,trick:1520,combo:1430,jump:1540,drag:1370,land:790,hide:1170,peek:1540,reunion:1650,wear:870};
function transform(el,ink,cx,cy,kx,ky,degrees){
 const rad=degrees*pi/180,c=cos(rad),s=sin(rad);
 const a=c*kx,b=s*kx,m=-s*ky,d=c*ky;
 const px=ink.l+ink.w/2,py=ink.t+ink.h/2;
 const tx=cx-a*px-m*py,ty=cy-b*px-d*py;
 el.style.transform='matrix('+[a,b,m,d,tx,ty].join(',')+')';
 return {a,b,m,d,tx,ty,ink};
}
const STYLE_ID='kmr-motion-renderer-styles';
const PNG_RE=/^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/;
const VALID_MODES=new Set(['buddy','both','counts']);
const VALID_TALK=new Set(['all','some','off']);

const ICON_PATHS={
  keys:'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zm4 3h.01M12 10h.01M16 10h.01M8 14h8',
  mouse:'M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6zm0 0v6'
};

const CSS_TEXT=`
.kmr-motion-root{
  --kmr-scale:1;
  position:relative;
  width:100%;
  height:100%;
  margin:0;
  padding:0;
  overflow:hidden;
  background:transparent;
  pointer-events:none;
  user-select:none;
  -webkit-user-select:none;
  -webkit-touch-callout:none;
  box-sizing:border-box;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  font-variant-numeric:tabular-nums;
  line-height:1.35;
}
.kmr-motion-root *{box-sizing:border-box;pointer-events:none}
.kmr-motion-root[hidden],.kmr-motion-root [hidden]{display:none!important}
.kmr-motion-layer{
  position:absolute;
  left:0;
  top:0;
  width:100%;
  height:100%;
  display:block;
}
.kmr-motion-rear{z-index:1}
.kmr-motion-shade{
  position:absolute;
  left:0;
  top:0;
  z-index:2;
  border-radius:50%;
  background:radial-gradient(ellipse at center,rgba(21,55,73,.2) 0%,rgba(21,55,73,.07) 48%,rgba(21,55,73,0) 74%);
  will-change:transform,opacity;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-shade{
  background:radial-gradient(ellipse at center,rgba(0,0,0,.38) 0%,rgba(0,0,0,.14) 48%,rgba(0,0,0,0) 74%);
}
.kmr-motion-hero{
  position:absolute;
  inset:0;
  z-index:3;
  background:transparent;
}
.kmr-motion-pet,
.kmr-motion-jewel{
  position:absolute;
  left:0;
  top:0;
  transform-origin:0 0;
  display:block;
  filter:drop-shadow(0 3px 1px rgba(21,55,73,.11));
  will-change:transform;
}
.kmr-motion-fallback{
  position:absolute;
  left:0;
  top:0;
  object-fit:contain;
  display:block;
  filter:drop-shadow(0 3px 2px rgba(21,55,73,.14));
}
.kmr-motion-root[data-dark="true"] .kmr-motion-pet,
.kmr-motion-root[data-dark="true"] .kmr-motion-jewel{
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.36));
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fallback{
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.38));
}
.kmr-motion-root[data-state="dragging"] .kmr-motion-pet{
  filter:drop-shadow(0 6px 3px rgba(23,62,83,.18));
}
.kmr-motion-root[data-dark="true"][data-state="dragging"] .kmr-motion-pet{
  filter:drop-shadow(0 6px 4px rgba(0,0,0,.46));
}
.kmr-motion-front{z-index:4}
.kmr-motion-root[data-mode="counts"] .kmr-motion-hero,
.kmr-motion-root[data-mode="counts"] .kmr-motion-shade,
.kmr-motion-root[data-mode="counts"] .kmr-motion-rear,
.kmr-motion-root[data-mode="counts"] .kmr-motion-front,
.kmr-motion-root[data-mode="counts"] .kmr-motion-speech{display:none!important}
.kmr-motion-stats{
  position:absolute;
  left:0;
  top:0;
  z-index:5;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:calc(8px * var(--kmr-scale));
  width:max-content;
  min-width:calc(192px * var(--kmr-scale));
  max-width:calc(100% - 8px);
  min-height:calc(46px * var(--kmr-scale));
  padding:calc(7px * var(--kmr-scale)) calc(13px * var(--kmr-scale)) calc(7px * var(--kmr-scale)) calc(9px * var(--kmr-scale));
  border-radius:calc(14px * var(--kmr-scale));
  font-size:calc(13.5px * var(--kmr-scale));
  font-weight:670;
  white-space:nowrap;
  color:#172b49;
  background:rgba(252,254,255,.97);
  border:1px solid rgba(21,57,82,.09);
  box-shadow:0 5px 15px rgba(21,57,82,.18);
  transition:box-shadow .18s ease-out,color .15s ease-out;
}
.kmr-motion-root[data-mode="buddy"] .kmr-motion-stats{
  display:none!important;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-stats{
  color:#f1f6ff;
  background:rgba(26,37,54,.95);
  border-color:rgba(175,192,218,.24);
  box-shadow:0 6px 18px rgba(0,0,0,.45);
}
.kmr-motion-root[data-state="dragging"] .kmr-motion-stats{
  box-shadow:0 10px 18px rgba(21,57,82,.24);
}
.kmr-motion-root[data-dark="true"][data-state="dragging"] .kmr-motion-stats{
  box-shadow:0 10px 22px rgba(0,0,0,.55);
}
.kmr-motion-root[data-state="typing"] .kmr-motion-stats{
  color:#174ac6;
}
.kmr-motion-root[data-dark="true"][data-state="typing"] .kmr-motion-stats{
  color:#9ec5ff;
}
.kmr-motion-grip{
  width:.9em;
  height:1.25em;
  flex:none;
  display:block;
  fill:none;
  stroke:#97a6bb;
  stroke-width:3;
  stroke-linecap:round;
  stroke-linejoin:round;
  margin-right:-.18em;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-grip{
  stroke:#8ea3c2;
}
.kmr-motion-metric{
  display:inline-flex;
  flex-direction:column;
  align-items:stretch;
  justify-content:center;
  gap:calc(2.5px * var(--kmr-scale));
  min-width:0;
}
.kmr-motion-line{
  display:inline-flex;
  align-items:center;
  gap:.34em;
}
.kmr-motion-ico{
  width:1.18em;
  height:1.18em;
  flex:none;
  display:block;
  fill:none;
  stroke:#285ed0;
  stroke-width:1.9;
  stroke-linecap:round;
  stroke-linejoin:round;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-ico{
  stroke:#95bcff;
}
.kmr-motion-sep{
  display:block;
  height:.92em;
  width:1px;
  flex:none;
  background:#d6dfeb;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-sep{
  background:rgba(175,192,218,.26);
}
.kmr-motion-track{
  width:100%;
  height:calc(2.5px * var(--kmr-scale));
  min-height:2px;
  border-radius:99px;
  overflow:hidden;
  background:rgba(40,94,208,.15);
}
.kmr-motion-root[data-dark="true"] .kmr-motion-track{
  background:rgba(149,188,255,.2);
}
.kmr-motion-fill{
  display:block;
  height:100%;
  width:0%;
  border-radius:99px;
  background:#285ed0;
  transition:width .24s ease-out,background-color .2s ease-out;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fill{
  background:#78adff;
}
.kmr-motion-fill[data-complete="true"]{
  background:#1da87a;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fill[data-complete="true"]{
  background:#45d9a5;
}
.kmr-motion-status{
  display:none;
  overflow:hidden;
  text-overflow:ellipsis;
  max-width:100%;
  font-weight:640;
}
.kmr-motion-root[data-stopped="true"] .kmr-motion-stats{
  padding-inline:calc(13px * var(--kmr-scale));
}
.kmr-motion-root[data-stopped="true"] .kmr-motion-status{
  display:block;
}
.kmr-motion-root[data-stopped="true"] .kmr-motion-stats > :not(.kmr-motion-status){
  display:none;
}
.kmr-motion-speech{
  position:absolute;
  left:0;
  top:0;
  z-index:6;
  --tail:50%;
  width:max-content;
  max-width:min(calc(100% - 14px),calc(244px * var(--kmr-scale)));
  padding:calc(6px * var(--kmr-scale)) calc(12px * var(--kmr-scale));
  border-radius:calc(12px * var(--kmr-scale));
  font-size:max(10.5px,calc(12.5px * var(--kmr-scale)));
  font-weight:620;
  line-height:1.3;
  text-align:center;
  word-break:break-word;
  overflow-wrap:anywhere;
  color:#1d3550;
  background:#fffdf7;
  border:1px solid rgba(29,53,80,.1);
  box-shadow:0 4px 14px rgba(36,73,115,.18);
}
.kmr-motion-root[data-dark="true"] .kmr-motion-speech{
  color:#f4f7ff;
  background:rgba(30,42,61,.96);
  border-color:rgba(175,192,218,.26);
  box-shadow:0 6px 18px rgba(0,0,0,.46);
}
.kmr-motion-speech::after{
  content:"";
  position:absolute;
  left:var(--tail);
  bottom:calc(-5px * var(--kmr-scale));
  width:calc(10px * var(--kmr-scale));
  height:calc(10px * var(--kmr-scale));
  transform:rotate(45deg);
  background:inherit;
  border-right:inherit;
  border-bottom:inherit;
  border-radius:2px;
}
.kmr-motion-speech.below::after{
  bottom:auto;
  top:calc(-5px * var(--kmr-scale));
  border-right:none;
  border-bottom:none;
  border-left:inherit;
  border-top:inherit;
}
.kmr-motion-speech.side::after{
  top:50%;
  bottom:auto;
  left:calc(-5px * var(--kmr-scale));
  margin-top:calc(-5px * var(--kmr-scale));
  border-right:none;
  border-top:none;
  border-left:inherit;
  border-bottom:inherit;
}
.kmr-motion-speech.side.back::after{
  left:auto;
  right:calc(-5px * var(--kmr-scale));
  border-left:none;
  border-bottom:none;
  border-right:inherit;
  border-top:inherit;
}
.kmr-motion-root[data-quiet="true"] *,
.kmr-motion-root[data-quiet="true"] *::before,
.kmr-motion-root[data-quiet="true"] *::after{
  transition:none!important;
  animation:none!important;
}
`;

function ensureStyles(host){
  const doc=host.ownerDocument||document;
  const rootNode=typeof host.getRootNode==='function'?host.getRootNode():doc;
  const isShadow=typeof ShadowRoot!=='undefined'&&rootNode instanceof ShadowRoot;
  if(isShadow){
    if(rootNode.querySelector('#'+STYLE_ID))return;
    const style=doc.createElement('style');
    style.id=STYLE_ID;
    style.textContent=CSS_TEXT;
    rootNode.appendChild(style);
    return;
  }
  if(doc.getElementById(STYLE_ID))return;
  const style=doc.createElement('style');
  style.id=STYLE_ID;
  style.textContent=CSS_TEXT;
  (doc.head||doc.documentElement).appendChild(style);
}

function makeSvg(doc,className,viewBox,d){
  const ns='http://www.w3.org/2000/svg';
  const svg=doc.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',viewBox);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class',className);
  const path=doc.createElementNS(ns,'path');
  path.setAttribute('d',d);
  svg.appendChild(path);
  return svg;
}

function formatPresses(n){
  return Math.max(0,Math.round(n)).toLocaleString('en-US');
}

function formatMeters(n){
  const v=Math.max(0,n);
  if(v>0&&v<10&&!Number.isInteger(v))return v.toFixed(1)+' m';
  return Math.round(v).toLocaleString('en-US')+' m';
}

const VALID_CLOSET=(()=>{
  const map={};
  if(typeof closet!=='undefined'&&closet&&typeof closet==='object'){
    for(const [k,list] of Object.entries(closet)){
      if(Array.isArray(list)){
        map[k]=new Set(list.map(item=>Array.isArray(item)?item[0]:item).filter(v=>typeof v==='string'));
      }
    }
  }
  return map;
})();

const VALID_DYES=(()=>{
  const set=new Set();
  if(typeof dyeBox!=='undefined'&&Array.isArray(dyeBox)){
    for(const item of dyeBox){
      if(typeof item==='string')set.add(item);
      else if(Array.isArray(item)&&typeof item[0]==='string')set.add(item[0]);
      else if(item&&typeof item==='object'){
        if(typeof item.id==='string')set.add(item.id);
        if(typeof item.key==='string')set.add(item.key);
        if(typeof item.name==='string')set.add(item.name);
      }
    }
  }
  return set;
})();

function validateGear(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const id=typeof raw.id==='string'?raw.id:'';
  if(!id||!buddy(id))return null;
  const base=typeof signature==='function'?(signature(id)||{id}):{id};
  const out={id};
  for(const [slot,allowed] of Object.entries(VALID_CLOSET)){
    const val=raw[slot];
    if(typeof val==='string'&&allowed.has(val)){
      out[slot]=val;
    }else{
      out[slot]='none';
    }
  }
  for(const [k,defVal] of Object.entries(base)){
    if(k==='id'||k in VALID_CLOSET)continue;
    const val=raw[k];
    if(typeof val==='string'&&val){
      if(VALID_DYES.size>0&&VALID_DYES.has(defVal)){
        out[k]=VALID_DYES.has(val)?val:defVal;
      }else{
        out[k]=val;
      }
    }else if(typeof val==='number'&&Number.isFinite(val)){
      out[k]=val;
    }else if(typeof val==='boolean'){
      out[k]=val;
    }else{
      out[k]=defVal;
    }
  }
  return out;
}

function gearSignatureKey(g){
  if(!g)return '';
  const ks=Object.keys(g).sort();
  let s='';
  for(let i=0;i<ks.length;i++)s+=ks[i]+'='+String(g[ks[i]])+'|';
  return s;
}

function englishLines(who,kind){
  const b=buddy(who);
  const hi=b&&Array.isArray(b.hello)&&typeof b.hello[1]==='string'?b.hello[1].trim():'';
  const desc=b&&Array.isArray(b.line)&&typeof b.line[1]==='string'?b.line[1].trim():'';
  const map={
    pat:[hi,'Hehe, right there!','So cozy~','Nice and gentle!'],
    trick:[hi,desc,'Watch this!','Ta-da!'],
    combo:['Whoa, triple tap!','Easy there, haha!','Spinning already!','Okay, okay, I am awake!'],
    jump:['Wheee, liftoff!','Look how high!','Up and away!','What a bounce!'],
    land:['Comfy new spot!','Settled right in!','Right here works!','Safe landing!'],
    hide:['Peeking from the edge...','Just hiding a bit~','Call me anytime!','Saving a corner spot~'],
    reunion:[hi,'Missed you!','Welcome back!','So glad you found me!'],
    wear:['Looking sharp!','Love this outfit!','Fresh new look!','Ready to show off!']
  };
  const list=(map[kind]||[hi||'Hi there!']).filter(Boolean);
  return list.length?list:['Hi there!'];
}

function mount(host){
  if(!host||typeof host.appendChild!=='function'){
    throw new TypeError('KMRMotion.mount requires a valid host HTMLElement');
  }
  const doc=host.ownerDocument||document;
  const win=doc.defaultView||globalThis;
  ensureStyles(host);

  const nowMs=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
  const dim=256;

  // Build isolated DOM tree (no pointer listeners registered by renderer)
  const rootEl=doc.createElement('div');
  rootEl.className='kmr-motion-root';
  rootEl.setAttribute('role','region');
  rootEl.dataset.mode='buddy';
  rootEl.dataset.state='idle';
  rootEl.dataset.dark='false';
  rootEl.dataset.hover='false';
  rootEl.dataset.stopped='false';
  rootEl.dataset.quiet='false';

  const rearCanvas=doc.createElement('canvas');
  rearCanvas.className='kmr-motion-layer kmr-motion-rear';
  rearCanvas.setAttribute('aria-hidden','true');

  const shadeEl=doc.createElement('div');
  shadeEl.className='kmr-motion-shade';
  shadeEl.setAttribute('aria-hidden','true');

  const heroEl=doc.createElement('div');
  heroEl.className='kmr-motion-hero';

  const pet=doc.createElement('canvas');
  pet.className='kmr-motion-pet';
  pet.width=dim;
  pet.height=dim;
  pet.style.width=dim+'px';
  pet.style.height=dim+'px';
  pet.setAttribute('aria-hidden','true');

  const jewel=doc.createElement('canvas');
  jewel.className='kmr-motion-jewel';
  jewel.width=dim;
  jewel.height=dim;
  jewel.style.width=dim+'px';
  jewel.style.height=dim+'px';
  jewel.hidden=true;
  jewel.setAttribute('aria-hidden','true');

  const fallbackImg=doc.createElement('img');
  fallbackImg.className='kmr-motion-fallback';
  fallbackImg.alt='';
  fallbackImg.hidden=true;
  fallbackImg.setAttribute('aria-hidden','true');
  fallbackImg.setAttribute('draggable','false');

  heroEl.appendChild(pet);
  heroEl.appendChild(jewel);
  heroEl.appendChild(fallbackImg);

  const frontCanvas=doc.createElement('canvas');
  frontCanvas.className='kmr-motion-layer kmr-motion-front';
  frontCanvas.setAttribute('aria-hidden','true');

  const speechEl=doc.createElement('div');
  speechEl.className='kmr-motion-speech';
  speechEl.setAttribute('role','status');
  speechEl.setAttribute('aria-live','polite');
  speechEl.setAttribute('aria-atomic','true');
  speechEl.hidden=true;

  const statsEl=doc.createElement('div');
  statsEl.className='kmr-motion-stats';
  statsEl.hidden=true;

  const gripSvg=makeSvg(doc,'kmr-motion-grip','0 0 14 20','M4 4h.1M10 4h.1M4 10h.1M10 10h.1M4 16h.1M10 16h.1');

  const keysMetric=doc.createElement('span');
  keysMetric.className='kmr-motion-metric';
  const keysLine=doc.createElement('span');
  keysLine.className='kmr-motion-line';
  const keysIcon=makeSvg(doc,'kmr-motion-ico','0 0 24 24',ICON_PATHS.keys);
  const countEl=doc.createElement('span');
  countEl.textContent='0';
  keysLine.appendChild(keysIcon);
  keysLine.appendChild(countEl);
  const keysTrack=doc.createElement('span');
  keysTrack.className='kmr-motion-track';
  keysTrack.hidden=true;
  const keysFill=doc.createElement('span');
  keysFill.className='kmr-motion-fill';
  keysTrack.appendChild(keysFill);
  keysMetric.appendChild(keysLine);
  keysMetric.appendChild(keysTrack);

  const sepEl=doc.createElement('i');
  sepEl.className='kmr-motion-sep';
  sepEl.setAttribute('aria-hidden','true');

  const mouseMetric=doc.createElement('span');
  mouseMetric.className='kmr-motion-metric';
  const mouseLine=doc.createElement('span');
  mouseLine.className='kmr-motion-line';
  const mouseIcon=makeSvg(doc,'kmr-motion-ico','0 0 24 24',ICON_PATHS.mouse);
  const metersEl=doc.createElement('span');
  metersEl.textContent='0 m';
  mouseLine.appendChild(mouseIcon);
  mouseLine.appendChild(metersEl);
  const mouseTrack=doc.createElement('span');
  mouseTrack.className='kmr-motion-track';
  mouseTrack.hidden=true;
  const mouseFill=doc.createElement('span');
  mouseFill.className='kmr-motion-fill';
  mouseTrack.appendChild(mouseFill);
  mouseMetric.appendChild(mouseLine);
  mouseMetric.appendChild(mouseTrack);

  const statusEl=doc.createElement('span');
  statusEl.className='kmr-motion-status';
  statusEl.setAttribute('aria-live','polite');

  statsEl.appendChild(gripSvg);
  statsEl.appendChild(keysMetric);
  statsEl.appendChild(sepEl);
  statsEl.appendChild(mouseMetric);
  statsEl.appendChild(statusEl);

  rootEl.appendChild(rearCanvas);
  rootEl.appendChild(shadeEl);
  rootEl.appendChild(heroEl);
  rootEl.appendChild(frontCanvas);
  rootEl.appendChild(statsEl);
  const candy=doc.createElement('span');
  candy.hidden=true;
  candy.setAttribute('aria-hidden','true');
  candy.style.cssText='position:absolute;z-index:4;line-height:1;transform:translate(-50%,-50%) rotate(-18deg)';
  candy.textContent='🍬';
  rootEl.appendChild(candy);
  rootEl.appendChild(speechEl);
  host.appendChild(rootEl);

  const mask=doc.createElement('canvas');
  mask.width=dim;
  mask.height=dim;
  const mctx=mask.getContext('2d',{willReadFrequently:true});
  const ctx=pet.getContext('2d');
  const jctx=jewel.getContext('2d');
  const rear=rearCanvas.getContext('2d');
  const front=frontCanvas.getContext('2d');

  // System reduced-motion detection
  let reducedMedia=null;
  let systemReduced=false;
  if(typeof win.matchMedia==='function'){
    try{
      reducedMedia=win.matchMedia('(prefers-reduced-motion: reduce)');
      systemReduced=Boolean(reducedMedia&&reducedMedia.matches);
    }catch{
      reducedMedia=null;
    }
  }
  let explicitReduced=null;

  const state={
    gear:null,
    png:'',
    mode:'buddy',
    scale:1,
    talk:'all',
    autoHide:false,
    en:false,
    dark:false,
    active:true,
    rest:false,
    status:'',
    presses:0,
    meters:0,
    pressGoal:0,
    meterGoal:0,
    reduced:systemReduced,
    hidden:false,
    hasTotals:false
  };

  // Engine closure variables (isolated per mount instance)
  let id='C';
  let pos={x:.5,y:.5};
  let aim={x:0,y:0};
  let W=420;
  let H=760;
  let frame=null;
  let geo={w:128,h:128,bw:128,bh:128,sw:0,sh:0,gap:0};
  let base=null;
  let baseKey='';
  let buddyScale=1;
  let seq=null;
  let down=null;
  let over=false;
  let near=false;
  let zone='';
  let entered=0;
  let tucked=null;
  let lastTucked=null;
  let lastHover=0;
  let lastInput=nowMs();
  let resting=false;
  let quiet=state.reduced;
  let vel=0;

  let placement={x:0,y:0,left:false,right:false,top:false,bottom:false,shared:false};
  let hasExplicitPlace=false;

  let destroyed=false;
  let dirty=true;
  let effectDirty=false;
  let rafId=0;
  let timerId=0;
  let speakTimer=0;
  let typingUntil=0;
  // Only passive feedback is coalesced. Pointer actions always wake the next frame.
  const sleepAfter=36000,feedbackGap=3200;
  let lastFeedback=-Infinity;
  let lastPetDim=dim;
  let lastLayerW=0;
  let lastLayerH=0;
  let lastLayerDpr=0;
  let dprMedia=null;
  let resizeObserver=null;

  const isStopped=()=>!state.active||state.rest;
  const visibleBuddy=()=>state.mode!=='counts';
  const hasVectorBuddy=()=>Boolean(state.gear)&&visibleBuddy();
  const isInteractive=()=>!destroyed&&!state.hidden&&!isStopped()&&hasVectorBuddy();

  function axes(){
    return {
      ex:placement.left?-1:placement.right?1:0,
      ey:placement.top?-1:placement.bottom?1:0
    };
  }
  const atEdge=()=>Boolean(placement.left||placement.right||placement.top||placement.bottom);
  function isSharedEdge(){
    const sh=placement.shared;
    if(!sh)return false;
    if(typeof sh==='boolean')return sh;
    if(typeof sh==='object'){
      return Boolean(
        (placement.left&&sh.left)||
        (placement.right&&sh.right)||
        (placement.top&&sh.top)||
        (placement.bottom&&sh.bottom)
      );
    }
    return false;
  }

  const cycles=new Map();
  function nextChoice(key,n=4){
   const k=id+'/'+key;
   let entry=cycles.get(k)||{bag:[],last:-1};
   if(!entry.bag.length){
    entry.bag=Array.from({length:n},(_,i)=>i);
    for(let j=n-1;j>0;j--){const r=Math.floor(Math.random()*(j+1));[entry.bag[j],entry.bag[r]]=[entry.bag[r],entry.bag[j]]}
    if(n>1&&entry.bag[n-1]===entry.last)[entry.bag[0],entry.bag[n-1]]=[entry.bag[n-1],entry.bag[0]];
   }
   entry.last=entry.bag.pop();cycles.set(k,entry);return entry.last;
  }
  const getMotion=(who=id)=>profiles[who].motion;
  /*@reactions*/
  function react(f,k,ctx){
   const fn=reactions[id];
   if(fn)fn(f,k,{role:waveName[id],add:(...fx)=>f.bursts.push(...fx),...ctx});
  }
  function perform(f,u){
   const t=clamp(u/.84),a=Math.sin(pi*t);
   f.action=a;f.travel=t;
   f.smile=t>.52&&t<.8;f.wink=t>.16&&t<.36;
   f.beat=a*(.58+.42*Math.sin(t*4*pi));
   react(f,'greet',{u,t,a});
  }
  function squash(f,ms){
   const {h,w}=pressure(ms),k=(1-h)/.7;
   Object.assign(f,{press:k,sx:w,sy:h,blink:k>.45,wink:k>.15,breath:0,grip:true,shy:k*.6,
    wave:loop(ms/1000,3)*k*.42,beat:sin(ms*.013)*k*.44,
    swing:ms>=1450?sin(ms*.042)*1.4:0,lookY:-k*3});
   if(!CORE.has(id)){
    const m=getMotion(id);
    f.wave*=m.amp;f.beat*=m.amp;
    if(m.limb==='reach')f.reach=.65*k;
    if(m.limb==='wave')f.wave=k*m.amp;
    if(m.limb==='lean')f.lean=8*k*sin(ms*.015);
    if(m.vibe==='shy')f.shy=Math.min(1,k*.85);
   }
   react(f,'press',{pressure:k,ms});
  }
  function idle(f,now){
   if(CORE.has(id)){
    const t=now/1000;
    f.drift=sin(t*2.1);f.breath=.015*sin(t*2.8);
    f.blink=now%4500>4330;
    f.wave=.22*sin(t*2.6);
    if(!axes().ey&&profiles[id].motion.floatIdle)f.y=-.025*(1+sin(t*2.1));
    if(resting){f.rest=true;f.breath=.026*sin(t*1.5)-.04}
    if(near){f.look=aim.x*3.5;f.lookY=aim.y*2.4;f.swing=aim.x*3.4}
    if(over){f.hover=1;f.wink=now-entered<350}
    return;
   }
   const m=getMotion(id),t=now/1000*m.tempo,k=m.amp;
   f.drift=sin(t*2.1)*k;f.breath=(m.vibe==='chill'?.022:.015)*sin(t*2.8);
   f.blink=now%4500>4330;
   f.wave=.22*k*sin(t*2.6);f.beat=(m.limb==='beat'?.28:.12)*k*sin(t*3.1);
   if(m.limb==='lean')f.lean=3.2*k*sin(t*2.1);
   if(!axes().ey&&(m.water||m.limb==='lift'))f.y=-.025*k*(1+sin(t*2.1));
   if(resting){f.rest=true;f.breath=.026*sin(now/1000*1.5)-.04}
   if(near){f.look=aim.x*3.5;f.lookY=aim.y*2.4;f.swing=aim.x*3.4*k}
   if(over){f.hover=1;f.wink=now-entered<350}
  }
  function directCustom(f,k,v,u,amp,a,w,b,c,wave){
   const m=getMotion(id),role=m.fx,sign=pos.x>.63?-1:1,sp=m.amp;
   const add=(...fx)=>f.bursts.push(...fx);
   if(k==='near'||k==='hover'){
    f.smile=false;f.look=aim.x*3.5;f.lookY=aim.y*2.4;
    if(k==='near'){
     if(!v){f.lookY-=3*a;f.sy=1+.06*a;f.reach=.42*a}
     if(v===1){f.swing=-10*a*sp;f.lookY=-2*a;f.wave=a}
     if(v===2){f.look=5*w;f.swing=w*6*sp;f.x=w*.025}
     if(v===3){f.beat=.8*abs(b);f.reach=a;f.y=-.04*a;f.travel=u*.5;f.action=.45*a}
    }else{
     f.hover=1;
     if(!v){f.blink=a>.66;f.swing=4*w*sp;f.thump=.6*a}
     if(v===1){f.reach=a;f.beat=a;f.wink=true;f.swing=-8*a*sp}
     if(v===2){f.sx=1+.1*a;f.sy=1+.08*a;f.reach=.8*a;f.wave=-a;f.blink=a>.8}
     if(v===3){f.swing=b*6*sp;f.wave=c;f.beat=.86*wave;f.y=-.04*abs(w);f.travel=u*.5;f.action=.45*a}
    }
    if(m.vibe==='shy'){f.shy=.65*a;f.blink=f.blink||a>.58}
    else if(m.vibe==='bouncy'){f.y-=.06*a*sp;f.party=.45*a}
    else if(m.vibe==='bold'){f.sy+=.05*a;f.lean=-5*a;f.beat=abs(b)}
    else if(m.vibe==='chill'){f.swing*=.6;f.wave=w*.6}
    else if(m.vibe==='quirky'){f.rot=10*w*sp;f.look=5*b}
    else if(m.vibe==='grace'){f.lift=.5*a;f.wave=c*.7}
    if(m.water&&v===1)add('foam');
    applyLimb(f,m,a,w,b,c);
    return;
   }
   if(k==='pat'){
    f.hover=1;f.blink=a>.74;add('heart');
    if(v===0){f.reach=a;f.swing=-10*w*sp;f.y=-.08*a;f.thump=.55*b;f.beat=a}
    if(v===1){f.shy=.46*a;f.swing=16*w*sp;f.x=.105*wave;f.thump=.9*a;f.reach=.35*a}
    if(v===2){f.reach=a;f.wave=c;f.beat=abs(c);f.swing=-8*b*sp;f.sy=1+.06*a;f.travel=u*.5;f.action=.5*a}
    if(v===3){f.rot=360*smooth(u);f.y=-.23*a;f.wave=w;f.beat=a;f.party=.7*a}
    if(v===0){
     if(m.vibe==='bouncy'){f.y=-.16*abs(b)*sp;f.party=a;add(role)}
     else if(m.vibe==='chill'){f.swing=8*w;f.wave=a;f.lift=.4*a;add(role)}
     else if(m.vibe==='shy'){f.shy=.75*a;f.x=-.10*w*sign;f.blink=a>.45}
     else if(m.vibe==='bold'){f.sy=1+.12*a;f.reach=a;f.thump=.8*pulse((u-.55)/.25);add(role)}
     else if(m.vibe==='quirky'){f.x=.16*b;f.rot=14*w;f.party=.7*a;add(role)}
     else if(m.vibe==='grace'){f.rot=-12*w;f.lift=.6*a;f.wave=a;add(role)}
    }
    applyLimb(f,m,a,w,b,c);
   }else if(k==='trick'){
    const [mv,fx]=m.tricks[v]||['act',role];
    f.beat=.9*a*loop(u,3)*sp;f.swing=7*w*sp;f.wave=b*sp;
    if(mv==='act'){
     const q=clamp(u/.86),pa=pulse(q);
     f.action=pa;f.travel=q;f.party=pa;f.y=-.14*pa*sp;
     f.lean=10*pa*sin(3*pi*q)*sp;f.swing=8*pa*sin(2*pi*q);
     f.beat=pa*(.6+.4*sin(4*pi*q))*sp;f.reach=.65*pa;f.wink=q>.16&&q<.36;
    }else if(mv==='leap'){
     f.y=-.50*a*sp;f.rot=360*smooth(u);f.thump=1.4*pulse((u-.8)/.2);f.party=a;f.travel=u;f.action=.7*a;
    }else if(mv==='spin'){
     f.rot=-360*smooth(u);f.sy=1-.15*a;f.sx=1+.13*a;f.wave=loop(u,3);f.beat=a;f.party=a;
    }else if(mv==='dash'){
     f.x=.38*sign*loop(u,2)*sp;f.y=-.18*abs(c)*sp;f.rot=18*loop(u,2);f.travel=u;f.action=.6*a;
    }else if(mv==='pounce'){
     f.x=(aim.x||sign)*.34*a*sp;f.y=-.34*a*sp;f.reach=a;f.beat=a;f.rot=20*w;f.action=a;f.travel=u;
    }else if(mv==='hover'){
     f.y=-.52*a*sp;f.x=.42*w*sp;f.rot=28*w;f.wave=loop(u,5);f.lift=a;f.travel=u;f.action=.7*a;
    }else if(mv==='roll'){
     f.rot=360*smooth(u);f.x=.30*w*sp;f.y=-.14*a;f.shy=.3*a;f.beat=b;f.party=.7*a;
    }else if(mv==='bounce'){
     const bn=abs(sin(3*pi*u));
     f.y=-.38*bn*a*sp;f.sx=1+.15*cos(6*pi*u)*a;f.sy=1-.15*cos(6*pi*u)*a;f.party=a;f.beat=c;
    }else if(mv==='shrink'){
     f.sx=f.sy=1-.88*Math.pow(a,3);f.y=-.30*a;f.action=a;f.travel=u;
    }else if(mv==='sway'){
     f.swing=15*b*sp;f.rot=17*b*sp;f.x=.22*b*sp;f.y=-.16*abs(c);f.beat=loop(u,4);f.party=a;f.wave=c;f.action=.7*a;f.travel=u;
    }else if(mv==='slam'){
     const hit=pulse((u-.44)/.26);
     f.y=u<.44?-.44*pulse(u/.44)*sp:0;f.thump=1.8*hit;f.sx=1+.24*hit;f.sy=1-.24*hit;f.action=a;f.travel=u;
    }else if(mv==='dive'){
     f.y=-.52*a*sp;f.rot=56*w;f.water=true;f.travel=u;f.action=.6*a;f.wave=c;
    }
    applyLimb(f,m,a,w,b,c);
    if(m.water&&(fx==='foam'||fx==='splash'))f.water=true;
    add(fx||role);
   }else if(k==='combo'){
    f.dizzy=v===2&&a>.32;f.wave=loop(u,4)*sp;f.beat=f.wave;f.reach=abs(c);
    f.party=a;f.action=.65*a;f.travel=u;
    if(v===0){f.y=-.27*abs(c)*a*sp;f.sx=1+.16*wave;f.swing=7*c}
    if(v===1){f.x=.08*loop(u,6);f.swing=12*c*sp;f.shy=.65*a;f.sx=1+.09*c}
    if(v===2){f.rot=26*c;f.y=-.09*a;f.swing=9*w;add('daze')}
    if(v===3){f.sx=1-.65*abs(w);f.y=-.27*a;f.rot=22*b;add('star')}
    if(m.vibe==='shy')f.shy=Math.max(f.shy||0,.8*a);
    if(m.vibe==='quirky'&&v===2)f.x=.24*c;
    if(m.vibe==='bold')f.thump=.8*abs(c);
    applyLimb(f,m,a,w,b,c);
    add(role);
   }else if(k==='drag'){
    f.grab=1;f.lift=.6;f.smile=false;f.drop=9;
    f.swing=[6*w,2*b,13*c,16*b][v]*sp;f.beat=[c,.76*a,loop(u,5),b][v]*sp;
    f.reach=[abs(w),a,abs(c),0][v];f.wave=[b,-a,loop(u,4),w][v]*sp;
    f.shy=v===2?a*.43:m.vibe==='shy'?a*.35:0;f.sy=1+[.14,.04,.09,.19][v]*a;
    if(v===1)f.sx=1-.1*a;
    applyLimb(f,m,a,w,b,c);
   }else if(k==='land'){
    const bounce=abs(sin(pi*2*u))*(1-u);
    f.thump=(v===2?2:m.vibe==='bold'?1.7:1.3)*cos(u*5*pi)*(1-u)**2;
    if(v===0)f.y=-(m.vibe==='bouncy'?.30:.23)*bounce;
    if(v===1){f.rot=360*smooth(u);f.x=.18*w;f.y=-.12*a}
    if(v===2){f.sy=1-.25*a;f.sx=1+.16*a;f.swing=-7*a;f.blink=true}
    if(v===3){f.reach=a;f.wave=c;f.beat=b;f.swing=9*wave;f.party=.7*a;add(role)}
    if(m.water)f.water=true;
   }else if(k==='reunion'){
    const power=[.69,.93,1.18,1.38][amp]||1;
    f.reach=abs(b);f.wave=loop(u,4)*sp;f.beat=abs(c)*sp;f.smile=true;
    f.party=a;f.action=.75*a;f.travel=u;
    f.y=-power*[.29*abs(w),.49*a,.36*abs(c),.48*a][v];
    f.x=sign*power*[.16*b,.36*a,.26*w,.09*w][v];
    f.rot=[-12*b,17*w,16*c,360*smooth(u)][v];
    if(m.reunion==='pounce'){if(v===1)f.cling=a;f.x=sign*power*[.24*b,.42*a,.28*w,.12*w][v]}
    else if(m.reunion==='twirl'){if(v===0)f.rot=-360*smooth(u);f.wave=loop(u,5)}
    else if(m.reunion==='bounce'){f.y=-power*[.36*abs(b),.50*a,.42*abs(c),.46*a][v];f.sx=1+.12*b}
    else if(m.reunion==='splash'){if(m.water||v===0)f.water=true;if(v===0)add('rainbow');f.y=-power*[.42*a,.52*a,.38*abs(c),.48*a][v]}
    else if(m.reunion==='parade'){f.action=a;f.reach=a;f.lean=10*w}
    applyLimb(f,m,a,w,b,c);
    add(v===1?'heart':role);
    if(amp>1)add('heart');
    if(amp===3)add('confetti');
   }
  }
  function direct(f,k,v,u,amp=1){
   const a=pulse(u),w=loop(u),b=loop(u,2),c=loop(u,3),wave=a*b;
   const role=waveName[id]||'star',sign=pos.x>.63?-1:1;
   f.amount=a;f.u=u;f.v=v;f.k=k;f.flair=wave*.7;
   f.wave=wave;f.beat=wave*.72;f.smile=k!=='near'&&u>.14&&u<.74;
   if(CORE.has(id))directCore(f,k,v,u,amp,a,w,b,c,wave,role,sign);
   else directCustom(f,k,v,u,amp,a,w,b,c,wave);
   react(f,k,{v,u,amp,a,w,b,c,wave,sign});
   if(CORE.has(id)&&k==='reunion'){
    if(amp>1)f.bursts.push('heart');
    if(amp===3)f.bursts.push('confetti');
   }
  }
  function directCore(f,k,v,u,amp,a,w,b,c,wave,role,sign){
   const add=(...fx)=>f.bursts.push(...fx);
   if(k==='near'||k==='hover'){
    f.smile=false;f.look=aim.x*3.5;f.lookY=aim.y*2.4;
    if(k==='near'){
     if(!v){f.lookY-=3*a;f.sy=1+.06*a;f.reach=.42*a}
     if(v===1){f.swing=-10*a;f.lookY=-2*a;f.wave=a}
     if(v===2){f.look=5*w;f.swing=w*6;f.x=w*.025}
     if(v===3){f.beat=.8*abs(b);f.reach=a;f.y=-.04*a}
    }else{
     f.hover=1;
     if(!v){f.blink=a>.66;f.swing=4*w;f.thump=.6*a}
     if(v===1){f.reach=a;f.beat=a;f.wink=true;f.swing=-8*a;f.shy=0}
     if(v===2){f.sx=1+.1*a;f.sy=1+.08*a;f.reach=.8*a;f.wave=-a;f.blink=a>.8}
     if(v===3){f.swing=b*6;f.wave=c;f.beat=.86*wave;f.y=-.04*abs(w)}
    }
    return;
   }
   if(k==='pat'){
    f.hover=1;f.blink=a>.74;add('heart');
    if(v===0){f.reach=a;f.swing=-10*w;f.y=-.08*a;f.thump=.55*b;f.beat=a}
    if(v===1){f.shy=.46*a;f.swing=16*w;f.x=.105*wave;f.thump=.9*a;f.reach=.35*a}
    if(v===2){f.reach=a;f.wave=c;f.beat=abs(c);f.swing=-8*b;f.sy=1+.06*a}
    if(v===3){f.rot=360*smooth(u);f.y=-.23*a;f.wave=w;f.beat=a}
   }else if(k==='trick'){
    if(v===0){
     perform(f,u);f.y=-(f.hop||0)/103;f.hop=0;f.swing=(f.swing||0)*1.4;
     f.reach=a*.64;add(role);
    }else{
     f.beat=.92*a*loop(u,3);f.swing=7*w;f.wave=b;
    }
   }else if(k==='combo'){
    f.dizzy=v===2&&a>.32;f.wave=loop(u,4);f.beat=f.wave;f.reach=abs(c);
    if(v===0){f.y=-.27*abs(c)*a;f.sx=1+.16*wave;f.swing=7*c}
    if(v===1){f.x=.08*loop(u,6);f.swing=12*c;f.shy=.65*a;f.sx=1+.09*c}
    if(v===2){f.rot=26*c;f.y=-.09*a;f.swing=9*w;add('daze')}
    if(v===3){f.sx=1-.65*abs(w);f.y=-.27*a;f.rot=22*b;add('star')}
   }else if(k==='drag'){
    f.grab=1;f.lift=.6;f.smile=false;f.drop=9;
    f.swing=[6*w,2*b,13*c,16*b][v];f.beat=[c,.76*a,loop(u,5),b][v];
    f.reach=[abs(w),a,abs(c),0][v];f.wave=[b,-a,loop(u,4),w][v];
    f.shy=v===2?a*.43:0;f.sy=1+[.14,.04,.09,.19][v]*a;
    if(v===1)f.sx=1-.1*a;
   }else if(k==='land'){
    const bounce=abs(sin(pi*2*u))*(1-u);
    f.thump=(v===2?2:1.3)*cos(u*5*pi)*(1-u)**2;
    if(v===0)f.y=-.23*bounce;
    if(v===1){f.rot=360*smooth(u);f.x=.18*w;f.y=-.12*a}
    if(v===2){f.sy=1-.25*a;f.sx=1+.16*a;f.swing=-7*a;f.blink=true}
    if(v===3){f.reach=a;f.wave=c;f.beat=b;f.swing=9*wave;add(role)}
   }else if(k==='reunion'){
    const power=[.69,.93,1.18,1.38][amp]||1;
    f.reach=abs(b);f.wave=loop(u,4);f.beat=abs(c);f.smile=true;
    f.y=-power*[.29*abs(w),.49*a,.36*abs(c),.48*a][v];
    f.x=sign*power*[.16*b,.36*a,.26*w,.09*w][v];
    f.rot=[-12*b,17*w,16*c,360*smooth(u)][v];
   }
  }
  function fly(f,u,v,ms){
   const {j}=pressure(ms);
   const z=clamp((u-.085)/.71),a=pulse(z),w=loop(z),b=loop(z,2);
   const rise=1-Math.pow(1-clamp(z/.44),2);
   const curve=z<.44?rise:z<.55?1:1-Math.pow((z-.55)/.45,2);
   const after=clamp((u-.795)/.205);
   const rebound=sin(after*4*pi)*(1-after)**1.6;
   f.arc=j*curve;f.k='jump';f.u=u;f.v=v;f.amount=pulse(u);
   f.reach=a;f.flair=loop(u,2);
   f.beat=loop(z,3);f.smile=a>.15;f.wave=b;
   f.sx=1-.18*pulse(u/.24)+.15*rebound;
   f.sy=1+.38*pulse(u/.24)-.22*rebound;
   f.y=-.16*Math.max(0,-rebound);
   const spin=360*smooth((z-.14)/.74),dive=90*smooth((z-.4)/.37)*(1-smooth((u-.73)/.18));
   const add=(...a)=>f.bursts.push(...a);
   if(!CORE.has(id)){
    const m=getMotion(id),role=m.fx,st=m.jumps[v]||'flip';
    f.water=m.water||st==='dive'||st==='breach';
    f.party=a*.8;
    if(st==='flip'){f.rot=spin;f.sx-=.10*a;f.sy-=.12*a;f.travel=z;add(role)}
    else if(st==='backflip'){f.rot=-spin;f.wave=loop(z,3);f.travel=z;add(role)}
    else if(st==='dive'){f.rot=-dive+24*w;f.x=.12*w;f.wave=loop(z,3);add('foam')}
    else if(st==='breach'){f.rot=66*w;f.x=.22*w;f.wave=loop(z,4);add('foam')}
    else if(st==='glide'){f.x=.46*w;f.rot=24*w;f.lift=a;f.wave=loop(z,4);f.travel=z}
    else if(st==='rocket'){f.rot=6*b;f.wave=loop(z,5);f.action=a;f.travel=z;add('rocket')}
    else if(st==='spin'){f.rot=spin;f.x=.16*w;f.wave=loop(z,5);f.action=.7*a;add(role)}
    else if(st==='slam'){const flat=pulse((u-.75)/.21);f.rot=22*w;f.thump=2*pulse((u-.76)/.19);f.sx+=.26*flat;f.sy-=.32*flat;add('dust')}
    else if(st==='hop3'){f.arc=z<.55?j*pulse(z/.55):z<.81?.48*j*pulse((z-.55)/.26):.22*j*pulse((z-.81)/.19);f.x=.18*w;f.rot=10*b;add(role)}
    else if(st==='float'){f.x=.20*b;f.rot=-14*b;f.lift=a;add(m.water?'bubble':'chute')}
    else{f.rot=spin;add(role)}
   }
   react(f,'jump',{v,u,a,w,b,z,spin,dive,j,ms});
   if(u<.09){
    const start=pressure(ms),m=smooth(u/.09);
    f.sx=start.w*(1-m)+f.sx*m;f.sy=start.h*(1-m)+f.sy*m;
    f.press=(1-start.h)/.7*(1-m);f.grip=true;
   }
  }
  function paintEffects(f,cx,floor){
   const p=front,{l,t,w,h}=frame,x=l+w/2,y=t+h/2;
   const unit=clamp(geo.bw/152,.48,1.48),u=f.u||0,a=f.amount||0;
   const navy='#29436c',snow='#fffdfa',pink='#ff6486';
   function at(x,y,k,r,fn,g=p){
    // Front and rear artwork share the same local origin, including nested effects.
    for(const layer of [p,rear]){layer.save();layer.translate(x,y);layer.rotate(r);layer.scale(k,k)}
    fn(g);rear.restore();p.restore();
   }
   function path(d,fill,stroke,weight=2,g=p){
    const q=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(q)}if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke(q)}
   }
   function oval(x,y,w,h,fill,stroke,g=p){
    g.beginPath();g.ellipse(x,y,abs(w),abs(h),0,0,pi*2);
    if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}
   }
   function mark(which){
    if(which==='heart')path('M0 11C-28-6-9-18 0-8C9-18 28-6 0 11Z',pink,snow);
    else if(which==='star'||which==='daze')path('M0-12L4-4L13-3L6 3L8 12L0 7L-8 12L-6 3L-13-3L-4-4Z','#ffdb54','#975322');
    else if(which==='gem'){oval(0,0,10,10,'#ffe5fa','#bb6ba0');oval(-3,-4,4,3,'white')}
    else if(which==='letter'){path('M-16-10H16V11H-16Z',snow,navy);path('M-16-9L0 3L16-9',null,navy);oval(0,2,3,3,pink)}
    else if(which==='cloud')path('M-16 6C-24 6-24-5-15-5Q-9-18 2-8Q12-13 15-4C26-4 23 7 16 7Z',snow,'#5989ba');
    else if(which==='foam'){oval(0,0,10,10,'#96eeff7a','#e6fcff');oval(-4,-4,2,2,snow)}
    else if(which==='flag'){path('M-10 18V-17L16-11L-10 1','#13ceba',navy,2.5);oval(-10,-17,2.5,2.5,'#ffc848',navy)}
    else if(which==='plane')path('M-26-3L27-15L4 17L-4 5L21-12L-9 3Z',snow,navy,1.7);
    else if(which==='paw'){oval(0,2,9,8,'#fff4ca',navy);for(let j=-1;j<=1;j++)oval(j*7,-7+abs(j)*3,3.3,4,pink,navy)}
    else if(which==='note'){oval(-4,6,5.5,4.2,'#ff77b7',navy);path('M1 5V-12L11-8V-3L1-7',null,navy,2.6)}
    else if(which==='spark')path('M0-13Q2-2 13 0Q2 2 0 13Q-2 2-13 0Q-2-2 0-13Z','#fff28a','#d98424',1.8);
    else if(which==='flame'){path('M0-13C8-5 10 3 6 9C3 13-3 13-6 9C-10 3-8-5 0-13Z','#ff8d3b','#c9402e',1.8);oval(0,4,3.5,5,'#fff28c')}
    else if(which==='leaf'){path('M-11 8Q-9-10 11-10Q10 9-11 8Z','#6ed46e','#256b43',1.8);path('M-9 6Q0-1 8-7',null,'#256b43',1.5)}
    else if(which==='petal')path('M0-11C9-6 9 6 0 11C-9 6-9-6 0-11Z','#ffa7c7','#d45b88',1.6);
    else if(which==='drop'){path('M0-12C7-3 9 3 6 8C3 12-3 12-6 8C-9 3-7-3 0-12Z','#74dcff','#307bb5',1.8);oval(-2,1,2,3.5,snow)}
    else if(which==='bolt')path('M3-13L-9 1H-1L-4 13L9-1H1Z','#ffe252','#b36b14',1.8);
    else if(which==='gear'){oval(0,0,9.5,9.5,'#d4deeb',navy);for(let g=0;g<6;g++){const r=g*pi/3;oval(cos(r)*9.5,sin(r)*9.5,2.6,2.6,'#d4deeb',navy)}oval(0,0,3.8,3.8,snow,navy)}
    else if(which==='snow'){path('M0-11V11M-9.5-5.5L9.5 5.5M-9.5 5.5L9.5-5.5',null,'#dff6ff',2.4);oval(0,0,3,3,snow,'#79b8e6')}
    else path('M-6-3H6V3H-6Z','#ffab98','#a84c4c',1.4);
   }
   if(f.grip&&f.press>.4){
    for(const dir of [-1,1])at(x+dir*w*.45,y-14,unit*f.press,dir*-.19,()=>{
     path('M-9 -7L-14 -16M1 -11V-23M11 -7L16 -18',null,'#fffef4',3);
    })
   }
   if(f.water){
    const impact=f.k==='jump'?pulse((u-.68)/.3):abs(loop(u));
    const grow=Math.min(smooth(u/.11),smooth((1-u)/.11));
    at(cx,Math.min(H-5,floor-3),unit*grow,0,()=>{
     oval(0,-3,108,14,'#419edace','#bfedff',rear);
     for(let i=1;i<=3;i++)oval(0,-4,24*i+impact*17,4*i,null,'#e7ffff',rear);
     for(const dir of [-1,1]){
      at(dir*52,-1,impact,dir*.33,()=>{
       path('M-19 4Q-23-7-41-18Q-17-18-12-12C-20-50-1-62 0-28L5-17Q18-34 34-30Q15-17 17-2Z','#49c6ff','#eaffff',3);
       oval(-6,-56,4,7,'#7cdcff',snow);oval(18,-41,4,4,'#97edff',snow);
      });
     }
     oval(0,-3,53+14*impact,4+5*impact,'#6edaffce','#f0ffff');
    });
   }
   for(const key of f.bursts){
    if(key==='portal'){
     for(const j of [-1,1])at(cx+j*.5*geo.bw,Math.min(floor-46*unit,y),unit*a,0,()=>{
      oval(0,0,21,52,'#7741c0df','#cbb9ff',rear);oval(0,0,14,44,'#40287d','#ffd6ff',rear);
     },rear);
    }else if(key==='bubble'){
     const k=Math.max(w,h)*.64*a;
     oval(x,y,k,k,'#d5fdff35','#e9feff');oval(x-.54*k,y-.7*k,.19*k,.076*k,'#fffef6');
    }else if(key==='rainbow'){
     at(x,t+h*.38,unit*a,0,()=>{
      for(const [i,col] of ['#fa7a85','#ffbd44','#fff494','#52d9bb','#71b1ff','#b991f1'].entries())
       path('M-90 8C-80 '+(-104+i*11)+' 83 '+(-104+i*11)+' 98 11',null,col,8,rear);
      for(const j of [-1,1])at(j*94,7,1.2,0,()=>mark('cloud'));
     });
    }else if(key==='rope'){
     path('M'+(cx-48*unit)+' 0L'+(x-w*.3)+' '+y,null,'#926242',3*unit,rear);
    }else if(key==='rotor'){
     oval(x,t+6,66*a*unit,5,null,'#ffffffd0');
    }else if(key==='chute'){
     at(x,t+6,a*unit,0,()=>{
      path('M-60-34L-36 15M60-34L36 15M-20-34L-8 15M20-34L8 15',null,navy,1.8,rear);
      path('M-66-32C-55-100 55-100 66-32L22-42L0-31L-22-42Z',snow,navy);
      path('M-64-35L0-60L64-35',null,'#588edf');oval(0,-57,6,6,pink);
     });
    }else if(key==='ring'){
     const k=Math.max(w,h)*(.36+.46*u);
     oval(x,y,k,k*.85,null,'rgba(255,245,176,'+(1-u)*.9+')');
     oval(x,y,k*.72,k*.62,null,'rgba(140,235,255,'+(1-u)*.75+')');
    }else if(key==='planeBody'){
     at(x,y,unit*(f.fold??a)*3.5,-.55*loop(u),()=>mark('plane'));
    }else if(key==='rocket'){
     for(const j of [-1,1])at(x+j*w*.25,t+h-6,unit*a,0,()=>{
      path('M-11 0Q-17 19 0 55Q16 16 10 0Z','#ffac43','#ed6452',2,rear);oval(0,11,5,18,'#fffa98',null,rear);
     },rear);
    }else if(key==='food'||key==='bite'){
     at(x-w*(.35+.33*(1-u)),y+10,unit*pulse(u*1.22),u*3,()=>mark('crumb'));
    }else if(key==='plane'){
     at(x-74*unit*loop(u+.1),y-41*unit,unit*a*1.35,-loop(u),()=>mark(key));
    }else{
     const count=key==='confetti'?20:key==='flag'||key==='paw'?1:key==='heart'?4:6;
     for(let i=0;i<count;i++){
      const z=clamp((u-i%6*.038)*1.29),size=pulse(z),s=i%2?1:-1;
      let dx=s*(w*.36+(14+i%4*9)*unit*z),dy=-h*.16-(i%3*14+42)*unit*z;
      if(key==='dust'||key==='splash'){dy=h*.42-23*size;dx=s*w*(.26+.44*z)}
      if(key==='daze'){dx=cos(2*pi*z+i*1.047)*w*.49;dy=-h*.52+sin(2*pi*z+i*1.047)*10}
      if(key==='confetti'){dx=cos(i*2.4)*w*z;dy=sin(i*2.4)*h*z}
      const bx=clamp(x+dx,11,W-11),by=clamp(y+dy,11,H-11);
      at(bx,by,unit*size*(count===1?1.3:.54+.13*(i%4)),s*(z-.5),()=>{
       if(key==='confetti')oval(0,0,4,8,['#ff8ba3','#fbdd59','#8c78ff'][i%3]);
       else if(key==='gems')oval(0,0,9,9,['#fec4de','#ffc565','#8cecfd'][i%3],snow);
       else mark(({letters:'letter',dust:'cloud',splash:'foam'})[key]||key)
      })
     }
    }
   }
  }
  function edgeAngle(){
   const {ex,ey}=axes();
   return ey<0?(ex===1?-137:ex===-1?137:180):ey>0?ex*-38:ex*-71;
  }
  function tipAngle(v){
   if(v!==3)return 0;
   const ang=tipMap[id];
   return Number.isFinite(ang)?ang:0;
  }
  function pose(now){
   const f=neutral(),s=seq;
   resting=!s&&!down&&!near&&!tucked&&now-lastInput>=sleepAfter;
   if(quiet){f.smile=!!s||!!down||over;f.rest=resting;f.wink=!!s}
   else idle(f,now);
   if(!quiet&&down&&down.zone!=='stats'){
    const age=now-down.start;
    if(down.drag){
     direct(f,'drag',down.v,(age%1450)/1450);
     f.swing+=vel*Math.exp(-(now-down.changed)/150);f.flair=f.swing/12;
     f.shy=Math.max(f.shy,down.push||0);f.look=-f.swing*.15;
    }else if(!down.tucked)squash(f,age);
   }else if(!quiet&&s){
    const elapsed=Math.max(0,now-s.start);
    const u=clamp((elapsed-s.delay)/(s.length-s.delay));
    if(s.delay>0&&elapsed<s.delay)squash(f,elapsed*s.ms/s.delay);
    else if(s.kind==='jump')fly(f,u,s.v,s.ms);
    else if(s.kind==='wear')direct(f,'pat',2,u);
    else if(s.kind==='hide'){
     f.k='hide';f.u=u;f.v=s.v;f.amount=pulse(u);f.shy=(s.auto?.12:.9)*pulse(u);
     f.wave=loop(u,2);f.reach=pulse(u);f.swing=9*loop(u);f.beat=loop(u,2);
     if(!s.auto){
      if(!CORE.has(id)){
       const m=getMotion(id);
       f.travel=u*.6;f.action=.5*pulse(u);
       if(m.hide==='dive'||m.water)f.bursts.push('foam');
       else f.bursts.push(m.fx);
      }
      react(f,'hide',{u,v:s.v});
     }
    }else{
     direct(f,s.kind,s.v,u,s.level);
     if(s.kind==='drag'&&s.demo){f.x=.47*loop(u);f.y=-.38*pulse(u)}
     if(s.kind==='land')f.swing+=(s.tilt||0)*(1-u)**3*cos(11*u);
    }
   }
   if(tucked){
    const v=tucked.v,t=now/1000;
    let depth=1-tucked.reveal;
    if(s?.kind==='hide'&&!quiet){
     const u=f.u;
     const shift=[smooth((u-.25)/.75),smooth(u),clamp(smooth(u/.26)*.7-.48*pulse((u-.24)/.23)-.39*pulse((u-.55)/.22)+.30*smooth((u-.75)/.25)),smooth((u-.26)/.67)][s.v];
     depth*=s.auto?smooth(u):s.from+(1-s.from)*shift;
     f.rot+=s.auto?0:[-9*pulse(u),13*loop(u),6*loop(u,2),360*smooth(u)][s.v];
    }
    if(!quiet&&s?.kind!=='hide'){
     const phase=Math.max(0,now-(tucked.sincePose||tucked.since))/1000;
     const a=sin(t*3),b=sin(phase*6);
     f.swing=[2*a,5*b,-4*a,6*b][v];f.wave=[b,a,b,a][v];f.beat=[.52*b,.18*b,.23*a,.75*b][v];
     f.look=near?aim.x*3:v===2?4*sin(t*3):0;
     f.reach=v===0?.5+.35*a:0;f.wink=v===1&&a>.55;
     f.smile=false;
     if(!CORE.has(id)){
      const m=getMotion(id),pm=sin(phase*6*m.tempo);
      f.swing*=m.amp;f.wave*=m.amp;f.beat*=m.amp;
      if(v===0){f.bursts.push(m.fx);f.u=(phase%2.8)/2.8;f.amount=pulse(f.u);f.reach=.6+.25*pm}
      if(v===1&&m.vibe==='shy')f.shy=.55*(1+a)/2;
      if(v===3){f.beat=.65*m.amp*pm;f.travel=(phase%2.4)/2.4}
     }
     react(f,'peek',{a,b,v,phase});
     depth*=1-[.035,.06,.135,.08][v]*(1+b)/2;
    }
    f.depth=depth;f.peek=v;
    if(v===0||s?.kind==='hide'&&s.v===0)f.cling=smooth((depth-.22)/.58);
    const mix=quiet?1:s?.kind==='hide'?smooth((f.u-.42)/.58):smooth((now-(tucked.sincePose??-1000))/650);
    f.rot+=depth*(tipAngle(v)*mix+tipAngle(tucked.previous)*(1-mix));
    if(v===3)f.wave=quiet?0:sin(now/250)*.92;
    f.cut=[.57,.65,.47,.68][v]*mix+[.57,.65,.47,.68][tucked.previous??0]*(1-mix);
    if(s?.kind==='hide'&&s.v===0)f.cling=smooth((depth-.11)/.48);
   }else if(down?.push){f.depth=down.push*.68;f.cling=down.push}
   if(tucked&&s?.kind==='hide'&&!quiet){
    const a=pulse(f.u),v=s.v;
    if(v===1)f.wave=-a;
    if(!CORE.has(id)){
     const m=getMotion(id);
     if(m.hide==='dive'||m.water){f.water=true;f.swing=13*loop(f.u)}
     else if(m.hide==='blink'){f.sx=1-.28*a;f.travel=f.u;f.action=a}
     else if(m.hide==='cling'){f.shy=.9*a;f.reach=a}
     else if(m.hide==='roll'){f.rot+=180*smooth(f.u);f.beat=loop(f.u,3)}
     else{f.shy=.8*a;f.look=4*loop(f.u,2)}
    }
    react(f,'tuck',{a,v,u:f.u});
   }
   if(f.depth){
    f.rot+=edgeAngle()*f.depth;
   }
   if(s?.entry&&!quiet){
    const k=(1-s.entry.visible)*(1-smooth(f.u/.24));
    f.depth=k;f.peek=s.entry.pose;f.rot+=k*s.entry.angle;
   }
   return f;
  }
  function inShape(q,o){
   if(!o)return null;
   const {a,b,m,d,tx,ty,ink}=o,det=a*d-m*b;
   if(!det)return null;
   const i=Math.floor(((q.x-tx)*d-(q.y-ty)*m)/det);
   const j=Math.floor(((q.y-ty)*a-(q.x-tx)*b)/det);
   if(i<0||j<0||i>=dim||j>=dim||ink.pixels[(j*dim+i)*4+3]<24)return null;
   return (j-ink.t)/ink.h;
  }

  function boundsOf(fx){
    if(!state.gear||!mctx)return {l:0,t:0,w:dim,h:dim,pixels:new Uint8ClampedArray(dim*dim*4)};
    paintBuddy(mask,state.gear,{...fx,solid:true});
    const pixels=mctx.getImageData(0,0,dim,dim).data;
    let l=dim,t=dim,r=0,b=0;
    for(let y=0;y<dim;y++){
      const end=(y+1)*dim*4;
      let a=y*dim*4+3,z=end-1;
      while(a<end&&pixels[a]<24)a+=4;
      if(a>=end)continue;
      while(z>a&&pixels[z]<24)z-=4;
      l=Math.min(l,(a>>2)%dim);
      r=Math.max(r,(z>>2)%dim+1);
      b=y+1;
      t=Math.min(t,y);
    }
    if(r<=l||b<=t)return {l:0,t:0,w:dim,h:dim,pixels};
    return {l,t,w:r-l,h:b-t,pixels};
  }

  function ensureBaseBounds(){
    if(!state.gear){
      base=null;
      baseKey='';
      return null;
    }
    const k=gearSignatureKey(state.gear);
    if(!base||baseKey!==k){
      base=boundsOf({});
      baseKey=k;
    }
    return base;
  }

  function cancelLoop(){
    if(rafId){
      if(typeof win.cancelAnimationFrame==='function')win.cancelAnimationFrame(rafId);
      rafId=0;
    }
    if(timerId){
      win.clearTimeout(timerId);
      timerId=0;
    }
  }

  function clearCanvasEl(el){
    const c=el.getContext('2d');
    if(c){
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,el.width,el.height);
    }
  }

  function hideTalk(){
    if(speakTimer){
      win.clearTimeout(speakTimer);
      speakTimer=0;
    }
    speechEl.hidden=true;
    speechEl.textContent='';
  }

  function bubbleAt(){
    if(speechEl.hidden)return;
    const x=placement.x+geo.w/2;
    const y=placement.y;
    const w=speechEl.offsetWidth||0;
    const h=speechEl.offsetHeight||0;
    if(!w||!h)return;
    const low=y<h+30&&H-y-geo.h>y;
    const side=y<h+21&&H-y-geo.h<h+21&&Math.max(x,W-x)>geo.w/2+w+18;
    const right=side&&x<W/2;
    const sx=clamp(side?(right?x+geo.w/2+12:x-geo.w/2-w-12):x-w/2,7,Math.max(7,W-w-7));
    const lift=seq?.game&&seq.kind==='reunion'?Math.min(geo.bh*.48,42):0;
    const sy=clamp(side?y+(geo.h-h)/2:low?y+geo.h+14:y-h-23-lift,8,Math.max(8,H-h-8));
    speechEl.className='kmr-motion-speech'+(side?(right?' side':' side back'):low?' below':'');
    speechEl.style.left=Math.round(sx)+'px';
    speechEl.style.top=Math.round(sy)+'px';
    speechEl.style.setProperty('--tail',Math.round(clamp(x-sx-5,14,Math.max(14,w-24)))+'px');
  }

  function showBubble(text,duration=2100){
    const clean=typeof text==='string'?text.trim():'';
    if(!clean||!visibleBuddy()||state.hidden||isStopped()||!state.gear){
      hideTalk();
      return;
    }
    hideTalk();
    speechEl.textContent=clean;
    speechEl.hidden=false;
    bubbleAt();
    speakTimer=win.setTimeout(()=>{
      speakTimer=0;
      hideTalk();
    },duration);
  }

  function speakForSeq(s){
    if(!s||s.silent||state.mode==='counts'||!state.gear)return;
    if(state.talk==='off')return;
    if(state.talk==='some'&&nextChoice('chance',3)!==1)return;
    // Shift lines are alternate responses to intentional interactions only.
    // Loading a new role, idling or automatic tucking never announces a shift.
    if(!s.auto&&!s.passive&&!s.game&&shifts[id]&&(s.kind==='pat'||s.kind==='hide'||s.kind==='reunion')
        &&nextChoice('duty-'+s.kind,3)===1){
      const index=state.en?2:0;
      const line=s.kind==='reunion'?(state.en?'Back again! ':'又见面啦！')+shifts[id][index]
        :shifts[id][index+(s.kind==='hide'?1:0)];
      showBubble(line);
      return;
    }
    if(state.en){
      const arr=englishLines(id,s.kind);
      const idx=nextChoice('en-'+s.kind,arr.length);
      showBubble(arr[idx%arr.length]);
      return;
    }
    const arr=dialogue[id]?.[s.kind];
    if(!arr||!arr.length)return;
    const v=s.v||0;
    const n=s.n??(v+4*nextChoice('line-'+s.kind+v,v+4<arr.length?2:1));
    showBubble(arr[n]??arr[n%arr.length]);
  }

  function localizedStatus(){
    if(state.status)return state.status;
    if(state.rest)return state.en?'Hand care rest':'护手休息中';
    if(!state.active)return state.en?'Paused':'已暂停统计';
    return '';
  }

  function restingStateName(now){
    if(state.rest)return 'rest';
    if(!state.active)return 'paused';
    if(typingUntil>now)return 'typing';
    if(resting)return 'sleeping';
    return over?'hover':'idle';
  }

  function syncAria(){
    if(state.hidden){
      rootEl.removeAttribute('aria-label');
      return;
    }
    const b=state.gear?buddy(state.gear.id):null;
    const parts=[];
    if(visibleBuddy()&&b){
      parts.push(state.en?b.en:b.zh);
    }else if(!visibleBuddy()){
      parts.push(state.en?'Key and mouse counter':'键鼠计数浮窗');
    }else{
      parts.push(state.en?'Desktop companion':'桌面伙伴');
    }
    if(state.mode!=='buddy'){
      if(isStopped()){
        const st=localizedStatus();
        if(st)parts.push(st);
      }else{
        const pText=formatPresses(state.presses);
        const mText=formatMeters(state.meters);
        parts.push(state.en?(pText+' keys, '+mText):(pText+' 次按键，'+mText));
        if(state.pressGoal>0){
          const pct=Math.round(clamp(state.presses/state.pressGoal,0,1)*100);
          parts.push(state.en?('key goal '+pct+'%'):('按键目标 '+pct+'%'));
        }
        if(state.meterGoal>0){
          const pct=Math.round(clamp(state.meters/state.meterGoal,0,1)*100);
          parts.push(state.en?('mouse goal '+pct+'%'):('鼠标目标 '+pct+'%'));
        }
      }
    }
    if(visibleBuddy()&&resting&&!isStopped()){
      parts.push(state.en?'sleeping':'打盹中');
    }
    rootEl.setAttribute('aria-label',parts.join(state.en?', ':'，'));
  }

  function syncDomState(){
    const now=nowMs();
    const st=down?.drag?'dragging':(seq&&!seq.passive?seq.kind:restingStateName(now));
    if(rootEl.dataset.state!==st)rootEl.dataset.state=st;
    rootEl.dataset.hover=over?'true':'false';
    rootEl.dataset.mode=state.mode;
    rootEl.dataset.dark=state.dark?'true':'false';
    rootEl.dataset.stopped=isStopped()?'true':'false';
    rootEl.dataset.quiet=state.reduced?'true':'false';
    rootEl.hidden=state.hidden;
    if(state.gear){
      rootEl.dataset.id=state.gear.id;
    }else{
      delete rootEl.dataset.id;
    }
    syncAria();
  }

  function syncStatsDom(){
    const showStats=state.mode!=='buddy';
    statsEl.hidden=!showStats;
    if(!showStats)return;
    countEl.textContent=formatPresses(state.presses);
    metersEl.textContent=formatMeters(state.meters);
    statusEl.textContent=localizedStatus();

    const showPressGoal=!isStopped()&&state.pressGoal>0;
    keysTrack.hidden=!showPressGoal;
    if(showPressGoal){
      const ratio=clamp(state.presses/state.pressGoal,0,1);
      keysFill.style.width=(ratio*100).toFixed(1)+'%';
      keysFill.dataset.complete=ratio>=1?'true':'false';
    }

    const showMeterGoal=!isStopped()&&state.meterGoal>0;
    mouseTrack.hidden=!showMeterGoal;
    if(showMeterGoal){
      const ratio=clamp(state.meters/state.meterGoal,0,1);
      mouseFill.style.width=(ratio*100).toFixed(1)+'%';
      mouseFill.dataset.complete=ratio>=1?'true':'false';
    }
  }

  function syncMediaVisibility(){
    if(!visibleBuddy()){
      pet.hidden=true;
      jewel.hidden=true;
      shadeEl.hidden=true;
      fallbackImg.hidden=true;
      return;
    }
    if(state.gear){
      pet.hidden=false;
      shadeEl.hidden=false;
      fallbackImg.hidden=true;
      if(fallbackImg.getAttribute('src'))fallbackImg.removeAttribute('src');
    }else if(state.png){
      pet.hidden=true;
      jewel.hidden=true;
      shadeEl.hidden=false;
      clearCanvasEl(pet);
      if(fallbackImg.getAttribute('src')!==state.png)fallbackImg.src=state.png;
      fallbackImg.hidden=false;
    }else{
      pet.hidden=true;
      jewel.hidden=true;
      shadeEl.hidden=true;
      clearCanvasEl(pet);
      fallbackImg.hidden=true;
      if(fallbackImg.getAttribute('src'))fallbackImg.removeAttribute('src');
    }
  }

  function computeGeo(){
    const s=state.scale;
    rootEl.style.setProperty('--kmr-scale',s.toFixed(4));
    let bw=0,bh=0;
    if(state.mode!=='counts'){
      const targetSide=128*s;
      if(state.gear){
        const b=ensureBaseBounds();
        buddyScale=targetSide/Math.max(1,b.w,b.h);
        bw=b.w*buddyScale;
        bh=b.h*buddyScale;
      }else if(state.png&&fallbackImg.naturalWidth>0&&fallbackImg.naturalHeight>0){
        const r=targetSide/Math.max(fallbackImg.naturalWidth,fallbackImg.naturalHeight);
        bw=fallbackImg.naturalWidth*r;
        bh=fallbackImg.naturalHeight*r;
        buddyScale=targetSide/dim;
      }else{
        bw=targetSide;
        bh=targetSide;
        buddyScale=targetSide/dim;
      }
    }
    let sw=0,sh=0,gap=0;
    if(state.mode!=='buddy'){
      const prevHidden=statsEl.hidden;
      statsEl.hidden=false;
      const ow=statsEl.offsetWidth||0;
      const oh=statsEl.offsetHeight||0;
      if(prevHidden)statsEl.hidden=true;
      sw=ow>0?Math.ceil(ow):Math.round(200*s);
      sh=oh>0?Math.ceil(oh):Math.round(52*s);
      gap=state.mode==='both'?Math.round(8*s):0;
    }
    const w=Math.max(1,Math.ceil(state.mode==='buddy'?bw:state.mode==='counts'?sw:Math.max(bw,sw)));
    const h=Math.max(1,Math.ceil(state.mode==='buddy'?bh:state.mode==='counts'?sh:bh+gap+sh));
    geo={w,h,bw,bh,sw,sh,gap};
    return geo;
  }

  function updatePosFromPlacement(){
    pos={
      x:placement.left?0:placement.right?1:clamp((placement.x+geo.w/2)/Math.max(1,W),0,1),
      y:placement.top?0:placement.bottom?1:clamp((placement.y+geo.h/2)/Math.max(1,H),0,1)
    };
  }

  function syncCanvasesAndLayout(){
    if(destroyed)return;
    const defW=Math.round(420*state.scale);
    const defH=Math.round((state.mode==='counts'?120:760)*state.scale);
    W=host.clientWidth>0?host.clientWidth:defW;
    H=host.clientHeight>0?host.clientHeight:defH;

    computeGeo();
    if(!hasExplicitPlace){
      placement.x=Math.round((W-geo.w)/2);
      placement.y=Math.round((H-geo.h)/2);
    }
    updatePosFromPlacement();

    const dpr=clamp(Number(win.devicePixelRatio)||1,1,2);
    if(visibleBuddy()){
      const wantPetDim=Math.round(clamp(dim*dpr,dim,512));
      if(wantPetDim!==lastPetDim){
        lastPetDim=wantPetDim;
        pet.width=wantPetDim;
        pet.height=wantPetDim;
        jewel.width=wantPetDim;
        jewel.height=wantPetDim;
        dirty=true;
      }
      if(W!==lastLayerW||H!==lastLayerH||dpr!==lastLayerDpr){
        lastLayerW=W;
        lastLayerH=H;
        lastLayerDpr=dpr;
        const bw=Math.max(1,Math.ceil(W*dpr));
        const bh=Math.max(1,Math.ceil(H*dpr));
        for(const c of [rear,front]){
          if(c){
            c.canvas.width=bw;
            c.canvas.height=bh;
            c.setTransform(dpr,0,0,dpr,0,0);
            c.lineJoin=c.lineCap='round';
          }
        }
        effectDirty=false;
        dirty=true;
      }
    }
    if(!speechEl.hidden)bubbleAt();
  }

  function reunionLevel(waited){
    const diff=Number.isFinite(waited)?waited:0;
    return diff>=600?3:diff>=60?2:diff>=10?1:0;
  }

  function startSeq(kind,v,opts={}){
    if(destroyed||state.mode==='counts')return;
    const when=nowMs();
    const old=tucked||lastTucked;
    if(kind==='reunion'&&old){
      if(opts.waited===undefined)opts.waited=(when-old.since)/1000;
      if(!opts.fromDrag&&tucked){
        opts.entry={angle:edgeAngle()+tipAngle(old.v),visible:old.reveal,pose:old.v};
      }
    }
    if(seq?.kind==='typing'&&seq.passive)typingUntil=0;
    if(!opts.passive){
      hideTalk();
      lastInput=when;
      resting=false;
    }
    const index=v!==undefined?v:nextChoice(kind);
    const s={from:0,kind,v:index,start:when,ms:1600,delay:0,...opts};
    s.level=reunionLevel(s.waited||0);
    if(kind==='hide'||kind==='peek'){
      tucked={since:when,v:kind==='peek'?index:nextChoice('peek'),reveal:0,leave:0,on:0,rotateAt:when+4700};
      lastTucked=null;
    }else if(!opts.passive){
      tucked=null;
      lastTucked=null;
    }
    const baseLen=kind==='jump'
      ?1220+pressure(s.ms).j*138
      :kind==='greet'
      ?2020
      :kind==='celebrating'
      ?2260
      :kind==='typing'
      ?1470
      :(durations[kind]||1200);
    s.length=(quiet?Math.min(480,baseLen):baseLen)+(s.delay||0);
    seq=s;
    if(kind==='pat'||kind==='trick'||kind==='combo'){
      speakForSeq(s);
    }else if(s.message&&state.talk!=='off'){
      showBubble(s.message,Math.max(2100,s.length));
    }
    syncDomState();
    dirty=true;
    requestDraw();
  }

  function finishSeq(now){
    if(!seq||now-seq.start<seq.length)return;
    const s=seq;
    seq=null;
    if(!s.passive)lastInput=now;
    if(s.kind==='hide'&&tucked)tucked.since=now;
    if(!['pat','trick','combo','greet','celebrating','typing','near','hover','peek'].includes(s.kind)){
      speakForSeq(s);
    }
    syncDomState();
    dirty=true;
  }

  function revealTarget(now){
    if(seq?.kind==='hide')return 0;
    if(tucked.on)return now-tucked.on>400?1:.27;
    if(tucked.leave&&now-tucked.leave<3000)return tucked.reveal;
    return near?.21:0;
  }

  function stateTick(now){
    finishSeq(now);
    if(typingUntil&&now>=typingUntil){
      typingUntil=0;
      syncDomState();
    }
    if(tucked){
      if(!down&&!seq&&!quiet&&!tucked.on&&now>tucked.rotateAt){
        tucked.previous=tucked.v;
        tucked.v=nextChoice('peek');
        tucked.rotateAt=now+4900;
        tucked.sincePose=now;
      }
      const want=revealTarget(now);
      tucked.reveal+=quiet?want-tucked.reveal:(want-tucked.reveal)*.22;
      if(tucked.reveal<.001)tucked.reveal=0;
    }else if(state.autoHide&&state.mode==='buddy'&&isInteractive()&&!down&&!seq&&!near&&atEdge()&&!isSharedEdge()&&now-lastInput>=3000){
      clearMemory();
      startSeq('hide',0,{silent:true,auto:true});
    }
  }

  function computeFramePose(now){
    if(isStopped()){
      return {...neutral(),rest:true};
    }
    if(seq&&(seq.kind==='typing'||seq.kind==='greet'||seq.kind==='celebrating')){
      const f=neutral();
      const u=clamp((now-seq.start)/Math.max(1,seq.length));
      if(quiet){
        f.smile=seq.kind==='greet'||seq.kind==='celebrating';
        f.wink=seq.kind==='typing'||over;
        return f;
      }
      idle(f,now);
      if(seq.kind==='typing'){
        const hit=sin(4*pi*u)**2;
        f.beat=hit;f.typing=u;f.drop=hit*4;f.thump=hit*.58;f.swing=sin(4*pi*u)*3;f.lookY=1.3;
        return f;
      }
      if(seq.kind==='greet'){
        if(CORE.has(id)){
          perform(f,u);
          f.y=-(f.hop||0)/103;
          f.hop=0;
        }else{
          direct(f,'trick',0,u);
        }
        return f;
      }
      if(seq.kind==='celebrating'){
        const a=pulse(u);
        f.party=u;
        f.y=-.24*abs(sin(u*pi*3))*(1-u*.68);
        f.beat=a;
        f.smile=u<.72;
        f.swing=6*a*sin(u*4*pi);
        f.u=u;
        f.amount=a;
        f.bursts.push('confetti');
        return f;
      }
    }
    const f=pose(now);
    if(resting&&!quiet){
      f.nap=.001+((now/1000)%2.3)/2.3;
    }
    return f;
  }

  function currentClipBounds(depth){
    if(!depth||depth<=0)return null;
    return {
      l:placement.left?placement.x:0,
      t:placement.top?placement.y:0,
      r:placement.right?placement.x+geo.w:W,
      b:placement.bottom?placement.y+geo.h:H
    };
  }

  function draw(now){
    if(destroyed)return;
    const left=placement.x;
    const top=placement.y;
    const sx=left+(geo.w-geo.sw)/2;
    const sy=top+geo.h-geo.sh;

    if(state.mode!=='buddy'){
      statsEl.style.transform='translate('+Math.round(sx)+'px,'+Math.round(sy)+'px)';
    }

    if(effectDirty){
      if(rear)rear.clearRect(0,0,W,H);
      if(front)front.clearRect(0,0,W,H);
      effectDirty=false;
    }

    jewel.hidden=true;

    if(state.mode==='counts'){
      heroEl.style.clipPath='none';
      frame={sx,sy,l:0,t:0,w:0,h:0,clip:null};
      dirty=false;
      return;
    }

    if(!state.gear){
      heroEl.style.clipPath='none';
      const fl=left+(geo.w-geo.bw)/2;
      const ft=top;
      if(state.png){
        fallbackImg.style.width=Math.round(geo.bw)+'px';
        fallbackImg.style.height=Math.round(geo.bh)+'px';
        fallbackImg.style.transform='translate('+Math.round(fl)+'px,'+Math.round(ft)+'px)';
        const shW=geo.bw*.85;
        const shH=Math.max(10,geo.bh*.125);
        shadeEl.style.width=shW+'px';
        shadeEl.style.height=shH+'px';
        shadeEl.style.opacity='.78';
        shadeEl.style.transform='translate('+(left+geo.w/2-shW/2)+'px,'+(top+geo.bh-geo.bh*.07)+'px)';
      }
      frame={sx,sy,l:fl,t:ft,w:geo.bw,h:geo.bh,fallback:Boolean(state.png),clip:null};
      dirty=false;
      return;
    }

    ensureBaseBounds();
    const f=computeFramePose(now);
    if(f.pearl>.001)f.part='shell';

    const ink=boundsOf(f);
    if(lastPetDim!==dim||f.action||f.party||!CORE.has(id)||profiles[id].motion.redraw){
      paintBuddy(pet,state.gear,f);
    }else if(ctx){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,dim,dim);
      ctx.drawImage(mask,0,0);
    }

    const c=abs(cos(f.rot*pi/180));
    const s=abs(sin(f.rot*pi/180));
    const {ex,ey}=axes();
    const exact=Boolean(f.grip||f.press>0);
    const limit=state.mode==='both'?Math.max(1,sy-1):H;
    const iw=(exact?geo.bw:ink.w*buddyScale)*f.sx;
    const ih=(exact?geo.bh:ink.h*buddyScale)*f.sy;
    const fit=Math.min(1,W/Math.max(1,c*iw+s*ih),limit/Math.max(1,s*iw+c*ih));
    const w=(c*iw+s*ih)*fit;
    const h=(s*iw+c*ih)*fit;
    const cx=left+geo.w/2;
    const floor=top+geo.bh;

    let l=cx-w/2;
    let t=floor-h;
    if(ex){
      const combined=state.mode==='both'?Math.max(geo.sw,w):w;
      l=ex<0?left+(combined-w)/2:(left+geo.w)-(w+combined)/2;
    }
    if(ey===-1&&!exact)t=top;
    if(ey===1&&state.mode==='buddy')t=floor-h;

    const dist=geo.bh*f.arc;
    const flip=state.mode==='buddy'&&(ey===-1||(top<H-floor&&top<geo.bh));
    const along=ex&&ey?.53:ex?.31:0;
    if(f.arc>0){
      const dy=dist*Math.sqrt(1-along*along);
      t=flip?top+dy:floor-h-dy;
      l-=ex*dist*along;
    }
    l+=f.x*geo.bw;
    t+=f.y*geo.bh*(ey===-1&&state.mode==='buddy'?-1:1);
    l=clamp(l,0,Math.max(0,W-w));
    t=clamp(t,0,Math.max(0,limit-h));

    if(f.depth){
      const cut=(f.cut??[.57,.65,.47,.68][f.peek??0])*f.depth;
      const depth=ex&&ey?cut*.70:cut;
      l+=ex*depth*w;
      t+=ey*depth*h;
    }

    const clip=currentClipBounds(f.depth);
    if(clip){
      const insT=Math.max(0,clip.t);
      const insR=Math.max(0,W-clip.r);
      const insB=Math.max(0,H-clip.b);
      const insL=Math.max(0,clip.l);
      heroEl.style.clipPath=`inset(${insT}px ${insR}px ${insB}px ${insL}px)`;
    }else{
      heroEl.style.clipPath='none';
    }

    const o=transform(pet,ink,l+w/2,t+h/2,iw*fit/Math.max(1,ink.w),ih*fit/Math.max(1,ink.h),f.rot);
    pet.style.opacity=String(1-(f.fold||0)*.86);
    frame={...o,l,t,w,h,sx,sy,clip};

    if(f.part==='shell'){
      const pearlfx={...f,part:'pearl',swing:0,reach:0,thump:0,shut:0,beat:0};
      const pearl=boundsOf(pearlfx);
      if(jctx){
        jctx.setTransform(1,0,0,1,0,0);
        jctx.clearRect(0,0,jewel.width,jewel.height);
      }
      paintBuddy(jewel,state.gear,pearlfx);
      jewel.hidden=false;
      const r=pearl.h*buddyScale/2;
      const rw=pearl.w*buddyScale/2;
      const gx=cx+(pearl.l+pearl.w/2-base.l-base.w/2)*buddyScale-ex*geo.bh*f.pearl*along;
      const gy=top+(pearl.t+pearl.h/2-base.t)*buddyScale+(flip?1:-1)*geo.bh*f.pearl;
      frame.gem=transform(jewel,pearl,clamp(gx,rw,Math.max(rw,W-rw)),clamp(gy,r,Math.max(r,limit-r)),buddyScale,buddyScale,0);
    }

    const shadow=geo.bw*(.93-Math.min(.5,.25*f.arc))*(1+.28*(f.press||0));
    const shadowH=Math.max(10,geo.bh*.125);
    shadeEl.style.width=shadow+'px';
    shadeEl.style.height=shadowH+'px';
    shadeEl.style.opacity=String(f.depth?Math.max(0,1-f.depth):Math.max(.18,1-f.arc*.27));
    shadeEl.style.transform='translate('+(cx-shadow/2)+'px,'+(floor-geo.bh*.07)+'px)';

    if(!candy.hidden){
      const size=Math.max(17,geo.bw*.29);
      frame.candy={x:frame.l+frame.w*.23,y:frame.t+frame.h*.77,r:size*.58};
      candy.style.left=frame.candy.x+'px';
      candy.style.top=frame.candy.y+'px';
      candy.style.fontSize=size+'px';
    }
    if(!speechEl.hidden)bubbleAt();
    if(!quiet&&rear&&front&&(f.water||f.grip||f.bursts.length)){
      paintEffects(f,cx,floor);
      effectDirty=true;
    }
    dirty=false;
  }

  function hitTest(q){
    if(!frame||!q)return '';
    if(!candy.hidden&&frame.candy&&Math.hypot(q.x-frame.candy.x,q.y-frame.candy.y)<=frame.candy.r)return 'trick';
    if(state.mode!=='buddy'&&geo.sw>0&&geo.sh>0){
      const {sx,sy}=frame;
      if(q.x>=sx&&q.x<sx+geo.sw&&q.y>=sy&&q.y<sy+geo.sh){
        const rr=Math.min(14*state.scale,geo.sh/2);
        const dx=Math.max(0,abs(q.x-sx-geo.sw/2)-(geo.sw/2-rr));
        const dy=Math.max(0,abs(q.y-sy-geo.sh/2)-(geo.sh/2-rr));
        if(Math.hypot(dx,dy)<=rr)return 'stats';
      }
    }
    if(state.mode==='counts')return '';
    if(frame.clip){
      const c=frame.clip;
      if(q.x<c.l||q.x>c.r||q.y<c.t||q.y>c.b)return '';
    }
    if(frame.fallback){
      if(q.x>=frame.l&&q.x<=frame.l+frame.w&&q.y>=frame.t&&q.y<=frame.t+frame.h){
        return (q.y-frame.t)/Math.max(1,frame.h)<.42?'pat':'trick';
      }
      return '';
    }
    if(!state.gear)return '';
    const value=inShape(q,frame.gem)??inShape(q,frame);
    return value===null?'':value<.42?'pat':'trick';
  }

  function handleLeave(){
    const changed=over||near||Boolean(zone)||Boolean(tucked&&tucked.on);
    over=false;
    near=false;
    zone='';
    aim={x:0,y:0};
    if(changed)lastInput=nowMs();
    if(tucked&&tucked.on){
      tucked.on=0;
      tucked.leave=lastInput;
    }
    if(changed){
      syncDomState();
      if(!state.hidden)requestDraw();
    }
  }

  function scheduleFrame(){
    if(destroyed||state.hidden||doc.hidden===true)return;
    if(rafId)return;
    if(typeof win.requestAnimationFrame==='function'){
      rafId=win.requestAnimationFrame(tick);
    }else{
      timerId=win.setTimeout(()=>{timerId=0;tick()},16);
    }
  }

  function scheduleNext(now){
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    if(!visibleBuddy()){
      if(typingUntil>now&&!isStopped()){
        const rem=Math.max(16,Math.ceil(typingUntil-now));
        timerId=win.setTimeout(()=>{
          timerId=0;
          if(destroyed||state.hidden||doc.hidden===true)return;
          const tNow=nowMs();
          stateTick(tNow);
          scheduleNext(tNow);
        },rem);
      }
      return;
    }
    if(!state.gear||isStopped()){
      return;
    }
    if(state.reduced){
      let nextWake=Infinity;
      if(seq)nextWake=Math.min(nextWake,seq.start+seq.length-now);
      if(typingUntil>now)nextWake=Math.min(nextWake,typingUntil-now);
      if(!tucked&&state.autoHide&&state.mode==='buddy'&&!down&&!seq&&!near&&atEdge()&&!isSharedEdge()){
        nextWake=Math.min(nextWake,3000-(now-lastInput));
      }
      if(Number.isFinite(nextWake)){
        timerId=win.setTimeout(()=>{
          timerId=0;
          if(destroyed||state.hidden||doc.hidden===true)return;
          const tNow=nowMs();
          stateTick(tNow);
          if(hasVectorBuddy())draw(tNow);
          scheduleNext(tNow);
        },Math.max(16,Math.ceil(nextWake)));
      }
      return;
    }
    // A stationary peek (including the leave grace period) is not a transition.
    const tuckAnimating=tucked&&abs(revealTarget(now)-tucked.reveal)>=.001;
    const feedback=seq?.kind==='typing'&&seq.passive;
    if(down||(seq&&!feedback)||tuckAnimating){
      scheduleFrame();
      return;
    }
    // Keep the last sharp frame and its matching hit mask while asleep.
    // Input, hover, placement, resize and preference changes wake us directly.
    if(resting&&!near&&!tucked&&typingUntil<=now)return;
    const settledEdge=tucked&&!near&&!tucked.on&&!tucked.reveal&&now-(tucked.sincePose??0)>650;
    // Finish each peek before resting at the edge. The native hit probe stays
    // live: entering the canvas or grabbing the companion wakes it immediately.
    const age=now-lastInput;
    if(settledEdge&&age>=sleepAfter)return;
    const edgeDelay=near||age<8500?78:196;
    let delay=near&&age<2000?32:feedback?96:tucked?edgeDelay:age<2000?200:850;
    // Hold the exact frame and mask between key bursts and after the initial
    // idle animation. Wake once for the original sleep pose, or sooner on input.
    if(!near&&!feedback&&!tucked&&(lastInput===lastFeedback||now-lastInput>=8500)){
      delay=Math.max(16,Math.ceil(sleepAfter-(now-lastInput)));
    }
    if(settledEdge)delay=Math.max(16,Math.ceil(Math.min(tucked.rotateAt-now,sleepAfter-age)));
    if(isInteractive()&&!tucked&&!near&&!seq&&state.autoHide&&state.mode==='buddy'&&atEdge()&&!isSharedEdge()){
      delay=Math.max(16,Math.min(delay,3000-(now-lastInput)));
    }
    timerId=win.setTimeout(()=>{
      timerId=0;
      if(!destroyed&&!state.hidden&&doc.hidden!==true)scheduleFrame();
    },delay);
  }

  function tick(){
    rafId=0;
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    const now=nowMs();
    stateTick(now);
    if(hasVectorBuddy()){
      const staticPose=state.reduced||isStopped();
      if(dirty||!staticPose){
        const wasResting=resting;
        draw(now);
        if(resting!==wasResting)syncDomState();
      }
    }else if(dirty){
      draw(now);
    }
    scheduleNext(now);
  }

  function requestDraw(){
    dirty=true;
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    const now=nowMs();
    if(!hasVectorBuddy()){
      cancelLoop();
      draw(now);
      scheduleNext(now);
      return;
    }
    if(isStopped()||state.reduced){
      cancelLoop();
      draw(now);
      scheduleNext(now);
      return;
    }
    if(timerId){
      win.clearTimeout(timerId);
      timerId=0;
    }
    scheduleFrame();
  }

  function onVisibilityChange(){
    if(destroyed)return;
    if(doc.hidden===true){
      cancelLoop();
      typingUntil=0;
      lastFeedback=-Infinity;
      state.hasTotals=false;
      down=null;
      vel=0;
      if(seq&&seq.kind!=='hide')seq=null;
      hideTalk();
    }else if(!state.hidden){
      lastInput=nowMs();
      requestDraw();
    }
  }

  function onResizeOrDpr(){
    if(destroyed)return;
    syncCanvasesAndLayout();
    if(!state.hidden)requestDraw();
  }

  function onReducedMotionChange(e){
    systemReduced=Boolean(e&&e.matches);
    if(explicitReduced===null){
      state.reduced=systemReduced;
      quiet=state.reduced;
      syncDomState();
      if(!state.hidden)requestDraw();
    }
  }

  function watchDpr(){
    if(dprMedia){
      if(typeof dprMedia.removeEventListener==='function')dprMedia.removeEventListener('change',onDprChange);
      else if(typeof dprMedia.removeListener==='function')dprMedia.removeListener(onDprChange);
      dprMedia=null;
    }
    if(destroyed||typeof win.matchMedia!=='function')return;
    const dpr=Number(win.devicePixelRatio)||1;
    dprMedia=win.matchMedia(`(resolution: ${dpr}dppx)`);
    if(typeof dprMedia.addEventListener==='function')dprMedia.addEventListener('change',onDprChange);
    else if(typeof dprMedia.addListener==='function')dprMedia.addListener(onDprChange);
  }

  function onDprChange(){
    watchDpr();
    onResizeOrDpr();
  }

  if(typeof win.ResizeObserver==='function'){
    resizeObserver=new win.ResizeObserver(onResizeOrDpr);
    resizeObserver.observe(host);
  }
  if(typeof doc.addEventListener==='function')doc.addEventListener('visibilitychange',onVisibilityChange);
  if(typeof win.addEventListener==='function')win.addEventListener('resize',onResizeOrDpr);
  if(reducedMedia){
    if(typeof reducedMedia.addEventListener==='function')reducedMedia.addEventListener('change',onReducedMotionChange);
    else if(typeof reducedMedia.addListener==='function')reducedMedia.addListener(onReducedMotionChange);
  }
  watchDpr();

  // ---- Public Bridge API ----

  function update(data){
    if(destroyed)return;
    if(!data||typeof data!=='object'||Array.isArray(data)){
      cancelLoop();
      down=null;
      vel=0;
      seq=null;
      hideTalk();
      syncDomState();
      return;
    }

    const now=nowMs();
    const prevId=state.gear?state.gear.id:'';
    const prevGearKey=gearSignatureKey(state.gear);
    const prevMode=state.mode;
    const prevScale=state.scale;
    const prevHidden=state.hidden;
    const prevReduced=state.reduced,prevAutoHide=state.autoHide;
    const prevStopped=isStopped();
    const prevHasTotals=state.hasTotals;
    const prevPresses=state.presses;

    if('gear' in data){
      state.gear=validateGear(data.gear);
      id=state.gear?state.gear.id:'C';
    }
    if('png' in data){
      state.png=typeof data.png==='string'&&PNG_RE.test(data.png)?data.png:'';
    }
    if('mode' in data&&typeof data.mode==='string'&&VALID_MODES.has(data.mode)){
      state.mode=data.mode;
    }
    if('scale' in data&&typeof data.scale==='number'&&Number.isFinite(data.scale)&&data.scale>0){
      state.scale=clamp(data.scale,.5,2.5);
    }
    if('talk' in data&&typeof data.talk==='string'&&VALID_TALK.has(data.talk)){
      state.talk=data.talk;
      if(state.talk==='off')hideTalk();
    }
    if('autoHide' in data&&typeof data.autoHide==='boolean'){
      state.autoHide=data.autoHide;
    }
    if('en' in data&&typeof data.en==='boolean')state.en=data.en;
    if('dark' in data&&typeof data.dark==='boolean')state.dark=data.dark;
    if('active' in data&&typeof data.active==='boolean')state.active=data.active;
    if('rest' in data&&typeof data.rest==='boolean')state.rest=data.rest;
    if('status' in data&&typeof data.status==='string')state.status=data.status.trim();
    if('reduced' in data&&typeof data.reduced==='boolean'){
      explicitReduced=data.reduced;
      state.reduced=data.reduced;
    }
    quiet=state.reduced;
    if('hidden' in data&&typeof data.hidden==='boolean')state.hidden=data.hidden;

    if('pressGoal' in data){
      state.pressGoal=typeof data.pressGoal==='number'&&Number.isFinite(data.pressGoal)&&data.pressGoal>=0?data.pressGoal:0;
    }
    if('meterGoal' in data){
      state.meterGoal=typeof data.meterGoal==='number'&&Number.isFinite(data.meterGoal)&&data.meterGoal>=0?data.meterGoal:0;
    }

    let validPresses=false;
    if('presses' in data&&typeof data.presses==='number'&&Number.isFinite(data.presses)&&data.presses>=0){
      state.presses=data.presses;
      validPresses=true;
    }
    if('meters' in data&&typeof data.meters==='number'&&Number.isFinite(data.meters)&&data.meters>=0){
      state.meters=data.meters;
    }


    const nowStopped=isStopped();
    const nextId=state.gear?state.gear.id:'';
    const nextGearKey=gearSignatureKey(state.gear);
    if(nextId!==prevId||state.hidden||nowStopped||!visibleBuddy())clearMemory();

    if(state.mode!=='buddy'&&tucked){
      tucked=null;
      lastTucked=null;
    }

    if(state.hidden||nowStopped||!state.gear){
      cancelLoop();
      over=near=false;
      zone='';
      aim={x:0,y:0};
      typingUntil=0;
      down=null;
      vel=0;
      resting=false;
      seq=null;
      hideTalk();
    }else if(!visibleBuddy()){
      cancelLoop();
      down=null;
      vel=0;
      resting=false;
      seq=null;
      hideTalk();
    }else{
      if(prevId!==nextId){
        seq=null;
        hideTalk();
      }
      if(prevHidden||prevStopped||prevId!==nextId||prevMode!==state.mode){
        lastInput=now;
        resting=false;
      }
    }

    // Totals go straight to the counter DOM. Never animate a cursor delta, a
    // fresh authorization baseline or a catch-up across a change of companion.
    const resetFeedback=prevHidden||state.hidden||prevStopped||nowStopped||doc.hidden||
      prevGearKey!==nextGearKey||prevMode!==state.mode||prevReduced!==state.reduced;
    if(resetFeedback){
      lastFeedback=-Infinity;
      typingUntil=0;
      if(seq?.kind==='typing'&&seq.passive)seq=null;
    }
    if(resetFeedback)state.hasTotals=false;
    if(validPresses&&!state.hidden&&!nowStopped&&!doc.hidden)state.hasTotals=true;
    const pressed=state.mode==='buddy'?data.activityPulse===true:
      validPresses&&prevHasTotals&&state.presses>prevPresses;
    const eligible=pressed&&!resetFeedback&&hasVectorBuddy()&&!down&&!tucked&&!near;
    // An edge companion must not tuck mid-burst while its animation is throttled.
    if(eligible&&state.mode==='buddy'&&state.autoHide&&atEdge()&&!isSharedEdge())lastInput=now;
    const feedback=eligible&&!seq&&now-lastFeedback>=feedbackGap;
    if(feedback){
      lastInput=lastFeedback=now;
      resting=false;
      const length=quiet?420:580;
      typingUntil=now+length;
      seq={kind:'typing',v:0,start:now,length,delay:0,ms:0,passive:true,silent:true};
    }

    syncStatsDom();
    syncMediaVisibility();
    const layoutChanged=prevGearKey!==nextGearKey||prevMode!==state.mode||prevScale!==state.scale||!frame;
    if(layoutChanged){
      syncCanvasesAndLayout();
    }
    syncDomState();

    if(state.hidden){
      cancelLoop();
      return;
    }
    if(layoutChanged||prevReduced!==state.reduced||prevAutoHide!==state.autoHide||prevHidden!==state.hidden||prevStopped!==nowStopped||feedback||dirty){
      requestDraw();
    }
  }

  function measure(){
    if(destroyed)return {w:1,h:1};
    syncStatsDom();
    const g=computeGeo();
    return {w:g.w,h:g.h};
  }

  function place(rect){
    if(destroyed||!rect||typeof rect!=='object')return;
    const x=typeof rect.x==='number'&&Number.isFinite(rect.x)?rect.x:placement.x;
    const y=typeof rect.y==='number'&&Number.isFinite(rect.y)?rect.y:placement.y;
    const left=Boolean(rect.left);
    const right=Boolean(rect.right);
    const top=Boolean(rect.top);
    const bottom=Boolean(rect.bottom);
    const shared=typeof rect.shared==='boolean'||(rect.shared&&typeof rect.shared==='object')?rect.shared:false;
    const edgeChanged=left!==placement.left||right!==placement.right||
      top!==placement.top||bottom!==placement.bottom;
    placement={x,y,left,right,top,bottom,shared};
    hasExplicitPlace=true;
    updatePosFromPlacement();
    if(tucked&&!atEdge()){
      tucked=null;
      lastTucked=null;
    }
    if(!state.hidden){
      if(edgeChanged)lastInput=nowMs();
      draw(nowMs());
      if(edgeChanged)requestDraw();
    }else{
      dirty=true;
    }
  }

  function probe(x,y){
    if(destroyed||state.hidden)return '';
    if(typeof x!=='number'||typeof y!=='number'||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>W||y>H){
      if(!down)handleLeave();
      return '';
    }
    const now=nowMs();
    if(!frame){
      syncCanvasesAndLayout();
      draw(now);
    }
    const z=hitTest({x,y});
    if(!down){
      const prevOver=over;
      const prevNear=near;
      const prevAx=aim.x;
      const prevAy=aim.y;
      zone=z;
      over=Boolean(z&&z!=='stats');
      if(over&&!prevOver)entered=now;
      if(state.mode!=='counts'&&frame&&frame.w>0&&frame.h>0){
        const ax=(x-frame.l-frame.w/2)/(frame.w*.5);
        const ay=(y-frame.t-frame.h/2)/(frame.h*.5);
        near=over||Math.hypot(ax,ay)<1.85;
        aim={x:clamp(ax,-1,1),y:clamp(ay,-1,1)};
        const aimChanged=near&&(abs(aim.x-prevAx)>.04||abs(aim.y-prevAy)>.04);
        if(over!==prevOver||near!==prevNear||aimChanged){
          lastInput=now;
          resting=false;
        }
        if(tucked){
          if(over&&!tucked.on){tucked.on=now;tucked.leave=0}
          if(!over&&tucked.on){tucked.on=0;tucked.leave=now}
        }else if(isInteractive()&&(!seq||seq.passive)&&now>lastHover){
          if(over&&!prevOver){
            lastHover=now+560;
            startSeq('hover',undefined,{passive:true,silent:true});
          }else if(near&&!prevNear){
            startSeq('near',undefined,{passive:true,silent:true});
          }
        }
        if(over!==prevOver||near!==prevNear||aimChanged){
          syncDomState();
          requestDraw();
        }
      }
    }
    return z;
  }

  // A game can select an existing motion. Never accept arbitrary dialogue or a new outfit.
  const gameReactions={
    away:['pat',1,'你先忙，我趴会儿。','Go ahead. I’ll nap.'],
    toss:['trick',3,'签收人写错了。','Wrong recipient.','退回，不包邮。','Return postage due.'],
    kick:['reunion',0,'这锅，我踢回去了。','Kicked it right back.','脚还麻着呢。','My foot’s still tingling.'],
    press:['pat',2,'急件有点硌牙。','Rush jobs are chewy.','下次先拆包装。','Unwrap it first next time.'],
    crush:['reunion',1,'现在都一样薄了。','All equally thin now.','正好垫咖啡。','Perfect for my coffee.'],
    pop:['trick',2,'少了一声叮。','One less ping.','刚才谁在催？','Who was in a hurry?'],
    silent:['pat',1,'嘘，听见安静了。','Shh. Hear that silence?','这条明天再回。','That can wait till tomorrow.'],
    draft:['combo',3,'第十二稿，偏硬。','Draft twelve was tough.','还有一稿？','Another draft?'],
    done:['trick',3,'第一版也没了。','Draft one’s gone too.','这下真定稿了。','Now it’s final.']
  };
  let memory=null,expiry=0,nextInvite=0;
  function clearMemory(){
    if(expiry)win.clearTimeout(expiry);
    expiry=0;
    memory=null;
    candy.hidden=true;
  }
  function gameMotion(kind,v,line){
    startSeq(kind,v,{silent:true,game:true});
    if(state.talk==='all'||(state.talk==='some'&&nextChoice('chance',3)===1))showBubble(line,1900);
  }
  function gameReturn(cue,now){
    clearMemory();
    if(!Object.hasOwn(gameReactions,cue)||!isInteractive()||!visibleBuddy()||tucked||down||
       doc.hidden||typingUntil>now)return;
    const data=gameReactions[cue];
    if(cue!=='away'){
      memory={id,until:Date.now()+600000,data};
      expiry=win.setTimeout(clearMemory,600000);
    }
    if(id==='Backspace')gameMotion(data[0],data[1],data[state.en?3:2]);
    else if(memory){
      candy.hidden=false;
      requestDraw();
    }
  }

  function signal(name,value=0){
    if(destroyed||typeof name!=='string')return;
    const now=nowMs();

    if(name.startsWith('game-')){gameReturn(name.slice(5),now);return;}
    if(name==='leave'){
      handleLeave();
      return;
    }

    if(name==='cancel'){
      if(down&&down.tucked&&!tucked&&lastTucked&&atEdge()&&state.mode==='buddy'){
        tucked=lastTucked;
        lastTucked=null;
      }
      down=null;
      vel=0;
      syncDomState();
      if(!state.hidden)requestDraw();
      return;
    }

    if(name==='reset'){
      typingUntil=0;
      lastFeedback=-Infinity;
      clearMemory();
      tucked=null;
      lastTucked=null;
      down=null;
      seq=null;
      vel=0;
      over=false;
      near=false;
      zone='';
      resting=false;
      lastInput=now;
      hideTalk();
      syncDomState();
      if(!state.hidden)requestDraw();
      return;
    }

    if(state.hidden)return;

    if(name==='press'){
      if(!isInteractive())return;
      typingUntil=0;
      seq=null;
      hideTalk();
      lastInput=now;
      resting=false;
      vel=0;
      down={start:now,drag:false,v:0,changed:now,tucked:Boolean(tucked),push:0,zone:'buddy'};
      syncDomState();
      requestDraw();
      return;
    }

    if(name==='drag'){
      const vx=typeof value==='number'&&Number.isFinite(value)?value:0;
      if(!down||!down.drag){
        seq=null;
        hideTalk();
        lastInput=now;
        resting=false;
        const wasTucked=down?down.tucked:Boolean(tucked);
        if(tucked){
          lastTucked=tucked;
          tucked=null;
        }
        down={start:down?down.start:now,drag:true,v:nextChoice('drag'),changed:now,tucked:wasTucked,push:0,zone:'buddy'};
        syncDomState();
      }
      vel=isInteractive()&&!state.reduced?clamp(vx,-14,14):0;
      down.changed=now;
      lastInput=now;
      requestDraw();
      return;
    }

    if(name==='push'){
      const ratio=clamp(typeof value==='number'&&Number.isFinite(value)?value:0,0,1);
      if(state.mode!=='buddy'||isSharedEdge()){
        if(down)down.push=0;
        return;
      }
      if(!down&&ratio>0){
        down={start:now,drag:true,v:nextChoice('drag'),changed:now,tucked:false,push:ratio,zone:'buddy'};
        syncDomState();
      }else if(down&&!down.tucked){
        down.push=ratio;
      }
      lastInput=now;
      requestDraw();
      return;
    }

    if(name==='hide'){
      clearMemory();
      const pushFrom=down&&down.push?down.push*.68:(typeof value==='number'&&Number.isFinite(value)&&value>0?clamp(value,0,1)*.68:0);
      const tilt=vel;
      down=null;
      vel=0;
      if(!isInteractive()||state.mode!=='buddy'||!atEdge()||isSharedEdge()){
        if(isInteractive()&&state.mode!=='counts')startSeq('land',undefined,{tilt});
        else{syncDomState();requestDraw();}
        return;
      }
      startSeq('hide',undefined,{from:pushFrom});
      return;
    }

    if(name==='land'){
      const tilt=vel;
      down=null;
      vel=0;
      lastInput=now;
      if(!isInteractive()||state.mode==='counts'){
        syncDomState();
        requestDraw();
        return;
      }
      startSeq('land',undefined,{tilt});
      return;
    }

    if(name==='reunion'){
      const fromDrag=Boolean(down&&down.drag);
      down=null;
      vel=0;
      if(!isInteractive()){
        tucked=null;
        lastTucked=null;
        syncDomState();
        requestDraw();
        return;
      }
      const opts={fromDrag};
      if(typeof value==='number'&&Number.isFinite(value)&&value>0){
        opts.waited=value;
      }
      startSeq('reunion',undefined,opts);
      return;
    }

    if(name==='pat-invite'){
      name='pat';
      if(!memory&&id==='Backspace'&&isInteractive()&&state.talk!=='off'&&now>=nextInvite){
        nextInvite=now+1800000;
        down=null;vel=0;
        gameMotion('near',1,state.en?'Right-click for a break?':'右键，甩个锅？');
        return;
      }
    }
    if(name==='pat'||name==='trick'||name==='combo'){
      down=null;
      vel=0;
      if(!isInteractive())return;
      if(memory&&name!=='combo'){
        const last=memory;
        clearMemory();
        if(id===last.id&&Date.now()<last.until){
          const line=id==='Backspace'?last.data[state.en?5:4]:(state.en?'Nibble left this for you.':'小鳄鱼托我给你的。');
          gameMotion('pat',1,line);
          return;
        }
      }
      startSeq(name);
      return;
    }

    if(name==='jump'){
      down=null;
      vel=0;
      if(!isInteractive())return;
      const ms=clamp(typeof value==='number'&&Number.isFinite(value)?value:450,450,1600);
      startSeq('jump',undefined,{ms});
      return;
    }

    if(name==='wear'){
      down=null;
      vel=0;
      if(!isInteractive())return;
      startSeq('wear',undefined,{silent:value===-1});
      return;
    }

    if(name==='greet'){
      if(!isInteractive()||down)return;
      const b=buddy(state.gear.id);
      if(!b)return;
      const msg=state.en?(b.hello?.[1]||''):(b.hello?.[0]||'');
      startSeq('greet',0,{message:msg});
      return;
    }

    if(name==='celebrate'){
      if(!isInteractive()||down)return;
      const msg=state.en?'New milestone!':'解锁新成就！';
      startSeq('celebrating',0,{message:msg});
      return;
    }

    if(name==='hover'){
      const p=typeof value==='number'&&Number.isFinite(value)?clamp(value,-1,1):0;
      if(!over){
        over=true;
        entered=now;
      }
      near=true;
      aim={x:p,y:0};
      lastInput=now;
      resting=false;
      syncDomState();
      requestDraw();
    }
  }

  function isTucked(){
    return Boolean(tucked);
  }

  function destroy(){
    if(destroyed)return;
    destroyed=true;
    clearMemory();
    cancelLoop();
    hideTalk();
    if(resizeObserver){
      resizeObserver.disconnect();
      resizeObserver=null;
    }
    if(typeof doc.removeEventListener==='function')doc.removeEventListener('visibilitychange',onVisibilityChange);
    if(typeof win.removeEventListener==='function')win.removeEventListener('resize',onResizeOrDpr);
    if(dprMedia){
      if(typeof dprMedia.removeEventListener==='function')dprMedia.removeEventListener('change',onDprChange);
      else if(typeof dprMedia.removeListener==='function')dprMedia.removeListener(onDprChange);
      dprMedia=null;
    }
    if(reducedMedia){
      if(typeof reducedMedia.removeEventListener==='function')reducedMedia.removeEventListener('change',onReducedMotionChange);
      else if(typeof reducedMedia.removeListener==='function')reducedMedia.removeListener(onReducedMotionChange);
      reducedMedia=null;
    }
    for(const c of [pet,jewel,mask,rearCanvas,frontCanvas]){
      clearCanvasEl(c);
      c.width=0;
      c.height=0;
    }
    if(rootEl.parentNode)rootEl.parentNode.removeChild(rootEl);
  }

  syncStatsDom();
  syncMediaVisibility();
  syncCanvasesAndLayout();
  syncDomState();

  // Explicit rehearsal on the offline character page. Native clients only use signal().
  function preview(kind,variant,line,ms=1100){
    if(!isInteractive()||!Number.isInteger(variant)||variant<0||variant>3||!Object.hasOwn(durations,kind))return;
    down=null;
    startSeq(kind,variant,{n:line,ms:clamp(ms,450,1600),demo:true});
  }
  return {update,measure,place,probe,signal,tucked:isTucked,destroy,preview};
}

const api=Object.freeze({mount,profile:id=>profiles[id]});
if(typeof globalThis!=='undefined')globalThis.KMRMotion=api;
if(typeof window!=='undefined')window.KMRMotion=api;
})();
