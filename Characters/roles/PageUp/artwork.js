function cap_PageUp(){
  const u=4*motion,dy=-5*motion;
  shape('M14 134Q48 144 80 148Q112 144 146 134L142 142Q112 151 80 153Q48 151 18 142Z',fade(134,153,mid,deep,bottom),navy,2.5);
  const pages=`M80 123Q54 111 22 ${115-u}L16 134Q50 136 80 146Q110 136 144 134L138 ${115-u}Q106 111 80 123Z`;
  shape(pages,fade(112,146,white,snow,'#d9eef2'),navy,2.8);
  line(`M80 123V146M30 ${123-u*.5}Q54 121 71 128M130 ${123-u*.5}Q106 121 89 128`,'#78b2c4',2.1);
  line('M22 130Q52 131 74 139M138 130Q108 131 86 139','#a8d2de',1.8);
  line(`M80 ${105+dy}Q58 ${116+dy*.4} 78 125Q98 132 108 ${126-u}`,navy,2.6);
  for(const [x,y,a,c] of [[68,116+dy*.5,-18,'#ff9478'],[88,127,16,honey],[105,127-u,-12,'#ff85b3']]){
    at(x,y,a+14*motion,1,()=>shape('M-7 -4L0 0L-7 4ZM7 -4L0 0L7 4Z',c,navy,1.8));
  }
  const kite=`M80 ${14+dy}Q108 ${37+dy} 127 ${61+dy}Q105 ${87+dy} 80 ${106+dy}Q55 ${87+dy} 33 ${61+dy}Q52 ${37+dy} 80 ${14+dy}Z`;
  shape(kite,enamel(64,34+dy,86),navy,3.2);
  layer(kite,()=>{
    shape(`M80 ${14+dy}L128 ${61+dy}L80 ${61+dy}ZM80 ${61+dy}L32 ${61+dy}L80 ${107+dy}Z`,'#ffffff42',null);
    line(`M80 ${15+dy}V${105+dy}M34 ${61+dy}H126`,'#146b7866',2.2);
    disk(80,66+dy,26,21,glaze(78,61+dy,28,white,snow,'#dffef8'),null);
    icing(`M47 ${54+dy}Q61 ${34+dy} 78 ${21+dy}`,3.2);spot(96,38+dy,4.5,2,38);
  });
  line(`M22 ${76+dy}Q18 ${58+dy} 26 ${44+dy}M138 ${76+dy}Q142 ${58+dy} 134 ${44+dy}`,'#8cece0',2.4);
  gleam(122,26+dy,.65+.22*motion,'#fff5a8',navy);gleam(36,30+dy,.48+.18*motion,white,navy);
  portrait(80,66+dy,.75,2,'pearl');dress([80,44+dy,.64,2],[80,88+dy,.63,2]);
}
