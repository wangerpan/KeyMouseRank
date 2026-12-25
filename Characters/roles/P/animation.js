function cap_P(){
   const ant=Math.sin(Math.PI*clamp(travel/.25));
   const blow=Math.sin(Math.PI*clamp((travel-.22)/.58));
   const wobble=Math.sin(travel*Math.PI*5)*action;
   cord('M50 52L50 137',30);line('M46 91V130',snow,3);
   at(43,140,lift*8+swing*.2,1,()=>boot(5,0,-1));
   pivot(50,132,swing*.3-8*ant+7*blow,1+.04*ant-thump*.04,1-.04*ant+thump*.04);
   p.translate(0,thump*3);
   body('M30 32C40 9 118 8 133 43Q155 105 64 97L34 96Z',60,32,100,navy);
   const bScale=1-.12*ant+.38*blow+.06*wobble;
   at(102+4*blow,57-3*blow,0,bScale,()=>{
     p.scale(1+.08*wobble,1-.08*wobble);
     dot(0,0,24,glaze(-9,-12,36,white,'#b2f5ff','#61c8ef'),navy,2.5/Math.max(.7,bScale));
     icing('M-15 -9Q-9 -19 2 -18',3.4);gleam(10,6,.71+.2*blow);
   });
   bubble(136+6*blow,32-11*motion-10*blow,8+2*blow);bubble(146+8*blow,51-15*motion-12*blow,4.5+1.5*blow);
   if(action)for(let i=0;i<3;i++){
     const f=clamp((travel-.34-i*.11)/.48);
     if(f>0&&f<1){
       const bx=126+36*f+i*4,by=50-58*f-8*Math.sin(4*f+i);
       if(f<.82)bubble(bx,by,(5.5-i*.9)*Math.sin(Math.PI*f));
       else gleam(bx,by,(1-f)*4,white);
     }
   }
   shape('M27 44Q36 34 48 43Q64 30 73 46C88 91 11 98 27 44Z',snow,null);
   wing(30,95,13-13*motion-24*ant+22*blow-swing*.4-lift*14,.61);
   finishFace(50,58,.65*(1+.06*ant),'lucky',1-5*ant+4*blow,[50,35,.62],[51,83,.58]);
   p.restore();
 }
