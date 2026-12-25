function cap_Backspace(){
   const croc='M9 81L46 34H137Q146 34 146 47V114Q146 124 135 124H51Z';
   body(croc,56,49,118,mint);layer(croc,()=>{
     shape('M115 28H154V133H98Z','#ffac9f',null);line('M117 29L100 128',mint,3);
     shape('M10 81L70 105L18 112Z',mint,null);
     for(const x of [27,43,59])at(x,86+(x-27)*.42,19,1,()=>shape('M-6 -1H6L0 10Z',snow,mint,1.2));
     icing('M44 46L20 78M108 42H133',3.6);
     line('M117 62L136 85M136 62L117 85',snow,5)
   });
   for(const x of [49,71,93])at(x,38,0,1,()=>shape('M-9 0Q-2 -28 10 0Z',pale,mint,2.1));
   for(let i=0;i<4;i++)at(53+i*24,133-8*motion,i*22,1,()=>box(-5,-2,11,4,2,mid,mint,1));
   paw(65,121,3,.88);paw(115,121,3,.89);
   finishFace(74,62,.83,'peak',0,[71,38,.68],[77,89,.68]);
 }
