function cap_Win(){
   at(80,79,38*motion,1,()=>{
     for(let n=0;n<4;n++)at(0,0,90*n,1,()=>{
       const sail='M-5 -6L-60 -9Q-70 -59 -12 -63Q5 -45 -5 -6Z';
       shape(sail,glaze(-33,-53,55,snow,n%2?pale:mid,n%2?mid:deep),navy,3);
       shape('M-6 -6L-60 -9Q-29 -16 -12 -63Z',n%2?mid:deep,navy,1.8);
       icing('M-55 -27Q-50 -47 -28 -54',2.4);spot(-41,-30,4,2,-44)
     })
   });
   dot(80,79,36,brass,navy,3);dot(80,79,30,enamel(71,66,61),navy,2.3);
   finishFace(80,78,.72,'lucky',0,[79,56,.65],[80,99,.59]);
 }
