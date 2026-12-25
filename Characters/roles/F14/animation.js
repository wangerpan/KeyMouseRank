function cap_F14(){
  const coil=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const unfurl=Math.sin(Math.PI*clamp((travel-.16)/.66));
  const glow=Math.sin(Math.PI*clamp((travel-.4)/.46));
  const unroll=8*motion+18*unfurl-5*coil+lift*3-thump*3;
  at(122,92+unroll*.35,14*motion+22*unfurl+swing*.5,1,()=>{
    shape('M0 4L14 34L22 26L28 36L12 0Z',fade(0,36,'#ff879c','#cc254d'),plum,2.3);
    dot(2,2,10.5,fade(-8,12,'#ff8da1','#d92b54'),plum,2.4);
    star(2,2,.45+.2*glow,brass,plum);
  });
  const sheet=`M36 34C25 64 43 90 34 ${118+unroll}L122 ${118+unroll}C131 90 113 64 124 34Z`;
  shape(sheet,enamel(62,60,88),cocoa,3.1);
  layer(sheet,()=>{
    shape(`M38 36H122V${120+unroll}H38Z`,glaze(76,72,64,white,'#fffdf0','#ffefc4',pale),null);
    line(`M48 45Q78 40 108 45M48 ${109+unroll}Q78 ${114+unroll} 108 ${109+unroll}`,'#df9642',2.4);
    if(unfurl>.18)line(`M52 ${106+unroll*.5}H${52+48*unfurl}`,'#d4893b',2.2);
    icing('M39 50Q35 72 41 96',3.2);
  });
  for(const [idx,y] of [22,114+unroll].entries()){
    box(16,y+5,128,10,5,fade(y+5,y+15,'#b06249','#5e2a29'),cocoa,2.3);
    dot(16,y+10,6,brass,cocoa,2);dot(144,y+10,6,brass,cocoa,2);
    box(28,y,104,19,9,fade(y,y+19,pale,mid,deep,bottom),cocoa,2.7);
    icing(`M36 ${y+6}H116`,2.6);
    const spinDot=idx?3*Math.sin(6*unfurl):0;
    dot(36,y+10,5,cocoa,null);dot(36+spinDot,y+10,2.4,pale,null);
    dot(124,y+10,5,cocoa,null);dot(124-spinDot,y+10,2.4,pale,null);
  }
  if(awake||glow>.1){
    gleam(24,74-6*motion-6*glow,.55+.35*glow,honey,cocoa);
    gleam(138,60-5*motion-6*glow,.48+.32*glow,honey,cocoa);
  }
  portrait(78,76+unroll*.15,.79,-3+swing*.2,'bee');dress([77,54+unroll*.15,.65,-3+swing*.2],[79,98+unroll*.15,.64,-2+swing*.2]);
}
