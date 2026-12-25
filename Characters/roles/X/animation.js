function cap_X(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const spin=smooth(clamp((travel-.18)/.62));
   const pulse=Math.sin(travel*Math.PI*4)*action;
   const dy=-10*action+thump*4;
   const scaleK=1+.07*pulse+lift*.06;
   at(80,79+dy,9*motion-18*ant+180*spin+swing*.5,scaleK,()=>{
     p.scale(1+.08*ant+thump*.08,1-.08*ant-thump*.08);
     const arms='M-7 -32C-60 -82 -86 -54 -37 -6Q-24 1 -39 12C-78 59 -51 77 -8 35Q0 25 12 39C62 83 81 48 37 5Q27 -2 45 -15C82 -64 49 -74 8 -34Q0 -26 -7 -32Z';
     body(arms,-16,-26,106,cocoa);
     for(let j=0;j<4;j++)at(0,0,j*90,1,()=>{line('M-44 -40L-29 -31',pale,4);spot(-46,-49,6,2,-15);dot(-36,-41,2.8,deep,null)});
     disk(0,1,37,33,glaze(-3,-3,52,pale,mid,'#ffffff00'),null)
   });
   if(action)for(let j=0;j<4;j++){
     const a=(j*90+45+180*spin)*Math.PI/180;
     gleam(80+Math.cos(a)*68,79+dy+Math.sin(a)*68,.58*action,white);
   }
   finishFace(80,79+dy,.83,'pearl',14*Math.sin(2*Math.PI*travel)*action+swing*.3);
 }
