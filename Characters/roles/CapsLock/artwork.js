function cap_CapsLock(){
   const tower='M49 115L55 68L17 69L80 10L143 69H106L111 115Z';
   body(tower,63,32,105,cocoa);
   layer(tower,()=>{line('M30 63L80 16L130 63','#fb7629',10);icing('M53 49L82 22',3.4);line('M48 70H110',bottom,3)});
   box(29,125,102,20,7,fade(123,145,pale,mid,deep),cocoa);box(42,131,76,8,4,awake?snow:'#fc9734',cocoa,1.6);
   for(const x of [12,148])at(x,47-9*motion,0,.73,()=>gleam(0,0,1,brass,cocoa));
   disk(80,75,33,29,glaze(70,56,58,white,pale,mid),cocoa);
   paw(46,99,-26,.8);paw(114,99,18,.8);finishFace(80,75,.74,'peak',0,[80,52,.7],[80,100,.61]);
 }
