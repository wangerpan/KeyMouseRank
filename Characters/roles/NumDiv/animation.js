function cap_NumDiv(){
  const dip=Math.sin(Math.PI*clamp(travel/.18));
  const surge=smooth((travel-.15)/.3)*(1-smooth((travel-.74)/.26));
  const rock=-7*dip+9*Math.sin(Math.PI*2*clamp((travel-.16)/.66))*action+swing*.45;
  const slide=6*dip-12*surge-4*lift+thump*3;
  const finBeat=travel>0&&travel<1?7*Math.sin(travel*Math.PI*8):0;
  at(0,-6*motion-10*surge+thump*5,0,1,()=>{
    shape('M12 134Q14 108 38 112Q25 123 48 126Q64 128 60 143Q36 150 12 134Z',fade(110,148,'#d8ffff','#57e2fa','#1f9ed4'),navy,2.5);
    icing('M20 129Q26 119 36 121',2.6);
  });
  bubble(19,105-9*motion-8*surge,4.4+1.4*motion);bubble(31,94-12*motion-10*surge,3+motion);
  at(80,80,40+rock,1,()=>{
    p.translate(0,slide);
    shape(`M-22 18Q-38 ${26+6*motion+finBeat} -28 ${42+4*motion+finBeat}L-18 36Z`,'#ff874d',mint,2.3);
    shape(`M22 18Q38 ${26-6*motion-finBeat} 28 ${42-4*motion-finBeat}L18 36Z`,'#ff874d',mint,2.3);
    const pipe='M-19 -62Q0 -72 19 -62C24 -28 28 2 24 24L19 62Q0 72 -19 62L-24 24C-28 2 -24 -28 -19 -62Z';
    shape(pipe,enamel(-10,-28,96),mint,3.2);
    layer(pipe,()=>{
      shape('M4 -74H30V74H4Z','#0d5c4e38',null);
      shape('M-7 -68H7V68H-7Z','#fff9d6b0',null);
      icing('M-14 -50Q-18 0 -14 50',3.4);
    });
    box(-24,-63,48,11,5,gradient(-24,0,24,0,'#fff7b8','#ffa820','#ffe97d','#d97b1c'),mint,2.4);
    box(-24,52,48,11,5,gradient(-24,0,24,0,'#fff7b8','#ffa820','#ffe97d','#d97b1c'),mint,2.4);
    disk(0,-64,17,5,'#196e68',mint,2);
    if(awake||surge>.08)shape(`M-8 -64Q0 ${-78-6*motion-18*surge} 8 -64Z`,'#a8faff',mint,1.8);
    if(action>.1){
      for(let i=0;i<4;i++){
        const f=clamp((travel-.2-i*.09)*2);
        if(f>0&&f<1)bubble((i-1.5)*11*f,-66-24*f,(4-i*.4)*Math.sin(Math.PI*f));
      }
    }
  });
  at(80,79+slide*.65,rock*.35,1,()=>{
    p.translate(-80,-79);
    shape('M49 79C49 55 111 55 111 79C111 103 49 103 49 79Z',glaze(73,69,36,white,'#fbfff2','#d7ffd8','#8df0ad'),mint,2.5);
    icing('M60 66Q72 58 88 61',2.7);spot(96,65,3.5,1.8,24);
    portrait(80,79,.74,-6,'cat');dress([78,57,.63,-6],[82,101,.63,-6]);
  });
}
