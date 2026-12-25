function cap_Slash(){
   const coil=Math.sin(Math.PI*clamp(travel/.22));
   const crane=Math.sin(Math.PI*smooth(clamp((travel-.18)/.62)));
   const tailWag=-28*Math.sin(travel*Math.PI*3)*action;
   const tap=-8*Math.sin(travel*Math.PI*2)*action;
   at(85,111,7*motion+10*coil+tailWag+10*thump,1,()=>body('M-22 17L46 -60Q66 -58 13 20Z',20,-42,91));
   at(72-5*crane,103-4*crane,0,1,()=>{
     p.translate(-72,-103);
     cord('M43 47C59 5 130 38 84 75Q65 92 72 103',29,59,18,92,mint);
     for(let i=0;i<3;i++)at(73+i*11,32+i*2,15-8*crane,.63,()=>shape('M-11 0L0 -29L14 1Z',brass,mint));
   });
   disk(72,120,27,22,enamel(67,107,56),mint);disk(74,124,15,13,snow,null);
   boot(54,139+7*lift+Math.min(0,tap),-1);boot(90,139+7*lift);
   at(49+6*coil-10*crane,58+5*coil-11*crane+5*thump,-8*coil-18*crane+swing*.4,1,()=>{
     p.translate(-49,-58);
     body('M12 55Q19 30 50 34Q84 33 84 61Q86 88 49 83Q7 83 12 55Z',45,41,67,mint);
     finishFace(49,58,.78,'snake',5,[47,38,.64],[61,85,.64,6]);
   });
   if(action){
     const f=clamp((travel-.3)/.6);
     if(f>0&&f<1)star(24,22-14*f,.85*Math.sin(Math.PI*f),brass,mint);
   }
 }
