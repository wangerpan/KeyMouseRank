function cap_Digit5(){
  const prep=Math.sin(Math.PI*clamp(travel/.22));
  const air=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const land=Math.sin(Math.PI*clamp((travel-.76)/.24));
  const dy=5*prep-20*air+3*land-4*lift+thump*2.5;
  const spin=360*smooth(clamp((travel-.22)/.50));
  at(82,88+dy,-8*air+swing*.35,1,()=>{
    p.translate(-82,-88);
    const body='M120 18C132 18 132 36 118 36H58V60Q74 52 94 56C130 62 136 104 116 126C96 146 48 148 28 136C18 130 24 114 38 118Q52 122 60 116Q44 106 42 86Q36 82 36 68V28C36 20 42 18 52 18Z';
    shape(body,enamel(70,56,104),mint,3.2);
    layer(body,()=>{
      disk(84,84,30,26,glaze(78,76,32,'#ffffe4','#e8ffad','#a6ec5200'),null);
      for(const [x,y,r] of [[72,26,3.4],[92,26,3.8],[110,27,3],[46,48,3.2],[120,92,3.4]])dot(x,y,r,'#1e7c4d6e',null);
      icing('M46 25H114M44 38V68M104 66Q120 76 121 96',3);
    });
    portrait(84,82,.75,-3,'snake');dress([84,58,.64,-3],[84,105,.62,-3]);
  });
  at(82,122+dy*.85,6*motion+10*prep+spin+swing*.5,1,()=>{
    p.translate(-82,-122);
    line('M30 139L130 98',plum,11.5);
    line('M30 139L130 98',gradient(30,139,130,98,'#ff9a62','#ff4d86','#7241cc'),6.5);
    icing('M42 133L118 102',2);
    for(const [wx,wy] of [[57,111],[106,130]]){
      dot(wx,wy,11.2,fade(wy-11,wy+11,'#fff49e','#ff9a44'),plum,2.7);
      dot(wx,wy,5,snow,plum,2.2);spot(wx-3,wy-4,2.4,1.3,-30,white);
    }
  });
  dot(66,118-3*motion+dy-6*air,6.2,pale,mint,2.2);dot(102,104-3*motion+dy-6*air,6.2,pale,mint,2.2);
  if(action){
    for(let i=0;i<3;i++){
      const f=Math.sin(Math.PI*clamp((travel-.24-i*.09)/.5));
      if(f>0)star(36+i*42,142-22*f,.45*f,honey,plum);
    }
    if(land>0)gleam(82,144,.65*land,white,plum);
  }
  gleam(138,44-8*motion-10*air,.55+.26*motion+.2*action,honey,mint);
}
