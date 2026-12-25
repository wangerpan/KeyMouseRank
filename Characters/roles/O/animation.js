function cap_O(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const hopArc=Math.sin(Math.PI*clamp((travel-.18)/.62));
   const settle=Math.sin(Math.PI*clamp((travel-.78)/.22));
   const tilt=swing*.45+Math.sin(travel*Math.PI*4)*9*action-8*ant;
   const dy=-14*hopArc+4*ant+3*settle+thump*4-lift*3;
   const sx=1+.08*ant+.06*settle+thump*.06,sy=1-.08*ant-.06*settle-thump*.06+lift*.04;
   pivot(80,115,tilt,sx,sy);
   p.translate(0,dy);
   const ring='M80 13C165 13 172 148 80 148C-9 148 -9 13 80 13ZM80 69C53 69 55 108 80 108C105 108 107 69 80 69Z';
   shape(ring,fade(11,148,'#ffedac','#ffc369','#ce5b2a'),cocoa,3.3);
   const glazePath='M80 17C136 17 155 68 137 97Q128 105 123 93Q112 95 111 121Q100 135 91 114C107 108 117 60 80 62Q43 59 56 99Q44 116 38 96Q26 79 22 94C6 64 31 17 80 17Z';
   body(glazePath,63,40,94);
   for(const [x,y,c] of [[22,62,white],[101,23,white],[120,70,pale],[112,37,honey],[39,74,honey],[48,35,'#35ceb1'],[128,56,'#35ceb1'],[28,49,honey],[43,115,pale]]){
     at(x,y,x*8+motion*70+action*45,1+.15*action,()=>line('M-4 0H4',c,4));
   }
   icing('M58 25Q73 18 91 25',3.3);
   paw(24,98-9*motion-14*hopArc+4*ant,21-28*hopArc-swing*.3,.9);
   paw(134,98-9*motion-14*hopArc+4*ant,-21+28*hopArc-swing*.3,.9);
   finishFace(80,44,.73,'pearl',0,[80,32,.56],[80,64,.55]);
   p.restore();
   if(action){
     const cols=[white,honey,'#35ceb1',pale,honey,'#35ceb1'];
     for(let i=0;i<6;i++){
       const f=clamp((travel-.14-i*.05)/.55);
       if(f>0&&f<1){
         const side=i%2?-1:1;
         const sxp=80+side*(54*(1-f)+(i-2.5)*6*f);
         const syp=84-56*Math.sin(Math.PI*f)-12*f;
         at(sxp,syp,f*220+i*40,Math.sin(Math.PI*f)*1.1,()=>line('M-4 0H4',cols[i],3.6));
       }
     }
     const pop=Math.sin(Math.PI*clamp((travel-.58)/.32));
     if(pop>0){gleam(48,30,pop*.65,white);gleam(114,34,pop*.55,honey)}
   }
 }
