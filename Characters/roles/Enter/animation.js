function cap_Enter(){
   const bent='M107 19H142V116H65V145L10 98L65 51V80H107Z';
   body(bent,114,46,118,navy);
   if(press>.25){p.save();p.globalAlpha=smooth((press-.25)/.55);
    box(12,24,136,108,12,snow,navy,3);
    line('M15 30L80 94L145 30M17 127L54 84M143 127L106 84',deep,3.3);
    p.restore()}
   icing('M114 69V26H134M22 98L55 68',3.3);

   wing(62,70,9+motion*31-swing+wave*29-58*press,1.18);wing(106,85,12-30*motion-swing-wave*29+58*press,.93,-1);
   disk(79,81,34,30,glaze(68,67,69,white,pale,mid),navy,2.8);
   shape('M73 89L79 101L87 89Z',brass,cocoa,1.7);
   finishFace(79,78,.74,'lucky',-5,[75,57,.7,-6],[80,103,.62]);
   const over=smooth((travel-.37)/.47);
   const mail=t=>{
     const x=125-144*smooth((t-.37)/.47),y=39+58*smooth((t-.04)/.33);
     return [x,y-6*Math.sin(Math.PI*over)];
   };
   if(!fx.solid&&action)for(let i=1;i<=6;i++){
     const [x,y]=mail(travel-.028*i);dot(x,y,action*(4.1-i*.42),white,deep,1);
   }
   if(!fx.solid||!action)at(...mail(travel),9*motion-17*over,1-over*smooth((travel-.73)/.12),()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
   if(!fx.solid&&over>.8)at(125,39,0,smooth((travel-.83)/.17),()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
 }

function cling_Enter(k){
  at(77,54,7*wave,1.2*k,()=>{
   box(-22,-14,44,28,4,snow,navy,2.3);line('M-19 -10L0 3L20-10',deep,2);
   shape('M0 9C-14 1-4 -5 0 0C6 -5 12 2 0 9Z','#fa6f87',null);
  });
}
