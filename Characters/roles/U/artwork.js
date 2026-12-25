function cap_U(){
   const u='M34 35V82C34 146 126 146 126 82V35';
   cord(u,38,28,48,135);
   mirror(n=>{
     box(15,19,38,31,6,fade(19,50,white,'#abc9eb','#6d7ba1'),navy);
     box(11,43,46,10,4,n?'#4891db':mid,navy,2);
     icing('M21 26H39');line('M28 35H40'+(n?'':'M34 29V41'),navy,3.4);
     at(50,73-10*motion,0,.9,()=>paw(0,0));
   });
   star(80,36+motion*15,1,brass,cocoa);gleam(67,57,.66,honey,cocoa);
   disk(80,107,34,27,enamel(72,87,69),null);
   finishFace(80,106,.78,'lucky',0,[80,82,.64],[80,127,.54]);
 }
