function react_C(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'press':
      f.wave=pressure;
      break;
    case 'greet':
      f.beat=a*Math.sin(3*pi*t);f.look=3*a;f.lean=6*a;f.hop=5*a;
      break;
    case 'hover':
    case 'near':
      f.wave=v===3?b:w*.45;
      if(k==='hover'&&v===1){f.beat=a;f.swing=11*a;f.blink=a>.48}
      break;
    case 'pat':
      if(v===0){f.x=-.12*loop(u)*sign;f.shy=.57*pulse(u*2);f.swing=14*w;}
      break;
    case 'trick':
      if(v===1){f.rot=360*smooth(u);f.wave=-a;f.sy=1-.16*a}
      if(v===2){f.x=(aim.x||sign)*.32*a;f.y=-.35*a;f.reach=a;f.beat=a;f.rot=18*w;add('paw')}
      if(v===3){f.wave=a;f.rot=-360*smooth(u);f.x=-.33*w;f.y=-.1*a;f.shy=.35*a}
      break;
    case 'combo':
      add(role);
      break;
    case 'drag':
      f.wave=sin(4*pi*u)*.92;
      break;
    case 'reunion':
      if(v===0)f.rot=-360*smooth(u);
      if(v===1)f.cling=a;
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=false;
      f.rot=[10*b,spin,-20*w,0][v];f.wave=v===1?a:b;
      if(v===0)f.lift=abs(w);
      if(v===2){f.beat=a;f.x=.24*w;add('star')}
      if(v===3){const flat=pulse((u-.74)/.23);f.sx+=.38*flat;f.sy-=.51*flat;f.blink=flat>.4}
      break;
    case 'tuck':
      f.shy=.87*a;
      break;
  }
}
