function cap_Digit6(){
  const dip=Math.sin(Math.PI*clamp(travel/.20));
  const toss=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const catchPop=Math.sin(Math.PI*clamp((travel-.74)/.26));
  const dy=4*dip-4*toss+3*catchPop+thump*2.5;
  at(84,104+dy,0,1,()=>{
    p.translate(-84,-104);
    at(48,96,6*motion+12*dip-18*toss+swing*.5,1+.05*toss,()=>{
      p.translate(-48,-96);
      const tail='M56 124C14 114 10 56 42 28C66 8 106 10 116 26C122 36 106 46 92 40C72 32 52 46 48 72C46 90 56 104 66 110Z';
      shape(tail,enamel(46,42,96),cocoa,3.2);
      layer(tail,()=>{
        shape('M20 74Q32 24 88 18Q108 18 114 30Q94 26 74 30Q44 38 36 74Z','#fff1c899',null);
        line('M26 62L42 54L30 42M54 20L66 28L76 16','#9e432688',3.4);
        icing('M34 52Q46 28 78 21',3);
      });
    });
    at(108,64,-8*Math.sin(travel*22)*action,1,()=>{
      p.translate(-108,-64);
      shape('M92 66L109 39Q112 34 116 40L128 69Q110 60 92 66Z',enamel(106,46,34),cocoa,3);
      line('M101 61L111 45L120 62','#ff9095',3.2);line('M103 62L111 49L118 62',cocoa,1.8);
    });
    const body='M38 102C38 66 64 56 86 58C118 60 136 82 134 110C132 138 106 148 78 146C50 144 38 128 38 102Z';
    shape(body,enamel(70,74,82),cocoa,3.2);
    layer(body,()=>{
      disk(84,102,33,31,glaze(78,92,36,white,snow,'#ffe8ba'),null);
      icing('M52 78Q64 65 84 65',3.1);spot(102,71,4.2,2,22);
    });
    portrait(84,92,.77,4-4*toss,'cat');dress([84,68,.65,4-4*toss],[84,114,.64,4-4*toss]);
  });
  const ay=132-4*motion+4*dip-4*lift;
  const px=84+20*Math.sin(Math.PI*2*clamp((travel-.20)/.56));
  const py=ay-56*toss+dy*.5;
  const rot=360*smooth(clamp((travel-.20)/.56));
  at(px,py,rot,1+.12*toss,()=>{
    dot(0,0,8.8,fade(-9,9,'#ffe091','#cc6c2e'),cocoa,2.3);
    shape('M-10 -3Q0 -11 10 -3Q0 1 -10 -3Z','#7a392c',cocoa,2);
  });
  dot(70-5*toss,ay-3-10*toss+dy,6,pale,cocoa,2.2);dot(98+5*toss,ay-3-10*toss+dy,6,pale,cocoa,2.2);
  if(action){
    const peak=Math.sin(Math.PI*clamp((travel-.36)/.34));
    if(peak>0){gleam(62,62,.52*peak,honey,cocoa);gleam(112,66,.46*peak,white,cocoa)}
    if(catchPop>0)star(84,132,.55*catchPop,honey,cocoa);
  }
}
