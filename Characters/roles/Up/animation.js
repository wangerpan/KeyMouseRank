function cap_Up(){
  const crouch=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const soar=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const flap=Math.sin(travel*Math.PI*4)*action;
  const dy=10*crouch-30*soar+thump*4-lift*4;
  const tilt=3*Math.sin(travel*Math.PI*2)*action+swing*.35;
  const wingAng=13*motion-22*crouch+26*flap+lift*12-thump*12;
  const wingSx=1-.14*crouch+.08*soar;
  mirror(()=>line(`M42 ${126-14*motion}Q39 ${113-14*motion} 46 ${102-14*motion}`,'#8de6ff',3));
  if(action){
    mirror(()=>{
      const g=smooth((travel-.2)/.2)*(1-smooth((travel-.65)/.35));
      if(g>0)line(`M36 ${132-24*soar}Q28 ${105-12*soar} 40 ${78-12*soar}`,'#8de6ff',2.8*g);
    });
    for(let i=0;i<4;i++){
      const f=clamp((travel-.18-i*.1)*1.7);
      if(f>0&&f<1)gleam(54+i*18,142-60*f,.7*Math.sin(Math.PI*f),i%2?'#fff7a8':white,navy);
    }
  }
  gleam(32,108-18*motion,.52+.24*motion,'#fff7a8',navy);gleam(128,118-20*motion,.58+.25*motion,white,navy);
  at(80,75+dy,tilt,1,()=>{
    p.translate(-80,-75);
    const tail='M65 80H95L91 141L80 152L69 141Z';
    shape(tail,enamel(74,96,68),navy,3);
    layer(tail,()=>{
      shape('M80 80H96V154H80Z','#1b357536',null);shape('M64 80H80V154H64Z','#ffffff42',null);
      line('M71 134L80 125L89 134M73 142L80 135L87 142','#ffe68c',2.4);
      line('M80 84V149',navy,1.7);icing('M74 92L72 132',2.6);
    });
    mirror(()=>at(58,56,wingAng,1,()=>{
      p.scale(wingSx,1);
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
  });
}
