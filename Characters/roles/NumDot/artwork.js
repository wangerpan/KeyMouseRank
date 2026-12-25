function cap_NumDot(){
  line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,navy,8.5);
  line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,brass,4.2);
  bubble(124,15-3*motion,3.2+motion);bubble(142,29-8*motion,4.2+1.4*motion);
  mirror(()=>{
    at(30,104,16-34*motion,1,()=>{shape('M2 -7Q-14 -12 -18 2Q-12 13 4 7Z',fade(-10,11,'#ffc299','#ff786e'),navy,2.5);icing('M-11 -3L-4 -4',2);});
    box(50,127,23,14,7,brass,navy,2.5);
  });
  const hull='M30 86C30 53 51 36 80 36C109 36 130 53 130 86C130 119 109 136 80 136C51 136 30 119 30 86Z';
  shape(hull,enamel(62,58,82),navy,3.3);
  layer(hull,()=>{
    shape('M24 106Q80 124 136 106V142H24Z','#163b6345',null);
    shape('M34 62Q58 38 96 42Q68 48 48 76Z','#ffffff6e',null);
    icing('M40 66Q52 44 76 42',3.6);
    spot(96,46,5.5,2.5,22);
  });
  dot(80,86,37,brass,navy,2.7);
  for(const a of [0,45,90,135,180,225,270,315])at(80,86,a,1,()=>dot(33.5,0,1.9,snow,navy,1.1));
  dot(80,86,29.5,glaze(71,74,34,white,'#f7ffff','#dcf8ff','#9ee6f7'),navy,2.4);
  icing('M58 75Q65 62 82 61',3);spot(93,66,4,2,28);
  if(awake)bubble(22,68-12*motion,3.8+1.5*motion);
  portrait(80,85,.77,0,'fish');dress([80,62,.65,0],[80,107,.65,0]);
}
