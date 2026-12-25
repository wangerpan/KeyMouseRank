function cap_Option(){
   const back=smooth(travel/.2)*(1-smooth((travel-.2)/.14));
   const go=smooth((travel-.22)/.32)*(1-smooth((travel-.64)/.36));
   const dx=-9*back+30*go,dy=-12*back+26*go+thump*2;
   const tilt=22-4*back-14*go+swing*.4;
   const track='M18 41H53L105 123H142M99 41H140';
   line(track,navy,24);line(track,enamel(43,33,143),18);line(track,shine,3);
   for(const x of [103,116,129])line('M'+x+' 34v14',navy,2);
   if(action&&go>.05)for(let i=1;i<=3;i++){
     dot(54+dx-i*12,68+dy-i*9,go*(4.2-i*.9),snow,navy,1.2);
   }
   at(76+11*motion+dx,79+15*motion+dy,tilt,1,()=>{
     for(const x of [-20,20]){dot(x,27,12,navy,ink,2.2);dot(x,27,6,brass,cocoa,1.8)}
     box(-40,-26,80,48,18,enamel(-8,-20,76),navy,3);
     box(-30,-20,60,30,13,snow,navy,1.8);icing('M-31 13H18',2)
   });
   at(127,84-11*motion,action*45,.67+.42*action,()=>gleam(0,0,1,brass,cocoa));
   finishFace(78+11*motion+dx,74+15*motion+dy,.71,'lucky',tilt-4,[85+11*motion+dx,53+15*motion+dy,.63,tilt-5],[69+11*motion+dx,95+15*motion+dy,.63,tilt-5]);
 }
