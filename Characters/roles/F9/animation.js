function cap_F9(){
  const tug=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const reveal=Math.sin(Math.PI*clamp((travel-.16)/.72));
  const glow=Math.sin(Math.PI*clamp((travel-.34)/.52));
  const open=7*motion+19*reveal-2*tug;
  const stage='M34 40Q80 32 126 40Q140 88 124 134Q80 144 36 134Q20 88 34 40Z';
  shape(stage,glaze(80,72,58+20*glow,white,'#fffbe2','#ffe7a8','#f5b77b'),plum,2.7);
  layer(stage,()=>{
    shape(`M${64-14*glow} 36L${96+14*glow} 36L${122+10*glow} 136H${38-10*glow}Z`,'#fffde898',null);
    for(const [x,y,k] of [[56,49,.45],[105,52,.42],[80,124,.5]])gleam(x,y,k+.35*glow,white);
    if(glow>.15)star(80,46,.52*glow,'#fff7a8',plum);
  });
  mirror(()=>{
    disk(60,139,13,8,fade(131,147,mid,deep,bottom),plum,2.5);dot(54,137,3,brass,plum,1.5);
    const drape=`M16 32Q46 26 68 34C56 52 ${44-open} 72 ${38-open*.6} 90C${48-open*.5} 108 ${54-open*.5} 126 ${45-open*.4} 138Q30 145 16 134Q10 84 16 32Z`;
    shape(drape,enamel(28,58,92),plum,3.1);
    layer(drape,()=>{
      line(`M27 34Q24 84 26 136M42 36Q34 72 ${34-open*.4} 136`,'#61123555',5);
      icing(`M21 44Q19 70 21 98M${40-open*.4} 102Q${44-open*.4} 116 ${40-open*.3} 128`,2.7);
    });
    line(`M15 88Q${26-open*.3} 94 ${40-open*.6} 90`,plum,7.5);line(`M15 88Q${26-open*.3} 94 ${40-open*.6} 90`,brass,3.6);
    at(39-open*.6,92+4*tug,-16*motion-22*reveal+swing*.5,1,()=>{
      shape('M-4 0Q0 -4 4 0L7 15Q0 19 -7 15Z',brass,plum,2);dot(0,0,4.2,honey,plum,1.8);
    });
  });
  const pelmet='M14 34Q22 16 46 23Q64 13 80 25Q96 13 114 23Q138 16 146 34Q126 46 110 35Q95 47 80 37Q65 47 50 35Q34 46 14 34Z';
  shape(pelmet,fade(16,45,pale,mid,deep,bottom),plum,3);
  line('M21 35Q36 42 50 32Q65 43 80 34Q95 43 110 32Q124 42 139 35','#ffe688',3);
  shape('M80 22L87 30L80 38L73 30Z',brass,plum,2);gleam(80,29,.42+.3*glow,white);
  if(awake||glow>.1){
    gleam(24,20-4*motion-6*glow,.55+.3*glow,honey,plum);
    gleam(136,20-4*motion-6*glow,.55+.3*glow,honey,plum);
  }
  at(80,76-3*reveal+thump*2,swing*.2,1+.04*glow,()=>{
    p.translate(-80,-76);
    portrait(80,76,.78,0,'pearl');dress([80,54,.65,0],[80,98,.64,0]);
  });
}
