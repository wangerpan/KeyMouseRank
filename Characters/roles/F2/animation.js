function cap_F2(){
  const prep=smooth(clamp(travel/.2)),stitchPhase=clamp((travel-.18)/.56);
  const stitch=Math.sin(Math.PI*3*stitchPhase)*Math.sin(Math.PI*stitchPhase);
  const progress=smooth(clamp((travel-.2)/.54))*(1-smooth(clamp((travel-.82)/.18)));
  const payoff=Math.sin(Math.PI*clamp((travel-.58)/.36));
  const hopY=-7*prep*(1-smooth(clamp((travel-.26)/.2)))+(-6*Math.abs(stitch))+thump*3;
  const tilt=-5*prep*(1-smooth(clamp((travel-.25)/.2)))+8*stitch+swing*.25;
  at(25,90+thump*2,-18-140*progress+swing*.4,1,()=>{
    box(-10,-14,20,28,5,fade(-14,14,'#ffcf91','#d97d48'),cocoa,2.3);
    box(-12,-16,24,6,3,brass,cocoa,2);box(-12,10,24,6,3,brass,cocoa,2);
    line('M-8 -5H8M-8 0H8M-8 5H8','#ff6a78',2.2);
  });
  at(112+5*payoff,86-4*lift,-14*motion-18*payoff+swing*.4,1+.08*payoff,()=>{
    shape('M-4 2Q14 -14 36 -18L40 2Q18 6 -2 14Z',fade(-16,12,snow,'#ffe7ba'),cocoa,2.5);
    line('M6 -1Q19 -8 31 -10M8 5Q20 0 32 -3','#d47852',1.8);
    if(action>.05)line(`M4 2Q${4+26*progress} ${2-8*progress} ${4+28*progress} ${-8*progress}`,'#ff5d7d',2.4);
    dot(31,-8,2.6,mid,cocoa,1.5);
  });
  at(80,96+hopY,tilt,1,()=>{
    p.translate(-80,-96);
    const nib='M46 98L37 115Q52 132 80 147Q108 132 123 115L114 98Z';
    shape(nib,brass,cocoa,3);
    layer(nib,()=>{shape('M80 96H126V150H80Z','#d97d1d44',null);icing('M47 115Q59 129 76 141',2.6)});
    line('M80 119V146',ink,2.3);dot(80,117,4.2,ink,cocoa,1.8);dot(80,149,3+1.2*motion+1.5*Math.abs(stitch),deep,ink,1.7);
    const hull='M33 78C31 39 54 27 80 27C106 27 129 39 127 78Q134 100 116 106Q98 112 80 104Q62 112 44 106Q26 100 33 78Z';
    shape(hull,enamel(60,40,94),ink,3.1);
    layer(hull,()=>{shape('M26 86Q80 102 134 86L132 116H28Z','#23144a38',null);icing('M42 54Q50 37 74 35',3.4);spot(92,37,5,2.2,14)});
    shape('M46 94Q62 111 80 99Q98 111 114 94Q98 103 80 94Q62 103 46 94Z',brass,cocoa,2.1);
    disk(78,68,31,25,glaze(70,58,34,white,snow,'#f6edff',pale),ink,2.5);spot(59,54,4.5,2.2,-25,white);
    dot(42,88-4*Math.abs(stitch),6.5,fade(82,94,pale,mid),ink,2.2);dot(114,88-3*motion+4*stitch,6.5,fade(82,94,pale,mid),ink,2.2);
    portrait(78,68,.77,-3,'pearl');dress([78,46,.66,-3],[78,91,.64,-2]);
  });
  if(awake||payoff>.1)gleam(144,50-8*motion-10*payoff,.6+.3*motion+.42*payoff,honey,cocoa);
  if(payoff>.15)star(148,74-8*payoff,.58*payoff,white,cocoa);
}
