function cap_Right(){
  for(const [x,y,r] of [[18-4*motion,98,6+2*motion],[29-3*motion,106,4.5+1.5*motion]])dot(x,y,r,'#fff4d8cc','#c97a46',1.8);
  line('M10 66H24M8 82H21M12 94H26','#ffcf78',2.6);
  for(const [x,a,c] of [[76,22-56*motion,honey],[84,-20+52*motion,'#ffd968']]){
    at(x,105,a,1,()=>{line('M0 0L-9 22L9 34',cocoa,6);line('M0 0L-9 22L9 34',c,2.8);line('M5 34L18 31M9 34L15 40',cocoa,3.1)});
  }
  const w=5*motion,body=`M150 79C135 58 113 33 95 23Q86 19 89 32L94 56Q54 53 16 ${61-w}L25 ${73-w*.5}L12 79L25 ${85+w*.5}L16 ${97+w}Q54 105 94 102L89 126Q86 139 95 135C113 125 135 100 150 79Z`;
  shape(body,enamel(102,52,102),cocoa,3.2);
  layer(body,()=>{
    shape('M10 56Q52 57 74 62L64 78L74 96Q52 101 10 102Z',fade(58,100,'#56ebd9','#159ea3'),null);
    line('M22 69H60M22 89H60','#fff3b8',2.8);
    shape('M123 64Q138 69 152 79Q138 89 123 94Q130 79 123 64Z',brass,cocoa,2.2);
    line('M127 79H148',cocoa,2);
    disk(91,80,31,22,glaze(88,76,34,white,snow,'#ffeec2'),null);
    line('M94 31L114 48M92 41L109 53','#18a9ab',3.2);
    icing('M100 32Q117 44 134 62M42 62H76',3.2);spot(114,49,4.5,2,36);
  });
  shape('M92 106Q112 102 121 114Q108 128 91 128Q97 117 92 106Z',fade(104,130,'#ffe899','#ff943b'),cocoa,2.2);
  gleam(144,54-8*motion,.65+.2*motion,'#fff7a8',cocoa);
  portrait(90,79,.78,3,'peak');dress([90,56,.64,3],[90,101,.64,3]);
}
