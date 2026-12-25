function cap_P(){
   cord('M50 52L50 137',30);line('M46 91V130',snow,3);
   at(43,140,0,1,()=>boot(5,0,-1));
   body('M30 32C40 9 118 8 133 43Q155 105 64 97L34 96Z',60,32,100,navy);
   dot(102,57,24,glaze(93,45,36,white,'#b2f5ff','#61c8ef'),navy,2.5);
   icing('M87 48Q93 38 104 39',3.6);gleam(112,63,.71);
   bubble(136,32-11*motion,8);bubble(146,51-15*motion,4.5);
   shape('M27 44Q36 34 48 43Q64 30 73 46C88 91 11 98 27 44Z',snow,null);
   wing(30,95,13-13*motion,.61);
   finishFace(50,58,.65,'lucky',1,[50,35,.62],[51,83,.58]);
 }
