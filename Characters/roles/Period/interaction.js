function react_Period(f,k,{v,u,a,w,b,c,wave,sign,role,add,pressure,t,z,spin,dive,j,phase}){
  switch(k){
    case 'greet':
      f.blink=t>.08&&t<.26;f.wink=t>.48&&t<.65;f.smile=false;f.hop=3*a;
      break;
    case 'hover':
    case 'near':
      if(k==='hover'&&v===1)f.shy=a;
      f.shut=clamp((v===1?.7:.42)*a);
      break;
    case 'pat':
      if(v===0){f.shut=.89*a;f.shy=.67*a;f.reach=0;f.swing=-6*a;}
      break;
    case 'trick':
      if(v===0)f.reach=0;
      if(v===1){f.pearl=.62*abs(w);f.shut=.35*abs(b)}
      if(v===2){f.rot=360*smooth(u);f.shut=.5*a;f.y=-.18*a}
      if(v===3){f.reach=a;add('gems')}
      break;
    case 'combo':
      f.shut=abs(c);add('gems');
      break;
    case 'drag':
      f.shut=[abs(b),.88,.18,.4][v];
      break;
    case 'land':
      f.reach=abs(sin(pi*2*u))*(1-u);
      break;
    case 'reunion':
      if(v===0)f.pearl=.45*abs(b);
      if(v===1)f.pearl=.44*a;
      add(v===1?'heart':role);
      break;
    case 'jump':
      f.water=[1,3].includes(v);
      f.reach=0;f.rot=[0,-spin,spin,12*w][v];
      if(v===0||v===2){
       f.pearl=f.arc;f.arc*=v===2?.43:0;f.shut=.35*a;f.reach=0;
       if(!v){f.sx=1;f.sy=1}
      }
      if(v===1)f.shut=a;
      if(v===3){f.reach=a;add('gems')}
      break;
    case 'hide':
      f.shut=pulse(u);
      break;
    case 'peek':
      f.shut=[.36,.89,.22,.67][v]+.1*a;
      break;
  }
}
