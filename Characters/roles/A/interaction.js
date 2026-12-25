function react_A(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'press':
      f.reach=.36*pressure;
      break;
    case 'greet':
      f.hop=14*Math.abs(Math.sin(2*pi*clamp(t/.55)))+8*a;
      f.lean=-8*a*Math.sin(t*3.5*pi);f.swing=f.lean*.7;
      break;
    case 'hover':
    case 'near':
      f.beat=v===3?abs(b):a*.52;f.reach=v===3?a:.24*a;
      break;
    case 'pat':
      if(v===0){f.swing=-2*a;f.sy=1+.12*a;f.reach=a;f.beat=a;add('flag');}
      break;
    case 'trick':
      if(v===1){f.y=-.48*a;f.rot=360*smooth(u);f.thump=1.5*pulse((u-.8)/.2)}
      if(v===2){f.swing=11*b;f.wave=c;f.reach=abs(w);add('flag')}
      if(v===3){f.travel=u*.55;f.y=-.33*a-.07*abs(c);f.swing=6*c;add('rope')}
      break;
    case 'combo':
      add('dust');
      break;
    case 'drag':
      f.reach=v===1?.9:abs(w);
      break;
    case 'reunion':
      if(v===0){f.reach=a;f.travel=u}
      if(v===2)f.travel=u;
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=false;
      f.rot=[5*b,-10*w,spin,27*w][v];f.wave=v===1?b:w;
      if(v===0)add('rocket');
      if(v===1){f.travel=z;add('flag')}
      if(v===2){f.sx-=.14*a;f.sy-=.18*a}
      if(v===3){f.thump=2*pulse((u-.76)/.19);add('dust')}
      break;
    case 'hide':
      add('rope');
      break;
    case 'peek':
      if(v===0){add(role);f.u=(phase%2.8)/2.8;f.amount=pulse(f.u)}
      break;
    case 'tuck':
      f.reach=a;f.travel=u*.55;
      break;
  }
}
