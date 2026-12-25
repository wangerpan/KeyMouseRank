function cap_F6(){
  const lift=8*motion;
  disk(80,148,54-8*motion,5.5,'#2621392e',null);
  for(const [x,top,bot] of [[62,120-lift,146],[112,110-1.3*lift,142]]){
    const m1=top+(bot-top)*.33,m2=top+(bot-top)*.67,coil=`M${x-14} ${top}L${x+14} ${m1}L${x-14} ${m2}L${x+14} ${bot}`;
    line(coil,cocoa,7.6);line(coil,brass,3.6);box(x-16,bot-3,32,6,3,fade(bot-3,bot+3,'#85555a','#3e273d'),ink,2.2);
  }
  at(0,-1.3*lift,0,1,()=>{
    shape('M88 64Q90 54 114 55Q125 56 124 84Q148 86 149 102Q149 112 134 113H92Q84 112 86 98Z',fade(56,114,pale,mid,deep,bottom),cocoa,2.9);
    box(85,106,65,9,4,'#4a3048',ink,2.2);box(85,53,42,13,6,fade(53,66,snow,'#ffe0a8'),cocoa,2.3);
    shape('M124 72Q143 60 147 68Q142 78 124 81Z',brass,cocoa,2.1);icing('M95 72V96M134 94Q142 96 143 102',2.5);
  });
  at(0,-lift,0,1,()=>{
    const lboot='M44 46Q68 41 96 48L98 106Q98 119 86 120H30C12 120 13 96 34 94L42 89Z';
    shape(lboot,enamel(50,52,88),cocoa,3.2);
    layer(lboot,()=>{shape('M14 104Q56 114 102 102L102 126H14Z','#7a232b45',null);icing('M24 103Q28 97 38 97M88 58V94',3.1)});
    box(16,113,84,10,5,'#452c44',ink,2.4);shape('M40 42Q68 35 100 44Q103 55 96 57Q68 50 41 55Q36 52 40 42Z',fade(38,57,snow,'#ffdf9e'),cocoa,2.4);
    shape('M40 76C40 52 94 52 94 76C94 98 40 98 40 76Z',glaze(62,68,34,white,snow,'#fff0cc',pale),cocoa,2.3);
    line('M36 96H48M34 102H46','#fff0a6',2.8);shape('M42 74Q22 61 18 70Q24 80 41 83Z',brass,cocoa,2.1);
  });
  if(awake){star(24,132-8*motion,.68,honey,cocoa);gleam(140,124-10*motion,.65,white,cocoa)}
  portrait(68,76-lift,.75,-6,'peak');dress([68,54-lift,.65,-6],[68,98-lift,.64,-5]);
}
