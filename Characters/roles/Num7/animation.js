function cap_Num7(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.22)):0;
  const hoist=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.76))):0;
  const sway=action?16*Math.sin(Math.PI*3*clamp((travel-.18)/.76))*hoist:0;
  const boomDeg=-4*prep+6*hoist;
  const cableLen=44-18*motion+12*prep-22*hoist+thump*4;
  at(72,138,boomDeg,1,()=>{
    p.translate(-72,-138);
    at(32,44,-8+16*motion+sway+swing*1.2,1,()=>{
      line(`M0 0V${cableLen}`,ink,2.6);
      line(`M-4 ${cableLen}Q0 ${cableLen+10} 6 ${cableLen+4}`,brass,3.2);
      box(-10,cableLen+7,20,16,4,fade(cableLen+7,cableLen+23,'#fff39e','#ffaa38'),cocoa,2.2);
      line(`M-10 ${cableLen+15}H10M0 ${cableLen+7}V${cableLen+23}`,'#c95c28',1.7);
      if(hoist>.2)gleam(-14,cableLen+4,.48*hoist,'#fff9a8',cocoa);
    });
    const body='M20 28Q20 16 32 16H126C140 16 144 30 136 44L84 142Q78 150 64 148H52Q42 146 48 134L94 46H32Q20 46 20 34Z';
    shape(body,enamel(82,36,116),cocoa,3.2);
    layer(body,()=>{
      line('M36 44L52 18L68 44L84 18L100 44L118 20L106 60L76 116','#ffe066',3.2);
      shape('M18 16H38V48H18Z','#ffd24d',null);
      line('M22 18L36 32M20 30L34 44',ink,3.4);
      icing('M42 22H122M126 42L82 128',3);
    });
    at(98,74,-5,1,()=>{
      box(-25,-21,50,42,13,fade(-21,21,pale,mid,deep),cocoa,2.8);
      box(-21,-17,42,34,10,glaze(-6,-6,30,white,'#f2fcff','#bfeaff'),navy,2);
    });
    portrait(98,74,.73,-5,'peak');dress([96,52,.62,-5],[96,96,.6,-5]);
  });
  box(40,134+thump*2,52,16,8,fade(134,150,'#52506b','#29273d'),ink,2.6);
  for(const x of [50,66,82])dot(x,142+thump*2,4.2,brass,ink,1.7);
}
