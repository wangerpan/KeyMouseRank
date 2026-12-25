function cap_Digit2(){
  const foot='M60 84Q92 76 112 90Q88 114 62 124H136C147 124 148 144 134 145H28C15 145 15 127 29 119Q56 105 60 84Z';
  shape(foot,enamel(64,108,88),mint,3.2);
  layer(foot,()=>{
    shape('M20 135Q80 128 144 135L142 148H20Z','#fff4c6aa',null);
    icing('M32 127Q54 114 72 100M76 130H131',2.9);
  });
  at(97,55,-6*motion,1,()=>{
    dot(0,0,34,glaze(-10,-12,42,'#fff3c4','#ffb35e','#e56642','#8f2e40'),cocoa,3.1);
    line('M23 15C11 30 -18 28 -24 5C-29 -16 -6 -29 13 -20C28 -13 27 10 12 15C-4 19 -15 7 -10 -7C-5 -17 11 -14 11 -2C11 5 2 8 -2 3',cocoa,3.1);
    icing('M-19 -6C-16 -20 2 -24 14 -16M17 11Q8 21 -6 20',2.7);dot(1,-2,4.2,'#ffe99e',null);
  });
  for(const [bx,ex,ey] of [[44,30-4*motion,22-4*motion],[62,68+4*motion,20-4*motion]]){
    line(`M${bx} 46Q${(bx+ex)/2} 31 ${ex} ${ey}`,mint,4.1);dot(ex,ey,5.5,pale,mint,2.3);spot(ex-1.4,ey-1.6,2,1.2,0,white);
  }
  const head='M30 66C30 44 46 37 60 40C77 44 84 58 80 74C76 90 54 94 39 86Q29 80 30 66Z';
  shape(head,enamel(48,54,48),mint,3.1);
  layer(head,()=>{
    disk(56,68,21,17,glaze(52,62,23,white,snow,'#d9fff000'),null);
    icing('M38 55Q45 45 58 45',3);spot(65,48,3.6,1.8,18);
  });
  gleam(136,112-8*motion,.52+.24*motion,honey,mint);
  portrait(56,65,.75,-5,'lucky');dress([55,42,.63,-5],[58,87,.62,-4]);
}
