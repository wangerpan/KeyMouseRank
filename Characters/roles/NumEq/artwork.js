function cap_NumEq(){
  line('M10 34H150',navy,2.4);
  mirror(()=>{
    box(24,30,14,12,4,brass,plum,2);dot(31,34,3,snow,plum,1.4);
    line(`M22 44L${15-4*motion} ${30-6*motion}`,plum,3.2);
    dot(15-4*motion,28-6*motion,4.4,honey,plum,1.8);
    line('M46 78V101',plum,5.2);line('M46 78V101',brass,2);
  });
  const topBar='M22 41H138Q149 41 149 60Q149 80 138 80H22Q11 80 11 60Q11 41 22 41Z';
  shape(topBar,enamel(56,42,102),plum,3.1);
  layer(topBar,()=>{
    shape('M8 67H152V84H8Z','#6e123342',null);
    line('M12 71H148',brass,3.6);
    icing('M24 46H134',3);
  });
  mirror(()=>{box(19,50,18,17,5,'#d9f7ff',plum,2.1);});
  box(43,46,74,31,11,glaze(74,56,44,white,snow,'#fff2db'),plum,2.4);
  const botBar='M22 99H138Q149 99 149 117Q149 135 138 135H22Q11 135 11 117Q11 99 22 99Z';
  shape(botBar,enamel(56,100,102),plum,3.1);
  layer(botBar,()=>{
    shape('M8 122H152V139H8Z','#5c102d48',null);
    box(18,111,124,11,5,'#3d2445',plum,2);
    icing('M24 104H134',2.8);
  });
  mirror(()=>{
    at(38+16*motion,116.5,0,1,()=>{box(-12,-7,24,14,5,fade(-7,7,'#fff6b0','#ffa822','#d47418'),plum,2.1);dot(0,0,3.6,honey,plum,1.5);});
    dot(18,116.5,4.2,honey,plum,1.7);
  });
  portrait(80,62,.72,0,'lucky');dress([80,40,.63,0],[80,84,.63,0]);
}
