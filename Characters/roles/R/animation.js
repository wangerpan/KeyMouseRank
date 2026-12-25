function cap_R(){
   const ant=Math.sin(Math.PI*clamp(travel/.24));
   const sprint=Math.sin(Math.PI*clamp((travel-.22)/.58));
   const settle=Math.sin(Math.PI*clamp((travel-.78)/.22));
   const stride=Math.sin(travel*Math.PI*6)*action;
   const dx=-8*ant+15*sprint,dy=5*ant-11*sprint+4*settle+thump*5;
   const tilt=swing*.4-10*ant+10*sprint;
   if(action)for(let i=0;i<3;i++){
     const f=clamp((travel-.22-i*.08)/.48);
     if(f>0&&f<1)line(`M${14-26*f} ${46+i*18}h${18*Math.sin(Math.PI*f)}`,deep,2.4);
   }
   pivot(68,95,tilt,1+.06*ant+thump*.05,1-.06*ant-thump*.05);
   p.translate(dx,dy);
   at(81,85,-7*motion+24*stride+lift*12,1,()=>{cord('M-8 -10L45 44',23,-16,-22,115);boot(47,47,1,6+10*stride)});
   at(40,90,-22*stride-lift*10,1,()=>{cord('M0 -45L0 44',27);boot(1,48,-1)});
   dot(22,100+3*stride,12,snow,bottom,2.2);
   for(const [x,a] of [[45,-53],[72,-13]])at(x,48,a+motion*7-20*sprint+swing*.4-lift*8,1,()=>{disk(0,-17,11,24,pale,bottom,2.5);disk(0,-18,5,16,mid,null)});
   body('M27 62Q27 37 58 37C145 21 144 99 62 97Q22 98 27 62Z',60,39,87);
   disk(68,67,32,25,glaze(60,57,64,white,pale,mid),null);
   icing('M90 42Q113 44 115 57');paw(105,89-motion*9-8*sprint,-16+18*sprint,.83);
   for(let i=0;i<3;i++)line('M'+(7+4*i-6*sprint)+' '+(64+9*i)+'h10',deep,2);
   finishFace(67,64,.78,'cat',-4+5*sprint,[63,45,.67,-4],[66,90,.62]);
   p.restore();
 }
