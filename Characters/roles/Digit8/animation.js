function cap_Digit8(){
  const tuck=Math.sin(Math.PI*clamp(travel/.22));
  const pop=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const dy=5*tuck-14*pop-4*lift+thump*2.5;
  const sx=1+.05*tuck-.03*pop,sy=1-.06*tuck+.05*pop;
  const spin=360*smooth(clamp((travel-.22)/.52));
  at(80,90+dy,7*Math.sin(travel*14)*action+swing*.3,1,()=>{
    p.scale(sx,sy);p.translate(-80,-90);
    for(const a of [-35,0,35,145,180,215]){
      const wave=(a<90?-22:22)*pop+(a<90?14:-14)*tuck+10*Math.sin(travel*20+a)*action+(a<90?-1:1)*swing*.35;
      at(80,105,a+(a<90?-5:5)*motion+wave,.96+.1*pop,()=>{
        shape('M23 -11Q42 -6 56 -12Q72 -19 68 -5Q64 13 26 12Z',fade(-10,10,pale,mid,deep),navy,2.7);
        dot(50,0,3.7,'#ffe98a',navy,1.4);dot(59,-3,2.6,'#fff2c4',navy,1.3);
      });
    }
    const body='M80 18C108 18 122 36 118 62C116 74 106 79 102 83C118 89 128 104 124 124C120 142 102 149 80 149C58 149 40 142 36 124C32 104 42 89 58 83C54 79 44 74 42 62C38 36 52 18 80 18Z';
    shape(body,enamel(66,46,110),navy,3.2);
    layer(body,()=>{
      disk(80,62,31,25,glaze(74,54,32,white,'#eaffff','#9cecff00'),null);
      dot(80,117,22,glaze(74,110,26,'#fff8c4','#ffcb6b','#ff7d6b'),navy,2.2);
      at(80,117,spin,1+.25*pop,()=>star(0,0,1.15,'#fffdf0',navy));
      icing('M52 44Q58 28 76 26M46 110Q48 97 58 93',3.2);spot(94,31,4.5,2,18);
    });
    portrait(80,61,.77,0,'bee');dress([80,38,.64,0],[80,84,.63,0]);
  });
  if(action){
    for(const [sx2,sy2,i] of [[18,32,0],[142,36,1],[20,126,2],[140,128,3]]){
      const f=Math.sin(Math.PI*clamp((travel-.26-i*.05)/.5));
      if(f>0)star(sx2,sy2,.45*f,honey,navy);
    }
  }
  bubble(28,46-8*motion-10*pop,4.5+1.5*motion);bubble(134,54-10*motion-12*pop,3.8+1.5*motion);
  gleam(128,28-6*motion-8*pop,.55+.24*motion+.2*action,honey,navy);
}
