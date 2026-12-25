function cap_F3(){
  for(const [x,y,d] of [[24,102,'M0 0Q-11 9 -10 21'],[34,113,'M0 0Q-12 13 -8 27'],[48,119,'M0 0Q-8 14 -3 25'],[84,119,'M0 0Q8 14 3 25'],[98,113,'M0 0Q12 13 8 27'],[108,102,'M0 0Q11 9 10 21']])
    at(x,y,0,1,()=>{line(d,cocoa,9.5);line(d,mid,4.2)});
  at(28,84,12*motion,1,()=>{
    line('M8 4Q-2 0 -5 -9',cocoa,9);line('M8 4Q-2 0 -5 -9',mid,4);
    shape('M-4 -6C-15 -11 -14 -25 -5 -28Q-6 -19 -1 -17Q1 -26 8 -23C13 -16 6 -6 -4 -6Z',fade(-28,-6,pale,mid,deep),cocoa,2.5);icing('M-10 -18Q-9 -23 -5 -24',2);
  });
  const shell='M19 88Q14 74 26 67C35 50 51 47 68 47C86 47 102 51 110 67Q122 74 116 89C114 121 92 128 68 128C43 128 21 121 19 88Z';
  shape(shell,enamel(48,60,92),cocoa,3.2);
  layer(shell,()=>{
    shape('M16 104Q68 118 120 104L118 134H18Z','#7d173445',null);
    icing('M32 68Q42 54 62 53',3.4);spot(82,55,5,2.2,12);for(const x of [31,104])dot(x,80,3.2,'#fff3c990',null);
  });
  disk(66,89,33,24,glaze(58,80,36,white,snow,'#ffe8cc',pale),cocoa,2.3);
  at(96,76,-26,1,()=>{
    const ext=6*motion;
    box(-4,-6,26,12,4,brass,cocoa,2.4);box(16+ext,-8,26,16,5,fade(-8,8,'#fff3b0','#e89835','#9e4c28'),cocoa,2.5);
    box(39+ext,-11,10,22,4,brass,cocoa,2.5);disk(48+ext,0,4,10,fade(-10,10,'#e8ffff','#5ce6ff','#2c83cc'),navy,2.1);
    icing('M20 -4H'+(36+ext),2.3);shape('M-2 3Q8 -5 16 4Q12 15 0 13Q-6 10 -2 3Z',fade(-4,14,pale,mid,deep),cocoa,2.4);
    if(awake)gleam(55+ext,-9,.65+.3*motion,white,navy);
  });
  portrait(66,89,.76,-4,'bee');dress([65,67,.66,-4],[67,111,.64,-3]);
}
