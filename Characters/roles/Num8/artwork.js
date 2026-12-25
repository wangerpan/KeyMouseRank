function cap_Num8(){
  mirror(()=>{
    line(`M56 26Q48 16 ${44-4*motion} ${14-2*motion}`,navy,3.2);
    dot(44-4*motion,14-2*motion,4.6,brass,navy,2);
    box(24,108,16,34,7,fade(108,142,'#5e648c','#2c3052'),ink,2.6);
    line(`M26 ${116+3*motion}H38M26 ${125+3*motion}H38M26 ${134-3*motion}H38`,'#b5c0ff',2.2);
  });
  const body='M80 20C114 20 124 44 122 62C120 74 110 80 104 82C118 88 130 100 128 120C126 142 106 150 80 150C54 150 34 142 32 120C30 100 42 88 56 82C50 80 40 74 38 62C36 44 46 20 80 20Z';
  shape(body,enamel(64,46,112),navy,3.2);
  layer(body,()=>{
    box(46,77,68,11,4,brass,navy,2.2);
    icing('M48 44Q56 28 76 26M42 108Q48 94 64 92',3.2);
    spot(108,42,4,2,25);
  });
  disk(80,58,31,22,glaze(72,50,34,white,'#eefcff','#b2ebff'),navy,2.5);
  disk(80,118,34,21,glaze(72,110,38,'#d4ffff','#56c7f5','#275299'),navy,2.5);
  at(80,118,36*motion,1,()=>{
    star(0,0,1.05,brass,navy);dot(0,0,3.2,white,null);
  });
  icing('M54 112Q62 102 78 101',2.6);
  portrait(80,60,.73,0,'cat');dress([80,38,.62,0],[80,82,.62,0]);
}
