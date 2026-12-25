function cap_L(){
   const crouch=smooth(travel/.18)-smooth((travel-.18)/.16);
   const wheelie=smooth((travel-.16)/.2)-smooth((travel-.74)/.26);
   const tilt=4*crouch-18*wheelie+swing*.3;
   const dy=4*crouch-6*wheelie+thump*3;
   const spin=160*motion+travel*1080*action+swing*3;
   at(38,132+dy,tilt,1,()=>{
     p.translate(-38,-132);
     for(const x of [38,79,119])at(x,132,spin,1,()=>{
       dot(0,0,15,ink,bottom);dot(0,0,10,brass,null);star(0,0,.58,snow,bottom);
     });
     body('M22 28L85 27L86 80Q86 90 124 89Q151 89 148 115L23 118Z',45,39,122,navy);
     box(17,17,73,17,7,fade(17,34,snow,mid,deep),navy);
     box(17,111,134,13,6,fade(110,123,snow,'#afcced'),navy);
     for(let i=0;i<3;i++)line('M'+(83+i*11)+' 95l5 -9',snow,3.4);
     wing(30,97,-5*motion-26*wheelie*Math.sin(travel*Math.PI*8)+lift*16,.65);
     icing('M120 94Q137 92 141 105');
     finishFace(55,59,.77,'lucky',-3,[54,35,.67],[54,85,.64,4]);
   });
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.2-i*.09)*2.1);
       if(f>0&&f<1){
         const sx=22-36*f,sy=120+i*8;
         line(`M${sx} ${sy}H${sx-14*Math.sin(Math.PI*f)}`,'#fff58c',2.6*Math.sin(Math.PI*f));
         dot(sx-4,sy-2,Math.max(.4,3*Math.sin(Math.PI*f)),brass,cocoa,1);
       }
     }
   }
 }
