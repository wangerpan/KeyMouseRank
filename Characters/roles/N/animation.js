function cap_N(){
   const dip=smooth(travel/.22)-smooth((travel-.22)/.16);
   const rear=smooth((travel-.2)/.18)-smooth((travel-.74)/.26);
   const hy=7*dip-14*rear+thump*4;
   const htilt=10*dip-12*rear+swing*.35;
   const spine=`M29 128Q34 101 33 38L119 ${122-8*rear}L${120-4*rear} ${64+hy}`;
   for(let i=0;i<4;i++){
     const spikePulse=Math.sin(Math.max(0,travel*Math.PI*2-i*.4))*rear*14;
     at(21,56+i*20,-90+10*motion+spikePulse,.62,()=>shape('M-11 -2L1 -25L12 0Z',brass,navy));
   }
   cord(spine,28);line(`M46 64L98 ${115-6*rear}`,pale,3.2);
   at(30,129,-8*motion+18*rear-lift*14,1,()=>shape('M-11 0Q-5 21 25 4L18 18Q2 30 -11 9Z',brass,navy,2));
   for(let i=0;i<3;i++){
     const x=[54,72,90][i];
     const g=clamp((travel-.2-i*.08)*2.4);
     const pr=4.6+2.2*Math.sin(Math.PI*g)*rear;
     dot(x,x+3-3*rear,pr,g>0&&g<1?'#fff58c':honey,navy,1.4);
   }
   at(113,60+hy,htilt,1,()=>{
     p.translate(-113,-60);
     kittenEar(99,47,-16-8*rear,.95);kittenEar(130,48,18+8*rear,.92);
     body('M76 64Q82 30 115 34Q152 36 149 66Q144 94 111 90Q77 93 76 64Z',96,39,77,navy);
     finishFace(113,60,.8,'snake',3,[111,40,.68],[114,87,.59,1]);
   });
   const puff=clamp((travel-.28)/.44);
   if(action&&puff>0&&puff<1){
     const pa=Math.sin(Math.PI*puff),px=142+30*puff,py=48-16*puff;
     dot(px,py,Math.max(.5,8*pa),glaze(px-2,py-2,10,white,'#fff58c','#57f5ff'),mint,1.5);
     gleam(px+6,py-10,.7*pa,white,null);
     star(px-10,py+12,Math.max(.15,.42*pa),brass,cocoa);
   }
 }
