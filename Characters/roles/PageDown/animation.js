function cap_PageDown(){
  const prep=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const dive=smooth((travel-.18)/.22)*(1-smooth((travel-.64)/.36));
  const s=4*motion,dy=4*motion-15*prep+18*dive+thump*4-lift*4;
  const tilt=4.5*Math.sin(travel*Math.PI*4)*action+swing*.38;
  const wingAng=20*prep-28*dive+lift*14;
  const flame=15*dive;
  if(action){
    mirror(()=>{
      const f=clamp((travel-.24)*1.8);
      if(f>0&&f<1)line(`M32 ${14+30*f}V${46+30*f}`,'#ffd875',2.6*Math.sin(Math.PI*f));
      const flare=clamp((travel-.46)*2.1);
      if(flare>0&&flare<1){
        star(68-42*flare,154-16*Math.sin(Math.PI*flare),.65*Math.sin(Math.PI*flare),honey,cocoa);
        gleam(62-30*flare,144-10*flare,.55*Math.sin(Math.PI*flare),white,navy);
      }
    });
  }
  at(80,86+dy,tilt,1,()=>{
    p.translate(-80,-86);
    at(58,68,wingAng,1,()=>{
      p.translate(-58,-68);
      shape(`M58 44Q32 24 ${16-s*.5} 38Q12 64 26 90Q46 80 62 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
      line('M25 50Q38 45 51 54M26 64Q39 60 52 68M30 78Q42 74 54 81','#92a8df',2);
    });
    at(102,68,-wingAng,1,()=>{
      p.translate(-102,-68);
      shape(`M102 44Q128 24 ${144+s*.5} 38Q148 64 134 90Q114 80 98 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
      line('M135 50Q122 45 109 54M134 64Q121 60 108 68M130 78Q118 74 106 81','#92a8df',2);
    });
    const tail=`M61 62Q52 ${34-flame} 63 ${16-flame}L74 ${30-flame*.5}L80 ${13-flame}L86 ${30-flame*.5}L97 ${16-flame}Q108 ${34-flame} 99 62Z`;
    shape(tail,fade(13-flame,64,'#fff8b8','#ffb847','#ff6c52'),cocoa,2.7);
    shape(`M69 58Q67 ${36-flame*.5} 80 ${24-flame}Q93 ${36-flame*.5} 91 58Z`,'#fffce0cc',null);
    const body='M54 52Q80 45 106 52C119 72 116 114 80 146C44 114 41 72 54 52Z';
    shape(body,enamel(68,66,86),navy,3.2);
    layer(body,()=>{
      shape('M46 108Q80 126 114 108L80 149Z',fade(108,148,'#fff5a8','#ffab3d','#ff614f'),null);
      disk(80,86,26,22,glaze(78,81,28,white,snow,'#e6ecff'),null);
      line('M56 60Q51 92 74 132M104 60Q109 92 86 132','#ffd66e99',2.2);
      icing('M54 72Q56 59 69 55',3.1);spot(98,64,4.2,2,32);
    });
    line('M36 104V124M124 104V124','#ffd875',2.5);
    star(32,126-4*motion,.7+.18*motion,honey,cocoa);
    gleam(128,122-5*motion,.65+.2*motion,white,navy);
    portrait(80,86,.76,-2,'fish');dress([80,64,.64,-2],[80,108,.63,-2]);
  });
}
