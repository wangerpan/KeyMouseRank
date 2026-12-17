(function () {
'use strict';

const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const pi=Math.PI;

const iconPaths={
 keys:'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM6 9h.3m3.6 0h.3m3.6 0h.3m3.6 0h.3M6 12h.3m3.6 0h.3m3.6 0h.3m3.6 0h.3M8.5 15.5h7',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4'
};

const companions=[
 {"id":"A","key":"A","legend":"A","zh":"登山小勇士","en":"Summit","line":["两条腿撑起 A 的斜边，腰间的指南针扣住横杠。","Two climbing boots and a compass belt shape the A."],"hello":["下一站，山顶！","To the summit!"],"look":["wool","none","knit",1],"colors":["#ffcd81","#ff7141","#e33c33","#8d3041"],"group":"letters"},
 {"id":"B","key":"B","legend":"B","zh":"胖胖蜂","en":"Bumble","line":["嗡嗡扇动一大一小两片翅膀，刚好拼成 B。","Two buzzing wings form the loops of a B."],"hello":["分你一勺蜂蜜！","A spoonful of honey!"],"look":["cap","sun","none",0],"colors":["#fff6aa","#ffce38","#f68a19","#a65126"],"group":"letters"},
 {"id":"C","key":"C","legend":"C","zh":"月牙猫","en":"Crescent","line":["尾巴一卷，整只猫就弯成了 C。","A striped tail curls into a C for a nap."],"hello":["喵，星星给你。","A star for you!"],"look":["beret","round","knit",0],"colors":["#fff1ab","#ffb348","#f27a2a","#a5462c"],"group":"letters"},
 {"id":"D","zh":"帆船船长","en":"Dory","line":["直立的桅杆和鼓起的风帆围出 D，船头迎风起伏。","A mast and a billowing sail trace a D."],"hello":["顺风，出发！","Full sail!"],"colors":["#afffff","#42dded","#188dd0","#243286"],"look":["cowboy","none","sailor",0],"key":"D","legend":"D","group":"letters"},
 {"id":"E","zh":"羽毛信使","en":"Quill","line":["三层飞羽从背脊伸出，扇动时像一个 E。","Three flights of feathers fan out like an E."],"hello":["接住这封信。","Mail for you!"],"colors":["#ffe8a4","#ff9674","#e35561","#8c344b"],"look":["cap","round","none",1],"key":"E","legend":"E","group":"letters"},
 {"id":"F","zh":"风向狐","en":"Flick","line":["两条长尾化成 F 的横笔，替你探风。","Two banner tails flutter from the stem of F."],"hello":["风往右边吹。","Wind from the west!"],"colors":["#fff0a2","#ffa134","#ef6721","#8b3729"],"look":["bucket","none","bell",2],"key":"F","legend":"F","group":"letters"},
 {"id":"G","zh":"卷尾龙","en":"Gizmo","line":["尾巴沿着 G 向内打卷，尖端还会变色。","A chameleon curls its tail into the bar of G."],"hello":["藏好啦！","Can you spot me?"],"colors":["#f3ffaf","#abea4b","#27b979","#116255"],"look":["none","half","wreath",4],"key":"G","legend":"G","group":"letters"},
 {"id":"H","zh":"树屋鸮","en":"Hoot","line":["两棵树夹着一座横桥，横桥上的小鸮是 H 的守夜员。","A small owl guards the crossbeam of H."],"hello":["天亮再换班。","My watch ends at dawn."],"colors":["#c9ffee","#42e3ae","#219887","#105659"],"look":["wool","monocle","none",3],"key":"H","legend":"H","group":"letters"},
 {"id":"I","zh":"线轴宝宝","en":"Indie","line":["一圈毛线绕在 I 的两块挡板之间。","A spool of soft yarn turns between the bars of I."],"hello":["留个线头给你。","Catch the thread!"],"colors":["#fff7df","#ffaace","#e566a2","#9e3869"],"look":["bow","none","longtie",1],"key":"I","legend":"I","group":"letters"},
 {"id":"J","zh":"糖杖鹿","en":"Jolly","line":["长长的糖杖在脚下弯成 J，挂得住一颗星。","A candy cane bends into the hook of J."],"hello":["甜不甜呀？","Candy for you!"],"colors":["#ffe3eb","#ff8492","#dc4560","#7c284d"],"look":["wool","none","bell",2],"key":"J","legend":"J","group":"letters"},
 {"id":"K","zh":"功夫螳螂","en":"Kicks","line":["一只前肢上挑，一条长腿斜踢，摆好 K 的架势。","One raised arm and one kick form a K."],"hello":["嘿，接招！","High kick!"],"colors":["#f3ffaf","#abea4b","#27b979","#116255"],"look":["none","goggles","phones",0],"key":"K","legend":"K","group":"letters"},
 {"id":"L","zh":"轮滑靴","en":"Lace","line":["靴筒弯到鞋尖，两个小轮子托起 L。","Two tiny wheels carry an L-shaped boot."],"hello":["带你滑一圈！","Roll with me!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["aviator","none","watch",4],"key":"L","legend":"L","group":"letters"},
 {"id":"M","zh":"月夜蝠","en":"Momo","line":["尖耳连着展开的双翼，拼出 M 的两个山峰。","Pointed ears and spread wings peak twice like M."],"hello":["要去看月亮吗？","Moonlight flight?"],"colors":["#efdfff","#bc9aff","#8059d6","#4a287c"],"look":["wizard","none","tie",4],"key":"M","legend":"M","group":"letters"},
 {"id":"N","zh":"山谷龙","en":"Nori","line":["两段竖起的身体连着一条斜背，像走过山谷的 N。","A long diagonal back joins the uprights of N."],"hello":["山那头见。","Over the ridge!"],"colors":["#afffff","#42dded","#188dd0","#243286"],"look":["bucket","pilot","none",4],"key":"N","legend":"N","group":"letters"},
 {"id":"O","zh":"甜甜圈","en":"Orbit","line":["糖霜绕着圆心流淌，留下一个空心的 O。","Frosting circles the open middle of O."],"hello":["撒点彩糖！","More sprinkles!"],"colors":["#fff7df","#ffaace","#e566a2","#9e3869"],"look":["chef","heart","none",0],"key":"O","legend":"O","group":"letters"},
 {"id":"P","zh":"泡泡企鹅","en":"Pip","line":["长柄上的企鹅吹出一颗圆泡泡，正好撑起 P。","A penguin on a pole puffs up the loop of P."],"hello":["噗，别戳破哦！","Don't pop it!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["beret","none","phones",4],"key":"P","legend":"P","group":"letters"},
 {"id":"Q","zh":"寻宝镜","en":"Quest","line":["圆镜框伸出一截斜柄，Q 正在寻找脚印。","A tilted handle gives the round lens its Q tail."],"hello":["有新线索了！","Found a clue!"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["cowboy","monocle","none",0],"key":"Q","legend":"Q","group":"letters"},
 {"id":"R","zh":"冲刺兔","en":"Relay","line":["竖起的耳朵和斜伸的后腿，把弧线跑成 R。","A round cheek and a kicked-out leg make R."],"hello":["追上风啦！","Caught the wind!"],"colors":["#ffe3eb","#ff8492","#dc4560","#7c284d"],"look":["none","goggles","knit",1],"key":"R","legend":"R","group":"letters"},
 {"id":"S","key":"S","legend":"S","zh":"贪吃小蛇","en":"Squiggle","line":["脑袋向右探，尾尖往左翘，游出一道 S。","Head to the right, tail to the left, sliding into an S."],"hello":["嘶……有点饿了！","Snack time?"],"look":["none","star","tie",3],"colors":["#e9ff98","#93df4b","#28b779","#096563"],"group":"letters"},
 {"id":"T","zh":"蘑菇伞","en":"Toadstool","line":["宽菌盖撑在短柄上，像一把 T 形小伞。","A broad cap shelters the stem of T."],"hello":["进来躲躲雨。","Stay dry under here."],"colors":["#fff0be","#ff8663","#f34c40","#92233a"],"look":["none","round","leaf",2],"key":"T","legend":"T","group":"letters"},
 {"id":"U","zh":"磁力宝","en":"Umi","line":["两极朝上，弧形磁铁把小星星吸进 U。","Two poles draw stars into the bend of U."],"hello":["好像被吸住了。","A magnetic pull!"],"colors":["#ffe3a3","#ff7467","#d83550","#8c2247"],"look":["none","pixel","tie",1],"key":"U","legend":"U","group":"letters"},
 {"id":"V","zh":"俯冲隼","en":"Vero","line":["双翼向上，尾羽向下，迎风滑出 V。","Wings point skyward above a V-shaped dive."],"hello":["瞄准，俯冲！","Ready, dive!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["aviator","pilot","none",0],"key":"V","legend":"V","group":"letters"},
 {"id":"W","zh":"浪花双生","en":"Waves","line":["两朵浪花在中间碰头，连起 W 的两道波谷。","Two curling waves meet in the middle of W."],"hello":["啪，击个掌！","Splash five!"],"colors":["#afffff","#42dded","#188dd0","#243286"],"look":["bow","none","sailor",0],"key":"W","legend":"W","group":"letters"},
 {"id":"X","zh":"交叉海星","en":"Xena","line":["四条软软的腕足斜向伸展，像一个会跳舞的 X。","Four reaching arms cross into a dancing X."],"hello":["四只手都给你。","Four high fives!"],"colors":["#fff0a2","#ffa134","#ef6721","#8b3729"],"look":["none","heart","bell",3],"key":"X","legend":"X","group":"letters"},
 {"id":"Y","zh":"树枝鹿","en":"Yarrow","line":["两根长角分叉向上，细长的脖子托起 Y。","Branching antlers grow from the stem of Y."],"hello":["听见树叶了吗？","Hear the leaves?"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["none","half","bell",2],"key":"Y","legend":"Y","group":"letters"},
 {"id":"Z","zh":"闪电貂","en":"Zippy","line":["一截尾巴折了两次，在身后留下一道 Z 形闪电。","A lightning tail zigzags into a Z."],"hello":["咻，我又回来了！","Back in a flash!"],"colors":["#ffffca","#ffe052","#f59324","#9b472a"],"look":["cap","pixel","none",3],"key":"Z","legend":"Z","group":"letters"},
 {"id":"Digit0","zh":"泳圈獭","en":"Buoy Otter","line":["圆泳圈是0，翘起的水獭尾恰好弯成右括号。","A buoyant 0 ring with a curved parenthesis tail."],"hello":["扑通！抓紧泳圈一起漂呀！","Splash! Hop in the ring and float!"],"colors":["#fff0cf","#ff8c57","#e84a3c","#8a2237"],"key":"0","legend":") 0","group":"digits","look":["bucket","none","sailor",1]},
 {"id":"Digit1","zh":"星火一号","en":"Flare One","line":["火箭立成 1，喷口下的火球给感叹号点了个点。","The rocket stands like a 1. Its flame makes the dot of an exclamation point."],"hello":["点火起飞啦！","Ignition! Blast off!"],"colors":["#fff2c4","#ff914d","#e3424c","#862041"],"key":"1","legend":"! 1","group":"digits","look":["none","goggles","longtie",1]},
 {"id":"Digit2","zh":"旋纹蜗牛","en":"Twirl","line":["蜗牛的背壳盘成 @，小脚滑出 2 的弧线。","An @ shell rides a foot that curls into a 2."],"hello":["慢慢滑过来啦！","Gliding over slowly!"],"colors":["#e9fff2","#6ee4c1","#20a899","#175a6c"],"key":"2","legend":"@ 2","group":"digits","look":["none","half","leaf",2]},
 {"id":"Digit3","zh":"织云朵朵","en":"Cloud Loom","line":["两朵云卷成 3，彩绳交织出井号。","Two curls of cloud make a 3, stitched with a #."],"hello":["云朵编好啦！","Freshly woven clouds!"],"colors":["#f2faff","#9ed5ff","#5c91f0","#3a4c9c"],"key":"3","legend":"# 3","group":"digits","look":["wool","none","phones",3]},
 {"id":"Digit4","zh":"存钱小猪","en":"Penny Sail","line":["猪猪船和白帆拼出 4，金带绕着桅杆画出美元符号。","A piggy bank and its sail form a 4. Gold ribbon curls into a dollar sign."],"hello":["满载金币出航！","Setting sail with coins!"],"colors":["#fff0f6","#ffaad0","#eb629a","#912c62"],"key":"4","legend":"$ 4","group":"digits","look":["none","monocle","sailor",1]},
 {"id":"Digit5","zh":"滑板壁虎","en":"Kickflip","line":["小壁虎卷成 5，斜板与两只车轮拼出百分号。","A gecko curls into a 5. The slanted board and wheels make a percent sign."],"hello":["一起去滑板场！","Watch this kickflip!"],"colors":["#f7ffbf","#a6ec52","#40b649","#1d6b47"],"key":"5","legend":"% 5","group":"digits","look":["none","sun","phones",0]},
 {"id":"Digit6","zh":"松果卷尾","en":"Hazel","line":["尖耳朵像脱字符，松鼠的蓬松尾巴卷成 6。","The squirrel has a caret for ears and a fluffy 6 for a tail."],"hello":["分你一颗松果！","Want a shiny acorn?"],"colors":["#fff1cf","#ffba63","#df7331","#853827"],"key":"6","legend":"^ 6","group":"digits","look":["none","round","knit",2]},
 {"id":"Digit7","zh":"彩带舞者","en":"Ribbon Dancer","line":["沿着 7 形平衡木滑下，彩带绕出一个 &。","The dancer glides along a 7, trailing an ampersand ribbon."],"hello":["稳稳落地！","Stuck the landing!"],"colors":["#fceeff","#d694ff","#944fe0","#4f2785"],"key":"7","legend":"& 7","group":"digits","look":["bow","none","wreath",3]},
 {"id":"Digit8","zh":"星芒小章鱼","en":"Star Arms","line":["两团圆滚滚的身体叠成 8，触手向外展开成星号。","Two round lobes form an 8. Little arms stretch into an asterisk."],"hello":["击个掌吧！","High five!"],"colors":["#e2fbff","#65d8ff","#2587e8","#224391"],"key":"8","legend":"* 8","group":"digits","look":["beret","none","bell",4]},
 {"id":"Digit9","zh":"弯月气球","en":"Balloon Nine","line":["左括号是气球的翅膀，长尾巴在风里飘成 9。","A curved bracket makes a wing and the tail completes a 9."],"hello":["乘着微风飘高高！","Floating high on a breeze!"],"colors":["#fff8c9","#ffd059","#f58a2e","#9c4128"],"key":"9","legend":"( 9","group":"digits","look":["none","star","camera",2]},
 {"id":"Grave","zh":"冲浪鳐","en":"Ripple","line":["波浪号是舒展的翅膀，反引号藏在上翘的尾尖。","A tilde spans the fins and a backtick tips the tail."],"hello":["浪来啦！","Ride the swell!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["none","sun","sailor",0],"key":"反引号","legend":"~ `","group":"marks"},
 {"id":"Minus","zh":"双层饼干","en":"Crumb","line":["短横和下划线叠在一起，夹着一层软糖。","A dash and an underscore sandwich a gummy filling."],"hello":["掰一半给你。","Half for you!"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["chef","none","tie",0],"key":"-","legend":"_ -","group":"marks"},
 {"id":"Equal","zh":"急救包","en":"Patch","line":["两道等号绑带中间，亮着加号形的小灯。","An equals sign straps a glowing plus in place."],"hello":["小伤口交给我。","All patched up!"],"colors":["#fff0be","#ff8663","#f34c40","#92233a"],"look":["cap","half","none",2],"key":"=","legend":"+ =","group":"marks"},
 {"id":"BracketL","zh":"翻页书龙","en":"Folio","line":["方括号撑起书脊，花括号卷成两片书页。","A square spine opens into curly pages."],"hello":["从这页读起吧。","Let's start here."],"colors":["#efdfff","#bc9aff","#8059d6","#4a287c"],"look":["wizard","monocle","none",1],"key":"[","legend":"【 { [","group":"marks"},
 {"id":"BracketR","zh":"花茶壶","en":"Chai","line":["右方括号做壶把，右花括号勾出茶壶的肚子。","A square handle meets a curly teapot rim."],"hello":["茶刚刚好。","Tea is ready!"],"colors":["#ffe8a4","#ff9674","#e35561","#8c344b"],"look":["none","round","wreath",0],"key":"]","legend":"】 } ]","group":"marks"},
 {"id":"Backslash","zh":"竹节虫","en":"Bamboo","line":["反斜杠撑起斜身，竖线是它笔直的手杖。","A backslash leans on a straight pipe staff."],"hello":["慢慢走，别着急。","Easy does it."],"colors":["#c9ffee","#42e3ae","#219887","#105659"],"look":["cowboy","none","phones",4],"key":"反斜杠","legend":"| \\","group":"marks"},
 {"id":"Semi","zh":"初雪团","en":"Flurry","line":["冒号是上下两团雪，分号的小尾巴在雪地划出一道弧。","Colon snowballs leave a semicolon trail."],"hello":["再滚一圈！","One more roll!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["wool","round","knit",0],"key":";","legend":": ;","group":"marks"},
 {"id":"Quote","zh":"引语精灵","en":"Echo","line":["一对引号化成耳朵，单引号是它飘起的小尾巴。","Quote marks perk up as ears and a little tail."],"hello":["想说就说吧。","Tell me a story."],"colors":["#fceaff","#e5beff","#9179e9","#593699"],"look":["none","heart","longtie",0],"key":"'","legend":"\" '","group":"marks"},
 {"id":"Comma","key":",","legend":"《 < ,","zh":"飞翼小鱼","en":"Skipper","line":["逗号弯成鱼身，「<」是侧鳍，「《」展开成双翼。","A curved comma, a < fin and a pair of 《 wings."],"hello":["接住这串泡泡！","Catch a bubble!"],"look":["cap","none","sailor",1],"colors":["#a3fffc","#31daf0","#158ddd","#2645a0"],"group":"marks"},
 {"id":"Period","key":".","legend":"》 > .","zh":"珍珠贝贝","en":"Pearlie","line":["圆点变成珍珠，「>」是贝壳，「》」是双层壳边。","A tiny dot nestled inside the > and 》 shell."],"hello":["今天也闪闪发光！","Shine on!"],"look":["bow","none","leaf",3],"colors":["#ffe5ee","#ff9ac3","#e9639c","#872b65"],"group":"marks"},
 {"id":"Slash","zh":"好奇小恐龙","en":"Curio","line":["问号勾出长脖子，斜杠撑起尾巴。","A question-mark neck balances a slash-shaped tail."],"hello":["为什么呀？","How come?"],"colors":["#f3ffaf","#abea4b","#27b979","#116255"],"look":["bucket","round","none",1],"key":"/","legend":"? /","group":"marks"},
 {"id":"Esc","zh":"穿梭兔","en":"Portal","line":["小兔从敞开的出口探头，随时准备溜走。","A rabbit jumps through an escape portal."],"hello":["去透口气吧。","Fresh air?"],"colors":["#efdfff","#bc9aff","#8059d6","#4a287c"],"look":["none","pilot","watch",1],"key":"Esc","legend":"Esc","group":"system"},
 {"id":"Tab","zh":"快递蜗牛","en":"Tabby","line":["箭头穿过条纹螺壳，触角碰到下一条竖线。","An arrow shell races to the next tab stop."],"hello":["下一站到了！","Next stop!"],"colors":["#fff0a2","#ffa134","#ef6721","#8b3729"],"look":["cap","goggles","none",2],"key":"Tab","legend":"Tab","group":"system"},
 {"id":"Backspace","zh":"橡皮鳄","en":"Nibble","line":["嘴朝左张开，尾巴擦掉身后的笔迹。","A left-facing eraser croc sweeps the last mark away."],"hello":["这笔我擦掉啦。","One mark gone!"],"colors":["#c9ffee","#42e3ae","#219887","#105659"],"look":["cap","none","longtie",3],"key":"退格","legend":"⌫","group":"system"},
 {"id":"Enter","zh":"回弯信使","en":"Return","line":["信使的长尾巴沿着回车箭头拐了一个直角。","The courier turns its tail into a return arrow."],"hello":["心愿已送达。","Wish delivered!"],"colors":["#effcff","#8de5ff","#5695ee","#4751b1"],"look":["beret","none","camera",0],"key":"回车","legend":"↵","group":"system"},
 {"id":"Space","key":"空格","legend":"Space","zh":"云朵鲸","en":"Cirrus","line":["伸个懒腰，云朵鲸就和空格键一样长了。","One long stretch, just like the space bar."],"hello":["一起去云上打盹吧。","Nap on a cloud?"],"look":["wool","square","camera",4],"colors":["#e1ecff","#a1b9ff","#7867eb","#503eac"],"group":"system"},
 {"id":"CapsLock","zh":"长明灯","en":"Glowkeeper","line":["大写箭头撑起灯罩，底下的小横线是发光的开关。","The Caps Lock arrow makes a lampshade above a glowing switch."],"hello":["灯亮啦！","Lights on!"],"colors":["#fff4b2","#ffc743","#df8a2c","#7e3d28"],"look":["none","monocle","longtie",3],"key":"Caps Lock","legend":"Caps","group":"system"},
 {"id":"Shift","zh":"上升火箭","en":"Lift","line":["向上箭头长出两侧机翼，点火时喷出火花。","An upward arrow takes off on tiny jets."],"hello":["三，二，一！","Three, two, one!"],"colors":["#fff0be","#ff8663","#f34c40","#92233a"],"look":["none","goggles","bell",1],"key":"⇧ Shift","legend":"⇧ Shift","group":"system"},
 {"id":"Control","zh":"山顶风筝","en":"Crest","line":["控制键的折角撑起风筝，彩带在风中摇摆。","A chevron holds the kite above its dancing ribbon."],"hello":["风向正好。","Perfect breeze!"],"colors":["#ffffca","#ffe052","#f59324","#9b472a"],"look":["none","square","sailor",1],"key":"⌃ Control","legend":"⌃ Ctrl","group":"system"},
 {"id":"Option","zh":"变轨队长","en":"Switchback","line":["长坡和短横铺出两条轨道，小车准备变道。","The Option symbol forks into two rails for a tiny tram."],"hello":["走另一条路吧。","Let's switch tracks."],"colors":["#bdffff","#54d6cb","#1c9895","#175373"],"look":["cap","round","phones",0],"key":"⌥ Option","legend":"⌥ Opt","group":"system"},
 {"id":"Command","key":"⌘ Command","legend":"⌘","zh":"幸运精灵","en":"Lucky","line":["一根藤绕出 ⌘ 的四个环，每一环都长出一片幸运叶。","A vine traces the four lucky loops of the Command key."],"hello":["四份好运都给你！","Four wishes for you!"],"look":["none","monocle","tie",4],"colors":["#afffc3","#33dfa0","#00aa81","#086156"],"group":"system"},
 {"id":"Fn","zh":"小小行星","en":"Atlas","line":["地球键的经纬线变成一圈环绕小行星的轨道。","Globe lines orbit a planet full of hidden functions."],"hello":["换条轨道看看。","Try another orbit."],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["aviator","none","phones",2],"key":"Fn","legend":"Fn","group":"system"},
 {"id":"Win","zh":"窗台风车","en":"Breezy","line":["四扇弧形窗叶围着窗台上的小精灵转动。","Four curved window vanes spin around a sprite."],"hello":["窗外起风啦。","A windy day!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["bow","none","bell",4],"key":"Win","legend":"Win","group":"system"},
 {"id":"Alt","zh":"云上飞艇","en":"Zephyr","line":["双层舷窗照出两条航线，摇动尾翼就能转向。","Twin portholes reveal alternate flight paths."],"hello":["换个方向去旅行。","A different course!"],"colors":["#ffe8a4","#ff9674","#e35561","#8c344b"],"look":["aviator","goggles","none",2],"key":"Alt","legend":"Alt","group":"system"},
 {"id":"Delete","zh":"向前鲨","en":"Chomp","line":["朝右的大嘴咬住前进箭头，背鳍跟着摇摆。","A right-facing shark chomps the next arrow."],"hello":["前面我来清理！","Path cleared!"],"colors":["#cefaff","#68b9ff","#3677d4","#304884"],"look":["none","pixel","phones",4],"key":"向前删除","legend":"Del","group":"system"},
 {"id":"Clear","zh":"泡沫海绵","en":"Suds","line":["海绵擦出白色交叉泡沫，再把小气泡吹走。","A sponge sweeps crossed suds into bubbles."],"hello":["又亮晶晶啦！","Sparkly clean!"],"colors":["#ffffca","#ffe052","#f59324","#9b472a"],"look":["chef","none","leaf",1],"key":"Clear","legend":"Clear","group":"system"},
 {"id":"F1","zh":"问号灯灵","en":"Hint Lantern","line":["发光的问号灯提着圆光球，随时点亮求助提示。","A glowing question-mark lantern sprite ready to help."],"hello":["迷路了吗？我来为你点灯！","Need a hint? Let me light the way!"],"colors":["#fffbd0","#ffcf48","#ed8622","#8a3c1d"],"key":"F1","legend":"F1","group":"function","look":["wizard","none","watch",3]},
 {"id":"F2","zh":"名签小裁缝","en":"Nib Tailor","line":["拿笔尖当针，给新名字缝上小标签。","A nib for a needle, stitching a new name on each tag."],"hello":["今天想换个名字吗？","Ready for a freshly inked title?"],"colors":["#d9d2ff","#7f6bf2","#4737b0","#251c63"],"key":"F2","legend":"F2","group":"function","look":["beret","half","none",2]},
 {"id":"F3","zh":"望远蟹","en":"Spyglass Crab","line":["小螃蟹举起望远镜，找找角落里藏着什么。","A little crab scans every corner through a brass scope."],"hello":["发现亮晶晶的小宝贝啦！","Spotted something shiny over there!"],"colors":["#ffe1b8","#ff8459","#de4440","#822038"],"key":"F3","legend":"F3","group":"function","look":["none","none","camera",4]},
 {"id":"F4","zh":"星光门","en":"Fold Door","line":["小门一折，门后露出一片星空。","A folded door opens onto a sky full of stars."],"hello":["谢幕啦，穿过这扇门吧！","Curtain call—step right through!"],"colors":["#cfe6ff","#5c9cff","#2e5cc4","#1b2e70"],"key":"F4","legend":"F4","group":"function","look":["wizard","monocle","tie",2]},
 {"id":"F5","zh":"回澜龙","en":"Eddy Drake","line":["尾鳍绕成刷新箭头，转一圈就能掀起新水花。","A looping water dragon whose arrow tail swirls fresh currents."],"hello":["清泉转一圈，焕然一新！","One crisp swirl and everything sparkles!"],"colors":["#d2fff7","#3fdcc8","#1399a3","#154f6b"],"key":"F5","legend":"F5","group":"function","look":["none","pilot","sailor",4]},
 {"id":"F6","zh":"弹跳靴","en":"Spring Boots","line":["踩着两根弹簧，从一双靴子跳到另一双。","Brass springs bounce from one boot to the next."],"hello":["咚的一声，跳向下一处！","Boing! Ready for the next leap?"],"colors":["#fff0ba","#ffb142","#e36d24","#7d3124"],"key":"F6","legend":"F6","group":"function","look":["cap","none","phones",0]},
 {"id":"F7","zh":"校对雀","en":"Quillfinch","line":["羽毛当笔，飞过的那行字就校对好了。","With a quill for a wing, this finch checks each line."],"hello":["这页字句全都妥帖啦！","Every note on this page looks crisp!"],"colors":["#e9ffbf","#8cd959","#3ba35c","#1d574b"],"key":"F7","legend":"F7","group":"function","look":["none","round","longtie",0]},
 {"id":"F8","zh":"双柱琴","en":"Pause Marimba","line":["两根琴柱并在一起，给旋律加个暂停。","The two bars of a marimba double as a pause sign."],"hello":["嘘，歇半拍！","Hush—let's hold this beat together!"],"colors":["#ffd6e0","#ff6e8e","#cf3466","#6e1a46"],"key":"F8","legend":"F8","group":"function","look":["none","round","tie",3]},
 {"id":"F9","zh":"幕布精灵","en":"Curtain","line":["拉开红丝绒幕布，小小的舞台就亮了。","A velvet theater curtain sprite that parts to reveal a tiny glowing stage."],"hello":["就要开场啦！","Curtain up, take your seat!"],"colors":["#ffd8e5","#f25c86","#b82557","#5c1638"],"key":"F9","legend":"F9","group":"function","look":["beret","none","tie",4]},
 {"id":"F10","zh":"静音号手","en":"Mute Horn","line":["丝带在喇叭口交叉打结，铜号的声音也变轻了。","Two crossed ribbons hush the brass horn."],"hello":["嘘，这一小节轻点吹。","Shh, let us play this part softly."],"colors":["#fff0ba","#ffb43b","#e66f22","#7d2f24"],"key":"F10","legend":"F10","group":"function","look":["none","round","phones",3]},
 {"id":"F11","zh":"撑屏小丑","en":"Full Stretch","line":["小丑一跃而起，伸手蹬腿，刚好撑住画面的四个角。","An acrobat stretches to the four corners of the screen."],"hello":["再伸一点就够到了！","Watch me stretch to all four corners!"],"colors":["#d6f8ff","#56d2ff","#3377e6","#253175"],"key":"F11","legend":"F11","group":"function","look":["cap","star","none",4]},
 {"id":"F12","zh":"水晶矿工","en":"Gem Digger","line":["轻轻敲开一块石头，里面藏着一层层紫水晶。","A tap reveals layers of violet crystal inside a stone."],"hello":["猜猜里面藏着什么？","Peek inside my freshly split crystal layers!"],"colors":["#f6e0ff","#be74ff","#7838cc","#391c6e"],"key":"F12","legend":"F12","group":"function","look":["none","goggles","camera",2]},
 {"id":"F13","zh":"快门小匠","en":"Shutterbug","line":["老相机展开折叠风箱，闪光灯照亮圆圆的镜头。","An old camera unfolds its bellows as the flash lights up the lens."],"hello":["看这里，咔嚓！","Hold still, click for a keepsake!"],"colors":["#d6ffea","#52d9a8","#1b9980","#134a54"],"key":"F13","legend":"F13","group":"function","look":["bucket","none","camera",1]},
 {"id":"F14","zh":"卷轴信使","en":"Scroll Keeper","line":["转动木轴，卷起来的故事就能接着读了。","A turn of the wooden spools reveals the next part of the story."],"hello":["上回读到哪儿啦？","Unfurling the scroll for the next chapter!"],"colors":["#fff7d4","#ffd479","#df9642","#7c4328"],"key":"F14","legend":"F14","group":"function","look":["none","half","watch",4]},
 {"id":"F15","zh":"沙漏獭","en":"Sand Otter","line":["小水獭抱着沙漏，等最后一粒沙落下就打个盹。","An otter cradles an hourglass, waiting for the last grain before a nap."],"hello":["一起打个盹吧。","Sand drifts slow, time for a cozy nap."],"colors":["#ffe9c7","#e89e64","#b35e3c","#5c2d2c"],"key":"F15","legend":"F15","group":"function","look":["wool","none","watch",3]},
 {"id":"Left","zh":"冰原海豹","en":"Floe","line":["左箭头是滑行的海豹，尾鳍一摆，身后就飘起冰花。","A plump arctic seal glides into a left arrow with a wagging fluke."],"hello":["向左滑，跟上我！","Gliding left!"],"colors":["#ecfcff","#88e1fa","#3b9de0","#224d86"],"key":"← 左","legend":"←","group":"nav","look":["wool","none","sailor",2]},
 {"id":"Up","zh":"乘风纸鹤","en":"Up Crane","line":["展翅成箭尖、长尾作箭杆，一按就乘风起飞的纸鹤。","Folded crane wings form the arrow tip above a long tail."],"hello":["收好折痕，我们往高处飞！","Wings crisp—let us soar upward!"],"colors":["#e8fbff","#76d5ff","#358ee8","#24428a"],"key":"↑ 上","legend":"↑","group":"nav","look":["aviator","none","longtie",0]},
 {"id":"Down","zh":"枫叶伞兵","en":"Samara","line":["枫树种子撑开小伞，两只靴子合成向下的箭头。","A maple seed parachuter drifts down on chunky arrowhead boots."],"hello":["快着陆啦！","Drifting down!"],"colors":["#ffe8ec","#ff8598","#db3556","#6f1a3b"],"key":"↓ 下","legend":"↓","group":"nav","look":["none","pilot","leaf",0]},
 {"id":"Right","zh":"疾风走鹃","en":"Dasher","line":["长长的尾羽连着尖嘴，奔跑时拉成一道向右的箭头。","A desert bird stretches its beak and tail into a right arrow."],"hello":["全速向右！","Full speed right!"],"colors":["#fff3c4","#ffb545","#e85d2c","#7c2635"],"key":"→ 右","legend":"→","group":"nav","look":["none","goggles","tie",0]},
 {"id":"Home","zh":"暖屋龟","en":"Hearth","line":["小龟背着一间绿屋顶的家，烟囱里飘出一缕炊烟。","A cozy tortoise carries a folded gabled roof and puffing chimney."],"hello":["欢迎回家！","Welcome home!"],"colors":["#eeffdf","#97df86","#459e67","#205246"],"key":"Home","legend":"Home","group":"nav","look":["none","round","watch",0]},
 {"id":"End","zh":"冲线小旗","en":"Pennant","line":["小旗子挥起格子边，燕尾在终点线上翻飞。","A checkered swallowtail finish pennant ripples boldly to the end."],"hello":["冲过终点！","Cross the line!"],"colors":["#f6e9ff","#bb8aff","#7544d6","#372070"],"key":"End","legend":"End","group":"nav","look":["none","sun","longtie",2]},
 {"id":"PageUp","zh":"翻页纸鸢","en":"Kiteleaf","line":["小风筝从书页里升起，尾巴把纸页向上拉。","A paper kite lifts above folded book pages with a ribbon tail."],"hello":["翻到上页！","Soaring up a page!"],"colors":["#e4fff8","#6df0db","#1db3ab","#18586d"],"key":"Page Up","legend":"PgUp","group":"nav","look":["none","half","tie",1]},
 {"id":"PageDown","zh":"流星书签","en":"Cometmark","line":["书签像一颗小流星，带着金色尾巴落到下一页。","A blazing bookmark meteor plunges straight through parted book pages."],"hello":["直冲下页！","Diving down a page!"],"colors":["#eaefff","#8aa4ff","#485cd4","#23276b"],"key":"Page Down","legend":"PgDn","group":"nav","look":["none","monocle","watch",3]},
 {"id":"Num0","zh":"汽笛零号","en":"Zero Loco","line":["横宽圆滚的蒸汽车头载着零字驾驶室，吐出圆烟圈。","A stout oval locomotive with a round zero cab."],"hello":["呜呜——零号专列准点发车！","Choo-choo! Zero Express is rolling!"],"colors":["#dcffe9","#48d49c","#16967a","#104c52"],"key":"小键盘 0","legend":"Num 0","group":"pad","look":["cap","square","none",0]},
 {"id":"Num1","zh":"领航灯塔","en":"Beacon","line":["灯塔顶端伸出一盏小灯，在雾里照出 1 的斜角。","A lantern at the top of the tower makes the angled tip of a 1."],"hello":["跟着光走！","Fog is clear—follow the beam!"],"colors":["#fffef4","#d9ecf7","#88b5d6","#425f8a"],"key":"小键盘 1","legend":"Num 1","group":"pad","look":["none","round","sailor",0]},
 {"id":"Num2","zh":"天鹅脚踏艇","en":"Swan Boat","line":["天鹅的长脖子弯成 2，脚下是滑过湖面的船身。","A swan neck curves into a 2 above a flat pedal-boat hull."],"hello":["一起踩水花！","Pedal up some spray—let's cruise!"],"colors":["#fff9dc","#ffdf85","#ff9a52","#c24e44"],"key":"小键盘 2","legend":"Num 2","group":"pad","look":["none","heart","wreath",0]},
 {"id":"Num3","zh":"三叶气垫车","en":"Tri-Hover","line":["两层气囊鼓出 3 的弧线，车把正好嵌在腰间。","Two air cushions curl into a 3 around a little handlebar."],"hello":["气垫充好啦！","Cushions inflated—hovering off!"],"colors":["#ebffda","#7ef0a6","#1ec28b","#146e68"],"key":"小键盘 3","legend":"Num 3","group":"pad","look":["cap","none","tie",4]},
 {"id":"Num4","zh":"折纸四足虫","en":"Fold Walker","line":["纸角一折，斜背和横梁就立成了 4。","Angled paper folds and four walker legs form a crisp 4."],"hello":["一二，一二，开步走！","Fold and march!"],"colors":["#ffe6f4","#ff8cc8","#d94695","#6e2663"],"key":"小键盘 4","legend":"Num 4","group":"pad","look":["none","pixel","watch",1]},
 {"id":"Num5","zh":"发条小潜艇","en":"Windup Sub","line":["潜望镜和圆鼓鼓的舱底连成 5，拧紧发条就下潜。","A flat conning deck curls into a round belly forming a 5."],"hello":["咕嘟，出发！","Key wound tight—diving down!"],"colors":["#fff8b8","#ffd043","#f28522","#9e3b24"],"key":"小键盘 5","legend":"Num 5","group":"pad","look":["none","goggles","sailor",1]},
 {"id":"Num6","zh":"卷卷履带虫","en":"Tread Curl","line":["毛毛虫抱住尾巴，把自己卷成 6 形车轮。","A caterpillar hugs its tail to make a wheel shaped like a 6."],"hello":["咕噜噜，向前滚！","Curled up tight—rolling right ahead!"],"colors":["#f4ffc2","#b9ee4a","#52b83b","#22663a"],"key":"小键盘 6","legend":"Num 6","group":"pad","look":["wool","none","leaf",3]},
 {"id":"Num7","zh":"攀爬小吊车","en":"Climb Crane","line":["横臂搭在斜塔上，小吊车立成了 7。","A flat crane jib meets a slanted mast to build a bold 7."],"hello":["交给我来吊！","Hook locked in—lifting it up!"],"colors":["#ffe5d6","#ff8459","#e03e3e","#7a2238"],"key":"小键盘 7","legend":"Num 7","group":"pad","look":["cowboy","sun","none",1]},
 {"id":"Num8","zh":"双舱漫游车","en":"Twin Rover","line":["两层太空舱叠成 8，小履带准备爬上月球。","Two stacked pods form an 8 on a pair of lunar tracks."],"hello":["准备登月！","Both pods pressurized—ready to rove!"],"colors":["#eef0ff","#a9b4ff","#636ae8","#2d327d"],"key":"小键盘 8","legend":"Num 8","group":"pad","look":["none","pilot","phones",0]},
 {"id":"Num9","zh":"拖尾小卫星","en":"Orbit Nine","line":["圆圆的卫星拖着一根弯天线，在轨道上画出 9。","A satellite and its trailing antenna trace a 9 in orbit."],"hello":["嘀嘀，信号满格！","Beep-beep—orbital signal full!"],"colors":["#e6fdff","#6ce4ff","#259be8","#204691"],"key":"小键盘 9","legend":"Num 9","group":"pad","look":["none","round","bell",4]},
 {"id":"NumAdd","zh":"加号直升机","en":"Pluscopter","line":["机舱向四周伸展成加号，头顶的旋翼转起来就起飞。","The cabin forms a plus sign below the spinning blades."],"hello":["旋翼转起来啦！","Ready for takeoff!"],"colors":["#fff3c4","#ff9c38","#e85524","#8f2822"],"key":"小键盘 +","legend":"Num +","group":"pad","look":["none","pilot","bell",0]},
 {"id":"NumSub","zh":"横杠滑翔翼","en":"Dashglider","line":["两翼伸成一条减号，贴着风轻轻滑过。","The wings stretch into a single minus sign."],"hello":["搭一程顺风吧！","Catch a breeze with me!"],"colors":["#e6ffff","#6be2ff","#2298e6","#254b8a"],"key":"小键盘 -","legend":"Num -","group":"pad","look":["aviator","none","sailor",2]},
 {"id":"NumMul","zh":"星涡水母","en":"Starjelly","line":["六条星星触手围着水母，拼成小键盘上的星号。","Six star-tipped arms make the asterisk on the multiply key."],"hello":["星星也会游泳！","See the stars swim!"],"colors":["#ffe6ff","#e882ff","#9f44e8","#4d2280"],"key":"小键盘 *","legend":"Num *","group":"pad","look":["none","star","phones",4]},
 {"id":"NumDiv","zh":"滑浪小管","en":"Slashsurfer","line":["沿着一根斜斜的水管冲浪，滑出除法键的斜线。","A tube rides the wave at the angle of a division slash."],"hello":["顺着浪花走！","Ride the wave!"],"colors":["#e8ffcb","#74ee7d","#17b874","#145c54"],"key":"小键盘 /","legend":"Num /","group":"pad","look":["none","goggles","wreath",3]},
 {"id":"NumEq","zh":"双轨缆车","en":"Railtwin","line":["上面的缆车和下面的轨道，刚好凑成等号。","The car and its track make the two strokes of an equals sign."],"hello":["两条线，刚刚好。","Two lines, perfectly level!"],"colors":["#ffe6df","#ff6d6a","#d92b48","#781938"],"key":"小键盘 =","legend":"Num =","group":"pad","look":["cap","square","longtie",4]},
 {"id":"NumDot","zh":"珍珠潜水员","en":"Pearldiver","line":["小数点变成一颗潜水珠，吐着泡泡往下潜。","The decimal point becomes a pearl-shaped diving bell."],"hello":["咕噜，海底见！","See you under the sea!"],"colors":["#fffaf0","#8ce8df","#249eb0","#1c426e"],"key":"小键盘 .","legend":"Num .","group":"pad","look":["none","goggles","watch",0]},
 {"id":"NumEnter","zh":"回车吊梯","en":"Hooklift","line":["货梯在底部向左一拐，弯成回车箭头。","The lift turns left at the bottom to trace a return arrow."],"hello":["叮，货物送到！","Ding! Delivery here!"],"colors":["#fff7c2","#ffd046","#f08a1d","#8c3d1e"],"key":"小键盘回车","legend":"Num ↵","group":"pad","look":["none","pixel","longtie",1]}
];
const byId=new Map(companions.map(c=>[c.id,c]));
const buddy=id=>byId.get(id);
const closet={"hat":[["none","不戴","None"],["beret","贝雷帽","Beret"],["wool","毛线帽","Beanie"],["cap","棒球帽","Cap"],["bow","蝴蝶结","Bow",1],["crown","小王冠","Crown",2],["cowboy","牛仔帽","Cowboy"],["wizard","巫师帽","Wizard"],["bucket","渔夫帽","Bucket"],["chef","厨师帽","Chef"],["aviator","飞行帽","Aviator"]],"neck":[["none","不戴","None"],["knit","针织围巾","Scarf"],["sailor","水手领","Sailor"],["tie","领结","Tie"],["leaf","嫩芽领巾","Sprig",0],["camera","小相机","Camera",1],["bell","铃铛","Bell"],["phones","耳机","Headset"],["watch","怀表","Watch"],["longtie","领带","Necktie"],["wreath","花环","Garland"]],"eyes":[["none","不戴","None"],["round","圆眼镜","Round"],["square","方眼镜","Square"],["sun","墨镜","Shades"],["star","星星镜","Stars"],["monocle","单片镜","Monocle"],["heart","爱心镜","Hearts"],["goggles","护目镜","Goggles"],["half","半框镜","Half rim"],["pixel","像素镜","Pixel"],["pilot","飞行镜","Aviator"]]};
const validHats=new Set(closet.hat.map(x=>x[0]));
const validNecks=new Set(closet.neck.map(x=>x[0]));
const validEyes=new Set(closet.eyes.map(x=>x[0]));
const dyeBox=[
 ['#f0524b','#9f2536','#ff9280','番茄红','Tomato'],['#397fe1','#174589','#8ecbff','海盐蓝','Ocean'],
 ['#23a884','#096455','#88edbb','薄荷绿','Mint'],['#9160ce','#55338e','#d1acff','紫藤','Lilac'],['#ffb731','#ac5a19','#ffe999','蜂蜜黄','Honey']
];
const trimColors=[null,['#ffe5ae','#d88e53','#8d4931'],['#fff','#cedeef','#8196ac'],['#fff8b7','#ffca38','#b97622'],['#fbffff','#7bf6ff','#5277ce'],['#b3acff','#7066d9','#49309d']];

function validateGear(raw){
 if(!raw||typeof raw!=='object')return null;
 const id=typeof raw.id==='string'?raw.id:'';
 if(!byId.has(id))return null;
 const hat=typeof raw.hat==='string'&&validHats.has(raw.hat)?raw.hat:'none';
 const eyes=typeof raw.eyes==='string'&&validEyes.has(raw.eyes)?raw.eyes:'none';
 const neck=typeof raw.neck==='string'&&validNecks.has(raw.neck)?raw.neck:'none';
 const tone=Number.isInteger(raw.tone)&&raw.tone>=0&&raw.tone<dyeBox.length?raw.tone:0;
 const finish=Number.isInteger(raw.finish)&&raw.finish>=0&&raw.finish<trimColors.length?raw.finish:0;
 return {id,hat,eyes,neck,tone,finish};
}

function paintBuddy(canvas,gear,fx={},piece=''){
 const {id,hat,neck,eyes,tone,finish=0}=gear,b=buddy(id);
 if(!b)return;
 const p=canvas.getContext('2d');
 if(!p)return;
 const unit=piece?160:fx.mini?179.2:256;
 p.setTransform(1,0,0,1,0,0);
 p.clearRect(0,0,canvas.width,canvas.height);
 p.scale(canvas.width/unit,canvas.height/unit);
 p.lineJoin=p.lineCap='round';
 if(fx.mini)p.translate(9.6,9.6);
 if(!piece&&!fx.mini)p.translate(48,64);
 const [pale,mid,deep]=trimColors[finish]||b.colors,bottom=finish?'#363561':b.colors[3];
 const {beat=0,lift=0,swing=0,lean=0,smile=false,blink=false,rest=false,
        wink=false,look=0,lookY=0,action=0,travel=0,hop=0,drop=0,thump=0,
        breath=0,hover=0,typing=0,party=0,nap=0,drift=0,grab=0,shadow=false}=fx;
 const awake=smile||wink||hover>.4||lift>.2||typing>0;
 const joy=smile, motion=beat;
 const [cloth,shade,thread]=dyeBox[tone]||dyeBox[0];
 const ink='#262139',snow='#fffdf1',white='#ffffff',shine='#ffffffb8',honey='#ffbc32';
 const gradient=(x,y,u,v,...cols)=>{
   const grad=p.createLinearGradient(x,y,u,v);cols.forEach((c,i)=>grad.addColorStop(i/(cols.length-1),c));return grad;
 };
 const fade=(y,end,...colors)=>gradient(0,y,0,end,...colors);
 const brass=gradient(36,26,115,93,'#fffecd','#ffa418','#fff58c','#ffc141');
 const edge=2.6;
 const shape=(d,c,line=ink,w=edge)=>{
   const q=typeof d==='string'?new Path2D(d):d;
   if(c){p.fillStyle=c;p.fill(q)}
   if(line){p.strokeStyle=line;p.lineWidth=w;p.stroke(q)}
 };
 const line=(d,c=ink,w=edge)=>shape(d,null,c,w);
 const disk=(x,y,a,h,...colors)=>{const q=new Path2D();q.ellipse(x,y,a,h,0,0,Math.PI*2);shape(q,...colors)};
 const dot=(x,y,r,...colors)=>disk(x,y,r,r,...colors);
 const box=(x,y,w,h,r,...colors)=>{
   const q=new Path2D();
   if(typeof q.roundRect==='function'){q.roundRect(x,y,w,h,r)}
   else{
     const rr=Math.min(Math.max(0,r||0),w/2,h/2);
     q.moveTo(x+rr,y);q.lineTo(x+w-rr,y);q.quadraticCurveTo(x+w,y,x+w,y+rr);
     q.lineTo(x+w,y+h-rr);q.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);
     q.lineTo(x+rr,y+h);q.quadraticCurveTo(x,y+h,x,y+h-rr);
     q.lineTo(x,y+rr);q.quadraticCurveTo(x,y,x+rr,y);q.closePath();
   }
   shape(q,...colors);
 };
 const at=(x,y,deg,k,draw)=>{
   p.save();p.translate(x,y);p.rotate(deg*Math.PI/180);p.scale(k,k);draw();p.restore();
 };
 const mirror=draw=>{for(const n of [0,1]){p.save();if(n){p.translate(160,0);p.scale(-1,1)}draw(n);p.restore()}};
 const gleam=(x,y,k,c=white,stroke=null)=>at(x,y,0,k,()=>shape('M0 -10Q1 -2 9 0Q1 2 0 10Q-1 2 -9 0Q-1 -2 0 -10Z',c,stroke,2));
 const star=(x,y,k,c,stroke=ink)=>at(x,y,0,k,()=>shape('M0 -11L3.5 -4L11 -3L5.5 2L7 10L0 6L-7 10L-5.5 2L-11 -3L-3.5 -4Z',c,stroke,1.9));
 const bubble=(x,y,r)=>{dot(x,y,r,fade(y-r,y+r,'#dbffff','#57dafa'),'#26729a',1.6);dot(x-r*.28,y-r*.3,r*.25,white,null)};
 const glaze=(x,y,r,...cols)=>{
   const g=p.createRadialGradient(x,y,0,x,y,r);
   cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g;
 };
 const enamel=(x,y,r)=>glaze(x,y,r,pale,mid,deep,bottom);
 const layer=(d,draw)=>{p.save();p.clip(new Path2D(d));draw();p.restore()};
 const icing=(d,w=2.7)=>line(d,shine,w);
 const navy='#233160',plum='#402340',mint='#0e5654',cocoa='#542836';
 function spot(x,y,a,h,angle=-25,color=shine){
   at(x,y,angle,1,()=>disk(0,0,a,h,color,null));
 }
 // The face may move and tilt with its owner. Lenses always share the eye transform.
 function portrait(x,y,k,tilt,style){
   at(x,y,tilt,k,()=>{
     for(const sign of [-1,1]){
       const ex=19*sign+look,closed=rest||blink||(!awake&&style==='cloud');
       disk(sign*28,10,7.5,4,style==='peak'?'#ffb592':'#ff9095',null);
       if(closed||joy||(wink&&sign===1)){
         at(ex,1,0,1,()=>line(closed?'M-7 -1Q0 6 7 -1':'M-7 3Q0 -7 7 3',ink,3.9));
       }else{
         const cat=style==='cat',wide=style==='bee'||style==='fish',r=wide?8.5:cat?6.2:6.9;
         if(style==='pearl'||cat)line(`M${ex} -4l${sign*9} -3`,ink,2.6);
         disk(ex,lookY,r,style==='snake'?8:9.6,fade(-7,9,'#16132f','#2b213a',cat?'#a75a33':'#595786'),ink,1.3);
         dot(ex-1.8,lookY-3.5,wide?3.2:2.65,white,null);
         dot(ex+2.4,lookY+3.9,1.45,style==='snake'?'#ceff65':'#aceaff',null);
       }
       if(style==='peak')at(ex,-13,sign*-14,1,()=>line('M-5 0H5',cocoa,3));
       if(style==='snake')at(ex,-13,sign*12,1,()=>line('M-4 1Q0 -3 4 1',mint,2.7));
     }
     if(style==='cat'||style==='lucky'){
       if(style==='cat')shape('M-4 7Q0 5 4 7Q0 14 -4 7Z','#f26b72',cocoa,1.7);
       line('M-9 11Q-4 17 0 10Q4 17 9 11',ink,2.7);
     }else if(style==='snake'){
       if(!rest){
         const tip=21+(neck==='none'?10:3)*motion;
         line(`M0 13Q6 ${tip} 17 ${tip}l5 -3M17 ${tip}l5 3`,'#a62255',5);
         line(`M0 13Q6 ${tip} 17 ${tip}`,'#ff7a99',2.5);
       }
       line('M-10 9Q0 17 10 9',ink,2.8);
     }else if(rest||style==='cloud'&&!awake||style==='pearl'&&!awake){
       line('M-6 9Q0 15 6 9',ink,2.7);
     }else if(style==='fish'&&!awake){
       disk(0,9,4.5,5.5,'#ff7e74',plum,2.2);dot(0,8,2,plum,null);
     }else{
       shape('M-8 7Q0 10 8 7C7 22 -7 22 -8 7Z',plum,ink,2);
       disk(0,15,4.5,2.9,'#ff7389',null);
     }
     p.translate(-80,-76+thump*2+grab);eyewear();
   });
 }
 // Headwear rests on a crown line, neckwear on a collar line, independently of face scale.
 function dress(head,collar){
   const mount=([x,y,k,a=0],anchor,draw)=>{
     const cap=anchor===48;
     const deg=cap?-swing*.38+thump*6+grab*3:swing*.32+thump*5+beat*2;
     at(x,y+(cap?-2*grab-5*thump:0),a+deg,k,()=>{p.translate(-80,-anchor);draw()});
   };
   if(neck!=='none')mount(collar,104,scarf);
   if(hat!=='none')mount(head,48,headwear);
 }
 function body(path,x=55,y=36,r=121,edgeColor=bottom){
   shape(path,enamel(x,y,r),edgeColor,3);
 }
 function paw(x,y,angle=0,k=1,color=snow){
   at(x,y,angle,k,()=>{shape('M-9 -6C-20 14 17 16 9 -6Q0 -16 -9 -6Z',fade(-10,10,white,color,'#ffce94'),cocoa,2.3);
     line('M-4 4V8M2 5V9','#c57145',1.6)});
 }
 function wing(x,y,angle,k=1,flip=1){
   at(x,y,angle,k,()=>{p.scale(flip,1);shape('M1 0C-17 3 -36 -17 -34 -35Q-21 -20 -5 -22C14 -20 15 -4 1 0Z',fade(-28,1,snow,pale,mid),bottom);
     line('M-19 -18Q-13 -10 -6 -10',deep,1.9);icing('M-13 -18L-6 -18',2)});
 }
 function finishFace(x,y,k,style='bee',tilt=0,h=null,n=null){
   portrait(x,y,k,tilt,style);
   const z=Math.min(k*.92,(y-21)/51,.78);
   dress(h||[x,y-21,z,tilt],n||[x,y+22,Math.min(.7,k*.9),tilt]);
 }
 function cord(path,w,x=54,y=27,r=132,edgeColor=bottom){
   line(path,edgeColor,w+5);line(path,enamel(x,y,r),w);
   p.save();p.translate(-w*.18,-w*.19);line(path,'#ffffff53',w*.16);p.restore();
 }
 function pinwheel(x,y,k,angle,material=brass){
   at(x,y,angle,k,()=>{for(let j=0;j<4;j++)at(0,0,j*90,1,()=>shape('M0 0Q-8 -16 2 -20Q16 -16 0 0Z',material,cocoa,1.8));dot(0,0,5,snow,cocoa,2)});
 }
 function boot(x,y,facing=1,angle=0){
   at(x,y,angle,1,()=>{p.scale(facing,1);shape('M-8 -7Q3 -13 7 -6Q22 -5 14 5Q11 9 -9 6Z',fade(-7,7,'#ffcf54','#ed6730'),cocoa);icing('M6 -3H10',2)});
 }
 function leaf(x,y,k,a,g='#43ca7f'){
   at(x,y,a,k,()=>{shape('M0 1Q-29 -11 -14 -32Q11 -26 0 1Z',fade(-34,0,'#eeff96',g,'#16756b'),mint,2.4);line('M-11 -23L-1 -3',mint,1.6)});
 }
 function kittenEar(x,y,angle,k=1){
   at(x,y,angle,k,()=>{shape('M-16 4Q-13 -24 1 -32Q13 -23 16 6Z',fade(-31,6,pale,mid),bottom,2.6);
    shape('M-9 -1L0 -20L9 -1Z','#ff8c89',null)});
 }
 function jewel(x,y,r,c=mid){
   dot(x,y,r,glaze(x-r*.3,y-r*.6,r*1.6,white,c,deep),bottom,2.4);spot(x-r*.3,y-r*.5,r*.23,r*.12);
 }

 function cap_Esc(){
   at(86,83,-8,1,()=>{
     disk(0,0,52,65,enamel(-19,-45,106),navy,3.3);disk(0,0,42,55,glaze(3,16,76,'#b7ebf9','#7d51bb','#261e56'),navy,2.7);
     icing('M-44 -18Q-35 -58 -3 -59',3.6);gleam(31,20,.68,snow);gleam(22,-34,.54,white);
   });
   const cross=clamp((travel-.05)/.84);
   const appear=1-Math.pow(Math.sin(cross*Math.PI),5)*.95;
   const east=Math.sin(Math.PI*clamp((cross-.48)/.52));
   p.save();p.translate(32*(1-appear)+52*east,-east*15+10*(1-appear));
   pivot(55,88,east*25,appear,appear);
   at(55-5*motion,88+4*motion,-17-6*motion,1,()=>{
     for(const [x,a] of [[-9,-9],[12,20]])at(x,-12,a+swing*.9+beat*14+thump*18,1,()=>{disk(0,-23,10,27,snow,navy);disk(0,-24,5,19,'#ffb3ba',null)});
     body('M-32 10Q-27 -30 10 -26Q33 -26 36 -4Q41 33 6 37Q-33 48 -32 10Z',-15,-15,67,navy);
     disk(1,6,28,22,snow,null);paw(-20,34-10*beat,-8,.93);paw(31,31+7*lift,-6,.97);
   });

   finishFace(57-5*motion,90+4*motion,.75,'cat',-12,[48-5*motion,64+4*motion,.66,-14],[61-5*motion,113+4*motion,.65,-12]);
   p.restore();p.restore();
   at(109+5*beat,47-6*beat,-34,1,()=>{shape('M-17 -7H1V-18L25 0L1 18V8H-17Z',brass,cocoa,2.4);icing('M4 -9L15 0',1.8)});
   if(action)for(let i=0;i<7;i++){
     const a=travel*6.28+i*.898;
     gleam(86+52*Math.cos(a),83+64*Math.sin(a),.67*action,white,deep);
   }
 }
 function cap_Backspace(){
   const bite=action*Math.pow(Math.sin(travel*3*Math.PI),2);
   const wipe=Math.max(0,Math.sin(Math.PI*clamp((travel-.16)/.76)));
   if(travel>0&&travel<.84){
     p.save();p.globalAlpha*=Math.min(1,travel*12,(.84-travel)*8);
     const reach=55*(1-clamp((travel-.25)/.54));
     if(reach>1){
       p.save();p.beginPath();p.rect(125,90,reach,60);p.clip();
       line('M124 117q10 -18 14 -5t13 -1t9 1t16 -2',plum,4);p.restore();
     }
     p.restore();
   }
   // The upper teeth remain fixed while the lower jaw opens.
   shape('M12 82L68 104L39 106L'+(16+6*bite)+' '+(85+17*bite)+'Z',plum,mint,1.8);
   if(bite>.2)at(33,94+6*bite,13,bite,()=>disk(0,0,9,2.6,'#f87b85',null));
   pivot(107,88,-13*wipe+3*beat);
   shape('M118 108Q149 122 150 92L145 109Q161 106 166 94C167 117 152 130 118 119Z',mid,mint,2.6);
   p.restore();
   const croc='M9 81L46 34H137Q146 34 146 47V114Q146 124 135 124H51L'+(15+5*bite)+' '+(86+18*bite)+'L69 104Z';
   body(croc,56,49,118,mint);layer(croc,()=>{
     shape('M115 28H154V133H98Z','#ffac9f',null);line('M117 29L100 128',mint,3);
     icing('M44 46L20 78M108 42H133',3.6);
     line('M117 62L136 85M136 62L117 85',snow,5)
   });
   for(const x of [27,43,59])at(x,81+(x-9)*.39,20,1,()=>shape('M-6 -1H6L0 8Z',snow,mint,1.5));
   for(const x of [49,71,93])at(x,38,0,1,()=>shape('M-9 0Q-2 -28 10 0Z',pale,mint,2.1));
   if(action)for(let i=0;i<7;i++){
     const f=clamp((travel-i*.047-.14)*2);
     if(f>0&&f<1)at(130+(i*6+12)*f,115-(24+14*(i%3))*Math.sin(Math.PI*f)+20*f,i*22+270*f,Math.sin(Math.PI*f),()=>box(-5,-2,11,5,2,i%2?mid:'#ffae9e',mint,1.1));
   }
   paw(65,121+lift*7-9*beat,3-27*beat,.88);paw(115,121+lift*7+5*beat,3+15*beat,.89);
   finishFace(74,62,.83,'peak',0,[71,38,.68],[77,89,.68]);
 }
 function cap_Enter(){
   const bent='M107 19H142V116H65V145L10 98L65 51V80H107Z';
   body(bent,114,46,118,navy);
   icing('M114 69V26H134M22 98L55 68',3.3);
   wing(62,70,9+motion*31-swing,1.18);wing(106,85,12-30*motion-swing,.93,-1);
   disk(79,81,34,30,glaze(68,67,69,white,pale,mid),navy,2.8);
   shape('M73 89L79 101L87 89Z',brass,cocoa,1.7);
   finishFace(79,78,.74,'lucky',-5,[75,57,.7,-6],[80,103,.62]);
   const over=smooth((travel-.37)/.47);
   const mail=t=>{
     const x=125-144*smooth((t-.37)/.47),y=39+58*smooth((t-.04)/.33);
     return [x,y-6*Math.sin(Math.PI*over)];
   };
   if(action)for(let i=1;i<=6;i++){
     const [x,y]=mail(travel-.028*i);dot(x,y,action*(4.1-i*.42),white,deep,1);
   }
   at(...mail(travel),9*motion-17*over,1-over*smooth((travel-.73)/.12),()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
   if(over>.8)at(125,39,0,smooth((travel-.83)/.17),()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
 }
 function summit(){
   const teal=fade(67,116,'#65f4de','#17a8a1','#205271');
   box(91,62,40,48,12,teal,navy,2.8);
   box(95,61,39,13,6,'#44d2c5',navy,2.2);
   line('M123 65v5',snow,3);
   const march=clamp(travel/.55);
   const plant=Math.sin(Math.PI*clamp((travel-.46)/.48));
   p.save();p.translate(-5*plant,-24*plant);
   pivot(25,90,7*plant+7*lift+3*beat);
   line('M16 38L30 138',cocoa,6);line('M16 38L30 138','#efac64',2.5);
   shape(awake?'M17 40L54 34L20 55Z':'M17 40L48 46L20 56Z','#15cabb',navy,2);
   dot(16,37,3.6,brass,cocoa,1.7);
   p.restore();p.restore();
   const body='M23 119L58 36C67 13 93 13 102 36L137 119Q115 135 101 122L94 109H66L59 122Q41 135 23 119Z';
   shape(body,enamel(64,36,110),cocoa,3.2);
   layer(body,()=>{
     shape('M12 111Q35 124 51 103L72 69Q80 64 87 69L109 104Q131 122 144 104L142 144H18Z','#9c254543',null);
     shape('M47 47L63 42Q67 40 70 43L75 47Q79 51 84 46L92 38L108 46L95 13H61Z',fade(24,48,white,'#ffedc9'),null);
     icing('M61 40Q68 19 85 25M53 58L58 46',3.3);
     line('M100 41L124 99','#ffdf999c',2.2);
   });
   shape('M68 96L77 77Q80 72 83 77L92 96Z',null,cocoa,3);
   p.save();p.globalCompositeOperation='destination-out';
   shape('M69 95L80 75L91 95Z',white,null);p.restore();
   box(49,92,62,16,5,fade(92,108,'#ffe493','#db8642','#994733'),cocoa);
   line('M54 98H106','#fff1a8',2);
   dot(80,100,11,brass,cocoa,2);dot(80,100,7.5,'#176b78',cocoa,1.6);
   shape('M74 105L78 98L86 95L82 102Z',white,null);
   mirror(side=>{
     const foot=Math.sin(Math.PI*clamp(march*2-side));
     at(40,126-16*foot+lift*5,8+foot*26-10*lift,1,()=>{
       shape('M-15 -10H18V8Q18 14 11 14H-22C-32 14 -30 -2 -16 -3Z',fade(-8,14,'#8b5650','#432736'),ink,2.8);
       box(-29,7,48,9,4,'#402d48',ink,2);line('M-22 10H10','#976865',2);
       box(-17,-14,36,9,4,teal,navy,2.2);
       line('M-10 -5L-2 -3M-13 0L-5 2','#ffd77a',2.6);
       icing('M-22 3L-19 1',2);
     });
   });
   line('M45 79L'+(29-plant*5)+' '+(93-19*plant)+'M112 81Q139 99 140 '+(90-23*motion),cocoa,14);
   line('M45 79L'+(29-plant*5)+' '+(93-19*plant)+'M112 81Q139 99 140 '+(90-23*motion),mid,8);
   function mitten(x,y,a){
     at(x,y,a,1,()=>{
       shape('M-8 5C-15 -5 -4 -17 5 -8L7 -5Q15 -8 11 3Q6 14 -5 10Z',fade(-9,11,snow,'#ffcb91'),cocoa);
       line('M6 -5L5 -2',cocoa,1.9);
     });
   }
   mitten(25-5*plant,92-19*plant,8-15*plant);mitten(139,94-31*motion,122-155*motion);
   portrait(80,59,.77,0,'peak');dress([80,34,.62],[80,78,.59]);
 }
 function crescent(){
   const swish=drift*3-8*lift+action*(10+24*Math.sin(travel*10));
   const tail='M63 57C13 112 83 143 '+(126-swish*.32)+' '+(91-swish)+'C155 '+(60-swish)+' 157 139 86 145C14 152 -3 82 44 43Z';
   shape(tail,enamel(67,80,91),cocoa,3.2);
   layer(tail,()=>{
     shape('M29 79C18 131 83 152 129 104Q79 153 60 87Z','#fff1c1',null);
     shape('M109 91Q139 111 121 138L157 144V59H122Z',fade(90,130,snow,'#ffd899'),null);
     for(const stripe of ['M14 96L41 98L21 106','M26 118L51 114L35 129','M58 149L65 128L71 150','M87 150L90 127L102 146'])
       shape(stripe,'#bb4c26bc',null);
     icing('M34 118Q55 146 98 138M130 96L136 91',3);
   });
   pivot(66,68,beat*7+hover*4);
   const head='M24 47Q23 28 38 14Q43 9 59 29Q70 26 81 29Q101 9 105 20Q111 35 106 52C116 95 34 101 23 69Q19 58 24 47Z';
   shape(head,glaze(68,58,55,white,snow,pale,mid),cocoa,3);
   layer(head,()=>{
     shape('M13 67Q55 55 62 21L28 0Z',enamel(31,24,60),null);
     shape('M74 19Q82 47 113 49L118 13Z',mid,null);
     shape('M31 41Q32 29 39 22L51 32Z M86 34L100 25Q103 34 101 41Z','#ff9289',cocoa,1.4);
     line('M61 28L60 36M68 27L68 39M75 29L76 35','#f19840',3.4);
     spot(32,48,5,2.5,-40);
   });
   line('M30 63L12 60M31 69L14 74M100 62L116 58M100 68L117 72',cocoa,2.2);
   portrait(66,56,.87,3,'cat');
   for(const [x,y,a] of [[45,86,-17],[86,82,24]]){
     const reach=x>50?Math.max(0,beat):0;
     at(x+23*reach,y-22*reach+lift*8,a+15*reach,1,()=>{
       shape('M-9 -7C-18 8 -2 17 7 9Q13 3 9 -6',fade(-7,12,snow,'#ffcf87'),cocoa,2.5);
       line('M-4 6V10M1 7V11','#cc7947',1.5);
     });
   }
   dress([66,34,.62,4],[65,79,.65,5]);
   p.restore();
   at(120+21*action*Math.sin(travel*7),55-41*action+19*beat,8+360*smooth(travel),1+.33*action,()=>{
     star(0,0,1.03,fade(-10,10,'#fff381','#ffb127','#ed811d'),'#964629');spot(-2,-3,2.5,1.3);
   });
   gleam(137,41-15*motion,.47,honey,cocoa);
 }
 function skipper(){
   const coral=fade(28,107,'#ffef9e','#ffa750','#ff6661','#c63762');
   const finEdge='#9c3648';
   at(88,83,-13*motion+swing*.4,1,()=>{
     p.translate(-88,-83);
     for(const dx of [21,0]){
       at(dx,dx*.4,0,1,()=>{
         pivot(78,79,(dx?12:-8)*motion);
         shape('M101 103Q64 89 66 76C68 60 92 32 124 13Q129 33 96 67Q115 70 126 83Q130 94 117 95L111 95Q123 111 101 103Z',coral,finEdge,2.8);
         shape('M117 30Q97 46 81 72L112 85L90 65Z','#fff6c5bb',null);
         icing('M104 37L117 24M110 78L118 83',2.9);
         line('M96 67L89 72M111 95L100 91',finEdge,1.9);p.restore();
       });
     }
   });
   const body='M23 75C30 40 86 33 103 70C119 105 85 140 48 143Q39 143 44 137Q58 125 56 118C27 115 15 96 23 75Z';
   shape(body,enamel(47,56,86),navy,3.3);
   layer(body,()=>{
     shape('M11 91Q36 118 83 98Q70 132 36 145L15 125Z',fade(90,138,'#effffd','#69edfc'),null);
     for(const [x,y,r] of [[51,55,3],[41,61,2],[92,98,3],[83,108,2],[95,90,1.7],[71,122,2.4]])
       dot(x,y,r,'#e4ffff9e',null);
     icing('M32 68Q38 57 54 52',3.9);spot(65,52,5,2,7);
     line('M62 132Q100 115 102 82','#aeffff9b',2.2);
   });
   shape('M24 81L7 94Q4 97 9 100L28 110Q38 112 33 103L22 96L27 91Q34 81 24 81Z',coral,finEdge,2.55);
   icing('M11 96L24 86',2.4);
   portrait(64,78,.83,-10,'fish');dress([58,54,.74,-12],[68,103,.72,-10]);
   if(action)for(let i=0;i<6;i++){
     const f=clamp((travel-i*.08)*1.91);
     if(f>0&&f<1)bubble(13-36*f+8*Math.sin(7*f+i),94-114*f,(5+i%3*3)*Math.sin(Math.PI*f));
   }
   bubble(23,54-5*motion,4.5+2*motion);bubble(14,39-8*motion,2.9+1.6*motion);
   if(awake){bubble(34,40-11*motion,3+3*motion);bubble(51,39-19*motion,2+1.5*motion)}
 }
 // The period grows into a pearl cradled by a fan, with two right-facing lips.
 function pearlie(){
   const rim='#85365d';
   const shut=Math.sin(Math.PI*clamp(travel/.34));
   const shineUp=Math.sin(Math.PI*clamp((travel-.26)/.74));
   pivot(76,108,0,1,1-.68*shut+.1*shineUp);
   const fan='M24 104Q4 96 16 74Q5 56 27 49Q25 27 48 32Q60 7 79 26Q99 9 111 34Q135 30 132 55Q152 64 138 82L115 117Z';
   shape(fan,enamel(56,32,108),rim,3.1);
   layer(fan,()=>{
     for(const [x,y,a] of [[17,74,-9],[27,49,-8],[48,32,-7],[79,26,-5],[111,34,7],[132,55,5]]){
       shape(`M80 110Q${x+a} ${y+24} ${x} ${y}Q${x+10} ${y+28} 80 110Z`,'#a829655e',null);
       line(`M${x+6} ${y+7}Q${x+12} ${y+26} 80 110`,'#fff4e2ad',2.6);
     }
     icing('M52 32Q61 19 71 28M87 26Q98 20 105 33',3.2);
   });
   p.restore();
   disk(76,99,58,22,'#863365',rim,2.2);
   for(const offset of [0,-16]){
     at(offset,0,0,1,()=>{
       pivot(126,86,-4*shineUp,1,1-.49*shut);
       shape('M109 37Q109 30 116 34L152 80Q156 85 150 92L106 133Q96 139 101 126L139 84Z',
         gradient(125,35,140,120,'#fff1c4','#ffaf85','#fff0b3','#fa8390'),rim,2.5);
       icing('M117 40L145 77M148 89L126 109',2.5);p.restore();
     });
   }
   p.save();p.translate(0,20*shut-29*shineUp);
   const gem=glaze(55,56,61,white,'#fffde9','#ffe2ef','#c29cef','#9062b5');
   dot(68,77,37,gem,plum,2.7);
   icing('M39 69Q45 49 66 46',4);
   line('M50 102Q71 117 96 91','#9bfbffa8',3);
   spot(50,57,6,3,-40,white);
   portrait(68,77,.83,-4,'pearl');dress([66,50,.77,-5],[68,102,.72,2]);
   p.restore();
   shape('M12 93C39 109 91 112 128 91Q125 118 109 120Q100 138 80 135Q63 151 47 132Q28 133 26 115Q13 111 12 93Z',fade(97,145,pale,mid,deep,bottom),rim,3.1);
   line('M17 99Q66 124 121 98','#fff6bf',4);
   line('M26 115L22 106M47 132L40 115M80 135L84 116M109 120L113 109',rim,1.9);
   for(const [x,y] of [[58,125],[68,129],[96,119]])dot(x,y,2.2,shine,null);
   for(const [x,y,r] of [[110,57-14*motion,1.1],[122,44-16*motion,.48],[25,56-24*motion,.55]])
     gleam(x,y-17*shineUp,r*(1+shineUp),white,'#a34477');
 }
 // Space • a low horizontal whale with a bank of cloud along the top.
 function cirrus(){
   p.save();p.translate(0,11);p.scale(1,.9);
   if(hat==='none'||awake){
     at(hat==='none'?64:91,53,hat==='none'?-5:19,.92+.08*motion,()=>{
       shape('M-5 0Q-6 -24 -24 -23C-41 -22 -28 -46 -13 -35Q-6 -29 0 -17Q4 -40 20 -43C41 -46 35 -21 20 -29Q6 -29 6 0Z',fade(-41,2,white,'#8fe5ff','#50b7fa'),navy,2.2);
       bubble(-8,-44,4.5);bubble(34,-22,3);
       icing('M-27 -30Q-23 -35 -17 -32',2.1);
     });
   }
   if(action)for(let i=0;i<3;i++){
     const f=clamp((travel-.05-i*.095)/.64);
     if(f>0&&f<1)at(90+(i-1)*55*f,29-(60-i*12)*f,0,Math.sin(Math.PI*f),()=>{
       shape('M-14 5C-26 5 -24 -8 -14 -7Q-9 -20 4 -13Q10 -11 10 -7C22 -10 23 5 14 5Z',snow,navy,1.9);
       icing('M-10 0H10',2);
     });
   }
   const body='M9 91Q9 53 48 50C92 42 98 88 125 80C129 66 103 60 113 41Q129 39 136 59Q143 45 154 51Q158 70 141 79C141 119 109 132 60 132Q10 132 9 91Z';
   shape(body,enamel(46,69,109),navy,3.1);
   layer(body,()=>{
     shape('M7 96C29 108 115 119 139 84Q131 140 72 143Q7 143 7 96Z',glaze(57,125,66,white,'#e1ffff','#85cef8'),null);
     line('M38 111L43 126M52 113L55 129M65 115L66 128M78 113L77 126','#8fbfe8',1.8);
     icing('M17 83Q18 77 24 73M117 47Q124 49 128 58M149 56L145 63',2.9);
     for(const [x,y,a] of [[97,83,3.1],[108,89,2.4],[117,87,1.7],[94,91,1.4]])dot(x,y,a,shine,null);
   });
   shape('M13 73C5 64 14 53 25 53Q27 37 45 42Q57 22 74 43Q96 38 96 58C110 58 114 78 96 76Q85 76 80 71Q63 79 51 70C42 75 35 77 27 71Q19 77 13 73Z',glaze(50,46,54,white,'#effeff','#bbdbff','#97a5eb'),navy,2.45);
   icing('M30 53Q35 45 43 49M53 43Q61 35 67 45M17 61L21 59',3.2);
   at(96,104,14-50*motion+14*lift,1,()=>{
     shape('M-7 -8Q8 -11 26 3Q21 18 4 12Q-5 9 -7 0',fade(-8,13,pale,mid,deep),navy);
     icing('M3 -3L14 1',2.2);
   });
   portrait(54,89,.88,3,'cloud');dress([55,60,.87],[54,111,.78,3]);
   gleam(112,70,.55,'#fff7a6',navy);
   if(awake){bubble(30,31,6);bubble(15,24,3.7)}
   p.restore();
 }
 function bumble(){
   const wing=(path,x,y,r,arc,vein)=>{
     shape(path,glaze(x,y,r,'#ffffff','#cbfaff','#63d8fa','#6294e6'),navy,3.1);
     icing(arc,4);line(vein,'#5eb8de',2.3);
   };
   const dip=smooth(travel/.2)-smooth((travel-.2)/.2);
   const buzz=smooth((travel-.18)/.18)-smooth((travel-.76)/.24);
   const bx=8*Math.sin(travel*Math.PI*2)*buzz;
   const by=7*dip-14*buzz+thump*4;
   const btilt=-5*dip+7*Math.sin(travel*Math.PI*3)*buzz+swing*.28;
   const flap=Math.sin(travel*Math.PI*14)*buzz*11+lift*9*Math.sin(motion*8);
   at(64+bx,78+by,btilt,1,()=>{
     p.translate(-64,-78);
     at(72,79,-7*motion+flap,1,()=>{
       p.translate(-72,-79);
       wing('M62 79Q52 12 102 15C145 17 145 77 103 82Z',94,29,64,'M85 26Q106 12 123 36','M76 70Q88 43 109 37M83 56L81 38');
       wing('M64 77C145 55 173 132 113 143Q64 151 64 77Z',101,87,65,'M103 82Q131 85 135 107','M78 85Q91 112 118 122M101 113L100 129');
       gleam(117,55,.82);gleam(122,106,.77);spot(110,61,3,2);
       line('M92 75Q110 70 113 65M113 138Q128 134 132 122','#eaffffb8',3);
       dot(121,46,2.7,white,null);dot(111,101,2.2,white,null);
     });
     shape('M39 118L52 150L69 126Z',cocoa,ink,2.5);
     const abdomen='M23 77Q19 126 52 137Q89 137 85 86Z';
     shape(abdomen,enamel(46,101,55),cocoa,3);
     layer(abdomen,()=>{
       line('M18 91Q55 116 90 91M21 113Q60 137 89 108','#4c2943',10);
       icing('M29 100L35 116');
     });
     for(const n of [-1,1]){
       const x=51+27*n;
       line(`M${51+11*n} 45Q${51+9*n} 30 ${x} ${n<0?17:16}`,ink,4.6);
       dot(x,n<0?17:16,6.8,cocoa,ink,2.5);spot(x-1,(n<0?17:16)-2,2.6,1.5);
     }
     const head='M13 65C18 19 88 24 92 66C96 113 6 112 13 65Z';
     shape(head,enamel(37,49,74),cocoa,3.2);
     layer(head,()=>{
       shape('M10 81Q50 66 96 79L90 106H10Z','#fffbdc61',null);
       icing('M22 55Q28 41 47 40',3.8);spot(59,39,4,2,10);
     });
     at(24,101,28-71*motion+lift*16+swing*.45-25*buzz,1,()=>disk(0,0,8,12,fade(-11,11,'#935862','#432439'),ink,2.4));
     at(83,98,-34+76*motion-lift*16+swing*.45+35*buzz,1,()=>disk(0,0,8,12,fade(-11,11,'#935862','#432439'),ink,2.4));
     portrait(52,68,.85,-4,'bee');dress([50,45,.69,-5],[54,94,.66,-4]);
   });
   const spoon=smooth((travel-.24)/.18)-smooth((travel-.74)/.22);
   if(action&&spoon>.02){
     at(134-12*Math.sin(travel*Math.PI*2),112-16*spoon,-28+36*smooth((travel-.34)/.32),spoon,()=>{
       line('M-22 14L12 -14',cocoa,5.5);line('M-22 14L12 -14','#f5b762',2.4);
       disk(15,-16,11,8,glaze(12,-19,16,'#fff4a3','#ffbc32','#d87918'),cocoa,2.2);
       shape('M6 -14Q15 -6 24 -14Q21 -4 15 1Q9 -4 6 -14Z',honey,null);
       spot(12,-19,4,2,-20);
     });
     for(let i=0;i<3;i++){
       const f=clamp((travel-.36-i*.09)*2.4);
       if(f>0&&f<1)dot(146-i*7,102+38*f,Math.max(.5,(4.6-i*.7)*Math.sin(Math.PI*f)),honey,cocoa,1.4);
     }
   }
 }
 function cap_D(){
   const back=smooth(travel/.2)-smooth((travel-.2)/.18);
   const sail=smooth((travel-.22)/.2)-smooth((travel-.74)/.26);
   const rock=-6*back+8*Math.sin(travel*Math.PI*2.4)*sail+swing*.4;
   const surge=9*sail-4*back;
   const heave=-9*sail+4*back+thump*4;
   at(78+surge,117+heave,rock,1,()=>{
     p.translate(-78,-117);
     line('M35 20V122',cocoa,12);line('M35 20V118','#fbb857',6);
     at(35,23,-motion*8-14*sail*Math.sin(travel*Math.PI*8)+swing*.4,1,()=>shape('M0 -5Q24 -15 49 -4L37 2L45 10Q22 3 0 11Z','#ff7155',cocoa));
     dot(35,15,6,brass,cocoa);
     pivot(42,70,0,1+.12*sail-.05*back,1);
     body('M43 30C103 27 149 69 133 109L42 109Q53 69 43 30Z',67,43,104,navy);
     shape('M48 34Q114 39 127 86Q111 64 55 55Z',snow,null);
     icing('M50 63Q54 81 49 98',3);
     p.restore();
     at(78,117,-5*motion,1,()=>{shape('M-65 -11Q0 -5 66 -17Q53 19 12 22H-18Q-49 20 -65 -11Z',fade(-11,22,'#ffb865','#d24840','#783655'),cocoa,3);
       line('M-55 -4Q0 3 55 -10',snow,4);for(const x of [-35,0,35])dot(x,7-x*.06,5,brass,cocoa,2)});
     finishFace(82,77,.83,'peak',-4,[80,54,.72,-3],[84,101,.73,-3]);
   });
   if(action){
     for(let i=0;i<2;i++){
       const w=clamp((travel-.18-i*.1)*2.1);
       if(w>0&&w<1){
         const wx=-10+140*w,wy=48+i*24-6*Math.sin(w*Math.PI);
         line(`M${wx} ${wy}Q${wx+18} ${wy-9} ${wx+34} ${wy}`,'#ffffffcc',3*Math.sin(Math.PI*w));
       }
     }
     for(let i=0;i<4;i++){
       const s=clamp((travel-.34-i*.07)*2.2);
       if(s>0&&s<1)dot(134+28*s,124-22*Math.sin(Math.PI*s)+i*4,Math.max(.5,(4.5-i*.6)*Math.sin(Math.PI*s)),'#e8ffff',deep,1.2);
     }
   }
   line(`M13 ${139+thump*2}Q24 ${147-4*sail} 35 139T57 ${139+3*sail}T79 139T101 ${139-4*sail}T123 139T145 ${139+thump*2}`,deep,5);
 }
 function cap_E(){
   const crouch=smooth(travel/.2)-smooth((travel-.2)/.16);
   const hopUp=smooth((travel-.18)/.18)-smooth((travel-.74)/.26);
   const by=6*crouch-14*hopUp+thump*4;
   const btilt=-6*crouch+5*hopUp+swing*.35;
   const toss=clamp((travel-.24)/.5);
   const envArc=Math.sin(Math.PI*toss);
   at(57,80+by,btilt,1,()=>{
     p.translate(-57,-80);
     at(80,80,4*motion+lift*4,1,()=>{p.translate(-80,-80);
       for(let i=0;i<3;i++){
         const fan=(smooth((travel-.14-i*.06)/.18)-smooth((travel-.68-i*.04)/.25))*(11-i*2);
         at(78,38+i*38,-fan+lift*4,1,()=>{p.translate(-78,-38-i*38);
           if(i===0)body('M53 23Q104 25 143 16Q141 52 80 55Z',50,47,113);
           if(i===1)body('M74 63Q107 70 130 64Q131 93 74 96Z',50,47,113);
           if(i===2)body('M72 103Q106 116 145 108Q141 142 52 138Z',50,47,113);
           const y=21+43*i;at(84,y,i*5-7,1,()=>{shape('M-14 9L42 5Q33 20 -5 20Z','#ffdf95',null);icing('M-13 7L23 6',2.8)});
         });
       }
       body('M53 23Q75 26 80 55L79 65Q82 80 77 96L75 104Q74 126 52 140Q17 113 27 66Q30 32 53 23Z',50,47,113);
     });
     shape('M26 64L8 76L28 87Z',brass,cocoa);
     shape('M40 44Q26 24 37 14Q57 17 62 35Q70 21 80 22L72 47Z',fade(15,44,pale,mid),bottom);
     disk(57,72,36,33,glaze(51,63,55,snow,pale,mid),bottom,2.7);
     if(toss===0||toss===1){
       box(36,105,42,27,4,snow,cocoa);line('M37 108L57 122L77 108',bottom,2);dot(57,120,4,mid,cocoa,1);
     }
     wing(35,118,18*motion+lift*18-28*hopUp*Math.sin(travel*Math.PI*6),.78);
     finishFace(57,70,.76,'pearl',2);
   });
   if(action&&toss>0&&toss<1){
     const ex=57+86*envArc,ey=118-88*envArc-14*Math.sin(toss*Math.PI*2);
     if(envArc>.15)gleam(ex-22,ey+12,envArc*.7);
     at(ex,ey,-24*envArc+18*Math.sin(toss*Math.PI*2),1-.18*envArc,()=>{
       box(-21,-13,42,27,4,snow,cocoa);line('M-20 -10L0 4L20 -10',bottom,2);dot(0,2,4,mid,cocoa,1);
     });
   }
 }
 function cap_F(){
   const crouch=smooth(travel/.2)-smooth((travel-.2)/.16);
   const perk=smooth((travel-.18)/.18)-smooth((travel-.76)/.24);
   const wave1=Math.sin(travel*Math.PI*6)*perk*16-8*crouch;
   const wave2=Math.sin((travel-.08)*Math.PI*6)*perk*16-5*crouch;
   const tail='M0 0Q30 -16 76 -7Q63 -2 64 9Q40 34 3 25Z';
   for(const [idx,[x,y,k]] of [[0,[63,31,1.06]],[1,[62,78,.82]]]){
     const tw=idx?wave2:wave1;
     at(x,y+5*crouch-3*perk,-10*motion+tw+swing*.5+lift*10,k,()=>{body(tail,25,5,80);layer(tail,()=>shape('M45 -12L58 0L48 6L58 12L52 26L92 20V-17Z',snow,null));icing('M6 4Q22 -4 44 -4')})
   }
   body(`M30 ${59+5*crouch}L66 ${57+5*crouch}Q84 103 62 137L28 136Q17 120 35 90Z`,41,68,78);
   boot(34,139+lift*4,-1,lift*10);boot(61,138+lift*4,1,-lift*10);
   at(53,66+6*crouch-4*perk+thump*3,4*perk+swing*.25,1,()=>{
     p.translate(-53,-66);
     kittenEar(32,49,-18+thump*4+8*perk,.95);kittenEar(71,46,13-thump*4-8*perk,1.01);
     body('M13 64Q25 28 58 37Q84 38 88 66L96 78Q53 115 11 81Z',37,49,60);
     shape('M13 71Q35 64 52 83Q63 67 91 70L95 77Q53 111 13 80Z',snow,null);
     finishFace(53,66,.81,'cat',-4,[49,43,.65,0],[52,93,.64,1]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.22-i*.1)*2.0);
       if(f>0&&f<1){
         const lx=92+68*f,ly=28+i*28+10*Math.sin(f*Math.PI*2);
         leaf(lx,ly,.42*Math.sin(Math.PI*f),f*160+i*40);
         line(`M${lx-24} ${ly+8}Q${lx-10} ${ly} ${lx} ${ly+6}`,'#ffffffaa',2*Math.sin(Math.PI*f));
       }
     }
   }
 }
 function cap_G(){
   const charge=smooth(travel/.22)-smooth((travel-.22)/.16);
   const burst=smooth((travel-.22)/.18)-smooth((travel-.74)/.26);
   const pulse=1+.18*burst-.1*charge;
   at(80,84,-5*charge+4*burst,1+.04*burst-.03*charge,()=>{
     p.translate(-80,-84);
     cord('M92 36C43 6 4 78 44 124C79 153 136 127 128 95L94 95',27);
     for(let i=0;i<4;i++)at(32+9*i,86+15*i,18-i*18,1,()=>disk(0,0,4,7,'#00766577',null));
   });
   const jCol=burst>.5?'#ff6fa1':burst>.1?'#62f7d4':awake?'#ff9657':'#ffc53b';
   at(92,96,35*burst,pulse,()=>{
     jewel(0,0,15,jCol);
     line('M8 2Q9 -11 -3 -9Q-12 -6 -7 2T2 1',mint,2.6);
   });
   if(action&&burst>.04){
     gleam(92,96,burst*1.35,white,null);
     for(let i=0;i<5;i++){
       const ang=i*1.256+travel*4.5,rad=16+22*burst;
       star(92+Math.cos(ang)*rad,96+Math.sin(ang)*rad,Math.max(.18,.42*burst),brass,cocoa);
     }
   }
   paw(51,125+lift*5,10+lift*12,.88);paw(91,132+lift*5,12-lift*12,.73);
   at(103,45+6*charge-6*burst+thump*3,6*charge-7*burst+swing*.3,1,()=>{
     p.translate(-103,-45);
     body('M53 47Q69 30 81 30Q92 6 107 22Q122 10 126 32Q150 46 142 64Q78 88 53 47Z',94,29,76,mint);
     for(const x of [84,122])dot(x,44,14,pale,mint,2);
     if(!rest){line('M103 59Q123 69 '+(129+motion*18+8*burst)+' 54','#9f3363',6);line('M105 59Q123 69 '+(129+motion*18+8*burst)+' 54','#ff929b',3)}
     finishFace(103,45,.87,'lucky',0,[102,34,.6],[103,66,.6]);
   });
 }
 function cap_H(){
   const dip=smooth(travel/.2)-smooth((travel-.2)/.16);
   const leap=smooth((travel-.18)/.2)-smooth((travel-.74)/.26);
   const land=smooth((travel-.7)/.12)-smooth((travel-.82)/.18);
   mirror(n=>{
     body('M22 51L51 42L48 115L62 140H11L24 116Z',28,48,130,mint);
     line('M32 69L32 116L26 132M40 109L45 132','#17574d9c',2.4);
     at(37,39,(n?-8:8)*motion+(n?-6:6)*leap+swing*.35,.98+.06*leap,()=>{
       shape('M-21 21Q-40 8 -22 -4Q-26 -22 -8 -21Q5 -40 19 -19Q38 -12 26 1Q35 21 10 22Z',glaze(-6,-15,51,'#dfff80',mid,deep),mint);
       spot(-13,-10,8,4);dot(12,6,5,'#ff8360',cocoa,1.7)
     });
   });
   const bridgeY=83+3*dip+3*land+thump*2;
   box(28,bridgeY,104,21,7,fade(bridgeY,bridgeY+21,'#ffc861','#ad5039'),cocoa);line(`M35 ${bridgeY+6}H125`,'#ffe3a3',2.8);
   const owlY=5*dip-26*leap+4*land-lift*6+thump*4;
   const owlTilt=Math.sin(travel*Math.PI*3)*10*leap+swing*.3;
   at(80,68+owlY,owlTilt,1,()=>{
     p.translate(-80,-68);
     if(leap>.05){
       wing(48,74,-22*leap,.72,1);wing(112,74,22*leap,.72,-1);
     }
     kittenEar(63,51,-11-10*leap,.73);kittenEar(97,51,11+10*leap,.73);
     disk(80,68,34,32,enamel(65,44,64),mint);
     for(const x of [66,94])dot(x,65,17,snow,null);
     paw(61,98+lift*5,12+16*leap,.73);paw(99,98+lift*5,-12-16*leap,.73);
     finishFace(80,66,.78,'bee',0,[80,45,.65],[80,90,.6]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.24-i*.08)*2.0);
       if(f>0&&f<1)star(56+i*24,18-18*Math.sin(Math.PI*f),Math.max(.15,.65*Math.sin(Math.PI*f)),brass,cocoa);
     }
   }
 }

// 线轴宝宝 | I | 一圈毛线绕在 I 的两块挡板之间。 | 留个线头给你。
function cap_I(){
   const wind=smooth(travel/.2)-smooth((travel-.2)/.16);
   const spin=smooth((travel-.18)/.18)-smooth((travel-.76)/.24);
   const by=-8*Math.sin(Math.PI*spin)+4*wind+thump*3;
   const btilt=-5*wind+6*Math.sin(travel*Math.PI*4)*spin+swing*.3;
   at(80,78+by,btilt,1,()=>{
     p.translate(-80,-78);
     const wood=fade(19,142,'#ffd393','#b87347','#752e30');
     line('M63 10L97 147',cocoa,5);line('M63 10L97 147','#ffc068',2);
     box(24,22,112,23,10,wood,cocoa);box(23,115,114,23,10,wood,cocoa);
     icing('M34 27H113M36 120H105');
     box(46,41,68,77,8,enamel(61,55,90),bottom);
     for(let i=0;i<7;i++){
       const y=50+10*i;
       const slide=Math.sin(travel*Math.PI*10+i*1.1)*spin*6;
       at(80+slide,y,i%2?6:-4,1,()=>{box(-39,-6,78,14,7,fade(-6,8,pale,mid,deep),bottom,1.5);icing('M-32 -3H-22',1.3)})
     }
     const tx=143-motion*9+16*spin*Math.cos(travel*Math.PI*4)+swing*.6;
     const ty=141-22*spin+lift*6;
     const cx=132+18*spin,cy=117-14*spin;
     line(`M104 102Q134 97 ${cx} ${cy}T${tx} ${ty}`,bottom,5);
     line(`M104 102Q134 97 ${cx} ${cy}T${tx} ${ty}`,mid,2.4);
     if(action&&spin>.05){
       at(tx,ty,travel*360,spin,()=>{
         dot(0,0,9,glaze(-2,-3,13,snow,pale,mid),bottom,2);
         line('M-6 -2Q0 4 6 -2M-4 4Q2 -2 5 4',bottom,1.4);
       });
       gleam(tx+8,ty-14,spin*.7);
     }
     disk(80,75,33,26,glaze(76,61,58,snow,pale,mid),null);
     paw(37,84+Math.sin(travel*Math.PI*8)*spin*7+lift*6,-15+spin*20,.94);
     paw(123,79-motion*13-Math.sin(travel*Math.PI*8)*spin*7+lift*6,15-spin*20,.94);
     finishFace(80,73,.79,'cat');
   });
 }

// 糖杖鹿 | J | 长长的糖杖在脚下弯成 J，挂得住一颗星。 | 甜不甜呀？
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

// 功夫螳螂 | K | 一只前肢上挑，一条长腿斜踢，摆好 K 的架势。 | 嘿，接招！
function cap_K(){
   const coil=smooth(travel/.2)-smooth((travel-.2)/.15);
   const strike=smooth((travel-.18)/.16)-smooth((travel-.7)/.3);
   const bx=6*strike-3*coil;
   const by=7*coil-13*strike+thump*4;
   const btilt=-8*coil+6*strike+swing*.25;
   at(56+bx,85+by,btilt,1,()=>{
     p.translate(-56,-85);
     cord('M56 38L44 133',27);
     at(68,77,motion*7+14*coil-28*strike+lift*10,1,()=>{
       body('M-5 -7Q28 -21 60 -64Q82 -16 19 7Z',36,-49,82,mint);
       line('M5 -1L53 -35L49 -27L56 -29',mint,2.3);
     });
     at(63,86,-16*motion+15*coil-32*strike+lift*12,1,()=>{
       body('M-8 11Q26 -1 47 23L69 50Q44 60 35 41Z',25,19,67,mint);boot(63,48,1,-9);
       line('M14 14L47 33',snow,2)
     });
     boot(44,142+lift*4,-1,10*strike);
     line(`M40 51Q43 23 ${24-6*coil} ${18+4*coil}M58 43L${72+5*strike} 14`,mint,4);
     dot(24-6*coil,18+4*coil,4.6,honey,mint,2);dot(72+5*strike,14,4.6,honey,mint,2);
     body('M13 59C9 21 95 24 91 57Q85 83 51 85Q22 78 13 59Z',38,40,65,mint);
     finishFace(51,56,.77,'peak',-7,[51,38,.67,-5],[54,80,.66,3]);
   });
   const slash=clamp((travel-.24)/.42);
   if(action&&slash>0&&slash<1){
     const sa=Math.sin(Math.PI*slash);
     line(`M126 32Q160 66 132 106`,'#fff58c',5*sa);
     line(`M122 38Q150 68 126 100`,white,2.2*sa);
     star(146,66,Math.max(.2,.95*sa),brass,cocoa);
   }
 }

// 轮滑靴 | L | 靴筒弯到鞋尖，两个小轮子托起 L。 | 带你滑一圈！
function cap_L(){
   const crouch=smooth(travel/.18)-smooth((travel-.18)/.16);
   const wheelie=smooth((travel-.16)/.2)-smooth((travel-.74)/.26);
   const tilt=4*crouch-18*wheelie+swing*.3;
   const dy=4*crouch-6*wheelie+thump*3;
   const spin=160*motion+travel*1080*action+swing*3;
   at(38,132+dy,tilt,1,()=>{
     p.translate(-38,-132);
     for(const x of [38,79,119])at(x,132,spin,1,()=>{
       dot(0,0,15,ink,bottom);dot(0,0,10,brass,null);star(0,0,.58,snow,bottom);
     });
     body('M22 28L85 27L86 80Q86 90 124 89Q151 89 148 115L23 118Z',45,39,122,navy);
     box(17,17,73,17,7,fade(17,34,snow,mid,deep),navy);
     box(17,111,134,13,6,fade(110,123,snow,'#afcced'),navy);
     for(let i=0;i<3;i++)line('M'+(83+i*11)+' 95l5 -9',snow,3.4);
     wing(30,97,-5*motion-26*wheelie*Math.sin(travel*Math.PI*8)+lift*16,.65);
     icing('M120 94Q137 92 141 105');
     finishFace(55,59,.77,'lucky',-3,[54,35,.67],[54,85,.64,4]);
   });
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.2-i*.09)*2.1);
       if(f>0&&f<1){
         const sx=22-36*f,sy=120+i*8;
         line(`M${sx} ${sy}H${sx-14*Math.sin(Math.PI*f)}`,'#fff58c',2.6*Math.sin(Math.PI*f));
         dot(sx-4,sy-2,Math.max(.4,3*Math.sin(Math.PI*f)),brass,cocoa,1);
       }
     }
   }
 }

// 月夜蝠 | M | 尖耳连着展开的双翼，拼出 M 的两个山峰。 | 要去看月亮吗？
function cap_M(){
   const tuck=smooth(travel/.22)-smooth((travel-.22)/.16);
   const open=smooth((travel-.2)/.18)-smooth((travel-.74)/.26);
   const by=6*tuck-14*open+thump*3;
   const wingDeg=5*motion-22*tuck+24*open+lift*14;
   if(action&&open>.05){
     at(80,22-8*open,-12*open,open,()=>{
       shape('M-11 -16A17 17 0 1 0 14 10A13 13 0 1 1 -11 -16Z',brass,cocoa,2);
     });
     for(let i=0;i<4;i++){
       const sx=22+i*38+(i%2?4:-4),sy=14+(i%2)*14;
       gleam(sx,sy,open*(.55+.15*(i%2)),'#fff8b8',null);
     }
   }
   at(80,83+by,swing*.28,1,()=>{
     p.translate(-80,-83);
     mirror(()=>{
       at(71,79,wingDeg,1,()=>{
         body('M10 -10L-44 -54Q-58 -24 -63 42Q-48 18 -32 42Q-19 6 -2 30Z',-25,-23,93);
         line('M1 10L-42 -44L-32 40',bottom,2.4);
         icing('M-45 -37L-52 -10',2.6);
       });
     });
     kittenEar(58,65,-18+thump*4-6*open,.91);kittenEar(102,65,18-thump*4+6*open,.91);
     body('M41 80Q42 47 80 58Q120 47 119 81Q118 111 80 143Q41 113 41 80Z',69,74,72);
     shape('M57 90Q80 96 103 90Q98 125 80 131Q62 123 57 90Z','#ffe8ed',null);
     shape('M72 93L75 99L77 94M84 94L86 99L89 93',white,plum,1.1);
     star(80,118,.83+.18*open,brass,cocoa);
     finishFace(80,83,.81,'cat',0,[80,64,.7],[80,105,.66]);
   });
 }

// 山谷龙 | N | 两段竖起的身体连着一条斜背，像走过山谷的 N。 | 山那头见。
function cap_N(){
   const dip=smooth(travel/.22)-smooth((travel-.22)/.16);
   const rear=smooth((travel-.2)/.18)-smooth((travel-.74)/.26);
   const hy=7*dip-14*rear+thump*4;
   const htilt=10*dip-12*rear+swing*.35;
   const spine=`M29 128Q34 101 33 38L119 ${122-8*rear}L${120-4*rear} ${64+hy}`;
   for(let i=0;i<4;i++){
     const spikePulse=Math.sin(Math.max(0,travel*Math.PI*2-i*.4))*rear*14;
     at(21,56+i*20,-90+10*motion+spikePulse,.62,()=>shape('M-11 -2L1 -25L12 0Z',brass,navy));
   }
   cord(spine,28);line(`M46 64L98 ${115-6*rear}`,pale,3.2);
   at(30,129,-8*motion+18*rear-lift*14,1,()=>shape('M-11 0Q-5 21 25 4L18 18Q2 30 -11 9Z',brass,navy,2));
   for(let i=0;i<3;i++){
     const x=[54,72,90][i];
     const g=clamp((travel-.2-i*.08)*2.4);
     const pr=4.6+2.2*Math.sin(Math.PI*g)*rear;
     dot(x,x+3-3*rear,pr,g>0&&g<1?'#fff58c':honey,navy,1.4);
   }
   at(113,60+hy,htilt,1,()=>{
     p.translate(-113,-60);
     kittenEar(99,47,-16-8*rear,.95);kittenEar(130,48,18+8*rear,.92);
     body('M76 64Q82 30 115 34Q152 36 149 66Q144 94 111 90Q77 93 76 64Z',96,39,77,navy);
     finishFace(113,60,.8,'snake',3,[111,40,.68],[114,87,.59,1]);
   });
   const puff=clamp((travel-.28)/.44);
   if(action&&puff>0&&puff<1){
     const pa=Math.sin(Math.PI*puff),px=142+30*puff,py=48-16*puff;
     dot(px,py,Math.max(.5,8*pa),glaze(px-2,py-2,10,white,'#fff58c','#57f5ff'),mint,1.5);
     gleam(px+6,py-10,.7*pa,white,null);
     star(px-10,py+12,Math.max(.15,.42*pa),brass,cocoa);
   }
 }

// 甜甜圈 | O | 糖霜绕着圆心流淌，留下一个空心的 O。 | 撒点彩糖！
function cap_O(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const hopArc=Math.sin(Math.PI*clamp((travel-.18)/.62));
   const settle=Math.sin(Math.PI*clamp((travel-.78)/.22));
   const tilt=swing*.45+Math.sin(travel*Math.PI*4)*9*action-8*ant;
   const dy=-14*hopArc+4*ant+3*settle+thump*4-lift*3;
   const sx=1+.08*ant+.06*settle+thump*.06,sy=1-.08*ant-.06*settle-thump*.06+lift*.04;
   pivot(80,115,tilt,sx,sy);
   p.translate(0,dy);
   const ring='M80 13C165 13 172 148 80 148C-9 148 -9 13 80 13ZM80 69C53 69 55 108 80 108C105 108 107 69 80 69Z';
   shape(ring,fade(11,148,'#ffedac','#ffc369','#ce5b2a'),cocoa,3.3);
   const glazePath='M80 17C136 17 155 68 137 97Q128 105 123 93Q112 95 111 121Q100 135 91 114C107 108 117 60 80 62Q43 59 56 99Q44 116 38 96Q26 79 22 94C6 64 31 17 80 17Z';
   body(glazePath,63,40,94);
   for(const [x,y,c] of [[22,62,white],[101,23,white],[120,70,pale],[112,37,honey],[39,74,honey],[48,35,'#35ceb1'],[128,56,'#35ceb1'],[28,49,honey],[43,115,pale]]){
     at(x,y,x*8+motion*70+action*45,1+.15*action,()=>line('M-4 0H4',c,4));
   }
   icing('M58 25Q73 18 91 25',3.3);
   paw(24,98-9*motion-14*hopArc+4*ant,21-28*hopArc-swing*.3,.9);
   paw(134,98-9*motion-14*hopArc+4*ant,-21+28*hopArc-swing*.3,.9);
   finishFace(80,44,.73,'pearl',0,[80,32,.56],[80,64,.55]);
   p.restore();
   if(action){
     const cols=[white,honey,'#35ceb1',pale,honey,'#35ceb1'];
     for(let i=0;i<6;i++){
       const f=clamp((travel-.14-i*.05)/.55);
       if(f>0&&f<1){
         const side=i%2?-1:1;
         const sxp=80+side*(54*(1-f)+(i-2.5)*6*f);
         const syp=84-56*Math.sin(Math.PI*f)-12*f;
         at(sxp,syp,f*220+i*40,Math.sin(Math.PI*f)*1.1,()=>line('M-4 0H4',cols[i],3.6));
       }
     }
     const pop=Math.sin(Math.PI*clamp((travel-.58)/.32));
     if(pop>0){gleam(48,30,pop*.65,white);gleam(114,34,pop*.55,honey)}
   }
 }

// 泡泡企鹅 | P | 长柄上的企鹅吹出一颗圆泡泡，正好撑起 P。 | 噗，别戳破哦！
function cap_P(){
   const ant=Math.sin(Math.PI*clamp(travel/.25));
   const blow=Math.sin(Math.PI*clamp((travel-.22)/.58));
   const wobble=Math.sin(travel*Math.PI*5)*action;
   cord('M50 52L50 137',30);line('M46 91V130',snow,3);
   at(43,140,lift*8+swing*.2,1,()=>boot(5,0,-1));
   pivot(50,132,swing*.3-8*ant+7*blow,1+.04*ant-thump*.04,1-.04*ant+thump*.04);
   p.translate(0,thump*3);
   body('M30 32C40 9 118 8 133 43Q155 105 64 97L34 96Z',60,32,100,navy);
   const bScale=1-.12*ant+.38*blow+.06*wobble;
   at(102+4*blow,57-3*blow,0,bScale,()=>{
     p.scale(1+.08*wobble,1-.08*wobble);
     dot(0,0,24,glaze(-9,-12,36,white,'#b2f5ff','#61c8ef'),navy,2.5/Math.max(.7,bScale));
     icing('M-15 -9Q-9 -19 2 -18',3.4);gleam(10,6,.71+.2*blow);
   });
   bubble(136+6*blow,32-11*motion-10*blow,8+2*blow);bubble(146+8*blow,51-15*motion-12*blow,4.5+1.5*blow);
   if(action)for(let i=0;i<3;i++){
     const f=clamp((travel-.34-i*.11)/.48);
     if(f>0&&f<1){
       const bx=126+36*f+i*4,by=50-58*f-8*Math.sin(4*f+i);
       if(f<.82)bubble(bx,by,(5.5-i*.9)*Math.sin(Math.PI*f));
       else gleam(bx,by,(1-f)*4,white);
     }
   }
   shape('M27 44Q36 34 48 43Q64 30 73 46C88 91 11 98 27 44Z',snow,null);
   wing(30,95,13-13*motion-24*ant+22*blow-swing*.4-lift*14,.61);
   finishFace(50,58,.65*(1+.06*ant),'lucky',1-5*ant+4*blow,[50,35,.62],[51,83,.58]);
   p.restore();
 }

// 寻宝镜 | Q | 圆镜框伸出一截斜柄，Q 正在寻找脚印。 | 有新线索了！
function cap_Q(){
   const ant=Math.sin(Math.PI*clamp(travel/.2));
   const scan=clamp((travel-.16)/.66);
   const sweep=Math.sin(Math.PI*scan);
   const dx=11*Math.sin(scan*Math.PI*2)*sweep;
   const dy=-7*Math.sin(scan*Math.PI)*sweep+thump*4;
   const tilt=swing*.45-8*ant+10*Math.cos(scan*Math.PI*2)*sweep;
   pivot(67,69,tilt,1+.09*sweep,1+.09*sweep);
   p.translate(dx,dy);
   at(110,111,-44-5*motion+swing*.25+8*sweep,1,()=>{box(-12,-18,25,67,9,fade(-10,49,'#c57243','#6a3038'),cocoa);box(-14,-9,28,14,4,brass,cocoa);line('M-5 11V39','#fbb26b',3)});
   dot(67,69,56,enamel(45,37,115),cocoa,3.1);dot(67,69,49,null,'#fff9b1',3);
   dot(67,69,41,glaze(48,45,74,white,'#c9faffe8','#5cb9ee'),navy,3.1);
   if(action){
     const clue=Math.sin(Math.PI*clamp((travel-.42)/.42));
     if(clue>0){
       dot(53,84,3.8*clue,'#ffbc32aa',null);dot(61,77,2.5*clue,'#ffbc32aa',null);
       star(84,48,clue*.58,honey,cocoa);
     }
   }
   icing('M32 49Q42 30 66 33',3.7);gleam(88,89-motion*12,.76+.25*sweep,white);
   paw(18,81-lift*8,30-8*ant,.85);paw(115,77-motion*9-lift*8,-25+8*ant,.88);
   finishFace(67,63,.9,'peak',-5+4*sweep,[63,39,.7,-8],[69,95,.75,1]);
   p.restore();
 }

// 冲刺兔 | R | 竖起的耳朵和斜伸的后腿，把弧线跑成 R。 | 追上风啦！
function cap_R(){
   const ant=Math.sin(Math.PI*clamp(travel/.24));
   const sprint=Math.sin(Math.PI*clamp((travel-.22)/.58));
   const settle=Math.sin(Math.PI*clamp((travel-.78)/.22));
   const stride=Math.sin(travel*Math.PI*6)*action;
   const dx=-8*ant+15*sprint,dy=5*ant-11*sprint+4*settle+thump*5;
   const tilt=swing*.4-10*ant+10*sprint;
   if(action)for(let i=0;i<3;i++){
     const f=clamp((travel-.22-i*.08)/.48);
     if(f>0&&f<1)line(`M${14-26*f} ${46+i*18}h${18*Math.sin(Math.PI*f)}`,deep,2.4);
   }
   pivot(68,95,tilt,1+.06*ant+thump*.05,1-.06*ant-thump*.05);
   p.translate(dx,dy);
   at(81,85,-7*motion+24*stride+lift*12,1,()=>{cord('M-8 -10L45 44',23,-16,-22,115);boot(47,47,1,6+10*stride)});
   at(40,90,-22*stride-lift*10,1,()=>{cord('M0 -45L0 44',27);boot(1,48,-1)});
   dot(22,100+3*stride,12,snow,bottom,2.2);
   for(const [x,a] of [[45,-53],[72,-13]])at(x,48,a+motion*7-20*sprint+swing*.4-lift*8,1,()=>{disk(0,-17,11,24,pale,bottom,2.5);disk(0,-18,5,16,mid,null)});
   body('M27 62Q27 37 58 37C145 21 144 99 62 97Q22 98 27 62Z',60,39,87);
   disk(68,67,32,25,glaze(60,57,64,white,pale,mid),null);
   icing('M90 42Q113 44 115 57');paw(105,89-motion*9-8*sprint,-16+18*sprint,.83);
   for(let i=0;i<3;i++)line('M'+(7+4*i-6*sprint)+' '+(64+9*i)+'h10',deep,2);
   finishFace(67,64,.78,'cat',-4+5*sprint,[63,45,.67,-4],[66,90,.62]);
   p.restore();
 }

// 贪吃小蛇 | S | 脑袋向右探，尾尖往左翘，游出一道 S。 | 嘶……有点饿了！
function squiggle(){
   const coil=Math.sin(Math.PI*clamp(travel/.28));
   const strike=Math.sin(Math.PI*clamp((travel-.24)/.5));
   const settle=Math.sin(Math.PI*clamp((travel-.74)/.26));
   pivot(80,115,swing*.25-5*coil+4*strike,1-.06*coil+.07*strike+thump*.05,1+.06*coil-.05*strike+lift*.06-thump*.05);
   p.translate(-6*coil+6*strike,thump*4);
   const body='M107 28C50 -4 -11 61 43 91C64 102 115 98 100 115C83 131 42 125 26 98C18 87 13 99 20 116C45 179 161 141 128 97C103 67 22 73 56 49Q70 40 94 53Z';
   shape(body,enamel(43,52,124),mint,3.35);
   layer(body,()=>{
     shape('M27 44C22 95 136 76 115 114Q108 126 90 130C139 101 23 110 18 70Z',fade(65,101,'#fffbaa','#ffcf54'),null);
     shape('M18 100Q36 154 105 132Q53 175 12 122Z','#ffea77',null);
     line('M49 81L44 93M65 87L62 99M80 90L78 100M96 94L92 104M110 100L105 108','#d58a40',1.55);
     for(const [x,y,k] of [[31,50,4],[44,65,3],[37,59,2.5],[124,105,4.8],[127,96,2.2],[121,120,3.7],[54,129,3],[63,133,2]])
       dot(x,y,k,'#11695586',null);
     icing('M30 43Q41 28 60 25M121 96Q133 106 121 120',3.3);
     spot(23,105,4,1.7,68);
   });
   p.restore();
   const hx=-8*coil+13*strike+2*settle,hy=4*coil-6*strike+thump*3;
   pivot(105,46,swing*.4-11*coil+9*strike-4*settle,1,1);
   p.translate(hx,hy);
   const head='M72 41C80 10 131 14 137 39Q153 45 145 58C134 73 76 76 71 56Q69 49 72 41Z';
   shape(head,enamel(90,37,74),mint,3);
   layer(head,()=>{
     shape('M66 57Q85 43 97 53Q110 57 130 50Q140 46 151 57L145 85H68Z',fade(56,80,snow,'#ffe475'),null);
     for(const [x,y,r] of [[78,42,2.5],[81,36,2],[137,44,1.7]])dot(x,y,r,'#1373567a',null);
     icing('M85 30Q95 23 110 25',3);spot(119,28,4,2,18);
   });
   portrait(111,46,.79,3,'snake');dress([106,33,.64,4],[102,70,.6,6]);
   p.restore();
   if(action){
     const pop=Math.sin(Math.PI*clamp((travel-.14)/.38));
     if(pop>0){dot(162,40,5.5*pop,honey,cocoa,1.6);dot(160,38,1.8*pop,white,null)}
     const burst=Math.sin(Math.PI*clamp((travel-.48)/.32));
     if(burst>0){gleam(158,34,burst*.7,honey);gleam(167,48,burst*.55,white)}
   }
 }

// 蘑菇伞 | T | 宽菌盖撑在短柄上，像一把 T 形小伞。 | 进来躲躲雨。
function cap_T(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const open=Math.sin(Math.PI*clamp((travel-.18)/.62));
   const shake=Math.sin(travel*Math.PI*5)*11*action;
   pivot(80,142,swing*.2,1+.07*ant+thump*.06,1-.07*ant-thump*.06);
   body('M62 51H103Q94 86 107 128Q111 145 80 145Q51 145 55 122Q67 76 62 51Z',76,100,93);
   disk(81,98,28,36,glaze(70,87,59,snow,'#ffeaac','#e29853'),cocoa,2.3);
   wing(56,115,11*motion+24*open-10*ant-swing*.3,.7);wing(106,115,-11*motion-24*open+10*ant-swing*.3,.7,-1);
   at(80,62+5*ant-10*open-lift*4+thump*3,-4*motion+shake+swing*.4,1,()=>{
     p.scale(1-.08*ant+.12*open+lift*.06,1+.08*ant-.08*open);
     disk(0,1,69,13,fade(-9,14,'#ffc88c','#b74932'),cocoa,2.8);
     body('M-71 1C-61 -65 51 -72 71 0Q42 10 0 4Q-49 10 -71 1Z',-19,-31,77,cocoa);
     for(const [x,y,r] of [[-49,-11,8],[-15,-26,13],[19,-15,8],[45,-9,6]])dot(x,y,r,snow,null);
     icing('M-45 -26Q-29 -39 -9 -40',3);
   });
   finishFace(81,96,.66,'lucky',shake*.25,[79,63+5*ant-10*open,.77,shake*.5],[81,116,.57]);
   p.restore();
   if(action)for(let i=0;i<6;i++){
     const f=clamp((travel-.24-i*.06)/.52);
     if(f>0&&f<1){
       const side=i%2?1:-1;
       const rx=80+side*(64+24*f+i*3),ry=56-16*Math.sin(Math.PI*f)+38*f+(i%3)*8;
       dot(rx,ry,4*Math.sin(Math.PI*f),glaze(rx-1,ry-1,5,white,'#87ecff'),'#26729a',1.4);
     }
   }
 }

// 磁力宝 | U | 两极朝上，弧形磁铁把小星星吸进 U。 | 好像被吸住了。
function cap_U(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const pull=Math.sin(Math.PI*clamp((travel-.18)/.62));
   pivot(80,105,swing*.35+Math.sin(travel*Math.PI*8)*2*pull,1+.06*ant-.05*pull+thump*.05,1-.04*ant+.04*pull-thump*.05);
   p.translate(0,4*ant+thump*4);
   const u='M34 35V82C34 146 126 146 126 82V35';
   cord(u,38,28,48,135);
   mirror(n=>{
     box(15,19,38,31,6,fade(19,50,white,'#abc9eb','#6d7ba1'),navy);
     box(11,43,46,10,4,n?'#4891db':mid,navy,2);
     icing('M21 26H39');line('M28 35H40'+(n?'':'M34 29V41'),navy,3.4);
     at(50,73-10*motion-12*ant+6*pull-lift*6,0,.9,()=>paw(0,0));
   });
   if(action){
     line(`M48 34Q80 ${18+12*pull} 112 34`,'#8ceeff',2.2*action);
     for(const side of [-1,1]){
       const f=clamp((travel-.2)/.5);
       if(f>0&&f<1){
         at(80+side*(64*(1-f)+22*f),12+22*f,side*f*180,Math.sin(Math.PI*f)*.55,()=>star(0,0,1,brass,cocoa));
       }
     }
   }
   at(80-swing*.4,36+motion*15+28*pull-lift*8+thump*5,360*travel,1+.15*pull,()=>star(0,0,1,brass,cocoa));
   gleam(67,57+12*pull,.66+.25*pull,honey,cocoa);
   disk(80,107,34,27,enamel(72,87,69),null);
   finishFace(80,106,.78,'lucky',0,[80,82,.64],[80,127,.54]);
   p.restore();
 }

// 俯冲隼 | V | 双翼向上，尾羽向下，迎风滑出 V。 | 瞄准，俯冲！
function cap_V(){
   const aim=Math.sin(Math.PI*clamp(travel/.28));
   const dive=Math.sin(Math.PI*clamp((travel-.26)/.5));
   const dy=-14*aim+18*dive+thump*4;
   pivot(80,88,swing*.5,1-.06*dive+thump*.06,1+.1*dive-thump*.06);
   p.translate(0,dy);
   mirror(()=>{
     at(65,94,17*motion-22*aim+28*dive-lift*16+thump*18,1,()=>{
       body('M5 13L-14 24Q-57 -28 -59 -73Q-47 -75 -40 -47Q-25 -59 -22 -30Q-10 -34 -8 -21Z',-41,-59,98,navy);
       line('M-40 -47L-23 -13M-22 -30L-14 -13',navy,2.2);icing('M-52 -67L-46 -50')
     });
   });
   shape('M42 91L80 148L118 91Z',fade(91,148,pale,deep),navy,3);
   body('M44 85Q43 54 80 57Q123 52 116 91L80 130Z',65,62,81,navy);
   shape('M49 73Q80 101 111 73Q112 108 80 121Q48 109 49 73Z',snow,null);
   shape('M71 96H89L80 108Z',brass,cocoa,1.7);
   finishFace(80,85,.8,'peak',0,[80,64,.72],[80,113,.61]);
   p.restore();
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.28-i*.06)/.42);
       if(f>0&&f<1){
         const lx=28+(i%2)*104+(i>1?12:-12);
         line(`M${lx} ${130-130*f}v${24*Math.sin(Math.PI*f)}`,white,2.5);
       }
     }
     const flash=Math.sin(Math.PI*clamp((travel-.46)/.28));
     if(flash>0)gleam(80,152,flash*.85,honey);
   }
 }

// 浪花双生 | W | 两朵浪花在中间碰头，连起 W 的两道波谷。 | 啪，击个掌！
function cap_W(){
   const ant=Math.sin(Math.PI*clamp(travel/.24));
   const clap=Math.sin(Math.PI*clamp((travel-.22)/.52));
   const settle=Math.sin(Math.PI*clamp((travel-.74)/.26));
   const w='M21 61Q24 104 52 129L80 83L110 129Q131 105 139 60';
   pivot(80,105,swing*.2,1,1);
   p.translate(0,thump*3-lift*4);
   cord(w,23,58,54,108,navy);
   mirror(n=>{
     at(40-7*ant+12*clap,62-4*clap,(n?-4:8)*motion-12*ant+15*clap+swing*.3-5*settle,.99,()=>{
       body('M-28 12C-37 -8 -18 -38 17 -31Q4 -26 2 -19C40 -30 43 16 9 27Q-15 36 -28 12Z',-8,-12,62,navy);
       icing('M-22 -5Q-18 -17 -7 -20',3);
       if(n){
         line('M-17 -1q4 -6 8 0M6 -1q4 -6 8 0M-7 7q6 8 12 0',navy,2.6);disk(15,6,4,2,'#ff9290',null)
       }
     })
   });
   bubble(79,34-motion*12-10*clap,5+1.5*clap);bubble(94,20-motion*6-12*clap,3+clap);
   paw(77,79-6*motion+4*ant-14*clap,4,.75);
   finishFace(40-7*ant+12*clap,62-4*clap,.61,'bee',-3-10*ant+12*clap,[41-7*ant+12*clap,42-4*clap,.62,-4],[43-7*ant+12*clap,80-4*clap,.57]);
   p.restore();
   if(action){
     const pop=Math.sin(Math.PI*clamp((travel-.36)/.34));
     if(pop>0){
       gleam(80,52,pop*.9,white);
       for(let i=0;i<4;i++){
         const a=(i-1.5)*.65;
         dot(80+Math.sin(a)*28*pop,48-Math.cos(a)*24*pop,3.2*pop,'#87ecff','#26729a',1.3);
       }
     }
   }
 }

// 交叉海星 | X | 四条软软的腕足斜向伸展，像一个会跳舞的 X。 | 四只手都给你。
function cap_X(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const spin=smooth(clamp((travel-.18)/.62));
   const pulse=Math.sin(travel*Math.PI*4)*action;
   const dy=-10*action+thump*4;
   const scaleK=1+.07*pulse+lift*.06;
   at(80,79+dy,9*motion-18*ant+180*spin+swing*.5,scaleK,()=>{
     p.scale(1+.08*ant+thump*.08,1-.08*ant-thump*.08);
     const arms='M-7 -32C-60 -82 -86 -54 -37 -6Q-24 1 -39 12C-78 59 -51 77 -8 35Q0 25 12 39C62 83 81 48 37 5Q27 -2 45 -15C82 -64 49 -74 8 -34Q0 -26 -7 -32Z';
     body(arms,-16,-26,106,cocoa);
     for(let j=0;j<4;j++)at(0,0,j*90,1,()=>{line('M-44 -40L-29 -31',pale,4);spot(-46,-49,6,2,-15);dot(-36,-41,2.8,deep,null)});
     disk(0,1,37,33,glaze(-3,-3,52,pale,mid,'#ffffff00'),null)
   });
   if(action)for(let j=0;j<4;j++){
     const a=(j*90+45+180*spin)*Math.PI/180;
     gleam(80+Math.cos(a)*68,79+dy+Math.sin(a)*68,.58*action,white);
   }
   finishFace(80,79+dy,.83,'pearl',14*Math.sin(2*Math.PI*travel)*action+swing*.3);
 }

// 树枝鹿 | Y | 两根长角分叉向上，细长的脖子托起 Y。 | 听见树叶了吗？
function cap_Y(){
   const ant=Math.sin(Math.PI*clamp(travel/.22));
   const shake=Math.sin(travel*Math.PI*4)*12*action;
   const headTilt=swing*.45-9*ant+shake;
   pivot(80,126,0,1+thump*.05,1-thump*.05);
   p.translate(0,thump*3);
   cord('M80 88V130',31);
   pivot(80,88,headTilt,1,1);
   mirror(n=>{
     const antler='M71 75Q36 63 26 22M36 44Q23 46 14 35M48 57L48 29';
     line(antler,cocoa,15);line(antler,fade(24,69,'#ffe4a1','#e99443'),10);
     leaf(28,25,.59+.14*action,36+20*motion+18*action);
     at(50,75,24*motion-16*ant+24*action+swing*.35-lift*14+thump*12,.88,()=>shape('M2 3Q-24 10 -36 -10Q-11 -20 2 3Z',mid,cocoa,2.6));
   });
   body('M43 74C45 42 116 47 117 78Q119 113 80 113Q42 111 43 74Z',67,56,79,cocoa);
   disk(80,91,23,16,snow,null);
   dot(50,72,3,snow,null);dot(111,72,3,snow,null);
   finishFace(80,80,.81,'cat',0,[80,59,.73],[80,108,.65]);
   p.restore();
   p.restore();
   if(action)for(let i=0;i<4;i++){
     const f=clamp((travel-.2-i*.08)/.6);
     if(f>0&&f<1){
       const side=i%2?1:-1;
       const lx=80+side*(52-18*Math.sin(4*f+i))+i*4*side;
       const ly=24+88*f;
       leaf(lx,ly,.46*Math.sin(Math.PI*f),side*40+Math.sin(6*f+i)*35);
     }
   }
 }

// 闪电貂 | Z | 一截尾巴折了两次，在身后留下一道 Z 形闪电。 | 咻，我又回来了！
function cap_Z(){
   const ant=Math.sin(Math.PI*clamp(travel/.2));
   const z1=smooth(clamp((travel-.18)/.2));
   const z2=smooth(clamp((travel-.38)/.2));
   const z3=smooth(clamp((travel-.58)/.2));
   const dx=-8*ant+18*(z1-z3)-14*(z2-z3);
   const dy=4*ant+12*(z2-z3)+thump*4;
   if(action)line(`M${26+dx*.5} ${32+dy*.5}L${132+dx*.3} 32L44 102L144 120`,honey,3*action);
   pivot(78,80,swing*.4-6*ant+8*(z1-z2),1+thump*.05,1-thump*.05);
   p.translate(dx,dy);
   const z='M21 23L137 25L130 58L71 107L140 106L148 136H18L24 105L83 59L18 57L12 47Z';
   body(z,64,34,134,cocoa);icing('M24 29L99 30M50 103L98 68M29 125H112',3.5);
   at(118,118,lift*10,1+.16*action,()=>shape('M-20 -18L-1 -18L-9 -5L32 -16L8 23L9 8L-26 15Z',brass,cocoa));
   line('M76 80L60 91M82 87L66 98',bottom,3);
   kittenEar(41,43,-30-10*ant+swing*.4,.88);kittenEar(85,42,22+10*ant+swing*.4,.88);
   disk(64,52,36,27,enamel(57,33,66),cocoa,2.6);disk(65,59,24,15,snow,null);
   gleam(19,88-10*motion,.78+.25*action,honey,cocoa);gleam(136,76,.53+.3*action,white,cocoa);
   finishFace(65,52,.76,'cat',-3,[64,35,.63],[64,76,.59]);
   p.restore();
 }

// 泳圈獭 | ) 0 | 圆泳圈是0，翘起的水獭尾恰好弯成右括号。 | 扑通！抓紧泳圈一起漂呀！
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

// 星火一号 | ! 1 | 火箭立成 1，喷口下的火球给感叹号点了个点。 | 点火起飞啦！
function cap_Digit1(){
  const crouch=Math.sin(Math.PI*clamp(travel/.24));
  const launch=Math.sin(Math.PI*clamp((travel-.22)/.56));
  const dy=7*crouch-26*launch-5*lift+thump*2.5;
  const sx=1+.05*crouch-.03*launch,sy=1-.06*crouch+.05*launch;
  const vib=1.4*Math.sin(travel*44)*launch;
  if(action){
    for(const sign of [-1,1]){
      for(let i=0;i<2;i++){
        const f=clamp((travel-.24-i*.09)*1.55);
        if(f>0&&f<1){
          const px=80+sign*(18+36*f),py=132+14*f-12*Math.sin(Math.PI*f);
          dot(px,py,(6.5-i*1.5)*Math.sin(Math.PI*f),snow,cocoa,1.6);
        }
      }
    }
    for(let i=0;i<3;i++){
      const sf=clamp((travel-.22-i*.1)*1.7);
      if(sf>0&&sf<1)gleam(24+i*56,22+96*sf,.5*Math.sin(Math.PI*sf),honey,cocoa);
    }
  }
  at(80+vib,120+dy,swing*.4,1,()=>{
    p.scale(sx,sy);p.translate(-80,-120);
    const wy=92-19*motion+14*launch-8*crouch;
    line(`M56 84Q40 85 35 ${wy}M104 84Q120 85 125 ${wy}`,cocoa,10.5);
    line(`M56 84Q40 85 35 ${wy}M104 84Q120 85 125 ${wy}`,mid,5.5);
    shape('M54 94L34 114Q32 120 42 120H118Q128 120 126 114L106 94Z',fade(94,120,'#ffe382','#ff8a3d','#c8354d'),cocoa,3);
    box(65,113,30,8,3.5,'#4e3356',ink,2.4);
    const body='M80 12C94 20 105 36 105 52V112Q80 117 55 112V51L41 59Q31 62 32 51Q33 42 46 34L66 22Q73 15 80 12Z';
    shape(body,enamel(68,46,96),cocoa,3.2);
    layer(body,()=>{
      shape('M53 32Q80 41 108 31L98 10H64Z',fade(12,38,white,'#ffe0aa','#ff9a68'),null);
      disk(80,67,22,22,glaze(74,59,26,white,snow,'#ffe8cc'),'#d96c52',2);
      box(53,95,54,9,4,'#ffe78a90',null);
      icing('M88 22Q97 34 97 52M40 46L54 37',3.1);spot(67,55,4.2,2,-35,white);
    });
    at(80,136+2*motion+8*launch,12*motion+24*Math.sin(travel*28)*launch,1+.12*motion+.42*launch+.15*lift-.2*crouch,()=>{
      shape('M0 -13L3.5 -6.5L10.5 -8.5L7.5 -2L14 2L6.5 5.5L9 12L1.5 8.5L-4 13L-5.5 6L-13 3.5L-7.5 -2L-10 -9L-3 -6.5Z',fade(-12,13,'#fff99c','#ff9a36','#e63b4b'),cocoa,2.3);
      dot(0,0,7.2,glaze(-2,-2,8,white,'#fff8a6','#ffad38'),null);
    });
    portrait(80,66,.74,0,'peak');dress([80,43,.64,0],[80,89,.62,0]);
  });
  gleam(29,28-6*motion,.58+.28*motion,honey,cocoa);gleam(131,44-8*motion,.48+.26*motion,white,cocoa);
}

// 旋纹蜗牛 | @ 2 | 蜗牛的背壳盘成 @，小脚滑出 2 的弧线。 | 慢慢滑过来啦！
function cap_Digit2(){
  const pull=Math.sin(Math.PI*clamp(travel/.22));
  const glide=Math.sin(Math.PI*clamp((travel-.20)/.58));
  const dx=5*pull-11*glide,dy=-2*glide+thump*2;
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.22-i*.07)*1.65);
      if(f>0&&f<1)bubble(122+i*8+10*f,138-14*Math.sin(Math.PI*f),(3.4-i*.3)*Math.sin(Math.PI*f));
    }
    line(`M${104+dx} 139Q${126+dx*.5} ${135-4*glide} 148 139`,'#b9fff0',2.6*action);
  }
  at(80+dx,110+dy,0,1,()=>{
    p.translate(-80,-110);
    const foot='M60 84Q92 76 112 90Q88 114 62 124H136C147 124 148 144 134 145H28C15 145 15 127 29 119Q56 105 60 84Z';
    shape(foot,enamel(64,108,88),mint,3.2);
    layer(foot,()=>{
      shape('M20 135Q80 128 144 135L142 148H20Z','#fff4c6aa',null);
      icing('M32 127Q54 114 72 100M76 130H131',2.9);
    });
    at(97,55,-6*motion+10*pull-32*glide+swing*.4,1+.05*glide,()=>{
      dot(0,0,34,glaze(-10,-12,42,'#fff3c4','#ffb35e','#e56642','#8f2e40'),cocoa,3.1);
      line('M23 15C11 30 -18 28 -24 5C-29 -16 -6 -29 13 -20C28 -13 27 10 12 15C-4 19 -15 7 -10 -7C-5 -17 11 -14 11 -2C11 5 2 8 -2 3',cocoa,3.1);
      icing('M-19 -6C-16 -20 2 -24 14 -16M17 11Q8 21 -6 20',2.7);dot(1,-2,4.2,'#ffe99e',null);
    });
    const eyeBob=5*Math.sin(travel*18)*action-4*lift;
    for(const [bx,ex,ey] of [[44,30-4*motion+4*pull-3*glide,22-4*motion+5*pull+eyeBob],[62,68+4*motion+4*pull+2*glide,20-4*motion+5*pull-eyeBob]]){
      line(`M${bx} 46Q${(bx+ex)/2} 31 ${ex} ${ey}`,mint,4.1);dot(ex,ey,5.5,pale,mint,2.3);spot(ex-1.4,ey-1.6,2,1.2,0,white);
    }
    const head='M30 66C30 44 46 37 60 40C77 44 84 58 80 74C76 90 54 94 39 86Q29 80 30 66Z';
    shape(head,enamel(48,54,48),mint,3.1);
    layer(head,()=>{
      disk(56,68,21,17,glaze(52,62,23,white,snow,'#d9fff000'),null);
      icing('M38 55Q45 45 58 45',3);spot(65,48,3.6,1.8,18);
    });
    portrait(56,65,.75,-5-4*glide,'lucky');dress([55,42,.63,-5-4*glide],[58,87,.62,-4-4*glide]);
  });
  gleam(136,112-8*motion-10*glide,.52+.24*motion+.25*action,honey,mint);
}

// 织云朵朵 | # 3 | 两朵云卷成 3，彩绳交织出井号。 | 云朵编好啦！
function cap_Digit3(){
  const gather=Math.sin(Math.PI*clamp(travel/.22));
  const puff=Math.sin(Math.PI*clamp((travel-.20)/.55));
  const k=1-.04*gather+.06*puff;
  const sw=6*motion-6*gather+16*puff*Math.cos(travel*11)+swing*.55;
  if(action){
    for(const [sx,sy,i] of [[32,22,0],[140,26,1],[142,118,2],[52,150,3]]){
      const f=Math.sin(Math.PI*clamp((travel-.24-i*.06)/.52));
      if(f>0)star(sx,sy,.48*f,honey,navy);
    }
  }
  at(80,82-7*puff-3*lift+thump*2.5,0,k,()=>{
    p.translate(-80,-82);
    line(`M35 46Q24 62 ${28-sw} 74M32 128Q24 139 ${30+sw} 145`,'#d96254',2.6);
    star(28-sw,76,.62+.15*puff,honey,cocoa);star(30+sw,145,.58+.15*puff,honey,cocoa);
    const body='M34 44C24 30 42 14 64 20C82 10 112 14 120 30C138 34 140 62 124 74Q112 80 104 83C128 87 142 108 134 128C126 146 100 150 82 144C62 152 34 144 28 128C20 114 32 100 46 106Q62 114 70 104Q76 92 56 86Q44 82 54 74Q64 68 58 58Q50 48 34 44Z';
    shape(body,enamel(76,42,116),navy,3.2);
    layer(body,()=>{
      disk(90,60,30,24,glaze(84,52,32,white,snow,'#d8f0ff00'),null);
      shape('M22 114Q80 132 140 106L138 152H22Z','#5d7ad844',null);
      const wv=4*Math.sin(travel*16)*action;
      line(`M${82+wv} 86L${72-wv} 146M${108+wv} 87L${98-wv} 146M56 ${105+wv*.6}H136M50 ${126-wv*.6}H132`,'#d4536a',5.6);
      line(`M${82+wv} 86L${72-wv} 146M${108+wv} 87L${98-wv} 146M56 ${105+wv*.6}H136M50 ${126-wv*.6}H132`,'#ffe38a',2.6);
      for(const [x,y] of [[79,105+wv*.6],[105,105+wv*.6],[75,126-wv*.6],[101,126-wv*.6]])dot(x,y,3.6,'#ff8c6b',navy,1.6);
      icing('M46 28Q56 20 69 24M84 22Q99 18 110 29M118 98Q128 106 125 119',3.1);
    });
    portrait(90,60,.75,2,'cloud');dress([90,38,.64,2],[90,83,.63,2]);
  });
  gleam(138,44-8*motion-6*puff,.55+.26*motion+.2*action,white,navy);
}

// 存钱小猪 | $ 4 | 猪猪船和白帆拼出 4，金带绕着桅杆画出美元符号。 | 满载金币出航！
function cap_Digit4(){
  const dip=Math.sin(Math.PI*clamp(travel/.22));
  const surge=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const dy=4*dip-7*surge-4*lift+thump*2.5;
  const rock=-7*dip+8*surge+swing*.4;
  if(action){
    shape('M18 147Q50 137 82 146Q114 155 144 144Q116 158 82 151Q48 144 18 147Z',fade(138,156,'#d2ffff','#44c9eb'),navy,1.8*action);
    for(const [gx,gy,i] of [[30,36,0],[126,28,1],[62,18,2]]){
      const gf=Math.sin(Math.PI*clamp((travel-.26-i*.08)/.5));
      if(gf>0)gleam(gx,gy-8*gf,.55*gf,honey,cocoa);
    }
  }
  at(82,102+dy,rock,1,()=>{
    p.translate(-82,-102);
    line('M102 15V146',cocoa,7);line('M102 15V146',brass,3.2);
    const billow=7*motion+14*surge+5*lift-4*dip;
    const sail=`M102 16Q${56-billow} ${46-4*motion-4*surge} 20 96Q62 90 102 92Z`;
    shape(sail,glaze(68,48,74,white,snow,'#ffe8c7','#f7c59f'),cocoa,3);
    layer(sail,()=>{
      line('M102 16V94M95 22V92','#d9913b',2.2);
      icing('M89 27Q64 47 36 80',2.8);
    });
    line('M112 32C90 24 74 36 84 46C96 56 116 58 102 70C90 80 68 74 62 66',cocoa,7.2);
    line('M112 32C90 24 74 36 84 46C96 56 116 58 102 70C90 80 68 74 62 66',brass,3.6);
    dot(102,15,4.2,brass,cocoa,1.8);
    const coinArc=Math.sin(Math.PI*clamp((travel-.22)/.58));
    const cx=48-6*coinArc,cy=66-10*motion-46*coinArc;
    at(cx,cy,0,1,()=>{
      p.scale(1-.35*Math.abs(Math.sin(travel*14))*action,1);
      dot(0,0,7.2,brass,cocoa,2);spot(-2,-2,2.4,1.3,0,white);
    });
    shape('M54 68Q46 50 61 52L69 62ZM108 66Q118 49 102 51L94 61Z',fade(50,68,pale,mid),cocoa,2.6);
    const tw=8*Math.sin(travel*24)*action;
    line(`M134 90Q146 ${84-6*motion+tw} 142 ${74-6*motion+tw}Q136 ${72-6*motion+tw} 142 ${80-6*motion+tw}`,cocoa,3);
    const hull='M22 96Q36 74 58 64C76 55 104 57 118 72Q132 82 142 94C144 106 132 112 114 112V140Q114 148 102 148Q90 148 90 140V112H36C20 112 16 104 22 96Z';
    shape(hull,enamel(74,76,94),cocoa,3.2);
    layer(hull,()=>{
      box(39,77,18,5,2.5,cocoa,null);
      shape('M16 102Q80 112 146 101L140 152H18Z','#b8366c44',null);
      disk(82,85,28,22,glaze(76,78,28,white,snow,'#ffd8ea00'),null);
      icing('M62 68Q76 61 94 64M96 116V138',3);
    });
    portrait(82,84,.76,-2,'');disk(82,93,9.7,6.6,'#ff97a5',cocoa,2);for(let x of [78.5,85.5])disk(x,93,1.4,2.6,cocoa,null);dress([82,60,.64,-2],[82,106,.63,-2]);
  });
}

// 滑板壁虎 | % 5 | 小壁虎卷成 5，斜板与两只车轮拼出百分号。 | 一起去滑板场！
function cap_Digit5(){
  const prep=Math.sin(Math.PI*clamp(travel/.22));
  const air=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const land=Math.sin(Math.PI*clamp((travel-.76)/.24));
  const dy=5*prep-20*air+3*land-4*lift+thump*2.5;
  const spin=360*smooth(clamp((travel-.22)/.50));
  at(82,88+dy,-8*air+swing*.35,1,()=>{
    p.translate(-82,-88);
    const body='M120 18C132 18 132 36 118 36H58V60Q74 52 94 56C130 62 136 104 116 126C96 146 48 148 28 136C18 130 24 114 38 118Q52 122 60 116Q44 106 42 86Q36 82 36 68V28C36 20 42 18 52 18Z';
    shape(body,enamel(70,56,104),mint,3.2);
    layer(body,()=>{
      disk(84,84,30,26,glaze(78,76,32,'#ffffe4','#e8ffad','#a6ec5200'),null);
      for(const [x,y,r] of [[72,26,3.4],[92,26,3.8],[110,27,3],[46,48,3.2],[120,92,3.4]])dot(x,y,r,'#1e7c4d6e',null);
      icing('M46 25H114M44 38V68M104 66Q120 76 121 96',3);
    });
    portrait(84,82,.75,-3,'snake');dress([84,58,.64,-3],[84,105,.62,-3]);
  });
  at(82,122+dy*.85,6*motion+10*prep+spin+swing*.5,1,()=>{
    p.translate(-82,-122);
    line('M30 139L130 98',plum,11.5);
    line('M30 139L130 98',gradient(30,139,130,98,'#ff9a62','#ff4d86','#7241cc'),6.5);
    icing('M42 133L118 102',2);
    for(const [wx,wy] of [[57,111],[106,130]]){
      dot(wx,wy,11.2,fade(wy-11,wy+11,'#fff49e','#ff9a44'),plum,2.7);
      dot(wx,wy,5,snow,plum,2.2);spot(wx-3,wy-4,2.4,1.3,-30,white);
    }
  });
  dot(66,118-3*motion+dy-6*air,6.2,pale,mint,2.2);dot(102,104-3*motion+dy-6*air,6.2,pale,mint,2.2);
  if(action){
    for(let i=0;i<3;i++){
      const f=Math.sin(Math.PI*clamp((travel-.24-i*.09)/.5));
      if(f>0)star(36+i*42,142-22*f,.45*f,honey,plum);
    }
    if(land>0)gleam(82,144,.65*land,white,plum);
  }
  gleam(138,44-8*motion-10*air,.55+.26*motion+.2*action,honey,mint);
}

// 松果卷尾 | ^ 6 | 尖耳朵像脱字符，松鼠的蓬松尾巴卷成 6。 | 分你一颗松果！
function cap_Digit6(){
  const dip=Math.sin(Math.PI*clamp(travel/.20));
  const toss=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const catchPop=Math.sin(Math.PI*clamp((travel-.74)/.26));
  const dy=4*dip-4*toss+3*catchPop+thump*2.5;
  at(84,104+dy,0,1,()=>{
    p.translate(-84,-104);
    at(48,96,6*motion+12*dip-18*toss+swing*.5,1+.05*toss,()=>{
      p.translate(-48,-96);
      const tail='M56 124C14 114 10 56 42 28C66 8 106 10 116 26C122 36 106 46 92 40C72 32 52 46 48 72C46 90 56 104 66 110Z';
      shape(tail,enamel(46,42,96),cocoa,3.2);
      layer(tail,()=>{
        shape('M20 74Q32 24 88 18Q108 18 114 30Q94 26 74 30Q44 38 36 74Z','#fff1c899',null);
        line('M26 62L42 54L30 42M54 20L66 28L76 16','#9e432688',3.4);
        icing('M34 52Q46 28 78 21',3);
      });
    });
    at(108,64,-8*Math.sin(travel*22)*action,1,()=>{
      p.translate(-108,-64);
      shape('M92 66L109 39Q112 34 116 40L128 69Q110 60 92 66Z',enamel(106,46,34),cocoa,3);
      line('M101 61L111 45L120 62','#ff9095',3.2);line('M103 62L111 49L118 62',cocoa,1.8);
    });
    const body='M38 102C38 66 64 56 86 58C118 60 136 82 134 110C132 138 106 148 78 146C50 144 38 128 38 102Z';
    shape(body,enamel(70,74,82),cocoa,3.2);
    layer(body,()=>{
      disk(84,102,33,31,glaze(78,92,36,white,snow,'#ffe8ba'),null);
      icing('M52 78Q64 65 84 65',3.1);spot(102,71,4.2,2,22);
    });
    portrait(84,92,.77,4-4*toss,'cat');dress([84,68,.65,4-4*toss],[84,114,.64,4-4*toss]);
  });
  const ay=132-4*motion+4*dip-4*lift;
  const px=84+20*Math.sin(Math.PI*2*clamp((travel-.20)/.56));
  const py=ay-56*toss+dy*.5;
  const rot=360*smooth(clamp((travel-.20)/.56));
  at(px,py,rot,1+.12*toss,()=>{
    dot(0,0,8.8,fade(-9,9,'#ffe091','#cc6c2e'),cocoa,2.3);
    shape('M-10 -3Q0 -11 10 -3Q0 1 -10 -3Z','#7a392c',cocoa,2);
  });
  dot(70-5*toss,ay-3-10*toss+dy,6,pale,cocoa,2.2);dot(98+5*toss,ay-3-10*toss+dy,6,pale,cocoa,2.2);
  if(action){
    const peak=Math.sin(Math.PI*clamp((travel-.36)/.34));
    if(peak>0){gleam(62,62,.52*peak,honey,cocoa);gleam(112,66,.46*peak,white,cocoa)}
    if(catchPop>0)star(84,132,.55*catchPop,honey,cocoa);
  }
}

// 彩带舞者 | & 7 | 沿着 7 形平衡木滑下，彩带绕出一个 &。 | 稳稳落地！
function cap_Digit7(){
  const poise=Math.sin(Math.PI*clamp(travel/.20));
  const leap=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const dx=-7*leap,dy=4*poise-12*leap-3*lift+thump*2.5;
  const beam='M24 22Q24 14 34 14H128C138 14 142 25 135 34L72 142C66 150 48 146 52 134L104 38H34Q24 38 24 22Z';
  shape(beam,enamel(82,36,118),plum,3.2);
  layer(beam,()=>{
    shape('M22 30H138V42H22Z','#572d8c38',null);
    line('M32 22H124M122 36L66 134',shine,3);
    box(25,15,10,22,4,'#78e6d8',plum,2);
  });
  at(112+dx*.4,86+dy*.6,-6*motion+10*poise-24*leap+14*Math.sin(travel*16)*action+swing*.45,1+.12*leap,()=>{
    p.translate(-112,-86);
    const rib=`M136 118C123 102 98 84 102 64C105 50 124 48 128 60C132 74 96 86 96 108C96 128 124 132 135 112Q141 102 145 ${98-10*motion-6*lift}`;
    line(rib,plum,11);line(rib,fade(50,130,'#fff39e','#ff9652','#ff4d88'),6.2);
    icing('M106 60Q114 52 123 58M102 112Q112 124 128 116',2);
  });
  at(72+dx,84+dy,7*leap+swing*.3,1,()=>{
    p.translate(-72,-84);
    const armUp=14*leap;
    line(`M86 80Q98 ${76-armUp*.4} 106 ${66-armUp}M54 84Q44 ${92-armUp*.4} 40 ${100-armUp}`,plum,7.5);
    line(`M86 80Q98 ${76-armUp*.4} 106 ${66-armUp}M54 84Q44 ${92-armUp*.4} 40 ${100-armUp}`,pale,3.8);
    at(72,102,0,1,()=>{
      p.scale(1+.12*leap,1-.06*poise);p.translate(-72,-102);
      shape('M53 95Q72 86 91 96L96 109Q72 116 48 108Z',fade(90,114,'#7bf0df','#2fb5b8'),plum,2.5);
    });
    const head='M45 68C45 48 61 42 74 44C91 46 98 58 95 74C92 89 74 94 58 88Q45 83 45 68Z';
    shape(head,glaze(64,58,34,white,snow,pale,mid),plum,3);
    icing('M54 55Q62 47 74 48',2.8);
    portrait(70,68,.74,-6,'pearl');dress([69,45,.63,-6],[72,90,.62,-6]);
  });
  if(action){
    for(let i=0;i<4;i++){
      const f=Math.sin(Math.PI*clamp((travel-.24-i*.08)/.5));
      if(f>0)star(102+i*14,50+i*18,.44*f,honey,plum);
    }
  }
  gleam(144,80-11*motion-8*leap,.58+.28*motion+.22*action,honey,plum);
}

// 星芒小章鱼 | * 8 | 两团圆滚滚的身体叠成 8，触手向外展开成星号。 | 击个掌吧！
function cap_Digit8(){
  const tuck=Math.sin(Math.PI*clamp(travel/.22));
  const pop=Math.sin(Math.PI*clamp((travel-.20)/.56));
  const dy=5*tuck-14*pop-4*lift+thump*2.5;
  const sx=1+.05*tuck-.03*pop,sy=1-.06*tuck+.05*pop;
  const spin=360*smooth(clamp((travel-.22)/.52));
  at(80,90+dy,7*Math.sin(travel*14)*action+swing*.3,1,()=>{
    p.scale(sx,sy);p.translate(-80,-90);
    for(const a of [-35,0,35,145,180,215]){
      const wave=(a<90?-22:22)*pop+(a<90?14:-14)*tuck+10*Math.sin(travel*20+a)*action+(a<90?-1:1)*swing*.35;
      at(80,105,a+(a<90?-5:5)*motion+wave,.96+.1*pop,()=>{
        shape('M23 -11Q42 -6 56 -12Q72 -19 68 -5Q64 13 26 12Z',fade(-10,10,pale,mid,deep),navy,2.7);
        dot(50,0,3.7,'#ffe98a',navy,1.4);dot(59,-3,2.6,'#fff2c4',navy,1.3);
      });
    }
    const body='M80 18C108 18 122 36 118 62C116 74 106 79 102 83C118 89 128 104 124 124C120 142 102 149 80 149C58 149 40 142 36 124C32 104 42 89 58 83C54 79 44 74 42 62C38 36 52 18 80 18Z';
    shape(body,enamel(66,46,110),navy,3.2);
    layer(body,()=>{
      disk(80,62,31,25,glaze(74,54,32,white,'#eaffff','#9cecff00'),null);
      dot(80,117,22,glaze(74,110,26,'#fff8c4','#ffcb6b','#ff7d6b'),navy,2.2);
      at(80,117,spin,1+.25*pop,()=>star(0,0,1.15,'#fffdf0',navy));
      icing('M52 44Q58 28 76 26M46 110Q48 97 58 93',3.2);spot(94,31,4.5,2,18);
    });
    portrait(80,61,.77,0,'bee');dress([80,38,.64,0],[80,84,.63,0]);
  });
  if(action){
    for(const [sx2,sy2,i] of [[18,32,0],[142,36,1],[20,126,2],[140,128,3]]){
      const f=Math.sin(Math.PI*clamp((travel-.26-i*.05)/.5));
      if(f>0)star(sx2,sy2,.45*f,honey,navy);
    }
  }
  bubble(28,46-8*motion-10*pop,4.5+1.5*motion);bubble(134,54-10*motion-12*pop,3.8+1.5*motion);
  gleam(128,28-6*motion-8*pop,.55+.24*motion+.2*action,honey,navy);
}

// 弯月气球 | ( 9 | 左括号是气球的翅膀，长尾巴在风里飘成 9。 | 乘着微风飘高高！
function cap_Digit9(){
  const dip=Math.sin(Math.PI*clamp(travel/.22));
  const floatUp=Math.sin(Math.PI*clamp((travel-.20)/.58));
  const dx=5*Math.sin(travel*10)*action;
  const dy=5*dip-16*floatUp-5*lift+thump*2.5;
  const tilt=-6*floatUp+4*dip+swing*.45;
  if(action){
    for(let i=0;i<3;i++){
      const f=clamp((travel-.22-i*.1)*1.65);
      if(f>0&&f<1)gleam(24+i*56,140-72*f,.45*Math.sin(Math.PI*f),white,navy);
    }
  }
  at(84+dx,78+dy,tilt,1,()=>{
    p.translate(-84,-78);
    const flap=16*dip-14*floatUp-26*Math.sin(travel*22)*action+swing*.3;
    at(48,66,-11*motion+flap,1,()=>{
      p.translate(-48,-66);
      const wing='M50 14C14 26 8 76 34 106Q44 114 48 104C29 82 32 42 52 24Q58 16 50 14Z';
      shape(wing,glaze(24,52,64,white,'#d6f8ff','#7bd1ff','#5c84de'),navy,2.9);
      icing('M43 22C24 36 18 68 33 94',3);line('M22 64L32 61M25 78L35 74',navy,1.8);
    });
    const tw=12*Math.sin(travel*18)*action;
    line(`M46 132Q32 ${130-8*motion+tw} 26 ${140-10*motion-tw*.6}`,cocoa,5.2);
    line(`M46 132Q32 ${130-8*motion+tw} 26 ${140-10*motion-tw*.6}`,honey,2.4);
    const body='M84 18C114 18 132 40 130 72C128 106 112 138 78 146C58 150 40 140 44 128C48 118 64 124 76 122C96 119 104 102 104 90Q94 98 80 98C52 98 38 78 40 54C42 32 60 18 84 18Z';
    shape(body,enamel(68,42,108),cocoa,3.2);
    layer(body,()=>{
      shape('M44 92Q86 106 126 76L120 146H40Z','#c94a2433',null);
      disk(84,62,31,26,glaze(78,54,32,white,snow,'#ffe8a600'),null);
      icing('M52 46Q60 27 82 25M121 76Q116 114 86 135',3.4);spot(96,29,5,2.2,20,white);
    });
    box(38,61,11,10,4,brass,cocoa,2);
    portrait(84,62,.79,5,'fish');dress([84,38,.64,5],[84,85,.63,5]);
  });
  gleam(136,34-8*motion-10*floatUp,.6+.28*motion+.2*action,white,cocoa);gleam(142,84-6*motion-8*floatUp,.45+.24*motion,honey,cocoa);
}

// 冲浪鳐 | ~ ` | 波浪号是舒展的翅膀，反引号藏在上翘的尾尖。 | 浪来啦！
function cap_Grave(){
   const dip=Math.sin(Math.PI*clamp(travel/.24));
   const leap=Math.sin(Math.PI*smooth(clamp((travel-.18)/.56)));
   const bx=-6*leap,by=4*dip-22*leap-6*lift+4*thump;
   const bDeg=-8*dip+14*leap+swing*.45;
   at(78+bx,78+by,bDeg,1,()=>{
     p.translate(-78,-78);
     const tail='M69 103Q89 156 125 128Q146 107 133 81L126 67';
     line(tail,navy,11);line(tail,mid,6);
     at(127,67,-29+motion*14+25*dip-45*leap+swing*.7+thump*12,1,()=>box(-8,-24,16,30,8,enamel(-6,-21,32),navy));
     const wave='M6 78C30 18 57 31 82 50Q115 79 146 35Q160 73 109 93Q91 98 83 118Q64 122 49 96Q26 65 6 90Z';
     body(wave,47,48,110,navy);icing('M16 72Q36 30 63 46M103 80Q126 80 137 59',3.3);
     shape('M21 73Q39 63 51 82Q73 108 99 91L83 114Q65 118 51 95Q36 75 21 78Z',snow,null);
     bubble(27,31-motion*10,6);bubble(41,18-motion*5,3.5);spot(111,68,4,2);
     finishFace(69,73,.78,'lucky',12,[66,52,.69,10],[65,96,.65,12]);
   });
   if(action){
     for(let i=0;i<5;i++){
       const f=clamp((travel-.24-i*.07)*1.85);
       if(f>0&&f<1)bubble(22+i*18-10*f,46-42*f+8*Math.sin(4*f+i),(4.5+i%2*2)*Math.sin(Math.PI*f));
     }
     const g=Math.sin(Math.PI*clamp((travel-.36)/.42));
     if(g>0)gleam(130,34-12*leap,g*.9,snow,navy);
   }
 }

// 双层饼干 | _ - | 短横和下划线叠在一起，夹着一层软糖。 | 掰一半给你。
function cap_Minus(){
   const squish=Math.sin(Math.PI*clamp(travel/.22));
   const pop=Math.sin(Math.PI*smooth(clamp((travel-.18)/.54)));
   const settle=Math.sin(Math.PI*clamp((travel-.72)/.28))*.3;
   const ty=8*squish-28*pop+3*settle-5*lift+5*thump;
   at(79,112,2*motion+swing*.15,1,()=>{box(-71,-6,142,25,10,fade(-5,18,pale,mid,deep),cocoa);
     line('M-61 9H56','#af4a2e',2);icing('M-55 1L27 1',2)});
   pivot(79,98,swing*.2,1+.12*squish-.08*pop+.06*thump,1-.15*squish+.28*pop-.08*thump);
   shape('M20 87Q27 75 56 80Q68 87 80 75Q109 68 130 84Q151 104 132 111Q110 121 87 110Q74 104 59 111Q20 125 20 87Z',fade(75,119,'#fff6e6','#ff8a9c','#bc386a'),cocoa);
   p.restore();
   at(79,73-7*motion+ty,-5*motion-12*pop+swing*.35,1,()=>{
     box(-56,-27,112,49,19,enamel(-25,-21,97),cocoa,3);
     icing('M-48 -9Q-44 -22 -26 -20H12');
     for(const [x,y,r] of [[-41,-5,5],[-31,13,4],[39,3,5],[33,-16,3],[-19,-15,3]])dot(x,y,r,'#944425',null);
     finishFace(0,-1,.74,'bee',0,[0,-22,.67],[0,21,.62]);
   });
   paw(26,99-14*pop,11-26*pop,.87);paw(133,96-14*pop,-12+26*pop,.87);
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.26-i*.06)*2.1),dir=i%2?-1:1;
       if(f>0&&f<1)dot(79+dir*(46+28*f),84-32*f+36*f*f,(3.2-i%2*.6)*Math.sin(Math.PI*f),i%2?honey:mid,cocoa,1.4);
     }
     if(pop>.15)gleam(132,36,pop*.85,snow,cocoa);
   }
 }

// 急救包 | + = | 两道等号绑带中间，亮着加号形的小灯。 | 小伤口交给我。
function cap_Equal(){
   const pre=Math.sin(Math.PI*clamp(travel/.2));
   const flap=Math.sin(Math.PI*smooth(clamp((travel-.16)/.64)));
   const beatWing=Math.sin(travel*Math.PI*6)*34*action;
   const ky=4*pre-14*flap-4*lift+4*thump;
   at(80,82+ky,swing*.3,1,()=>{
     p.translate(-80,-82);
     line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',cocoa,15);line('M51 43V31Q51 19 64 19H96Q109 19 109 31V44',mid,9);
     box(36,53,87,73,23,glaze(66,69,75,snow,pale,mid),bottom);
     for(const y of [39,101]){
       box(13,y,134,26,9,fade(y,y+26,pale,mid,deep),cocoa);
       for(const x of [26,124])box(x,y-2,10,30,3,brass,cocoa,2);
       icing('M45 '+(y+6)+'h56')
     }
     at(80,125,8*motion,1+.35*flap,()=>{
       if(flap>.05)dot(0,0,26,'#fff8b888',null);
       dot(0,0,21,awake||flap>.1?'#fff3a2':snow,cocoa);
       shape('M-5 -14H5V-5H14V5H5V14H-5V5H-14V-5H-5Z','#fa5d60',bottom,1.6);
     });
     const wDeg=5*motion-18*pre+beatWing+20*lift-12*thump;
     wing(32,83,wDeg,.53);wing(129,83,-wDeg,.53,-1);
     finishFace(79,78,.78,'pearl',0,[79,49,.72],[80,98,.6]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.26-i*.1)*1.8);
       if(f>0&&f<1)star(28+i*52,106-66*f,.55*Math.sin(Math.PI*f),honey,cocoa);
     }
   }
 }

// 翻页书龙 | 【 { [ | 方括号撑起书脊，花括号卷成两片书页。 | 从这页读起吧。
function cap_BracketL(){
   const tuck=Math.sin(Math.PI*clamp(travel/.22));
   const open=smooth(clamp((travel-.18)/.35))*(1-smooth(clamp((travel-.65)/.35)));
   const dy=-8*open+6*thump,tilt=-5*tuck+swing*.3;
   at(70,80+dy,tilt,1,()=>{
     p.translate(-70,-80);
     const book='M115 24H31V136H116';
     line(book,plum,30);line(book,deep,24);line(book,pale,13);
     for(const i of [0,1]){
       const x=i?122:109;
       const pDeg=-motion*6+8*tuck-(i?38:22)*open-(i?12*lift:0);
       at(x+6*open*i,80,pDeg,1,()=>{
         shape('M0 -60Q-23 -59 -20 -31Q-16 -7 -37 0Q-17 6 -20 31Q-21 60 0 59L1 46Q-7 47 -6 28Q-4 10 -22 0Q-6 -8 -6 -28Q-7 -46 1 -46Z',fade(-60,60,'#fff6c5',white,'#fbad50'),plum,2)
       });
     }
     for(const y of [35,116])box(16,y,32,8,2,brass,cocoa,1.8);
     wing(44,103,16*motion+36*Math.sin(travel*Math.PI*5)*action+18*lift,.96);
     kittenEar(41,61,-11-10*open,.82);kittenEar(81,61,22+10*open,.89);
     body('M28 69Q31 41 66 46Q104 45 97 82Q94 107 60 103Q24 107 28 69Z',49,54,82);
     const pat=6*Math.sin(travel*Math.PI*4)*action;
     paw(61,117-Math.max(0,pat),0,.76);paw(91,115-Math.max(0,-pat),0,.8);
     finishFace(63,73,.74,'snake',0,[64,53,.65],[63,98,.63]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.3-i*.08)*1.9);
       if(f>0&&f<1)gleam(128+26*f,56+(i-1)*22-16*f,.68*Math.sin(Math.PI*f),honey,plum);
     }
   }
 }

// 花茶壶 | 】 } ] | 右方括号做壶把，右花括号勾出茶壶的肚子。 | 茶刚刚好。
function cap_BracketR(){
   const leanBack=Math.sin(Math.PI*clamp(travel/.22));
   const pour=Math.sin(Math.PI*smooth(clamp((travel-.18)/.6)));
   const spin=360*smooth(clamp((travel-.15)/.75));
   at(77,118,9*leanBack-22*pour+swing*.4,1,()=>{
     p.translate(-77,-118);
     const handle='M95 40H141V129H94';
     line(handle,cocoa,20);line(handle,mid,14);line(handle,shine,3);
     shape('M51 86Q29 88 24 60L6 56Q11 117 51 109Z',fade(54,109,snow,mid,deep),cocoa);
     body('M51 47Q29 51 35 76Q43 87 24 109Q23 142 77 142Q117 140 114 112Q103 95 126 89Q103 83 112 62Q116 43 93 42Z',58,69,93,cocoa);
     at(78,44-5*pour-4*thump,-6*pour,1,()=>{
       p.translate(-78,-44);
       shape('M45 50Q57 19 91 32Q109 37 111 53Z',fade(29,52,white,pale,mid),bottom);
       box(37,47,77,10,5,brass,cocoa,2);leaf(75,36,.68,64+20*motion+35*pour+15*lift);
     });
     icing('M43 67L42 77M38 106Q26 128 54 132');
     pinwheel(72,119,.7,18*motion+spin+45*lift);line('M52 119H43M93 119H101',pale,3);
     if(awake)bubble(13,38-15*motion,5);
     finishFace(72,78,.77,'pearl',2,[73,52,.7],[73,101,.6]);
   });
   if(action){
     for(let i=0;i<4;i++){
       const f=clamp((travel-.26-i*.08)*2);
       if(f>0&&f<1)dot(8-20*f,68+42*f*f-6*f,4.2*Math.sin(Math.PI*f),honey,cocoa,1.4);
     }
     for(let i=0;i<2;i++){
       const f=clamp((travel-.34-i*.12)*1.9);
       if(f>0&&f<1)bubble(66+i*12,24-22*f,4.5*Math.sin(Math.PI*f));
     }
   }
 }

// 竹节虫 | | \ | 反斜杠撑起斜身，竖线是它笔直的手杖。 | 慢慢走，别着急。
function cap_Backslash(){
   const prep=Math.sin(Math.PI*clamp(travel/.22));
   const step=Math.sin(Math.PI*smooth(clamp((travel-.18)/.62)));
   at(124,145,-5*prep+7*step+swing*.2,1,()=>{
     p.translate(-124,-145);
     line('M124 17V145',mint,10);line('M124 17V145','#73b950',6);
     for(const y of [45,92,125])line('M119 '+y+'h10',pale,4);
     leaf(124,43,.9,64-17*motion-28*step+thump*12);
   });
   at(76+5*prep,82-7*step+3*thump,-4*prep+6*step+swing*.35,1,()=>{
     p.translate(-76,-82);
     const bug='M30 29L104 130';
     cord(bug,32);
     for(let i=0;i<3;i++)at(61+19*i,73+25*i,-35,1,()=>{
       line('M-16 0Q0 5 16 0',bottom,3);line('M-14 -4H13',pale,2)
     });
     const bob=6*Math.sin(travel*Math.PI*4)*action;
     line(`M39 43Q25 32 ${32+bob*.4} 13M54 42Q43 24 ${58-bob*.4} 15`,mint,3.4);
     dot(32+bob*.4,13,5,brass,cocoa);dot(58-bob*.4,15,5,brass,cocoa);
     body('M16 63Q19 35 51 35Q91 36 88 71C86 100 9 95 16 63Z',33,49,78);
     line('M76 80Q102 85 121 69',mint,6);paw(121,68,3,.8);
     boot(102-10*step,143-18*step+10*lift,1,-22*step+14*lift);
     finishFace(51,62,.78,'lucky',9,[54,43,.68,9],[53,84,.63,9]);
   });
   if(action){
     const f=clamp((travel-.34)/.56);
     if(f>0&&f<1){
       const k=Math.sin(Math.PI*f);
       gleam(108,24-12*f,k*.8,'#eeff96',mint);
       gleam(126,142-8*f,k*.65,snow,mint);
     }
   }
 }

// 初雪团 | : ; | 冒号是上下两团雪，分号的小尾巴在雪地划出一道弧。 | 再滚一圈！
function cap_Semi(){
   const dip=Math.sin(Math.PI*clamp(travel/.2));
   const roll=Math.sin(Math.PI*smooth(clamp((travel-.16)/.66)));
   const rock=14*Math.sin(travel*Math.PI*3)*action;
   at(83,122,-9*motion-35*roll,1,()=>shape('M-13 -4Q2 17 -17 26Q14 31 21 -10Z',mid,navy,2.5));
   at(82,109,rock+swing*.2,1,()=>{
     p.translate(-82,-109);
     dot(82,109,28,enamel(77,96,63),navy);
     disk(80,107,18,16,snow,null);for(const y of [103,114])dot(81,y,3.2,navy,null);
     at(58,112,24*roll-12*thump,1,()=>line('M0 0L-32 -34M-23 -25L-35 -26','#763a32',4));
     at(104,110,-24*roll+12*thump,1,()=>line('M0 0L30 -31M21 -21L35 -22','#763a32',4));
   });
   at(78,47+6*dip-12*roll-5*lift+5*thump,12*Math.sin(travel*Math.PI*2)*action+swing*.45,1,()=>{
     p.translate(-78,-47);
     dot(78,47,35,glaze(71,31,60,white,pale,mid),navy,3.2);
     icing('M49 41Q55 21 71 20',3);
     finishFace(78,48,.76,'lucky',-3,[75,30,.55,-4],[78,76,.7]);
   });
   for(let i=0;i<3;i++){
     const [x,y,r]=[[20,43,4],[119,21,5.5],[132,51,3]][i];
     dot(x+12*Math.sin(travel*Math.PI*2+i)*action,y+11*motion-22*roll,r,snow,navy,1.5);
   }
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.24-i*.1)*1.9);
       if(f>0&&f<1)dot(50+i*28,22-24*f,3*Math.sin(Math.PI*f),snow,navy,1.4);
     }
   }
 }

// 引语精灵 | " ' | 一对引号化成耳朵，单引号是它飘起的小尾巴。 | 想说就说吧。
function cap_Quote(){
   const duck=Math.sin(Math.PI*clamp(travel/.22));
   const perk=Math.sin(Math.PI*smooth(clamp((travel-.18)/.6)));
   const flutter=28*Math.sin(travel*Math.PI*5)*action;
   const wag=-38*Math.sin(travel*Math.PI*3)*action;
   at(75,85+5*duck-12*perk,swing*.3,1,()=>{
     p.translate(-75,-85);
     for(const i of [0,1]){
       const x=i?106:48;
       at(x,43,-14+motion*14-26*duck+(i?32:22)*perk+14*lift-8*thump+swing*.4,1,()=>{
         body('M7 -30Q-8 -17 -3 -12Q18 -11 12 7C-5 28 -34 -12 7 -30Z',-5,-15,46);icing('M-10 -8Q-9 -14 -5 -17');
       });
     }
     at(112,108,-22*motion+wag+swing*.4,1,()=>{
       shape('M-13 -12Q32 -37 17 -12C52 -5 29 34 6 32Q24 15 1 16Z',fade(-21,31,pale,mid,deep),bottom);
     });
     body('M25 131Q38 116 32 92C17 27 116 24 118 84Q119 143 76 127Q60 149 25 131Z',70,65,95);
     spot(50,58,8,3,-35);
     wing(32,106,34+flutter+16*lift,.58);wing(112,102,-20-flutter-16*lift,.59,-1);
     finishFace(75,81,.9,'pearl',-8,[72,55,.71],[76,107,.73,-7]);
   });
   if(action){
     for(let i=0;i<3;i++){
       const f=clamp((travel-.28-i*.09)*1.9);
       if(f>0&&f<1)dot(56+i*18,24-26*f,(3.6-i*.4)*Math.sin(Math.PI*f),white,bottom,1.5);
     }
   }
 }

// 好奇小恐龙 | ? / | 问号勾出长脖子，斜杠撑起尾巴。 | 为什么呀？
function cap_Slash(){
   const coil=Math.sin(Math.PI*clamp(travel/.22));
   const crane=Math.sin(Math.PI*smooth(clamp((travel-.18)/.62)));
   const tailWag=-28*Math.sin(travel*Math.PI*3)*action;
   const tap=-8*Math.sin(travel*Math.PI*2)*action;
   at(85,111,7*motion+10*coil+tailWag+10*thump,1,()=>body('M-22 17L46 -60Q66 -58 13 20Z',20,-42,91));
   at(72-5*crane,103-4*crane,0,1,()=>{
     p.translate(-72,-103);
     cord('M43 47C59 5 130 38 84 75Q65 92 72 103',29,59,18,92,mint);
     for(let i=0;i<3;i++)at(73+i*11,32+i*2,15-8*crane,.63,()=>shape('M-11 0L0 -29L14 1Z',brass,mint));
   });
   disk(72,120,27,22,enamel(67,107,56),mint);disk(74,124,15,13,snow,null);
   boot(54,139+7*lift+Math.min(0,tap),-1);boot(90,139+7*lift);
   at(49+6*coil-10*crane,58+5*coil-11*crane+5*thump,-8*coil-18*crane+swing*.4,1,()=>{
     p.translate(-49,-58);
     body('M12 55Q19 30 50 34Q84 33 84 61Q86 88 49 83Q7 83 12 55Z',45,41,67,mint);
     finishFace(49,58,.78,'snake',5,[47,38,.64],[61,85,.64,6]);
   });
   if(action){
     const f=clamp((travel-.3)/.6);
     if(f>0&&f<1)star(24,22-14*f,.85*Math.sin(Math.PI*f),brass,mint);
   }
 }

// 快递蜗牛 | Tab | 箭头穿过条纹螺壳，触角碰到下一条竖线。 | 下一站到了！
function cap_Tab(){
   const back=smooth(travel/.24)*(1-smooth((travel-.24)/.12));
   const dash=smooth((travel-.26)/.24)*(1-smooth((travel-.58)/.36));
   const hit=smooth((travel-.42)/.12)*(1-smooth((travel-.62)/.24));
   const dx=-10*back+16*dash,tilt=-6*back+4*dash+swing*.2;
   const barX=139+4*hit*Math.sin(travel*55);
   line(`M${barX} 27V130`,navy,15);line(`M${barX} 27V130`,mid,9);
   at(76+dx,105+thump*2,tilt,1,()=>{
     p.translate(-76,-105);
     body('M13 45H73V25L117 71L73 115V93H14Q7 66 13 45Z',46,46,118);
     line('M18 55H76L77 49M24 66H43',snow,3.3);
     shape('M12 128Q37 116 59 117Q80 115 78 84Q103 81 122 93Q148 138 12 128Z',fade(89,132,pale,mid,deep),bottom,2.7);
     dot(48,94,35,enamel(39,77,79),cocoa,3);
     line('M44 94Q51 85 58 93Q65 111 45 112Q21 111 25 84Q39 56 68 82',bottom,4);
     icing('M24 78Q34 63 51 66');
     const tipX=motion*6-4*back+6*dash+swing*.25,tipY=44+4*back-2*dash;
     for(const x of [86,114]){
       line(`M${x} 73L${x+tipX} ${tipY}`,cocoa,4);
       dot(x+tipX,tipY,6.4+hit*1.4,brass,cocoa,2);
     }
     disk(102,83,30,28,enamel(89,65,68),bottom);finishFace(102,81,.68,'lucky',4,[104,62,.61],[100,105,.58]);
   });
   if(action&&hit>.05){gleam(139,50,hit*.85,brass,cocoa);gleam(139,71,hit*.7,snow,navy)}
 }

// 长明灯 | Caps | 大写箭头撑起灯罩，底下的小横线是发光的开关。 | 灯亮啦！
function cap_CapsLock(){
   const press=smooth(travel/.22)*(1-smooth((travel-.22)/.12));
   const glow=smooth((travel-.2)/.16)*(1-smooth((travel-.78)/.22));
   const dy=5*press-8*glow+thump*2;
   const sx=1+.05*press-.04*glow+.04*thump,sy=1-.06*press+.06*glow-.05*thump;
   if(glow>.01)dot(80,62+dy,56+12*glow,glaze(80,62+dy,68,'#fffbe0aa','#ffd76644','#ffd76600'),null);
   at(80,125,swing*.3,1,()=>{
     p.scale(sx,sy);p.translate(-80,-125+dy);
     const tower='M49 115L55 68L17 69L80 10L143 69H106L111 115Z';
     body(tower,63,32,105,cocoa);
     layer(tower,()=>{line('M30 63L80 16L130 63','#fb7629',10);icing('M53 49L82 22',3.4);line('M48 70H110',bottom,3)});
     for(const x of [12,148])at(x,47-9*motion-8*glow,0,.73+.3*glow,()=>gleam(0,0,1,brass,cocoa));
     disk(80,75,33,29,glaze(70,56,58,white,pale,mid),cocoa);
     paw(46,99,-26-22*glow+swing*.4,.8);paw(114,99,18+22*glow+swing*.4,.8);
     finishFace(80,75,.74,'peak',0,[80,52,.7],[80,100,.61]);
   });
   if(action&&glow>.1)for(const [x,y] of [[32,20],[128,20]])gleam(x,y-6*glow,.62*glow,snow,cocoa);
   box(29,125+3*press,102,20,7,fade(123,145,pale,mid,deep),cocoa);
   box(42,131+3*press,76,8,4,(awake||glow>.2)?snow:'#fc9734',cocoa,1.6);
 }

// 上升火箭 | ⇧ Shift | 向上箭头长出两侧机翼，点火时喷出火花。 | 三，二，一！
function cap_Shift(){
   const crouch=smooth(travel/.26)*(1-smooth((travel-.26)/.12));
   const rise=smooth((travel-.26)/.28)*(1-smooth((travel-.64)/.36));
   const rumble=crouch*Math.sin(travel*58)*1.8;
   const dy=7*crouch-28*rise+thump*3;
   const sx=1+.06*crouch-.04*rise+.04*thump,sy=1-.06*crouch+.07*rise-.05*thump;
   if(action&&rise>.05)for(let i=0;i<4;i++){
     const f=clamp((travel-.26-i*.05)*1.8);
     if(f>0&&f<1)dot(80+(i%2?-1:1)*(10+12*f),118+dy+28*f,Math.sin(Math.PI*f)*(7-i),i%2?snow:honey,cocoa,1.5);
   }
   at(80+rumble,115+dy,swing*.5+4*rise*Math.sin(travel*Math.PI*3),1,()=>{
     p.scale(sx,sy);p.translate(-80,-115);
     at(80,113,0,.86+.22*motion+.42*rise+.18*lift,()=>{
       shape('M-20 0Q-23 13 0 39Q25 15 20 1Z',fade(1,37,'#f55628','#ffb910'),cocoa);
       shape('M-13 0Q-7 16 0 27Q10 16 12 0Z','#fffa90',null)
     });
     const rocket='M80 10Q114 38 146 81H112V115H48V81H14Q39 43 80 10Z';
     body(rocket,56,45,104,cocoa);
     layer(rocket,()=>{shape('M42 110L62 35L99 36L121 114Z',snow,null);
       icing('M32 65Q54 35 74 21',3.5);line('M48 111H114',deep,6)});
     disk(80,68,34,31,glaze(69,52,61,white,'#a7edff','#549dfe'),navy,3);icing('M53 61Q57 48 76 44',2.6);
     for(const x of [34,127])gleam(x,111+motion*10+8*rise,.8+.25*rise,honey,cocoa);
     finishFace(80,69,.75,'peak',0,[80,44,.66],[80,98,.68]);
   });
 }

// 山顶风筝 | ⌃ Ctrl | 控制键的折角撑起风筝，彩带在风中摇摆。 | 风向正好。
function cap_Control(){
   const dip=smooth(travel/.22)*(1-smooth((travel-.22)/.12));
   const soar=smooth((travel-.2)/.26)*(1-smooth((travel-.66)/.34));
   const dx=10*soar*Math.sin(travel*Math.PI*2),dy=6*dip-20*soar+thump*3;
   const tilt=-6*dip+10*soar*Math.sin(travel*Math.PI*2)+swing*.5;
   const whip=14*soar*Math.sin(travel*Math.PI*4)-swing*.4;
   if(action&&soar>.05){
     icing(`M${14-14*soar} 42Q36 ${32-8*soar} 52 40`,2.4);
     icing(`M${138+10*soar} 52Q118 ${42-6*soar} 106 50`,2.2);
   }
   at(80+dx,63+dy,tilt,1,()=>{
     p.translate(-80,-63);
     line(`M67 93Q106 104 ${72+whip*.5} 120T${75+motion*18+whip} 147`,bottom,3.1);
     for(const [x,y] of [[80+whip*.3,114],[62+whip*.6,128],[79+motion*11+whip,143]])
       at(x,y,25*motion+whip*1.2,.56,()=>{shape('M0 0L-16 -10V11L16 -11V10Z',mid,cocoa);dot(0,0,4,deep,cocoa)});
     body('M10 84L80 15L150 84L127 107L80 62L33 107Z',44,46,113,cocoa);
     layer('M10 84L80 15L150 84L127 107L80 62L33 107Z',()=>{
       for(const x of [0,1])at(80,16,x?44:-44,1,()=>{line('M0 18V82','#f66d4c',17);line('M0 21V68',pale,3)})
     });
     shape('M45 65L79 41L114 65L80 99Z',fade(42,99,pale,mid,deep),bottom);
     paw(31,98,8-14*dip+12*soar+thump*10,.8);paw(129,98,-6+14*dip-12*soar-thump*10,.8);
     finishFace(80,63,.74,'peak',0,[80,40,.69],[80,87,.6]);
   });
 }

// 变轨队长 | ⌥ Opt | 长坡和短横铺出两条轨道，小车准备变道。 | 走另一条路吧。
function cap_Option(){
   const back=smooth(travel/.2)*(1-smooth((travel-.2)/.14));
   const go=smooth((travel-.22)/.32)*(1-smooth((travel-.64)/.36));
   const dx=-9*back+30*go,dy=-12*back+26*go+thump*2;
   const tilt=22-4*back-14*go+swing*.4;
   const track='M18 41H53L105 123H142M99 41H140';
   line(track,navy,24);line(track,enamel(43,33,143),18);line(track,shine,3);
   for(const x of [103,116,129])line('M'+x+' 34v14',navy,2);
   if(action&&go>.05)for(let i=1;i<=3;i++){
     dot(54+dx-i*12,68+dy-i*9,go*(4.2-i*.9),snow,navy,1.2);
   }
   at(76+11*motion+dx,79+15*motion+dy,tilt,1,()=>{
     for(const x of [-20,20]){dot(x,27,12,navy,ink,2.2);dot(x,27,6,brass,cocoa,1.8)}
     box(-40,-26,80,48,18,enamel(-8,-20,76),navy,3);
     box(-30,-20,60,30,13,snow,navy,1.8);icing('M-31 13H18',2)
   });
   at(127,84-11*motion,action*45,.67+.42*action,()=>gleam(0,0,1,brass,cocoa));
   finishFace(78+11*motion+dx,74+15*motion+dy,.71,'lucky',tilt-4,[85+11*motion+dx,53+15*motion+dy,.63,tilt-5],[69+11*motion+dx,95+15*motion+dy,.63,tilt-5]);
 }

// 幸运精灵 | ⌘ | 一根藤绕出 ⌘ 的四个环，每一环都长出一片幸运叶。 | 四份好运都给你！
function lucky(){
   const tuck=smooth(travel/.2)*(1-smooth((travel-.2)/.12));
   const bloom=smooth((travel-.2)/.26)*(1-smooth((travel-.72)/.28));
   const hopY=4*tuck-8*bloom+thump*3;
   const knot='M55 55H34C3 55 4 13 34 13Q55 13 55 34V126Q55 147 34 147C4 147 3 105 34 105H126C157 105 156 147 126 147Q105 147 105 126V34Q105 13 126 13C156 13 157 55 126 55Z';
   line(knot,mint,18);line(knot,gradient(35,7,131,150,pale,mid,deep,mid,deep),12.7);
   line(knot,'#fffeb051',3.1);
   icing('M17 29Q20 17 33 17M109 30Q111 17 126 17M17 128Q17 136 27 141M142 125Q143 116 133 112',3);
   for(const n of [0,1,2,3]){
     at(80,80,90*n,1,()=>{
       at(-29,-29,-5+13*motion-14*tuck+26*bloom+swing*.4,1-.14*tuck+.3*bloom,()=>{
         shape('M1 1Q-23 2 -20 -19Q2 -23 1 1Z',gradient(-20,-20,0,0,'#f6ff8e','#9fec59','#17b480'),mint,2);
         line('M-12 -11L0 0',mint,1.7);
       });
     });
   }
   if(action&&bloom>.05)for(const [x,y] of [[26,26],[134,26],[26,134],[134,134]])gleam(x,y,bloom*.75,brass,cocoa);
   at(80,80+hopY,swing*.25,1,()=>{
     p.translate(-80,-80);
     mirror(()=>{
       at(60,80,-14*bloom+swing*.3,1,()=>{p.translate(-60,-80);shape('M60 80Q31 89 30 64Q56 64 60 80Z',brass,'#865222',2)});
       disk(65,120,6.2,10,fade(111,129,pale,mid,deep),mint,2);
     });
     shape('M59 94L98 94L103 119Q80 128 57 119Z',fade(100,123,mid,deep,bottom),mint,2.3);
     line('M61 116Q80 123 99 116','#ffc55d',2.8);
     const face='M46 79Q46 51 80 47Q114 51 114 79Q115 105 80 105Q45 105 46 79Z';
     shape(face,glaze(72,76,40,white,'#fffbd6','#a2ffd9',mid),mint,3);
     shape('M47 75Q43 45 74 48Q61 32 71 20L82 41Q95 24 97 32Q100 41 91 48Q113 48 114 75Q99 67 96 59Q93 69 84 71Q75 68 71 60Q64 71 47 75Z',enamel(66,37,58),mint,2.5);
     icing('M53 62Q55 55 66 54',2.8);
     gleam(82,55,1.18+.22*bloom,brass,'#8e5023');
     portrait(80,81,.7,0,'lucky');dress([80,55,.73],[80,102,.64]);
   });
   if(awake){gleam(20,83-7*motion,.52+.42*motion,brass,cocoa);gleam(136,73+7*motion,.36+.31*motion,brass,cocoa)}
 }

// 小小行星 | Fn | 地球键的经纬线变成一圈环绕小行星的轨道。 | 换条轨道看看。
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

// 窗台风车 | Win | 四扇弧形窗叶围着窗台上的小精灵转动。 | 窗外起风啦。
function cap_Win(){
   const wind=smooth(travel/.18)*(1-smooth((travel-.18)/.1));
   const spin=smooth((travel-.16)/.68);
   const gust=action*smooth((travel-.18)/.2)*(1-smooth((travel-.75)/.25));
   const spinDeg=38*motion-22*wind+360*spin+swing*1.4;
   at(80,79,spinDeg,1-.05*wind,()=>{
     for(let n=0;n<4;n++)at(0,0,90*n,1,()=>{
       const sail='M-5 -6L-60 -9Q-70 -59 -12 -63Q5 -45 -5 -6Z';
       shape(sail,glaze(-33,-53,55,snow,n%2?pale:mid,n%2?mid:deep),navy,3);
       shape('M-6 -6L-60 -9Q-29 -16 -12 -63Z',n%2?mid:deep,navy,1.8);
       icing('M-55 -27Q-50 -47 -28 -54',2.4);spot(-41,-30,4,2,-44);
       if(action&&gust>.05)gleam(-56,-46,gust*.65,white,navy);
     })
   });
   if(action&&gust>.05){
     icing(`M${14-6*gust} 48Q28 16 62 12`,2.5);
     icing(`M${146+6*gust} 110Q132 142 98 146`,2.5);
   }
   const hubY=-4*gust+thump*3,headTilt=6*Math.sin(Math.PI*2*travel)*gust+swing*.2;
   dot(80,79+hubY,36,brass,navy,3);dot(80,79+hubY,30,enamel(71,66,61),navy,2.3);
   finishFace(80,78+hubY,.72,'lucky',headTilt,[79,56+hubY,.65,headTilt],[80,99+hubY,.59,headTilt]);
 }

// 云上飞艇 | Alt | 双层舷窗照出两条航线，摇动尾翼就能转向。 | 换个方向去旅行。
function cap_Alt(){
   const dip=smooth(travel/.2)*(1-smooth((travel-.2)/.12));
   const cruise=smooth((travel-.18)/.26)*(1-smooth((travel-.7)/.3));
   const dy=5*dip-14*cruise+thump*3,tilt=-5*dip+7*cruise*Math.sin(Math.PI*2*travel)+swing*.45;
   if(action&&cruise>.05)for(let i=0;i<3;i++){
     const f=clamp((travel-.2-i*.08)*1.7);
     if(f>0&&f<1)dot(132+22*f,86+dy-10*f+i*5,Math.sin(Math.PI*f)*(5.5-i),snow,navy,1.4);
   }
   at(72,78+dy,tilt,1,()=>{
     p.translate(-72,-78);
     at(109,76,14*motion+28*cruise*Math.sin(travel*Math.PI*5),1,()=>{
       body('M-4 6L23 -31H39L32 2L42 24H28Z',13,-21,72,cocoa);
       line('M29 -23L26 -4',snow,2.4)
     });
     line('M50 97L57 126M104 97L98 126',cocoa,4);
     box(45,119,67,17,7,brass,cocoa);for(const x of [62,94])dot(x,128,6,navy,cocoa,1.6);
     const balloon='M10 76Q10 33 63 29Q120 21 132 74Q104 117 57 108Q13 103 10 76Z';
     body(balloon,48,49,98,cocoa);
     layer(balloon,()=>{line('M14 81Q50 30 128 55',pale,6);line('M12 81Q69 121 133 67',deep,10);
       line('M51 29Q27 62 41 106M90 28Q107 56 100 106','#a733564e',2.4);icing('M26 52Q47 30 80 36',3.6)});
     wing(113,93,28-motion*17-30*cruise+lift*12,.78,-1);
     finishFace(68,68,.9,'cloud',-3,[65,42,.72,-7],[67,96,.7,-3]);
   });
 }

// 向前鲨 | Del | 朝右的大嘴咬住前进箭头，背鳍跟着摇摆。 | 前面我来清理！
function cap_Delete(){
   const coil=smooth(travel/.24)*(1-smooth((travel-.24)/.12));
   const lunge=smooth((travel-.22)/.22)*(1-smooth((travel-.62)/.38));
   const bite=smooth((travel-.36)/.1)*(1-smooth((travel-.52)/.24));
   const dx=-10*coil+16*lunge,tilt=-6*coil+4*lunge+swing*.4;
   at(88+dx,80+thump*3,tilt,1,()=>{
     p.translate(-88,-80);
     at(48,98,-13*motion-22*coil+30*lunge*Math.sin(travel*Math.PI*5)+swing*.6,1,()=>{
       body('M3 12Q-14 30 -38 22Q-24 5 -31 -22Q-5 -30 9 -11Z',-13,-9,46,navy);icing('M-20 -15L-10 -12')
     });
     const shark='M29 80L47 50L51 22Q82 19 97 44Q127 37 150 81L108 124Q40 128 29 80Z';
     body(shark,65,55,106,navy);
     layer(shark,()=>{
       shape('M21 87Q75 118 155 70L119 136H48Z',fade(86,130,snow,'#90ddff'),null);
       shape('M150 81L105 93L122 116Z',navy,null);
       for(let j=0;j<3;j++)at(117+j*11,91-j*3,-13,.85,()=>shape('M-7 0L0 10L7 0Z',snow,navy,1.7));
       icing('M53 38V28L66 30M99 49Q122 45 134 64',2.9)
     });
     wing(71,109,-12*motion-24*lunge+thump*10,.82);
     finishFace(88,71,.83,'peak',-3,[84,48,.7,-4],[85,99,.65,-5]);
   });
   if(action&&bite>.05){gleam(156+dx,88,bite*.85,snow,navy);star(162+dx,103,bite*.55,honey,cocoa)}
   at(85,136,15*bite,1+.25*bite,()=>line('M-7 -7L7 7M7 -7L-7 7',deep,4));
 }

// 泡沫海绵 | Clear | 海绵擦出白色交叉泡沫，再把小气泡吹走。 | 又亮晶晶啦！
function cap_Clear(){
   const squish=smooth(travel/.18)*(1-smooth((travel-.18)/.12));
   const scrub=smooth((travel-.16)/.22)*(1-smooth((travel-.72)/.28));
   const dx=12*scrub*Math.sin(travel*Math.PI*4);
   const tilt=-6*squish+8*scrub*Math.sin(travel*Math.PI*4)+swing*.4;
   const sx=1+.06*squish+.07*thump,sy=1-.07*squish-.08*thump;
   at(78+dx,125,tilt,1,()=>{
     p.scale(sx,sy);p.translate(-78,-125);
     const soap='M25 43Q36 16 60 32Q76 12 97 33Q123 26 128 53Q150 63 132 91Q147 114 119 123Q105 146 79 132Q56 150 41 127Q11 124 22 100Q5 84 19 71Q7 54 25 43Z';
     body(soap,58,47,122,cocoa);
     for(const [x,y,r] of [[28,58,4],[114,50,6],[116,69,2.5],[35,100,6],[104,128,3],[60,41,4],[125,101,4]]){
       dot(x,y,r+1.5,'#fff8cd',null);dot(x,y-1,r,'#c77e28',null)
     }
     line('M53 48Q64 20 101 38',shine,3);
     at(81,111,16*motion+45*scrub,.79+.2*scrub,()=>{
       line('M-19 -14L17 14M-18 14L18 -14',navy,11);line('M-19 -14L17 14M-18 14L18 -14',snow,7)
     });
     paw(40,122-8*scrub*Math.cos(travel*Math.PI*4),-5,.91);paw(116,116-12*motion-10*scrub*Math.sin(travel*Math.PI*4),5,.91);
     finishFace(75,70,.9,'cat',4,[75,46,.73,3],[76,95,.69,3]);
     if(action&&scrub>.05){gleam(42,36,scrub*.72,white,cocoa);gleam(118,46,scrub*.6,white,cocoa)}
   });
   for(const [x,y,k] of [[132,35,10],[109,19,5],[24,32,9],[11,52,5]])
     bubble(x+swing*.25+(x>80?10:-10)*scrub,y-motion*8-22*scrub,k*(1+.2*scrub));
 }

// 问号灯灵 | F1 | 发光的问号灯提着圆光球，随时点亮求助提示。 | 迷路了吗？我来为你点灯！
function cap_F1(){
  const dip=smooth(clamp(travel/.22)),pull=Math.sin(Math.PI*clamp((travel-.18)/.56));
  const flare=Math.sin(Math.PI*clamp((travel-.34)/.52)),settle=1-smooth(clamp((travel-.74)/.26));
  const sway=(-5*dip*settle+12*pull)+swing*.35;
  const cordDrop=10*pull-3*dip*settle+thump*3;
  const oy=137-6*motion+cordDrop-lift*3;
  gleam(24,34-9*motion-6*flare,.62+.25*motion+.42*flare,'#fff7a8',navy);
  gleam(138,42-11*motion-8*flare,.68+.26*motion+.45*flare,white,navy);
  if(awake||flare>.12)star(135,95-12*motion-18*flare,.72+.35*flare,brass,navy);
  at(123+8*flare,82-10*motion-22*flare,-18-26*motion-34*pull,1+.22*flare,()=>{
    shape('M-6 -4Q8 -12 14 0Q9 12 -6 6Z',fade(-10,10,'#fff9cc','#ffcb57'),navy,2.3);spot(3,-2,3,1.5,-20);
  });
  at(80,106,sway,1,()=>{
    p.translate(-80,-106);
    const hook='M25 56C23 26 56 15 84 17C119 19 132 45 126 71C122 89 106 96 93 102L91 114Q80 119 69 114L68 97C56 91 51 82 52 67C53 54 47 50 41 58Q35 67 27 63Q24 61 25 56Z';
    shape(hook,enamel(68,42,104),navy,3.2);
    layer(hook,()=>{
      shape('M46 92Q84 110 128 84L124 122H48Z','#7a2e1640',null);
      shape('M22 22Q84 12 130 34L126 14H22Z','#34306e52',null);
      disk(84,66,31,25,glaze(80,58,36+6*motion+14*flare,white,snow,'#fff6c7','#ffd66b'),navy,2.2);
      line('M60 48Q55 66 62 84M108 48Q113 66 106 84','#e89d387a',2.2);
      icing('M33 44Q44 25 76 23M114 40Q121 52 119 66',3.4);spot(34,54,4,2.2,-30);
    });
    line(`M32 62v${6+4*pull}`,navy,2);dot(32,71+2*motion+4*pull,4.2,brass,navy,1.8);
    box(65,106,30,10,4,brass,navy,2.3);dot(80,111,3+1.2*flare,'#fff9d6',navy,1.5);
    portrait(84,65,.76,3,'bee');dress([84,43,.64,3],[84,87,.64,3]);
  });
  if(action>.05){
    dot(80,oy,16+14*flare,'#fff7a838',null);
    for(const a of [-52,0,52])at(80,oy,a,1,()=>line(`M0 ${16+4*flare}V${21+6*flare}`,'#fff7a8',2.4));
  }
  at(80,114,-sway*.5+swing*.5,1,()=>{
    p.translate(-80,-114);
    if(cordDrop>1)line(`M80 116V${oy-12}`,navy,2.2);
    dot(80,oy,13.5+2.5*flare,glaze(76,oy-4,16+8*flare,white,'#fff9c4',mid,deep),navy,2.8);
    gleam(80,oy,.58+.22*motion+.36*flare,white);spot(75,oy-5,3.6,2,-35);
  });
}

// 名签小裁缝 | F2 | 拿笔尖当针，给新名字缝上小标签。 | 今天想换个名字吗？
function cap_F2(){
  const prep=smooth(clamp(travel/.2)),stitchPhase=clamp((travel-.18)/.56);
  const stitch=Math.sin(Math.PI*3*stitchPhase)*Math.sin(Math.PI*stitchPhase);
  const progress=smooth(clamp((travel-.2)/.54))*(1-smooth(clamp((travel-.82)/.18)));
  const payoff=Math.sin(Math.PI*clamp((travel-.58)/.36));
  const hopY=-7*prep*(1-smooth(clamp((travel-.26)/.2)))+(-6*Math.abs(stitch))+thump*3;
  const tilt=-5*prep*(1-smooth(clamp((travel-.25)/.2)))+8*stitch+swing*.25;
  at(25,90+thump*2,-18-140*progress+swing*.4,1,()=>{
    box(-10,-14,20,28,5,fade(-14,14,'#ffcf91','#d97d48'),cocoa,2.3);
    box(-12,-16,24,6,3,brass,cocoa,2);box(-12,10,24,6,3,brass,cocoa,2);
    line('M-8 -5H8M-8 0H8M-8 5H8','#ff6a78',2.2);
  });
  at(112+5*payoff,86-4*lift,-14*motion-18*payoff+swing*.4,1+.08*payoff,()=>{
    shape('M-4 2Q14 -14 36 -18L40 2Q18 6 -2 14Z',fade(-16,12,snow,'#ffe7ba'),cocoa,2.5);
    line('M6 -1Q19 -8 31 -10M8 5Q20 0 32 -3','#d47852',1.8);
    if(action>.05)line(`M4 2Q${4+26*progress} ${2-8*progress} ${4+28*progress} ${-8*progress}`,'#ff5d7d',2.4);
    dot(31,-8,2.6,mid,cocoa,1.5);
  });
  at(80,96+hopY,tilt,1,()=>{
    p.translate(-80,-96);
    const nib='M46 98L37 115Q52 132 80 147Q108 132 123 115L114 98Z';
    shape(nib,brass,cocoa,3);
    layer(nib,()=>{shape('M80 96H126V150H80Z','#d97d1d44',null);icing('M47 115Q59 129 76 141',2.6)});
    line('M80 119V146',ink,2.3);dot(80,117,4.2,ink,cocoa,1.8);dot(80,149,3+1.2*motion+1.5*Math.abs(stitch),deep,ink,1.7);
    const hull='M33 78C31 39 54 27 80 27C106 27 129 39 127 78Q134 100 116 106Q98 112 80 104Q62 112 44 106Q26 100 33 78Z';
    shape(hull,enamel(60,40,94),ink,3.1);
    layer(hull,()=>{shape('M26 86Q80 102 134 86L132 116H28Z','#23144a38',null);icing('M42 54Q50 37 74 35',3.4);spot(92,37,5,2.2,14)});
    shape('M46 94Q62 111 80 99Q98 111 114 94Q98 103 80 94Q62 103 46 94Z',brass,cocoa,2.1);
    disk(78,68,31,25,glaze(70,58,34,white,snow,'#f6edff',pale),ink,2.5);spot(59,54,4.5,2.2,-25,white);
    dot(42,88-4*Math.abs(stitch),6.5,fade(82,94,pale,mid),ink,2.2);dot(114,88-3*motion+4*stitch,6.5,fade(82,94,pale,mid),ink,2.2);
    portrait(78,68,.77,-3,'pearl');dress([78,46,.66,-3],[78,91,.64,-2]);
  });
  if(awake||payoff>.1)gleam(144,50-8*motion-10*payoff,.6+.3*motion+.42*payoff,honey,cocoa);
  if(payoff>.15)star(148,74-8*payoff,.58*payoff,white,cocoa);
}

// 望远蟹 | F3 | 小螃蟹举起望远镜，找找角落里藏着什么。 | 发现亮晶晶的小宝贝啦！
function cap_F3(){
  const prep=smooth(clamp(travel/.2)),scan=Math.sin(Math.PI*clamp((travel-.18)/.58));
  const sweep=Math.sin(Math.PI*2*clamp((travel-.2)/.54))*scan;
  const gleamPop=Math.sin(Math.PI*clamp((travel-.46)/.44));
  const crouch=4*prep*(1-smooth(clamp((travel-.26)/.2)))-7*scan+thump*3;
  const bodyTilt=-4*prep*(1-smooth(clamp((travel-.25)/.2)))+7*scan+swing*.25;
  for(const [x,y,d,s] of [[24,102,'M0 0Q-11 9 -10 21',-1],[34,113,'M0 0Q-12 13 -8 27',-1],[48,119,'M0 0Q-8 14 -3 25',-1],[84,119,'M0 0Q8 14 3 25',1],[98,113,'M0 0Q12 13 8 27',1],[108,102,'M0 0Q11 9 10 21',1]])
    at(x,y+crouch*.4,s*(6*lift-8*scan),1,()=>{line(d,cocoa,9.5);line(d,mid,4.2)});
  at(68,94+crouch,bodyTilt,1,()=>{
    p.translate(-68,-94);
    at(28,84,12*motion-26*scan+swing*.4,1,()=>{
      line('M8 4Q-2 0 -5 -9',cocoa,9);line('M8 4Q-2 0 -5 -9',mid,4);
      shape('M-4 -6C-15 -11 -14 -25 -5 -28Q-6 -19 -1 -17Q1 -26 8 -23C13 -16 6 -6 -4 -6Z',fade(-28,-6,pale,mid,deep),cocoa,2.5);icing('M-10 -18Q-9 -23 -5 -24',2);
    });
    const shell='M19 88Q14 74 26 67C35 50 51 47 68 47C86 47 102 51 110 67Q122 74 116 89C114 121 92 128 68 128C43 128 21 121 19 88Z';
    shape(shell,enamel(48,60,92),cocoa,3.2);
    layer(shell,()=>{
      shape('M16 104Q68 118 120 104L118 134H18Z','#7d173445',null);
      icing('M32 68Q42 54 62 53',3.4);spot(82,55,5,2.2,12);for(const x of [31,104])dot(x,80,3.2,'#fff3c990',null);
    });
    disk(66,89,33,24,glaze(58,80,36,white,snow,'#ffe8cc',pale),cocoa,2.3);
    at(96,76,-26+14*sweep-10*scan+swing*.3,1,()=>{
      const ext=6*motion+14*scan;
      box(-4,-6,26,12,4,brass,cocoa,2.4);box(16+ext,-8,26,16,5,fade(-8,8,'#fff3b0','#e89835','#9e4c28'),cocoa,2.5);
      box(39+ext,-11,10,22,4,brass,cocoa,2.5);disk(48+ext,0,4,10,fade(-10,10,'#e8ffff','#5ce6ff','#2c83cc'),navy,2.1);
      icing('M20 -4H'+(36+ext),2.3);shape('M-2 3Q8 -5 16 4Q12 15 0 13Q-6 10 -2 3Z',fade(-4,14,pale,mid,deep),cocoa,2.4);
      if(awake||gleamPop>.08)gleam(55+ext,-9,.65+.3*motion+.35*gleamPop,white,navy);
    });
    portrait(66,89,.76,-4,'bee');dress([65,67,.66,-4],[67,111,.64,-3]);
  });
  if(gleamPop>.1){
    star(158,42-10*gleamPop,.82*gleamPop,honey,cocoa);
    gleam(144,24-6*gleamPop,.55*gleamPop,white,navy);
  }
}

// 星光门 | F4 | 小门一折，门后露出一片星空。 | 谢幕啦，穿过这扇门吧！
function cap_F4(){
  const nudge=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const open=Math.sin(Math.PI*clamp((travel-.16)/.72));
  const starPop=Math.sin(Math.PI*clamp((travel-.32)/.52));
  const doorSwing=1-.28*open+.05*nudge;
  box(22,139,112,11,5,fade(139,150,'#ffe9b3','#c9884c','#7c4234'),cocoa,2.6);
  const arch='M34 140V60C34 22 60 15 80 15C100 15 126 22 126 60V140Z';
  shape(arch,fade(16,140,'#1e1645','#3c2473','#6a3b96'),ink,3.1);
  layer(arch,()=>{
    shape('M84 14Q104 38 128 32V14Z','#ff6c8a',plum,2.2);
    star(106,56,.68+.32*starPop,'#fff49c',cocoa);
    gleam(114,88-8*motion-10*starPop,.6+.25*motion+.38*starPop,white);
    dot(98,112,2.6+1.4*starPop,'#aef6ff',null);
    if(starPop>.1){
      star(86,74-8*starPop,.58*starPop,'#fff7b8',cocoa);
      gleam(95,42-6*starPop,.48*starPop,white);
    }
  });
  dot(80,14,5+.8*starPop,brass,cocoa,2);
  const wx=141+7*motion+10*open;
  const wing=`M122 44L${wx} ${52-5*motion-6*open}V${132-4*motion+3*open}L122 140Z`;
  shape(wing,fade(44,140,pale,mid,deep),navy,2.8);
  line(`M127 64L${wx-5} ${68-3*motion-4*open}V118L127 123Z`,shine,2);
  pivot(22,86,swing*.18+thump*1.5,doorSwing,1);
  const door='M26 142L20 56C20 31 44 25 64 26L92 34L94 136Z';
  shape(door,enamel(44,44,104),navy,3.2);
  layer(door,()=>{
    shape('M16 112Q56 124 98 110L98 148H16Z','#1b256642',null);
    icing('M28 58C29 40 44 34 62 34',3.3);line('M32 104L84 102V128L34 130Z','#ffffff66',2.1);
  });
  for(const y of [54,114])box(19,y,10,9,3,brass,cocoa,2);
  dot(85,94-2*motion+4*nudge,5.2,brass,cocoa,2.1);spot(83,92-2*motion+4*nudge,1.8,1.1);
  shape('M36 74C36 48 88 48 88 74C88 97 36 97 36 74Z',glaze(56,64,34,white,snow,'#e6f2ff',pale),navy,2.4);
  portrait(62,74,.74,3,'cloud');dress([63,52,.64,3],[62,96,.62,2]);
  p.restore();
  if(awake||starPop>.08)star(110,44-8*motion-12*starPop,.65+.25*motion+.35*starPop,honey,cocoa);
}

// 回澜龙 | F5 | 尾鳍绕成刷新箭头，转一圈就能掀起新水花。 | 清泉转一圈，焕然一新！
function cap_F5(){
  const coil=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const spin=360*smooth(clamp((travel-.16)/.66));
  const splash=Math.sin(Math.PI*clamp((travel-.46)/.46));
  const scaleK=1-.08*coil+.05*action;
  at(80,88,-16*coil+spin+swing*.3,scaleK,()=>{
    p.translate(-80,-88);
    const loop='M104 64C144 76 144 138 82 145C28 151 9 102 27 64L48 73C35 101 51 124 81 121C114 118 117 85 95 79Z';
    shape(loop,enamel(52,58,108),mint,3.2);
    layer(loop,()=>{
      shape('M41 78C34 114 66 134 102 122C68 142 26 119 36 74Z',fade(80,136,'#fff8c4','#95f5d6'),null);
      line('M46 118L54 110M66 129L70 119M91 129L87 119M114 117L105 111','#218f8a',2.2);
      icing('M127 98C125 120 105 136 80 138M25 94Q26 116 44 130',3);
    });
    at(80,82,10*motion+8*action,1,()=>{
      p.translate(-80,-82);
      shape('M24 72Q21 53 33 41L20 33Q41 24 60 32Q53 49 47 62L40 51Q38 61 44 74Z',gradient(20,28,60,68,'#e8ffff','#5cf2e6','#26b8c4'),mint,2.9);
      icing('M29 36Q42 31 53 34',2.6);
    });
    shape('M127 96Q148 102 138 118Q145 129 124 132Q131 116 127 96Z',fade(96,132,'#fff3a3','#62f0d9'),mint,2.4);
    line('M112 45Q126 36 131 24M122 37L135 35',cocoa,5.6);line('M112 45Q126 36 131 24M122 37L135 35',brass,2.6);
    const head='M66 64C67 39 116 37 126 60Q134 73 121 83C108 92 73 91 67 76Z';
    shape(head,enamel(82,46,60),mint,3.1);
    layer(head,()=>{
      shape('M64 62Q94 46 128 62L126 92H64Z',glaze(94,68,36,white,'#e8fff9','#b6f7ea'),null);
      icing('M76 49Q90 42 106 46',2.8);
    });
    line('M69 72Q56 76 53 68M124 72Q139 74 143 65',mint,2.3);
    portrait(95,66,.74,5,'snake');dress([96,44,.64,5],[95,88,.62,4]);
  });
  bubble(80,104-6*motion-10*splash,4.5+1.5*motion+2*splash);
  bubble(66,94-4*motion-8*splash,3+1.5*splash);
  if(awake||splash>.1)bubble(34,20-4*motion-10*splash,4+2.5*splash);
  if(splash>.12){
    bubble(136,30-14*splash,5.2*splash);
    bubble(18,54-10*splash,4.2*splash);
    gleam(118,22-8*splash,.58*splash,white,mint);
  }
}

// 弹跳靴 | F6 | 踩着两根弹簧，从一双靴子跳到另一双。 | 咚的一声，跳向下一处！
function cap_F6(){
  const prep=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const hopL=Math.sin(Math.PI*clamp((travel-.18)/.44));
  const hopR=Math.sin(Math.PI*clamp((travel-.34)/.44));
  const land=Math.sin(Math.PI*clamp((travel-.64)/.3));
  const idleLift=8*motion+lift*5-thump*4;
  const liftL=idleLift-6*prep+22*hopL,liftR=1.3*idleLift-6*prep+26*hopR;
  disk(80,148,clamp(54-8*motion-10*(hopL+hopR)*.5+5*thump+4*prep,20,66),5.5,'#2621392e',null);
  for(const [x,top,bot] of [[62,120-liftL,146],[112,110-liftR,142]]){
    const m1=top+(bot-top)*.33,m2=top+(bot-top)*.67,coil=`M${x-14} ${top}L${x+14} ${m1}L${x-14} ${m2}L${x+14} ${bot}`;
    line(coil,cocoa,7.6);line(coil,brass,3.6);box(x-16,bot-3,32,6,3,fade(bot-3,bot+3,'#85555a','#3e273d'),ink,2.2);
  }
  at(118,92-liftR,10*hopR+swing*.35,1,()=>{
    p.translate(-118,-92);
    shape('M88 64Q90 54 114 55Q125 56 124 84Q148 86 149 102Q149 112 134 113H92Q84 112 86 98Z',fade(56,114,pale,mid,deep,bottom),cocoa,2.9);
    box(85,106,65,9,4,'#4a3048',ink,2.2);box(85,53,42,13,6,fade(53,66,snow,'#ffe0a8'),cocoa,2.3);
    shape('M124 72Q143 60 147 68Q142 78 124 81Z',brass,cocoa,2.1);icing('M95 72V96M134 94Q142 96 143 102',2.5);
  });
  at(68,86-liftL,-8*hopL+swing*.25,1,()=>{
    p.translate(-68,-86);
    const lboot='M44 46Q68 41 96 48L98 106Q98 119 86 120H30C12 120 13 96 34 94L42 89Z';
    shape(lboot,enamel(50,52,88),cocoa,3.2);
    layer(lboot,()=>{shape('M14 104Q56 114 102 102L102 126H14Z','#7a232b45',null);icing('M24 103Q28 97 38 97M88 58V94',3.1)});
    box(16,113,84,10,5,'#452c44',ink,2.4);shape('M40 42Q68 35 100 44Q103 55 96 57Q68 50 41 55Q36 52 40 42Z',fade(38,57,snow,'#ffdf9e'),cocoa,2.4);
    shape('M40 76C40 52 94 52 94 76C94 98 40 98 40 76Z',glaze(62,68,34,white,snow,'#fff0cc',pale),cocoa,2.3);
    line('M36 96H48M34 102H46','#fff0a6',2.8);shape('M42 74Q22 61 18 70Q24 80 41 83Z',brass,cocoa,2.1);
    portrait(68,76,.75,-6,'peak');dress([68,54,.65,-6],[68,98,.64,-5]);
  });
  if(awake||land>.1){
    star(24,132-8*motion-10*land,.68+.3*land,honey,cocoa);
    gleam(140,124-10*motion-8*land,.65+.3*land,white,cocoa);
  }
}

// 校对雀 | F7 | 羽毛当笔，飞过的那行字就校对好了。 | 这页字句全都妥帖啦！
function cap_F7(){
  const prep=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const swoop=Math.sin(Math.PI*clamp((travel-.18)/.5));
  const sweep=Math.sin(Math.PI*2*clamp((travel-.2)/.48))*swoop;
  const mark=smooth(clamp((travel-.28)/.3))*(1-smooth(clamp((travel-.8)/.2)));
  const approve=Math.sin(Math.PI*clamp((travel-.58)/.34));
  const birdY=-6*prep+7*swoop-8*approve-lift*3+thump*3;
  const birdTilt=-9*prep+8*sweep-4*approve+swing*.25;
  at(80,134,12*motion+18*sweep+swing*.5,1,()=>shape('M-5 0H5V19L0 14L-5 19Z',fade(0,19,'#ff7a8a','#b52b4a'),plum,2));
  shape('M12 118Q46 106 80 124Q114 106 148 118L142 138Q110 128 80 142Q50 128 18 138Z',fade(112,142,'#8f4a6b','#4f2447'),ink,2.9);
  shape('M17 110Q48 96 80 116Q112 96 143 110L138 130Q109 118 80 134Q51 118 22 130Z',fade(100,134,white,snow,'#f5dec0'),cocoa,2.6);
  line('M29 115Q49 109 67 118M27 122Q48 116 66 125M94 118Q112 109 131 115M95 125Q113 116 133 122','#c49a7c',1.9);
  line('M113 118L117 122L126 111','#e83b55',2.6+1.1*mark);
  if(mark>.15)line(`M36 117L${36+4*mark} ${117+4*mark}L${36+13*mark} ${117-7*mark}`,'#e83b55',2.5);
  at(76,78+birdY,birdTilt,1,()=>{
    p.translate(-76,-78);
    at(102,86,-15*motion-22*prep+34*sweep+swing*.4,1,()=>{
      shape('M-4 8C16 -14 34 -42 42 -68C48 -46 38 -14 16 4Q6 12 -4 8Z',fade(-68,10,white,snow,'#ffe8b8'),cocoa,2.6);
      shape('M34 -46L42 -68Q45 -57 41 -44Z',ink,null);
      line('M-6 12Q18 -18 40 -62','#d19552',2.1);line('M21 -26L30 -24M27 -39L35 -37',cocoa,1.8);
      icing('M12 -22Q24 -40 33 -56',2.2);
    });
    shape('M42 84L17 75Q13 85 26 93L19 99Q33 104 44 96Z',fade(75,103,mid,deep,bottom),mint,2.6);
    const bird='M38 74C38 38 61 32 77 32C94 32 113 40 113 76C113 107 95 117 76 117C55 117 38 106 38 74Z';
    shape(bird,enamel(58,46,84),mint,3.2);
    layer(bird,()=>{shape('M34 94Q76 112 118 94L116 122H34Z','#115c4c40',null);icing('M47 54Q55 39 74 39',3.4);spot(91,43,4.5,2,18)});
    disk(76,71,28,25,glaze(68,62,32,white,snow,'#f6ffd9',pale),mint,2.3);
    at(44,82,22*approve,1,()=>{
      p.translate(-44,-82);
      shape('M44 74Q27 78 30 96Q44 103 50 88Z',fade(74,102,pale,mid,deep),mint,2.4);
    });
    line('M66 115L63 121M70 115L70 121M86 115L86 121M90 115L93 121',cocoa,2.7);
    portrait(76,68,.77,-3,'fish');dress([75,46,.66,-3],[76,90,.64,-2]);
  });
  if(awake||approve>.1){
    gleam(128,96-10*motion-14*approve,.75+.25*motion+.35*approve,honey,cocoa);
    if(approve>.15)star(44,104-12*approve,.58*approve,honey,cocoa);
  }
}

// 双柱琴 | F8 | 两根琴柱并在一起，给旋律加个暂停。 | 嘘，歇半拍！
function cap_F8(){
  const prep=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const tap1=Math.sin(Math.PI*clamp((travel-.18)/.22));
  const tap2=Math.sin(Math.PI*clamp((travel-.4)/.22));
  const strike=tap1+tap2;
  const ring=Math.sin(Math.PI*clamp((travel-.24)/.46));
  const pause=Math.sin(Math.PI*clamp((travel-.6)/.32));
  const squash=1-.06*strike+.03*prep-thump*.04;
  for(const s of [-1,1])at(80+40*s,82,s*(12-22*motion+24*prep-34*strike)+swing*.4,1,()=>{
    line(`M0 0L${14*s} -30`,cocoa,5.4);line(`M0 0L${14*s} -30`,'#f0b56c',2.4);
    dot(14*s,-30,8+1.2*strike,glaze(12*s,-33,9,white,'#fff3a3',honey,'#e88024'),cocoa,2.4);spot(12*s,-33,2.5,1.4);
  });
  mirror(()=>at(51,139,10-16*motion-14*strike+swing*.4,1,()=>{
    shape('M-19 2C-22 -8 -8 -10 13 -8V9Q-8 12 -18 8Z',fade(-9,11,'#6b335c','#351a38'),ink,2.6);icing('M-13 0L-5 -2',2.2);
  }));
  pivot(80,136,swing*.2,2-squash,squash);
  const hull='M36 40C36 22 66 22 66 40V48Q80 45 94 48V40C94 22 124 22 124 40V128Q124 139 109 139Q94 139 94 128V101Q80 96 66 101V128Q66 139 51 139Q36 139 36 128Z';
  shape(hull,enamel(56,42,102),plum,3.2);
  layer(hull,()=>{
    shape('M32 94Q80 105 128 94V144H32Z','#59123a42',null);
    box(34,26,34,11,4,brass,plum,2.1);box(92,26,34,11,4,brass,plum,2.1);
    icing('M44 45V124M102 45V124',3);line('M58 108V128M116 108V128','#ffffff55',2.3);
  });
  mirror(()=>{
    box(32,103,36,9,4,brass,cocoa,2.2);box(35,116,32,8,4,fade(116,124,'#fff4b8','#ffaa44'),cocoa,2.1);
    dot(40,107.5,1.8,plum,null);dot(60,107.5,1.8,plum,null);
  });
  disk(80,72,30,22,glaze(72,64,34,white,snow,'#ffe8f0',pale),plum,2.4);
  const sway=3-6*motion+6*(tap1-tap2);
  portrait(80,72,.76,sway,'lucky');dress([80,50,.65,sway],[80,94,.64,sway]);
  p.restore();
  if(ring>.1)mirror(()=>gleam(51,18-10*ring,.62*ring,white,cocoa));
  if(awake||pause>.1){
    gleam(80,22-5*motion-8*pause,.75+.25*motion+.38*pause,honey,cocoa);
    dot(80,118-4*motion,3,'#fff3a3',cocoa,1.5);
  }
}

// 幕布精灵 | F9 | 拉开红丝绒幕布，小小的舞台就亮了。 | 就要开场啦！
function cap_F9(){
  const tug=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const reveal=Math.sin(Math.PI*clamp((travel-.16)/.72));
  const glow=Math.sin(Math.PI*clamp((travel-.34)/.52));
  const open=7*motion+19*reveal-2*tug;
  const stage='M34 40Q80 32 126 40Q140 88 124 134Q80 144 36 134Q20 88 34 40Z';
  shape(stage,glaze(80,72,58+20*glow,white,'#fffbe2','#ffe7a8','#f5b77b'),plum,2.7);
  layer(stage,()=>{
    shape(`M${64-14*glow} 36L${96+14*glow} 36L${122+10*glow} 136H${38-10*glow}Z`,'#fffde898',null);
    for(const [x,y,k] of [[56,49,.45],[105,52,.42],[80,124,.5]])gleam(x,y,k+.35*glow,white);
    if(glow>.15)star(80,46,.52*glow,'#fff7a8',plum);
  });
  mirror(()=>{
    disk(60,139,13,8,fade(131,147,mid,deep,bottom),plum,2.5);dot(54,137,3,brass,plum,1.5);
    const drape=`M16 32Q46 26 68 34C56 52 ${44-open} 72 ${38-open*.6} 90C${48-open*.5} 108 ${54-open*.5} 126 ${45-open*.4} 138Q30 145 16 134Q10 84 16 32Z`;
    shape(drape,enamel(28,58,92),plum,3.1);
    layer(drape,()=>{
      line(`M27 34Q24 84 26 136M42 36Q34 72 ${34-open*.4} 136`,'#61123555',5);
      icing(`M21 44Q19 70 21 98M${40-open*.4} 102Q${44-open*.4} 116 ${40-open*.3} 128`,2.7);
    });
    line(`M15 88Q${26-open*.3} 94 ${40-open*.6} 90`,plum,7.5);line(`M15 88Q${26-open*.3} 94 ${40-open*.6} 90`,brass,3.6);
    at(39-open*.6,92+4*tug,-16*motion-22*reveal+swing*.5,1,()=>{
      shape('M-4 0Q0 -4 4 0L7 15Q0 19 -7 15Z',brass,plum,2);dot(0,0,4.2,honey,plum,1.8);
    });
  });
  const pelmet='M14 34Q22 16 46 23Q64 13 80 25Q96 13 114 23Q138 16 146 34Q126 46 110 35Q95 47 80 37Q65 47 50 35Q34 46 14 34Z';
  shape(pelmet,fade(16,45,pale,mid,deep,bottom),plum,3);
  line('M21 35Q36 42 50 32Q65 43 80 34Q95 43 110 32Q124 42 139 35','#ffe688',3);
  shape('M80 22L87 30L80 38L73 30Z',brass,plum,2);gleam(80,29,.42+.3*glow,white);
  if(awake||glow>.1){
    gleam(24,20-4*motion-6*glow,.55+.3*glow,honey,plum);
    gleam(136,20-4*motion-6*glow,.55+.3*glow,honey,plum);
  }
  at(80,76-3*reveal+thump*2,swing*.2,1+.04*glow,()=>{
    p.translate(-80,-76);
    portrait(80,76,.78,0,'pearl');dress([80,54,.65,0],[80,98,.64,0]);
  });
}

// 静音号手 | F10 | 丝带在喇叭口交叉打结，铜号的声音也变轻了。 | 嘘，这一小节轻点吹。
function cap_F10(){
  const inhale=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.25)/.18)));
  const toot=Math.sin(Math.PI*clamp((travel-.2)/.54));
  const pulse=Math.sin(Math.PI*2*clamp((travel-.22)/.48))*toot;
  const note=Math.sin(Math.PI*clamp((travel-.3)/.56));
  const puff=1+.05*inhale-.03*pulse;
  disk(46,136,13,8,fade(129,144,'#7a3c35','#3d1e2b'),cocoa,2.6);
  disk(78,136,13,8,fade(129,144,'#7a3c35','#3d1e2b'),cocoa,2.6);
  shape('M26 56C12 56 12 100 28 106L38 94C24 90 24 68 38 68Z',brass,cocoa,2.7);
  for(const [i,[x,y,a]] of [[18,67,-18],[16,81,0],[19,95,18]].entries()){
    const press=3*Math.max(0,Math.sin(Math.PI*2*clamp((travel-.2-.06*i)/.36)))*toot;
    at(x+press,y,a,1,()=>{box(-4,-3,10,6,3,brass,cocoa,2);dot(-4,0,3.6,snow,cocoa,1.8)});
  }
  at(95,84-2*lift,-7*motion+6*inhale-14*toot+swing*.3,1+.04*motion+.06*pulse,()=>{
    shape('M-6 -14Q19 -18 41 -36Q53 -14 51 10Q49 32 35 42Q15 20 -6 14Z',fade(-34,40,pale,mid,deep,bottom),cocoa,3);
    disk(40,3,12,35,fade(-32,38,'#7b2724','#3a1324'),cocoa,2.6);
    icing('M5 -10Q21 -14 33 -26',3);
    shape('M29 -24Q43 -6 51 22L42 28Q33 4 20 -16Z',fade(-24,28,'#ff96ab','#ed3b63'),plum,2.3);
    shape('M48 -22Q39 2 26 26L18 19Q31 -4 40 -26Z',fade(-26,26,'#92f7ff','#20a8c9'),navy,2.3);
    dot(36,2,6.8,brass,cocoa,2);
    if(awake||note>.1)gleam(51,-22,.6+.25*motion+.3*note,honey,cocoa);
    if(note>.12){
      bubble(56+10*note,-6-8*note,4.2*note);
      bubble(64+12*note,10-4*note,3.2*note);
    }
  });
  pivot(62,82,swing*.2,puff,2-puff);
  const hull='M24 80C24 40 54 30 84 40C106 50 108 108 84 126C52 140 24 120 24 80Z';
  shape(hull,enamel(46,56,78),cocoa,3.2);
  layer(hull,()=>{
    line('M32 54Q62 36 92 54M30 106Q62 126 94 106',brass,5);
    icing('M34 54Q44 40 62 39',3.5);spot(76,44,4.5,2.2,16);
  });
  dot(62,78,31,glaze(56,70,38,white,snow,'#fff2cf'),cocoa,2.2);
  portrait(62,78,.78,-5,'fish');dress([60,56,.64,-5],[64,100,.63,-4]);
  p.restore();
  at(94-6*note,104-14*note,18-24*motion-24*note+swing*.4,1,()=>disk(0,0,9,6.5,fade(-6,7,snow,'#ffd294'),cocoa,2.3));
}

// 撑屏小丑 | F11 | 小丑一跃而起，伸手蹬腿，刚好撑住画面的四个角。 | 再伸一点就够到了！
function cap_F11(){
  const tuck=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const jump=Math.sin(Math.PI*clamp((travel-.16)/.58));
  const brace=Math.sin(Math.PI*clamp((travel-.42)/.44));
  const spread=6*motion-7*tuck+18*jump+lift*5;
  const kx=1+.07*tuck-.04*jump-thump*.04,ky=2-kx;
  at(80,80-6*jump+thump*3,swing*.35,1,()=>{
    p.scale(kx,ky);p.translate(-80,-80);
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      const x1=80+sx*20,y1=80+sy*18,x2=80+sx*(44+spread),y2=80+sy*(42+spread);
      line(`M${x1} ${y1}Q${80+sx*34} ${80+sy*26} ${x2} ${y2}`,navy,14.5);
      line(`M${x1} ${y1}Q${80+sx*34} ${80+sy*26} ${x2} ${y2}`,mid,8.5);
      at(x2,y2,0,1,()=>{
        p.scale(sx,sy);
        shape('M-8 13L13 13Q19 13 19 7L19 -13Q19 -19 11 -15L6 -7L6 3L-6 3Q-14 3 -8 13Z',fade(-16,15,'#fff49e','#ffc23b','#f07d2c'),cocoa,2.6);
        icing('M13 -10V6M-2 9H11',2.2);
        dot(-2,-1,6.5,fade(-6,6,'#ff9cb0','#e63e65'),navy,2.1);
      });
    }
    const hull='M44 82C42 46 60 36 80 36C100 36 118 46 116 82C115 114 98 126 80 126C62 126 45 114 44 82Z';
    shape(hull,enamel(62,52,72),navy,3.2);
    layer(hull,()=>{
      shape('M42 98L80 126L118 98V130H42Z',fade(98,128,'#ff7898','#d6315e'),null);
      shape('M80 100L91 112L80 124L69 112Z',brass,navy,1.8);
      icing('M52 54Q60 42 76 41',3.4);spot(94,45,4,2,18);
    });
    disk(80,78,31,27,glaze(74,70,36,white,snow,'#e6f8ff'),navy,2.1);
    portrait(80,78,.77,3*motion,'');dress([80,56,.65,3*motion],[80,100,.63,0]);
  });
  if(awake||brace>.08){
    for(const [x,y] of [[24,80],[136,80],[80,18],[80,142]])gleam(x,y,.55+.25*motion+.32*brace,honey,navy);
  }
  if(brace>.14)for(const [x,y] of [[18,22],[142,22],[18,138],[142,138]])star(x,y,.56*brace,white,navy);
}

// 水晶矿工 | F12 | 轻轻敲开一块石头，里面藏着一层层紫水晶。 | 猜猜里面藏着什么？
function cap_F12(){
  const wind=smooth(clamp(travel/.22))*(1-smooth(clamp((travel-.28)/.16)));
  const chop=Math.sin(Math.PI*clamp((travel-.2)/.3));
  const crack=Math.sin(Math.PI*clamp((travel-.34)/.54));
  const recoil=-4*chop+thump*3;
  at(98+11*crack,74-3*crack,10*motion+16*crack+swing*.3,1,()=>{
    p.translate(-98,-74);
    shape('M92 32L110 10L122 36Z',enamel(106,18,32),plum,2.6);
    shape('M114 44L138 28L134 62Z',enamel(126,34,36),plum,2.6);
    shape('M86 28Q126 30 138 66L130 96L102 88L94 54Z',fade(28,96,'#73608c','#3d2c57'),plum,3);
    shape('M94 36Q118 42 126 68L118 86L102 80L96 54Z',fade(36,86,pale,mid,deep),plum,2);
    icing('M108 18L114 31M131 36L127 49',2.2);
  });
  at(134-6*chop,122-4*wind,-18*motion-44*wind+36*chop+swing*.6,1,()=>{
    line('M0 -18L-6 18',cocoa,5.5);line('M0 -18L-6 18','#e8a566',2.3);
    shape('M-14 -16Q0 -23 14 -14L9 -8Q0 -13 -12 -10Z',brass,cocoa,2.2);
  });
  disk(56,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  disk(92,141,12,7.5,fade(134,148,'#68547d','#38294d'),plum,2.5);
  at(70,86+recoil,-3*chop+swing*.2,1,()=>{
    p.translate(-70,-86);
    shape('M26 54L13 38L38 40ZM22 78L9 69L27 64Z',enamel(18,52,32),plum,2.5);
    const rock='M20 96C14 62 34 32 68 26L104 38L118 74C128 112 108 144 68 144C34 144 24 122 20 96Z';
    shape(rock,fade(26,144,'#6d5b85','#3a2a52'),plum,3.2);
    layer(rock,()=>{
      const band='M29 94C25 66 42 42 70 37L98 48L109 76C116 106 100 132 68 132C40 132 32 114 29 94Z';
      shape(band,enamel(56,56,74),plum,2.2);
      shape('M38 92C35 70 48 52 72 48L93 56L101 78C106 100 94 120 70 120C48 120 40 106 38 92Z',fade(48,120,'#a6fff2','#69d2e7'),plum,2);
      disk(74,84,31,29,glaze(68,76,36,white,'#fff8ff','#f0d6ff'),plum,2);
      icing('M42 56Q54 44 70 43M28 84Q28 98 34 110',2.8);
    });
    portrait(76,82,.76,-3,'lucky');dress([75,60,.64,-3],[77,104,.63,-2]);
  });
  gleam(112+5*motion+10*crack,56-6*motion-10*crack,.65+.2*motion+.42*crack,white,plum);
  if(awake||crack>.1)gleam(128+6*crack,84-8*motion-6*crack,.48+.36*crack,honey,plum);
  if(crack>.15)star(138,38-10*crack,.55*crack,'#f0c4ff',plum);
}

// 快门小匠 | F13 | 老相机展开折叠风箱，闪光灯照亮圆圆的镜头。 | 看这里，咔嚓！
function cap_F13(){
  const tuck=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const extend=Math.sin(Math.PI*clamp((travel-.16)/.58));
  const flash=Math.sin(Math.PI*clamp((travel-.42)/.38));
  const idleRise=-6*motion-14*extend+5*tuck-lift*4+thump*3;
  line('M60 128L52 145M104 128L112 145',ink,7);line('M60 128L52 145M104 128L112 145',brass,3);
  dot(51,145,5,ink,ink,1.5);dot(113,145,5,ink,ink,1.5);
  at(130,98,swing*.4+10*flash,1,()=>{
    p.translate(-130,-98);
    line('M130 98Q149 102 145 120Q142 130 134 128',ink,3.4);
    dot(134,128,7.5,fade(121,135,'#ff8c9e','#d92e54'),ink,2.2);
  });
  at(0,idleRise,0,1,()=>{
    line('M52 46L34 40',ink,5);
    if(flash>.1)dot(28,36,18+14*flash,'#fff89e55',null);
    dot(28,36,15,brass,ink,2.6);dot(28,36,10+2*flash,glaze(26,34,11+6*flash,white,'#fff8c4','#ffd257'),cocoa,1.8);
    const bellows='M46 62L52 54L48 48L55 41L52 34H112L109 41L116 48L112 54L118 62Z';
    shape(bellows,fade(34,62,'#585578','#2b2742'),ink,2.6);
    line('M54 41H110M50 48H114M53 54H111','#9c98bf88',2);
    box(52,24,60,12,5,brass,ink,2.4);box(104,18+4*flash,12,7,3,mid,ink,2);
    if(awake||flash>.08)star(24,25-6*flash,.65+.35*motion+.55*flash,'#fff89e',cocoa);
  });
  const hull='M32 62Q82 54 132 62Q140 96 130 130Q82 138 34 130Q24 96 32 62Z';
  shape(hull,enamel(56,74,82),mint,3.2);
  layer(hull,()=>{
    box(26,72,18,46,6,'#11444c44',null);box(120,72,18,46,6,'#11444c44',null);
    icing('M40 66Q82 60 124 66',3);
  });
  dot(82,84,37,brass,ink,2.8);dot(82,84,32,'#2f3754',ink,2.2);
  at(82,84,14*motion+65*extend,1,()=>{
    for(let i=0;i<6;i++)at(0,0,i*60,1,()=>line('M16 -26L28 -14','#7286b8',2));
  });
  dot(82,84,28,glaze(74,74,34+10*flash,white,'#f4fffa','#c9f8ec'),mint,2.2);
  icing('M60 72Q66 60 80 59',3.2);
  if(flash>.12)gleam(68,72,.52*flash,white);
  portrait(82,84,.76+.04*flash,swing*.2,'peak');dress([82,62,.64,swing*.2],[82,106,.63,swing*.2]);
}

// 卷轴信使 | F14 | 转动木轴，卷起来的故事就能接着读了。 | 上回读到哪儿啦？
function cap_F14(){
  const coil=smooth(clamp(travel/.18))*(1-smooth(clamp((travel-.24)/.18)));
  const unfurl=Math.sin(Math.PI*clamp((travel-.16)/.66));
  const glow=Math.sin(Math.PI*clamp((travel-.4)/.46));
  const unroll=8*motion+18*unfurl-5*coil+lift*3-thump*3;
  at(122,92+unroll*.35,14*motion+22*unfurl+swing*.5,1,()=>{
    shape('M0 4L14 34L22 26L28 36L12 0Z',fade(0,36,'#ff879c','#cc254d'),plum,2.3);
    dot(2,2,10.5,fade(-8,12,'#ff8da1','#d92b54'),plum,2.4);
    star(2,2,.45+.2*glow,brass,plum);
  });
  const sheet=`M36 34C25 64 43 90 34 ${118+unroll}L122 ${118+unroll}C131 90 113 64 124 34Z`;
  shape(sheet,enamel(62,60,88),cocoa,3.1);
  layer(sheet,()=>{
    shape(`M38 36H122V${120+unroll}H38Z`,glaze(76,72,64,white,'#fffdf0','#ffefc4',pale),null);
    line(`M48 45Q78 40 108 45M48 ${109+unroll}Q78 ${114+unroll} 108 ${109+unroll}`,'#df9642',2.4);
    if(unfurl>.18)line(`M52 ${106+unroll*.5}H${52+48*unfurl}`,'#d4893b',2.2);
    icing('M39 50Q35 72 41 96',3.2);
  });
  for(const [idx,y] of [22,114+unroll].entries()){
    box(16,y+5,128,10,5,fade(y+5,y+15,'#b06249','#5e2a29'),cocoa,2.3);
    dot(16,y+10,6,brass,cocoa,2);dot(144,y+10,6,brass,cocoa,2);
    box(28,y,104,19,9,fade(y,y+19,pale,mid,deep,bottom),cocoa,2.7);
    icing(`M36 ${y+6}H116`,2.6);
    const spinDot=idx?3*Math.sin(6*unfurl):0;
    dot(36,y+10,5,cocoa,null);dot(36+spinDot,y+10,2.4,pale,null);
    dot(124,y+10,5,cocoa,null);dot(124-spinDot,y+10,2.4,pale,null);
  }
  if(awake||glow>.1){
    gleam(24,74-6*motion-6*glow,.55+.35*glow,honey,cocoa);
    gleam(138,60-5*motion-6*glow,.48+.32*glow,honey,cocoa);
  }
  portrait(78,76+unroll*.15,.79,-3+swing*.2,'bee');dress([77,54+unroll*.15,.65,-3+swing*.2],[79,98+unroll*.15,.64,-2+swing*.2]);
}

// 沙漏獭 | F15 | 小水獭抱着沙漏，等最后一粒沙落下就打个盹。 | 一起打个盹吧。
function cap_F15(){
  const hug=smooth(clamp(travel/.2))*(1-smooth(clamp((travel-.24)/.18)));
  const rock=Math.sin(Math.PI*2*clamp((travel-.18)/.5))*Math.sin(Math.PI*clamp((travel-.18)/.5));
  const pour=Math.sin(Math.PI*clamp((travel-.2)/.54));
  const nod=Math.sin(Math.PI*clamp((travel-.58)/.34));
  const bodyTilt=10*rock+swing*.2;
  at(112,126,-12*motion-18*hug+14*rock+swing*.5,1,()=>{
    shape('M-2 6C24 12 39 -8 33 -26C27 -40 11 -28 13 -12C13 -4 4 -2 -4 -6Z',fade(-28,12,pale,mid,deep,bottom),cocoa,2.8);
    icing('M25 -22Q28 -11 19 -2',2.4);
  });
  at(80,104,bodyTilt,1,()=>{
    p.translate(-80,-104);
    for(const x of [42,118]){
      line(`M${x} 72V136`,cocoa,6.5);line(`M${x} 72V136`,brass,3);
      dot(x,72,5,brass,cocoa,2);dot(x,136,5,brass,cocoa,2);
    }
    const glass='M48 74Q48 96 74 104Q48 112 48 136H112Q112 112 86 104Q112 96 112 74Z';
    shape(glass,glaze(66,112,56,white,'#e4ffff','#99e2f5','#67b4db'),navy,2.6);
    layer(glass,()=>{
      shape(`M54 ${88+3*pour}Q80 ${96+2*pour} 106 ${88+3*pour}L80 104Z`,fade(88,104,'#fff2a6','#f5b13b'),null);
      line('M80 102V124','#ffd95e',2.6+1.4*motion+2.2*pour);
      shape(`M46 138Q80 ${112-4*motion-6*pour} 114 138Z`,fade(114,138,'#fff4a3','#f2aa36','#cc7624'),'#b06424',1.6);
      icing('M55 114Q54 124 60 130M56 80Q56 88 64 94',2.4);
      dot(76,114-6*motion+8*pour,1.8,white,null);dot(85,118-8*motion+6*pour,1.5,'#fff6a6',null);
    });
    box(34,135,92,12,6,brass,cocoa,2.7);line('M42 139H118',snow,2);
    mirror(()=>{
      at(59,97,18-10*hug,1,()=>{
        disk(0,0,11,7.5,fade(-7,8,pale,mid,deep),cocoa,2.4);
        line('M-4 2L-4 5M1 2L1 5',cocoa,1.5);
      });
    });
  });
  const headY=66+4*nod-lift*2+thump*3,headTilt=3*motion-7*hug+8*rock+9*nod;
  at(80,headY,headTilt,1,()=>{
    for(const s of [-1,1]){
      dot(28*s,-22,11,fade(-32,-12,pale,mid,deep),cocoa,2.6);
      dot(28*s,-22,5.5,'#ffa8a8',null);
    }
    const head='M-40 2C-40 -30 40 -30 40 2C40 28 -40 28 -40 2Z';
    shape(head,enamel(-18,-18,66),cocoa,3.2);
    layer(head,()=>{
      disk(0,4,32,23,glaze(-2,-2,36,white,'#fff9e8','#ffe3ba'),null);
      icing('M-26 -14Q-14 -24 4 -22',3.2);spot(18,-18,4,2,15);
    });
    line('M-34 4L-46 2M-33 10L-45 13M34 4L46 2M33 10L45 13',cocoa,2);
  });
  if(nod>.12){
    bubble(118,34-12*nod,4.5*nod);
    gleam(128,22-10*nod,.45*nod,honey,cocoa);
  }
  portrait(80,headY,.78,headTilt,'cloud');dress([80,headY-22,.64,headTilt],[80,headY+22,.63,headTilt]);
}

// 冰原海豹 | ← | 左箭头是滑行的海豹，尾鳍一摆，身后就飘起冰花。 | 向左滑，跟上我！
function cap_Left(){
  const prep=smooth(travel/.22)*(1-smooth((travel-.16)/.2));
  const lunge=smooth((travel-.16)/.22)*(1-smooth((travel-.6)/.4));
  const dx=10*prep-22*lunge;
  const dy=3*lunge-3*Math.sin(Math.PI*clamp((travel-.18)/.5))+thump*4-lift*3;
  const tilt=7*prep-11*lunge+swing*.32;
  const tailAng=-14*motion+26*prep-32*lunge*Math.cos(travel*Math.PI*4)+thump*12+swing*.25;
  const flipAng=-10+18*motion-20*prep+34*lunge-thump*10+lift*10;
  line(`M${22+dx*.4} 142Q68 147 ${116+dx*.3} 141M${124+dx*.3} 140l12 -2`,'#9feaff99',3);
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.16-i*.07)*1.8);
      if(f>0&&f<1){
        const sx=104+i*10+36*f,sy=82+((i%2)?-1:1)*(10+i*6)*f-10*Math.sin(Math.PI*f);
        gleam(sx,sy,(.65-.07*i)*Math.sin(Math.PI*f),white,'#5ec8f2');
      }
    }
    const spray=smooth((travel-.2)/.2)*(1-smooth((travel-.55)/.35));
    if(spray>0)line(`M${14+dx} 126Q${34+dx} 139 ${60+dx} 136`,'#bff4ff',3.2*spray);
  }
  at(68+dx,80+dy,tilt,1,()=>{
    p.translate(-68,-80);
    at(131,80,tailAng,1,()=>{
      shape('M-4 -14Q12 -26 20 -18Q15 -5 8 0Q16 8 19 20Q10 27 -4 14Z',fade(-22,22,pale,mid,deep),navy,2.8);
      icing('M2 -14Q10 -19 14 -15',2.4);
    });
    const body='M11 80C24 58 46 33 65 24Q74 20 71 33L66 55Q102 52 134 59Q141 80 134 101Q100 108 66 105L71 127Q74 140 65 136C46 127 24 102 11 80Z';
    shape(body,enamel(48,54,104),navy,3.2);
    layer(body,()=>{
      shape('M26 79Q46 58 98 61Q116 66 114 96Q92 108 48 103Q28 96 26 79Z',glaze(66,76,48,white,snow,'#e4fbff'),null);
      shape('M12 84Q46 124 74 139L72 104Q104 109 138 97V142H10Z','#21518838',null);
      for(const [x,y,r] of [[104,64,3.4],[114,70,2.7],[122,65,2.2],[112,82,2.4]])dot(x,y,r,'#235a9658',null);
      icing('M24 68Q42 45 63 30M82 57Q104 56 124 61',3.2);spot(46,45,5,2.2,-38);
    });
    at(54,113,flipAng,1,()=>{
      shape('M-8 -8Q9 -6 14 7Q8 18 -6 14Q-14 5 -8 -8Z',fade(-8,16,pale,mid,deep),navy,2.5);
      line('M-1 8L2 13M5 6L8 11',navy,1.8);
    });
    line('M36 78L20 75M37 84L22 89M100 78L114 75M99 84L113 89',navy,2);
    gleam(20,52-10*motion,.72+.2*motion,white,navy);bubble(31,37-8*motion,3.8+1.2*motion);
    portrait(68,78,.79,-2,'lucky');dress([68,55,.64,-2],[68,100,.64,-2]);
  });
}

// 乘风纸鹤 | ↑ | 展翅成箭尖、长尾作箭杆，一按就乘风起飞的纸鹤。 | 收好折痕，我们往高处飞！
function cap_Up(){
  const crouch=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const soar=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const flap=Math.sin(travel*Math.PI*4)*action;
  const dy=10*crouch-30*soar+thump*4-lift*4;
  const tilt=3*Math.sin(travel*Math.PI*2)*action+swing*.35;
  const wingAng=13*motion-22*crouch+26*flap+lift*12-thump*12;
  const wingSx=1-.14*crouch+.08*soar;
  mirror(()=>line(`M42 ${126-14*motion}Q39 ${113-14*motion} 46 ${102-14*motion}`,'#8de6ff',3));
  if(action){
    mirror(()=>{
      const g=smooth((travel-.2)/.2)*(1-smooth((travel-.65)/.35));
      if(g>0)line(`M36 ${132-24*soar}Q28 ${105-12*soar} 40 ${78-12*soar}`,'#8de6ff',2.8*g);
    });
    for(let i=0;i<4;i++){
      const f=clamp((travel-.18-i*.1)*1.7);
      if(f>0&&f<1)gleam(54+i*18,142-60*f,.7*Math.sin(Math.PI*f),i%2?'#fff7a8':white,navy);
    }
  }
  gleam(32,108-18*motion,.52+.24*motion,'#fff7a8',navy);gleam(128,118-20*motion,.58+.25*motion,white,navy);
  at(80,75+dy,tilt,1,()=>{
    p.translate(-80,-75);
    const tail='M65 80H95L91 141L80 152L69 141Z';
    shape(tail,enamel(74,96,68),navy,3);
    layer(tail,()=>{
      shape('M80 80H96V154H80Z','#1b357536',null);shape('M64 80H80V154H64Z','#ffffff42',null);
      line('M71 134L80 125L89 134M73 142L80 135L87 142','#ffe68c',2.4);
      line('M80 84V149',navy,1.7);icing('M74 92L72 132',2.6);
    });
    mirror(()=>at(58,56,wingAng,1,()=>{
      p.scale(wingSx,1);
      p.translate(-58,-56);
      shape('M66 30L35 54L15 81Q13 85 19 86L66 86Z',enamel(42,54,64),navy,3);
      shape('M17 83L56 64L65 85Z',fade(64,86,pale,mid,deep),navy,1.8);
      line('M25 77L54 48','#ffffffb5',2.6);icing('M37 56L23 73',2.8);
    }));
    const core='M80 12L108 48L102 86L80 95L58 86L52 48Z';
    shape(core,enamel(68,36,78),navy,3.1);
    layer(core,()=>{
      shape('M80 10L92 28L80 34L68 28Z',fade(12,34,'#ffaf87','#f0526c'),navy,2);dot(80,24,2.8,'#fff7cc',null);
      shape('M80 34L107 52L101 86L80 94L59 86L53 52Z',glaze(74,56,42,white,snow,'#eef9ff'),navy,2);
      icing('M62 42L75 24M58 55L62 74',2.9);spot(94,45,4.2,2,32);
    });
    shape('M75 84L80 91L85 84Z',brass,'#8a4c20',1.6);
    portrait(80,62,.77,0,'pearl');dress([80,40,.64,0],[80,84,.64,0]);
  });
}

// 枫叶伞兵 | ↓ | 枫树种子撑开小伞，两只靴子合成向下的箭头。 | 快着陆啦！
function cap_Down(){
  const hopUp=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const glide=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const land=smooth((travel-.58)/.14)*(1-smooth((travel-.76)/.24));
  const dy=-14*hopUp+9*glide+5*land+thump*4-lift*4;
  const dx=6*Math.sin(travel*Math.PI*3)*action;
  const tilt=9*Math.sin(travel*Math.PI*3)*action+swing*.45;
  const rotorSx=Math.cos(travel*Math.PI*6*glide);
  const armAng=-12-26*motion-24*hopUp-20*glide+lift*14;
  const bootAng=5*motion+14*hopUp-12*land-thump*10;
  line(`M44 ${26+dy*.3}Q40 ${36+dy*.3} 44 ${46+dy*.3}M116 ${26+dy*.3}Q120 ${36+dy*.3} 116 ${46+dy*.3}`,'#ffbfd0',2.4);
  if(action){
    mirror(()=>{
      const puf=clamp((travel-.52)*2.1);
      if(puf>0&&puf<1){
        line(`M${60-36*puf} ${148-8*Math.sin(Math.PI*puf)}Q${44-34*puf} 155 ${30-32*puf} 147`,'#ffbfd0',2.5*Math.sin(Math.PI*puf));
        gleam(42-26*puf,138-12*puf,.55*Math.sin(Math.PI*puf),'#fff0a6','#99284b');
      }
    });
  }
  at(80+dx,82+dy,tilt,1,()=>{
    p.translate(-80,-82);
    at(80,62,8*motion-18*hopUp,1,()=>{
      p.scale(rotorSx,1);
      const wing='M-15 2C-22 -22 -18 -47 0 -50C19 -53 23 -26 15 2Z';
      shape(wing,enamel(-6,-30,56),'#6b1939',3);
      layer(wing,()=>{
        shape('M-20 -18Q0 -28 20 -18L18 4H-18Z','#ffe9b088',null);
        line('M0 -44V0M0 -34L-11 -22M0 -24L11 -13M0 -14L-10 -5','#99284b',1.9);
        icing('M-11 -36Q-6 -45 6 -44',2.8);
      });
    });
    mirror(()=>at(44,80,armAng,1,()=>shape('M0 0Q-14 -7 -16 5Q-10 14 2 7Z',fade(-6,12,pale,mid,deep),'#6b1939',2.4)));
    const pod='M47 76C47 52 113 52 113 76C113 103 100 112 80 112C60 112 47 103 47 76Z';
    shape(pod,enamel(68,66,58),'#6b1939',3.2);
    layer(pod,()=>{disk(80,82,27,23,glaze(78,76,29,white,snow,'#ffebd6'),null);icing('M55 68Q62 59 75 58',3)});
    mirror(()=>at(78,104,bootAng,1,()=>{
      shape('M-53 -10Q-58 -20 -42 -18L-4 -3L0 44Q-28 29 -53 -10Z',fade(-18,44,'#fff0a6','#ffad42','#db6532'),'#6b1939',3);
      shape('M-46 -13L-28 -6L-32 4Q-42 -2 -46 -13Z','#fff9dc',null);
      line('M-34 2L-23 7M-24 14L-13 18M-15 26L-6 29','#8b2b36',2.1);icing('M-46 -14L-12 -1',2.6);
    }));
    portrait(80,78,.77,0,'bee');dress([80,56,.64],[80,100,.63]);
  });
}

// 疾风走鹃 | → | 长长的尾羽连着尖嘴，奔跑时拉成一道向右的箭头。 | 全速向右！
function cap_Right(){
  const coil=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const dash=smooth((travel-.18)/.22)*(1-smooth((travel-.62)/.38));
  const dx=-12*coil+26*dash;
  const dy=3*coil-4*Math.abs(Math.sin(travel*Math.PI*6))*action+thump*4-lift*3;
  const tilt=-8*coil+10*dash+swing*.32;
  const stride=Math.sin(travel*Math.PI*8)*action*42;
  for(const [x,y,r] of [[18-4*motion,98,6+2*motion],[29-3*motion,106,4.5+1.5*motion]])dot(x,y,r,'#fff4d8cc','#c97a46',1.8);
  line(`M${10+dx*.3} 66H${24+dx*.3}M${8+dx*.3} 82H${21+dx*.3}M${12+dx*.3} 94H${26+dx*.3}`,'#ffcf78',2.6);
  if(action){
    for(let i=0;i<3;i++){
      const f=clamp((travel-.18-i*.09)*1.9);
      if(f>0&&f<1){
        dot(36-52*f-i*8,136-10*Math.sin(Math.PI*f),(6-i)*Math.sin(Math.PI*f),'#fff4d8cc','#c97a46',1.6);
        line(`M${26-44*f} ${64+i*14}H${44-44*f}`,'#ffd166',2.5*Math.sin(Math.PI*f));
      }
    }
    gleam(172,79,.75*dash,'#fff7a8',cocoa);
  }
  at(90+dx,80+dy,tilt,1,()=>{
    p.translate(-90,-80);
    for(const [x,a,c] of [[76,22-56*motion+stride+lift*18,honey],[84,-20+52*motion-stride-lift*18,'#ffd968']]){
      at(x,105,a,1,()=>{line('M0 0L-9 22L9 34',cocoa,6);line('M0 0L-9 22L9 34',c,2.8);line('M5 34L18 31M9 34L15 40',cocoa,3.1)});
    }
    const w=5*motion+6*coil-4*dash,body=`M150 79C135 58 113 33 95 23Q86 19 89 32L94 56Q54 53 16 ${61-w}L25 ${73-w*.5}L12 79L25 ${85+w*.5}L16 ${97+w}Q54 105 94 102L89 126Q86 139 95 135C113 125 135 100 150 79Z`;
    shape(body,enamel(102,52,102),cocoa,3.2);
    layer(body,()=>{
      shape('M10 56Q52 57 74 62L64 78L74 96Q52 101 10 102Z',fade(58,100,'#56ebd9','#159ea3'),null);
      line('M22 69H60M22 89H60','#fff3b8',2.8);
      shape('M123 64Q138 69 152 79Q138 89 123 94Q130 79 123 64Z',brass,cocoa,2.2);
      line('M127 79H148',cocoa,2);
      disk(91,80,31,22,glaze(88,76,34,white,snow,'#ffeec2'),null);
      line('M94 31L114 48M92 41L109 53','#18a9ab',3.2);
      icing('M100 32Q117 44 134 62M42 62H76',3.2);spot(114,49,4.5,2,36);
    });
    at(92,106,-22*dash-thump*10,1,()=>shape('M0 0Q20 -4 29 8Q16 22 -1 22Q5 11 0 0Z',fade(-2,24,'#ffe899','#ff943b'),cocoa,2.2));
    gleam(144,54-8*motion,.65+.2*motion,'#fff7a8',cocoa);
    portrait(90,79,.78,3,'peak');dress([90,56,.64,3],[90,101,.64,3]);
  });
}

// 暖屋龟 | Home | 小龟背着一间绿屋顶的家，烟囱里飘出一缕炊烟。 | 欢迎回家！
function cap_Home(){
  const tuck=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const pop=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const dy=5*tuck-4*pop+thump*4-lift*3;
  const roofDy=4*tuck-10*pop-thump*5;
  const tilt=4.5*Math.sin(travel*Math.PI*3)*action+swing*.28;
  const chuff=1-.12*tuck+.16*pop;
  at(80,90+dy,tilt,1,()=>{
    p.translate(-80,-90);
    dot(115+3*motion,15-3*motion,4.5+motion,snow,'#a6b5c9',1.8);if(awake)dot(126,12,3.2,white,'#a6b5c9',1.5);
    if(action){
      for(let i=0;i<4;i++){
        const f=clamp((travel-.18-i*.1)*1.7);
        if(f>0&&f<1){
          const sx=115+10*Math.sin(f*4+i)+i*3,sy=20+roofDy-48*f;
          dot(sx,sy,(4+i*.8)*Math.sin(Math.PI*f),snow,'#a6b5c9',1.6);
        }
      }
      gleam(80,46+roofDy,.75*pop,'#fff8c4',cocoa);
    }
    at(115,54+roofDy,0,1,()=>{
      p.scale(1,chuff);
      p.translate(-115,-54);
      box(106,26,18,28,4,fade(26,54,'#ff9a73','#d65245','#872a3b'),cocoa,2.7);box(103,22,24,8,3,'#ffb88c',cocoa,2.3);
    });
    shape('M124 114Q141 111 143 121Q134 127 123 123Z',fade(112,126,pale,mid,deep),mint,2.6);
    mirror(()=>at(48,131,4*motion+14*pop+lift*12,1,()=>{
      shape('M-16 -10H14V8Q14 15 6 15H-16Q-23 15 -21 4Q-20 -10 -16 -10Z',fade(-8,15,pale,mid,deep),mint,2.8);
      line('M-13 9V14M-6 10V14',mint,2.1);icing('M-13 -4H5',2.3);
    }));
    const house='M32 70H128V121Q128 134 114 134H46Q32 134 32 121Z';
    shape(house,fade(68,134,'#fffef4','#ffefd0','#f0c98d'),cocoa,3);
    layer(house,()=>{shape('M46 134V84Q46 66 80 66Q114 66 114 84V134Z',glaze(80,92,42,white,snow,'#fff6de'),'#c98650',2.2);line('M32 76H128','#9c4b3938',6)});
    at(0,roofDy,0,1,()=>{
      const roof='M75 21Q80 16 85 21L144 67Q150 73 141 75H19Q10 73 16 67Z';
      shape(roof,enamel(62,32,102),mint,3.2);
      layer(roof,()=>{
        shape('M80 16L152 76H80Z','#17473e30',null);
        line('M52 46Q66 54 80 46Q94 54 108 46M32 62Q48 70 64 62Q80 70 96 62Q112 70 128 62','#fff4bd88',2.6);
        line('M16 71H144','#ffd982',4.2);icing('M32 58L74 25',3.2);
      });
      dot(80,46,9.5,fade(37,55,'#fff7b8','#ffba42'),cocoa,2.3);line('M80 37V55M71 46H89',cocoa,1.7);
    });
    at(27,104,-14-28*motion+14*tuck-34*pop,1,()=>{shape('M-9 -6Q-15 6 -2 11Q11 10 9 -4Q4 -12 -9 -6Z',fade(-8,11,pale,mid,deep),mint,2.6);icing('M-6 -2L1 -4',2)});
    portrait(80,87,.76,0,'cloud');dress([80,65,.64],[80,109,.64]);
  });
}

// 冲线小旗 | End | 小旗子挥起格子边，燕尾在终点线上翻飞。 | 冲过终点！
function cap_End(){
  const prep=smooth(travel/.2)*(1-smooth((travel-.16)/.2));
  const wave=smooth((travel-.16)/.24)*(1-smooth((travel-.66)/.34));
  const poleTilt=-10*prep+14*Math.sin(travel*Math.PI*3)*wave+swing*.42;
  const dy=thump*4-lift*3;
  at(36,145+dy,poleTilt,1,()=>{
    p.translate(-36,-145);
    line('M25 22L36 145',cocoa,7.6);line('M25 22L36 145',brass,3.6);
    dot(25,18,7.4,brass,cocoa,2.4);spot(23,15,2.4,1.3,-30,white);
    at(34,108,-18*motion-26*Math.cos(travel*Math.PI*4)*action,1,()=>{
      line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',plum,5);
      line('M0 0Q-12 16 -8 30M0 0Q6 18 14 28',honey,2.2);
    });
    const w=7*motion+11*Math.sin(travel*Math.PI*5)*action+thump*4;
    const flag=`M28 33Q72 ${24-w} 145 ${39+w*.6}Q131 ${59+w*.3} 116 ${75+w*.2}Q132 ${91+w*.4} 143 ${112+w*.7}Q78 ${105-w*.4} 34 111Z`;
    shape(flag,enamel(62,48,104),plum,3.2);
    layer(flag,()=>{
      for(let r=0;r<5;r++)for(let c=0;c<2;c++)box(28+c*10,31+r*16,10,16,1,(r+c)%2?snow:ink,null);
      shape('M102 32Q114 74 104 114H152V28Z','#2c135933',null);
      disk(76,74,27,22,glaze(74,70,30,white,snow,'#f5ebff'),'#ffd269',2.2);
      icing('M54 34Q86 30 132 40',3.1);spot(64,43,5,2,-12);
    });
    dot(29,39,3.4,brass,cocoa,1.7);dot(34,104,3.4,brass,cocoa,1.7);
    star(138,23-4*motion,.76+.18*motion,honey,cocoa);
    gleam(138,75-4*motion,.6+.25*motion,white,plum);
    portrait(76,75,.78,-4,'cat');dress([74,53,.64,-4],[78,97,.64,-4]);
  });
  if(action){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.2-i*.08)*1.8);
      if(f>0&&f<1){
        const sx=136+34*f,sy=34+i*18-24*Math.sin(Math.PI*f);
        if(i%2)star(sx,sy,.55*Math.sin(Math.PI*f),honey,cocoa);
        else gleam(sx,sy,.6*Math.sin(Math.PI*f),white,plum);
      }
    }
  }
}

// 翻页纸鸢 | PgUp | 小风筝从书页里升起，尾巴把纸页向上拉。 | 翻到上页！
function cap_PageUp(){
  const dip=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const soar=smooth((travel-.18)/.24)*(1-smooth((travel-.64)/.36));
  const u=4*motion-3*dip+16*soar-thump*4;
  const dy=-5*motion+8*dip-26*soar+thump*3-lift*5;
  const kiteTilt=-7*dip+10*Math.sin(travel*Math.PI*3)*action+swing*.45;
  shape('M14 134Q48 144 80 148Q112 144 146 134L142 142Q112 151 80 153Q48 151 18 142Z',fade(134,153,mid,deep,bottom),navy,2.5);
  const pages=`M80 123Q54 111 22 ${115-u}L16 134Q50 136 80 146Q110 136 144 134L138 ${115-u}Q106 111 80 123Z`;
  shape(pages,fade(112,146,white,snow,'#d9eef2'),navy,2.8);
  line(`M80 123V146M30 ${123-u*.5}Q54 121 71 128M130 ${123-u*.5}Q106 121 89 128`,'#78b2c4',2.1);
  line('M22 130Q52 131 74 139M138 130Q108 131 86 139','#a8d2de',1.8);
  if(action){
    const flip=smooth((travel-.24)/.46);
    if(flip>0&&flip<1){
      const px=24+112*flip,py=115-24*Math.sin(Math.PI*flip);
      shape(`M80 123Q${(80+px)*.5} ${py-8} ${px} ${py}L${px-4} ${py+16}Q80 136 80 146Z`,fade(py,146,white,'#e8f8fc'),navy,2.2);
    }
    for(let i=0;i<3;i++){
      const f=clamp((travel-.2-i*.1)*1.8);
      if(f>0&&f<1)gleam(42+i*38,34-42*f,.65*Math.sin(Math.PI*f),i%2?white:'#fff5a8',navy);
    }
  }
  line(`M80 ${105+dy}Q58 ${116+dy*.4} 78 125Q98 132 108 ${126-u}`,navy,2.6);
  for(const [x,y,a,c] of [[68,116+dy*.5,-18,'#ff9478'],[88,127,16,honey],[105,127-u,-12,'#ff85b3']]){
    at(x,y,a+14*motion+24*Math.sin(travel*Math.PI*5)*action,1,()=>shape('M-7 -4L0 0L-7 4ZM7 -4L0 0L7 4Z',c,navy,1.8));
  }
  at(80,61+dy,kiteTilt,1,()=>{
    p.translate(-80,-61);
    const kite='M80 14Q108 37 127 61Q105 87 80 106Q55 87 33 61Q52 37 80 14Z';
    shape(kite,enamel(64,34,86),navy,3.2);
    layer(kite,()=>{
      shape('M80 14L128 61L80 61ZM80 61L32 61L80 107Z','#ffffff42',null);
      line('M80 15V105M34 61H126','#146b7866',2.2);
      disk(80,66,26,21,glaze(78,61,28,white,snow,'#dffef8'),null);
      icing('M47 54Q61 34 78 21',3.2);spot(96,38,4.5,2,38);
    });
    line('M22 76Q18 58 26 44M138 76Q142 58 134 44','#8cece0',2.4);
    gleam(122,26,.65+.22*motion,'#fff5a8',navy);gleam(36,30,.48+.18*motion,white,navy);
    portrait(80,66,.75,2,'pearl');dress([80,44,.64,2],[80,88,.63,2]);
  });
}

// 流星书签 | PgDn | 书签像一颗小流星，带着金色尾巴落到下一页。 | 直冲下页！
function cap_PageDown(){
  const prep=smooth(travel/.22)*(1-smooth((travel-.18)/.2));
  const dive=smooth((travel-.18)/.22)*(1-smooth((travel-.64)/.36));
  const s=4*motion,dy=4*motion-15*prep+18*dive+thump*4-lift*4;
  const tilt=4.5*Math.sin(travel*Math.PI*4)*action+swing*.38;
  const wingAng=20*prep-28*dive+lift*14;
  const flame=15*dive;
  if(action){
    mirror(()=>{
      const f=clamp((travel-.24)*1.8);
      if(f>0&&f<1)line(`M32 ${14+30*f}V${46+30*f}`,'#ffd875',2.6*Math.sin(Math.PI*f));
      const flare=clamp((travel-.46)*2.1);
      if(flare>0&&flare<1){
        star(68-42*flare,154-16*Math.sin(Math.PI*flare),.65*Math.sin(Math.PI*flare),honey,cocoa);
        gleam(62-30*flare,144-10*flare,.55*Math.sin(Math.PI*flare),white,navy);
      }
    });
  }
  at(80,86+dy,tilt,1,()=>{
    p.translate(-80,-86);
    at(58,68,wingAng,1,()=>{
      p.translate(-58,-68);
      shape(`M58 44Q32 24 ${16-s*.5} 38Q12 64 26 90Q46 80 62 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
      line('M25 50Q38 45 51 54M26 64Q39 60 52 68M30 78Q42 74 54 81','#92a8df',2);
    });
    at(102,68,-wingAng,1,()=>{
      p.translate(-102,-68);
      shape(`M102 44Q128 24 ${144+s*.5} 38Q148 64 134 90Q114 80 98 92Z`,fade(30,92,white,snow,'#dce3ff'),navy,2.8);
      line('M135 50Q122 45 109 54M134 64Q121 60 108 68M130 78Q118 74 106 81','#92a8df',2);
    });
    const tail=`M61 62Q52 ${34-flame} 63 ${16-flame}L74 ${30-flame*.5}L80 ${13-flame}L86 ${30-flame*.5}L97 ${16-flame}Q108 ${34-flame} 99 62Z`;
    shape(tail,fade(13-flame,64,'#fff8b8','#ffb847','#ff6c52'),cocoa,2.7);
    shape(`M69 58Q67 ${36-flame*.5} 80 ${24-flame}Q93 ${36-flame*.5} 91 58Z`,'#fffce0cc',null);
    const body='M54 52Q80 45 106 52C119 72 116 114 80 146C44 114 41 72 54 52Z';
    shape(body,enamel(68,66,86),navy,3.2);
    layer(body,()=>{
      shape('M46 108Q80 126 114 108L80 149Z',fade(108,148,'#fff5a8','#ffab3d','#ff614f'),null);
      disk(80,86,26,22,glaze(78,81,28,white,snow,'#e6ecff'),null);
      line('M56 60Q51 92 74 132M104 60Q109 92 86 132','#ffd66e99',2.2);
      icing('M54 72Q56 59 69 55',3.1);spot(98,64,4.2,2,32);
    });
    line('M36 104V124M124 104V124','#ffd875',2.5);
    star(32,126-4*motion,.7+.18*motion,honey,cocoa);
    gleam(128,122-5*motion,.65+.2*motion,white,navy);
    portrait(80,86,.76,-2,'fish');dress([80,64,.64,-2],[80,108,.63,-2]);
  });
}

// 汽笛零号 | Num 0 | 横宽圆滚的蒸汽车头载着零字驾驶室，吐出圆烟圈。 | 呜呜——零号专列准点发车！
function cap_Num0(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.22)):0;
  const surge=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const spin=travel?smooth(clamp((travel-.18)/.68)):0;
  const rock=surge*7-prep*5+thump*2.5;
  const chugY=-surge*5+prep*2.5+thump*3;
  const wheelTurn=45*motion+360*spin+swing*1.2;
  if(action)for(let i=0;i<3;i++){
    const f=clamp((travel-.2-i*.11)*2.1);
    if(f>0&&f<1){
      const sx=124+28*f+i*6+swing*.25,sy=24-56*f,r=(5.5+7.5*f)*Math.sin(Math.PI*f);
      dot(sx,sy,r,white,navy,2);dot(sx,sy,r*.42,'#d8f6ff',navy,1.4);
    }
  }
  dot(124,33-5*motion+chugY,7+1.4*motion,fade(22,42,white,'#dff8ff'),navy,2);
  dot(136,24-5*motion+chugY,7.5+motion,white,navy,2.2);dot(136,24-5*motion+chugY,2.8+.7*motion,'#c8f0ff',navy,1.5);
  if(awake)dot(114,22-6*motion+chugY,5.2,white,navy,1.8);
  at(72,128+chugY,rock*.55,1,()=>{
    p.translate(-72,-128);
    shape('M114 36H134L129 44V58H119V44Z',fade(36,58,'#52607c','#252c44'),ink,2.5);
    box(112,34-surge*4,24,6,3,brass,'#713d26',2);
    shape('M127 109H141L151 128H126Z',fade(109,128,'#ff786e','#c93349'),ink,2.5);line('M133 111L138 126M139 111L145 126','#ffd27a',2);
    if(surge>.15){
      const beam=`M146 82L${146+38*surge} ${68-10*surge}Q${148+42*surge} 82 ${146+38*surge} ${96+10*surge}Z`;
      shape(beam,gradient(146,82,186,82,'#fff9a8','#ffe56666','#fff49900'),null);
    }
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
    disk(142,82,6,9,fade(74,90,'#fffcd4','#ffbd38'),ink,2.3);
    if(awake||surge>.1)gleam(147,82,.55+.18*motion+.45*surge,'#fff8a8','#8a4a1d');
    portrait(72,78,.77,-2+rock*.4,'peak');dress([72,56,.65,-2+rock*.4],[72,100,.65,-2+rock*.4]);
  });
  for(const x of [38,72,106]){
    dot(x,128+lift*2,14.5,fade(114,142,'#ff736a','#c42e48','#6e1934'),ink,2.6);
    at(x,128+lift*2,wheelTurn,1,()=>{line('M-9 0H9M0 -9V9','#ffd77a',2.2);dot(0,0,4.8,brass,'#713d26',1.8)});
  }
  const a=motion*2.1+spin*Math.PI*2,rx=4.5*Math.sin(a),ry=-2.8*(1-Math.cos(a));
  line(`M${38+rx} ${128+ry+lift*2}H${106+rx}`,'#713d26',7);line(`M${38+rx} ${128+ry+lift*2}H${106+rx}`,brass,3.6);
}

// 领航灯塔 | Num 1 | 灯塔顶端伸出一盏小灯，在雾里照出 1 的斜角。 | 跟着光走！
function cap_Num1(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const sweep=action?Math.sin(Math.PI*smooth(clamp((travel-.16)/.8))):0;
  const armDeg=10*prep-26*sweep+swing*.45;
  const leanDeg=4*prep-3*sweep;
  const stretch=action?.05*sweep-.03*prep:0;
  at(82,126,leanDeg,1,()=>{
    p.scale(1-stretch*.7,1+stretch);
    p.translate(-82,-126);
    at(62,46,armDeg,1,()=>{
      p.translate(-62,-46);
      const bLen=32+24*sweep;
      const beam=`M42 40L${42-bLen-2*motion} ${26-10*motion-8*sweep}Q${36-bLen} 44 ${40-bLen} ${60+10*motion+8*sweep}Z`;
      shape(beam,gradient(42,40,42-bLen,44,'#fff9a8','#ffe56699','#fff49900'),null);
      shape('M64 32L37 44Q32 48 39 54L62 54Z',fade(32,54,'#ff9a78','#e04a4a'),navy,2.8);
      disk(41,47,5.5,7.5,glaze(40,45,8,white,'#fff59e','#ffc038'),navy,2);
      gleam(24-10*sweep,42-6*motion,.55+.3*motion+.4*sweep,'#fff8a8','#c47a20');
    });
    const flagY=14-4*sweep+swing*.18;
    shape(awake||sweep>.15?`M98 20L128 ${flagY}L102 32Z`:'M98 20L124 23L102 32Z','#ff6c5c',navy,2.2);
    shape('M64 31Q82 10 100 31Z',glaze(78,22,22,white,'#fff5a0','#ffb838'),navy,2.6);
    dot(82,12,4,brass,navy,1.8);
    if(sweep>.15)gleam(82,10,.55*sweep,'#fff9b8','#c47a20');
    const body='M60 32Q82 26 104 32L112 126H52Z';
    shape(body,enamel(74,56,96),navy,3.2);
    layer(body,()=>{
      shape('M48 92Q82 99 116 92V112Q82 119 48 112Z',fade(92,115,'#ff836b','#d94148'),null);
      disk(82,68,23,18,glaze(78,62,26,white,'#fffef4','#e7f4ff'),null);
      icing('M65 44L61 118',3);spot(96,52,3.5,2,18);
    });
    box(54,28,56,9,4,fade(28,37,'#ff8c70','#d13f47'),navy,2.4);
    portrait(82,68,.72,0,'pearl');dress([82,46,.62,0],[82,90,.6,0]);
  });
  at(82,135,thump*2,1,()=>{
    p.translate(-82,-135);
    box(34,124+thump*2.5,96,22,10,fade(124,146,'#52c8e8','#2c7ab8','#23427a'),navy,3);
    line(`M42 ${132+thump*2.5}H122`,shine,2.4);
    dot(108,136+thump*1.5,7.5,'#ff7261',navy,2.2);dot(108,136+thump*1.5,3,snow,navy,1.6);
  });
}

// 天鹅脚踏艇 | Num 2 | 天鹅的长脖子弯成 2，脚下是滑过湖面的船身。 | 一起踩水花！
function cap_Num2(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.22)):0;
  const glide=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const pedal=travel?smooth(clamp((travel-.16)/.72)):0;
  const rock=5*prep-7*glide;
  const liftY=-6*glide+2*prep+thump*3;
  at(80,134+liftY,rock,1,()=>{
    p.translate(-80,-134);
    at(134,132,45*motion+420*pedal+swing*1.8,1,()=>{
      dot(0,0,14,fade(-14,14,'#fff2a6','#ff9c42'),cocoa,2.4);
      for(const a of [0,45,90,135])at(0,0,a,1,()=>line('M-11 0H11',cocoa,2.6));
      dot(0,0,4.5,brass,cocoa,1.8);
    });
    shape('M124 124Q122 104 134 102Q144 102 140 112Q136 114 138 126Z',fade(102,126,pale,mid,deep),cocoa,2.5);
    shape('M140 105L149 107L140 111Z','#ff8038',cocoa,1.8);
    at(46,56,swing*.35-8*glide,1,()=>{
      p.translate(-46,-56);
      shape(`M44 50L22 ${56-4*motion}Q20 62 34 64L48 61Z`,fade(49,64,'#ffba42','#eb5a2e'),cocoa,2.6);
    });
    const body='M42 52C44 14 128 14 128 56C128 86 90 104 66 120H134Q144 120 142 134Q140 146 124 146H30Q18 146 22 128C28 108 62 94 70 76Q54 74 44 64Q38 58 42 52Z';
    shape(body,enamel(78,44,110),cocoa,3.2);
    layer(body,()=>{
      shape('M16 126H146V148H16Z',fade(126,148,'#52e0d4','#189bb8'),null);
      line('M20 127H142',white,3.2);
      disk(86,58,28,22,glaze(82,52,30,white,'#fff9e0','#ffe8b0'),null);
      icing('M56 30Q82 20 110 34M34 116Q52 102 68 88',3.2);
    });
    at(112,112,-14*glide,1,()=>{
      p.translate(-112,-112);
      shape('M64 108Q96 96 116 112Q94 126 62 118Z',fade(98,124,snow,'#ffd18a'),cocoa,2.1);
    });
    at(72,134,-30*motion-360*pedal+swing*1.4,1,()=>{
      dot(0,0,7,brass,cocoa,2);line('M-11 0H11',cocoa,2.8);
    });
    portrait(88,60,.75,4,'');dress([88,38,.62,4],[86,82,.62,4]);
  });
  if(action)for(let i=0;i<4;i++){
    const f=clamp((travel-.2-i*.09)*2.1);
    if(f>0&&f<1)bubble(142+28*f,124-36*Math.sin(Math.PI*f)-8*i,(4.6-i*.5)*Math.sin(Math.PI*f));
  }
  bubble(146,110-12*motion,3.8);bubble(150,96-14*motion,2.4);
}

// 三叶气垫车 | Num 3 | 两层气囊鼓出 3 的弧线，车把正好嵌在腰间。 | 气垫充好啦！
function cap_Num3(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const hoverUp=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.8))):0;
  const spin=travel?smooth(clamp((travel-.16)/.72)):0;
  const dy=-3*motion-14*hoverUp+2*prep;
  const sx=1+.04*hoverUp+.05*prep+thump*.04;
  const sy=1+.05*hoverUp-.07*prep-thump*.05;
  const jet=1+hoverUp*1.2;
  shape(`M44 ${76+dy}L${44-30*jet-4*motion} ${68+dy-5*hoverUp}Q${36-28*jet} ${78+dy} ${44-28*jet-4*motion} ${88+dy+5*hoverUp}Z`,gradient(44,76,12-20*hoverUp,76,'#fff5a8','#6ff2ff','#6ff2ff22'),null);
  if(action)for(let i=0;i<2;i++){
    const f=clamp((travel-.24-i*.15)*2);
    if(f>0&&f<1)disk(88,150+6*f,36+12*f,5,'#a6fbff88','#2994b8',1.6);
  }
  at(88,146+dy,-6*hoverUp+swing*.4,1,()=>{
    p.scale(sx,sy);
    p.translate(-88,-146);
    const body='M44 36C56 10 136 14 136 54Q136 74 114 80C144 88 144 146 86 148C52 149 34 136 36 124Q40 112 76 112Q94 112 94 100Q94 90 66 88Q40 88 40 78Q40 68 62 66Q70 50 48 48Q38 46 44 36Z';
    shape(body,enamel(88,52,102),mint,3.2);
    layer(body,()=>{
      shape('M34 130Q88 122 144 130V152H34Z',fade(128,150,'#2e5466','#1d2f45'),null);
      line('M56 132V148M78 131V148M100 131V148M122 132V148','#6ef2c4',2.2);
      disk(96,63,28,21,glaze(92,56,30,white,'#effff4','#bdf5dc'),null);
      line('M46 42Q86 24 126 42','#ff9944',4.2);
      icing('M62 24Q96 18 120 34M124 96Q134 110 124 124',3.2);
    });
    box(30,70,22,16,7,fade(70,86,'#ffbe4d','#e8652c'),mint,2.4);
    dot(36,78,4.5,'#fff9b0',mint,1.7);
    at(106,112,50*motion+540*spin,1,()=>{
      dot(0,0,13,glaze(-3,-3,14,'#d9ffff','#4ec4d9','#226380'),mint,2.4);
      line('M-9 0H9M0 -9V9',snow,2.4);dot(0,0,4,brass,mint,1.6);
    });
    portrait(96,63,.75,-4,'peak');dress([96,41,.62,-4],[96,85,.62,-3]);
  });
  bubble(18,128-10*motion,3.8);if(awake||hoverUp>.2)gleam(24-8*hoverUp,52-6*motion,.55+.35*hoverUp,'#fff58c',mint);
}

// 折纸四足虫 | Num 4 | 纸角一折，斜背和横梁就立成了 4。 | 一二，一二，开步走！
function cap_Num4(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const hopArc=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.76))):0;
  const trot=action?Math.sin(Math.PI*4*clamp((travel-.18)/.76)):0;
  const bodyY=-14*hopArc+5*prep+thump*3;
  const bodyTilt=-7*hopArc+3*prep;
  at(88,96+bodyY,bodyTilt,1,()=>{
    p.translate(-88,-96);
    for(const [x,y,s] of [[36,108,1],[60,108,-1],[88,133,1],[114,133,-1]]){
      at(x,y,s*(14*motion+18*prep+22*trot*hopArc+thump*12)+swing*1.2,1,()=>{
        shape('M-7 -2L7 -2L11 16L0 13L-11 16Z',fade(-2,16,'#ffba75','#d95384'),plum,2.5);
        line('M0 -2V13',plum,1.8);
      });
    }
    at(134,94,-16*motion-28*hopArc+swing*.6,1,()=>{
      shape('M0 -8L16 -18L14 6L0 4Z',fade(-16,6,'#fff0a8','#ff9954'),plum,2.3);
    });
    const body='M106 14L122 30V86H142V108H122V140H82V108H20L18 92Z';
    shape(body,enamel(90,56,104),plum,3.2);
    layer(body,()=>{
      shape('M106 14L82 108H122V30Z','#ffffff3a',null);
      shape('M18 92H142V108H18Z','#8f1e6045',null);
      shape('M98 46L120 72L98 98L76 72Z',glaze(96,66,28,white,'#fff5fb','#ffd8ee'),null);
      line('M106 14L82 108M20 92H140M82 108L122 140','#ffffff88',2.2);
      icing('M98 28L34 86',3);
    });
    shape('M74 48L44 86H74Z',null,plum,3);
    p.save();p.globalCompositeOperation='destination-out';
    shape('M73 50L46 85H73Z',white,null);p.restore();
    for(const [x,y] of [[30,98],[132,98],[102,126]])dot(x,y,3.5,brass,plum,1.6);
    portrait(98,72,.72,0,'lucky');dress([98,50,.62,0],[98,94,.61,0]);
  });
  if(action)for(const [dx,dy,k] of [[-18,-26,.6],[152,22,.55],[154,126,.5]]){
    gleam(dx,dy+10*hopArc,k*hopArc,'#fff3a8',plum);
  }
}

// 发条小潜艇 | Num 5 | 潜望镜和圆鼓鼓的舱底连成 5，拧紧发条就下潜。 | 咕嘟，出发！
function cap_Num5(){
  const wind=action?Math.sin(Math.PI*clamp(travel/.24)):0;
  const dive=action?Math.sin(Math.PI*smooth(clamp((travel-.2)/.76))):0;
  const unwind=travel?smooth(clamp((travel-.2)/.68)):0;
  const hullTilt=5*wind-9*dive;
  const hullY=-4*wind+7*dive+thump*3.5;
  const hullX=-4*dive;
  at(86+hullX,92+hullY,hullTilt,1,()=>{
    p.translate(-86,-92);
    at(34,52,-18+44*motion-140*wind+360*unwind+swing*.8,1,()=>{
      line('M-16 0H10',cocoa,5);line('M-16 0H10',brass,2.4);
      disk(-14,-8,7,5.5,brass,cocoa,2.2);disk(-14,8,7,5.5,brass,cocoa,2.2);
    });
    at(25,124,52*motion+540*unwind+swing*2.6,1,()=>{
      disk(0,-9,4.5,8,brass,cocoa,2);disk(0,9,4.5,8,brass,cocoa,2);dot(0,0,4,cocoa,null);
    });
    box(54,10-3*dive,12,12,4,brass,cocoa,2.2);
    const body='M44 24Q44 16 54 16H124Q134 16 134 28Q134 40 124 40H70V58Q84 54 98 56C140 62 144 128 104 145C72 152 38 144 28 128Q24 118 36 114Q46 112 54 120Q62 126 66 120Q52 110 52 94Q52 84 44 78Z';
    shape(body,enamel(82,66,94),cocoa,3.2);
    layer(body,()=>{
      shape('M26 124Q88 136 144 110L138 154H24Z','#b5332455',null);
      line('M44 28H134','#fff6b8',3);
      icing('M54 22H116M116 74Q132 90 126 114',3);
    });
    dot(90,92,31,glaze(80,82,36,white,'#e4fcff','#80dff7'),navy,2.8);
    dot(90,92,26,glaze(84,84,28,white,'#f4ffff','#cdf7ff'),'#3a8db5',1.8);
    for(const a of [0,60,120,180,240,300])at(90,92,a,1,()=>dot(28.5,0,2.2,brass,cocoa,1.2));
    portrait(90,92,.76,3,'fish');dress([90,70,.64,3],[90,114,.62,2]);
  });
  if(action)for(let i=0;i<4;i++){
    const f=clamp((travel-.22-i*.1)*2.1);
    if(f>0&&f<1)bubble(18-24*f+6*Math.sin(6*f+i),118-88*f,(5.2-i*.6)*Math.sin(Math.PI*f));
  }
  bubble(22,86-16*motion,4.4);bubble(14,70-18*motion,2.8);
  if(awake)bubble(34,78-14*motion,3);
}

// 卷卷履带虫 | Num 6 | 毛毛虫抱住尾巴，把自己卷成 6 形车轮。 | 咕噜噜，向前滚！
function cap_Num6(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const roll=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const spin=travel?smooth(clamp((travel-.18)/.68)):0;
  const hopY=-8*Math.abs(Math.sin(Math.PI*2*roll))+thump*3;
  const bodyTilt=-14*prep+12*Math.sin(Math.PI*2*roll);
  const wheelDeg=30*motion+360*spin+swing*2.2;
  at(82,96+hopY,bodyTilt,1,()=>{
    p.scale(1+thump*.04,1-thump*.04);
    p.translate(-82,-96);
    at(122,26,-10+22*motion-18*prep+24*roll+swing*1.1,1,()=>{
      line('M0 0Q10 -12 18 -8',mint,3.2);
      dot(18,-8,5.5,fade(-13,-3,'#fff48c','#ff8f4a'),mint,2.2);
    });
    at(82,96,wheelDeg,1,()=>{
      for(let a=0;a<360;a+=45)at(0,0,a,1,()=>box(44,-5,9,10,4,fade(-5,5,'#ff8c66','#c73c46'),mint,2.1));
    });
    const body='M118 22C86 4 22 24 22 92C22 134 52 150 84 150C122 150 140 124 138 94C136 62 104 48 64 58C68 38 94 34 116 38Q128 38 124 28Q122 22 118 22Z';
    shape(body,enamel(62,56,104),mint,3.2);
    layer(body,()=>{
      line('M44 26L60 44M26 56L54 64M24 94L48 96M46 138L62 120M116 138L102 120M136 96L114 96','#217a4870',6);
      shape('M18 118Q84 146 144 106L142 154H18Z','#18573b44',null);
      icing('M44 36Q62 16 96 18M34 86Q36 122 68 136',3.2);
    });
    at(82,94,wheelDeg,1,()=>{
      dot(0,0,35,fade(-34,34,'#fff8c4','#ffd666','#eb9834'),mint,2.6);
      for(const a of [0,60,120,180,240,300])at(0,0,a,1,()=>dot(31,0,2.5,mint,null));
    });
    dot(82,92,29,glaze(76,84,32,white,'#fffef0','#eefcc5'),mint,2.2);
    gleam(118,44-6*motion,.5+.3*roll,'#fff99e',mint);
    portrait(82,92,.76,-3,'cloud');dress([82,70,.64,-3],[82,114,.62,-2]);
  });
  if(action)for(let i=0;i<3;i++){
    const f=clamp((travel-.2-i*.12)*2.2);
    if(f>0&&f<1)dot(30-26*f,146-10*i,(4.5-i*.7)*Math.sin(Math.PI*f),'#fff5b8',mint,1.5);
  }
}

// 攀爬小吊车 | Num 7 | 横臂搭在斜塔上，小吊车立成了 7。 | 交给我来吊！
function cap_Num7(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.22)):0;
  const hoist=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.76))):0;
  const sway=action?16*Math.sin(Math.PI*3*clamp((travel-.18)/.76))*hoist:0;
  const boomDeg=-4*prep+6*hoist;
  const cableLen=44-18*motion+12*prep-22*hoist+thump*4;
  at(72,138,boomDeg,1,()=>{
    p.translate(-72,-138);
    at(32,44,-8+16*motion+sway+swing*1.2,1,()=>{
      line(`M0 0V${cableLen}`,ink,2.6);
      line(`M-4 ${cableLen}Q0 ${cableLen+10} 6 ${cableLen+4}`,brass,3.2);
      box(-10,cableLen+7,20,16,4,fade(cableLen+7,cableLen+23,'#fff39e','#ffaa38'),cocoa,2.2);
      line(`M-10 ${cableLen+15}H10M0 ${cableLen+7}V${cableLen+23}`,'#c95c28',1.7);
      if(hoist>.2)gleam(-14,cableLen+4,.48*hoist,'#fff9a8',cocoa);
    });
    const body='M20 28Q20 16 32 16H126C140 16 144 30 136 44L84 142Q78 150 64 148H52Q42 146 48 134L94 46H32Q20 46 20 34Z';
    shape(body,enamel(82,36,116),cocoa,3.2);
    layer(body,()=>{
      line('M36 44L52 18L68 44L84 18L100 44L118 20L106 60L76 116','#ffe066',3.2);
      shape('M18 16H38V48H18Z','#ffd24d',null);
      line('M22 18L36 32M20 30L34 44',ink,3.4);
      icing('M42 22H122M126 42L82 128',3);
    });
    at(98,74,-5,1,()=>{
      box(-25,-21,50,42,13,fade(-21,21,pale,mid,deep),cocoa,2.8);
      box(-21,-17,42,34,10,glaze(-6,-6,30,white,'#f2fcff','#bfeaff'),navy,2);
    });
    portrait(98,74,.73,-5,'peak');dress([96,52,.62,-5],[96,96,.6,-5]);
  });
  box(40,134+thump*2,52,16,8,fade(134,150,'#52506b','#29273d'),ink,2.6);
  for(const x of [50,66,82])dot(x,142+thump*2,4.2,brass,ink,1.7);
}

// 双舱漫游车 | Num 8 | 两层太空舱叠成 8，小履带准备爬上月球。 | 准备登月！
function cap_Num8(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.22)):0;
  const moonHop=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const spin=travel?smooth(clamp((travel-.18)/.72)):0;
  const roverY=-16*moonHop+5*prep+thump*3;
  const roverTilt=action?6*Math.sin(Math.PI*2*moonHop):0;
  at(80,118+roverY,roverTilt,1,()=>{
    p.scale(1+.04*prep,1-.06*prep-thump*.04);
    p.translate(-80,-118);
    mirror(()=>{
      const antWag=action?10*Math.sin(Math.PI*3*moonHop):0;
      line(`M56 26Q48 16 ${44-4*motion+antWag*.25+swing*.35} ${14-2*motion-4*moonHop}`,navy,3.2);
      dot(44-4*motion+antWag*.25+swing*.35,14-2*motion-4*moonHop,4.6,brass,navy,2);
      box(24,108+6*moonHop+lift*4,16,34,7,fade(108,142,'#5e648c','#2c3052'),ink,2.6);
      line(`M26 ${116+3*motion+6*moonHop+lift*4}H38M26 ${125+3*motion+6*moonHop+lift*4}H38M26 ${134-3*motion+6*moonHop+lift*4}H38`,'#b5c0ff',2.2);
    });
    const body='M80 20C114 20 124 44 122 62C120 74 110 80 104 82C118 88 130 100 128 120C126 142 106 150 80 150C54 150 34 142 32 120C30 100 42 88 56 82C50 80 40 74 38 62C36 44 46 20 80 20Z';
    shape(body,enamel(64,46,112),navy,3.2);
    layer(body,()=>{
      box(46,77,68,11,4,brass,navy,2.2);
      icing('M48 44Q56 28 76 26M42 108Q48 94 64 92',3.2);
      spot(108,42,4,2,25);
    });
    disk(80,58,31,22,glaze(72,50,34,white,'#eefcff','#b2ebff'),navy,2.5);
    disk(80,118,34,21,glaze(72,110,38,'#d4ffff','#56c7f5','#275299'),navy,2.5);
    at(80,118,36*motion+360*spin,1+.32*moonHop-.15*prep,()=>{
      star(0,0,1.05,brass,navy);dot(0,0,3.2,white,null);
    });
    icing('M54 112Q62 102 78 101',2.6);
    portrait(80,60,.73,0,'cat');dress([80,38,.62,0],[80,82,.62,0]);
  });
  if(action)for(const [sx,sy] of [[18,30],[142,30],[16,136],[144,136]]){
    gleam(sx,sy-12*moonHop,.52*moonHop,'#fff8a8',navy);
  }
}

// 拖尾小卫星 | Num 9 | 圆圆的卫星拖着一根弯天线，在轨道上画出 9。 | 嘀嘀，信号满格！
function cap_Num9(){
  const prep=action?Math.sin(Math.PI*clamp(travel/.2)):0;
  const orbit=action?Math.sin(Math.PI*smooth(clamp((travel-.18)/.78))):0;
  const bodyScale=1-.04*prep+.03*orbit;
  at(80+4*orbit,78-6*orbit+thump*3,-9*orbit,bodyScale,()=>{
    p.translate(-80,-78);
    for(const s of [-1,1]){
      at(80+s*48,54,s*(12*motion-18*prep+24*orbit+thump*8)+swing*.6,1,()=>{
        box(s>0?-2:-20,-10,22,20,4,fade(-10,10,'#fff3a8','#f5a631'),navy,2.3);
        line(s>0?'M5 -9V9M12 -9V9':'M-6 -9V9M-13 -9V9','#b86020',1.7);
      });
    }
    const body='M80 18C116 18 134 42 132 76C130 116 112 146 72 146C54 146 42 140 38 132Q34 122 44 118Q54 116 62 122Q84 130 98 110Q106 98 106 86C94 94 74 96 58 90C36 82 32 58 38 40C46 24 62 18 80 18Z';
    shape(body,enamel(66,44,108),navy,3.2);
    layer(body,()=>{
      shape('M102 88Q114 120 62 138L84 150Q134 138 136 82Z','#1b3b8048',null);
      icing('M50 32Q70 20 98 26M122 82Q118 116 94 132',3.2);
      for(const [x,y] of [[116,60],[116,96],[92,130]])dot(x,y,3,'#ff7eb6',navy,1.5);
    });
    at(44,128,-10+14*motion-18*orbit+swing*.5,1,()=>{
      shape('M6 -12Q-12 -10 -12 0Q-12 10 6 12Z',fade(-12,12,'#fff3a6','#ffa834'),navy,2.4);
      dot(-14,0,3.6,'#ff6b9e',navy,1.8);
      line(`M${-18-2*motion} -6Q${-23-3*motion} 0 ${-18-2*motion} 6`,'#6ff7ff',2.4);
      if(awake||orbit>.15)line(`M${-23-3*motion} -10Q${-29-4*motion} 0 ${-23-3*motion} 10`,'#ffe870',2.2);
      if(action)for(let i=0;i<3;i++){
        const f=clamp((travel-.2-i*.12)*2);
        if(f>0&&f<1){
          const wx=-18-16*f;
          line(`M${wx} ${-7-8*f}Q${wx-8} 0 ${wx} ${7+8*f}`,i%2?'#ffe870':'#6ff7ff',2.6*Math.sin(Math.PI*f));
        }
      }
    });
    disk(78,60,31,24,glaze(70,50,34,white,'#f2feff','#bfefff'),navy,2.4);
    gleam(118,30-6*motion,.58+.25*motion+.42*orbit,'#fff8a6',navy);
    portrait(78,60,.77,4,'bee');dress([78,38,.64,4],[78,82,.62,4]);
  });
}

// 加号直升机 | Num + | 机舱向四周伸展成加号，头顶的旋翼转起来就起飞。 | 旋翼转起来啦！
function cap_NumAdd(){
  const squat=Math.sin(Math.PI*clamp(travel/.18));
  const climb=smooth((travel-.15)/.32)*(1-smooth((travel-.74)/.24));
  const settle=Math.sin(Math.PI*clamp((travel-.82)/.18))*3;
  const dy=6*squat-24*climb+settle+thump*3;
  const bank=7*Math.sin(Math.PI*2*clamp((travel-.18)/.6))*action+swing*.45;
  const rotorSpin=travel>0&&travel<1?Math.cos(travel*Math.PI*14):1;
  const spin=10*motion;
  at(80,80+dy,bank,1,()=>{
    p.translate(-80,-80);
    const sx=1+.06*squat-.04*climb,sy=1-.06*squat+.03*climb;
    at(80,146,0,1,()=>{
      p.scale(sx,sy);
      p.translate(-80,-146);
      line('M52 146H108M66 135V146M94 135V146',navy,4.6);
      line('M52 146H108',brass,2);
    });
    box(73,16,14,12,4,brass,cocoa,2.2);
    at(80,17,0,1,()=>{
      p.scale(rotorSpin,1);
      p.translate(-80,-17);
      shape(`M80 18L${24+spin} ${11-2*motion}Q${17+spin} 16 ${25+spin} 21L80 19L${136-spin} ${11+2*motion}Q${143-spin} 16 ${135-spin} 21Z`,glaze(80,15,65,white,'#d6f8ff','#67cff6'),navy,2.4);
    });
    if(awake||action>.05)disk(80,15,54+.4*action*10,4.5+2*action,'#ffffff88',null);
    dot(80,17,5.2,brass,cocoa,2);
    mirror(()=>{
      at(11,80,8*climb,1,()=>{
        p.translate(-11,-80);
        box(7,68-3*motion,8,24+6*motion,4,fade(68,94,'#fff5a8','#ffa820','#d47418'),cocoa,2.1);
        line(`M11 ${63-5*motion}V${97+5*motion}`,'#aef4ff',2.4);
      });
      if(action>.12){
        for(let i=0;i<3;i++){
          const f=clamp((travel-.18-i*.12)*2.1);
          if(f>0&&f<1)dot(11-4*f,102+24*f,(4.2-i*.7)*Math.sin(Math.PI*f),'#aef4ff',navy,1.2);
        }
      }
    });
    const body='M62 26Q80 21 98 26Q106 29 105 51Q105 58 112 58Q134 57 142 62Q149 79 142 96Q134 101 112 100Q105 100 105 107Q106 129 98 135Q80 140 62 135Q54 129 55 107Q55 100 48 100Q26 101 18 96Q11 79 18 62Q26 57 48 58Q55 58 55 51Q54 29 62 26Z';
    shape(body,enamel(62,48,96),cocoa,3.2);
    layer(body,()=>{
      shape('M10 92Q80 109 150 92V144H10Z','#8c22303a',null);
      box(12,73,136,12,4,snow,null);
      box(63,111,34,11,5,brass,cocoa,1.8);
      icing('M64 31Q80 26 95 31M22 65Q33 62 47 64M114 64Q129 62 138 66',3);
    });
    shape('M46 77C46 54 114 54 114 77C114 103 46 103 46 77Z',glaze(72,66,44,white,'#f4ffff','#cdeeff','#86c9f0'),navy,2.7);
    icing('M55 64Q68 55 88 58',3);spot(98,63,4,2,25);
    mirror(()=>{dot(31,79,4.2,honey,cocoa,1.7);spot(30,77.5,1.6,1);});
    portrait(80,77,.76,0,'peak');dress([80,55,.64,0],[80,99,.63,0]);
    if(lift>.05)line('M66 146V150M94 146V150',navy,3.2);
  });
  if(climb>.35){
    const g=climb*.72;
    gleam(18,14+dy,g,honey,navy);gleam(142,14+dy,g,honey,navy);
    line(`M56 ${154+dy}Q80 ${159+dy} 104 ${154+dy}`,'#aef4ff',2.4);
  }
}

// 横杠滑翔翼 | Num - | 两翼伸成一条减号，贴着风轻轻滑过。 | 搭一程顺风吧！
function cap_NumSub(){
  const pull=Math.sin(Math.PI*clamp(travel/.2));
  const swoop=Math.sin(Math.PI*clamp((travel-.16)/.66));
  const dx=-9*pull+20*Math.sin(Math.PI*2*clamp((travel-.16)/.7))*action;
  const dy=-7*pull+13*swoop-10*smooth((travel-.46)/.26)*(1-smooth((travel-.74)/.26))+thump*4-4*lift;
  const bank=-8*pull+13*Math.sin(Math.PI*2*clamp((travel-.16)/.68))+swing*.55;
  const y=80-5*motion+dy;
  const wx=-18*swoop;
  line(`M${22+wx*.5} ${y+38}Q${52+wx*.3} ${y+44} ${76+wx*.2} ${y+37}M${94+wx*.5} ${y+42}Q${120+wx*.3} ${y+46} ${138+6*motion+wx*.2} ${y+38}`,'#9de8ff',3.2);
  if(action>.08){
    line(`M${4+dx} ${y-6}Q${-10+dx} ${y-4} ${-20+dx} ${y-9}`,'#d8f8ff',2.6);
    line(`M${156+dx} ${y-6}Q${168+dx} ${y-2} ${176+dx} ${y-7}`,'#d8f8ff',2.6);
  }
  at(80+dx,y,bank,1,()=>{
    p.translate(-80,-y);
    mirror(()=>{
      at(49,y+22,-bank*.35+swing*.2,1,()=>{
        p.translate(-49,-(y+22));
        shape(`M36 ${y+18}L62 ${y+21}L59 ${y+32+5*motion}Q47 ${y+34+5*motion} 38 ${y+28+3*motion}Z`,'#ff7b6b',navy,2.3);
        line(`M64 ${y+23}L61 ${y+33}M54 ${y+34}H69`,navy,3.2);
      });
    });
    const body=`M10 ${y-2}C10 ${y-20} 26 ${y-24} 58 ${y-25}Q80 ${y-30} 102 ${y-25}C134 ${y-24} 150 ${y-20} 150 ${y-2}C150 ${y+17} 133 ${y+23} 102 ${y+24}Q80 ${y+26} 58 ${y+24}C27 ${y+23} 10 ${y+17} 10 ${y-2}Z`;
    shape(body,enamel(60,y-18,96),navy,3.2);
    layer(body,()=>{
      shape(`M8 ${y+9}Q80 ${y+20} 152 ${y+9}V${y+30}H8Z`,'#1e417a40',null);
      mirror(()=>{shape(`M25 ${y-25}H37L33 ${y+25}H21Z`,'#ff7b6b',null);shape(`M39 ${y-25}H44L41 ${y+25}H36Z`,honey,null);});
      icing(`M26 ${y-18}Q80 ${y-24} 134 ${y-18}`,3.4);
    });
    mirror(()=>{
      shape(`M11 ${y-4}Q7 ${y-19} 19 ${y-22}Q27 ${y-16} 26 ${y-2}Z`,fade(y-22,y,'#ffba7a','#ff6d63'),navy,2.5);
      dot(16,y+2,3.4,brass,navy,1.6);
    });
    shape(`M45 ${y+2}C45 ${y-23} 115 ${y-23} 115 ${y+2}C115 ${y+23} 45 ${y+23} 45 ${y+2}Z`,glaze(74,y-8,46,white,'#f7ffff','#d7f8ff','#9ae4ff'),navy,2.6);
    icing(`M55 ${y-11}Q70 ${y-18} 92 ${y-15}`,2.8);spot(102,y-10,4,2,20);
    if(awake||action>.2)gleam(138,y-22,.58+.25*action,honey,navy);
    portrait(80,y+1,.75,-3*motion,'bee');dress([80,y-21,.64,-3*motion],[80,y+23,.63,-3*motion]);
  });
}

// 星涡水母 | Num * | 六条星星触手围着水母，拼成小键盘上的星号。 | 星星也会游泳！
function cap_NumMul(){
  const tuck=Math.sin(Math.PI*clamp(travel/.2));
  const bloom=smooth((travel-.16)/.28)*(1-smooth((travel-.74)/.26));
  const swirl=120*Math.sin(Math.PI*clamp((travel-.14)/.72))-swing*.4;
  const rad=-8*tuck+15*bloom+thump*5+lift*4;
  const turn=14*motion+swirl;
  if(bloom>.08)dot(80,80,42+28*bloom,null,'#a8f8ff',2.4*bloom);
  for(const a of [-90,-30,30,90,150,210]){
    at(80,80,a+turn,1,()=>{
      bubble(63+3*motion+rad,0,3+1.2*motion);
      at(rad,0,0,1,()=>{
        shape('M16 -12Q38 -13 54 -15Q63 -9 58 0Q63 9 54 15Q38 13 16 12Z',gradient(16,-14,60,14,pale,mid,deep,bottom),plum,2.7);
        box(38,-11,7,22,3,fade(-11,11,'#fff5a8','#ffa820','#d47418'),plum,1.8);
        icing('M24 -7H35',2.3);
        at(56,0,swirl*1.5,.92+.18*bloom,()=>star(0,0,1,fade(-10,10,'#e8ffff','#6bf2ff','#46a8f5'),plum));
      });
    });
    if(action>.12){
      const f=clamp((travel-.24)*1.9);
      if(f>0&&f<1)at(80,80,a+30+turn*.6,1,()=>gleam(48+28*f,0,.45*Math.sin(Math.PI*f),honey,plum));
    }
  }
  dot(80,80,39,brass,plum,2.8);
  for(const a of [0,60,120,180,240,300])at(80,80,a+turn,1,()=>dot(36.5,0,2.1,snow,plum,1.1));
  const bellScale=1-.06*tuck+.07*bloom;
  at(80,80,swing*.35,bellScale,()=>{
    p.translate(-80,-80);
    const bell='M46 80C46 57 61 46 80 46C99 46 114 57 114 80C114 103 99 114 80 114C61 114 46 103 46 80Z';
    shape(bell,enamel(68,64,48),plum,2.8);
    layer(bell,()=>{
      disk(80,82,29,26,glaze(72,72,34,white,'#fff7ff','#f5dbff',pale),null);
      icing('M54 68Q62 53 82 52',3.4);
      spot(96,56,4.5,2.2,30);
    });
    if(awake)gleam(24,36-5*motion,.55,honey,plum);
    portrait(80,80,.74,0,'pearl');dress([80,58,.64,0],[80,102,.63,0]);
  });
}

// 滑浪小管 | Num / | 沿着一根斜斜的水管冲浪，滑出除法键的斜线。 | 顺着浪花走！
function cap_NumDiv(){
  const dip=Math.sin(Math.PI*clamp(travel/.18));
  const surge=smooth((travel-.15)/.3)*(1-smooth((travel-.74)/.26));
  const rock=-7*dip+9*Math.sin(Math.PI*2*clamp((travel-.16)/.66))*action+swing*.45;
  const slide=6*dip-12*surge-4*lift+thump*3;
  const finBeat=travel>0&&travel<1?7*Math.sin(travel*Math.PI*8):0;
  at(0,-6*motion-10*surge+thump*5,0,1,()=>{
    shape('M12 134Q14 108 38 112Q25 123 48 126Q64 128 60 143Q36 150 12 134Z',fade(110,148,'#d8ffff','#57e2fa','#1f9ed4'),navy,2.5);
    icing('M20 129Q26 119 36 121',2.6);
  });
  bubble(19,105-9*motion-8*surge,4.4+1.4*motion);bubble(31,94-12*motion-10*surge,3+motion);
  at(80,80,40+rock,1,()=>{
    p.translate(0,slide);
    shape(`M-22 18Q-38 ${26+6*motion+finBeat} -28 ${42+4*motion+finBeat}L-18 36Z`,'#ff874d',mint,2.3);
    shape(`M22 18Q38 ${26-6*motion-finBeat} 28 ${42-4*motion-finBeat}L18 36Z`,'#ff874d',mint,2.3);
    const pipe='M-19 -62Q0 -72 19 -62C24 -28 28 2 24 24L19 62Q0 72 -19 62L-24 24C-28 2 -24 -28 -19 -62Z';
    shape(pipe,enamel(-10,-28,96),mint,3.2);
    layer(pipe,()=>{
      shape('M4 -74H30V74H4Z','#0d5c4e38',null);
      shape('M-7 -68H7V68H-7Z','#fff9d6b0',null);
      icing('M-14 -50Q-18 0 -14 50',3.4);
    });
    box(-24,-63,48,11,5,gradient(-24,0,24,0,'#fff7b8','#ffa820','#ffe97d','#d97b1c'),mint,2.4);
    box(-24,52,48,11,5,gradient(-24,0,24,0,'#fff7b8','#ffa820','#ffe97d','#d97b1c'),mint,2.4);
    disk(0,-64,17,5,'#196e68',mint,2);
    if(awake||surge>.08)shape(`M-8 -64Q0 ${-78-6*motion-18*surge} 8 -64Z`,'#a8faff',mint,1.8);
    if(action>.1){
      for(let i=0;i<4;i++){
        const f=clamp((travel-.2-i*.09)*2);
        if(f>0&&f<1)bubble((i-1.5)*11*f,-66-24*f,(4-i*.4)*Math.sin(Math.PI*f));
      }
    }
  });
  at(80,79+slide*.65,rock*.35,1,()=>{
    p.translate(-80,-79);
    shape('M49 79C49 55 111 55 111 79C111 103 49 103 49 79Z',glaze(73,69,36,white,'#fbfff2','#d7ffd8','#8df0ad'),mint,2.5);
    icing('M60 66Q72 58 88 61',2.7);spot(96,65,3.5,1.8,24);
    portrait(80,79,.74,-6,'cat');dress([78,57,.63,-6],[82,101,.63,-6]);
  });
}

// 双轨缆车 | Num = | 上面的缆车和下面的轨道，刚好凑成等号。 | 两条线，刚刚好。
function cap_NumEq(){
  const pull=Math.sin(Math.PI*clamp(travel/.17));
  const glide=Math.sin(Math.PI*2*clamp((travel-.14)/.68))*action;
  const carX=-10*pull+18*glide+swing*.65;
  const trackX=6*pull-11*glide-swing*.35;
  const carY=-3*lift+thump*2;
  const cableSag=3*action+thump*2;
  const meet=smooth((travel-.24)/.24)*(1-smooth((travel-.62)/.24));
  line(`M10 34Q80 ${34+cableSag} 150 34`,navy,2.4);
  mirror(()=>{
    line(`M${46+carX} ${78+carY}L${46+trackX} 101`,plum,5.2);
    line(`M${46+carX} ${78+carY}L${46+trackX} 101`,brass,2);
  });
  at(carX,carY,0,1,()=>{
    mirror(()=>{
      box(24,30,14,12,4,brass,plum,2);dot(31,34,3,snow,plum,1.4);
      line(`M22 44L${15-4*motion-4*action} ${30-6*motion-4*action}`,plum,3.2);
      dot(15-4*motion-4*action,28-6*motion-4*action,4.4,honey,plum,1.8);
    });
    const topBar='M22 41H138Q149 41 149 60Q149 80 138 80H22Q11 80 11 60Q11 41 22 41Z';
    shape(topBar,enamel(56,42,102),plum,3.1);
    layer(topBar,()=>{
      shape('M8 67H152V84H8Z','#6e123342',null);
      line('M12 71H148',brass,3.6);
      icing('M24 46H134',3);
    });
    mirror(()=>{box(19,50,18,17,5,'#d9f7ff',plum,2.1);});
    box(43,46,74,31,11,glaze(74,56,44,white,snow,'#fff2db'),plum,2.4);
    portrait(80,62,.72,0,'lucky');dress([80,40,.63,0],[80,84,.63,0]);
  });
  at(trackX,0,0,1,()=>{
    const botBar='M22 99H138Q149 99 149 117Q149 135 138 135H22Q11 135 11 117Q11 99 22 99Z';
    shape(botBar,enamel(56,100,102),plum,3.1);
    layer(botBar,()=>{
      shape('M8 122H152V139H8Z','#5c102d48',null);
      box(18,111,124,11,5,'#3d2445',plum,2);
      icing('M24 104H134',2.8);
    });
    mirror(()=>{
      at(38+16*motion+28*meet+thump*3,116.5,0,1,()=>{box(-12,-7,24,14,5,fade(-7,7,'#fff6b0','#ffa822','#d47418'),plum,2.1);dot(0,0,3.6,honey,plum,1.5);});
      dot(18,116.5,4.2,honey,plum,1.7);
    });
    if(meet>.55)gleam(80,116.5,(meet-.55)*1.7,honey,plum);
  });
}

// 珍珠潜水员 | Num . | 小数点变成一颗潜水珠，吐着泡泡往下潜。 | 咕噜，海底见！
function cap_NumDot(){
  const bob=Math.sin(Math.PI*clamp(travel/.18));
  const dive=smooth((travel-.16)/.32)*(1-smooth((travel-.74)/.26));
  const dy=-8*bob+17*dive-4*lift+thump*4;
  const roll=8*Math.sin(Math.PI*2*clamp((travel-.16)/.64))*action+swing*.45;
  const kick=travel>0&&travel<1?38*Math.sin(travel*Math.PI*7):0;
  at(80,86+dy,roll,1,()=>{
    p.translate(-80,-86);
    line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,navy,8.5);
    line(`M114 48Q134 44 134 ${27-5*motion}Q134 ${20-5*motion} 127 ${20-5*motion}`,brass,4.2);
    bubble(124,15-3*motion,3.2+motion);bubble(142,29-8*motion,4.2+1.4*motion);
    mirror(()=>{
      at(30,104,16-34*motion+kick+18*lift,1,()=>{shape('M2 -7Q-14 -12 -18 2Q-12 13 4 7Z',fade(-10,11,'#ffc299','#ff786e'),navy,2.5);icing('M-11 -3L-4 -4',2);});
      at(61,134,-kick*.35,1,()=>{p.translate(-61,-134);box(50,127,23,14,7,brass,navy,2.5);});
    });
    const hull='M30 86C30 53 51 36 80 36C109 36 130 53 130 86C130 119 109 136 80 136C51 136 30 119 30 86Z';
    shape(hull,enamel(62,58,82),navy,3.3);
    layer(hull,()=>{
      shape('M24 106Q80 124 136 106V142H24Z','#163b6345',null);
      shape('M34 62Q58 38 96 42Q68 48 48 76Z','#ffffff6e',null);
      icing('M40 66Q52 44 76 42',3.6);
      spot(96,46,5.5,2.5,22);
    });
    if(dive>.08)dot(80,86,39+8*dive,null,'#a8f8ff',2.2*dive);
    dot(80,86,37,brass,navy,2.7);
    for(const a of [0,45,90,135,180,225,270,315])at(80,86,a,1,()=>dot(33.5,0,1.9,snow,navy,1.1));
    dot(80,86,29.5,glaze(71,74,34,white,'#f7ffff','#dcf8ff','#9ee6f7'),navy,2.4);
    icing('M58 75Q65 62 82 61',3);spot(93,66,4,2,28);
    if(awake)bubble(22,68-12*motion,3.8+1.5*motion);
    portrait(80,85,.77,0,'fish');dress([80,62,.65,0],[80,107,.65,0]);
  });
  if(action>.08){
    for(let i=0;i<5;i++){
      const f=clamp((travel-.15-i*.09)*1.9);
      if(f>0&&f<1)bubble(127+6*Math.sin(6*f+i),20+dy-44*f,(5.2-i*.5)*Math.sin(Math.PI*f));
    }
  }
}

// 回车吊梯 | Num ↵ | 货梯在底部向左一拐，弯成回车箭头。 | 叮，货物送到！
function cap_NumEnter(){
  const hoist=Math.sin(Math.PI*clamp(travel/.16));
  const dropHook=smooth((travel-.14)/.22)*(1-smooth((travel-.46)/.2));
  const liftCargo=smooth((travel-.42)/.2)*(1-smooth((travel-.74)/.24));
  const hy=64-16*motion-14*hoist+24*dropHook-10*liftCargo+5*lift+thump*4;
  const hookSwing=6*motion+swing*1.05+7*Math.sin(Math.PI*2*clamp((travel-.2)/.6))*action;
  const bodyTilt=2.5*hoist-3*liftCargo+swing*.2;
  const ring=smooth((travel-.58)/.14)*(1-smooth((travel-.74)/.22));
  at(80,80+thump*2,bodyTilt,1,()=>{
    p.translate(-80,-80);
    line('M42 33L65 48',cocoa,4.2);line('M42 33L65 48',brass,1.8);
    box(26,23,44,10,5,brass,cocoa,2.3);
    at(34,28,hy*5-320,1,()=>{dot(0,0,4.2,honey,cocoa,1.7);if(action>.05)line('M-2 0H2',cocoa,1.3);});
    line(`M34 32V${hy-6}`,cocoa,3);
    at(34,hy,hookSwing,1,()=>{
      const gold=fade(-8,14,'#fff7b8','#ffa61e','#d97518');
      box(-6,-8,12,9,3,gold,cocoa,2);
      line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',cocoa,5.2);
      line('M0 1V6C0 14 -10 15 -10 8Q-10 4 -6 5',gold,2.4);
      if(travel>.2&&travel<.84){
        const k=smooth((travel-.2)/.12)*(1-smooth((travel-.72)/.12));
        at(-3,21,0,k,()=>{box(-9,-7,18,14,3,fade(-7,7,'#ffe49e','#f28b30'),cocoa,2);line('M-8 0H8M0 -6V6',honey,1.8);});
      }
    });
    const body='M72 18Q100 13 128 18Q136 22 135 42V118Q135 134 114 134H54V142Q54 147 47 143L15 119Q10 114 15 109L47 85Q54 81 54 86V95H65V42Q64 22 72 18Z';
    shape(body,enamel(82,42,108),cocoa,3.2);
    layer(body,()=>{
      shape('M10 120H142V150H10Z','#7a2f153d',null);
      for(const sx of [68,84,100,116])shape(`M${sx} 118H${sx+8}L${sx-2} 138H${sx-10}Z`,navy,null);
      icing('M74 23Q100 18 124 23M22 113L46 93',3.1);
    });
    line('M127 42V106',cocoa,2.4);
    if(ring>.05)dot(37,114,6+12*ring,null,'#7ffff0',2.2*ring);
    dot(37,114,5.5+1.5*ring,glaze(35,112,7,white,'#b8fff5','#35d6c5'),navy,1.8);
    if(ring>.25){gleam(20,79,ring*.7,honey,cocoa);gleam(48,75,ring*.55,honey,cocoa);}
    box(73,46,52,47,15,glaze(92,60,42,white,snow,'#fff2c9'),cocoa,2.5);
    icing('M80 54Q96 48 112 52',2.5);spot(117,57,3.2,1.6,25);
    portrait(99,70,.74,0,'');dress([99,48,.63,0],[99,92,.63,0]);
  });
}

function extraHats(){
  if(hat==='cowboy'){
    const crown='M53 42L58 17Q62 11 72 13Q80 16 88 13Q98 11 102 17L107 42Q80 46 53 42Z';
    const brim='M35 37Q52 46 80 46Q108 46 125 37Q127 45 117 49Q98 52 80 52Q62 52 43 49Q33 45 35 37Z';
    shape('M35 37Q52 33 80 35Q108 33 125 37Q108 47 80 47Q52 47 35 37Z',fade(34,47,'#8f4a2d','#5e2d20'),cocoa,2.4);
    shape(crown,fade(11,45,'#f7ca8c','#c97840','#7a3c26'),cocoa,2.5);
    layer(crown,()=>{
      shape('M64 13Q68 25 65 34Q60 26 60 15ZM96 13Q92 25 95 34Q100 26 100 15Z','#5e281a52',null);
      icing('M61 21Q63 14 71 15M90 15Q97 14 99 20',2.5);
      spot(66,24,4,2,-30);
    });
    const band='M54 33Q80 38 106 33L107 42Q80 46 53 42Z';
    shape(band,fade(33,46,thread,cloth,shade),ink,2.2);
    line('M57 38Q65 40 71 40M89 40Q95 40 103 38',snow,1.7);
    box(73,35,14,10,3,brass,cocoa,2);
    box(76,37.5,8,5,1.5,shade,cocoa,1.4);
    line('M75 40H80',brass,1.8);
    dot(76,37,1.4,white,null);
    shape(brim,fade(37,52,'#f2b974','#bf6d39','#783b26'),cocoa,2.5);
    layer(brim,()=>{
      line('M37 42Q58 49 80 49Q102 49 123 42',cloth,2.2);
      icing('M43 46Q64 50 93 49',2.4);
      spot(44,42,4.5,1.7,18);
      spot(116,42,4.5,1.7,-18);
    });
    return true;
  }
  if(hat==='wizard'){
    const brim='M35 46Q48 38 80 39Q112 38 125 46Q114 52 80 52Q46 52 35 46Z';
    const cone='M51 44Q59 22 81 10Q99 6 115 15Q104 16 98 24Q104 33 109 44Q80 48 51 44Z';
    shape(brim,fade(39,52,cloth,shade,ink),ink,2.5);
    line('M42 48Q74 51 106 49',shine,2.2);
    shape(cone,fade(8,47,thread,cloth,shade),ink,2.5);
    layer(cone,()=>{
      shape('M88 11Q98 16 98 25Q105 18 114 15Q100 6 88 11Z','#1d133845',null);
      shape('M74 20C67 20 65 29 72 32C75 33 78 32 79 30C74 31 70 28 71 23C71.5 21.5 72.5 20.5 74 20Z',brass,null);
      star(89,22,.46,fade(-10,10,'#fff5a0',honey,'#d9781e'),cocoa);
      dot(66,31,1.6,honey,null);
      dot(96,33,1.5,snow,null);
      icing('M60 35Q66 21 82 13',2.7);
      spot(77,15,4,1.7,-24);
    });
    shape('M52 37Q80 42 108 37L109 44Q80 48 51 44Z',fade(37,48,'#fff49e',honey,'#c4681c'),cocoa,2.1);
    shape('M80 38L85 43L80 48L75 43Z',thread,shade,1.8);
    dot(79,41.5,1.4,white,null);
    gleam(119,13,.46,'#fff49e',cocoa);
    return true;
  }
  if(hat==='bucket'){
    const brim='M51 35Q80 39 109 35L124 46Q110 52 80 52Q50 52 36 46Z';
    const crown='M51 36L56 18Q80 13 104 18L109 36Q80 40 51 36Z';
    disk(80,48,40,4.2,shade,ink,2);
    shape(brim,fade(35,52,cloth,shade),ink,2.5);
    layer(brim,()=>{
      line('M46 42Q80 46 114 42',thread,1.5);
      line('M40 46Q80 50 120 46',snow,1.4);
      icing('M46 47Q68 50 96 49',2.2);
    });
    shape(crown,fade(14,39,thread,cloth,shade),ink,2.5);
    layer(crown,()=>{
      line('M59 20Q80 16 101 20',shade,1.6);
      icing('M60 25Q64 18 79 17',2.6);
      spot(71,21,4.5,1.8,-10);
    });
    shape('M52 30Q80 34 108 30L109 36Q80 40 51 36Z',fade(30,39,snow,'#ead8aa','#bda06b'),cocoa,2);
    for(const x of [61,74,87])box(x,31.5,4.5,5.5,1.5,cloth,ink,1.4);
    for(const x of [65,73]){dot(x,25,2.4,brass,cocoa,1.4);dot(x,25,1,ink,null)}
    at(103,33,18,1,()=>{
      shape('M2 1Q10 -5 12 2Q8 7 2 3Z','#40e3cc',mint,1.5);
      shape('M1 2Q9 1 11 7Q5 9 1 4Z',honey,cocoa,1.4);
      dot(-2,0,4.6,fade(-4,5,'#ff5c54','#ff5c54',snow,'#dce4f0'),ink,1.8);
      dot(-3.5,-1.5,1.4,white,null);
      line('M-6 2Q-11 8 -6 10Q-2 10 -3 6',snow,1.8);
    });
    return true;
  }
  if(hat==='chef'){
    const puff='M51 38C40 31 42 15 56 17C59 7 75 7 80 13C85 7 101 7 104 17C118 15 120 31 109 38Z';
    const band='M52 35Q80 39 108 35L106 50Q80 53 54 50Z';
    shape(puff,glaze(69,17,44,white,snow,'#e9f0fa','#c3d0e8'),ink,2.5);
    layer(puff,()=>{
      shape('M46 31Q64 36 80 33Q96 36 114 31L112 41H48Z','#b6c4e06e',null);
      line('M64 35Q63 24 67 18M80 36V18M96 35Q97 24 93 18','#9fb0d1',2);
      icing('M50 26Q49 18 58 19M63 14Q69 10 75 14M87 12Q94 10 99 15',2.6);
      spot(68,14,4.2,2,-16,white);
    });
    shape(band,fade(35,53,thread,cloth,shade),ink,2.4);
    layer(band,()=>{
      line('M53 38Q80 42 107 38',snow,2.2);
      line('M54 48Q80 51 106 48',thread,1.8);
      line('M66 39V49M94 39V49',shade,1.4);
      icing('M57 42Q71 44 86 43',2);
    });
    dot(60,44,2.8,brass,cocoa,1.5);
    dot(59.3,43.3,1,white,null);
    return true;
  }
  if(hat==='aviator'){
    const dome='M46 46Q45 16 80 15Q115 16 114 46Q80 42 46 46Z';
    mirror(()=>{
      shape('M49 34Q39 37 39 48Q41 53 48 51L54 43Z',fade(34,52,thread,cloth,shade),ink,2.3);
      line('M43 49Q46 51 50 47',snow,2.2);
      dot(45,45,2.4,brass,cocoa,1.5);
    });
    shape(dome,fade(15,46,thread,cloth,shade),ink,2.5);
    layer(dome,()=>{
      shape('M75 15H85V44H75Z',fade(15,44,'#a8613b','#6b3826'),cocoa,1.8);
      line('M80 18V42','#ffdba1',1.4);
      icing('M54 27Q59 19 71 18',2.5);
      spot(63,22,4,1.8,-22);
    });
    shape('M47 44Q64 41 80 42Q96 41 113 44Q112 50 104 49Q92 47 80 48Q68 47 56 49Q48 50 47 44Z',fade(41,50,white,snow,'#e8d4b5'),cocoa,2.1);
    line('M46 31H54M106 31H114',cocoa,4.2);
    line('M76 31Q80 29 84 31',cocoa,3.2);
    for(const x of [65,95]){
      disk(x,31,12.5,8.4,brass,cocoa,2.3);
      disk(x,31,9.5,5.8,fade(25,37,'#e8ffff','#66d2f5','#2c649c'),ink,1.8);
      line(`M${x-6} 31l4 -4M${x-1} 33l5 -5`,white,1.8);
      spot(x-4,28.5,2.3,1.2,-25,white);
    }
    return true;
  }
  return false;
}

function extraEyes(){
  if(eyes==='heart'){
    line('M75 74Q80 70 85 74M40 71H47M113 71H120',shade,2.8);
    const outer='M0 -9C-6 -16 -17 -12 -16 -2C-16 6 -7 11 0 14C7 11 16 6 16 -2C17 -12 6 -16 0 -9Z';
    const inner='M0 -5.5C-4.5 -11 -12 -8.5 -11.5 -1.5C-11.5 4.2 -5 8 0 10.2C5 8 11.5 4.2 11.5 -1.5C12 -8.5 4.5 -11 0 -5.5Z';
    for(const x of [61,99]){
      at(x,76,0,1,()=>{
        shape(outer,fade(-14,14,thread,cloth,shade),ink,2.2);
        shape(inner,fade(-10,11,'#ffd9ee9e','#ff6ea85c','#b0489448'),shade,1.7);
        icing('M-13 -4C-12 -10 -7 -11 -3 -8',2);
        line('M-8 -1L-3 -6M-5 3L1 -3',white,1.9);
        spot(-6,-5,2.4,1.2,-30,white);
      });
    }
    dot(47,69,1.8,brass,ink,1.1);
    dot(113,69,1.8,brass,ink,1.1);
    return true;
  }
  if(eyes==='goggles'){
    const chassis='M44 74C44 63 55 62 80 62C105 62 116 63 116 74C116 86 108 90 97 90C89 90 85 83 80 83C75 83 71 90 63 90C52 90 44 86 44 74Z';
    const visor='M49 74C49 67 57 66 80 66C103 66 111 67 111 74C111 82 105 86 96 86C89 86 85 79.5 80 79.5C75 79.5 71 86 64 86C55 86 49 82 49 74Z';
    box(40,70,7,12,2.5,shade,ink,2);
    box(113,70,7,12,2.5,shade,ink,2);
    line('M42 72v8M118 72v8',brass,1.8);
    shape(chassis,fade(62,90,thread,cloth,shade),ink,2.4);
    for(const x of [66,80,94])line(`M${x-3} 64H${x+3}`,ink,2);
    shape(visor,gradient(49,66,111,86,'#fff4a3b8','#ff8569b8','#7d57e8b8','#29d5f5b8'),ink,2.2);
    layer(visor,()=>{
      shape('M51 86L66 64H74L59 86ZM85 86L100 64H106L91 86Z','#ffffff54',null);
      line('M53 77L62 68M89 77L98 68',white,2.1);
      spot(58,70,4,1.6,-25,white);
      spot(96,70,4,1.6,-25,white);
    });
    icing('M50 65Q65 63 80 63.5',2.2);
    return true;
  }
  if(eyes==='half'){
    line('M75 73Q80 69 85 73M40 70H46M114 70H120','#b87a24',2.4);
    line('M76 72.5Q80 69.5 84 72.5','#ffe98f',1.2);
    for(const x of [61,99]){
      const s=x<80?-1:1;
      at(x,76,0,1,()=>{
        shape('M-13.5 -3Q-13.5 11 0 11Q13.5 11 13.5 -3L12.5 -7Q0 -9 -12.5 -7Z',fade(-8,11,'#ffffff42','#9ce3ff54','#6bb8ed38'),null);
        line('M-13.5 -2Q-13.5 11 0 11Q13.5 11 13.5 -2','#b87a24',2.2);
        line('M-12.5 2Q-8 9.5 0 9.8','#ffe98f',1.1);
        const brow=s<0
          ?'M-16 -2C-16 -10 -7 -12 1 -11C8 -10.5 14 -8 14 -3Q13 -1 11 -2C6 -6 -7 -6 -13 -1.5Q-15 -0.5 -16 -2Z'
          :'M16 -2C16 -10 7 -12 -1 -11C-8 -10.5 -14 -8 -14 -3Q-13 -1 -11 -2C-6 -6 7 -6 13 -1.5Q15 -0.5 16 -2Z';
        shape(brow,fade(-12,-1,thread,cloth,shade),ink,2);
        icing(s<0?'M-12 -6Q-5 -9 4 -8.5':'M-4 -8.5Q5 -9 12 -6',1.8);
        dot(s*12.5,-5,1.4,'#ffdf73',null);
        line('M-8 1L-3 -4M-4 4L0 0',white,1.8);
      });
    }
    dot(76,77,1.5,snow,ink,1);
    dot(84,77,1.5,snow,ink,1);
    return true;
  }
  if(eyes==='pixel'){
    const frame='M41 67H119V72H114V81H110V85H88V81H84V73H76V81H72V85H50V81H46V72H41Z';
    shape(frame,fade(67,85,thread,cloth,shade),ink,2.2);
    box(43,68.2,12,2.2,.4,shine,null);
    box(86,68.2,14,2.2,.4,shine,null);
    for(const x of [61,99]){
      const l=x-12;
      shape(`M${l} 71H${l+24}V79H${l+21}V82H${l+3}V79H${l}Z`,fade(71,82,'#343d6e','#1a1b36','#0f0f21'),ink,1.6);
      box(l+3,72.5,3.5,3.5,.3,white,null);
      box(l+6.5,76,3.5,3.5,.3,'#c8f5ff',null);
      box(l+10,72.5,3.5,3.5,.3,'#a0e2ff99',null);
    }
    return true;
  }
  if(eyes==='pilot'){
    line('M41 70H45M115 70H119M75 73Q80 70 85 73','#b87a24',2.5);
    line('M76 72.5Q80 70 84 72.5','#ffe98f',1.1);
    box(67,64,26,4.8,2.2,fade(64,69,thread,cloth,shade),ink,1.9);
    icing('M70 65.8H86',1.5);
    const left='M46 70C47 65 65 65 75 70C76 76 73 84 66 87C57 90 46 86 45 77Z';
    const right='M114 70C113 65 95 65 85 70C84 76 87 84 94 87C103 90 114 86 115 77Z';
    for(const [d,x] of [[left,61],[right,99]]){
      shape(d,fade(66,89,thread,cloth,shade,'#181833'),'#9c651c',2.7);
      shape(d,null,'#ffe885',1.1);
      layer(d,()=>{
        shape(`M${x-17} 79Q${x} 75 ${x+17} 79V91H${x-17}Z`,'#16183075',null);
        shape(`M${x-14} 75L${x-3} 65H${x+3}L${x-8} 77Z`,'#ffffff4a',null);
        line(`M${x-9} 75l5 -5M${x-4} 78l6 -6`,white,1.8);
        spot(x-6,71,3.5,1.5,-24,white);
      });
    }
    dot(76,76.5,1.5,snow,ink,1);
    dot(84,76.5,1.5,snow,ink,1);
    return true;
  }
  return false;
}

function extraNeck(){
  if(neck==='bell'){
    const collar='M37 97Q80 106 123 97Q129 102 122 109Q80 116 38 109Q31 102 37 97Z';
    shape(collar,fade(97,114,thread,cloth,shade),ink,2.3);
    layer(collar,()=>{
      line('M41 103Q80 110 119 103',snow,1.5);
      icing('M43 100Q68 105 95 103',2);
    });
    shape('M80 109Q66 104 65 113Q72 117 80 112Q88 117 95 113Q94 104 80 109Z',fade(106,116,thread,cloth,shade),ink,1.9);
    dot(80,113,3.2,brass,cocoa,1.7);
    dot(80,124,10.5,glaze(76,120,13,'#fffee0','#ffe466','#f09c22','#964d19'),cocoa,2.3);
    line('M70 123Q80 126 90 123',cocoa,2);
    line('M71 121.3Q80 124 89 121.3','#fff6a8',1.5);
    line('M75 128Q80 130 85 128',cocoa,2.2);
    dot(80,127.5,2.4,cocoa,null);
    spot(76,119,3.4,1.9,-30,white);
    gleam(65,122,.38,'#fff49e',cocoa);
    gleam(95,120,.32,white,cocoa);
    return true;
  }
  if(neck==='phones'){
    const band='M40 107Q44 96 80 96Q116 96 120 107Q118 113 111 112Q109 104 80 104Q51 104 49 112Q42 113 40 107Z';
    shape(band,fade(96,113,thread,cloth,shade),ink,2.3);
    layer(band,()=>{
      line('M52 100Q80 98 108 100',shine,2.2);
      line('M66 96V104M94 96V104',shade,1.5);
    });
    mirror(n=>{
      box(43,108,7,9,2.5,fade(108,117,'#eff5ff','#97a6c2','#53607a'),ink,1.8);
      at(50,121,-20,1,()=>{
        disk(5,0,7.5,12.5,fade(-12,12,'#5e587a','#332f4a',ink),ink,2.2);
        line('M5 -8Q8 0 5 8','#7f799e',1.6);
        const cup='M-11 -11C-15 -4 -15 4 -11 11C-3 14 4 12 6 9V-9C4 -12 -3 -14 -11 -11Z';
        shape(cup,fade(-12,12,thread,cloth,shade),ink,2.3);
        disk(-4,0,5.2,7.8,null,fade(-8,8,'#fff7b0',honey,'#c9781c'),1.8);
        dot(-4,0,2.7,n?cloth:thread,ink,1.4);
        icing('M-11 -7Q-13 0 -11 7',2);
        spot(-6,-5,2.6,1.3,-25,white);
      });
    });
    return true;
  }
  if(neck==='watch'){
    const ribbon='M39 96Q80 111 121 96Q125 100 119 104Q80 117 41 104Q35 100 39 96Z';
    shape(ribbon,fade(96,114,thread,cloth,shade),ink,2.2);
    icing('M45 101Q72 109 98 106',1.9);
    line('M47 105Q80 116 113 105',cocoa,3);
    line('M47 105Q80 116 113 105',honey,1.4);
    shape('M80 105Q66 100 66 109Q73 113 80 108Q87 113 94 109Q94 100 80 105Z',fade(102,112,thread,cloth,shade),ink,1.9);
    dot(80,108.5,2.8,null,cocoa,2.8);
    dot(80,108.5,2.8,null,honey,1.3);
    box(77.5,109.5,5,3.5,1.4,fade(109,113,'#fff8b5',honey,'#c4721c'),cocoa,1.5);
    dot(80,123.5,11.5,glaze(76,119.5,14.5,'#fffde0','#ffd559','#d98a22','#7d4418'),cocoa,2.3);
    dot(80,123.5,9.3,null,cloth,1.4);
    dot(80,123.5,8.2,fade(115,132,white,snow,'#e6dfd0'),'#996024',1.4);
    for(const [x,y] of [[80,117.2],[86.3,123.5],[80,129.8],[73.7,123.5]])dot(x,y,1.1,shade,null);
    line('M80 123.5L75.7 119.5M80 123.5L84.6 118.6',ink,1.8);
    dot(80,123.5,1.6,cloth,null);
    icing('M74 119.5Q77 115.5 83 116.5',1.9);
    gleam(94.5,117.5,.4,white,cocoa);
    return true;
  }
  if(neck==='longtie'){
    shape('M42 96Q62 100 78 103L65 113Q51 109 42 96ZM118 96Q98 100 82 103L95 113Q109 109 118 96Z',fade(96,113,white,snow,'#d6e1f2'),ink,2.2);
    line('M49 100L64 109M111 100L96 109','#b5c4de',1.5);
    const blade='M75 107H85L89 127L80 135L71 127Z';
    shape(blade,fade(107,135,thread,cloth,shade),ink,2.2);
    layer(blade,()=>{
      line('M71 114L87 109M70 122L89 116M71 130L89 124',snow,2.4);
      line('M71 118L88 113M70 126L89 120',shade,2);
      icing('M75 111L74 126',2);
    });
    box(73,117.5,14.5,3.6,1.5,gradient(73,117,88,121,'#fff9bd',honey,'#fff299','#d48220'),cocoa,1.4);
    line('M75 119H84',white,1);
    line('M80 109V113',shade,2);
    shape('M73 100Q80 98 87 100L85 109Q80 111 75 109Z',fade(99,110,thread,cloth,shade),ink,2.2);
    spot(78,103,2.6,1.3,-18,white);
    return true;
  }
  if(neck==='wreath'){
    line('M41 103Q80 121 119 103',mint,4.5);
    const leaf=(x,y,deg,k=1)=>at(x,y,deg,k,()=>{
      shape('M0 0Q-6 -7 0 -14Q6 -7 0 0Z',fade(-14,0,'#d0ff8f','#35c278','#13785d'),mint,1.7);
      line('M0 -2V-10','#e8ffbd',1.2);
    });
    for(const [x,y,a,k] of [
      [44,105,-62,.78],[51,109,-122,.82],[64,114,-145,.88],[75,118,-156,.92],
      [85,118,156,.92],[96,114,145,.88],[109,109,122,.82],[116,105,62,.78]
    ])leaf(x,y,a,k);
    const bloom=(x,y,k,dyed)=>at(x,y,0,k,()=>{
      const fill=dyed?glaze(0,-4,8,thread,cloth,shade):glaze(0,-4,8,white,snow,'#ffc7dc');
      const rim=dyed?ink:plum;
      for(let i=0;i<5;i++)at(0,0,72*i,1,()=>disk(0,-5.3,3.7,4.8,fill,rim,1.7));
      dot(0,0,3.6,fade(-3,3,'#fff79e',honey,'#d9781e'),cocoa,1.4);
      dot(-1,-1,1.1,white,null);
    });
    for(const [x,y,k,d] of [[44,104,.82,1],[116,104,.82,1],[61,112,.9,0],[99,112,.9,0],[80,116,1.02,1]])
      bloom(x,y,k,d);
    for(const [x,y,c] of [[52,106,honey],[108,106,honey],[70,118,thread],[90,118,thread]])
      dot(x,y,2,c,ink,1.1);
    gleam(68,126,.35,white,mint);
    gleam(92,126,.35,white,mint);
    return true;
  }
  return false;
}

 function headwear(){
   extraHats();
   const yarn=fade(16,55,thread,cloth,shade);
   if(hat==='beret')at(80,40,-11,1,()=>{
     box(-3,-30,8,14,4,shade);
     shape('M-37 8Q-54 -6 -33 -15Q-5 -27 25 -20Q48 -13 32 5Z',fade(-24,11,thread,cloth,shade));
     box(-35,3,68,9,4,shade,ink,2);
     line('M-32 -7Q-23 -14 -8 -16',shine,2.5);star(19,-6,.72,brass);
   });
   if(hat==='wool'){
     shape('M44 44Q43 15 80 14Q117 15 116 44Z',yarn);
     line('M58 42Q58 26 74 17M80 40V21M102 42Q101 26 87 17',shade,2);
     box(40,37,80,16,7,fade(36,53,thread,cloth));
     for(let i=49;i<115;i+=7)line('M'+i+' 41v7',shade,1.45);
     dot(80,13,9.2,snow);dot(77,11,3,white,null);
   }
   if(hat==='cap'){
     shape('M43 47Q44 18 78 17Q112 17 115 47Z',yarn);
     line('M62 44Q63 29 80 18Q98 28 98 44',shade,2);
     box(74,14,12,6,3,thread,ink,2);
     shape('M42 46Q86 40 123 47Q136 53 116 57Q96 59 42 49Z',cloth);
     star(80,33,.81,white,shade);
   }
   if(hat==='bow')at(101,43,14,1,()=>{
     shape('M0 -4Q-34 -35 -29 -3Q-32 24 0 6Q36 23 27 -5Q30 -33 0 -4Z',fade(-18,13,thread,cloth,shade));
     line('M-18 -7L-6 0L-18 5M18 -7L6 0L18 5',shade,2);
     dot(0,0,8,thread,ink,2.2);dot(-2,-3,2,white,null);
   });
   if(hat==='crown'){
     shape('M52 47L45 17L65 31L80 12L95 31L115 17L108 47Z',brass,'#713d26',2.6);
     for(const [x,y] of [[45,17],[80,12],[115,17]])dot(x,y,4.5,honey,'#713d26',2);
     box(51,41,58,10,5,brass,'#713d26',2);
     shape('M80 25L87 34L80 43L73 34Z',cloth,shade,2);dot(79,32,2,snow,null);
   }
 }
 function scarf(){
   extraNeck();
   if(neck==='knit'||neck==='leaf'){
     if(neck==='knit'){
       pivot(110,107,swing*1.8-12*lift-10*beat);
       shape('M105 106Q107 119 114 137L135 129L117 103Z',fade(102,134,shade,cloth),ink,2.2);
       line('M114 129L129 123M112 123L125 118',snow,2.7);
       for(let x=0;x<5;x++)line('M'+(115+4*x)+' '+(136-1.5*x)+'l1.5 3',shade,2.2);
       p.restore();
     }
     shape('M38 96Q80 103 122 96Q133 99 123 110Q80 115 37 110Q27 100 38 96Z',fade(96,112,thread,cloth,shade),ink,2.2);
     line('M40 100Q66 105 93 103',shine,1.8);
     if(neck==='leaf'){
       shape('M111 107Q85 112 88 95Q108 91 111 107Q113 89 130 94Q133 110 111 107Z',fade(91,112,'#cbff9c','#31bd79'),'#075652',2);
       dot(111,108,5,brass,ink,1.8);
     }else{
       for(const x of [47,52,95,100])line('M'+x+' 101l-1 8',snow,2.3);
       dot(111,106,8,brass,'#673d24',1.9);line('M109 108H113M111 108V111','#70401d',1.6);
     }
   }
   if(neck==='tie'||neck==='sailor'){
     if(neck==='sailor'){
       shape('M37 95L76 104L58 120ZM123 95L84 104L102 120Z',cloth,ink,2.2);
       line('M47 101L59 114L70 106M113 101L101 114L90 106',white,2);
     }
     at(80,106,0,neck==='tie'?.82:.57,()=>{
       shape('M0 -4Q-32 -24 -26 -1Q-33 24 0 5Q33 24 26 -1Q32 -24 0 -4Z',fade(-12,12,thread,cloth,shade));
       box(-6,-7,12,14,4,thread,ink,2);
     });
   }
   if(neck==='camera'){
     line('M40 92Q45 109 64 112L113 112Q121 109 122 95',ink,3);
     at(116,113,-9,1,()=>{
       box(-8,-15,14,6,2,cloth,ink,2);
       box(-19,-11,38,25,6,fade(-11,13,thread,cloth,shade),ink,2);
       box(-15,-8,7,4,1,white,null);dot(2,1,10,brass,ink,1.7);dot(2,1,7,'#345ca0',ink,1.9);dot(0,-1,3,'#d1fbff',null);
     });
   }
 }
 function eyewear(){
   if(['heart','goggles','half','pixel','pilot'].includes(eyes))return extraEyes();
   const rim=eyes==='sun'?ink:shade;
   if(eyes==='none')return;
   if(eyes!=='monocle')line('M75 76Q80 72 85 76M39 73H46M114 73H121',rim,3);
   else line('M112 80Q120 88 117 103Q130 104 126 89','#be8d25',1.8);
   for(const x of eyes==='monocle'?[99]:[61,99]){
     const lens=eyes==='sun'?fade(66,89,'#455d8c','#121e36'):'#84d4ff36';
     if(eyes==='round'||eyes==='monocle'){
       dot(x,76,14.6,lens,eyes==='monocle'?'#a86820':rim,3.5);
       if(eyes==='monocle')dot(x,76,14.4,null,'#ffe486',1.4);
     }else if(eyes==='star')star(x,76,1.53,'#ffd56878',shade);
     else box(x-15,65,30,23,eyes==='sun'?9:6,lens,rim,3.4);
     line('M'+(x-9)+' 73l4 -4',white,2.1);
     if(eyes==='sun')line('M'+(x-5)+' 76l6 -6','#b9edff',1.8);
   }
 }
 if(piece){
   const [x,y,k,drawPiece]={hat:[hat==='bow'?101:80,hat==='bow'?42:32,1.54,headwear],eyes:[80,78,1.59,eyewear],neck:[80,112,1.29,scarf]}[piece];
   at(80,80,0,k,()=>{p.translate(-x,-y);drawPiece()});return;
 }

 const draw={
  A:summit,
  B:bumble,
  C:crescent,
  D:cap_D,
  E:cap_E,
  F:cap_F,
  G:cap_G,
  H:cap_H,
  I:cap_I,
  J:cap_J,
  K:cap_K,
  L:cap_L,
  M:cap_M,
  N:cap_N,
  O:cap_O,
  P:cap_P,
  Q:cap_Q,
  R:cap_R,
  S:squiggle,
  T:cap_T,
  U:cap_U,
  V:cap_V,
  W:cap_W,
  X:cap_X,
  Y:cap_Y,
  Z:cap_Z,
  Digit0:cap_Digit0,
  Digit1:cap_Digit1,
  Digit2:cap_Digit2,
  Digit3:cap_Digit3,
  Digit4:cap_Digit4,
  Digit5:cap_Digit5,
  Digit6:cap_Digit6,
  Digit7:cap_Digit7,
  Digit8:cap_Digit8,
  Digit9:cap_Digit9,
  Grave:cap_Grave,
  Minus:cap_Minus,
  Equal:cap_Equal,
  BracketL:cap_BracketL,
  BracketR:cap_BracketR,
  Backslash:cap_Backslash,
  Semi:cap_Semi,
  Quote:cap_Quote,
  Comma:skipper,
  Period:pearlie,
  Slash:cap_Slash,
  Esc:cap_Esc,
  Tab:cap_Tab,
  Backspace:cap_Backspace,
  Enter:cap_Enter,
  Space:cirrus,
  CapsLock:cap_CapsLock,
  Shift:cap_Shift,
  Control:cap_Control,
  Option:cap_Option,
  Command:lucky,
  Fn:cap_Fn,
  Win:cap_Win,
  Alt:cap_Alt,
  Delete:cap_Delete,
  Clear:cap_Clear,
  F1:cap_F1,
  F2:cap_F2,
  F3:cap_F3,
  F4:cap_F4,
  F5:cap_F5,
  F6:cap_F6,
  F7:cap_F7,
  F8:cap_F8,
  F9:cap_F9,
  F10:cap_F10,
  F11:cap_F11,
  F12:cap_F12,
  F13:cap_F13,
  F14:cap_F14,
  F15:cap_F15,
  Left:cap_Left,
  Up:cap_Up,
  Down:cap_Down,
  Right:cap_Right,
  Home:cap_Home,
  End:cap_End,
  PageUp:cap_PageUp,
  PageDown:cap_PageDown,
  Num0:cap_Num0,
  Num1:cap_Num1,
  Num2:cap_Num2,
  Num3:cap_Num3,
  Num4:cap_Num4,
  Num5:cap_Num5,
  Num6:cap_Num6,
  Num7:cap_Num7,
  Num8:cap_Num8,
  Num9:cap_Num9,
  NumAdd:cap_NumAdd,
  NumSub:cap_NumSub,
  NumMul:cap_NumMul,
  NumDiv:cap_NumDiv,
  NumEq:cap_NumEq,
  NumDot:cap_NumDot,
  NumEnter:cap_NumEnter
 };

 function pivot(x,y,degrees,sx=1,sy=1){
   p.save();p.translate(x,y);p.rotate(degrees*Math.PI/180);p.scale(sx,sy);p.translate(-x,-y);
 }
 // The visual centre may swing below the grab point. All movement stays inside
 // this drawing surface. Feet, shadows and the counter have separate baselines.
 const air=lift*14+hop;
 if(shadow){
   p.save();p.translate(80+lean*.3,145);p.scale(1,.147);
   const r=66-25*clamp(air/38)+6*thump;
   disk(0,0,r,r,glaze(0,0,r,'#16364e55','#16364e2a','#16364e00'),null);
   p.restore();
 }
 if(party){
   for(let i=0;i<26;i++){
     const f=clamp((party-(i%5)*.045)*1.27);
     if(f===0||f===1)continue;
     const dx=(i%2?1:-1)*(27+6*(i%7)+f*(44+14*(i%4)));
     const dy=98-f*(1-f)*(354+29*(i%8))+32*f;
     at(80+dx,dy,360*f+i*30,Math.sin(Math.PI*f)**.5,()=>{
       if(i%3===0)star(0,0,.84,'#ffdd60','#9d5421');
       else box(-3,-5,6,10,1.6,['#ff697c','#6264ee','#fff9d6','#0aa799'][i%4],null);
     });
   }
 }
 p.save();
 p.translate(lean,drop-air);
 pivot(80,36,swing+beat*1.2,1+thump*.083-lift*.023,1+lift*.035-thump*.09);
 pivot(80,138,0,1-breath*.4,1+breath);
 draw[id]();
 if(finish){
   gleam(27,38,.63,white,bottom);
   gleam(137,119,.78,white,bottom);
   if(finish===5){
     star(127,28,.87,brass,'#3a216e');star(17,105,.74,brass,'#3a216e');
     for(const [x,y] of [[34,47],[136,40],[28,114],[124,131]])dot(x,y,2.5,snow,'#6649a2',1.4);
   }
 }
 p.restore();p.restore();p.restore();
 if(thump>.13)for(const dir of [-1,1]){
   const x=80+dir*(64+13*(1-thump));
   at(x,139,-dir*25,thump,()=>line('M-7 0H7M-5 -9H3',white,3));
 }
 if(nap){
   for(let i=0;i<3;i++){
     const f=(nap+i/3)%1;
     p.save();p.globalAlpha=Math.sin(Math.PI*f);
     at(125+23*f+6*Math.sin(f*6.28),51-69*f,15*f-10,.38+.65*f,()=>{
       line('M-7 -9H7L-7 9H7',white,8);line('M-7 -9H7L-7 9H7',navy,4);
     });p.restore();
   }
 }
 if(typing){
   for(let i=0;i<3;i++){
     const f=(typing+i/3)%1;
     at(146+19*f,96-106*f,10+f*20,Math.sin(Math.PI*f)*.88,()=>{
       box(-10,-10,20,20,5,'#fffce8',navy,2.4);
       line('M-5 5H5',deep,2.5);
     });
   }
 }
}

const STYLE_ID='kmr-motion-renderer-styles';
const PNG_RE=/^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/;
const VALID_MODES=new Set(['both','buddy','counts']);

const CSS_TEXT=`
.kmr-motion-root{
  --kmr-scale:1;
  position:relative;
  width:100%;
  height:100%;
  margin:0;
  padding:0;
  overflow:hidden;
  background:transparent;
  pointer-events:none;
  user-select:none;
  -webkit-user-select:none;
  -webkit-touch-callout:none;
  box-sizing:border-box;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  font-variant-numeric:tabular-nums;
  line-height:1.35;
}
.kmr-motion-root *{box-sizing:border-box;pointer-events:none}
.kmr-motion-root[hidden],.kmr-motion-root [hidden]{display:none!important}
.kmr-motion-hero{
  position:absolute;
  left:0;
  top:0;
  width:0;
  height:0;
  background:transparent;
}
.kmr-motion-canvas{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  display:block;
  filter:drop-shadow(0 3px 1px rgba(21,55,73,.11));
  transition:filter .16s ease-out;
}
.kmr-motion-fallback{
  position:absolute;
  left:18.75%;
  top:25%;
  width:62.5%;
  height:62.5%;
  object-fit:contain;
  display:block;
  filter:drop-shadow(0 3px 2px rgba(21,55,73,.14));
}
.kmr-motion-root[data-dark="true"] .kmr-motion-canvas{
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.36));
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fallback{
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.38));
}
.kmr-motion-root[data-state="dragging"] .kmr-motion-canvas{
  filter:drop-shadow(0 6px 3px rgba(23,62,83,.18));
}
.kmr-motion-root[data-dark="true"][data-state="dragging"] .kmr-motion-canvas{
  filter:drop-shadow(0 6px 4px rgba(0,0,0,.46));
}
.kmr-motion-root[data-mode="counts"] .kmr-motion-hero{display:none}
.kmr-motion-stats{
  position:absolute;
  left:50%;
  bottom:calc(8px * var(--kmr-scale));
  transform:translateX(-50%);
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:calc(8px * var(--kmr-scale));
  width:max-content;
  max-width:calc(100% - 12px);
  min-height:calc(36px * var(--kmr-scale));
  padding:calc(6px * var(--kmr-scale)) calc(12px * var(--kmr-scale)) calc(6px * var(--kmr-scale)) calc(8px * var(--kmr-scale));
  border-radius:calc(13px * var(--kmr-scale));
  font-size:calc(13.5px * var(--kmr-scale));
  font-weight:670;
  white-space:nowrap;
  color:#172b49;
  background:rgba(252,254,255,.97);
  border:1px solid rgba(21,57,82,.09);
  box-shadow:0 5px 15px rgba(21,57,82,.18);
  transition:opacity .16s ease-out,visibility .16s ease-out,transform .16s ease-out,box-shadow .18s ease-out,color .15s ease-out;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-stats{
  color:#f1f6ff;
  background:rgba(26,37,54,.95);
  border-color:rgba(175,192,218,.24);
  box-shadow:0 6px 18px rgba(0,0,0,.45);
}
.kmr-motion-root[data-mode="counts"] .kmr-motion-stats{
  top:50%;
  bottom:auto;
  transform:translate(-50%,-50%);
}
.kmr-motion-root[data-mode="buddy"] .kmr-motion-stats{
  opacity:0;
  visibility:hidden;
  transform:translate(-50%,2px);
}
.kmr-motion-root[data-mode="buddy"][data-hover="true"]:not([data-state="dragging"]) .kmr-motion-stats,
.kmr-motion-root[data-mode="buddy"][data-stopped="true"] .kmr-motion-stats{
  opacity:1;
  visibility:visible;
  transform:translateX(-50%);
}
.kmr-motion-root[data-mode="buddy"][data-state="dragging"] .kmr-motion-stats{
  opacity:0;
  visibility:hidden;
}
.kmr-motion-root[data-state="dragging"]:not([data-mode="counts"]) .kmr-motion-stats{
  transform:translate(-50%,calc(-4px * var(--kmr-scale)));
  box-shadow:0 10px 18px rgba(21,57,82,.24);
}
.kmr-motion-root[data-state="dragging"][data-mode="counts"] .kmr-motion-stats{
  transform:translate(-50%,calc(-50% - 3px * var(--kmr-scale)));
  box-shadow:0 10px 18px rgba(21,57,82,.24);
}
.kmr-motion-root[data-dark="true"][data-state="dragging"] .kmr-motion-stats{
  box-shadow:0 10px 22px rgba(0,0,0,.55);
}
.kmr-motion-root[data-state="typing"] .kmr-motion-stats{
  color:#174ac6;
}
.kmr-motion-root[data-dark="true"][data-state="typing"] .kmr-motion-stats{
  color:#9ec5ff;
}
.kmr-motion-grip{
  width:.9em;
  height:1.25em;
  flex:none;
  display:block;
  fill:none;
  stroke:#97a6bb;
  stroke-width:3;
  stroke-linecap:round;
  stroke-linejoin:round;
  margin-right:-.18em;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-grip{
  stroke:#8ea3c2;
}
.kmr-motion-metric{
  display:inline-flex;
  flex-direction:column;
  align-items:stretch;
  justify-content:center;
  gap:calc(2.5px * var(--kmr-scale));
  min-width:0;
}
.kmr-motion-line{
  display:inline-flex;
  align-items:center;
  gap:.34em;
}
.kmr-motion-ico{
  width:1.18em;
  height:1.18em;
  flex:none;
  display:block;
  fill:none;
  stroke:#285ed0;
  stroke-width:1.9;
  stroke-linecap:round;
  stroke-linejoin:round;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-ico{
  stroke:#95bcff;
}
.kmr-motion-sep{
  display:block;
  height:.92em;
  width:1px;
  flex:none;
  background:#d6dfeb;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-sep{
  background:rgba(175,192,218,.26);
}
.kmr-motion-track{
  width:100%;
  height:calc(2.5px * var(--kmr-scale));
  min-height:2px;
  border-radius:99px;
  overflow:hidden;
  background:rgba(40,94,208,.15);
}
.kmr-motion-root[data-dark="true"] .kmr-motion-track{
  background:rgba(149,188,255,.2);
}
.kmr-motion-fill{
  display:block;
  height:100%;
  width:0%;
  border-radius:99px;
  background:#285ed0;
  transition:width .24s ease-out,background-color .2s ease-out;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fill{
  background:#78adff;
}
.kmr-motion-fill[data-complete="true"]{
  background:#1da87a;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fill[data-complete="true"]{
  background:#45d9a5;
}
.kmr-motion-status{
  display:none;
  overflow:hidden;
  text-overflow:ellipsis;
  max-width:100%;
  font-weight:640;
}
.kmr-motion-root[data-stopped="true"] .kmr-motion-stats{
  padding-inline:calc(13px * var(--kmr-scale));
}
.kmr-motion-root[data-stopped="true"] .kmr-motion-status{
  display:block;
}
.kmr-motion-root[data-stopped="true"] .kmr-motion-stats > :not(.kmr-motion-status){
  display:none;
}
.kmr-motion-greeting{
  position:absolute;
  z-index:2;
  left:50%;
  top:calc(6px * var(--kmr-scale));
  transform:translateX(-50%);
  width:max-content;
  max-width:calc(100% - 14px);
  padding:calc(6px * var(--kmr-scale)) calc(12px * var(--kmr-scale));
  border-radius:calc(12px * var(--kmr-scale));
  font-size:max(10.5px,calc(12.5px * var(--kmr-scale)));
  font-weight:620;
  line-height:1.25;
  text-align:center;
  word-break:break-word;
  overflow-wrap:anywhere;
  color:#1d3550;
  background:#fffdf7;
  border:1px solid rgba(29,53,80,.09);
  box-shadow:0 4px 14px rgba(36,73,115,.18);
}
.kmr-motion-root[data-dark="true"] .kmr-motion-greeting{
  color:#f4f7ff;
  background:rgba(30,42,61,.96);
  border-color:rgba(175,192,218,.26);
  box-shadow:0 6px 18px rgba(0,0,0,.46);
}
.kmr-motion-greeting::after{
  content:"";
  position:absolute;
  left:50%;
  bottom:calc(-5px * var(--kmr-scale));
  width:calc(10px * var(--kmr-scale));
  height:calc(10px * var(--kmr-scale));
  margin-left:calc(-5px * var(--kmr-scale));
  transform:rotate(45deg);
  background:inherit;
  border-right:inherit;
  border-bottom:inherit;
  border-radius:2px;
}
.kmr-motion-root[data-quiet="true"] *,
.kmr-motion-root[data-quiet="true"] *::before,
.kmr-motion-root[data-quiet="true"] *::after{
  transition:none!important;
  animation:none!important;
}
.kmr-motion-root[data-quiet="true"][data-state="dragging"]:not([data-mode="counts"]) .kmr-motion-stats{
  transform:translateX(-50%);
}
.kmr-motion-root[data-quiet="true"][data-state="dragging"][data-mode="counts"] .kmr-motion-stats{
  transform:translate(-50%,-50%);
}
`;

function ensureStyles(host){
  const doc=host.ownerDocument||document;
  const rootNode=typeof host.getRootNode==='function'?host.getRootNode():doc;
  const isShadow=typeof ShadowRoot!=='undefined'&&rootNode instanceof ShadowRoot;
  if(isShadow){
    if(rootNode.querySelector('#'+STYLE_ID))return;
    const style=doc.createElement('style');
    style.id=STYLE_ID;
    style.textContent=CSS_TEXT;
    rootNode.appendChild(style);
    return;
  }
  if(doc.getElementById(STYLE_ID))return;
  const style=doc.createElement('style');
  style.id=STYLE_ID;
  style.textContent=CSS_TEXT;
  (doc.head||doc.documentElement).appendChild(style);
}

function makeSvg(doc,className,viewBox,d){
  const ns='http://www.w3.org/2000/svg';
  const svg=doc.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',viewBox);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class',className);
  const path=doc.createElementNS(ns,'path');
  path.setAttribute('d',d);
  svg.appendChild(path);
  return svg;
}

function formatPresses(n){
  return Math.max(0,Math.round(n)).toLocaleString('en-US');
}

function formatMeters(n){
  const v=Math.max(0,n);
  if(v>0&&v<10&&!Number.isInteger(v))return v.toFixed(1)+' m';
  return Math.round(v).toLocaleString('en-US')+' m';
}

function mount(host){
  if(!host||typeof host.appendChild!=='function'){
    throw new TypeError('KMRMotion.mount requires a valid host HTMLElement');
  }
  const doc=host.ownerDocument||document;
  const win=doc.defaultView||globalThis;
  ensureStyles(host);

  // Build inline DOM without any HTML string interpolation
  const rootEl=doc.createElement('div');
  rootEl.className='kmr-motion-root';
  rootEl.setAttribute('role','region');
  rootEl.dataset.mode='both';
  rootEl.dataset.state='idle';
  rootEl.dataset.dark='false';
  rootEl.dataset.hover='false';
  rootEl.dataset.stopped='false';
  rootEl.dataset.quiet='false';

  const heroEl=doc.createElement('div');
  heroEl.className='kmr-motion-hero';

  const canvas=doc.createElement('canvas');
  canvas.className='kmr-motion-canvas';
  canvas.width=512;
  canvas.height=512;
  canvas.setAttribute('aria-hidden','true');

  const fallbackImg=doc.createElement('img');
  fallbackImg.className='kmr-motion-fallback';
  fallbackImg.alt='';
  fallbackImg.hidden=true;
  fallbackImg.setAttribute('aria-hidden','true');
  fallbackImg.setAttribute('draggable','false');

  heroEl.appendChild(canvas);
  heroEl.appendChild(fallbackImg);

  const greetingEl=doc.createElement('div');
  greetingEl.className='kmr-motion-greeting';
  greetingEl.setAttribute('role','status');
  greetingEl.setAttribute('aria-live','polite');
  greetingEl.setAttribute('aria-atomic','true');
  greetingEl.hidden=true;

  const statsEl=doc.createElement('div');
  statsEl.className='kmr-motion-stats';

  const gripSvg=makeSvg(doc,'kmr-motion-grip','0 0 14 20','M4 4h.1M10 4h.1M4 10h.1M10 10h.1M4 16h.1M10 16h.1');

  const keysMetric=doc.createElement('span');
  keysMetric.className='kmr-motion-metric';
  const keysLine=doc.createElement('span');
  keysLine.className='kmr-motion-line';
  const keysIcon=makeSvg(doc,'kmr-motion-ico','0 0 24 24',iconPaths.keys);
  const countEl=doc.createElement('span');
  countEl.textContent='0';
  keysLine.appendChild(keysIcon);
  keysLine.appendChild(countEl);
  const keysTrack=doc.createElement('span');
  keysTrack.className='kmr-motion-track';
  keysTrack.hidden=true;
  const keysFill=doc.createElement('span');
  keysFill.className='kmr-motion-fill';
  keysTrack.appendChild(keysFill);
  keysMetric.appendChild(keysLine);
  keysMetric.appendChild(keysTrack);

  const sepEl=doc.createElement('i');
  sepEl.className='kmr-motion-sep';
  sepEl.setAttribute('aria-hidden','true');

  const mouseMetric=doc.createElement('span');
  mouseMetric.className='kmr-motion-metric';
  const mouseLine=doc.createElement('span');
  mouseLine.className='kmr-motion-line';
  const mouseIcon=makeSvg(doc,'kmr-motion-ico','0 0 24 24',iconPaths.mouse);
  const metersEl=doc.createElement('span');
  metersEl.textContent='0 m';
  mouseLine.appendChild(mouseIcon);
  mouseLine.appendChild(metersEl);
  const mouseTrack=doc.createElement('span');
  mouseTrack.className='kmr-motion-track';
  mouseTrack.hidden=true;
  const mouseFill=doc.createElement('span');
  mouseFill.className='kmr-motion-fill';
  mouseTrack.appendChild(mouseFill);
  mouseMetric.appendChild(mouseLine);
  mouseMetric.appendChild(mouseTrack);

  const statusEl=doc.createElement('span');
  statusEl.className='kmr-motion-status';
  statusEl.setAttribute('aria-live','polite');

  statsEl.appendChild(gripSvg);
  statsEl.appendChild(keysMetric);
  statsEl.appendChild(sepEl);
  statsEl.appendChild(mouseMetric);
  statsEl.appendChild(statusEl);

  rootEl.appendChild(heroEl);
  rootEl.appendChild(greetingEl);
  rootEl.appendChild(statsEl);
  host.appendChild(rootEl);

  const nowMs=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();

  const state={
    gear:null,
    png:'',
    mode:'both',
    en:false,
    dark:false,
    active:true,
    rest:false,
    status:'',
    presses:0,
    meters:0,
    pressGoal:0,
    meterGoal:0,
    reduced:false,
    hidden:false,
    hasTotals:false,
    hover:false,
    hoverStart:0,
    aimX:0,
    aimY:0,
    dragging:false,
    dragSince:0,
    sleeping:false,
    stillSince:nowMs(),
    sequence:null,
    wind:0,
    tilt:0,
    tiltRate:0,
    lastPaint:0
  };

  let destroyed=false;
  let dirty=true;
  let rafId=0;
  let timerId=0;
  let lastCanvasPx=0;
  let lastBackingPx=0;
  let hostW=272;
  let hostH=230;
  let layoutScale=1;
  let dprMedia=null;

  const isStopped=()=>!state.active||state.rest;
  const visibleBuddy=()=>state.mode!=='counts';
  const hasVectorBuddy=()=>Boolean(state.gear)&&visibleBuddy();
  const isInteractive=()=>!destroyed&&!state.hidden&&!isStopped()&&hasVectorBuddy();

  function cancelLoop(){
    if(rafId){
      if(typeof win.cancelAnimationFrame==='function')win.cancelAnimationFrame(rafId);
      rafId=0;
    }
    if(timerId){
      win.clearTimeout(timerId);
      timerId=0;
    }
  }

  function clearCanvas(){
    const ctx=canvas.getContext('2d');
    if(ctx){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,canvas.width,canvas.height);
    }
  }

  function restingState(){
    if(state.rest)return 'rest';
    if(!state.active)return 'paused';
    if(state.sleeping)return 'sleeping';
    return state.hover?'hover':'idle';
  }

  function localizedStatus(){
    if(state.status)return state.status;
    if(state.rest)return state.en?'Hand care rest':'护手休息中';
    if(!state.active)return state.en?'Paused':'已暂停统计';
    return '';
  }

  function syncAria(){
    const b=state.gear?buddy(state.gear.id):null;
    const parts=[];
    if(visibleBuddy()&&b){
      parts.push(state.en?b.en:b.zh);
    }else if(!visibleBuddy()){
      parts.push(state.en?'Key and mouse counter':'键鼠计数浮窗');
    }else{
      parts.push(state.en?'Desktop companion':'桌面伙伴');
    }
    if(isStopped()){
      const st=localizedStatus();
      if(st)parts.push(st);
    }else{
      const pText=formatPresses(state.presses);
      const mText=formatMeters(state.meters);
      parts.push(state.en?(pText+' keys, '+mText):(pText+' 次按键，'+mText));
      if(state.pressGoal>0){
        const pct=Math.round(clamp(state.presses/state.pressGoal,0,1)*100);
        parts.push(state.en?('key goal '+pct+'%'):('按键目标 '+pct+'%'));
      }
      if(state.meterGoal>0){
        const pct=Math.round(clamp(state.meters/state.meterGoal,0,1)*100);
        parts.push(state.en?('mouse goal '+pct+'%'):('鼠标目标 '+pct+'%'));
      }
      if(state.sleeping){
        parts.push(state.en?'sleeping':'打盹中');
      }
    }
    rootEl.setAttribute('aria-label',parts.join(state.en?', ':'，'));
  }

  function syncDomState(){
    const st=state.dragging?'dragging':(state.sequence?state.sequence.kind:restingState());
    if(rootEl.dataset.state!==st)rootEl.dataset.state=st;
    rootEl.dataset.hover=state.hover?'true':'false';
    rootEl.dataset.mode=state.mode;
    rootEl.dataset.dark=state.dark?'true':'false';
    rootEl.dataset.stopped=isStopped()?'true':'false';
    rootEl.dataset.quiet=state.reduced?'true':'false';
    rootEl.hidden=state.hidden;
    if(state.gear){
      rootEl.dataset.id=state.gear.id;
    }else{
      delete rootEl.dataset.id;
    }
    syncAria();
  }

  function syncStatsDom(){
    countEl.textContent=formatPresses(state.presses);
    metersEl.textContent=formatMeters(state.meters);
    statusEl.textContent=localizedStatus();

    const showPressGoal=!isStopped()&&state.pressGoal>0;
    keysTrack.hidden=!showPressGoal;
    if(showPressGoal){
      const ratio=clamp(state.presses/state.pressGoal,0,1);
      keysFill.style.width=(ratio*100).toFixed(1)+'%';
      keysFill.dataset.complete=ratio>=1?'true':'false';
    }

    const showMeterGoal=!isStopped()&&state.meterGoal>0;
    mouseTrack.hidden=!showMeterGoal;
    if(showMeterGoal){
      const ratio=clamp(state.meters/state.meterGoal,0,1);
      mouseFill.style.width=(ratio*100).toFixed(1)+'%';
      mouseFill.dataset.complete=ratio>=1?'true':'false';
    }
  }

  function syncMediaVisibility(){
    if(!visibleBuddy()){
      canvas.hidden=true;
      fallbackImg.hidden=true;
      return;
    }
    if(state.gear){
      canvas.hidden=false;
      fallbackImg.hidden=true;
      if(fallbackImg.getAttribute('src'))fallbackImg.removeAttribute('src');
    }else if(state.png){
      canvas.hidden=true;
      clearCanvas();
      if(fallbackImg.getAttribute('src')!==state.png)fallbackImg.src=state.png;
      fallbackImg.hidden=false;
    }else{
      canvas.hidden=true;
      clearCanvas();
      fallbackImg.hidden=true;
      if(fallbackImg.getAttribute('src'))fallbackImg.removeAttribute('src');
    }
  }

  function placeGreeting(){
    if(greetingEl.hidden)return;
    const gh=greetingEl.offsetHeight||0;
    const baseTop=Math.round(6*layoutScale);
    const maxTop=Math.max(4,hostH-gh-4);
    const top=clamp(baseTop,4,maxTop);
    greetingEl.style.top=top+'px';
  }

  function say(text){
    const clean=typeof text==='string'?text.trim():'';
    if(!clean||!visibleBuddy()||state.hidden||isStopped()||!state.gear){
      greetingEl.hidden=true;
      greetingEl.textContent='';
      return;
    }
    greetingEl.textContent=clean;
    greetingEl.hidden=false;
    placeGreeting();
  }

  function syncLayout(){
    if(destroyed)return;
    const defW=272;
    const defH=state.mode==='counts'?84:230;
    const w=host.clientWidth>0?host.clientWidth:defW;
    const h=host.clientHeight>0?host.clientHeight:defH;
    hostW=w;
    hostH=h;
    layoutScale=clamp(Math.min(w/defW,h/defH),0.5,2.5);
    rootEl.style.setProperty('--kmr-scale',layoutScale.toFixed(4));

    if(visibleBuddy()){
      const heroSize=Math.max(64,Math.round(Math.min(204*layoutScale,h-22*layoutScale,w-12*layoutScale)));
      const heroLeft=Math.round((w-heroSize)/2);
      const heroTop=Math.round(Math.max(2,Math.min(12*layoutScale,h-heroSize-10*layoutScale)));
      heroEl.style.width=heroSize+'px';
      heroEl.style.height=heroSize+'px';
      heroEl.style.left=heroLeft+'px';
      heroEl.style.top=heroTop+'px';

      const dpr=clamp(Number(win.devicePixelRatio)||1,1,3);
      const backing=Math.max(64,Math.round(heroSize*dpr));
      if(backing!==lastBackingPx||heroSize!==lastCanvasPx){
        lastCanvasPx=heroSize;
        lastBackingPx=backing;
        if(canvas.width!==backing||canvas.height!==backing){
          canvas.width=backing;
          canvas.height=backing;
        }
        dirty=true;
      }
    }
    placeGreeting();
  }

  function stopAction(ts,shouldSchedule=true){
    state.sequence=null;
    say('');
    state.stillSince=ts!==undefined?ts:nowMs();
    syncDomState();
    dirty=true;
    if(shouldSchedule)requestDraw();
  }

  function play(kind,length,message='',data={}){
    const ts=nowMs();
    state.sequence={kind,start:ts,length,...data};
    state.sleeping=false;
    state.stillSince=ts;
    syncDomState();
    say(message);
    dirty=true;
    requestDraw();
  }

  function wake(ts){
    if(!state.sleeping||!isInteractive())return;
    state.sleeping=false;
    state.stillSince=ts;
    if(state.reduced){
      syncDomState();
      dirty=true;
      requestDraw();
      return;
    }
    play('waking',670);
  }

  function computePose(now,dt){
    const fx={shadow:true};
    const t=now/1000,stopped=isStopped(),quiet=state.reduced;
    const kind=state.sequence?state.sequence.kind:'';
    const u=state.sequence?clamp((now-state.sequence.start)/state.sequence.length):0;
    const id=state.gear?state.gear.id:'';
    if(stopped)return {...fx,rest:true};
    if(quiet)return {...fx,rest:state.sleeping,smile:kind==='reacting'||kind==='celebrating',wink:kind==='typing'||state.hover};
    if(state.sleeping)return {...fx,nap:.001+(t%2.3)/2.3,rest:true,breath:.021*Math.sin(t*2.6)-.048,drop:6};
    const interested=state.hover&&!state.dragging?smooth((now-state.hoverStart)/160):0;
    const cycle=now%5820;
    fx.hover=interested;fx.look=state.aimX*3.2*interested;fx.lookY=state.aimY*2*interested;
    fx.swing=interested*state.aimX*3.6;
    fx.wink=state.hover&&now-state.hoverStart>105&&now-state.hoverStart<390;
    fx.blink=cycle>2850&&cycle<2970||cycle>5290&&cycle<5410||cycle>5520&&cycle<5620;
    fx.drift=Math.sin(t*2.2);fx.breath=.017*Math.sin(t*2.8)+.012*interested;
    fx.hop=interested*5;
    if(['Space','Comma'].includes(id))fx.hop+=2.8+2.8*Math.sin(t*2.33);
    if(state.dragging){
      // Damped angular spring. Horizontal velocity drives the lean. After
      // stopping the shoulders catch up before the hat and scarf have settled.
      const age=now-state.dragSince;
      state.wind*=Math.exp(-dt*8);
      const target=state.wind+Math.sin(age/158)*2.4;
      state.tiltRate+=(target-state.tilt)*178*dt;
      state.tiltRate*=Math.exp(-13*dt);
      state.tilt=clamp(state.tilt+state.tiltRate*dt,-20,20);
      fx.lift=smooth(age/115);fx.grab=fx.lift;
      fx.swing=state.tilt;fx.look=clamp(-state.tilt*.24,-3,3);
      fx.hop=2*Math.sin(age/138);fx.beat=.43+.27*Math.sin(age/153);
      return fx;
    }
    if(kind==='landing'){
      const impact=clamp((u-.18)/.82),decay=(1-impact)**2;
      fx.lift=state.sequence.air*(1-smooth(u/.21));
      fx.swing=state.sequence.angle*(1-u)**3*Math.cos(10*u);
      fx.thump=Math.sin(impact*4.2*pi)*decay;
      fx.drop=fx.thump*5;
      fx.hop=Math.max(0,-fx.thump)*13;
      fx.blink=u>.17&&u<.34;
      fx.beat=fx.thump*.68;
    }else if(kind==='reacting'){
      const f=clamp(u/.84),a=Math.sin(pi*f);
      fx.action=a;fx.travel=f;
      fx.smile=f>.52&&f<.8;fx.wink=f>.16&&f<.36;
      fx.beat=a*(.58+.42*Math.sin(f*4*pi));
      switch(id){
        case 'Backspace':
          fx.lean=14*a*Math.sin(4*pi*f);fx.swing=-7*a*Math.sin(4*pi*f);
          fx.hop=6*a;fx.beat=a*Math.sin(4*pi*f);break;
        case 'A':
          fx.hop=14*Math.abs(Math.sin(2*pi*clamp(f/.55)))+8*a;
          fx.lean=-8*a*Math.sin(f*3.5*pi);fx.swing=fx.lean*.7;break;
        case 'C':
          fx.beat=a*Math.sin(3*pi*f);fx.look=3*a;fx.lean=6*a;fx.hop=5*a;break;
        case 'Space':
          fx.hop=14*a;fx.swing=-7*a;fx.beat=a*Math.sin(4*pi*f);break;
        case 'Esc':
          fx.hop=4*a;fx.swing=5*a*Math.sin(2*pi*f);break;
        case 'Enter':
          fx.beat=a*Math.sin(f*8*pi);fx.lean=12*a*Math.sin(pi*2*f);fx.hop=7*a;break;
        case 'Comma':
          fx.hop=13*a;fx.lean=11*a*Math.sin(f*3*pi);fx.beat=a*Math.sin(f*9*pi);break;
        case 'Period':
          fx.blink=f>.08&&f<.26;fx.wink=f>.48&&f<.65;fx.smile=false;fx.hop=3*a;break;
      }
    }else if(kind==='typing'){
      const hit=Math.sin(4*pi*u)**2;
      fx.beat=hit;fx.typing=u;fx.drop=hit*4;fx.thump=hit*.58;fx.swing=Math.sin(4*pi*u)*3;fx.lookY=1.3;
    }else if(kind==='celebrating'||kind==='waking'){
      const winning=kind==='celebrating',a=Math.sin(u*pi);
      fx.party=winning?u:0;fx.hop=(winning?23:13)*Math.abs(Math.sin(u*pi*(winning?3:1)))*(1-u*.68);
      fx.beat=a;fx.smile=winning&&u<.69;fx.wink=!winning;
      fx.swing=6*a*Math.sin(u*4*pi);
    }
    return fx;
  }

  function scheduleNext(now){
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    // Counts-only mode: no canvas loop; only a single timer if typing highlight is active
    if(!visibleBuddy()){
      if(state.sequence&&!isStopped()){
        const rem=Math.max(16,Math.ceil(state.sequence.start+state.sequence.length-now));
        timerId=win.setTimeout(()=>{
          timerId=0;
          if(destroyed||state.hidden||doc.hidden===true)return;
          const tNow=nowMs();
          if(state.sequence&&tNow-state.sequence.start>=state.sequence.length){
            stopAction(tNow,false);
          }
          scheduleNext(tNow);
        },rem);
      }
      return;
    }
    // Invalid gear, stopped, or rest: completely frozen, no continuous loop
    if(!state.gear||isStopped()){
      return;
    }
    // Reduced-motion mode: static expression, only one timeout to end greeting/celebration/typing
    if(state.reduced){
      if(state.sequence){
        const rem=Math.max(16,Math.ceil(state.sequence.start+state.sequence.length-now));
        timerId=win.setTimeout(()=>{
          timerId=0;
          if(destroyed||state.hidden||doc.hidden===true)return;
          const tNow=nowMs();
          if(state.sequence&&tNow-state.sequence.start>=state.sequence.length){
            stopAction(tNow,false);
          }
          if(hasVectorBuddy()){
            paintBuddy(canvas,state.gear,computePose(tNow,0));
            state.lastPaint=tNow;
            dirty=false;
          }
          scheduleNext(tNow);
        },rem);
      }
      return;
    }
    // Active motion (drag or action sequence): smooth full refresh via rAF
    if(state.dragging||state.sequence){
      scheduleFrame();
      return;
    }
    // Idle / hover / sleeping: throttled timer loop (~24fps idle, ~16fps sleep)
    const delay=state.sleeping?62:42;
    timerId=win.setTimeout(()=>{
      timerId=0;
      if(!destroyed&&!state.hidden&&doc.hidden!==true)scheduleFrame();
    },delay);
  }

  function tick(){
    rafId=0;
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    const now=nowMs();
    if(state.sequence&&now-state.sequence.start>=state.sequence.length){
      if(state.sequence.kind==='landing')state.wind=state.tilt=state.tiltRate=0;
      stopAction(now,false);
    }
    if(!state.sequence&&!state.dragging&&!state.sleeping&&!state.hover&&
       !state.reduced&&isInteractive()&&now-state.stillSince>32000){
      state.sleeping=true;
      syncDomState();
      dirty=true;
    }
    if(hasVectorBuddy()){
      const staticPose=state.reduced||isStopped();
      if(dirty||!staticPose){
        const dt=state.lastPaint?clamp((now-state.lastPaint)*0.001,0,0.04):0.016;
        paintBuddy(canvas,state.gear,computePose(now,dt));
        state.lastPaint=now;
        dirty=false;
      }
    }else{
      dirty=false;
    }
    scheduleNext(now);
  }

  function scheduleFrame(){
    if(destroyed||state.hidden||doc.hidden===true)return;
    if(rafId)return;
    if(typeof win.requestAnimationFrame==='function'){
      rafId=win.requestAnimationFrame(tick);
    }else{
      timerId=win.setTimeout(()=>{timerId=0;tick()},16);
    }
  }

  function requestDraw(){
    dirty=true;
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    const now=nowMs();
    // Counts-only or invalid gear: never schedule a rAF
    if(!hasVectorBuddy()){
      cancelLoop();
      dirty=false;
      scheduleNext(now);
      return;
    }
    // Frozen (paused/rest) or reduced-motion: paint static pose synchronously, never spin rAF
    if(isStopped()||state.reduced){
      cancelLoop();
      paintBuddy(canvas,state.gear,computePose(now,0));
      state.lastPaint=now;
      dirty=false;
      scheduleNext(now);
      return;
    }
    // Active vector buddy: cancel any throttled idle timer and run next frame immediately
    if(timerId){
      win.clearTimeout(timerId);
      timerId=0;
    }
    scheduleFrame();
  }

  function onVisibilityChange(){
    if(destroyed)return;
    if(doc.hidden===true){
      cancelLoop();
      state.dragging=false;
      state.wind=state.tilt=state.tiltRate=0;
      if(state.sequence)stopAction(nowMs(),false);
    }else if(!state.hidden){
      state.stillSince=nowMs();
      state.lastPaint=0;
      requestDraw();
    }
  }

  function onResizeOrDpr(){
    if(destroyed)return;
    syncLayout();
    if(!state.hidden)requestDraw();
  }

  function watchDpr(){
    if(dprMedia){
      if(typeof dprMedia.removeEventListener==='function')dprMedia.removeEventListener('change',onDprChange);
      else if(typeof dprMedia.removeListener==='function')dprMedia.removeListener(onDprChange);
      dprMedia=null;
    }
    if(destroyed||typeof win.matchMedia!=='function')return;
    const dpr=Number(win.devicePixelRatio)||1;
    dprMedia=win.matchMedia(`(resolution: ${dpr}dppx)`);
    if(typeof dprMedia.addEventListener==='function')dprMedia.addEventListener('change',onDprChange);
    else if(typeof dprMedia.addListener==='function')dprMedia.addListener(onDprChange);
  }

  function onDprChange(){
    watchDpr();
    onResizeOrDpr();
  }

  let resizeObserver=null;
  if(typeof win.ResizeObserver==='function'){
    resizeObserver=new win.ResizeObserver(onResizeOrDpr);
    resizeObserver.observe(host);
  }
  if(typeof doc.addEventListener==='function')doc.addEventListener('visibilitychange',onVisibilityChange);
  if(typeof win.addEventListener==='function')win.addEventListener('resize',onResizeOrDpr);
  watchDpr();

  function update(data){
    if(destroyed)return;
    if(!data||typeof data!=='object'||Array.isArray(data)){
      cancelLoop();
      state.dragging=false;
      state.wind=state.tilt=state.tiltRate=0;
      if(state.sequence){
        stopAction(nowMs(),false);
      }else{
        syncDomState();
      }
      return;
    }

    const now=nowMs();
    const prevId=state.gear?state.gear.id:'';
    const prevHidden=state.hidden;
    const prevStopped=isStopped();
    const prevHasTotals=state.hasTotals;
    const prevPresses=state.presses;
    const prevMeters=state.meters;

    if('gear' in data){
      state.gear=validateGear(data.gear);
    }
    if('png' in data){
      state.png=typeof data.png==='string'&&PNG_RE.test(data.png)?data.png:'';
    }
    if('mode' in data&&typeof data.mode==='string'&&VALID_MODES.has(data.mode)){
      state.mode=data.mode;
    }
    if('en' in data&&typeof data.en==='boolean')state.en=data.en;
    if('dark' in data&&typeof data.dark==='boolean')state.dark=data.dark;
    if('active' in data&&typeof data.active==='boolean')state.active=data.active;
    if('rest' in data&&typeof data.rest==='boolean')state.rest=data.rest;
    if('status' in data&&typeof data.status==='string')state.status=data.status.trim();
    if('reduced' in data&&typeof data.reduced==='boolean')state.reduced=data.reduced;
    if('hidden' in data&&typeof data.hidden==='boolean')state.hidden=data.hidden;

    if('pressGoal' in data){
      state.pressGoal=typeof data.pressGoal==='number'&&Number.isFinite(data.pressGoal)&&data.pressGoal>=0?data.pressGoal:0;
    }
    if('meterGoal' in data){
      state.meterGoal=typeof data.meterGoal==='number'&&Number.isFinite(data.meterGoal)&&data.meterGoal>=0?data.meterGoal:0;
    }

    let validPresses=false;
    let validMeters=false;
    if('presses' in data&&typeof data.presses==='number'&&Number.isFinite(data.presses)&&data.presses>=0){
      state.presses=data.presses;
      validPresses=true;
    }
    if('meters' in data&&typeof data.meters==='number'&&Number.isFinite(data.meters)&&data.meters>=0){
      state.meters=data.meters;
      validMeters=true;
    }
    if(validPresses||validMeters){
      state.hasTotals=true;
    }

    const nowStopped=isStopped();
    const nextId=state.gear?state.gear.id:'';

    // Stop animations cleanly for hidden, stopped, rest, invalid gear, or counts-only transitions
    if(state.hidden||nowStopped||!state.gear){
      cancelLoop();
      state.dragging=false;
      state.sleeping=false;
      state.wind=state.tilt=state.tiltRate=0;
      state.sequence=null;
      say('');
    }else if(!visibleBuddy()){
      cancelLoop();
      state.sleeping=false;
      state.wind=state.tilt=state.tiltRate=0;
      if(state.sequence&&state.sequence.kind!=='typing'){
        state.sequence=null;
      }
      say('');
    }else{
      if(prevId!==nextId&&state.sequence&&state.sequence.kind==='reacting'){
        state.sequence=null;
        say('');
      }
      if(state.reduced){
        state.wind=state.tilt=state.tiltRate=0;
        if(state.sequence&&(state.sequence.kind==='landing'||state.sequence.kind==='waking')){
          state.sequence=null;
        }
      }
      if(prevHidden&&!state.hidden){
        state.stillSince=now;
        state.lastPaint=0;
      }
    }

    // Typing reaction strictly from active real total deltas (no initial/replay)
    const dp=validPresses?state.presses-prevPresses:0;
    const dm=validMeters?state.meters-prevMeters:0;
    if(prevHasTotals&&(dp>0||dm>0)&&!prevHidden&&!state.hidden&&!prevStopped&&!nowStopped&&!state.dragging){
      state.stillSince=now;
      state.sleeping=false;
      if(!visibleBuddy()){
        state.sequence={kind:'typing',start:now,length:1470};
      }else if(state.gear&&(!state.sequence||state.sequence.kind==='typing'||state.sequence.kind==='waking')){
        state.sequence={kind:'typing',start:now,length:1470};
      }
    }

    syncLayout();
    syncMediaVisibility();
    syncStatsDom();
    syncDomState();

    if(state.hidden){
      cancelLoop();
      return;
    }
    requestDraw();
  }

  function signal(name,value=0){
    if(destroyed)return;
    if(typeof name!=='string')return;
    const now=nowMs();

    if(name==='leave'){
      state.hover=false;
      state.aimX=0;
      state.aimY=0;
      syncDomState();
      if(!state.hidden)requestDraw();
      return;
    }

    if(name==='land'){
      if(!state.dragging)return;
      const heldSince=state.dragSince;
      state.dragging=false;
      state.stillSince=now;
      if(!isInteractive()||state.reduced){
        state.wind=state.tiltRate=state.tilt=0;
        syncDomState();
        if(!state.hidden)requestDraw();
        return;
      }
      play('landing',540,'',{angle:state.tilt,air:smooth((now-heldSince)/112)});
      return;
    }

    if(state.hidden)return;

    if(name==='hover'){
      const pos=typeof value==='number'&&Number.isFinite(value)?clamp(value,-1,1):0;
      if(!state.hover){
        state.hover=true;
        state.hoverStart=now;
      }
      state.aimX=pos;
      state.aimY=0;
      if(isInteractive())wake(now);
      syncDomState();
      requestDraw();
      return;
    }

    if(name==='drag'){
      const vel=typeof value==='number'&&Number.isFinite(value)?value:0;
      if(!state.dragging){
        if(state.sequence)stopAction(now,false);
        state.sleeping=false;
        state.dragging=true;
        state.dragSince=now;
        syncDomState();
      }
      if(isInteractive()&&!state.reduced){
        state.wind=clamp(vel*11,-22,22);
      }else{
        state.wind=state.tilt=state.tiltRate=0;
      }
      requestDraw();
      return;
    }

    if(name==='greet'){
      if(!isInteractive()||state.dragging)return;
      const b=buddy(state.gear.id);
      if(!b)return;
      const msg=state.en?b.hello[1]:b.hello[0];
      play('reacting',2020,msg);
      return;
    }

    if(name==='celebrate'){
      if(!isInteractive()||state.dragging)return;
      const msg=state.en?'New milestone!':'解锁新成就！';
      play('celebrating',2260,msg);
      return;
    }
  }

  function destroy(){
    if(destroyed)return;
    destroyed=true;
    cancelLoop();
    if(resizeObserver){
      resizeObserver.disconnect();
      resizeObserver=null;
    }
    if(typeof doc.removeEventListener==='function')doc.removeEventListener('visibilitychange',onVisibilityChange);
    if(typeof win.removeEventListener==='function')win.removeEventListener('resize',onResizeOrDpr);
    if(dprMedia){
      if(typeof dprMedia.removeEventListener==='function')dprMedia.removeEventListener('change',onDprChange);
      else if(typeof dprMedia.removeListener==='function')dprMedia.removeListener(onDprChange);
      dprMedia=null;
    }
    clearCanvas();
    if(rootEl.parentNode)rootEl.parentNode.removeChild(rootEl);
  }

  syncLayout();
  syncMediaVisibility();
  syncStatsDom();
  syncDomState();

  return {update,signal,destroy};
}

const api=Object.freeze({mount});
if(typeof globalThis!=='undefined')globalThis.KMRMotion=api;
if(typeof window!=='undefined')window.KMRMotion=api;
})();
