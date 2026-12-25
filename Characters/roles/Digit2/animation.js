function cap_Digit2(){
  const pull=Math.sin(Math.PI*clamp(travel/.22));
  const glide=Math.sin(Math.PI*clamp((travel-.20)/.58));
  const dx=5*pull-11*glide,dy=-2*glide+thump*2;
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.22-i*.07)*1.65);
      if(f>0&&f<1)bubble(122+i*8+10*f,138-14*Math.sin(Math.PI*f),(3.4-i*.3)*Math.sin(Math.PI*f));
    }
    line(`M${104+dx} 139Q${126+dx*.5} ${135-4*glide} 148 139`,'#b9fff0',2.6*action);
  }
  at(80+dx,110+dy,0,1,()=>{
    p.translate(-80,-110);
    const foot='M60 84Q92 76 112 90Q88 114 62 124H136C147 124 148 144 134 145H28C15 145 15 127 29 119Q56 105 60 84Z';
    shape(foot,enamel(64,108,88),mint,3.2);
    layer(foot,()=>{
      shape('M20 135Q80 128 144 135L142 148H20Z','#fff4c6aa',null);
      icing('M32 127Q54 114 72 100M76 130H131',2.9);
    });
    at(97,55,-6*motion+10*pull-32*glide+swing*.4,1+.05*glide,()=>{
      dot(0,0,34,glaze(-10,-12,42,'#fff3c4','#ffb35e','#e56642','#8f2e40'),cocoa,3.1);
      line('M23 15C11 30 -18 28 -24 5C-29 -16 -6 -29 13 -20C28 -13 27 10 12 15C-4 19 -15 7 -10 -7C-5 -17 11 -14 11 -2C11 5 2 8 -2 3',cocoa,3.1);
      icing('M-19 -6C-16 -20 2 -24 14 -16M17 11Q8 21 -6 20',2.7);dot(1,-2,4.2,'#ffe99e',null);
    });
    const eyeBob=5*Math.sin(travel*18)*action-4*lift;
    for(const [bx,ex,ey] of [[44,30-4*motion+4*pull-3*glide,22-4*motion+5*pull+eyeBob],[62,68+4*motion+4*pull+2*glide,20-4*motion+5*pull-eyeBob]]){
      line(`M${bx} 46Q${(bx+ex)/2} 31 ${ex} ${ey}`,mint,4.1);dot(ex,ey,5.5,pale,mint,2.3);spot(ex-1.4,ey-1.6,2,1.2,0,white);
    }
    const head='M30 66C30 44 46 37 60 40C77 44 84 58 80 74C76 90 54 94 39 86Q29 80 30 66Z';
    shape(head,enamel(48,54,48),mint,3.1);
    layer(head,()=>{
      disk(56,68,21,17,glaze(52,62,23,white,snow,'#d9fff000'),null);
      icing('M38 55Q45 45 58 45',3);spot(65,48,3.6,1.8,18);
    });
    portrait(56,65,.75,-5-4*glide,'lucky');dress([55,42,.63,-5-4*glide],[58,87,.62,-4-4*glide]);
  });
  gleam(136,112-8*motion-10*glide,.52+.24*motion+.25*action,honey,mint);
}
