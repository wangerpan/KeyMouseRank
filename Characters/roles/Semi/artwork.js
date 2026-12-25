function cap_Semi(){
   at(83,122,-9*motion,1,()=>shape('M-13 -4Q2 17 -17 26Q14 31 21 -10Z',mid,navy,2.5));
   dot(82,109,28,enamel(77,96,63),navy);
   disk(80,107,18,16,snow,null);for(const y of [103,114])dot(81,y,3.2,navy,null);
   line('M58 112L26 78M35 87L23 86M104 110L134 79M125 89L139 88','#763a32',4);
   dot(78,47,35,glaze(71,31,60,white,pale,mid),navy,3.2);
   icing('M49 41Q55 21 71 20',3);
   for(const [x,y,r] of [[20,43,4],[119,21,5.5],[132,51,3]])dot(x,y+11*motion,r,snow,navy,1.5);
   finishFace(78,48,.76,'lucky',-3,[75,30,.55,-4],[78,76,.7]);
 }
