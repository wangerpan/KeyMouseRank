function cap_Fn(){
   const ring='M12 123C-3 97 111 13 143 31Q170 55 63 120Q26 138 12 123Z';
   line(ring,navy,11);line(ring,brass,7);
   dot(80,80,56,enamel(55,45,112),navy,3.1);
   disk(80,80,29,55,null,deep,2.5);
   line('M35 49Q80 73 125 49M32 108Q82 86 129 108','#2348979c',3);
   icing('M33 66Q42 33 79 30',3.4);
   shape('M41 77Q38 58 69 52Q116 45 119 79Q114 101 80 99Q43 98 41 77Z','#a0f9ffac',null);
   const orbit='M12 123Q29 144 93 99Q153 56 145 35';
   line(orbit,navy,11);line(orbit,brass,6);
   at(99+31*motion,95-24*motion,12+motion*45,1,()=>star(0,0,1.26,honey,cocoa));
   jewel(33,31,11,'#9eff90');gleam(117,125,.61,snow,navy);
   finishFace(79,73,.85,'lucky',-9,[76,48,.76,-10],[82,97,.65,-9]);
 }
