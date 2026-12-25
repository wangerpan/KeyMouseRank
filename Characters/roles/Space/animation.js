function cirrus(){
   p.save();p.translate(0,11);p.scale(1,.9);
   if(!fx.solid&&(hat==='none'||awake)){
     at(hat==='none'?64:91,53,hat==='none'?-5:19,.92+.08*motion,()=>{
       shape('M-5 0Q-6 -24 -24 -23C-41 -22 -28 -46 -13 -35Q-6 -29 0 -17Q4 -40 20 -43C41 -46 35 -21 20 -29Q6 -29 6 0Z',fade(-41,2,white,'#8fe5ff','#50b7fa'),navy,2.2);
       bubble(-8,-44,4.5);bubble(34,-22,3);
       icing('M-27 -30Q-23 -35 -17 -32',2.1);
     });
   }
   if(!fx.solid&&action)for(let i=0;i<3;i++){
     const f=clamp((travel-.05-i*.095)/.64);
     if(f>0&&f<1)at(90+(i-1)*55*f,29-(60-i*12)*f,0,Math.sin(Math.PI*f),()=>{
       shape('M-14 5C-26 5 -24 -8 -14 -7Q-9 -20 4 -13Q10 -11 10 -7C22 -10 23 5 14 5Z',snow,navy,1.9);
       icing('M-10 0H10',2);
     });
   }
   const body='M9 91Q9 53 48 50C92 42 98 88 125 80C129 66 103 60 113 41Q129 39 136 59Q143 45 154 51Q158 70 141 79C141 119 109 132 60 132Q10 132 9 91Z';
   shape(body,enamel(46,69,109),navy,3.1);
   layer(body,()=>{
     shape('M7 96C29 108 115 119 139 84Q131 140 72 143Q7 143 7 96Z',glaze(57,125,66,white,'#e1ffff','#85cef8'),null);
     line('M38 111L43 126M52 113L55 129M65 115L66 128M78 113L77 126','#8fbfe8',1.8);
     icing('M17 83Q18 77 24 73M117 47Q124 49 128 58M149 56L145 63',2.9);
     for(const [x,y,a] of [[97,83,3.1],[108,89,2.4],[117,87,1.7],[94,91,1.4]])dot(x,y,a,shine,null);
   });
   shape('M13 73C5 64 14 53 25 53Q27 37 45 42Q57 22 74 43Q96 38 96 58C110 58 114 78 96 76Q85 76 80 71Q63 79 51 70C42 75 35 77 27 71Q19 77 13 73Z',glaze(50,46,54,white,'#effeff','#bbdbff','#97a5eb'),navy,2.45);
   icing('M30 53Q35 45 43 49M53 43Q61 35 67 45M17 61L21 59',3.2);
   at(96,104,14-50*motion+14*lift+wave*36-press*25,1,()=>{
     shape('M-7 -8Q8 -11 26 3Q21 18 4 12Q-5 9 -7 0',fade(-8,13,pale,mid,deep),navy);
     icing('M3 -3L14 1',2.2);
   });
   if(press>.1&&!fx.solid)for(let j=0;j<3;j++)bubble(80+11*j,40-press*(j*16+16),press*(4+j));
   portrait(54,89,.88,3,'cloud');dress([55,60,.87],[54,111,.78,3]);
   gleam(112,70,.55,'#fff7a6',navy);
   if(!fx.solid&&awake){bubble(30,31,6);bubble(15,24,3.7)}
   p.restore();
 }

function cling_Space(k){
  const coral='#9facfc';
  for(const side of [-1,1])at(70+side*36,57+side*6*wave,-side*16,k,()=>{
   shape('M-12 9Q-13-19 0-12Q16-10 12 10Z',coral,navy,2.2);
   line('M-4 -7V4M3 -5V5',snow,1.8);
  });
}
