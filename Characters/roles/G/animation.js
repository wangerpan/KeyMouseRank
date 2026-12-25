function cap_G(){
   const charge=smooth(travel/.22)-smooth((travel-.22)/.16);
   const burst=smooth((travel-.22)/.18)-smooth((travel-.74)/.26);
   const pulse=1+.18*burst-.1*charge;
   at(80,84,-5*charge+4*burst,1+.04*burst-.03*charge,()=>{
     p.translate(-80,-84);
     cord('M92 36C43 6 4 78 44 124C79 153 136 127 128 95L94 95',27);
     for(let i=0;i<4;i++)at(32+9*i,86+15*i,18-i*18,1,()=>disk(0,0,4,7,'#00766577',null));
   });
   const jCol=burst>.5?'#ff6fa1':burst>.1?'#62f7d4':awake?'#ff9657':'#ffc53b';
   at(92,96,35*burst,pulse,()=>{
     jewel(0,0,15,jCol);
     line('M8 2Q9 -11 -3 -9Q-12 -6 -7 2T2 1',mint,2.6);
   });
   if(action&&burst>.04){
     gleam(92,96,burst*1.35,white,null);
     for(let i=0;i<5;i++){
       const ang=i*1.256+travel*4.5,rad=16+22*burst;
       star(92+Math.cos(ang)*rad,96+Math.sin(ang)*rad,Math.max(.18,.42*burst),brass,cocoa);
     }
   }
   paw(51,125+lift*5,10+lift*12,.88);paw(91,132+lift*5,12-lift*12,.73);
   at(103,45+6*charge-6*burst+thump*3,6*charge-7*burst+swing*.3,1,()=>{
     p.translate(-103,-45);
     body('M53 47Q69 30 81 30Q92 6 107 22Q122 10 126 32Q150 46 142 64Q78 88 53 47Z',94,29,76,mint);
     for(const x of [84,122])dot(x,44,14,pale,mint,2);
     if(!rest){line('M103 59Q123 69 '+(129+motion*18+8*burst)+' 54','#9f3363',6);line('M105 59Q123 69 '+(129+motion*18+8*burst)+' 54','#ff929b',3)}
     finishFace(103,45,.87,'lucky',0,[102,34,.6],[103,66,.6]);
   });
 }
