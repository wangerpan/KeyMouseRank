function cap_F1(){
  const dip=smooth(clamp(travel/.22)),pull=Math.sin(Math.PI*clamp((travel-.18)/.56));
  const flare=Math.sin(Math.PI*clamp((travel-.34)/.52)),settle=1-smooth(clamp((travel-.74)/.26));
  const sway=(-5*dip*settle+12*pull)+swing*.35;
  const cordDrop=10*pull-3*dip*settle+thump*3;
  const oy=137-6*motion+cordDrop-lift*3;
  gleam(24,34-9*motion-6*flare,.62+.25*motion+.42*flare,'#fff7a8',navy);
  gleam(138,42-11*motion-8*flare,.68+.26*motion+.45*flare,white,navy);
  if(awake||flare>.12)star(135,95-12*motion-18*flare,.72+.35*flare,brass,navy);
  at(123+8*flare,82-10*motion-22*flare,-18-26*motion-34*pull,1+.22*flare,()=>{
    shape('M-6 -4Q8 -12 14 0Q9 12 -6 6Z',fade(-10,10,'#fff9cc','#ffcb57'),navy,2.3);spot(3,-2,3,1.5,-20);
  });
  at(80,106,sway,1,()=>{
    p.translate(-80,-106);
    const hook='M25 56C23 26 56 15 84 17C119 19 132 45 126 71C122 89 106 96 93 102L91 114Q80 119 69 114L68 97C56 91 51 82 52 67C53 54 47 50 41 58Q35 67 27 63Q24 61 25 56Z';
    shape(hook,enamel(68,42,104),navy,3.2);
    layer(hook,()=>{
      shape('M46 92Q84 110 128 84L124 122H48Z','#7a2e1640',null);
      shape('M22 22Q84 12 130 34L126 14H22Z','#34306e52',null);
      disk(84,66,31,25,glaze(80,58,36+6*motion+14*flare,white,snow,'#fff6c7','#ffd66b'),navy,2.2);
      line('M60 48Q55 66 62 84M108 48Q113 66 106 84','#e89d387a',2.2);
      icing('M33 44Q44 25 76 23M114 40Q121 52 119 66',3.4);spot(34,54,4,2.2,-30);
    });
    line(`M32 62v${6+4*pull}`,navy,2);dot(32,71+2*motion+4*pull,4.2,brass,navy,1.8);
    box(65,106,30,10,4,brass,navy,2.3);dot(80,111,3+1.2*flare,'#fff9d6',navy,1.5);
    portrait(84,65,.76,3,'bee');dress([84,43,.64,3],[84,87,.64,3]);
  });
  if(action>.05){
    dot(80,oy,16+14*flare,'#fff7a838',null);
    for(const a of [-52,0,52])at(80,oy,a,1,()=>line(`M0 ${16+4*flare}V${21+6*flare}`,'#fff7a8',2.4));
  }
  at(80,114,-sway*.5+swing*.5,1,()=>{
    p.translate(-80,-114);
    if(cordDrop>1)line(`M80 116V${oy-12}`,navy,2.2);
    dot(80,oy,13.5+2.5*flare,glaze(76,oy-4,16+8*flare,white,'#fff9c4',mid,deep),navy,2.8);
    gleam(80,oy,.58+.22*motion+.36*flare,white);spot(75,oy-5,3.6,2,-35);
  });
}
