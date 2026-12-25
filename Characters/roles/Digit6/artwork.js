function cap_Digit6(){
  at(48,96,6*motion,1,()=>{
    p.translate(-48,-96);
    const tail='M56 124C14 114 10 56 42 28C66 8 106 10 116 26C122 36 106 46 92 40C72 32 52 46 48 72C46 90 56 104 66 110Z';
    shape(tail,enamel(46,42,96),cocoa,3.2);
    layer(tail,()=>{
      shape('M20 74Q32 24 88 18Q108 18 114 30Q94 26 74 30Q44 38 36 74Z','#fff1c899',null);
      line('M26 62L42 54L30 42M54 20L66 28L76 16','#9e432688',3.4);
      icing('M34 52Q46 28 78 21',3);
    });
  });
  shape('M92 66L109 39Q112 34 116 40L128 69Q110 60 92 66Z',enamel(106,46,34),cocoa,3);
  line('M101 61L111 45L120 62','#ff9095',3.2);line('M103 62L111 49L118 62',cocoa,1.8);
  const body='M38 102C38 66 64 56 86 58C118 60 136 82 134 110C132 138 106 148 78 146C50 144 38 128 38 102Z';
  shape(body,enamel(70,74,82),cocoa,3.2);
  layer(body,()=>{
    disk(84,102,33,31,glaze(78,92,36,white,snow,'#ffe8ba'),null);
    icing('M52 78Q64 65 84 65',3.1);spot(102,71,4.2,2,22);
  });
  const ay=132-4*motion;
  dot(84,ay,8.8,fade(ay-9,ay+9,'#ffe091','#cc6c2e'),cocoa,2.3);
  shape(`M74 ${ay-3}Q84 ${ay-11} 94 ${ay-3}Q84 ${ay+1} 74 ${ay-3}Z`,'#7a392c',cocoa,2);
  dot(70,ay-3,6,pale,cocoa,2.2);dot(98,ay-3,6,pale,cocoa,2.2);
  portrait(84,92,.77,4,'cat');dress([84,68,.65,4],[84,114,.64,4]);
}
