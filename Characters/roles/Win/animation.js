function cap_Win(){
   const wind=smooth(travel/.18)*(1-smooth((travel-.18)/.1));
   const spin=smooth((travel-.16)/.68);
   const gust=action*smooth((travel-.18)/.2)*(1-smooth((travel-.75)/.25));
   const spinDeg=38*motion-22*wind+360*spin+swing*1.4;
   at(80,79,spinDeg,1-.05*wind,()=>{
     for(let n=0;n<4;n++)at(0,0,90*n,1,()=>{
       const sail='M-5 -6L-60 -9Q-70 -59 -12 -63Q5 -45 -5 -6Z';
       shape(sail,glaze(-33,-53,55,snow,n%2?pale:mid,n%2?mid:deep),navy,3);
       shape('M-6 -6L-60 -9Q-29 -16 -12 -63Z',n%2?mid:deep,navy,1.8);
       icing('M-55 -27Q-50 -47 -28 -54',2.4);spot(-41,-30,4,2,-44);
       if(action&&gust>.05)gleam(-56,-46,gust*.65,white,navy);
     })
   });
   if(action&&gust>.05){
     icing(`M${14-6*gust} 48Q28 16 62 12`,2.5);
     icing(`M${146+6*gust} 110Q132 142 98 146`,2.5);
   }
   const hubY=-4*gust+thump*3,headTilt=6*Math.sin(Math.PI*2*travel)*gust+swing*.2;
   dot(80,79+hubY,36,brass,navy,3);dot(80,79+hubY,30,enamel(71,66,61),navy,2.3);
   finishFace(80,78+hubY,.72,'lucky',headTilt,[79,56+hubY,.65,headTilt],[80,99+hubY,.59,headTilt]);
 }
