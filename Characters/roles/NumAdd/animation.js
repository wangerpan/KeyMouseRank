function cap_NumAdd(){
  const squat=Math.sin(Math.PI*clamp(travel/.18));
  const climb=smooth((travel-.15)/.32)*(1-smooth((travel-.74)/.24));
  const settle=Math.sin(Math.PI*clamp((travel-.82)/.18))*3;
  const dy=6*squat-24*climb+settle+thump*3;
  const bank=7*Math.sin(Math.PI*2*clamp((travel-.18)/.6))*action+swing*.45;
  const rotorSpin=travel>0&&travel<1?Math.cos(travel*Math.PI*14):1;
  const spin=10*motion;
  at(80,80+dy,bank,1,()=>{
    p.translate(-80,-80);
    const sx=1+.06*squat-.04*climb,sy=1-.06*squat+.03*climb;
    at(80,146,0,1,()=>{
      p.scale(sx,sy);
      p.translate(-80,-146);
      line('M52 146H108M66 135V146M94 135V146',navy,4.6);
      line('M52 146H108',brass,2);
    });
    box(73,16,14,12,4,brass,cocoa,2.2);
    at(80,17,0,1,()=>{
      p.scale(rotorSpin,1);
      p.translate(-80,-17);
      shape(`M80 18L${24+spin} ${11-2*motion}Q${17+spin} 16 ${25+spin} 21L80 19L${136-spin} ${11+2*motion}Q${143-spin} 16 ${135-spin} 21Z`,glaze(80,15,65,white,'#d6f8ff','#67cff6'),navy,2.4);
    });
    if(awake||action>.05)disk(80,15,54+.4*action*10,4.5+2*action,'#ffffff88',null);
    dot(80,17,5.2,brass,cocoa,2);
    mirror(()=>{
      at(11,80,8*climb,1,()=>{
        p.translate(-11,-80);
        box(7,68-3*motion,8,24+6*motion,4,fade(68,94,'#fff5a8','#ffa820','#d47418'),cocoa,2.1);
        line(`M11 ${63-5*motion}V${97+5*motion}`,'#aef4ff',2.4);
      });
      if(action>.12){
        for(let i=0;i<3;i++){
          const f=clamp((travel-.18-i*.12)*2.1);
          if(f>0&&f<1)dot(11-4*f,102+24*f,(4.2-i*.7)*Math.sin(Math.PI*f),'#aef4ff',navy,1.2);
        }
      }
    });
    const body='M62 26Q80 21 98 26Q106 29 105 51Q105 58 112 58Q134 57 142 62Q149 79 142 96Q134 101 112 100Q105 100 105 107Q106 129 98 135Q80 140 62 135Q54 129 55 107Q55 100 48 100Q26 101 18 96Q11 79 18 62Q26 57 48 58Q55 58 55 51Q54 29 62 26Z';
    shape(body,enamel(62,48,96),cocoa,3.2);
    layer(body,()=>{
      shape('M10 92Q80 109 150 92V144H10Z','#8c22303a',null);
      box(12,73,136,12,4,snow,null);
      box(63,111,34,11,5,brass,cocoa,1.8);
      icing('M64 31Q80 26 95 31M22 65Q33 62 47 64M114 64Q129 62 138 66',3);
    });
    shape('M46 77C46 54 114 54 114 77C114 103 46 103 46 77Z',glaze(72,66,44,white,'#f4ffff','#cdeeff','#86c9f0'),navy,2.7);
    icing('M55 64Q68 55 88 58',3);spot(98,63,4,2,25);
    mirror(()=>{dot(31,79,4.2,honey,cocoa,1.7);spot(30,77.5,1.6,1);});
    portrait(80,77,.76,0,'peak');dress([80,55,.64,0],[80,99,.63,0]);
    if(lift>.05)line('M66 146V150M94 146V150',navy,3.2);
  });
  if(climb>.35){
    const g=climb*.72;
    gleam(18,14+dy,g,honey,navy);gleam(142,14+dy,g,honey,navy);
    line(`M56 ${154+dy}Q80 ${159+dy} 104 ${154+dy}`,'#aef4ff',2.4);
  }
}
