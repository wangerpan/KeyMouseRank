function cap_Digit1(){
  const crouch=Math.sin(Math.PI*clamp(travel/.24));
  const launch=Math.sin(Math.PI*clamp((travel-.22)/.56));
  const dy=7*crouch-26*launch-5*lift+thump*2.5;
  const sx=1+.05*crouch-.03*launch,sy=1-.06*crouch+.05*launch;
  const vib=1.4*Math.sin(travel*44)*launch;
  if(action){
    for(const sign of [-1,1]){
      for(let i=0;i<2;i++){
        const f=clamp((travel-.24-i*.09)*1.55);
        if(f>0&&f<1){
          const px=80+sign*(18+36*f),py=132+14*f-12*Math.sin(Math.PI*f);
          dot(px,py,(6.5-i*1.5)*Math.sin(Math.PI*f),snow,cocoa,1.6);
        }
      }
    }
    for(let i=0;i<3;i++){
      const sf=clamp((travel-.22-i*.1)*1.7);
      if(sf>0&&sf<1)gleam(24+i*56,22+96*sf,.5*Math.sin(Math.PI*sf),honey,cocoa);
    }
  }
  at(80+vib,120+dy,swing*.4,1,()=>{
    p.scale(sx,sy);p.translate(-80,-120);
    const wy=92-19*motion+14*launch-8*crouch;
    line(`M56 84Q40 85 35 ${wy}M104 84Q120 85 125 ${wy}`,cocoa,10.5);
    line(`M56 84Q40 85 35 ${wy}M104 84Q120 85 125 ${wy}`,mid,5.5);
    shape('M54 94L34 114Q32 120 42 120H118Q128 120 126 114L106 94Z',fade(94,120,'#ffe382','#ff8a3d','#c8354d'),cocoa,3);
    box(65,113,30,8,3.5,'#4e3356',ink,2.4);
    const body='M80 12C94 20 105 36 105 52V112Q80 117 55 112V51L41 59Q31 62 32 51Q33 42 46 34L66 22Q73 15 80 12Z';
    shape(body,enamel(68,46,96),cocoa,3.2);
    layer(body,()=>{
      shape('M53 32Q80 41 108 31L98 10H64Z',fade(12,38,white,'#ffe0aa','#ff9a68'),null);
      disk(80,67,22,22,glaze(74,59,26,white,snow,'#ffe8cc'),'#d96c52',2);
      box(53,95,54,9,4,'#ffe78a90',null);
      icing('M88 22Q97 34 97 52M40 46L54 37',3.1);spot(67,55,4.2,2,-35,white);
    });
    at(80,136+2*motion+8*launch,12*motion+24*Math.sin(travel*28)*launch,1+.12*motion+.42*launch+.15*lift-.2*crouch,()=>{
      shape('M0 -13L3.5 -6.5L10.5 -8.5L7.5 -2L14 2L6.5 5.5L9 12L1.5 8.5L-4 13L-5.5 6L-13 3.5L-7.5 -2L-10 -9L-3 -6.5Z',fade(-12,13,'#fff99c','#ff9a36','#e63b4b'),cocoa,2.3);
      dot(0,0,7.2,glaze(-2,-2,8,white,'#fff8a6','#ffad38'),null);
    });
    portrait(80,66,.74,0,'peak');dress([80,43,.64,0],[80,89,.62,0]);
  });
  gleam(29,28-6*motion,.58+.28*motion,honey,cocoa);gleam(131,44-8*motion,.48+.26*motion,white,cocoa);
}
