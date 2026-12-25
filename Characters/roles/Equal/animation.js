function cap_Equal(){
   const pre=Math.sin(Math.PI*clamp(travel/.2));
   const flap=Math.sin(Math.PI*smooth(clamp((travel-.16)/.64)));
   const beatWing=Math.sin(travel*Math.PI*6)*34*action;
   const ky=4*pre-14*flap-4*lift+4*thump;
   at(80,82+ky,swing*.3,1,()=>{
     p.translate(-80,-82);
     line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',cocoa,15);line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',mid,9);
     box(36,53,87,73,23,glaze(66,69,75,snow,pale,mid),bottom);
     for(const y of [39,101]){
       box(13,y,134,26,9,fade(y,y+26,pale,mid,deep),cocoa);
       for(const x of [26,124])box(x,y-2,10,30,3,brass,cocoa,2);
       icing('M45 '+(y+6)+'h56')
     }
     at(80,125,8*motion,1+.35*flap,()=>{
       if(flap>.05)dot(0,0,26,'#fff8b888',null);
       dot(0,0,21,awake||flap>.1?'#fff3a2':snow,cocoa);
       shape('M-5 -14H5V-5H14V5H5V14H-5V5H-14V-5H-5Z','#fa5d60',bottom,1.6);
     });
     const wDeg=5*motion-18*pre+beatWing+20*lift-12*thump;
     wing(32,83,wDeg,.53);wing(129,83,-wDeg,.53,-1);
     finishFace(79,78,.78,'pearl',0,[79,49,.72],[80,98,.6]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.26-i*.1)*1.8);
       if(f>0&&f<1)star(28+i*52,106-66*f,.55*Math.sin(Math.PI*f),honey,cocoa);
     }
   }
 }
