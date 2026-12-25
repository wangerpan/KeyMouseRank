function react_Enter(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'greet':
      f.beat=a*Math.sin(t*8*pi);f.lean=12*a*Math.sin(pi*2*t);f.hop=7*a;
      break;
    case 'hover':
    case 'near':
      f.wave=v===3?c:a;f.reach=v===1?a:0;
      break;
    case 'pat':
      if(v===0){f.wave=a;add('letter');}
      break;
    case 'trick':
      if(v===1){f.y=-.16*abs(w);add('letters')}
      if(v===2){f.rot=31*w;f.x=.44*w;f.y=-.55*a;f.wave=c}
      if(v===3){f.x=-.46*w;f.rot=12*b;f.wave=c;f.y=-.28*a;add('plane')}
      break;
    case 'combo':
      if(v===2)f.x=-.38*abs(w);add('letters');
      break;
    case 'drag':
      f.wave=loop(u,3);
      break;
    case 'reunion':
      add(v===1?'heart':'letters');
      break;
    case 'jump':
      f.water=false;
      f.wave=loop(z,5);f.rot=[-8*w,spin,26*w,11*b][v];f.x=[0,.35*w,.52*w,.16*b][v];
      if(v===2){f.fold=a;add('planeBody')}
      if(v===3)add('chute');
      break;
    case 'hide':
      add('letter');
      break;
    case 'peek':
      if(v===0){add(role);f.u=(phase%2.8)/2.8;f.amount=pulse(f.u)}
      break;
    case 'tuck':
      f.wave=.64*loop(u,4);
      break;
  }
}
