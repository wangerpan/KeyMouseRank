function cap_Num2(){
  at(134,132,45*motion,1,()=>{
    dot(0,0,14,fade(-14,14,'#fff2a6','#ff9c42'),cocoa,2.4);
    for(const a of [0,45,90,135])at(0,0,a,1,()=>line('M-11 0H11',cocoa,2.6));
    dot(0,0,4.5,brass,cocoa,1.8);
  });
  shape('M124 124Q122 104 134 102Q144 102 140 112Q136 114 138 126Z',fade(102,126,pale,mid,deep),cocoa,2.5);
  shape('M140 105L149 107L140 111Z','#ff8038',cocoa,1.8);
  shape(`M44 50L22 ${56-4*motion}Q20 62 34 64L48 61Z`,fade(49,64,'#ffba42','#eb5a2e'),cocoa,2.6);
  const body='M42 52C44 14 128 14 128 56C128 86 90 104 66 120H134Q144 120 142 134Q140 146 124 146H30Q18 146 22 128C28 108 62 94 70 76Q54 74 44 64Q38 58 42 52Z';
  shape(body,enamel(78,44,110),cocoa,3.2);
  layer(body,()=>{
    shape('M16 126H146V148H16Z',fade(126,148,'#52e0d4','#189bb8'),null);
    line('M20 127H142',white,3.2);
    disk(86,58,28,22,glaze(82,52,30,white,'#fff9e0','#ffe8b0'),null);
    shape('M64 108Q96 96 116 112Q94 126 62 118Z',fade(98,124,snow,'#ffd18a'),cocoa,2.1);
    icing('M56 30Q82 20 110 34M34 116Q52 102 68 88',3.2);
  });
  at(72,134,-30*motion,1,()=>{
    dot(0,0,7,brass,cocoa,2);line('M-11 0H11',cocoa,2.8);
  });
  bubble(146,110-12*motion,3.8);bubble(150,96-14*motion,2.4);
  portrait(88,60,.75,4,'');dress([88,38,.62,4],[86,82,.62,4]);
}
