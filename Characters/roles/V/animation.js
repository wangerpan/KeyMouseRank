function cap_V(){
   const aim=Math.sin(Math.PI*clamp(travel/.28));
   const dive=Math.sin(Math.PI*clamp((travel-.26)/.5));
   const dy=-14*aim+18*dive+thump*4;
   pivot(80,88,swing*.5,1-.06*dive+thump*.06,1+.1*dive-thump*.06);
   p.translate(0,dy);
   mirror(()=>{
     at(65,94,17*motion-22*aim+28*dive-lift*16+thump*18,1,()=>{
       body('M5 13L-14 24Q-57 -28 -59 -73Q-47 -75 -40 -47Q-25 -59 -22 -30Q-10 -34 -8 -21Z',-41,-59,98,navy);
       line('M-40 -47L-23 -13M-22 -30L-14 -13',navy,2.2);icing('M-52 -67L-46 -50')
     });
   });
   shape('M42 91L80 148L118 91Z',fade(91,148,pale,deep),navy,3);
   body('M44 85Q43 54 80 57Q123 52 116 91L80 130Z',65,62,81,navy);
   shape('M49 73Q80 101 111 73Q112 108 80 121Q48 109 49 73Z',snow,null);
   shape('M71 96H89L80 108Z',brass,cocoa,1.7);
   finishFace(80,85,.8,'peak',0,[80,64,.72],[80,113,.61]);
   p.restore();
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.28-i*.06)/.42);
       if(f>0&&f<1){
         const lx=28+(i%2)*104+(i>1?12:-12);
         line(`M${lx} ${130-130*f}v${24*Math.sin(Math.PI*f)}`,white,2.5);
       }
     }
     const flash=Math.sin(Math.PI*clamp((travel-.46)/.28));
     if(flash>0)gleam(80,152,flash*.85,honey);
   }
 }
