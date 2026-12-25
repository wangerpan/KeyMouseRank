function cap_Up(){
  mirror(()=>line(`M42 ${126-14*motion}Q39 ${113-14*motion} 46 ${102-14*motion}`,'#8de6ff',3));
  gleam(32,108-18*motion,.52+.24*motion,'#fff7a8',navy);gleam(128,118-20*motion,.58+.25*motion,white,navy);
  const tail='M65 80H95L91 141L80 152L69 141Z';
  shape(tail,enamel(74,96,68),navy,3);
  layer(tail,()=>{
    shape('M80 80H96V154H80Z','#1b357536',null);shape('M64 80H80V154H64Z','#ffffff42',null);
    line('M71 134L80 125L89 134M73 142L80 135L87 142','#ffe68c',2.4);
    line('M80 84V149',navy,1.7);icing('M74 92L72 132',2.6);
  });
  mirror(()=>at(58,56,13*motion,1,()=>{
    p.translate(-58,-56);
    shape('M66 30L35 54L15 81Q13 85 19 86L66 86Z',enamel(42,54,64),navy,3);
    shape('M17 83L56 64L65 85Z',fade(64,86,pale,mid,deep),navy,1.8);
    line('M25 77L54 48','#ffffffb5',2.6);icing('M37 56L23 73',2.8);
  }));
  const core='M80 12L108 48L102 86L80 95L58 86L52 48Z';
  shape(core,enamel(68,36,78),navy,3.1);
  layer(core,()=>{
    shape('M80 10L92 28L80 34L68 28Z',fade(12,34,'#ffaf87','#f0526c'),navy,2);dot(80,24,2.8,'#fff7cc',null);
    shape('M80 34L107 52L101 86L80 94L59 86L53 52Z',glaze(74,56,42,white,snow,'#eef9ff'),navy,2);
    icing('M62 42L75 24M58 55L62 74',2.9);spot(94,45,4.2,2,32);
  });
  shape('M75 84L80 91L85 84Z',brass,'#8a4c20',1.6);
  portrait(80,62,.77,0,'pearl');dress([80,40,.64,0],[80,84,.64,0]);
}
