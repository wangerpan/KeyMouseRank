function cap_Control(){
   const dip=smooth(travel/.22)*(1-smooth((travel-.22)/.12));
   const soar=smooth((travel-.2)/.26)*(1-smooth((travel-.66)/.34));
   const dx=10*soar*Math.sin(travel*Math.PI*2),dy=6*dip-20*soar+thump*3;
   const tilt=-6*dip+10*soar*Math.sin(travel*Math.PI*2)+swing*.5;
   const whip=14*soar*Math.sin(travel*Math.PI*4)-swing*.4;
   if(action&&soar>.05){
     icing(`M${14-14*soar} 42Q36 ${32-8*soar} 52 40`,2.4);
     icing(`M${138+10*soar} 52Q118 ${42-6*soar} 106 50`,2.2);
   }
   at(80+dx,63+dy,tilt,1,()=>{
     p.translate(-80,-63);
     line(`M67 93Q106 104 ${72+whip*.5} 120T${75+motion*18+whip} 147`,bottom,3.1);
     for(const [x,y] of [[80+whip*.3,114],[62+whip*.6,128],[79+motion*11+whip,143]])
       at(x,y,25*motion+whip*1.2,.56,()=>{shape('M0 0L-16 -10V11L16 -11V10Z',mid,cocoa);dot(0,0,4,deep,cocoa)});
     body('M10 84L80 15L150 84L127 107L80 62L33 107Z',44,46,113,cocoa);
     layer('M10 84L80 15L150 84L127 107L80 62L33 107Z',()=>{
       for(const x of [0,1])at(80,16,x?44:-44,1,()=>{line('M0 18V82','#f66d4c',17);line('M0 21V68',pale,3)})
     });
     shape('M45 65L79 41L114 65L80 99Z',fade(42,99,pale,mid,deep),bottom);
     paw(31,98,8-14*dip+12*soar+thump*10,.8);paw(129,98,-6+14*dip-12*soar-thump*10,.8);
     finishFace(80,63,.74,'peak',0,[80,40,.69],[80,87,.6]);
   });
 }
