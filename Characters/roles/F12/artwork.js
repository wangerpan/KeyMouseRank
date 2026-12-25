function cap_F12(){
  at(98,74,10*motion,1,()=>{
    p.translate(-98,-74);
    shape('M92 32L110 10L122 36Z',enamel(106,18,32),plum,2.6);
    shape('M114 44L138 28L134 62Z',enamel(126,34,36),plum,2.6);
    shape('M86 28Q126 30 138 66L130 96L102 88L94 54Z',fade(28,96,'#73608c','#3d2c57'),plum,3);
    shape('M94 36Q118 42 126 68L118 86L102 80L96 54Z',fade(36,86,pale,mid,deep),plum,2);
    icing('M108 18L114 31M131 36L127 49',2.2);
  });
  at(134,122,-18*motion,1,()=>{
    line('M0 -18L-6 18',cocoa,5.5);line('M0 -18L-6 18','#e8a566',2.3);
    shape('M-14 -16Q0 -23 14 -14L9 -8Q0 -13 -12 -10Z',brass,cocoa,2.2);
  });
  disk(56,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  disk(92,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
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
  gleam(112+5*motion,56-6*motion,.65+.2*motion,white,plum);
  if(awake)gleam(128,84-8*motion,.48,honey,plum);
  portrait(76,82,.76,-3,'lucky');dress([75,60,.64,-3],[77,104,.63,-2]);
}
