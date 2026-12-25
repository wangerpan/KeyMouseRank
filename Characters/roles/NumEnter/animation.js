function cap_NumEnter(){
  const hoist=Math.sin(Math.PI*clamp(travel/.16));
  const dropHook=smooth((travel-.14)/.22)*(1-smooth((travel-.46)/.2));
  const liftCargo=smooth((travel-.42)/.2)*(1-smooth((travel-.74)/.24));
  const hy=64-16*motion-14*hoist+24*dropHook-10*liftCargo+5*lift+thump*4;
  const hookSwing=6*motion+swing*1.05+7*Math.sin(Math.PI*2*clamp((travel-.2)/.6))*action;
  const bodyTilt=2.5*hoist-3*liftCargo+swing*.2;
  const ring=smooth((travel-.58)/.14)*(1-smooth((travel-.74)/.22));
  at(80,80+thump*2,bodyTilt,1,()=>{
    p.translate(-80,-80);
    line('M42 33L65 48',cocoa,4.2);line('M42 33L65 48',brass,1.8);
    box(26,23,44,10,5,brass,cocoa,2.3);
    at(34,28,hy*5-320,1,()=>{dot(0,0,4.2,honey,cocoa,1.7);if(action>.05)line('M-2 0H2',cocoa,1.3);});
    line(`M34 32V${hy-6}`,cocoa,3);
    at(34,hy,hookSwing,1,()=>{
      const gold=fade(-8,14,'#fff7b8','#ffa61e','#d97518');
      box(-6,-8,12,9,3,gold,cocoa,2);
      line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',cocoa,5.2);
      line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',gold,2.4);
      if(travel>.2&&travel<.84){
        const k=smooth((travel-.2)/.12)*(1-smooth((travel-.72)/.12));
        at(-3,21,0,k,()=>{box(-9,-7,18,14,3,fade(-7,7,'#ffe49e','#f28b30'),cocoa,2);line('M-8 0H8M0 -6V6',honey,1.8);});
      }
    });
    const body='M72 18Q100 13 128 18Q136 22 135 42V118Q135 134 114 134H54V142Q54 147 47 143L15 119Q10 114 15 109L47 85Q54 81 54 86V95H65V42Q64 22 72 18Z';
    shape(body,enamel(82,42,108),cocoa,3.2);
    layer(body,()=>{
      shape('M10 120H142V150H10Z','#7a2f153d',null);
      for(const sx of [68,84,100,116])shape(`M${sx} 118H${sx+8}L${sx-2} 138H${sx-10}Z`,navy,null);
      icing('M74 23Q100 18 124 23M22 113L46 93',3.1);
    });
    line('M127 42V106',cocoa,2.4);
    if(ring>.05)dot(37,114,6+12*ring,null,'#7ffff0',2.2*ring);
    dot(37,114,5.5+1.5*ring,glaze(35,112,7,white,'#b8fff5','#35d6c5'),navy,1.8);
    if(ring>.25){gleam(20,79,ring*.7,honey,cocoa);gleam(48,75,ring*.55,honey,cocoa);}
    box(73,46,52,47,15,glaze(92,60,42,white,snow,'#fff2c9'),cocoa,2.5);
    icing('M80 54Q96 48 112 52',2.5);spot(117,57,3.2,1.6,25);
    portrait(99,70,.74,0,'');dress([99,48,.63,0],[99,92,.63,0]);
  });
}
