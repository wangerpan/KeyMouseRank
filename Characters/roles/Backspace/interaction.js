function react_Backspace(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'press':
      f.reach=pressure;
      break;
    case 'greet':
      f.lean=14*a*Math.sin(4*pi*t);f.swing=-7*a*Math.sin(4*pi*t);
      f.hop=6*a;f.beat=a*Math.sin(4*pi*t);
      break;
    case 'hover':
    case 'near':
      if(v===0)f.reach=a;
      break;
    case 'pat':
      if(v===0){f.reach=abs(b);f.x=-.14*a;}
      break;
    case 'trick':
      if(v===1){f.x=-.17*a;f.reach=abs(w);f.sy=1+.1*a;add('bite')}
      if(v===2){f.rot=360*smooth(u);f.x=.26*w;f.y=-.16*a}
      if(v===3){f.reach=abs(b);f.thump=.9*wave;add('food')}
      break;
    case 'combo':
      add(role);
      break;
    case 'drag':
      f.reach=v===1?.98:abs(f.beat);
      break;
    case 'reunion':
      if(v===0)f.rot=-360*smooth(u);
      f.reach=abs(b);
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=v===3;
      f.rot=[-12*w,spin,-spin,66*a][v];f.reach=v===0?a:abs(b);f.wave=v===2?loop(z,4):w;
      if(v===0)add('bite');if(v===2)add('crumb');
      break;
    case 'peek':
      if(v===0)f.reach=.8;
      break;
    case 'tuck':
      f.reach=abs(loop(u));f.wave=-a;
      break;
  }
}
