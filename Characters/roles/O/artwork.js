function cap_O(){
   const ring='M80 13C165 13 172 148 80 148C-9 148 -9 13 80 13ZM80 69C53 69 55 108 80 108C105 108 107 69 80 69Z';
   shape(ring,fade(11,148,'#ffedac','#ffc369','#ce5b2a'),cocoa,3.3);
   const glazePath='M80 17C136 17 155 68 137 97Q128 105 123 93Q112 95 111 121Q100 135 91 114C107 108 117 60 80 62Q43 59 56 99Q44 116 38 96Q26 79 22 94C6 64 31 17 80 17Z';
   body(glazePath,63,40,94);
   for(const [x,y,c] of [[22,62,white],[101,23,white],[120,70,pale],[112,37,honey],[39,74,honey],[48,35,'#35ceb1'],[128,56,'#35ceb1'],[28,49,honey],[43,115,pale]]){
     at(x,y,x*8+motion*70,1,()=>line('M-4 0H4',c,4))
   }
   icing('M58 25Q73 18 91 25',3.3);paw(24,98-9*motion,21,.9);paw(134,98-9*motion,-21,.9);
   finishFace(80,44,.73,'pearl',0,[80,32,.56],[80,64,.55]);
 }
