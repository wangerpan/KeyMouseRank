function cap_Num3(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const hoverUp=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.8))):0;
  const spin=travel?smooth(clamp((travel-.16)/.72)):0;
  const dy=-3*motion-14*hoverUp+2*prep;
  const sx=1+.04*hoverUp+.05*prep+thump*.04;
  const sy=1+.05*hoverUp-.07*prep-thump*.05;
  const jet=1+hoverUp*1.2;
  shape(`M44 ${76+dy}L${44-30*jet-4*motion} ${68+dy-5*hoverUp}Q${36-28*jet} ${78+dy} ${44-28*jet-4*motion} ${88+dy+5*hoverUp}Z`,gradient(44,76,12-20*hoverUp,76,'#fff5a8','#6ff2ff','#6ff2ff22'),null);
  if(action)for(let i=0;i<2;i++){
    const f=clamp((travel-.24-i*.15)*2);
    if(f>0&&f<1)disk(88,150+6*f,36+12*f,5,'#a6fbff88','#2994b8',1.6);
  }
  at(88,146+dy,-6*hoverUp+swing*.4,1,()=>{
    p.scale(sx,sy);
    p.translate(-88,-146);
    const body='M44 36C56 10 136 14 136 54Q136 74 114 80C144 88 144 146 86 148C52 149 34 136 36 124Q40 112 76 112Q94 112 94 100Q94 90 66 88Q40 88 40 78Q40 68 62 66Q70 50 48 48Q38 46 44 36Z';
    shape(body,enamel(88,52,102),mint,3.2);
    layer(body,()=>{
      shape('M34 130Q88 122 144 130V152H34Z',fade(128,150,'#2e5466','#1d2f45'),null);
      line('M56 132V148M78 131V148M100 131V148M122 132V148','#6ef2c4',2.2);
      disk(96,63,28,21,glaze(92,56,30,white,'#effff4','#bdf5dc'),null);
      line('M46 42Q86 24 126 42','#ff9944',4.2);
      icing('M62 24Q96 18 120 34M124 96Q134 110 124 124',3.2);
    });
    box(30,70,22,16,7,fade(70,86,'#ffbe4d','#e8652c'),mint,2.4);
    dot(36,78,4.5,'#fff9b0',mint,1.7);
    at(106,112,50*motion+540*spin,1,()=>{
      dot(0,0,13,glaze(-3,-3,14,'#d9ffff','#4ec4d9','#226380'),mint,2.4);
      line('M-9 0H9M0 -9V9',snow,2.4);dot(0,0,4,brass,mint,1.6);
    });
    portrait(96,63,.75,-4,'peak');dress([96,41,.62,-4],[96,85,.62,-3]);
  });
  bubble(18,128-10*motion,3.8);if(awake||hoverUp>.2)gleam(24-8*hoverUp,52-6*motion,.55+.35*hoverUp,'#fff58c',mint);
}
