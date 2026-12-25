function cap_H(){
   const dip=smooth(travel/.2)-smooth((travel-.2)/.16);
   const leap=smooth((travel-.18)/.2)-smooth((travel-.74)/.26);
   const land=smooth((travel-.7)/.12)-smooth((travel-.82)/.18);
   mirror(n=>{
     body('M22 51L51 42L48 115L62 140H11L24 116Z',28,48,130,mint);
     line('M32 69L32 116L26 132M40 109L45 132','#17574d9c',2.4);
     at(37,39,(n?-8:8)*motion+(n?-6:6)*leap+swing*.35,.98+.06*leap,()=>{
       shape('M-21 21Q-40 8 -22 -4Q-26 -22 -8 -21Q5 -40 19 -19Q38 -12 26 1Q35 21 10 22Z',glaze(-6,-15,51,'#dfff80',mid,deep),mint);
       spot(-13,-10,8,4);dot(12,6,5,'#ff8360',cocoa,1.7)
     });
   });
   const bridgeY=83+3*dip+3*land+thump*2;
   box(28,bridgeY,104,21,7,fade(bridgeY,bridgeY+21,'#ffc861','#ad5039'),cocoa);line(`M35 ${bridgeY+6}H125`,'#ffe3a3',2.8);
   const owlY=5*dip-26*leap+4*land-lift*6+thump*4;
   const owlTilt=Math.sin(travel*Math.PI*3)*10*leap+swing*.3;
   at(80,68+owlY,owlTilt,1,()=>{
     p.translate(-80,-68);
     if(leap>.05){
       wing(48,74,-22*leap,.72,1);wing(112,74,22*leap,.72,-1);
     }
     kittenEar(63,51,-11-10*leap,.73);kittenEar(97,51,11+10*leap,.73);
     disk(80,68,34,32,enamel(65,44,64),mint);
     for(const x of [66,94])dot(x,65,17,snow,null);
     paw(61,98+lift*5,12+16*leap,.73);paw(99,98+lift*5,-12-16*leap,.73);
     finishFace(80,66,.78,'bee',0,[80,45,.65],[80,90,.6]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.24-i*.08)*2.0);
       if(f>0&&f<1)star(56+i*24,18-18*Math.sin(Math.PI*f),Math.max(.15,.65*Math.sin(Math.PI*f)),brass,cocoa);
     }
   }
 }
