function cap_Grave(){
   const dip=Math.sin(Math.PI*clamp(travel/.24));
   const leap=Math.sin(Math.PI*smooth(clamp((travel-.18)/.56)));
   const bx=-6*leap,by=4*dip-22*leap-6*lift+4*thump;
   const bDeg=-8*dip+14*leap+swing*.45;
   at(78+bx,78+by,bDeg,1,()=>{
     p.translate(-78,-78);
     const tail='M69 103Q89 156 125 128Q146 107 133 81L126 67';
     line(tail,navy,11);line(tail,mid,6);
     at(127,67,-29+motion*14+25*dip-45*leap+swing*.7+thump*12,1,()=>box(-8,-24,16,30,8,enamel(-6,-21,32),navy));
     const wave='M6 78C30 18 57 31 82 50Q115 79 146 35Q160 73 109 93Q91 98 83 118Q64 122 49 96Q26 65 6 90Z';
     body(wave,47,48,110,navy);icing('M16 72Q36 30 63 46M103 80Q126 80 137 59',3.3);
     shape('M21 73Q39 63 51 82Q73 108 99 91L83 114Q65 118 51 95Q36 75 21 78Z',snow,null);
     bubble(27,31-motion*10,6);bubble(41,18-motion*5,3.5);spot(111,68,4,2);
     finishFace(69,73,.78,'lucky',12,[66,52,.69,10],[65,96,.65,12]);
   });
   if(action){
     for(let i=0;i<5;i++){
       const f=clamp((travel-.24-i*.07)*1.85);
       if(f>0&&f<1)bubble(22+i*18-10*f,46-42*f+8*Math.sin(4*f+i),(4.5+i%2*2)*Math.sin(Math.PI*f));
     }
     const g=Math.sin(Math.PI*clamp((travel-.36)/.42));
     if(g>0)gleam(130,34-12*leap,g*.9,snow,navy);
   }
 }
