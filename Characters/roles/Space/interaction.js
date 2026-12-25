function react_Space(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'greet':
      f.hop=14*a;f.swing=-7*a;f.beat=a*Math.sin(4*pi*t);
      break;
    case 'hover':
    case 'near':
      if(v===1){f.bursts.push('foam');f.wave=w}
      if(v===3)f.wave=c;
      break;
    case 'pat':
      if(v===0){f.wave=a;add('cloud');}
      break;
    case 'trick':
      if(v===1){f.y=-.52*a;f.rot=-42*w;f.water=true}
      if(v===2){f.y=-.39*a;f.rot=360*smooth(u);add('cloud')}
      if(v===3){f.rot=17*b;f.wave=c;f.thump=a;f.water=true;add('splash')}
      break;
    case 'combo':
      add(role);
      break;
    case 'drag':
      f.wave=loop(u,v+1);
      break;
    case 'land':
      f.water=true;
      break;
    case 'reunion':
      if(v===0){f.water=true;add('rainbow')}
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=true;
      f.rot=[62*w,-dive+20*w,10*w,180*smooth(z*1.6)*(1-smooth((u-.77)/.19))][v];
      f.x=[.18*w,.05*w,.03*b,.13*w][v];if(v===2)add('rainbow');
      break;
    case 'hide':
      add('foam');
      break;
    case 'peek':
      if(v===0){add(role);f.u=(phase%2.8)/2.8;f.amount=pulse(f.u)}
      break;
    case 'tuck':
      f.water=true;f.swing=13*loop(u);
      break;
  }
}
