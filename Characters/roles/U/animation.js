function cap_U(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const pull=Math.sin(Math.PI*clamp((travel-.18)/.62));
   pivot(80,105,swing*.35+Math.sin(travel*Math.PI*8)*2*pull,1+.06*ant-.05*pull+thump*.05,1-.04*ant+.04*pull-thump*.05);
   p.translate(0,4*ant+thump*4);
   const u='M34 35V82C34 146 126 146 126 82V35';
   cord(u,38,28,48,135);
   mirror(n=>{
     box(15,19,38,31,6,fade(19,50,white,'#abc9eb','#6d7ba1'),navy);
     box(11,43,46,10,4,n?'#4891db':mid,navy,2);
     icing('M21 26H39');line('M28 35H40'+(n?'':'M34 29V41'),navy,3.4);
     at(50,73-10*motion-12*ant+6*pull-lift*6,0,.9,()=>paw(0,0));
   });
   if(action){
     line(`M48 34Q80 ${18+12*pull} 112 34`,'#8ceeff',2.2*action);
     for(const side of [-1,1]){
       const f=clamp((travel-.2)/.5);
       if(f>0&&f<1){
         at(80+side*(64*(1-f)+22*f),12+22*f,side*f*180,Math.sin(Math.PI*f)*.55,()=>star(0,0,1,brass,cocoa));
       }
     }
   }
   at(80-swing*.4,36+motion*15+28*pull-lift*8+thump*5,360*travel,1+.15*pull,()=>star(0,0,1,brass,cocoa));
   gleam(67,57+12*pull,.66+.25*pull,honey,cocoa);
   disk(80,107,34,27,enamel(72,87,69),null);
   finishFace(80,106,.78,'lucky',0,[80,82,.64],[80,127,.54]);
   p.restore();
 }
