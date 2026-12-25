function cap_Shift(){
   const crouch=smooth(travel/.26)*(1-smooth((travel-.26)/.12));
   const rise=smooth((travel-.26)/.28)*(1-smooth((travel-.64)/.36));
   const rumble=crouch*Math.sin(travel*58)*1.8;
   const dy=7*crouch-28*rise+thump*3;
   const sx=1+.06*crouch-.04*rise+.04*thump,sy=1-.06*crouch+.07*rise-.05*thump;
   if(action&&rise>.05)for(let i=0;i<4;i++){
     const f=clamp((travel-.26-i*.05)*1.8);
     if(f>0&&f<1)dot(80+(i%2?-1:1)*(10+12*f),118+dy+28*f,Math.sin(Math.PI*f)*(7-i),i%2?snow:honey,cocoa,1.5);
   }
   at(80+rumble,115+dy,swing*.5+4*rise*Math.sin(travel*Math.PI*3),1,()=>{
     p.scale(sx,sy);p.translate(-80,-115);
     at(80,113,0,.86+.22*motion+.42*rise+.18*lift,()=>{
       shape('M-20 0Q-23 13 0 39Q25 15 20 1Z',fade(1,37,'#f55628','#ffb910'),cocoa);
       shape('M-13 0Q-7 16 0 27Q10 16 12 0Z','#fffa90',null)
     });
     const rocket='M80 10Q114 38 146 81H112V115H48V81H14Q39 43 80 10Z';
     body(rocket,56,45,104,cocoa);
     layer(rocket,()=>{shape('M42 110L62 35L99 36L121 114Z',snow,null);
       icing('M32 65Q54 35 74 21',3.5);line('M48 111H114',deep,6)});
     disk(80,68,34,31,glaze(69,52,61,white,'#a7edff','#549dfe'),navy,3);icing('M53 61Q57 48 76 44',2.6);
     for(const x of [34,127])gleam(x,111+motion*10+8*rise,.8+.25*rise,honey,cocoa);
     finishFace(80,69,.75,'peak',0,[80,44,.66],[80,98,.68]);
   });
 }
