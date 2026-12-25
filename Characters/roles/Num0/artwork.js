function cap_Num0(){
  dot(124,33-5*motion,7+1.4*motion,fade(22,42,white,'#dff8ff'),navy,2);
  dot(136,24-5*motion,7.5+motion,white,navy,2.2);dot(136,24-5*motion,2.8+.7*motion,'#c8f0ff',navy,1.5);
  if(awake)dot(114,22-6*motion,5.2,white,navy,1.8);
  shape('M114 36H134L129 44V58H119V44Z',fade(36,58,'#52607c','#252c44'),ink,2.5);box(112,34,24,6,3,brass,'#713d26',2);
  shape('M127 109H141L151 128H126Z',fade(109,128,'#ff786e','#c93349'),ink,2.5);line('M133 111L138 126M139 111L145 126','#ffd27a',2);
  const body='M14 86C14 53 38 41 80 42C122 43 144 56 144 86C144 115 122 126 80 126C38 126 14 117 14 86Z';
  shape(body,enamel(56,54,114),mint,3.2);
  layer(body,()=>{
    shape('M10 105H148V130H10Z',fade(105,128,'#df4455','#871f37'),null);line('M12 105H146',brass,4.2);
    line('M32 46Q26 76 31 104M114 46Q122 76 116 104',brass,5);line('M32 46Q26 76 31 104M114 46Q122 76 116 104','#7b4322',1.4);
    icing('M34 52Q68 45 108 50M126 60Q136 68 136 82',3.4);spot(124,56,5,2.3,24);
  });
  disk(72,78,37,32,brass,'#713d26',2.8);
  disk(72,78,30.5,26,glaze(66,68,36,white,snow,'#fff4cf','#ffdba8'),mint,2.3);
  dot(24,78,6.5,'#d6f9ff','#713d26',2);dot(22,76,2,white,null);
  disk(142,82,6,9,fade(74,90,'#fffcd4','#ffbd38'),ink,2.3);if(awake)gleam(147,82,.55+.18*motion,'#fff8a8','#8a4a1d');
  for(const x of [38,72,106]){
    dot(x,128,14.5,fade(114,142,'#ff736a','#c42e48','#6e1934'),ink,2.6);
    at(x,128,45*motion,1,()=>{line('M-9 0H9M0 -9V9','#ffd77a',2.2);dot(0,0,4.8,brass,'#713d26',1.8)});
  }
  const a=motion*2.1,rx=4.5*Math.sin(a),ry=-2.8*(1-Math.cos(a));
  line(`M${38+rx} ${128+ry}H${106+rx}`,'#713d26',7);line(`M${38+rx} ${128+ry}H${106+rx}`,brass,3.6);
  portrait(72,78,.77,-2,'peak');dress([72,56,.65,-2],[72,100,.65,-2]);
}
