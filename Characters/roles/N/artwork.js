function cap_N(){
   const spine='M29 128Q34 101 33 38L119 122L120 64';
   for(let i=0;i<4;i++)at(21,56+i*20,-90+10*motion,.62,()=>shape('M-11 -2L1 -25L12 0Z',brass,navy));
   cord(spine,28);line('M46 64L98 115',pale,3.2);
   at(30,129,-8*motion,1,()=>shape('M-11 0Q-5 21 25 4L18 18Q2 30 -11 9Z',brass,navy,2));
   for(const x of [54,72,90])dot(x,x+3,4.6,honey,navy,1.4);
   kittenEar(99,47,-16,.95);kittenEar(130,48,18,.92);
   body('M76 64Q82 30 115 34Q152 36 149 66Q144 94 111 90Q77 93 76 64Z',96,39,77,navy);
   finishFace(113,60,.8,'snake',3,[111,40,.68],[114,87,.59,1]);
 }
