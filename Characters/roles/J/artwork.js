function cap_J(){
   const cane='M106 43V99C106 151 34 149 30 100';
   line(cane,cocoa,36);line(cane,snow,30);
   p.save();p.lineCap='butt';p.setLineDash([13,14]);line(cane,mid,28);p.restore();line(cane,'#ffffff7d',3.2);
   at(30,88,25*motion,.98,()=>star(0,0,1.4,brass,cocoa));
   for(const sign of [-1,1]){
     at(102+sign*22,47,sign*19,.89,()=>{
       line('M0 0L0 -31M0 -12L-13 -22M0 -18L10 -26','#783c31',7);line('M0 -1L0 -31M0 -12L-13 -22M0 -18L10 -26','#f2ae56',3);
     })
   }
   kittenEar(72,61,-55,.79);kittenEar(131,61,52,.79);
   body('M66 62C66 27 137 27 138 62Q147 99 104 99Q60 96 66 62Z',86,44,75);
   disk(103,78,28,16,snow,null);
   finishFace(102,66,.8,'cat',0,[102,45,.69],[102,95,.62]);
 }
