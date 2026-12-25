function cap_M(){
   const tuck=smooth(travel/.22)-smooth((travel-.22)/.16);
   const open=smooth((travel-.2)/.18)-smooth((travel-.74)/.26);
   const by=6*tuck-14*open+thump*3;
   const wingDeg=5*motion-22*tuck+24*open+lift*14;
   if(action&&open>.05){
     at(80,22-8*open,-12*open,open,()=>{
       shape('M-11 -16A17 17 0 1 0 14 10A13 13 0 1 1 -11 -16Z',brass,cocoa,2);
     });
     for(let i=0;i<4;i++){
       const sx=22+i*38+(i%2?4:-4),sy=14+(i%2)*14;
       gleam(sx,sy,open*(.55+.15*(i%2)),'#fff8b8',null);
     }
   }
   at(80,83+by,swing*.28,1,()=>{
     p.translate(-80,-83);
     mirror(()=>{
       at(71,79,wingDeg,1,()=>{
         body('M10 -10L-44 -54Q-58 -24 -63 42Q-48 18 -32 42Q-19 6 -2 30Z',-25,-23,93);
         line('M1 10L-42 -44L-32 40',bottom,2.4);
         icing('M-45 -37L-52 -10',2.6);
       });
     });
     kittenEar(58,65,-18+thump*4-6*open,.91);kittenEar(102,65,18-thump*4+6*open,.91);
     body('M41 80Q42 47 80 58Q120 47 119 81Q118 111 80 143Q41 113 41 80Z',69,74,72);
     shape('M57 90Q80 96 103 90Q98 125 80 131Q62 123 57 90Z','#ffe8ed',null);
     shape('M72 93L75 99L77 94M84 94L86 99L89 93',white,plum,1.1);
     star(80,118,.83+.18*open,brass,cocoa);
     finishFace(80,83,.81,'cat',0,[80,64,.7],[80,105,.66]);
   });
 }
