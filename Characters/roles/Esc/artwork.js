function cap_Esc(){
   at(86,83,-8,1,()=>{
     disk(0,0,52,65,enamel(-19,-45,106),navy,3.3);disk(0,0,42,55,glaze(3,16,76,'#b7ebf9','#7d51bb','#261e56'),navy,2.7);
     icing('M-44 -18Q-35 -58 -3 -59',3.6);gleam(31,20,.68,snow);gleam(22,-34,.54,white);
   });
   at(55-5*motion,88+4*motion,-17-6*motion,1,()=>{
     for(const [x,a] of [[-9,-9],[12,20]])at(x,-12,a,1,()=>{disk(0,-23,10,27,snow,navy);disk(0,-24,5,19,'#ffb3ba',null)});
     body('M-32 10Q-27 -30 10 -26Q33 -26 36 -4Q41 33 6 37Q-33 48 -32 10Z',-15,-15,67,navy);
     disk(1,6,28,22,snow,null);paw(-20,34,-8,.93);paw(31,31,-6,.97);
   });
   at(109,47,-34,1,()=>{shape('M-17 -7H1V-18L25 0L1 18V8H-17Z',brass,cocoa,2.4);icing('M4 -9L15 0',1.8)});
   finishFace(57-5*motion,90+4*motion,.75,'cat',-12,[48-5*motion,64+4*motion,.66,-14],[61-5*motion,113+4*motion,.65,-12]);
 }
