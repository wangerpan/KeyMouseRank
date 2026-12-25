function cap_Delete(){
   const coil=smooth(travel/.24)*(1-smooth((travel-.24)/.12));
   const lunge=smooth((travel-.22)/.22)*(1-smooth((travel-.62)/.38));
   const bite=smooth((travel-.36)/.1)*(1-smooth((travel-.52)/.24));
   const dx=-10*coil+16*lunge,tilt=-6*coil+4*lunge+swing*.4;
   at(88+dx,80+thump*3,tilt,1,()=>{
     p.translate(-88,-80);
     at(48,98,-13*motion-22*coil+30*lunge*Math.sin(travel*Math.PI*5)+swing*.6,1,()=>{
       body('M3 12Q-14 30 -38 22Q-24 5 -31 -22Q-5 -30 9 -11Z',-13,-9,46,navy);icing('M-20 -15L-10 -12')
     });
     const shark='M29 80L47 50L51 22Q82 19 97 44Q127 37 150 81L108 124Q40 128 29 80Z';
     body(shark,65,55,106,navy);
     layer(shark,()=>{
       shape('M21 87Q75 118 155 70L119 136H48Z',fade(86,130,snow,'#90ddff'),null);
       shape('M150 81L105 93L122 116Z',navy,null);
       for(let j=0;j<3;j++)at(117+j*11,91-j*3,-13,.85,()=>shape('M-7 0L0 10L7 0Z',snow,navy,1.7));
       icing('M53 38V28L66 30M99 49Q122 45 134 64',2.9)
     });
     wing(71,109,-12*motion-24*lunge+thump*10,.82);
     finishFace(88,71,.83,'peak',-3,[84,48,.7,-4],[85,99,.65,-5]);
   });
   if(action&&bite>.05){gleam(156+dx,88,bite*.85,snow,navy);star(162+dx,103,bite*.55,honey,cocoa)}
   at(85,136,15*bite,1+.25*bite,()=>line('M-7 -7L7 7M7 -7L-7 7',deep,4));
 }
