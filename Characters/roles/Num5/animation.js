function cap_Num5(){
  const wind=action?Math.sin(Math.PI*clamp(travel/.24)):0;
  const dive=action?Math.sin(Math.PI*smooth(clamp((travel-.2)/.76))):0;
  const unwind=travel?smooth(clamp((travel-.2)/.68)):0;
  const hullTilt=5*wind-9*dive;
  const hullY=-4*wind+7*dive+thump*3.5;
  const hullX=-4*dive;
  at(86+hullX,92+hullY,hullTilt,1,()=>{
    p.translate(-86,-92);
    at(34,52,-18+44*motion-140*wind+360*unwind+swing*.8,1,()=>{
      line('M-16 0H10',cocoa,5);line('M-16 0H10',brass,2.4);
      disk(-14,-8,7,5.5,brass,cocoa,2.2);disk(-14,8,7,5.5,brass,cocoa,2.2);
    });
    at(25,124,52*motion+540*unwind+swing*2.6,1,()=>{
      disk(0,-9,4.5,8,brass,cocoa,2);disk(0,9,4.5,8,brass,cocoa,2);dot(0,0,4,cocoa,null);
    });
    box(54,10-3*dive,12,12,4,brass,cocoa,2.2);
    const body='M44 24Q44 16 54 16H124Q134 16 134 28Q134 40 124 40H70V58Q84 54 98 56C140 62 144 128 104 145C72 152 38 144 28 128Q24 118 36 114Q46 112 54 120Q62 126 66 120Q52 110 52 94Q52 84 44 78Z';
    shape(body,enamel(82,66,94),cocoa,3.2);
    layer(body,()=>{
      shape('M26 124Q88 136 144 110L138 154H24Z','#b5332455',null);
      line('M44 28H134','#fff6b8',3);
      icing('M54 22H116M116 74Q132 90 126 114',3);
    });
    dot(90,92,31,glaze(80,82,36,white,'#e4fcff','#80dff7'),navy,2.8);
    dot(90,92,26,glaze(84,84,28,white,'#f4ffff','#cdf7ff'),'#3a8db5',1.8);
    for(const a of [0,60,120,180,240,300])at(90,92,a,1,()=>dot(28.5,0,2.2,brass,cocoa,1.2));
    portrait(90,92,.76,3,'fish');dress([90,70,.64,3],[90,114,.62,2]);
  });
  if(action)for(let i=0;i<4;i++){
    const f=clamp((travel-.22-i*.1)*2.1);
    if(f>0&&f<1)bubble(18-24*f+6*Math.sin(6*f+i),118-88*f,(5.2-i*.6)*Math.sin(Math.PI*f));
  }
  bubble(22,86-16*motion,4.4);bubble(14,70-18*motion,2.8);
  if(awake)bubble(34,78-14*motion,3);
}
