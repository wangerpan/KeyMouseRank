function cap_Num4(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const hopArc=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.76))):0;
  const trot=action?Math.sin(Math.PI*4*clamp((travel-.18)/.76)):0;
  const bodyY=-14*hopArc+5*prep+thump*3;
  const bodyTilt=-7*hopArc+3*prep;
  at(88,96+bodyY,bodyTilt,1,()=>{
    p.translate(-88,-96);
    for(const [x,y,s] of [[36,108,1],[60,108,-1],[88,133,1],[114,133,-1]]){
      at(x,y,s*(14*motion+18*prep+22*trot*hopArc+thump*12)+swing*1.2,1,()=>{
        shape('M-7 -2L7 -2L11 16L0 13L-11 16Z',fade(-2,16,'#ffba75','#d95384'),plum,2.5);
        line('M0 -2V13',plum,1.8);
      });
    }
    at(134,94,-16*motion-28*hopArc+swing*.6,1,()=>{
      shape('M0 -8L16 -18L14 6L0 4Z',fade(-16,6,'#fff0a8','#ff9954'),plum,2.3);
    });
    const body='M106 14L122 30V86H142V108H122V140H82V108H20L18 92Z';
    shape(body,enamel(90,56,104),plum,3.2);
    layer(body,()=>{
      shape('M106 14L82 108H122V30Z','#ffffff3a',null);
      shape('M18 92H142V108H18Z','#8f1e6045',null);
      shape('M98 46L120 72L98 98L76 72Z',glaze(96,66,28,white,'#fff5fb','#ffd8ee'),null);
      line('M106 14L82 108M20 92H140M82 108L122 140','#ffffff88',2.2);
      icing('M98 28L34 86',3);
    });
    shape('M74 48L44 86H74Z',null,plum,3);
    p.save();p.globalCompositeOperation='destination-out';
    shape('M73 50L46 85H73Z',white,null);p.restore();
    for(const [x,y] of [[30,98],[132,98],[102,126]])dot(x,y,3.5,brass,plum,1.6);
    portrait(98,72,.72,0,'lucky');dress([98,50,.62,0],[98,94,.61,0]);
  });
  if(action)for(const [dx,dy,k] of [[-18,-26,.6],[152,22,.55],[154,126,.5]]){
    gleam(dx,dy+10*hopArc,k*hopArc,'#fff3a8',plum);
  }
}
