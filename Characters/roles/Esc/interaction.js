function react_Esc(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'greet':
      f.hop=4*a;f.swing=5*a*Math.sin(2*pi*t);
      break;
    case 'hover':
    case 'near':
      f.wave=-a+.44*wave;
      break;
    case 'pat':
      if(v===0){f.wave=-a;f.reach=.4*a;}
      break;
    case 'trick':
      if(v===1){f.sx=f.sy=1-.93*Math.pow(a,3);f.y=-.32*a;add('portal')}
      if(v===2){f.x=.35*sign*loop(u,2);f.y=-.19*abs(c);f.sx=1-.55*abs(c);add('portal')}
      if(v===3){f.wave=loop(u,7);f.y=-.6*a;f.rot=13*b;add('rotor')}
      break;
    case 'combo':
      if(v===2)f.x=.30*c;add(role);
      break;
    case 'drag':
      f.wave=v===2?loop(u,5):-.7*a;
      break;
    case 'reunion':
      if(v===0){f.x=.36*c;f.sx=1-.53*abs(c)}
      if(v===2)f.wave=-abs(c);
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=false;
      f.rot=[-13*w,15*w,9*b,6*b][v];
      if(!v)f.wave=loop(z,4);
      if(v===1){f.travel=z;add('portal')}
      if(v===2){f.wave=loop(z,9);add('rotor')}
      if(v===3){f.arc=z<.55?j*pulse(z/.55):z<.81?.48*j*pulse((z-.55)/.26):.22*j*pulse((z-.81)/.19);f.x=.18*w}
      break;
    case 'hide':
      add('portal');
      break;
    case 'peek':
      f.wave=v===0?a*.48:-.3*b;
      break;
    case 'tuck':
      f.wave=-a;f.travel=u;f.action=a;
      break;
  }
}
