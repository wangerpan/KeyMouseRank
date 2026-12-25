function cap_Enter(){
   const bent='M107 19H142V116H65V145L10 98L65 51V80H107Z';
   body(bent,114,46,118,navy);
   icing('M114 69V26H134M22 98L55 68',3.3);
   at(125,39,9*motion,1,()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
   wing(62,70,9+motion*24,1.18);wing(106,85,12-16*motion,.93,-1);
   disk(79,81,34,30,glaze(68,67,69,white,pale,mid),navy,2.8);
   shape('M73 89L79 101L87 89Z',brass,cocoa,1.7);
   finishFace(79,78,.74,'lucky',-5,[75,57,.7,-6],[80,103,.62]);
 }
