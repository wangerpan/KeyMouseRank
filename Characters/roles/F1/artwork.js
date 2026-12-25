function cap_F1(){
  gleam(24,34-9*motion,.62+.25*motion,'#fff7a8',navy);gleam(138,42-11*motion,.68+.26*motion,white,navy);
  if(awake)star(135,95-12*motion,.72,brass,navy);
  at(123,82-10*motion,-18-26*motion,1,()=>{
    shape('M-6 -4Q8 -12 14 0Q9 12 -6 6Z',fade(-10,10,'#fff9cc','#ffcb57'),navy,2.3);spot(3,-2,3,1.5,-20);
  });
  const hook='M25 56C23 26 56 15 84 17C119 19 132 45 126 71C122 89 106 96 93 102L91 114Q80 119 69 114L68 97C56 91 51 82 52 67C53 54 47 50 41 58Q35 67 27 63Q24 61 25 56Z';
  shape(hook,enamel(68,42,104),navy,3.2);
  layer(hook,()=>{
    shape('M46 92Q84 110 128 84L124 122H48Z','#7a2e1640',null);
    shape('M22 22Q84 12 130 34L126 14H22Z','#34306e52',null);
    disk(84,66,31,25,glaze(80,58,36+6*motion,white,snow,'#fff6c7','#ffd66b'),navy,2.2);
    line('M60 48Q55 66 62 84M108 48Q113 66 106 84','#e89d387a',2.2);
    icing('M33 44Q44 25 76 23M114 40Q121 52 119 66',3.4);spot(34,54,4,2.2,-30);
  });
  line('M32 62v6',navy,2);dot(32,71+2*motion,4.2,brass,navy,1.8);
  box(65,106,30,10,4,brass,navy,2.3);dot(80,111,3,'#fff9d6',navy,1.5);
  const oy=137-6*motion;
  dot(80,oy,13.5,glaze(76,oy-4,16,white,'#fff9c4',mid,deep),navy,2.8);
  gleam(80,oy,.58+.22*motion,white);spot(75,oy-5,3.6,2,-35);
  portrait(84,65,.76,3,'bee');dress([84,43,.64,3],[84,87,.64,3]);
}
