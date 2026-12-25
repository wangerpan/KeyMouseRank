function cap_F4(){
  const nudge=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const open=Math.sin(Math.PI*clamp((travel-.16)/.72));
  const starPop=Math.sin(Math.PI*clamp((travel-.32)/.52));
  const doorSwing=1-.28*open+.05*nudge;
  box(22,139,112,11,5,fade(139,150,'#ffe9b3','#c9884c','#7c4234'),cocoa,2.6);
  const arch='M34 140V60C34 22 60 15 80 15C100 15 126 22 126 60V140Z';
  shape(arch,fade(16,140,'#1e1645','#3c2473','#6a3b96'),ink,3.1);
  layer(arch,()=>{
    shape('M84 14Q104 38 128 32V14Z','#ff6c8a',plum,2.2);
    star(106,56,.68+.32*starPop,'#fff49c',cocoa);
    gleam(114,88-8*motion-10*starPop,.6+.25*motion+.38*starPop,white);
    dot(98,112,2.6+1.4*starPop,'#aef6ff',null);
    if(starPop>.1){
      star(86,74-8*starPop,.58*starPop,'#fff7b8',cocoa);
      gleam(95,42-6*starPop,.48*starPop,white);
    }
  });
  dot(80,14,5+.8*starPop,brass,cocoa,2);
  const wx=141+7*motion+10*open;
  const wing=`M122 44L${wx} ${52-5*motion-6*open}V${132-4*motion+3*open}L122 140Z`;
  shape(wing,fade(44,140,pale,mid,deep),navy,2.8);
  line(`M127 64L${wx-5} ${68-3*motion-4*open}V118L127 123Z`,shine,2);
  pivot(22,86,swing*.18+thump*1.5,doorSwing,1);
  const door='M26 142L20 56C20 31 44 25 64 26L92 34L94 136Z';
  shape(door,enamel(44,44,104),navy,3.2);
  layer(door,()=>{
    shape('M16 112Q56 124 98 110L98 148H16Z','#1b256642',null);
    icing('M28 58C29 40 44 34 62 34',3.3);line('M32 104L84 102V128L34 130Z','#ffffff66',2.1);
  });
  for(const y of [54,114])box(19,y,10,9,3,brass,cocoa,2);
  dot(85,94-2*motion+4*nudge,5.2,brass,cocoa,2.1);spot(83,92-2*motion+4*nudge,1.8,1.1);
  shape('M36 74C36 48 88 48 88 74C88 97 36 97 36 74Z',glaze(56,64,34,white,snow,'#e6f2ff',pale),navy,2.4);
  portrait(62,74,.74,3,'cloud');dress([63,52,.64,3],[62,96,.62,2]);
  p.restore();
  if(awake||starPop>.08)star(110,44-8*motion-12*starPop,.65+.25*motion+.35*starPop,honey,cocoa);
}
