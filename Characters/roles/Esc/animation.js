function cap_Esc(){
   at(86,83,-8,1,()=>{
     disk(0,0,52,65,enamel(-19,-45,106),navy,3.3);disk(0,0,42,55,glaze(3,16,76,'#b7ebf9','#7d51bb','#261e56'),navy,2.7);
     icing('M-44 -18Q-35 -58 -3 -59',3.6);gleam(31,20,.68,snow);gleam(22,-34,.54,white);
   });
   const cross=clamp((travel-.05)/.84);
   const appear=1-Math.pow(Math.sin(cross*Math.PI),5)*.95;
   const east=Math.sin(Math.PI*clamp((cross-.48)/.52));
   p.save();p.translate(32*(1-appear)+52*east,-east*15+10*(1-appear));
   pivot(55,88,east*25,appear,appear);
   at(55-5*motion,88+4*motion,-17-6*motion,1,()=>{
     for(const [x,a] of [[-9,-9],[12,20]])at(x,-12,a+swing*.9+beat*14+thump*18+Math.sign(x)*(57*press+wave*32+shy*54)+reach*60,1,()=>{p.scale(1,1-.33*press);disk(0,-23,10,27,snow,navy);disk(0,-24,5,19,'#ffb3ba',null)});
     body('M-32 10Q-27 -30 10 -26Q33 -26 36 -4Q41 33 6 37Q-33 48 -32 10Z',-15,-15,67,navy);
     disk(1,6,28,22,snow,null);paw(-20,34-10*beat-12*reach,-8,.93);paw(31,31+7*lift-21*reach,-6,.97);
   });

   finishFace(57-5*motion,90+4*motion,.75,'cat',-12,[48-5*motion,64+4*motion,.66,-14],[61-5*motion,113+4*motion,.65,-12]);
   p.restore();p.restore();
   at(109+5*beat,47-6*beat,-34,1,()=>{shape('M-17 -7H1V-18L25 0L1 18V8H-17Z',brass,cocoa,2.4);icing('M4 -9L15 0',1.8)});
   if(!fx.solid&&action)for(let i=0;i<7;i++){
     const a=travel*6.28+i*.898;
     gleam(86+52*Math.cos(a),83+64*Math.sin(a),.67*action,white,deep);
   }
 }

function cling_Esc(k){
  const color=snow;
  for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,color);
}
