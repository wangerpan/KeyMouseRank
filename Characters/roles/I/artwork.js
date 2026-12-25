function cap_I(){
   const wood=fade(19,142,'#ffd393','#b87347','#752e30');
   line('M63 10L97 147',cocoa,5);line('M63 10L97 147','#ffc068',2);
   box(24,22,112,23,10,wood,cocoa);box(23,115,114,23,10,wood,cocoa);
   icing('M34 27H113M36 120H105');
   box(46,41,68,77,8,enamel(61,55,90),bottom);
   for(let i=0;i<7;i++){
     const y=50+10*i;
     at(80,y,i%2?6:-4,1,()=>{box(-39,-6,78,14,7,fade(-6,8,pale,mid,deep),bottom,1.5);icing('M-32 -3H-22',1.3)})
   }
   line('M104 102Q134 97 132 117T'+(143-motion*9)+' 141',bottom,5);
   line('M104 102Q134 97 132 117T'+(143-motion*9)+' 141',mid,2.4);
   disk(80,75,33,26,glaze(76,61,58,snow,pale,mid),null);paw(37,84,-15,.94);paw(123,79-motion*13,15,.94);
   finishFace(80,73,.79,'cat');
 }
