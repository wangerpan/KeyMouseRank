function lucky(){
   const tuck=smooth(travel/.2)*(1-smooth((travel-.2)/.12));
   const bloom=smooth((travel-.2)/.26)*(1-smooth((travel-.72)/.28));
   const hopY=4*tuck-8*bloom+thump*3;
   const knot='M55 55H34C3 55 4 13 34 13Q55 13 55 34V126Q55 147 34 147C4 147 3 105 34 105H126C157 105 156 147 126 147Q105 147 105 126V34Q105 13 126 13C156 13 157 55 126 55Z';
   line(knot,mint,18);line(knot,gradient(35,7,131,150,pale,mid,deep,mid,deep),12.7);
   line(knot,'#fffeb051',3.1);
   icing('M17 29Q20 17 33 17M109 30Q111 17 126 17M17 128Q17 136 27 141M142 125Q143 116 133 112',3);
   for(const n of [0,1,2,3]){
     at(80,80,90*n,1,()=>{
       at(-29,-29,-5+13*motion-14*tuck+26*bloom+swing*.4,1-.14*tuck+.3*bloom,()=>{
         shape('M1 1Q-23 2 -20 -19Q2 -23 1 1Z',gradient(-20,-20,0,0,'#f6ff8e','#9fec59','#17b480'),mint,2);
         line('M-12 -11L0 0',mint,1.7);
       });
     });
   }
   if(action&&bloom>.05)for(const [x,y] of [[26,26],[134,26],[26,134],[134,134]])gleam(x,y,bloom*.75,brass,cocoa);
   at(80,80+hopY,swing*.25,1,()=>{
     p.translate(-80,-80);
     mirror(()=>{
       at(60,80,-14*bloom+swing*.3,1,()=>{p.translate(-60,-80);shape('M60 80Q31 89 30 64Q56 64 60 80Z',brass,'#865222',2)});
       disk(65,120,6.2,10,fade(111,129,pale,mid,deep),mint,2);
     });
     shape('M59 94L98 94L103 119Q80 128 57 119Z',fade(100,123,mid,deep,bottom),mint,2.3);
     line('M61 116Q80 123 99 116','#ffc55d',2.8);
     const face='M46 79Q46 51 80 47Q114 51 114 79Q115 105 80 105Q45 105 46 79Z';
     shape(face,glaze(72,76,40,white,'#fffbd6','#a2ffd9',mid),mint,3);
     shape('M47 75Q43 45 74 48Q61 32 71 20L82 41Q95 24 97 32Q100 41 91 48Q113 48 114 75Q99 67 96 59Q93 69 84 71Q75 68 71 60Q64 71 47 75Z',enamel(66,37,58),mint,2.5);
     icing('M53 62Q55 55 66 54',2.8);
     gleam(82,55,1.18+.22*bloom,brass,'#8e5023');
     portrait(80,81,.7,0,'lucky');dress([80,55,.73],[80,102,.64]);
   });
   if(awake){gleam(20,83-7*motion,.52+.42*motion,brass,cocoa);gleam(136,73+7*motion,.36+.31*motion,brass,cocoa)}
 }
