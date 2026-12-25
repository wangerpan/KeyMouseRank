function cap_Minus(){
   const squish=Math.sin(Math.PI*clamp(travel/.22));
   const pop=Math.sin(Math.PI*smooth(clamp((travel-.18)/.54)));
   const settle=Math.sin(Math.PI*clamp((travel-.72)/.28))*.3;
   const ty=8*squish-28*pop+3*settle-5*lift+5*thump;
   at(79,112,2*motion+swing*.15,1,()=>{box(-71,-6,142,25,10,fade(-5,18,pale,mid,deep),cocoa);
     line('M-61 9H56','#af4a2e',2);icing('M-55 1L27 1',2)});
   pivot(79,98,swing*.2,1+.12*squish-.08*pop+.06*thump,1-.15*squish+.28*pop-.08*thump);
   shape('M20 87Q27 75 56 80Q68 87 80 75Q109 68 130 84Q151 104 132 111Q110 121 87 110Q74 104 59 111Q20 125 20 87Z',fade(75,119,'#fff6e6','#ff8a9c','#bc386a'),cocoa);
   p.restore();
   at(79,73-7*motion+ty,-5*motion-12*pop+swing*.35,1,()=>{
     box(-56,-27,112,49,19,enamel(-25,-21,97),cocoa,3);
     icing('M-48 -9Q-44 -22 -26 -20H12');
     for(const [x,y,r] of [[-41,-5,5],[-31,13,4],[39,3,5],[33,-16,3],[-19,-15,3]])dot(x,y,r,'#944425',null);
     finishFace(0,-1,.74,'bee',0,[0,-22,.67],[0,21,.62]);
   });
   paw(26,99-14*pop,11-26*pop,.87);paw(133,96-14*pop,-12+26*pop,.87);
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.26-i*.06)*2.1),dir=i%2?-1:1;
       if(f>0&&f<1)dot(79+dir*(46+28*f),84-32*f+36*f*f,(3.2-i%2*.6)*Math.sin(Math.PI*f),i%2?honey:mid,cocoa,1.4);
     }
     if(pop>.15)gleam(132,36,pop*.85,snow,cocoa);
   }
 }
