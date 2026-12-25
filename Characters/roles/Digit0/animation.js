function cap_Digit0(){
  const prep=Math.sin(Math.PI*clamp(travel/.22));
  const slap=Math.sin(Math.PI*clamp((travel-.18)/.38));
  const bob=Math.sin(Math.PI*clamp((travel-.24)/.5));
  const dy=4*prep-8*bob-4*lift+thump*2.5;
  const tilt=-7*slap+5*bob+swing*.35;
  at(66,95+dy,tilt,1,()=>{
    p.translate(-66,-95);
    at(108,128,-9*motion+16*prep-34*slap+swing*.25,1,()=>{
      p.translate(-108,-128);
      const tail='M105 134C128 116 135 66 117 31C114 24 123 19 129 27C152 60 151 114 121 141Q111 146 104 139Z';
      shape(tail,fade(24,144,'#e6ab78','#ba6c45','#7e3f31'),cocoa,3);
      layer(tail,()=>{line('M124 31C142 62 141 107 119 132','#ffe9c68a',4);icing('M127 36C140 56 142 78 137 98',2.8)});
    });
    const ring='M66 23C102 23 114 54 114 86C114 119 101 144 66 144C31 144 18 119 18 86C18 54 30 23 66 23Z';
    shape(ring,enamel(48,46,108),cocoa,3.2);
    layer(ring,()=>{
      shape('M16 108Q66 138 116 108L116 148H16Z','#7c1a383a',null);
      for(const s of ['M25 46L49 58L41 72L16 62Z','M107 46L83 58L91 72L116 62Z','M17 104L42 96L49 112L26 125Z','M115 104L90 96L83 112L106 125Z'])shape(s,fade(42,126,snow,'#ffdfbd'),cocoa,2);
      icing('M36 37Q52 26 74 28M26 78Q25 94 31 106',3.4);spot(90,36,5,2.3,25);
    });
    line('M16 74Q11 85 16 96M116 74Q121 85 116 96',cocoa,7.4);line('M16 74Q11 85 16 96M116 74Q121 85 116 96','#ffe6a8',3.4);
    disk(66,111,20,15,null,cocoa,3.2);p.save();p.globalCompositeOperation='destination-out';disk(66,111,18.3,13.3,white,null);p.restore();
    shape('M20 140Q44 134 66 141Q88 147 112 139Q96 151 66 151Q36 151 20 140Z',fade(135,151,'#d2ffff','#44c9eb'),navy,2.2);
    for(const [x,y] of [[43,44],[89,42]]){dot(x,y,8.5,'#c98356',cocoa,2.5);dot(x,y,4.3,'#ffbfa8',null)}
    const head='M36 62C36 39 96 39 96 62C96 84 82 90 66 90C50 90 36 84 36 62Z';
    shape(head,glaze(56,48,48,'#f5c798','#cf8555','#99533a'),cocoa,2.8);
    layer(head,()=>{disk(66,66,26,20,fade(46,86,white,snow,'#ffe7c4'),null);spot(54,44,5,2.2,-16)});
    for(const [x,y,a] of [[44,88-9*motion+4*prep-14*bob,-14-16*motion-22*bob+6*lift],[88,86-12*motion+4*prep-14*bob,14+20*motion+22*bob-6*lift]])at(x,y,a,1,()=>{disk(0,0,9.5,6.5,fade(-6,7,'#d99566','#99533a'),cocoa,2.2);line('M-3 1V4M2 1V4',cocoa,1.4)});
    portrait(66,62,.77,-3,'lucky');dress([66,40,.64,-3],[66,84,.62,-3]);
  });
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.26-i*.05)*1.7);
      if(f>0&&f<1)bubble(124+i*7+14*f,132-68*Math.sin(Math.PI*f)-18*f,(3.2+i%2*1.6)*Math.sin(Math.PI*f));
    }
    const wf=clamp((travel-.28)*1.6);
    if(wf>0&&wf<1)disk(66,144,24+28*wf,4+3*wf,null,'#9ef6ff',2*Math.sin(Math.PI*wf));
  }
  bubble(136,46-12*motion,4.5+1.5*motion);bubble(145,62-9*motion,3+motion);if(awake)bubble(22,34-10*motion,3.8);
}
