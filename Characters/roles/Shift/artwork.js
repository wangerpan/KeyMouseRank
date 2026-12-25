function cap_Shift(){
   at(80,113,0,.86+.22*motion,()=>{
     shape('M-20 0Q-23 13 0 39Q25 15 20 1Z',fade(1,37,'#f55628','#ffb910'),cocoa);
     shape('M-13 0Q-7 16 0 27Q10 16 12 0Z','#fffa90',null)
   });
   const rocket='M80 10Q114 38 146 81H112V115H48V81H14Q39 43 80 10Z';
   body(rocket,56,45,104,cocoa);
   layer(rocket,()=>{shape('M42 110L62 35L99 36L121 114Z',snow,null);
     icing('M32 65Q54 35 74 21',3.5);line('M48 111H114',deep,6)});
   disk(80,68,34,31,glaze(69,52,61,white,'#a7edff','#549dfe'),navy,3);icing('M53 61Q57 48 76 44',2.6);
   for(const x of [34,127])gleam(x,111+motion*10,.8,honey,cocoa);
   finishFace(80,69,.75,'peak',0,[80,44,.66],[80,98,.68]);
 }
