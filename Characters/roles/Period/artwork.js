function pearlie(){
   const rim='#85365d';
   const fan='M24 104Q4 96 16 74Q5 56 27 49Q25 27 48 32Q60 7 79 26Q99 9 111 34Q135 30 132 55Q152 64 138 82L115 117Z';
   shape(fan,enamel(56,32,108),rim,3.1);
   layer(fan,()=>{
     for(const [x,y,a] of [[17,74,-9],[27,49,-8],[48,32,-7],[79,26,-5],[111,34,7],[132,55,5]]){
       shape(`M80 110Q${x+a} ${y+24} ${x} ${y}Q${x+10} ${y+28} 80 110Z`,'#a829655e',null);
       line(`M${x+6} ${y+7}Q${x+12} ${y+26} 80 110`,'#fff4e2ad',2.6);
     }
     icing('M52 32Q61 19 71 28M87 26Q98 20 105 33',3.2);
   });
   disk(76,99,58,22,'#863365',rim,2.2);
   for(const offset of [0,-16]){
     at(offset,0,0,1,()=>{
       shape('M109 37Q109 30 116 34L152 80Q156 85 150 92L106 133Q96 139 101 126L139 84Z',
         gradient(125,35,140,120,'#fff1c4','#ffaf85','#fff0b3','#fa8390'),rim,2.5);
       icing('M117 40L145 77M148 89L126 109',2.5);
     });
   }
   const gem=glaze(55,56,61,white,'#fffde9','#ffe2ef','#c29cef','#9062b5');
   dot(68,77,37,gem,plum,2.7);
   icing('M39 69Q45 49 66 46',4);
   line('M50 102Q71 117 96 91','#9bfbffa8',3);
   spot(50,57,6,3,-40,white);
   shape('M12 93C39 109 91 112 128 91Q125 118 109 120Q100 138 80 135Q63 151 47 132Q28 133 26 115Q13 111 12 93Z',fade(97,145,pale,mid,deep,bottom),rim,3.1);
   line('M17 99Q66 124 121 98','#fff6bf',4);
   line('M26 115L22 106M47 132L40 115M80 135L84 116M109 120L113 109',rim,1.9);
   for(const [x,y] of [[58,125],[68,129],[96,119]])dot(x,y,2.2,shine,null);
   portrait(68,77,.83,-4,'pearl');dress([66,50,.77,-5],[68,102,.72,2]);
   for(const [x,y,r] of [[110,57-14*motion,1.1],[122,44-16*motion,.48],[25,56-24*motion,.55]])
     gleam(x,y,r,white,'#a34477');
 }
