function cap_NumMul(){
  const tuck=Math.sin(Math.PI*clamp(travel/.2));
  const bloom=smooth((travel-.16)/.28)*(1-smooth((travel-.74)/.26));
  const swirl=120*Math.sin(Math.PI*clamp((travel-.14)/.72))-swing*.4;
  const rad=-8*tuck+15*bloom+thump*5+lift*4;
  const turn=14*motion+swirl;
  if(bloom>.08)dot(80,80,42+28*bloom,null,'#a8f8ff',2.4*bloom);
  for(const a of [-90,-30,30,90,150,210]){
    at(80,80,a+turn,1,()=>{
      bubble(63+3*motion+rad,0,3+1.2*motion);
      at(rad,0,0,1,()=>{
        shape('M16 -12Q38 -13 54 -15Q63 -9 58 0Q63 9 54 15Q38 13 16 12Z',gradient(16,-14,60,14,pale,mid,deep,bottom),plum,2.7);
        box(38,-11,7,22,3,fade(-11,11,'#fff5a8','#ffa820','#d47418'),plum,1.8);
        icing('M24 -7H35',2.3);
        at(56,0,swirl*1.5,.92+.18*bloom,()=>star(0,0,1,fade(-10,10,'#e8ffff','#6bf2ff','#46a8f5'),plum));
      });
    });
    if(action>.12){
      const f=clamp((travel-.24)*1.9);
      if(f>0&&f<1)at(80,80,a+30+turn*.6,1,()=>gleam(48+28*f,0,.45*Math.sin(Math.PI*f),honey,plum));
    }
  }
  dot(80,80,39,brass,plum,2.8);
  for(const a of [0,60,120,180,240,300])at(80,80,a+turn,1,()=>dot(36.5,0,2.1,snow,plum,1.1));
  const bellScale=1-.06*tuck+.07*bloom;
  at(80,80,swing*.35,bellScale,()=>{
    p.translate(-80,-80);
    const bell='M46 80C46 57 61 46 80 46C99 46 114 57 114 80C114 103 99 114 80 114C61 114 46 103 46 80Z';
    shape(bell,enamel(68,64,48),plum,2.8);
    layer(bell,()=>{
      disk(80,82,29,26,glaze(72,72,34,white,'#fff7ff','#f5dbff',pale),null);
      icing('M54 68Q62 53 82 52',3.4);
      spot(96,56,4.5,2.2,30);
    });
    if(awake)gleam(24,36-5*motion,.55,honey,plum);
    portrait(80,80,.74,0,'pearl');dress([80,58,.64,0],[80,102,.63,0]);
  });
}
