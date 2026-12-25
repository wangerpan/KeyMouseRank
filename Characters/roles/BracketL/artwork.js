function cap_BracketL(){
   const book='M115 24H31V136H116';
   line(book,plum,30);line(book,deep,24);line(book,pale,13);
   for(const x of [109,122])at(x,80,-motion*6,1,()=>{
     shape('M0 -60Q-23 -59 -20 -31Q-16 -7 -37 0Q-17 6 -20 31Q-21 60 0 59L1 46Q-7 47 -6 28Q-4 10 -22 0Q-6 -8 -6 -28Q-7 -46 1 -46Z',fade(-60,60,'#fff6c5',white,'#fbad50'),plum,2)
   });
   for(const y of [35,116])box(16,y,32,8,2,brass,cocoa,1.8);
   wing(44,103,16*motion,.96);kittenEar(41,61,-11,.82);kittenEar(81,61,22,.89);
   body('M28 69Q31 41 66 46Q104 45 97 82Q94 107 60 103Q24 107 28 69Z',49,54,82);
   paw(61,117,0,.76);paw(91,115,0,.8);
   finishFace(63,73,.74,'snake',0,[64,53,.65],[63,98,.63]);
 }
