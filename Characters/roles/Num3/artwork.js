function cap_Num3(){
  const dy=-3*motion;
  shape(`M44 ${76+dy}L${14-4*motion} ${68+dy}Q${10} ${78+dy} ${16-4*motion} ${88+dy}Z`,gradient(44,76,12,76,'#fff5a8','#6ff2ff','#6ff2ff22'),null);
  at(0,dy,0,1,()=>{
    const body='M44 36C56 10 136 14 136 54Q136 74 114 80C144 88 144 146 86 148C52 149 34 136 36 124Q40 112 76 112Q94 112 94 100Q94 90 66 88Q40 88 40 78Q40 68 62 66Q70 50 48 48Q38 46 44 36Z';
    shape(body,enamel(88,52,102),mint,3.2);
    layer(body,()=>{
      shape('M34 130Q88 122 144 130V152H34Z',fade(128,150,'#2e5466','#1d2f45'),null);
      line('M56 132V148M78 131V148M100 131V148M122 132V148','#6ef2c4',2.2);
      disk(96,63,28,21,glaze(92,56,30,white,'#effff4','#bdf5dc'),null);
      line('M46 42Q86 24 126 42','#ff9944',4.2);
      icing('M62 24Q96 18 120 34M124 96Q134 110 124 124',3.2);
    });
    box(30,70,22,16,7,fade(70,86,'#ffbe4d','#e8652c'),mint,2.4);
    dot(36,78,4.5,'#fff9b0',mint,1.7);
    at(106,112,50*motion,1,()=>{
      dot(0,0,13,glaze(-3,-3,14,'#d9ffff','#4ec4d9','#226380'),mint,2.4);
      line('M-9 0H9M0 -9V9',snow,2.4);dot(0,0,4,brass,mint,1.6);
    });
  });
  bubble(18,128-10*motion,3.8);if(awake)gleam(24,52-6*motion,.55,'#fff58c',mint);
  portrait(96,63+dy,.75,-4,'peak');dress([96,41+dy,.62,-4],[96,85+dy,.62,-3]);
}
