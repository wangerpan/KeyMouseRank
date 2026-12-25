function summit(){
   const teal=fade(67,116,'#65f4de','#17a8a1','#205271');
   box(91,62,40,48,12,teal,navy,2.8);
   box(95,61,39,13,6,'#44d2c5',navy,2.2);
   line('M123 65v5',snow,3);
   const march=clamp(travel/.55);
   const plant=Math.max(reach,Math.sin(Math.PI*clamp((travel-.46)/.48)));
   p.save();p.translate(-5*plant,-24*plant);
   pivot(25,90,7*plant+7*lift+3*beat+wave*19);
   const pole='M16 38Q'+(23-press*33)+' 88 30 138';line(pole,cocoa,6);line(pole,'#efac64',2.5);
   shape(awake?'M17 40L54 34L20 55Z':'M17 40L48 46L20 56Z','#15cabb',navy,2);
   dot(16,37,3.6,brass,cocoa,1.7);
   p.restore();p.restore();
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
   mirror(side=>{
     const foot=Math.sin(Math.PI*clamp(march*2-side));
     at(40-10*press,126-16*foot+lift*5,8+foot*26-10*lift+press*29,1,()=>{
       shape('M-15 -10H18V8Q18 14 11 14H-22C-32 14 -30 -2 -16 -3Z',fade(-8,14,'#8b5650','#432736'),ink,2.8);
       box(-29,7,48,9,4,'#402d48',ink,2);line('M-22 10H10','#976865',2);
       box(-17,-14,36,9,4,teal,navy,2.2);
       line('M-10 -5L-2 -3M-13 0L-5 2','#ffd77a',2.6);
       icing('M-22 3L-19 1',2);
     });
   });
   line('M45 79L'+(29-plant*5)+' '+(93-19*plant)+'M112 81Q139 99 140 '+(90-23*motion),cocoa,14);
   line('M45 79L'+(29-plant*5)+' '+(93-19*plant)+'M112 81Q139 99 140 '+(90-23*motion),mid,8);
   function mitten(x,y,a){
     at(x,y,a,1,()=>{
       shape('M-8 5C-15 -5 -4 -17 5 -8L7 -5Q15 -8 11 3Q6 14 -5 10Z',fade(-9,11,snow,'#ffcb91'),cocoa);
       line('M6 -5L5 -2',cocoa,1.9);
     });
   }
   mitten(25-5*plant,92-19*plant,8-15*plant);mitten(139,94-31*motion,122-155*motion);
   portrait(80,59,.77,0,'peak');dress([80,34,.62],[80,78,.59]);
 }

function cling_A(k){
  const color=snow;
  for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,color);
}
