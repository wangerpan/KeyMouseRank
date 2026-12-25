function cap_NumEnter(){
  const hy=64-16*motion;
  line('M42 33L65 48',cocoa,4.2);line('M42 33L65 48',brass,1.8);
  box(26,23,44,10,5,brass,cocoa,2.3);dot(34,28,4.2,honey,cocoa,1.7);
  line(`M34 32V${hy-6}`,cocoa,3);
  at(34,hy,6*motion,1,()=>{
    const gold=fade(-8,14,'#fff7b8','#ffa61e','#d97518');
    box(-6,-8,12,9,3,gold,cocoa,2);
    line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',cocoa,5.2);
    line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',gold,2.4);
  });
  const body='M72 18Q100 13 128 18Q136 22 135 42V118Q135 134 114 134H54V142Q54 147 47 143L15 119Q10 114 15 109L47 85Q54 81 54 86V95H65V42Q64 22 72 18Z';
  shape(body,enamel(82,42,108),cocoa,3.2);
  layer(body,()=>{
    shape('M10 120H142V150H10Z','#7a2f153d',null);
    for(const sx of [68,84,100,116])shape(`M${sx} 118H${sx+8}L${sx-2} 138H${sx-10}Z`,navy,null);
    icing('M74 23Q100 18 124 23M22 113L46 93',3.1);
  });
  line('M127 42V106',cocoa,2.4);
  dot(37,114,5.5,glaze(35,112,7,white,'#b8fff5','#35d6c5'),navy,1.8);
  box(73,46,52,47,15,glaze(92,60,42,white,snow,'#fff2c9'),cocoa,2.5);
  icing('M80 54Q96 48 112 52',2.5);spot(117,57,3.2,1.6,25);
  portrait(99,70,.74,0,'');dress([99,48,.63,0],[99,92,.63,0]);
}
