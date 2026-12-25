function cap_Tab(){
   const back=smooth(travel/.24)*(1-smooth((travel-.24)/.12));
   const dash=smooth((travel-.26)/.24)*(1-smooth((travel-.58)/.36));
   const hit=smooth((travel-.42)/.12)*(1-smooth((travel-.62)/.24));
   const dx=-10*back+16*dash,tilt=-6*back+4*dash+swing*.2;
   const barX=139+4*hit*Math.sin(travel*55);
   line(`M${barX} 27V130`,navy,15);line(`M${barX} 27V130`,mid,9);
   at(76+dx,105+thump*2,tilt,1,()=>{
     p.translate(-76,-105);
     body('M13 45H73V25L117 71L73 115V93H14Q7 66 13 45Z',46,46,118);
     line('M18 55H76L77 49M24 66H43',snow,3.3);
     shape('M12 128Q37 116 59 117Q80 115 78 84Q103 81 122 93Q148 138 12 128Z',fade(89,132,pale,mid,deep),bottom,2.7);
     dot(48,94,35,enamel(39,77,79),cocoa,3);
     line('M44 94Q51 85 58 93Q65 111 45 112Q21 111 25 84Q39 56 68 82',bottom,4);
     icing('M24 78Q34 63 51 66');
     const tipX=motion*6-4*back+6*dash+swing*.25,tipY=44+4*back-2*dash;
     for(const x of [86,114]){
       line(`M${x} 73L${x+tipX} ${tipY}`,cocoa,4);
       dot(x+tipX,tipY,6.4+hit*1.4,brass,cocoa,2);
     }
     disk(102,83,30,28,enamel(89,65,68),bottom);finishFace(102,81,.68,'lucky',4,[104,62,.61],[100,105,.58]);
   });
   if(action&&hit>.05){gleam(139,50,hit*.85,brass,cocoa);gleam(139,71,hit*.7,snow,navy)}
 }
