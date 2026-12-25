function cap_Alt(){
   at(109,76,14*motion,1,()=>{
     body('M-4 6L23 -31H39L32 2L42 24H28Z',13,-21,72,cocoa);
     line('M29 -23L26 -4',snow,2.4)
   });
   line('M50 97L57 126M104 97L98 126',cocoa,4);
   box(45,119,67,17,7,brass,cocoa);for(const x of [62,94])dot(x,128,6,navy,cocoa,1.6);
   const balloon='M10 76Q10 33 63 29Q120 21 132 74Q104 117 57 108Q13 103 10 76Z';
   body(balloon,48,49,98,cocoa);
   layer(balloon,()=>{line('M14 81Q50 30 128 55',pale,6);line('M12 81Q69 121 133 67',deep,10);
     line('M51 29Q27 62 41 106M90 28Q107 56 100 106','#a733564e',2.4);icing('M26 52Q47 30 80 36',3.6)});
   wing(113,93,28-motion*17,.78,-1);
   finishFace(68,68,.9,'cloud',-3,[65,42,.72,-7],[67,96,.7,-3]);
 }
