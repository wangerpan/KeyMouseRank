function cap_Semi(){
   const dip=Math.sin(Math.PI*clamp(travel/.2));
   const roll=Math.sin(Math.PI*smooth(clamp((travel-.16)/.66)));
   const rock=14*Math.sin(travel*Math.PI*3)*action;
   at(83,122,-9*motion-35*roll,1,()=>shape('M-13 -4Q2 17 -17 26Q14 31 21 -10Z',mid,navy,2.5));
   at(82,109,rock+swing*.2,1,()=>{
     p.translate(-82,-109);
     dot(82,109,28,enamel(77,96,63),navy);
     disk(80,107,18,16,snow,null);for(const y of [103,114])dot(81,y,3.2,navy,null);
     at(58,112,24*roll-12*thump,1,()=>line('M0 0L-32 -34M-23 -25L-35 -26','#763a32',4));
     at(104,110,-24*roll+12*thump,1,()=>line('M0 0L30 -31M21 -21L35 -22','#763a32',4));
   });
   at(78,47+6*dip-12*roll-5*lift+5*thump,12*Math.sin(travel*Math.PI*2)*action+swing*.45,1,()=>{
     p.translate(-78,-47);
     dot(78,47,35,glaze(71,31,60,white,pale,mid),navy,3.2);
     icing('M49 41Q55 21 71 20',3);
     finishFace(78,48,.76,'lucky',-3,[75,30,.55,-4],[78,76,.7]);
   });
   for(let i=0;i<3;i++){
     const [x,y,r]=[[20,43,4],[119,21,5.5],[132,51,3]][i];
     dot(x+12*Math.sin(travel*Math.PI*2+i)*action,y+11*motion-22*roll,r,snow,navy,1.5);
   }
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.24-i*.1)*1.9);
       if(f>0&&f<1)dot(50+i*28,22-24*f,3*Math.sin(Math.PI*f),snow,navy,1.4);
     }
   }
 }
