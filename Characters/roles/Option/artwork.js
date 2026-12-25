function cap_Option(){
   const track='M18 41H53L105 123H142M99 41H140';
   line(track,navy,24);line(track,enamel(43,33,143),18);line(track,shine,3);
   for(const x of [103,116,129])line('M'+x+' 34v14',navy,2);
   at(76+11*motion,79+15*motion,22,1,()=>{
     for(const x of [-20,20]){dot(x,27,12,navy,ink,2.2);dot(x,27,6,brass,cocoa,1.8)}
     box(-40,-26,80,48,18,enamel(-8,-20,76),navy,3);
     box(-30,-20,60,30,13,snow,navy,1.8);icing('M-31 13H18',2)
   });
   gleam(127,84-11*motion,.67,brass,cocoa);
   finishFace(78+11*motion,74+15*motion,.71,'lucky',18,[85+11*motion,53+15*motion,.63,17],[69+11*motion,95+15*motion,.63,17]);
 }
