function cap_BracketR(){
   const handle='M95 40H141V129H94';
   line(handle,cocoa,20);line(handle,mid,14);line(handle,shine,3);
   shape('M51 86Q29 88 24 60L6 56Q11 117 51 109Z',fade(54,109,snow,mid,deep),cocoa);
   body('M51 47Q29 51 35 76Q43 87 24 109Q23 142 77 142Q117 140 114 112Q103 95 126 89Q103 83 112 62Q116 43 93 42Z',58,69,93,cocoa);
   shape('M45 50Q57 19 91 32Q109 37 111 53Z',fade(29,52,white,pale,mid),bottom);
   box(37,47,77,10,5,brass,cocoa,2);leaf(75,36,.68,64+20*motion);
   icing('M43 67L42 77M38 106Q26 128 54 132');
   pinwheel(72,119,.7,18*motion);line('M52 119H43M93 119H101',pale,3);
   if(awake)bubble(13,38-15*motion,5);
   finishFace(72,78,.77,'pearl',2,[73,52,.7],[73,101,.6]);
 }
