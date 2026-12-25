function cap_Backslash(){
   const prep=Math.sin(Math.PI*clamp(travel/.22));
   const step=Math.sin(Math.PI*smooth(clamp((travel-.18)/.62)));
   at(124,145,-5*prep+7*step+swing*.2,1,()=>{
     p.translate(-124,-145);
     line('M124 17V145',mint,10);line('M124 17V145','#73b950',6);
     for(const y of [45,92,125])line('M119 '+y+'h10',pale,4);
     leaf(124,43,.9,64-17*motion-28*step+thump*12);
   });
   at(76+5*prep,82-7*step+3*thump,-4*prep+6*step+swing*.35,1,()=>{
     p.translate(-76,-82);
     const bug='M30 29L104 130';
     cord(bug,32);
     for(let i=0;i<3;i++)at(61+19*i,73+25*i,-35,1,()=>{
       line('M-16 0Q0 5 16 0',bottom,3);line('M-14 -4H13',pale,2)
     });
     const bob=6*Math.sin(travel*Math.PI*4)*action;
     line(`M39 43Q25 32 ${32+bob*.4} 13M54 42Q43 24 ${58-bob*.4} 15`,mint,3.4);
     dot(32+bob*.4,13,5,brass,cocoa);dot(58-bob*.4,15,5,brass,cocoa);
     body('M16 63Q19 35 51 35Q91 36 88 71C86 100 9 95 16 63Z',33,49,78);
     line('M76 80Q102 85 121 69',mint,6);paw(121,68,3,.8);
     boot(102-10*step,143-18*step+10*lift,1,-22*step+14*lift);
     finishFace(51,62,.78,'lucky',9,[54,43,.68,9],[53,84,.63,9]);
   });
   if(action){
     const f=clamp((travel-.34)/.56);
     if(f>0&&f<1){
       const k=Math.sin(Math.PI*f);
       gleam(108,24-12*f,k*.8,'#eeff96',mint);
       gleam(126,142-8*f,k*.65,snow,mint);
     }
   }
 }
