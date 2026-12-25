function cap_Control(){
   line('M67 93Q106 104 72 120T'+(75+motion*18)+' 147',bottom,3.1);
   for(const [x,y] of [[80,114],[62,128],[79+motion*11,143]])at(x,y,25*motion,.56,()=>{shape('M0 0L-16 -10V11L16 -11V10Z',mid,cocoa);dot(0,0,4,deep,cocoa)});
   body('M10 84L80 15L150 84L127 107L80 62L33 107Z',44,46,113,cocoa);
   layer('M10 84L80 15L150 84L127 107L80 62L33 107Z',()=>{
     for(const x of [0,1])at(80,16,x?44:-44,1,()=>{line('M0 18V82','#f66d4c',17);line('M0 21V68',pale,3)})
   });
   shape('M45 65L79 41L114 65L80 99Z',fade(42,99,pale,mid,deep),bottom);
   paw(31,98,8,.8);paw(129,98,-6,.8);
   finishFace(80,63,.74,'peak',0,[80,40,.69],[80,87,.6]);
 }
