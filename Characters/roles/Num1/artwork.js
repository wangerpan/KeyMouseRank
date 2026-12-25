function cap_Num1(){
  const beam=`M42 40L${10-2*motion} ${26-10*motion}Q${8} 44 ${12} ${60+10*motion}Z`;
  shape(beam,gradient(42,40,10,44,'#fff9a8','#ffe56688','#fff49900'),null);
  shape(awake?'M98 20L128 14L102 32Z':'M98 20L124 23L102 32Z','#ff6c5c',navy,2.2);
  shape('M64 31Q82 10 100 31Z',glaze(78,22,22,white,'#fff5a0','#ffb838'),navy,2.6);
  dot(82,12,4,brass,navy,1.8);
  shape('M64 32L37 44Q32 48 39 54L62 54Z',fade(32,54,'#ff9a78','#e04a4a'),navy,2.8);
  disk(41,47,5.5,7.5,glaze(40,45,8,white,'#fff59e','#ffc038'),navy,2);
  const body='M60 32Q82 26 104 32L112 126H52Z';
  shape(body,enamel(74,56,96),navy,3.2);
  layer(body,()=>{
    shape('M48 92Q82 99 116 92V112Q82 119 48 112Z',fade(92,115,'#ff836b','#d94148'),null);
    disk(82,68,23,18,glaze(78,62,26,white,'#fffef4','#e7f4ff'),null);
    icing('M65 44L61 118',3);spot(96,52,3.5,2,18);
  });
  box(54,28,56,9,4,fade(28,37,'#ff8c70','#d13f47'),navy,2.4);
  box(34,124,96,22,10,fade(124,146,'#52c8e8','#2c7ab8','#23427a'),navy,3);
  line('M42 132H122',shine,2.4);
  dot(108,136,7.5,'#ff7261',navy,2.2);dot(108,136,3,snow,navy,1.6);
  gleam(24,42-6*motion,.55+.3*motion,'#fff8a8','#c47a20');
  portrait(82,68,.72,0,'pearl');dress([82,46,.62,0],[82,90,.6,0]);
}
