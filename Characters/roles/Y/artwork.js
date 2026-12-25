function cap_Y(){
   mirror(n=>{
     const antler='M71 75Q36 63 26 22M36 44Q23 46 14 35M48 57L48 29';
     line(antler,cocoa,15);line(antler,fade(24,69,'#ffe4a1','#e99443'),10);
     leaf(28,25,.59,36+20*motion);
     at(50,75,24*motion,.88,()=>shape('M2 3Q-24 10 -36 -10Q-11 -20 2 3Z',mid,cocoa,2.6));
   });
   cord('M80 88V130',31);
   body('M43 74C45 42 116 47 117 78Q119 113 80 113Q42 111 43 74Z',67,56,79,cocoa);
   disk(80,91,23,16,snow,null);
   dot(50,72,3,snow,null);dot(111,72,3,snow,null);
   finishFace(80,80,.81,'cat',0,[80,59,.73],[80,108,.65]);
 }
