function cap_NumDiv(){
  at(0,-6*motion,0,1,()=>{
    shape('M12 134Q14 108 38 112Q25 123 48 126Q64 128 60 143Q36 150 12 134Z',fade(110,148,'#d8ffff','#57e2fa','#1f9ed4'),navy,2.5);
    icing('M20 129Q26 119 36 121',2.6);
  });
  bubble(19,105-9*motion,4.4+1.4*motion);bubble(31,94-12*motion,3+motion);
  at(80,80,40,1,()=>{
    shape(`M-22 18Q-38 ${26+6*motion} -28 ${42+4*motion}L-18 36Z`,'#ff874d',mint,2.3);
    shape(`M22 18Q38 ${26-6*motion} 28 ${42-4*motion}L18 36Z`,'#ff874d',mint,2.3);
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
    if(awake)shape(`M-8 -64Q0 ${-78-6*motion} 8 -64Z`,'#a8faff',mint,1.8);
  });
  shape('M49 79C49 55 111 55 111 79C111 103 49 103 49 79Z',glaze(73,69,36,white,'#fbfff2','#d7ffd8','#8df0ad'),mint,2.5);
  icing('M60 66Q72 58 88 61',2.7);spot(96,65,3.5,1.8,24);
  portrait(80,79,.74,-6,'cat');dress([78,57,.63,-6],[82,101,.63,-6]);
}
