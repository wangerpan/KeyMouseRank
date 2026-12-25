function cap_NumAdd(){
  const spin=10*motion;
  box(73,16,14,12,4,brass,cocoa,2.2);
  shape(`M80 18L${24+spin} ${11-2*motion}Q${17+spin} 16 ${25+spin} 21L80 19L${136-spin} ${11+2*motion}Q${143-spin} 16 ${135-spin} 21Z`,glaze(80,15,65,white,'#d6f8ff','#67cff6'),navy,2.4);
  if(awake)disk(80,15,54,4.5,'#ffffff88',null);
  dot(80,17,5.2,brass,cocoa,2);
  line('M52 146H108M66 135V146M94 135V146',navy,4.6);
  line('M52 146H108',brass,2);
  mirror(()=>{box(7,68-3*motion,8,24+6*motion,4,fade(68,94,'#fff5a8','#ffa820','#d47418'),cocoa,2.1);line(`M11 ${63-5*motion}V${97+5*motion}`,'#aef4ff',2.4);});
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
}
