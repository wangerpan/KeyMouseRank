function cap_Num8(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.22)):0;
  const moonHop=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const spin=travel?smooth(clamp((travel-.18)/.72)):0;
  const roverY=-16*moonHop+5*prep+thump*3;
  const roverTilt=action?6*Math.sin(Math.PI*2*moonHop):0;
  at(80,118+roverY,roverTilt,1,()=>{
    p.scale(1+.04*prep,1-.06*prep-thump*.04);
    p.translate(-80,-118);
    mirror(()=>{
      const antWag=action?10*Math.sin(Math.PI*3*moonHop):0;
      line(`M56 26Q48 16 ${44-4*motion+antWag*.25+swing*.35} ${14-2*motion-4*moonHop}`,navy,3.2);
      dot(44-4*motion+antWag*.25+swing*.35,14-2*motion-4*moonHop,4.6,brass,navy,2);
      box(24,108+6*moonHop+lift*4,16,34,7,fade(108,142,'#5e648c','#2c3052'),ink,2.6);
      line(`M26 ${116+3*motion+6*moonHop+lift*4}H38M26 ${125+3*motion+6*moonHop+lift*4}H38M26 ${134-3*motion+6*moonHop+lift*4}H38`,'#b5c0ff',2.2);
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
    at(80,118,36*motion+360*spin,1+.32*moonHop-.15*prep,()=>{
      star(0,0,1.05,brass,navy);dot(0,0,3.2,white,null);
    });
    icing('M54 112Q62 102 78 101',2.6);
    portrait(80,60,.73,0,'cat');dress([80,38,.62,0],[80,82,.62,0]);
  });
  if(action)for(const [sx,sy] of [[18,30],[142,30],[16,136],[144,136]]){
    gleam(sx,sy-12*moonHop,.52*moonHop,'#fff8a8',navy);
  }
}
