function cap_F11(){
  const tuck=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const jump=Math.sin(Math.PI*clamp((travel-.16)/.58));
  const brace=Math.sin(Math.PI*clamp((travel-.42)/.44));
  const spread=6*motion-7*tuck+18*jump+lift*5;
  const kx=1+.07*tuck-.04*jump-thump*.04,ky=2-kx;
  at(80,80-6*jump+thump*3,swing*.35,1,()=>{
    p.scale(kx,ky);p.translate(-80,-80);
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      const x1=80+sx*20,y1=80+sy*18,x2=80+sx*(44+spread),y2=80+sy*(42+spread);
      line(`M${x1} ${y1}Q${80+sx*34} ${80+sy*26} ${x2} ${y2}`,navy,14.5);
      line(`M${x1} ${y1}Q${80+sx*34} ${80+sy*26} ${x2} ${y2}`,mid,8.5);
      at(x2,y2,0,1,()=>{
        p.scale(sx,sy);
        shape('M-8 13L13 13Q19 13 19 7L19 -13Q19 -19 11 -15L6 -7L6 3L-6 3Q-14 3 -8 13Z',fade(-16,15,'#fff49e','#ffc23b','#f07d2c'),cocoa,2.6);
        icing('M13 -10V6M-2 9H11',2.2);
        dot(-2,-1,6.5,fade(-6,6,'#ff9cb0','#e63e65'),navy,2.1);
      });
    }
    const hull='M44 82C42 46 60 36 80 36C100 36 118 46 116 82C115 114 98 126 80 126C62 126 45 114 44 82Z';
    shape(hull,enamel(62,52,72),navy,3.2);
    layer(hull,()=>{
      shape('M42 98L80 126L118 98V130H42Z',fade(98,128,'#ff7898','#d6315e'),null);
      shape('M80 100L91 112L80 124L69 112Z',brass,navy,1.8);
      icing('M52 54Q60 42 76 41',3.4);spot(94,45,4,2,18);
    });
    disk(80,78,31,27,glaze(74,70,36,white,snow,'#e6f8ff'),navy,2.1);
    portrait(80,78,.77,3*motion,'');dress([80,56,.65,3*motion],[80,100,.63,0]);
  });
  if(awake||brace>.08){
    for(const [x,y] of [[24,80],[136,80],[80,18],[80,142]])gleam(x,y,.55+.25*motion+.32*brace,honey,navy);
  }
  if(brace>.14)for(const [x,y] of [[18,22],[142,22],[18,138],[142,138]])star(x,y,.56*brace,white,navy);
}
