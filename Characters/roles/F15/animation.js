function cap_F15(){
  const hug=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const rock=Math.sin(Math.PI*2*clamp((travel-.18)/.5))*Math.sin(Math.PI*clamp((travel-.18)/.5));
  const pour=Math.sin(Math.PI*clamp((travel-.2)/.54));
  const nod=Math.sin(Math.PI*clamp((travel-.58)/.34));
  const bodyTilt=10*rock+swing*.2;
  at(112,126,-12*motion-18*hug+14*rock+swing*.5,1,()=>{
    shape('M-2 6C24 12 39 -8 33 -26C27 -40 11 -28 13 -12C13 -4 4 -2 -4 -6Z',fade(-28,12,pale,mid,deep,bottom),cocoa,2.8);
    icing('M25 -22Q28 -11 19 -2',2.4);
  });
  at(80,104,bodyTilt,1,()=>{
    p.translate(-80,-104);
    for(const x of [42,118]){
      line(`M${x} 72V136`,cocoa,6.5);line(`M${x} 72V136`,brass,3);
      dot(x,72,5,brass,cocoa,2);dot(x,136,5,brass,cocoa,2);
    }
    const glass='M48 74Q48 96 74 104Q48 112 48 136H112Q112 112 86 104Q112 96 112 74Z';
    shape(glass,glaze(66,112,56,white,'#e4ffff','#99e2f5','#67b4db'),navy,2.6);
    layer(glass,()=>{
      shape(`M54 ${88+3*pour}Q80 ${96+2*pour} 106 ${88+3*pour}L80 104Z`,fade(88,104,'#fff2a6','#f5b13b'),null);
      line('M80 102V124','#ffd95e',2.6+1.4*motion+2.2*pour);
      shape(`M46 138Q80 ${112-4*motion-6*pour} 114 138Z`,fade(114,138,'#fff4a3','#f2aa36','#cc7624'),'#b06424',1.6);
      icing('M55 114Q54 124 60 130M56 80Q56 88 64 94',2.4);
      dot(76,114-6*motion+8*pour,1.8,white,null);dot(85,118-8*motion+6*pour,1.5,'#fff6a6',null);
    });
    box(34,135,92,12,6,brass,cocoa,2.7);line('M42 139H118',snow,2);
    mirror(()=>{
      at(59,97,18-10*hug,1,()=>{
        disk(0,0,11,7.5,fade(-7,8,pale,mid,deep),cocoa,2.4);
        line('M-4 2L-4 5M1 2L1 5',cocoa,1.5);
      });
    });
  });
  const headY=66+4*nod-lift*2+thump*3,headTilt=3*motion-7*hug+8*rock+9*nod;
  at(80,headY,headTilt,1,()=>{
    for(const s of [-1,1]){
      dot(28*s,-22,11,fade(-32,-12,pale,mid,deep),cocoa,2.6);
      dot(28*s,-22,5.5,'#ffa8a8',null);
    }
    const head='M-40 2C-40 -30 40 -30 40 2C40 28 -40 28 -40 2Z';
    shape(head,enamel(-18,-18,66),cocoa,3.2);
    layer(head,()=>{
      disk(0,4,32,23,glaze(-2,-2,36,white,'#fff9e8','#ffe3ba'),null);
      icing('M-26 -14Q-14 -24 4 -22',3.2);spot(18,-18,4,2,15);
    });
    line('M-34 4L-46 2M-33 10L-45 13M34 4L46 2M33 10L45 13',cocoa,2);
  });
  if(nod>.12){
    bubble(118,34-12*nod,4.5*nod);
    gleam(128,22-10*nod,.45*nod,honey,cocoa);
  }
  portrait(80,headY,.78,headTilt,'cloud');dress([80,headY-22,.64,headTilt],[80,headY+22,.63,headTilt]);
}
