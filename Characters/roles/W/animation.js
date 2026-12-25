function cap_W(){
   const ant=Math.sin(Math.PI*clamp(travel/.24));
   const clap=Math.sin(Math.PI*clamp((travel-.22)/.52));
   const settle=Math.sin(Math.PI*clamp((travel-.74)/.26));
   const w='M21 61Q24 104 52 129L80 83L110 129Q131 105 139 60';
   pivot(80,105,swing*.2,1,1);
   p.translate(0,thump*3-lift*4);
   cord(w,23,58,54,108,navy);
   mirror(n=>{
     at(40-7*ant+12*clap,62-4*clap,(n?-4:8)*motion-12*ant+15*clap+swing*.3-5*settle,.99,()=>{
       body('M-28 12C-37 -8 -18 -38 17 -31Q4 -26 2 -19C40 -30 43 16 9 27Q-15 36 -28 12Z',-8,-12,62,navy);
       icing('M-22 -5Q-18 -17 -7 -20',3);
       if(n){
         line('M-17 -1q4 -6 8 0M6 -1q4 -6 8 0M-7 7q6 8 12 0',navy,2.6);disk(15,6,4,2,'#ff9290',null)
       }
     })
   });
   bubble(79,34-motion*12-10*clap,5+1.5*clap);bubble(94,20-motion*6-12*clap,3+clap);
   paw(77,79-6*motion+4*ant-14*clap,4,.75);
   finishFace(40-7*ant+12*clap,62-4*clap,.61,'bee',-3-10*ant+12*clap,[41-7*ant+12*clap,42-4*clap,.62,-4],[43-7*ant+12*clap,80-4*clap,.57]);
   p.restore();
   if(action){
     const pop=Math.sin(Math.PI*clamp((travel-.36)/.34));
     if(pop>0){
       gleam(80,52,pop*.9,white);
       for(let i=0;i<4;i++){
         const a=(i-1.5)*.65;
         dot(80+Math.sin(a)*28*pop,48-Math.cos(a)*24*pop,3.2*pop,'#87ecff','#26729a',1.3);
       }
     }
   }
 }
