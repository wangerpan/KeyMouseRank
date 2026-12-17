// First-party vector artwork shared by both clients. Input history never enters the drawing library.
(() => {
'use strict';
// 48 original, die-cut enamel pins. Coordinates are in a 128 × 128 drawing space.
// Only the shape is cached. Collection status, dates and sharing choices stay separate.
const pinCache=new Map();
function makePin(id){
 if(pinCache.has(id))return pinCache.get(id);
 const surface=()=>{const a=document.createElement('canvas');a.width=a.height=512;const p=a.getContext('2d');p.scale(4,4);p.lineCap=p.lineJoin='round';return p};
 const p=surface();
 function gradient(g,colors){
   colors.forEach((stop,i)=>Array.isArray(stop)?g.addColorStop(...stop):g.addColorStop(i/(colors.length-1),stop));return g;
 }
 const mix=(x,y,u,v,...colors)=>gradient(p.createLinearGradient(x,y,u,v),colors);
 const dye=(y,h,...colors)=>mix(0,y,0,h,...colors);
 const path=(d,fill,stroke,width=1.65)=>{
   const q=typeof d==='string'?new Path2D(d):d;
   if(fill){p.fillStyle=fill;p.fill(q)}
   if(stroke){p.strokeStyle=stroke;p.lineWidth=width;p.stroke(q)}
 };
 const pen=(d,c,w)=>path(d,null,c,w);
 const box=(x,y,w,h,r,...paint)=>{const q=new Path2D();q.roundRect(x,y,w,h,r);path(q,...paint)};
 const oval=(x,y,w,h,...paint)=>{const q=new Path2D();q.ellipse(x,y,w,h,0,0,2*Math.PI);path(q,...paint)};
 const dot=(x,y,r,...paint)=>oval(x,y,r,r,...paint);
 const at=(x,y,angle,scale,draw)=>{
   p.save();p.translate(x,y);p.rotate(angle*Math.PI/180);p.scale(scale,scale);draw();p.restore();
 };
 const turn=(angle,draw)=>at(64,64,angle,1,()=>{p.translate(-64,-64);draw()});
 const ink='#182d55',brass='#75401c',paper='#fffdf1',light='#ffffff',glow='#ffffffad';
 const gold=mix(14,16,104,111,'#fff6bb','#ffc65e','#fff6c3','#dd852b','#ffffd5','#efa536');
 const gem=(x,y,r,col=paper,edge=null)=>at(x,y,0,r/10,()=>{
   path('M0 -10Q1.5 -1.8 9 0Q1.4 1.6 0 10Q-1.5 1.6 -9 0Q-1.6 -1.9 0 -10Z',col,edge,1.6);
 });
 // Lettering is drawn on the enamel, independent of system fonts.
 const glyphs={
  A:'M1 24L9 2Q10 0 11 2L19 24M4.5 16H15.5',
  B:'M2 12H11Q18 12 18 6.5T11 1H2V23H12Q19 23 19 17.5T11 12',
  C:'M18 4C14 -1 1 -2 1 12S14 25 18 20',
  0:'M1 12C1 -3 19 -3 19 12S1 27 1 12Z',
  1:'M3 7L11 1V23M4 23H18',
  3:'M2 3C18 -5 24 11 10 11.5C25 11.5 19 30 1 21',
  7:'M1 2H19L8 24'
 };
 const letter=(a,x,y,scale,c,w=4.8)=>at(x,y,0,scale,()=>pen(glyphs[a],c,w));
 function capKey(x,y,rot,scale,label,edge,side,surface,fg){
   at(x,y,rot,scale,()=>{
    path('M-23 -15Q-22 -23 -14 -23H14Q22 -23 23 -15L28 13Q30 25 18 25H-18Q-30 25 -28 13Z',dye(1,26,side,'#152950'),edge,2.3);
    path('M-26 16L-19 11L18 11L26 16Q26 21 18 22H-18Q-26 21 -26 16',side);
    pen('M-20 19H18',glow,1.1);
    box(-22,-23,44,38,8,dye(-23,15,...surface),edge,2);
    pen('M-19 -9V-14Q-19 -20 -13 -20H11',glow,2);
    if(label==='up')path('M0 -17L14 -3H7V8H-7V-3H-14Z',fg,edge,1.5);
    else letter(label,-8.4,-14,.84,fg,5.4);
   });
 }

 // 01 · The companion wakes up, sprouting from its first key.
 function hello(){
   const edge='#123c67';
   turn(-7,()=>{
     path('M65 39Q66 24 80 20M64 36Q64 25 52 21',null,'#176644',6);
     path('M65 29Q47 34 41 13Q65 10 65 29Z',mix(42,10,64,31,'#d9ff8a','#44c782','#138276'),'#11634b',2);
     path('M67 30Q65 8 95 12Q89 32 67 30Z',mix(67,28,93,11,'#0aa884','#84ed68','#f2ffae'),'#11634b',2);
     pen('M70 27L85 17M61 26L50 18','#efff9d',1.8);
     path('M31 50Q34 35 49 35H80Q95 35 97 50L106 88Q108 103 93 105H35Q17 105 20 88Z',dye(42,105,'#76f5fc','#4cbbfb','#166cdf','#193794'),edge,2.5);
     path('M23 90L36 79H93L103 90Q102 99 92 99H35Q24 99 23 90',mix(27,91,101,95,'#218bff','#50e0ff','#2668c4'));
     pen('M30 95Q33 97 45 97H83','#d8ffff',1.8);
     path('M33 50Q35 37 48 37H80Q93 37 95 50L97 68Q99 83 85 84H43Q28 83 31 68Z',dye(36,84,'#ffffff','#fffef2','#cef1ff'),edge,2.4);
     pen('M34 70Q33 79 44 80H84Q93 79 94 70','#9ad6e5',2);
     oval(43,64,5,3,'#ff9781');oval(85,64,5,3,'#ff9781');
     for(const x of [49,79]){oval(x,56,3.5,5.5,ink);dot(x-1,54,1.25,light)}
     pen('M58 62Q64 71 70 62',ink,3.3);
     gem(64,91,5,light);
     path('M28 74Q19 69 15 78Q11 86 18 90Q25 94 31 84Z',dye(72,90,light,'#b4eaff'),edge,2.3);
     path('M94 74Q91 71 87 64C85 59 90 56 96 62L92 52C90 47 96 44 98 49L101 56L100 48C100 42 107 42 107 48L108 56L110 51C112 46 118 49 116 55L115 65Q115 75 106 78Q99 81 94 74Z',dye(57,78,light,'#bfe8ff'),edge,2.2);
     pen('M96 62Q102 63 103 68','#6796c6',1.7);
   });
   gem(19,39,9,gold,brass);gem(99,23,5,paper,brass);
 }
 // 02 · A seven-day snapshot. A sunlit ridge peeks out of the camera.
 function week(){
   const edge='#382056';
   turn(-6,()=>{
    at(77,36,16,1,()=>{
      box(-27,-26,54,43,4,dye(-26,17,'#fffceb','#ecdeff'),edge,1.8);
      box(-22,-21,44,33,2,dye(-21,10,'#ff887a','#ffe39c'),edge,1.3);
      dot(9,-11,5,'#fff8ca');
      path('M-21 2L-8 -9L5 3L12 -2L21 6V12H-21Z','#ee5d67');
      path('M-21 10L-1 3L7 7L21 -3V12H-21Z','#8550b4');
    });
    box(26,34,17,9,3,dye(33,42,'#ffba93','#ff5970'),edge,2);
    box(17,41,94,63,13,dye(41,104,'#d8c6ff','#9a67ef','#6335aa','#392565'),edge,2.8);
    box(19,43,90,55,11,dye(43,94,'#fffcee','#ffdec8','#a26beb'),edge,1.6);
    path('M19 63H109V85Q109 98 96 98H31Q19 98 19 85Z',mix(17,69,106,91,'#5843b0','#ab7dff','#6741cf','#492497'),edge,1.8);
    pen('M24 88Q25 94 33 94H93','#e7bbff',1.6);
    box(25,49,17,8,3,ink);
    box(28,50.5,9,3,1.5,'#96f3ff');
    box(87,48,15,11,3,edge);box(89,50,11,6,2,'#ffd270');
    pen('M92 51V54M95 51V54M98 51V54',light,1.4);
    dot(35,79,10.5,gold,edge,1.8);
    letter(7,30.5,73.5,.45,edge,6);
    dot(68,74,27,'#39195fa8');
    dot(67,71,26,mix(45,54,86,90,'#ffc978','#fffbed','#f6b854','#a9511c','#fff5c7'),edge,2.2);
    dot(67,71,21,dye(51,90,'#403682','#261a50','#7d65c0'),edge,2.6);
    dot(67,71,16,mix(59,54,75,87,'#84e9fc','#238ab4','#251d66','#8a6cea'),ink,1.8);
    dot(67,71,10,'#221751');dot(61,64,5,'#ecffff');dot(71,74,1.7,glow);
    pen('M63 84Q74 88 80 76','#6ff7ff',2.2);
    gem(97,80,6.4,'#fff6bc');
   });
   gem(19,27,7.7,gold,brass);
 }
 // 03 · A page lifts from a thirty-day desk calendar.
 function month(){
   const edge='#7b3025';
   turn(7,()=>{
    box(23,25,85,83,11,dye(24,109,'#fbc04e','#db5a2e','#a33522'),edge,2.8);
    box(20,22,85,80,10,dye(52,103,'#fffbed','#ffc36e'),edge,2.3);
    pen('M25 93Q26 98 35 98H77','#dd7136',1.8);
    path('M20 43H105V75Q91 96 75 96H30Q20 96 20 86Z',dye(43,96,'#ffe6ad','#fffdf3','#fff5d8'),edge,2.2);
    path('M20 52V32Q20 22 31 22H94Q105 22 105 32V52Z',dye(22,52,'#ffb54c','#ff723b','#e83f33'),edge,2.2);
    pen('M25 40V33Q25 26 31 26H90','#ffdea0',2.2);
    for(const x of [38,62,86]){
     dot(x,35,5,edge);box(x-3.7,14,7.4,22,3.5,mix(x-4,22,x+4,22,'#e0973a','#fffac3','#ffe489','#c87622'),edge,1.65);
     dot(x-1,18,1.1,light);
    }
    letter(3,31.5,60,1.05,'#b13426',5.7);letter(0,59.5,60,1.05,'#b13426',5.7);
    path('M81 95Q90 89 86 80Q96 83 105 74Q101 92 81 95Z',mix(89,80,99,92,'#fff9c3','#ffb637','#e4642d'),edge,1.8);
   });
   gem(110,38,7,gold,brass);gem(18,91,6,paper,brass);
 }
 // 04 · The hundred-day cup carries its number on a folded crimson banner.
 function hundred(){
   const edge='#7b3518';
   for(const dir of [1,-1]){
    p.save();if(dir===-1){p.translate(128,0);p.scale(-1,1)}
    path('M39 33C2 20 8 65 48 72L43 63C20 53 14 33 37 42Z',mix(14,29,46,71,'#fffac7','#ffb12b','#f3a435','#fff695'),edge,2.2);
    p.restore();
   }
   path('M47 69Q63 76 54 91L41 98H87L74 91Q65 76 81 69Z',mix(40,92,84,92,'#e28a2c','#fff8bd','#ffc235','#ce611f'),edge,2);
   box(36,97,56,10,4,dye(97,108,'#fff39a','#f1a624','#d47121'),edge,2.1);
   path('M31 25H97Q95 79 64 80Q33 79 31 25Z',mix(31,56,97,56,'#c55a1c','#ffd543','#fff5a7','#ffbd19','#d26312','#ffca43'),edge,2.4);
   path('M36 31H92L91 38L37 38Z','#bb581c6e');
   pen('M41 39Q42 51 49 59','#fffed6',3);
   box(28,22,72,10,5,dye(22,32,'#ffffd0','#ffd94e','#e68413'),edge,2.1);
   path('M64 36L69 44L79 46L72 53L73 62L64 58L55 62L56 53L49 46L59 44Z',dye(37,61,'#fb6960','#bf1439'),edge,1.5);
   path('M64 38L64 50L52 47L60 45Z','#ffbe7d');
   path('M29 66L11 60L17 73L11 84L31 87L40 75M99 66L117 60L111 73L117 84L97 87L88 75',dye(62,86,'#f63748','#9b0e38'),'#711a27',1.9);
   path('M26 61Q64 51 102 61V90Q64 81 26 90Z',dye(57,90,'#ff7566','#d91d35','#a21033'),'#72202c',2);
   pen('M29 64Q64 55 99 64M29 86Q64 78 99 86',gold,1.6);
   [1,0,0].forEach((d,i)=>letter(d,39+18.5*i,63.5+Math.abs(i-1),.67,'#fff8ce',5.4));
   gem(64,12,6,gold,brass);gem(21,20,6,paper,brass);gem(107,20,6,paper,brass);
 }

 // 05 · A stack of three independently moulded keycaps.
 function alphabet(){
   const teal='#074a50';
   capKey(65,40,0,1.06,'A',teal,'#f3ae39',['#ffffed','#fff8b6','#fdcf68'],teal);
   capKey(39,81,-12,.97,'B',teal,'#168475',['#abffe4','#59efbd','#1ad0a1'],teal);
   capKey(87,81,11,.98,'C',teal,'#075466',['#28d9d7','#00a79e','#007b83'],'#fcffed');
   gem(23,41,8,gold,brass);gem(105,37,7,gold,brass);
   gem(64,65,5.8,paper,teal);
 }
 // 06 · A continuous cord links the two halves of the input pair.
 function pair(){
   const edge='#182a71';
   const cable='M41 62C0 29 48 4 68 36L78 54C98 90 126 42 104 28C84 16 67 40 58 57L48 76';
   pen(cable,edge,9);pen(cable,mix(35,24,105,50,'#8375ed','#5851ee','#54c9ff','#8b5efa'),5.4);pen(cable,glow,1.2);
   capKey(40,77,-13,1.04,'up',edge,'#3436b6',['#82d5ff','#458afa','#5143d9'],paper);
   at(88,70,19,1,()=>{
     box(-24,-33,48,72,24,mix(-22,-14,23,30,'#138be4','#324cc2','#161f7b'),edge,2.5);
     box(-23,-34,46,66,23,mix(-20,-17,21,10,'#ffffff','#e8fbff','#a9c9ff'),edge,2);
     pen('M-22 -7Q0 2 22 -7M0 -33V-3',edge,2);
     box(-5,-25,10,19,5,dye(-25,-6,'#fdc449','#f55c25'),edge,2);
     pen('M-2 -20V-16','#fff9d1',1.6);
     pen('M-18 0V8Q-18 16 -11 21',light,2.6);
     gem(3,14,6,'#5482f1');
   });
   gem(67,46,9.5,gold,brass);gem(19,35,5.5,paper,brass);
 }
 // 07 · A mouse with a scroll wheel launches across its own orbit.
 function scroll(){
   const edge='#262257';
   dot(63,64,43,mix(29,33,91,99,'#9d5cfc','#422a99','#16185c'),edge,2.2);
   pen('M28 50Q39 22 68 25','#db9eff',2);
   for(const [x,y,r] of [[34,56,1.6],[74,91,1.8],[88,76,1.25],[45,36,1.25],[99,68,1.5],[61,99,1.3]])dot(x,y,r,light);
   const arc='M30 36C-19 31 32 80 82 93C119 104 130 98 104 77';
   pen(arc,edge,7);pen(arc,gold,4.5);pen(arc,'#fffac8',1.25);
   at(65,61,40,1,()=>{
    path('M-16 16Q-20 35 0 65Q20 44 15 16Z',dye(19,65,'#ffbd2f','#fe6029','#ef253a'),edge,2);
    path('M-11 24Q-10 36 0 54Q11 36 11 24Z','#ffd753');
    path('M-6 27Q-6 37 0 45Q6 36 6 27Z','#fffcde');
    path('M-17 -7Q-39 1 -30 32L-11 22M17 -7Q39 1 30 32L11 22',dye(0,32,'#ffcc51','#ff6936','#c92c55'),edge,2.3);
    box(-15,13,30,16,5,dye(19,27,'#172e74','#497ad2'),edge,2);
    box(-20,-44,40,67,20,mix(-21,-9,21,1,'#85c9fa','#f5fffb','#fff4c3','#ffbe53'),edge,2.3);
    path('M-20 -22Q-20 -44 0 -44Q20 -44 20 -22L20 -16Q0 -9 -20 -16Z',mix(-15,-29,21,-23,'#ffb63b','#ff7843','#f13931'),edge,2);
    pen('M0 -44V-12',edge,1.8);
    box(-6,-32,12,24,6,dye(-29,-8,'#29e3f7','#2775f6','#233dc4'),edge,2);
    pen('M-2 -27H2M-2 -22H2M-2 -17H2','#c8faff',1.45);
    pen('M-14 -8V1Q-14 8 -9 11',light,2.7);
    gem(2,6,7,'#fc5b2c');
   });
   gem(36,44,7,'#ffdf73');gem(87,85,6,'#fff9d1');
   gem(56,15,6,gold,brass);
 }
 // 08 · Three illustrated leaves of an almanac, fanned out by season.
 function months(){
   const edge='#45255b';
   function leaf(x,y,angle,colors,art){
    at(x,y,angle,1,()=>{
     box(-27,-34,54,70,7,dye(-32,35,...colors),edge,2.3);
     box(-23,-26,46,57,4,null,'#fff4ba',1.45);
     for(const i of [-14,0,14]){dot(i,-29,2.4,edge);box(i-1.8,-38,3.6,10,1.8,gold,edge,1)}
     art();
    });
   }
   leaf(44,61,-31,['#ffdda4','#fe8b59','#d53d63'],()=>{
    dot(-8,-5,8,'#fff9be');
    for(let n=0;n<8;n++)at(-8,-5,45*n,1,()=>pen('M0 -12V-15',paper,2));
    path('M-22 20Q-19 7 -12 14Q-5 2 5 18V30H-22Z','#ffdbaf');
   });
   leaf(84,61,31,['#abf6ff','#31a1ec','#3b38b0'],()=>{
    for(let n=0;n<6;n++)at(8,-5,60*n,1,()=>pen('M0 0V-14M-4 -10L0 -6L4 -10',light,2));
    path('M-6 19L12 5L22 17V30H-6Z','#9de5fc');
   });
   leaf(64,76,0,['#bc95ff','#7b4cce','#482681'],()=>{
    path('M0 -18Q1 -10 8 -10Q16 -7 17 -2Q21 7 10 10Q11 20 0 16Q-12 23 -13 10Q-22 5 -16 -3Q-15 -10 -7 -10Z','#eaa0ff',edge,1.4);
    for(let n=0;n<5;n++)at(0,1,72*n,1,()=>path('M0 0C-14 -12 -6 -21 0 -16C6 -21 14 -12 0 0',dye(-17,1,'#fff9ef','#ffb3e2'),'#a44376',1.2));
    dot(0,1,5,'#ffd555',brass,1.5);dot(-1,0,1.6,light);
    gem(0,24,4.5,gold);
   });
   gem(64,18,8,gold,brass);
 }
 // The mystery case contains no part of the undiscovered artwork.
 function mystery(){
   const edge='#282555';
   turn(-6,()=>{
    path('M18 56L23 95Q24 101 31 102L61 111Q65 112 69 111L99 102Q105 100 106 94L111 56Z',mix(20,81,104,81,'#5e5f9e','#373668','#1e214e','#554d91'),edge,2.5);
    path('M15 51Q14 45 21 43L62 31Q65 30 69 31L110 43Q116 45 115 51L114 63L65 80L16 64Z',dye(33,79,'#716dc3','#474988','#232553'),edge,2.2);
    path('M16 48L65 63L114 48L110 44L65 31L21 44Z','#a5abeb',edge,1.8);
    pen('M18 64L65 79L112 64M65 79V108',gold,3);
    path('M65 16L92 30L89 60Q87 78 65 87Q43 78 41 60L38 30Z',gold,edge,2.2);
    path('M65 21L87 33L84 58Q83 73 65 82Q47 73 46 58L43 33Z',dye(21,81,'#8385e5','#514493','#24244e'),edge,1.65);
    pen('M55 43C55 30 75 30 75 43C75 52 65 50 65 58','#fffbd5',6);
    dot(65,68,3.6,'#fffbd5');
   });
   gem(21,27,7,gold,brass);gem(104,24,8,gold,brass);
 }
function seriesA(id){
 switch(id){
  // 08 · Two Weeks — A cozy hiking boot stepping over a mossy stone with a 14-day trail pennant.
  case 8:{
   const edge='#572619';
   turn(-6,()=>{
    // Mossy stepping stone & sprout base
    path('M22 97Q24 85 45 84H88Q108 85 110 98Q110 109 92 110H38Q21 110 22 97Z',dye(84,110,'#9de8a6','#45b57d','#1f6e5c'),edge,2.4);
    path('M28 97Q34 90 48 91H83Q97 91 102 97',null,'#d5ffbe',1.8);
    // Trail flag pole & fluttering coral pennant
    pen('M66 44L75 16',edge,4.6);
    pen('M66 44L75 16',gold,2.4);
    dot(75.5,15,3.6,gold,edge,1.6);
    path('M74 19Q94 14 114 23Q106 31 112 39Q92 34 71 40Z',mix(71,18,113,39,'#ff9678','#f24852','#bf223f'),edge,2.1);
    pen('M75 23Q92 19 106 24','#ffd6b8',1.5);
    // Crisp hand-drawn "14" on the pennant
    at(81,22,4,0.52,()=>{
     pen('M2 6L8 1V21M3 21H14',paper,4.6);
     pen('M35 21V2L22 15H39',paper,4.6);
    });
    // Twin trail sprout peeking from behind collar
    path('M37 42Q23 36 22 21Q39 22 42 38Z',mix(22,21,42,40,'#e2ff99','#49c97e','#167d5e'),'#155946',2);
    path('M45 36Q46 18 62 20Q59 36 45 36Z',mix(45,36,62,20,'#17946f','#86ed6d','#f4ffad'),'#155946',2);
    pen('M38 37L29 27M48 33L56 25','#f2ffb5',1.5);
    // Mint fleece boot cuff
    path('M31 44Q31 35 42 35H68Q78 35 77 45L74 56H33Z',dye(35,56,'#d8ffe2','#6ee0a8','#2b9e76'),edge,2.3);
    pen('M37 41H69','#ffffffb8',2);
    // Chunky leather hiking boot upper
    path('M33 52H73L76 66Q85 69 96 73Q109 78 108 90Q107 98 94 98H34Q25 98 26 88Z',mix(28,52,102,97,'#ffe4a0','#f5a24c','#d4672c','#9c3d1e'),edge,2.5);
    // Reinforced toe cap & heel patch
    path('M76 97Q78 79 94 74Q107 78 107 89Q106 97 94 97Z',mix(80,75,105,96,'#ffb76b','#df6d2e','#9e3e1e'),edge,1.9);
    path('M27 89Q27 72 41 72Q47 72 47 82V97H34Q26 97 27 89Z',dye(72,97,'#d97136','#9c3d1e'),edge,1.8);
    // Glossy toe shine & stitched seam
    pen('M84 82Q93 78 100 83','#fff3c9',2.3);
    pen('M37 59H67M49 77Q61 78 73 83','#ffd99e',1.5);
    // Golden eyelets & criss-cross cream laces
    for(const [lx,ly] of [[65,58],[68,65],[73,72]]){
     pen(`M${lx-9} ${ly}L${lx+3} ${ly-3}`,edge,4.4);
     pen(`M${lx-9} ${ly}L${lx+3} ${ly-3}`,paper,2.2);
     dot(lx+3,ly-3,2.5,gold,edge,1.3);
    }
    // Chunky ridged sole
    path('M24 93H109Q110 103 99 104H34Q23 104 24 93Z',dye(93,104,'#fff2c9','#e3b87d','#9e693b'),edge,2.3);
    for(let x=34;x<=98;x+=12)box(x,101,7,4.5,2,edge);
   });
   gem(18,54,7.5,gold,brass);
   gem(105,53,5.5,paper,brass);
   break;
  }

  // 09 · Half-Year Trail — A 180-degree brass horizon arch with sunrise-to-twilight mountain path.
  case 9:{
   const edge='#202354';
   // Radiating left sun rays & right twilight crescent accent behind the arch
   for(const a of [-60,-38,-16]){
    at(64,82,a,1,()=>path('M-4 -49L0 -61L4 -49Z',gold,brass,1.6));
   }
   path('M109 35C98 35 95 51 107 54C101 49 102 39 109 35Z',mix(98,35,111,54,'#fff8c4','#ffd15c'),brass,1.8);
   // Outer gilded 180-degree protractor arch
   path('M14 82A50 50 0 0 1 114 82Z',mix(14,32,114,82,'#fff7be','#f7b73b','#ffd970','#c96c1e','#fff2ab'),edge,2.6);
   // Inner semicircular sky dome (sunrise left -> twilight indigo right)
   p.save();
   const sky=new Path2D('M22 82A42 42 0 0 1 106 82Z');
   path(sky,mix(22,60,106,52,'#ffdf8e','#ff8559','#d45b9e','#4862cc','#1c2466'),edge,2);
   p.clip(sky);
   // Glowing sunrise disc & twilight stars
   dot(39,58,12,dye(46,70,'#fffce0','#ffbd59'));
   for(const [sx,sy,sr] of [[82,50,1.7],[93,61,1.4],[75,45,1.3],[88,70,1.2]])dot(sx,sy,sr,paper);
   // Layered mountain ridge
   path('M19 83L43 58L60 72L79 52L108 83Z',mix(22,55,105,82,'#70d9a3','#2d9986','#264d8f'),edge,1.8);
   path('M20 84L38 69L54 78L72 64L107 84Z',mix(22,68,104,84,'#b4f7b0','#3eb88a','#1d6d73'),edge,1.6);
   // Winding cream footpath climbing the peak
   path('M58 84Q69 78 63 72Q57 67 74 58L79 53Q66 64 71 71Q76 77 68 84Z',dye(54,84,'#fffdf2','#ffe09e'));
   p.restore();
   // Re-stroke dome border & protractor ticks
   pen('M22 82A42 42 0 0 1 106 82Z',edge,2);
   for(let deg=-75;deg<=75;deg+=15){
    at(64,82,deg,1,()=>pen('M0 -44V-48',brass,1.5));
   }
   // Golden peak flag at top of arch
   pen('M64 31V18',edge,3.6);
   pen('M64 31V18',gold,1.7);
   path('M64 17L79 22L64 27Z',dye(17,27,'#ff8c6b','#e63547'),edge,1.6);
   // Sculpted twilight-indigo base scroll holding "180"
   path('M11 81Q11 76 18 76H110Q117 76 117 81L113 102Q111 108 103 108H25Q17 108 15 102Z',dye(76,108,'#4f67c9','#27327d','#171b4a'),edge,2.5);
   pen('M18 81H110','#8fb5ff',1.8);
   box(16,80,96,24,6,null,gold,1.7);
   // Crisp vector "180"
   at(40,84.5,0,0.62,()=>{
    letter(1,0,0,1,'#fff7cc',5.4);
    pen('M36 11.5C28 11 28 1 36 1C44 1 44 11 36 11.5C27 12 27 23 36 23C45 23 45 12 36 11.5Z','#fff7cc',5.2);
    letter(0,55,0,1,'#fff7cc',5.4);
   });
   gem(20,38,6.5,gold,brass);
   gem(109,28,5.5,paper,brass);
   break;
  }

  // 10 · Year Stamp — A scalloped ruby wax seal with sapphire ribbons and golden embossed "365".
  case 10:{
   const edge='#5e1328';
   // Twin forked royal-sapphire silk ribbon tails hanging behind the seal
   path('M36 74L23 111L38 103L47 114L57 82Z',dye(74,114,'#6ebeff','#2b68db','#193385'),'#182766',2.3);
   path('M92 74L105 111L90 103L81 114L71 82Z',dye(74,114,'#6ebeff','#2b68db','#193385'),'#182766',2.3);
   pen('M34 86L29 103M94 86L99 103',gold,1.8);
   // Golden wax-stamp crown finial at the top
   path('M48 28L53 14L64 21L75 14L80 28Z',gold,brass,2.1);
   dot(64,14,3.4,'#fff8c4',brass,1.5);
   // Organic scalloped melted-wax seal outer silhouette (12 rounded wax lobes)
   let seal='';
   for(let i=0;i<12;i++){
    const a1=(i*30-15)*Math.PI/180,a2=(i*30)*Math.PI/180,a3=(i*30+15)*Math.PI/180;
    const x1=64+39*Math.cos(a1),y1=58+39*Math.sin(a1);
    const cx=64+49*Math.cos(a2),cy=58+49*Math.sin(a2);
    const x2=64+39*Math.cos(a3),y2=58+39*Math.sin(a3);
    seal+=(i===0?`M${x1.toFixed(1)} ${y1.toFixed(1)}`:'')+`Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
   }
   seal+='Z';
   path(seal,mix(24,22,102,94,'#ff8a8a','#e82e4e','#b01238','#6e0c26'),edge,2.5);
   // Raised glossy wax ring & warm golden inner stamp rim
   dot(64,58,34,dye(24,92,'#c41439','#f54962','#8a0e2c'),edge,2);
   dot(64,58,30,null,gold,2.6);
   dot(64,58,26.5,dye(32,84,'#f03a52','#ba1337','#7a0d29'),'#ffd980',1.4);
   // Glossy upper-left enamel reflection arc
   pen('M34 45Q41 29 58 26','#ffb8c2',2.5);
   // Subtle golden laurel dots along bottom inner curve
   for(const a of [55,75,105,125]){
    const r=a*Math.PI/180;
    dot(64+21*Math.cos(r),58+21*Math.sin(r),2,'#ffe696');
   }
   // Bold gold embossed "365"
   at(40.3,50.3,0,0.64,()=>{
    letter(3,0,0,1,'#fff7c2',5.6);
    pen('M43 3C35 1 28 8 28 16C28 24 44 24 44 16C44 10 35 9 29 14','#fff7c2',5.6);
    pen('M72 2H58L57 11C64 8 74 11 73 18C72 24 61 25 56 21','#fff7c2',5.6);
   });
   gem(20,30,7,gold,brass);
   gem(108,35,6.5,paper,brass);
   break;
  }

  // 11 · Across Years — A festive golden New Year's bell ringing amid twin bursting fireworks.
  case 11:{
   const edge='#251b4d';
   // Midnight-sky crescent medallion framing the fireworks behind the bell
   dot(64,61,40,mix(30,25,98,96,'#5b64d6','#282d82','#141645'),edge,2.4);
   pen('M31 44Q43 24 68 25','#9ba8ff',1.8);
   // Twin colorful fireworks bursting top-left and top-right
   at(27,31,0,1,()=>{
    for(let i=0;i<8;i++)at(0,0,i*45,1,()=>pen('M0 -5V-15',i%2?'#fff29c':'#ff8cb8',2.4));
    dot(0,0,4,'#fffbe0',edge,1.3);
   });
   at(100,32,0,1,()=>{
    for(let i=0;i<8;i++)at(0,0,i*45+22,1,()=>pen('M0 -5V-14',i%2?'#7cf7ff':'#ffd666',2.4));
    dot(0,0,3.8,'#e8ffff',edge,1.3);
   });
   // Swinging golden celebration bell tilted dynamically
   turn(-14,()=>{
    // Bell body
    path('M64 31C44 31 39 51 35 67C32 77 25 83 25 88Q64 98 103 88C103 83 96 77 93 67C89 51 84 31 64 31Z',mix(30,45,98,82,'#c9691b','#ffd659','#fff9cc','#f7b030','#b85418','#ffe38a'),edge,2.5);
    // Bell underside rim shadow & bobbing brass clapper
    oval(64,88,37,7.5,dye(81,95,'#b85418','#6b2a10'),edge,2);
    dot(64,94,8.5,mix(56,86,72,102,'#fff8c4','#f2a329','#a84c14'),edge,2);
    dot(61.5,91.5,2.1,'#fffee6');
    // Decorative gold-trimmed midnight band & specular sheen on bell
    path('M34 72Q64 79 94 72L97 80Q64 88 31 80Z',dye(72,86,'#4d57c4','#242975'),edge,1.7);
    for(const bx of [44,54,64,74,84])dot(bx,79,2,'#fff3a8');
    pen('M44 43Q42 56 38 66','#fffee0',3);
    // Festive coral-red silk bow on top of the bell
    path('M64 31C48 16 32 23 36 35C40 43 54 39 64 34C74 39 88 43 92 35C96 23 80 16 64 31Z',dye(20,40,'#ff9682','#f0384e','#a81736'),edge,2.2);
    pen('M43 29Q51 27 57 31M85 29Q77 27 71 31','#ffd4c9',1.6);
    box(57,26,14,11,5,dye(26,37,'#ffb39e','#e62e45'),edge,1.9);
    // Ringing motion arcs
    pen('M18 68Q14 77 19 85M110 68Q114 77 109 85','#fff3a3',2.6);
   });
   gem(64,13,6.5,gold,brass);
   gem(21,94,5.5,paper,brass);
   break;
  }

  // 12 · Number Line — A playful 10-bead rainbow abacus crown atop a mechanical 0-5-9 flip counter.
  case 12:{
   const edge='#292347';
   turn(5,()=>{
    // Arched brass abacus wire holding 10 colorful enamel beads (representing 0..9)
    pen('M24 56A40 34 0 0 1 104 56',edge,6.6);
    pen('M24 56A40 34 0 0 1 104 56',gold,3.4);
    const beadCols=[
     ['#ff9c8a','#e83b4c'],['#ffc278','#f27a24'],['#fff294','#f0b922'],['#c2ff94','#45bd62'],['#8ff7de','#1aa69a'],
     ['#94e8ff','#268ce8'],['#a8baff','#4e5de0'],['#cfa6ff','#884ed9'],['#ffa8df','#e0469b'],['#ffd19e','#d97538']
    ];
    for(let i=0;i<10;i++){
     const t=(i+0.5)/10;
     const a=Math.PI*(0.92-t*0.84);
     const bx=64+40*Math.cos(a),by=56-34*Math.sin(a);
     dot(bx,by,5.4,dye(by-5.4,by+5.4,...beadCols[i]),edge,1.7);
     dot(bx-1.5,by-1.8,1.4,light);
    }
    // Side brass winding crank on right
    box(106,68,9,18,4,gold,edge,2);
    pen('M110 72V82','#fff9cc',1.5);
    // Little coral rubber feet
    box(26,99,16,9,4,dye(99,108,'#ff8c6b','#d93f3b'),edge,2);
    box(86,99,16,9,4,dye(99,108,'#ff8c6b','#d93f3b'),edge,2);
    // Chunky vintage cream-and-coral counter housing
    box(16,52,96,51,13,dye(52,103,'#fffef4','#f5e4c6','#d9b68c'),edge,2.6);
    path('M17 85H111V91Q111 102 99 102H29Q17 102 17 91Z',dye(85,102,'#ff9473','#e34f44'),edge,2);
    pen('M23 57H104',light,2.2);
    // Three dark split-flap number drums displaying 0, 5, 9
    const xs=[24,52,80];
    xs.forEach((x,idx)=>{
     box(x,60,24,33,5,dye(60,93,'#46588c','#232d52','#161c38'),edge,2);
     if(idx===0)letter(0,x+5.8,69,.62,'#fff7cc',5.4);
     else if(idx===1)at(x+5.8,69,0,.62,()=>pen('M17 2H4L3 11C10 8 19 11 18 18C17 24 7 25 2 21','#9ef7ff',5.4));
     else at(x+5.8,69,0,.62,()=>pen('M4 21C12 24 18 17 18 9C18 1 3 1 3 9C3 15 12 16 17 11','#ffb8d4',5.4));
     pen(`M${x+1} 76.5H${x+23}`,'#10152b',1.7);
     pen(`M${x+3} 63H${x+20}`,'#ffffff52',1.3);
    });
   });
   gem(18,28,7,gold,brass);
   gem(110,44,5.5,paper,brass);
   break;
  }

  // 13 · Navigator — A 4-directional arrow-key compass rose with crimson North paddle & golden bezel.
  case 13:{
   const edge='#142b52';
   // Top golden compass hanging ring
   dot(64,18,6,null,edge,4.6);
   dot(64,18,6,null,gold,2.2);
   // Outer brass gimbal ring & diagonal nautical star spikes
   dot(64,66,39,mix(27,29,101,103,'#fff7be','#f5b73b','#c46b1c','#ffe387'),edge,2.5);
   dot(64,66,32.5,dye(33,99,'#294a85','#182b57','#101d3d'),edge,2);
   for(const a of [45,135,225,315]){
    at(64,66,a,1,()=>path('M0 -39L6 -16L0 -10L-6 -16Z',gold,edge,1.6));
   }
   // Four beveled directional key paddles: Up (crimson North), Right, Down, Left (cerulean-teal)
   const dirs=[
    {a:0,cols:['#ff947d','#f03e4d','#b01936'],hi:'#ffd6cc'},
    {a:90,cols:['#9ef7ff','#2eb8e6','#1a64b8'],hi:'#e0ffff'},
    {a:180,cols:['#9ef7ff','#2eb8e6','#1a64b8'],hi:'#e0ffff'},
    {a:270,cols:['#9ef7ff','#2eb8e6','#1a64b8'],hi:'#e0ffff'}
   ];
   for(const d of dirs){
    at(64,66,d.a,1,()=>{
     // Key side bevel
     box(-15,-46,30,33,8,dye(-46,-13,d.cols[1],d.cols[2]),edge,2.3);
     // Key top enamel face
     box(-13,-44,26,27,6.5,dye(-44,-17,d.cols[0],d.cols[1]),edge,1.8);
     pen('M-9 -40H9',d.hi,1.7);
     // Crisp directional arrow chevron
     path('M0 -38L8 -29H3.3V-22H-3.3V-29H-8Z',paper,edge,1.5);
    });
   }
   // Center jeweled brass compass hub
   dot(64,66,14,mix(52,54,76,78,'#fff8c4','#f5b336','#b85e18'),edge,2.2);
   dot(64,66,8,dye(58,74,'#7df2ff','#1c75c9'),edge,1.7);
   gem(64,66,5.5,paper);
   gem(20,24,6.5,gold,brass);
   gem(108,104,6,paper,brass);
   break;
  }

  // 14 · Edit Crew — Five iconic command keys (Esc, Tab, Backspace, L-Enter, Spacebar) in a lively squad.
  case 14:{
   const edge='#202552';
   turn(-4,()=>{
    // Top-left coral Esc key
    at(34,34,-11,1,()=>{
     box(-17,-15,34,33,7,dye(-15,18,'#ff7a7a','#b81e3b'),edge,2.3);
     box(-15,-14,30,26,5.5,dye(-14,12,'#ffa894','#f03e52'),edge,1.8);
     pen('M-11 -10H10','#ffded6',1.6);
     // Escape eject/corner-arrow emblem
     pen('M-1 -7H-7V5H5V-1',paper,2.2);
     pen('M-2 0L6 -8M1 -8H6V-3',paper,2.5);
    });
    // Top-center sky-blue Tab key
    at(74,31,6,1,()=>{
     box(-22,-14,44,31,7,dye(-14,17,'#3aa2e8','#1c54a8'),edge,2.3);
     box(-20,-13,40,24,5.5,dye(-13,11,'#a6f6ff','#33a6eb'),edge,1.8);
     pen('M-15 -9H15','#e8ffff',1.6);
     // Tab arrow-to-bar glyph
     pen('M-11 -1H6M1 -6L7 -1L1 4M11 -6V4',paper,2.6);
    });
    // Mid-left violet Backspace key
    at(36,64,-6,1,()=>{
     box(-23,-14,46,31,7,dye(-14,17,'#8c5ce0','#472794'),edge,2.3);
     box(-21,-13,42,24,5.5,dye(-13,11,'#dfb8ff','#8a56e3'),edge,1.8);
     pen('M-16 -9H16','#f5e6ff',1.6);
     // Backspace tag-delete icon
     path('M-12 -1L-4 -7H11V5H-4Z',paper,edge,1.5);
     pen('M1 -4L6 2M6 -4L1 2',edge,1.9);
    });
    // Right iconic L-shaped golden Enter key
    at(87,62,7,1,()=>{
     path('M-15 -22H18Q24 -22 24 -16V20Q24 26 18 26H-8Q-14 26 -14 20V5H-19Q-25 5 -25 -1V-16Q-25 -22 -15 -22Z',dye(-22,26,'#f2a329','#b85a14'),edge,2.4);
     path('M-14 -20H16Q21 -20 21 -15V14Q21 19 16 19H-6Q-11 19 -11 14V-1H-17Q-22 -1 -22 -6V-15Q-22 -20 -14 -20Z',dye(-20,19,'#fff5ad','#ffbe3b'),edge,1.8);
     pen('M-17 -16H16','#fffee0',1.8);
     // Return bent-arrow icon
     pen('M11 -10V4H-5M-1 -1L-6 4L-1 9',edge,2.8);
    });
    // Wide mint-cream Spacebar anchoring the bottom
    at(61,96,2,1,()=>{
     box(-44,-13,88,28,9,dye(-13,15,'#3db38c','#1a6b5e'),edge,2.5);
     box(-42,-12,84,21,7.5,dye(-12,9,'#f5fff8','#a3f0d1','#52cca0'),edge,1.9);
     pen('M-36 -8H36',light,2);
     // Classic center spacebar bracket mark
     pen('M-14 -2V2H14V-2','#165c52',2.5);
    });
   });
   gem(109,22,7,gold,brass);
   gem(16,86,6,paper,brass);
   break;
  }

  // 15 · Perfect Pairs — Sculpted jade & rose square brackets cradling crossed golden/lavender slashes & a bow.
  case 15:{
   const edge='#251b4d';
   // Soft glowing diamond halo behind the central intersection
   path('M64 22L100 58L64 94L28 58Z',mix(32,26,96,90,'#fff8d6','#ffe3f0','#d8ecff'),edge,2.1);
   // Backslash (\) lavender-indigo metallic ribbon
   path('M37 31L48 25L91 85L80 91Z',mix(38,26,90,90,'#d4e4ff','#7b8bf0','#424ca8'),edge,2.2);
   pen('M44 30L83 84','#eef5ff',1.8);
   // Forward slash (/) luminous gold ribbon crossing over cleanly
   path('M80 25L91 31L48 91L37 85Z',mix(88,26,38,90,'#fff8c4','#ffc247','#d4741c'),edge,2.2);
   pen('M84 30L45 84','#fffee0',1.8);
   // Center gem clasp where slashes cross
   gem(64,58,10,paper,edge);
   // Left jade-turquoise square bracket [
   path('M44 21H23Q16 21 16 28V88Q16 95 23 95H44V82H31V34H44Z',dye(21,95,'#a6ffed','#2bc4b5','#136b78'),edge,2.5);
   pen('M21 27V89','#d6fff7',2.2);
   pen('M25 25H40','#d6fff7',1.6);
   // Right rose-coral square bracket ]
   path('M84 21H105Q112 21 112 28V88Q112 95 105 95H84V82H97V34H84Z',dye(21,95,'#ffc2c7','#f25776','#a61c46'),edge,2.5);
   pen('M107 27V89','#ffe0e5',2.2);
   pen('M88 25H103','#ffe0e5',1.6);
   // Cute golden ribbon bow tying the pair at the bottom
   path('M64 96C47 84 36 93 41 103C46 111 57 104 64 99C71 104 82 111 87 103C92 93 81 84 64 96Z',mix(40,90,88,108,'#fff6b8','#f7b73b','#cc6e1c'),edge,2.2);
   dot(64,97,5.5,gold,edge,1.8);
   gem(64,15,6.5,gold,brass);
   break;
  }

  // 16 · Shortcut Starter — An electric lightning bolt launching from a tilted Command keycap with 3 speed stars.
  case 16:{
   const edge='#172454';
   // Sweeping coral-tangerine turbo speed arcs behind
   path('M20 75Q15 44 43 27L47 36Q28 50 30 74Z',dye(27,75,'#ffb878','#f24848'),edge,1.9);
   path('M105 56Q110 85 83 102L79 94Q98 81 96 57Z',dye(56,102,'#7cf5ff','#2b7cf0'),edge,1.9);
   // Chunky tilted cobalt-blue Command (⌘) modifier keycap
   at(49,73,-12,0.92,()=>{
    path('M-34 -21Q-33 -32 -21 -32H21Q33 -32 34 -21L40 19Q42 35 26 35H-26Q-42 35 -40 19Z',dye(-10,36,'#2f59d6','#14246e'),edge,2.6);
    path('M-36 22L-27 15H27L36 22Q36 29 25 30H-25Q-36 29 -36 22Z','#2a6ce8');
    box(-31,-30,62,51,11,dye(-30,21,'#94e8ff','#3b89f5','#2c49c9'),edge,2.2);
    pen('M-26 -14V-20Q-26 -26 -19 -26H16','#e8ffff',2.2);
    // Crisp vector Command loop emblem (⌘)
    box(-8,-12,16,16,2,null,paper,3.2);
    for(const [cx,cy] of [[-12,-16],[12,-16],[12,8],[-12,8]]){
     dot(cx,cy,4.8,null,paper,3.2);
    }
   });
   // Electric faceted golden lightning bolt rocketing diagonally across
   path('M95 14L58 55H78L55 107L109 51H86Z',mix(55,16,108,104,'#ffffcc','#ffd542','#f58a1f'),edge,2.5);
   // Bright left lightning facet highlight
   path('M91 20L63 53H79L82 48L70 48Z','#ffffed');
   pen('M82 55L63 93','#fff7b5',2);
   // 3 glowing starter stars along the launch arc (for 3 days)
   gem(23,31,8.5,gold,brass);
   gem(105,27,7,paper,brass);
   gem(101,96,6.5,gold,brass);
   break;
  }

  // 17 · Shortcut Atlas — An open emerald hardcover field guide with 5 colorful tabs and floating gold ⌘.
  case 17:{
   const edge='#11363d';
   turn(-4,()=>{
    // Five vibrant rainbow bookmark tabs peeking out along the top & side of the atlas
    const tabs=[
     {x:22,y:34,w:14,h:18,c:['#ff9482','#e83a4c']},
     {x:38,y:28,w:14,h:18,c:['#ffd670','#f28b24']},
     {x:76,y:28,w:14,h:18,c:['#8ff7cc','#1fb88a']},
     {x:92,y:34,w:14,h:18,c:['#94e8ff','#2680e6']},
     {x:101,y:54,w:15,h:14,c:['#cfa8ff','#7e4cd9']}
    ];
    for(const t of tabs)box(t.x,t.y,t.w,t.h,4,dye(t.y,t.y+t.h,...t.c),edge,2);
    // Emerald-forest hardcover back board
    path('M13 54Q13 46 21 45L64 52L107 45Q115 46 115 54L112 96Q111 103 103 103L64 109L25 103Q17 103 16 96Z',dye(45,109,'#5bd6a3','#1b8a70','#0d4f49'),edge,2.6);
    // Layered cream parchment open pages
    path('M19 46Q42 40 64 52Q86 40 109 46L106 92Q85 87 64 98Q43 87 22 92Z',dye(42,98,'#fffef5','#fae6bc','#e0ba7e'),edge,2.2);
    // Lower page stack shadow edges
    path('M22 92Q43 87 64 98Q85 87 106 92L105 97Q85 93 64 103Q43 93 23 97Z','#d9a966',edge,1.6);
    // Spine crease & bookmark ribbon tail
    pen('M64 52V98',edge,2);
    path('M60 95L64 114L69 107L74 113L70 94Z',dye(94,114,'#ff8c73','#db2e44'),edge,1.8);
    // Illustrated shortcut diagrams inked onto the pages
    box(29,56,12,10,2.5,'#9ef0ff',edge,1.4);
    pen('M44 61H48M46 59V63',edge,1.6);
    box(50,56,9,10,2.5,'#ffd478',edge,1.4);
    pen('M30 74H55M30 81H49','#a37d52',2);
    box(71,56,11,10,2.5,'#ffb0c4',edge,1.4);
    box(85,56,12,10,2.5,'#b8f5a6',edge,1.4);
    pen('M72 74H97M72 81H90','#a37d52',2);
    // Radiant floating golden Command-loop (⌘) medallion hovering above the spine
    dot(64,28,16,mix(50,14,78,42,'#fff9c7','#ffc647','#d4741c'),brass,2.2);
    dot(64,28,12.5,dye(16,40,'#3b5bc9','#1d2a6e'),brass,1.4);
    at(64,28,0,0.42,()=>{
     box(-8,-8,16,16,2,null,'#fff7c2',4);
     for(const [cx,cy] of [[-12,-12],[12,-12],[12,12],[-12,12]])dot(cx,cy,4.8,null,'#fff7c2',4);
    });
   });
   gem(18,22,6.5,gold,brass);
   gem(111,26,5.5,paper,brass);
   break;
  }

  // 18 · Keycap Collector — A velvet collector's display tray showcasing Bronze, Silver & Gold artisan keycaps.
  case 18:{
   const edge='#3b1526';
   // Ornate golden tray side handles & clawed feet
   path('M16 84C12 76 18 70 25 76M112 84C116 76 110 70 103 76',null,edge,5.2);
   path('M16 84C12 76 18 70 25 76M112 84C116 76 110 70 103 76',null,gold,2.6);
   box(29,99,15,9,4,gold,edge,2);
   box(84,99,15,9,4,gold,edge,2);
   // Curved gilded collector's tray with burgundy velvet cushion
   path('M19 74Q64 62 109 74L104 96Q64 108 24 96Z',mix(19,84,109,84,'#c96c1e','#fff5b8','#f7b63b','#b85818','#ffe387'),edge,2.5);
   path('M25 76Q64 66 103 76L99 91Q64 101 29 91Z',dye(67,100,'#c43160','#78163e','#400b24'),edge,2);
   pen('M31 89Q64 98 97 89','#e86890',1.6);
   // Helper for a sculpted metallic artisan keycap
   const metalCap=(cx,cy,rot,sc,sideCols,topCols,spec,crest)=>{
    at(cx,cy,rot,sc,()=>{
     path('M-22 -14Q-21 -22 -13 -22H13Q21 -22 22 -14L27 14Q29 24 18 24H-18Q-29 24 -27 14Z',mix(-26,-10,26,22,...sideCols),edge,2.4);
     box(-20,-21,40,34,7.5,mix(-18,-20,18,12,...topCols),edge,2);
     // Diagonal metallic sheen stripe
     pen('M-14 -17L-2 8M-6 -17L5 6',spec,2.2);
     crest();
    });
   };
   // Left: Burnished Bronze keycap with tiny diamond crest
   metalCap(37,64,-14,0.84,
    ['#873a15','#d97b3c','#6e2b10'],
    ['#ffe0b8','#e38949','#a84d1d'],
    '#fff2d980',
    ()=>path('M0 -12L7 -4L0 4L-7 -4Z','#fff2cc',edge,1.4)
   );
   // Right: Polished Platinum-Silver keycap with crescent crest
   metalCap(91,64,14,0.84,
    ['#5f759c','#b8cfe8','#4e6185'],
    ['#ffffff','#d6e8fa','#8ca6c9'],
    '#ffffffa6',
    ()=>path('M5 -11C-4 -11 -7 2 5 3C-1 0 -1 -8 5 -11Z','#2c3f6e')
   );
   // Center elevated: Royal Gold artisan keycap crowned with a cyan diamond gem
   metalCap(64,54,0,0.98,
    ['#a85214','#f7b538','#8c3e10'],
    ['#ffffd6','#ffd24d','#e0861f'],
    '#ffffffb8',
    ()=>path('M0 -13L3.5 -6L11 -5L5.5 0L7 7.5L0 4L-7 7.5L-5.5 0L-11 -5L-3.5 -6Z','#fffbe8',edge,1.4)
   );
   // Faceted cyan collector's diamond floating at the crest
   path('M64 12L74 22L64 33L54 22Z',mix(54,13,74,31,'#e6ffff','#66e3ff','#237be0'),edge,2);
   path('M64 12L70 22H58Z','#ffffffc2');
   gem(20,31,6.5,gold,brass);
   gem(108,31,6,paper,brass);
   break;
  }

  // 19 · First Glide — A gleaming faceted arrow cursor sailing along an iridescent S-curved glide ribbon.
  case 19:{
   const edge='#17315c';
   // Sweeping S-curve aqua-to-cobalt motion ribbon
   const ribbon='M20 94C31 109 58 104 67 84C76 62 93 58 108 39';
   pen(ribbon,edge,14);
   pen(ribbon,mix(20,94,108,39,'#2653b8','#1da2c4','#4fe3cb','#d4fff6'),9.5);
   pen('M23 93C34 104 56 100 64 82C73 61 90 56 104 41','#eaffff',2.2);
   // Trailing breeze curls & graduated speed dots
   pen('M17 75Q28 69 37 78M83 94Q98 92 106 79','#7ef2e6',2.6);
   dot(22,87,4.2,'#fff3a3',edge,1.5);
   dot(35,95,3.2,'#ff9473',edge,1.4);
   dot(99,66,3.5,'#fff3a3',edge,1.4);
   // Faceted enamel glider-cursor angled joyfully forward
   at(63,52,-8,1,()=>{
    // Warm tangerine-coral underside fin/shadow facet
    path('M-22 -34L27 6L7 12L17 31L5 36L-5 16L-19 28Z',dye(-30,36,'#ffad66','#f05642','#bf263d'),edge,2.6);
    // Pearl-ice upper cursor wing
    path('M-22 -34L24 3L2 9L13 28L5 32L-6 12L-19 24Z',mix(-20,-28,20,24,'#ffffff','#e3f7ff','#9cd4ff'),edge,2.2);
    // Crisp central ridge dividing left bright plane & right cool plane
    path('M-22 -34L-5 12L-19 24Z','#ffffffb8');
    pen('M-17 -26L-6 8','#75b7f0',1.6);
    pen('M-15 -27L14 -2',light,2.1);
   });
   gem(25,29,8,gold,brass);
   gem(105,24,7,paper,brass);
   gem(85,84,5.5,gold,brass);
   break;
  }

  // 20 · Desk Walk — A cozy wooden desk mat with a steaming coffee mug, potted succulent, and strolling mini mouse.
  case 20:{
   const edge='#42241a';
   turn(-5,()=>{
    // Rounded organic oak-wood desk mat island
    path('M18 54Q16 39 36 39H92Q112 39 112 58V84Q112 104 90 105H38Q16 105 16 86Z',dye(39,105,'#ffe8ba','#e8b068','#ba743a'),edge,2.6);
    path('M22 55Q21 44 37 44H91Q107 44 107 58V82Q107 98 89 99H39Q22 99 22 84Z',dye(44,99,'#fff3d4','#f2c98a'),'#c98648',1.6);
    // Warm golden dotted stroll trail looping across the desk mat
    for(const [dx,dy] of [[31,85],[40,89],[50,87],[57,80],[61,71],[69,65],[79,66]]){
     dot(dx,dy,2.3,'#b56028');
    }
    // Cozy ceramic latte mug on top-left
    path('M45 36C55 36 55 49 45 49',null,edge,5);
    path('M45 36C55 36 55 49 45 49',null,'#fff8eb',2.2);
    box(22,30,25,26,6,dye(30,56,'#fffdf5','#f5d7c4'),edge,2.2);
    box(23,39,23,7,1,dye(39,46,'#ff8c73','#e04a4a'),edge,1.3);
    oval(34.5,31,11.5,3.5,'#87472a',edge,1.6);
    pen('M29 22Q26 17 31 13M38 23Q41 17 36 12','#fff6d6',2.3);
    // Tiny terracotta potted succulent on top-right
    path('M82 40H104L101 56Q100 59 93 59Q86 59 85 56Z',dye(40,59,'#ff9c6e','#d95b38','#a33924'),edge,2.1);
    box(80,37,26,6,3,dye(37,43,'#ffb58a','#df653f'),edge,1.9);
    // Plump succulent petals
    for(const a of [-45,0,45])at(93,36,a,1,()=>path('M0 2C-9 -3 -7 -16 0 -17C7 -16 9 -3 0 2Z',dye(-17,2,'#d4ffb8','#48bd7a','#1f7553'),'#17523f',1.7));
    // Cute matcha-sage strolling wireless mouse in foreground
    at(82,78,24,1,()=>{
     box(-15,-21,30,43,15,dye(-21,22,'#d8ffc2','#5ec984','#257d5a'),edge,2.3);
     pen('M-14 -4Q0 1 14 -4M0 -20V-2',edge,1.8);
     box(-3,-15,6,10,3,gold,edge,1.5);
     pen('M-9 2Q-10 10 -4 14','#f0ffe6',2.2);
    });
    // Cute little enamel leaf bookmark / sticky note corner bottom-left
    at(34,70,-10,1,()=>{
     box(-10,-9,20,18,3,dye(-9,9,'#fff5a8','#ffd054'),edge,1.7);
     pen('M-6 -3H6M-6 2H3','#b87424',1.6);
    });
   });
   gem(64,22,7,gold,brass);
   gem(108,95,5.5,paper,brass);
   break;
  }

  // 21 · Left and Right — A split-color pearl mouse with vibrant coral Left & cyan Right click-ripple ears.
  case 21:{
   const edge='#202659';
   // Twin radiating click-burst "ear" arcs at top-left (coral) & top-right (cyan)
   path('M42 36C26 16 12 28 26 49Z',dye(18,49,'#ffb8c4','#ff4f78'),edge,2.2);
   pen('M20 25L15 19M32 19L30 13M16 40L11 41','#ff6688',2.8);
   path('M86 36C102 16 116 28 102 49Z',dye(18,49,'#b8f8ff','#26b8f2'),edge,2.2);
   pen('M108 25L113 19M96 19L98 13M112 40L117 41','#38ccff',2.8);
   // Plump symmetrical pearl-white mouse body base
   box(32,27,64,84,32,mix(32,35,96,108,'#ffffff','#eaf1fc','#b7c8eb'),edge,2.6);
   // Vibrant coral-pink Left Click pad
   path('M64 28V63H33V59A31 31 0 0 1 64 28Z',dye(28,63,'#ffb0bf','#ff4f78','#cc2352'),edge,2.1);
   // Vibrant sky-cyan Right Click pad
   path('M64 28V63H95V59A31 31 0 0 0 64 28Z',dye(28,63,'#a8f8ff','#2bbef5','#1a69c4'),edge,2.1);
   // Glossy specular highlights on both buttons
   pen('M40 48Q41 35 53 33','#ffe3ea',2.4);
   pen('M88 48Q87 35 75 33','#e6ffff',2.4);
   // Subtle curved palm separator (gives a cute happy smile vibe)
   path('M33 62Q64 71 95 62',null,edge,2.3);
   // Warm golden scroll-wheel jewel in the center
   box(58,36,12,23,6,mix(58,36,70,59,'#fff8c4','#f7b636','#c4681a'),edge,2.1);
   pen('M61 42H67M61 47H67M61 52H67','#75401c',1.4);
   // Lower pearl sheen & subtle center dot emblem
   pen('M41 79Q43 97 59 101',light,2.8);
   gem(64,84,7,gold,brass);
   gem(64,16,6,paper,brass);
   break;
  }

  // 22 · Button Buddies — Kawaii twin Left & Right click-button characters high-fiving under a golden spark.
  case 22:{
   const edge='#2c1f57';
   // Radiant golden high-five burst behind their meeting hands
   path('M64 22L69 36L83 34L73 45L81 56L64 51L47 56L55 45L45 34L59 36Z',mix(46,24,82,56,'#ffffcc','#ffd247','#f58a24'),brass,1.9);
   // Left Buddy (sunny apricot-gold rounded D-shaped left mouse button)
   at(40,71,-10,1,()=>{
    path('M-20 26V-10Q-20 -34 10 -34H17Q22 -34 22 -28V26Q22 34 12 34H-10Q-20 34 -20 26Z',dye(-34,34,'#fff5ad','#ffbe47','#e87924'),edge,2.5);
    pen('M-14 -12Q-13 -27 4 -28','#fffee0',2.4);
    // Cute raised arm reaching right for high-five
    path('M19 -8Q30 -18 28 -25Q22 -30 16 -20Z',dye(-26,-8,'#ffe38a','#f29b30'),edge,2);
    // Kawaii face
    oval(-11,5,4.2,2.6,'#ff8787');
    oval(13,5,4.2,2.6,'#ff8787');
    for(const ex of [-6,8]){oval(ex,-3,3,4.6,ink);dot(ex-1,-5,1.2,light)}
    pen('M-3 3Q1 9 5 3',ink,2.7);
   });
   // Right Buddy (bubbly lavender-violet rounded mirrored right mouse button)
   at(88,71,10,1,()=>{
    path('M20 26V-10Q20 -34 -10 -34H-17Q-22 -34 -22 -28V26Q-22 34 -12 34H10Q20 34 20 26Z',dye(-34,34,'#f0dcff','#a87bf5','#693ec4'),edge,2.5);
    pen('M14 -12Q13 -27 -4 -28','#faf0ff',2.4);
    // Cute raised arm reaching left for high-five
    path('M-19 -8Q-30 -18 -28 -25Q-22 -30 -16 -20Z',dye(-26,-8,'#d4b5ff','#8c5ce3'),edge,2);
    // Kawaii face
    oval(-13,5,4.2,2.6,'#ff96b0');
    oval(11,5,4.2,2.6,'#ff96b0');
    for(const ex of [-8,6]){oval(ex,-3,3,4.6,ink);dot(ex-1,-5,1.2,light)}
    pen('M-5 3Q-1 9 3 3',ink,2.7);
   });
   // Shared golden sparkle clap right where hands meet
   gem(64,43,8.5,paper,edge);
   gem(64,16,6,gold,brass);
   gem(17,34,5.5,paper,brass);
   gem(111,34,5.5,paper,brass);
   break;
  }

  // 23 · Scroll Regular — A tactile 3/4 mechanical ribbed scroll wheel with sweeping up & down flow arrows.
  case 23:{
   const edge='#152854';
   // Sweeping coral-orange UPWARD scroll arrow curving up the left side
   path('M37 104C13 88 11 52 29 31L22 25L45 20L42 42L35 36C24 53 26 81 44 95Z',dye(20,104,'#ffbd6b','#f55649','#bf2440'),edge,2.3);
   pen('M24 72Q20 55 28 40','#ffdec2',2);
   // Sweeping mint-aqua DOWNWARD scroll arrow curving down the right side
   path('M91 24C115 40 117 76 99 97L106 103L83 108L86 86L93 92C104 75 102 47 84 33Z',dye(24,108,'#b5ffde','#2cc79d','#157378'),edge,2.3);
   pen('M104 56Q108 73 100 88','#e0fff2',2);
   // 3/4 mechanical scroll wheel body (ribbed cylinder + front golden right hub flange)
   turn(-10,()=>{
    // Cobalt-teal ribbed cylindrical rubber roller
    path('M42 27H74A18 37 0 0 1 74 101H42A18 37 0 0 1 42 27Z',dye(27,101,'#87f2ff','#2797db','#184594','#122966'),edge,2.5);
    // Horizontal tactile scroll grip ribs flush with the 3D roller contour
    for(const ry of [36,45,54,64,74,83,92]){
     const dx=17.5*Math.sqrt(Math.max(0,1-((ry-64)/37)**2));
     const x1=(42-dx+1).toFixed(1),x2=(74-dx-1).toFixed(1),xm=(58-dx).toFixed(1);
     pen(`M${x1} ${ry}Q${xm} ${ry-2.5} ${x2} ${ry}`,'#0f2454',3.2);
     pen(`M${x1} ${ry-1.5}Q${xm} ${ry-4} ${x2} ${ry-1.5}`,'#aef8ff',1.4);
    }
    // Bright vertical glossy specular reflection on the roller
    pen('M43 34V94','#ffffff80',4);
    // Metallic golden right hub flange facing the viewer in 3/4 perspective
    oval(74,64,18,37,mix(56,28,92,100,'#fff8c4','#f5b63b','#b85e18','#ffe387'),edge,2.5);
    oval(74,64,13,26,dye(38,90,'#ffe48a','#d68024','#fff4b8'),edge,1.9);
    oval(74,64,7,14,dye(50,78,'#4f7be8','#1d3480'),edge,1.7);
    oval(74,64,2.8,5.5,gold,edge,1.2);
   });
   gem(64,14,6.5,gold,brass);
   gem(64,114,5.5,paper,brass);
   break;
  }

  // 24 · Trio — A 3-lobe musical trefoil crest uniting cursor, click burst, and scroll wheel via a golden ribbon.
  case 24:{
   const edge='#2f1857';
   // Three interlocking royal-violet enamel trefoil lobes
   const lobes=[[42,46],[86,46],[64,84]];
   for(const [lx,ly] of lobes)dot(lx,ly,27,mix(24,24,104,104,'#d99cff','#7e44cf','#3d1f82'),edge,2.6);
   // Inner unified enamel field so the 3 lobes flow as one cohesive trefoil crest
   const trefoilFill=dye(22,108,'#c687ff','#6b35bd','#351a73');
   for(const [lx,ly] of lobes)dot(lx,ly,23,trefoilFill);
   dot(64,61,20,trefoilFill);
   // Sweeping golden musical ribbon weaving smoothly between all 3 lobes
   const swirl='M42 46Q64 25 86 46Q95 72 64 84Q33 72 42 46Z';
   pen(swirl,edge,6.6);
   pen(swirl,gold,3.6);
   // Top-left lobe icon: sleek sky-blue pointer cursor
   at(42,45,-12,0.82,()=>{
    path('M-11 -16L14 3L2 6L8 17L1 20L-5 9L-13 15Z',dye(-16,20,'#ffffff','#8ce3ff','#2d8be8'),edge,2.1);
   });
   // Top-right lobe icon: lively coral click-star burst
   at(86,45,8,0.85,()=>{
    path('M0 -17L4.5 -6L16 -9L9 1L17 10L5 9L2 20L-4 9L-16 11L-9 1L-15 -9L-4 -6Z',dye(-17,20,'#ffb88c','#f2415c'),edge,2);
    dot(0,1,5,'#fff7c4',edge,1.4);
   });
   // Bottom lobe icon: tactile golden-aqua scroll wheel pill with arrows
   at(64,85,0,0.9,()=>{
    box(-9,-14,18,28,9,dye(-14,14,'#a8f8ff','#2ca6e8','#1c55b0'),edge,2.1);
    pen('M-4 -6H4M-4 0H4M-4 6H4',paper,1.9);
    pen('M-16 -5L-13 -9L-10 -5M10 5L13 9L16 5','#fff29c',2);
   });
   // Floating musical eighth note perched at top-center
   pen('M68 35V15L80 18V24L68 21',edge,5.2);
   pen('M68 35V15L80 18V24L68 21',gold,2.6);
   oval(63.5,35,5.5,4,gold,edge,1.8);
   // Central gleaming trio star
   gem(64,59,8,paper,edge);
   gem(17,76,6,gold,brass);
   gem(111,76,6,paper,brass);
   break;
  }

  // 25 · Moon Tour — A butter-gold crescent moon & dreamy cloud with a comet-cursor orbiting 6 glowing stars.
  case 25:{
   const edge='#152b4f';
   // Deep midnight-teal sky disc softly tucked behind the crescent
   dot(64,62,40,mix(28,24,98,98,'#2c6896','#16375e','#0d1f3d'),edge,2.3);
   // Back half of the silvery stardust orbit loop
   const backOrbit='M19 48C18 28 48 16 80 23C96 27 109 38 111 52';
   pen(backOrbit,edge,4.8);
   pen(backOrbit,'#8ae8ff',2.2);
   // Plump butter-gold Crescent Moon
   path('M76 22C42 20 22 50 31 80C40 105 74 111 95 92C72 95 54 78 55 56C56 38 64 28 76 22Z',mix(26,24,92,102,'#fffce0','#ffe073','#f2a32e'),edge,2.5);
   // Subtle lunar crater dimples & inner crescent highlight
   dot(43,58,4.2,'#e89a2c80');
   dot(50,76,3.1,'#e89a2c80');
   dot(46,42,2.4,'#e89a2c80');
   pen('M64 27C41 32 32 54 38 77','#ffffeb',2.4);
   // Fluffy pastel lavender-cream cloud pillow at lower-left
   path('M21 91Q16 82 26 78Q31 68 43 72Q54 67 60 77Q70 79 67 89Q65 96 55 96H28Q21 96 21 91Z',dye(69,96,'#ffffff','#e8e6ff','#b9c4f2'),edge,2.2);
   pen('M28 84Q33 76 42 78',light,2);
   // Front sweeping orbit trail carrying 6 glowing monthly star-beads
   const frontOrbit='M19 48C21 76 68 96 102 80C112 75 115 64 111 52';
   pen(frontOrbit,edge,5.4);
   pen(frontOrbit,mix(19,48,113,75,'#66e3ff','#c4fff7','#fff3a3'),2.8);
   // 6 distinct glowing month beads spaced along the full orbital path
   const beads=[[28,31,'#fff3a3'],[57,21,'#9ef7ff'],[89,27,'#ffb8d9'],[107,74,'#fff3a3'],[76,87,'#9ef7ff'],[36,75,'#ffd48a']];
   for(const [bx,by,bc] of beads)dot(bx,by,3.6,bc,edge,1.4);
   // Rose-pearl comet arrow cursor gliding smoothly at upper-right
   at(92,54,28,0.88,()=>{
    path('M-12 -18L16 2L3 6L9 18L2 21L-4 9L-13 15Z',dye(-18,21,'#ffffff','#ffc7df','#f073a6'),edge,2.2);
    pen('M-7 -11L8 1',light,1.7);
   });
   gem(18,24,6.5,gold,brass);
   gem(105,94,6,paper,brass);
   break;
  }

  // 26 · Thirty Duets — A musical duet crest: golden eighth-note arch over emerald keycap, coral mouse & piano keys.
  case 26:{
   const edge='#1c2352';
   // Grand sweeping golden double eighth-note (♫) arch linking the duet performers
   path('M39 58V22L92 14V50H84V24L47 30V58Z',mix(38,14,92,56,'#fff8c4','#ffc647','#d4741c'),edge,2.4);
   pen('M46 25L86 19','#fffee0',2);
   // Curved concert piano-key ribbon across the lower middle
   p.save();
   const keys=new Path2D('M16 74Q64 62 112 74L108 93Q64 82 20 93Z');
   path(keys,dye(65,93,'#ffffff','#f0f2ff','#cbd4f0'),edge,2.4);
   p.clip(keys);
   for(let x=26;x<=100;x+=12)pen(`M${x} 64V96`,edge,1.6);
   for(const kx of [31,43,79,91])box(kx,66,6.5,14,1.5,edge);
   p.restore();
   pen('M16 74Q64 62 112 74L108 93Q64 82 20 93Z',edge,2.4);
   // Left duet partner: glossy emerald-jade keycap
   at(38,56,-11,0.88,()=>{
    path('M-22 -14Q-21 -22 -13 -22H13Q21 -22 22 -14L26 14Q28 24 17 24H-17Q-28 24 -26 14Z',dye(-10,24,'#1fa87a','#10574a'),edge,2.5);
    box(-19,-21,38,33,7.5,dye(-21,12,'#b8ffe0','#32c991','#1a8f6e'),edge,2);
    pen('M-15 -16H14','#e8fff5',1.8);
    // Tiny musical note emblem on the keycap
    pen('M3 -11V1M3 -11L10 -9',paper,2.6);
    dot(-1,2,3.8,paper);
   });
   // Right duet partner: glossy coral-tangerine mouse
   at(90,54,13,0.92,()=>{
    box(-18,-25,36,52,18,dye(-25,27,'#ffba94','#f25b49','#b8253b'),edge,2.5);
    pen('M-17 -5Q0 1 17 -5M0 -24V-2',edge,2);
    box(-4,-18,8,13,4,gold,edge,1.7);
    pen('M-12 2Q-12 12 -5 17','#ffe5d9',2.2);
   });
   // Scalloped royal-navy & gold "30" concert emblem anchored at bottom-center
   box(38,83,52,27,13.5,dye(83,110,'#3f59ba','#1e2a6e','#131845'),edge,2.4);
   box(41,86,46,21,10.5,null,gold,1.7);
   letter(3,48.5,89,.62,'#fff7c4',5.5);
   letter(0,66.5,89,.62,'#fff7c4',5.5);
   gem(18,32,6.5,gold,brass);
   gem(110,28,6,paper,brass);
   break;
  }

  // 27 · Four Weeks — An enchanted twilight-glass mason lantern holding 4 glowing golden firefly orbs & a "4" tag.
  case 27:{
   const edge='#1b2559';
   turn(-4,()=>{
    // Arched brass wire carrying handle at the top
    pen('M43 32C42 12 86 12 85 32',edge,5.2);
    pen('M43 32C42 12 86 12 85 32',gold,2.4);
    // Faceted twilight-aqua glass mason jar silhouette
    path('M42 38H86L97 50Q101 55 101 63V95Q101 109 86 110H42Q27 109 27 95V63Q27 55 31 50Z',dye(38,110,'#b8f4ff','#4f9ae8','#2c469e','#1a205c'),edge,2.6);
    // Inner glowing dusk glass depth
    path('M34 55Q34 48 42 46H86Q94 48 94 55V94Q94 103 84 103H44Q34 103 34 94Z',dye(46,103,'#78c8fa','#2f57b8','#1a2366'));
    // Soft warm golden light pool at jar bottom
    oval(64,95,25,8,'#ffcf6652');
    // Four radiant firefly light orbs inside the jar (representing the 4 weeks!)
    const orbs=[[48,66,7.5],[77,60,6.8],[57,86,7.2],[80,82,6.2]];
    for(const [ox,oy,or] of orbs){
     dot(ox,oy,or*1.55,'#ffd86648');
     dot(ox,oy,or,dye(oy-or,oy+or,'#ffffe0','#ffd44d','#f58c36'),'#8c4714',1.3);
     gem(ox,oy,or*0.75,light);
    }
    // Crisp curved white glass reflections on shoulders
    pen('M35 61V88Q35 95 41 97','#ffffffc7',3);
    pen('M92 61V75','#c4f4ff99',2.2);
    // Ridged antique brass screw lid
    box(38,26,52,14,5,mix(38,33,90,33,'#c4681c','#fff7be','#f5b73b','#b85c18','#ffe387'),edge,2.3);
    pen('M42 31H86M42 36H86','#8f4818',1.4);
    // Coral silk ribbon tied around the jar neck
    box(37,39,54,8,4,dye(39,47,'#ff9682','#e63c52'),edge,2);
    // Cute hanging parchment tag on the right side stamped with a crisp "4"
    at(97,62,12,1,()=>{
     pen('M-11 -20L0 -10',gold,2);
     path('M-11 -9L0 -16L11 -9V14Q11 18 7 18H-7Q-11 18 -11 14Z',dye(-16,18,'#fffdf2','#ffe3a3'),edge,2.1);
     dot(0,-9,2.2,edge);
     at(-6,-4,0,0.62,()=>pen('M14 23V2L2 16H18','#c73644',5.2));
    });
   });
   gem(21,34,7.5,gold,brass);
   gem(106,24,6,paper,brass);
   break;
  }
 }
}

function seriesB(id){
 switch(id){
  // 28 · Rhythm Puzzle — Three interlocking enamel puzzle pieces uniting shortcut, click, and scroll.
  case 28:{
   const edge='#2b1b52';
   turn(-5,()=>{
    const p1='M26 20H56Q64 20 64 28V35C72 32 76 37 76 42C76 47 72 52 64 49V58Q64 64 58 64H49C52 56 47 52 42 52C37 52 32 56 35 64H26Q18 64 18 56V28Q18 20 26 20Z';
    const p2='M64 28Q64 20 72 20H102Q110 20 110 28V56Q110 64 102 64H93C96 72 91 76 86 76C81 76 76 72 79 64H70Q64 64 64 58V49C72 52 76 47 76 42C76 37 72 32 64 35Z';
    const p3='M34 70Q34 64 35 64C32 56 37 52 42 52C47 52 52 56 49 64H79C76 72 81 76 86 76C91 76 96 72 93 64H94Q100 64 100 72V98Q100 106 92 106H42Q34 106 34 98Z';
    // Extruded enamel base bevel
    at(0,4.2,0,1,()=>{
     path(p1,'#8a1a43',edge,2.3);
     path(p2,'#a85415',edge,2.3);
     path(p3,'#11558c',edge,2.3);
    });
    // Top-left coral piece (Shortcut clover)
    path(p1,mix(18,20,66,64,'#ff9eb5','#ff5b82','#d4245a'),edge,2.3);
    pen('M23 48V29Q23 25 28 25H53','#ffd3df',2);
    at(41,38,0,1,()=>{
     const cmd='M-6.5 -3A3.5 3.5 0 1 1 -3 -6.5V6.5A3.5 3.5 0 1 1 -6.5 3H6.5A3.5 3.5 0 1 1 3 6.5V-6.5A3.5 3.5 0 1 1 6.5 -3Z';
     pen(cmd,'#78143b',4.8);
     pen(cmd,'#fff8d6',2.3);
    });
    // Top-right amber piece (Pointer click)
    path(p2,mix(64,20,110,64,'#fff099','#ffb838','#e67622'),edge,2.3);
    pen('M71 25H100Q105 25 105 31V47','#fffad1',2);
    at(89,42,0,1,()=>{
     path('M-7 -10L9 -1L1 2L5 10L0 12L-4 4L-9 8Z',paper,edge,1.8);
     pen('M-11 -11L-14 -14M-1 -14V-17M7 -12L10 -15','#fffef0',2);
    });
    // Bottom-center cyan piece (Scroll wheel + beat arc)
    path(p3,mix(34,62,100,106,'#9dfaff','#32c8f2','#1978d6'),edge,2.3);
    pen('M39 95V72Q39 69 42 69','#d6ffff',2);
    box(59,74,14,24,7,dye(74,98,'#fff9cc','#ffc247','#e87924'),edge,1.9);
    pen('M63 81H69M63 86H69M63 91H69','#fffce0',1.6);
    pen('M48 82L52 77L56 82M48 90L52 95L56 90','#e8ffff',2);
    pen('M78 82L82 77L86 82M78 90L82 95L86 90','#e8ffff',2);
    // Floating golden musical beat note
    at(22,86,-12,1,()=>{
     pen('M2 10V-9L13 -12V4',edge,5.2);
     pen('M2 10V-9L13 -12V4',dye(-12,10,'#fff9bf','#ffb732'),2.5);
     oval(-1,10,5.2,3.8,dye(6,14,'#fff8c4','#f29622'),edge,1.7);
     oval(10,5,5.2,3.8,dye(1,9,'#fff8c4','#f29622'),edge,1.7);
    });
   });
   gem(108,86,7.5,gold,brass);gem(18,22,5.5,paper,brass);
   break;
  }

  // 29 · Looking Back — Ornate brass-and-teal hourglass wrapped by a golden comparison arc.
  case 29:{
   const edge='#1d2f4d';
   turn(10,()=>{
    // Side brass support columns
    for(const x of [36,92]){
     box(x-3.5,24,7,80,3,mix(x-4,64,x+4,64,'#c76f22','#fff8bf','#f5b138','#8c4616'),edge,1.8);
     dot(x,64,4.8,dye(59,69,'#fff9c7','#e08a24'),edge,1.5);
    }
    // Glass hourglass bulb silhouette
    const glass='M41 28H87C87 52 71 58 68 64C71 70 87 76 87 100H41C41 76 57 70 60 64C57 58 41 52 41 28Z';
    path(glass,mix(41,28,87,100,'#f2feff','#bfefff','#7ec8ed','#dffcff'),edge,2.3);
    // Clipped dual-period contrasting sands inside the glass
    p.save();
    p.clip(new Path2D(glass));
    // Upper chamber: warm sunset-coral past sand
    path('M40 37Q52 41 64 41Q76 41 88 37V64H40Z',dye(37,64,'#ffd199','#ff7c6e','#d93b55'));
    pen('M46 41Q64 45 82 41','#ffe8c2',1.8);
    // Falling golden sand stream
    pen('M64 60V83','#ffbe5c',2.4);
    dot(64,69,1.4,'#fff9cc');dot(64,76,1.3,'#fff9cc');
    // Lower chamber: cool mint-aqua present sand mound
    path('M40 100V87Q54 74 64 72Q74 74 88 87V100Z',dye(72,100,'#9effed','#36c4c9','#1d6eb8'));
    pen('M47 93Q64 81 81 93','#c7fff8',1.6);
    // Tiny cute golden footprints walking up the sand dune
    for(const [fx,fy] of [[52,92],[58,87],[65,84],[71,89]]){
     oval(fx,fy,2.3,1.5,'#fff7b8');
    }
    p.restore();
    // Re-stroke glass edge + glossy highlights
    pen(glass,edge,2.3);
    pen('M47 34C47 46 53 53 58 58','#ffffffd8',2.6);
    pen('M47 94C47 82 53 75 58 70','#ffffffc8',2.4);
    pen('M81 35C81 44 77 50 73 54','#ffffff80',1.6);
    // Ornate teal & gold top and bottom caps
    for(const [y,flip] of [[15,1],[100,-1]]){
     box(28,y+(flip===1?4:0),72,10,4.5,dye(y,y+14,'#60e3cb','#229494','#135266'),edge,2.2);
     box(24,y+(flip===1?0:7),80,7,3.5,dye(y,y+12,'#fff9c4','#f7b739','#c46a1c'),edge,2);
     pen(flip===1?'M30 18H96':'M30 110H96','#fffde0',1.5);
    }
    dot(64,14,3.8,dye(10,18,'#fff9c4','#e68d22'),edge,1.6);
    dot(64,114,3.8,dye(110,118,'#fff9c4','#e68d22'),edge,1.6);
    // Sweeping golden comparison/rewind arrow wrapping around the hourglass waist
    const arc='M100 50C115 62 103 82 64 83C31 84 18 71 25 56';
    pen(arc,edge,7.6);
    pen(arc,mix(22,56,108,82,'#fff8be','#ffc447','#f08224','#fff3a6'),4.2);
    pen('M94 74C79 81 51 82 32 74','#fffde0',1.3);
    // Double comparison arrowheads (left looking back, right forward)
    path('M25 56L17 61L26 45L33 61Z',dye(45,62,'#fff9c4','#f09624'),edge,1.8);
    path('M100 50L92 52L101 38L108 54Z',dye(38,54,'#fff9c4','#f09624'),edge,1.8);
   });
   gem(21,29,7.5,gold,brass);gem(107,95,6.2,paper,brass);
   break;
  }

  // 30 · Three Views — Crystal glass prism refracting light into three enamel view ribbons.
  case 30:{
   const edge='#212057';
   // Incoming cream-gold light beam from left
   path('M13 62L42 54L39 67L13 73Z',mix(13,64,42,60,'#fff9cf','#ffd45c','#ff9d3b'),edge,2.1);
   pen('M17 65L37 59','#ffffff',1.8);
   // Three refracted rainbow-enamel ribbons fanning right
   const r1='M64 44Q86 24 109 26Q115 27 114 34L110 45Q108 50 102 49Q85 45 71 57Z';
   const r2='M70 57Q91 52 109 56Q115 57 115 64Q115 71 109 72Q91 76 74 71Z';
   const r3='M73 70Q89 83 103 80Q109 79 111 85L114 95Q116 102 109 103Q86 105 64 85Z';
   path(r1,mix(64,45,114,34,'#ff9cb0','#ff4d79','#d41e58'),edge,2.2);
   path(r2,mix(70,64,115,64,'#a8ff8e','#28cf8d','#128c7b'),edge,2.2);
   path(r3,mix(64,84,114,96,'#8cf2ff','#3a96ff','#2c49c9'),edge,2.2);
   pen('M72 44Q89 31 107 31','#ffd4df',1.7);
   pen('M76 61Q94 58 109 60','#d6ffeb',1.7);
   pen('M76 78Q90 88 105 86','#ccf8ff',1.7);
   // Crisp miniature icons on each refracted ribbon tab (Key, Click, Scroll)
   // 1. Keycap square on coral band
   at(101,37,-10,1,()=>{
    box(-6.5,-6.5,13,13,3,paper,edge,1.6);
    pen('M-2.5 2L0 -3L2.5 2M-2 0.5H2',edge,1.5);
   });
   // 2. Pointer arrow on emerald band
   at(103,64,0,1,()=>{
    path('M-5 -7L7 -1L1 1L4 7L0 8L-3 2L-6 5Z',paper,edge,1.6);
   });
   // 3. Scroll capsule on blue band
   at(101,92,10,1,()=>{
    box(-4,-7,8,14,4,paper,edge,1.6);
    pen('M-1.5 -3H1.5M-1.5 0H1.5M-1.5 3H1.5',edge,1.4);
   });
   // Central faceted crystal glass prism
   const prism='M51 22Q56 15 61 22L85 88Q88 96 79 96H33Q24 96 27 88Z';
   path(prism,mix(27,26,83,94,'#ffffff','#daf8ff','#84ceff','#6a7dff'),edge,2.6);
   // Internal prism facets
   path('M56 20L66 64L83 93L56 93Z','#5d89f045');
   path('M56 20L46 64L29 93L56 93Z','#ffffff66');
   path('M56 20L66 64L46 64Z','#e8fcff95');
   pen('M56 21L46 64L29 93M56 21L66 64L83 93M46 64H66','#ffffffcc',1.5);
   pen('M33 88L53 31','#ffffff',2.6);
   // Luminous dispersion heart inside prism
   dot(56,64,7,'#fffbd4');
   gem(56,64,8.5,light,'#4973d9');
   pen(prism,edge,2.5);
   gem(28,32,7.5,gold,brass);gem(79,19,5.5,paper,brass);
   break;
  }

  // 31 · Hello Team — Varsity team pennant flag on a brass pole with cheerful buddy puffs.
  case 31:{
   const edge='#471a3b';
   // Fluttering wavy triangular team pennant
   const flag='M35 28C57 22 83 37 113 43C87 57 59 63 29 76Z';
   path(flag,mix(32,32,110,48,'#ffaa66','#f74659','#b81d4c'),edge,2.5);
   // Soft fabric wave fold shadow
   path('M71 32C84 36 97 41 111 43C95 51 82 55 68 59C73 49 74 40 71 32Z','#8f143b55');
   // Cream header strip near pole
   path('M35 28L47 26L41 72L29 76Z',dye(26,76,'#fffef2','#ffe5a8'),edge,2);
   pen('M50 32C68 31 85 40 104 44','#ffc4aa',1.9);
   // Miniature 3-step golden leaderboard podium emblem on pennant
   at(69,48,-11,1,()=>{
    box(-14,2,8,10,2,dye(2,12,'#fff9c4','#f2a429'),edge,1.5);
    box(-5,-5,10,17,2,dye(-5,12,'#ffffd4','#ffc23b','#d97b1e'),edge,1.6);
    box(6,5,8,7,2,dye(5,12,'#fff9c4','#f2a429'),edge,1.5);
    gem(0,-11,5.5,'#fff9c4',edge);
   });
   // Diagonal brass flagpole & rings
   const pole='M36 20L22 108';
   pen(pole,edge,9.2);
   pen(pole,mix(22,64,38,64,'#c46b1d','#fff7be','#f5b038','#8c4717'),5.2);
   pen('M35 22L22 104','#fffde2',1.3);
   dot(36,18,6.5,dye(12,24,'#fffac4','#f09c26'),edge,2);
   dot(34.5,16,1.6,light);
   // Brass grommet loops binding pennant to pole
   for(const [rx,ry] of [[34,35],[31,52],[29,68]]){
    box(rx-4.5,ry-2.5,9,5,2.5,dye(ry-3,ry+3,'#fff9c7','#e08a22'),edge,1.4);
   }
   // Three adorable pastel enamel buddy puffs huddled at bottom-right
   const buddies=[
    [54,91,14,['#9cffea','#34c9b2','#167d82']],
    [98,90,13.5,['#d6c4ff','#8d6df2','#4c33a8']],
    [76,94,16,['#fff7a8','#ffbe47','#e37820']]
   ];
   for(const [bx,by,br,cols] of buddies){
    oval(bx,by+1,br,br*.86,dye(by-br,by+br,...cols),edge,2.2);
    pen(`M${bx-br*.55} ${by-br*.42}Q${bx-br*.1} ${by-br*.7} ${bx+br*.35} ${by-br*.45}`,'#ffffffb8',1.8);
    dot(bx-4.2,by-1,1.9,edge);dot(bx+4.2,by-1,1.9,edge);
    dot(bx-4.7,by-1.6,.65,light);dot(bx+3.7,by-1.6,.65,light);
    oval(bx-7.5,by+2,2.5,1.4,'#ff8a96');oval(bx+7.5,by+2,2.5,1.4,'#ff8a96');
    pen(`M${bx-2.8} ${by+2.5}Q${bx} ${by+5.5} ${bx+2.8} ${by+2.5}`,edge,1.7);
   }
   gem(17,44,6.8,gold,brass);gem(108,23,6.8,paper,brass);
   break;
  }

  // 32 · Side by Side — Winged relay baton soaring above twin parallel relay tracks.
  case 32:{
   const edge='#2e1d54';
   // Twin parallel speed-track ribbon looping behind and below
   const trackA='M24 84C36 107 92 107 104 84';
   const trackB='M34 78C46 96 82 96 94 78';
   pen(trackA,edge,8.8);
   pen(trackA,mix(24,95,104,95,'#ffba52','#ff665c','#f5b73b'),5);
   pen(trackB,edge,7.6);
   pen(trackB,mix(34,88,94,88,'#7cf7ff','#38a3f5','#7cf7ff'),4);
   // Symmetrical sculpted enamel wings (left & right)
   for(const dir of [1,-1]){
    p.save();
    if(dir===-1){p.translate(128,0);p.scale(-1,1)}
    path('M58 58C45 36 27 26 14 31C14 43 24 50 35 53C21 53 15 59 17 67C23 73 35 72 44 69C31 74 28 82 34 87C44 89 55 81 61 70Z',mix(14,32,60,86,'#ffffff','#cffaff','#68d1eb','#3b89d4'),edge,2.3);
    pen('M21 37Q37 40 50 54M24 62Q38 62 50 64M38 80Q47 78 55 71','#ffffff',2);
    p.restore();
   }
   // Diagonal glossy coral-and-gold relay baton
   at(64,58,-34,1,()=>{
    box(-39,-12,78,24,12,dye(-12,12,'#ffd885','#ff6947','#c9244b'),edge,2.5);
    // Metallic gold relay grip rings
    for(const gx of [-19,11]){
     box(gx,-12,8,24,2,dye(-12,12,'#fff9c7','#f5b138','#c7681a'),edge,1.8);
    }
    // Cylindrical specular shine
    pen('M-31 -6H31','#fff3d1',2.6);
    pen('M-26 6H24','#9c183c',1.7);
    // Bright gold relay star on center barrel
    gem(0,0,7,'#fff9cc',edge);
   });
   // Twin side-by-side milestone stars at the track apex
   dot(64,99,9.5,dye(90,109,'#fff9c2','#f7b031','#cf6a1c'),edge,2);
   gem(64,99,6.5,paper);
   gem(64,17,7.5,gold,brass);gem(107,95,5.5,paper,brass);
   break;
  }

  // 33 · Full Row — Six rainbow-enamel keycaps in a sleek anodized deck with combo streak.
  case 33:{
   const edge='#1b2052';
   turn(-8,()=>{
    // Glowing golden combo arch sweeping above the 6 keys
    const streak='M22 44Q64 10 105 38';
    pen(streak,edge,8);
    pen(streak,mix(22,30,105,30,'#fff8bd','#ffc23b','#ff7c47','#fff7b5'),4.5);
    pen('M30 37Q64 16 96 34','#fffee0',1.4);
    // Sculpted 3D anodized keyboard tray
    box(13,44,102,54,12,dye(44,98,'#6076cc','#354294','#1c225c'),edge,2.6);
    box(16,46,96,46,10,dye(46,92,'#7b94e8','#4455b3','#273078'),edge,1.8);
    // Top metallic strip with 3 glowing status pips
    box(22,50,84,8,4,dye(50,58,'#2b3478','#1b2152'),edge,1.4);
    dot(28,54,2,'#7effd4');dot(35,54,2,'#ffe46b');dot(42,54,2,'#ff7d9b');
    pen('M54 54H98','#8aa7ff',1.8);
    // Key well recess
    box(19,61,90,29,6,'#1a2052');
    // Six jewel-tone sculpted mechanical keycaps
    const keys=[
     ['#ffadc2','#ff5c82','#c92452'],
     ['#ffd199','#ff943d','#d45a1a'],
     ['#fff7ad','#ffd645','#d98f18'],
     ['#b0ffda','#42d999','#149474'],
     ['#a8eaff','#45b2ff','#1c67cc'],
     ['#dec4ff','#9b72ff','#5a38b8']
    ];
    keys.forEach((cols,i)=>{
     const kx=21+i*14.5;
     box(kx,62,13.5,26,3.5,dye(62,88,cols[1],cols[2]),edge,1.7);
     box(kx+1.4,63.2,10.7,18.5,2.6,dye(63,82,cols[0],cols[1]),edge,1.25);
     pen(`M${kx+3.2} 66.2H${kx+10}`,'#ffffffcc',1.5);
    });
    pen('M22 93H106','#8ea8ff',1.8);
    // Golden completion star badge perched on the combo peak
    at(99,31,12,1,()=>{
     dot(0,0,11,dye(-11,11,'#fff9c2','#f7b031','#cf6a1c'),edge,2);
     gem(0,0,7.5,paper);
    });
   });
   gem(20,25,7,gold,brass);gem(105,103,6,paper,brass);
   break;
  }

  // 34 · Catch the Wave — Curling Hokusai-inspired enamel wave with a retro striped surfboard.
  case 34:{
   const edge='#142b5e';
   // Deep cobalt back swell
   path('M18 92C22 52 54 21 86 27C108 32 114 62 110 92C107 104 94 108 64 108C30 108 16 104 18 92Z',mix(22,30,104,104,'#4ad8ff','#1b7cd9','#143382'),edge,2.5);
   // Luminous curling turquoise crest sweeping right-to-left
   path('M109 92C113 60 99 24 68 23C40 22 22 39 20 57C29 45 45 45 50 56C40 53 31 60 32 70C46 66 56 76 58 92Z',mix(22,24,104,92,'#a8ffff','#2cd4f2','#1982d9','#1747a6'),edge,2.3);
   // Dynamic inner water flow curves & subtle scroll chevrons
   pen('M64 31C84 31 99 48 100 76','#c9ffff',2.2);
   pen('M76 42C89 49 95 64 94 82','#7ff2ff',1.8);
   pen('M37 86L42 81L47 86M50 93L55 88L60 93','#8ff6ff',1.9);
   // Sculpted foamy wave claws curling over top-left
   path('M24 53C15 51 14 40 23 36C22 26 35 20 46 25C55 18 71 18 77 27C66 25 56 30 52 38C45 34 36 37 35 45C29 44 26 48 24 53Z',dye(20,53,'#ffffff','#dcfbff','#a6e8ff'),edge,2);
   dot(18,62,4.2,'#ffffff',edge,1.6);dot(27,66,3,'#e6ffff',edge,1.4);
   // Retro pointed surfboard slicing diagonally across the wave
   at(69,68,-28,1,()=>{
    const board='M-36 0C-26 -14 14 -16 37 0C14 16 -26 14 -36 0Z';
    path(board,mix(-32,-12,32,12,'#fff39c','#ff9a42','#f23d5b'),edge,2.4);
    p.save();
    p.clip(new Path2D(board));
    path('M-38 -3.8H38V3.8H-38Z','#fffdf0');
    pen('M-36 0H36','#ff526b',1.6);
    path('M-16 -15H-8V15H-16Z','#29c9c4');
    p.restore();
    pen(board,edge,2.4);
    pen('M-22 -6Q4 -11 26 -4','#ffffffcc',1.9);
   });
   // Frothy lower splash puffs
   path('M18 96Q25 84 38 90Q48 80 62 90Q75 82 88 90Q101 84 110 96Q108 108 64 108Q20 108 18 96Z',dye(84,108,'#ffffff','#d6f9ff','#96e3ff'),edge,2.2);
   gem(22,22,7,gold,brass);gem(108,32,6.5,paper,brass);
   break;
  }

  // 35 · First Pair Game — Crossed coral & teal table-tennis paddles with glowing star ball.
  case 35:{
   const edge='#3a1940';
   function paddle(x,y,ang,cols,glare){
    at(x,y,ang,1,()=>{
     // Tapered honey-wood handle
     path('M-6.5 18H6.5L9.5 48Q9.5 53 0 53Q-9.5 53 -9.5 48Z',mix(-9,35,9,35,'#c77026','#ffdfa0','#f2a444','#a8521b'),edge,2.2);
     pen('M0 22V48','#8f3f14',1.8);
     box(-8,16,16,5.5,2.5,dye(16,22,'#fff8c4','#e89624'),edge,1.6);
     // Plump oval rubber blade
     oval(0,-10,25,28,dye(-38,18,...cols),edge,2.5);
     // Subtle inner rim tape
     oval(0,-10,21.5,24.5,null,'#ffffff55',1.5);
     pen('M-16 -22Q-10 -33 4 -33',glare,2.6);
     dot(-14,-13,2.2,glare);
    });
   }
   // Motion bounce arc behind golden star ball
   pen('M34 36Q64 10 94 36','#ffd97a',2.6);
   // Left coral-crimson paddle (back) & right teal-emerald paddle (front)
   paddle(53,66,-34,['#ff928b','#f03050','#a6143a'],'#ffd8dc');
   paddle(75,66,34,['#8affde','#1bbfa3','#0e707a'],'#d4fff5');
   // Golden laurel-heart clasp at the handle intersection
   at(64,90,0,1,()=>{
    path('M0 9C-11 2 -14 -7 -7 -10C-3 -12 0 -8 0 -6C0 -8 3 -12 7 -10C14 -7 11 2 0 9Z',dye(-11,9,'#fff9c4','#f7b031','#d46e1c'),edge,2);
    dot(-4,-5,1.7,light);
   });
   // Glowing golden ping-pong ball popping above the crossed blades
   dot(64,30,14.5,mix(53,19,75,41,'#ffffdb','#ffd24c','#eb8422'),edge,2.3);
   pen('M55 23Q61 18 69 20','#ffffff',2.1);
   gem(64,30,8,'#ff596c',edge);
   // Twin gems celebrating >=2 shared days
   gem(21,31,7,gold,brass);gem(107,31,7,gold,brass);
   break;
  }

  // 36 · Encore — Fanned notched admission tickets behind a glossy ruby replay arcade button.
  case 36:{
   const edge='#32144d';
   function ticket(x,y,ang,cols){
    at(x,y,ang,1,()=>{
     const t='M-24 -17A6 6 0 0 0 -18 -23H18A6 6 0 0 0 24 -17V17A6 6 0 0 0 18 23H-18A6 6 0 0 0 -24 17Z';
     path(t,dye(-23,23,...cols),edge,2.2);
     box(-18,-17,36,34,3,null,'#fff6d1',1.4);
     gem(0,-4,6.5,paper,edge);
     pen('M-11 9H11','#fff8d6',2);
    });
   }
   // Two fanned vintage golden-coral admission tickets
   ticket(44,44,-22,['#fff7ba','#ffbf47','#e37820']);
   ticket(84,45,20,['#ffb8cc','#ff6289','#cc2458']);
   // Chunky royal-violet arcade button collar
   oval(64,87,40,21,dye(66,108,'#9d64e8','#542794','#2c1359'),edge,2.6);
   oval(64,81,37,18,dye(63,99,'#fff8c4','#f5b138','#c7681a'),edge,2.2);
   oval(64,79,31,15,'#2e1354');
   // Juicy convex ruby-coral arcade dome button
   path('M35 77V64C35 45 93 45 93 64V77C93 90 35 90 35 77Z',mix(36,48,92,86,'#ff9e8a','#f52e56','#a6103a'),edge,2.5);
   oval(64,63,28,15,dye(48,78,'#ffb59e','#ff4567','#cf1d48'),edge,1.8);
   pen('M44 57Q56 50 72 52','#ffe2d6',2.5);
   // Bold cream-gold circular replay / encore arrows embossed on the dome
   at(64,63,0,1,()=>{
    pen('M-12.5 -1.9A13 7.5 0 0 1 10.6 -4.3','#6e0c2b',4.4);
    pen('M12.5 1.9A13 7.5 0 0 1 -10.6 4.3','#6e0c2b',4.4);
    pen('M-12.5 -1.9A13 7.5 0 0 1 10.6 -4.3','#fff8cc',2.4);
    pen('M12.5 1.9A13 7.5 0 0 1 -10.6 4.3','#fff8cc',2.4);
    path('M6.5 -7.8L13.5 -3.6L7.8 -1.2Z','#fff8cc',edge,1.2);
    path('M-6.5 7.8L-13.5 3.6L-7.8 1.2Z','#fff8cc',edge,1.2);
   });
   gem(18,75,7,gold,brass);gem(110,75,6.5,paper,brass);
   break;
  }

  // 37 · First Outfit — Brass coat hanger holding a cute pastel collared capelet with bow.
  case 37:{
   const edge='#242a66';
   turn(-4,()=>{
    // Brass hanger hook & shoulders
    const hook='M58 24C57 14 73 14 72 24C72 30 64 31 64 38';
    pen(hook,edge,7.6);
    pen(hook,dye(14,38,'#fff9c7','#f5b138','#c76c1d'),4);
    pen('M60 19Q65 16 69 20','#fffee0',1.3);
    pen('M29 47L64 35L99 47',edge,7.2);
    pen('M29 47L64 35L99 47',mix(29,42,99,42,'#d47a22','#fff8c4','#f2a42c'),3.8);
    // Plump scalloped pastel-sky companion capelet
    const cape='M38 44Q64 38 90 44L107 92Q96 105 84 98Q74 108 64 99Q54 108 44 98Q32 105 21 92Z';
    path(cape,dye(40,106,'#b3ecff','#59a3fa','#305ec9'),edge,2.5);
    // Creamy scalloped hem trim
    path('M24 85Q35 96 45 90Q55 99 64 91Q73 99 83 90Q93 96 104 85L107 92Q96 105 84 98Q74 108 64 99Q54 108 44 98Q32 105 21 92Z',dye(84,106,'#fffef5','#ffe3b5'),edge,1.8);
    pen('M35 55L28 80','#e0f9ff',2.4);
    // Blush-pink Peter Pan collar
    path('M42 44Q50 61 64 51Q56 42 42 44Z',dye(42,58,'#ffd6e4','#f7779e'),edge,1.9);
    path('M86 44Q78 61 64 51Q72 42 86 44Z',dye(42,58,'#ffd6e4','#f7779e'),edge,1.9);
    // Cute ribbon bow at neckline
    path('M64 52L51 47Q47 54 53 58ZM64 52L77 47Q81 54 75 58Z',dye(47,58,'#ff9cb8','#e03b6f'),edge,1.7);
    path('M62 54L56 67M66 54L72 67',null,'#e03b6f',3.2);
    dot(64,53,4.2,dye(49,57,'#fff9c4','#f29e29'),edge,1.5);
    // Golden heart brooch on left chest + little pocket on right
    at(48,72,-8,1,()=>{
     path('M0 7C-8 1 -10 -6 -5 -8C-2 -9 0 -6 0 -4C0 -6 2 -9 5 -8C10 -6 8 1 0 7Z',dye(-8,7,'#fff9c4','#f7b031','#d9721e'),edge,1.6);
    });
    path('M74 68H88V77Q88 83 81 83Q74 83 74 77Z',dye(68,83,'#fffef2','#ffd8e5'),edge,1.7);
    pen('M77 72H85','#f2638e',1.6);
   });
   gem(22,25,7.5,gold,brass);gem(106,27,6,paper,brass);
   break;
  }

  // 38 · Fresh Look — Ornate vintage vanity hand mirror reflecting split sun & moon moods.
  case 38:{
   const edge='#4a1c52';
   turn(30,()=>{
    // Sculpted vanity handle
    path('M57 76H71L68 106Q68 115 64 116Q60 115 60 106Z',mix(57,96,71,96,'#c9578c','#ffe0eb','#f79ec0','#a33970'),edge,2.3);
    dot(64,113,5.5,dye(108,118,'#fff9c4','#e89624'),edge,1.8);
    // Ornate scalloped rose-gold mirror frame with top crown flourish
    path('M64 13C71 13 73 19 79 20C89 22 97 34 97 49C97 67 82 81 64 81C46 81 31 67 31 49C31 34 39 22 49 20C55 19 57 13 64 13Z',mix(32,20,96,78,'#fff5d6','#ffb8d1','#f075a5','#b83d78'),edge,2.6);
    dot(64,18,3.6,dye(14,22,'#fff9c4','#f09624'),edge,1.4);
    // Oval mirror glass clipped for dual-mood split reflection
    const glass=new Path2D();
    glass.ellipse(64,49,25,27,0,0,2*Math.PI);
    path(glass,dye(22,76,'#fff8c4','#ff9d6b'),edge,2.1);
    p.save();
    p.clip(glass);
    // Right half: twilight lavender-indigo mood
    path('M65 20C55 34 73 56 61 78H94V20Z',dye(22,76,'#b3c8ff','#6554d4','#302685'));
    // Left mood: cheerful radiant sun
    dot(50,43,8.5,dye(35,51,'#fffbe0','#ffbe3b'),'#c9581a',1.4);
    for(let n=0;n<8;n++)at(50,43,45*n,1,()=>pen('M0 -11V-13.5','#fff6b8',1.6));
    // Right mood: glowing golden crescent moon + stars
    path('M77 41A9 9 0 1 0 85 55A8.2 8.2 0 1 1 77 41Z',dye(41,57,'#fff9c4','#ffd252'),edge,1.3);
    gem(79,36,4.2,paper);
    dot(72,62,1.6,'#fff8c7');
    // S-curve golden divider & diagonal specular glass streaks
    pen('M65 21C55 35 73 56 61 77','#fff9d6',2.2);
    pen('M44 33L55 24M43 44L62 28','#ffffff85',2.6);
    p.restore();
    pen(glass,edge,2.2);
    // Cute mint-aqua silk bow tied around the mirror neck
    at(64,84,0,1,()=>{
     path('M0 0L-15 -7Q-19 2 -12 8ZM0 0L15 -7Q19 2 12 8Z',dye(-7,8,'#b5ffea','#2dc4b0'),edge,1.9);
     path('M-2 2L-10 16M2 2L10 16',null,'#23a89a',3.4);
     dot(0,0,4.5,dye(-4,4,'#fff9c4','#f09624'),edge,1.6);
    });
   });
   gem(21,32,7.5,gold,brass);gem(104,92,6.5,paper,brass);
   break;
  }

  // 39 · Eight Friends — 8-lobed pastel buddy-bead flower rosette with trailing twin ribbons.
  case 39:{
   const edge='#452157';
   // Fluttering notched twin silk ribbons below the rosette
   path('M48 76L33 111L45 104L53 113L62 80Z',dye(76,113,'#ff9db8','#e83e6e','#a61b4c'),edge,2.2);
   path('M80 76L95 111L83 104L75 113L66 80Z',dye(76,113,'#8fffe6','#26bfa8','#15757d'),edge,2.2);
   pen('M48 84L41 102','#ffd6e2',1.6);
   pen('M80 84L87 102','#c9fff3',1.6);
   // Connecting golden friendship halo ring
   dot(64,54,31,null,edge,7);
   dot(64,54,31,null,gold,3.8);
   // Eight distinct pastel enamel buddy beads arranged in a blooming ring
   const hues=[
    ['#ffb3c6','#ff5e84'],
    ['#ffd499','#ff9142'],
    ['#fff7ad','#ffd447'],
    ['#b5ffce','#3ed490'],
    ['#a8f8ff','#2dc4de'],
    ['#b5d6ff','#4f8cf7'],
    ['#dfc4ff','#966ef2'],
    ['#ffc4ec','#eb66b5']
   ];
   hues.forEach((cols,i)=>{
    const a=(i*45-90)*Math.PI/180;
    const bx=64+31*Math.cos(a),by=54+31*Math.sin(a);
    dot(bx,by,12.2,dye(by-12,by+12,cols[0],cols[1]),edge,2.1);
    dot(bx-3.8,by-4.5,2.4,'#ffffffc8');
    // Tiny cute happy buddy face
    dot(bx-3.2,by-.5,1.4,edge);dot(bx+3.2,by-.5,1.4,edge);
    pen(`M${bx-2.4} ${by+2.8}Q${bx} ${by+5} ${bx+2.4} ${by+2.8}`,edge,1.45);
   });
   // Central scalloped cream-and-gold medallion
   dot(64,54,19.5,dye(34,74,'#fff9c4','#f5b138','#cf6c1d'),edge,2.2);
   dot(64,54,15,dye(39,69,'#fffff5','#ffe8bd'),edge,1.6);
   // Radiant 8-point friendship starburst inside medallion
   for(let n=0;n<4;n++)at(64,54,45*n,1,()=>pen('M0 -9.5V9.5','#f04b75',2.3));
   gem(64,54,9,'#fff9c4',edge);
   gem(17,22,6.8,gold,brass);gem(111,22,6.8,paper,brass);
   break;
  }

  // 40 · Fully Dressed — Jaunty stacked explorer hat, round tinted spectacles, and striped scarf.
  case 40:{
   const edge='#381e42';
   // Cozy knitted emerald-and-cream striped scarf at the bottom
   path('M48 84L33 108L48 112L58 88Z',dye(84,112,'#6ef2cc','#1aa38b','#126166'),edge,2.2);
   path('M80 84L95 108L80 112L70 88Z',dye(84,112,'#6ef2cc','#1aa38b','#126166'),edge,2.2);
   pen('M40 99L50 103M78 103L88 99','#fff7c2',2.4);
   pen('M36 109L34 114M42 110L41 115M47 111L47 116','#ffe49e',1.8);
   pen('M81 111L81 116M86 110L87 115M92 109L94 114','#ffe49e',1.8);
   path('M35 80Q64 72 93 80Q98 92 86 95Q64 101 42 95Q30 92 35 80Z',dye(75,99,'#82fad7','#1db59a','#136b6e'),edge,2.3);
   box(54,80,20,16,7,dye(80,96,'#a3ffe4','#22bfa3','#147575'),edge,2.1);
   pen('M41 85Q48 83 53 86M75 86Q80 83 87 85','#fff7c4',2.2);
   // Chic round gold-rimmed tinted spectacles in the middle
   pen('M23 63H29M99 63H105',edge,4.5);
   pen('M57 62Q64 56 71 62',edge,5.2);
   pen('M57 62Q64 56 71 62',gold,2.6);
   for(const [lx,cols] of [[44,['#ffc2d4','#ff7aa2','#85c7ff']],[84,['#ffc2d4','#ff7aa2','#85c7ff']]]){
    dot(lx,64,15,dye(49,79,'#fff9c2','#f5b138','#c4681c'),edge,2.2);
    dot(lx,64,11.8,mix(lx-10,54,lx+10,74,...cols),edge,1.6);
    pen(`M${lx-7} 59L${lx-1} 53M${lx-5} 67L${lx+6} 56`,'#ffffffc8',2.2);
   }
   // Jaunty tilted warm-terracotta explorer hat perched on top
   at(64,34,-7,1,()=>{
    // Sweeping hat brim
    oval(0,11,44,11.5,dye(0,22,'#ffd894','#eb7f3d','#b04128'),edge,2.5);
    pen('M-34 11Q0 18 34 11','#ffe9b8',1.7);
    // Sculpted domed crown
    path('M-26 9C-25 -15 -14 -21 0 -17C14 -21 25 -15 26 9Q0 16 -26 9Z',dye(-20,14,'#ffe0a3','#f28b44','#bf4a2a'),edge,2.5);
    pen('M-18 -8Q-10 -15 2 -12','#fff2cc',2.1);
    // Emerald satin hatband & golden buckle
    path('M-25 2Q0 9 25 2L26 9Q0 16 -26 9Z',dye(2,14,'#78f5d2','#1ba890','#116366'),edge,1.9);
    box(8,2,10,8,2.2,dye(2,10,'#fff9c4','#f29e29'),edge,1.5);
    // Little festive feather tucked into band
    path('M17 4C23 -8 32 -14 38 -12C35 -3 29 3 19 6Z',dye(-13,6,'#fff4a8','#ff6680'),edge,1.6);
    pen('M19 4L33 -9','#fffde0',1.3);
   });
   gem(18,45,6.8,gold,brass);gem(110,41,6.5,paper,brass);
   break;
  }

  // 41 · Metalwork — Faceted diamond atop copper, silver & gold ingots with a jeweler's hammer.
  case 41:{
   const edge='#232654';
   // Stacked trio of precious metallic ingots (copper, silver, gold)
   function ingot(x,y,ang,topCols,sideCols){
    at(x,y,ang,1,()=>{
     path('M-24 10L-17 -9H17L24 10Z',mix(-22,0,22,0,...sideCols),edge,2.2);
     path('M-17 -9H17L13 -1H-13Z',mix(-15,-5,15,-5,...topCols),edge,1.6);
     pen('M-12 -5H10','#ffffffcc',1.7);
    });
   }
   ingot(39,93,-4,['#ffdfcc','#ff9d75'],['#b54926','#ffaf87','#e06a41','#94371d']);
   ingot(89,93,4,['#ffffff','#d6e6f7'],['#7c94b8','#f7fbff','#b4c7e0','#63799c']);
   ingot(64,79,0,['#ffffd4','#ffd452'],['#c96c1c','#fff7ba','#f7b031','#b55d16']);
   // Magnificent multi-faceted diamond crystal crowning the ingots
   const dia='M42 20H86L101 38L64 74L27 38Z';
   path(dia,mix(27,20,101,74,'#ffffff','#c4f7ff','#6ec2ff','#9b7dff'),edge,2.6);
   // Facet geometry
   path('M42 20L52 38H27Z','#e8fcff');
   path('M42 20H86L76 38H52Z','#ffffffd4');
   path('M86 20L101 38H76Z','#9cdfff');
   path('M27 38H52L64 74Z','#7ec8ffaa');
   path('M52 38H76L64 74Z','#d6f7ffbb');
   path('M76 38H101L64 74Z','#6c64d988');
   pen('M28 38H100M42 20L52 38L64 73M86 20L76 38L64 73',edge,1.6);
   pen('M46 25H81M36 39L57 62','#ffffff',2);
   pen(dia,edge,2.5);
   // Miniature jeweler's chasing hammer resting across lower-right
   at(86,88,-38,1,()=>{
    box(-4,-4,8,30,3.5,dye(-4,26,'#d48342','#8a401e'),edge,1.9);
    box(-14,-13,28,11,3.5,mix(-14,-8,14,-8,'#c46b1d','#fff9c4','#f2a429','#9e5116'),edge,2);
    pen('M-10 -9H9','#fffee0',1.6);
   });
   gem(21,31,7.8,gold,brass);gem(107,28,7.2,paper,brass);gem(64,13,4.8,paper,edge);
   break;
  }

  // 42 · Calling Card — Tilted scalloped VIP calling card with cameo, gold clip & wax seal.
  case 42:{
   const edge='#2b275c';
   // Coral-gold back peek card for tactile depth
   at(65,67,4,1,()=>{
    box(-46,-31,92,62,10,dye(-31,31,'#ffd27a','#ff766b','#d9365f'),edge,2.3);
   });
   // Main tilted ivory-pearl calling card
   turn(-7,()=>{
    box(17,32,94,64,10,dye(32,96,'#fffef7','#fff5df','#f0dab5'),edge,2.5);
    // Royal-teal left portrait band
    path('M27 32H52V96H27Q17 96 17 86V42Q17 32 27 32Z',dye(32,96,'#7af0f2','#3399de','#234da8'),edge,2.1);
    box(21,36,86,56,7,null,'#e8b354',1.4);
    // Gold-rimmed oval portrait cameo of a cute companion
    oval(35,64,13.5,16.5,dye(48,80,'#fff9c2','#f09e29'),edge,1.8);
    oval(35,64,10.5,13.5,dye(51,77,'#fffef5','#d8f6ff'),edge,1.4);
    // Cute stylized companion silhouette inside cameo (little ears + happy face + tiny crown)
    dot(28.5,58,3.2,'#ff94a8',edge,1.3);dot(41.5,58,3.2,'#ff94a8',edge,1.3);
    dot(35,65,7.5,dye(58,72,'#ffd1dc','#ff85a2'),edge,1.5);
    dot(32.5,64,1.2,edge);dot(37.5,64,1.2,edge);
    pen('M33.2 67Q35 69 36.8 67',edge,1.3);
    path('M31 56L32.5 52L35 54.5L37.5 52L39 56Z',dye(52,56,'#fff9c4','#f29e29'),edge,1.1);
    // Crisp abstract card layout bars (no text/fonts!)
    box(59,44,41,8,4,dye(44,52,'#62e0e6','#2f85d6'),edge,1.6);
    pen('M61 60H96M61 68H86','#b89574',3.2);
    // Three colorful enamel collection tag dots
    dot(64,79,4,'#ff6e8a',edge,1.4);
    dot(75,79,4,'#ffd147',edge,1.4);
    dot(86,79,4,'#49d9a4',edge,1.4);
    // Gleaming metallic gold paperclip hooked over top-right edge
    const clip='M87 38V23A5 5 0 0 1 97 23V42A3.2 3.2 0 0 1 90.6 42V27';
    pen(clip,edge,5.8);
    pen(clip,dye(18,46,'#fff9c4','#f5b138','#c7681a'),2.8);
    // Glossy crimson wax seal at bottom-right corner
    path('M90 95L85 107L92 103L97 108L98 94Z',dye(94,108,'#ff7a8a','#c91e47'),edge,1.6);
    path('M98 76Q103 75 106 80Q111 83 109 88Q111 94 106 96Q103 101 98 99Q92 101 89 96Q84 94 86 88Q84 83 89 80Q92 75 98 76Z',dye(76,100,'#ff858f','#e0244d','#991035'),edge,2);
    gem(98,88,5.8,'#fff8c4',edge);
   });
   gem(18,22,7,gold,brass);gem(111,56,6,paper,brass);
   break;
  }

  // 43 · Four Seasons — Whimsical four-season bonsai tree uniting spring, summer, autumn, winter.
  case 43:{
   const edge='#321f4a';
   // Floating mossy-earth island base
   path('M35 101Q64 92 93 101Q87 113 64 114Q41 113 35 101Z',dye(94,114,'#c97e42','#7d3f22'),edge,2.3);
   path('M33 100Q48 92 64 96Q80 92 95 100Q80 105 64 103Q48 105 33 100Z',dye(93,105,'#a6ff7d','#2db86c'),edge,2);
   // Graceful twisting chestnut-gold tree trunk
   path('M57 98Q59 83 54 68H74Q69 83 71 98Q64 101 57 98Z',mix(54,84,74,84,'#6e341c','#d98945','#f5b867','#783b20'),edge,2.3);
   pen('M62 74Q61 85 63 94','#ffdf9e',1.8);
   // Four lush billowing seasonal canopy clouds centered around (64, 50)
   // Top-left: Spring (Sakura pink)
   path('M64 50H25Q15 44 21 32Q23 19 37 20Q48 11 64 18Z',dye(14,50,'#ffe8f4','#ff94c2','#e35291'),edge,2.3);
   // Top-right: Summer (Emerald-lime)
   path('M64 50V18Q77 11 88 19Q103 18 106 32Q113 44 103 50Z',dye(14,50,'#cbff82','#37cc77','#178a65'),edge,2.3);
   // Bottom-right: Autumn (Maple amber-red)
   path('M64 50H104Q112 60 103 71Q98 83 84 80Q74 87 64 78Z',dye(50,86,'#ffdc6b','#f57631','#c7322c'),edge,2.3);
   // Bottom-left: Winter (Glacier crystal-blue)
   path('M64 50V78Q54 87 44 80Q30 83 25 71Q16 60 24 50Z',dye(50,86,'#ebfdff','#78d0ff','#3573d9'),edge,2.3);
   // Seasonal micro-motifs in each quadrant
   // Spring cherry blossom
   at(42,34,0,1,()=>{
    for(let n=0;n<5;n++)at(0,0,72*n,1,()=>oval(0,-6,3.4,4.8,'#fff9fc','#c73e7b',1.1));
    dot(0,0,3,'#ffd94a',brass,1.1);
   });
   // Summer golden sun
   dot(85,34,7.2,dye(27,41,'#fffbd4','#ffbf36'),'#b85814',1.5);
   for(let n=0;n<6;n++)at(85,34,60*n,1,()=>pen('M0 -9.5V-12','#fff8c4',1.7));
   // Autumn maple leaf
   at(84,65,12,1,()=>{
    path('M0 -9L3 -3L9 -4L5 1L8 6L2 5L0 9L-2 5L-8 6L-5 1L-9 -4L-3 -3Z',dye(-9,9,'#fff5a8','#ff5533'),edge,1.2);
   });
   // Winter 6-spoke snowflake
   at(43,65,0,1,()=>{
    for(let n=0;n<6;n++)at(0,0,60*n,1,()=>pen('M0 0V-9.5M-2.5 -6.5L0 -4.2L2.5 -6.5',light,1.7));
   });
   // Swirling golden seasonal divider cross & central seed gem
   pen('M26 50Q45 45 64 50Q83 55 102 50M64 20Q69 35 64 50Q59 65 64 78',gold,2.8);
   dot(64,50,6.5,dye(44,56,'#fff9c4','#f09824'),edge,1.7);
   dot(62.5,48.5,1.6,light);
   gem(17,22,6.8,gold,brass);gem(111,24,6.5,paper,brass);
   break;
  }

  // 44 · Bookends — Upright sunrise & twilight storybooks joined by a luminous golden arch.
  case 44:{
   const edge='#281d52';
   // Luminous golden arch bridging first book to last book
   const arch='M35 37C41 12 87 12 93 37';
   pen(arch,edge,10.5);
   pen(arch,mix(34,20,94,20,'#ffc652','#fff9c4','#ffd257','#ff9947'),6.2);
   pen('M40 31C48 16 80 16 88 31','#fffee0',1.6);
   gem(64,19,7.5,paper,edge);
   // Slim brass bookshelf base bar
   box(16,100,96,10,5,dye(100,110,'#fff9c4','#f2a429','#b85c19'),edge,2.2);
   pen('M22 103H106','#fffde0',1.5);
   // Left book (Day 1 — Sunrise Coral)
   at(38,68,-9,1,()=>{
    // Cream page block
    path('M-15 -31Q0 -36 16 -31V29Q0 34 -15 29Z',dye(-33,31,'#fffef5','#f0dab5'),edge,2);
    // Coral hardcover
    box(-18,-29,34,62,6,dye(-29,33,'#ffba75','#f25757','#b32446'),edge,2.4);
    // Spine highlight & brass ribs
    path('M-18 -23Q-18 -29 -12 -29H-9V33H-12Q-18 33 -18 27Z','#ffcf9666');
    pen('M-17 -19H-9M-17 20H-9','#ffe285',2.5);
    // Rising golden sun emblem
    path('M-6 4A9 9 0 0 1 12 4Z',dye(-5,4,'#fff9c4','#ffbc36'),edge,1.6);
    pen('M-8 4H14','#ffe285',2);
    for(let n=-2;n<=2;n++)at(3,4,n*32,1,()=>pen('M0 -13V-16','#fff8c4',1.7));
    // Bookmark ribbon tail
    path('M-2 32V42L2 38L6 42V32Z',dye(32,42,'#fff9c4','#f29e29'),edge,1.5);
   });
   // Right book (Last Day — Twilight Sapphire)
   at(90,68,9,1,()=>{
    // Cream page block
    path('M-16 -31Q0 -36 15 -31V29Q0 34 -16 29Z',dye(-33,31,'#fffef5','#f0dab5'),edge,2);
    // Sapphire hardcover
    box(-16,-29,34,62,6,dye(-29,33,'#8ca0ff','#4346ba','#1e206e'),edge,2.4);
    path('M9 -29H12Q18 -29 18 -23V27Q18 33 12 33H9Z','#b5c4ff44');
    pen('M9 -19H17M9 20H17','#ffe285',2.5);
    // Glowing crescent moon + star emblem
    path('M-1 -9A10.5 10.5 0 1 0 7 7A9.2 9.2 0 1 1 -1 -9Z',dye(-9,9,'#fff9c4','#ffd04d'),edge,1.6);
    gem(3,-2,4.5,'#fff9c4');
    // Bookmark ribbon tail
    path('M-6 32V42L-2 38L2 42V32Z',dye(32,42,'#ff94ad','#d92b58'),edge,1.5);
   });
   // Warm connecting heart-star nestled between the bookends
   gem(64,62,8.5,gold,brass);
   gem(17,27,6.2,paper,brass);gem(111,27,6.2,paper,brass);
   break;
  }

  // 45 · Connoisseur — Brass-and-emerald magnifying glass over a velvet cushion with 5 star gems.
  case 45:{
   const edge='#36163d';
   // Plush royal-burgundy velvet display cushion
   turn(-5,()=>{
    // Four gold corner tassels
    for(const [tx,ty] of [[21,34],[95,34],[21,98],[95,98]]){
     dot(tx,ty,5.2,dye(ty-5,ty+5,'#fff9c4','#e68d22'),edge,1.7);
    }
    const pillow='M24 37Q58 29 92 37Q100 66 92 95Q58 103 24 95Q16 66 24 37Z';
    path(pillow,mix(22,36,94,96,'#e84870','#a81c4a','#5c0d2e'),edge,2.5);
    // Gold braided trim inset
    path('M28 41Q58 34 88 41Q95 66 88 91Q58 98 28 91Q21 66 28 41Z',null,gold,2.2);
    // Glowing collector's star medallion resting on the velvet cushion
    dot(57,63,19,dye(44,82,'#fff9c4','#f5b138','#c7681a'),edge,2.2);
    dot(57,63,14.5,dye(49,77,'#7ae8ff','#2b78e4','#1b3b96'),edge,1.6);
    path('M57 50L60.6 58.2L69.5 59L62.7 64.9L64.8 73.6L57 69L49.2 73.6L51.3 64.9L44.5 59L53.4 58.2Z',dye(50,74,'#ffffd4','#ffc23b'),edge,1.5);
   });
   // Ornate emerald-and-brass jeweler's magnifying glass held over the badge
   at(58,60,44,1,()=>{
    // Turned emerald handle & gold collar
    box(25,-5.5,10,11,3,dye(-6,6,'#fff9c4','#e89424'),edge,1.9);
    path('M34 -5.5L63 -7.5Q71 -7.5 71 0Q71 7.5 63 7.5L34 5.5Z',dye(-8,8,'#6cf2cc','#1ca68e','#0e575c'),edge,2.3);
    pen('M39 -2.5H62','#b8ffeb',1.9);
    dot(69,0,5.2,dye(-5,5,'#fff9c4','#e68d22'),edge,1.8);
   });
   // Translucent crystal lens glaze + bright specular reflection sweep
   dot(58,60,23.5,mix(39,41,77,79,'#ffffff95','#a6f4ff52','#529cff40'));
   pen('M42 52Q48 41 62 41','#ffffffe0',3.4);
   pen('M45 69Q54 78 68 75','#d9fcffaa',2.2);
   // Gleaming outer gold bezel ring
   dot(58,60,25.5,null,edge,7.6);
   dot(58,60,25.5,null,gold,4);
   // Five sparkling gems representing 5 inspected earned badges
   gem(23,23,7.2,gold,brass);
   gem(94,25,6.8,paper,brass);
   gem(17,74,6,paper,brass);
   gem(107,60,6.5,gold,brass);
   gem(58,108,6.2,gold,brass);
   break;
  }

  // 46 · Long Lens — Alpine mountain peaks, mountaineer's knit beanie & extended telephoto camera.
  case 46:{
   const edge='#1a264d';
   // Snow-capped alpine mountain range forming the heroic lower silhouette
   path('M15 99L45 48L67 80L83 56L113 99Q108 109 64 109Q20 109 15 99Z',dye(48,109,'#8fe8ff','#2d82cf','#1a3d85'),edge,2.5);
   // Crisp glacier snowcaps
   path('M45 48L57 65L49 62L45 68L39 62L33 67Z',dye(48,68,'#ffffff','#d4f7ff'),edge,1.7);
   path('M83 56L94 72L87 69L83 74L78 69L73 72Z',dye(56,74,'#ffffff','#d4f7ff'),edge,1.7);
   // Miniature dark pine trees along the ridge base
   for(const [px,py,ps] of [[25,97,1],[34,100,.85],[100,98,.9]]){
    path(`M${px} ${py-12*ps}L${px+6*ps} ${py}H${px-6*ps}Z`,'#166b63',edge,1.4);
   }
   // Cute little mountaineer's striped knit beanie & fluffy pom-pom perched upper-left
   at(37,43,-18,1,()=>{
    dot(0,-20,6.5,dye(-26,-14,'#ffffff','#ffe8c9'),edge,1.9);
    path('M-16 0C-16 -17 16 -17 16 0Z',dye(-16,0,'#ffad75','#eb4d3d','#b02134'),edge,2.1);
    pen('M-12 -6H12','#fff6c4',2.6);
    box(-18,-2,36,8.5,4,dye(-2,7,'#fff9e0','#ffd494'),edge,2);
    pen('M-10 -1V5M-3 -1V5M4 -1V5M11 -1V5','#d97d3e',1.4);
   });
   // Hero forest-green retro camera with extended multi-ring telephoto zoom lens
   at(65,69,-10,1,()=>{
    // Camera shutter button & top viewfinder hump
    box(-26,-23,11,7,2.5,dye(-23,-16,'#ff8a75','#e62e45'),edge,1.8);
    path('M-14 -18L-9 -25H8L13 -18Z',dye(-25,-18,'#fff8e0','#cbd7ed'),edge,1.9);
    // Main camera body
    box(-34,-18,52,38,8,dye(-18,20,'#74e3a8','#218f75','#135254'),edge,2.4);
    box(-32,-16,48,11,5,dye(-16,-5,'#f7fcff','#b8cde8'),edge,1.6);
    box(-27,-14,11,6,2,edge);
    dot(-24,-11,1.6,'#8cf7ff');
    pen('M-28 11H12','#4ad6b0',1.8);
    // Telescoping multi-ring telephoto zoom lens barrel extending proudly right
    box(4,-14,14,32,4,dye(-14,18,'#758bd4','#2f3f85','#182252'),edge,2.2);
    box(16,-16,17,36,4.5,dye(-16,20,'#5d73bd','#243273','#131b47'),edge,2.3);
    // Gold zoom/focus accent rings & grip ticks
    box(13,-14,4.5,32,1.5,dye(-14,18,'#fff9c4','#f2a429','#b85c19'),edge,1.5);
    box(30,-16,4.5,36,1.5,dye(-16,20,'#fff9c4','#f2a429','#b85c19'),edge,1.5);
    pen('M20 -11H27M20 -5H27M20 1H27M20 7H27M20 13H27','#8aa4f0',1.6);
    // Extended front lens hood & multi-coated sapphire glass element
    oval(36,2,10.5,19,dye(-17,21,'#fff9c4','#f2a429','#b85c19'),edge,2.2);
    oval(37.5,2,7.6,15,mix(31,-11,44,15,'#8efaff','#3882f2','#211f78','#9a6bff'),edge,1.9);
    oval(35,-4,2.4,4.8,'#ffffffe0');
    dot(40,6,1.6,'#9cfaff');
   });
   // Sparkling golden lens-flare gem off the telephoto glass
   gem(111,43,8,gold,brass);gem(66,18,6,paper,brass);
   break;
  }

  // 47 · Moonlit Nap — Sleeping starry-sky Cloud Whale curled around a glowing crescent moon.
  case 47:{
   const edge='#18174d';
   // Luminous honey-gold crescent moon cradling the sleeping whale
   const moon='M60 16A46 46 0 1 0 102 88A42 42 0 1 1 60 16Z';
   path(moon,mix(20,22,94,104,'#ffffd4','#ffd452','#f5a229','#d46e1c'),edge,2.5);
   pen('M46 25C22 40 21 82 54 99','#fffee0',2.4);
   // Subtle soft moon craters
   oval(31,72,4.5,3.2,'#e0842455');
   dot(42,91,3,'#e0842455');
   dot(27,54,2.4,'#e0842444');
   // Dreamy little cloud puff floating above the whale's blowhole
   path('M56 26Q53 19 60 18Q64 13 70 18Q76 18 74 25Q73 29 65 29Q57 29 56 26Z',dye(15,29,'#ffffff','#dbeeff'),edge,1.8);
   // Plump sleeping Cloud Whale body in starry-sky midnight-nebula enamel
   const whale='M35 61C34 38 66 31 85 45C94 52 96 63 102 59C105 51 112 46 115 51C117 57 110 64 105 66C111 69 116 74 112 79C107 82 100 76 96 71C86 85 52 88 39 76Q35 71 35 61Z';
   path(whale,mix(38,38,108,82,'#7a68f0','#372fa6','#171a5c'),edge,2.5);
   // Starry-sky nebula sheen & constellation details clipped inside whale
   p.save();
   p.clip(new Path2D(whale));
   oval(64,44,24,12,'#ff8ce038');
   oval(84,59,18,11,'#6ef2ff32');
   // Delicate golden constellation thread + twinkling star freckles
   pen('M52 47L65 43L76 51L88 47','#ffe89e88',1.1);
   for(const [sx,sy,sr] of [[52,47,1.7],[65,43,2.1],[76,51,1.6],[88,47,1.8],[71,59,1.3],[58,54,1.2]]){
    dot(sx,sy,sr,'#fff9cc');
   }
   gem(65,43,4.8,'#fff9cc');
   // Fluffy scalloped moonlight-cream cloud belly hugging the whale's underside
   path('M34 69Q43 66 49 71Q57 65 65 71Q73 66 80 71Q89 67 95 75L92 88H35Z',dye(66,86,'#fffef7','#d6ecff','#a6c4f7'),edge,1.8);
   p.restore();
   pen(whale,edge,2.4);
   pen('M44 48Q58 38 77 44','#b3b5ff',2);
   // Cute tucked flipper resting gently over the golden moon rim
   path('M57 73C52 80 57 88 67 84C72 82 72 76 66 73Z',dye(73,86,'#7e75f2','#333099'),edge,2);
   // Peaceful sleeping face (happy closed eye arc, rosy blush, gentle smile)
   pen('M45 58Q50 63 55 58','#fff8d6',2.4);
   oval(43,63,3.8,2.2,'#ff94bd');
   pen('M48 66Q52 68.5 55 66','#fff8d6',1.6);
   // Drifting night stars & sparkle gems
   gem(21,23,7.5,gold,brass);gem(108,27,7,paper,brass);
   dot(94,34,1.8,'#fff9c4');dot(84,23,1.5,'#fff9c4');
   break;
  }
 }
}

 const designs=[hello,week,month,hundred,alphabet,pair,scroll,months];
 if (id >= 0 && id < 8) designs[id]();
 else if (id >= 8 && id <= 27) seriesA(id);
 else if (id >= 28 && id <= 47) seriesB(id);
 else mystery();

 // Form a continuous metal edge around each custom outline, including the small cutouts.
 const rim=surface(),out=surface();
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   rim.drawImage(p.canvas,2.4*Math.cos(a),2.4*Math.sin(a),128,128);
 }
 const layer=(offset,paint)=>{
   rim.globalCompositeOperation='source-in';rim.fillStyle=paint;rim.fillRect(0,0,128,128);
   out.drawImage(rim.canvas,0,offset,128,128);
 };
 layer(2.9,'#784722');
 layer(2.1,mix(10,26,115,60,'#b2661d','#ffe48b','#c47724','#975325','#ffce62','#c77820','#864619'));
 layer(.8,'#995421');
 layer(-.8,'#d7953a');
 layer(0,mix(14,16,96,114,'#d49b36','#fff9c0','#fbb746','#fff5be','#e68f25','#ffd674','#ffffd7','#d08629'));
 out.drawImage(p.canvas,0,0,128,128);
 pinCache.set(id,out.canvas);
 return out.canvas;
}
function drawPin(ctx,x,y,size,id){
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 // Small pins get successively filtered reductions, keeping outlines smooth even at 30 px.
 let art=makePin(id);
 const pixels=Math.max(1,size*ctx.getTransform().a);
 while(art.width>2*pixels){
   const target=art.width/2,key=id+'@'+target;
   if(!pinCache.has(key)){
     const half=document.createElement('canvas');half.width=half.height=target;
     half.getContext('2d').drawImage(art,0,0,target,target);pinCache.set(key,half);
   }
   art=pinCache.get(key);
 }
 ctx.drawImage(art,x,y,size,size);ctx.restore();
}
// One character per key. Display legends never identify an input method or a shortcut.
const companions=[
 {"id":"A","key":"A","legend":"A","zh":"登山小勇士","en":"Summit","line":["两条腿撑起 A 的斜边，腰间的指南针扣住横杠。","Two climbing boots and a compass belt shape the A."],"hello":["下一站，山顶！","To the summit!"],"look":["wool","none","knit",1],"colors":["#ffcd81","#ff7141","#e33c33","#8d3041"],"group":"letters"},
 {"id":"B","key":"B","legend":"B","zh":"胖胖蜂","en":"Bumble","line":["嗡嗡扇动一大一小两片翅膀，刚好拼成 B。","Two buzzing wings form the loops of a B."],"hello":["分你一勺蜂蜜！","A spoonful of honey!"],"look":["cap","sun","none",0],"colors":["#fff6aa","#ffce38","#f68a19","#a65126"],"group":"letters"},
 {"id":"C","key":"C","legend":"C","zh":"月牙猫","en":"Crescent","line":["尾巴一卷，整只猫就弯成了 C。","A striped tail curls into a C for a nap."],"hello":["喵，星星给你。","A star for you!"],"look":["beret","round","knit",0],"colors":["#fff1ab","#ffb348","#f27a2a","#a5462c"],"group":"letters"},
 {"id":"D","zh":"帆船船长","en":"Dory","line":["直立的桅杆和鼓起的风帆围出 D，船头迎风起伏。","A mast and a billowing sail trace a D."],"hello":["顺风，出发！","Full sail!"],"colors":["#afffff","#42dded","#188dd0","#243286"],"look":["cowboy","none","sailor",0],"key":"D","legend":"D","group":"letters"},
 {"id":"E","zh":"羽毛信使","en":"Quill","line":["三层飞羽从背脊伸出，扇动时像一个 E。","Three flights of feathers fan out like an E."],"hello":["接住这封信。","Mail for you!"],"colors":["#ffe8a4","#ff9674","#e35561","#8c344b"],"look":["cap","round","none",1],"key":"E","legend":"E","group":"letters"},
 {"id":"F","zh":"风向狐","en":"Flick","line":["两条长尾化成 F 的横笔，替你探风。","Two banner tails flutter from the stem of F."],"hello":["风往右边吹。","Wind from the west!"],"colors":["#fff0a2","#ffa134","#ef6721","#8b3729"],"look":["bucket","none","bell",2],"key":"F","legend":"F","group":"letters"},
 {"id":"G","zh":"卷尾龙","en":"Gizmo","line":["尾巴沿着 G 向内打卷，尖端还会变色。","A chameleon curls its tail into the bar of G."],"hello":["藏好啦！","Can you spot me?"],"colors":["#f3ffaf","#abea4b","#27b979","#116255"],"look":["none","half","wreath",4],"key":"G","legend":"G","group":"letters"},
 {"id":"H","zh":"树屋鸮","en":"Hoot","line":["两棵树夹着一座横桥，横桥上的小鸮是 H 的守夜员。","A small owl guards the crossbeam of H."],"hello":["天亮再换班。","My watch ends at dawn."],"colors":["#c9ffee","#42e3ae","#219887","#105659"],"look":["wool","monocle","none",3],"key":"H","legend":"H","group":"letters"},
 {"id":"I","zh":"线轴宝宝","en":"Indie","line":["一圈毛线绕在 I 的两块挡板之间。","A spool of soft yarn turns between the bars of I."],"hello":["留个线头给你。","Catch the thread!"],"colors":["#fff7df","#ffaace","#e566a2","#9e3869"],"look":["bow","none","longtie",1],"key":"I","legend":"I","group":"letters"},
 {"id":"J","zh":"糖杖鹿","en":"Jolly","line":["长长的糖杖在脚下弯成 J，挂得住一颗星。","A candy cane bends into the hook of J."],"hello":["甜不甜呀？","Candy for you!"],"colors":["#ffe3eb","#ff8492","#dc4560","#7c284d"],"look":["wool","none","bell",2],"key":"J","legend":"J","group":"letters"},
 {"id":"K","zh":"功夫螳螂","en":"Kicks","line":["一只前肢上挑，一条长腿斜踢，摆好 K 的架势。","One raised arm and one kick form a K."],"hello":["嘿，接招！","High kick!"],"colors":["#f3ffaf","#abea4b","#27b979","#116255"],"look":["none","goggles","phones",0],"key":"K","legend":"K","group":"letters"},
 {"id":"L","zh":"轮滑靴","en":"Lace","line":["靴筒弯到鞋尖，两个小轮子托起 L。","Two tiny wheels carry an L-shaped boot."],"hello":["带你滑一圈！","Roll with me!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["aviator","none","watch",4],"key":"L","legend":"L","group":"letters"},
 {"id":"M","zh":"月夜蝠","en":"Momo","line":["尖耳连着展开的双翼，拼出 M 的两个山峰。","Pointed ears and spread wings peak twice like M."],"hello":["要去看月亮吗？","Moonlight flight?"],"colors":["#efdfff","#bc9aff","#8059d6","#4a287c"],"look":["wizard","none","tie",4],"key":"M","legend":"M","group":"letters"},
 {"id":"N","zh":"山谷龙","en":"Nori","line":["两段竖起的身体连着一条斜背，像走过山谷的 N。","A long diagonal back joins the uprights of N."],"hello":["山那头见。","Over the ridge!"],"colors":["#afffff","#42dded","#188dd0","#243286"],"look":["bucket","pilot","none",4],"key":"N","legend":"N","group":"letters"},
 {"id":"O","zh":"甜甜圈","en":"Orbit","line":["糖霜绕着圆心流淌，留下一个空心的 O。","Frosting circles the open middle of O."],"hello":["撒点彩糖！","More sprinkles!"],"colors":["#fff7df","#ffaace","#e566a2","#9e3869"],"look":["chef","heart","none",0],"key":"O","legend":"O","group":"letters"},
 {"id":"P","zh":"泡泡企鹅","en":"Pip","line":["长柄上的企鹅吹出一颗圆泡泡，正好撑起 P。","A penguin on a pole puffs up the loop of P."],"hello":["噗，别戳破哦！","Don't pop it!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["beret","none","phones",4],"key":"P","legend":"P","group":"letters"},
 {"id":"Q","zh":"寻宝镜","en":"Quest","line":["圆镜框伸出一截斜柄，Q 正在寻找脚印。","A tilted handle gives the round lens its Q tail."],"hello":["有新线索了！","Found a clue!"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["cowboy","monocle","none",0],"key":"Q","legend":"Q","group":"letters"},
 {"id":"R","zh":"冲刺兔","en":"Relay","line":["竖起的耳朵和斜伸的后腿，把弧线跑成 R。","A round cheek and a kicked-out leg make R."],"hello":["追上风啦！","Caught the wind!"],"colors":["#ffe3eb","#ff8492","#dc4560","#7c284d"],"look":["none","goggles","knit",1],"key":"R","legend":"R","group":"letters"},
 {"id":"S","key":"S","legend":"S","zh":"贪吃小蛇","en":"Squiggle","line":["脑袋向右探，尾尖往左翘，游出一道 S。","Head to the right, tail to the left, sliding into an S."],"hello":["嘶……有点饿了！","Snack time?"],"look":["none","star","tie",3],"colors":["#e9ff98","#93df4b","#28b779","#096563"],"group":"letters"},
 {"id":"T","zh":"蘑菇伞","en":"Toadstool","line":["宽菌盖撑在短柄上，像一把 T 形小伞。","A broad cap shelters the stem of T."],"hello":["进来躲躲雨。","Stay dry under here."],"colors":["#fff0be","#ff8663","#f34c40","#92233a"],"look":["none","round","leaf",2],"key":"T","legend":"T","group":"letters"},
 {"id":"U","zh":"磁力宝","en":"Umi","line":["两极朝上，弧形磁铁把小星星吸进 U。","Two poles draw stars into the bend of U."],"hello":["好像被吸住了。","A magnetic pull!"],"colors":["#ffe3a3","#ff7467","#d83550","#8c2247"],"look":["none","pixel","tie",1],"key":"U","legend":"U","group":"letters"},
 {"id":"V","zh":"俯冲隼","en":"Vero","line":["双翼向上，尾羽向下，迎风滑出 V。","Wings point skyward above a V-shaped dive."],"hello":["瞄准，俯冲！","Ready, dive!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["aviator","pilot","none",0],"key":"V","legend":"V","group":"letters"},
 {"id":"W","zh":"浪花双生","en":"Waves","line":["两朵浪花在中间碰头，连起 W 的两道波谷。","Two curling waves meet in the middle of W."],"hello":["啪，击个掌！","Splash five!"],"colors":["#afffff","#42dded","#188dd0","#243286"],"look":["bow","none","sailor",0],"key":"W","legend":"W","group":"letters"},
 {"id":"X","zh":"交叉海星","en":"Xena","line":["四条软软的腕足斜向伸展，像一个会跳舞的 X。","Four reaching arms cross into a dancing X."],"hello":["四只手都给你。","Four high fives!"],"colors":["#fff0a2","#ffa134","#ef6721","#8b3729"],"look":["none","heart","bell",3],"key":"X","legend":"X","group":"letters"},
 {"id":"Y","zh":"树枝鹿","en":"Yarrow","line":["两根长角分叉向上，细长的脖子托起 Y。","Branching antlers grow from the stem of Y."],"hello":["听见树叶了吗？","Hear the leaves?"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["none","half","bell",2],"key":"Y","legend":"Y","group":"letters"},
 {"id":"Z","zh":"闪电貂","en":"Zippy","line":["一截尾巴折了两次，在身后留下一道 Z 形闪电。","A lightning tail zigzags into a Z."],"hello":["咻，我又回来了！","Back in a flash!"],"colors":["#ffffca","#ffe052","#f59324","#9b472a"],"look":["cap","pixel","none",3],"key":"Z","legend":"Z","group":"letters"},
 {"id":"Digit0","zh":"泳圈獭","en":"Buoy Otter","line":["圆泳圈是0，翘起的水獭尾恰好弯成右括号。","A buoyant 0 ring with a curved parenthesis tail."],"hello":["扑通！抓紧泳圈一起漂呀！","Splash! Hop in the ring and float!"],"colors":["#fff0cf","#ff8c57","#e84a3c","#8a2237"],"key":"0","legend":") 0","group":"digits","look":["bucket","none","sailor",1]},
 {"id":"Digit1","zh":"星火一号","en":"Flare One","line":["火箭立成 1，喷口下的火球给感叹号点了个点。","The rocket stands like a 1. Its flame makes the dot of an exclamation point."],"hello":["点火起飞啦！","Ignition! Blast off!"],"colors":["#fff2c4","#ff914d","#e3424c","#862041"],"key":"1","legend":"! 1","group":"digits","look":["none","goggles","longtie",1]},
 {"id":"Digit2","zh":"旋纹蜗牛","en":"Twirl","line":["蜗牛的背壳盘成 @，小脚滑出 2 的弧线。","An @ shell rides a foot that curls into a 2."],"hello":["慢慢滑过来啦！","Gliding over slowly!"],"colors":["#e9fff2","#6ee4c1","#20a899","#175a6c"],"key":"2","legend":"@ 2","group":"digits","look":["none","half","leaf",2]},
 {"id":"Digit3","zh":"织云朵朵","en":"Cloud Loom","line":["两朵云卷成 3，彩绳交织出井号。","Two curls of cloud make a 3, stitched with a #."],"hello":["云朵编好啦！","Freshly woven clouds!"],"colors":["#f2faff","#9ed5ff","#5c91f0","#3a4c9c"],"key":"3","legend":"# 3","group":"digits","look":["wool","none","phones",3]},
 {"id":"Digit4","zh":"存钱小猪","en":"Penny Sail","line":["猪猪船和白帆拼出 4，金带绕着桅杆画出美元符号。","A piggy bank and its sail form a 4. Gold ribbon curls into a dollar sign."],"hello":["满载金币出航！","Setting sail with coins!"],"colors":["#fff0f6","#ffaad0","#eb629a","#912c62"],"key":"4","legend":"$ 4","group":"digits","look":["none","monocle","sailor",1]},
 {"id":"Digit5","zh":"滑板壁虎","en":"Kickflip","line":["小壁虎卷成 5，斜板与两只车轮拼出百分号。","A gecko curls into a 5. The slanted board and wheels make a percent sign."],"hello":["一起去滑板场！","Watch this kickflip!"],"colors":["#f7ffbf","#a6ec52","#40b649","#1d6b47"],"key":"5","legend":"% 5","group":"digits","look":["none","sun","phones",0]},
 {"id":"Digit6","zh":"松果卷尾","en":"Hazel","line":["尖耳朵像脱字符，松鼠的蓬松尾巴卷成 6。","The squirrel has a caret for ears and a fluffy 6 for a tail."],"hello":["分你一颗松果！","Want a shiny acorn?"],"colors":["#fff1cf","#ffba63","#df7331","#853827"],"key":"6","legend":"^ 6","group":"digits","look":["none","round","knit",2]},
 {"id":"Digit7","zh":"彩带舞者","en":"Ribbon Dancer","line":["沿着 7 形平衡木滑下，彩带绕出一个 &。","The dancer glides along a 7, trailing an ampersand ribbon."],"hello":["稳稳落地！","Stuck the landing!"],"colors":["#fceeff","#d694ff","#944fe0","#4f2785"],"key":"7","legend":"& 7","group":"digits","look":["bow","none","wreath",3]},
 {"id":"Digit8","zh":"星芒小章鱼","en":"Star Arms","line":["两团圆滚滚的身体叠成 8，触手向外展开成星号。","Two round lobes form an 8. Little arms stretch into an asterisk."],"hello":["击个掌吧！","High five!"],"colors":["#e2fbff","#65d8ff","#2587e8","#224391"],"key":"8","legend":"* 8","group":"digits","look":["beret","none","bell",4]},
 {"id":"Digit9","zh":"弯月气球","en":"Balloon Nine","line":["左括号是气球的翅膀，长尾巴在风里飘成 9。","A curved bracket makes a wing and the tail completes a 9."],"hello":["乘着微风飘高高！","Floating high on a breeze!"],"colors":["#fff8c9","#ffd059","#f58a2e","#9c4128"],"key":"9","legend":"( 9","group":"digits","look":["none","star","camera",2]},
 {"id":"Grave","zh":"冲浪鳐","en":"Ripple","line":["波浪号是舒展的翅膀，反引号藏在上翘的尾尖。","A tilde spans the fins and a backtick tips the tail."],"hello":["浪来啦！","Ride the swell!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["none","sun","sailor",0],"key":"反引号","legend":"~ `","group":"marks"},
 {"id":"Minus","zh":"双层饼干","en":"Crumb","line":["短横和下划线叠在一起，夹着一层软糖。","A dash and an underscore sandwich a gummy filling."],"hello":["掰一半给你。","Half for you!"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["chef","none","tie",0],"key":"-","legend":"_ -","group":"marks"},
 {"id":"Equal","zh":"急救包","en":"Patch","line":["两道等号绑带中间，亮着加号形的小灯。","An equals sign straps a glowing plus in place."],"hello":["小伤口交给我。","All patched up!"],"colors":["#fff0be","#ff8663","#f34c40","#92233a"],"look":["cap","half","none",2],"key":"=","legend":"+ =","group":"marks"},
 {"id":"BracketL","zh":"翻页书龙","en":"Folio","line":["方括号撑起书脊，花括号卷成两片书页。","A square spine opens into curly pages."],"hello":["从这页读起吧。","Let's start here."],"colors":["#efdfff","#bc9aff","#8059d6","#4a287c"],"look":["wizard","monocle","none",1],"key":"[","legend":"【 { [","group":"marks"},
 {"id":"BracketR","zh":"花茶壶","en":"Chai","line":["右方括号做壶把，右花括号勾出茶壶的肚子。","A square handle meets a curly teapot rim."],"hello":["茶刚刚好。","Tea is ready!"],"colors":["#ffe8a4","#ff9674","#e35561","#8c344b"],"look":["none","round","wreath",0],"key":"]","legend":"】 } ]","group":"marks"},
 {"id":"Backslash","zh":"竹节虫","en":"Bamboo","line":["反斜杠撑起斜身，竖线是它笔直的手杖。","A backslash leans on a straight pipe staff."],"hello":["慢慢走，别着急。","Easy does it."],"colors":["#c9ffee","#42e3ae","#219887","#105659"],"look":["cowboy","none","phones",4],"key":"反斜杠","legend":"| \\","group":"marks"},
 {"id":"Semi","zh":"初雪团","en":"Flurry","line":["冒号是上下两团雪，分号的小尾巴在雪地划出一道弧。","Colon snowballs leave a semicolon trail."],"hello":["再滚一圈！","One more roll!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["wool","round","knit",0],"key":";","legend":": ;","group":"marks"},
 {"id":"Quote","zh":"引语精灵","en":"Echo","line":["一对引号化成耳朵，单引号是它飘起的小尾巴。","Quote marks perk up as ears and a little tail."],"hello":["想说就说吧。","Tell me a story."],"colors":["#fceaff","#e5beff","#9179e9","#593699"],"look":["none","heart","longtie",0],"key":"'","legend":"\" '","group":"marks"},
 {"id":"Comma","key":",","legend":"《 < ,","zh":"飞翼小鱼","en":"Skipper","line":["逗号弯成鱼身，「<」是侧鳍，「《」展开成双翼。","A curved comma, a < fin and a pair of 《 wings."],"hello":["接住这串泡泡！","Catch a bubble!"],"look":["cap","none","sailor",1],"colors":["#a3fffc","#31daf0","#158ddd","#2645a0"],"group":"marks"},
 {"id":"Period","key":".","legend":"》 > .","zh":"珍珠贝贝","en":"Pearlie","line":["圆点变成珍珠，「>」是贝壳，「》」是双层壳边。","A tiny dot nestled inside the > and 》 shell."],"hello":["今天也闪闪发光！","Shine on!"],"look":["bow","none","leaf",3],"colors":["#ffe5ee","#ff9ac3","#e9639c","#872b65"],"group":"marks"},
 {"id":"Slash","zh":"好奇小恐龙","en":"Curio","line":["问号勾出长脖子，斜杠撑起尾巴。","A question-mark neck balances a slash-shaped tail."],"hello":["为什么呀？","How come?"],"colors":["#f3ffaf","#abea4b","#27b979","#116255"],"look":["bucket","round","none",1],"key":"/","legend":"? /","group":"marks"},
 {"id":"Esc","zh":"穿梭兔","en":"Portal","line":["小兔从敞开的出口探头，随时准备溜走。","A rabbit jumps through an escape portal."],"hello":["去透口气吧。","Fresh air?"],"colors":["#efdfff","#bc9aff","#8059d6","#4a287c"],"look":["none","pilot","watch",1],"key":"Esc","legend":"Esc","group":"system"},
 {"id":"Tab","zh":"快递蜗牛","en":"Tabby","line":["箭头穿过条纹螺壳，触角碰到下一条竖线。","An arrow shell races to the next tab stop."],"hello":["下一站到了！","Next stop!"],"colors":["#fff0a2","#ffa134","#ef6721","#8b3729"],"look":["cap","goggles","none",2],"key":"Tab","legend":"Tab","group":"system"},
 {"id":"Backspace","zh":"橡皮鳄","en":"Nibble","line":["嘴朝左张开，尾巴擦掉身后的笔迹。","A left-facing eraser croc sweeps the last mark away."],"hello":["这笔我擦掉啦。","One mark gone!"],"colors":["#c9ffee","#42e3ae","#219887","#105659"],"look":["cap","none","longtie",3],"key":"退格","legend":"⌫","group":"system"},
 {"id":"Enter","zh":"回弯信使","en":"Return","line":["信使的长尾巴沿着回车箭头拐了一个直角。","The courier turns its tail into a return arrow."],"hello":["心愿已送达。","Wish delivered!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["beret","none","camera",0],"key":"回车","legend":"↵","group":"system"},
 {"id":"Space","key":"空格","legend":"Space","zh":"云朵鲸","en":"Cirrus","line":["伸个懒腰，云朵鲸就和空格键一样长了。","One long stretch, just like the space bar."],"hello":["一起去云上打盹吧。","Nap on a cloud?"],"look":["wool","square","camera",4],"colors":["#e1ecff","#a1b9ff","#7867eb","#503eac"],"group":"system"},
 {"id":"CapsLock","zh":"长明灯","en":"Glowkeeper","line":["大写箭头撑起灯罩，底下的小横线是发光的开关。","The Caps Lock arrow makes a lampshade above a glowing switch."],"hello":["灯亮啦！","Lights on!"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["none","monocle","longtie",3],"key":"Caps Lock","legend":"Caps","group":"system"},
 {"id":"Shift","zh":"上升火箭","en":"Lift","line":["向上箭头长出两侧机翼，点火时喷出火花。","An upward arrow takes off on tiny jets."],"hello":["三，二，一！","Three, two, one!"],"colors":["#fff0be","#ff8663","#f34c40","#92233a"],"look":["none","goggles","bell",1],"key":"⇧ Shift","legend":"⇧ Shift","group":"system"},
 {"id":"Control","zh":"山顶风筝","en":"Crest","line":["控制键的折角撑起风筝，彩带在风中摇摆。","A chevron holds the kite above its dancing ribbon."],"hello":["风向正好。","Perfect breeze!"],"colors":["#ffffca","#ffe052","#f59324","#9b472a"],"look":["none","square","sailor",1],"key":"⌃ Control","legend":"⌃ Ctrl","group":"system"},
 {"id":"Option","zh":"变轨队长","en":"Switchback","line":["长坡和短横铺出两条轨道，小车准备变道。","The Option symbol forks into two rails for a tiny tram."],"hello":["走另一条路吧。","Let's switch tracks."],"colors":["#bdffff","#54d6cb","#1c9895","#175373"],"look":["cap","round","phones",0],"key":"⌥ Option","legend":"⌥ Opt","group":"system"},
 {"id":"Command","key":"⌘ Command","legend":"⌘","zh":"幸运精灵","en":"Lucky","line":["一根藤绕出 ⌘ 的四个环，每一环都长出一片幸运叶。","A vine traces the four lucky loops of the Command key."],"hello":["四份好运都给你！","Four wishes for you!"],"look":["none","monocle","tie",4],"colors":["#afffc3","#33dfa0","#00aa81","#086156"],"group":"system"},
 {"id":"Fn","zh":"小小行星","en":"Atlas","line":["地球键的经纬线变成一圈环绕小行星的轨道。","Globe lines orbit a planet full of hidden functions."],"hello":["换条轨道看看。","Try another orbit."],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["aviator","none","phones",2],"key":"Fn","legend":"Fn","group":"system"},
 {"id":"Win","zh":"窗台风车","en":"Breezy","line":["四扇弧形窗叶围着窗台上的小精灵转动。","Four curved window vanes spin around a sprite."],"hello":["窗外起风啦。","A windy day!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["bow","none","bell",4],"key":"Win","legend":"Win","group":"system"},
 {"id":"Alt","zh":"云上飞艇","en":"Zephyr","line":["双层舷窗照出两条航线，摇动尾翼就能转向。","Twin portholes reveal alternate flight paths."],"hello":["换个方向去旅行。","A different course!"],"colors":["#ffe8a4","#ff9674","#e35561","#8c344b"],"look":["aviator","goggles","none",2],"key":"Alt","legend":"Alt","group":"system"},
 {"id":"Delete","zh":"向前鲨","en":"Chomp","line":["朝右的大嘴咬住前进箭头，背鳍跟着摇摆。","A right-facing shark chomps the next arrow."],"hello":["前面我来清理！","Path cleared!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["none","pixel","phones",4],"key":"向前删除","legend":"Del","group":"system"},
 {"id":"Clear","zh":"泡沫海绵","en":"Suds","line":["海绵擦出白色交叉泡沫，再把小气泡吹走。","A sponge sweeps crossed suds into bubbles."],"hello":["又亮晶晶啦！","Sparkly clean!"],"colors":["#ffffca","#ffe052","#f59324","#9b472a"],"look":["chef","none","leaf",1],"key":"Clear","legend":"Clear","group":"system"},
 {"id":"F1","zh":"问号灯灵","en":"Hint Lantern","line":["发光的问号灯提着圆光球，随时点亮求助提示。","A glowing question-mark lantern sprite ready to help."],"hello":["迷路了吗？我来为你点灯！","Need a hint? Let me light the way!"],"colors":["#fffbd0","#ffcf48","#ed8622","#8a3c1d"],"key":"F1","legend":"F1","group":"function","look":["wizard","none","watch",3]},
 {"id":"F2","zh":"名签小裁缝","en":"Nib Tailor","line":["拿笔尖当针，给新名字缝上小标签。","A nib for a needle, stitching a new name on each tag."],"hello":["今天想换个名字吗？","Ready for a freshly inked title?"],"colors":["#d9d2ff","#7f6bf2","#4737b0","#251c63"],"key":"F2","legend":"F2","group":"function","look":["beret","half","none",2]},
 {"id":"F3","zh":"望远蟹","en":"Spyglass Crab","line":["小螃蟹举起望远镜，找找角落里藏着什么。","A little crab scans every corner through a brass scope."],"hello":["发现亮晶晶的小宝贝啦！","Spotted something shiny over there!"],"colors":["#ffe1b8","#ff8459","#de4440","#822038"],"key":"F3","legend":"F3","group":"function","look":["none","none","camera",4]},
 {"id":"F4","zh":"星光门","en":"Fold Door","line":["小门一折，门后露出一片星空。","A folded door opens onto a sky full of stars."],"hello":["谢幕啦，穿过这扇门吧！","Curtain call—step right through!"],"colors":["#cfe6ff","#5c9cff","#2e5cc4","#1b2e70"],"key":"F4","legend":"F4","group":"function","look":["wizard","monocle","tie",2]},
 {"id":"F5","zh":"回澜龙","en":"Eddy Drake","line":["尾鳍绕成刷新箭头，转一圈就能掀起新水花。","A looping water dragon whose arrow tail swirls fresh currents."],"hello":["清泉转一圈，焕然一新！","One crisp swirl and everything sparkles!"],"colors":["#d2fff7","#3fdcc8","#1399a3","#154f6b"],"key":"F5","legend":"F5","group":"function","look":["none","pilot","sailor",4]},
 {"id":"F6","zh":"弹跳靴","en":"Spring Boots","line":["踩着两根弹簧，从一双靴子跳到另一双。","Brass springs bounce from one boot to the next."],"hello":["咚的一声，跳向下一处！","Boing! Ready for the next leap?"],"colors":["#fff0ba","#ffb142","#e36d24","#7d3124"],"key":"F6","legend":"F6","group":"function","look":["cap","none","phones",0]},
 {"id":"F7","zh":"校对雀","en":"Quillfinch","line":["羽毛当笔，飞过的那行字就校对好了。","With a quill for a wing, this finch checks each line."],"hello":["这页字句全都妥帖啦！","Every note on this page looks crisp!"],"colors":["#e9ffbf","#8cd959","#3ba35c","#1d574b"],"key":"F7","legend":"F7","group":"function","look":["none","round","longtie",0]},
 {"id":"F8","zh":"双柱琴","en":"Pause Marimba","line":["两根琴柱并在一起，给旋律加个暂停。","The two bars of a marimba double as a pause sign."],"hello":["嘘，歇半拍！","Hush—let's hold this beat together!"],"colors":["#ffd6e0","#ff6e8e","#cf3466","#6e1a46"],"key":"F8","legend":"F8","group":"function","look":["none","round","tie",3]},
 {"id":"F9","zh":"幕布精灵","en":"Curtain","line":["拉开红丝绒幕布，小小的舞台就亮了。","A velvet theater curtain sprite that parts to reveal a tiny glowing stage."],"hello":["就要开场啦！","Curtain up, take your seat!"],"colors":["#ffd8e5","#f25c86","#b82557","#5c1638"],"key":"F9","legend":"F9","group":"function","look":["beret","none","tie",4]},
 {"id":"F10","zh":"静音号手","en":"Mute Horn","line":["丝带在喇叭口交叉打结，铜号的声音也变轻了。","Two crossed ribbons hush the brass horn."],"hello":["嘘，这一小节轻点吹。","Shh, let us play this part softly."],"colors":["#fff0ba","#ffb43b","#e66f22","#7d2f24"],"key":"F10","legend":"F10","group":"function","look":["none","round","phones",3]},
 {"id":"F11","zh":"撑屏小丑","en":"Full Stretch","line":["小丑一跃而起，伸手蹬腿，刚好撑住画面的四个角。","An acrobat stretches to the four corners of the screen."],"hello":["再伸一点就够到了！","Watch me stretch to all four corners!"],"colors":["#d6f8ff","#56d2ff","#3377e6","#253175"],"key":"F11","legend":"F11","group":"function","look":["cap","star","none",4]},
 {"id":"F12","zh":"水晶矿工","en":"Gem Digger","line":["轻轻敲开一块石头，里面藏着一层层紫水晶。","A tap reveals layers of violet crystal inside a stone."],"hello":["猜猜里面藏着什么？","Peek inside my freshly split crystal layers!"],"colors":["#f6e0ff","#be74ff","#7838cc","#391c6e"],"key":"F12","legend":"F12","group":"function","look":["none","goggles","camera",2]},
 {"id":"F13","zh":"快门小匠","en":"Shutterbug","line":["老相机展开折叠风箱，闪光灯照亮圆圆的镜头。","An old camera unfolds its bellows as the flash lights up the lens."],"hello":["看这里，咔嚓！","Hold still, click for a keepsake!"],"colors":["#d6ffea","#52d9a8","#1b9980","#134a54"],"key":"F13","legend":"F13","group":"function","look":["bucket","none","camera",1]},
 {"id":"F14","zh":"卷轴信使","en":"Scroll Keeper","line":["转动木轴，卷起来的故事就能接着读了。","A turn of the wooden spools reveals the next part of the story."],"hello":["上回读到哪儿啦？","Unfurling the scroll for the next chapter!"],"colors":["#fff7d4","#ffd479","#df9642","#7c4328"],"key":"F14","legend":"F14","group":"function","look":["none","half","watch",4]},
 {"id":"F15","zh":"沙漏獭","en":"Sand Otter","line":["小水獭抱着沙漏，等最后一粒沙落下就打个盹。","An otter cradles an hourglass, waiting for the last grain before a nap."],"hello":["一起打个盹吧。","Sand drifts slow, time for a cozy nap."],"colors":["#ffe9c7","#e89e64","#b35e3c","#5c2d2c"],"key":"F15","legend":"F15","group":"function","look":["wool","none","watch",3]},
 {"id":"Left","zh":"冰原海豹","en":"Floe","line":["左箭头是滑行的海豹，尾鳍一摆，身后就飘起冰花。","A plump arctic seal glides into a left arrow with a wagging fluke."],"hello":["向左滑，跟上我！","Gliding left!"],"colors":["#ecfcff","#88e1fa","#3b9de0","#224d86"],"key":"← 左","legend":"←","group":"nav","look":["wool","none","sailor",2]},
 {"id":"Up","zh":"乘风纸鹤","en":"Up Crane","line":["展翅成箭尖、长尾作箭杆，一按就乘风起飞的纸鹤。","Folded crane wings form the arrow tip above a long tail."],"hello":["收好折痕，我们往高处飞！","Wings crisp—let us soar upward!"],"colors":["#e8fbff","#76d5ff","#358ee8","#24428a"],"key":"↑ 上","legend":"↑","group":"nav","look":["aviator","none","longtie",0]},
 {"id":"Down","zh":"枫叶伞兵","en":"Samara","line":["枫树种子撑开小伞，两只靴子合成向下的箭头。","A maple seed parachuter drifts down on chunky arrowhead boots."],"hello":["快着陆啦！","Drifting down!"],"colors":["#ffe8ec","#ff8598","#db3556","#6f1a3b"],"key":"↓ 下","legend":"↓","group":"nav","look":["none","pilot","leaf",0]},
 {"id":"Right","zh":"疾风走鹃","en":"Dasher","line":["长长的尾羽连着尖嘴，奔跑时拉成一道向右的箭头。","A desert bird stretches its beak and tail into a right arrow."],"hello":["全速向右！","Full speed right!"],"colors":["#fff3c4","#ffb545","#e85d2c","#7c2635"],"key":"→ 右","legend":"→","group":"nav","look":["none","goggles","tie",0]},
 {"id":"Home","zh":"暖屋龟","en":"Hearth","line":["小龟背着一间绿屋顶的家，烟囱里飘出一缕炊烟。","A cozy tortoise carries a folded gabled roof and puffing chimney."],"hello":["欢迎回家！","Welcome home!"],"colors":["#eeffdf","#97df86","#459e67","#205246"],"key":"Home","legend":"Home","group":"nav","look":["none","round","watch",0]},
 {"id":"End","zh":"冲线小旗","en":"Pennant","line":["小旗子挥起格子边，燕尾在终点线上翻飞。","A checkered swallowtail finish pennant ripples boldly to the end."],"hello":["冲过终点！","Cross the line!"],"colors":["#f6e9ff","#bb8aff","#7544d6","#372070"],"key":"End","legend":"End","group":"nav","look":["none","sun","longtie",2]},
 {"id":"PageUp","zh":"翻页纸鸢","en":"Kiteleaf","line":["小风筝从书页里升起，尾巴把纸页向上拉。","A paper kite lifts above folded book pages with a ribbon tail."],"hello":["翻到上页！","Soaring up a page!"],"colors":["#e4fff8","#6df0db","#1db3ab","#18586d"],"key":"Page Up","legend":"PgUp","group":"nav","look":["none","half","tie",1]},
 {"id":"PageDown","zh":"流星书签","en":"Cometmark","line":["书签像一颗小流星，带着金色尾巴落到下一页。","A blazing bookmark meteor plunges straight through parted book pages."],"hello":["直冲下页！","Diving down a page!"],"colors":["#eaefff","#8aa4ff","#485cd4","#23276b"],"key":"Page Down","legend":"PgDn","group":"nav","look":["none","monocle","watch",3]},
 {"id":"Num0","zh":"汽笛零号","en":"Zero Loco","line":["横宽圆滚的蒸汽车头载着零字驾驶室，吐出圆烟圈。","A stout oval locomotive with a round zero cab."],"hello":["呜呜——零号专列准点发车！","Choo-choo! Zero Express is rolling!"],"colors":["#dcffe9","#48d49c","#16967a","#104c52"],"key":"小键盘 0","legend":"Num 0","group":"pad","look":["cap","square","none",0]},
 {"id":"Num1","zh":"领航灯塔","en":"Beacon","line":["灯塔顶端伸出一盏小灯，在雾里照出 1 的斜角。","A lantern at the top of the tower makes the angled tip of a 1."],"hello":["跟着光走！","Fog is clear—follow the beam!"],"colors":["#fffef4","#d9ecf7","#88b5d6","#425f8a"],"key":"小键盘 1","legend":"Num 1","group":"pad","look":["none","round","sailor",0]},
 {"id":"Num2","zh":"天鹅脚踏艇","en":"Swan Boat","line":["天鹅的长脖子弯成 2，脚下是滑过湖面的船身。","A swan neck curves into a 2 above a flat pedal-boat hull."],"hello":["一起踩水花！","Pedal up some spray—let's cruise!"],"colors":["#fff9dc","#ffdf85","#ff9a52","#c24e44"],"key":"小键盘 2","legend":"Num 2","group":"pad","look":["none","heart","wreath",0]},
 {"id":"Num3","zh":"三叶气垫车","en":"Tri-Hover","line":["两层气囊鼓出 3 的弧线，车把正好嵌在腰间。","Two air cushions curl into a 3 around a little handlebar."],"hello":["气垫充好啦！","Cushions inflated—hovering off!"],"colors":["#ebffda","#7ef0a6","#1ec28b","#146e68"],"key":"小键盘 3","legend":"Num 3","group":"pad","look":["cap","none","tie",4]},
 {"id":"Num4","zh":"折纸四足虫","en":"Fold Walker","line":["纸角一折，斜背和横梁就立成了 4。","Angled paper folds and four walker legs form a crisp 4."],"hello":["一二，一二，开步走！","Fold and march!"],"colors":["#ffe6f4","#ff8cc8","#d94695","#6e2663"],"key":"小键盘 4","legend":"Num 4","group":"pad","look":["none","pixel","watch",1]},
 {"id":"Num5","zh":"发条小潜艇","en":"Windup Sub","line":["潜望镜和圆鼓鼓的舱底连成 5，拧紧发条就下潜。","A flat conning deck curls into a round belly forming a 5."],"hello":["咕嘟，出发！","Key wound tight—diving down!"],"colors":["#fff8b8","#ffd043","#f28522","#9e3b24"],"key":"小键盘 5","legend":"Num 5","group":"pad","look":["none","goggles","sailor",1]},
 {"id":"Num6","zh":"卷卷履带虫","en":"Tread Curl","line":["毛毛虫抱住尾巴，把自己卷成 6 形车轮。","A caterpillar hugs its tail to make a wheel shaped like a 6."],"hello":["咕噜噜，向前滚！","Curled up tight—rolling right ahead!"],"colors":["#f4ffc2","#b9ee4a","#52b83b","#22663a"],"key":"小键盘 6","legend":"Num 6","group":"pad","look":["wool","none","leaf",3]},
 {"id":"Num7","zh":"攀爬小吊车","en":"Climb Crane","line":["横臂搭在斜塔上，小吊车立成了 7。","A flat crane jib meets a slanted mast to build a bold 7."],"hello":["交给我来吊！","Hook locked in—lifting it up!"],"colors":["#ffe5d6","#ff8459","#e03e3e","#7a2238"],"key":"小键盘 7","legend":"Num 7","group":"pad","look":["cowboy","sun","none",1]},
 {"id":"Num8","zh":"双舱漫游车","en":"Twin Rover","line":["两层太空舱叠成 8，小履带准备爬上月球。","Two stacked pods form an 8 on a pair of lunar tracks."],"hello":["准备登月！","Both pods pressurized—ready to rove!"],"colors":["#eef0ff","#a9b4ff","#636ae8","#2d327d"],"key":"小键盘 8","legend":"Num 8","group":"pad","look":["none","pilot","phones",0]},
 {"id":"Num9","zh":"拖尾小卫星","en":"Orbit Nine","line":["圆圆的卫星拖着一根弯天线，在轨道上画出 9。","A satellite and its trailing antenna trace a 9 in orbit."],"hello":["嘀嘀，信号满格！","Beep-beep—orbital signal full!"],"colors":["#e6fdff","#6ce4ff","#259be8","#204691"],"key":"小键盘 9","legend":"Num 9","group":"pad","look":["none","round","bell",4]},
 {"id":"NumAdd","zh":"加号直升机","en":"Pluscopter","line":["机舱向四周伸展成加号，头顶的旋翼转起来就起飞。","The cabin forms a plus sign below the spinning blades."],"hello":["旋翼转起来啦！","Ready for takeoff!"],"colors":["#fff3c4","#ff9c38","#e85524","#8f2822"],"key":"小键盘 +","legend":"Num +","group":"pad","look":["none","pilot","bell",0]},
 {"id":"NumSub","zh":"横杠滑翔翼","en":"Dashglider","line":["两翼伸成一条减号，贴着风轻轻滑过。","The wings stretch into a single minus sign."],"hello":["搭一程顺风吧！","Catch a breeze with me!"],"colors":["#e6ffff","#6be2ff","#2298e6","#254b8a"],"key":"小键盘 -","legend":"Num -","group":"pad","look":["aviator","none","sailor",2]},
 {"id":"NumMul","zh":"星涡水母","en":"Starjelly","line":["六条星星触手围着水母，拼成小键盘上的星号。","Six star-tipped arms make the asterisk on the multiply key."],"hello":["星星也会游泳！","See the stars swim!"],"colors":["#ffe6ff","#e882ff","#9f44e8","#4d2280"],"key":"小键盘 *","legend":"Num *","group":"pad","look":["none","star","phones",4]},
 {"id":"NumDiv","zh":"滑浪小管","en":"Slashsurfer","line":["沿着一根斜斜的水管冲浪，滑出除法键的斜线。","A tube rides the wave at the angle of a division slash."],"hello":["顺着浪花走！","Ride the wave!"],"colors":["#e8ffcb","#74ee7d","#17b874","#145c54"],"key":"小键盘 /","legend":"Num /","group":"pad","look":["none","goggles","wreath",3]},
 {"id":"NumEq","zh":"双轨缆车","en":"Railtwin","line":["上面的缆车和下面的轨道，刚好凑成等号。","The car and its track make the two strokes of an equals sign."],"hello":["两条线，刚刚好。","Two lines, perfectly level!"],"colors":["#ffe6df","#ff6d6a","#d92b48","#781938"],"key":"小键盘 =","legend":"Num =","group":"pad","look":["cap","square","longtie",4]},
 {"id":"NumDot","zh":"珍珠潜水员","en":"Pearldiver","line":["小数点变成一颗潜水珠，吐着泡泡往下潜。","The decimal point becomes a pearl-shaped diving bell."],"hello":["咕噜，海底见！","See you under the sea!"],"colors":["#fffaf0","#8ce8df","#249eb0","#1c426e"],"key":"小键盘 .","legend":"Num .","group":"pad","look":["none","goggles","watch",0]},
 {"id":"NumEnter","zh":"回车吊梯","en":"Hooklift","line":["货梯在底部向左一拐，弯成回车箭头。","The lift turns left at the bottom to trace a return arrow."],"hello":["叮，货物送到！","Ding! Delivery here!"],"colors":["#fff7c2","#ffd046","#f08a1d","#8c3d1e"],"key":"小键盘回车","legend":"Num ↵","group":"pad","look":["none","pixel","longtie",1]}
];
const buddy=id=>companions.find(d=>d.id===id);
function baseOutfit(){return {id:'A',hat:'none',neck:'none',eyes:'none',tone:0,finish:0}}
function signature(id){
 const [hat,eyes,neck,tone]=buddy(id).look;
 return {id,hat,eyes,neck,tone,finish:0};
}
const closet={"hat":[["none","不戴","None"],["beret","贝雷帽","Beret"],["wool","毛线帽","Beanie"],["cap","棒球帽","Cap"],["bow","蝴蝶结","Bow",1],["crown","小王冠","Crown",2],["cowboy","牛仔帽","Cowboy"],["wizard","巫师帽","Wizard"],["bucket","渔夫帽","Bucket"],["chef","厨师帽","Chef"],["aviator","飞行帽","Aviator"]],"neck":[["none","不戴","None"],["knit","针织围巾","Scarf"],["sailor","水手领","Sailor"],["tie","领结","Tie"],["leaf","嫩芽领巾","Sprig",0],["camera","小相机","Camera",1],["bell","铃铛","Bell"],["phones","耳机","Headset"],["watch","怀表","Watch"],["longtie","领带","Necktie"],["wreath","花环","Garland"]],"eyes":[["none","不戴","None"],["round","圆眼镜","Round"],["square","方眼镜","Square"],["sun","墨镜","Shades"],["star","星星镜","Stars"],["monocle","单片镜","Monocle"],["heart","爱心镜","Hearts"],["goggles","护目镜","Goggles"],["half","半框镜","Half rim"],["pixel","像素镜","Pixel"],["pilot","飞行镜","Aviator"]]};
const dyeBox=[
 ['#f0524b','#9f2536','#ff9280','番茄红','Tomato'],['#397fe1','#174589','#8ecbff','海盐蓝','Ocean'],
 ['#23a884','#096455','#88edbb','薄荷绿','Mint'],['#9160ce','#55338e','#d1acff','紫藤','Lilac'],['#ffb731','#ac5a19','#ffe999','蜂蜜黄','Honey']
];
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

 // D · triangular rig under a single bowed mainsail.
 function cap_D(){
   line('M35 20V122',cocoa,12);line('M35 20V118','#fbb857',6);
   at(35,23,-motion*8,1,()=>shape('M0 -5Q24 -15 49 -4L37 2L45 10Q22 3 0 11Z','#ff7155',cocoa));
   dot(35,15,6,brass,cocoa);
   body('M43 30C103 27 149 69 133 109L42 109Q53 69 43 30Z',67,43,104,navy);
   shape('M48 34Q114 39 127 86Q111 64 55 55Z',snow,null);
   icing('M50 63Q54 81 49 98',3);
   at(78,117,-5*motion,1,()=>{shape('M-65 -11Q0 -5 66 -17Q53 19 12 22H-18Q-49 20 -65 -11Z',fade(-11,22,'#ffb865','#d24840','#783655'),cocoa,3);
     line('M-55 -4Q0 3 55 -10',snow,4);for(const x of [-35,0,35])dot(x,7-x*.06,5,brass,cocoa,2)});
   line('M13 139Q24 147 35 139T57 139T79 139T101 139T123 139T145 139',deep,5);
   finishFace(82,77,.83,'peak',-4,[80,54,.72,-3],[84,101,.73,-3]);
 }
 function cap_E(){
   const back='M53 23Q104 25 143 16Q141 52 80 55L79 65Q107 70 130 64Q131 93 77 96L75 104Q106 116 145 108Q141 142 49 140Q17 113 27 66Q30 32 53 23Z';
   at(80,80,4*motion,1,()=>{p.translate(-80,-80);body(back,50,47,113);
     for(let i=0;i<3;i++){const y=21+43*i;at(84,y,i*5-7,1,()=>{shape('M-14 9L42 5Q33 20 -5 20Z','#ffdf95',null);icing('M-13 7L23 6',2.8)})}
   });
   shape('M26 64L8 76L28 87Z',brass,cocoa);
   shape('M40 44Q26 24 37 14Q57 17 62 35Q70 21 80 22L72 47Z',fade(15,44,pale,mid),bottom);
   disk(57,72,36,33,glaze(51,63,55,snow,pale,mid),bottom,2.7);
   box(36,105,42,27,4,snow,cocoa);line('M37 108L57 122L77 108',bottom,2);dot(57,120,4,mid,cocoa,1);
   wing(35,118,18*motion,.78);finishFace(57,70,.76,'pearl',2);
 }
 function cap_F(){
   const tail='M0 0Q30 -16 76 -7Q63 -2 64 9Q40 34 3 25Z';
   for(const [x,y,k] of [[63,31,1.06],[62,78,.82]]){
     at(x,y,-10*motion,k,()=>{body(tail,25,5,80);layer(tail,()=>shape('M45 -12L58 0L48 6L58 12L52 26L92 20V-17Z',snow,null));icing('M6 4Q22 -4 44 -4')})
   }
   body('M30 59L66 57Q84 103 62 137L28 136Q17 120 35 90Z',41,68,78);
   boot(34,139,-1);boot(61,138);
   kittenEar(32,49,-18,.95);kittenEar(71,46,13,1.01);
   body('M13 64Q25 28 58 37Q84 38 88 66L96 78Q53 115 11 81Z',37,49,60);
   shape('M13 71Q35 64 52 83Q63 67 91 70L95 77Q53 111 13 80Z',snow,null);
   finishFace(53,66,.81,'cat',-4,[49,43,.65,0],[52,93,.64,1]);
 }
 function cap_G(){
   cord('M92 36C43 6 4 78 44 124C79 153 136 127 128 95L94 95',27);
   for(let i=0;i<4;i++)at(32+9*i,86+15*i,18-i*18,1,()=>disk(0,0,4,7,'#00766577',null));
   jewel(92,96,15,awake?'#ff9657':'#ffc53b');line('M100 98Q101 85 89 87Q80 90 85 98T94 97',mint,2.6);
   paw(51,125,10,.88);paw(91,132,12,.73);
   body('M53 47Q69 30 81 30Q92 6 107 22Q122 10 126 32Q150 46 142 64Q78 88 53 47Z',94,29,76,mint);
   for(const x of [84,122])dot(x,44,14,pale,mint,2);
   if(!rest){line('M103 59Q123 69 '+(129+motion*18)+' 54','#9f3363',6);line('M105 59Q123 69 '+(129+motion*18)+' 54','#ff929b',3)}
   finishFace(103,45,.87,'lucky',0,[102,34,.6],[103,66,.6]);
 }
 function cap_H(){
   mirror(n=>{
     body('M22 51L51 42L48 115L62 140H11L24 116Z',28,48,130,mint);
     line('M32 69L32 116L26 132M40 109L45 132','#17574d9c',2.4);
     at(37,39,(n?-8:8)*motion,.98,()=>{
       shape('M-21 21Q-40 8 -22 -4Q-26 -22 -8 -21Q5 -40 19 -19Q38 -12 26 1Q35 21 10 22Z',glaze(-6,-15,51,'#dfff80',mid,deep),mint);
       spot(-13,-10,8,4);dot(12,6,5,'#ff8360',cocoa,1.7)
     });
   });
   box(28,83,104,21,7,fade(83,104,'#ffc861','#ad5039'),cocoa);line('M35 89H125','#ffe3a3',2.8);
   kittenEar(63,51,-11,.73);kittenEar(97,51,11,.73);
   disk(80,68,34,32,enamel(65,44,64),mint);
   for(const x of [66,94])dot(x,65,17,snow,null);
   paw(61,98,12,.73);paw(99,98,-12,.73);
   finishFace(80,66,.78,'bee',0,[80,45,.65],[80,90,.6]);
 }
 function cap_I(){
   const wood=fade(19,142,'#ffd393','#b87347','#752e30');
   line('M63 10L97 147',cocoa,5);line('M63 10L97 147','#ffc068',2);
   box(24,22,112,23,10,wood,cocoa);box(23,115,114,23,10,wood,cocoa);
   icing('M34 27H113M36 120H105');
   box(46,41,68,77,8,enamel(61,55,90),bottom);
   for(let i=0;i<7;i++){
     const y=50+10*i;
     at(80,y,i%2?6:-4,1,()=>{box(-39,-6,78,14,7,fade(-6,8,pale,mid,deep),bottom,1.5);icing('M-32 -3H-22',1.3)})
   }
   line('M104 102Q134 97 132 117T'+(143-motion*9)+' 141',bottom,5);
   line('M104 102Q134 97 132 117T'+(143-motion*9)+' 141',mid,2.4);
   disk(80,75,33,26,glaze(76,61,58,snow,pale,mid),null);paw(37,84,-15,.94);paw(123,79-motion*13,15,.94);
   finishFace(80,73,.79,'cat');
 }
 function cap_J(){
   const cane='M106 43V99C106 151 34 149 30 100';
   line(cane,cocoa,36);line(cane,snow,30);
   p.save();p.lineCap='butt';p.setLineDash([13,14]);line(cane,mid,28);p.restore();line(cane,'#ffffff7d',3.2);
   at(30,88,25*motion,.98,()=>star(0,0,1.4,brass,cocoa));
   for(const sign of [-1,1]){
     at(102+sign*22,47,sign*19,.89,()=>{
       line('M0 0L0 -31M0 -12L-13 -22M0 -18L10 -26','#783c31',7);line('M0 -1L0 -31M0 -12L-13 -22M0 -18L10 -26','#f2ae56',3);
     })
   }
   kittenEar(72,61,-55,.79);kittenEar(131,61,52,.79);
   body('M66 62C66 27 137 27 138 62Q147 99 104 99Q60 96 66 62Z',86,44,75);
   disk(103,78,28,16,snow,null);
   finishFace(102,66,.8,'cat',0,[102,45,.69],[102,95,.62]);
 }
 function cap_K(){
   cord('M56 38L44 133',27);
   at(68,77,motion*7,1,()=>{
     body('M-5 -7Q28 -21 60 -64Q82 -16 19 7Z',36,-49,82,mint);
     line('M5 -1L53 -35L49 -27L56 -29',mint,2.3);
   });
   at(63,86,-16*motion,1,()=>{
     body('M-8 11Q26 -1 47 23L69 50Q44 60 35 41Z',25,19,67,mint);boot(63,48,1,-9);
     line('M14 14L47 33',snow,2)
   });
   boot(44,142,-1);line('M40 51Q43 23 24 18M58 43L72 14',mint,4);
   dot(24,18,4.6,honey,mint,2);dot(72,14,4.6,honey,mint,2);
   body('M13 59C9 21 95 24 91 57Q85 83 51 85Q22 78 13 59Z',38,40,65,mint);
   finishFace(51,56,.77,'peak',-7,[51,38,.67,-5],[54,80,.66,3]);
 }
 function cap_L(){
   for(const x of [38,79,119])at(x,132,160*motion,1,()=>{
     dot(0,0,15,ink,bottom);dot(0,0,10,brass,null);star(0,0,.58,snow,bottom);
   });
   body('M22 28L85 27L86 80Q86 90 124 89Q151 89 148 115L23 118Z',45,39,122,navy);
   box(17,17,73,17,7,fade(17,34,snow,mid,deep),navy);
   box(17,111,134,13,6,fade(110,123,snow,'#afcced'),navy);
   for(let i=0;i<3;i++)line('M'+(83+i*11)+' 95l5 -9',snow,3.4);
   wing(30,97,-5*motion,.65);icing('M120 94Q137 92 141 105');
   finishFace(55,59,.77,'lucky',-3,[54,35,.67],[54,85,.64,4]);
 }
 function cap_M(){
   mirror(()=>{
     at(71,79,5*motion,1,()=>{
       body('M10 -10L-44 -54Q-58 -24 -63 42Q-48 18 -32 42Q-19 6 -2 30Z',-25,-23,93);
       line('M1 10L-42 -44L-32 40',bottom,2.4);
       icing('M-45 -37L-52 -10',2.6);
     });
   });
   kittenEar(58,65,-18,.91);kittenEar(102,65,18,.91);
   body('M41 80Q42 47 80 58Q120 47 119 81Q118 111 80 143Q41 113 41 80Z',69,74,72);
   shape('M57 90Q80 96 103 90Q98 125 80 131Q62 123 57 90Z','#ffe8ed',null);
   shape('M72 93L75 99L77 94M84 94L86 99L89 93',white,plum,1.1);
   star(80,118,.83,brass,cocoa);
   finishFace(80,83,.81,'cat',0,[80,64,.7],[80,105,.66]);
 }
 function cap_N(){
   const spine='M29 128Q34 101 33 38L119 122L120 64';
   for(let i=0;i<4;i++)at(21,56+i*20,-90+10*motion,.62,()=>shape('M-11 -2L1 -25L12 0Z',brass,navy));
   cord(spine,28);line('M46 64L98 115',pale,3.2);
   at(30,129,-8*motion,1,()=>shape('M-11 0Q-5 21 25 4L18 18Q2 30 -11 9Z',brass,navy,2));
   for(const x of [54,72,90])dot(x,x+3,4.6,honey,navy,1.4);
   kittenEar(99,47,-16,.95);kittenEar(130,48,18,.92);
   body('M76 64Q82 30 115 34Q152 36 149 66Q144 94 111 90Q77 93 76 64Z',96,39,77,navy);
   finishFace(113,60,.8,'snake',3,[111,40,.68],[114,87,.59,1]);
 }
 function cap_O(){
   const ring='M80 13C165 13 172 148 80 148C-9 148 -9 13 80 13ZM80 69C53 69 55 108 80 108C105 108 107 69 80 69Z';
   shape(ring,fade(11,148,'#ffedac','#ffc369','#ce5b2a'),cocoa,3.3);
   const glazePath='M80 17C136 17 155 68 137 97Q128 105 123 93Q112 95 111 121Q100 135 91 114C107 108 117 60 80 62Q43 59 56 99Q44 116 38 96Q26 79 22 94C6 64 31 17 80 17Z';
   body(glazePath,63,40,94);
   for(const [x,y,c] of [[22,62,white],[101,23,white],[120,70,pale],[112,37,honey],[39,74,honey],[48,35,'#35ceb1'],[128,56,'#35ceb1'],[28,49,honey],[43,115,pale]]){
     at(x,y,x*8+motion*70,1,()=>line('M-4 0H4',c,4))
   }
   icing('M58 25Q73 18 91 25',3.3);paw(24,98-9*motion,21,.9);paw(134,98-9*motion,-21,.9);
   finishFace(80,44,.73,'pearl',0,[80,32,.56],[80,64,.55]);
 }
 function cap_P(){
   cord('M50 52L50 137',30);line('M46 91V130',snow,3);
   at(43,140,0,1,()=>boot(5,0,-1));
   body('M30 32C40 9 118 8 133 43Q155 105 64 97L34 96Z',60,32,100,navy);
   dot(102,57,24,glaze(93,45,36,white,'#b2f5ff','#61c8ef'),navy,2.5);
   icing('M87 48Q93 38 104 39',3.6);gleam(112,63,.71);
   bubble(136,32-11*motion,8);bubble(146,51-15*motion,4.5);
   shape('M27 44Q36 34 48 43Q64 30 73 46C88 91 11 98 27 44Z',snow,null);
   wing(30,95,13-13*motion,.61);
   finishFace(50,58,.65,'lucky',1,[50,35,.62],[51,83,.58]);
 }
 function cap_Q(){
   at(110,111,-44-5*motion,1,()=>{box(-12,-18,25,67,9,fade(-10,49,'#c57243','#6a3038'),cocoa);box(-14,-9,28,14,4,brass,cocoa);line('M-5 11V39','#fbb26b',3)});
   dot(67,69,56,enamel(45,37,115),cocoa,3.1);dot(67,69,49,null,'#fff9b1',3);
   dot(67,69,41,glaze(48,45,74,white,'#c9faffe8','#5cb9ee'),navy,3.1);
   icing('M32 49Q42 30 66 33',3.7);gleam(88,89-motion*12,.76,white);
   paw(18,81,30,.85);paw(115,77-motion*9,-25,.88);
   finishFace(67,63,.9,'peak',-5,[63,39,.7,-8],[69,95,.75,1]);
 }
 function cap_R(){
   at(81,85,-7*motion,1,()=>{cord('M-8 -10L45 44',23,-16,-22,115);boot(47,47,1,6)});
   cord('M40 45L40 134',27);boot(41,138,-1);
   dot(22,100,12,snow,bottom,2.2);
   for(const [x,a] of [[45,-53],[72,-13]])at(x,48,a+motion*7,1,()=>{disk(0,-17,11,24,pale,bottom,2.5);disk(0,-18,5,16,mid,null)});
   body('M27 62Q27 37 58 37C145 21 144 99 62 97Q22 98 27 62Z',60,39,87);
   disk(68,67,32,25,glaze(60,57,64,white,pale,mid),null);
   icing('M90 42Q113 44 115 57');paw(105,89-motion*9,-16,.83);
   for(let i=0;i<3;i++)line('M'+(7+4*i)+' '+(64+9*i)+'h10',deep,2);
   finishFace(67,64,.78,'cat',-4,[63,45,.67,-4],[66,90,.62]);
 }
 function cap_T(){
   body('M62 51H103Q94 86 107 128Q111 145 80 145Q51 145 55 122Q67 76 62 51Z',76,100,93);
   disk(81,98,28,36,glaze(70,87,59,snow,'#ffeaac','#e29853'),cocoa,2.3);
   wing(56,115,11*motion,.7);wing(106,115,-11*motion,.7,-1);
   at(80,62,-4*motion,1,()=>{
     disk(0,1,69,13,fade(-9,14,'#ffc88c','#b74932'),cocoa,2.8);
     body('M-71 1C-61 -65 51 -72 71 0Q42 10 0 4Q-49 10 -71 1Z',-19,-31,77,cocoa);
     for(const [x,y,r] of [[-49,-11,8],[-15,-26,13],[19,-15,8],[45,-9,6]])dot(x,y,r,snow,null);
     icing('M-45 -26Q-29 -39 -9 -40',3)
   });
   finishFace(81,96,.66,'lucky',0,[79,63,.77],[81,116,.57]);
 }
 function cap_U(){
   const u='M34 35V82C34 146 126 146 126 82V35';
   cord(u,38,28,48,135);
   mirror(n=>{
     box(15,19,38,31,6,fade(19,50,white,'#abc9eb','#6d7ba1'),navy);
     box(11,43,46,10,4,n?'#4891db':mid,navy,2);
     icing('M21 26H39');line('M28 35H40'+(n?'':'M34 29V41'),navy,3.4);
     at(50,73-10*motion,0,.9,()=>paw(0,0));
   });
   star(80,36+motion*15,1,brass,cocoa);gleam(67,57,.66,honey,cocoa);
   disk(80,107,34,27,enamel(72,87,69),null);
   finishFace(80,106,.78,'lucky',0,[80,82,.64],[80,127,.54]);
 }
 function cap_V(){
   mirror(()=>{
     at(65,94,17*motion,1,()=>{
       body('M5 13L-14 24Q-57 -28 -59 -73Q-47 -75 -40 -47Q-25 -59 -22 -30Q-10 -34 -8 -21Z',-41,-59,98,navy);
       line('M-40 -47L-23 -13M-22 -30L-14 -13',navy,2.2);icing('M-52 -67L-46 -50')
     });
   });
   shape('M42 91L80 148L118 91Z',fade(91,148,pale,deep),navy,3);
   body('M44 85Q43 54 80 57Q123 52 116 91L80 130Z',65,62,81,navy);
   shape('M49 73Q80 101 111 73Q112 108 80 121Q48 109 49 73Z',snow,null);
   shape('M71 96H89L80 108Z',brass,cocoa,1.7);
   finishFace(80,85,.8,'peak',0,[80,64,.72],[80,113,.61]);
 }
 function cap_W(){
   const w='M21 61Q24 104 52 129L80 83L110 129Q131 105 139 60';
   cord(w,23,58,54,108,navy);
   mirror(n=>{
     at(40,62,(n?-4:8)*motion,.99,()=>{
       body('M-28 12C-37 -8 -18 -38 17 -31Q4 -26 2 -19C40 -30 43 16 9 27Q-15 36 -28 12Z',-8,-12,62,navy);
       icing('M-22 -5Q-18 -17 -7 -20',3);
       if(n){
         line('M-17 -1q4 -6 8 0M6 -1q4 -6 8 0M-7 7q6 8 12 0',navy,2.6);disk(15,6,4,2,'#ff9290',null)
       }
     })
   });
   bubble(79,34-motion*12,5);bubble(94,20-motion*6,3);
   paw(77,79-6*motion,4,.75);
   finishFace(40,62,.61,'bee',-3,[41,42,.62,-4],[43,80,.57]);
 }
 function cap_X(){
   at(80,79,9*motion,1,()=>{
     const arms='M-7 -32C-60 -82 -86 -54 -37 -6Q-24 1 -39 12C-78 59 -51 77 -8 35Q0 25 12 39C62 83 81 48 37 5Q27 -2 45 -15C82 -64 49 -74 8 -34Q0 -26 -7 -32Z';
     body(arms,-16,-26,106,cocoa);
     for(let j=0;j<4;j++)at(0,0,j*90,1,()=>{line('M-44 -40L-29 -31',pale,4);spot(-46,-49,6,2,-15);dot(-36,-41,2.8,deep,null)});
     disk(0,1,37,33,glaze(-3,-3,52,pale,mid,'#ffffff00'),null)
   });
   finishFace(80,79,.83,'pearl');
 }
 function cap_Y(){
   mirror(n=>{
     const antler='M71 75Q36 63 26 22M36 44Q23 46 14 35M48 57L48 29';
     line(antler,cocoa,15);line(antler,fade(24,69,'#ffe4a1','#e99443'),10);
     leaf(28,25,.59,36+20*motion);
     at(50,75,24*motion,.88,()=>shape('M2 3Q-24 10 -36 -10Q-11 -20 2 3Z',mid,cocoa,2.6));
   });
   cord('M80 88V130',31);
   body('M43 74C45 42 116 47 117 78Q119 113 80 113Q42 111 43 74Z',67,56,79,cocoa);
   disk(80,91,23,16,snow,null);
   dot(50,72,3,snow,null);dot(111,72,3,snow,null);
   finishFace(80,80,.81,'cat',0,[80,59,.73],[80,108,.65]);
 }
 function cap_Z(){
   const z='M21 23L137 25L130 58L71 107L140 106L148 136H18L24 105L83 59L18 57L12 47Z';
   body(z,64,34,134,cocoa);icing('M24 29L99 30M50 103L98 68M29 125H112',3.5);
   shape('M98 100L117 100L109 113L150 102L126 141L127 126L92 133Z',brass,cocoa);
   line('M76 80L60 91M82 87L66 98',bottom,3);
   kittenEar(41,43,-30,.88);kittenEar(85,42,22,.88);
   disk(64,52,36,27,enamel(57,33,66),cocoa,2.6);disk(65,59,24,15,snow,null);
   gleam(19,88-10*motion,.78,honey,cocoa);gleam(136,76,.53,white,cocoa);
   finishFace(65,52,.76,'cat',-3,[64,35,.63],[64,76,.59]);
 }
 // Punctuation · all marks on a cap are parts of the same animal or object.
 function cap_Grave(){
   const tail='M69 103Q89 156 125 128Q146 107 133 81L126 67';
   line(tail,navy,11);line(tail,mid,6);
   at(127,67,-29+motion*14,1,()=>box(-8,-24,16,30,8,enamel(-6,-21,32),navy));
   const wave='M6 78C30 18 57 31 82 50Q115 79 146 35Q160 73 109 93Q91 98 83 118Q64 122 49 96Q26 65 6 90Z';
   body(wave,47,48,110,navy);icing('M16 72Q36 30 63 46M103 80Q126 80 137 59',3.3);
   shape('M21 73Q39 63 51 82Q73 108 99 91L83 114Q65 118 51 95Q36 75 21 78Z',snow,null);
   bubble(27,31-motion*10,6);bubble(41,18-motion*5,3.5);spot(111,68,4,2);
   finishFace(69,73,.78,'lucky',12,[66,52,.69,10],[65,96,.65,12]);
 }
 function cap_Minus(){
   at(79,112,2*motion,1,()=>{box(-71,-6,142,25,10,fade(-5,18,pale,mid,deep),cocoa);
     line('M-61 9H56','#af4a2e',2);icing('M-55 1L27 1',2)});
   shape('M20 87Q27 75 56 80Q68 87 80 75Q109 68 130 84Q151 104 132 111Q110 121 87 110Q74 104 59 111Q20 125 20 87Z',fade(75,119,'#fff6e6','#ff8a9c','#bc386a'),cocoa);
   at(79,73-7*motion,-5*motion,1,()=>{
     box(-56,-27,112,49,19,enamel(-25,-21,97),cocoa,3);
     icing('M-48 -9Q-44 -22 -26 -20H12');
     for(const [x,y,r] of [[-41,-5,5],[-31,13,4],[39,3,5],[33,-16,3],[-19,-15,3]])dot(x,y,r,'#944425',null);
     finishFace(0,-1,.74,'bee',0,[0,-22,.67],[0,21,.62]);
   });
   paw(26,99,11,.87);paw(133,96,-12,.87);
 }
 function cap_Equal(){
   line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',cocoa,15);line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',mid,9);
   box(36,53,87,73,23,glaze(66,69,75,snow,pale,mid),bottom);
   for(const y of [39,101]){
     box(13,y,134,26,9,fade(y,y+26,pale,mid,deep),cocoa);
     for(const x of [26,124])box(x,y-2,10,30,3,brass,cocoa,2);
     icing('M45 '+(y+6)+'h56')
   }
   at(80,125,8*motion,1,()=>{dot(0,0,21,awake?'#fff3a2':snow,cocoa);
     shape('M-5 -14H5V-5H14V5H5V14H-5V5H-14V-5H-5Z','#fa5d60',bottom,1.6)});
   wing(32,83,5*motion,.53);wing(129,83,-5*motion,.53,-1);
   finishFace(79,78,.78,'pearl',0,[79,49,.72],[80,98,.6]);
 }
 function cap_BracketL(){
   const book='M115 24H31V136H116';
   line(book,plum,30);line(book,deep,24);line(book,pale,13);
   for(const x of [109,122])at(x,80,-motion*6,1,()=>{
     shape('M0 -60Q-23 -59 -20 -31Q-16 -7 -37 0Q-17 6 -20 31Q-21 60 0 59L1 46Q-7 47 -6 28Q-4 10 -22 0Q-6 -8 -6 -28Q-7 -46 1 -46Z',fade(-60,60,'#fff6c5',white,'#fbad50'),plum,2)
   });
   for(const y of [35,116])box(16,y,32,8,2,brass,cocoa,1.8);
   wing(44,103,16*motion,.96);kittenEar(41,61,-11,.82);kittenEar(81,61,22,.89);
   body('M28 69Q31 41 66 46Q104 45 97 82Q94 107 60 103Q24 107 28 69Z',49,54,82);
   paw(61,117,0,.76);paw(91,115,0,.8);
   finishFace(63,73,.74,'snake',0,[64,53,.65],[63,98,.63]);
 }
 function cap_BracketR(){
   const handle='M95 40H141V129H94';
   line(handle,cocoa,20);line(handle,mid,14);line(handle,shine,3);
   shape('M51 86Q29 88 24 60L6 56Q11 117 51 109Z',fade(54,109,snow,mid,deep),cocoa);
   body('M51 47Q29 51 35 76Q43 87 24 109Q23 142 77 142Q117 140 114 112Q103 95 126 89Q103 83 112 62Q116 43 93 42Z',58,69,93,cocoa);
   shape('M45 50Q57 19 91 32Q109 37 111 53Z',fade(29,52,white,pale,mid),bottom);
   box(37,47,77,10,5,brass,cocoa,2);leaf(75,36,.68,64+20*motion);
   icing('M43 67L42 77M38 106Q26 128 54 132');
   pinwheel(72,119,.7,18*motion);line('M52 119H43M93 119H101',pale,3);
   if(awake)bubble(13,38-15*motion,5);
   finishFace(72,78,.77,'pearl',2,[73,52,.7],[73,101,.6]);
 }
 function cap_Backslash(){
   line('M124 17V145',mint,10);line('M124 17V145','#73b950',6);
   for(const y of [45,92,125])line('M119 '+y+'h10',pale,4);
   leaf(124,43,.9,64-17*motion);
   const bug='M30 29L104 130';
   cord(bug,32);
   for(let i=0;i<3;i++)at(61+19*i,73+25*i,-35,1,()=>{
     line('M-16 0Q0 5 16 0',bottom,3);line('M-14 -4H13',pale,2)
   });
   line('M39 43Q25 32 32 13M54 42Q43 24 58 15',mint,3.4);
   dot(32,13,5,brass,cocoa);dot(58,15,5,brass,cocoa);
   body('M16 63Q19 35 51 35Q91 36 88 71C86 100 9 95 16 63Z',33,49,78);
   line('M76 80Q102 85 121 69',mint,6);paw(121,68,3,.8);boot(102,143,1);
   finishFace(51,62,.78,'lucky',9,[54,43,.68,9],[53,84,.63,9]);
 }
 function cap_Semi(){
   at(83,122,-9*motion,1,()=>shape('M-13 -4Q2 17 -17 26Q14 31 21 -10Z',mid,navy,2.5));
   dot(82,109,28,enamel(77,96,63),navy);
   disk(80,107,18,16,snow,null);for(const y of [103,114])dot(81,y,3.2,navy,null);
   line('M58 112L26 78M35 87L23 86M104 110L134 79M125 89L139 88','#763a32',4);
   dot(78,47,35,glaze(71,31,60,white,pale,mid),navy,3.2);
   icing('M49 41Q55 21 71 20',3);
   for(const [x,y,r] of [[20,43,4],[119,21,5.5],[132,51,3]])dot(x,y+11*motion,r,snow,navy,1.5);
   finishFace(78,48,.76,'lucky',-3,[75,30,.55,-4],[78,76,.7]);
 }
 function cap_Quote(){
   for(const x of [48,106])at(x,43,-14+motion*14,1,()=>{
     body('M7 -30Q-8 -17 -3 -12Q18 -11 12 7C-5 28 -34 -12 7 -30Z',-5,-15,46);icing('M-10 -8Q-9 -14 -5 -17')
   });
   at(112,108,-22*motion,1,()=>{
     shape('M-13 -12Q32 -37 17 -12C52 -5 29 34 6 32Q24 15 1 16Z',fade(-21,31,pale,mid,deep),bottom)
   });
   body('M25 131Q38 116 32 92C17 27 116 24 118 84Q119 143 76 127Q60 149 25 131Z',70,65,95);
   spot(50,58,8,3,-35);wing(32,106,34,.58);wing(112,102,-20,.59,-1);
   finishFace(75,81,.9,'pearl',-8,[72,55,.71],[76,107,.73,-7]);
 }
 function cap_Slash(){
   at(85,111,7*motion,1,()=>body('M-22 17L46 -60Q66 -58 13 20Z',20,-42,91));
   cord('M43 47C59 5 130 38 84 75Q65 92 72 103',29,59,18,92,mint);
   for(let i=0;i<3;i++)at(73+i*11,32+i*2,15,.63,()=>shape('M-11 0L0 -29L14 1Z',brass,mint));
   body('M12 55Q19 30 50 34Q84 33 84 61Q86 88 49 83Q7 83 12 55Z',45,41,67,mint);
   disk(72,120,27,22,enamel(67,107,56),mint);disk(74,124,15,13,snow,null);
   boot(54,139,-1);boot(90,139);
   finishFace(49,58,.78,'snake',5,[47,38,.64],[61,85,.64,6]);
 }
 // Editing and modifier keys.
 function cap_Esc(){
   at(86,83,-8,1,()=>{
     disk(0,0,52,65,enamel(-19,-45,106),navy,3.3);disk(0,0,42,55,glaze(3,16,76,'#b7ebf9','#7d51bb','#261e56'),navy,2.7);
     icing('M-44 -18Q-35 -58 -3 -59',3.6);gleam(31,20,.68,snow);gleam(22,-34,.54,white);
   });
   at(55-5*motion,88+4*motion,-17-6*motion,1,()=>{
     for(const [x,a] of [[-9,-9],[12,20]])at(x,-12,a,1,()=>{disk(0,-23,10,27,snow,navy);disk(0,-24,5,19,'#ffb3ba',null)});
     body('M-32 10Q-27 -30 10 -26Q33 -26 36 -4Q41 33 6 37Q-33 48 -32 10Z',-15,-15,67,navy);
     disk(1,6,28,22,snow,null);paw(-20,34,-8,.93);paw(31,31,-6,.97);
   });
   at(109,47,-34,1,()=>{shape('M-17 -7H1V-18L25 0L1 18V8H-17Z',brass,cocoa,2.4);icing('M4 -9L15 0',1.8)});
   finishFace(57-5*motion,90+4*motion,.75,'cat',-12,[48-5*motion,64+4*motion,.66,-14],[61-5*motion,113+4*motion,.65,-12]);
 }
 function cap_Backspace(){
   const croc='M9 81L46 34H137Q146 34 146 47V114Q146 124 135 124H51Z';
   body(croc,56,49,118,mint);layer(croc,()=>{
     shape('M115 28H154V133H98Z','#ffac9f',null);line('M117 29L100 128',mint,3);
     shape('M10 81L70 105L18 112Z',mint,null);
     for(const x of [27,43,59])at(x,86+(x-27)*.42,19,1,()=>shape('M-6 -1H6L0 10Z',snow,mint,1.2));
     icing('M44 46L20 78M108 42H133',3.6);
     line('M117 62L136 85M136 62L117 85',snow,5)
   });
   for(const x of [49,71,93])at(x,38,0,1,()=>shape('M-9 0Q-2 -28 10 0Z',pale,mint,2.1));
   for(let i=0;i<4;i++)at(53+i*24,133-8*motion,i*22,1,()=>box(-5,-2,11,4,2,mid,mint,1));
   paw(65,121,3,.88);paw(115,121,3,.89);
   finishFace(74,62,.83,'peak',0,[71,38,.68],[77,89,.68]);
 }
 function cap_Tab(){
   body('M13 45H73V25L117 71L73 115V93H14Q7 66 13 45Z',46,46,118);
   line('M18 55H76L77 49M24 66H43',snow,3.3);
   line('M139 27V130',navy,15);line('M139 27V130',mid,9);
   shape('M12 128Q37 116 59 117Q80 115 78 84Q103 81 122 93Q148 138 12 128Z',fade(89,132,pale,mid,deep),bottom,2.7);
   dot(48,94,35,enamel(39,77,79),cocoa,3);
   line('M44 94Q51 85 58 93Q65 111 45 112Q21 111 25 84Q39 56 68 82',bottom,4);
   icing('M24 78Q34 63 51 66');
   for(const x of [86,114]){
     line('M'+x+' 73l'+(motion*6)+' -29',cocoa,4);
     dot(x+motion*6,44,6.4,brass,cocoa,2)
   }
   disk(102,83,30,28,enamel(89,65,68),bottom);finishFace(102,81,.68,'lucky',4,[104,62,.61],[100,105,.58]);
 }
 function cap_CapsLock(){
   const tower='M49 115L55 68L17 69L80 10L143 69H106L111 115Z';
   body(tower,63,32,105,cocoa);
   layer(tower,()=>{line('M30 63L80 16L130 63','#fb7629',10);icing('M53 49L82 22',3.4);line('M48 70H110',bottom,3)});
   box(29,125,102,20,7,fade(123,145,pale,mid,deep),cocoa);box(42,131,76,8,4,awake?snow:'#fc9734',cocoa,1.6);
   for(const x of [12,148])at(x,47-9*motion,0,.73,()=>gleam(0,0,1,brass,cocoa));
   disk(80,75,33,29,glaze(70,56,58,white,pale,mid),cocoa);
   paw(46,99,-26,.8);paw(114,99,18,.8);finishFace(80,75,.74,'peak',0,[80,52,.7],[80,100,.61]);
 }
 function cap_Enter(){
   const bent='M107 19H142V116H65V145L10 98L65 51V80H107Z';
   body(bent,114,46,118,navy);
   icing('M114 69V26H134M22 98L55 68',3.3);
   at(125,39,9*motion,1,()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
   wing(62,70,9+motion*24,1.18);wing(106,85,12-16*motion,.93,-1);
   disk(79,81,34,30,glaze(68,67,69,white,pale,mid),navy,2.8);
   shape('M73 89L79 101L87 89Z',brass,cocoa,1.7);
   finishFace(79,78,.74,'lucky',-5,[75,57,.7,-6],[80,103,.62]);
 }
 function cap_Shift(){
   at(80,113,0,.86+.22*motion,()=>{
     shape('M-20 0Q-23 13 0 39Q25 15 20 1Z',fade(1,37,'#f55628','#ffb910'),cocoa);
     shape('M-13 0Q-7 16 0 27Q10 16 12 0Z','#fffa90',null)
   });
   const rocket='M80 10Q114 38 146 81H112V115H48V81H14Q39 43 80 10Z';
   body(rocket,56,45,104,cocoa);
   layer(rocket,()=>{shape('M42 110L62 35L99 36L121 114Z',snow,null);
     icing('M32 65Q54 35 74 21',3.5);line('M48 111H114',deep,6)});
   disk(80,68,34,31,glaze(69,52,61,white,'#a7edff','#549dfe'),navy,3);icing('M53 61Q57 48 76 44',2.6);
   for(const x of [34,127])gleam(x,111+motion*10,.8,honey,cocoa);
   finishFace(80,69,.75,'peak',0,[80,44,.66],[80,98,.68]);
 }
 function cap_Fn(){
   const ring='M12 123C-3 97 111 13 143 31Q170 55 63 120Q26 138 12 123Z';
   line(ring,navy,11);line(ring,brass,7);
   dot(80,80,56,enamel(55,45,112),navy,3.1);
   disk(80,80,29,55,null,deep,2.5);
   line('M35 49Q80 73 125 49M32 108Q82 86 129 108','#2348979c',3);
   icing('M33 66Q42 33 79 30',3.4);
   shape('M41 77Q38 58 69 52Q116 45 119 79Q114 101 80 99Q43 98 41 77Z','#a0f9ffac',null);
   const orbit='M12 123Q29 144 93 99Q153 56 145 35';
   line(orbit,navy,11);line(orbit,brass,6);
   at(99+31*motion,95-24*motion,12+motion*45,1,()=>star(0,0,1.26,honey,cocoa));
   jewel(33,31,11,'#9eff90');gleam(117,125,.61,snow,navy);
   finishFace(79,73,.85,'lucky',-9,[76,48,.76,-10],[82,97,.65,-9]);
 }
 function cap_Control(){
   line('M67 93Q106 104 72 120T'+(75+motion*18)+' 147',bottom,3.1);
   for(const [x,y] of [[80,114],[62,128],[79+motion*11,143]])at(x,y,25*motion,.56,()=>{shape('M0 0L-16 -10V11L16 -11V10Z',mid,cocoa);dot(0,0,4,deep,cocoa)});
   body('M10 84L80 15L150 84L127 107L80 62L33 107Z',44,46,113,cocoa);
   layer('M10 84L80 15L150 84L127 107L80 62L33 107Z',()=>{
     for(const x of [0,1])at(80,16,x?44:-44,1,()=>{line('M0 18V82','#f66d4c',17);line('M0 21V68',pale,3)})
   });
   shape('M45 65L79 41L114 65L80 99Z',fade(42,99,pale,mid,deep),bottom);
   paw(31,98,8,.8);paw(129,98,-6,.8);
   finishFace(80,63,.74,'peak',0,[80,40,.69],[80,87,.6]);
 }
 function cap_Option(){
   const track='M18 41H53L105 123H142M99 41H140';
   line(track,navy,24);line(track,enamel(43,33,143),18);line(track,shine,3);
   for(const x of [103,116,129])line('M'+x+' 34v14',navy,2);
   at(76+11*motion,79+15*motion,22,1,()=>{
     for(const x of [-20,20]){dot(x,27,12,navy,ink,2.2);dot(x,27,6,brass,cocoa,1.8)}
     box(-40,-26,80,48,18,enamel(-8,-20,76),navy,3);
     box(-30,-20,60,30,13,snow,navy,1.8);icing('M-31 13H18',2)
   });
   gleam(127,84-11*motion,.67,brass,cocoa);
   finishFace(78+11*motion,74+15*motion,.71,'lucky',18,[85+11*motion,53+15*motion,.63,17],[69+11*motion,95+15*motion,.63,17]);
 }
 function cap_Win(){
   at(80,79,38*motion,1,()=>{
     for(let n=0;n<4;n++)at(0,0,90*n,1,()=>{
       const sail='M-5 -6L-60 -9Q-70 -59 -12 -63Q5 -45 -5 -6Z';
       shape(sail,glaze(-33,-53,55,snow,n%2?pale:mid,n%2?mid:deep),navy,3);
       shape('M-6 -6L-60 -9Q-29 -16 -12 -63Z',n%2?mid:deep,navy,1.8);
       icing('M-55 -27Q-50 -47 -28 -54',2.4);spot(-41,-30,4,2,-44)
     })
   });
   dot(80,79,36,brass,navy,3);dot(80,79,30,enamel(71,66,61),navy,2.3);
   finishFace(80,78,.72,'lucky',0,[79,56,.65],[80,99,.59]);
 }
 function cap_Alt(){
   at(109,76,14*motion,1,()=>{
     body('M-4 6L23 -31H39L32 2L42 24H28Z',13,-21,72,cocoa);
     line('M29 -23L26 -4',snow,2.4)
   });
   line('M50 97L57 126M104 97L98 126',cocoa,4);
   box(45,119,67,17,7,brass,cocoa);for(const x of [62,94])dot(x,128,6,navy,cocoa,1.6);
   const balloon='M10 76Q10 33 63 29Q120 21 132 74Q104 117 57 108Q13 103 10 76Z';
   body(balloon,48,49,98,cocoa);
   layer(balloon,()=>{line('M14 81Q50 30 128 55',pale,6);line('M12 81Q69 121 133 67',deep,10);
     line('M51 29Q27 62 41 106M90 28Q107 56 100 106','#a733564e',2.4);icing('M26 52Q47 30 80 36',3.6)});
   wing(113,93,28-motion*17,.78,-1);
   finishFace(68,68,.9,'cloud',-3,[65,42,.72,-7],[67,96,.7,-3]);
 }
 function cap_Delete(){
   at(48,98,-13*motion,1,()=>{body('M3 12Q-14 30 -38 22Q-24 5 -31 -22Q-5 -30 9 -11Z',-13,-9,46,navy);icing('M-20 -15L-10 -12')});
   const shark='M29 80L47 50L51 22Q82 19 97 44Q127 37 150 81L108 124Q40 128 29 80Z';
   body(shark,65,55,106,navy);
   layer(shark,()=>{
     shape('M21 87Q75 118 155 70L119 136H48Z',fade(86,130,snow,'#90ddff'),null);
     shape('M150 81L105 93L122 116Z',navy,null);
     for(let j=0;j<3;j++)at(117+j*11,91-j*3,-13,.85,()=>shape('M-7 0L0 10L7 0Z',snow,navy,1.7));
     icing('M53 38V28L66 30M99 49Q122 45 134 64',2.9)
   });
   wing(71,109,-12*motion,.82);
   line('M78 129L92 143M92 129L78 143',deep,4);
   finishFace(88,71,.83,'peak',-3,[84,48,.7,-4],[85,99,.65,-5]);
 }
 function cap_Clear(){
   const soap='M25 43Q36 16 60 32Q76 12 97 33Q123 26 128 53Q150 63 132 91Q147 114 119 123Q105 146 79 132Q56 150 41 127Q11 124 22 100Q5 84 19 71Q7 54 25 43Z';
   body(soap,58,47,122,cocoa);
   for(const [x,y,r] of [[28,58,4],[114,50,6],[116,69,2.5],[35,100,6],[104,128,3],[60,41,4],[125,101,4]]){
     dot(x,y,r+1.5,'#fff8cd',null);dot(x,y-1,r,'#c77e28',null)
   }
   line('M53 48Q64 20 101 38',shine,3);
   at(81,111,16*motion,.79,()=>{
     line('M-19 -14L17 14M-18 14L18 -14',navy,11);line('M-19 -14L17 14M-18 14L18 -14',snow,7)
   });
   for(const [x,y,k] of [[132,35,10],[109,19,5],[24,32,9],[11,52,5]])bubble(x,y-motion*8,k);
   paw(40,122,-5,.91);paw(116,116-12*motion,5,.91);
   finishFace(75,70,.9,'cat',4,[75,46,.73,3],[76,95,.69,3]);
 }

function cap_Digit0(){
  at(108,128,-9*motion,1,()=>{
    p.translate(-108,-128);
    const tail='M105 134C128 116 135 66 117 31C114 24 123 19 129 27C152 60 151 114 121 141Q111 146 104 139Z';
    shape(tail,fade(24,144,'#e6ab78','#ba6c45','#7e3f31'),cocoa,3);
    layer(tail,()=>{line('M124 31C142 62 141 107 119 132','#ffe9c68a',4);icing('M127 36C140 56 142 78 137 98',2.8)});
  });
  const ring='M66 23C102 23 114 54 114 86C114 119 101 144 66 144C31 144 18 119 18 86C18 54 30 23 66 23Z';
  shape(ring,enamel(48,46,108),cocoa,3.2);
  layer(ring,()=>{
    shape('M16 108Q66 138 116 108L116 148H16Z','#7c1a383a',null);
    for(const s of ['M25 46L49 58L41 72L16 62Z','M107 46L83 58L91 72L116 62Z','M17 104L42 96L49 112L26 125Z','M115 104L90 96L83 112L106 125Z'])shape(s,fade(42,126,snow,'#ffdfbd'),cocoa,2);
    icing('M36 37Q52 26 74 28M26 78Q25 94 31 106',3.4);spot(90,36,5,2.3,25);
  });
  line('M16 74Q11 85 16 96M116 74Q121 85 116 96',cocoa,7.4);line('M16 74Q11 85 16 96M116 74Q121 85 116 96','#ffe6a8',3.4);
  disk(66,111,20,15,null,cocoa,3.2);p.save();p.globalCompositeOperation='destination-out';disk(66,111,18.3,13.3,white,null);p.restore();
  shape('M20 140Q44 134 66 141Q88 147 112 139Q96 151 66 151Q36 151 20 140Z',fade(135,151,'#d2ffff','#44c9eb'),navy,2.2);
  for(const [x,y] of [[43,44],[89,42]]){dot(x,y,8.5,'#c98356',cocoa,2.5);dot(x,y,4.3,'#ffbfa8',null)}
  const head='M36 62C36 39 96 39 96 62C96 84 82 90 66 90C50 90 36 84 36 62Z';
  shape(head,glaze(56,48,48,'#f5c798','#cf8555','#99533a'),cocoa,2.8);
  layer(head,()=>{disk(66,66,26,20,fade(46,86,white,snow,'#ffe7c4'),null);spot(54,44,5,2.2,-16)});
  for(const [x,y,a] of [[44,88-9*motion,-14-16*motion],[88,86-12*motion,14+20*motion]])at(x,y,a,1,()=>{disk(0,0,9.5,6.5,fade(-6,7,'#d99566','#99533a'),cocoa,2.2);line('M-3 1V4M2 1V4',cocoa,1.4)});
  bubble(136,46-12*motion,4.5+1.5*motion);bubble(145,62-9*motion,3+motion);if(awake)bubble(22,34-10*motion,3.8);
  portrait(66,62,.77,-3,'lucky');dress([66,40,.64,-3],[66,84,.62,-3]);
}
function cap_F1(){
  gleam(24,34-9*motion,.62+.25*motion,'#fff7a8',navy);gleam(138,42-11*motion,.68+.26*motion,white,navy);
  if(awake)star(135,95-12*motion,.72,brass,navy);
  at(123,82-10*motion,-18-26*motion,1,()=>{
    shape('M-6 -4Q8 -12 14 0Q9 12 -6 6Z',fade(-10,10,'#fff9cc','#ffcb57'),navy,2.3);spot(3,-2,3,1.5,-20);
  });
  const hook='M25 56C23 26 56 15 84 17C119 19 132 45 126 71C122 89 106 96 93 102L91 114Q80 119 69 114L68 97C56 91 51 82 52 67C53 54 47 50 41 58Q35 67 27 63Q24 61 25 56Z';
  shape(hook,enamel(68,42,104),navy,3.2);
  layer(hook,()=>{
    shape('M46 92Q84 110 128 84L124 122H48Z','#7a2e1640',null);
    shape('M22 22Q84 12 130 34L126 14H22Z','#34306e52',null);
    disk(84,66,31,25,glaze(80,58,36+6*motion,white,snow,'#fff6c7','#ffd66b'),navy,2.2);
    line('M60 48Q55 66 62 84M108 48Q113 66 106 84','#e89d387a',2.2);
    icing('M33 44Q44 25 76 23M114 40Q121 52 119 66',3.4);spot(34,54,4,2.2,-30);
  });
  line('M32 62v6',navy,2);dot(32,71+2*motion,4.2,brass,navy,1.8);
  box(65,106,30,10,4,brass,navy,2.3);dot(80,111,3,'#fff9d6',navy,1.5);
  const oy=137-6*motion;
  dot(80,oy,13.5,glaze(76,oy-4,16,white,'#fff9c4',mid,deep),navy,2.8);
  gleam(80,oy,.58+.22*motion,white);spot(75,oy-5,3.6,2,-35);
  portrait(84,65,.76,3,'bee');dress([84,43,.64,3],[84,87,.64,3]);
}
function cap_Num0(){
  dot(124,33-5*motion,7+1.4*motion,fade(22,42,white,'#dff8ff'),navy,2);
  dot(136,24-5*motion,7.5+motion,white,navy,2.2);dot(136,24-5*motion,2.8+.7*motion,'#c8f0ff',navy,1.5);
  if(awake)dot(114,22-6*motion,5.2,white,navy,1.8);
  shape('M114 36H134L129 44V58H119V44Z',fade(36,58,'#52607c','#252c44'),ink,2.5);box(112,34,24,6,3,brass,'#713d26',2);
  shape('M127 109H141L151 128H126Z',fade(109,128,'#ff786e','#c93349'),ink,2.5);line('M133 111L138 126M139 111L145 126','#ffd27a',2);
  const body='M14 86C14 53 38 41 80 42C122 43 144 56 144 86C144 115 122 126 80 126C38 126 14 117 14 86Z';
  shape(body,enamel(56,54,114),mint,3.2);
  layer(body,()=>{
    shape('M10 105H148V130H10Z',fade(105,128,'#df4455','#871f37'),null);line('M12 105H146',brass,4.2);
    line('M32 46Q26 76 31 104M114 46Q122 76 116 104',brass,5);line('M32 46Q26 76 31 104M114 46Q122 76 116 104','#7b4322',1.4);
    icing('M34 52Q68 45 108 50M126 60Q136 68 136 82',3.4);spot(124,56,5,2.3,24);
  });
  disk(72,78,37,32,brass,'#713d26',2.8);
  disk(72,78,30.5,26,glaze(66,68,36,white,snow,'#fff4cf','#ffdba8'),mint,2.3);
  dot(24,78,6.5,'#d6f9ff','#713d26',2);dot(22,76,2,white,null);
  disk(142,82,6,9,fade(74,90,'#fffcd4','#ffbd38'),ink,2.3);if(awake)gleam(147,82,.55+.18*motion,'#fff8a8','#8a4a1d');
  for(const x of [38,72,106]){
    dot(x,128,14.5,fade(114,142,'#ff736a','#c42e48','#6e1934'),ink,2.6);
    at(x,128,45*motion,1,()=>{line('M-9 0H9M0 -9V9','#ffd77a',2.2);dot(0,0,4.8,brass,'#713d26',1.8)});
  }
  const a=motion*2.1,rx=4.5*Math.sin(a),ry=-2.8*(1-Math.cos(a));
  line(`M${38+rx} ${128+ry}H${106+rx}`,'#713d26',7);line(`M${38+rx} ${128+ry}H${106+rx}`,brass,3.6);
  portrait(72,78,.77,-2,'peak');dress([72,56,.65,-2],[72,100,.65,-2]);
}
function cap_Up(){
  mirror(()=>line(`M42 ${126-14*motion}Q39 ${113-14*motion} 46 ${102-14*motion}`,'#8de6ff',3));
  gleam(32,108-18*motion,.52+.24*motion,'#fff7a8',navy);gleam(128,118-20*motion,.58+.25*motion,white,navy);
  const tail='M65 80H95L91 141L80 152L69 141Z';
  shape(tail,enamel(74,96,68),navy,3);
  layer(tail,()=>{
    shape('M80 80H96V154H80Z','#1b357536',null);shape('M64 80H80V154H64Z','#ffffff42',null);
    line('M71 134L80 125L89 134M73 142L80 135L87 142','#ffe68c',2.4);
    line('M80 84V149',navy,1.7);icing('M74 92L72 132',2.6);
  });
  mirror(()=>at(58,56,13*motion,1,()=>{
    p.translate(-58,-56);
    shape('M66 30L35 54L15 81Q13 85 19 86L66 86Z',enamel(42,54,64),navy,3);
    shape('M17 83L56 64L65 85Z',fade(64,86,pale,mid,deep),navy,1.8);
    line('M25 77L54 48','#ffffffb5',2.6);icing('M37 56L23 73',2.8);
  }));
  const core='M80 12L108 48L102 86L80 95L58 86L52 48Z';
  shape(core,enamel(68,36,78),navy,3.1);
  layer(core,()=>{
    shape('M80 10L92 28L80 34L68 28Z',fade(12,34,'#ffaf87','#f0526c'),navy,2);dot(80,24,2.8,'#fff7cc',null);
    shape('M80 34L107 52L101 86L80 94L59 86L53 52Z',glaze(74,56,42,white,snow,'#eef9ff'),navy,2);
    icing('M62 42L75 24M58 55L62 74',2.9);spot(94,45,4.2,2,32);
  });
  shape('M75 84L80 91L85 84Z',brass,'#8a4c20',1.6);
  portrait(80,62,.77,0,'pearl');dress([80,40,.64,0],[80,84,.64,0]);
}


function cap_F2(){
  at(25,90,-18,1,()=>{
    box(-10,-14,20,28,5,fade(-14,14,'#ffcf91','#d97d48'),cocoa,2.3);
    box(-12,-16,24,6,3,brass,cocoa,2);box(-12,10,24,6,3,brass,cocoa,2);
    line('M-8 -5H8M-8 0H8M-8 5H8','#ff6a78',2.2);
  });
  at(112,86,-14*motion,1,()=>{
    shape('M-4 2Q14 -14 36 -18L40 2Q18 6 -2 14Z',fade(-16,12,snow,'#ffe7ba'),cocoa,2.5);
    line('M6 -1Q19 -8 31 -10M8 5Q20 0 32 -3','#d47852',1.8);dot(31,-8,2.6,mid,cocoa,1.5);
  });
  const nib='M46 98L37 115Q52 132 80 147Q108 132 123 115L114 98Z';
  shape(nib,brass,cocoa,3);
  layer(nib,()=>{shape('M80 96H126V150H80Z','#d97d1d44',null);icing('M47 115Q59 129 76 141',2.6)});
  line('M80 119V146',ink,2.3);dot(80,117,4.2,ink,cocoa,1.8);dot(80,149,3+1.2*motion,deep,ink,1.7);
  const body='M33 78C31 39 54 27 80 27C106 27 129 39 127 78Q134 100 116 106Q98 112 80 104Q62 112 44 106Q26 100 33 78Z';
  shape(body,enamel(60,40,94),ink,3.1);
  layer(body,()=>{shape('M26 86Q80 102 134 86L132 116H28Z','#23144a38',null);icing('M42 54Q50 37 74 35',3.4);spot(92,37,5,2.2,14)});
  shape('M46 94Q62 111 80 99Q98 111 114 94Q98 103 80 94Q62 103 46 94Z',brass,cocoa,2.1);
  disk(78,68,31,25,glaze(70,58,34,white,snow,'#f6edff',pale),ink,2.5);spot(59,54,4.5,2.2,-25,white);
  dot(42,88,6.5,fade(82,94,pale,mid),ink,2.2);dot(114,88-3*motion,6.5,fade(82,94,pale,mid),ink,2.2);
  if(awake)gleam(144,50-8*motion,.6+.3*motion,honey,cocoa);
  portrait(78,68,.77,-3,'pearl');dress([78,46,.66,-3],[78,91,.64,-2]);
}
function cap_F3(){
  for(const [x,y,d] of [[24,102,'M0 0Q-11 9 -10 21'],[34,113,'M0 0Q-12 13 -8 27'],[48,119,'M0 0Q-8 14 -3 25'],[84,119,'M0 0Q8 14 3 25'],[98,113,'M0 0Q12 13 8 27'],[108,102,'M0 0Q11 9 10 21']])
    at(x,y,0,1,()=>{line(d,cocoa,9.5);line(d,mid,4.2)});
  at(28,84,12*motion,1,()=>{
    line('M8 4Q-2 0 -5 -9',cocoa,9);line('M8 4Q-2 0 -5 -9',mid,4);
    shape('M-4 -6C-15 -11 -14 -25 -5 -28Q-6 -19 -1 -17Q1 -26 8 -23C13 -16 6 -6 -4 -6Z',fade(-28,-6,pale,mid,deep),cocoa,2.5);icing('M-10 -18Q-9 -23 -5 -24',2);
  });
  const shell='M19 88Q14 74 26 67C35 50 51 47 68 47C86 47 102 51 110 67Q122 74 116 89C114 121 92 128 68 128C43 128 21 121 19 88Z';
  shape(shell,enamel(48,60,92),cocoa,3.2);
  layer(shell,()=>{
    shape('M16 104Q68 118 120 104L118 134H18Z','#7d173445',null);
    icing('M32 68Q42 54 62 53',3.4);spot(82,55,5,2.2,12);for(const x of [31,104])dot(x,80,3.2,'#fff3c990',null);
  });
  disk(66,89,33,24,glaze(58,80,36,white,snow,'#ffe8cc',pale),cocoa,2.3);
  at(96,76,-26,1,()=>{
    const ext=6*motion;
    box(-4,-6,26,12,4,brass,cocoa,2.4);box(16+ext,-8,26,16,5,fade(-8,8,'#fff3b0','#e89835','#9e4c28'),cocoa,2.5);
    box(39+ext,-11,10,22,4,brass,cocoa,2.5);disk(48+ext,0,4,10,fade(-10,10,'#e8ffff','#5ce6ff','#2c83cc'),navy,2.1);
    icing('M20 -4H'+(36+ext),2.3);shape('M-2 3Q8 -5 16 4Q12 15 0 13Q-6 10 -2 3Z',fade(-4,14,pale,mid,deep),cocoa,2.4);
    if(awake)gleam(55+ext,-9,.65+.3*motion,white,navy);
  });
  portrait(66,89,.76,-4,'bee');dress([65,67,.66,-4],[67,111,.64,-3]);
}
function cap_F4(){
  box(22,139,112,11,5,fade(139,150,'#ffe9b3','#c9884c','#7c4234'),cocoa,2.6);
  const arch='M34 140V60C34 22 60 15 80 15C100 15 126 22 126 60V140Z';
  shape(arch,fade(16,140,'#1e1645','#3c2473','#6a3b96'),ink,3.1);
  layer(arch,()=>{
    shape('M84 14Q104 38 128 32V14Z','#ff6c8a',plum,2.2);
    star(106,56,.68,'#fff49c',cocoa);gleam(114,88-8*motion,.6+.25*motion,white);dot(98,112,2.6,'#aef6ff',null);
  });
  dot(80,14,5,brass,cocoa,2);
  const wing='M122 44L'+(141+7*motion)+' '+(52-5*motion)+'V'+(132-4*motion)+'L122 140Z';
  shape(wing,fade(44,140,pale,mid,deep),navy,2.8);
  line('M127 64L'+(136+5*motion)+' '+(68-3*motion)+'V118L127 123Z',shine,2);
  const door='M26 142L20 56C20 31 44 25 64 26L92 34L94 136Z';
  shape(door,enamel(44,44,104),navy,3.2);
  layer(door,()=>{
    shape('M16 112Q56 124 98 110L98 148H16Z','#1b256642',null);
    icing('M28 58C29 40 44 34 62 34',3.3);line('M32 104L84 102V128L34 130Z','#ffffff66',2.1);
  });
  for(const y of [54,114])box(19,y,10,9,3,brass,cocoa,2);
  dot(85,94-2*motion,5.2,brass,cocoa,2.1);spot(83,92-2*motion,1.8,1.1);
  shape('M36 74C36 48 88 48 88 74C88 97 36 97 36 74Z',glaze(56,64,34,white,snow,'#e6f2ff',pale),navy,2.4);
  if(awake)star(110,44-8*motion,.65+.25*motion,honey,cocoa);
  portrait(62,74,.74,3,'cloud');dress([63,52,.64,3],[62,96,.62,2]);
}
function cap_F5(){
  const loop='M104 64C144 76 144 138 82 145C28 151 9 102 27 64L48 73C35 101 51 124 81 121C114 118 117 85 95 79Z';
  shape(loop,enamel(52,58,108),mint,3.2);
  layer(loop,()=>{
    shape('M41 78C34 114 66 134 102 122C68 142 26 119 36 74Z',fade(80,136,'#fff8c4','#95f5d6'),null);
    line('M46 118L54 110M66 129L70 119M91 129L87 119M114 117L105 111','#218f8a',2.2);
    icing('M127 98C125 120 105 136 80 138M25 94Q26 116 44 130',3);
  });
  at(80,82,10*motion,1,()=>{
    p.translate(-80,-82);
    shape('M24 72Q21 53 33 41L20 33Q41 24 60 32Q53 49 47 62L40 51Q38 61 44 74Z',gradient(20,28,60,68,'#e8ffff','#5cf2e6','#26b8c4'),mint,2.9);
    icing('M29 36Q42 31 53 34',2.6);
  });
  shape('M127 96Q148 102 138 118Q145 129 124 132Q131 116 127 96Z',fade(96,132,'#fff3a3','#62f0d9'),mint,2.4);
  line('M112 45Q126 36 131 24M122 37L135 35',cocoa,5.6);line('M112 45Q126 36 131 24M122 37L135 35',brass,2.6);
  const head='M66 64C67 39 116 37 126 60Q134 73 121 83C108 92 73 91 67 76Z';
  shape(head,enamel(82,46,60),mint,3.1);
  layer(head,()=>{
    shape('M64 62Q94 46 128 62L126 92H64Z',glaze(94,68,36,white,'#e8fff9','#b6f7ea'),null);
    icing('M76 49Q90 42 106 46',2.8);
  });
  line('M69 72Q56 76 53 68M124 72Q139 74 143 65',mint,2.3);
  bubble(80,104-6*motion,4.5+1.5*motion);bubble(66,94-4*motion,3);if(awake)bubble(34,20-4*motion,4);
  portrait(95,66,.74,5,'snake');dress([96,44,.64,5],[95,88,.62,4]);
}
function cap_F6(){
  const lift=8*motion;
  disk(80,148,54-8*motion,5.5,'#2621392e',null);
  for(const [x,top,bot] of [[62,120-lift,146],[112,110-1.3*lift,142]]){
    const m1=top+(bot-top)*.33,m2=top+(bot-top)*.67,coil=`M${x-14} ${top}L${x+14} ${m1}L${x-14} ${m2}L${x+14} ${bot}`;
    line(coil,cocoa,7.6);line(coil,brass,3.6);box(x-16,bot-3,32,6,3,fade(bot-3,bot+3,'#85555a','#3e273d'),ink,2.2);
  }
  at(0,-1.3*lift,0,1,()=>{
    shape('M88 64Q90 54 114 55Q125 56 124 84Q148 86 149 102Q149 112 134 113H92Q84 112 86 98Z',fade(56,114,pale,mid,deep,bottom),cocoa,2.9);
    box(85,106,65,9,4,'#4a3048',ink,2.2);box(85,53,42,13,6,fade(53,66,snow,'#ffe0a8'),cocoa,2.3);
    shape('M124 72Q143 60 147 68Q142 78 124 81Z',brass,cocoa,2.1);icing('M95 72V96M134 94Q142 96 143 102',2.5);
  });
  at(0,-lift,0,1,()=>{
    const lboot='M44 46Q68 41 96 48L98 106Q98 119 86 120H30C12 120 13 96 34 94L42 89Z';
    shape(lboot,enamel(50,52,88),cocoa,3.2);
    layer(lboot,()=>{shape('M14 104Q56 114 102 102L102 126H14Z','#7a232b45',null);icing('M24 103Q28 97 38 97M88 58V94',3.1)});
    box(16,113,84,10,5,'#452c44',ink,2.4);shape('M40 42Q68 35 100 44Q103 55 96 57Q68 50 41 55Q36 52 40 42Z',fade(38,57,snow,'#ffdf9e'),cocoa,2.4);
    shape('M40 76C40 52 94 52 94 76C94 98 40 98 40 76Z',glaze(62,68,34,white,snow,'#fff0cc',pale),cocoa,2.3);
    line('M36 96H48M34 102H46','#fff0a6',2.8);shape('M42 74Q22 61 18 70Q24 80 41 83Z',brass,cocoa,2.1);
  });
  if(awake){star(24,132-8*motion,.68,honey,cocoa);gleam(140,124-10*motion,.65,white,cocoa)}
  portrait(68,76-lift,.75,-6,'peak');dress([68,54-lift,.65,-6],[68,98-lift,.64,-5]);
}
function cap_F7(){
  at(80,134,12*motion,1,()=>shape('M-5 0H5V19L0 14L-5 19Z',fade(0,19,'#ff7a8a','#b52b4a'),plum,2));
  shape('M12 118Q46 106 80 124Q114 106 148 118L142 138Q110 128 80 142Q50 128 18 138Z',fade(112,142,'#8f4a6b','#4f2447'),ink,2.9);
  shape('M17 110Q48 96 80 116Q112 96 143 110L138 130Q109 118 80 134Q51 118 22 130Z',fade(100,134,white,snow,'#f5dec0'),cocoa,2.6);
  line('M29 115Q49 109 67 118M27 122Q48 116 66 125M94 118Q112 109 131 115M95 125Q113 116 133 122','#c49a7c',1.9);
  line('M113 118L117 122L126 111','#e83b55',2.6);
  at(102,86,-15*motion,1,()=>{
    shape('M-4 8C16 -14 34 -42 42 -68C48 -46 38 -14 16 4Q6 12 -4 8Z',fade(-68,10,white,snow,'#ffe8b8'),cocoa,2.6);
    shape('M34 -46L42 -68Q45 -57 41 -44Z',ink,null);
    line('M-6 12Q18 -18 40 -62','#d19552',2.1);line('M21 -26L30 -24M27 -39L35 -37',cocoa,1.8);
    icing('M12 -22Q24 -40 33 -56',2.2);
  });
  shape('M42 84L17 75Q13 85 26 93L19 99Q33 104 44 96Z',fade(75,103,mid,deep,bottom),mint,2.6);
  const bird='M38 74C38 38 61 32 77 32C94 32 113 40 113 76C113 107 95 117 76 117C55 117 38 106 38 74Z';
  shape(bird,enamel(58,46,84),mint,3.2);
  layer(bird,()=>{shape('M34 94Q76 112 118 94L116 122H34Z','#115c4c40',null);icing('M47 54Q55 39 74 39',3.4);spot(91,43,4.5,2,18)});
  disk(76,71,28,25,glaze(68,62,32,white,snow,'#f6ffd9',pale),mint,2.3);
  shape('M44 74Q27 78 30 96Q44 103 50 88Z',fade(74,102,pale,mid,deep),mint,2.4);
  line('M66 115L63 121M70 115L70 121M86 115L86 121M90 115L93 121',cocoa,2.7);
  if(awake)gleam(128,96-10*motion,.75+.25*motion,honey,cocoa);
  portrait(76,68,.77,-3,'fish');dress([75,46,.66,-3],[76,90,.64,-2]);
}
function cap_F8(){
  for(const s of [-1,1])at(80+40*s,82,s*(12-22*motion),1,()=>{
    line(`M0 0L${14*s} -30`,cocoa,5.4);line(`M0 0L${14*s} -30`,'#f0b56c',2.4);
    dot(14*s,-30,8,glaze(12*s,-33,9,white,'#fff3a3',honey,'#e88024'),cocoa,2.4);spot(12*s,-33,2.5,1.4);
  });
  mirror(()=>at(51,139,10-16*motion,1,()=>{
    shape('M-19 2C-22 -8 -8 -10 13 -8V9Q-8 12 -18 8Z',fade(-9,11,'#6b335c','#351a38'),ink,2.6);icing('M-13 0L-5 -2',2.2);
  }));
  const body='M36 40C36 22 66 22 66 40V48Q80 45 94 48V40C94 22 124 22 124 40V128Q124 139 109 139Q94 139 94 128V101Q80 96 66 101V128Q66 139 51 139Q36 139 36 128Z';
  shape(body,enamel(56,42,102),plum,3.2);
  layer(body,()=>{
    shape('M32 94Q80 105 128 94V144H32Z','#59123a42',null);
    box(34,26,34,11,4,brass,plum,2.1);box(92,26,34,11,4,brass,plum,2.1);
    icing('M44 45V124M102 45V124',3);line('M58 108V128M116 108V128','#ffffff55',2.3);
  });
  mirror(()=>{
    box(32,103,36,9,4,brass,cocoa,2.2);box(35,116,32,8,4,fade(116,124,'#fff4b8','#ffaa44'),cocoa,2.1);
    dot(40,107.5,1.8,plum,null);dot(60,107.5,1.8,plum,null);
  });
  disk(80,72,30,22,glaze(72,64,34,white,snow,'#ffe8f0',pale),plum,2.4);
  if(awake){gleam(80,22-5*motion,.75+.25*motion,honey,cocoa);dot(80,118-4*motion,3,'#fff3a3',cocoa,1.5)}
  const sway=3-6*motion;
  portrait(80,72,.76,sway,'lucky');dress([80,50,.65,sway],[80,94,.64,sway]);
}


function cap_Digit1(){
  const wy=92-19*motion;
  line(`M56 84Q40 85 35 ${wy}M104 84Q120 85 125 ${wy}`,cocoa,10.5);
  line(`M56 84Q40 85 35 ${wy}M104 84Q120 85 125 ${wy}`,mid,5.5);
  shape('M54 94L34 114Q32 120 42 120H118Q128 120 126 114L106 94Z',fade(94,120,'#ffe382','#ff8a3d','#c8354d'),cocoa,3);
  box(65,113,30,8,3.5,'#4e3356',ink,2.4);
  const body='M80 12C94 20 105 36 105 52V112Q80 117 55 112V51L41 59Q31 62 32 51Q33 42 46 34L66 22Q73 15 80 12Z';
  shape(body,enamel(68,46,96),cocoa,3.2);
  layer(body,()=>{
    shape('M53 32Q80 41 108 31L98 10H64Z',fade(12,38,white,'#ffe0aa','#ff9a68'),null);
    disk(80,67,22,22,glaze(74,59,26,white,snow,'#ffe8cc'),'#d96c52',2);
    box(53,95,54,9,4,'#ffe78a90',null);
    icing('M88 22Q97 34 97 52M40 46L54 37',3.1);spot(67,55,4.2,2,-35,white);
  });
  at(80,136+2*motion,12*motion,1+.12*motion,()=>{
    shape('M0 -13L3.5 -6.5L10.5 -8.5L7.5 -2L14 2L6.5 5.5L9 12L1.5 8.5L-4 13L-5.5 6L-13 3.5L-7.5 -2L-10 -9L-3 -6.5Z',fade(-12,13,'#fff99c','#ff9a36','#e63b4b'),cocoa,2.3);
    dot(0,0,7.2,glaze(-2,-2,8,white,'#fff8a6','#ffad38'),null);
  });
  gleam(29,28-6*motion,.58+.28*motion,honey,cocoa);gleam(131,44-8*motion,.48+.26*motion,white,cocoa);
  portrait(80,66,.74,0,'peak');dress([80,43,.64,0],[80,89,.62,0]);
}
function cap_Digit2(){
  const foot='M60 84Q92 76 112 90Q88 114 62 124H136C147 124 148 144 134 145H28C15 145 15 127 29 119Q56 105 60 84Z';
  shape(foot,enamel(64,108,88),mint,3.2);
  layer(foot,()=>{
    shape('M20 135Q80 128 144 135L142 148H20Z','#fff4c6aa',null);
    icing('M32 127Q54 114 72 100M76 130H131',2.9);
  });
  at(97,55,-6*motion,1,()=>{
    dot(0,0,34,glaze(-10,-12,42,'#fff3c4','#ffb35e','#e56642','#8f2e40'),cocoa,3.1);
    line('M23 15C11 30 -18 28 -24 5C-29 -16 -6 -29 13 -20C28 -13 27 10 12 15C-4 19 -15 7 -10 -7C-5 -17 11 -14 11 -2C11 5 2 8 -2 3',cocoa,3.1);
    icing('M-19 -6C-16 -20 2 -24 14 -16M17 11Q8 21 -6 20',2.7);dot(1,-2,4.2,'#ffe99e',null);
  });
  for(const [bx,ex,ey] of [[44,30-4*motion,22-4*motion],[62,68+4*motion,20-4*motion]]){
    line(`M${bx} 46Q${(bx+ex)/2} 31 ${ex} ${ey}`,mint,4.1);dot(ex,ey,5.5,pale,mint,2.3);spot(ex-1.4,ey-1.6,2,1.2,0,white);
  }
  const head='M30 66C30 44 46 37 60 40C77 44 84 58 80 74C76 90 54 94 39 86Q29 80 30 66Z';
  shape(head,enamel(48,54,48),mint,3.1);
  layer(head,()=>{
    disk(56,68,21,17,glaze(52,62,23,white,snow,'#d9fff000'),null);
    icing('M38 55Q45 45 58 45',3);spot(65,48,3.6,1.8,18);
  });
  gleam(136,112-8*motion,.52+.24*motion,honey,mint);
  portrait(56,65,.75,-5,'lucky');dress([55,42,.63,-5],[58,87,.62,-4]);
}
function cap_Digit3(){
  const sw=6*motion;
  line(`M35 46Q24 62 ${28-sw} 74M32 128Q24 139 ${30+sw} 145`,'#d96254',2.6);
  star(28-sw,76,.62,honey,cocoa);star(30+sw,145,.58,honey,cocoa);
  const body='M34 44C24 30 42 14 64 20C82 10 112 14 120 30C138 34 140 62 124 74Q112 80 104 83C128 87 142 108 134 128C126 146 100 150 82 144C62 152 34 144 28 128C20 114 32 100 46 106Q62 114 70 104Q76 92 56 86Q44 82 54 74Q64 68 58 58Q50 48 34 44Z';
  shape(body,enamel(76,42,116),navy,3.2);
  layer(body,()=>{
    disk(90,60,30,24,glaze(84,52,32,white,snow,'#d8f0ff00'),null);
    shape('M22 114Q80 132 140 106L138 152H22Z','#5d7ad844',null);
    line('M82 86L72 146M108 87L98 146M56 105H136M50 126H132','#d4536a',5.6);
    line('M82 86L72 146M108 87L98 146M56 105H136M50 126H132','#ffe38a',2.6);
    for(const [x,y] of [[79,105],[105,105],[75,126],[101,126]])dot(x,y,3.6,'#ff8c6b',navy,1.6);
    icing('M46 28Q56 20 69 24M84 22Q99 18 110 29M118 98Q128 106 125 119',3.1);
  });
  gleam(138,44-8*motion,.55+.26*motion,white,navy);
  portrait(90,60,.75,2,'cloud');dress([90,38,.64,2],[90,83,.63,2]);
}
function cap_Digit4(){
  line('M102 15V146',cocoa,7);line('M102 15V146',brass,3.2);
  const sail=`M102 16Q${56-7*motion} ${46-4*motion} 20 96Q62 90 102 92Z`;
  shape(sail,glaze(68,48,74,white,snow,'#ffe8c7','#f7c59f'),cocoa,3);
  layer(sail,()=>{
    line('M102 16V94M95 22V92','#d9913b',2.2);
    icing('M89 27Q64 47 36 80',2.8);
  });
  line('M112 32C90 24 74 36 84 46C96 56 116 58 102 70C90 80 68 74 62 66',cocoa,7.2);
  line('M112 32C90 24 74 36 84 46C96 56 116 58 102 70C90 80 68 74 62 66',brass,3.6);
  dot(102,15,4.2,brass,cocoa,1.8);
  dot(48,66-10*motion,7.2,brass,cocoa,2);spot(46,64-10*motion,2.4,1.3,0,white);
  shape('M54 68Q46 50 61 52L69 62ZM108 66Q118 49 102 51L94 61Z',fade(50,68,pale,mid),cocoa,2.6);
  line(`M134 90Q146 ${84-6*motion} 142 ${74-6*motion}Q136 ${72-6*motion} 142 ${80-6*motion}`,cocoa,3);
  const hull='M22 96Q36 74 58 64C76 55 104 57 118 72Q132 82 142 94C144 106 132 112 114 112V140Q114 148 102 148Q90 148 90 140V112H36C20 112 16 104 22 96Z';
  shape(hull,enamel(74,76,94),cocoa,3.2);
  layer(hull,()=>{
    box(39,77,18,5,2.5,cocoa,null);
    shape('M16 102Q80 112 146 101L140 152H18Z','#b8366c44',null);
    disk(82,85,28,22,glaze(76,78,28,white,snow,'#ffd8ea00'),null);
    icing('M62 68Q76 61 94 64M96 116V138',3);
  });
  portrait(82,84,.76,-2,'');disk(82,93,9.7,6.6,'#ff97a5',cocoa,2);for(let x of [78.5,85.5])disk(x,93,1.4,2.6,cocoa,null);dress([82,60,.64,-2],[82,106,.63,-2]);
}
function cap_Digit5(){
  const body='M120 18C132 18 132 36 118 36H58V60Q74 52 94 56C130 62 136 104 116 126C96 146 48 148 28 136C18 130 24 114 38 118Q52 122 60 116Q44 106 42 86Q36 82 36 68V28C36 20 42 18 52 18Z';
  shape(body,enamel(70,56,104),mint,3.2);
  layer(body,()=>{
    disk(84,84,30,26,glaze(78,76,32,'#ffffe4','#e8ffad','#a6ec5200'),null);
    for(const [x,y,r] of [[72,26,3.4],[92,26,3.8],[110,27,3],[46,48,3.2],[120,92,3.4]])dot(x,y,r,'#1e7c4d6e',null);
    icing('M46 25H114M44 38V68M104 66Q120 76 121 96',3);
  });
  at(82,122,6*motion,1,()=>{
    p.translate(-82,-122);
    line('M30 139L130 98',plum,11.5);
    line('M30 139L130 98',gradient(30,139,130,98,'#ff9a62','#ff4d86','#7241cc'),6.5);
    icing('M42 133L118 102',2);
    for(const [wx,wy] of [[57,111],[106,130]]){
      dot(wx,wy,11.2,fade(wy-11,wy+11,'#fff49e','#ff9a44'),plum,2.7);
      dot(wx,wy,5,snow,plum,2.2);spot(wx-3,wy-4,2.4,1.3,-30,white);
    }
  });
  dot(66,118-3*motion,6.2,pale,mint,2.2);dot(102,104-3*motion,6.2,pale,mint,2.2);
  gleam(138,44-8*motion,.55+.26*motion,honey,mint);
  portrait(84,82,.75,-3,'snake');dress([84,58,.64,-3],[84,105,.62,-3]);
}
function cap_Digit6(){
  at(48,96,6*motion,1,()=>{
    p.translate(-48,-96);
    const tail='M56 124C14 114 10 56 42 28C66 8 106 10 116 26C122 36 106 46 92 40C72 32 52 46 48 72C46 90 56 104 66 110Z';
    shape(tail,enamel(46,42,96),cocoa,3.2);
    layer(tail,()=>{
      shape('M20 74Q32 24 88 18Q108 18 114 30Q94 26 74 30Q44 38 36 74Z','#fff1c899',null);
      line('M26 62L42 54L30 42M54 20L66 28L76 16','#9e432688',3.4);
      icing('M34 52Q46 28 78 21',3);
    });
  });
  shape('M92 66L109 39Q112 34 116 40L128 69Q110 60 92 66Z',enamel(106,46,34),cocoa,3);
  line('M101 61L111 45L120 62','#ff9095',3.2);line('M103 62L111 49L118 62',cocoa,1.8);
  const body='M38 102C38 66 64 56 86 58C118 60 136 82 134 110C132 138 106 148 78 146C50 144 38 128 38 102Z';
  shape(body,enamel(70,74,82),cocoa,3.2);
  layer(body,()=>{
    disk(84,102,33,31,glaze(78,92,36,white,snow,'#ffe8ba'),null);
    icing('M52 78Q64 65 84 65',3.1);spot(102,71,4.2,2,22);
  });
  const ay=132-4*motion;
  dot(84,ay,8.8,fade(ay-9,ay+9,'#ffe091','#cc6c2e'),cocoa,2.3);
  shape(`M74 ${ay-3}Q84 ${ay-11} 94 ${ay-3}Q84 ${ay+1} 74 ${ay-3}Z`,'#7a392c',cocoa,2);
  dot(70,ay-3,6,pale,cocoa,2.2);dot(98,ay-3,6,pale,cocoa,2.2);
  portrait(84,92,.77,4,'cat');dress([84,68,.65,4],[84,114,.64,4]);
}
function cap_Digit7(){
  const beam='M24 22Q24 14 34 14H128C138 14 142 25 135 34L72 142C66 150 48 146 52 134L104 38H34Q24 38 24 22Z';
  shape(beam,enamel(82,36,118),plum,3.2);
  layer(beam,()=>{
    shape('M22 30H138V42H22Z','#572d8c38',null);
    line('M32 22H124M122 36L66 134',shine,3);
    box(25,15,10,22,4,'#78e6d8',plum,2);
  });
  at(112,86,-6*motion,1,()=>{
    p.translate(-112,-86);
    const rib=`M136 118C123 102 98 84 102 64C105 50 124 48 128 60C132 74 96 86 96 108C96 128 124 132 135 112Q141 102 145 ${98-10*motion}`;
    line(rib,plum,11);line(rib,fade(50,130,'#fff39e','#ff9652','#ff4d88'),6.2);
    icing('M106 60Q114 52 123 58M102 112Q112 124 128 116',2);
  });
  line('M86 80Q98 76 106 66M54 84Q44 92 40 100',plum,7.5);
  line('M86 80Q98 76 106 66M54 84Q44 92 40 100',pale,3.8);
  shape('M53 95Q72 86 91 96L96 109Q72 116 48 108Z',fade(90,114,'#7bf0df','#2fb5b8'),plum,2.5);
  const head='M45 68C45 48 61 42 74 44C91 46 98 58 95 74C92 89 74 94 58 88Q45 83 45 68Z';
  shape(head,glaze(64,58,34,white,snow,pale,mid),plum,3);
  icing('M54 55Q62 47 74 48',2.8);gleam(144,80-11*motion,.58+.28*motion,honey,plum);
  portrait(70,68,.74,-6,'pearl');dress([69,45,.63,-6],[72,90,.62,-6]);
}
function cap_Digit8(){
  for(const a of [-35,0,35,145,180,215]){
    at(80,105,a+(a<90?-5:5)*motion,.96,()=>{
      shape('M23 -11Q42 -6 56 -12Q72 -19 68 -5Q64 13 26 12Z',fade(-10,10,pale,mid,deep),navy,2.7);
      dot(50,0,3.7,'#ffe98a',navy,1.4);dot(59,-3,2.6,'#fff2c4',navy,1.3);
    });
  }
  const body='M80 18C108 18 122 36 118 62C116 74 106 79 102 83C118 89 128 104 124 124C120 142 102 149 80 149C58 149 40 142 36 124C32 104 42 89 58 83C54 79 44 74 42 62C38 36 52 18 80 18Z';
  shape(body,enamel(66,46,110),navy,3.2);
  layer(body,()=>{
    disk(80,62,31,25,glaze(74,54,32,white,'#eaffff','#9cecff00'),null);
    dot(80,117,22,glaze(74,110,26,'#fff8c4','#ffcb6b','#ff7d6b'),navy,2.2);
    star(80,117,1.15,'#fffdf0',navy);
    icing('M52 44Q58 28 76 26M46 110Q48 97 58 93',3.2);spot(94,31,4.5,2,18);
  });
  bubble(28,46-8*motion,4.5+1.5*motion);bubble(134,54-10*motion,3.8+1.5*motion);
  gleam(128,28-6*motion,.55+.24*motion,honey,navy);
  portrait(80,61,.77,0,'bee');dress([80,38,.64,0],[80,84,.63,0]);
}
function cap_Digit9(){
  at(48,66,-11*motion,1,()=>{
    p.translate(-48,-66);
    const wing='M50 14C14 26 8 76 34 106Q44 114 48 104C29 82 32 42 52 24Q58 16 50 14Z';
    shape(wing,glaze(24,52,64,white,'#d6f8ff','#7bd1ff','#5c84de'),navy,2.9);
    icing('M43 22C24 36 18 68 33 94',3);line('M22 64L32 61M25 78L35 74',navy,1.8);
  });
  line(`M46 132Q32 ${130-8*motion} 26 ${140-10*motion}`,cocoa,5.2);
  line(`M46 132Q32 ${130-8*motion} 26 ${140-10*motion}`,honey,2.4);
  const body='M84 18C114 18 132 40 130 72C128 106 112 138 78 146C58 150 40 140 44 128C48 118 64 124 76 122C96 119 104 102 104 90Q94 98 80 98C52 98 38 78 40 54C42 32 60 18 84 18Z';
  shape(body,enamel(68,42,108),cocoa,3.2);
  layer(body,()=>{
    shape('M44 92Q86 106 126 76L120 146H40Z','#c94a2433',null);
    disk(84,62,31,26,glaze(78,54,32,white,snow,'#ffe8a600'),null);
    icing('M52 46Q60 27 82 25M121 76Q116 114 86 135',3.4);spot(96,29,5,2.2,20,white);
  });
  box(38,61,11,10,4,brass,cocoa,2);
  gleam(136,34-8*motion,.6+.28*motion,white,cocoa);gleam(142,84-6*motion,.45+.24*motion,honey,cocoa);
  portrait(84,62,.79,5,'fish');dress([84,38,.64,5],[84,85,.63,5]);
}


function cap_Num1(){
  const beam=`M42 40L${10-2*motion} ${26-10*motion}Q${8} 44 ${12} ${60+10*motion}Z`;
  shape(beam,gradient(42,40,10,44,'#fff9a8','#ffe56688','#fff49900'),null);
  shape(awake?'M98 20L128 14L102 32Z':'M98 20L124 23L102 32Z','#ff6c5c',navy,2.2);
  shape('M64 31Q82 10 100 31Z',glaze(78,22,22,white,'#fff5a0','#ffb838'),navy,2.6);
  dot(82,12,4,brass,navy,1.8);
  shape('M64 32L37 44Q32 48 39 54L62 54Z',fade(32,54,'#ff9a78','#e04a4a'),navy,2.8);
  disk(41,47,5.5,7.5,glaze(40,45,8,white,'#fff59e','#ffc038'),navy,2);
  const body='M60 32Q82 26 104 32L112 126H52Z';
  shape(body,enamel(74,56,96),navy,3.2);
  layer(body,()=>{
    shape('M48 92Q82 99 116 92V112Q82 119 48 112Z',fade(92,115,'#ff836b','#d94148'),null);
    disk(82,68,23,18,glaze(78,62,26,white,'#fffef4','#e7f4ff'),null);
    icing('M65 44L61 118',3);spot(96,52,3.5,2,18);
  });
  box(54,28,56,9,4,fade(28,37,'#ff8c70','#d13f47'),navy,2.4);
  box(34,124,96,22,10,fade(124,146,'#52c8e8','#2c7ab8','#23427a'),navy,3);
  line('M42 132H122',shine,2.4);
  dot(108,136,7.5,'#ff7261',navy,2.2);dot(108,136,3,snow,navy,1.6);
  gleam(24,42-6*motion,.55+.3*motion,'#fff8a8','#c47a20');
  portrait(82,68,.72,0,'pearl');dress([82,46,.62,0],[82,90,.6,0]);
}
function cap_Num2(){
  at(134,132,45*motion,1,()=>{
    dot(0,0,14,fade(-14,14,'#fff2a6','#ff9c42'),cocoa,2.4);
    for(const a of [0,45,90,135])at(0,0,a,1,()=>line('M-11 0H11',cocoa,2.6));
    dot(0,0,4.5,brass,cocoa,1.8);
  });
  shape('M124 124Q122 104 134 102Q144 102 140 112Q136 114 138 126Z',fade(102,126,pale,mid,deep),cocoa,2.5);
  shape('M140 105L149 107L140 111Z','#ff8038',cocoa,1.8);
  shape(`M44 50L22 ${56-4*motion}Q20 62 34 64L48 61Z`,fade(49,64,'#ffba42','#eb5a2e'),cocoa,2.6);
  const body='M42 52C44 14 128 14 128 56C128 86 90 104 66 120H134Q144 120 142 134Q140 146 124 146H30Q18 146 22 128C28 108 62 94 70 76Q54 74 44 64Q38 58 42 52Z';
  shape(body,enamel(78,44,110),cocoa,3.2);
  layer(body,()=>{
    shape('M16 126H146V148H16Z',fade(126,148,'#52e0d4','#189bb8'),null);
    line('M20 127H142',white,3.2);
    disk(86,58,28,22,glaze(82,52,30,white,'#fff9e0','#ffe8b0'),null);
    shape('M64 108Q96 96 116 112Q94 126 62 118Z',fade(98,124,snow,'#ffd18a'),cocoa,2.1);
    icing('M56 30Q82 20 110 34M34 116Q52 102 68 88',3.2);
  });
  at(72,134,-30*motion,1,()=>{
    dot(0,0,7,brass,cocoa,2);line('M-11 0H11',cocoa,2.8);
  });
  bubble(146,110-12*motion,3.8);bubble(150,96-14*motion,2.4);
  portrait(88,60,.75,4,'');dress([88,38,.62,4],[86,82,.62,4]);
}
function cap_Num3(){
  const dy=-3*motion;
  shape(`M44 ${76+dy}L${14-4*motion} ${68+dy}Q${10} ${78+dy} ${16-4*motion} ${88+dy}Z`,gradient(44,76,12,76,'#fff5a8','#6ff2ff','#6ff2ff22'),null);
  at(0,dy,0,1,()=>{
    const body='M44 36C56 10 136 14 136 54Q136 74 114 80C144 88 144 146 86 148C52 149 34 136 36 124Q40 112 76 112Q94 112 94 100Q94 90 66 88Q40 88 40 78Q40 68 62 66Q70 50 48 48Q38 46 44 36Z';
    shape(body,enamel(88,52,102),mint,3.2);
    layer(body,()=>{
      shape('M34 130Q88 122 144 130V152H34Z',fade(128,150,'#2e5466','#1d2f45'),null);
      line('M56 132V148M78 131V148M100 131V148M122 132V148','#6ef2c4',2.2);
      disk(96,63,28,21,glaze(92,56,30,white,'#effff4','#bdf5dc'),null);
      line('M46 42Q86 24 126 42','#ff9944',4.2);
      icing('M62 24Q96 18 120 34M124 96Q134 110 124 124',3.2);
    });
    box(30,70,22,16,7,fade(70,86,'#ffbe4d','#e8652c'),mint,2.4);
    dot(36,78,4.5,'#fff9b0',mint,1.7);
    at(106,112,50*motion,1,()=>{
      dot(0,0,13,glaze(-3,-3,14,'#d9ffff','#4ec4d9','#226380'),mint,2.4);
      line('M-9 0H9M0 -9V9',snow,2.4);dot(0,0,4,brass,mint,1.6);
    });
  });
  bubble(18,128-10*motion,3.8);if(awake)gleam(24,52-6*motion,.55,'#fff58c',mint);
  portrait(96,63+dy,.75,-4,'peak');dress([96,41+dy,.62,-4],[96,85+dy,.62,-3]);
}
function cap_Num4(){
  for(const [x,y,s] of [[36,108,1],[60,108,-1],[88,133,1],[114,133,-1]]){
    at(x,y,s*14*motion,1,()=>{
      shape('M-7 -2L7 -2L11 16L0 13L-11 16Z',fade(-2,16,'#ffba75','#d95384'),plum,2.5);
      line('M0 -2V13',plum,1.8);
    });
  }
  at(134,94,-16*motion,1,()=>{
    shape('M0 -8L16 -18L14 6L0 4Z',fade(-16,6,'#fff0a8','#ff9954'),plum,2.3);
  });
  const body='M106 14L122 30V86H142V108H122V140H82V108H20L18 92Z';
  shape(body,enamel(90,56,104),plum,3.2);
  layer(body,()=>{
    shape('M106 14L82 108H122V30Z','#ffffff3a',null);
    shape('M18 92H142V108H18Z','#8f1e6045',null);
    shape('M98 46L120 72L98 98L76 72Z',glaze(96,66,28,white,'#fff5fb','#ffd8ee'),null);
    line('M106 14L82 108M20 92H140M82 108L122 140','#ffffff88',2.2);
    icing('M98 28L34 86',3);
  });
  shape('M74 48L44 86H74Z',null,plum,3);
  p.save();p.globalCompositeOperation='destination-out';
  shape('M73 50L46 85H73Z',white,null);p.restore();
  for(const [x,y] of [[30,98],[132,98],[102,126]])dot(x,y,3.5,brass,plum,1.6);
  portrait(98,72,.72,0,'lucky');dress([98,50,.62,0],[98,94,.61,0]);
}
function cap_Num5(){
  at(34,52,-18+44*motion,1,()=>{
    line('M-16 0H10',cocoa,5);line('M-16 0H10',brass,2.4);
    disk(-14,-8,7,5.5,brass,cocoa,2.2);disk(-14,8,7,5.5,brass,cocoa,2.2);
  });
  at(25,124,52*motion,1,()=>{
    disk(0,-9,4.5,8,brass,cocoa,2);disk(0,9,4.5,8,brass,cocoa,2);dot(0,0,4,cocoa,null);
  });
  box(54,10,12,12,4,brass,cocoa,2.2);
  const body='M44 24Q44 16 54 16H124Q134 16 134 28Q134 40 124 40H70V58Q84 54 98 56C140 62 144 128 104 145C72 152 38 144 28 128Q24 118 36 114Q46 112 54 120Q62 126 66 120Q52 110 52 94Q52 84 44 78Z';
  shape(body,enamel(82,66,94),cocoa,3.2);
  layer(body,()=>{
    shape('M26 124Q88 136 144 110L138 154H24Z','#b5332455',null);
    line('M44 28H134','#fff6b8',3);
    icing('M54 22H116M116 74Q132 90 126 114',3);
  });
  dot(90,92,31,glaze(80,82,36,white,'#e4fcff','#80dff7'),navy,2.8);
  dot(90,92,26,glaze(84,84,28,white,'#f4ffff','#cdf7ff'),'#3a8db5',1.8);
  for(const a of [0,60,120,180,240,300])at(90,92,a,1,()=>dot(28.5,0,2.2,brass,cocoa,1.2));
  bubble(22,86-16*motion,4.4);bubble(14,70-18*motion,2.8);
  if(awake)bubble(34,78-14*motion,3);
  portrait(90,92,.76,3,'fish');dress([90,70,.64,3],[90,114,.62,2]);
}
function cap_Num6(){
  at(122,26,-10+22*motion,1,()=>{
    line('M0 0Q10 -12 18 -8',mint,3.2);
    dot(18,-8,5.5,fade(-13,-3,'#fff48c','#ff8f4a'),mint,2.2);
  });
  at(82,96,30*motion,1,()=>{
    for(let a=0;a<360;a+=45)at(0,0,a,1,()=>box(44,-5,9,10,4,fade(-5,5,'#ff8c66','#c73c46'),mint,2.1));
  });
  const body='M118 22C86 4 22 24 22 92C22 134 52 150 84 150C122 150 140 124 138 94C136 62 104 48 64 58C68 38 94 34 116 38Q128 38 124 28Q122 22 118 22Z';
  shape(body,enamel(62,56,104),mint,3.2);
  layer(body,()=>{
    line('M44 26L60 44M26 56L54 64M24 94L48 96M46 138L62 120M116 138L102 120M136 96L114 96','#217a4870',6);
    shape('M18 118Q84 146 144 106L142 154H18Z','#18573b44',null);
    icing('M44 36Q62 16 96 18M34 86Q36 122 68 136',3.2);
  });
  at(82,94,30*motion,1,()=>{
    dot(0,0,35,fade(-34,34,'#fff8c4','#ffd666','#eb9834'),mint,2.6);
    for(const a of [0,60,120,180,240,300])at(0,0,a,1,()=>dot(31,0,2.5,mint,null));
  });
  dot(82,92,29,glaze(76,84,32,white,'#fffef0','#eefcc5'),mint,2.2);
  gleam(118,44-6*motion,.5,'#fff99e',mint);
  portrait(82,92,.76,-3,'cloud');dress([82,70,.64,-3],[82,114,.62,-2]);
}
function cap_Num7(){
  const drop=44-18*motion;
  at(32,44,-8+16*motion,1,()=>{
    line(`M0 0V${drop}`,ink,2.6);
    line(`M-4 ${drop}Q0 ${drop+10} 6 ${drop+4}`,brass,3.2);
    box(-10,drop+7,20,16,4,fade(drop+7,drop+23,'#fff39e','#ffaa38'),cocoa,2.2);
    line(`M-10 ${drop+15}H10M0 ${drop+7}V${drop+23}`,'#c95c28',1.7);
  });
  const body='M20 28Q20 16 32 16H126C140 16 144 30 136 44L84 142Q78 150 64 148H52Q42 146 48 134L94 46H32Q20 46 20 34Z';
  shape(body,enamel(82,36,116),cocoa,3.2);
  layer(body,()=>{
    line('M36 44L52 18L68 44L84 18L100 44L118 20L106 60L76 116','#ffe066',3.2);
    shape('M18 16H38V48H18Z','#ffd24d',null);
    line('M22 18L36 32M20 30L34 44',ink,3.4);
    icing('M42 22H122M126 42L82 128',3);
  });
  box(40,134,52,16,8,fade(134,150,'#52506b','#29273d'),ink,2.6);
  for(const x of [50,66,82])dot(x,142,4.2,brass,ink,1.7);
  at(98,74,-5,1,()=>{
    box(-25,-21,50,42,13,fade(-21,21,pale,mid,deep),cocoa,2.8);
    box(-21,-17,42,34,10,glaze(-6,-6,30,white,'#f2fcff','#bfeaff'),navy,2);
  });
  portrait(98,74,.73,-5,'peak');dress([96,52,.62,-5],[96,96,.6,-5]);
}
function cap_Num8(){
  mirror(()=>{
    line(`M56 26Q48 16 ${44-4*motion} ${14-2*motion}`,navy,3.2);
    dot(44-4*motion,14-2*motion,4.6,brass,navy,2);
    box(24,108,16,34,7,fade(108,142,'#5e648c','#2c3052'),ink,2.6);
    line(`M26 ${116+3*motion}H38M26 ${125+3*motion}H38M26 ${134-3*motion}H38`,'#b5c0ff',2.2);
  });
  const body='M80 20C114 20 124 44 122 62C120 74 110 80 104 82C118 88 130 100 128 120C126 142 106 150 80 150C54 150 34 142 32 120C30 100 42 88 56 82C50 80 40 74 38 62C36 44 46 20 80 20Z';
  shape(body,enamel(64,46,112),navy,3.2);
  layer(body,()=>{
    box(46,77,68,11,4,brass,navy,2.2);
    icing('M48 44Q56 28 76 26M42 108Q48 94 64 92',3.2);
    spot(108,42,4,2,25);
  });
  disk(80,58,31,22,glaze(72,50,34,white,'#eefcff','#b2ebff'),navy,2.5);
  disk(80,118,34,21,glaze(72,110,38,'#d4ffff','#56c7f5','#275299'),navy,2.5);
  at(80,118,36*motion,1,()=>{
    star(0,0,1.05,brass,navy);dot(0,0,3.2,white,null);
  });
  icing('M54 112Q62 102 78 101',2.6);
  portrait(80,60,.73,0,'cat');dress([80,38,.62,0],[80,82,.62,0]);
}
function cap_Num9(){
  for(const s of [-1,1]){
    at(80+s*48,54,s*12*motion,1,()=>{
      box(s>0?-2:-20,-10,22,20,4,fade(-10,10,'#fff3a8','#f5a631'),navy,2.3);
      line(s>0?'M5 -9V9M12 -9V9':'M-6 -9V9M-13 -9V9','#b86020',1.7);
    });
  }
  const body='M80 18C116 18 134 42 132 76C130 116 112 146 72 146C54 146 42 140 38 132Q34 122 44 118Q54 116 62 122Q84 130 98 110Q106 98 106 86C94 94 74 96 58 90C36 82 32 58 38 40C46 24 62 18 80 18Z';
  shape(body,enamel(66,44,108),navy,3.2);
  layer(body,()=>{
    shape('M102 88Q114 120 62 138L84 150Q134 138 136 82Z','#1b3b8048',null);
    icing('M50 32Q70 20 98 26M122 82Q118 116 94 132',3.2);
    for(const [x,y] of [[116,60],[116,96],[92,130]])dot(x,y,3,'#ff7eb6',navy,1.5);
  });
  at(44,128,-10+14*motion,1,()=>{
    shape('M6 -12Q-12 -10 -12 0Q-12 10 6 12Z',fade(-12,12,'#fff3a6','#ffa834'),navy,2.4);
    dot(-14,0,3.6,'#ff6b9e',navy,1.8);
    line(`M${-18-2*motion} -6Q${-23-3*motion} 0 ${-18-2*motion} 6`,'#6ff7ff',2.4);
    if(awake)line(`M${-23-3*motion} -10Q${-29-4*motion} 0 ${-23-3*motion} 10`,'#ffe870',2.2);
  });
  disk(78,60,31,24,glaze(70,50,34,white,'#f2feff','#bfefff'),navy,2.4);
  gleam(118,30-6*motion,.58+.25*motion,'#fff8a6',navy);
  portrait(78,60,.77,4,'bee');dress([78,38,.64,4],[78,82,.62,4]);
}


function cap_F9(){
  const open=7*motion,stage='M34 40Q80 32 126 40Q140 88 124 134Q80 144 36 134Q20 88 34 40Z';
  shape(stage,glaze(80,72,58,white,'#fffbe2','#ffe7a8','#f5b77b'),plum,2.7);
  layer(stage,()=>{
    shape('M64 36L96 36L122 136H38Z','#fffde880',null);
    for(const [x,y,k] of [[56,49,.45],[105,52,.42],[80,124,.5]])gleam(x,y,k,white);
  });
  mirror(()=>{
    disk(60,139,13,8,fade(131,147,mid,deep,bottom),plum,2.5);dot(54,137,3,brass,plum,1.5);
    const drape=`M16 32Q46 26 68 34C56 52 ${44-open} 72 ${38-open*.6} 90C${48-open*.5} 108 ${54-open*.5} 126 ${45-open*.4} 138Q30 145 16 134Q10 84 16 32Z`;
    shape(drape,enamel(28,58,92),plum,3.1);
    layer(drape,()=>{
      line(`M27 34Q24 84 26 136M42 36Q34 72 ${34-open*.4} 136`,'#61123555',5);
      icing(`M21 44Q19 70 21 98M${40-open*.4} 102Q${44-open*.4} 116 ${40-open*.3} 128`,2.7);
    });
    line(`M15 88Q${26-open*.3} 94 ${40-open*.6} 90`,plum,7.5);line(`M15 88Q${26-open*.3} 94 ${40-open*.6} 90`,brass,3.6);
    at(39-open*.6,92,-16*motion,1,()=>{
      shape('M-4 0Q0 -4 4 0L7 15Q0 19 -7 15Z',brass,plum,2);dot(0,0,4.2,honey,plum,1.8);
    });
  });
  const pelmet='M14 34Q22 16 46 23Q64 13 80 25Q96 13 114 23Q138 16 146 34Q126 46 110 35Q95 47 80 37Q65 47 50 35Q34 46 14 34Z';
  shape(pelmet,fade(16,45,pale,mid,deep,bottom),plum,3);
  line('M21 35Q36 42 50 32Q65 43 80 34Q95 43 110 32Q124 42 139 35','#ffe688',3);
  shape('M80 22L87 30L80 38L73 30Z',brass,plum,2);gleam(80,29,.42,white);
  if(awake){gleam(24,20-4*motion,.55,honey,plum);gleam(136,20-4*motion,.55,honey,plum)}
  portrait(80,76,.78,0,'pearl');dress([80,54,.65,0],[80,98,.64,0]);
}
function cap_F10(){
  disk(46,136,13,8,fade(129,144,'#7a3c35','#3d1e2b'),cocoa,2.6);
  disk(78,136,13,8,fade(129,144,'#7a3c35','#3d1e2b'),cocoa,2.6);
  shape('M26 56C12 56 12 100 28 106L38 94C24 90 24 68 38 68Z',brass,cocoa,2.7);
  for(const [x,y,a] of [[18,67,-18],[16,81,0],[19,95,18]]){
    at(x,y,a,1,()=>{box(-4,-3,10,6,3,brass,cocoa,2);dot(-4,0,3.6,snow,cocoa,1.8)});
  }
  at(95,84,-7*motion,1+.04*motion,()=>{
    shape('M-6 -14Q19 -18 41 -36Q53 -14 51 10Q49 32 35 42Q15 20 -6 14Z',fade(-34,40,pale,mid,deep,bottom),cocoa,3);
    disk(40,3,12,35,fade(-32,38,'#7b2724','#3a1324'),cocoa,2.6);
    icing('M5 -10Q21 -14 33 -26',3);
    shape('M29 -24Q43 -6 51 22L42 28Q33 4 20 -16Z',fade(-24,28,'#ff96ab','#ed3b63'),plum,2.3);
    shape('M48 -22Q39 2 26 26L18 19Q31 -4 40 -26Z',fade(-26,26,'#92f7ff','#20a8c9'),navy,2.3);
    dot(36,2,6.8,brass,cocoa,2);
    if(awake)gleam(51,-22,.6+.25*motion,honey,cocoa);
  });
  const body='M24 80C24 40 54 30 84 40C106 50 108 108 84 126C52 140 24 120 24 80Z';
  shape(body,enamel(46,56,78),cocoa,3.2);
  layer(body,()=>{
    line('M32 54Q62 36 92 54M30 106Q62 126 94 106',brass,5);
    icing('M34 54Q44 40 62 39',3.5);spot(76,44,4.5,2.2,16);
  });
  dot(62,78,31,glaze(56,70,38,white,snow,'#fff2cf'),cocoa,2.2);
  at(94,104,18-24*motion,1,()=>disk(0,0,9,6.5,fade(-6,7,snow,'#ffd294'),cocoa,2.3));
  portrait(62,78,.78,-5,'fish');dress([60,56,.64,-5],[64,100,.63,-4]);
}
function cap_F11(){
  const spread=6*motion;
  for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const x1=80+sx*20,y1=80+sy*18,x2=80+sx*(44+spread),y2=80+sy*(42+spread);
    line(`M${x1} ${y1}Q${80+sx*34} ${80+sy*26} ${x2} ${y2}`,navy,14.5);
    line(`M${x1} ${y1}Q${80+sx*34} ${80+sy*26} ${x2} ${y2}`,mid,8.5);
    at(x2,y2,0,1,()=>{
      p.scale(sx,sy);
      shape('M-8 13L13 13Q19 13 19 7L19 -13Q19 -19 11 -15L6 -7L6 3L-6 3Q-14 3 -8 13Z',fade(-16,15,'#fff49e','#ffc23b','#f07d2c'),cocoa,2.6);
      icing('M13 -10V6M-2 9H11',2.2);
      dot(-2,-1,6.5,fade(-6,6,'#ff9cb0','#e63e65'),navy,2.1);
    });
  }
  const body='M44 82C42 46 60 36 80 36C100 36 118 46 116 82C115 114 98 126 80 126C62 126 45 114 44 82Z';
  shape(body,enamel(62,52,72),navy,3.2);
  layer(body,()=>{
    shape('M42 98L80 126L118 98V130H42Z',fade(98,128,'#ff7898','#d6315e'),null);
    shape('M80 100L91 112L80 124L69 112Z',brass,navy,1.8);
    icing('M52 54Q60 42 76 41',3.4);spot(94,45,4,2,18);
  });
  disk(80,78,31,27,glaze(74,70,36,white,snow,'#e6f8ff'),navy,2.1);
  if(awake){
    for(const [x,y] of [[24,80],[136,80],[80,18],[80,142]])gleam(x,y,.55+.25*motion,honey,navy);
  }
  portrait(80,78,.77,3*motion,'');dress([80,56,.65,3*motion],[80,100,.63,0]);
}
function cap_F12(){
  at(98,74,10*motion,1,()=>{
    p.translate(-98,-74);
    shape('M92 32L110 10L122 36Z',enamel(106,18,32),plum,2.6);
    shape('M114 44L138 28L134 62Z',enamel(126,34,36),plum,2.6);
    shape('M86 28Q126 30 138 66L130 96L102 88L94 54Z',fade(28,96,'#73608c','#3d2c57'),plum,3);
    shape('M94 36Q118 42 126 68L118 86L102 80L96 54Z',fade(36,86,pale,mid,deep),plum,2);
    icing('M108 18L114 31M131 36L127 49',2.2);
  });
  at(134,122,-18*motion,1,()=>{
    line('M0 -18L-6 18',cocoa,5.5);line('M0 -18L-6 18','#e8a566',2.3);
    shape('M-14 -16Q0 -23 14 -14L9 -8Q0 -13 -12 -10Z',brass,cocoa,2.2);
  });
  disk(56,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  disk(92,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  shape('M26 54L13 38L38 40ZM22 78L9 69L27 64Z',enamel(18,52,32),plum,2.5);
  const rock='M20 96C14 62 34 32 68 26L104 38L118 74C128 112 108 144 68 144C34 144 24 122 20 96Z';
  shape(rock,fade(26,144,'#6d5b85','#3a2a52'),plum,3.2);
  layer(rock,()=>{
    const band='M29 94C25 66 42 42 70 37L98 48L109 76C116 106 100 132 68 132C40 132 32 114 29 94Z';
    shape(band,enamel(56,56,74),plum,2.2);
    shape('M38 92C35 70 48 52 72 48L93 56L101 78C106 100 94 120 70 120C48 120 40 106 38 92Z',fade(48,120,'#a6fff2','#69d2e7'),plum,2);
    disk(74,84,31,29,glaze(68,76,36,white,'#fff8ff','#f0d6ff'),plum,2);
    icing('M42 56Q54 44 70 43M28 84Q28 98 34 110',2.8);
  });
  gleam(112+5*motion,56-6*motion,.65+.2*motion,white,plum);
  if(awake)gleam(128,84-8*motion,.48,honey,plum);
  portrait(76,82,.76,-3,'lucky');dress([75,60,.64,-3],[77,104,.63,-2]);
}
function cap_F13(){
  const lift=-6*motion;
  line('M60 128L52 145M104 128L112 145',ink,7);line('M60 128L52 145M104 128L112 145',brass,3);
  dot(51,145,5,ink,ink,1.5);dot(113,145,5,ink,ink,1.5);
  line('M130 98Q149 102 145 120Q142 130 134 128',ink,3.4);
  dot(134,128,7.5,fade(121,135,'#ff8c9e','#d92e54'),ink,2.2);
  at(0,lift,0,1,()=>{
    line('M52 46L34 40',ink,5);
    dot(28,36,15,brass,ink,2.6);dot(28,36,10,glaze(26,34,11,white,'#fff8c4','#ffd257'),cocoa,1.8);
    const bellows='M46 62L52 54L48 48L55 41L52 34H112L109 41L116 48L112 54L118 62Z';
    shape(bellows,fade(34,62,'#585578','#2b2742'),ink,2.6);
    line('M54 41H110M50 48H114M53 54H111','#9c98bf88',2);
    box(52,24,60,12,5,brass,ink,2.4);box(104,18,12,7,3,mid,ink,2);
    if(awake)star(24,25,.65+.35*motion,'#fff89e',cocoa);
  });
  const body='M32 62Q82 54 132 62Q140 96 130 130Q82 138 34 130Q24 96 32 62Z';
  shape(body,enamel(56,74,82),mint,3.2);
  layer(body,()=>{
    box(26,72,18,46,6,'#11444c44',null);box(120,72,18,46,6,'#11444c44',null);
    icing('M40 66Q82 60 124 66',3);
  });
  dot(82,84,37,brass,ink,2.8);dot(82,84,32,'#2f3754',ink,2.2);
  at(82,84,14*motion,1,()=>{
    for(let i=0;i<6;i++)at(0,0,i*60,1,()=>line('M16 -26L28 -14','#7286b8',2));
  });
  dot(82,84,28,glaze(74,74,34,white,'#f4fffa','#c9f8ec'),mint,2.2);
  icing('M60 72Q66 60 80 59',3.2);
  portrait(82,84,.76,0,'peak');dress([82,62,.64,0],[82,106,.63,0]);
}
function cap_F14(){
  const unroll=8*motion;
  at(122,92,14*motion,1,()=>{
    shape('M0 4L14 34L22 26L28 36L12 0Z',fade(0,36,'#ff879c','#cc254d'),plum,2.3);
    dot(2,2,10.5,fade(-8,12,'#ff8da1','#d92b54'),plum,2.4);
    star(2,2,.45,brass,plum);
  });
  const sheet=`M36 34C25 64 43 90 34 ${118+unroll}L122 ${118+unroll}C131 90 113 64 124 34Z`;
  shape(sheet,enamel(62,60,88),cocoa,3.1);
  layer(sheet,()=>{
    shape(`M38 36H122V${120+unroll}H38Z`,glaze(76,72,64,white,'#fffdf0','#ffefc4',pale),null);
    line(`M48 45Q78 40 108 45M48 ${109+unroll}Q78 ${114+unroll} 108 ${109+unroll}`,'#df9642',2.4);
    icing('M39 50Q35 72 41 96',3.2);
  });
  for(const y of [22,114+unroll]){
    box(16,y+5,128,10,5,fade(y+5,y+15,'#b06249','#5e2a29'),cocoa,2.3);
    dot(16,y+10,6,brass,cocoa,2);dot(144,y+10,6,brass,cocoa,2);
    box(28,y,104,19,9,fade(y,y+19,pale,mid,deep,bottom),cocoa,2.7);
    icing(`M36 ${y+6}H116`,2.6);
    dot(36,y+10,5,cocoa,null);dot(36,y+10,2.4,pale,null);
    dot(124,y+10,5,cocoa,null);dot(124,y+10,2.4,pale,null);
  }
  if(awake){gleam(24,74-6*motion,.55,honey,cocoa);gleam(138,60-5*motion,.48,honey,cocoa)}
  portrait(78,76,.79,-3,'bee');dress([77,54,.65,-3],[79,98,.64,-2]);
}
function cap_F15(){
  at(112,126,-12*motion,1,()=>{
    shape('M-2 6C24 12 39 -8 33 -26C27 -40 11 -28 13 -12C13 -4 4 -2 -4 -6Z',fade(-28,12,pale,mid,deep,bottom),cocoa,2.8);
    icing('M25 -22Q28 -11 19 -2',2.4);
  });
  for(const x of [42,118]){
    line(`M${x} 72V136`,cocoa,6.5);line(`M${x} 72V136`,brass,3);
    dot(x,72,5,brass,cocoa,2);dot(x,136,5,brass,cocoa,2);
  }
  const glass='M48 74Q48 96 74 104Q48 112 48 136H112Q112 112 86 104Q112 96 112 74Z';
  shape(glass,glaze(66,112,56,white,'#e4ffff','#99e2f5','#67b4db'),navy,2.6);
  layer(glass,()=>{
    shape('M54 88Q80 96 106 88L80 104Z',fade(88,104,'#fff2a6','#f5b13b'),null);
    line('M80 102V124','#ffd95e',2.6+1.4*motion);
    shape(`M46 138Q80 ${112-4*motion} 114 138Z`,fade(114,138,'#fff4a3','#f2aa36','#cc7624'),'#b06424',1.6);
    icing('M55 114Q54 124 60 130M56 80Q56 88 64 94',2.4);
    dot(76,114-6*motion,1.8,white,null);dot(85,118-8*motion,1.5,'#fff6a6',null);
  });
  box(34,135,92,12,6,brass,cocoa,2.7);line('M42 139H118',snow,2);
  at(80,66,3*motion,1,()=>{
    for(const s of [-1,1]){
      dot(28*s,-22,11,fade(-32,-12,pale,mid,deep),cocoa,2.6);
      dot(28*s,-22,5.5,'#ffa8a8',null);
    }
    const head='M-40 2C-40 -30 40 -30 40 2C40 28 -40 28 -40 2Z';
    shape(head,enamel(-18,-18,66),cocoa,3.2);
    layer(head,()=>{
      disk(0,4,32,23,glaze(-2,-2,36,white,'#fff9e8','#ffe3ba'),null);
      icing('M-26 -14Q-14 -24 4 -22',3.2);spot(18,-18,4,2,15);
    });
    line('M-34 4L-46 2M-33 10L-45 13M34 4L46 2M33 10L45 13',cocoa,2);
  });
  mirror(()=>{
    at(59,97,18,1,()=>{
      disk(0,0,11,7.5,fade(-7,8,pale,mid,deep),cocoa,2.4);
      line('M-4 2L-4 5M1 2L1 5',cocoa,1.5);
    });
  });
  portrait(80,66,.78,3*motion,'cloud');dress([80,44,.64,3*motion],[80,88,.63,2*motion]);
}


function cap_Left(){
  at(131,80,-14*motion,1,()=>{
    shape('M-4 -14Q12 -26 20 -18Q15 -5 8 0Q16 8 19 20Q10 27 -4 14Z',fade(-22,22,pale,mid,deep),navy,2.8);
    icing('M2 -14Q10 -19 14 -15',2.4);
  });
  line('M22 142Q68 147 116 141M124 140l12 -2','#9feaff99',3);
  const body='M11 80C24 58 46 33 65 24Q74 20 71 33L66 55Q102 52 134 59Q141 80 134 101Q100 108 66 105L71 127Q74 140 65 136C46 127 24 102 11 80Z';
  shape(body,enamel(48,54,104),navy,3.2);
  layer(body,()=>{
    shape('M26 79Q46 58 98 61Q116 66 114 96Q92 108 48 103Q28 96 26 79Z',glaze(66,76,48,white,snow,'#e4fbff'),null);
    shape('M12 84Q46 124 74 139L72 104Q104 109 138 97V142H10Z','#21518838',null);
    for(const [x,y,r] of [[104,64,3.4],[114,70,2.7],[122,65,2.2],[112,82,2.4]])dot(x,y,r,'#235a9658',null);
    icing('M24 68Q42 45 63 30M82 57Q104 56 124 61',3.2);spot(46,45,5,2.2,-38);
  });
  at(54,113,-10+18*motion,1,()=>{
    shape('M-8 -8Q9 -6 14 7Q8 18 -6 14Q-14 5 -8 -8Z',fade(-8,16,pale,mid,deep),navy,2.5);
    line('M-1 8L2 13M5 6L8 11',navy,1.8);
  });
  line('M36 78L20 75M37 84L22 89M100 78L114 75M99 84L113 89',navy,2);
  gleam(20,52-10*motion,.72+.2*motion,white,navy);bubble(31,37-8*motion,3.8+1.2*motion);
  portrait(68,78,.79,-2,'lucky');dress([68,55,.64,-2],[68,100,.64,-2]);
}
function cap_Right(){
  for(const [x,y,r] of [[18-4*motion,98,6+2*motion],[29-3*motion,106,4.5+1.5*motion]])dot(x,y,r,'#fff4d8cc','#c97a46',1.8);
  line('M10 66H24M8 82H21M12 94H26','#ffcf78',2.6);
  for(const [x,a,c] of [[76,22-56*motion,honey],[84,-20+52*motion,'#ffd968']]){
    at(x,105,a,1,()=>{line('M0 0L-9 22L9 34',cocoa,6);line('M0 0L-9 22L9 34',c,2.8);line('M5 34L18 31M9 34L15 40',cocoa,3.1)});
  }
  const w=5*motion,body=`M150 79C135 58 113 33 95 23Q86 19 89 32L94 56Q54 53 16 ${61-w}L25 ${73-w*.5}L12 79L25 ${85+w*.5}L16 ${97+w}Q54 105 94 102L89 126Q86 139 95 135C113 125 135 100 150 79Z`;
  shape(body,enamel(102,52,102),cocoa,3.2);
  layer(body,()=>{
    shape('M10 56Q52 57 74 62L64 78L74 96Q52 101 10 102Z',fade(58,100,'#56ebd9','#159ea3'),null);
    line('M22 69H60M22 89H60','#fff3b8',2.8);
    shape('M123 64Q138 69 152 79Q138 89 123 94Q130 79 123 64Z',brass,cocoa,2.2);
    line('M127 79H148',cocoa,2);
    disk(91,80,31,22,glaze(88,76,34,white,snow,'#ffeec2'),null);
    line('M94 31L114 48M92 41L109 53','#18a9ab',3.2);
    icing('M100 32Q117 44 134 62M42 62H76',3.2);spot(114,49,4.5,2,36);
  });
  shape('M92 106Q112 102 121 114Q108 128 91 128Q97 117 92 106Z',fade(104,130,'#ffe899','#ff943b'),cocoa,2.2);
  gleam(144,54-8*motion,.65+.2*motion,'#fff7a8',cocoa);
  portrait(90,79,.78,3,'peak');dress([90,56,.64,3],[90,101,.64,3]);
}
function cap_Down(){
  line('M44 26Q40 36 44 46M116 26Q120 36 116 46','#ffbfd0',2.4);
  at(80,62,8*motion,1,()=>{
    const wing='M-15 2C-22 -22 -18 -47 0 -50C19 -53 23 -26 15 2Z';
    shape(wing,enamel(-6,-30,56),'#6b1939',3);
    layer(wing,()=>{
      shape('M-20 -18Q0 -28 20 -18L18 4H-18Z','#ffe9b088',null);
      line('M0 -44V0M0 -34L-11 -22M0 -24L11 -13M0 -14L-10 -5','#99284b',1.9);
      icing('M-11 -36Q-6 -45 6 -44',2.8);
    });
  });
  mirror(()=>at(44,80,-12-26*motion,1,()=>shape('M0 0Q-14 -7 -16 5Q-10 14 2 7Z',fade(-6,12,pale,mid,deep),'#6b1939',2.4)));
  const pod='M47 76C47 52 113 52 113 76C113 103 100 112 80 112C60 112 47 103 47 76Z';
  shape(pod,enamel(68,66,58),'#6b1939',3.2);
  layer(pod,()=>{disk(80,82,27,23,glaze(78,76,29,white,snow,'#ffebd6'),null);icing('M55 68Q62 59 75 58',3)});
  mirror(()=>at(78,104,5*motion,1,()=>{
    shape('M-53 -10Q-58 -20 -42 -18L-4 -3L0 44Q-28 29 -53 -10Z',fade(-18,44,'#fff0a6','#ffad42','#db6532'),'#6b1939',3);
    shape('M-46 -13L-28 -6L-32 4Q-42 -2 -46 -13Z','#fff9dc',null);
    line('M-34 2L-23 7M-24 14L-13 18M-15 26L-6 29','#8b2b36',2.1);icing('M-46 -14L-12 -1',2.6);
  }));
  portrait(80,78,.77,0,'bee');dress([80,56,.64],[80,100,.63]);
}
function cap_Home(){
  dot(115+3*motion,15-3*motion,4.5+motion,snow,'#a6b5c9',1.8);if(awake)dot(126,12,3.2,white,'#a6b5c9',1.5);
  box(106,26,18,28,4,fade(26,54,'#ff9a73','#d65245','#872a3b'),cocoa,2.7);box(103,22,24,8,3,'#ffb88c',cocoa,2.3);
  shape('M124 114Q141 111 143 121Q134 127 123 123Z',fade(112,126,pale,mid,deep),mint,2.6);
  mirror(()=>at(48,131,4*motion,1,()=>{
    shape('M-16 -10H14V8Q14 15 6 15H-16Q-23 15 -21 4Q-20 -10 -16 -10Z',fade(-8,15,pale,mid,deep),mint,2.8);
    line('M-13 9V14M-6 10V14',mint,2.1);icing('M-13 -4H5',2.3);
  }));
  const house='M32 70H128V121Q128 134 114 134H46Q32 134 32 121Z';
  shape(house,fade(68,134,'#fffef4','#ffefd0','#f0c98d'),cocoa,3);
  layer(house,()=>{shape('M46 134V84Q46 66 80 66Q114 66 114 84V134Z',glaze(80,92,42,white,snow,'#fff6de'),'#c98650',2.2);line('M32 76H128','#9c4b3938',6)});
  const roof='M75 21Q80 16 85 21L144 67Q150 73 141 75H19Q10 73 16 67Z';
  shape(roof,enamel(62,32,102),mint,3.2);
  layer(roof,()=>{
    shape('M80 16L152 76H80Z','#17473e30',null);
    line('M52 46Q66 54 80 46Q94 54 108 46M32 62Q48 70 64 62Q80 70 96 62Q112 70 128 62','#fff4bd88',2.6);
    line('M16 71H144','#ffd982',4.2);icing('M32 58L74 25',3.2);
  });
  dot(80,46,9.5,fade(37,55,'#fff7b8','#ffba42'),cocoa,2.3);line('M80 37V55M71 46H89',cocoa,1.7);
  at(27,104,-14-28*motion,1,()=>{shape('M-9 -6Q-15 6 -2 11Q11 10 9 -4Q4 -12 -9 -6Z',fade(-8,11,pale,mid,deep),mint,2.6);icing('M-6 -2L1 -4',2)});
  portrait(80,87,.76,0,'cloud');dress([80,65,.64],[80,109,.64]);
}
function cap_End(){
  line('M25 22L36 145',cocoa,7.6);line('M25 22L36 145',brass,3.6);
  dot(25,18,7.4,brass,cocoa,2.4);spot(23,15,2.4,1.3,-30,white);
  at(34,108,-18*motion,1,()=>{
    line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',plum,5);
    line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',honey,2.2);
  });
  const w=7*motion,flag=`M28 33Q72 ${24-w} 145 ${39-w}Q131 ${59-w*.5} 116 ${75-w*.3}Q132 ${91-w*.4} 143 ${112-w*.6}Q78 ${105-w*.3} 34 111Z`;
  shape(flag,enamel(62,48,104),plum,3.2);
  layer(flag,()=>{
    for(let r=0;r<5;r++)for(let c=0;c<2;c++)box(28+c*10,31+r*16,10,16,1,(r+c)%2?snow:ink,null);
    shape('M102 32Q114 74 104 114H152V28Z','#2c135933',null);
    disk(76,74,27,22,glaze(74,70,30,white,snow,'#f5ebff'),'#ffd269',2.2);
    icing('M54 34Q86 30 132 40',3.1);spot(64,43,5,2,-12);
  });
  dot(29,39,3.4,brass,cocoa,1.7);dot(34,104,3.4,brass,cocoa,1.7);
  star(138,23-4*motion,.76+.18*motion,honey,cocoa);
  gleam(138,75-4*motion,.6+.25*motion,white,plum);
  portrait(76,75,.78,-4,'cat');dress([74,53,.64,-4],[78,97,.64,-4]);
}
function cap_PageUp(){
  const u=4*motion,dy=-5*motion;
  shape('M14 134Q48 144 80 148Q112 144 146 134L142 142Q112 151 80 153Q48 151 18 142Z',fade(134,153,mid,deep,bottom),navy,2.5);
  const pages=`M80 123Q54 111 22 ${115-u}L16 134Q50 136 80 146Q110 136 144 134L138 ${115-u}Q106 111 80 123Z`;
  shape(pages,fade(112,146,white,snow,'#d9eef2'),navy,2.8);
  line(`M80 123V146M30 ${123-u*.5}Q54 121 71 128M130 ${123-u*.5}Q106 121 89 128`,'#78b2c4',2.1);
  line('M22 130Q52 131 74 139M138 130Q108 131 86 139','#a8d2de',1.8);
  line(`M80 ${105+dy}Q58 ${116+dy*.4} 78 125Q98 132 108 ${126-u}`,navy,2.6);
  for(const [x,y,a,c] of [[68,116+dy*.5,-18,'#ff9478'],[88,127,16,honey],[105,127-u,-12,'#ff85b3']]){
    at(x,y,a+14*motion,1,()=>shape('M-7 -4L0 0L-7 4ZM7 -4L0 0L7 4Z',c,navy,1.8));
  }
  const kite=`M80 ${14+dy}Q108 ${37+dy} 127 ${61+dy}Q105 ${87+dy} 80 ${106+dy}Q55 ${87+dy} 33 ${61+dy}Q52 ${37+dy} 80 ${14+dy}Z`;
  shape(kite,enamel(64,34+dy,86),navy,3.2);
  layer(kite,()=>{
    shape(`M80 ${14+dy}L128 ${61+dy}L80 ${61+dy}ZM80 ${61+dy}L32 ${61+dy}L80 ${107+dy}Z`,'#ffffff42',null);
    line(`M80 ${15+dy}V${105+dy}M34 ${61+dy}H126`,'#146b7866',2.2);
    disk(80,66+dy,26,21,glaze(78,61+dy,28,white,snow,'#dffef8'),null);
    icing(`M47 ${54+dy}Q61 ${34+dy} 78 ${21+dy}`,3.2);spot(96,38+dy,4.5,2,38);
  });
  line(`M22 ${76+dy}Q18 ${58+dy} 26 ${44+dy}M138 ${76+dy}Q142 ${58+dy} 134 ${44+dy}`,'#8cece0',2.4);
  gleam(122,26+dy,.65+.22*motion,'#fff5a8',navy);gleam(36,30+dy,.48+.18*motion,white,navy);
  portrait(80,66+dy,.75,2,'pearl');dress([80,44+dy,.64,2],[80,88+dy,.63,2]);
}
function cap_PageDown(){
  const s=4*motion,dy=4*motion;
  shape(`M58 44Q32 24 ${16-s*.5} 38Q12 64 26 90Q46 80 62 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
  line('M25 50Q38 45 51 54M26 64Q39 60 52 68M30 78Q42 74 54 81','#92a8df',2);
  shape(`M102 44Q128 24 ${144+s*.5} 38Q148 64 134 90Q114 80 98 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
  line('M135 50Q122 45 109 54M134 64Q121 60 108 68M130 78Q118 74 106 81','#92a8df',2);
  const tail=`M61 ${62+dy}Q52 ${34-dy} 63 ${16-dy}L74 ${30-dy*.5}L80 ${13-dy}L86 ${30-dy*.5}L97 ${16-dy}Q108 ${34-dy} 99 ${62+dy}Z`;
  shape(tail,fade(13,64,'#fff8b8','#ffb847','#ff6c52'),cocoa,2.7);
  shape(`M69 ${58+dy}Q67 ${36-dy*.5} 80 ${24-dy}Q93 ${36-dy*.5} 91 ${58+dy}Z`,'#fffce0cc',null);
  const body=`M54 ${52+dy}Q80 ${45+dy} 106 ${52+dy}C119 ${72+dy} 116 ${114+dy} 80 ${146+dy}C44 ${114+dy} 41 ${72+dy} 54 ${52+dy}Z`;
  shape(body,enamel(68,66+dy,86),navy,3.2);
  layer(body,()=>{
    shape(`M46 ${108+dy}Q80 ${126+dy} 114 ${108+dy}L80 ${149+dy}Z`,fade(108+dy,148+dy,'#fff5a8','#ffab3d','#ff614f'),null);
    disk(80,86+dy,26,22,glaze(78,81+dy,28,white,snow,'#e6ecff'),null);
    line(`M56 ${60+dy}Q51 ${92+dy} 74 ${132+dy}M104 ${60+dy}Q109 ${92+dy} 86 ${132+dy}`,'#ffd66e99',2.2);
    icing(`M54 ${72+dy}Q56 ${59+dy} 69 ${55+dy}`,3.1);spot(98,64+dy,4.2,2,32);
  });
  line(`M36 ${104+dy}V${124+dy}M124 ${104+dy}V${124+dy}`,'#ffd875',2.5);
  star(32,126-4*motion,.7+.18*motion,honey,cocoa);
  gleam(128,122-5*motion,.65+.2*motion,white,navy);
  portrait(80,86+dy,.76,-2,'fish');dress([80,64+dy,.64,-2],[80,108+dy,.63,-2]);
}


function cap_NumAdd(){
  const spin=10*motion;
  box(73,16,14,12,4,brass,cocoa,2.2);
  shape(`M80 18L${24+spin} ${11-2*motion}Q${17+spin} 16 ${25+spin} 21L80 19L${136-spin} ${11+2*motion}Q${143-spin} 16 ${135-spin} 21Z`,glaze(80,15,65,white,'#d6f8ff','#67cff6'),navy,2.4);
  if(awake)disk(80,15,54,4.5,'#ffffff88',null);
  dot(80,17,5.2,brass,cocoa,2);
  line('M52 146H108M66 135V146M94 135V146',navy,4.6);
  line('M52 146H108',brass,2);
  mirror(()=>{box(7,68-3*motion,8,24+6*motion,4,fade(68,94,'#fff5a8','#ffa820','#d47418'),cocoa,2.1);line(`M11 ${63-5*motion}V${97+5*motion}`,'#aef4ff',2.4);});
  const body='M62 26Q80 21 98 26Q106 29 105 51Q105 58 112 58Q134 57 142 62Q149 79 142 96Q134 101 112 100Q105 100 105 107Q106 129 98 135Q80 140 62 135Q54 129 55 107Q55 100 48 100Q26 101 18 96Q11 79 18 62Q26 57 48 58Q55 58 55 51Q54 29 62 26Z';
  shape(body,enamel(62,48,96),cocoa,3.2);
  layer(body,()=>{
    shape('M10 92Q80 109 150 92V144H10Z','#8c22303a',null);
    box(12,73,136,12,4,snow,null);
    box(63,111,34,11,5,brass,cocoa,1.8);
    icing('M64 31Q80 26 95 31M22 65Q33 62 47 64M114 64Q129 62 138 66',3);
  });
  shape('M46 77C46 54 114 54 114 77C114 103 46 103 46 77Z',glaze(72,66,44,white,'#f4ffff','#cdeeff','#86c9f0'),navy,2.7);
  icing('M55 64Q68 55 88 58',3);spot(98,63,4,2,25);
  mirror(()=>{dot(31,79,4.2,honey,cocoa,1.7);spot(30,77.5,1.6,1);});
  portrait(80,77,.76,0,'peak');dress([80,55,.64,0],[80,99,.63,0]);
}
function cap_NumSub(){
  const y=80-5*motion;
  line(`M22 ${y+38}Q52 ${y+44} 76 ${y+37}M94 ${y+42}Q120 ${y+46} ${138+6*motion} ${y+38}`,'#9de8ff',3.2);
  mirror(()=>{
    shape(`M36 ${y+18}L62 ${y+21}L59 ${y+32+5*motion}Q47 ${y+34+5*motion} 38 ${y+28+3*motion}Z`,'#ff7b6b',navy,2.3);
    line(`M64 ${y+23}L61 ${y+33}M54 ${y+34}H69`,navy,3.2);
  });
  const body=`M10 ${y-2}C10 ${y-20} 26 ${y-24} 58 ${y-25}Q80 ${y-30} 102 ${y-25}C134 ${y-24} 150 ${y-20} 150 ${y-2}C150 ${y+17} 133 ${y+23} 102 ${y+24}Q80 ${y+26} 58 ${y+24}C27 ${y+23} 10 ${y+17} 10 ${y-2}Z`;
  shape(body,enamel(60,y-18,96),navy,3.2);
  layer(body,()=>{
    shape(`M8 ${y+9}Q80 ${y+20} 152 ${y+9}V${y+30}H8Z`,'#1e417a40',null);
    mirror(()=>{shape(`M25 ${y-25}H37L33 ${y+25}H21Z`,'#ff7b6b',null);shape(`M39 ${y-25}H44L41 ${y+25}H36Z`,honey,null);});
    icing(`M26 ${y-18}Q80 ${y-24} 134 ${y-18}`,3.4);
  });
  mirror(()=>{
    shape(`M11 ${y-4}Q7 ${y-19} 19 ${y-22}Q27 ${y-16} 26 ${y-2}Z`,fade(y-22,y,'#ffba7a','#ff6d63'),navy,2.5);
    dot(16,y+2,3.4,brass,navy,1.6);
  });
  shape(`M45 ${y+2}C45 ${y-23} 115 ${y-23} 115 ${y+2}C115 ${y+23} 45 ${y+23} 45 ${y+2}Z`,glaze(74,y-8,46,white,'#f7ffff','#d7f8ff','#9ae4ff'),navy,2.6);
  icing(`M55 ${y-11}Q70 ${y-18} 92 ${y-15}`,2.8);spot(102,y-10,4,2,20);
  if(awake)gleam(138,y-22,.58,honey,navy);
  portrait(80,y+1,.75,-3*motion,'bee');dress([80,y-21,.64,-3*motion],[80,y+23,.63,-3*motion]);
}
function cap_NumMul(){
  const turn=14*motion;
  for(const a of [-90,-30,30,90,150,210]){
    at(80,80,a+turn,1,()=>{
      bubble(63+3*motion,0,3+1.2*motion);
      shape('M16 -12Q38 -13 54 -15Q63 -9 58 0Q63 9 54 15Q38 13 16 12Z',gradient(16,-14,60,14,pale,mid,deep,bottom),plum,2.7);
      box(38,-11,7,22,3,fade(-11,11,'#fff5a8','#ffa820','#d47418'),plum,1.8);
      icing('M24 -7H35',2.3);
      star(56,0,.92,fade(-10,10,'#e8ffff','#6bf2ff','#46a8f5'),plum);
    });
  }
  dot(80,80,39,brass,plum,2.8);
  for(const a of [0,60,120,180,240,300])at(80,80,a+turn,1,()=>dot(36.5,0,2.1,snow,plum,1.1));
  const bell='M46 80C46 57 61 46 80 46C99 46 114 57 114 80C114 103 99 114 80 114C61 114 46 103 46 80Z';
  shape(bell,enamel(68,64,48),plum,2.8);
  layer(bell,()=>{
    disk(80,82,29,26,glaze(72,72,34,white,'#fff7ff','#f5dbff',pale),null);
    icing('M54 68Q62 53 82 52',3.4);
    spot(96,56,4.5,2.2,30);
  });
  if(awake)gleam(24,36-5*motion,.55,honey,plum);
  portrait(80,80,.74,0,'pearl');dress([80,58,.64,0],[80,102,.63,0]);
}
function cap_NumDiv(){
  at(0,-6*motion,0,1,()=>{
    shape('M12 134Q14 108 38 112Q25 123 48 126Q64 128 60 143Q36 150 12 134Z',fade(110,148,'#d8ffff','#57e2fa','#1f9ed4'),navy,2.5);
    icing('M20 129Q26 119 36 121',2.6);
  });
  bubble(19,105-9*motion,4.4+1.4*motion);bubble(31,94-12*motion,3+motion);
  at(80,80,40,1,()=>{
    shape(`M-22 18Q-38 ${26+6*motion} -28 ${42+4*motion}L-18 36Z`,'#ff874d',mint,2.3);
    shape(`M22 18Q38 ${26-6*motion} 28 ${42-4*motion}L18 36Z`,'#ff874d',mint,2.3);
    const pipe='M-19 -62Q0 -72 19 -62C24 -28 28 2 24 24L19 62Q0 72 -19 62L-24 24C-28 2 -24 -28 -19 -62Z';
    shape(pipe,enamel(-10,-28,96),mint,3.2);
    layer(pipe,()=>{
      shape('M4 -74H30V74H4Z','#0d5c4e38',null);
      shape('M-7 -68H7V68H-7Z','#fff9d6b0',null);
      icing('M-14 -50Q-18 0 -14 50',3.4);
    });
    box(-24,-63,48,11,5,gradient(-24,0,24,0,'#fff7b8','#ffa820','#ffe97d','#d97b1c'),mint,2.4);
    box(-24,52,48,11,5,gradient(-24,0,24,0,'#fff7b8','#ffa820','#ffe97d','#d97b1c'),mint,2.4);
    disk(0,-64,17,5,'#196e68',mint,2);
    if(awake)shape(`M-8 -64Q0 ${-78-6*motion} 8 -64Z`,'#a8faff',mint,1.8);
  });
  shape('M49 79C49 55 111 55 111 79C111 103 49 103 49 79Z',glaze(73,69,36,white,'#fbfff2','#d7ffd8','#8df0ad'),mint,2.5);
  icing('M60 66Q72 58 88 61',2.7);spot(96,65,3.5,1.8,24);
  portrait(80,79,.74,-6,'cat');dress([78,57,.63,-6],[82,101,.63,-6]);
}
function cap_NumEq(){
  line('M10 34H150',navy,2.4);
  mirror(()=>{
    box(24,30,14,12,4,brass,plum,2);dot(31,34,3,snow,plum,1.4);
    line(`M22 44L${15-4*motion} ${30-6*motion}`,plum,3.2);
    dot(15-4*motion,28-6*motion,4.4,honey,plum,1.8);
    line('M46 78V101',plum,5.2);line('M46 78V101',brass,2);
  });
  const topBar='M22 41H138Q149 41 149 60Q149 80 138 80H22Q11 80 11 60Q11 41 22 41Z';
  shape(topBar,enamel(56,42,102),plum,3.1);
  layer(topBar,()=>{
    shape('M8 67H152V84H8Z','#6e123342',null);
    line('M12 71H148',brass,3.6);
    icing('M24 46H134',3);
  });
  mirror(()=>{box(19,50,18,17,5,'#d9f7ff',plum,2.1);});
  box(43,46,74,31,11,glaze(74,56,44,white,snow,'#fff2db'),plum,2.4);
  const botBar='M22 99H138Q149 99 149 117Q149 135 138 135H22Q11 135 11 117Q11 99 22 99Z';
  shape(botBar,enamel(56,100,102),plum,3.1);
  layer(botBar,()=>{
    shape('M8 122H152V139H8Z','#5c102d48',null);
    box(18,111,124,11,5,'#3d2445',plum,2);
    icing('M24 104H134',2.8);
  });
  mirror(()=>{
    at(38+16*motion,116.5,0,1,()=>{box(-12,-7,24,14,5,fade(-7,7,'#fff6b0','#ffa822','#d47418'),plum,2.1);dot(0,0,3.6,honey,plum,1.5);});
    dot(18,116.5,4.2,honey,plum,1.7);
  });
  portrait(80,62,.72,0,'lucky');dress([80,40,.63,0],[80,84,.63,0]);
}
function cap_NumDot(){
  line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,navy,8.5);
  line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,brass,4.2);
  bubble(124,15-3*motion,3.2+motion);bubble(142,29-8*motion,4.2+1.4*motion);
  mirror(()=>{
    at(30,104,16-34*motion,1,()=>{shape('M2 -7Q-14 -12 -18 2Q-12 13 4 7Z',fade(-10,11,'#ffc299','#ff786e'),navy,2.5);icing('M-11 -3L-4 -4',2);});
    box(50,127,23,14,7,brass,navy,2.5);
  });
  const hull='M30 86C30 53 51 36 80 36C109 36 130 53 130 86C130 119 109 136 80 136C51 136 30 119 30 86Z';
  shape(hull,enamel(62,58,82),navy,3.3);
  layer(hull,()=>{
    shape('M24 106Q80 124 136 106V142H24Z','#163b6345',null);
    shape('M34 62Q58 38 96 42Q68 48 48 76Z','#ffffff6e',null);
    icing('M40 66Q52 44 76 42',3.6);
    spot(96,46,5.5,2.5,22);
  });
  dot(80,86,37,brass,navy,2.7);
  for(const a of [0,45,90,135,180,225,270,315])at(80,86,a,1,()=>dot(33.5,0,1.9,snow,navy,1.1));
  dot(80,86,29.5,glaze(71,74,34,white,'#f7ffff','#dcf8ff','#9ee6f7'),navy,2.4);
  icing('M58 75Q65 62 82 61',3);spot(93,66,4,2,28);
  if(awake)bubble(22,68-12*motion,3.8+1.5*motion);
  portrait(80,85,.77,0,'fish');dress([80,62,.65,0],[80,107,.65,0]);
}
function cap_NumEnter(){
  const hy=64-16*motion;
  line('M42 33L65 48',cocoa,4.2);line('M42 33L65 48',brass,1.8);
  box(26,23,44,10,5,brass,cocoa,2.3);dot(34,28,4.2,honey,cocoa,1.7);
  line(`M34 32V${hy-6}`,cocoa,3);
  at(34,hy,6*motion,1,()=>{
    const gold=fade(-8,14,'#fff7b8','#ffa61e','#d97518');
    box(-6,-8,12,9,3,gold,cocoa,2);
    line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',cocoa,5.2);
    line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',gold,2.4);
  });
  const body='M72 18Q100 13 128 18Q136 22 135 42V118Q135 134 114 134H54V142Q54 147 47 143L15 119Q10 114 15 109L47 85Q54 81 54 86V95H65V42Q64 22 72 18Z';
  shape(body,enamel(82,42,108),cocoa,3.2);
  layer(body,()=>{
    shape('M10 120H142V150H10Z','#7a2f153d',null);
    for(const sx of [68,84,100,116])shape(`M${sx} 118H${sx+8}L${sx-2} 138H${sx-10}Z`,navy,null);
    icing('M74 23Q100 18 124 23M22 113L46 93',3.1);
  });
  line('M127 42V106',cocoa,2.4);
  dot(37,114,5.5,glaze(35,112,7,white,'#b8fff5','#35d6c5'),navy,1.8);
  box(73,46,52,47,15,glaze(92,60,42,white,snow,'#fff2c9'),cocoa,2.5);
  icing('M80 54Q96 48 112 52',2.5);spot(117,57,3.2,1.6,25);
  portrait(99,70,.74,0,'');dress([99,48,.63,0],[99,92,.63,0]);
}


 function summit(){
   const teal=fade(67,116,'#65f4de','#17a8a1','#205271');
   box(91,62,40,48,12,teal,navy,2.8);
   box(95,61,39,13,6,'#44d2c5',navy,2.2);
   line('M123 65v5',snow,3);
   line('M16 38L30 138',cocoa,6);line('M16 38L30 138','#efac64',2.5);
   shape(awake?'M17 40L54 34L20 55Z':'M17 40L48 46L20 56Z','#15cabb',navy,2);
   dot(16,37,3.6,brass,cocoa,1.7);
   const body='M23 119L58 36C67 13 93 13 102 36L137 119Q115 135 101 122L94 109H66L59 122Q41 135 23 119Z';
   shape(body,enamel(64,36,110),cocoa,3.2);
   layer(body,()=>{
     shape('M12 111Q35 124 51 103L72 69Q80 64 87 69L109 104Q131 122 144 104L142 144H18Z','#9c254543',null);
     shape('M47 47L63 42Q67 40 70 43L75 47Q79 51 84 46L92 38L108 46L95 13H61Z',fade(24,48,white,'#ffedc9'),null);
     icing('M61 40Q68 19 85 25M53 58L58 46',3.3);
     line('M100 41L124 99','#ffdf999c',2.2);
   });
   shape('M68 96L77 77Q80 72 83 77L92 96Z',null,cocoa,3);
   p.save();p.globalCompositeOperation='destination-out';
   shape('M69 95L80 75L91 95Z',white,null);p.restore();
   box(49,92,62,16,5,fade(92,108,'#ffe493','#db8642','#994733'),cocoa);
   line('M54 98H106','#fff1a8',2);
   dot(80,100,11,brass,cocoa,2);dot(80,100,7.5,'#176b78',cocoa,1.6);
   shape('M74 105L78 98L86 95L82 102Z',white,null);
   mirror(()=>{
     at(40,126,8,1,()=>{
       shape('M-15 -10H18V8Q18 14 11 14H-22C-32 14 -30 -2 -16 -3Z',fade(-8,14,'#8b5650','#432736'),ink,2.8);
       box(-29,7,48,9,4,'#402d48',ink,2);line('M-22 10H10','#976865',2);
       box(-17,-14,36,9,4,teal,navy,2.2);
       line('M-10 -5L-2 -3M-13 0L-5 2','#ffd77a',2.6);
       icing('M-22 3L-19 1',2);
     });
   });
   line('M45 79L29 93M112 81Q139 99 140 '+(90-23*motion),cocoa,14);
   line('M45 79L29 93M112 81Q139 99 140 '+(90-23*motion),mid,8);
   function mitten(x,y,a){
     at(x,y,a,1,()=>{
       shape('M-8 5C-15 -5 -4 -17 5 -8L7 -5Q15 -8 11 3Q6 14 -5 10Z',fade(-9,11,snow,'#ffcb91'),cocoa);
       line('M6 -5L5 -2',cocoa,1.9);
     });
   }
   mitten(25,92,8);mitten(139,94-31*motion,122-155*motion);
   portrait(80,59,.77,0,'peak');dress([80,34,.62],[80,78,.59]);
 }
 // B • one soft striped stem and two glassy, unequal wing lobes.
 function bumble(){
   const wing=(path,x,y,r,arc,vein)=>{
     shape(path,glaze(x,y,r,'#ffffff','#cbfaff','#63d8fa','#6294e6'),navy,3.1);
     icing(arc,4);line(vein,'#5eb8de',2.3);
   };
   at(72,79,-7*motion,1,()=>{
     p.translate(-72,-79);
     wing('M62 79Q52 12 102 15C145 17 145 77 103 82Z',94,29,64,'M85 26Q106 12 123 36','M76 70Q88 43 109 37M83 56L81 38');
     wing('M64 77C145 55 173 132 113 143Q64 151 64 77Z',101,87,65,'M103 82Q131 85 135 107','M78 85Q91 112 118 122M101 113L100 129');
     gleam(117,55,.82);gleam(122,106,.77);spot(110,61,3,2);
     line('M92 75Q110 70 113 65M113 138Q128 134 132 122','#eaffffb8',3);
     dot(121,46,2.7,white,null);dot(111,101,2.2,white,null);
   });
   shape('M39 118L52 150L69 126Z',cocoa,ink,2.5);
   const abdomen='M23 77Q19 126 52 137Q89 137 85 86Z';
   shape(abdomen,enamel(46,101,55),cocoa,3);
   layer(abdomen,()=>{
     line('M18 91Q55 116 90 91M21 113Q60 137 89 108','#4c2943',10);
     icing('M29 100L35 116');
   });
   for(const n of [-1,1]){
     const x=51+27*n;
     line(`M${51+11*n} 45Q${51+9*n} 30 ${x} ${n<0?17:16}`,ink,4.6);
     dot(x,n<0?17:16,6.8,cocoa,ink,2.5);spot(x-1,(n<0?17:16)-2,2.6,1.5);
   }
   const head='M13 65C18 19 88 24 92 66C96 113 6 112 13 65Z';
   shape(head,enamel(37,49,74),cocoa,3.2);
   layer(head,()=>{
     shape('M10 81Q50 66 96 79L90 106H10Z','#fffbdc61',null);
     icing('M22 55Q28 41 47 40',3.8);spot(59,39,4,2,10);
   });
   at(24,101,28-71*motion,1,()=>disk(0,0,8,12,fade(-11,11,'#935862','#432439'),ink,2.4));
   at(83,98,-34+76*motion,1,()=>disk(0,0,8,12,fade(-11,11,'#935862','#432439'),ink,2.4));
   portrait(52,68,.85,-4,'bee');dress([50,45,.69,-5],[54,94,.66,-4]);
 }
 // C • the striped tail hooks back up, leaving a crescent of open air.
 function crescent(){
   const tail=awake?'M63 57C13 109 79 146 133 78C167 67 141 139 83 145C9 151 -1 70 44 43Z':
     'M63 57C13 112 83 143 126 91C155 60 157 139 86 145C14 152 -3 82 44 43Z';
   shape(tail,enamel(67,80,91),cocoa,3.2);
   layer(tail,()=>{
     shape('M29 79C18 131 83 152 129 104Q79 153 60 87Z','#fff1c1',null);
     shape('M109 91Q139 111 121 138L157 144V59H122Z',fade(90,130,snow,'#ffd899'),null);
     for(const stripe of ['M14 96L41 98L21 106','M26 118L51 114L35 129','M58 149L65 128L71 150','M87 150L90 127L102 146'])
       shape(stripe,'#bb4c26bc',null);
     icing('M34 118Q55 146 98 138M130 96L136 91',3);
   });
   const head='M24 47Q23 28 38 14Q43 9 59 29Q70 26 81 29Q101 9 105 20Q111 35 106 52C116 95 34 101 23 69Q19 58 24 47Z';
   shape(head,glaze(68,58,55,white,snow,pale,mid),cocoa,3);
   layer(head,()=>{
     shape('M13 67Q55 55 62 21L28 0Z',enamel(31,24,60),null);
     shape('M74 19Q82 47 113 49L118 13Z',mid,null);
     shape('M31 41Q32 29 39 22L51 32Z M86 34L100 25Q103 34 101 41Z','#ff9289',cocoa,1.4);
     line('M61 28L60 36M68 27L68 39M75 29L76 35','#f19840',3.4);
     spot(32,48,5,2.5,-40);
   });
   line('M30 63L12 60M31 69L14 74M100 62L116 58M100 68L117 72',cocoa,2.2);
   portrait(66,56,.87,3,'cat');
   for(const [x,y,a] of [[45,86,-17],[86,82,24]]){
     at(x,y,a,1,()=>{
       shape('M-9 -7C-18 8 -2 17 7 9Q13 3 9 -6',fade(-7,12,snow,'#ffcf87'),cocoa,2.5);
       line('M-4 6V10M1 7V11','#cc7947',1.5);
     });
   }
   dress([66,34,.62,4],[65,79,.65,5]);
   at(120+8*motion,55-14*motion,8+22*motion,1,()=>{
     star(0,0,1.03,fade(-10,10,'#fff381','#ffb127','#ed811d'),'#964629');spot(-2,-3,2.5,1.3);
   });
   gleam(137,41-15*motion,.47,honey,cocoa);
 }
 // S • one continuously tapering curve. The lower stroke ends in a raised tail.
 function squiggle(){
   const body='M107 28C50 -4 -11 61 43 91C64 102 115 98 100 115C83 131 42 125 26 98C18 87 13 99 20 116C45 179 161 141 128 97C103 67 22 73 56 49Q70 40 94 53Z';
   shape(body,enamel(43,52,124),mint,3.35);
   layer(body,()=>{
     shape('M27 44C22 95 136 76 115 114Q108 126 90 130C139 101 23 110 18 70Z',fade(65,101,'#fffbaa','#ffcf54'),null);
     shape('M18 100Q36 154 105 132Q53 175 12 122Z','#ffea77',null);
     line('M49 81L44 93M65 87L62 99M80 90L78 100M96 94L92 104M110 100L105 108','#d58a40',1.55);
     for(const [x,y,k] of [[31,50,4],[44,65,3],[37,59,2.5],[124,105,4.8],[127,96,2.2],[121,120,3.7],[54,129,3],[63,133,2]])
       dot(x,y,k,'#11695586',null);
     icing('M30 43Q41 28 60 25M121 96Q133 106 121 120',3.3);
     spot(23,105,4,1.7,68);
   });
   const head='M72 41C80 10 131 14 137 39Q153 45 145 58C134 73 76 76 71 56Q69 49 72 41Z';
   shape(head,enamel(90,37,74),mint,3);
   layer(head,()=>{
     shape('M66 57Q85 43 97 53Q110 57 130 50Q140 46 151 57L145 85H68Z',fade(56,80,snow,'#ffe475'),null);
     for(const [x,y,r] of [[78,42,2.5],[81,36,2],[137,44,1.7]])dot(x,y,r,'#1373567a',null);
     icing('M85 30Q95 23 110 25',3);spot(119,28,4,2,18);
   });
   portrait(111,46,.79,3,'snake');dress([106,33,.64,4],[102,70,.6,6]);
 }
 // The same comma key carries a curled body, a small < fin and two swept 《 wings.
 function skipper(){
   const coral=fade(28,107,'#ffef9e','#ffa750','#ff6661','#c63762');
   const finEdge='#9c3648';
   at(88,83,-7*motion,1,()=>{
     p.translate(-88,-83);
     for(const dx of [21,0]){
       at(dx,dx*.4,0,1,()=>{
         shape('M101 103Q64 89 66 76C68 60 92 32 124 13Q129 33 96 67Q115 70 126 83Q130 94 117 95L111 95Q123 111 101 103Z',coral,finEdge,2.8);
         shape('M117 30Q97 46 81 72L112 85L90 65Z','#fff6c5bb',null);
         icing('M104 37L117 24M110 78L118 83',2.9);
         line('M96 67L89 72M111 95L100 91',finEdge,1.9);
       });
     }
   });
   const body='M23 75C30 40 86 33 103 70C119 105 85 140 48 143Q39 143 44 137Q58 125 56 118C27 115 15 96 23 75Z';
   shape(body,enamel(47,56,86),navy,3.3);
   layer(body,()=>{
     shape('M11 91Q36 118 83 98Q70 132 36 145L15 125Z',fade(90,138,'#effffd','#69edfc'),null);
     for(const [x,y,r] of [[51,55,3],[41,61,2],[92,98,3],[83,108,2],[95,90,1.7],[71,122,2.4]])
       dot(x,y,r,'#e4ffff9e',null);
     icing('M32 68Q38 57 54 52',3.9);spot(65,52,5,2,7);
     line('M62 132Q100 115 102 82','#aeffff9b',2.2);
   });
   shape('M24 81L7 94Q4 97 9 100L28 110Q38 112 33 103L22 96L27 91Q34 81 24 81Z',coral,finEdge,2.55);
   icing('M11 96L24 86',2.4);
   portrait(64,78,.83,-10,'fish');dress([58,54,.74,-12],[68,103,.72,-10]);
   bubble(23,54-5*motion,4.5+2*motion);bubble(14,39-8*motion,2.9+1.6*motion);
   if(awake){bubble(34,40-11*motion,3+3*motion);bubble(51,39-19*motion,2+1.5*motion)}
 }
 // The period grows into a pearl cradled by a fan, with two right-facing lips.
 function pearlie(){
   const rim='#85365d';
   const fan='M24 104Q4 96 16 74Q5 56 27 49Q25 27 48 32Q60 7 79 26Q99 9 111 34Q135 30 132 55Q152 64 138 82L115 117Z';
   shape(fan,enamel(56,32,108),rim,3.1);
   layer(fan,()=>{
     for(const [x,y,a] of [[17,74,-9],[27,49,-8],[48,32,-7],[79,26,-5],[111,34,7],[132,55,5]]){
       shape(`M80 110Q${x+a} ${y+24} ${x} ${y}Q${x+10} ${y+28} 80 110Z`,'#a829655e',null);
       line(`M${x+6} ${y+7}Q${x+12} ${y+26} 80 110`,'#fff4e2ad',2.6);
     }
     icing('M52 32Q61 19 71 28M87 26Q98 20 105 33',3.2);
   });
   disk(76,99,58,22,'#863365',rim,2.2);
   for(const offset of [0,-16]){
     at(offset,0,0,1,()=>{
       shape('M109 37Q109 30 116 34L152 80Q156 85 150 92L106 133Q96 139 101 126L139 84Z',
         gradient(125,35,140,120,'#fff1c4','#ffaf85','#fff0b3','#fa8390'),rim,2.5);
       icing('M117 40L145 77M148 89L126 109',2.5);
     });
   }
   const gem=glaze(55,56,61,white,'#fffde9','#ffe2ef','#c29cef','#9062b5');
   dot(68,77,37,gem,plum,2.7);
   icing('M39 69Q45 49 66 46',4);
   line('M50 102Q71 117 96 91','#9bfbffa8',3);
   spot(50,57,6,3,-40,white);
   shape('M12 93C39 109 91 112 128 91Q125 118 109 120Q100 138 80 135Q63 151 47 132Q28 133 26 115Q13 111 12 93Z',fade(97,145,pale,mid,deep,bottom),rim,3.1);
   line('M17 99Q66 124 121 98','#fff6bf',4);
   line('M26 115L22 106M47 132L40 115M80 135L84 116M109 120L113 109',rim,1.9);
   for(const [x,y] of [[58,125],[68,129],[96,119]])dot(x,y,2.2,shine,null);
   portrait(68,77,.83,-4,'pearl');dress([66,50,.77,-5],[68,102,.72,2]);
   for(const [x,y,r] of [[110,57-14*motion,1.1],[122,44-16*motion,.48],[25,56-24*motion,.55]])
     gleam(x,y,r,white,'#a34477');
 }
 // Space • a low horizontal whale with a bank of cloud along the top.
 function cirrus(){
   p.save();p.translate(0,11);p.scale(1,.9);
   if(hat==='none'||awake){
     at(hat==='none'?64:91,53,hat==='none'?-5:19,.92+.08*motion,()=>{
       shape('M-5 0Q-6 -24 -24 -23C-41 -22 -28 -46 -13 -35Q-6 -29 0 -17Q4 -40 20 -43C41 -46 35 -21 20 -29Q6 -29 6 0Z',fade(-41,2,white,'#8fe5ff','#50b7fa'),navy,2.2);
       bubble(-8,-44,4.5);bubble(34,-22,3);
       icing('M-27 -30Q-23 -35 -17 -32',2.1);
     });
   }
   const body='M9 91Q9 53 48 50C92 42 98 88 125 80C129 66 103 60 113 41Q129 39 136 59Q143 45 154 51Q158 70 141 79C141 119 109 132 60 132Q10 132 9 91Z';
   shape(body,enamel(46,69,109),navy,3.1);
   layer(body,()=>{
     shape('M7 96C29 108 115 119 139 84Q131 140 72 143Q7 143 7 96Z',glaze(57,125,66,white,'#e1ffff','#85cef8'),null);
     line('M38 111L43 126M52 113L55 129M65 115L66 128M78 113L77 126','#8fbfe8',1.8);
     icing('M17 83Q18 77 24 73M117 47Q124 49 128 58M149 56L145 63',2.9);
     for(const [x,y,a] of [[97,83,3.1],[108,89,2.4],[117,87,1.7],[94,91,1.4]])dot(x,y,a,shine,null);
   });
   shape('M13 73C5 64 14 53 25 53Q27 37 45 42Q57 22 74 43Q96 38 96 58C110 58 114 78 96 76Q85 76 80 71Q63 79 51 70C42 75 35 77 27 71Q19 77 13 73Z',glaze(50,46,54,white,'#effeff','#bbdbff','#97a5eb'),navy,2.45);
   icing('M30 53Q35 45 43 49M53 43Q61 35 67 45M17 61L21 59',3.2);
   at(96,104,14-50*motion,1,()=>{
     shape('M-7 -8Q8 -11 26 3Q21 18 4 12Q-5 9 -7 0',fade(-8,13,pale,mid,deep),navy);
     icing('M3 -3L14 1',2.2);
   });
   portrait(54,89,.88,3,'cloud');dress([55,60,.87],[54,111,.78,3]);
   gleam(112,70,.55,'#fff7a6',navy);
   if(awake){bubble(30,31,6);bubble(15,24,3.7)}
   p.restore();
 }
 // Command • weave one continuous cord, preserving the four open loops of ⌘.
 function lucky(){
   const knot='M55 55H34C3 55 4 13 34 13Q55 13 55 34V126Q55 147 34 147C4 147 3 105 34 105H126C157 105 156 147 126 147Q105 147 105 126V34Q105 13 126 13C156 13 157 55 126 55Z';
   line(knot,mint,18);line(knot,gradient(35,7,131,150,pale,mid,deep,mid,deep),12.7);
   line(knot,'#fffeb051',3.1);
   icing('M17 29Q20 17 33 17M109 30Q111 17 126 17M17 128Q17 136 27 141M142 125Q143 116 133 112',3);
   for(const n of [0,1,2,3]){
     at(80,80,90*n,1,()=>{
       at(-29,-29,-5+13*motion,1,()=>{
         shape('M1 1Q-23 2 -20 -19Q2 -23 1 1Z',gradient(-20,-20,0,0,'#f6ff8e','#9fec59','#17b480'),mint,2);
         line('M-12 -11L0 0',mint,1.7);
       });
     });
   }
   mirror(()=>{
     shape('M60 80Q31 89 30 64Q56 64 60 80Z',brass,'#865222',2);
     disk(65,120,6.2,10,fade(111,129,pale,mid,deep),mint,2);
   });
   shape('M59 94L98 94L103 119Q80 128 57 119Z',fade(100,123,mid,deep,bottom),mint,2.3);
   line('M61 116Q80 123 99 116','#ffc55d',2.8);
   const face='M46 79Q46 51 80 47Q114 51 114 79Q115 105 80 105Q45 105 46 79Z';
   shape(face,glaze(72,76,40,white,'#fffbd6','#a2ffd9',mid),mint,3);
   shape('M47 75Q43 45 74 48Q61 32 71 20L82 41Q95 24 97 32Q100 41 91 48Q113 48 114 75Q99 67 96 59Q93 69 84 71Q75 68 71 60Q64 71 47 75Z',enamel(66,37,58),mint,2.5);
   icing('M53 62Q55 55 66 54',2.8);
   gleam(82,55,1.18,brass,'#8e5023');
   portrait(80,81,.7,0,'lucky');dress([80,55,.73],[80,102,.64]);
   if(awake){gleam(20,83-7*motion,.52+.42*motion,brass,cocoa);gleam(136,73+7*motion,.36+.31*motion,brass,cocoa)}
 }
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
 const draw={D:cap_D,E:cap_E,F:cap_F,G:cap_G,H:cap_H,I:cap_I,J:cap_J,K:cap_K,L:cap_L,M:cap_M,N:cap_N,O:cap_O,P:cap_P,Q:cap_Q,R:cap_R,T:cap_T,U:cap_U,V:cap_V,W:cap_W,X:cap_X,Y:cap_Y,Z:cap_Z,Grave:cap_Grave,Minus:cap_Minus,Equal:cap_Equal,BracketL:cap_BracketL,BracketR:cap_BracketR,Backslash:cap_Backslash,Semi:cap_Semi,Quote:cap_Quote,Slash:cap_Slash,Esc:cap_Esc,Backspace:cap_Backspace,Tab:cap_Tab,CapsLock:cap_CapsLock,Enter:cap_Enter,Shift:cap_Shift,Fn:cap_Fn,Control:cap_Control,Option:cap_Option,Win:cap_Win,Alt:cap_Alt,Delete:cap_Delete,Clear:cap_Clear,Digit0:cap_Digit0,F1:cap_F1,Num0:cap_Num0,Up:cap_Up,F2:cap_F2,F3:cap_F3,F4:cap_F4,F5:cap_F5,F6:cap_F6,F7:cap_F7,F8:cap_F8,Digit1:cap_Digit1,Digit2:cap_Digit2,Digit3:cap_Digit3,Digit4:cap_Digit4,Digit5:cap_Digit5,Digit6:cap_Digit6,Digit7:cap_Digit7,Digit8:cap_Digit8,Digit9:cap_Digit9,Num1:cap_Num1,Num2:cap_Num2,Num3:cap_Num3,Num4:cap_Num4,Num5:cap_Num5,Num6:cap_Num6,Num7:cap_Num7,Num8:cap_Num8,Num9:cap_Num9,F9:cap_F9,F10:cap_F10,F11:cap_F11,F12:cap_F12,F13:cap_F13,F14:cap_F14,F15:cap_F15,Left:cap_Left,Right:cap_Right,Down:cap_Down,Home:cap_Home,End:cap_End,PageUp:cap_PageUp,PageDown:cap_PageDown,NumAdd:cap_NumAdd,NumSub:cap_NumSub,NumMul:cap_NumMul,NumDiv:cap_NumDiv,NumEq:cap_NumEq,NumDot:cap_NumDot,NumEnter:cap_NumEnter,A:summit,B:bumble,C:crescent,S:squiggle,Comma:skipper,Period:pearlie,Space:cirrus,Command:lucky};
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

function shareKeys(ctx, w, h, p, values) {
  if (!ctx || !(w > 0) || !(h > 0)) return;

  function parseHex(hex) {
    if (typeof hex !== 'string') return null;
    var m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mix(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function rgbStr(c, a) {
    var r = Math.round(c[0]);
    var g = Math.round(c[1]);
    var b = Math.round(c[2]);
    return a === undefined ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
  }

  function relLum(c) {
    var s = [c[0] / 255, c[1] / 255, c[2] / 255];
    for (var i = 0; i < 3; i++) {
      s[i] = s[i] <= 0.03928 ? s[i] / 12.92 : Math.pow((s[i] + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
  }

  function clampHeat(v) {
    return typeof v === 'number' && isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0;
  }

  var vals = values && typeof values === 'object' ? values : null;

  function getHeat(key, alt) {
    if (!vals) return 0;
    var v = clampHeat(vals[key]);
    if (alt) {
      var a = clampHeat(vals[alt]);
      if (a > v) v = a;
    }
    return v;
  }

  function rr(x, y, rw, rh, r) {
    var rad = Math.min(r, rw * 0.5, rh * 0.5);
    if (rad < 0) rad = 0;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, rad);
    ctx.arcTo(x + rw, y + rh, x, y + rh, rad);
    ctx.arcTo(x, y + rh, x, y, rad);
    ctx.arcTo(x, y, x + rw, y, rad);
    ctx.closePath();
  }

  function drawArrow(cx, cy, sz, dir, color) {
    var hw = sz * 0.54;
    var hh = sz * 0.42;
    ctx.fillStyle = color;
    ctx.beginPath();
    if (dir === 'Up') {
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy + hh);
      ctx.lineTo(cx - hw, cy + hh);
    } else if (dir === 'Down') {
      ctx.moveTo(cx, cy + hh);
      ctx.lineTo(cx + hw, cy - hh);
      ctx.lineTo(cx - hw, cy - hh);
    } else if (dir === 'Left') {
      ctx.moveTo(cx - hh, cy);
      ctx.lineTo(cx + hh, cy - hw);
      ctx.lineTo(cx + hh, cy + hw);
    } else {
      ctx.moveTo(cx + hh, cy);
      ctx.lineTo(cx - hh, cy - hw);
      ctx.lineTo(cx - hh, cy + hw);
    }
    ctx.closePath();
    ctx.fill();
  }

  var idleMain = [28, 43, 70];
  var idleMod = [23, 37, 62];
  var midTeal = [23, 150, 158];
  var hotAqua = [56, 214, 196];
  var pTeal = p && parseHex(p.teal);
  if (pTeal && pTeal[1] >= pTeal[0] + 20 && pTeal[2] >= pTeal[0] + 15) {
    midTeal = mix(midTeal, pTeal, 0.35);
    hotAqua = mix(hotAqua, mix(pTeal, [160, 255, 240], 0.35), 0.25);
  }

  var ramp = [
    [0.00, idleMain],
    [0.15, [26, 61, 92]],
    [0.38, [19, 96, 115]],
    [0.62, midTeal],
    [0.82, hotAqua],
    [1.00, [140, 247, 224]]
  ];

  function heatColor(t, isMod) {
    if (t <= 0) return isMod ? idleMod : idleMain;
    var u = Math.pow(t, 0.85);
    for (var i = 1; i < ramp.length; i++) {
      if (u <= ramp[i][0]) {
        var span = ramp[i][0] - ramp[i - 1][0];
        var f = span > 0 ? (u - ramp[i - 1][0]) / span : 0;
        return mix(ramp[i - 1][1], ramp[i][1], f);
      }
    }
    return ramp[ramp.length - 1][1];
  }

  // Row definitions: each row spans exact 15.00u
  // Key tuple: [key, label, widthU, opts]
  // opts: { alt, mod, small, align, fn, home, gapBefore, arrow, xOverride }
  var rows = [
    [
      ['Esc', 'Esc', 1.56, { mod: 1, fn: 1 }],
      ['F1', 'F1', 1.06, { mod: 1, fn: 1, gapBefore: 0.24 }],
      ['F2', 'F2', 1.06, { mod: 1, fn: 1 }],
      ['F3', 'F3', 1.06, { mod: 1, fn: 1 }],
      ['F4', 'F4', 1.06, { mod: 1, fn: 1 }],
      ['F5', 'F5', 1.06, { mod: 1, fn: 1, gapBefore: 0.24 }],
      ['F6', 'F6', 1.06, { mod: 1, fn: 1 }],
      ['F7', 'F7', 1.06, { mod: 1, fn: 1 }],
      ['F8', 'F8', 1.06, { mod: 1, fn: 1 }],
      ['F9', 'F9', 1.06, { mod: 1, fn: 1, gapBefore: 0.24 }],
      ['F10', 'F10', 1.06, { mod: 1, fn: 1 }],
      ['F11', 'F11', 1.06, { mod: 1, fn: 1 }],
      ['F12', 'F12', 1.06, { mod: 1, fn: 1 }]
    ],
    [
      ['`', '`', 1, { alt: '~' }],
      ['1', '1', 1, { alt: '!' }],
      ['2', '2', 1, { alt: '@' }],
      ['3', '3', 1, { alt: '#' }],
      ['4', '4', 1, { alt: '$' }],
      ['5', '5', 1, { alt: '%' }],
      ['6', '6', 1, { alt: '^' }],
      ['7', '7', 1, { alt: '&' }],
      ['8', '8', 1, { alt: '*' }],
      ['9', '9', 1, { alt: '(' }],
      ['0', '0', 1, { alt: ')' }],
      ['-', '-', 1, { alt: '_' }],
      ['=', '=', 1, { alt: '+' }],
      ['Backspace', 'Bksp', 2, { mod: 1, align: 'right' }]
    ],
    [
      ['Tab', 'Tab', 1.5, { mod: 1, align: 'left' }],
      ['Q', 'Q', 1],
      ['W', 'W', 1],
      ['E', 'E', 1],
      ['R', 'R', 1],
      ['T', 'T', 1],
      ['Y', 'Y', 1],
      ['U', 'U', 1],
      ['I', 'I', 1],
      ['O', 'O', 1],
      ['P', 'P', 1],
      ['[', '[', 1, { alt: '{' }],
      [']', ']', 1, { alt: '}' }],
      ['\\', '\\', 1.5, { alt: '|' }]
    ],
    [
      ['Caps', 'Caps', 1.75, { mod: 1, align: 'left' }],
      ['A', 'A', 1],
      ['S', 'S', 1],
      ['D', 'D', 1],
      ['F', 'F', 1, { home: 1 }],
      ['G', 'G', 1],
      ['H', 'H', 1],
      ['J', 'J', 1, { home: 1 }],
      ['K', 'K', 1],
      ['L', 'L', 1],
      [';', ';', 1, { alt: ':' }],
      ["'", "'", 1, { alt: '"' }],
      ['Enter', 'Enter', 2.25, { mod: 1, align: 'right' }]
    ],
    [
      ['Shift', 'Shift', 2.25, { mod: 1, align: 'left' }],
      ['Z', 'Z', 1],
      ['X', 'X', 1],
      ['C', 'C', 1],
      ['V', 'V', 1],
      ['B', 'B', 1],
      ['N', 'N', 1],
      ['M', 'M', 1],
      [',', ',', 1, { alt: '<' }],
      ['.', '.', 1, { alt: '>' }],
      ['/', '/', 1, { alt: '?' }],
      ['Shift', 'Shift', 2.75, { mod: 1, align: 'right' }]
    ],
    [
      ['Ctrl', 'Ctrl', 1.25, { mod: 1 }],
      ['Alt', 'Alt', 1.25, { mod: 1 }],
      ['Cmd', 'Cmd', 1.25, { mod: 1 }],
      ['Space', 'Space', 5.75, { alt: ' ', small: 1 }],
      ['Cmd', 'Cmd', 1.25, { mod: 1 }],
      ['Alt', 'Alt', 1.25, { mod: 1 }],
      ['Left', '', 1, { mod: 1, arrow: 'bot' }],
      ['Up', '', 1, { mod: 1, arrow: 'top' }],
      ['Down', '', 1, { mod: 1, arrow: 'bot', xOverride: 13 }],
      ['Right', '', 1, { mod: 1, arrow: 'bot', xOverride: 14 }]
    ]
  ];

  var pad = Math.min(4, Math.max(2, Math.round(w * 0.009 * 2) / 2));
  var innerW = Math.max(1, w - pad * 2);
  var innerH = Math.max(1, h - pad * 2);
  var gap = Math.max(1.5, Math.min(3.5, innerW * 0.0075));
  var fnGap = gap * 1.25;
  var u = (innerW + gap) / 15;

  var availH = Math.max(1, innerH - (4 * gap + fnGap));
  var rowH = availH / 5.74;
  var fnH = rowH * 0.74;
  var arrowGap = Math.max(1.2, gap * 0.55);
  var arrowH = (rowH - arrowGap) * 0.5;

  var mainFont = Math.max(6.4, Math.min(10.5, rowH * 0.41));
  var modFont = Math.max(5.8, Math.min(8.5, rowH * 0.34));
  var fnFont = Math.max(5.8, Math.min(8.5, fnH * 0.46));
  var arrowSize = Math.max(4.0, Math.min(6.4, arrowH * 0.52));

  ctx.save();

  // Dark navy keyboard chassis strictly inside [0, w] x [0, h]
  var chassisR = Math.min(7, h * 0.055);
  rr(0, 0, w, h, chassisR);
  ctx.fillStyle = '#111d34';
  ctx.fill();

  rr(0.5, 0.5, Math.max(0, w - 1), Math.max(0, h - 1), Math.max(0, chassisR - 0.5));
  ctx.strokeStyle = '#223454';
  ctx.lineWidth = 1;
  ctx.stroke();

  function drawKey(key, label, x, y, kw, kh, opts) {
    if (kw <= 0 || kh <= 0) return;
    var t = getHeat(key, opts.alt);
    var isMod = !!opts.mod;
    var base = heatColor(t, isMod);
    var kr = opts.arrow
      ? Math.max(1.5, Math.min(2.6, kh * 0.22))
      : Math.max(2.0, Math.min(3.8, kh * 0.17));

    // Tactile bottom skirt shadow
    rr(x, y + 0.9, kw, kh, kr);
    ctx.fillStyle = 'rgba(5,10,22,0.72)';
    ctx.fill();

    // Keycap top surface with subtle overhead studio gradient
    var grad = ctx.createLinearGradient(0, y, 0, y + kh);
    grad.addColorStop(0, rgbStr(mix(base, [255, 255, 255], t > 0 ? 0.09 : 0.04)));
    grad.addColorStop(1, rgbStr(mix(base, [8, 15, 30], t > 0 ? 0.08 : 0.10)));
    rr(x, y, kw, kh, kr);
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp rim border
    rr(x + 0.375, y + 0.375, Math.max(0, kw - 0.75), Math.max(0, kh - 0.75), Math.max(0, kr - 0.375));
    ctx.lineWidth = 0.75;
    if (t > 0) {
      ctx.strokeStyle = rgbStr(mix(base, [215, 255, 248], 0.34 + t * 0.22), 0.55 + t * 0.32);
    } else {
      ctx.strokeStyle = isMod ? 'rgba(116,146,196,0.18)' : 'rgba(116,146,196,0.24)';
    }
    ctx.stroke();

    // Subtle top chamfer highlight
    if (kw > kr * 2 + 1) {
      ctx.beginPath();
      ctx.moveTo(x + kr, y + 0.75);
      ctx.lineTo(x + kw - kr, y + 0.75);
      ctx.strokeStyle = t > 0 ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }

    // Contrasting legend color based on actual keycap relative luminance
    var lum = relLum(base);
    var fg;
    if (lum >= 0.19) {
      fg = '#081426';
    } else if (t > 0) {
      fg = rgbStr(mix([214, 240, 252], [248, 253, 255], Math.min(1, t * 2)));
    } else {
      fg = isMod ? '#7d93b8' : '#9eb3d4';
    }

    if (opts.arrow) {
      drawArrow(x + kw * 0.5, y + kh * 0.5, arrowSize, key, fg);
      return;
    }

    var fs = opts.fn ? fnFont : (isMod || opts.small) ? modFont : mainFont;
    var weight = t >= 0.25 ? '600' : '500';
    ctx.font = weight + ' ' + fs.toFixed(2) + 'px system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';

    var inset = Math.max(3, Math.min(5.5, kw * 0.14));
    var tx;
    if (opts.align === 'left') {
      ctx.textAlign = 'left';
      tx = x + inset;
    } else if (opts.align === 'right') {
      ctx.textAlign = 'right';
      tx = x + kw - inset;
    } else {
      ctx.textAlign = 'center';
      tx = x + kw * 0.5;
    }
    ctx.fillText(label, tx, y + kh * 0.52);

    // Subtle tactile homing bar on F and J
    if (opts.home) {
      var hw = Math.max(3, kw * 0.22);
      var hh = Math.max(0.75, kh * 0.045);
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = fg;
      ctx.fillRect(x + (kw - hw) * 0.5, y + kh * 0.82, hw, hh);
      ctx.restore();
    }
  }

  var curY = pad;
  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var rh = r === 0 ? fnH : rowH;
    var curU = 0;

    for (var k = 0; k < row.length; k++) {
      var spec = row[k];
      var key = spec[0];
      var label = spec[1];
      var wU = spec[2];
      var opts = spec[3] || {};

      if (opts.gapBefore) curU += opts.gapBefore;
      var xU = opts.xOverride !== undefined ? opts.xOverride : curU;

      var x = pad + xU * u;
      var kw = wU * u - gap;
      var ky = curY;
      var kh = rh;

      if (opts.arrow === 'top') {
        kh = arrowH;
      } else if (opts.arrow === 'bot') {
        ky = curY + arrowH + arrowGap;
        kh = arrowH;
      }

      drawKey(key, label, x, ky, kw, kh, opts);

      if (opts.xOverride === undefined) {
        curU += wU;
      }
    }

    curY += rh + (r === 0 ? fnGap : gap);
  }

  ctx.restore();
}

function shareFigure(ctx, w, h, p, mode, labels, values) {
  if (!ctx || !(w > 0) || !(h > 0)) return;

  const pal = p || {};
  const C = {
    ink: pal.ink || '#18181b',
    dim: pal.dim || '#71717a',
    accent: pal.accent || '#2563eb',
    teal: pal.teal || '#0d9488',
    tint: pal.tint || '#eff6ff',
    paper: pal.paper || '#ffffff',
    rule: pal.rule || '#e4e4e7',
  };
  const lbls = Array.isArray(labels) ? labels : [];
  const vals = Array.isArray(values) ? values : [];
  const pad = 3;
  const FONT_FAMILY = 'system-ui, sans-serif';

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return Math.min(hi, Math.max(lo, 0));
    return Math.min(hi, Math.max(lo, n));
  }

  function hexToRgb(hex) {
    const s = String(hex || '').replace('#', '').trim();
    if (s.length === 3) {
      return [
        parseInt(s[0] + s[0], 16) || 0,
        parseInt(s[1] + s[1], 16) || 0,
        parseInt(s[2] + s[2], 16) || 0,
      ];
    }
    const n = parseInt(s.slice(0, 6), 16);
    if (!Number.isFinite(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, a) {
    const rgb = hexToRgb(hex);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';
  }

  function font(size, weight) {
    return (weight || 500) + ' ' + size + 'px ' + FONT_FAMILY;
  }

  function labelAt(i, fallback) {
    return lbls[i] != null ? String(lbls[i]) : (fallback || '');
  }

  function fitFontSize(text, maxW, baseSize, minSize, weight) {
    let size = baseSize;
    ctx.font = font(size, weight);
    let tw = ctx.measureText(text).width;
    if (tw > maxW && maxW > 0) {
      size = Math.max(minSize, size * (maxW / tw));
      ctx.font = font(size, weight);
    }
    return size;
  }

  function roundRectPath(x, y, rw, rh, r) {
    let tl = r[0], tr = r[1], br = r[2], bl = r[3];
    const scale = Math.min(
      1,
      rw / Math.max(tl + tr, bl + br, 1e-6),
      rh / Math.max(tl + bl, tr + br, 1e-6)
    );
    tl *= scale;
    tr *= scale;
    br *= scale;
    bl *= scale;
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + rw - tr, y);
    if (tr > 0) ctx.quadraticCurveTo(x + rw, y, x + rw, y + tr);
    ctx.lineTo(x + rw, y + rh - br);
    if (br > 0) ctx.quadraticCurveTo(x + rw, y + rh, x + rw - br, y + rh);
    ctx.lineTo(x + bl, y + rh);
    if (bl > 0) ctx.quadraticCurveTo(x, y + rh, x, y + rh - bl);
    ctx.lineTo(x, y + tl);
    if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  function drawProfile() {
    const N = 5;
    const cosA = [];
    const sinA = [];
    for (let i = 0; i < N; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / N;
      cosA.push(Math.cos(a));
      sinA.push(Math.sin(a));
    }

    const vSpan = 1 + sinA[2]; // 1 + sin(54deg) ~= 1.8090
    const hReach = cosA[1]; // cos(-18deg) ~= 0.9511
    const baseFs = h < 175 ? 11 : 12;
    const topGap = 7;
    const botGap = 7;
    const sideGap = 9;

    const texts = [];
    for (let i = 0; i < N; i++) texts.push(labelAt(i, ''));

    ctx.font = font(baseFs, 500);
    const widths = texts.map(function (t) { return ctx.measureText(t).width; });
    const labelH = baseFs * 1.08;

    const rVert = (h - 2 * pad - topGap - botGap - 2 * labelH) / vSpan;
    const maxSideW = Math.max(widths[1], widths[4]);
    const rHoriz = (w / 2 - pad - sideGap - maxSideW) / hReach;
    const R = Math.max(18, Math.min(rVert, rHoriz));

    const contentH = vSpan * R + topGap + botGap + 2 * labelH;
    const topY = (h - contentH) / 2;
    const cx = w / 2;
    const cy = topY + labelH + topGap + R;

    // Subtle background pentagon surface and concentric rings
    const levels = [1, 0.75, 0.5, 0.25];
    for (let li = 0; li < levels.length; li++) {
      const lv = levels[li];
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = cx + cosA[i] * R * lv;
        const py = cy + sinA[i] * R * lv;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (li === 0) {
        ctx.fillStyle = rgba(C.tint, 0.45);
        ctx.fill();
      } else if (li === 2) {
        ctx.fillStyle = rgba(C.paper, 0.55);
        ctx.fill();
      }
      ctx.strokeStyle = li === 0 ? rgba(C.dim, 0.34) : rgba(C.rule, 0.95);
      ctx.lineWidth = li === 0 ? 1.15 : 1;
      ctx.stroke();
    }

    // Radial spokes
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + cosA[i] * R, cy + sinA[i] * R);
    }
    ctx.strokeStyle = rgba(C.rule, 0.9);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Subtle origin anchor
    ctx.beginPath();
    ctx.arc(cx, cy, 1.75, 0, Math.PI * 2);
    ctx.fillStyle = rgba(C.dim, 0.4);
    ctx.fill();

    // Data polygon
    const pts = [];
    for (let i = 0; i < N; i++) {
      const rv = clamp(vals[i], 0, 1) * R;
      pts.push([cx + cosA[i] * rv, cy + sinA[i] * rv]);
    }

    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R);
    grad.addColorStop(0, rgba(C.accent, 0.14));
    grad.addColorStop(1, rgba(C.accent, 0.32));
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Data vertex dots with paper halo
    for (let i = 0; i < N; i++) {
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 4.2, 0, Math.PI * 2);
      ctx.fillStyle = C.paper;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 2.8, 0, Math.PI * 2);
      ctx.fillStyle = C.accent;
      ctx.fill();
    }

    // Axis labels
    ctx.fillStyle = C.ink;

    // Top (k = 0)
    fitFontSize(texts[0], w - 2 * pad, baseFs, 9, 500);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(texts[0], cx, cy - R - topGap);

    // Upper-right (k = 1)
    const rightX = cx + cosA[1] * R + sideGap;
    fitFontSize(texts[1], Math.max(12, w - pad - rightX), baseFs, 9, 500);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(texts[1], rightX, cy + sinA[1] * R);

    // Upper-left (k = 4)
    const leftX = cx + cosA[4] * R - sideGap;
    fitFontSize(texts[4], Math.max(12, leftX - pad), baseFs, 9, 500);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(texts[4], leftX, cy + sinA[4] * R);

    // Bottom pair (k = 2 right, k = 3 left)
    const botY = cy + sinA[2] * R + botGap;
    let botFs = baseFs;
    ctx.font = font(botFs, 500);
    let w2 = ctx.measureText(texts[2]).width;
    let w3 = ctx.measureText(texts[3]).width;
    const minBotGap = 12;
    const maxPairW = w - 2 * pad - minBotGap;
    if (w2 + w3 > maxPairW && maxPairW > 0) {
      botFs = Math.max(9, botFs * (maxPairW / (w2 + w3)));
      ctx.font = font(botFs, 500);
      w2 = ctx.measureText(texts[2]).width;
      w3 = ctx.measureText(texts[3]).width;
    }

    let xc2 = cx + cosA[2] * R + 2;
    let xc3 = cx + cosA[3] * R - 2;
    if (xc2 + w2 / 2 > w - pad) xc2 = w - pad - w2 / 2;
    if (xc3 - w3 / 2 < pad) xc3 = pad + w3 / 2;

    const overlap = (xc3 + w3 / 2 + minBotGap) - (xc2 - w2 / 2);
    if (overlap > 0) {
      xc3 = Math.max(pad + w3 / 2, xc3 - overlap / 2);
      xc2 = Math.min(w - pad - w2 / 2, xc2 + overlap / 2);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(texts[2], xc2, botY);
    ctx.fillText(texts[3], xc3, botY);
  }

  function drawDevices() {
    const labelFs = Math.round(clamp(h * 0.082, 12, 15));
    const labelGap = Math.round(clamp(h * 0.055, 7, 11));
    const labelH = labelFs * 1.15;
    const minCenterGap = Math.max(20, Math.round(w * 0.068));

    const rVert = (h - 2 * pad - labelGap - labelH) / 2;
    const rHoriz = (w - 2 * pad - minCenterGap) / 4;
    const outerR = Math.max(24, Math.min(rVert, rHoriz));

    const thick = clamp(outerR * 0.21, 9, 15.5);
    const r = outerR - thick / 2;
    const innerR = outerR - thick;

    const totalH = 2 * outerR + labelGap + labelH;
    const topY = (h - totalH) / 2;
    const cy = topY + outerR;

    const maxSpan = w / 2 - pad - outerR;
    const idealSpan = Math.max(outerR + minCenterGap / 2, outerR * 1.48);
    const span = Math.min(maxSpan, idealSpan);
    const centers = [w / 2 - span, w / 2 + span];
    const colors = [C.accent, C.teal];

    // Subtle vertical divider between the two rings
    const divH = Math.min(totalH * 0.62, outerR * 1.35);
    const divX = Math.round(w / 2) + 0.5;
    ctx.beginPath();
    ctx.moveTo(divX, cy - divH / 2);
    ctx.lineTo(divX, cy + divH / 2);
    ctx.strokeStyle = rgba(C.rule, 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let i = 0; i < 2; i++) {
      const cx = centers[i];
      const val = clamp(vals[i], 0, 1);
      const col = colors[i];
      const lbl = labelAt(i, i === 0 ? 'A' : 'B');

      // Subtle inner surface tint
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, innerR - 3), 0, Math.PI * 2);
      ctx.fillStyle = rgba(col, 0.05);
      ctx.fill();

      // Delicate inner hairline
      if (innerR > 16) {
        ctx.beginPath();
        ctx.arc(cx, cy, innerR - 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(C.rule, 0.55);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Base ring track
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(C.rule, 0.55);
      ctx.lineWidth = thick;
      ctx.lineCap = 'butt';
      ctx.stroke();

      // Value arc (thresholds aligned with rounded percentage)
      if (val >= 0.995) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = col;
        ctx.lineWidth = thick;
        ctx.lineCap = 'butt';
        ctx.stroke();
      } else if (val >= 0.005) {
        const startA = -Math.PI / 2;
        const endA = startA + val * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, startA, endA);
        ctx.strokeStyle = col;
        ctx.lineWidth = thick;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Subtle terminal bead on arc head
        if (val > 0.06 && val < 0.95) {
          ctx.beginPath();
          ctx.arc(
            cx + Math.cos(endA) * r,
            cy + Math.sin(endA) * r,
            Math.max(1.5, thick * 0.16),
            0,
            Math.PI * 2
          );
          ctx.fillStyle = rgba(C.paper, 0.85);
          ctx.fill();
        }
      }

      // Percentage inside ring
      const pctNum = String(Math.round(val * 100));
      let numFs = clamp(Math.round(innerR * 0.47), 16, 28);
      let pctFs = Math.round(numFs * 0.66);
      const maxInnerW = innerR * 1.56;

      ctx.font = font(numFs, 600);
      let numW = ctx.measureText(pctNum).width;
      ctx.font = font(pctFs, 500);
      let pctW = ctx.measureText('%').width;
      let totalTextW = numW + 1 + pctW;

      if (totalTextW > maxInnerW && maxInnerW > 0) {
        const sc = maxInnerW / totalTextW;
        numFs *= sc;
        pctFs *= sc;
        ctx.font = font(numFs, 600);
        numW = ctx.measureText(pctNum).width;
        ctx.font = font(pctFs, 500);
        pctW = ctx.measureText('%').width;
        totalTextW = numW + 1 + pctW;
      }

      const tx = cx - totalTextW / 2;
      const ty = cy + numFs * 0.35;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      ctx.font = font(numFs, 600);
      ctx.fillStyle = C.ink;
      ctx.fillText(pctNum, tx, ty);

      ctx.font = font(pctFs, 500);
      ctx.fillStyle = C.dim;
      ctx.fillText('%', tx + numW + 1, ty);

      // Label below ring with small semantic dot
      const dotR = 3;
      const dotGap = 5;
      const maxLblW = Math.max(20, outerR * 2 - dotR * 2 - dotGap);
      fitFontSize(lbl, maxLblW, labelFs, 10, 600);
      const lblW = ctx.measureText(lbl).width;
      const pairW = dotR * 2 + dotGap + lblW;
      const lx = cx - pairW / 2;
      const ly = cy + outerR + labelGap + labelH * 0.5;

      ctx.beginPath();
      ctx.arc(lx + dotR, ly, dotR, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      ctx.fillStyle = C.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, lx + dotR * 2 + dotGap, ly);
    }
  }

  function drawWear() {
    const rows = 4;
    const fs = Math.round(clamp(h * 0.072, 11, 13));
    const texts = [];
    for (let i = 0; i < rows; i++) texts.push(labelAt(i, ''));

    ctx.font = font(fs, 500);
    let maxLblW = 24;
    for (let i = 0; i < rows; i++) {
      maxLblW = Math.max(maxLblW, ctx.measureText(texts[i]).width);
    }
    const labelColW = Math.min(Math.ceil(maxLblW) + 2, Math.floor(w * 0.28));
    const colGap = 10;
    const plotL = pad + labelColW + colGap;
    const plotR = w - pad;
    const plotW = Math.max(40, plotR - plotL);
    const midX = plotL + plotW / 2;
    const halfW = plotW / 2;

    const topY = pad;
    const botY = h - pad;
    const rowStep = (botY - topY) / rows;
    const barH = Math.round(clamp(rowStep * 0.48, 14, 26));
    const tipR = Math.min(barH / 2, 5);

    // Subtle quarter and outer reference hairlines
    const refXs = [plotL + 0.5, midX - halfW * 0.5, midX + halfW * 0.5, plotR - 0.5];
    ctx.strokeStyle = rgba(C.rule, 0.55);
    ctx.lineWidth = 1;
    for (let i = 0; i < refXs.length; i++) {
      ctx.beginPath();
      ctx.moveTo(refXs[i], topY);
      ctx.lineTo(refXs[i], botY);
      ctx.stroke();
    }

    // Rows
    for (let i = 0; i < rows; i++) {
      const rowY = topY + rowStep * (i + 0.5);
      const barY = rowY - barH / 2;
      const v = clamp(vals[i], -1, 1);

      // Row label
      fitFontSize(texts[i], labelColW, fs, 9.5, 500);
      ctx.fillStyle = C.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(texts[i], pad, rowY);

      // Full-width subtle track
      roundRectPath(plotL, barY, plotW, barH, [tipR, tipR, tipR, tipR]);
      ctx.fillStyle = rgba(C.rule, 0.26);
      ctx.fill();

      // Diverging bar
      if (Math.abs(v) < 0.005) {
        const zw = 3.5;
        const zh = barH * 0.64;
        roundRectPath(midX - zw / 2, rowY - zh / 2, zw, zh, [2, 2, 2, 2]);
        ctx.fillStyle = rgba(C.dim, 0.65);
        ctx.fill();
      } else if (v > 0) {
        const bw = Math.min(halfW, Math.max(3, v * halfW));
        const g = ctx.createLinearGradient(midX, 0, midX + bw, 0);
        g.addColorStop(0, rgba(C.accent, 0.78));
        g.addColorStop(1, C.accent);
        roundRectPath(midX, barY, bw, barH, [0, tipR, tipR, 0]);
        ctx.fillStyle = g;
        ctx.fill();
      } else {
        const bw = Math.min(halfW, Math.max(3, -v * halfW));
        const bx = midX - bw;
        const g = ctx.createLinearGradient(midX, 0, bx, 0);
        g.addColorStop(0, rgba(C.teal, 0.78));
        g.addColorStop(1, C.teal);
        roundRectPath(bx, barY, bw, barH, [tipR, 0, 0, tipR]);
        ctx.fillStyle = g;
        ctx.fill();
      }
    }

    // Crisp midline rule centered directly over bar origins
    ctx.beginPath();
    ctx.moveTo(midX, topY);
    ctx.lineTo(midX, botY);
    ctx.strokeStyle = rgba(C.ink, 0.42);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawTrend() {
    const n = Math.max(vals.length, lbls.length) || 7;
    const ysVal = [];
    const xLbls = [];
    for (let i = 0; i < n; i++) {
      ysVal.push(clamp(vals[i], 0, 1));
      xLbls.push(labelAt(i, ''));
    }

    const dotR = n > 9 ? 2.7 : 3.2;
    const haloR = dotR + 1.5;
    let fs = n > 9 ? clamp(Math.round(h * 0.06), 9.5, 11) : clamp(Math.round(h * 0.066), 10, 11.5);

    ctx.font = font(fs, 500);
    let maxW = 0;
    for (let i = 0; i < n; i++) {
      maxW = Math.max(maxW, ctx.measureText(xLbls[i]).width);
    }

    const firstW = ctx.measureText(xLbls[0]).width;
    const lastW = ctx.measureText(xLbls[n - 1]).width;
    let plotL = Math.max(pad + haloR + 1, pad + firstW / 2);
    let plotR = w - Math.max(pad + haloR + 1, pad + lastW / 2);

    if (n > 1) {
      const stepCheck = (plotR - plotL) / (n - 1);
      if (maxW > stepCheck - 3 && stepCheck > 6) {
        fs = Math.max(8.5, fs * ((stepCheck - 3) / maxW));
        ctx.font = font(fs, 500);
        const f2 = ctx.measureText(xLbls[0]).width;
        const l2 = ctx.measureText(xLbls[n - 1]).width;
        plotL = Math.max(pad + haloR + 1, pad + f2 / 2);
        plotR = w - Math.max(pad + haloR + 1, pad + l2 / 2);
      }
    }

    const labelGap = 7;
    const labelBand = Math.ceil(fs * 1.1) + labelGap;
    const plotT = Math.ceil(pad + haloR + 1) + 0.5;
    const plotB = Math.floor(h - pad - labelBand) + 0.5;
    const plotH = Math.max(20, plotB - plotT);

    // Baseline grid (4 horizontal levels: top, 2/3, 1/3, baseline)
    const gridLevels = [0, 1 / 3, 2 / 3, 1];
    for (let i = 0; i < gridLevels.length; i++) {
      const gy = i === 0 ? plotB : Math.round(plotB - gridLevels[i] * plotH) + 0.5;
      ctx.beginPath();
      ctx.moveTo(pad, gy);
      ctx.lineTo(w - pad, gy);
      if (i === 0) {
        ctx.strokeStyle = C.rule;
        ctx.lineWidth = 1.15;
      } else {
        ctx.strokeStyle = rgba(C.rule, 0.58);
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    }

    // Point coordinates
    const xs = [];
    const ys = [];
    const dx = n > 1 ? (plotR - plotL) / (n - 1) : 0;
    for (let i = 0; i < n; i++) {
      xs.push(n > 1 ? plotL + dx * i : (plotL + plotR) / 2);
      ys.push(plotB - ysVal[i] * plotH);
    }

    // Subtle ticks along baseline
    ctx.strokeStyle = rgba(C.rule, 0.9);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const tx = Math.round(xs[i]) + 0.5;
      ctx.moveTo(tx, plotB);
      ctx.lineTo(tx, plotB + 3);
    }
    ctx.stroke();

    // Fritsch-Carlson monotone cubic Hermite tangents (zero overshoot)
    const m = new Array(n);
    if (n === 1 || !(dx > 0)) {
      for (let i = 0; i < n; i++) m[i] = 0;
    } else {
      const d = new Array(n - 1);
      for (let i = 0; i < n - 1; i++) {
        d[i] = (ys[i + 1] - ys[i]) / dx;
      }
      m[0] = d[0];
      m[n - 1] = d[n - 2];
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) {
          m[i] = 0;
        } else {
          m[i] = (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
        }
      }
      for (let i = 0; i < n - 1; i++) {
        if (Math.abs(d[i]) < 1e-9) {
          m[i] = 0;
          m[i + 1] = 0;
        } else {
          const a = m[i] / d[i];
          const b = m[i + 1] / d[i];
          const s = a * a + b * b;
          if (s > 9) {
            const tau = 3 / Math.sqrt(s);
            m[i] = tau * a * d[i];
            m[i + 1] = tau * b * d[i];
          }
        }
      }
    }

    function traceCurve() {
      ctx.moveTo(xs[0], ys[0]);
      for (let i = 0; i < n - 1; i++) {
        const cp1x = xs[i] + dx / 3;
        const cp1y = ys[i] + (m[i] * dx) / 3;
        const cp2x = xs[i + 1] - dx / 3;
        const cp2y = ys[i + 1] - (m[i + 1] * dx) / 3;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, xs[i + 1], ys[i + 1]);
      }
    }

    if (n > 1) {
      // Subtle area fill under curve
      ctx.beginPath();
      traceCurve();
      ctx.lineTo(xs[n - 1], plotB);
      ctx.lineTo(xs[0], plotB);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, plotT, 0, plotB);
      fillGrad.addColorStop(0, rgba(C.accent, 0.22));
      fillGrad.addColorStop(0.65, rgba(C.accent, 0.06));
      fillGrad.addColorStop(1, rgba(C.accent, 0.0));
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Smooth connected stroke
      ctx.beginPath();
      traceCurve();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Data dots with crisp paper halo
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(xs[i], ys[i], haloR, 0, Math.PI * 2);
      ctx.fillStyle = C.paper;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(xs[i], ys[i], dotR, 0, Math.PI * 2);
      ctx.fillStyle = C.accent;
      ctx.fill();
    }

    // Axis labels
    ctx.font = font(fs, 500);
    ctx.fillStyle = C.dim;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const lblY = plotB + labelGap;
    for (let i = 0; i < n; i++) {
      ctx.fillText(xLbls[i], xs[i], lblY);
    }
  }

  ctx.save();
  try {
    if (mode === 'profile') {
      drawProfile();
    } else if (mode === 'devices') {
      drawDevices();
    } else if (mode === 'wear') {
      drawWear();
    } else if (mode === 'trend') {
      drawTrend();
    }
  } finally {
    ctx.restore();
  }
}



globalThis.KMRArt = Object.freeze({makePin,drawPin,companions,buddy,baseOutfit,signature,closet,dyeBox,capTiers,manualOnly,paintBuddy,shareKeys,shareFigure});
})();
