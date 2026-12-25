function cap_NumDot(){
  const bob=Math.sin(Math.PI*clamp(travel/.18));
  const dive=smooth((travel-.16)/.32)*(1-smooth((travel-.74)/.26));
  const dy=-8*bob+17*dive-4*lift+thump*4;
  const roll=8*Math.sin(Math.PI*2*clamp((travel-.16)/.64))*action+swing*.45;
  const kick=travel>0&&travel<1?38*Math.sin(travel*Math.PI*7):0;
  at(80,86+dy,roll,1,()=>{
    p.translate(-80,-86);
    line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,navy,8.5);
    line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,brass,4.2);
    bubble(124,15-3*motion,3.2+motion);bubble(142,29-8*motion,4.2+1.4*motion);
    mirror(()=>{
      at(30,104,16-34*motion+kick+18*lift,1,()=>{shape('M2 -7Q-14 -12 -18 2Q-12 13 4 7Z',fade(-10,11,'#ffc299','#ff786e'),navy,2.5);icing('M-11 -3L-4 -4',2);});
      at(61,134,-kick*.35,1,()=>{p.translate(-61,-134);box(50,127,23,14,7,brass,navy,2.5);});
    });
    const hull='M30 86C30 53 51 36 80 36C109 36 130 53 130 86C130 119 109 136 80 136C51 136 30 119 30 86Z';
    shape(hull,enamel(62,58,82),navy,3.3);
    layer(hull,()=>{
      shape('M24 106Q80 124 136 106V142H24Z','#163b6345',null);
      shape('M34 62Q58 38 96 42Q68 48 48 76Z','#ffffff6e',null);
      icing('M40 66Q52 44 76 42',3.6);
      spot(96,46,5.5,2.5,22);
    });
    if(dive>.08)dot(80,86,39+8*dive,null,'#a8f8ff',2.2*dive);
    dot(80,86,37,brass,navy,2.7);
    for(const a of [0,45,90,135,180,225,270,315])at(80,86,a,1,()=>dot(33.5,0,1.9,snow,navy,1.1));
    dot(80,86,29.5,glaze(71,74,34,white,'#f7ffff','#dcf8ff','#9ee6f7'),navy,2.4);
    icing('M58 75Q65 62 82 61',3);spot(93,66,4,2,28);
    if(awake)bubble(22,68-12*motion,3.8+1.5*motion);
    portrait(80,85,.77,0,'fish');dress([80,62,.65,0],[80,107,.65,0]);
  });
  if(action>.08){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.15-i*.09)*1.9);
      if(f>0&&f<1)bubble(127+6*Math.sin(6*f+i),20+dy-44*f,(5.2-i*.5)*Math.sin(Math.PI*f));
    }
  }
}
