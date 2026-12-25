function bumble(){
   const wing=(path,x,y,r,arc,vein)=>{
     shape(path,glaze(x,y,r,'#ffffff','#cbfaff','#63d8fa','#6294e6'),navy,3.1);
     icing(arc,4);line(vein,'#5eb8de',2.3);
   };
   const dip=smooth(travel/.2)-smooth((travel-.2)/.2);
   const buzz=smooth((travel-.18)/.18)-smooth((travel-.76)/.24);
   const bx=8*Math.sin(travel*Math.PI*2)*buzz;
   const by=7*dip-14*buzz+thump*4;
   const btilt=-5*dip+7*Math.sin(travel*Math.PI*3)*buzz+swing*.28;
   const flap=Math.sin(travel*Math.PI*14)*buzz*11+lift*9*Math.sin(motion*8);
   at(64+bx,78+by,btilt,1,()=>{
     p.translate(-64,-78);
     at(72,79,-7*motion+flap,1,()=>{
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
     at(24,101,28-71*motion+lift*16+swing*.45-25*buzz,1,()=>disk(0,0,8,12,fade(-11,11,'#935862','#432439'),ink,2.4));
     at(83,98,-34+76*motion-lift*16+swing*.45+35*buzz,1,()=>disk(0,0,8,12,fade(-11,11,'#935862','#432439'),ink,2.4));
     portrait(52,68,.85,-4,'bee');dress([50,45,.69,-5],[54,94,.66,-4]);
   });
   const spoon=smooth((travel-.24)/.18)-smooth((travel-.74)/.22);
   if(action&&spoon>.02){
     at(134-12*Math.sin(travel*Math.PI*2),112-16*spoon,-28+36*smooth((travel-.34)/.32),spoon,()=>{
       line('M-22 14L12 -14',cocoa,5.5);line('M-22 14L12 -14','#f5b762',2.4);
       disk(15,-16,11,8,glaze(12,-19,16,'#fff4a3','#ffbc32','#d87918'),cocoa,2.2);
       shape('M6 -14Q15 -6 24 -14Q21 -4 15 1Q9 -4 6 -14Z',honey,null);
       spot(12,-19,4,2,-20);
     });
     for(let i=0;i<3;i++){
       const f=clamp((travel-.36-i*.09)*2.4);
       if(f>0&&f<1)dot(146-i*7,102+38*f,Math.max(.5,(4.6-i*.7)*Math.sin(Math.PI*f)),honey,cocoa,1.4);
     }
   }
 }
