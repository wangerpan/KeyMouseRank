function cap_Digit9(){
  const dip=Math.sin(Math.PI*clamp(travel/.22));
  const floatUp=Math.sin(Math.PI*clamp((travel-.20)/.58));
  const dx=5*Math.sin(travel*10)*action;
  const dy=5*dip-16*floatUp-5*lift+thump*2.5;
  const tilt=-6*floatUp+4*dip+swing*.45;
  if(action){
    for(let i=0;i<3;i++){
      const f=clamp((travel-.22-i*.1)*1.65);
      if(f>0&&f<1)gleam(24+i*56,140-72*f,.45*Math.sin(Math.PI*f),white,navy);
    }
  }
  at(84+dx,78+dy,tilt,1,()=>{
    p.translate(-84,-78);
    const flap=16*dip-14*floatUp-26*Math.sin(travel*22)*action+swing*.3;
    at(48,66,-11*motion+flap,1,()=>{
      p.translate(-48,-66);
      const wing='M50 14C14 26 8 76 34 106Q44 114 48 104C29 82 32 42 52 24Q58 16 50 14Z';
      shape(wing,glaze(24,52,64,white,'#d6f8ff','#7bd1ff','#5c84de'),navy,2.9);
      icing('M43 22C24 36 18 68 33 94',3);line('M22 64L32 61M25 78L35 74',navy,1.8);
    });
    const tw=12*Math.sin(travel*18)*action;
    line(`M46 132Q32 ${130-8*motion+tw} 26 ${140-10*motion-tw*.6}`,cocoa,5.2);
    line(`M46 132Q32 ${130-8*motion+tw} 26 ${140-10*motion-tw*.6}`,honey,2.4);
    const body='M84 18C114 18 132 40 130 72C128 106 112 138 78 146C58 150 40 140 44 128C48 118 64 124 76 122C96 119 104 102 104 90Q94 98 80 98C52 98 38 78 40 54C42 32 60 18 84 18Z';
    shape(body,enamel(68,42,108),cocoa,3.2);
    layer(body,()=>{
      shape('M44 92Q86 106 126 76L120 146H40Z','#c94a2433',null);
      disk(84,62,31,26,glaze(78,54,32,white,snow,'#ffe8a600'),null);
      icing('M52 46Q60 27 82 25M121 76Q116 114 86 135',3.4);spot(96,29,5,2.2,20,white);
    });
    box(38,61,11,10,4,brass,cocoa,2);
    portrait(84,62,.79,5,'fish');dress([84,38,.64,5],[84,85,.63,5]);
  });
  gleam(136,34-8*motion-10*floatUp,.6+.28*motion+.2*action,white,cocoa);gleam(142,84-6*motion-8*floatUp,.45+.24*motion,honey,cocoa);
}
