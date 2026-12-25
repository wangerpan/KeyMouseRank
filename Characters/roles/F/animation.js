function cap_F(){
   const crouch=smooth(travel/.2)-smooth((travel-.2)/.16);
   const perk=smooth((travel-.18)/.18)-smooth((travel-.76)/.24);
   const wave1=Math.sin(travel*Math.PI*6)*perk*16-8*crouch;
   const wave2=Math.sin((travel-.08)*Math.PI*6)*perk*16-5*crouch;
   const tail='M0 0Q30 -16 76 -7Q63 -2 64 9Q40 34 3 25Z';
   for(const [idx,[x,y,k]] of [[0,[63,31,1.06]],[1,[62,78,.82]]]){
     const tw=idx?wave2:wave1;
     at(x,y+5*crouch-3*perk,-10*motion+tw+swing*.5+lift*10,k,()=>{body(tail,25,5,80);layer(tail,()=>shape('M45 -12L58 0L48 6L58 12L52 26L92 20V-17Z',snow,null));icing('M6 4Q22 -4 44 -4')})
   }
   body(`M30 ${59+5*crouch}L66 ${57+5*crouch}Q84 103 62 137L28 136Q17 120 35 90Z`,41,68,78);
   boot(34,139+lift*4,-1,lift*10);boot(61,138+lift*4,1,-lift*10);
   at(53,66+6*crouch-4*perk+thump*3,4*perk+swing*.25,1,()=>{
     p.translate(-53,-66);
     kittenEar(32,49,-18+thump*4+8*perk,.95);kittenEar(71,46,13-thump*4-8*perk,1.01);
     body('M13 64Q25 28 58 37Q84 38 88 66L96 78Q53 115 11 81Z',37,49,60);
     shape('M13 71Q35 64 52 83Q63 67 91 70L95 77Q53 111 13 80Z',snow,null);
     finishFace(53,66,.81,'cat',-4,[49,43,.65,0],[52,93,.64,1]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.22-i*.1)*2.0);
       if(f>0&&f<1){
         const lx=92+68*f,ly=28+i*28+10*Math.sin(f*Math.PI*2);
         leaf(lx,ly,.42*Math.sin(Math.PI*f),f*160+i*40);
         line(`M${lx-24} ${ly+8}Q${lx-10} ${ly} ${lx} ${ly+6}`,'#ffffffaa',2*Math.sin(Math.PI*f));
       }
     }
   }
 }
