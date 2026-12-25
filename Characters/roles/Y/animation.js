function cap_Y(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const shake=Math.sin(travel*Math.PI*4)*12*action;
   const headTilt=swing*.45-9*ant+shake;
   pivot(80,126,0,1+thump*.05,1-thump*.05);
   p.translate(0,thump*3);
   cord('M80 88V130',31);
   pivot(80,88,headTilt,1,1);
   mirror(n=>{
     const antler='M71 75Q36 63 26 22M36 44Q23 46 14 35M48 57L48 29';
     line(antler,cocoa,15);line(antler,fade(24,69,'#ffe4a1','#e99443'),10);
     leaf(28,25,.59+.14*action,36+20*motion+18*action);
     at(50,75,24*motion-16*ant+24*action+swing*.35-lift*14+thump*12,.88,()=>shape('M2 3Q-24 10 -36 -10Q-11 -20 2 3Z',mid,cocoa,2.6));
   });
   body('M43 74C45 42 116 47 117 78Q119 113 80 113Q42 111 43 74Z',67,56,79,cocoa);
   disk(80,91,23,16,snow,null);
   dot(50,72,3,snow,null);dot(111,72,3,snow,null);
   finishFace(80,80,.81,'cat',0,[80,59,.73],[80,108,.65]);
   p.restore();
   p.restore();
   if(action)for(let i=0;i<4;i++){
     const f=clamp((travel-.2-i*.08)/.6);
     if(f>0&&f<1){
       const side=i%2?1:-1;
       const lx=80+side*(52-18*Math.sin(4*f+i))+i*4*side;
       const ly=24+88*f;
       leaf(lx,ly,.46*Math.sin(Math.PI*f),side*40+Math.sin(6*f+i)*35);
     }
   }
 }
