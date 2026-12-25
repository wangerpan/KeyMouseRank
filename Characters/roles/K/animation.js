function cap_K(){
   const coil=smooth(travel/.2)-smooth((travel-.2)/.15);
   const strike=smooth((travel-.18)/.16)-smooth((travel-.7)/.3);
   const bx=6*strike-3*coil;
   const by=7*coil-13*strike+thump*4;
   const btilt=-8*coil+6*strike+swing*.25;
   at(56+bx,85+by,btilt,1,()=>{
     p.translate(-56,-85);
     cord('M56 38L44 133',27);
     at(68,77,motion*7+14*coil-28*strike+lift*10,1,()=>{
       body('M-5 -7Q28 -21 60 -64Q82 -16 19 7Z',36,-49,82,mint);
       line('M5 -1L53 -35L49 -27L56 -29',mint,2.3);
     });
     at(63,86,-16*motion+15*coil-32*strike+lift*12,1,()=>{
       body('M-8 11Q26 -1 47 23L69 50Q44 60 35 41Z',25,19,67,mint);boot(63,48,1,-9);
       line('M14 14L47 33',snow,2)
     });
     boot(44,142+lift*4,-1,10*strike);
     line(`M40 51Q43 23 ${24-6*coil} ${18+4*coil}M58 43L${72+5*strike} 14`,mint,4);
     dot(24-6*coil,18+4*coil,4.6,honey,mint,2);dot(72+5*strike,14,4.6,honey,mint,2);
     body('M13 59C9 21 95 24 91 57Q85 83 51 85Q22 78 13 59Z',38,40,65,mint);
     finishFace(51,56,.77,'peak',-7,[51,38,.67,-5],[54,80,.66,3]);
   });
   const slash=clamp((travel-.24)/.42);
   if(action&&slash>0&&slash<1){
     const sa=Math.sin(Math.PI*slash);
     line(`M126 32Q160 66 132 106`,'#fff58c',5*sa);
     line(`M122 38Q150 68 126 100`,white,2.2*sa);
     star(146,66,Math.max(.2,.95*sa),brass,cocoa);
   }
 }
