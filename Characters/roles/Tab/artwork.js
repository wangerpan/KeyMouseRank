function cap_Tab(){
   body('M13 45H73V25L117 71L73 115V93H14Q7 66 13 45Z',46,46,118);
   line('M18 55H76L77 49M24 66H43',snow,3.3);
   line('M139 27V130',navy,15);line('M139 27V130',mid,9);
   shape('M12 128Q37 116 59 117Q80 115 78 84Q103 81 122 93Q148 138 12 128Z',fade(89,132,pale,mid,deep),bottom,2.7);
   dot(48,94,35,enamel(39,77,79),cocoa,3);
   line('M44 94Q51 85 58 93Q65 111 45 112Q21 111 25 84Q39 56 68 82',bottom,4);
   icing('M24 78Q34 63 51 66');
   for(const x of [86,114]){
     line('M'+x+' 73l'+(motion*6)+' -29',cocoa,4);
     dot(x+motion*6,44,6.4,brass,cocoa,2)
   }
   disk(102,83,30,28,enamel(89,65,68),bottom);finishFace(102,81,.68,'lucky',4,[104,62,.61],[100,105,.58]);
 }
