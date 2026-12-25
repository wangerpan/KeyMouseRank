function cap_Home(){
  const tuck=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const pop=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const dy=5*tuck-4*pop+thump*4-lift*3;
  const roofDy=4*tuck-10*pop-thump*5;
  const tilt=4.5*Math.sin(travel*Math.PI*3)*action+swing*.28;
  const chuff=1-.12*tuck+.16*pop;
  at(80,90+dy,tilt,1,()=>{
    p.translate(-80,-90);
    dot(115+3*motion,15-3*motion,4.5+motion,snow,'#a6b5c9',1.8);if(awake)dot(126,12,3.2,white,'#a6b5c9',1.5);
    if(action){
      for(let i=0;i<4;i++){
        const f=clamp((travel-.18-i*.1)*1.7);
        if(f>0&&f<1){
          const sx=115+10*Math.sin(f*4+i)+i*3,sy=20+roofDy-48*f;
          dot(sx,sy,(4+i*.8)*Math.sin(Math.PI*f),snow,'#a6b5c9',1.6);
        }
      }
      gleam(80,46+roofDy,.75*pop,'#fff8c4',cocoa);
    }
    at(115,54+roofDy,0,1,()=>{
      p.scale(1,chuff);
      p.translate(-115,-54);
      box(106,26,18,28,4,fade(26,54,'#ff9a73','#d65245','#872a3b'),cocoa,2.7);box(103,22,24,8,3,'#ffb88c',cocoa,2.3);
    });
    shape('M124 114Q141 111 143 121Q134 127 123 123Z',fade(112,126,pale,mid,deep),mint,2.6);
    mirror(()=>at(48,131,4*motion+14*pop+lift*12,1,()=>{
      shape('M-16 -10H14V8Q14 15 6 15H-16Q-23 15 -21 4Q-20 -10 -16 -10Z',fade(-8,15,pale,mid,deep),mint,2.8);
      line('M-13 9V14M-6 10V14',mint,2.1);icing('M-13 -4H5',2.3);
    }));
    const house='M32 70H128V121Q128 134 114 134H46Q32 134 32 121Z';
    shape(house,fade(68,134,'#fffef4','#ffefd0','#f0c98d'),cocoa,3);
    layer(house,()=>{shape('M46 134V84Q46 66 80 66Q114 66 114 84V134Z',glaze(80,92,42,white,snow,'#fff6de'),'#c98650',2.2);line('M32 76H128','#9c4b3938',6)});
    at(0,roofDy,0,1,()=>{
      const roof='M75 21Q80 16 85 21L144 67Q150 73 141 75H19Q10 73 16 67Z';
      shape(roof,enamel(62,32,102),mint,3.2);
      layer(roof,()=>{
        shape('M80 16L152 76H80Z','#17473e30',null);
        line('M52 46Q66 54 80 46Q94 54 108 46M32 62Q48 70 64 62Q80 70 96 62Q112 70 128 62','#fff4bd88',2.6);
        line('M16 71H144','#ffd982',4.2);icing('M32 58L74 25',3.2);
      });
      dot(80,46,9.5,fade(37,55,'#fff7b8','#ffba42'),cocoa,2.3);line('M80 37V55M71 46H89',cocoa,1.7);
    });
    at(27,104,-14-28*motion+14*tuck-34*pop,1,()=>{shape('M-9 -6Q-15 6 -2 11Q11 10 9 -4Q4 -12 -9 -6Z',fade(-8,11,pale,mid,deep),mint,2.6);icing('M-6 -2L1 -4',2)});
    portrait(80,87,.76,0,'cloud');dress([80,65,.64],[80,109,.64]);
  });
}
