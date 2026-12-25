function cap_F12(){
  const wind=smooth(clamp(travel/.22))*(1-smooth(clamp((travel-.28)/.16)));
  const chop=Math.sin(Math.PI*clamp((travel-.2)/.3));
  const crack=Math.sin(Math.PI*clamp((travel-.34)/.54));
  const recoil=-4*chop+thump*3;
  at(98+11*crack,74-3*crack,10*motion+16*crack+swing*.3,1,()=>{
    p.translate(-98,-74);
    shape('M92 32L110 10L122 36Z',enamel(106,18,32),plum,2.6);
    shape('M114 44L138 28L134 62Z',enamel(126,34,36),plum,2.6);
    shape('M86 28Q126 30 138 66L130 96L102 88L94 54Z',fade(28,96,'#73608c','#3d2c57'),plum,3);
    shape('M94 36Q118 42 126 68L118 86L102 80L96 54Z',fade(36,86,pale,mid,deep),plum,2);
    icing('M108 18L114 31M131 36L127 49',2.2);
  });
  at(134-6*chop,122-4*wind,-18*motion-44*wind+36*chop+swing*.6,1,()=>{
    line('M0 -18L-6 18',cocoa,5.5);line('M0 -18L-6 18','#e8a566',2.3);
    shape('M-14 -16Q0 -23 14 -14L9 -8Q0 -13 -12 -10Z',brass,cocoa,2.2);
  });
  disk(56,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  disk(92,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  at(70,86+recoil,-3*chop+swing*.2,1,()=>{
    p.translate(-70,-86);
    shape('M26 54L13 38L38 40ZM22 78L9 69L27 64Z',enamel(18,52,32),plum,2.5);
    const rock='M20 96C14 62 34 32 68 26L104 38L118 74C128 112 108 144 68 144C34 144 24 122 20 96Z';
    shape(rock,fade(26,144,'#6d5b85','#3a2a52'),plum,3.2);
    layer(rock,()=>{
      const band='M29 94C25 66 42 42 70 37L98 48L109 76C116 106 100 132 68 132C40 132 32 114 29 94Z';
      shape(band,enamel(56,56,74),plum,2.2);
      shape('M38 92C35 70 48 52 72 48L93 56L101 78C106 100 94 120 70 120C48 120 40 106 38 92Z',fade(48,120,'#a6fff2','#69d2e7'),plum,2);
      disk(74,84,31,29,glaze(68,76,36,white,'#fff8ff','#f0d6ff'),plum,2);
      icing('M42 56Q54 44 70 43M28 84Q28 98 34 110',2.8);
    });
    portrait(76,82,.76,-3,'lucky');dress([75,60,.64,-3],[77,104,.63,-2]);
  });
  gleam(112+5*motion+10*crack,56-6*motion-10*crack,.65+.2*motion+.42*crack,white,plum);
  if(awake||crack>.1)gleam(128+6*crack,84-8*motion-6*crack,.48+.36*crack,honey,plum);
  if(crack>.15)star(138,38-10*crack,.55*crack,'#f0c4ff',plum);
}
