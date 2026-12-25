function cap_CapsLock(){
   const press=smooth(travel/.22)*(1-smooth((travel-.22)/.12));
   const glow=smooth((travel-.2)/.16)*(1-smooth((travel-.78)/.22));
   const dy=5*press-8*glow+thump*2;
   const sx=1+.05*press-.04*glow+.04*thump,sy=1-.06*press+.06*glow-.05*thump;
   if(glow>.01)dot(80,62+dy,56+12*glow,glaze(80,62+dy,68,'#fffbe0aa','#ffd76644','#ffd76600'),null);
   at(80,125,swing*.3,1,()=>{
     p.scale(sx,sy);p.translate(-80,-125+dy);
     const tower='M49 115L55 68L17 69L80 10L143 69H106L111 115Z';
     body(tower,63,32,105,cocoa);
     layer(tower,()=>{line('M30 63L80 16L130 63','#fb7629',10);icing('M53 49L82 22',3.4);line('M48 70H110',bottom,3)});
     for(const x of [12,148])at(x,47-9*motion-8*glow,0,.73+.3*glow,()=>gleam(0,0,1,brass,cocoa));
     disk(80,75,33,29,glaze(70,56,58,white,pale,mid),cocoa);
     paw(46,99,-26-22*glow+swing*.4,.8);paw(114,99,18+22*glow+swing*.4,.8);
     finishFace(80,75,.74,'peak',0,[80,52,.7],[80,100,.61]);
   });
   if(action&&glow>.1)for(const [x,y] of [[32,20],[128,20]])gleam(x,y-6*glow,.62*glow,snow,cocoa);
   box(29,125+3*press,102,20,7,fade(123,145,pale,mid,deep),cocoa);
   box(42,131+3*press,76,8,4,(awake||glow>.2)?snow:'#fc9734',cocoa,1.6);
 }
