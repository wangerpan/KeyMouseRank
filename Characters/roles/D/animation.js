function cap_D(){
   const back=smooth(travel/.2)-smooth((travel-.2)/.18);
   const sail=smooth((travel-.22)/.2)-smooth((travel-.74)/.26);
   const rock=-6*back+8*Math.sin(travel*Math.PI*2.4)*sail+swing*.4;
   const surge=9*sail-4*back;
   const heave=-9*sail+4*back+thump*4;
   at(78+surge,117+heave,rock,1,()=>{
     p.translate(-78,-117);
     line('M35 20V122',cocoa,12);line('M35 20V118','#fbb857',6);
     at(35,23,-motion*8-14*sail*Math.sin(travel*Math.PI*8)+swing*.4,1,()=>shape('M0 -5Q24 -15 49 -4L37 2L45 10Q22 3 0 11Z','#ff7155',cocoa));
     dot(35,15,6,brass,cocoa);
     pivot(42,70,0,1+.12*sail-.05*back,1);
     body('M43 30C103 27 149 69 133 109L42 109Q53 69 43 30Z',67,43,104,navy);
     shape('M48 34Q114 39 127 86Q111 64 55 55Z',snow,null);
     icing('M50 63Q54 81 49 98',3);
     p.restore();
     at(78,117,-5*motion,1,()=>{shape('M-65 -11Q0 -5 66 -17Q53 19 12 22H-18Q-49 20 -65 -11Z',fade(-11,22,'#ffb865','#d24840','#783655'),cocoa,3);
       line('M-55 -4Q0 3 55 -10',snow,4);for(const x of [-35,0,35])dot(x,7-x*.06,5,brass,cocoa,2)});
     finishFace(82,77,.83,'peak',-4,[80,54,.72,-3],[84,101,.73,-3]);
   });
   if(action){
     for(let i=0;i<2;i++){
       const w=clamp((travel-.18-i*.1)*2.1);
       if(w>0&&w<1){
         const wx=-10+140*w,wy=48+i*24-6*Math.sin(w*Math.PI);
         line(`M${wx} ${wy}Q${wx+18} ${wy-9} ${wx+34} ${wy}`,'#ffffffcc',3*Math.sin(Math.PI*w));
       }
     }
     for(let i=0;i<4;i++){
       const s=clamp((travel-.34-i*.07)*2.2);
       if(s>0&&s<1)dot(134+28*s,124-22*Math.sin(Math.PI*s)+i*4,Math.max(.5,(4.5-i*.6)*Math.sin(Math.PI*s)),'#e8ffff',deep,1.2);
     }
   }
   line(`M13 ${139+thump*2}Q24 ${147-4*sail} 35 139T57 ${139+3*sail}T79 139T101 ${139-4*sail}T123 139T145 ${139+thump*2}`,deep,5);
 }
