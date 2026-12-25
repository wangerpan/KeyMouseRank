function cap_F8(){
  const prep=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const tap1=Math.sin(Math.PI*clamp((travel-.18)/.22));
  const tap2=Math.sin(Math.PI*clamp((travel-.4)/.22));
  const strike=tap1+tap2;
  const ring=Math.sin(Math.PI*clamp((travel-.24)/.46));
  const pause=Math.sin(Math.PI*clamp((travel-.6)/.32));
  const squash=1-.06*strike+.03*prep-thump*.04;
  for(const s of [-1,1])at(80+40*s,82,s*(12-22*motion+24*prep-34*strike)+swing*.4,1,()=>{
    line(`M0 0L${14*s} -30`,cocoa,5.4);line(`M0 0L${14*s} -30`,'#f0b56c',2.4);
    dot(14*s,-30,8+1.2*strike,glaze(12*s,-33,9,white,'#fff3a3',honey,'#e88024'),cocoa,2.4);spot(12*s,-33,2.5,1.4);
  });
  mirror(()=>at(51,139,10-16*motion-14*strike+swing*.4,1,()=>{
    shape('M-19 2C-22 -8 -8 -10 13 -8V9Q-8 12 -18 8Z',fade(-9,11,'#6b335c','#351a38'),ink,2.6);icing('M-13 0L-5 -2',2.2);
  }));
  pivot(80,136,swing*.2,2-squash,squash);
  const hull='M36 40C36 22 66 22 66 40V48Q80 45 94 48V40C94 22 124 22 124 40V128Q124 139 109 139Q94 139 94 128V101Q80 96 66 101V128Q66 139 51 139Q36 139 36 128Z';
  shape(hull,enamel(56,42,102),plum,3.2);
  layer(hull,()=>{
    shape('M32 94Q80 105 128 94V144H32Z','#59123a42',null);
    box(34,26,34,11,4,brass,plum,2.1);box(92,26,34,11,4,brass,plum,2.1);
    icing('M44 45V124M102 45V124',3);line('M58 108V128M116 108V128','#ffffff55',2.3);
  });
  mirror(()=>{
    box(32,103,36,9,4,brass,cocoa,2.2);box(35,116,32,8,4,fade(116,124,'#fff4b8','#ffaa44'),cocoa,2.1);
    dot(40,107.5,1.8,plum,null);dot(60,107.5,1.8,plum,null);
  });
  disk(80,72,30,22,glaze(72,64,34,white,snow,'#ffe8f0',pale),plum,2.4);
  const sway=3-6*motion+6*(tap1-tap2);
  portrait(80,72,.76,sway,'lucky');dress([80,50,.65,sway],[80,94,.64,sway]);
  p.restore();
  if(ring>.1)mirror(()=>gleam(51,18-10*ring,.62*ring,white,cocoa));
  if(awake||pause>.1){
    gleam(80,22-5*motion-8*pause,.75+.25*motion+.38*pause,honey,cocoa);
    dot(80,118-4*motion,3,'#fff3a3',cocoa,1.5);
  }
}
