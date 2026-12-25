function squiggle(){
   const coil=Math.sin(Math.PI*clamp(travel/.28));
   const strike=Math.sin(Math.PI*clamp((travel-.24)/.5));
   const settle=Math.sin(Math.PI*clamp((travel-.74)/.26));
   pivot(80,115,swing*.25-5*coil+4*strike,1-.06*coil+.07*strike+thump*.05,1+.06*coil-.05*strike+lift*.06-thump*.05);
   p.translate(-6*coil+6*strike,thump*4);
   const body='M107 28C50 -4 -11 61 43 91C64 102 115 98 100 115C83 131 42 125 26 98C18 87 13 99 20 116C45 179 161 141 128 97C103 67 22 73 56 49Q70 40 94 53Z';
   shape(body,enamel(43,52,124),mint,3.35);
   layer(body,()=>{
     shape('M27 44C22 95 136 76 115 114Q108 126 90 130C139 101 23 110 18 70Z',fade(65,101,'#fffbaa','#ffcf54'),null);
     shape('M18 100Q36 154 105 132Q53 175 12 122Z','#ffea77',null);
     line('M49 81L44 93M65 87L62 99M80 90L78 100M96 94L92 104M110 100L105 108','#d58a40',1.55);
     for(const [x,y,k] of [[31,50,4],[44,65,3],[37,59,2.5],[124,105,4.8],[127,96,2.2],[121,120,3.7],[54,129,3],[63,133,2]])
       dot(x,y,k,'#11695586',null);
     icing('M30 43Q41 28 60 25M121 96Q133 106 121 120',3.3);
     spot(23,105,4,1.7,68);
   });
   p.restore();
   const hx=-8*coil+13*strike+2*settle,hy=4*coil-6*strike+thump*3;
   pivot(105,46,swing*.4-11*coil+9*strike-4*settle,1,1);
   p.translate(hx,hy);
   const head='M72 41C80 10 131 14 137 39Q153 45 145 58C134 73 76 76 71 56Q69 49 72 41Z';
   shape(head,enamel(90,37,74),mint,3);
   layer(head,()=>{
     shape('M66 57Q85 43 97 53Q110 57 130 50Q140 46 151 57L145 85H68Z',fade(56,80,snow,'#ffe475'),null);
     for(const [x,y,r] of [[78,42,2.5],[81,36,2],[137,44,1.7]])dot(x,y,r,'#1373567a',null);
     icing('M85 30Q95 23 110 25',3);spot(119,28,4,2,18);
   });
   portrait(111,46,.79,3,'snake');dress([106,33,.64,4],[102,70,.6,6]);
   p.restore();
   if(action){
     const pop=Math.sin(Math.PI*clamp((travel-.14)/.38));
     if(pop>0){dot(162,40,5.5*pop,honey,cocoa,1.6);dot(160,38,1.8*pop,white,null)}
     const burst=Math.sin(Math.PI*clamp((travel-.48)/.32));
     if(burst>0){gleam(158,34,burst*.7,honey);gleam(167,48,burst*.55,white)}
   }
 }
