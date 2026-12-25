function cap_NumSub(){
  const pull=Math.sin(Math.PI*clamp(travel/.2));
  const swoop=Math.sin(Math.PI*clamp((travel-.16)/.66));
  const dx=-9*pull+20*Math.sin(Math.PI*2*clamp((travel-.16)/.7))*action;
  const dy=-7*pull+13*swoop-10*smooth((travel-.46)/.26)*(1-smooth((travel-.74)/.26))+thump*4-4*lift;
  const bank=-8*pull+13*Math.sin(Math.PI*2*clamp((travel-.16)/.68))+swing*.55;
  const y=80-5*motion+dy;
  const wx=-18*swoop;
  line(`M${22+wx*.5} ${y+38}Q${52+wx*.3} ${y+44} ${76+wx*.2} ${y+37}M${94+wx*.5} ${y+42}Q${120+wx*.3} ${y+46} ${138+6*motion+wx*.2} ${y+38}`,'#9de8ff',3.2);
  if(action>.08){
    line(`M${4+dx} ${y-6}Q${-10+dx} ${y-4} ${-20+dx} ${y-9}`,'#d8f8ff',2.6);
    line(`M${156+dx} ${y-6}Q${168+dx} ${y-2} ${176+dx} ${y-7}`,'#d8f8ff',2.6);
  }
  at(80+dx,y,bank,1,()=>{
    p.translate(-80,-y);
    mirror(()=>{
      at(49,y+22,-bank*.35+swing*.2,1,()=>{
        p.translate(-49,-(y+22));
        shape(`M36 ${y+18}L62 ${y+21}L59 ${y+32+5*motion}Q47 ${y+34+5*motion} 38 ${y+28+3*motion}Z`,'#ff7b6b',navy,2.3);
        line(`M64 ${y+23}L61 ${y+33}M54 ${y+34}H69`,navy,3.2);
      });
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
    if(awake||action>.2)gleam(138,y-22,.58+.25*action,honey,navy);
    portrait(80,y+1,.75,-3*motion,'bee');dress([80,y-21,.64,-3*motion],[80,y+23,.63,-3*motion]);
  });
}
