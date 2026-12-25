function cap_Grave(){
   const tail='M69 103Q89 156 125 128Q146 107 133 81L126 67';
   line(tail,navy,11);line(tail,mid,6);
   at(127,67,-29+motion*14,1,()=>box(-8,-24,16,30,8,enamel(-6,-21,32),navy));
   const wave='M6 78C30 18 57 31 82 50Q115 79 146 35Q160 73 109 93Q91 98 83 118Q64 122 49 96Q26 65 6 90Z';
   body(wave,47,48,110,navy);icing('M16 72Q36 30 63 46M103 80Q126 80 137 59',3.3);
   shape('M21 73Q39 63 51 82Q73 108 99 91L83 114Q65 118 51 95Q36 75 21 78Z',snow,null);
   bubble(27,31-motion*10,6);bubble(41,18-motion*5,3.5);spot(111,68,4,2);
   finishFace(69,73,.78,'lucky',12,[66,52,.69,10],[65,96,.65,12]);
 }
