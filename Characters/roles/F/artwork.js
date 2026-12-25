function cap_F(){
   const tail='M0 0Q30 -16 76 -7Q63 -2 64 9Q40 34 3 25Z';
   for(const [x,y,k] of [[63,31,1.06],[62,78,.82]]){
     at(x,y,-10*motion,k,()=>{body(tail,25,5,80);layer(tail,()=>shape('M45 -12L58 0L48 6L58 12L52 26L92 20V-17Z',snow,null));icing('M6 4Q22 -4 44 -4')})
   }
   body('M30 59L66 57Q84 103 62 137L28 136Q17 120 35 90Z',41,68,78);
   boot(34,139,-1);boot(61,138);
   kittenEar(32,49,-18,.95);kittenEar(71,46,13,1.01);
   body('M13 64Q25 28 58 37Q84 38 88 66L96 78Q53 115 11 81Z',37,49,60);
   shape('M13 71Q35 64 52 83Q63 67 91 70L95 77Q53 111 13 80Z',snow,null);
   finishFace(53,66,.81,'cat',-4,[49,43,.65,0],[52,93,.64,1]);
 }
