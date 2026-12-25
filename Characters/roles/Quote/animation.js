function cap_Quote(){
   const duck=Math.sin(Math.PI*clamp(travel/.22));
   const perk=Math.sin(Math.PI*smooth(clamp((travel-.18)/.6)));
   const flutter=28*Math.sin(travel*Math.PI*5)*action;
   const wag=-38*Math.sin(travel*Math.PI*3)*action;
   at(75,85+5*duck-12*perk,swing*.3,1,()=>{
     p.translate(-75,-85);
     for(const i of [0,1]){
       const x=i?106:48;
       at(x,43,-14+motion*14-26*duck+(i?32:22)*perk+14*lift-8*thump+swing*.4,1,()=>{
         body('M7 -30Q-8 -17 -3 -12Q18 -11 12 7C-5 28 -34 -12 7 -30Z',-5,-15,46);icing('M-10 -8Q-9 -14 -5 -17');
       });
     }
     at(112,108,-22*motion+wag+swing*.4,1,()=>{
       shape('M-13 -12Q32 -37 17 -12C52 -5 29 34 6 32Q24 15 1 16Z',fade(-21,31,pale,mid,deep),bottom);
     });
     body('M25 131Q38 116 32 92C17 27 116 24 118 84Q119 143 76 127Q60 149 25 131Z',70,65,95);
     spot(50,58,8,3,-35);
     wing(32,106,34+flutter+16*lift,.58);wing(112,102,-20-flutter-16*lift,.59,-1);
     finishFace(75,81,.9,'pearl',-8,[72,55,.71],[76,107,.73,-7]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.28-i*.09)*1.9);
       if(f>0&&f<1)dot(56+i*18,24-26*f,(3.6-i*.4)*Math.sin(Math.PI*f),white,bottom,1.5);
     }
   }
 }
