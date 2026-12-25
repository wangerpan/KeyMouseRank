function cap_Delete(){
   at(48,98,-13*motion,1,()=>{body('M3 12Q-14 30 -38 22Q-24 5 -31 -22Q-5 -30 9 -11Z',-13,-9,46,navy);icing('M-20 -15L-10 -12')});
   const shark='M29 80L47 50L51 22Q82 19 97 44Q127 37 150 81L108 124Q40 128 29 80Z';
   body(shark,65,55,106,navy);
   layer(shark,()=>{
     shape('M21 87Q75 118 155 70L119 136H48Z',fade(86,130,snow,'#90ddff'),null);
     shape('M150 81L105 93L122 116Z',navy,null);
     for(let j=0;j<3;j++)at(117+j*11,91-j*3,-13,.85,()=>shape('M-7 0L0 10L7 0Z',snow,navy,1.7));
     icing('M53 38V28L66 30M99 49Q122 45 134 64',2.9)
   });
   wing(71,109,-12*motion,.82);
   line('M78 129L92 143M92 129L78 143',deep,4);
   finishFace(88,71,.83,'peak',-3,[84,48,.7,-4],[85,99,.65,-5]);
 }
