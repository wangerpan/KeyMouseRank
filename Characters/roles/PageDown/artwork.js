function cap_PageDown(){
  const s=4*motion,dy=4*motion;
  shape(`M58 44Q32 24 ${16-s*.5} 38Q12 64 26 90Q46 80 62 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
  line('M25 50Q38 45 51 54M26 64Q39 60 52 68M30 78Q42 74 54 81','#92a8df',2);
  shape(`M102 44Q128 24 ${144+s*.5} 38Q148 64 134 90Q114 80 98 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
  line('M135 50Q122 45 109 54M134 64Q121 60 108 68M130 78Q118 74 106 81','#92a8df',2);
  const tail=`M61 ${62+dy}Q52 ${34-dy} 63 ${16-dy}L74 ${30-dy*.5}L80 ${13-dy}L86 ${30-dy*.5}L97 ${16-dy}Q108 ${34-dy} 99 ${62+dy}Z`;
  shape(tail,fade(13,64,'#fff8b8','#ffb847','#ff6c52'),cocoa,2.7);
  shape(`M69 ${58+dy}Q67 ${36-dy*.5} 80 ${24-dy}Q93 ${36-dy*.5} 91 ${58+dy}Z`,'#fffce0cc',null);
  const body=`M54 ${52+dy}Q80 ${45+dy} 106 ${52+dy}C119 ${72+dy} 116 ${114+dy} 80 ${146+dy}C44 ${114+dy} 41 ${72+dy} 54 ${52+dy}Z`;
  shape(body,enamel(68,66+dy,86),navy,3.2);
  layer(body,()=>{
    shape(`M46 ${108+dy}Q80 ${126+dy} 114 ${108+dy}L80 ${149+dy}Z`,fade(108+dy,148+dy,'#fff5a8','#ffab3d','#ff614f'),null);
    disk(80,86+dy,26,22,glaze(78,81+dy,28,white,snow,'#e6ecff'),null);
    line(`M56 ${60+dy}Q51 ${92+dy} 74 ${132+dy}M104 ${60+dy}Q109 ${92+dy} 86 ${132+dy}`,'#ffd66e99',2.2);
    icing(`M54 ${72+dy}Q56 ${59+dy} 69 ${55+dy}`,3.1);spot(98,64+dy,4.2,2,32);
  });
  line(`M36 ${104+dy}V${124+dy}M124 ${104+dy}V${124+dy}`,'#ffd875',2.5);
  star(32,126-4*motion,.7+.18*motion,honey,cocoa);
  gleam(128,122-5*motion,.65+.2*motion,white,navy);
  portrait(80,86+dy,.76,-2,'fish');dress([80,64+dy,.64,-2],[80,108+dy,.63,-2]);
}
