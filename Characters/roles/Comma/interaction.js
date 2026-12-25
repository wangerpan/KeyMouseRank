function react_Comma(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'greet':
      f.hop=13*a;f.lean=11*a*Math.sin(t*3*pi);f.beat=a*Math.sin(t*9*pi);
      break;
    case 'hover':
    case 'near':
      if(v===1){f.bursts.push('foam');f.wave=w}
      if(v===3)f.wave=c;
      break;
    case 'pat':
      if(v===0){f.x=.32*w;f.y=-.28*a;f.rot=-14*w;add('foam');}
      break;
    case 'trick':
      if(v===1){f.y=-.56*a;f.rot=63*w;f.water=true}
      if(v===2){f.rot=-360*smooth(u);f.water=true;add('foam')}
      if(v===3){f.sx=1+.16*a;f.wave=a;add('bubble')}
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
      if(v===0){f.x=.38*w;f.y=-.48*a}
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=true;
      f.rot=[74*w,-spin-dive,27*w-dive,-10*b][v];
      f.x=[.23*w,.06*w,.55*w,.16*b][v];f.wave=v===2?a:loop(z,4);
      add(v===3?'bubble':'foam');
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
