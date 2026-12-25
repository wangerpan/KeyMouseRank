function cap_End(){
  line('M25 22L36 145',cocoa,7.6);line('M25 22L36 145',brass,3.6);
  dot(25,18,7.4,brass,cocoa,2.4);spot(23,15,2.4,1.3,-30,white);
  at(34,108,-18*motion,1,()=>{
    line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',plum,5);
    line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',honey,2.2);
  });
  const w=7*motion,flag=`M28 33Q72 ${24-w} 145 ${39-w}Q131 ${59-w*.5} 116 ${75-w*.3}Q132 ${91-w*.4} 143 ${112-w*.6}Q78 ${105-w*.3} 34 111Z`;
  shape(flag,enamel(62,48,104),plum,3.2);
  layer(flag,()=>{
    for(let r=0;r<5;r++)for(let c=0;c<2;c++)box(28+c*10,31+r*16,10,16,1,(r+c)%2?snow:ink,null);
    shape('M102 32Q114 74 104 114H152V28Z','#2c135933',null);
    disk(76,74,27,22,glaze(74,70,30,white,snow,'#f5ebff'),'#ffd269',2.2);
    icing('M54 34Q86 30 132 40',3.1);spot(64,43,5,2,-12);
  });
  dot(29,39,3.4,brass,cocoa,1.7);dot(34,104,3.4,brass,cocoa,1.7);
  star(138,23-4*motion,.76+.18*motion,honey,cocoa);
  gleam(138,75-4*motion,.6+.25*motion,white,plum);
  portrait(76,75,.78,-4,'cat');dress([74,53,.64,-4],[78,97,.64,-4]);
}
