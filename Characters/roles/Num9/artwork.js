function cap_Num9(){
  for(const s of [-1,1]){
    at(80+s*48,54,s*12*motion,1,()=>{
      box(s>0?-2:-20,-10,22,20,4,fade(-10,10,'#fff3a8','#f5a631'),navy,2.3);
      line(s>0?'M5 -9V9M12 -9V9':'M-6 -9V9M-13 -9V9','#b86020',1.7);
    });
  }
  const body='M80 18C116 18 134 42 132 76C130 116 112 146 72 146C54 146 42 140 38 132Q34 122 44 118Q54 116 62 122Q84 130 98 110Q106 98 106 86C94 94 74 96 58 90C36 82 32 58 38 40C46 24 62 18 80 18Z';
  shape(body,enamel(66,44,108),navy,3.2);
  layer(body,()=>{
    shape('M102 88Q114 120 62 138L84 150Q134 138 136 82Z','#1b3b8048',null);
    icing('M50 32Q70 20 98 26M122 82Q118 116 94 132',3.2);
    for(const [x,y] of [[116,60],[116,96],[92,130]])dot(x,y,3,'#ff7eb6',navy,1.5);
  });
  at(44,128,-10+14*motion,1,()=>{
    shape('M6 -12Q-12 -10 -12 0Q-12 10 6 12Z',fade(-12,12,'#fff3a6','#ffa834'),navy,2.4);
    dot(-14,0,3.6,'#ff6b9e',navy,1.8);
    line(`M${-18-2*motion} -6Q${-23-3*motion} 0 ${-18-2*motion} 6`,'#6ff7ff',2.4);
    if(awake)line(`M${-23-3*motion} -10Q${-29-4*motion} 0 ${-23-3*motion} 10`,'#ffe870',2.2);
  });
  disk(78,60,31,24,glaze(70,50,34,white,'#f2feff','#bfefff'),navy,2.4);
  gleam(118,30-6*motion,.58+.25*motion,'#fff8a6',navy);
  portrait(78,60,.77,4,'bee');dress([78,38,.64,4],[78,82,.62,4]);
}
