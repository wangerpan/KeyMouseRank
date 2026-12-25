function cap_Digit7(){
  const beam='M24 22Q24 14 34 14H128C138 14 142 25 135 34L72 142C66 150 48 146 52 134L104 38H34Q24 38 24 22Z';
  shape(beam,enamel(82,36,118),plum,3.2);
  layer(beam,()=>{
    shape('M22 30H138V42H22Z','#572d8c38',null);
    line('M32 22H124M122 36L66 134',shine,3);
    box(25,15,10,22,4,'#78e6d8',plum,2);
  });
  at(112,86,-6*motion,1,()=>{
    p.translate(-112,-86);
    const rib=`M136 118C123 102 98 84 102 64C105 50 124 48 128 60C132 74 96 86 96 108C96 128 124 132 135 112Q141 102 145 ${98-10*motion}`;
    line(rib,plum,11);line(rib,fade(50,130,'#fff39e','#ff9652','#ff4d88'),6.2);
    icing('M106 60Q114 52 123 58M102 112Q112 124 128 116',2);
  });
  line('M86 80Q98 76 106 66M54 84Q44 92 40 100',plum,7.5);
  line('M86 80Q98 76 106 66M54 84Q44 92 40 100',pale,3.8);
  shape('M53 95Q72 86 91 96L96 109Q72 116 48 108Z',fade(90,114,'#7bf0df','#2fb5b8'),plum,2.5);
  const head='M45 68C45 48 61 42 74 44C91 46 98 58 95 74C92 89 74 94 58 88Q45 83 45 68Z';
  shape(head,glaze(64,58,34,white,snow,pale,mid),plum,3);
  icing('M54 55Q62 47 74 48',2.8);gleam(144,80-11*motion,.58+.28*motion,honey,plum);
  portrait(70,68,.74,-6,'pearl');dress([69,45,.63,-6],[72,90,.62,-6]);
}
