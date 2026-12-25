function cap_R(){
   at(81,85,-7*motion,1,()=>{cord('M-8 -10L45 44',23,-16,-22,115);boot(47,47,1,6)});
   cord('M40 45L40 134',27);boot(41,138,-1);
   dot(22,100,12,snow,bottom,2.2);
   for(const [x,a] of [[45,-53],[72,-13]])at(x,48,a+motion*7,1,()=>{disk(0,-17,11,24,pale,bottom,2.5);disk(0,-18,5,16,mid,null)});
   body('M27 62Q27 37 58 37C145 21 144 99 62 97Q22 98 27 62Z',60,39,87);
   disk(68,67,32,25,glaze(60,57,64,white,pale,mid),null);
   icing('M90 42Q113 44 115 57');paw(105,89-motion*9,-16,.83);
   for(let i=0;i<3;i++)line('M'+(7+4*i)+' '+(64+9*i)+'h10',deep,2);
   finishFace(67,64,.78,'cat',-4,[63,45,.67,-4],[66,90,.62]);
 }
