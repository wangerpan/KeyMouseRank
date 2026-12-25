function cap_BracketL(){
   const tuck=Math.sin(Math.PI*clamp(travel/.22));
   const open=smooth(clamp((travel-.18)/.35))*(1-smooth(clamp((travel-.65)/.35)));
   const dy=-8*open+6*thump,tilt=-5*tuck+swing*.3;
   at(70,80+dy,tilt,1,()=>{
     p.translate(-70,-80);
     const book='M115 24H31V136H116';
     line(book,plum,30);line(book,deep,24);line(book,pale,13);
     for(const i of [0,1]){
       const x=i?122:109;
       const pDeg=-motion*6+8*tuck-(i?38:22)*open-(i?12*lift:0);
       at(x+6*open*i,80,pDeg,1,()=>{
         shape('M0 -60Q-23 -59 -20 -31Q-16 -7 -37 0Q-17 6 -20 31Q-21 60 0 59L1 46Q-7 47 -6 28Q-4 10 -22 0Q-6 -8 -6 -28Q-7 -46 1 -46Z',fade(-60,60,'#fff6c5',white,'#fbad50'),plum,2)
       });
     }
     for(const y of [35,116])box(16,y,32,8,2,brass,cocoa,1.8);
     wing(44,103,16*motion+36*Math.sin(travel*Math.PI*5)*action+18*lift,.96);
     kittenEar(41,61,-11-10*open,.82);kittenEar(81,61,22+10*open,.89);
     body('M28 69Q31 41 66 46Q104 45 97 82Q94 107 60 103Q24 107 28 69Z',49,54,82);
     const pat=6*Math.sin(travel*Math.PI*4)*action;
     paw(61,117-Math.max(0,pat),0,.76);paw(91,115-Math.max(0,-pat),0,.8);
     finishFace(63,73,.74,'snake',0,[64,53,.65],[63,98,.63]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.3-i*.08)*1.9);
       if(f>0&&f<1)gleam(128+26*f,56+(i-1)*22-16*f,.68*Math.sin(Math.PI*f),honey,plum);
     }
   }
 }
