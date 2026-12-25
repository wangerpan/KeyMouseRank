function cap_End(){
  const prep=smooth(travel/.2)*(1-smooth((travel-.16)/.2));
  const wave=smooth((travel-.16)/.24)*(1-smooth((travel-.66)/.34));
  const poleTilt=-10*prep+14*Math.sin(travel*Math.PI*3)*wave+swing*.42;
  const dy=thump*4-lift*3;
  at(36,145+dy,poleTilt,1,()=>{
    p.translate(-36,-145);
    line('M25 22L36 145',cocoa,7.6);line('M25 22L36 145',brass,3.6);
    dot(25,18,7.4,brass,cocoa,2.4);spot(23,15,2.4,1.3,-30,white);
    at(34,108,-18*motion-26*Math.cos(travel*Math.PI*4)*action,1,()=>{
      line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',plum,5);
      line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',honey,2.2);
    });
    const w=7*motion+11*Math.sin(travel*Math.PI*5)*action+thump*4;
    const flag=`M28 33Q72 ${24-w} 145 ${39+w*.6}Q131 ${59+w*.3} 116 ${75+w*.2}Q132 ${91+w*.4} 143 ${112+w*.7}Q78 ${105-w*.4} 34 111Z`;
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
  });
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.2-i*.08)*1.8);
      if(f>0&&f<1){
        const sx=136+34*f,sy=34+i*18-24*Math.sin(Math.PI*f);
        if(i%2)star(sx,sy,.55*Math.sin(Math.PI*f),honey,cocoa);
        else gleam(sx,sy,.6*Math.sin(Math.PI*f),white,plum);
      }
    }
  }
}
