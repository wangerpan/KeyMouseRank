function cap_Num6(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const roll=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const spin=travel?smooth(clamp((travel-.18)/.68)):0;
  const hopY=-8*Math.abs(Math.sin(Math.PI*2*roll))+thump*3;
  const bodyTilt=-14*prep+12*Math.sin(Math.PI*2*roll);
  const wheelDeg=30*motion+360*spin+swing*2.2;
  at(82,96+hopY,bodyTilt,1,()=>{
    p.scale(1+thump*.04,1-thump*.04);
    p.translate(-82,-96);
    at(122,26,-10+22*motion-18*prep+24*roll+swing*1.1,1,()=>{
      line('M0 0Q10 -12 18 -8',mint,3.2);
      dot(18,-8,5.5,fade(-13,-3,'#fff48c','#ff8f4a'),mint,2.2);
    });
    at(82,96,wheelDeg,1,()=>{
      for(let a=0;a<360;a+=45)at(0,0,a,1,()=>box(44,-5,9,10,4,fade(-5,5,'#ff8c66','#c73c46'),mint,2.1));
    });
    const body='M118 22C86 4 22 24 22 92C22 134 52 150 84 150C122 150 140 124 138 94C136 62 104 48 64 58C68 38 94 34 116 38Q128 38 124 28Q122 22 118 22Z';
    shape(body,enamel(62,56,104),mint,3.2);
    layer(body,()=>{
      line('M44 26L60 44M26 56L54 64M24 94L48 96M46 138L62 120M116 138L102 120M136 96L114 96','#217a4870',6);
      shape('M18 118Q84 146 144 106L142 154H18Z','#18573b44',null);
      icing('M44 36Q62 16 96 18M34 86Q36 122 68 136',3.2);
    });
    at(82,94,wheelDeg,1,()=>{
      dot(0,0,35,fade(-34,34,'#fff8c4','#ffd666','#eb9834'),mint,2.6);
      for(const a of [0,60,120,180,240,300])at(0,0,a,1,()=>dot(31,0,2.5,mint,null));
    });
    dot(82,92,29,glaze(76,84,32,white,'#fffef0','#eefcc5'),mint,2.2);
    gleam(118,44-6*motion,.5+.3*roll,'#fff99e',mint);
    portrait(82,92,.76,-3,'cloud');dress([82,70,.64,-3],[82,114,.62,-2]);
  });
  if(action)for(let i=0;i<3;i++){
    const f=clamp((travel-.2-i*.12)*2.2);
    if(f>0&&f<1)dot(30-26*f,146-10*i,(4.5-i*.7)*Math.sin(Math.PI*f),'#fff5b8',mint,1.5);
  }
}
