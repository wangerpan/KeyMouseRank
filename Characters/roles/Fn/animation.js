function cap_Fn(){
   const wind=smooth(travel/.16)*(1-smooth((travel-.16)/.1));
   const lap=smooth((travel-.15)/.75);
   const a=72,b=18,ca=Math.cos(-.576),sa=Math.sin(-.576);
   const pt=phi=>{const lx=a*Math.cos(phi),ly=b*Math.sin(phi);return [80+lx*ca-ly*sa,78+lx*sa+ly*ca,Math.sin(phi)>=0]};
   const p0=pt(.52),phi=.52+.28*wind-2*Math.PI*lap,[px,py,front]=pt(phi);
   const sx=99+31*motion+(px-p0[0]),sy=95-24*motion+(py-p0[1]);
   const drawStar=()=>{
     if(action)for(let i=1;i<=4;i++){
       const [tx,ty,tf]=pt(phi+i*.16);
       if(tf===front)dot(tx-(p0[0]-99-31*motion),ty-(p0[1]-95+24*motion),action*(3.8-i*.6),honey,cocoa,1);
     }
     at(sx,sy+thump*3,12+motion*45+360*lap,1+.15*action,()=>star(0,0,1.26,honey,cocoa));
   };
   at(80,80+thump*2,-6*wind+8*action+swing*.35,1,()=>{
     p.translate(-80,-80);
     const ring='M12 123C-3 97 111 13 143 31Q170 55 63 120Q26 138 12 123Z';
     line(ring,navy,11);line(ring,brass,7);
     if(!front)drawStar();
     dot(80,80,56,enamel(55,45,112),navy,3.1);
     disk(80,80,29,55,null,deep,2.5);
     line('M35 49Q80 73 125 49M32 108Q82 86 129 108','#2348979c',3);
     icing('M33 66Q42 33 79 30',3.4);
     shape('M41 77Q38 58 69 52Q116 45 119 79Q114 101 80 99Q43 98 41 77Z','#a0f9ffac',null);
     const orbit='M12 123Q29 144 93 99Q153 56 145 35';
     line(orbit,navy,11);line(orbit,brass,6);
     if(front)drawStar();
     jewel(33,31,11+.8*action,'#9eff90');gleam(117,125,.61+.32*action,snow,navy);
     finishFace(79,73,.85,'lucky',-9,[76,48,.76,-10],[82,97,.65,-9]);
   });
 }
