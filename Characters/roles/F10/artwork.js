function cap_F10(){
  disk(46,136,13,8,fade(129,144,'#7a3c35','#3d1e2b'),cocoa,2.6);
  disk(78,136,13,8,fade(129,144,'#7a3c35','#3d1e2b'),cocoa,2.6);
  shape('M26 56C12 56 12 100 28 106L38 94C24 90 24 68 38 68Z',brass,cocoa,2.7);
  for(const [x,y,a] of [[18,67,-18],[16,81,0],[19,95,18]]){
    at(x,y,a,1,()=>{box(-4,-3,10,6,3,brass,cocoa,2);dot(-4,0,3.6,snow,cocoa,1.8)});
  }
  at(95,84,-7*motion,1+.04*motion,()=>{
    shape('M-6 -14Q19 -18 41 -36Q53 -14 51 10Q49 32 35 42Q15 20 -6 14Z',fade(-34,40,pale,mid,deep,bottom),cocoa,3);
    disk(40,3,12,35,fade(-32,38,'#7b2724','#3a1324'),cocoa,2.6);
    icing('M5 -10Q21 -14 33 -26',3);
    shape('M29 -24Q43 -6 51 22L42 28Q33 4 20 -16Z',fade(-24,28,'#ff96ab','#ed3b63'),plum,2.3);
    shape('M48 -22Q39 2 26 26L18 19Q31 -4 40 -26Z',fade(-26,26,'#92f7ff','#20a8c9'),navy,2.3);
    dot(36,2,6.8,brass,cocoa,2);
    if(awake)gleam(51,-22,.6+.25*motion,honey,cocoa);
  });
  const body='M24 80C24 40 54 30 84 40C106 50 108 108 84 126C52 140 24 120 24 80Z';
  shape(body,enamel(46,56,78),cocoa,3.2);
  layer(body,()=>{
    line('M32 54Q62 36 92 54M30 106Q62 126 94 106',brass,5);
    icing('M34 54Q44 40 62 39',3.5);spot(76,44,4.5,2.2,16);
  });
  dot(62,78,31,glaze(56,70,38,white,snow,'#fff2cf'),cocoa,2.2);
  at(94,104,18-24*motion,1,()=>disk(0,0,9,6.5,fade(-6,7,snow,'#ffd294'),cocoa,2.3));
  portrait(62,78,.78,-5,'fish');dress([60,56,.64,-5],[64,100,.63,-4]);
}
