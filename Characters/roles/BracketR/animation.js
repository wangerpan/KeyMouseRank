function cap_BracketR(){
   const leanBack=Math.sin(Math.PI*clamp(travel/.22));
   const pour=Math.sin(Math.PI*smooth(clamp((travel-.18)/.6)));
   const spin=360*smooth(clamp((travel-.15)/.75));
   at(77,118,9*leanBack-22*pour+swing*.4,1,()=>{
     p.translate(-77,-118);
     const handle='M95 40H141V129H94';
     line(handle,cocoa,20);line(handle,mid,14);line(handle,shine,3);
     shape('M51 86Q29 88 24 60L6 56Q11 117 51 109Z',fade(54,109,snow,mid,deep),cocoa);
     body('M51 47Q29 51 35 76Q43 87 24 109Q23 142 77 142Q117 140 114 112Q103 95 126 89Q103 83 112 62Q116 43 93 42Z',58,69,93,cocoa);
     at(78,44-5*pour-4*thump,-6*pour,1,()=>{
       p.translate(-78,-44);
       shape('M45 50Q57 19 91 32Q109 37 111 53Z',fade(29,52,white,pale,mid),bottom);
       box(37,47,77,10,5,brass,cocoa,2);leaf(75,36,.68,64+20*motion+35*pour+15*lift);
     });
     icing('M43 67L42 77M38 106Q26 128 54 132');
     pinwheel(72,119,.7,18*motion+spin+45*lift);line('M52 119H43M93 119H101',pale,3);
     if(awake)bubble(13,38-15*motion,5);
     finishFace(72,78,.77,'pearl',2,[73,52,.7],[73,101,.6]);
   });
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.26-i*.08)*2);
       if(f>0&&f<1)dot(8-20*f,68+42*f*f-6*f,4.2*Math.sin(Math.PI*f),honey,cocoa,1.4);
     }
     for(let i=0;i<2;i++){
       const f=clamp((travel-.34-i*.12)*1.9);
       if(f>0&&f<1)bubble(66+i*12,24-22*f,4.5*Math.sin(Math.PI*f));
     }
   }
 }
