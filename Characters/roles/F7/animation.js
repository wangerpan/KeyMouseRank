function cap_F7(){
  const prep=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const swoop=Math.sin(Math.PI*clamp((travel-.18)/.5));
  const sweep=Math.sin(Math.PI*2*clamp((travel-.2)/.48))*swoop;
  const mark=smooth(clamp((travel-.28)/.3))*(1-smooth(clamp((travel-.8)/.2)));
  const approve=Math.sin(Math.PI*clamp((travel-.58)/.34));
  const birdY=-6*prep+7*swoop-8*approve-lift*3+thump*3;
  const birdTilt=-9*prep+8*sweep-4*approve+swing*.25;
  at(80,134,12*motion+18*sweep+swing*.5,1,()=>shape('M-5 0H5V19L0 14L-5 19Z',fade(0,19,'#ff7a8a','#b52b4a'),plum,2));
  shape('M12 118Q46 106 80 124Q114 106 148 118L142 138Q110 128 80 142Q50 128 18 138Z',fade(112,142,'#8f4a6b','#4f2447'),ink,2.9);
  shape('M17 110Q48 96 80 116Q112 96 143 110L138 130Q109 118 80 134Q51 118 22 130Z',fade(100,134,white,snow,'#f5dec0'),cocoa,2.6);
  line('M29 115Q49 109 67 118M27 122Q48 116 66 125M94 118Q112 109 131 115M95 125Q113 116 133 122','#c49a7c',1.9);
  line('M113 118L117 122L126 111','#e83b55',2.6+1.1*mark);
  if(mark>.15)line(`M36 117L${36+4*mark} ${117+4*mark}L${36+13*mark} ${117-7*mark}`,'#e83b55',2.5);
  at(76,78+birdY,birdTilt,1,()=>{
    p.translate(-76,-78);
    at(102,86,-15*motion-22*prep+34*sweep+swing*.4,1,()=>{
      shape('M-4 8C16 -14 34 -42 42 -68C48 -46 38 -14 16 4Q6 12 -4 8Z',fade(-68,10,white,snow,'#ffe8b8'),cocoa,2.6);
      shape('M34 -46L42 -68Q45 -57 41 -44Z',ink,null);
      line('M-6 12Q18 -18 40 -62','#d19552',2.1);line('M21 -26L30 -24M27 -39L35 -37',cocoa,1.8);
      icing('M12 -22Q24 -40 33 -56',2.2);
    });
    shape('M42 84L17 75Q13 85 26 93L19 99Q33 104 44 96Z',fade(75,103,mid,deep,bottom),mint,2.6);
    const bird='M38 74C38 38 61 32 77 32C94 32 113 40 113 76C113 107 95 117 76 117C55 117 38 106 38 74Z';
    shape(bird,enamel(58,46,84),mint,3.2);
    layer(bird,()=>{shape('M34 94Q76 112 118 94L116 122H34Z','#115c4c40',null);icing('M47 54Q55 39 74 39',3.4);spot(91,43,4.5,2,18)});
    disk(76,71,28,25,glaze(68,62,32,white,snow,'#f6ffd9',pale),mint,2.3);
    at(44,82,22*approve,1,()=>{
      p.translate(-44,-82);
      shape('M44 74Q27 78 30 96Q44 103 50 88Z',fade(74,102,pale,mid,deep),mint,2.4);
    });
    line('M66 115L63 121M70 115L70 121M86 115L86 121M90 115L93 121',cocoa,2.7);
    portrait(76,68,.77,-3,'fish');dress([75,46,.66,-3],[76,90,.64,-2]);
  });
  if(awake||approve>.1){
    gleam(128,96-10*motion-14*approve,.75+.25*motion+.35*approve,honey,cocoa);
    if(approve>.15)star(44,104-12*approve,.58*approve,honey,cocoa);
  }
}
