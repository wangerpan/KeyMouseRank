function cap_Down(){
  const hopUp=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const glide=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const land=smooth((travel-.58)/.14)*(1-smooth((travel-.76)/.24));
  const dy=-14*hopUp+9*glide+5*land+thump*4-lift*4;
  const dx=6*Math.sin(travel*Math.PI*3)*action;
  const tilt=9*Math.sin(travel*Math.PI*3)*action+swing*.45;
  const rotorSx=Math.cos(travel*Math.PI*6*glide);
  const armAng=-12-26*motion-24*hopUp-20*glide+lift*14;
  const bootAng=5*motion+14*hopUp-12*land-thump*10;
  line(`M44 ${26+dy*.3}Q40 ${36+dy*.3} 44 ${46+dy*.3}M116 ${26+dy*.3}Q120 ${36+dy*.3} 116 ${46+dy*.3}`,'#ffbfd0',2.4);
  if(action){
    mirror(()=>{
      const puf=clamp((travel-.52)*2.1);
      if(puf>0&&puf<1){
        line(`M${60-36*puf} ${148-8*Math.sin(Math.PI*puf)}Q${44-34*puf} 155 ${30-32*puf} 147`,'#ffbfd0',2.5*Math.sin(Math.PI*puf));
        gleam(42-26*puf,138-12*puf,.55*Math.sin(Math.PI*puf),'#fff0a6','#99284b');
      }
    });
  }
  at(80+dx,82+dy,tilt,1,()=>{
    p.translate(-80,-82);
    at(80,62,8*motion-18*hopUp,1,()=>{
      p.scale(rotorSx,1);
      const wing='M-15 2C-22 -22 -18 -47 0 -50C19 -53 23 -26 15 2Z';
      shape(wing,enamel(-6,-30,56),'#6b1939',3);
      layer(wing,()=>{
        shape('M-20 -18Q0 -28 20 -18L18 4H-18Z','#ffe9b088',null);
        line('M0 -44V0M0 -34L-11 -22M0 -24L11 -13M0 -14L-10 -5','#99284b',1.9);
        icing('M-11 -36Q-6 -45 6 -44',2.8);
      });
    });
    mirror(()=>at(44,80,armAng,1,()=>shape('M0 0Q-14 -7 -16 5Q-10 14 2 7Z',fade(-6,12,pale,mid,deep),'#6b1939',2.4)));
    const pod='M47 76C47 52 113 52 113 76C113 103 100 112 80 112C60 112 47 103 47 76Z';
    shape(pod,enamel(68,66,58),'#6b1939',3.2);
    layer(pod,()=>{disk(80,82,27,23,glaze(78,76,29,white,snow,'#ffebd6'),null);icing('M55 68Q62 59 75 58',3)});
    mirror(()=>at(78,104,bootAng,1,()=>{
      shape('M-53 -10Q-58 -20 -42 -18L-4 -3L0 44Q-28 29 -53 -10Z',fade(-18,44,'#fff0a6','#ffad42','#db6532'),'#6b1939',3);
      shape('M-46 -13L-28 -6L-32 4Q-42 -2 -46 -13Z','#fff9dc',null);
      line('M-34 2L-23 7M-24 14L-13 18M-15 26L-6 29','#8b2b36',2.1);icing('M-46 -14L-12 -1',2.6);
    }));
    portrait(80,78,.77,0,'bee');dress([80,56,.64],[80,100,.63]);
  });
}
