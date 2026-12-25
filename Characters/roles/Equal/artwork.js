function cap_Equal(){
   line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',cocoa,15);line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',mid,9);
   box(36,53,87,73,23,glaze(66,69,75,snow,pale,mid),bottom);
   for(const y of [39,101]){
     box(13,y,134,26,9,fade(y,y+26,pale,mid,deep),cocoa);
     for(const x of [26,124])box(x,y-2,10,30,3,brass,cocoa,2);
     icing('M45 '+(y+6)+'h56')
   }
   at(80,125,8*motion,1,()=>{dot(0,0,21,awake?'#fff3a2':snow,cocoa);
     shape('M-5 -14H5V-5H14V5H5V14H-5V5H-14V-5H-5Z','#fa5d60',bottom,1.6)});
   wing(32,83,5*motion,.53);wing(129,83,-5*motion,.53,-1);
   finishFace(79,78,.78,'pearl',0,[79,49,.72],[80,98,.6]);
 }
