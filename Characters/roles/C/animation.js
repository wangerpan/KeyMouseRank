function crescent(){
   const swish=wave*22+press*24+drift*3-8*lift+action*(10+24*Math.sin(travel*10));
   const tail='M63 57C13 112 83 143 '+(126-swish*.32)+' '+(91-swish)+'C155 '+(60-swish)+' 157 139 86 145C14 152 -3 82 44 43Z';
   shape(tail,enamel(67,80,91),cocoa,3.2);
   layer(tail,()=>{
     shape('M29 79C18 131 83 152 129 104Q79 153 60 87Z','#fff1c1',null);
     shape('M109 91Q139 111 121 138L157 144V59H122Z',fade(90,130,snow,'#ffd899'),null);
     for(const stripe of ['M14 96L41 98L21 106','M26 118L51 114L35 129','M58 149L65 128L71 150','M87 150L90 127L102 146'])
       shape(stripe,'#bb4c26bc',null);
     icing('M34 118Q55 146 98 138M130 96L136 91',3);
   });
   pivot(66,68,beat*7+hover*4+shy*12);
   const head='M24 47Q23 28 38 14Q43 9 59 29Q70 26 81 29Q101 9 105 20Q111 35 106 52C116 95 34 101 23 69Q19 58 24 47Z';
   shape(head,glaze(68,58,55,white,snow,pale,mid),cocoa,3);
   layer(head,()=>{
     shape('M13 67Q55 55 62 21L28 0Z',enamel(31,24,60),null);
     shape('M74 19Q82 47 113 49L118 13Z',mid,null);
     shape('M31 41Q32 29 39 22L51 32Z M86 34L100 25Q103 34 101 41Z','#ff9289',cocoa,1.4);
     line('M61 28L60 36M68 27L68 39M75 29L76 35','#f19840',3.4);
     spot(32,48,5,2.5,-40);
   });
   line('M30 63L12 60M31 69L14 74M100 62L116 58M100 68L117 72',cocoa,2.2);
   portrait(66,56,.87,3,'cat');
   for(const [x,y,a] of [[45,86,-17],[86,82,24]]){
     const reach=x>50?Math.max(0,beat,fx.reach||0):shy*.84;
     at(x+23*reach,y-22*reach+lift*8,a+15*reach,1,()=>{
       shape('M-9 -7C-18 8 -2 17 7 9Q13 3 9 -6',fade(-7,12,snow,'#ffcf87'),cocoa,2.5);
       line('M-4 6V10M1 7V11','#cc7947',1.5);
     });
   }
   dress([66,34,.62,4],[65,79,.65,5]);
   p.restore();
   at(120+21*action*Math.sin(travel*7),55-41*action+19*beat,8+360*smooth(travel),1+.33*action,()=>{
     star(0,0,1.03,fade(-10,10,'#fff381','#ffb127','#ed811d'),'#964629');spot(-2,-3,2.5,1.3);
   });
   gleam(137,41-15*motion,.47,honey,cocoa);
 }

function cling_C(k){
  const color='#ffd18a';
  for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,color);
}
