function cap_Z(){
   const ant=Math.sin(Math.PI*clamp(travel/.2));
   const z1=smooth(clamp((travel-.18)/.2));
   const z2=smooth(clamp((travel-.38)/.2));
   const z3=smooth(clamp((travel-.58)/.2));
   const dx=-8*ant+18*(z1-z3)-14*(z2-z3);
   const dy=4*ant+12*(z2-z3)+thump*4;
   if(action)line(`M${26+dx*.5} ${32+dy*.5}L${132+dx*.3} 32L44 102L144 120`,honey,3*action);
   pivot(78,80,swing*.4-6*ant+8*(z1-z2),1+thump*.05,1-thump*.05);
   p.translate(dx,dy);
   const z='M21 23L137 25L130 58L71 107L140 106L148 136H18L24 105L83 59L18 57L12 47Z';
   body(z,64,34,134,cocoa);icing('M24 29L99 30M50 103L98 68M29 125H112',3.5);
   at(118,118,lift*10,1+.16*action,()=>shape('M-20 -18L-1 -18L-9 -5L32 -16L8 23L9 8L-26 15Z',brass,cocoa));
   line('M76 80L60 91M82 87L66 98',bottom,3);
   kittenEar(41,43,-30-10*ant+swing*.4,.88);kittenEar(85,42,22+10*ant+swing*.4,.88);
   disk(64,52,36,27,enamel(57,33,66),cocoa,2.6);disk(65,59,24,15,snow,null);
   gleam(19,88-10*motion,.78+.25*action,honey,cocoa);gleam(136,76,.53+.3*action,white,cocoa);
   finishFace(65,52,.76,'cat',-3,[64,35,.63],[64,76,.59]);
   p.restore();
 }
