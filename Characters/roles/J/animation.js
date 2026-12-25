function cap_J(){
   const wind=smooth(travel/.22)-smooth((travel-.22)/.16);
   const flick=smooth((travel-.2)/.18)-smooth((travel-.74)/.26);
   const tilt=8*wind-12*flick+swing*.35;
   const toss=clamp((travel-.26)/.46);
   const tossArc=Math.sin(Math.PI*toss);
   at(102,72+thump*3,tilt,1,()=>{
     p.translate(-102,-72);
     const cane='M106 43V99C106 151 34 149 30 100';
     line(cane,cocoa,36);line(cane,snow,30);
     p.save();p.lineCap='butt';p.setLineDash([13,14]);line(cane,mid,28);p.restore();line(cane,'#ffffff7d',3.2);
     if(toss===0||toss===1){
       at(30,88,25*motion+swing*1.1+lift*14,.98,()=>star(0,0,1.4,brass,cocoa));
     }
     for(const sign of [-1,1]){
       at(102+sign*22,47,sign*(19+thump*4+6*flick),.89,()=>{
         line('M0 0L0 -31M0 -12L-13 -22M0 -18L10 -26','#783c31',7);line('M0 -1L0 -31M0 -12L-13 -22M0 -18L10 -26','#f2ae56',3);
       })
     }
     kittenEar(72,61,-55-8*flick,.79);kittenEar(131,61,52+8*flick,.79);
     body('M66 62C66 27 137 27 138 62Q147 99 104 99Q60 96 66 62Z',86,44,75);
     disk(103,78,28,16,snow,null);
     finishFace(102,66,.8,'cat',0,[102,45,.69],[102,95,.62]);
   });
   if(action&&toss>0&&toss<1){
     const sx=30+18*tossArc,sy=88-74*tossArc;
     at(sx,sy,toss*360,Math.max(.3,.98+.28*tossArc),()=>star(0,0,1.4,brass,cocoa));
     for(let i=0;i<3;i++){
       const d=clamp((toss-i*.1)*1.4);
       if(d>0&&d<1)dot(sx-8+i*9,sy+14+14*d,Math.max(.4,3.5*Math.sin(Math.PI*d)),'#fff58c',cocoa,1);
     }
   }
   const clink=smooth((travel-.7)/.1)-smooth((travel-.8)/.15);
   if(action&&clink>.05)gleam(30,88,clink*1.2,white,null);
 }
