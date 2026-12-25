function cap_Left(){
  const prep=smooth(travel/.22)*(1-smooth((travel-.16)/.2));
  const lunge=smooth((travel-.16)/.22)*(1-smooth((travel-.6)/.4));
  const dx=10*prep-22*lunge;
  const dy=3*lunge-3*Math.sin(Math.PI*clamp((travel-.18)/.5))+thump*4-lift*3;
  const tilt=7*prep-11*lunge+swing*.32;
  const tailAng=-14*motion+26*prep-32*lunge*Math.cos(travel*Math.PI*4)+thump*12+swing*.25;
  const flipAng=-10+18*motion-20*prep+34*lunge-thump*10+lift*10;
  line(`M${22+dx*.4} 142Q68 147 ${116+dx*.3} 141M${124+dx*.3} 140l12 -2`,'#9feaff99',3);
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.16-i*.07)*1.8);
      if(f>0&&f<1){
        const sx=104+i*10+36*f,sy=82+((i%2)?-1:1)*(10+i*6)*f-10*Math.sin(Math.PI*f);
        gleam(sx,sy,(.65-.07*i)*Math.sin(Math.PI*f),white,'#5ec8f2');
      }
    }
    const spray=smooth((travel-.2)/.2)*(1-smooth((travel-.55)/.35));
    if(spray>0)line(`M${14+dx} 126Q${34+dx} 139 ${60+dx} 136`,'#bff4ff',3.2*spray);
  }
  at(68+dx,80+dy,tilt,1,()=>{
    p.translate(-68,-80);
    at(131,80,tailAng,1,()=>{
      shape('M-4 -14Q12 -26 20 -18Q15 -5 8 0Q16 8 19 20Q10 27 -4 14Z',fade(-22,22,pale,mid,deep),navy,2.8);
      icing('M2 -14Q10 -19 14 -15',2.4);
    });
    const body='M11 80C24 58 46 33 65 24Q74 20 71 33L66 55Q102 52 134 59Q141 80 134 101Q100 108 66 105L71 127Q74 140 65 136C46 127 24 102 11 80Z';
    shape(body,enamel(48,54,104),navy,3.2);
    layer(body,()=>{
      shape('M26 79Q46 58 98 61Q116 66 114 96Q92 108 48 103Q28 96 26 79Z',glaze(66,76,48,white,snow,'#e4fbff'),null);
      shape('M12 84Q46 124 74 139L72 104Q104 109 138 97V142H10Z','#21518838',null);
      for(const [x,y,r] of [[104,64,3.4],[114,70,2.7],[122,65,2.2],[112,82,2.4]])dot(x,y,r,'#235a9658',null);
      icing('M24 68Q42 45 63 30M82 57Q104 56 124 61',3.2);spot(46,45,5,2.2,-38);
    });
    at(54,113,flipAng,1,()=>{
      shape('M-8 -8Q9 -6 14 7Q8 18 -6 14Q-14 5 -8 -8Z',fade(-8,16,pale,mid,deep),navy,2.5);
      line('M-1 8L2 13M5 6L8 11',navy,1.8);
    });
    line('M36 78L20 75M37 84L22 89M100 78L114 75M99 84L113 89',navy,2);
    gleam(20,52-10*motion,.72+.2*motion,white,navy);bubble(31,37-8*motion,3.8+1.2*motion);
    portrait(68,78,.79,-2,'lucky');dress([68,55,.64,-2],[68,100,.64,-2]);
  });
}
