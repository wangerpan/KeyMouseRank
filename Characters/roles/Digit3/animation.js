function cap_Digit3(){
  const gather=Math.sin(Math.PI*clamp(travel/.22));
  const puff=Math.sin(Math.PI*clamp((travel-.20)/.55));
  const k=1-.04*gather+.06*puff;
  const sw=6*motion-6*gather+16*puff*Math.cos(travel*11)+swing*.55;
  if(action){
    for(const [sx,sy,i] of [[32,22,0],[140,26,1],[142,118,2],[52,150,3]]){
      const f=Math.sin(Math.PI*clamp((travel-.24-i*.06)/.52));
      if(f>0)star(sx,sy,.48*f,honey,navy);
    }
  }
  at(80,82-7*puff-3*lift+thump*2.5,0,k,()=>{
    p.translate(-80,-82);
    line(`M35 46Q24 62 ${28-sw} 74M32 128Q24 139 ${30+sw} 145`,'#d96254',2.6);
    star(28-sw,76,.62+.15*puff,honey,cocoa);star(30+sw,145,.58+.15*puff,honey,cocoa);
    const body='M34 44C24 30 42 14 64 20C82 10 112 14 120 30C138 34 140 62 124 74Q112 80 104 83C128 87 142 108 134 128C126 146 100 150 82 144C62 152 34 144 28 128C20 114 32 100 46 106Q62 114 70 104Q76 92 56 86Q44 82 54 74Q64 68 58 58Q50 48 34 44Z';
    shape(body,enamel(76,42,116),navy,3.2);
    layer(body,()=>{
      disk(90,60,30,24,glaze(84,52,32,white,snow,'#d8f0ff00'),null);
      shape('M22 114Q80 132 140 106L138 152H22Z','#5d7ad844',null);
      const wv=4*Math.sin(travel*16)*action;
      line(`M${82+wv} 86L${72-wv} 146M${108+wv} 87L${98-wv} 146M56 ${105+wv*.6}H136M50 ${126-wv*.6}H132`,'#d4536a',5.6);
      line(`M${82+wv} 86L${72-wv} 146M${108+wv} 87L${98-wv} 146M56 ${105+wv*.6}H136M50 ${126-wv*.6}H132`,'#ffe38a',2.6);
      for(const [x,y] of [[79,105+wv*.6],[105,105+wv*.6],[75,126-wv*.6],[101,126-wv*.6]])dot(x,y,3.6,'#ff8c6b',navy,1.6);
      icing('M46 28Q56 20 69 24M84 22Q99 18 110 29M118 98Q128 106 125 119',3.1);
    });
    portrait(90,60,.75,2,'cloud');dress([90,38,.64,2],[90,83,.63,2]);
  });
  gleam(138,44-8*motion-6*puff,.55+.26*motion+.2*action,white,navy);
}
