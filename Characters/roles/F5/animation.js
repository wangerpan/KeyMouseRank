function cap_F5(){
  const coil=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const spin=360*smooth(clamp((travel-.16)/.66));
  const splash=Math.sin(Math.PI*clamp((travel-.46)/.46));
  const scaleK=1-.08*coil+.05*action;
  at(80,88,-16*coil+spin+swing*.3,scaleK,()=>{
    p.translate(-80,-88);
    const loop='M104 64C144 76 144 138 82 145C28 151 9 102 27 64L48 73C35 101 51 124 81 121C114 118 117 85 95 79Z';
    shape(loop,enamel(52,58,108),mint,3.2);
    layer(loop,()=>{
      shape('M41 78C34 114 66 134 102 122C68 142 26 119 36 74Z',fade(80,136,'#fff8c4','#95f5d6'),null);
      line('M46 118L54 110M66 129L70 119M91 129L87 119M114 117L105 111','#218f8a',2.2);
      icing('M127 98C125 120 105 136 80 138M25 94Q26 116 44 130',3);
    });
    at(80,82,10*motion+8*action,1,()=>{
      p.translate(-80,-82);
      shape('M24 72Q21 53 33 41L20 33Q41 24 60 32Q53 49 47 62L40 51Q38 61 44 74Z',gradient(20,28,60,68,'#e8ffff','#5cf2e6','#26b8c4'),mint,2.9);
      icing('M29 36Q42 31 53 34',2.6);
    });
    shape('M127 96Q148 102 138 118Q145 129 124 132Q131 116 127 96Z',fade(96,132,'#fff3a3','#62f0d9'),mint,2.4);
    line('M112 45Q126 36 131 24M122 37L135 35',cocoa,5.6);line('M112 45Q126 36 131 24M122 37L135 35',brass,2.6);
    const head='M66 64C67 39 116 37 126 60Q134 73 121 83C108 92 73 91 67 76Z';
    shape(head,enamel(82,46,60),mint,3.1);
    layer(head,()=>{
      shape('M64 62Q94 46 128 62L126 92H64Z',glaze(94,68,36,white,'#e8fff9','#b6f7ea'),null);
      icing('M76 49Q90 42 106 46',2.8);
    });
    line('M69 72Q56 76 53 68M124 72Q139 74 143 65',mint,2.3);
    portrait(95,66,.74,5,'snake');dress([96,44,.64,5],[95,88,.62,4]);
  });
  bubble(80,104-6*motion-10*splash,4.5+1.5*motion+2*splash);
  bubble(66,94-4*motion-8*splash,3+1.5*splash);
  if(awake||splash>.1)bubble(34,20-4*motion-10*splash,4+2.5*splash);
  if(splash>.12){
    bubble(136,30-14*splash,5.2*splash);
    bubble(18,54-10*splash,4.2*splash);
    gleam(118,22-8*splash,.58*splash,white,mint);
  }
}
