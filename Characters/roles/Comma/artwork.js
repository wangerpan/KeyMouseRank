function skipper(){
   const coral=fade(28,107,'#ffef9e','#ffa750','#ff6661','#c63762');
   const finEdge='#9c3648';
   at(88,83,-7*motion,1,()=>{
     p.translate(-88,-83);
     for(const dx of [21,0]){
       at(dx,dx*.4,0,1,()=>{
         shape('M101 103Q64 89 66 76C68 60 92 32 124 13Q129 33 96 67Q115 70 126 83Q130 94 117 95L111 95Q123 111 101 103Z',coral,finEdge,2.8);
         shape('M117 30Q97 46 81 72L112 85L90 65Z','#fff6c5bb',null);
         icing('M104 37L117 24M110 78L118 83',2.9);
         line('M96 67L89 72M111 95L100 91',finEdge,1.9);
       });
     }
   });
   const body='M23 75C30 40 86 33 103 70C119 105 85 140 48 143Q39 143 44 137Q58 125 56 118C27 115 15 96 23 75Z';
   shape(body,enamel(47,56,86),navy,3.3);
   layer(body,()=>{
     shape('M11 91Q36 118 83 98Q70 132 36 145L15 125Z',fade(90,138,'#effffd','#69edfc'),null);
     for(const [x,y,r] of [[51,55,3],[41,61,2],[92,98,3],[83,108,2],[95,90,1.7],[71,122,2.4]])
       dot(x,y,r,'#e4ffff9e',null);
     icing('M32 68Q38 57 54 52',3.9);spot(65,52,5,2,7);
     line('M62 132Q100 115 102 82','#aeffff9b',2.2);
   });
   shape('M24 81L7 94Q4 97 9 100L28 110Q38 112 33 103L22 96L27 91Q34 81 24 81Z',coral,finEdge,2.55);
   icing('M11 96L24 86',2.4);
   portrait(64,78,.83,-10,'fish');dress([58,54,.74,-12],[68,103,.72,-10]);
   bubble(23,54-5*motion,4.5+2*motion);bubble(14,39-8*motion,2.9+1.6*motion);
   if(awake){bubble(34,40-11*motion,3+3*motion);bubble(51,39-19*motion,2+1.5*motion)}
 }
