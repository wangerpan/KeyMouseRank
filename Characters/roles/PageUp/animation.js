function cap_PageUp(){
  const dip=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const soar=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const u=4*motion-3*dip+16*soar-thump*4;
  const dy=-5*motion+8*dip-26*soar+thump*3-lift*5;
  const kiteTilt=-7*dip+10*Math.sin(travel*Math.PI*3)*action+swing*.45;
  shape('M14 134Q48 144 80 148Q112 144 146 134L142 142Q112 151 80 153Q48 151 18 142Z',fade(134,153,mid,deep,bottom),navy,2.5);
  const pages=`M80 123Q54 111 22 ${115-u}L16 134Q50 136 80 146Q110 136 144 134L138 ${115-u}Q106 111 80 123Z`;
  shape(pages,fade(112,146,white,snow,'#d9eef2'),navy,2.8);
  line(`M80 123V146M30 ${123-u*.5}Q54 121 71 128M130 ${123-u*.5}Q106 121 89 128`,'#78b2c4',2.1);
  line('M22 130Q52 131 74 139M138 130Q108 131 86 139','#a8d2de',1.8);
  if(action){
    const flip=smooth((travel-.24)/.46);
    if(flip>0&&flip<1){
      const px=24+112*flip,py=115-24*Math.sin(Math.PI*flip);
      shape(`M80 123Q${(80+px)*.5} ${py-8} ${px} ${py}L${px-4} ${py+16}Q80 136 80 146Z`,fade(py,146,white,'#e8f8fc'),navy,2.2);
    }
    for(let i=0;i<3;i++){
      const f=clamp((travel-.2-i*.1)*1.8);
      if(f>0&&f<1)gleam(42+i*38,34-42*f,.65*Math.sin(Math.PI*f),i%2?white:'#fff5a8',navy);
    }
  }
  line(`M80 ${105+dy}Q58 ${116+dy*.4} 78 125Q98 132 108 ${126-u}`,navy,2.6);
  for(const [x,y,a,c] of [[68,116+dy*.5,-18,'#ff9478'],[88,127,16,honey],[105,127-u,-12,'#ff85b3']]){
    at(x,y,a+14*motion+24*Math.sin(travel*Math.PI*5)*action,1,()=>shape('M-7 -4L0 0L-7 4ZM7 -4L0 0L7 4Z',c,navy,1.8));
  }
  at(80,61+dy,kiteTilt,1,()=>{
    p.translate(-80,-61);
    const kite='M80 14Q108 37 127 61Q105 87 80 106Q55 87 33 61Q52 37 80 14Z';
    shape(kite,enamel(64,34,86),navy,3.2);
    layer(kite,()=>{
      shape('M80 14L128 61L80 61ZM80 61L32 61L80 107Z','#ffffff42',null);
      line('M80 15V105M34 61H126','#146b7866',2.2);
      disk(80,66,26,21,glaze(78,61,28,white,snow,'#dffef8'),null);
      icing('M47 54Q61 34 78 21',3.2);spot(96,38,4.5,2,38);
    });
    line('M22 76Q18 58 26 44M138 76Q142 58 134 44','#8cece0',2.4);
    gleam(122,26,.65+.22*motion,'#fff5a8',navy);gleam(36,30,.48+.18*motion,white,navy);
    portrait(80,66,.75,2,'pearl');dress([80,44,.64,2],[80,88,.63,2]);
  });
}
