function cap_Alt(){
   const dip=smooth(travel/.2)*(1-smooth((travel-.2)/.12));
   const cruise=smooth((travel-.18)/.26)*(1-smooth((travel-.7)/.3));
   const dy=5*dip-14*cruise+thump*3,tilt=-5*dip+7*cruise*Math.sin(Math.PI*2*travel)+swing*.45;
   if(action&&cruise>.05)for(let i=0;i<3;i++){
     const f=clamp((travel-.2-i*.08)*1.7);
     if(f>0&&f<1)dot(132+22*f,86+dy-10*f+i*5,Math.sin(Math.PI*f)*(5.5-i),snow,navy,1.4);
   }
   at(72,78+dy,tilt,1,()=>{
     p.translate(-72,-78);
     at(109,76,14*motion+28*cruise*Math.sin(travel*Math.PI*5),1,()=>{
       body('M-4 6L23 -31H39L32 2L42 24H28Z',13,-21,72,cocoa);
       line('M29 -23L26 -4',snow,2.4)
     });
     line('M50 97L57 126M104 97L98 126',cocoa,4);
     box(45,119,67,17,7,brass,cocoa);for(const x of [62,94])dot(x,128,6,navy,cocoa,1.6);
     const balloon='M10 76Q10 33 63 29Q120 21 132 74Q104 117 57 108Q13 103 10 76Z';
     body(balloon,48,49,98,cocoa);
     layer(balloon,()=>{line('M14 81Q50 30 128 55',pale,6);line('M12 81Q69 121 133 67',deep,10);
       line('M51 29Q27 62 41 106M90 28Q107 56 100 106','#a733564e',2.4);icing('M26 52Q47 30 80 36',3.6)});
     wing(113,93,28-motion*17-30*cruise+lift*12,.78,-1);
     finishFace(68,68,.9,'cloud',-3,[65,42,.72,-7],[67,96,.7,-3]);
   });
 }
