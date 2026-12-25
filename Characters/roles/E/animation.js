function cap_E(){
   const crouch=smooth(travel/.2)-smooth((travel-.2)/.16);
   const hopUp=smooth((travel-.18)/.18)-smooth((travel-.74)/.26);
   const by=6*crouch-14*hopUp+thump*4;
   const btilt=-6*crouch+5*hopUp+swing*.35;
   const toss=clamp((travel-.24)/.5);
   const envArc=Math.sin(Math.PI*toss);
   at(57,80+by,btilt,1,()=>{
     p.translate(-57,-80);
     at(80,80,4*motion+lift*4,1,()=>{p.translate(-80,-80);
       for(let i=0;i<3;i++){
         const fan=(smooth((travel-.14-i*.06)/.18)-smooth((travel-.68-i*.04)/.25))*(11-i*2);
         at(78,38+i*38,-fan+lift*4,1,()=>{p.translate(-78,-38-i*38);
           if(i===0)body('M53 23Q104 25 143 16Q141 52 80 55Z',50,47,113);
           if(i===1)body('M74 63Q107 70 130 64Q131 93 74 96Z',50,47,113);
           if(i===2)body('M72 103Q106 116 145 108Q141 142 52 138Z',50,47,113);
           const y=21+43*i;at(84,y,i*5-7,1,()=>{shape('M-14 9L42 5Q33 20 -5 20Z','#ffdf95',null);icing('M-13 7L23 6',2.8)});
         });
       }
       body('M53 23Q75 26 80 55L79 65Q82 80 77 96L75 104Q74 126 52 140Q17 113 27 66Q30 32 53 23Z',50,47,113);
     });
     shape('M26 64L8 76L28 87Z',brass,cocoa);
     shape('M40 44Q26 24 37 14Q57 17 62 35Q70 21 80 22L72 47Z',fade(15,44,pale,mid),bottom);
     disk(57,72,36,33,glaze(51,63,55,snow,pale,mid),bottom,2.7);
     if(toss===0||toss===1){
       box(36,105,42,27,4,snow,cocoa);line('M37 108L57 122L77 108',bottom,2);dot(57,120,4,mid,cocoa,1);
     }
     wing(35,118,18*motion+lift*18-28*hopUp*Math.sin(travel*Math.PI*6),.78);
     finishFace(57,70,.76,'pearl',2);
   });
   if(action&&toss>0&&toss<1){
     const ex=57+86*envArc,ey=118-88*envArc-14*Math.sin(toss*Math.PI*2);
     if(envArc>.15)gleam(ex-22,ey+12,envArc*.7);
     at(ex,ey,-24*envArc+18*Math.sin(toss*Math.PI*2),1-.18*envArc,()=>{
       box(-21,-13,42,27,4,snow,cocoa);line('M-20 -10L0 4L20 -10',bottom,2);dot(0,2,4,mid,cocoa,1);
     });
   }
 }
