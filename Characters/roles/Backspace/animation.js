function cap_Backspace(){
   const bite=Math.max(0,reach,press*.6)||action*Math.pow(Math.sin(travel*3*Math.PI),2);
   const wipe=Math.max(0,Math.sin(Math.PI*clamp((travel-.16)/.76)));
   if(!fx.solid&&travel>0&&travel<.84){
     p.save();p.globalAlpha*=Math.min(1,travel*12,(.84-travel)*8);
     const reach=55*(1-clamp((travel-.25)/.54));
     if(reach>1){
       p.save();p.beginPath();p.rect(125,90,reach,60);p.clip();
       line('M124 117q10 -18 14 -5t13 -1t9 1t16 -2',plum,4);p.restore();
     }
     p.restore();
   }
   // The upper teeth remain fixed while the lower jaw opens.
   shape('M12 82L68 104L39 106L'+(16+6*bite)+' '+(85+17*bite)+'Z',plum,mint,1.8);
   if(bite>.2)at(33,94+6*bite,13,bite,()=>disk(0,0,9,2.6,'#f87b85',null));
   pivot(107,88,-13*wipe+8*beat-32*wave);
   shape('M118 108Q149 122 150 92L145 109Q161 106 166 94C167 117 152 130 118 119Z',mid,mint,2.6);
   p.restore();
   const croc='M9 81L46 34H137Q146 34 146 47V114Q146 124 135 124H51L'+(15+5*bite)+' '+(86+18*bite)+'L69 104Z';
   body(croc,56,49,118,mint);layer(croc,()=>{
     shape('M115 28H154V133H98Z','#ffac9f',null);line('M117 29L100 128',mint,3);


     icing('M44 46L20 78M108 42H133',3.6);
     line('M117 62L136 85M136 62L117 85',snow,5)
   });
   for(const x of [27,43,59])at(x+(43-x)*press*.4,81+(x-9)*.39,20,1,()=>shape('M-6 -1H6L0 8Z',snow,mint,1.5));
   for(const x of [49,71,93])at(x,38,0,1,()=>shape('M-9 0Q-2 -28 10 0Z',pale,mint,2.1));
   if(!fx.solid&&action)for(let i=0;i<7;i++){
     const f=clamp((travel-i*.047-.14)*2);
     if(f>0&&f<1)at(130+(i*6+12)*f,115-(24+14*(i%3))*Math.sin(Math.PI*f)+20*f,i*22+270*f,Math.sin(Math.PI*f),()=>box(-5,-2,11,5,2,i%2?mid:'#ffae9e',mint,1.1));
   }
   paw(65,121+lift*7-9*beat,3-27*beat,.88);paw(115,121+lift*7+5*beat,3+15*beat,.89);
   finishFace(74,62,.83,'peak',0,[71,38,.68],[77,89,.68]);
 }

function cling_Backspace(k){
  const color='#83f5cb';
  for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,color);
}
