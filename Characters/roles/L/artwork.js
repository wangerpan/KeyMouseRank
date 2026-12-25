function cap_L(){
   for(const x of [38,79,119])at(x,132,160*motion,1,()=>{
     dot(0,0,15,ink,bottom);dot(0,0,10,brass,null);star(0,0,.58,snow,bottom);
   });
   body('M22 28L85 27L86 80Q86 90 124 89Q151 89 148 115L23 118Z',45,39,122,navy);
   box(17,17,73,17,7,fade(17,34,snow,mid,deep),navy);
   box(17,111,134,13,6,fade(110,123,snow,'#afcced'),navy);
   for(let i=0;i<3;i++)line('M'+(83+i*11)+' 95l5 -9',snow,3.4);
   wing(30,97,-5*motion,.65);icing('M120 94Q137 92 141 105');
   finishFace(55,59,.77,'lucky',-3,[54,35,.67],[54,85,.64,4]);
 }
