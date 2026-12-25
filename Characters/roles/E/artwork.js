function cap_E(){
   const back='M53 23Q104 25 143 16Q141 52 80 55L79 65Q107 70 130 64Q131 93 77 96L75 104Q106 116 145 108Q141 142 49 140Q17 113 27 66Q30 32 53 23Z';
   at(80,80,4*motion,1,()=>{p.translate(-80,-80);body(back,50,47,113);
     for(let i=0;i<3;i++){const y=21+43*i;at(84,y,i*5-7,1,()=>{shape('M-14 9L42 5Q33 20 -5 20Z','#ffdf95',null);icing('M-13 7L23 6',2.8)})}
   });
   shape('M26 64L8 76L28 87Z',brass,cocoa);
   shape('M40 44Q26 24 37 14Q57 17 62 35Q70 21 80 22L72 47Z',fade(15,44,pale,mid),bottom);
   disk(57,72,36,33,glaze(51,63,55,snow,pale,mid),bottom,2.7);
   box(36,105,42,27,4,snow,cocoa);line('M37 108L57 122L77 108',bottom,2);dot(57,120,4,mid,cocoa,1);
   wing(35,118,18*motion,.78);finishFace(57,70,.76,'pearl',2);
 }
