/*@roster*/
const buddy=id=>companions.find(d=>d.id===id);
function baseOutfit(){return {id:'A',hat:'none',neck:'none',eyes:'none',tone:0,finish:0}}
function signature(id){
 const [hat,eyes,neck,tone]=buddy(id).look;
 return {id,hat,eyes,neck,tone,finish:0};
}
/*@wardrobe*/
const trimColors=[null,['#ffe5ae','#d88e53','#8d4931'],['#fff','#cedeef','#8196ac'],['#fff8b7','#ffca38','#b97622'],['#fbffff','#7bf6ff','#5277ce'],['#b3acff','#7066d9','#49309d']];
const capTiers=[0,1000,5000,20000,50000];
const manualOnly=new Set(['Fn','F13','F14','F15']);
// Each drawing owns its contours, expression and three mount points, in a 160-unit square.
function paintBuddy(canvas,gear,pose='calm',piece='',pulse=1,pixels=0){
 const {id,hat,neck,eyes,tone,finish}=gear,b=buddy(id);
 const p=canvas.getContext('2d'),d=Math.min(3,Math.max(window.devicePixelRatio,2));
 const size=pixels||Math.round(Math.max(48,canvas.clientWidth||160)*d);
 canvas.width=canvas.height=size;p.scale(size/160,size/160);p.lineJoin=p.lineCap='round';
 const [pale,mid,deep]=trimColors[finish]||b.colors,bottom=finish?'#363561':b.colors[3];
 const [cloth,shade,thread]=dyeBox[tone];
 const ink='#262139',snow='#fffdf1',white='#ffffff',shine='#ffffffb8',honey='#ffbc32';
 const rest=pose==='rest',joy=pose==='joy',wink=pose==='wink',awake=joy||wink,motion=awake?pulse:0;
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
     for(const sign of [-1,1]){
       const ex=19*sign,closed=rest||(!awake&&style==='cloud');
       disk(sign*28,10,7.5,4,style==='peak'?'#ffb592':'#ff9095',null);
       if(closed||joy||(wink&&sign===1)){
         at(ex,1,0,1,()=>line(closed?'M-7 -1Q0 6 7 -1':'M-7 3Q0 -7 7 3',ink,3.9));
       }else{
         const cat=style==='cat',wide=style==='bee'||style==='fish',r=wide?8.5:cat?6.2:6.9;
         if(style==='pearl'||cat)line(`M${ex} -4l${sign*9} -3`,ink,2.6);
         disk(ex,0,r,style==='snake'?8:9.6,fade(-7,9,'#16132f','#2b213a',cat?'#a75a33':'#595786'),ink,1.3);
         dot(ex-1.8,-3.5,wide?3.2:2.65,white,null);
         dot(ex+2.4,3.9,1.45,style==='snake'?'#ceff65':'#aceaff',null);
       }
       if(style==='peak')at(ex,-13,sign*-14,1,()=>line('M-5 0H5',cocoa,3));
       if(style==='snake')at(ex,-13,sign*12,1,()=>line('M-4 1Q0 -3 4 1',mint,2.7));
     }
     if(style==='cat'||style==='lucky'){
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
     p.translate(-80,-76);eyewear();
   });
 }
 // Headwear rests on a crown line, neckwear on a collar line, independently of face scale.
 function dress(head,collar){
   const mount=([x,y,k,a=0],anchor,draw)=>at(x,y,a,k,()=>{p.translate(-80,-anchor);draw()});
   if(neck!=='none')mount(collar,104,scarf);
   if(hat!=='none')mount(head,48,headwear);
 }
 // A • snowy summit, open counter, compass belt and two separate hiking boots.
 // Additional contour tools for the main keyboard characters.
 function cord(path,w,x=54,y=27,r=132,edgeColor=bottom){
   line(path,edgeColor,w+5);line(path,enamel(x,y,r),w);
   p.save();p.translate(-w*.18,-w*.19);line(path,'#ffffff53',w*.16);p.restore();
 }
 function body(path,x=55,y=36,r=121,edgeColor=bottom){
   shape(path,enamel(x,y,r),edgeColor,3);
 }
 function pinwheel(x,y,k,angle,material=brass){
   at(x,y,angle,k,()=>{for(let j=0;j<4;j++)at(0,0,j*90,1,()=>shape('M0 0Q-8 -16 2 -20Q16 -16 0 0Z',material,cocoa,1.8));dot(0,0,5,snow,cocoa,2)});
 }
 function paw(x,y,angle=0,k=1,color=snow){
   at(x,y,angle,k,()=>{shape('M-9 -6C-20 14 17 16 9 -6Q0 -16 -9 -6Z',fade(-10,10,white,color,'#ffce94'),cocoa,2.3);
     line('M-4 4V8M2 5V9','#c57145',1.6)});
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
 function wing(x,y,angle,k=1,flip=1){
   at(x,y,angle,k,()=>{p.scale(flip,1);shape('M1 0C-17 3 -36 -17 -34 -35Q-21 -20 -5 -22C14 -20 15 -4 1 0Z',fade(-28,1,snow,pale,mid),bottom);
     line('M-19 -18Q-13 -10 -6 -10',deep,1.9);icing('M-13 -18L-6 -18',2)});
 }
 function finishFace(x,y,k,style='bee',tilt=0,h=null,n=null){
   portrait(x,y,k,tilt,style);
   const z=Math.min(k*.92,(y-21)/51,.78);
   dress(h||[x,y-21,z,tilt],n||[x,y+22,Math.min(.7,k*.9),tilt]);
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
       shape('M105 106Q107 119 114 137L135 129L117 103Z',fade(102,134,shade,cloth),ink,2.2);
       line('M114 129L129 123M112 123L125 118',snow,2.7);
       for(let x=0;x<5;x++)line('M'+(115+4*x)+' '+(136-1.5*x)+'l1.5 3',shade,2.2);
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
 draw[id]();
 if(finish){
   gleam(27,38,.63,white,bottom);
   gleam(137,119,.78,white,bottom);
   if(finish===5){
     star(127,28,.87,brass,'#3a216e');star(17,105,.74,brass,'#3a216e');
     for(const [x,y] of [[34,47],[136,40],[28,114],[124,131]])dot(x,y,2.5,snow,'#6649a2',1.4);
   }
 }
}
