function cap_Digit4(){
  const dip=Math.sin(Math.PI*clamp(travel/.22));
  const surge=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const dy=4*dip-7*surge-4*lift+thump*2.5;
  const rock=-7*dip+8*surge+swing*.4;
  if(action){
    shape('M18 147Q50 137 82 146Q114 155 144 144Q116 158 82 151Q48 144 18 147Z',fade(138,156,'#d2ffff','#44c9eb'),navy,1.8*action);
    for(const [gx,gy,i] of [[30,36,0],[126,28,1],[62,18,2]]){
      const gf=Math.sin(Math.PI*clamp((travel-.26-i*.08)/.5));
      if(gf>0)gleam(gx,gy-8*gf,.55*gf,honey,cocoa);
    }
  }
  at(82,102+dy,rock,1,()=>{
    p.translate(-82,-102);
    line('M102 15V146',cocoa,7);line('M102 15V146',brass,3.2);
    const billow=7*motion+14*surge+5*lift-4*dip;
    const sail=`M102 16Q${56-billow} ${46-4*motion-4*surge} 20 96Q62 90 102 92Z`;
    shape(sail,glaze(68,48,74,white,snow,'#ffe8c7','#f7c59f'),cocoa,3);
    layer(sail,()=>{
      line('M102 16V94M95 22V92','#d9913b',2.2);
      icing('M89 27Q64 47 36 80',2.8);
    });
    line('M112 32C90 24 74 36 84 46C96 56 116 58 102 70C90 80 68 74 62 66',cocoa,7.2);
    line('M112 32C90 24 74 36 84 46C96 56 116 58 102 70C90 80 68 74 62 66',brass,3.6);
    dot(102,15,4.2,brass,cocoa,1.8);
    const coinArc=Math.sin(Math.PI*clamp((travel-.22)/.58));
    const cx=48-6*coinArc,cy=66-10*motion-46*coinArc;
    at(cx,cy,0,1,()=>{
      p.scale(1-.35*Math.abs(Math.sin(travel*14))*action,1);
      dot(0,0,7.2,brass,cocoa,2);spot(-2,-2,2.4,1.3,0,white);
    });
    shape('M54 68Q46 50 61 52L69 62ZM108 66Q118 49 102 51L94 61Z',fade(50,68,pale,mid),cocoa,2.6);
    const tw=8*Math.sin(travel*24)*action;
    line(`M134 90Q146 ${84-6*motion+tw} 142 ${74-6*motion+tw}Q136 ${72-6*motion+tw} 142 ${80-6*motion+tw}`,cocoa,3);
    const hull='M22 96Q36 74 58 64C76 55 104 57 118 72Q132 82 142 94C144 106 132 112 114 112V140Q114 148 102 148Q90 148 90 140V112H36C20 112 16 104 22 96Z';
    shape(hull,enamel(74,76,94),cocoa,3.2);
    layer(hull,()=>{
      box(39,77,18,5,2.5,cocoa,null);
      shape('M16 102Q80 112 146 101L140 152H18Z','#b8366c44',null);
      disk(82,85,28,22,glaze(76,78,28,white,snow,'#ffd8ea00'),null);
      icing('M62 68Q76 61 94 64M96 116V138',3);
    });
    portrait(82,84,.76,-2,'');disk(82,93,9.7,6.6,'#ff97a5',cocoa,2);for(let x of [78.5,85.5])disk(x,93,1.4,2.6,cocoa,null);dress([82,60,.64,-2],[82,106,.63,-2]);
  });
}
