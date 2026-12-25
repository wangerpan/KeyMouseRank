function cap_Q(){
   const ant=Math.sin(Math.PI*clamp(travel/.2));
   const scan=clamp((travel-.16)/.66);
   const sweep=Math.sin(Math.PI*scan);
   const dx=11*Math.sin(scan*Math.PI*2)*sweep;
   const dy=-7*Math.sin(scan*Math.PI)*sweep+thump*4;
   const tilt=swing*.45-8*ant+10*Math.cos(scan*Math.PI*2)*sweep;
   pivot(67,69,tilt,1+.09*sweep,1+.09*sweep);
   p.translate(dx,dy);
   at(110,111,-44-5*motion+swing*.25+8*sweep,1,()=>{box(-12,-18,25,67,9,fade(-10,49,'#c57243','#6a3038'),cocoa);box(-14,-9,28,14,4,brass,cocoa);line('M-5 11V39','#fbb26b',3)});
   dot(67,69,56,enamel(45,37,115),cocoa,3.1);dot(67,69,49,null,'#fff9b1',3);
   dot(67,69,41,glaze(48,45,74,white,'#c9faffe8','#5cb9ee'),navy,3.1);
   if(action){
     const clue=Math.sin(Math.PI*clamp((travel-.42)/.42));
     if(clue>0){
       dot(53,84,3.8*clue,'#ffbc32aa',null);dot(61,77,2.5*clue,'#ffbc32aa',null);
       star(84,48,clue*.58,honey,cocoa);
     }
   }
   icing('M32 49Q42 30 66 33',3.7);gleam(88,89-motion*12,.76+.25*sweep,white);
   paw(18,81-lift*8,30-8*ant,.85);paw(115,77-motion*9-lift*8,-25+8*ant,.88);
   finishFace(67,63,.9,'peak',-5+4*sweep,[63,39,.7,-8],[69,95,.75,1]);
   p.restore();
 }
