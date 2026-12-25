function cap_Num1(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const sweep=action?Math.sin(Math.PI*smooth(clamp((travel-.16)/.8))):0;
  const armDeg=10*prep-26*sweep+swing*.45;
  const leanDeg=4*prep-3*sweep;
  const stretch=action?.05*sweep-.03*prep:0;
  at(82,126,leanDeg,1,()=>{
    p.scale(1-stretch*.7,1+stretch);
    p.translate(-82,-126);
    at(62,46,armDeg,1,()=>{
      p.translate(-62,-46);
      const bLen=32+24*sweep;
      const beam=`M42 40L${42-bLen-2*motion} ${26-10*motion-8*sweep}Q${36-bLen} 44 ${40-bLen} ${60+10*motion+8*sweep}Z`;
      shape(beam,gradient(42,40,42-bLen,44,'#fff9a8','#ffe56699','#fff49900'),null);
      shape('M64 32L37 44Q32 48 39 54L62 54Z',fade(32,54,'#ff9a78','#e04a4a'),navy,2.8);
      disk(41,47,5.5,7.5,glaze(40,45,8,white,'#fff59e','#ffc038'),navy,2);
      gleam(24-10*sweep,42-6*motion,.55+.3*motion+.4*sweep,'#fff8a8','#c47a20');
    });
    const flagY=14-4*sweep+swing*.18;
    shape(awake||sweep>.15?`M98 20L128 ${flagY}L102 32Z`:'M98 20L124 23L102 32Z','#ff6c5c',navy,2.2);
    shape('M64 31Q82 10 100 31Z',glaze(78,22,22,white,'#fff5a0','#ffb838'),navy,2.6);
    dot(82,12,4,brass,navy,1.8);
    if(sweep>.15)gleam(82,10,.55*sweep,'#fff9b8','#c47a20');
    const body='M60 32Q82 26 104 32L112 126H52Z';
    shape(body,enamel(74,56,96),navy,3.2);
    layer(body,()=>{
      shape('M48 92Q82 99 116 92V112Q82 119 48 112Z',fade(92,115,'#ff836b','#d94148'),null);
      disk(82,68,23,18,glaze(78,62,26,white,'#fffef4','#e7f4ff'),null);
      icing('M65 44L61 118',3);spot(96,52,3.5,2,18);
    });
    box(54,28,56,9,4,fade(28,37,'#ff8c70','#d13f47'),navy,2.4);
    portrait(82,68,.72,0,'pearl');dress([82,46,.62,0],[82,90,.6,0]);
  });
  at(82,135,thump*2,1,()=>{
    p.translate(-82,-135);
    box(34,124+thump*2.5,96,22,10,fade(124,146,'#52c8e8','#2c7ab8','#23427a'),navy,3);
    line(`M42 ${132+thump*2.5}H122`,shine,2.4);
    dot(108,136+thump*1.5,7.5,'#ff7261',navy,2.2);dot(108,136+thump*1.5,3,snow,navy,1.6);
  });
}
