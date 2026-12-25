function cap_F4(){
  box(22,139,112,11,5,fade(139,150,'#ffe9b3','#c9884c','#7c4234'),cocoa,2.6);
  const arch='M34 140V60C34 22 60 15 80 15C100 15 126 22 126 60V140Z';
  shape(arch,fade(16,140,'#1e1645','#3c2473','#6a3b96'),ink,3.1);
  layer(arch,()=>{
    shape('M84 14Q104 38 128 32V14Z','#ff6c8a',plum,2.2);
    star(106,56,.68,'#fff49c',cocoa);gleam(114,88-8*motion,.6+.25*motion,white);dot(98,112,2.6,'#aef6ff',null);
  });
  dot(80,14,5,brass,cocoa,2);
  const wing='M122 44L'+(141+7*motion)+' '+(52-5*motion)+'V'+(132-4*motion)+'L122 140Z';
  shape(wing,fade(44,140,pale,mid,deep),navy,2.8);
  line('M127 64L'+(136+5*motion)+' '+(68-3*motion)+'V118L127 123Z',shine,2);
  const door='M26 142L20 56C20 31 44 25 64 26L92 34L94 136Z';
  shape(door,enamel(44,44,104),navy,3.2);
  layer(door,()=>{
    shape('M16 112Q56 124 98 110L98 148H16Z','#1b256642',null);
    icing('M28 58C29 40 44 34 62 34',3.3);line('M32 104L84 102V128L34 130Z','#ffffff66',2.1);
  });
  for(const y of [54,114])box(19,y,10,9,3,brass,cocoa,2);
  dot(85,94-2*motion,5.2,brass,cocoa,2.1);spot(83,92-2*motion,1.8,1.1);
  shape('M36 74C36 48 88 48 88 74C88 97 36 97 36 74Z',glaze(56,64,34,white,snow,'#e6f2ff',pale),navy,2.4);
  if(awake)star(110,44-8*motion,.65+.25*motion,honey,cocoa);
  portrait(62,74,.74,3,'cloud');dress([63,52,.64,3],[62,96,.62,2]);
}
