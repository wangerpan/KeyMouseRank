function cap_H(){
   mirror(n=>{
     body('M22 51L51 42L48 115L62 140H11L24 116Z',28,48,130,mint);
     line('M32 69L32 116L26 132M40 109L45 132','#17574d9c',2.4);
     at(37,39,(n?-8:8)*motion,.98,()=>{
       shape('M-21 21Q-40 8 -22 -4Q-26 -22 -8 -21Q5 -40 19 -19Q38 -12 26 1Q35 21 10 22Z',glaze(-6,-15,51,'#dfff80',mid,deep),mint);
       spot(-13,-10,8,4);dot(12,6,5,'#ff8360',cocoa,1.7)
     });
   });
   box(28,83,104,21,7,fade(83,104,'#ffc861','#ad5039'),cocoa);line('M35 89H125','#ffe3a3',2.8);
   kittenEar(63,51,-11,.73);kittenEar(97,51,11,.73);
   disk(80,68,34,32,enamel(65,44,64),mint);
   for(const x of [66,94])dot(x,65,17,snow,null);
   paw(61,98,12,.73);paw(99,98,-12,.73);
   finishFace(80,66,.78,'bee',0,[80,45,.65],[80,90,.6]);
 }
