// Separate pivots for the feet, jaw, skull, hat, tail and sleeves.
// (0,0) is the left incisor when closed. The incoming paper is behind the teeth.
const ink='#132926',rim='#fff2b5';
function sleeve(x,y,r){
  at(x,y,r,()=>{
    path('M-22 4Q-28 -32 -4 -34Q25 -37 23 10L9 13Z',v(-34,48,'#fbebbf','#b5b9a5','#707e78'),ink,3);
    rect(-25,-17,52,19,v(-17,19,'#f6edd4','#a8a99a'),6,ink,2.5);
    line('M-18 -12H12','#fffbe6',2);
    path('M-19 4Q-22 29 -5 26Q1 31 9 26Q22 26 18 3Z',v(2,23,'#2b7561','#45a983','#186153'),ink,3);
    line('M-6 25l-1 -9M8 25v-9',ink,2.2);
    for(let i=-1;i<=1;i++)oval(i*12,22,3.5,3.8,'#e8e0c4',ink,1);
  });
}
function visor(){
  const fabric=v(-54,12,'#74708a','#524f6a','#36374e','#242437');
  path('M-67 1Q-61 -59 -2 -56Q59 -52 67 8L60 17L-67 8Z',fabric,ink,4);
  line('M-66 -3Q-57 -56 -3 -54Q31 -52 43 -32','#bcad9b',2.8);
  line('M-1 -55Q-30 -46 -27 -5M2 -54Q36 -35 30 1','#272636',2.5);
  oval(-2,-56,9,4,'#6c6170',ink,2);
  for(let x of [39,50,60])oval(x,-14,2,2,ink,'#a5a09c');
  // Low brim and an embroidered Backspace symbol.
  path('M-67 -5Q-145 -3 -122 10Q-89 23 -27 12L63 13L63 4Q-6 -6 -67 -5Z','#272539',ink,3.4);
  path('M-66 -9Q-141 -6 -123 6Q-94 12 -28 6L61 10V1Z',fabric,ink,2);
  line('M-121 4q18 6 87 0','#bbb4a2',1.6);
  at(-5,-27,-.05,()=>line('M-18 0 -9 -10H14V10H-9Z M-4 -5 6 5 M-4 5 6 -5','#f8dba3',3.4));
}
function eyeball(x,y,side,b){
  at(x,y,-b.anger*side*.32-.03,()=>{
    if(b.raging){
      path('M-23 -14L23 -7Q19 26 -6 23Q-21 21 -23 -14Z','#ffe99a',ink,3);
      oval(-5,5,10,13,'#a52b13');oval(-6,6,4,10,'#361611');oval(-10,1,3,3,'#fff');
      line('M-25 -15H24','#331d12',7);return;
    }
    if(b.blink||b.smile>.61){
      line('M-19 6Q-7 '+(b.blink?10:-16)+' 19 5',ink,5);return;
    }
    const lid=lerp(-4,-20,b.open);
    const shape='M-22 '+lid+' Q-28 24 -2 23Q22 24 22 '+lid+'Z';
    cut(path(shape,v(-12,31,'#fff7cb','#f0d89b'),ink,3.6),()=>{
      const px=-8+b.dx*8,py=4+b.dy*5;
      oval(px,py,10.6,16,ink);
      oval(px-3,py-4,3.7,3.7,'#fffcd9');
      rect(-26,lid,60,5,'#45281b40')
    });
    line('M-23 '+(lid-1)+'q22 -2 47 0',ink,5);
    line('M-17 23q10 9 26 2','#164c42',2.6);
    line('M-13 30q8 4 14 1','#28614c',1.6);
    line('M-20 '+(lid-6)+'q14 -3 28 -1','#94deb0',2);
  });
}
function croc(x,y,scale,b,between){
  const {t,jaw,press,spring,fury,tail,arm}=b;
  const breath=sin(t*2.9)*.016;
  at(x,y,0,()=>{
    if(!folded)at(163,90,0,()=>oval(0,0,239,239,glow(0,0,239,'#030a08e0','#071510ac','#0f151200')),1,.25);
    at(168,93,0,()=>{
      const ty=-16+sin(t*3)*8-tail*39-fury*27;
      if(b.sweep>0){
        // Swing the same tail around its hip. Extend and fold back along the arc.
        const q=1-b.sweep,k=sin(q*PI);
        const tipX=132-(quiet?283:821)*k,tipY=-44-198*sin(q*PI*1.2);
        at(67,-50,0,()=>{
          const d='M-25 -5Q109 148 '+tipX+' '+tipY+'Q107 260 12 46Z';
          path(d,v(-146,240,'#84cda8','#2d9475','#115947'),ink,4);
          line('M-8 1Q103 147 '+tipX+' '+tipY,'#84c5a0',3)
        })
      }else at(67,-50,.05*sin(t*2.1)-.18*fury,()=>{
        const z=1+tail*.72;
        at(0,0,0,()=>{
          path('M-16 -4Q80 53 129 '+ty+'Q128 63 15 51Z',v(-16,69,'#77d69f','#20816b','#103b38'),ink,3.5);
          line('M53 18Q101 20 125 '+(ty+5),'#6bc49b',3);
          for(let i=0;i<3;i++)at(55+i*21,11-i*i*(4+tail*2),-.12-i*.18,()=>path('M-10 1L-5 -15L8 1','#285e52',ink,2));
        },z,1);
      });
      at(0,0,-.025*spring,()=>{
        path('M-98 -90L82 -101Q133 -67 102 -9Q78 10 -48 3Z',v(-75,76,'#165847','#368876','#124e41'),ink,4);
        path('M-100 -96L12 -97L73 -51 56 -8Q-18 8 -88 -4Z',v(-94,91,'#686855','#e9dfbf','#9aa598'),ink,3);
        line('M-65 -6l-6 -19M15 -9l20 -34','#767569',2.5);
        at(-36,-51,sin(t*3)*.065+.33*spring+.35*fury+(b.raging?sin(t*25)*.71:0),()=>{
          path('M-6 3L-11 44 0 57 12 44 7 3Z',u(-11,24,'#712f26','#ca613c','#8c3d2f'),ink,3);
          line('M-8 30L9 21M-8 40L10 31','#efb062',3);
          path('M-13 -4H12L7 10H-6Z','#ce6945',ink,3);
        });
        oval(49,-2,31,10,'#164338',ink,3);
      },1+press*.35,1-press*.66);
      const h=-93+press*62-spring*27+(breath*95)+b.dy*4;
      sleeve(-108-arm*50,-18-arm*65+press*8,.35+arm*1.7);
      at(-168+press*-18-b.lunge*52,h,b.tilt+.012*sin(t*3),()=>{
        const gape=jaw*61;
        path('M25 0L104 -23 139 15 90 34 35 18Z',v(-10,66,'#291a1f','#762728'),ink,3);
        if(jaw>.12){
          path('M1 4Q50 '+(-gape)+' 108 -19L132 5L41 '+gape+'Q38 9 1 4Z','#451e24');
          oval(66,20+13*jaw,27,9,'#af5546',ink,2);
        }
        // Lower jaw opens around the hinge at the cheek.
        at(123,11,-.48*jaw,()=>{
          at(-123,-11,0,()=>{
            path('M2 1Q-4 20 45 39Q114 67 165 31L190 6Z',v(5,48,'#d5ce91','#ffecb5','#86ac71'),ink,4);
            path('M9 2Q57 -2 103 9Q69 27 9 4Z','#bf5a4e',ink,2);
            for(let i=0;i<4;i++)at(24+26*i,11+i*2,.1,()=>path('M-10 0L-1 -19Q0 -21 9 1Z','#f9eac8',ink,2.5));
            line('M25 21Q62 45 106 41','#fff0af',3);
          });
        });
        between?.();
        // The cap moves a beat after the skull.
        at(146,13,.39*jaw,()=>{
          at(-146,-13,0,()=>{
            for(let i=0;i<5;i++)at(12+i*26,1+i*1.3,.09,()=>path('M-10 -6L0 17Q2 18 10 -6Z','#fff0d0',ink,2.5));
            const head='M-4 -9Q-3 -26 16 -36L54 -52L78 -100Q86 -119 113 -119H238Q274 -119 275 -88V9Q275 43 241 44L144 45Q130 43 131 6Q88 12 10 3Q-4 1 -4 -9Z';
            cut(path(head,v(-120,170,'#6db894','#3ca87d','#218069','#145749')),()=>{
              path('M213 -133H290V60H178Z',u(178,95,'#cc6651','#f19978','#ca5f51'),ink,3);
              path('M-10 -3Q50 3 142 -6L165 14H285V67H-10Z','#091d2645');
              path('M37 -62L126 -136H294L268 -93H76Z','#c0f6b242');
              line('M221 -64l27 35M252 -63l-33 34','#ffe1be',9);
              line('M6 -16L22 -29 61 -45M69 -56L87 -91','#9febb1',4.5);
              line('M212 -94L199 -32','#f2edaf94',2.5);
              for(let i=0;i<5;i++)oval(148+i*9,-12+(i%2)*7,2+i%2,2+i%2,'#154e44');
              for(const side of [-1,1])eyeball(130+side*30,-62,side,b);
              oval(24,-18,5,4,ink);oval(43,-20,4,3,ink);
              line('M121 7Q131 8 139 -2M134 -4l9 5',ink,3);
              texture(-8,-120,290,174,.115);
            });
            path(head,null,ink,4.3);
            line('M83 -99Q90 -114 114 -114H232Q255 -115 264 -104',rim,2.6);
            if(ended&&!work)shades();
            if(b.goggles){
              for(const x of [100,160])at(x,-61,0,()=>{
                rect(-31,-26,61,55,'#ffb04235',15,'#332e20',6);
                rect(-29,-25,58,51,null,14,'#eba732',3);
                line('M-19 3L-6 -16M-14 11L3 -13','#fff8',4)
              });
              line('M192 -64L260 -72','#2d2a27',14);
              line('M197 -66L259 -73','#896749',3)
            }
            if(b.sweat){at(180,-52+19*sin(time*8),.1,()=>path('M0 0Q21 26 0 26Q-18 23 0 0Z','#a5e1e2',ink,2.3))}
            if(b.raging){
              at(185,-91,.24*sin(time*19),()=>{
                line('M-15 -4q12 1 12 -12M3 -16q1 11 13 11M16 2q-14 0 -14 13M-5 14q0 -11 -11 -11','#ff5729',6)
              })
            }
            const lift=b.hat||0;
            at(146+10*b.tilt+lift*60,-111-abs(spring)*13-b.anger*5-lift*65,
              -.07-arm*.12+spring*.1+lift*1.23,visor);
          })
        })
      },1+press*.16-spring*.06,1-press*.46+spring*.12);
      sleeve(55-b.grab*144,-21-b.grab*44+press*5,-.25-b.grab*.85+spring*.19);
    });
  },scale);
}
function shades(){
  const u=clamp((time-enter-.3)/.4);
  if(!u)return;
  at(130,-63-180*(1-u)**3+5*sin(PI*u*3),-.015,()=>{
    const lens=v(-20,42,'#384c4d','#0a171a','#121a20');
    line('M-62 -16H93M-10 -8H10','#0a1515',7);
    for(const x of [-30,30])at(x,0,0,()=>{
      const p='M-26 -15H26L20 12Q18 25 -8 23Q-26 23 -26 -15Z';
      cut(path(p,lens,'#121612',4),()=>{
        path('M-14 25L9 -22H19L-5 25Z M2 25L24 -17H28L7 25Z','#b8ddde65');
        line('M-21 -12H17','#ffd89c',1.8)
      })
    });
  })
}
