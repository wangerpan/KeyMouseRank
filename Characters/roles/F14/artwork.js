function cap_F14(){
  const unroll=8*motion;
  at(122,92,14*motion,1,()=>{
    shape('M0 4L14 34L22 26L28 36L12 0Z',fade(0,36,'#ff879c','#cc254d'),plum,2.3);
    dot(2,2,10.5,fade(-8,12,'#ff8da1','#d92b54'),plum,2.4);
    star(2,2,.45,brass,plum);
  });
  const sheet=`M36 34C25 64 43 90 34 ${118+unroll}L122 ${118+unroll}C131 90 113 64 124 34Z`;
  shape(sheet,enamel(62,60,88),cocoa,3.1);
  layer(sheet,()=>{
    shape(`M38 36H122V${120+unroll}H38Z`,glaze(76,72,64,white,'#fffdf0','#ffefc4',pale),null);
    line(`M48 45Q78 40 108 45M48 ${109+unroll}Q78 ${114+unroll} 108 ${109+unroll}`,'#df9642',2.4);
    icing('M39 50Q35 72 41 96',3.2);
  });
  for(const y of [22,114+unroll]){
    box(16,y+5,128,10,5,fade(y+5,y+15,'#b06249','#5e2a29'),cocoa,2.3);
    dot(16,y+10,6,brass,cocoa,2);dot(144,y+10,6,brass,cocoa,2);
    box(28,y,104,19,9,fade(y,y+19,pale,mid,deep,bottom),cocoa,2.7);
    icing(`M36 ${y+6}H116`,2.6);
    dot(36,y+10,5,cocoa,null);dot(36,y+10,2.4,pale,null);
    dot(124,y+10,5,cocoa,null);dot(124,y+10,2.4,pale,null);
  }
  if(awake){gleam(24,74-6*motion,.55,honey,cocoa);gleam(138,60-5*motion,.48,honey,cocoa)}
  portrait(78,76,.79,-3,'bee');dress([77,54,.65,-3],[79,98,.64,-2]);
}
