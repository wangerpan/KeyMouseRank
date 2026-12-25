function cap_T(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const open=Math.sin(Math.PI*clamp((travel-.18)/.62));
   const shake=Math.sin(travel*Math.PI*5)*11*action;
   pivot(80,142,swing*.2,1+.07*ant+thump*.06,1-.07*ant-thump*.06);
   body('M62 51H103Q94 86 107 128Q111 145 80 145Q51 145 55 122Q67 76 62 51Z',76,100,93);
   disk(81,98,28,36,glaze(70,87,59,snow,'#ffeaac','#e29853'),cocoa,2.3);
   wing(56,115,11*motion+24*open-10*ant-swing*.3,.7);wing(106,115,-11*motion-24*open+10*ant-swing*.3,.7,-1);
   at(80,62+5*ant-10*open-lift*4+thump*3,-4*motion+shake+swing*.4,1,()=>{
     p.scale(1-.08*ant+.12*open+lift*.06,1+.08*ant-.08*open);
     disk(0,1,69,13,fade(-9,14,'#ffc88c','#b74932'),cocoa,2.8);
     body('M-71 1C-61 -65 51 -72 71 0Q42 10 0 4Q-49 10 -71 1Z',-19,-31,77,cocoa);
     for(const [x,y,r] of [[-49,-11,8],[-15,-26,13],[19,-15,8],[45,-9,6]])dot(x,y,r,snow,null);
     icing('M-45 -26Q-29 -39 -9 -40',3);
   });
   finishFace(81,96,.66,'lucky',shake*.25,[79,63+5*ant-10*open,.77,shake*.5],[81,116,.57]);
   p.restore();
   if(action)for(let i=0;i<6;i++){
     const f=clamp((travel-.24-i*.06)/.52);
     if(f>0&&f<1){
       const side=i%2?1:-1;
       const rx=80+side*(64+24*f+i*3),ry=56-16*Math.sin(Math.PI*f)+38*f+(i%3)*8;
       dot(rx,ry,4*Math.sin(Math.PI*f),glaze(rx-1,ry-1,5,white,'#87ecff'),'#26729a',1.4);
     }
   }
 }
