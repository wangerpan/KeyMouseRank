function cap_F13(){
  const lift=-6*motion;
  line('M60 128L52 145M104 128L112 145',ink,7);line('M60 128L52 145M104 128L112 145',brass,3);
  dot(51,145,5,ink,ink,1.5);dot(113,145,5,ink,ink,1.5);
  line('M130 98Q149 102 145 120Q142 130 134 128',ink,3.4);
  dot(134,128,7.5,fade(121,135,'#ff8c9e','#d92e54'),ink,2.2);
  at(0,lift,0,1,()=>{
    line('M52 46L34 40',ink,5);
    dot(28,36,15,brass,ink,2.6);dot(28,36,10,glaze(26,34,11,white,'#fff8c4','#ffd257'),cocoa,1.8);
    const bellows='M46 62L52 54L48 48L55 41L52 34H112L109 41L116 48L112 54L118 62Z';
    shape(bellows,fade(34,62,'#585578','#2b2742'),ink,2.6);
    line('M54 41H110M50 48H114M53 54H111','#9c98bf88',2);
    box(52,24,60,12,5,brass,ink,2.4);box(104,18,12,7,3,mid,ink,2);
    if(awake)star(24,25,.65+.35*motion,'#fff89e',cocoa);
  });
  const body='M32 62Q82 54 132 62Q140 96 130 130Q82 138 34 130Q24 96 32 62Z';
  shape(body,enamel(56,74,82),mint,3.2);
  layer(body,()=>{
    box(26,72,18,46,6,'#11444c44',null);box(120,72,18,46,6,'#11444c44',null);
    icing('M40 66Q82 60 124 66',3);
  });
  dot(82,84,37,brass,ink,2.8);dot(82,84,32,'#2f3754',ink,2.2);
  at(82,84,14*motion,1,()=>{
    for(let i=0;i<6;i++)at(0,0,i*60,1,()=>line('M16 -26L28 -14','#7286b8',2));
  });
  dot(82,84,28,glaze(74,74,34,white,'#f4fffa','#c9f8ec'),mint,2.2);
  icing('M60 72Q66 60 80 59',3.2);
  portrait(82,84,.76,0,'peak');dress([82,62,.64,0],[82,106,.63,0]);
}
