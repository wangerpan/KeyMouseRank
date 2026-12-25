function cap_NumSub(){
  const y=80-5*motion;
  line(`M22 ${y+38}Q52 ${y+44} 76 ${y+37}M94 ${y+42}Q120 ${y+46} ${138+6*motion} ${y+38}`,'#9de8ff',3.2);
  mirror(()=>{
    shape(`M36 ${y+18}L62 ${y+21}L59 ${y+32+5*motion}Q47 ${y+34+5*motion} 38 ${y+28+3*motion}Z`,'#ff7b6b',navy,2.3);
    line(`M64 ${y+23}L61 ${y+33}M54 ${y+34}H69`,navy,3.2);
  });
  const body=`M10 ${y-2}C10 ${y-20} 26 ${y-24} 58 ${y-25}Q80 ${y-30} 102 ${y-25}C134 ${y-24} 150 ${y-20} 150 ${y-2}C150 ${y+17} 133 ${y+23} 102 ${y+24}Q80 ${y+26} 58 ${y+24}C27 ${y+23} 10 ${y+17} 10 ${y-2}Z`;
  shape(body,enamel(60,y-18,96),navy,3.2);
  layer(body,()=>{
    shape(`M8 ${y+9}Q80 ${y+20} 152 ${y+9}V${y+30}H8Z`,'#1e417a40',null);
    mirror(()=>{shape(`M25 ${y-25}H37L33 ${y+25}H21Z`,'#ff7b6b',null);shape(`M39 ${y-25}H44L41 ${y+25}H36Z`,honey,null);});
    icing(`M26 ${y-18}Q80 ${y-24} 134 ${y-18}`,3.4);
  });
  mirror(()=>{
    shape(`M11 ${y-4}Q7 ${y-19} 19 ${y-22}Q27 ${y-16} 26 ${y-2}Z`,fade(y-22,y,'#ffba7a','#ff6d63'),navy,2.5);
    dot(16,y+2,3.4,brass,navy,1.6);
  });
  shape(`M45 ${y+2}C45 ${y-23} 115 ${y-23} 115 ${y+2}C115 ${y+23} 45 ${y+23} 45 ${y+2}Z`,glaze(74,y-8,46,white,'#f7ffff','#d7f8ff','#9ae4ff'),navy,2.6);
  icing(`M55 ${y-11}Q70 ${y-18} 92 ${y-15}`,2.8);spot(102,y-10,4,2,20);
  if(awake)gleam(138,y-22,.58,honey,navy);
  portrait(80,y+1,.75,-3*motion,'bee');dress([80,y-21,.64,-3*motion],[80,y+23,.63,-3*motion]);
}
