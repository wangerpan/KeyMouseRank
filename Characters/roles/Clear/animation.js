function cap_Clear(){
   const squish=smooth(travel/.18)*(1-smooth((travel-.18)/.12));
   const scrub=smooth((travel-.16)/.22)*(1-smooth((travel-.72)/.28));
   const dx=12*scrub*Math.sin(travel*Math.PI*4);
   const tilt=-6*squish+8*scrub*Math.sin(travel*Math.PI*4)+swing*.4;
   const sx=1+.06*squish+.07*thump,sy=1-.07*squish-.08*thump;
   at(78+dx,125,tilt,1,()=>{
     p.scale(sx,sy);p.translate(-78,-125);
     const soap='M25 43Q36 16 60 32Q76 12 97 33Q123 26 128 53Q150 63 132 91Q147 114 119 123Q105 146 79 132Q56 150 41 127Q11 124 22 100Q5 84 19 71Q7 54 25 43Z';
     body(soap,58,47,122,cocoa);
     for(const [x,y,r] of [[28,58,4],[114,50,6],[116,69,2.5],[35,100,6],[104,128,3],[60,41,4],[125,101,4]]){
       dot(x,y,r+1.5,'#fff8cd',null);dot(x,y-1,r,'#c77e28',null)
     }
     line('M53 48Q64 20 101 38',shine,3);
     at(81,111,16*motion+45*scrub,.79+.2*scrub,()=>{
       line('M-19 -14L17 14M-18 14L18 -14',navy,11);line('M-19 -14L17 14M-18 14L18 -14',snow,7)
     });
     paw(40,122-8*scrub*Math.cos(travel*Math.PI*4),-5,.91);paw(116,116-12*motion-10*scrub*Math.sin(travel*Math.PI*4),5,.91);
     finishFace(75,70,.9,'cat',4,[75,46,.73,3],[76,95,.69,3]);
     if(action&&scrub>.05){gleam(42,36,scrub*.72,white,cocoa);gleam(118,46,scrub*.6,white,cocoa)}
   });
   for(const [x,y,k] of [[132,35,10],[109,19,5],[24,32,9],[11,52,5]])
     bubble(x+swing*.25+(x>80?10:-10)*scrub,y-motion*8-22*scrub,k*(1+.2*scrub));
 }
