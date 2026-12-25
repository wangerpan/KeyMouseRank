function cap_I(){
   const wind=smooth(travel/.2)-smooth((travel-.2)/.16);
   const spin=smooth((travel-.18)/.18)-smooth((travel-.76)/.24);
   const by=-8*Math.sin(Math.PI*spin)+4*wind+thump*3;
   const btilt=-5*wind+6*Math.sin(travel*Math.PI*4)*spin+swing*.3;
   at(80,78+by,btilt,1,()=>{
     p.translate(-80,-78);
     const wood=fade(19,142,'#ffd393','#b87347','#752e30');
     line('M63 10L97 147',cocoa,5);line('M63 10L97 147','#ffc068',2);
     box(24,22,112,23,10,wood,cocoa);box(23,115,114,23,10,wood,cocoa);
     icing('M34 27H113M36 120H105');
     box(46,41,68,77,8,enamel(61,55,90),bottom);
     for(let i=0;i<7;i++){
       const y=50+10*i;
       const slide=Math.sin(travel*Math.PI*10+i*1.1)*spin*6;
       at(80+slide,y,i%2?6:-4,1,()=>{box(-39,-6,78,14,7,fade(-6,8,pale,mid,deep),bottom,1.5);icing('M-32 -3H-22',1.3)})
     }
     const tx=143-motion*9+16*spin*Math.cos(travel*Math.PI*4)+swing*.6;
     const ty=141-22*spin+lift*6;
     const cx=132+18*spin,cy=117-14*spin;
     line(`M104 102Q134 97 ${cx} ${cy}T${tx} ${ty}`,bottom,5);
     line(`M104 102Q134 97 ${cx} ${cy}T${tx} ${ty}`,mid,2.4);
     if(action&&spin>.05){
       at(tx,ty,travel*360,spin,()=>{
         dot(0,0,9,glaze(-2,-3,13,snow,pale,mid),bottom,2);
         line('M-6 -2Q0 4 6 -2M-4 4Q2 -2 5 4',bottom,1.4);
       });
       gleam(tx+8,ty-14,spin*.7);
     }
     disk(80,75,33,26,glaze(76,61,58,snow,pale,mid),null);
     paw(37,84+Math.sin(travel*Math.PI*8)*spin*7+lift*6,-15+spin*20,.94);
     paw(123,79-motion*13-Math.sin(travel*Math.PI*8)*spin*7+lift*6,15-spin*20,.94);
     finishFace(80,73,.79,'cat');
   });
 }
