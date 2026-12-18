(() => {
'use strict';
const $=id=>document.getElementById(id);
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const pi=Math.PI;
const companions=[
 {
  "id": "Backspace",
  "zh": "橡皮鳄",
  "en": "Nibble",
  "line": [
   "嘴朝左张开，尾巴擦掉身后的笔迹。",
   "A left-facing eraser croc sweeps the last mark away."
  ],
  "hello": [
   "这笔我擦掉啦。",
   "One mark gone!"
  ],
  "colors": [
   "#c9ffee",
   "#42e3ae",
   "#219887",
   "#105659"
  ],
  "look": [
   "cap",
   "none",
   "longtie",
   3
  ],
  "key": "退格",
  "legend": "⌫",
  "group": "system"
 },
 {
  "id": "A",
  "key": "A",
  "legend": "A",
  "zh": "登山小勇士",
  "en": "Summit",
  "line": [
   "两条腿撑起 A 的斜边，腰间的指南针扣住横杠。",
   "Two climbing boots and a compass belt shape the A."
  ],
  "hello": [
   "下一站，山顶！",
   "To the summit!"
  ],
  "look": [
   "wool",
   "none",
   "knit",
   1
  ],
  "colors": [
   "#ffcd81",
   "#ff7141",
   "#e33c33",
   "#8d3041"
  ],
  "group": "letters"
 },
 {
  "id": "C",
  "key": "C",
  "legend": "C",
  "zh": "月牙猫",
  "en": "Crescent",
  "line": [
   "尾巴一卷，整只猫就弯成了 C。",
   "A striped tail curls into a C for a nap."
  ],
  "hello": [
   "喵，星星给你。",
   "A star for you!"
  ],
  "look": [
   "beret",
   "round",
   "knit",
   0
  ],
  "colors": [
   "#fff1ab",
   "#ffb348",
   "#f27a2a",
   "#a5462c"
  ],
  "group": "letters"
 },
 {
  "id": "Space",
  "key": "空格",
  "legend": "Space",
  "zh": "云朵鲸",
  "en": "Cirrus",
  "line": [
   "伸个懒腰，云朵鲸就和空格键一样长了。",
   "One long stretch, just like the space bar."
  ],
  "hello": [
   "一起去云上打盹吧。",
   "Nap on a cloud?"
  ],
  "look": [
   "wool",
   "square",
   "camera",
   4
  ],
  "colors": [
   "#e1ecff",
   "#a1b9ff",
   "#7867eb",
   "#503eac"
  ],
  "group": "system"
 },
 {
  "id": "Esc",
  "zh": "穿梭兔",
  "en": "Portal",
  "line": [
   "小兔从敞开的出口探头，随时准备溜走。",
   "A rabbit jumps through an escape portal."
  ],
  "hello": [
   "去透口气吧。",
   "Fresh air?"
  ],
  "colors": [
   "#efdfff",
   "#bc9aff",
   "#8059d6",
   "#4a287c"
  ],
  "look": [
   "none",
   "pilot",
   "watch",
   1
  ],
  "key": "Esc",
  "legend": "Esc",
  "group": "system"
 },
 {
  "id": "Enter",
  "zh": "回弯信使",
  "en": "Return",
  "line": [
   "信使的长尾巴沿着回车箭头拐了一个直角。",
   "The courier turns its tail into a return arrow."
  ],
  "hello": [
   "心愿已送达。",
   "Wish delivered!"
  ],
  "colors": [
   "#effcff",
   "#8de5ff",
   "#5695ee",
   "#4751b1"
  ],
  "look": [
   "beret",
   "none",
   "camera",
   0
  ],
  "key": "回车",
  "legend": "↵",
  "group": "system"
 },
 {
  "id": "Comma",
  "key": ",",
  "legend": "《 < ,",
  "zh": "飞翼小鱼",
  "en": "Skipper",
  "line": [
   "逗号弯成鱼身，「<」是侧鳍，「《」展开成双翼。",
   "A curved comma, a < fin and a pair of 《 wings."
  ],
  "hello": [
   "接住这串泡泡！",
   "Catch a bubble!"
  ],
  "look": [
   "cap",
   "none",
   "sailor",
   1
  ],
  "colors": [
   "#a3fffc",
   "#31daf0",
   "#158ddd",
   "#2645a0"
  ],
  "group": "marks"
 },
 {
  "id": "Period",
  "key": ".",
  "legend": "》 > .",
  "zh": "珍珠贝贝",
  "en": "Pearlie",
  "line": [
   "圆点变成珍珠，「>」是贝壳，「》」是双层壳边。",
   "A tiny dot nestled inside the > and 》 shell."
  ],
  "hello": [
   "今天也闪闪发光！",
   "Shine on!"
  ],
  "look": [
   "bow",
   "none",
   "leaf",
   3
  ],
  "colors": [
   "#ffe5ee",
   "#ff9ac3",
   "#e9639c",
   "#872b65"
  ],
  "group": "marks"
 },
 {
  "id": "B",
  "key": "B",
  "legend": "B",
  "zh": "胖胖蜂",
  "en": "Bumble",
  "line": [
   "嗡嗡扇动一大一小两片翅膀，刚好拼成 B。",
   "Two buzzing wings form the loops of a B."
  ],
  "hello": [
   "分你一勺蜂蜜！",
   "A spoonful of honey!"
  ],
  "look": [
   "cap",
   "sun",
   "none",
   0
  ],
  "colors": [
   "#fff6aa",
   "#ffce38",
   "#f68a19",
   "#a65126"
  ],
  "group": "letters"
 },
 {
  "id": "D",
  "zh": "帆船船长",
  "en": "Dory",
  "line": [
   "直立的桅杆和鼓起的风帆围出 D，船头迎风起伏。",
   "A mast and a billowing sail trace a D."
  ],
  "hello": [
   "顺风，出发！",
   "Full sail!"
  ],
  "colors": [
   "#afffff",
   "#42dded",
   "#188dd0",
   "#243286"
  ],
  "look": [
   "cowboy",
   "none",
   "sailor",
   0
  ],
  "key": "D",
  "legend": "D",
  "group": "letters"
 },
 {
  "id": "E",
  "zh": "羽毛信使",
  "en": "Quill",
  "line": [
   "三层飞羽从背脊伸出，扇动时像一个 E。",
   "Three flights of feathers fan out like an E."
  ],
  "hello": [
   "接住这封信。",
   "Mail for you!"
  ],
  "colors": [
   "#ffe8a4",
   "#ff9674",
   "#e35561",
   "#8c344b"
  ],
  "look": [
   "cap",
   "round",
   "none",
   1
  ],
  "key": "E",
  "legend": "E",
  "group": "letters"
 },
 {
  "id": "F",
  "zh": "风向狐",
  "en": "Flick",
  "line": [
   "两条长尾化成 F 的横笔，替你探风。",
   "Two banner tails flutter from the stem of F."
  ],
  "hello": [
   "风往右边吹。",
   "Wind from the west!"
  ],
  "colors": [
   "#fff0a2",
   "#ffa134",
   "#ef6721",
   "#8b3729"
  ],
  "look": [
   "bucket",
   "none",
   "bell",
   2
  ],
  "key": "F",
  "legend": "F",
  "group": "letters"
 },
 {
  "id": "G",
  "zh": "卷尾龙",
  "en": "Gizmo",
  "line": [
   "尾巴沿着 G 向内打卷，尖端还会变色。",
   "A chameleon curls its tail into the bar of G."
  ],
  "hello": [
   "藏好啦！",
   "Can you spot me?"
  ],
  "colors": [
   "#f3ffaf",
   "#abea4b",
   "#27b979",
   "#116255"
  ],
  "look": [
   "none",
   "half",
   "wreath",
   4
  ],
  "key": "G",
  "legend": "G",
  "group": "letters"
 },
 {
  "id": "H",
  "zh": "树屋鸮",
  "en": "Hoot",
  "line": [
   "两棵树夹着一座横桥，横桥上的小鸮是 H 的守夜员。",
   "A small owl guards the crossbeam of H."
  ],
  "hello": [
   "天亮再换班。",
   "My watch ends at dawn."
  ],
  "colors": [
   "#c9ffee",
   "#42e3ae",
   "#219887",
   "#105659"
  ],
  "look": [
   "wool",
   "monocle",
   "none",
   3
  ],
  "key": "H",
  "legend": "H",
  "group": "letters"
 },
 {
  "id": "I",
  "zh": "线轴宝宝",
  "en": "Indie",
  "line": [
   "一圈毛线绕在 I 的两块挡板之间。",
   "A spool of soft yarn turns between the bars of I."
  ],
  "hello": [
   "留个线头给你。",
   "Catch the thread!"
  ],
  "colors": [
   "#fff7df",
   "#ffaace",
   "#e566a2",
   "#9e3869"
  ],
  "look": [
   "bow",
   "none",
   "longtie",
   1
  ],
  "key": "I",
  "legend": "I",
  "group": "letters"
 },
 {
  "id": "J",
  "zh": "糖杖鹿",
  "en": "Jolly",
  "line": [
   "长长的糖杖在脚下弯成 J，挂得住一颗星。",
   "A candy cane bends into the hook of J."
  ],
  "hello": [
   "甜不甜呀？",
   "Candy for you!"
  ],
  "colors": [
   "#ffe3eb",
   "#ff8492",
   "#dc4560",
   "#7c284d"
  ],
  "look": [
   "wool",
   "none",
   "bell",
   2
  ],
  "key": "J",
  "legend": "J",
  "group": "letters"
 },
 {
  "id": "K",
  "zh": "功夫螳螂",
  "en": "Kicks",
  "line": [
   "一只前肢上挑，一条长腿斜踢，摆好 K 的架势。",
   "One raised arm and one kick form a K."
  ],
  "hello": [
   "嘿，接招！",
   "High kick!"
  ],
  "colors": [
   "#f3ffaf",
   "#abea4b",
   "#27b979",
   "#116255"
  ],
  "look": [
   "none",
   "goggles",
   "phones",
   0
  ],
  "key": "K",
  "legend": "K",
  "group": "letters"
 },
 {
  "id": "L",
  "zh": "轮滑靴",
  "en": "Lace",
  "line": [
   "靴筒弯到鞋尖，两个小轮子托起 L。",
   "Two tiny wheels carry an L-shaped boot."
  ],
  "hello": [
   "带你滑一圈！",
   "Roll with me!"
  ],
  "colors": [
   "#cefaff",
   "#68b9ff",
   "#3677d4",
   "#304884"
  ],
  "look": [
   "aviator",
   "none",
   "watch",
   4
  ],
  "key": "L",
  "legend": "L",
  "group": "letters"
 },
 {
  "id": "M",
  "zh": "月夜蝠",
  "en": "Momo",
  "line": [
   "尖耳连着展开的双翼，拼出 M 的两个山峰。",
   "Pointed ears and spread wings peak twice like M."
  ],
  "hello": [
   "要去看月亮吗？",
   "Moonlight flight?"
  ],
  "colors": [
   "#efdfff",
   "#bc9aff",
   "#8059d6",
   "#4a287c"
  ],
  "look": [
   "wizard",
   "none",
   "tie",
   4
  ],
  "key": "M",
  "legend": "M",
  "group": "letters"
 },
 {
  "id": "N",
  "zh": "山谷龙",
  "en": "Nori",
  "line": [
   "两段竖起的身体连着一条斜背，像走过山谷的 N。",
   "A long diagonal back joins the uprights of N."
  ],
  "hello": [
   "山那头见。",
   "Over the ridge!"
  ],
  "colors": [
   "#afffff",
   "#42dded",
   "#188dd0",
   "#243286"
  ],
  "look": [
   "bucket",
   "pilot",
   "none",
   4
  ],
  "key": "N",
  "legend": "N",
  "group": "letters"
 },
 {
  "id": "O",
  "zh": "甜甜圈",
  "en": "Orbit",
  "line": [
   "糖霜绕着圆心流淌，留下一个空心的 O。",
   "Frosting circles the open middle of O."
  ],
  "hello": [
   "撒点彩糖！",
   "More sprinkles!"
  ],
  "colors": [
   "#fff7df",
   "#ffaace",
   "#e566a2",
   "#9e3869"
  ],
  "look": [
   "chef",
   "heart",
   "none",
   0
  ],
  "key": "O",
  "legend": "O",
  "group": "letters"
 },
 {
  "id": "P",
  "zh": "泡泡企鹅",
  "en": "Pip",
  "line": [
   "长柄上的企鹅吹出一颗圆泡泡，正好撑起 P。",
   "A penguin on a pole puffs up the loop of P."
  ],
  "hello": [
   "噗，别戳破哦！",
   "Don't pop it!"
  ],
  "colors": [
   "#cefaff",
   "#68b9ff",
   "#3677d4",
   "#304884"
  ],
  "look": [
   "beret",
   "none",
   "phones",
   4
  ],
  "key": "P",
  "legend": "P",
  "group": "letters"
 },
 {
  "id": "Q",
  "zh": "寻宝镜",
  "en": "Quest",
  "line": [
   "圆镜框伸出一截斜柄，Q 正在寻找脚印。",
   "A tilted handle gives the round lens its Q tail."
  ],
  "hello": [
   "有新线索了！",
   "Found a clue!"
  ],
  "colors": [
   "#fff4b2",
   "#ffc743",
   "#df8a2c",
   "#7e3d28"
  ],
  "look": [
   "cowboy",
   "monocle",
   "none",
   0
  ],
  "key": "Q",
  "legend": "Q",
  "group": "letters"
 },
 {
  "id": "R",
  "zh": "冲刺兔",
  "en": "Relay",
  "line": [
   "竖起的耳朵和斜伸的后腿，把弧线跑成 R。",
   "A round cheek and a kicked-out leg make R."
  ],
  "hello": [
   "追上风啦！",
   "Caught the wind!"
  ],
  "colors": [
   "#ffe3eb",
   "#ff8492",
   "#dc4560",
   "#7c284d"
  ],
  "look": [
   "none",
   "goggles",
   "knit",
   1
  ],
  "key": "R",
  "legend": "R",
  "group": "letters"
 },
 {
  "id": "S",
  "key": "S",
  "legend": "S",
  "zh": "贪吃小蛇",
  "en": "Squiggle",
  "line": [
   "脑袋向右探，尾尖往左翘，游出一道 S。",
   "Head to the right, tail to the left, sliding into an S."
  ],
  "hello": [
   "嘶……有点饿了！",
   "Snack time?"
  ],
  "look": [
   "none",
   "star",
   "tie",
   3
  ],
  "colors": [
   "#e9ff98",
   "#93df4b",
   "#28b779",
   "#096563"
  ],
  "group": "letters"
 },
 {
  "id": "T",
  "zh": "蘑菇伞",
  "en": "Toadstool",
  "line": [
   "宽菌盖撑在短柄上，像一把 T 形小伞。",
   "A broad cap shelters the stem of T."
  ],
  "hello": [
   "进来躲躲雨。",
   "Stay dry under here."
  ],
  "colors": [
   "#fff0be",
   "#ff8663",
   "#f34c40",
   "#92233a"
  ],
  "look": [
   "none",
   "round",
   "leaf",
   2
  ],
  "key": "T",
  "legend": "T",
  "group": "letters"
 },
 {
  "id": "U",
  "zh": "磁力宝",
  "en": "Umi",
  "line": [
   "两极朝上，弧形磁铁把小星星吸进 U。",
   "Two poles draw stars into the bend of U."
  ],
  "hello": [
   "好像被吸住了。",
   "A magnetic pull!"
  ],
  "colors": [
   "#ffe3a3",
   "#ff7467",
   "#d83550",
   "#8c2247"
  ],
  "look": [
   "none",
   "pixel",
   "tie",
   1
  ],
  "key": "U",
  "legend": "U",
  "group": "letters"
 },
 {
  "id": "V",
  "zh": "俯冲隼",
  "en": "Vero",
  "line": [
   "双翼向上，尾羽向下，迎风滑出 V。",
   "Wings point skyward above a V-shaped dive."
  ],
  "hello": [
   "瞄准，俯冲！",
   "Ready, dive!"
  ],
  "colors": [
   "#effcff",
   "#8de5ff",
   "#5695ee",
   "#4751b1"
  ],
  "look": [
   "aviator",
   "pilot",
   "none",
   0
  ],
  "key": "V",
  "legend": "V",
  "group": "letters"
 },
 {
  "id": "W",
  "zh": "浪花双生",
  "en": "Waves",
  "line": [
   "两朵浪花在中间碰头，连起 W 的两道波谷。",
   "Two curling waves meet in the middle of W."
  ],
  "hello": [
   "啪，击个掌！",
   "Splash five!"
  ],
  "colors": [
   "#afffff",
   "#42dded",
   "#188dd0",
   "#243286"
  ],
  "look": [
   "bow",
   "none",
   "sailor",
   0
  ],
  "key": "W",
  "legend": "W",
  "group": "letters"
 },
 {
  "id": "X",
  "zh": "交叉海星",
  "en": "Xena",
  "line": [
   "四条软软的腕足斜向伸展，像一个会跳舞的 X。",
   "Four reaching arms cross into a dancing X."
  ],
  "hello": [
   "四只手都给你。",
   "Four high fives!"
  ],
  "colors": [
   "#fff0a2",
   "#ffa134",
   "#ef6721",
   "#8b3729"
  ],
  "look": [
   "none",
   "heart",
   "bell",
   3
  ],
  "key": "X",
  "legend": "X",
  "group": "letters"
 },
 {
  "id": "Y",
  "zh": "树枝鹿",
  "en": "Yarrow",
  "line": [
   "两根长角分叉向上，细长的脖子托起 Y。",
   "Branching antlers grow from the stem of Y."
  ],
  "hello": [
   "听见树叶了吗？",
   "Hear the leaves?"
  ],
  "colors": [
   "#fff4b2",
   "#ffc743",
   "#df8a2c",
   "#7e3d28"
  ],
  "look": [
   "none",
   "half",
   "bell",
   2
  ],
  "key": "Y",
  "legend": "Y",
  "group": "letters"
 },
 {
  "id": "Z",
  "zh": "闪电貂",
  "en": "Zippy",
  "line": [
   "一截尾巴折了两次，在身后留下一道 Z 形闪电。",
   "A lightning tail zigzags into a Z."
  ],
  "hello": [
   "咻，我又回来了！",
   "Back in a flash!"
  ],
  "colors": [
   "#ffffca",
   "#ffe052",
   "#f59324",
   "#9b472a"
  ],
  "look": [
   "cap",
   "pixel",
   "none",
   3
  ],
  "key": "Z",
  "legend": "Z",
  "group": "letters"
 },
 {
  "id": "Digit0",
  "zh": "泳圈獭",
  "en": "Buoy Otter",
  "line": [
   "圆泳圈是0，翘起的水獭尾恰好弯成右括号。",
   "A buoyant 0 ring with a curved parenthesis tail."
  ],
  "hello": [
   "扑通！抓紧泳圈一起漂呀！",
   "Splash! Hop in the ring and float!"
  ],
  "colors": [
   "#fff0cf",
   "#ff8c57",
   "#e84a3c",
   "#8a2237"
  ],
  "key": "0",
  "legend": ") 0",
  "group": "digits",
  "look": [
   "bucket",
   "none",
   "sailor",
   1
  ]
 },
 {
  "id": "Digit1",
  "zh": "星火一号",
  "en": "Flare One",
  "line": [
   "火箭立成 1，喷口下的火球给感叹号点了个点。",
   "The rocket stands like a 1. Its flame makes the dot of an exclamation point."
  ],
  "hello": [
   "点火起飞啦！",
   "Ignition! Blast off!"
  ],
  "colors": [
   "#fff2c4",
   "#ff914d",
   "#e3424c",
   "#862041"
  ],
  "key": "1",
  "legend": "! 1",
  "group": "digits",
  "look": [
   "none",
   "goggles",
   "longtie",
   1
  ]
 },
 {
  "id": "Digit2",
  "zh": "旋纹蜗牛",
  "en": "Twirl",
  "line": [
   "蜗牛的背壳盘成 @，小脚滑出 2 的弧线。",
   "An @ shell rides a foot that curls into a 2."
  ],
  "hello": [
   "慢慢滑过来啦！",
   "Gliding over slowly!"
  ],
  "colors": [
   "#e9fff2",
   "#6ee4c1",
   "#20a899",
   "#175a6c"
  ],
  "key": "2",
  "legend": "@ 2",
  "group": "digits",
  "look": [
   "none",
   "half",
   "leaf",
   2
  ]
 },
 {
  "id": "Digit3",
  "zh": "织云朵朵",
  "en": "Cloud Loom",
  "line": [
   "两朵云卷成 3，彩绳交织出井号。",
   "Two curls of cloud make a 3, stitched with a #."
  ],
  "hello": [
   "云朵编好啦！",
   "Freshly woven clouds!"
  ],
  "colors": [
   "#f2faff",
   "#9ed5ff",
   "#5c91f0",
   "#3a4c9c"
  ],
  "key": "3",
  "legend": "# 3",
  "group": "digits",
  "look": [
   "wool",
   "none",
   "phones",
   3
  ]
 },
 {
  "id": "Digit4",
  "zh": "存钱小猪",
  "en": "Penny Sail",
  "line": [
   "猪猪船和白帆拼出 4，金带绕着桅杆画出美元符号。",
   "A piggy bank and its sail form a 4. Gold ribbon curls into a dollar sign."
  ],
  "hello": [
   "满载金币出航！",
   "Setting sail with coins!"
  ],
  "colors": [
   "#fff0f6",
   "#ffaad0",
   "#eb629a",
   "#912c62"
  ],
  "key": "4",
  "legend": "$ 4",
  "group": "digits",
  "look": [
   "none",
   "monocle",
   "sailor",
   1
  ]
 },
 {
  "id": "Digit5",
  "zh": "滑板壁虎",
  "en": "Kickflip",
  "line": [
   "小壁虎卷成 5，斜板与两只车轮拼出百分号。",
   "A gecko curls into a 5. The slanted board and wheels make a percent sign."
  ],
  "hello": [
   "一起去滑板场！",
   "Watch this kickflip!"
  ],
  "colors": [
   "#f7ffbf",
   "#a6ec52",
   "#40b649",
   "#1d6b47"
  ],
  "key": "5",
  "legend": "% 5",
  "group": "digits",
  "look": [
   "none",
   "sun",
   "phones",
   0
  ]
 },
 {
  "id": "Digit6",
  "zh": "松果卷尾",
  "en": "Hazel",
  "line": [
   "尖耳朵像脱字符，松鼠的蓬松尾巴卷成 6。",
   "The squirrel has a caret for ears and a fluffy 6 for a tail."
  ],
  "hello": [
   "分你一颗松果！",
   "Want a shiny acorn?"
  ],
  "colors": [
   "#fff1cf",
   "#ffba63",
   "#df7331",
   "#853827"
  ],
  "key": "6",
  "legend": "^ 6",
  "group": "digits",
  "look": [
   "none",
   "round",
   "knit",
   2
  ]
 },
 {
  "id": "Digit7",
  "zh": "彩带舞者",
  "en": "Ribbon Dancer",
  "line": [
   "沿着 7 形平衡木滑下，彩带绕出一个 &。",
   "The dancer glides along a 7, trailing an ampersand ribbon."
  ],
  "hello": [
   "稳稳落地！",
   "Stuck the landing!"
  ],
  "colors": [
   "#fceeff",
   "#d694ff",
   "#944fe0",
   "#4f2785"
  ],
  "key": "7",
  "legend": "& 7",
  "group": "digits",
  "look": [
   "bow",
   "none",
   "wreath",
   3
  ]
 },
 {
  "id": "Digit8",
  "zh": "星芒小章鱼",
  "en": "Star Arms",
  "line": [
   "两团圆滚滚的身体叠成 8，触手向外展开成星号。",
   "Two round lobes form an 8. Little arms stretch into an asterisk."
  ],
  "hello": [
   "击个掌吧！",
   "High five!"
  ],
  "colors": [
   "#e2fbff",
   "#65d8ff",
   "#2587e8",
   "#224391"
  ],
  "key": "8",
  "legend": "* 8",
  "group": "digits",
  "look": [
   "beret",
   "none",
   "bell",
   4
  ]
 },
 {
  "id": "Digit9",
  "zh": "弯月气球",
  "en": "Balloon Nine",
  "line": [
   "左括号是气球的翅膀，长尾巴在风里飘成 9。",
   "A curved bracket makes a wing and the tail completes a 9."
  ],
  "hello": [
   "乘着微风飘高高！",
   "Floating high on a breeze!"
  ],
  "colors": [
   "#fff8c9",
   "#ffd059",
   "#f58a2e",
   "#9c4128"
  ],
  "key": "9",
  "legend": "( 9",
  "group": "digits",
  "look": [
   "none",
   "star",
   "camera",
   2
  ]
 },
 {
  "id": "Grave",
  "zh": "冲浪鳐",
  "en": "Ripple",
  "line": [
   "波浪号是舒展的翅膀，反引号藏在上翘的尾尖。",
   "A tilde spans the fins and a backtick tips the tail."
  ],
  "hello": [
   "浪来啦！",
   "Ride the swell!"
  ],
  "colors": [
   "#effcff",
   "#8de5ff",
   "#5695ee",
   "#4751b1"
  ],
  "look": [
   "none",
   "sun",
   "sailor",
   0
  ],
  "key": "反引号",
  "legend": "~ `",
  "group": "marks"
 },
 {
  "id": "Minus",
  "zh": "双层饼干",
  "en": "Crumb",
  "line": [
   "短横和下划线叠在一起，夹着一层软糖。",
   "A dash and an underscore sandwich a gummy filling."
  ],
  "hello": [
   "掰一半给你。",
   "Half for you!"
  ],
  "colors": [
   "#fff4b2",
   "#ffc743",
   "#df8a2c",
   "#7e3d28"
  ],
  "look": [
   "chef",
   "none",
   "tie",
   0
  ],
  "key": "-",
  "legend": "_ -",
  "group": "marks"
 },
 {
  "id": "Equal",
  "zh": "急救包",
  "en": "Patch",
  "line": [
   "两道等号绑带中间，亮着加号形的小灯。",
   "An equals sign straps a glowing plus in place."
  ],
  "hello": [
   "小伤口交给我。",
   "All patched up!"
  ],
  "colors": [
   "#fff0be",
   "#ff8663",
   "#f34c40",
   "#92233a"
  ],
  "look": [
   "cap",
   "half",
   "none",
   2
  ],
  "key": "=",
  "legend": "+ =",
  "group": "marks"
 },
 {
  "id": "BracketL",
  "zh": "翻页书龙",
  "en": "Folio",
  "line": [
   "方括号撑起书脊，花括号卷成两片书页。",
   "A square spine opens into curly pages."
  ],
  "hello": [
   "从这页读起吧。",
   "Let's start here."
  ],
  "colors": [
   "#efdfff",
   "#bc9aff",
   "#8059d6",
   "#4a287c"
  ],
  "look": [
   "wizard",
   "monocle",
   "none",
   1
  ],
  "key": "[",
  "legend": "【 { [",
  "group": "marks"
 },
 {
  "id": "BracketR",
  "zh": "花茶壶",
  "en": "Chai",
  "line": [
   "右方括号做壶把，右花括号勾出茶壶的肚子。",
   "A square handle meets a curly teapot rim."
  ],
  "hello": [
   "茶刚刚好。",
   "Tea is ready!"
  ],
  "colors": [
   "#ffe8a4",
   "#ff9674",
   "#e35561",
   "#8c344b"
  ],
  "look": [
   "none",
   "round",
   "wreath",
   0
  ],
  "key": "]",
  "legend": "】 } ]",
  "group": "marks"
 },
 {
  "id": "Backslash",
  "zh": "竹节虫",
  "en": "Bamboo",
  "line": [
   "反斜杠撑起斜身，竖线是它笔直的手杖。",
   "A backslash leans on a straight pipe staff."
  ],
  "hello": [
   "慢慢走，别着急。",
   "Easy does it."
  ],
  "colors": [
   "#c9ffee",
   "#42e3ae",
   "#219887",
   "#105659"
  ],
  "look": [
   "cowboy",
   "none",
   "phones",
   4
  ],
  "key": "反斜杠",
  "legend": "| \\",
  "group": "marks"
 },
 {
  "id": "Semi",
  "zh": "初雪团",
  "en": "Flurry",
  "line": [
   "冒号是上下两团雪，分号的小尾巴在雪地划出一道弧。",
   "Colon snowballs leave a semicolon trail."
  ],
  "hello": [
   "再滚一圈！",
   "One more roll!"
  ],
  "colors": [
   "#effcff",
   "#8de5ff",
   "#5695ee",
   "#4751b1"
  ],
  "look": [
   "wool",
   "round",
   "knit",
   0
  ],
  "key": ";",
  "legend": ": ;",
  "group": "marks"
 },
 {
  "id": "Quote",
  "zh": "引语精灵",
  "en": "Echo",
  "line": [
   "一对引号化成耳朵，单引号是它飘起的小尾巴。",
   "Quote marks perk up as ears and a little tail."
  ],
  "hello": [
   "想说就说吧。",
   "Tell me a story."
  ],
  "colors": [
   "#fceaff",
   "#e5beff",
   "#9179e9",
   "#593699"
  ],
  "look": [
   "none",
   "heart",
   "longtie",
   0
  ],
  "key": "'",
  "legend": "\" '",
  "group": "marks"
 },
 {
  "id": "Slash",
  "zh": "好奇小恐龙",
  "en": "Curio",
  "line": [
   "问号勾出长脖子，斜杠撑起尾巴。",
   "A question-mark neck balances a slash-shaped tail."
  ],
  "hello": [
   "为什么呀？",
   "How come?"
  ],
  "colors": [
   "#f3ffaf",
   "#abea4b",
   "#27b979",
   "#116255"
  ],
  "look": [
   "bucket",
   "round",
   "none",
   1
  ],
  "key": "/",
  "legend": "? /",
  "group": "marks"
 },
 {
  "id": "Tab",
  "zh": "快递蜗牛",
  "en": "Tabby",
  "line": [
   "箭头穿过条纹螺壳，触角碰到下一条竖线。",
   "An arrow shell races to the next tab stop."
  ],
  "hello": [
   "下一站到了！",
   "Next stop!"
  ],
  "colors": [
   "#fff0a2",
   "#ffa134",
   "#ef6721",
   "#8b3729"
  ],
  "look": [
   "cap",
   "goggles",
   "none",
   2
  ],
  "key": "Tab",
  "legend": "Tab",
  "group": "system"
 },
 {
  "id": "CapsLock",
  "zh": "长明灯",
  "en": "Glowkeeper",
  "line": [
   "大写箭头撑起灯罩，底下的小横线是发光的开关。",
   "The Caps Lock arrow makes a lampshade above a glowing switch."
  ],
  "hello": [
   "灯亮啦！",
   "Lights on!"
  ],
  "colors": [
   "#fff4b2",
   "#ffc743",
   "#df8a2c",
   "#7e3d28"
  ],
  "look": [
   "none",
   "monocle",
   "longtie",
   3
  ],
  "key": "Caps Lock",
  "legend": "Caps",
  "group": "system"
 },
 {
  "id": "Shift",
  "zh": "上升火箭",
  "en": "Lift",
  "line": [
   "向上箭头长出两侧机翼，点火时喷出火花。",
   "An upward arrow takes off on tiny jets."
  ],
  "hello": [
   "三，二，一！",
   "Three, two, one!"
  ],
  "colors": [
   "#fff0be",
   "#ff8663",
   "#f34c40",
   "#92233a"
  ],
  "look": [
   "none",
   "goggles",
   "bell",
   1
  ],
  "key": "⇧ Shift",
  "legend": "⇧ Shift",
  "group": "system"
 },
 {
  "id": "Control",
  "zh": "山顶风筝",
  "en": "Crest",
  "line": [
   "控制键的折角撑起风筝，彩带在风中摇摆。",
   "A chevron holds the kite above its dancing ribbon."
  ],
  "hello": [
   "风向正好。",
   "Perfect breeze!"
  ],
  "colors": [
   "#ffffca",
   "#ffe052",
   "#f59324",
   "#9b472a"
  ],
  "look": [
   "none",
   "square",
   "sailor",
   1
  ],
  "key": "⌃ Control",
  "legend": "⌃ Ctrl",
  "group": "system"
 },
 {
  "id": "Option",
  "zh": "变轨队长",
  "en": "Switchback",
  "line": [
   "长坡和短横铺出两条轨道，小车准备变道。",
   "The Option symbol forks into two rails for a tiny tram."
  ],
  "hello": [
   "走另一条路吧。",
   "Let's switch tracks."
  ],
  "colors": [
   "#bdffff",
   "#54d6cb",
   "#1c9895",
   "#175373"
  ],
  "look": [
   "cap",
   "round",
   "phones",
   0
  ],
  "key": "⌥ Option",
  "legend": "⌥ Opt",
  "group": "system"
 },
 {
  "id": "Command",
  "key": "⌘ Command",
  "legend": "⌘",
  "zh": "幸运精灵",
  "en": "Lucky",
  "line": [
   "一根藤绕出 ⌘ 的四个环，每一环都长出一片幸运叶。",
   "A vine traces the four lucky loops of the Command key."
  ],
  "hello": [
   "四份好运都给你！",
   "Four wishes for you!"
  ],
  "look": [
   "none",
   "monocle",
   "tie",
   4
  ],
  "colors": [
   "#afffc3",
   "#33dfa0",
   "#00aa81",
   "#086156"
  ],
  "group": "system"
 },
 {
  "id": "Fn",
  "zh": "小小行星",
  "en": "Atlas",
  "line": [
   "地球键的经纬线变成一圈环绕小行星的轨道。",
   "Globe lines orbit a planet full of hidden functions."
  ],
  "hello": [
   "换条轨道看看。",
   "Try another orbit."
  ],
  "colors": [
   "#cefaff",
   "#68b9ff",
   "#3677d4",
   "#304884"
  ],
  "look": [
   "aviator",
   "none",
   "phones",
   2
  ],
  "key": "Fn",
  "legend": "Fn",
  "group": "system"
 },
 {
  "id": "Win",
  "zh": "窗台风车",
  "en": "Breezy",
  "line": [
   "四扇弧形窗叶围着窗台上的小精灵转动。",
   "Four curved window vanes spin around a sprite."
  ],
  "hello": [
   "窗外起风啦。",
   "A windy day!"
  ],
  "colors": [
   "#cefaff",
   "#68b9ff",
   "#3677d4",
   "#304884"
  ],
  "look": [
   "bow",
   "none",
   "bell",
   4
  ],
  "key": "Win",
  "legend": "Win",
  "group": "system"
 },
 {
  "id": "Alt",
  "zh": "云上飞艇",
  "en": "Zephyr",
  "line": [
   "双层舷窗照出两条航线，摇动尾翼就能转向。",
   "Twin portholes reveal alternate flight paths."
  ],
  "hello": [
   "换个方向去旅行。",
   "A different course!"
  ],
  "colors": [
   "#ffe8a4",
   "#ff9674",
   "#e35561",
   "#8c344b"
  ],
  "look": [
   "aviator",
   "goggles",
   "none",
   2
  ],
  "key": "Alt",
  "legend": "Alt",
  "group": "system"
 },
 {
  "id": "Delete",
  "zh": "向前鲨",
  "en": "Chomp",
  "line": [
   "朝右的大嘴咬住前进箭头，背鳍跟着摇摆。",
   "A right-facing shark chomps the next arrow."
  ],
  "hello": [
   "前面我来清理！",
   "Path cleared!"
  ],
  "colors": [
   "#cefaff",
   "#68b9ff",
   "#3677d4",
   "#304884"
  ],
  "look": [
   "none",
   "pixel",
   "phones",
   4
  ],
  "key": "向前删除",
  "legend": "Del",
  "group": "system"
 },
 {
  "id": "Clear",
  "zh": "泡沫海绵",
  "en": "Suds",
  "line": [
   "海绵擦出白色交叉泡沫，再把小气泡吹走。",
   "A sponge sweeps crossed suds into bubbles."
  ],
  "hello": [
   "又亮晶晶啦！",
   "Sparkly clean!"
  ],
  "colors": [
   "#ffffca",
   "#ffe052",
   "#f59324",
   "#9b472a"
  ],
  "look": [
   "chef",
   "none",
   "leaf",
   1
  ],
  "key": "Clear",
  "legend": "Clear",
  "group": "system"
 },
 {
  "id": "F1",
  "zh": "问号灯灵",
  "en": "Hint Lantern",
  "line": [
   "发光的问号灯提着圆光球，随时点亮求助提示。",
   "A glowing question-mark lantern sprite ready to help."
  ],
  "hello": [
   "迷路了吗？我来为你点灯！",
   "Need a hint? Let me light the way!"
  ],
  "colors": [
   "#fffbd0",
   "#ffcf48",
   "#ed8622",
   "#8a3c1d"
  ],
  "key": "F1",
  "legend": "F1",
  "group": "function",
  "look": [
   "wizard",
   "none",
   "watch",
   3
  ]
 },
 {
  "id": "F2",
  "zh": "名签小裁缝",
  "en": "Nib Tailor",
  "line": [
   "拿笔尖当针，给新名字缝上小标签。",
   "A nib for a needle, stitching a new name on each tag."
  ],
  "hello": [
   "今天想换个名字吗？",
   "Ready for a freshly inked title?"
  ],
  "colors": [
   "#d9d2ff",
   "#7f6bf2",
   "#4737b0",
   "#251c63"
  ],
  "key": "F2",
  "legend": "F2",
  "group": "function",
  "look": [
   "beret",
   "half",
   "none",
   2
  ]
 },
 {
  "id": "F3",
  "zh": "望远蟹",
  "en": "Spyglass Crab",
  "line": [
   "小螃蟹举起望远镜，找找角落里藏着什么。",
   "A little crab scans every corner through a brass scope."
  ],
  "hello": [
   "发现亮晶晶的小宝贝啦！",
   "Spotted something shiny over there!"
  ],
  "colors": [
   "#ffe1b8",
   "#ff8459",
   "#de4440",
   "#822038"
  ],
  "key": "F3",
  "legend": "F3",
  "group": "function",
  "look": [
   "none",
   "none",
   "camera",
   4
  ]
 },
 {
  "id": "F4",
  "zh": "星光门",
  "en": "Fold Door",
  "line": [
   "小门一折，门后露出一片星空。",
   "A folded door opens onto a sky full of stars."
  ],
  "hello": [
   "谢幕啦，穿过这扇门吧！",
   "Curtain call—step right through!"
  ],
  "colors": [
   "#cfe6ff",
   "#5c9cff",
   "#2e5cc4",
   "#1b2e70"
  ],
  "key": "F4",
  "legend": "F4",
  "group": "function",
  "look": [
   "wizard",
   "monocle",
   "tie",
   2
  ]
 },
 {
  "id": "F5",
  "zh": "回澜龙",
  "en": "Eddy Drake",
  "line": [
   "尾鳍绕成刷新箭头，转一圈就能掀起新水花。",
   "A looping water dragon whose arrow tail swirls fresh currents."
  ],
  "hello": [
   "清泉转一圈，焕然一新！",
   "One crisp swirl and everything sparkles!"
  ],
  "colors": [
   "#d2fff7",
   "#3fdcc8",
   "#1399a3",
   "#154f6b"
  ],
  "key": "F5",
  "legend": "F5",
  "group": "function",
  "look": [
   "none",
   "pilot",
   "sailor",
   4
  ]
 },
 {
  "id": "F6",
  "zh": "弹跳靴",
  "en": "Spring Boots",
  "line": [
   "踩着两根弹簧，从一双靴子跳到另一双。",
   "Brass springs bounce from one boot to the next."
  ],
  "hello": [
   "咚的一声，跳向下一处！",
   "Boing! Ready for the next leap?"
  ],
  "colors": [
   "#fff0ba",
   "#ffb142",
   "#e36d24",
   "#7d3124"
  ],
  "key": "F6",
  "legend": "F6",
  "group": "function",
  "look": [
   "cap",
   "none",
   "phones",
   0
  ]
 },
 {
  "id": "F7",
  "zh": "校对雀",
  "en": "Quillfinch",
  "line": [
   "羽毛当笔，飞过的那行字就校对好了。",
   "With a quill for a wing, this finch checks each line."
  ],
  "hello": [
   "这页字句全都妥帖啦！",
   "Every note on this page looks crisp!"
  ],
  "colors": [
   "#e9ffbf",
   "#8cd959",
   "#3ba35c",
   "#1d574b"
  ],
  "key": "F7",
  "legend": "F7",
  "group": "function",
  "look": [
   "none",
   "round",
   "longtie",
   0
  ]
 },
 {
  "id": "F8",
  "zh": "双柱琴",
  "en": "Pause Marimba",
  "line": [
   "两根琴柱并在一起，给旋律加个暂停。",
   "The two bars of a marimba double as a pause sign."
  ],
  "hello": [
   "嘘，歇半拍！",
   "Hush—let's hold this beat together!"
  ],
  "colors": [
   "#ffd6e0",
   "#ff6e8e",
   "#cf3466",
   "#6e1a46"
  ],
  "key": "F8",
  "legend": "F8",
  "group": "function",
  "look": [
   "none",
   "round",
   "tie",
   3
  ]
 },
 {
  "id": "F9",
  "zh": "幕布精灵",
  "en": "Curtain",
  "line": [
   "拉开红丝绒幕布，小小的舞台就亮了。",
   "A velvet theater curtain sprite that parts to reveal a tiny glowing stage."
  ],
  "hello": [
   "就要开场啦！",
   "Curtain up, take your seat!"
  ],
  "colors": [
   "#ffd8e5",
   "#f25c86",
   "#b82557",
   "#5c1638"
  ],
  "key": "F9",
  "legend": "F9",
  "group": "function",
  "look": [
   "beret",
   "none",
   "tie",
   4
  ]
 },
 {
  "id": "F10",
  "zh": "静音号手",
  "en": "Mute Horn",
  "line": [
   "丝带在喇叭口交叉打结，铜号的声音也变轻了。",
   "Two crossed ribbons hush the brass horn."
  ],
  "hello": [
   "嘘，这一小节轻点吹。",
   "Shh, let us play this part softly."
  ],
  "colors": [
   "#fff0ba",
   "#ffb43b",
   "#e66f22",
   "#7d2f24"
  ],
  "key": "F10",
  "legend": "F10",
  "group": "function",
  "look": [
   "none",
   "round",
   "phones",
   3
  ]
 },
 {
  "id": "F11",
  "zh": "撑屏小丑",
  "en": "Full Stretch",
  "line": [
   "小丑一跃而起，伸手蹬腿，刚好撑住画面的四个角。",
   "An acrobat stretches to the four corners of the screen."
  ],
  "hello": [
   "再伸一点就够到了！",
   "Watch me stretch to all four corners!"
  ],
  "colors": [
   "#d6f8ff",
   "#56d2ff",
   "#3377e6",
   "#253175"
  ],
  "key": "F11",
  "legend": "F11",
  "group": "function",
  "look": [
   "cap",
   "star",
   "none",
   4
  ]
 },
 {
  "id": "F12",
  "zh": "水晶矿工",
  "en": "Gem Digger",
  "line": [
   "轻轻敲开一块石头，里面藏着一层层紫水晶。",
   "A tap reveals layers of violet crystal inside a stone."
  ],
  "hello": [
   "猜猜里面藏着什么？",
   "Peek inside my freshly split crystal layers!"
  ],
  "colors": [
   "#f6e0ff",
   "#be74ff",
   "#7838cc",
   "#391c6e"
  ],
  "key": "F12",
  "legend": "F12",
  "group": "function",
  "look": [
   "none",
   "goggles",
   "camera",
   2
  ]
 },
 {
  "id": "F13",
  "zh": "快门小匠",
  "en": "Shutterbug",
  "line": [
   "老相机展开折叠风箱，闪光灯照亮圆圆的镜头。",
   "An old camera unfolds its bellows as the flash lights up the lens."
  ],
  "hello": [
   "看这里，咔嚓！",
   "Hold still, click for a keepsake!"
  ],
  "colors": [
   "#d6ffea",
   "#52d9a8",
   "#1b9980",
   "#134a54"
  ],
  "key": "F13",
  "legend": "F13",
  "group": "function",
  "look": [
   "bucket",
   "none",
   "camera",
   1
  ]
 },
 {
  "id": "F14",
  "zh": "卷轴信使",
  "en": "Scroll Keeper",
  "line": [
   "转动木轴，卷起来的故事就能接着读了。",
   "A turn of the wooden spools reveals the next part of the story."
  ],
  "hello": [
   "上回读到哪儿啦？",
   "Unfurling the scroll for the next chapter!"
  ],
  "colors": [
   "#fff7d4",
   "#ffd479",
   "#df9642",
   "#7c4328"
  ],
  "key": "F14",
  "legend": "F14",
  "group": "function",
  "look": [
   "none",
   "half",
   "watch",
   4
  ]
 },
 {
  "id": "F15",
  "zh": "沙漏獭",
  "en": "Sand Otter",
  "line": [
   "小水獭抱着沙漏，等最后一粒沙落下就打个盹。",
   "An otter cradles an hourglass, waiting for the last grain before a nap."
  ],
  "hello": [
   "一起打个盹吧。",
   "Sand drifts slow, time for a cozy nap."
  ],
  "colors": [
   "#ffe9c7",
   "#e89e64",
   "#b35e3c",
   "#5c2d2c"
  ],
  "key": "F15",
  "legend": "F15",
  "group": "function",
  "look": [
   "wool",
   "none",
   "watch",
   3
  ]
 },
 {
  "id": "Left",
  "zh": "冰原海豹",
  "en": "Floe",
  "line": [
   "左箭头是滑行的海豹，尾鳍一摆，身后就飘起冰花。",
   "A plump arctic seal glides into a left arrow with a wagging fluke."
  ],
  "hello": [
   "向左滑，跟上我！",
   "Gliding left!"
  ],
  "colors": [
   "#ecfcff",
   "#88e1fa",
   "#3b9de0",
   "#224d86"
  ],
  "key": "← 左",
  "legend": "←",
  "group": "nav",
  "look": [
   "wool",
   "none",
   "sailor",
   2
  ]
 },
 {
  "id": "Up",
  "zh": "乘风纸鹤",
  "en": "Up Crane",
  "line": [
   "展翅成箭尖、长尾作箭杆，一按就乘风起飞的纸鹤。",
   "Folded crane wings form the arrow tip above a long tail."
  ],
  "hello": [
   "收好折痕，我们往高处飞！",
   "Wings crisp—let us soar upward!"
  ],
  "colors": [
   "#e8fbff",
   "#76d5ff",
   "#358ee8",
   "#24428a"
  ],
  "key": "↑ 上",
  "legend": "↑",
  "group": "nav",
  "look": [
   "aviator",
   "none",
   "longtie",
   0
  ]
 },
 {
  "id": "Down",
  "zh": "枫叶伞兵",
  "en": "Samara",
  "line": [
   "枫树种子撑开小伞，两只靴子合成向下的箭头。",
   "A maple seed parachuter drifts down on chunky arrowhead boots."
  ],
  "hello": [
   "快着陆啦！",
   "Drifting down!"
  ],
  "colors": [
   "#ffe8ec",
   "#ff8598",
   "#db3556",
   "#6f1a3b"
  ],
  "key": "↓ 下",
  "legend": "↓",
  "group": "nav",
  "look": [
   "none",
   "pilot",
   "leaf",
   0
  ]
 },
 {
  "id": "Right",
  "zh": "疾风走鹃",
  "en": "Dasher",
  "line": [
   "长长的尾羽连着尖嘴，奔跑时拉成一道向右的箭头。",
   "A desert bird stretches its beak and tail into a right arrow."
  ],
  "hello": [
   "全速向右！",
   "Full speed right!"
  ],
  "colors": [
   "#fff3c4",
   "#ffb545",
   "#e85d2c",
   "#7c2635"
  ],
  "key": "→ 右",
  "legend": "→",
  "group": "nav",
  "look": [
   "none",
   "goggles",
   "tie",
   0
  ]
 },
 {
  "id": "Home",
  "zh": "暖屋龟",
  "en": "Hearth",
  "line": [
   "小龟背着一间绿屋顶的家，烟囱里飘出一缕炊烟。",
   "A cozy tortoise carries a folded gabled roof and puffing chimney."
  ],
  "hello": [
   "欢迎回家！",
   "Welcome home!"
  ],
  "colors": [
   "#eeffdf",
   "#97df86",
   "#459e67",
   "#205246"
  ],
  "key": "Home",
  "legend": "Home",
  "group": "nav",
  "look": [
   "none",
   "round",
   "watch",
   0
  ]
 },
 {
  "id": "End",
  "zh": "冲线小旗",
  "en": "Pennant",
  "line": [
   "小旗子挥起格子边，燕尾在终点线上翻飞。",
   "A checkered swallowtail finish pennant ripples boldly to the end."
  ],
  "hello": [
   "冲过终点！",
   "Cross the line!"
  ],
  "colors": [
   "#f6e9ff",
   "#bb8aff",
   "#7544d6",
   "#372070"
  ],
  "key": "End",
  "legend": "End",
  "group": "nav",
  "look": [
   "none",
   "sun",
   "longtie",
   2
  ]
 },
 {
  "id": "PageUp",
  "zh": "翻页纸鸢",
  "en": "Kiteleaf",
  "line": [
   "小风筝从书页里升起，尾巴把纸页向上拉。",
   "A paper kite lifts above folded book pages with a ribbon tail."
  ],
  "hello": [
   "翻到上页！",
   "Soaring up a page!"
  ],
  "colors": [
   "#e4fff8",
   "#6df0db",
   "#1db3ab",
   "#18586d"
  ],
  "key": "Page Up",
  "legend": "PgUp",
  "group": "nav",
  "look": [
   "none",
   "half",
   "tie",
   1
  ]
 },
 {
  "id": "PageDown",
  "zh": "流星书签",
  "en": "Cometmark",
  "line": [
   "书签像一颗小流星，带着金色尾巴落到下一页。",
   "A blazing bookmark meteor plunges straight through parted book pages."
  ],
  "hello": [
   "直冲下页！",
   "Diving down a page!"
  ],
  "colors": [
   "#eaefff",
   "#8aa4ff",
   "#485cd4",
   "#23276b"
  ],
  "key": "Page Down",
  "legend": "PgDn",
  "group": "nav",
  "look": [
   "none",
   "monocle",
   "watch",
   3
  ]
 },
 {
  "id": "Num0",
  "zh": "汽笛零号",
  "en": "Zero Loco",
  "line": [
   "横宽圆滚的蒸汽车头载着零字驾驶室，吐出圆烟圈。",
   "A stout oval locomotive with a round zero cab."
  ],
  "hello": [
   "呜呜——零号专列准点发车！",
   "Choo-choo! Zero Express is rolling!"
  ],
  "colors": [
   "#dcffe9",
   "#48d49c",
   "#16967a",
   "#104c52"
  ],
  "key": "小键盘 0",
  "legend": "Num 0",
  "group": "pad",
  "look": [
   "cap",
   "square",
   "none",
   0
  ]
 },
 {
  "id": "Num1",
  "zh": "领航灯塔",
  "en": "Beacon",
  "line": [
   "灯塔顶端伸出一盏小灯，在雾里照出 1 的斜角。",
   "A lantern at the top of the tower makes the angled tip of a 1."
  ],
  "hello": [
   "跟着光走！",
   "Fog is clear—follow the beam!"
  ],
  "colors": [
   "#fffef4",
   "#d9ecf7",
   "#88b5d6",
   "#425f8a"
  ],
  "key": "小键盘 1",
  "legend": "Num 1",
  "group": "pad",
  "look": [
   "none",
   "round",
   "sailor",
   0
  ]
 },
 {
  "id": "Num2",
  "zh": "天鹅脚踏艇",
  "en": "Swan Boat",
  "line": [
   "天鹅的长脖子弯成 2，脚下是滑过湖面的船身。",
   "A swan neck curves into a 2 above a flat pedal-boat hull."
  ],
  "hello": [
   "一起踩水花！",
   "Pedal up some spray—let's cruise!"
  ],
  "colors": [
   "#fff9dc",
   "#ffdf85",
   "#ff9a52",
   "#c24e44"
  ],
  "key": "小键盘 2",
  "legend": "Num 2",
  "group": "pad",
  "look": [
   "none",
   "heart",
   "wreath",
   0
  ]
 },
 {
  "id": "Num3",
  "zh": "三叶气垫车",
  "en": "Tri-Hover",
  "line": [
   "两层气囊鼓出 3 的弧线，车把正好嵌在腰间。",
   "Two air cushions curl into a 3 around a little handlebar."
  ],
  "hello": [
   "气垫充好啦！",
   "Cushions inflated—hovering off!"
  ],
  "colors": [
   "#ebffda",
   "#7ef0a6",
   "#1ec28b",
   "#146e68"
  ],
  "key": "小键盘 3",
  "legend": "Num 3",
  "group": "pad",
  "look": [
   "cap",
   "none",
   "tie",
   4
  ]
 },
 {
  "id": "Num4",
  "zh": "折纸四足虫",
  "en": "Fold Walker",
  "line": [
   "纸角一折，斜背和横梁就立成了 4。",
   "Angled paper folds and four walker legs form a crisp 4."
  ],
  "hello": [
   "一二，一二，开步走！",
   "Fold and march!"
  ],
  "colors": [
   "#ffe6f4",
   "#ff8cc8",
   "#d94695",
   "#6e2663"
  ],
  "key": "小键盘 4",
  "legend": "Num 4",
  "group": "pad",
  "look": [
   "none",
   "pixel",
   "watch",
   1
  ]
 },
 {
  "id": "Num5",
  "zh": "发条小潜艇",
  "en": "Windup Sub",
  "line": [
   "潜望镜和圆鼓鼓的舱底连成 5，拧紧发条就下潜。",
   "A flat conning deck curls into a round belly forming a 5."
  ],
  "hello": [
   "咕嘟，出发！",
   "Key wound tight—diving down!"
  ],
  "colors": [
   "#fff8b8",
   "#ffd043",
   "#f28522",
   "#9e3b24"
  ],
  "key": "小键盘 5",
  "legend": "Num 5",
  "group": "pad",
  "look": [
   "none",
   "goggles",
   "sailor",
   1
  ]
 },
 {
  "id": "Num6",
  "zh": "卷卷履带虫",
  "en": "Tread Curl",
  "line": [
   "毛毛虫抱住尾巴，把自己卷成 6 形车轮。",
   "A caterpillar hugs its tail to make a wheel shaped like a 6."
  ],
  "hello": [
   "咕噜噜，向前滚！",
   "Curled up tight—rolling right ahead!"
  ],
  "colors": [
   "#f4ffc2",
   "#b9ee4a",
   "#52b83b",
   "#22663a"
  ],
  "key": "小键盘 6",
  "legend": "Num 6",
  "group": "pad",
  "look": [
   "wool",
   "none",
   "leaf",
   3
  ]
 },
 {
  "id": "Num7",
  "zh": "攀爬小吊车",
  "en": "Climb Crane",
  "line": [
   "横臂搭在斜塔上，小吊车立成了 7。",
   "A flat crane jib meets a slanted mast to build a bold 7."
  ],
  "hello": [
   "交给我来吊！",
   "Hook locked in—lifting it up!"
  ],
  "colors": [
   "#ffe5d6",
   "#ff8459",
   "#e03e3e",
   "#7a2238"
  ],
  "key": "小键盘 7",
  "legend": "Num 7",
  "group": "pad",
  "look": [
   "cowboy",
   "sun",
   "none",
   1
  ]
 },
 {
  "id": "Num8",
  "zh": "双舱漫游车",
  "en": "Twin Rover",
  "line": [
   "两层太空舱叠成 8，小履带准备爬上月球。",
   "Two stacked pods form an 8 on a pair of lunar tracks."
  ],
  "hello": [
   "准备登月！",
   "Both pods pressurized—ready to rove!"
  ],
  "colors": [
   "#eef0ff",
   "#a9b4ff",
   "#636ae8",
   "#2d327d"
  ],
  "key": "小键盘 8",
  "legend": "Num 8",
  "group": "pad",
  "look": [
   "none",
   "pilot",
   "phones",
   0
  ]
 },
 {
  "id": "Num9",
  "zh": "拖尾小卫星",
  "en": "Orbit Nine",
  "line": [
   "圆圆的卫星拖着一根弯天线，在轨道上画出 9。",
   "A satellite and its trailing antenna trace a 9 in orbit."
  ],
  "hello": [
   "嘀嘀，信号满格！",
   "Beep-beep—orbital signal full!"
  ],
  "colors": [
   "#e6fdff",
   "#6ce4ff",
   "#259be8",
   "#204691"
  ],
  "key": "小键盘 9",
  "legend": "Num 9",
  "group": "pad",
  "look": [
   "none",
   "round",
   "bell",
   4
  ]
 },
 {
  "id": "NumAdd",
  "zh": "加号直升机",
  "en": "Pluscopter",
  "line": [
   "机舱向四周伸展成加号，头顶的旋翼转起来就起飞。",
   "The cabin forms a plus sign below the spinning blades."
  ],
  "hello": [
   "旋翼转起来啦！",
   "Ready for takeoff!"
  ],
  "colors": [
   "#fff3c4",
   "#ff9c38",
   "#e85524",
   "#8f2822"
  ],
  "key": "小键盘 +",
  "legend": "Num +",
  "group": "pad",
  "look": [
   "none",
   "pilot",
   "bell",
   0
  ]
 },
 {
  "id": "NumSub",
  "zh": "横杠滑翔翼",
  "en": "Dashglider",
  "line": [
   "两翼伸成一条减号，贴着风轻轻滑过。",
   "The wings stretch into a single minus sign."
  ],
  "hello": [
   "搭一程顺风吧！",
   "Catch a breeze with me!"
  ],
  "colors": [
   "#e6ffff",
   "#6be2ff",
   "#2298e6",
   "#254b8a"
  ],
  "key": "小键盘 -",
  "legend": "Num -",
  "group": "pad",
  "look": [
   "aviator",
   "none",
   "sailor",
   2
  ]
 },
 {
  "id": "NumMul",
  "zh": "星涡水母",
  "en": "Starjelly",
  "line": [
   "六条星星触手围着水母，拼成小键盘上的星号。",
   "Six star-tipped arms make the asterisk on the multiply key."
  ],
  "hello": [
   "星星也会游泳！",
   "See the stars swim!"
  ],
  "colors": [
   "#ffe6ff",
   "#e882ff",
   "#9f44e8",
   "#4d2280"
  ],
  "key": "小键盘 *",
  "legend": "Num *",
  "group": "pad",
  "look": [
   "none",
   "star",
   "phones",
   4
  ]
 },
 {
  "id": "NumDiv",
  "zh": "滑浪小管",
  "en": "Slashsurfer",
  "line": [
   "沿着一根斜斜的水管冲浪，滑出除法键的斜线。",
   "A tube rides the wave at the angle of a division slash."
  ],
  "hello": [
   "顺着浪花走！",
   "Ride the wave!"
  ],
  "colors": [
   "#e8ffcb",
   "#74ee7d",
   "#17b874",
   "#145c54"
  ],
  "key": "小键盘 /",
  "legend": "Num /",
  "group": "pad",
  "look": [
   "none",
   "goggles",
   "wreath",
   3
  ]
 },
 {
  "id": "NumEq",
  "zh": "双轨缆车",
  "en": "Railtwin",
  "line": [
   "上面的缆车和下面的轨道，刚好凑成等号。",
   "The car and its track make the two strokes of an equals sign."
  ],
  "hello": [
   "两条线，刚刚好。",
   "Two lines, perfectly level!"
  ],
  "colors": [
   "#ffe6df",
   "#ff6d6a",
   "#d92b48",
   "#781938"
  ],
  "key": "小键盘 =",
  "legend": "Num =",
  "group": "pad",
  "look": [
   "cap",
   "square",
   "longtie",
   4
  ]
 },
 {
  "id": "NumDot",
  "zh": "珍珠潜水员",
  "en": "Pearldiver",
  "line": [
   "小数点变成一颗潜水珠，吐着泡泡往下潜。",
   "The decimal point becomes a pearl-shaped diving bell."
  ],
  "hello": [
   "咕噜，海底见！",
   "See you under the sea!"
  ],
  "colors": [
   "#fffaf0",
   "#8ce8df",
   "#249eb0",
   "#1c426e"
  ],
  "key": "小键盘 .",
  "legend": "Num .",
  "group": "pad",
  "look": [
   "none",
   "goggles",
   "watch",
   0
  ]
 },
 {
  "id": "NumEnter",
  "zh": "回车吊梯",
  "en": "Hooklift",
  "line": [
   "货梯在底部向左一拐，弯成回车箭头。",
   "The lift turns left at the bottom to trace a return arrow."
  ],
  "hello": [
   "叮，货物送到！",
   "Ding! Delivery here!"
  ],
  "colors": [
   "#fff7c2",
   "#ffd046",
   "#f08a1d",
   "#8c3d1e"
  ],
  "key": "小键盘回车",
  "legend": "Num ↵",
  "group": "pad",
  "look": [
   "none",
   "pixel",
   "longtie",
   1
  ]
 }
];
const rigMap={"B":"wing","E":"wing","H":"wing","M":"wing","V":"wing","Digit9":"wing","F7":"wing","Up":"wing","Down":"wing","Right":"wing","Alt":"wing","NumSub":"wing","Control":"wing","PageUp":"wing","PageDown":"wing","BracketL":"wing","Equal":"wing","D":"fin","W":"fin","X":"fin","Digit0":"fin","Digit4":"fin","Digit8":"fin","Grave":"fin","Delete":"fin","F5":"fin","Left":"fin","Num2":"fin","Num5":"fin","NumMul":"fin","NumDiv":"fin","NumDot":"fin","P":"fin","F":"paw","G":"paw","I":"paw","J":"paw","K":"paw","N":"paw","O":"paw","R":"paw","S":"paw","Y":"paw","Z":"paw","Digit2":"paw","Digit5":"paw","Digit6":"paw","Digit7":"paw","Minus":"paw","Backslash":"paw","Semi":"paw","Quote":"paw","Slash":"paw","Tab":"paw","CapsLock":"paw","Clear":"paw","F3":"paw","F15":"paw","Home":"paw","Num4":"paw","Num6":"paw","T":"paw","L":"mech","Q":"mech","U":"mech","Digit1":"mech","Shift":"mech","Option":"mech","Win":"mech","F2":"mech","F6":"mech","F8":"mech","F10":"mech","F11":"mech","F12":"mech","F13":"mech","Num0":"mech","Num1":"mech","Num3":"mech","Num7":"mech","Num8":"mech","Num9":"mech","NumAdd":"mech","NumEq":"mech","NumEnter":"mech","Digit3":"spark","BracketR":"spark","Command":"spark","Fn":"spark","F1":"spark","F4":"spark","F9":"spark","F14":"spark","End":"spark"};
const buddy=id=>companions.find(d=>d.id===id);
function signature(id){
 const [hat,eyes,neck,tone]=buddy(id).look;
 return {id,hat,eyes,neck,tone,finish:0};
}
const closet={"hat":[["none","不戴","None"],["beret","贝雷帽","Beret"],["wool","毛线帽","Beanie"],["cap","棒球帽","Cap"],["bow","蝴蝶结","Bow",1],["crown","小王冠","Crown",2],["cowboy","牛仔帽","Cowboy"],["wizard","巫师帽","Wizard"],["bucket","渔夫帽","Bucket"],["chef","厨师帽","Chef"],["aviator","飞行帽","Aviator"]],"neck":[["none","不戴","None"],["knit","针织围巾","Scarf"],["sailor","水手领","Sailor"],["tie","领结","Tie"],["leaf","嫩芽领巾","Sprig",0],["camera","小相机","Camera",1],["bell","铃铛","Bell"],["phones","耳机","Headset"],["watch","怀表","Watch"],["longtie","领带","Necktie"],["wreath","花环","Garland"]],"eyes":[["none","不戴","None"],["round","圆眼镜","Round"],["square","方眼镜","Square"],["sun","墨镜","Shades"],["star","星星镜","Stars"],["monocle","单片镜","Monocle"],["heart","爱心镜","Hearts"],["goggles","护目镜","Goggles"],["half","半框镜","Half rim"],["pixel","像素镜","Pixel"],["pilot","飞行镜","Aviator"]]};
const dyeBox=[
 ['#f0524b','#9f2536','#ff9280','番茄红','Tomato'],['#397fe1','#174589','#8ecbff','海盐蓝','Ocean'],
 ['#23a884','#096455','#88edbb','薄荷绿','Mint'],['#9160ce','#55338e','#d1acff','紫藤','Lilac'],['#ffb731','#ac5a19','#ffe999','蜂蜜黄','Honey']
];

function paintBuddy(canvas,gear,fx={},piece=''){
 const {id,hat,neck,eyes,tone}=gear,b=buddy(id);
 const p=canvas.getContext('2d');
 const unit=piece?160:fx.mini?179.2:256;
 p.setTransform(1,0,0,1,0,0);
 p.clearRect(0,0,canvas.width,canvas.height);
 p.scale(canvas.width/unit,canvas.height/unit);
 p.lineJoin=p.lineCap='round';
 if(fx.mini)p.translate(9.6,9.6);
 if(!piece&&!fx.mini)p.translate(48,64);
 const [pale,mid,deep,bottom]=b.colors;
 let {beat=0,lift=0,swing=0,lean=0,smile=false,blink=false,rest=false,
        wink=false,look=0,lookY=0,action=0,travel=0,hop=0,drop=0,thump=0,
        breath=0,hover=0,typing=0,party=0,nap=0,drift=0,grab=0,shadow=false}=fx;
 const awake=smile||wink||hover>.4||lift>.2||typing>0;
 const joy=smile; let motion=beat;
 const press=fx.press||0, reach=fx.reach||0, flair=fx.flair||0, wave=fx.wave||0, shy=fx.shy||0;
 const [cloth,shade,thread]=dyeBox[tone];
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
 const box=(x,y,w,h,r,...colors)=>{const q=new Path2D();q.roundRect(x,y,w,h,r);shape(q,...colors)};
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
     p.scale(1-.22*press,1+.65*press);
     for(const sign of [-1,1]){
       const ex=19*sign+look,closed=rest||blink||(!awake&&style==='cloud');
       disk(sign*28,10,7.5,4,style==='peak'?'#ffb592':'#ff9095',null);
       if(fx.dizzy){
         line('M-8 -1Q-8 -10 1 -9Q10 -8 8 1Q6 8 -1 7Q-7 5 -5 -1Q-3 -5 2 -2',ink,2.8);
       }else if(closed||joy||(wink&&sign===1)){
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
     if(shy>.18||press>.54){
       line('M-6 13Q0 6 6 13',plum,2.5);
       for(const sign of [-1,1]) at(19*sign,-15+2*shy,sign*22,1,()=>line('M-5 0H5',cocoa,2.3));
       disk(27,7,3,4,'#abecff',navy,1.1);
     }else if(style==='cat'||style==='lucky'){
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
     p.rotate((press*7+flair*4)*Math.PI/180);p.translate(-80,-76+thump*2+grab+press*4);eyewear();
   });
 }
 // Headwear rests on a crown line, neckwear on a collar line, independently of face scale.
 function dress(head,collar){
   const mount=([x,y,k,a=0],anchor,draw)=>{
     const cap=anchor===48;
     const deg=cap?-swing*.38+thump*6+grab*3:swing*.32+thump*5+beat*2;
     at(x,y+(cap?-2*grab-5*thump+press*13+flair*6:press*3),a+deg+(cap?1:-1)*flair*9,k,()=>{p.scale(cap?1:1+.23*press,1);p.translate(-80,-anchor);draw()});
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
     for(const [x,a] of [[-9,-9],[12,20]])at(x,-12,a+swing*.9+beat*14+thump*18+Math.sign(x)*(57*press+wave*32+shy*54)+reach*60,1,()=>{p.scale(1,1-.33*press);disk(0,-23,10,27,snow,navy);disk(0,-24,5,19,'#ffb3ba',null)});
     body('M-32 10Q-27 -30 10 -26Q33 -26 36 -4Q41 33 6 37Q-33 48 -32 10Z',-15,-15,67,navy);
     disk(1,6,28,22,snow,null);paw(-20,34-10*beat-12*reach,-8,.93);paw(31,31+7*lift-21*reach,-6,.97);
   });

   finishFace(57-5*motion,90+4*motion,.75,'cat',-12,[48-5*motion,64+4*motion,.66,-14],[61-5*motion,113+4*motion,.65,-12]);
   p.restore();p.restore();
   at(109+5*beat,47-6*beat,-34,1,()=>{shape('M-17 -7H1V-18L25 0L1 18V8H-17Z',brass,cocoa,2.4);icing('M4 -9L15 0',1.8)});
   if(!fx.solid&&action)for(let i=0;i<7;i++){
     const a=travel*6.28+i*.898;
     gleam(86+52*Math.cos(a),83+64*Math.sin(a),.67*action,white,deep);
   }
 }
 function cap_Backspace(){
   const bite=Math.max(0,reach,press*.6)||action*Math.pow(Math.sin(travel*3*Math.PI),2);
   const wipe=Math.max(0,Math.sin(Math.PI*clamp((travel-.16)/.76)));
   if(!fx.solid&&travel>0&&travel<.84){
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
   pivot(107,88,-13*wipe+8*beat-32*wave);
   shape('M118 108Q149 122 150 92L145 109Q161 106 166 94C167 117 152 130 118 119Z',mid,mint,2.6);
   p.restore();
   const croc='M9 81L46 34H137Q146 34 146 47V114Q146 124 135 124H51L'+(15+5*bite)+' '+(86+18*bite)+'L69 104Z';
   body(croc,56,49,118,mint);layer(croc,()=>{
     shape('M115 28H154V133H98Z','#ffac9f',null);line('M117 29L100 128',mint,3);


     icing('M44 46L20 78M108 42H133',3.6);
     line('M117 62L136 85M136 62L117 85',snow,5)
   });
   for(const x of [27,43,59])at(x+(43-x)*press*.4,81+(x-9)*.39,20,1,()=>shape('M-6 -1H6L0 8Z',snow,mint,1.5));
   for(const x of [49,71,93])at(x,38,0,1,()=>shape('M-9 0Q-2 -28 10 0Z',pale,mint,2.1));
   if(!fx.solid&&action)for(let i=0;i<7;i++){
     const f=clamp((travel-i*.047-.14)*2);
     if(f>0&&f<1)at(130+(i*6+12)*f,115-(24+14*(i%3))*Math.sin(Math.PI*f)+20*f,i*22+270*f,Math.sin(Math.PI*f),()=>box(-5,-2,11,5,2,i%2?mid:'#ffae9e',mint,1.1));
   }
   paw(65,121+lift*7-9*beat,3-27*beat,.88);paw(115,121+lift*7+5*beat,3+15*beat,.89);
   finishFace(74,62,.83,'peak',0,[71,38,.68],[77,89,.68]);
 }
 function cap_Enter(){
   const bent='M107 19H142V116H65V145L10 98L65 51V80H107Z';
   body(bent,114,46,118,navy);
   if(press>.25){p.save();p.globalAlpha=smooth((press-.25)/.55);
    box(12,24,136,108,12,snow,navy,3);
    line('M15 30L80 94L145 30M17 127L54 84M143 127L106 84',deep,3.3);
    p.restore()}
   icing('M114 69V26H134M22 98L55 68',3.3);

   wing(62,70,9+motion*31-swing+wave*29-58*press,1.18);wing(106,85,12-30*motion-swing-wave*29+58*press,.93,-1);
   disk(79,81,34,30,glaze(68,67,69,white,pale,mid),navy,2.8);
   shape('M73 89L79 101L87 89Z',brass,cocoa,1.7);
   finishFace(79,78,.74,'lucky',-5,[75,57,.7,-6],[80,103,.62]);
   const over=smooth((travel-.37)/.47);
   const mail=t=>{
     const x=125-144*smooth((t-.37)/.47),y=39+58*smooth((t-.04)/.33);
     return [x,y-6*Math.sin(Math.PI*over)];
   };
   if(!fx.solid&&action)for(let i=1;i<=6;i++){
     const [x,y]=mail(travel-.028*i);dot(x,y,action*(4.1-i*.42),white,deep,1);
   }
   if(!fx.solid||!action)at(...mail(travel),9*motion-17*over,1-over*smooth((travel-.73)/.12),()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
   if(!fx.solid&&over>.8)at(125,39,0,smooth((travel-.83)/.17),()=>{box(-18,-13,36,26,3,snow,navy,2.4);line('M-16 -9L0 3L16 -9',deep,2);dot(0,2,4.2,'#ff7842',cocoa,1.5)});
 }
 function summit(){
   const teal=fade(67,116,'#65f4de','#17a8a1','#205271');
   box(91,62,40,48,12,teal,navy,2.8);
   box(95,61,39,13,6,'#44d2c5',navy,2.2);
   line('M123 65v5',snow,3);
   const march=clamp(travel/.55);
   const plant=Math.max(reach,Math.sin(Math.PI*clamp((travel-.46)/.48)));
   p.save();p.translate(-5*plant,-24*plant);
   pivot(25,90,7*plant+7*lift+3*beat+wave*19);
   const pole='M16 38Q'+(23-press*33)+' 88 30 138';line(pole,cocoa,6);line(pole,'#efac64',2.5);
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
     at(40-10*press,126-16*foot+lift*5,8+foot*26-10*lift+press*29,1,()=>{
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
   const swish=wave*22+press*24+drift*3-8*lift+action*(10+24*Math.sin(travel*10));
   const tail='M63 57C13 112 83 143 '+(126-swish*.32)+' '+(91-swish)+'C155 '+(60-swish)+' 157 139 86 145C14 152 -3 82 44 43Z';
   shape(tail,enamel(67,80,91),cocoa,3.2);
   layer(tail,()=>{
     shape('M29 79C18 131 83 152 129 104Q79 153 60 87Z','#fff1c1',null);
     shape('M109 91Q139 111 121 138L157 144V59H122Z',fade(90,130,snow,'#ffd899'),null);
     for(const stripe of ['M14 96L41 98L21 106','M26 118L51 114L35 129','M58 149L65 128L71 150','M87 150L90 127L102 146'])
       shape(stripe,'#bb4c26bc',null);
     icing('M34 118Q55 146 98 138M130 96L136 91',3);
   });
   pivot(66,68,beat*7+hover*4+shy*12);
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
     const reach=x>50?Math.max(0,beat,fx.reach||0):shy*.84;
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
         pivot(78,79,(dx?12:-8)*motion+press*42+wave*(dx?17:-14));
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
   if(!fx.solid&&action)for(let i=0;i<6;i++){
     const f=clamp((travel-i*.08)*1.91);
     if(f>0&&f<1)bubble(13-36*f+8*Math.sin(7*f+i),94-114*f,(5+i%3*3)*Math.sin(Math.PI*f));
   }
   bubble(23,54-5*motion,4.5+2*motion);bubble(14,39-8*motion,2.9+1.6*motion);
   if(!fx.solid&&awake){bubble(34,40-11*motion,3+3*motion);bubble(51,39-19*motion,2+1.5*motion)}
 }
 // The period grows into a pearl cradled by a fan, with two right-facing lips.
 function pearlie(){
   const rim='#85365d';
   const shut=Math.max(shy,press,fx.shut||0,Math.sin(Math.PI*clamp(travel/.34)));
   const shineUp=Math.max(reach,Math.sin(Math.PI*clamp((travel-.26)/.74)));
   if(fx.part!=="pearl"){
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
   }
   if(fx.part!=="shell"){
   p.save();p.translate(wave*9,20*shut-29*shineUp);
   const gem=glaze(55,56,61,white,'#fffde9','#ffe2ef','#c29cef','#9062b5');
   dot(68,77,37,gem,plum,2.7);
   icing('M39 69Q45 49 66 46',4);
   line('M50 102Q71 117 96 91','#9bfbffa8',3);
   spot(50,57,6,3,-40,white);
   portrait(68,77,.83,-4,'pearl');dress([66,50,.77,-5],[68,102,.72,2]);
   p.restore();
   }
   if(fx.part==='pearl')return;
   shape('M12 93C39 109 91 112 128 91Q125 118 109 120Q100 138 80 135Q63 151 47 132Q28 133 26 115Q13 111 12 93Z',fade(97,145,pale,mid,deep,bottom),rim,3.1);
   line('M17 99Q66 124 121 98','#fff6bf',4);
   line('M26 115L22 106M47 132L40 115M80 135L84 116M109 120L113 109',rim,1.9);
   for(const [x,y] of [[58,125],[68,129],[96,119]])dot(x,y,2.2,shine,null);

   if(!fx.solid)for(const [x,y,r] of [[110,57-14*motion,1.1],[122,44-16*motion,.48],[25,56-24*motion,.55]])
     gleam(x,y-17*shineUp,r*(1+shineUp),white,'#a34477');
 }
 // Space • a low horizontal whale with a bank of cloud along the top.
 function cirrus(){
   p.save();p.translate(0,11);p.scale(1,.9);
   if(!fx.solid&&(hat==='none'||awake)){
     at(hat==='none'?64:91,53,hat==='none'?-5:19,.92+.08*motion,()=>{
       shape('M-5 0Q-6 -24 -24 -23C-41 -22 -28 -46 -13 -35Q-6 -29 0 -17Q4 -40 20 -43C41 -46 35 -21 20 -29Q6 -29 6 0Z',fade(-41,2,white,'#8fe5ff','#50b7fa'),navy,2.2);
       bubble(-8,-44,4.5);bubble(34,-22,3);
       icing('M-27 -30Q-23 -35 -17 -32',2.1);
     });
   }
   if(!fx.solid&&action)for(let i=0;i<3;i++){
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
   at(96,104,14-50*motion+14*lift+wave*36-press*25,1,()=>{
     shape('M-7 -8Q8 -11 26 3Q21 18 4 12Q-5 9 -7 0',fade(-8,13,pale,mid,deep),navy);
     icing('M3 -3L14 1',2.2);
   });
   if(press>.1&&!fx.solid)for(let j=0;j<3;j++)bubble(80+11*j,40-press*(j*16+16),press*(4+j));
   portrait(54,89,.88,3,'cloud');dress([55,60,.87],[54,111,.78,3]);
   gleam(112,70,.55,'#fff7a6',navy);
   if(!fx.solid&&awake){bubble(30,31,6);bubble(15,24,3.7)}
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

// 帆船船长 | D | 直立的桅杆和鼓起的风帆围出 D，船头迎风起伏。 | 顺风，出发！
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

// 羽毛信使 | E | 三层飞羽从背脊伸出，扇动时像一个 E。 | 接住这封信。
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

// 风向狐 | F | 两条长尾化成 F 的横笔，替你探风。 | 风往右边吹。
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

// 卷尾龙 | G | 尾巴沿着 G 向内打卷，尖端还会变色。 | 藏好啦！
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

// 树屋鸮 | H | 两棵树夹着一座横桥，横桥上的小鸮是 H 的守夜员。 | 天亮再换班。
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
   const [x,y,k,draw]={hat:[hat==='bow'?101:80,hat==='bow'?42:32,1.54,headwear],eyes:[80,78,1.59,eyewear],neck:[80,112,1.29,scarf]}[piece];
   at(80,80,0,k,()=>{p.translate(-x,-y);draw()});return;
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
 const air=lift*14+hop;
 p.save();
 p.translate(lean,drop-air);
 pivot(80,36,swing+beat*1.2,1+thump*.083-lift*.023,1+lift*.035-thump*.09);
 pivot(80,138,0,1-breath*.4,1+breath);
 const rigKind=rigMap[id];
 const posed=rigKind&&(press||reach||flair||wave||shy);
 if(posed){
  if(rigKind==='wing'){motion+=wave*.45+reach*.3+flair*.5;lift+=reach*.45+flair*.35;swing+=wave*8+flair*4-shy*4;thump+=press*.28;}
  else if(rigKind==='fin'){motion+=wave*.5+reach*.25+flair*.42;lift+=reach*.25+flair*.2;swing+=wave*10+flair*4-shy*3;thump+=press*.25;}
  else if(rigKind==='paw'){motion+=wave*.4+reach*.45+flair*.38;lift+=reach*.48+flair*.28;swing+=wave*7+flair*4-shy*5;thump+=press*.32;}
  else if(rigKind==='mech'){motion+=wave*.48+reach*.3+flair*.52;lift+=reach*.35+flair*.3;swing+=wave*6+flair*5-shy*3;thump+=press*.35;}
  else{motion+=wave*.42+reach*.32+flair*.55;lift+=reach*.35+flair*.4;swing+=wave*8+flair*5-shy*4;thump+=press*.24;}
  p.save();
  p.translate(wave*3,shy*5-reach*6-flair*5+press*4);
  pivot(80,96,wave*6+flair*7-shy*6,1+press*.1-shy*.05,1-press*.12+reach*.08-shy*.07);
 }
 draw[id]();
 if(posed){p.restore();p.restore();}
 if(fx.cling){
  const k=fx.cling;
  if(id==='A'||id==='C'||id==='Esc'||id==='Backspace'){
   const color=id==='C'?'#ffd18a':id==='Backspace'?'#83f5cb':snow;
   for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,color);
  }
  if(id==='Enter'){
   at(77,54,7*wave,1.2*k,()=>{
    box(-22,-14,44,28,4,snow,navy,2.3);line('M-19 -10L0 3L20-10',deep,2);
    shape('M0 9C-14 1-4 -5 0 0C6 -5 12 2 0 9Z','#fa6f87',null);
   });
  }
  if(id==='Comma'||id==='Space'){
   const coral=id==='Comma'?'#ff9277':'#9facfc';
   for(const side of [-1,1])at(70+side*36,57+side*6*wave,-side*16,k,()=>{
    shape('M-12 9Q-13-19 0-12Q16-10 12 10Z',coral,navy,2.2);
    line('M-4 -7V4M3 -5V5',snow,1.8);
   });
  }
  if(id==='Period')at(70,41,0,k,()=>gleam(0,0,1.6,white,'#fc91b4'));
  if(rigKind==='paw')for(const side of [-1,1])paw(76+side*40,69+side*beat*7-8*k,side*-16,1.22*k,pale);
  if(rigKind==='wing')for(const side of [-1,1])wing(76+side*38,68+side*beat*6-6*k,side*(18+wave*12),1.05*k,side);
  if(rigKind==='fin')for(const side of [-1,1])at(72+side*36,58+side*6*wave,-side*16,k,()=>{shape('M-12 9Q-13-19 0-12Q16-10 12 10Z',mid,bottom,2.2);line('M-4 -7V4M3 -5V5',pale,1.8)});
  if(rigKind==='mech')for(const side of [-1,1])at(76+side*38,66+side*beat*5-6*k,side*-14,k,()=>{box(-11,-11,22,18,6,brass,ink,2.2);line('M-6 -3H6M-6 2H6',snow,1.8)});
  if(rigKind==='spark')at(74,44-4*k,wave*10,k,()=>{gleam(0,0,1.45,white,mid);star(24,8,.55,honey,bottom)});
 }
 p.restore();p.restore();p.restore();
}
const tricks={
 Backspace:'甩尾擦字',A:'登顶插旗',C:'伸爪追星',Space:'喷朵云彩',
 Esc:'穿越光圈',Enter:'投递心愿',Comma:'振翅吐泡',Period:'开贝闪光'
};
Object.assign(tricks,{
  "B": "振翅舀蜜",
  "D": "扬帆乘风",
  "E": "展羽投信",
  "F": "双尾探风",
  "G": "卷尾聚光",
  "H": "守夜振翼",
  "I": "绕线吐丝",
  "J": "甩杖摘星",
  "K": "凌空飞踢",
  "L": "翘轮疾滑",
  "M": "展翼映月",
  "N": "腾脊戏珠",
  "O": "摇摆撒彩糖",
  "P": "深吸吹大泡",
  "Q": "探照寻线索",
  "R": "蹬腿向前冲",
  "S": "扭身探头咬",
  "T": "开伞抖雨滴",
  "U": "磁力吸星星",
  "V": "收翼俯冲刺",
  "W": "双浪击掌欢",
  "X": "四臂风车舞",
  "Y": "摇角飘绿叶",
  "Z": "折线电光闪",
  "Digit0": "甩尾拍水花",
  "Digit1": "点火冲天飞",
  "Digit2": "旋壳滑行曲",
  "Digit3": "织云甩星绳",
  "Digit4": "扬帆抛金币",
  "Digit5": "腾空滑板翻",
  "Digit6": "抛接小松果",
  "Digit7": "彩带画弧舞",
  "Digit8": "八爪星芒舞",
  "Digit9": "振翅飘高高",
  "Grave": "跃浪甩尾",
  "Minus": "夹心弹跳",
  "Equal": "振翅亮灯",
  "BracketL": "振翼翻页",
  "BracketR": "倾身倒茶",
  "Backslash": "点杖迈步",
  "Semi": "滚雪叠罗汉",
  "Quote": "竖耳传声",
  "Slash": "伸颈歪头",
  "Tab": "缩壳蓄力碰线",
  "CapsLock": "按压开关亮灯",
  "Shift": "点火蓄力升空",
  "Control": "乘风拉线起飞",
  "Option": "小车变轨冲刺",
  "Command": "四叶旋舞送福",
  "Fn": "流星绕轨飞驰",
  "Win": "窗叶迎风疾转",
  "Alt": "飞艇摇翼转向",
  "Delete": "鲨鱼甩尾猛咬",
  "Clear": "海绵擦拭吹泡",
  "F1": "摇灯点亮星辉",
  "F2": "飞针缝制名签",
  "F3": "举镜搜寻宝藏",
  "F4": "推门绽放星夜",
  "F5": "盘旋腾跃翻浪",
  "F6": "双簧交替腾跃",
  "F7": "挥羽飞笔批阅",
  "F8": "双槌齐敲定音",
  "F9": "拉绳揭幕亮灯",
  "F10": "鼓腮轻吹弱音",
  "F11": "腾空四肢撑角",
  "F12": "挥镐敲开晶簇",
  "F13": "展箱闪光留影",
  "F14": "展卷续写新章",
  "F15": "翻壶落沙入梦",
  "Left": "甩尾冰滑",
  "Up": "展翅冲霄",
  "Down": "旋翼降落",
  "Right": "蓄力疾冲",
  "Home": "烟囱噗噗",
  "End": "挥旗冲线",
  "PageUp": "纸鸢翻页",
  "PageDown": "流星俯冲",
  "Num0": "鸣笛喷烟圈",
  "Num1": "扫光引航向",
  "Num2": "踩轮溅水花",
  "Num3": "充气浮空冲",
  "Num4": "折翼齐步跳",
  "Num5": "拧条潜深海",
  "Num6": "抱尾滚轮冲",
  "Num7": "甩钩吊重箱",
  "Num8": "双舱跃月表",
  "Num9": "展翼发强波",
  "NumAdd": "旋翼盘旋升空",
  "NumSub": "侧翼俯冲滑翔",
  "NumMul": "六星旋涡绽放",
  "NumDiv": "斜管冲浪喷泉",
  "NumEq": "双轨同步对滑",
  "NumDot": "潜珠吐泡下潜",
  "NumEnter": "吊钩起落送货"
});
function perform(id,fx,u){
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

}
const additions={"B":{"actor":["爱分甜的胖胖蜂","我扇着一大一小两片翅膀，随时分你一勺蜂蜜！","#9c5700","歪头听嗡声 展开大小翼 探触角闻香 抖落花粉粒","原地嗡嗡悬 轻扇大小翅 怀抱小蜜勺 晃动圆肚皮","顺毛蹭触角 缩起小圆肚 轻拍大小翼 眯眼吐蜜泡","振翅舀蜜 大翼带小翼 蜂肚画圆舞 蜜罐三连弹","连扇嗡嗡响 触角打节拍 摇晃洒花粉 急刹停半空","蜜肚连跳飞 大小翼滑翔 嗡嗡螺旋飞 软绵绵降落","抱着蜜勺晃 扑棱小短腿 贴指嗅花香 悬空打小呼","绒球软着陆 轻落稳蜜勺 抖抖小花粉 亮出小黄纹","扒边留蜜勺 倒退回蜂巢 卷翅舍不得 探尾摇两下","触角探出头 小翼轻颤动 探脑闻甜味 尾尖露半截","飞扑送新蜜 振翅绕圈舞 晃勺欢呼跳 撒花迎你归"],"dialogue":{"pat":["触角痒痒的，像天线收到了糖！","肚子里装满蜜，别戳漏啦！","大翅膀带小翅膀，刚好拼成B！","舒服得快吹出蜂蜜泡泡了！","再揉两下触角，我给你指路去花田。","软乎乎的吧，全是槐花蜜功劳！"],"trick":["接稳咯，刚舀满的槐花蜜！","别看翅膀一大一小，稳得很！","扭个圆滚滚的八字舞给你看！","咚咚咚，圆肚皮也会弹起来！","嗡嗡！这勺甜度刚刚好。","大翼管起飞，小翼管拐弯！","转到你眼晕前，我先停稳。","弹三下，把烦恼震成糖霜！"],"combo":["嗡嗡嗡，马达全速启动啦！","别敲啦，触角都敲成指挥棒了！","哎呀，花粉抖了一桌子！","悬停急刹，差点撞进蜜罐！","敲三下算你点名，我马上到！","哒哒哒，这是采蜜进行曲！"],"jump":["一二三，圆滚滚也能三级跳！","借阵微风，大小翅膀一起飘！","拧成小陀螺，直冲云朵！","像颗绒球慢慢飘下去啰。","刚起跳就闻到甜甜的风！","稳稳滑翔，一滴蜜都没洒！"],"land":["噗通，像团棉花糖落下来！","快看，勺子里的蜜一滴没洒！","抖落两粒花粉，当作见面礼。","圆滚滚落地，条纹都排整齐了！","地面好软，适合午睡一会儿。","分你一勺蜂蜜，垫垫肚子吧！"],"hide":["爪子扒着边，先把蜜勺留给你。","我慢慢倒退，眼睛还看着你呢。","翅膀收不拢，其实不想走。","小尾针在边外偷偷摇两下。","就躲一会儿，甜味还留在桌角！","记住我的嗡嗡声，随时叫我。"],"reunion":["等你好久！刚酿好的新蜜给你！","转着圈嗡嗡叫，见到你太甜啦！","举起小蜜勺，为你跳三下！","洒一把花粉，欢迎主人回来！","一头扎进你手心，想死我了！","大小翅膀齐飞，开心得合不拢！","蜂蜜都快晃成奶昔啦！","今天份的甜，全留给你！"],"wear":["配这身衣服，我像不像皇家蜂王？","新造型不能把大小翅膀卡住哦！","戴上新装备，采蜜效率翻倍！","嘿嘿，蜜勺和穿搭意外很配嘛！"]},"motion":{"fx":"drop","water":false,"tip":-40,"vibe":"bouncy","tempo":1.2,"amp":1.15,"limb":"beat","tricks":[["act","drop"],["hover","petal"],["spin","ring"],["bounce","spark"]],"jumps":["hop3","glide","spin","float"],"hide":"cling","reunion":"pounce"}},"D":{"actor":["乘风的帆船船长","直立桅杆配鼓起风帆，我随时带你顺风出发！","#b8342c","迎风瞭望海 歪舵测风向 扶稳直桅杆 升旗打招呼","船头轻起伏 整理风帆绳 鼓满白帆布 轻拍木甲板","鸣笛致军礼 船舷蹭手心 摇旗谢船员 顺风转半圈","扬帆乘风 跃浪过礁石 舵轮旋风转 船头拍浪潜","三声响汽笛 帆尖急发颤 舵轮狂打转 船尾溅白沫","破浪冲天起 鼓帆乘风滑 凌空翻桅杆 船头扎水花","紧抓风帆绳 迎风晃船身 侧身搏大浪 悬空稳罗盘","浪尖稳回弹 压浪平停泊 甩水亮船旗 抛锚定坐标","抛锚扒港边 倒航入深湾 回头望海面 卷帆露桅尖","桅尖探海面 旗帜轻颤动 探头测风向 船帆露一角","满帆溅虹归 飞扑靠码头 摇旗欢呼跃 转舵迎大副"],"dialogue":{"pat":["呜——向大副致以最高敬意！","风浪再大，靠在你手心就稳了。","旗帜挥起来，谢谢你的补给！","顺风转个弯，帆面刚好迎着你！","两短一长笛，报告航线安全！","木甲板被你摸得暖烘烘的。"],"trick":["风帆鼓成满弓，顺风，出发！","抓紧桅杆，前面那道浪直接飞过去！","满舵急转，看我画个大浪花圆！","压低船头扎进浪里，凉快！","直立桅杆指着晴空，全速前进！","礁石算什么，一跃就甩在船尾！","舵轮转冒烟了，快帮我稳住！","船头劈开水帘，水花四溅！"],"combo":["呜呜呜！这是紧急集合哨吗？","风帆抖得像在打鼓，别敲啦！","哎哟，航向被你敲成螺旋桨了！","白沫翻起三尺高，差点起飞！","连敲三下，全船立刻进入战斗态！","桅杆都要震出节奏感啦！"],"jump":["借个大浪，帆船也能飞上天！","风帆当滑翔伞，顺风滑好远！","空中转体一周，桅杆还笔直！","咚！船头精准扎进深水区！","看好了，这就是船长的起航气势！","风把帆面撑得像颗大写的D！"],"land":["落水弹两下，船身依旧稳当！","收帆压浪，完美停进新港湾！","甩干甲板水珠，旗帜依然飘扬！","铁锚下水，这片海域归我们啦！","像在弹性海面上蹦了个迪！","水波平了，先歇口气看海图。"],"hide":["锚钩扒着边沿，实在舍不得靠岸。","倒船进港，目光还钉在你这儿。","回头再望一眼，有风记得喊我。","帆先卷起来，桅杆尖留给你认。","港边风太大，我再多抓两秒。","先去修补帆布，马上回来接你。"],"reunion":["跃出水面喷出彩虹，船长归队！","顺风冲回来，差点撞上你的手！","船旗摇成风车，终于等到你啦！","右满舵！立刻驶向你的身边！","带着一身海风和彩虹来找你！","码头灯一亮，我就全速返航！","今天的航程，有你才算顺风！","出发号角吹响，下一站去哪？"],"wear":["这顶船长帽配新装，海风都多看两眼！","穿这么帅出海，海鸥都要排队敬礼！","新制服防风又防水，满分！","甲板擦亮了，服装也得跟上排面！"]},"motion":{"fx":"flag","water":true,"tip":-55,"vibe":"bold","tempo":1.05,"amp":1.1,"limb":"lean","tricks":[["act","flag"],["leap","splash"],["spin","foam"],["dive","ring"]],"jumps":["breach","glide","flip","dive"],"hide":"dive","reunion":"splash"}},"Command":{"actor":["爱撒好运的幸运精灵","一根藤绕出四个环，长满四片幸运叶，好运全送你！","#1a7846","轻晃四片叶 伸展绿藤蔓 挥手撒星尘 歪头送祝福","绕藤慢慢转 轻抚幸运叶 半空静漂浮 抖落小露珠","叶尖蹭指腹 绕藤套指尖 舒展四叶草 害羞卷藤蔓","四叶旋舞送福 藤环转星光 四环轻摇摆 闪现藏惊喜","四环齐打转 叶子抖沙沙 藤蔓弹弹簧 撒出幸运星","四叶螺旋升 乘风轻飘落 四环连环跳 藤蔓翻跟头","藤蔓勾指头 四叶随风飘 晃出小绿影 悬空打转转","轻落如花瓣 舒展四叶环 抖落小星光 稳稳扎根站","闪现留叶影 藤尖扒桌边 缩进绿环里 留片幸运叶","叶尖探出边 绿藤悄悄伸 偷瞄你笑容 环角露半边","转圈撒叶雨 飞扑送四福 欢跳绕绿藤 亮出幸运光"],"dialogue":{"pat":["叶子蹭蹭你，今天会有小确幸！","绿藤轻轻绕一圈，把好运套牢！","四片叶子齐齐展开，加倍灵验！","别一直摸啦，藤蔓都要卷成团了。","摸到四叶草的人，烦恼会绕道走！","这根藤只为你打一个幸运结。"],"trick":["四叶旋舞转起来，四份好运都给你！","四个环一起转，转出满天小星星！","左晃健康右晃发财，全都接住！","咻——变一片新叶子别在你衣领！","一叶平安二叶开心，四叶全打包！","看我的绿藤圈出小光环啦！","风吹四叶响，好事正在路上！","猜猜下一秒好运藏在哪片叶底？"],"combo":["四个环都在转，快成小电扇啦！","沙沙沙，露珠全被你敲掉啦！","藤蔓弹得像弹簧，好晕好开心！","叮叮当当，掉了一地幸运星！","连击三下，四倍幸运立刻生效！","听这叶子响，是在给你鼓掌呢！"],"jump":["像竹蜻蜓一样转着飞上天啦！","四片叶子当小伞，飘得稳稳的！","一跳二跳三跳，每环都在蹦！","藤蔓凌空翻一圈，姿势满分！","飞高一点，替你摘朵幸运云！","轻飘飘落下来，连草尖都没压弯。"],"land":["像一片嫩叶轻轻落在桌角。","落地立刻摆好⌘字造型，帅吧！","抖两下叶子，地上亮晶晶的。","站稳啦，这里以后也是幸运角！","一点声音都没有，够温柔吧？","四片叶子朝向你，好运全对准！"],"hide":["闪进边边前，留个绿影陪着你。","藤蔓勾着边沿，还是想多待一秒。","躲进四个环里，偷偷望着你呢。","这片小叶子放这儿，帮我看门！","一眨眼就藏好，可我没走远哦。","别松手，等你需要好运就拉我。"],"reunion":["转个大圈撒叶雨，欢迎回来！","咻地扑出来，四份好运快收好！","藤蔓开心得打起蝴蝶结啦！","见到你的一刻，叶子都在发光！","等你的时间，我又攒了好多福气！","快张开手，接住满怀的四叶草！","绕着你转三圈，坏运气全清零！","有你在身边，我才是最幸运的！"],"wear":["绿叶配新装，好运指数直接爆表！","这套穿搭好清新，藤蔓都想开花了！","换上新造型，多送你一份福气！","四个环穿着新衣，转起来更带风！"]},"motion":{"fx":"leaf","water":false,"tip":-60,"vibe":"grace","tempo":1.0,"amp":1.05,"limb":"lift","tricks":[["act","leaf"],["spin","star"],["sway","petal"],["shrink","spark"]],"jumps":["spin","float","hop3","flip"],"hide":"blink","reunion":"twirl"}},"NumDot":{"actor":["爱吐泡的珍珠潜水员","我是变成潜水珠的小数点，咕噜咕噜带你潜入海底！","#0f5e82","擦亮潜水镜 吐串小水泡 挥挥小脚蹼 探头看水面","水中轻浮沉 慢慢吐泡泡 拨水稳重心 擦拭珍珠壳","羞涩冒串泡 滚进你掌心 轻晃小脚蹼 闪出珍珠光","潜珠吐泡下潜 猛扎海底浪 圆珠滚海流 水母式漂浮","连吐大泡泡 珍珠急打滚 脚蹼拍水花 晕出小水圈","精准深水潜 吐泡跃水面 水花螺旋钻 浮力缓缓升","抓泡稳重心 悬空蹬脚蹼 缩进珍珠壳 随手晃水波","水花轻弹跳 滚进细沙滩 抖干小脚蹼 亮出贝壳印","潜入边沿下 留串泡泡链 回头眨眨眼 探出通气管","通气管探头 冒出两粒泡 贴边眨眼看 脚蹼露一角","破水喷彩虹 滚来蹭手心 吐泡欢呼跳 献上小贝壳"],"dialogue":{"pat":["咕噜咕噜，被摸头会冒泡泡的！","圆滚滚的小数点，刚好躺你手心。","小脚蹼划两下，像在给你扇风。","擦亮一点，我可是货真价实的珍珠！","一串泡泡飘上去，替我打招呼！","手心好暖，比海底温泉还舒服。"],"trick":["咕噜，海底见！小数点开始下潜！","深吸一口气，一头扎进珊瑚丛！","顺着海底暗流滚一圈，超省力！","摊平漂着发呆，我是颗懒洋洋的珠。","看我吐出一串精准的泡泡点！","水压再大，珍珠壳也顶得住！","咕噜噜，滚着滚着就到深海了！","水波托着我晃啊晃，差点睡着。"],"combo":["咕噜噗噗！泡泡机被你拍开啦！","圆珠子滚太快，要撞上贝壳啦！","啪啪啪，溅起一朵大水花！","敲出三个小水圈，像省略号一样。","别急别急，氧气还够吐十串泡！","滚得我都分不清哪边是水面了！"],"jump":["头朝下压水花，裁判给满分吧？","哗啦！带着一串泡泡冲出水面！","拧着身子钻进浪里，零水花！","靠浮力慢悠悠飘上去，好惬意。","小数点落水，只激起一粒小水滴！","跃出水面透口气，太阳真亮！"],"land":["噗通落水再弹一下，Q弹得很！","滚到软绵绵的沙滩上，真舒服。","甩甩水珠，岸上的空气也不错嘛。","落地留下一枚圆圆的珍珠印！","这颗小数点落地，算不算整数？","先躺平晒会儿太阳，再接着潜。"],"hide":["慢慢潜进桌边下，眼睛还在找你。","留一串泡泡给你，顺着就能找到我。","水下雾蒙蒙的，还是舍不得你。","小通气管留在外面，随时听你喊我。","咕噜，我就在边边下面游着呢。","想我的时候，就戳破一颗泡泡吧。"],"reunion":["哗啦冲出水面，水花里全是彩虹！","咕噜噜滚回来，终于又见到你！","吐出十个爱心泡泡欢迎你！","看！这是我在海底替你捡的贝壳！","海底再亮，也不如看见你亮堂！","一听说你回来，我立刻浮出水面！","今天水温正好，要不要一起潜水？","小数点归位，只差你的点击啦！"],"wear":["潜水珠穿上新装备，深海最靓的仔！","这套衣服防水吗？我等下要下潜的！","配上圆滚滚的珍珠头盔，太酷啦！","换好新行头，咕噜，准备下海炫耀！"]},"motion":{"fx":"bubble","water":true,"tip":-70,"vibe":"chill","tempo":0.9,"amp":1.0,"limb":"wave","tricks":[["act","bubble"],["dive","splash"],["roll","ring"],["hover","foam"]],"jumps":["dive","breach","spin","float"],"hide":"dive","reunion":"splash"}},"E":{"actor":["准时直达的羽翼邮差","背上三层飞羽一扇，再远的信我也准时送到！","#1a5f7a","歪头看地址 抖抖三层羽 叼出火漆信 挥翅打招呼","理顺E字羽 核对邮戳印 轻拍邮包袋 试扇顺风向","收翅蹭掌心 歪头听回信 轻啄你指尖 抖羽掉信封","展羽投信 盘旋派件 贴地急递 旋风盖戳","三连盖邮戳 飞羽抖成扇 信封哗啦飞 急件铃乱响","滑翔投递 三步起飞 翻身折信 加急升空","抓紧邮差包 飞羽乱扑腾 护住加急信 尾羽刮风响","单脚点邮筒 扇羽稳降落 抖落信封角 拍胸报平安","探翅留信封 倒退进邮袋 羽尖勾住边 缩进信箱缝","羽尖探出头 叼信偷瞄你 邮帽露一角 三羽撑出E","列队送回执 振羽扑满怀 撒下彩色信 转圈递喜报"],"dialogue":{"pat":["三层羽毛都贴着你手心啦。","要寄给谁？我这就记下！","指尖沾了墨水，我帮擦擦。","哎呀，备用信封抖出来啦！","暖烘烘的，比邮袋还舒服。","回信写好了吗？我先预热翅膀。"],"trick":["接住这封信，火漆还热着呢！","高空顺风，今天派件全五星！","加急件！贴着桌面抄个近道！","转一圈盖十个章，绝不漏件！","E字三羽全开，这封信归你了！","兜两圈认认路，信箱在那边！","风阻太小，差点冲过你的桌角。","礼花和邮戳一起盖上，签收吧！"],"combo":["咚咚咚，三枚邮戳盖得齐刷刷！","别戳啦，三层羽毛要散架了！","糟糕，整摞明信片飞出去啦！","叮铃铃——是谁催加急件呢？","这下成特快专递VIP了！","扇得太快，桌上纸页全翻了！"],"jump":["借这阵穿堂风，滑着去送信！","一二三助跑，E字羽翼起飞！","空中叠个纸飞机，顺便投递！","红色加急件，全速冲上云端！","稳稳滑过去，信封一角没皱！","第三步最关键，风托住我啦！"],"land":["精准落点！邮筒盖都没震歪。","三层羽当刹车，稳稳当当！","咦，口袋里怎么多出封信？","任务完成，翅膀一根没掉！","站高高，刚好能望见你屏幕。","落地扬起一阵薄荷风，舒服！"],"hide":["这封悄悄话先压在你桌边。","我倒着退进去，好看着你呀。","最下面那片羽毛还勾着边呢。","有新信再敲两下键盘叫我！","信封留这儿，别忘了拆开看。","邮袋里黑漆漆的，有点想你。"],"reunion":["当当！今天的回执单全到齐！","收到召唤，飞羽全速扑向你！","看！帮你攒了一肚子好消息！","E字羽翼转圈圈，喜报送到！","排好队签收，一个都不许漏！","刚刚风大，幸好有你拉我一把。","漫天彩色信纸，全是写给你的！","转晕也要把信递到你手里！"],"wear":["这身新制服，像不像金牌邮差？","三层飞羽配新衣，回头率百分百！","换好装备，今天多送十封加急信！","照照镜子，邮帽歪一点更帅气。"]},"motion":{"fx":"letter","water":false,"tip":-45,"vibe":"bouncy","tempo":1.15,"amp":1.1,"limb":"beat","tricks":[["act","letter"],["hover","letters"],["dash","plane"],["spin","confetti"]],"jumps":["glide","hop3","flip","rocket"],"hide":"peek","reunion":"parade"}},"F":{"actor":["敏感机灵的测风小狐","两条长尾摆成 F，哪边有好风我最先知道！","#b84a1e","竖起狐狸耳 双尾摆成F 鼻尖嗅风向 轻踏小碎步","梳理双尾毛 眯眼测风速 轻晃尾巴尖 侧耳听风声","耳尖往后折 双尾卷手腕 鼻尖蹭指腹 眯眼呼噜响","双尾探风 F尾摆测风 追风折返跑 跃空捕落叶","双尾扫落叶 狐耳乱颤抖 尾尖打死结 喷嚏带风声","双尾旋风 迎风前翻 借风缓降 踏风三跃","双尾扯风向 爪子扒空气 毛尖炸成球 急得嗅气味","蓬尾当垫子 顺风滑半步 抖掉碎树叶 甩尾报风向","爪子扒桌沿 尾巴露两杠 回头嗅风味 缩进草叶堆","狐耳冒尖尖 鼻尖探风口 眯眼看风向 双尾露F杠","双尾转风车 扑怀蹭袖口 献上香樟叶 踩风转圈圈"],"dialogue":{"pat":["耳朵压低点，好方便你摸呀。","两条尾巴缠住你手腕，跑不掉咯。","你指尖有阳光和咖啡的味道！","呼噜呼噜，毛都要被摸蓬啦。","再摸左边耳根，那边风最软。","尾巴顺着你袖口摆成F字啦。"],"trick":["风往右边吹，两条尾巴都指准了！","上尾测高风，下尾测微风，准吧！","追着那阵穿堂风，折返再跑一趟！","跳起来叼住落叶，风向归我管！","东南风三级，适合发呆和摸鱼。","F字双尾一摆，今天气压刚刚好！","风拐弯了，我也跟着急转弯！","花瓣往左飘，说明好运在左边！"],"combo":["两条尾巴扫出一整堆银杏叶！","别连戳，狐狸雷达要过载啦！","哎呀，两条长尾拧成麻花了！","阿嚏！风里是谁洒了胡椒粉？","再戳一下，叶子全飞你脸上咯。","耳朵抖成小扇子，风速飙升！"],"jump":["双尾拧成螺旋桨，原地起飞！","迎着风翻个跟头，毛尖都在笑！","尾巴蓬成降落伞，慢慢飘下去。","踩着三阵风，连跳三格键盘！","转得像阵小旋风，抓得住我吗？","风托着狐狸尾巴，翻得真痛快！"],"land":["蓬松大尾巴垫底，一点不疼！","顺风滑行半步，刚好停在你旁边。","抖一抖毛，掉出三片枫叶。","报告！此处风和日丽，宜久留。","落地姿势满分，尾巴没沾灰！","顺便帮你把桌角的风吹暖了。"],"hide":["爪子扒紧边边，我真不想进去。","两条尾巴露在外面给你当风标。","回头再嗅一口你的味道……","风变冷了，我先躲进叶堆暖暖。","边边还有点风，刚好够我偷看你。","尾巴还留在外面，随时喊我！"],"reunion":["双尾转成小风车，终于见着你！","扑过来蹭蹭袖口，风向全是甜的！","给你带了片香樟叶，风里捡的！","踩着顺风转圈圈，开心到炸毛！","两根尾巴同时摇，欢迎力度翻倍！","刚才那阵风告诉我，你会拉我出来。","闻闻，今天你这边吹的是好运风！","转晕了也要对着你摇尾巴！"],"wear":["新衣服挡不住风，正合狐意！","双尾配这身，林间风向标最帅！","换好装，去追下一阵春风吧。","领口松松的，正好塞进两条尾。"]},"motion":{"fx":"leaf","water":false,"tip":-60,"vibe":"quirky","tempo":1.1,"amp":1.15,"limb":"wave","tricks":[["act","leaf"],["sway","dust"],["dash","ring"],["leap","petal"]],"jumps":["spin","flip","float","hop3"],"hide":"cling","reunion":"twirl"}},"G":{"actor":["爱藏宝的变色小龙","尾巴沿着 G 字打个卷，亮晶晶的宝贝都藏在里面！","#196b52","尾尖亮微光 悄悄卷成G 探爪护宝贝 歪头偷看你","尾尖换颜色 擦亮小鳞片 把玩小宝石 轻甩龙尾巴","龙角轻蹭手 尾尖变暖粉 缩成圆毛球 呼出小火星","卷尾聚光 团身滚宝 变色隐身 尾灯连弹","尾灯闪七彩 鳞片叮当响 怀里掉宝石 急忙卷尾藏","卷尾空翻 龙尾三弹 重尾砸地 彩尾旋舞","死死护宝箱 尾巴卷更紧 尾尖变惊红 小爪乱抓风","弹尾稳站好 急忙数宝石 尾尖变安绿 甩尾藏进G","团成球滚入 尾灯调暗光 爪尖扒边缘 缩进龙窝里","龙角露半截 尾灯闪一闪 探眼偷瞄你 尾尖卷出G","连跳亮彩灯 扑怀送宝石 卷尾圈住你 鳞片闪金光"],"dialogue":{"pat":["龙角不扎人吧？我特地收钝啦。","你看，被你摸得尾尖都变粉了！","卷成圆圆的G字，刚好窝进掌心。","呼——吐出一点点暖呼呼的火苗。","再摸摸额头，那片鳞片最亮！","尾巴变成樱花粉，说明超开心！"],"trick":["尾巴向内一卷，聚成小夜灯啦！","抱紧宝石滚一圈，藏好啦！","尾尖调成桌面的颜色，找不到我吧！","尾灯咚咚弹三下，变出小彩虹！","G字弯里藏着光，借你照亮键盘！","咕噜咕噜滚过去，宝藏一颗没漏！","嘘，龙龙现在是隐身状态哦。","红橙黄绿连着跳，像不像霓虹灯？"],"combo":["哇，尾灯被你戳成迪斯科球了！","鳞片叮叮当当，差点闪瞎眼！","哎呀，私房宝石全抖出来啦！","快帮我按住，别让它们滚走！","七彩模式已开启，停不下来咯！","再戳就要把G字圈戳直啦！"],"jump":["尾巴卷成圆环，空中翻一圈！","龙尾当弹簧，连蹦三个键！","嘿咻！重尾拍地，震出小火花！","彩尾划出光圈，夜里超显眼！","缩成G字球，翻滚着飞过山丘！","一二三弹射，尾尖留一道残影！"],"land":["尾巴先弹一下，落地软绵绵的。","一二三四……嗯，宝石一颗没少！","尾尖变回安心绿，安全着陆！","赶紧把宝藏重新卷进G字弯里。","震得小爪发麻，不过挺威风！","看，尾灯还帮你照亮着脚下呢。"],"hide":["滚进去之前，再看你一眼……","尾灯调暗一点，怕晃到你眼睛。","小爪扒着边，不想这么快藏起来。","我回龙窝数宝石，有事叫我哦。","藏好啦，但给你留了个小暗号！","光调成微弱萤火，随时等你唤我。"],"reunion":["连跳三下！尾灯全亮起来欢迎你！","这颗最亮的蓝宝石，藏好送给你！","用G字长尾把你手腕圈住，不准走！","鳞片都在发金光，想死你啦！","蹦蹦跳跳，彩色尾巴甩出花啦！","刚才藏着好无聊，还是外头亮堂！","快收下，这是我挑最久的宝贝！","尾巴卷成大大的爱心圈住你！"],"wear":["新衣服衬得我鳞片更闪亮了！","特意留了尾巴洞，不影响变色！","穿这么好看，可以去当宝藏守卫了。","尾尖配新衣，今天走高贵龙路线！"]},"motion":{"fx":"gem","water":false,"tip":135,"vibe":"shy","tempo":0.95,"amp":1.0,"limb":"wave","tricks":[["act","gem"],["roll","gems"],["shrink","spark"],["bounce","rainbow"]],"jumps":["flip","hop3","slam","spin"],"hide":"roll","reunion":"bounce"}},"H":{"actor":["尽职尽责的横桥守夜员","两棵树搭起 H 字横桥，夜里有什么动静交给我看着！","#3c3568","站稳H横桥 旋转小脑袋 扶正守夜灯 轻眨大眼睛","梳理胸前羽 轻踩木桥板 望向树梢外 打个小哈欠","缩脖眯圆眼 轻蹭你指背 抖抖绒羽毛 低声咕咕叫","守夜振翼 巡桥低飞 敲木报更 咕咕哼歌","连敲三下更 头转一百八 振翅掉松果 提灯乱晃悠","夜翼滑翔 落叶缓降 哨塔后翻 树梢三跳","抓紧木桥栏 翅膀胡乱扇 护住小提灯 歪头找北边","无声落横桥 抖落夜露珠 站直敬个礼 重新盯夜色","退回树洞里 提灯挂桥头 回头看夜班 缩进树冠影","圆眼露半只 树叶遮半边 提灯微亮起 桥头探出头","扑进暖手心 振翼扫困意 递来亮松果 歪头笑眯眯"],"dialogue":{"pat":["头转太快有点晕，摸摸正好。","守夜辛苦啦，借你手背靠一靠。","胸口绒毛最软，像不像小棉袄？","咕咕……再摸就要睡过头啦。","现在还不能睡，天亮再换班！","你手心好暖，比树洞里还舒坦。"],"trick":["振翼巡逻一圈，树屋一切安好！","贴着H字横桥低飞，一片静悄悄。","笃笃笃，三更天啦，该歇眼了！","唱首夜曲陪你，加班也不孤单。","有我在桥上看着，放心忙你的！","两棵树之间风稳得很，飞着不累。","木桥敲得脆响，提醒你喝口水。","咕咕——这是树屋频道的晚安曲。"],"combo":["敲这么急，是有紧急夜情吗？","哎呀，脖子转成陀螺啦！","树梢上的松果全被震下来咯！","小提灯晃得我眼睛都要花啦。","连续报更三声，天还没亮呢！","停停停，我的头能转但不能拧！"],"jump":["夜翼张开，悄无声息滑过去！","借着夜风慢慢飘，一点声儿没有。","从哨塔后空翻下来，稳不稳？","左树梢、横桥、右树梢，三连跳！","猫头鹰起飞，从来不吵醒别人。","像片羽毛飘落，刚好停在你肩头。"],"land":["无声降落H横桥，零噪音！","甩掉翅膀上的露水，精神多了。","守夜员归位，向你报告平安！","星星还在眨眼，我继续值班。","爪子抓稳木桥，风再大也不晃。","顺便看了一眼，桌面没人偷懒。"],"hide":["天快亮了，我回树洞补个觉……","提灯留给你照路，别怕黑哦。","站在桥头再望你一眼才肯走。","叶子遮住我啦，晚上记得叫我。","树洞里空荡荡的，其实我想陪你。","换班时间到，有事随时敲树干！"],"reunion":["天黑啦，守夜员扑过来接班！","抖抖翅膀清醒一下，精神百倍！","树屋捡的亮松果，送你当夜宵！","歪头看你还在，我就放心了。","终于等到你，夜里一个人好闷。","振翼一挥，把你的困意全扇跑！","这颗松果可香了，放桌角添香。","今晚的横桥，有你陪着真好！"],"wear":["新斗篷好暖和，守夜不怕吹风啦。","换身深色行头，更像夜巡队长了！","这顶小帽配提灯，树屋最帅！","穿得利利索索，准备站岗到天明。"]},"motion":{"fx":"star","water":false,"tip":-30,"vibe":"chill","tempo":0.85,"amp":0.9,"limb":"beat","tricks":[["act","star"],["hover","leaf"],["slam","crumb"],["sway","note"]],"jumps":["glide","float","backflip","hop3"],"hide":"peek","reunion":"pounce"}},"I":{"actor":["软绵绵的手工线轴团","两块木挡板夹着一圈软毛线，牵住线头就能找到我！","#9e3554","立正站成I 甩出毛线头 轻拍木挡板 歪头摇线团","理顺红毛线 轻转木线轴 打个蝴蝶结 晃晃小线头","缩紧软毛线 挡板蹭指尖 线头绕手指 暖呼呼贴贴","绕线吐丝 旋轴放线 滚轴织圈 线头飞扑","毛线全散开 轴心转飞起 线头打成结 飞出小绒球","旋轴起跳 滚轴前翻 线球三弹 飘线缓降","线头被扯长 线轴呼呼转 挡板磕空气 急忙收紧线","木板稳立正 飞快收线头 滚回毛线堆 抖掉小线屑","滚轴退进边 留根长线头 挡板卡门缝 缩进针线篮","线头先探路 挡板露木纹 探头找线尾 竖起立成I","转圈绕住你 线头牵满怀 织出小爱心 欢快滚两圈"],"dialogue":{"pat":["毛线软乎乎的，随便揉不生气！","木挡板凉凉的，刚好给你降降温。","线头悄悄绕上你小指，钩住咯！","贴着你手心，比晒过太阳还暖。","摸一摸，毛线又蓬松了一圈。","两块挡板夹着我，稳稳的！"],"trick":["留个线头给你，顺着就能织围巾！","线轴转起来，哧溜放出两米线！","滚一圈织个小杯垫，送你垫水杯！","线头嗖地飞出去，套住你的心！","一圈一圈绕整齐，强迫症最爱看！","转太快，线轴都快冒热气啦！","滚着织毛衣，这手艺没谁了吧？","小心！被我的红线头缠住可不放。"],"combo":["哎呀！一整卷毛线全滚散啦！","转得跟陀螺似的，挡板都晃晕了。","糟糕糟糕，线头打成死结咯！","噗噗，毛线绒球蹦得到处都是！","快帮我一起卷回去，要散架啦！","三下连击，直接织出条毛线绳！"],"jump":["线轴拧着劲儿，螺旋升空！","连线带轴往前翻，线头飘在后头！","像小毛线球一样，连蹦三下！","扯着长线当降落伞，慢慢飘下来。","飞出一道漂亮的红线弧线！","一二三弹，线轴越跳越有弹性！"],"land":["木挡板站得笔直，标准一个I字！","哧溜一下，把散落的线全收回来！","滚回软绵绵的线堆里，好舒服。","抖掉一点小毛絮，依然干干净净。","站稳啦，一根线头也没踩乱！","刚才那根长线，正好系成蝴蝶结。"],"hide":["先滚进去啦，线头留外面给你牵！","牵着这根线，随时能把我拉出来。","木挡板卡住门缝，再看你一眼。","回针线篮躺会儿，别剪断线头哦。","滚得越远，心里越舍不得你。","那头归你拿着，这头连着我心。"],"reunion":["顺着线头转圈圈，绕到你身边啦！","一拉就滚出来，直扑进你怀里！","刚才躲着时，偷偷给你织了爱心！","开心得在桌上连滚两大圈！","转得毛线都蓬起来了，抱抱！","还是握在你手里最踏实，嘿嘿。","你看这颗毛线爱心，针脚密不密？","一圈又一圈，把思念全缠紧！"],"wear":["用自己的毛线织了新衣，合身吗？","木挡板抛个光，配新衣服正合适！","暖呼呼的针织风，冬天最百搭！","换好新装，今天也是精致小线轴。"]},"motion":{"fx":"rope","water":false,"tip":-90,"vibe":"grace","tempo":1.0,"amp":1.05,"limb":"lean","tricks":[["act","rope"],["spin","ring"],["roll","crumb"],["pounce","heart"]],"jumps":["spin","flip","hop3","float"],"hide":"roll","reunion":"twirl"}},"J":{"actor":["摘星的甜心小鹿","我弯起糖杖勾住星星，甜不甜呀？","#b8293d","竖耳闻甜 摇晃糖杖 蹄尖轻点 鹿角闪星","舔舔杖糖 整理红纹 仰头数星 轻晃小尾","贴手蹭蹭 鹿角挂星 糖纹发亮 翘蹄撒娇","甩杖摘星 糖杖旋舞 飞跃献甜 摇铃抖星","连敲糖杖 星屑四溅 铃铛乱响 甜霜飞舞","三连鹿跳 弯杖空翻 星光缓降 螺旋摘月","抓稳糖杖 四蹄凌空 钩住指尖 晃掉糖粉","糖杖撑地 稳稳立住 震落星糖 蹄尖点甜","弯杖勾边 倒挂留恋 星光暗探 藏起红白","鹿角探边 糖钩露头 眨眼寻甜 弯杖挂边","连跳迎甜 糖杖勾手 献上新星 摇尾转圈"],"dialogue":{"pat":["蹭蹭你的掌心，甜不甜呀？","这颗星星刚挂上鹿角呢！","摸一下，红白条纹就发亮啦。","小蹄子翘起来讨颗糖吃！","手心暖呼呼的，像融化的麦芽糖。","别碰掉我顶在角上的晚星哟。"],"trick":["看我J字糖杖一甩，摘到星啦！","转成一根红白小陀螺咯！","跳高高，把薄荷甜味送给你！","叮铃铃，摇落一地小碎星。","钩住夜空边角，顺手捞颗糖。","转得太快，糖粉都要飞出来啦！","飞到半空也要比个甜心！","晃一晃，星屑全粘在绒毛上。"],"combo":["叮叮咚，糖杖敲出三连拍！","哇，星屑扑簌簌掉了一桌！","脖子上的小铃铛忙坏啦！","甜霜洒得像下了一场雪。","敲三下就能许个甜甜的愿！","哎呀，袖口也沾上星光了。"],"jump":["哒哒哒，三连跳越过云朵！","弯起J字拐杖空中翻个跟头！","借着星光慢慢飘下来咯。","转着圈往上够，月亮别跑！","一跳二跳三跳，高度刚刚好！","拐杖尖画了道红白弧线呢。"],"land":["糖杖一撑，稳稳站在键盘上！","四只小蹄子齐刷刷落定。","咚！抖掉两颗水果硬糖。","蹄尖点地，留下一枚甜印子。","幸好J字底弯够结实，没摔着！","站好啦，今天也是甜度满分。"],"hide":["让我用糖杖再勾住桌边一秒。","倒挂在边上也舍不得松手呀。","藏进暗处，我还留着星光呢。","红白糖纹先躲起来充充电。","J字钩子挂好啦，随时叫我。","别走太远，我勾着你的袖角呢。"],"reunion":["跳着出来见你，甜不甜呀！","糖杖一下子就勾住你的手指！","刚摘的新鲜星星，快收好！","开心得小尾巴摇成风车啦。","蹦蹦跳跳穿过键盘来找你咯！","这次勾得牢牢的，不许再藏我。","把攒了一兜的甜味全倒给你！","转两圈庆祝一下，糖衣更亮了。"],"wear":["新衣服和红白糖杖绝配吧！","换上新装，像颗高级夹心糖。","鹿角配这套，星星都看呆了。","甜度翻倍，出门逛一圈去！"]},"motion":{"fx":"star","water":false,"tip":-45,"vibe":"bouncy","tempo":1.1,"amp":1.05,"limb":"reach","tricks":[["act","star"],["spin","confetti"],["leap","heart"],["sway","spark"]],"jumps":["hop3","flip","float","spin"],"hide":"cling","reunion":"bounce"}},"K":{"actor":["正气凛然的武痴","我架起K字起手式，嘿，接招！","#1b6e3c","抱拳拱手 刀臂上挑 侧身扎马 凝神听风","拭亮镰刀 活动腰胯 踢腿热身 轻抖触须","收拳行礼 触须轻颤 稳住马步 刀臂轻搭","凌空飞踢 折返连斩 螳螂扑蝉 重腿震地","三连快腿 双刀交击 劲风扫叶 收势吐气","后空翻踢 前翻劈腿 踏风三跃 千斤坠落","悬空扎马 刀臂护胸 踢腿借力 触须探风","金鸡独立 顺势卸力 震散落叶 抱拳定势","侧身隐步 回头抱拳 刀臂挂边 潜伏暗桩","触须探路 刀锋微露 凝目巡哨 长腿斜探","飞身出招 抱拳拜师 亮出K势 踢腿助兴"],"dialogue":{"pat":["承让！高手过招点到为止。","触须可不是用来挠痒痒的！","马步扎得稳，推不倒我。","前臂收起锋芒，只给你搭个手。","抱拳回礼，今日切磋几招？","再摸头顶，小心我反射出腿咯！"],"trick":["嘿，接招！看这记凌空飞踢！","刷刷两刀，快得像一阵风！","瞄准目标，螳螂扑蝉就是现在！","一脚重踏，震出武林气场！","长腿斜踢，恰好摆成个K字！","刀锋擦出火花，够利落吧？","扑击讲究快准狠，没看清吧？","收腿落定，桌面的灰都震飞啦。"],"combo":["左踢右挑再斜劈，三连绝招！","双镰交错，锵锵两声真脆！","拳风带起几片竹叶飘过。","呼——气沉丹田，收功！","三下点得又快又准，好身手！","练功不偷懒，每天挥刀一百次。"],"jump":["后空翻接飞踢，漂亮收尾！","前翻劈腿，空中也能摆K字！","连踏三步轻功，借风上云！","泰山压顶式，注意脚下！","翻过去顺便踹开一朵云。","练过轻功，弹跳力就是不一样！"],"land":["单腿金鸡独立，稳如青松！","顺势卸力，落地连声响都没。","脚风扫过，落叶全让开路。","抱拳定势，这波落地我给满分！","哪怕只剩一条腿，也能摆出K！","轻功着陆，膝盖一点不疼。"],"hide":["侧步退到边上，心里还念着你。","回头再抱个拳，练完这趟就来！","刀臂挂住桌沿，真舍不得松。","先去暗桩站会儿，有事喊一声！","走归走，阵脚可不能乱。","记住我的K字起手式，别忘了！"],"reunion":["嘿，接招！我从边外杀回来了！","师父请受我一礼，可算等到你！","前肢上挑长腿踢，K字归位！","开心得连踢三脚助助兴！","破风而出，就等你拉我一把！","几天不见，我的出腿更快了吧？","武馆开门，今日首招献给你！","爽快！痛痛快快再练十回合！"],"wear":["这身练功服，抬腿更利索了！","新行头配双镰，像不像大侠？","衣袖飘起来，自带江湖风声。","换装完毕，请指教新招式！"]},"motion":{"fx":"leaf","water":false,"tip":52,"vibe":"bold","tempo":1.2,"amp":1.15,"limb":"beat","tricks":[["act","leaf"],["dash","spark"],["pounce","bolt"],["slam","ring"]],"jumps":["backflip","flip","hop3","slam"],"hide":"peek","reunion":"pounce"}},"L":{"actor":["爱飙速的轮滑鞋","我踩着两个小轮子，带你滑一圈！","#2456a6","空转小轮 系紧鞋带 翘起鞋尖 准备起滑","擦亮靴筒 轮子打转 晃晃鞋舌 轻拍刹车","抖抖鞋带 轮子嘀嘀 靴筒歪头 蹭蹭鞋尖","翘轮疾滑 急刹擦火 翻滚过弯 单轮花滑","双轮狂飙 鞋带打结 原地画圈 刹车冒烟","空中转体 抓板前翻 阶梯连跃 贴地滑翔","轮子空转 鞋带飘飞 歪斜靴筒 脚尖点风","双轮着地 滑行缓冲 摆尾急停 稳立L字","倒滑入边 单轮卡边 鞋带勾手 滚进角落","鞋尖探路 鞋带轻晃 靴口偷瞄 后轮露角","转圈冲刺 带你滑圈 翘尖炫技 绕指画L"],"dialogue":{"pat":["鞋带晃呀晃，差点绊着自己！","摸一下轮子就咕噜噜转起来。","靴筒软软的，歪头等你系紧呢。","鞋尖亮晶晶，刚打过蜡哟。","别扯松我的蝴蝶结鞋带啦！","两只小轮子今天润滑度满分。"],"trick":["翘起前轮飙过去，带你滑一圈！","吱——急刹擦出一溜小火花！","压低靴筒贴弯翻滚，超顺滑！","单轮原地转圈，像不像冰上秀？","只用后轮滑行，L字稳稳当当！","这波漂移过弯，橡胶块都热了。","卷起一阵小灰尘，冲过终点线！","转得彩带飘满整个旱冰场！"],"combo":["咕噜咕噜，双轮速度拉满啦！","哎呀，连点太快鞋带打结了！","原地画了三个大大的圆圈！","刹车垫摩擦到快冒烟咯。","马达装在鞋底似的停不下来！","等等我，先解开左边的鞋带扣！"],"jump":["腾空转体三百六，风在耳边吹！","跃起前翻，鞋尖划出半道彩虹！","哒哒哒，三级台阶一口气跃过！","乘风滑翔，轮子都在半空偷懒。","转得天旋地转，差点忘掉刹车！","高难度空翻，旱冰场全场尖叫！"],"land":["两个小轮同时触地，咔嗒一声！","顺着惯性再滑出半米才停稳。","甩尾一刹，靴筒帅气定格！","九十度直角立稳，标准L字！","减震鞋垫立大功，一点不震脚。","滑进新起点，随时准备下一圈！"],"hide":["倒滑着躲进边边，眼睛还看着你。","小轮子卡住桌沿，再留我一会儿。","鞋带勾着你的指尖不肯走嘛。","咕噜滚进角落，等你喊发车！","倒车雷达滴滴响，真不想离开。","先靠边停泊，轮子随时待命。"],"reunion":["转着圈冲出来，带你滑一圈！","快上车，今天去兜风还是绕弯？","翘起鞋尖打招呼，想我了吗？","围着你的手指滑出大大的L！","等好久啦，轮子都快生锈咯！","系紧鞋带，咱们绕键盘飙三圈！","滑行状态满格，随时炫个急转！","转得靴筒都要飞起来啦！"],"wear":["新配色配小轮子，复古又潮！","换了闪光鞋带，滑起来会发光！","新靴筒真挺括，L字更精神了。","穿上新装去旱冰场当主角咯！"]},"motion":{"fx":"ring","water":false,"tip":-35,"vibe":"bouncy","tempo":1.25,"amp":1.1,"limb":"lean","tricks":[["act","ring"],["dash","spark"],["roll","dust"],["spin","confetti"]],"jumps":["spin","flip","hop3","glide"],"hide":"roll","reunion":"twirl"}},"M":{"actor":["向往月色的夜行侠","我展开双翼连成M，要去看月亮吗？","#4b2e83","尖耳听声 微微展翼 轻抖绒毛 仰望夜空","合拢翼膜 倒挂小憩 眨动夜眼 发出声波","双翼抱怀 尖耳轻折 鼻尖蹭手 翼尖轻拍","展翼映月 月下盘旋 声波回旋 夜影闪现","翼膜连拍 声波滴滴 抖落星尘 缩成黑球","乘风夜滑 倒悬空翻 月羽缓降 旋翼升空","双翼扑腾 倒挂指尖 尖耳微颤 轻晃小脚","悄然落枝 翼尖收拢 倒悬勾住 抖净夜露","倒挂边沿 翼裹半面 悄声回望 隐入夜幕","尖耳露角 翼尖轻探 夜眼闪烁 倒挂偷看","旋翼相迎 邀看月色 翼展M峰 轻落肩头"],"dialogue":{"pat":["把翅膀合拢抱住自己，好暖和。","尖耳朵有点敏感，轻一点挠呀。","小鼻子蹭蹭你，夜风真温柔。","用翼尖轻轻拍拍你的指背。","双翼像小斗篷，分你一半遮风。","耳朵竖起来，在听你的心跳声。"],"trick":["双翼展开连成M峰，月光正好！","在半空盘旋一圈，星星闪闪的。","嘀嘀——声波扫过整片夜空！","咻地隐进夜影，猜我在哪边？","要去看月亮吗？我带你飞上去。","夜风托着翅膀，悬停真舒服。","回声一圈圈荡开，找到你啦！","从星门那头钻出来吓你一跳！"],"combo":["扑啦扑啦，翅膀扇起小夜风！","超声波雷达连续发出滴滴声！","抖落一身刚沾上的碎星尘。","哎呀，害羞得缩成一团黑绒球。","连拍三下翅膀，准备夜航起飞！","别乱敲啦，我的回声都要晕了。"],"jump":["张开双翼滑翔，像飘在月河上。","倒挂着也能来个优雅后空翻！","借着月色慢慢降落，悄无声息。","旋转着升空，离弯月更近一点！","滑翔过两座山峰，拼出个M！","晚上视野超棒，翻身也不晕。"],"land":["像夜鸟一样悄无声息落定。","收回宽大的翼膜，乖乖站好。","小脚勾住枝头，顺便倒挂一下。","抖掉翅膀上的几滴夜露珠。","落地一点声音都没有，够优雅吧？","翅膀折成小披风，晚安前再聊会。"],"hide":["倒挂在桌边，再看你最后一眼。","用翅膀挡住半张脸，舍不得走。","回头偷偷望你，月亮还没出来呢。","先融进夜色里，等天黑再来找你。","挂在边沿其实超安全，别担心。","翼膜留个小缝，方便随时看见你。"],"reunion":["旋翼飞出夜幕，要去看月亮吗？","今晚月色真美，特意来叫你！","尖耳连双翼，M字两座山峰归位！","轻悄悄落在你肩头，吓到了吗？","转个圈抖落困意，夜游开始咯！","我记着月亮升起的方向，跟我走！","展开翅膀护着你，风吹不到啦。","还是待在你手边比树洞暖和！"],"wear":["换上夜礼服，翼膜都显得更亮了。","这身打扮去参加月光舞会正好！","尖耳朵配新装，神秘感拉满。","翅膀包着新布料，飞起来更飘逸。"]},"motion":{"fx":"star","water":false,"tip":155,"vibe":"grace","tempo":0.95,"amp":1.05,"limb":"beat","tricks":[["act","star"],["hover","spark"],["spin","ring"],["shrink","portal"]],"jumps":["glide","backflip","float","spin"],"hide":"peek","reunion":"twirl"}},"N":{"actor":["穿行云岭的龙君","我用龙脊跨过山谷成N，山那头见。","#0f6b6e","昂首望岭 龙须轻飘 拱起斜背 衔珠示好","盘脊吐云 轻甩龙尾 擦亮宝珠 舒展鳞片","龙须缠指 拱背迎摸 吐出云朵 尾尖轻卷","腾脊戏珠 跃岭衔宝 山谷摆尾 穿云疾行","龙吟震谷 连吐云圈 宝珠乱滚 鳞片生光","跃出云海 御风穿谷 翻山腾跃 踏云缓降","龙身波浪 爪抓云朵 衔稳宝珠 龙须飘荡","盘踞山头 收爪落岭 云雾铺垫 静卧成N","龙爪扒边 绕柱盘留 云雾掩身 暂回山谷","龙角探云 龙须先出 凝望山外 龙尾露尖","踏云献珠 山那头来 龙脊跨谷 呼风迎客"],"dialogue":{"pat":["长长的龙须缠住你手指啦。","拱起斜背给你顺毛，鳞片凉凉的。","舒服得呼出一口小白云！","尾巴尖悄悄卷住你的手腕。","龙须可不是面条，别扯着玩哟。","摸着脊背，像摸到连绵的山梁。"],"trick":["腾起龙脊戏宝珠，云雾都让路！","纵身跃过山岭，叼回一颗亮晶晶！","在山谷里摆尾，带起暖暖山风。","穿云疾行一圈，山那头见！","宝珠悬在半空，映亮整条龙脊！","藏在峰顶的宝石被我翻出来啦。","摇一摇身体，抖出几朵晚霞。","穿过云圈，速度比山风还快！"],"combo":["嗷呜——山谷里全是我的回音！","噗噗噗，连吐三个圆圆的白云圈！","哎呀，宝珠咕噜噜滚到爪边了！","点三下，浑身鳞片都亮起来了。","别敲太响，山涧的小鸟要醒啦。","云圈套住你的指尖，套中啦！"],"jump":["像跃出云海一样冲上高空！","不用翅膀也能御风穿过山谷。","翻个身跨过前面那座小山头！","脚底踩着云朵慢慢飘下来。","云海浪花溅了一身，真畅快！","山那头见，我先飞过去探路！"],"land":["盘踞在键盘山头，俯瞰全场。","四爪收拢，稳稳落在高岭上。","呼出团云雾垫在脚下当软垫。","两竖一斜卧好，天然一个N字！","这座桌面山峰风景还不错嘛。","落地定型，宝珠放回鼻尖顶着。"],"hide":["龙爪扒着桌沿，真舍不得松。","绕着边角盘一圈，多陪你会儿。","放团山雾遮住身子，等我回来。","先回山谷小憩，山那头见！","爪子勾得可牢了，你拉不走我。","就算躲进云里，龙珠也亮着呢。"],"reunion":["踏着祥云出来，宝珠送给你看！","山那头见，我翻过岭来找你啦！","龙脊架起小桥，N字再度相连！","带回一阵清冽的山风，精神吧？","巡游一圈，把好兆头全带来咯！","久等了，山谷那边的风景可好？","从谷底跃上来，一下子扑到眼前！","今天也陪我一起穿云越岭吧！"],"wear":["新袍子配青鳞，颇有仙气吧！","换上新装，宝珠都衬得更亮了。","龙须配流苏，穿山越岭更飘逸。","山谷里最讲究穿搭的龙就是我！"]},"motion":{"fx":"cloud","water":false,"tip":-60,"vibe":"chill","tempo":0.9,"amp":1.1,"limb":"wave","tricks":[["act","cloud"],["leap","gem"],["sway","flame"],["dash","ring"]],"jumps":["breach","glide","flip","float"],"hide":"cling","reunion":"parade"}},"O":{"actor":["爱撒彩糖的甜心","我把糖霜绕着圆心涂满，空心 O 里装满甜。","#b0385e","歪头滚近 亮出糖霜 闻香凑来 晃圈打气","轻晃糖衣 抖落糖针 慢转圆环 晒晒脆壳","蹭掉糖霜 眯眼软绵 晃出甜香 缩进圆心","摇摆撒彩糖 滚圈秀糖衣 弹跳冒甜气 旋转甩糖针","彩糖乱飞 糖霜打滑 圆环发抖 吐出甜渣","圆环翻滚 糖霜滑翔 蓬松弹跳 空中转圈","粘住指尖 滚来滚去 护住糖衣 晃出脆响","松软回弹 滚稳圆圈 撒落糖屑 亮出糖心","扒边留糖 滚进角落 回头瞅你 缩成小圈","糖边探头 彩糖轻颤 露半个圆 糖霜露角","扑来送甜 滚圈欢呼 撒糖庆祝 转圈贴贴"],"dialogue":{"pat":["哎呀，糖霜蹭到你手上啦！","刚出炉一样，摸起来软乎乎的。","是不是闻到草莓糖霜味了？","别戳中间的 O 洞，会痒！","再摸下去，脆皮要化掉咯。","暖融融的，像晒过太阳的面包。"],"trick":["摇一摇，给你下场彩糖雨！","看我这圈完美无瑕的糖衣！","duang 的一下，甜度超标啦。","转起来，糖针飞成彩虹圈！","加点彩色糖粒，心情变甜！","圆滚滚的 O，滚起来最顺溜。","蓬松度满分，咬一口试试？","小心！糖衣飞溅不要眨眼！"],"combo":["哇，彩糖全被你拍飞啦！","好滑好滑，糖霜要溜走了！","别连按呀，O 字都要抖扁了。","噗，抖出一堆脆脆糖渣。","慢点敲，彩糖不够撒啦！","手滑抓不住，甜甜圈要溜走咯。"],"jump":["空中翻个 O 字大跟头！","借着香甜的风，滑翔过去！","一二三，像面包一样弹起来！","呼呼呼，转成风火甜甜圈！","这记翻滚，糖霜一点没掉！","飘在半空，香风迎面吹来！"],"land":["噗叽一声，稳稳接住自己。","滚两圈停好，糖心朝上！","落地纪念，送你几粒糖屑。","瞧这空心圆，多标准！","一点不疼，我有蓬松气垫！","咕噜噜刹车，刚好停在原点。"],"hide":["边边上留一点糖霜给你哦。","舍不得走，慢慢滚进角落。","偷看一眼，别把我忘在烤箱里。","缩成小圆圈，随时等你叫我。","粘在边上，其实还想多待会。","我先去躲一躲，别偷吃掉我。"],"reunion":["哇！把今天的份也一起甜给你！","咕噜噜滚出来，终于见面啦！","快接住，庆祝重逢的彩糖雨！","转着圈贴过来，想死你啦！","刚出炉的热乎劲全给你留着！","滚得太快，差点刹不住车！","撒一把糖针，今天也超甜！","拉我出来的手，肯定香香的。"],"wear":["这身新配饰，和草莓糖霜绝配！","戴上它，我就是最潮的甜甜圈。","等等，别把新衣服粘上糖了。","换好装啦，是不是更诱人？"]},"motion":{"fx":"crumb","water":false,"tip":-45,"vibe":"bouncy","tempo":1.1,"amp":1.1,"limb":"lean","tricks":[["act","confetti"],["roll","crumb"],["bounce","food"],["spin","star"]],"jumps":["flip","glide","hop3","spin"],"hide":"roll","reunion":"bounce"}},"P":{"actor":["爱吹泡泡的企鹅","我站稳长柄深吸气，吹出圆泡泡撑起 P。","#1b5c94","摇摆靠岸 鼓腮蓄气 扑扇小翅 举起泡泡","稳住长柄 轻晃肚皮 吹小水泡 理理羽毛","护住泡泡 眯眼蹭手 拍翅咕噜 缩起脖子","深吸吹大泡 跃水翻跟头 泡泡裹身飞 滑冰转圈圈","连吐小泡 腮帮发酸 小翅乱拍 水花四溅","入水跳水 破浪跃起 乘泡滑翔 螺旋冲天","紧抱长柄 摇晃不倒 护泡躲闪 扑腾双脚","肚皮滑行 稳站冰面 溅起水花 吹泡报安","潜入冰边 留个泡泡 回头眨眼 抱柄躲藏","探出圆嘴 冒串小泡 眨眼偷瞄 翘起尾羽","踏浪扑来 吹出彩泡 拍翅欢呼 滑冰转圈"],"dialogue":{"pat":["噗，小心指甲别戳破泡泡哦！","企鹅绒毛摸起来很暖和吧？","咕噜噜，舒服得翅膀都翘起来。","脖子好痒，脑袋要缩进肚皮啦。","这颗圆泡泡可是 P 的门面！","手心暖暖的，像晒化的南极冰。"],"trick":["呼——噗！看我吹个超级大泡泡！","扑通入水，水下翻个帅跟头！","钻进大泡泡，连企鹅都能飘起来！","脚底抹冰，原地转成小陀螺！","深吸一口气，把 P 字吹得圆鼓鼓！","水花溅到你了吗？我可是跳水冠军！","乘着肥皂泡，去看看云朵软不软。","冰面滑溜溜，刹车全靠小肚皮！"],"combo":["噗噗噗！一连串泡泡冒出来啦！","停一下，企鹅腮帮子吹酸了啦。","别连点呀，小翅膀扑腾不过来！","啪嗒啪嗒，水花溅了一键盘！","再敲就要变成泡泡制造机咯！","呼……让我先喘口气再接着吹。"],"jump":["标准企鹅跳水，几乎没有水花！","冲破浪花，看企鹅飞出水面！","抓紧大泡泡，慢悠悠飘下去！","小短腿蹬圆，螺旋冲上天！","噗通一声，冰凉的海水最棒了！","迎着海浪跳高高，比海鸥还稳！"],"land":["趴下！用圆肚皮滑出完美弧线！","啪嗒踩稳，企鹅从不轻易摔跤！","落地自带水花特效，凉快！","噗，平安着陆，泡泡也完好无损！","呲溜滑到你手边，刹车成功！","站好立正，给你敬个企鹅礼！"],"hide":["潜到水边去，其实还想看着你。","留颗圆泡泡在这儿替我陪你。","回头眨眨眼，别忘了拉我上来哦。","抱紧长柄藏起来，舍不得走呢。","水下好安静，我想你的敲击声了。","泡泡没破，我就一直都在附近。"],"reunion":["扑通跃出水面，终于又见你啦！","噗！吹出七彩大泡泡欢迎你！","啪啪拍翅膀，开心到差点起飞！","滑着冰转三圈，想死你啦！","踏浪而来，水花全变成彩虹啦！","憋了好久的气，全吹成幸运泡！","一被拉出来，企鹅尾巴都摇起来！","转个圈圈，把刚攒的快乐全给你！"],"wear":["换上新装，我就是最绅士的企鹅！","配这身打扮，连泡泡都更圆了。","走起路来摇摇摆摆，帅不帅？","新衣服防水吗？待会儿还要跳水呢！"]},"motion":{"fx":"bubble","water":true,"tip":-60,"vibe":"quirky","tempo":1.0,"amp":1.05,"limb":"beat","tricks":[["act","bubble"],["dive","splash"],["hover","foam"],["spin","snow"]],"jumps":["dive","breach","float","spin"],"hide":"dive","reunion":"splash"}},"Q":{"actor":["敏锐的寻宝侦探","我举起圆镜照脚印，每条线索都逃不过 Q。","#7c5114","举镜瞄准 轻晃斜柄 俯身察看 擦亮镜片","左右扫视 调整焦距 轻敲镜框 寻找脚印","镜片起雾 轻晃手柄 眯眼偷乐 乖乖擦镜","探照寻线索 放大看细节 闪现追脚印 旋转扫全场","镜片闪光 警报滴滴 手柄打颤 线索乱飞","撑柄撑跳 滑翔侦察 后空翻看 火箭追击","紧握斜柄 倒悬察看 镜框晃荡 死盯地面","斜柄插地 稳稳立住 震落灰尘 锁定目标","斜柄扒边 偷瞄脚印 缩镜藏身 留个记号","镜框探头 反光一闪 悄悄对焦 斜柄露角","亮灯扑来 巡游献宝 欢呼转镜 跳着报喜"],"dialogue":{"pat":["呼，手心太热，镜片起雾啦！","顺手帮我握握斜柄，很趁手吧？","大侦探被摸头，也有点害羞呢。","刚好顺便擦亮镜片，谢谢！","雾气散开，又能看清小脚印咯。","别只顾着摸，快看前面有线索！"],"trick":["叮！发现可疑脚印，有新线索了！","放大十倍！连灰尘都藏不住！","嗖地闪过去，脚印通向宝藏！","三百六十度扫描，无所遁形！","圆镜对准这里，好像藏着秘密！","咦，这粒碎屑是谁留下的？","顺着 Q 的斜柄方向，追上去！","报告！方圆十里都很安全！"],"combo":["咔嚓咔嚓，镜片闪成探照灯啦！","滴滴滴！线索太密集要过载了！","慢点敲，斜柄都要震麻啦！","哎呀，脚印图全被你抖乱了！","连续闪光！宝藏就在这一带！","侦探雷达响不停，大事不妙！"],"jump":["用斜柄撑地一跃，翻过障碍！","高空滑翔侦察，视野最清楚！","后空翻顺便检查背后有没有人！","锁定目标，火箭模式全速追击！","撑杆跳高度完美，脚印尽收眼底！","乘风盘旋，地上脚印一目了然！"],"land":["斜柄稳稳扎地，刚好摆出 Q 字！","落地零晃动，这叫专业素质！","抖掉镜框灰尘，继续下一案！","脚印终点就是这儿，开挖！","咔哒插稳，立刻架好观察位！","着陆成功，没错过任何细节！"],"hide":["用斜柄勾住边边，我先不走远。","躲起来偷偷盯梢，舍不得离开你。","把镜片藏好，只等你随时传唤。","在边角画个记号，一拉我就出来。","钩住边缘就不算走丢，对吧？","蹲在暗处观察你，也是我的任务。"],"reunion":["探照灯全开！终于又能一起破案！","看，我藏边时顺手挖到的宝石！","圆镜转圈圈，有新线索等着我们！","蹦出来报喜，今天大丰收！","一拉我出来，谜题立刻有头绪了！","把找到的闪亮宝贝全献给你！","镜片擦得锃亮，准备出发！","重大发现！最棒的搭档就是你！"],"wear":["这身侦探新行头，够不够神气？","换上新装，找线索效率翻倍！","风衣配放大镜，气场拉满！","看这造型，宝藏自己都要跳出来！"]},"motion":{"fx":"gem","water":false,"tip":-40,"vibe":"bold","tempo":1.05,"amp":1.0,"limb":"reach","tricks":[["act","spark"],["sway","gem"],["shrink","star"],["spin","ring"]],"jumps":["flip","glide","backflip","rocket"],"hide":"peek","reunion":"parade"}},"R":{"actor":["追风的短跑健将","我竖起耳朵蹬开后腿，把弧线跑成 R。","#b8451c","竖耳倾听 压低起跑 脚尖点地 挥爪热身","原地慢跑 抖抖长耳 压腿拉筋 鼻尖抽动","长耳垂下 眯眼蹭掌 尾巴抖抖 乖乖歇脚","蹬腿向前冲 腾空大跨步 折返闪电跑 蓄力踩踏板","极速连蹬 耳朵打结 尘土飞扬 呼呼喘气","三连兔跳 超级前空 冲天火箭 逆风后翻","后腿乱蹬 耳朵晃悠 悬空虚跑 抱胡萝卜","蹬地急刹 弹起回位 甩掉灰尘 摆好兔姿","扒边探耳 倒退回洞 回头催你 露半截腿","竖起长耳 鼻尖轻嗅 探头张望 蹬腿露角","百米冲扑 连跳欢呼 转圈炫耀 冲线亮爪"],"dialogue":{"pat":["哇，一摸头耳朵就软下来了！","再挠两下耳根，跑得更快哦！","小圆尾巴一抖，准备起跑咯！","好吧好吧，就乖乖歇十秒钟！","耳朵垂下来，是在充能呢！","掌心好暖，比跑道还舒服。"],"trick":["后腿一蹬，追上前面的风啦！","看这弧线，标准又飒的 R 字步！","左拐右拐，连影子都追不上！","踩紧起跑器，三二一——冲！","嗖的一声，刷新个人最快纪录！","跨过山丘，前面有胡萝卜味！","闪电折返跑，风都吹歪啦！","蓄力完毕，地板都要蹬出火星！"],"combo":["哒哒哒哒！兔腿变成无影脚啦！","跑太快，两只长耳朵差点打结！","咳咳，后面扬起一片小灰尘！","呼哧呼哧，百米冲刺太累兔了！","连击加速，快到屏幕都模糊啦！","风太大，把长耳朵吹成蝴蝶结！"],"jump":["一二三连跳，比弹簧还能蹦！","空中前翻，耳朵划出漂亮弧线！","火箭发射，直冲云霄找月亮！","迎风后空翻，帅气落地不回头！","三级跳远，这下谁能追上我！","在空中甩甩耳朵，风声真爽！"],"land":["吱——后腿急刹，拉出两条印！","落地顺势一弹，立刻准备再冲！","抖抖绒毛，甩掉一路的小尘土！","双耳竖直后腿伸，完美 R 姿！","刹停得刚刚好，没撞到键帽！","脚底装了弹簧，停不下来呀！"],"hide":["爪子扒住边边，耳朵还舍不得缩。","慢吞吞退回洞口，等你再叫我。","快点来拉我，跑道都凉掉啦！","后腿还露在外面，随时能起跑！","躲这儿偷懒，其实耳朵一直在听。","先去啃口胡萝卜，马上就冲回来！"],"reunion":["百米冲刺扑过来，接住兔子！","蹦蹦蹦！一出来就想绕场跑三圈！","快看，我刚才又练成新速度啦！","冲过终点线，第一名抱抱！","追上风又追上你，今天双赢！","憋在边边好久，腿都痒死啦！","绕着你转三圈，风都带甜味！","起跑灯亮了，一起冲向下一关！"],"wear":["这身装备轻飘飘，绝对不拖后腿！","风阻为零，穿上就能破纪录！","新造型配竖耳朵，帅气加倍！","别光看，快来和我比比谁更快！"]},"motion":{"fx":"dust","water":false,"tip":-50,"vibe":"bouncy","tempo":1.25,"amp":1.15,"limb":"beat","tricks":[["act","dust"],["leap","paw"],["dash","bolt"],["slam","spark"]],"jumps":["hop3","flip","rocket","backflip"],"hide":"cling","reunion":"pounce"}},"S":{"actor":["爱扭身的贪吃蛇","我把脑袋向右探、尾尖往左翘，扭出一道 S。","#1f6f43","吐信嗅味 扭出S形 探头张望 尾尖轻敲","盘成小圈 晃动蛇信 慢扭腰身 晒晒鳞片","顺鳞眯眼 缠上手腕 羞缩尾巴 吐信蹭手","扭身探头咬 蛇形大扑击 盘圈摇摆舞 弹射叼点心","打结成团 蛇信乱颤 尾巴抽风 吐出苹果","弹簧弹射 空中盘旋 甩尾前翻 缓降飘游","缠成麻花 吐信抗议 尾尖乱甩 缩成一团","滑溜溜停 盘成一盘 抖掉草叶 亮出S弯","溜进草边 留截尾尖 回头吐信 盘圈躲藏","探出蛇头 吐信试探 眨眼盯食 翘起尾尖","嗖地扑来 扭舞庆祝 绕圈贴贴 亮尾讨吃"],"dialogue":{"pat":["嘶……顺着鳞片摸，超舒服的。","凉丝丝的，正好缠在你手腕上。","尾尖好敏感，一碰就卷起来啦。","嘶嘶，你手指闻起来像小饼干！","别逆着鳞片撸，会炸毛……不对！","当你的专属手镯，稳不稳当？"],"trick":["嘶——瞄准点心，探头咬一口！","别跑，小零食我已经锁定你了！","扭出完美 S 弯，跳支贪吃舞！","像弹簧一样弹出去，叼走加餐！","嘶……有点饿了，空气也咬一口！","草丛里扑过去，抓到一颗小苹果！","左右摇摆，小蛇的柔韧度满分吧？","咻地一下，美味已经进肚子咯！"],"combo":["哎呀，扭太快把自己打成死结了！","嘶嘶嘶……舌头都要抖麻掉啦！","停！尾尖敲出残影了啦！","呃，刚才偷吃的青苹果吐出来啦。","快帮我解开，S 变成麻花了！","连续被戳，饿得肚子咕噜叫！"],"jump":["盘紧弹簧，嗖地发射出去！","在半空盘成圈，像飞天蚊香！","甩起尾尖往前翻，动作超丝滑！","拉直身体乘风飘，像根绿丝带。","弹这么高，能咬到树上的果子吗？","嘶呼，上面风好凉快，多飘一会！"],"land":["呲溜一声落地，顺滑得像抹了油！","盘成整整齐齐的一盘小蛇饼。","抖抖身上的草叶，继续找吃的！","摆好脑袋和尾尖，标准 S 登场！","没有脚也能稳稳着陆，厉害吧？","团起来刚好占一个键帽的位置。"],"hide":["滑进草丛边，其实还在偷看你。","留一小截尾尖给你勾着玩。","嘶……怎么还不喂我点心就藏我？","盘在角落等你，饿了记得叫我！","藏起来好寂寞，草叶一点不好吃。","拉一拉尾尖，我就立刻滑出来！"],"reunion":["嘶！终于被拉出来，饿坏小蛇啦！","扭成波浪线，开心到浑身打弯！","绕着你转两圈，蹭蹭最喜欢的人！","晃晃尾尖，快给小蛇发点零食吧！","等得鳞片都干了，快贴近一点！","一出来就精神百倍，扭起来咯！","S 形大拥抱，把你圈在中间！","刚在边边没吃饱，现在补一顿！"],"wear":["这身新装，衬得鳞片都在发光！","没长手脚也能穿得这么好看！","嘶，新衣服可别把我勒成直线。","看这曲线配新装，全键帽最靓！"]},"motion":{"fx":"leaf","water":false,"tip":-65,"vibe":"chill","tempo":0.95,"amp":1.1,"limb":"wave","tricks":[["act","food"],["pounce","leaf"],["sway","note"],["dash","crumb"]],"jumps":["rocket","spin","flip","float"],"hide":"roll","reunion":"twirl"}},"T":{"actor":["撑伞挡雨的小菌","我是T字蘑菇伞，下雨天快钻到我伞盖下。","#8c3b2b","撑开宽菌盖 歪柄听雨声 迎人入伞下 轻抖伞沿珠","短柄轻晃悠 伞骨舒展开 菌褶藏微风 滴答接小雨","伞顶弹雨滴 歪盖蹭指尖 菌柄羞答答 撑大遮阳伞","开伞抖雨滴 旋伞甩水珠 菌盖接落叶 短柄弹水泡","连抖三串珠 伞面咚咚响 菌褶晃成波 溅出小水花","撑伞慢飘落 三步踩水坑 菌盖空翻抖 合伞咚落地","抓紧小短柄 伞面兜满风 菌盖斜着飘 雨滴挂不住","伞尖点水花 菌柄稳稳站 抖落小露珠 撑平T字帽","缩进伞影里 边角留给你 回头递小伞 菌柄勾住边","伞沿探半边 露珠先滴答 菌褶眨眨眼 歪帽露一角","撑伞转圈迎 抖落满身晴 顶着彩虹伞 飞奔来挡风"],"dialogue":{"pat":["啪嗒，指尖敲出小雨滴了。","歪着菌盖蹭蹭你，别淋湿啦。","摸短柄会痒，我差点缩成小菇。","晴天也行，这顶T字伞归你了！","刚积好的露水全被你弹飞喽。","手心暖呼呼的，像晒过太阳。"],"trick":["哗啦开伞，把闷热统统抖掉！","转个圈甩出小水帘，凉快吧？","借片风吹来的叶子当小船。","duang！踩着水泡往上蹦！","雨点别赖在伞沿，统统下去！","小心水花，我转起来可不停歇。","接住两片秋叶，菌盖更像帽子了。","短柄虽短，弹起来可带劲啦。"],"combo":["叮叮咚咚，连抖三串珍珠雨！","别敲太急，菌盖快变成小鼓啦。","底下的菌褶全被你晃晕啦。","啪嚓！伞沿溅出一圈小水花。","三连击刚好抖完昨晚的雾气。","咚咚咚，谁在敲我家的屋顶？"],"jump":["张开T字伞，乘着风慢慢降落。","一二三，专挑亮晶晶的水坑踩！","空中翻个跟头，雨水全甩光。","收起伞骨，像颗小钉子扎下去！","风好软，飘得比蒲公英还慢。","连跳三步，鞋底都没沾泥巴。"],"land":["伞尖轻点水面，荡开一圈涟漪。","短柄扎稳马步，风再大也不倒。","啪啪抖干净，进屋不弄湿地板。","呼，把T字帽沿重新撑平啦。","落地刚好踩中一片小积水。","稳稳站好，随时准备为你挡雨。"],"hide":["只缩进去一半，伞沿还留给你。","外面要是下雨，记得来敲边角。","走之前回头看一眼，怕你淋着。","短柄勾住框边，实在不想走开。","躲在暗处也不敢把伞收太紧。","伞下永远给你留着半边干爽。"],"reunion":["转着伞迎上去，终于等到晴天！","把等待的潮气一甩，全是太阳味！","快看，雨停后菌盖挂着彩虹呢！","哒哒跑出来，风再大也有我挡着。","一拉出来就转圈，伞骨都开心！","抖掉灰尘，今天陪你逛遍全键盘。","彩虹伞撑起来，坏心情快走开！","不管是晴是雨，我都第一时间护驾。"],"wear":["新伞衣真防水，雨滴打滑喽！","配上这顶帽子，菌盖更威风了。","短柄穿上新袜子，站得更稳啦。","整朵T字菇焕然一新，像换季一样！"]},"motion":{"fx":"drop","water":false,"tip":-35,"vibe":"chill","tempo":0.9,"amp":0.95,"limb":"lift","tricks":[["act","drop"],["spin","splash"],["sway","leaf"],["bounce","bubble"]],"jumps":["float","hop3","flip","slam"],"hide":"peek","reunion":"twirl"}},"U":{"actor":["粘人精小磁铁","我是U形磁力宝，靠近我就会被星星吸住哦！","#b8324f","双极翘天线 感应小磁场 U怀等星落 悄悄贴近你","磁弧轻轻颤 怀里晃星星 两极冒微光 悬浮调频率","两极碰指尖 磁弧弯成笑 吸住不肯放 震出小电波","磁力吸星星 双极转火花 扑抓亮宝石 磁洞收万物","叮铃吸三颗 磁场嗡嗡响 星星撞满怀 冒出小火花","磁极喷射飞 U形翻跟头 磁场旋风转 斥力后空翻","双极勾着走 星星一路掉 磁力拉扯紧 弧底兜住风","咔哒吸稳地 星星滚进怀 磁弧弹两下 亮起北极光","磁极吸住边 怀里藏一颗 回头放信号 U角勾不放","先探红蓝极 星星偷冒头 弧边悄观察 磁尖露半截","咻地吸过来 满怀撒星星 转着双极抱 贴紧不撒手"],"dialogue":{"pat":["滋滋，你的指尖也有磁场吗？","U形弯得更圆了，因为开心呀。","警告！你的手被我牢牢吸住啦！","咕噜咕噜，磁力正在给你充电。","南北极同时贴贴，信号满格！","摸着这么舒服，磁铁都要融化了。"],"trick":["咻——天上的小星星全进U兜里！","两极高速旋转，擦出噼啪火花！","那颗亮晶晶的宝石，归我啦！","开启强磁模式，把烦恼也吸空！","兜住五颗星，今晚不用开灯喽。","小心静电，我可带电作业呢！","金属和宝石，在我面前都会腿软。","缩成小磁点，连指针都要偏航！"],"combo":["叮叮铃，一口气吸进三颗星！","嗡嗡嗡——磁场过载要跳舞啦！","哎呀，星星在U字怀里打架了。","噼啪！连击太快磨出小闪电啦！","三连吸，口袋里叮当响成风铃。","频率太高，回形针都要飞来了！"],"jump":["同极相斥！嗖地弹射上天啦！","U字倒过来，就变成小拱桥喽！","卷起星尘旋风，转得头晕乎乎。","借地球磁场蹬一脚，完美后翻！","这波磁力推进，比火箭还稳！","翻个身，看看星星会不会掉出来。"],"land":["咔哒！像贴冰箱一样吸稳地板！","咕噜噜，跑散的星星又滚回来了。","弧底弹性不错，duang两下就停。","落地顺便点亮一圈极光小信号。","地面有铁钉？那我可要赖在这了。","一颗两颗三颗，全都乖乖归位！"],"hide":["两极死死吸住框边，拉不动我！","偷偷塞给你一颗星星当信物。","滴答滴答，我在边上发求救波。","U字角挂在边缘，其实舍不得走。","吸力调到最大，别想把我藏太深。","星光留给你照路，我先躲躲。"],"reunion":["咻——不用拉，我自己吸过来了！","攒了一兜星星，哗啦全送给你！","双极张开，给你一个U型大拥抱！","磁力锁定完成，这次休想跑掉！","感应到你的气息，瞬间吸回身边！","快许愿，我怀里的星星管够！","转个圈贴上来，今天吸力翻倍哦。","好像真的被你彻底吸住啦。"],"wear":["这身涂装太酷，磁力都变强了！","新配件吸在两极上，意外地合适。","镀了一层亮漆，星星更爱贴我了。","看我的新造型，是不是更有吸引力？"]},"motion":{"fx":"star","water":false,"tip":45,"vibe":"quirky","tempo":1.1,"amp":1.05,"limb":"reach","tricks":[["act","star"],["spin","spark"],["pounce","gems"],["shrink","portal"]],"jumps":["rocket","flip","spin","backflip"],"hide":"cling","reunion":"pounce"}},"V":{"actor":["疾风空战小隼","我是V字俯冲隼，风向一变就锁定目标！","#254c7a","锐眼锁目标 翅尖切微风 尾羽点节拍 蓄势待出击","双翼定高空 尾羽稳航向 迎风滑V字 巡航扫全屏","顺毛压翅尖 轻啄指关节 歪头收锐气 翅根蹭手心","收翼俯冲刺 贴地疾风掠 高空盘旋盯 振翅冲云霄","三连破音障 尾羽抖风声 翅尖连切风 甩出云气环","展翼滑翔V 逆风直冲天 空中滚筒翻 尾羽急拉升","双翼兜强风 爪子抓不稳 迎风滑行中 尾羽当舵用","双爪急刹停 收翼稳站姿 甩开翅上风 亮出V字尾","闪进云层后 翼尖挂边角 回头盯航线 尾羽露半梢","锐眼先探路 翅尖切出框 歪头测风速 尾羽扫边沿","俯冲扑入怀 绕肩盘两圈 振翅敬军礼 展翼比V字"],"dialogue":{"pat":["哼，只准顺着羽毛方向摸！","轻啄一下，这是王牌的打招呼。","收起杀气，今天暂时休战。","翅根好暖，比高空顺风还舒服。","别弄乱翼尖，那可是破风利器！","指节敲起来挺硬，适合当停机坪。"],"trick":["双翼收紧，瞄准，全力俯冲！","贴着桌面低空掠过，带起一阵风！","居高临下画圈，一切尽在掌握。","用力一振翅，把云朵都掀翻！","时速破表！看见V字残影了吗？","刚才那招，差点把便签吹飞！","锁定完毕，就等你下达指令！","飞得越高，越像一颗划破天的V。"],"combo":["轰轰轰！连续三次突破音障！","别连点啦，尾羽都要震成扇子了！","左切右切，把空气切成小方块！","甩出三个大云环，酷不酷？","三倍风速启动，眼睛跟得上吗？","风声呼呼响，像在开战斗机。"],"jump":["张开标准V字翼，顺风滑翔！","顶着风垂直起飞，这才叫隼！","来个帅气的滚筒机动翻滚！","尾羽猛压，在半空急停拉升！","风托着翅膀，不用扇也能飞好远。","直冲云端，去看看太阳有多亮！"],"land":["利爪抓地，吱——完美急刹！","收拢双翼，站姿必须利落帅气。","抖抖羽毛，把风沙统统甩掉。","完美降落，比个胜利的V字！","降落点分毫不差，满分着陆。","站稳了，随时准备下一次出击！"],"hide":["只是躲进云后巡逻，马上出来。","翅尖还挂在边角，随时能拉住我。","回头确认你的位置，不敢飞太远。","尾羽露在外面，算给你留的航标。","云层里风太大，还是你身边好。","悄悄挂在边框，等你的召唤信号。"],"reunion":["咻地俯冲下来，精准落进你怀里！","先绕着你盘旋两圈，庆祝归队！","啪地立正，王牌俯冲隼报到！","张开双翼比个大V，今天必胜！","速度太快没刹住，直接撞个满怀！","高空巡航结束，还是这儿风最暖。","翼尖都擦亮了，今天随叫随到！","有你在，每次起飞都是顺风局！"],"wear":["新飞行服够流线，风阻减半！","戴上护目镜，高空俯冲更清晰。","羽毛搭配新配饰，帅成一道闪电。","整装完毕，王牌机师准备起飞！"]},"motion":{"fx":"cloud","water":false,"tip":-60,"vibe":"bold","tempo":1.2,"amp":1.15,"limb":"beat","tricks":[["act","cloud"],["dash","spark"],["hover","ring"],["leap","confetti"]],"jumps":["glide","rocket","flip","backflip"],"hide":"blink","reunion":"pounce"}},"W":{"actor":["爱击掌的浪花双生","我们是W浪花双生，两道波谷一碰就击掌！","#1a659e","左右浪点头 中间凑击掌 荡出W波谷 溅起小浪花","双浪轻轻晃 水花冒泡中 一左一右拍 保持好默契","左浪蹭指尖 右浪抢着拍 双手同时贴 晃出小涟漪","双浪击掌欢 合体潜深海 波谷弹水泡 浪卷小彩虹","啪啪啪连击 双浪撞满屏 泡沫飞上天 震出三道波","双峰跃浪花 同步扎水里 连打三水漂 W浪空翻拍","拖着两朵浪 水珠沿途洒 波谷拉成线 晃得晕乎乎","啪地拍岸边 水花铺满地 两浪并排站 擦干小波尖","潜进水边沿 留朵小浪花 回头冒个泡 波尖勾住框","左浪先探头 右浪挤上来 泡沫冒一串 浪尖露半边","喷出彩虹浪 击掌迎上来 双浪齐翻滚 泼洒好心情"],"dialogue":{"pat":["左边先蹭到了，右边别羡慕！","啪！右浪也抢到你的击掌啦！","左一下右一下，刚好凑成双倍甜。","摸得太舒服，波谷都荡平喽。","凉凉软软的，像摸两朵海绵云。","再来一次，我们俩节奏超齐！"],"trick":["一二三，啪！双浪击掌超响亮！","咕嘟咕嘟，一起潜进深蓝海底！","中间波谷当蹦床，水泡全弹飞！","阳光穿过浪花，卷出一条彩虹！","碰头成功！这叫W形完美默契！","水下好安静，只有泡泡在说话。","接住这串晶莹的小泡泡吧！","左浪造雾右浪涂色，彩虹完成！"],"combo":["啪啪啪！连续击掌根本停不下来！","哎呀，两朵浪撞成一团大水球了！","雪白的泡沫全飞到头顶上啦！","连击三下，直接掀起三道大浪！","手心拍红了吗？我们越拍越起劲！","屏幕快变成海水乐园啦！"],"jump":["两座浪峰同时跃起，冲呀！","一二三跳水，水花压得超小！","像扁石子一样，连打三个水漂！","空中翻个W形，啪嚓拍回水面！","左浪跳高一点，右浪跟紧点！","噗通！双人跳水拿满分十分！"],"land":["哗啦拍在岸边，给你送贝壳来啦！","溅起一圈水花，帮地板降降温。","左浪站左，右浪站右，队列整齐！","抖掉多余海水，变回清爽小W。","浪花虽小，拍岸的气势可不小！","水珠一颗颗滚成珍珠，快看！"],"hide":["先潜到边沿下，悄悄吐个泡泡。","留一朵浪花在外面给你消暑。","咕噜噜，回头看看你还在不在。","两道波尖扒着边，不想退潮呀。","退潮啦，可心里还惦记着你呢。","什么时候想听海声，就拉我们！"],"reunion":["哗啦喷出大彩虹，涨潮迎你啦！","啪！久等啦，先击个掌再说话！","开心地翻滚两圈，浪花都笑弯了！","把清凉海风和好心情全泼给你！","太阳一出来，浪尖就挂满彩虹！","两只手早就举高高，等你击掌呢！","翻个大浪花，把闷气全冲走！","涨潮时刻到，快乐溢出屏幕啦！"],"wear":["戴上新水手帽，两朵浪都神气！","这件新衣服防水吗？可别吸水变重。","左右各配一个饰品，对称才好看！","穿上新装，今天也是闪亮海浪！"]},"motion":{"fx":"splash","water":true,"tip":35,"vibe":"bouncy","tempo":1.15,"amp":1.1,"limb":"wave","tricks":[["act","splash"],["dive","foam"],["bounce","bubble"],["spin","rainbow"]],"jumps":["breach","dive","hop3","flip"],"hide":"dive","reunion":"splash"}},"X":{"actor":["软绵绵的海星舞者","我是X交叉海星，四条软软的腕足都能牵着你！","#c2416b","四臂摆成X 腕足打节拍 软软招招手 准备跳支舞","四爪慢划水 中心轻鼓起 腕足晃波浪 漂浮转圈圈","四臂抱指尖 肚皮软绵绵 腕足挠手心 弯成小花朵","四臂风车舞 旋转撒海星 软臂海草摇 贴水大字潜","四手齐鼓掌 吸盘啪啪响 旋成大风车 冒出泡泡雨","风车螺旋跳 大字式跳水 海面慢漂浮 软臂后空翻","四爪抓空气 软成面条晃 吸盘粘指尖 随风打转转","啪叽贴地板 四臂摊成X 吸盘稳吸住 抖抖海水珠","吸盘贴边框 四臂舍不得 回头比个叉 腕足露一角","先伸一只臂 吸盘探出来 软爪勾框边 半个X偷看","转圈飞扑来 四臂全抱紧 跳起迎宾舞 冒满粉泡泡"],"dialogue":{"pat":["四条腕足一起抱住你的手指啦！","肚皮软乎乎的，像海底小年糕吧？","用小吸盘轻轻挠挠你的掌心。","被摸得太开心，四臂弯成小花了！","左手右手都给你，还有两只也给你！","别捏太重，海星会漏出泡泡的。"],"trick":["四条手臂转起来，变成海星风车！","转圈撒出闪闪亮的海底小星光！","跟着洋流左右摇，比海草还柔软。","摆个标准X字，贴着水面滑进海里！","呼呼呼，风车转快了能刮起微风！","跳舞不能没有星光伴奏，看我的！","软骨头的好处，就是怎么扭都行。","咕噜噜，去海底珊瑚丛里串个门。"],"combo":["四只手同时鼓掌，掌声翻倍响！","啵啵啵，小吸盘全在唱节奏歌！","转成彩色大风车，差点飞出水面！","摇出好多粉泡泡，飘得满屋都是。","啪啪啪，这节拍比海浪还欢快！","连点太多次，吸盘都抓不住地了！"],"jump":["四臂旋成螺旋桨，嗖地拧上天！","四爪大字张开，噗通扎进海浪！","仰面躺平在水面，做个海星漂。","软臂一撑，轻松完成柔韧后空翻！","转着圈往上飞，像颗会飞的X！","水花溅得好高，裁判快打高分！"],"land":["啪叽！整颗星平平贴在地板上。","四条臂乖乖摊开，标准X字回归！","小吸盘牢牢吸地，台风都吹不走！","甩甩腕足上的水，不弄湿桌面。","软绵绵地着陆，一点都不疼哦。","原地躺成小X，先歇口气再跳。"],"hide":["吸盘粘在边上，其实根本没走远。","四只手都想拉着你，怎么藏嘛。","回头比个X，意思是不要忘了我。","留一只腕足在外面，随时牵手！","啵一声吸住框边，偷偷躲懒去。","海洋很大，但我最想贴着你这边。"],"reunion":["转着圆舞曲飞扑回来，接住我！","四只手一起抱紧，一个都不落下！","海星迎宾舞开跳，欢迎我的主角！","开心到直冒粉红泡泡，咕噜噜！","在海底转了好几圈，终于拉出来！","这次要用四倍力气抱住你的手！","腕足摆起来，今天为你跳一整天！","每个泡泡里都装着想见你的心意。"],"wear":["四条腕足戴满手环，叮当响真好听！","新裙摆转起来，跳舞更有范儿了。","在正中心别个蝴蝶结，像礼盒吗？","海底最靓的舞者换好新装喽！"]},"motion":{"fx":"bubble","water":true,"tip":-45,"vibe":"grace","tempo":1.0,"amp":1.15,"limb":"beat","tricks":[["act","bubble"],["spin","star"],["sway","foam"],["dive","splash"]],"jumps":["spin","dive","float","backflip"],"hide":"cling","reunion":"twirl"}},"Y":{"actor":["爱听风声的林间小鹿","长角分叉举成Y，风一吹就抖落一肩绿意。","#236b3c","竖耳听风声 探头嗅青草 摇角打招呼 长颈轻轻弯","微风拂嫩芽 鹿耳轻轻抖 眨眼数落叶 踮蹄踩节拍","低头蹭掌心 耳尖泛微红 闭眼听沙沙 轻顶你手背","摇角飘绿叶 纵身跃林梢 长颈随风晃 鹿角挂星芒","嫩叶落满头 鹿角颤三颤 惊起小蝴蝶 抖耳听回音","林间三级跳 迎风滑翔步 扬蹄后空翻 乘叶缓缓落","长颈晃呀晃 小蹄悬空踢 护住新嫩芽 鹿角勾住风","轻蹄落青苔 抖落几片叶 稳稳立枝丫 甩尾晃树影","回头望树影 轻声踏叶走 枝角舍不得 慢慢退进林","耳尖探出梢 露出一只角 偷看你指尖 枝桠挂嫩芽","欢喜转圈圈 迎面撒绿叶 踮蹄小跑来 举角比个耶"],"dialogue":{"pat":["掌心暖呼呼的，像晒过太阳的苔藓。","别突然摸耳朵呀，会痒到抖叶子的。","沙沙……听见森林在和你说话了吗？","用角尖轻轻碰你，算不算拉钩？","再蹭一会儿，身上的风尘都抖掉。","耳朵热热的，新芽都要提前冒头啦。"],"trick":["哗啦啦，送你一场小小的绿叶雨。","看好了，一跃就能跨过那条小溪！","脖子长的好处，就是能先闻到花香。","咦，昨晚的萤火虫还挂在角尖上呢。","左晃三下右晃三下，叶子掉光啦？","树梢上的风比下面甜一点，真的！","这样左右摆成Y字，像不像小树苗？","借一点星光当露水，明天继续发芽。"],"combo":["哎呀，头顶变成移动小花坛啦！","咚咚咚，别敲树干，松鼠要醒啦。","嘘，刚停在角上的蓝蝴蝶飞走咯。","哒哒哒的回声，在山谷里转圈呢。","这么多叶子，够写一打森林明信片了。","晃得树枝发麻，再点就要掉松果啦。"],"jump":["哒、哒、哒，三步踩在风尖上！","借着山风滑过去，蹄子都不用沾地。","后空翻！看我的Y字角划出圆弧。","抓紧这片大梧桐叶，慢慢飘下去。","越过石头、越过蘑菇、越过小水洼！","风从分叉的角中间穿过，凉丝丝的。"],"land":["软绵绵的青苔，落地一点都不疼。","抖一抖，掉下三片新叶当纪念品。","站定！脖子还是笔直的Y字造型。","小尾巴甩两下，地面影子也跟着晃。","没踩坏一朵野花，轻功满分吧？","这片心形的叶子，悄悄留给你夹书。"],"hide":["走两步还得回头看，怕待会儿迷路。","踩着落叶轻轻躲起来，别忘了喊我。","鹿角勾着桌边，其实不太想松开呢。","先回树荫里打个盹，有事晃晃铃铛。","你指尖一动，我就从树后探头哦。","风停了，我也该回林子里听歌啦。"],"reunion":["转个圈！刚刚在树后听见你找我了。","接好，这是刚攒的新鲜四叶草！","哒哒哒跑出来，没让你等太久吧？","大大的Y字比耶，今天也要开心呀！","绕着你转两圈，把林间的清香分你。","抖一抖角，给你下场温柔的叶雨。","一听见响动，蹄子自己就迈出来了。","瞧，分叉的角比了个满分胜利手势！"],"wear":["挂上这身行头，像不像森林巡护员？","新配饰可别勾到我的分叉鹿角呀。","小蝴蝶都飞过来看我的新打扮了。","嗯，和这身绿意搭起来刚刚好！"]},"motion":{"fx":"leaf","water":false,"tip":-40,"vibe":"grace","tempo":0.95,"amp":1.0,"limb":"lean","tricks":[["act","leaf"],["leap","petal"],["sway","note"],["spin","spark"]],"jumps":["hop3","glide","backflip","float"],"hide":"peek","reunion":"twirl"}},"Z":{"actor":["带电疾走的折线闪电","尾巴折成Z字形，跑起来连影子都带火花！","#a85d00","弓背蓄静电 竖尾亮火花 嗅嗅鼠标线 歪头等信号","尾巴噼啪响 小爪跺得欢 毛尖冒电光 原地虚影晃","炸毛冒静电 蹭手充电忙 仰头咪咪叫 甩尾打节拍","折线电光闪 三折急速冲 尾尖画电环 霹雳飞扑击","满格充能中 噼啪连环闪 绕圈留残影 尾尖炸星花","电光窜天起 凌空折线翻 折线三级跳 高速旋风转","四爪乱划拉 尾电滋滋响 扭成折线结 甩尾挣脱中","急刹冒青烟 折尾稳落地 抖毛散静电 亮爪摆造型","嗖地闪进边 留一道电痕 尾尖勾桌沿 眨眼躲起来","黑鼻尖探出 亮出一撮毛 偷瞄有没有 露截折线尾","咻地扑过来 满电大拥抱 转圈撒火花 亮尾打招呼"],"dialogue":{"pat":["噼啪！小心，刚充完电有点麻手哦。","蹭两下，感觉电量瞬间回满啦！","舒服到喉咙都在震，像小马达吧？","尾巴在背后啪啪打拍子，听见没？","毛都竖成蒲公英啦，都是你的功劳。","再摸一下，免费送你十格快充！"],"trick":["看准了！一道Z字闪电劈过去！","左折、右折、再折，追得上算我输！","用尾巴甩个带电光环，酷不酷？","咻——精准扑中你的视线中心！","尾尖折两道弯，速度就能翻三倍！","刚才那三步，快到只剩残影了吧？","滋滋滋，这圈电火花亮到能照明！","雷声还没响，我已经扑到面前啦。"],"combo":["连点三下，直接触发超频模式！","噼噼啪啪，键盘都要被我点亮了！","太快了太快了，屏幕里全是我！","哇，尾尖炸出一串金色小电花！","电量溢出警告，准备全速起跑！","这手速，配得上我的闪电尾吧？"],"jump":["嗖地窜上天，比火箭还少个步骤！","半空折两次，完美复刻我的大名！","一折二折三折，直接踩云端去！","转成小陀螺，连风都被我卷晕啦！","这波弹射，带起一串亮晶晶的电弧。","在空中画个Z，签名完毕！"],"land":["吱——急刹车，脚底冒小烟了。","尾巴往后一撑，稳稳当当不带晃的。","抖抖身上的电火花，别电着你。","安全着陆，这记亮相打几分？","速度太快，差点滑出屏幕外边！","落点正正好，一毫米都不差！"],"hide":["嗖——其实我还不想这么快下场呢。","留道亮晶晶的电痕，方便你找我。","尾巴钩住边边，再赖最后三秒！","先躲进插座旁打个盹，随时叫我。","一眨眼我就藏好了，别真不理我哦。","顺着那道余光拉一下，我就出来！"],"reunion":["咻！满电状态闪现归队！","接住这记带火花的热情飞扑！","憋坏啦，出来先绕你跑三圈再说！","看，我的Z字闪电尾又亮起来啦！","刚才在边外数秒，现在终于能跑啦！","蓄了一肚子电，全变成开心送给你。","噼啪噼啪，庆祝重新上线！","把尾巴擦得锃亮，随时准备出发！"],"wear":["这身装备防静电吗？不防我更帅！","新衣服合身吗，可别挡住我冲刺！","配饰在电光下闪闪发亮，绝配！","换上新皮肤，跑速感觉又快一截！"]},"motion":{"fx":"bolt","water":false,"tip":70,"vibe":"bouncy","tempo":1.35,"amp":1.2,"limb":"wave","tricks":[["act","bolt"],["dash","spark"],["spin","ring"],["pounce","star"]],"jumps":["rocket","flip","hop3","spin"],"hide":"blink","reunion":"pounce"}},"Digit0":{"actor":["随波漂流的泳圈水獭","套着0号大泳圈，翘起右括号尾巴就能随时开漂！","#0d6e8a","仰躺晃泳圈 招手泼水花 露肚晒太阳 翘尾画括号","水面轻轻晃 小爪拍肚皮 吹个大水泡 尾巴当船桨","翻肚求挠痒 湿爪搭手背 眯眼吐泡泡 蹭蹭救生圈","甩尾拍水花 泳圈滚泡泡 抱圈猛扎水 随浪晃圆圈","连拍大水花 泳圈转圈圈 喷出小彩虹 贝壳叮当响","弧线跳水式 带圈跃浪尖 水上螺旋圈 仰漂缓缓落","死抱泳圈边 水花甩一路 尾巴勾空气 晃荡找平衡","扑通溅水花 泳圈弹两下 仰躺稳漂浮 甩干湿绒毛","抱圈潜入水 咕嘟吐泡泡 尾尖钩池边 回头招招手","冒出圆泳圈 鼻尖顶水泡 露半张笑脸 翘出括号尾","跃水喷彩虹 扑通溅水花 推来小贝壳 转圈欢迎你"],"dialogue":{"pat":["肚皮毛软乎乎的，刚晒干超好摸！","凉丝丝的小爪子，给你降降温呀。","咕噜……摸得太舒服要冒泡啦。","这只0号泳圈，借你靠一会儿吧。","再挠两下，兜里的宝贝石子都给你。","别躲呀，湿漉漉的握个手嘛！"],"trick":["啪！右括号尾巴拍出三米高浪花！","滚一圈，泳圈周围全是亮晶晶泡泡。","深吸一口气，扎进水里找贝壳去！","摇啊摇，今天也是躺平的零号选手。","水花溅到屏幕上没？帮你擦擦玻璃！","比比看谁吹的泡泡更圆，像0一样！","水底好凉快，就是泳圈老把我往上浮。","跟着浪头晃呀晃，烦恼全漂走咯。"],"combo":["噼啪噼啪，水上乐园开张啦！","晕头转向，泳圈转成小漩涡了！","哇！水雾里居然折射出一道小彩虹！","兜里藏的鹅卵石和贝壳全晃响啦。","浪太大啦，抓紧我的圆泳圈别松手！","再转下去，水獭都要变成离心机啦。"],"jump":["看我划出括号弧线，满分跳水！","抓紧泳圈，乘着大浪冲上半空！","连人带圈一起拧麻花，嗖——","肚皮朝天慢慢飘，风都托着我呢。","水花越少分越高，这次肯定十点零！","飞在浪尖上的感觉，比划船还爽！"],"land":["扑通！水花溅了满满一圈！","咣当咣当，多亏充气足没磕着。","落水瞬间躺平，完美回到漂浮模式。","呼噜噜甩甩头，水珠飞出去咯！","这声扑通响亮吧，鱼儿都来看热闹。","橡皮圈回弹真舒服，像水上蹦床！"],"hide":["潜进水里藏一藏，可别把我捞忘啦。","水面冒泡泡的地方，就是我在想你。","括号尾巴钩在岸边，拉一下就上来。","先去水底藏几块贝壳，等会儿分你。","咕嘟……其实水底下有点冷清呢。","串起一串0字泡泡，全是给你的暗号。"],"reunion":["哗啦！带着水花和彩虹冲出来啦！","扑通！水里憋太久，出来透口气！","呐，刚在池底摸到的粉贝壳送你！","泳圈划水转圈圈，终于等到你啦！","阳光照在水花上，送你一道专属虹！","快上来一起漂，位置给你留好啦！","肚兜里装得满满的，全是水底宝藏。","右括号尾巴摇成螺旋桨，出发！"],"wear":["套在泳圈外面，防水效果应该不错？","新行头真好看，下水不会缩水吧？","配饰亮闪闪的，像水面上的阳光！","穿成这样仰漂，整片海最靓的獭！"]},"motion":{"fx":"splash","water":true,"tip":-65,"vibe":"chill","tempo":0.9,"amp":1.05,"limb":"lift","tricks":[["act","splash"],["roll","bubble"],["dive","foam"],["sway","ring"]],"jumps":["dive","breach","spin","float"],"hide":"dive","reunion":"splash"}},"Digit1":{"actor":["热血倒计时的迷你火箭","立正站成1号箭体，喷口火球正好点亮感叹号！","#b83227","倒数三二一 尾焰噗噗响 亮出红箭尖 擦亮舷窗灯","轻微喷星火 箭身稳悬停 雷达嘀嘀转 调整发射角","舷窗冒暖光 箭身嗡嗡震 熄火乖乖停 贴手充燃料","点火冲天飞 尾焰喷火球 星际螺旋飞 重重顿感叹","三连推进响 喷口冒大烟 撒出小星尘 警报亮红灯","一级推进升 翻滚入轨道 箭体自旋飞 失重缓缓降","尾焰乱喷火 揪住小尾翼 偏离航线啦 疯狂喊倒数","反推稳着陆 支架咔哒张 熄灭主尾焰 立正站笔直","尾翼勾发射架 倒退进机库 熄火舍不得 留盏小航灯","探出红箭尖 舷窗眨眨眼 喷口吐小烟 露角小尾翼","满载星尘归 点火大巡游 喷出小礼花 敬礼报坐标"],"dialogue":{"pat":["指挥官摸头，舱内温度立刻升高！","引擎轻响两声，随时待命起飞！","好啦好啦，先熄火乖乖停机坪休息。","掌心贴着外壳，比加满液氢还踏实。","小舷窗亮起来，是开心信号灯哦。","别拍太重，刚校准好的陀螺仪会歪！"],"trick":["三、二、一，主引擎全开，起飞！","喷口吐个火球，正好点亮感叹号！","拧着螺旋穿过小行星带，嗖——","嘭！在地面重重敲出一个感叹号！","一号选手永远争第一，直冲云霄！","火球借你烤棉花糖吗？焦香脆甜！","转着圈把尾烟拧成麻花糖送给你。","重点内容必须配个响亮的感叹号！"],"combo":["咚咚咚！三级助推器同时点火啦！","噗噗噗，尾烟快把发射台淹没了！","抖落一路星星碎屑，亮晶晶的吧？","燃料过载啦，再点要飞出太阳系！","连按三下发射钮，马力直接翻倍！","咳咳，烟雾太大看不清轨道啦。"],"jump":["轰隆！一级推进器全力托举！","空中翻个跟头，丝滑切入近地轨道。","自旋稳定飞行，连风阻都切开啦！","关闭主推，体验一下太空失重感。","笔直得像数字1，一口气冲破云层！","翻滚的时候，顺便拍了张地球自拍。"],"land":["反推点火，像羽毛一样轻轻落坪！","咔哒！四条着陆腿稳稳撑住地面。","任务完成，主尾焰顺利熄灭！","立正！依然是全宇宙最直的1号！","精准降落在坐标中心，误差为零！","缓冲满分，舱里的小玩偶没晕吧？"],"hide":["尾翼挂在发射架上，还不想进机库。","倒车进机库检修，有任务随时发射！","熄火前再回头闪两下航灯告别。","红灯一闪一闪，顺着光就能找到我。","机库里黑漆漆的，还是外面热闹。","先去加注点燃料，马上回来待命！"],"reunion":["报告指挥官，带回一兜亮晶晶星尘！","点火巡游！今天也是宇宙头号开心！","喷口改放小礼花，庆祝重返基地！","坐标锁定你面前，星火一号报到！","路过流星群时，顺手抓了一把星光。","绕着桌面飞一圈，展示最新涂装！","啪啪啪，比过年放烟花还热闹吧？","燃料满格，下一站你想去哪颗星？"],"wear":["这算太空宇航服还是新涂装呀？","戴上新装备，防热盾又厚了一层！","在太空穿这身，回头率肯定第一！","注意别挡住喷口，不然火球没法点！"]},"motion":{"fx":"rocket","water":false,"tip":-25,"vibe":"bold","tempo":1.15,"amp":1.1,"limb":"lift","tricks":[["act","rocket"],["leap","flame"],["spin","star"],["slam","spark"]],"jumps":["rocket","flip","spin","float"],"hide":"cling","reunion":"parade"}},"Digit2":{"actor":["不紧不慢的螺旋邮差","背壳盘成圈圈@，小脚踩着2字弧线慢慢滑来。","#5c4587","伸长小触角 留道亮银痕 慢悠悠滑来 歪壳打招呼","触角画小圈 背壳微晃动 呼吸慢半拍 静静等回信","轻触软触角 探头蹭手心 背壳微微暖 晃晃小螺旋","旋壳滑行曲 滚成小艾特 缩壳打个盹 触角画弧线","壳纹转晕啦 震出小信封 触角打了个结 滑痕亮闪闪","慢动作漂浮 背壳慢空翻 蜗步三级跳 稳壳轻砸地","小脚抓不住 缩壳保平安 晃荡像钟摆 留下半截路","轻声咚落地 探出两触角 滑出弯弧线 稳稳继续走","缩壳滚进边 留道银丝线 触角舍不得 慢慢藏起来","探出小触角 露半圈螺壳 偷瞄新消息 亮出螺旋纹","慢慢转圈圈 亮出螺旋纹 挥舞小触角 送上小花瓣"],"dialogue":{"pat":["哇，触角缩成小圆点又慢慢伸出来咯。","贴在手心慢慢滑，像不像做按摩？","被你捂暖的螺壳，像颗温热小面包。","轻轻晃两下，里面的风景也在转呢。","触角最怕痒啦，不过你摸可以破例。","急什么呀，再多摸半分钟嘛。"],"trick":["嗒啦……听见蜗牛壳里的圆舞曲了吗？","蜷起来滚一圈，我就变成艾特符号啦！","进壳歇五秒，外面的事待会儿再管。","脚下踩出2字弧线，慢也是一种优雅。","走一厘米唱一句，这首歌能唱一礼拜！","想找谁，用我的@纹壳帮你传个信吧。","壳里安静极了，刚好适合听自己呼吸。","弯弯的路线才好看，直线太赶时间啦。"],"combo":["哎呀，壳上的螺旋纹都快转散啦！","叮！从@壳里抖出一封没寄出的信。","急着躲你，两根触角差点打成蝴蝶结。","连震三下，留下三条亮晶晶小银路。","慢点慢点，我的脑仁跟不上这个节奏！","是谁在连环艾特我？信箱都要满啦！"],"jump":["起飞也是零点五倍速，看清了吗？","背着房子翻跟头，其实还挺吃力的。","一步、两步、三步……还在半空呢。","壳先着地垫一下，里面软软的没事。","别人跳是嗖一下，我跳是飘一会儿。","连转体都要慢慢来，才能看清云朵呀。"],"land":["咚——壳很结实，一点没磕着！","先探一只触角侦察，安全，出第二只！","落地立刻接个优雅弧线，继续散步。","不管落到哪儿，先把新家逛一遍。","像颗小陀螺稳稳停住，没滚远吧？","确认地面没碎，可以放心爬出来咯。"],"hide":["咕噜滚进边里，其实很想再贴一会儿。","顺着这条亮晶晶的银线，能找着我。","触角还留在外头，舍不得一起缩回去。","我就退后两厘米，你一叫我立刻滑出。","先回小螺壳里写日记，别忘了我哦。","路上滑得慢，回头还能多看你几眼。"],"reunion":["慢悠悠转个圈，终于又滑到你手边啦！","看，我把@字壳擦得亮晶晶的来见你！","两根触角拼命摇，这是蜗牛式欢呼！","路上顺道捡了片紫花瓣，正好配你。","虽然走得慢，可我一直朝你的方向滑。","刚收到的好心情，全部艾特给你！","被你拉出来的速度，比平时快十倍呢！","慢归慢，给你的礼物可一点没落下。"],"wear":["这身新打扮，不会把我的螺壳盖住吧？","背着房子再穿衣服，分量刚刚好。","新配色和我的紫色螺旋纹还挺搭！","穿得这么精致，散步都要走慢点展示。"]},"motion":{"fx":"note","water":false,"tip":45,"vibe":"chill","tempo":0.7,"amp":0.85,"limb":"wave","tricks":[["act","note"],["roll","letter"],["shrink","petal"],["sway","gem"]],"jumps":["float","flip","hop3","slam"],"hide":"roll","reunion":"twirl"}},"Digit3":{"actor":["编云的织梦手艺人","我把两朵云卷成3，再用彩绳织出#字格。","#2f5d8c","云絮轻飘 绕指理绳 歪头数格 挥绳打招呼","蓬松微颤 编结彩绳 揉软云角 轻拍云朵","云团蹭脸 垂绳摇摆 卷成软3 眯眼打呼","织云甩星绳 彩绳织井号 翻滚蓬松云 悬空编星网","连打三结 云絮乱飞 井格打转 抖落星屑","乘风缓降 彩绳滑翔 云朵前翻 三连轻跳","牵绳荡秋千 云团缩成球 彩线晃悠 甩绳求抱","软绵落枕 滚成小3 绳结收尾 抖净云灰","勾绳扒边 探云偷看 卷边藏云 缩成小结","云角露脸 彩绳轻晃 偷瞄指尖 甩出星绳结","编好云朵迎你 转圈亮井号 跳着抛彩绳 撒落满天星"],"dialogue":{"pat":["云朵软乎乎，贴贴脸颊吧。","彩绳晃呀晃，痒到心里啦。","揉着揉着就卷成小3啦！","呼噜……像睡在棉花堆里。","刚晒过的云，暖融融的呢。","再摸一下，送你一根许愿绳。"],"trick":["云朵编好啦，甩出星绳咯！","横两道竖两道，井号完工。","滚一圈，云絮蓬松三倍啦。","在半空织张网，兜住好梦。","星绳咻地甩出去，接好哦！","#字格里藏着小秘密呢。","两朵云抱一块，软得像糖。","星星卡在绳结里亮晶晶。"],"combo":["啪啪啪，一口气打三个活结！","哎呀，云毛被敲得满天飞！","#字格转得我找不着线头了。","震落一地小星星，快捡呀！","三连敲，正好编条手链给你。","别拍太快，云要散成雾啦！"],"jump":["风托着云朵，慢悠悠飘下去。","拉紧彩绳，顺着气流滑过去！","数字3翻个跟头，变成小耳朵。","哒、哒、哒，踩着云梯三级跳！","像蒲公英一样轻飘飘落地。","风里织出一条彩虹滑道啦。"],"land":["噗通，像摔进自家云枕头！","滚两圈，刚好摆出个3字。","最后系个蝴蝶结，稳稳当当。","抖抖灰尘，云朵又白又亮啦。","落地一点也不疼，软绵绵的。","左滚右滚，差点缠进线团里。"],"hide":["用星绳勾住桌沿，先别赶我走。","只露半朵云，偷偷望你一眼。","把云角卷起来，心里舍不得。","缩成小线结，就在边边等你。","线头还牵在你那边呢。","云里有点冷，记得早点唤我。"],"reunion":["织了一整朵新云，专程送你！","转个圈圈，#字灯全都亮起来！","蹦起来抛彩绳，欢迎回家！","攒了好久的星屑全撒给你！","云朵编好啦，快摸摸看软不软？","转晕也开心，终于又见面啦！","彩绳系住你，今天别走丢咯。","每颗星星都织进了好心情！"],"wear":["这身配色像晚霞织出来的。","新衣裳配上星绳，绝配！","云朵也要打扮得漂漂亮亮。","帮我看看，线头藏好了吗？"]},"motion":{"fx":"cloud","water":false,"tip":42,"vibe":"grace","tempo":0.85,"amp":0.95,"limb":"lift","tricks":[["act","cloud"],["sway","rope"],["roll","star"],["hover","rainbow"]],"jumps":["float","glide","flip","hop3"],"hide":"cling","reunion":"twirl"}},"Digit4":{"actor":["满载金币的小猪船长","我驾着猪猪船拉起4字白帆，金带绕桅画$出航！","#b35a12","摇铃招手 嗅嗅铜板 扶正白帆 轻哼小调","擦亮船舷 晃晃钱罐 扯紧金带 翘起猪鼻","钱罐叮当 帆布蹭手 甩尾摇舵 猪鼻喷气","扬帆抛金币 腾空破浪花 旋舵卷金带 蓄力敲船钟","连吐金币 白帆乱颤 舵轮狂转 船肚哐当","跃浪出航 帆影滑翔 倒翻入海 浪花跳水","紧抓金带 猪蹄划水 护住钱箱 船身打晃","浪尖稳停 震响存钱 甩水亮帆 锚定甲板","潜入浪底 猪鼻扒边 回头望钱 卷帆入港","帆尖探海 金带轻飘 猪耳偷听 翘起船尾旗","破浪喷彩虹 满舱献金币 摇帆欢呼 转舵靠岸"],"dialogue":{"pat":["叮铃铃，肚子里又攒满啦！","4字白帆蹭蹭你，准备开船咯。","小卷尾掌舵，左满舵转向！","哼哼，被摸得好舒服呀。","听这脆响，全是今天的好运。","白帆鼓起来，带你去寻宝！"],"trick":["满载金币出航，撒一把财运！","猪猪船冲上浪尖，飞起来啦！","金带绕着桅杆转出大$号！","当当当，宝藏航线正式起锚！","叮当叮当，金币雨下起来咯！","浪花再大也拦不住小猪船长！","金色丝带一绕，财气全锁住。","船钟一响，黄金万两进舱！"],"combo":["哗啦啦！别敲啦，零花钱掉光了！","白帆抖得像小猪耳朵一样！","舵轮转冒烟，船要画圈圈啦。","哐当哐当，存钱罐快震开啦！","三连击，吐出三枚闪亮金币！","风太大啦，快帮我压住帆绳！"],"jump":["咕噜噜冲出水面，航船起飞！","借着海风，白帆带我滑过浪头。","后空翻！金币可千万别掉进海。","扑通跳水，水花溅成元宝形！","猪猪船长从海浪里跃出来啦！","4字风帆当翅膀，滑得真稳！"],"land":["稳稳停泊，一滴海水没漏进舱。","落地叮当响，又存下一笔！","甩干水珠，白帆照样雪白！","抛锚成功，今天停靠在你桌面。","这波降落堪比老水手！","哼唧，震得肚子里金币哗哗响。"],"hide":["先潜到浪底，攒够金币再来。","小猪蹄扒着船边，舍不得离港。","回头瞅一眼，别忘了我的船费。","收起4字白帆，悄悄躲进海湾。","水下冒泡咯，记住我的位置。","港湾这么好，真不想开走呀。"],"reunion":["破浪冲出来，头顶喷出金彩虹！","远航回来啦，整舱金币分你一半！","白帆摇得呼呼响，终于见到你！","打满舵靠岸，船长来报到咯！","哼哼！这趟航行顺风又顺水！","看，$字旗带回满船亮晶晶！","扬起帆欢呼，今天又是丰收日！","靠岸第一件事，先把宝藏给你！"],"wear":["这身舰长服配金带，够气派吧？","新涂装亮得像刚铸的金币！","换上行头，船价直接翻倍！","连猪鼻都擦得闪闪发亮咯。"]},"motion":{"fx":"gems","water":true,"tip":-50,"vibe":"bold","tempo":1.05,"amp":1.1,"limb":"lean","tricks":[["act","gems"],["leap","splash"],["spin","ring"],["slam","confetti"]],"jumps":["breach","glide","backflip","dive"],"hide":"dive","reunion":"splash"}},"Digit5":{"actor":["爱炫技的滑板壁虎","我把身子卷成5，斜板配双轮正好是个%！","#1a7a4c","单脚踩板 吐舌耍酷 翘起板尾 招手邀战","擦擦砂纸 转转轴承 歪身找平 轻点轮子","吸盘贴手 卷尾打拍 蹭蹭下巴 轮子空转","腾空滑板翻 折返冲斜坡 旋板转圈舞 贴地猛拍板","连踩三板 轮子冒烟 尾巴打结 轴承叮响","前空翻板 螺旋大回环 火箭弹射跃 三级跳台阶","吸盘抓板 四脚悬空 卷成5字 甩尾求稳","双轮咔哒 翻身刹停 摆尾炫姿 砂纸摩擦","吸盘扒边 翻滚钻边 回头比耶 翘板偷看","指尖勾边 瞪眼瞄准 探头看坡 翘起滑板尾轮","飞扑上板 转圈炫轮 连跳欢呼 滑板巡游"],"dialogue":{"pat":["小吸盘贴住你手心，抓得牢吧？","尾巴卷成5字，给你打节拍！","凉凉滑滑的，摸下巴超舒服。","听，两只轮子转得嗡嗡响呢。","壁虎掌有魔力，绝对不会摔！","今天状态百分之百满分！"],"trick":["一起去滑板场，看这招腾空翻！","沿着%字斜板冲刺，折返加速！","滑板在脚底转圈，酷毙了吧？","啪地拍响板尾，全场看过来！","空中转体带翻板，稳稳拿下！","风从耳边呼呼吹，太爽啦！","轮子划出圆圈，像不像百分号？","这一板拍出火花，帅呆了！"],"combo":["哒哒哒连踩三下，板都跳起来！","刹车太急，轮子都要冒烟啦！","哇，转太快尾巴差点拧成麻花！","轴承叮当响，得加点润滑油咯。","三连震板，街区最靓的壁虎！","再敲下去要冲破音障啦！"],"jump":["带板前空翻，难度系数满分！","空中螺旋拧身，看清我的%字！","像火箭弹射起飞，冲上U型池！","连跃三级台阶，一气呵成！","滑板贴在脚底，翻得超丝滑！","转晕了也没事，壁虎平衡力强！"],"land":["咔哒！双轮同时着地，零失误！","一个漂移刹停，帅气收招！","尾巴一翘，摆出5字胜利姿势！","呲啦——砂纸咬住鞋底啦！","落地稳得像粘在地面上！","滑板场冠军非我莫属咯！"],"hide":["吸盘粘在桌边，再滑最后两米。","抱着滑板翻滚钻进去，舍不得！","回头比个耶，等我练好新招！","先藏好，轮子留在外头等你摸。","挂在边沿也不想走呀。","滑板场要打烊了，记得叫我！"],"reunion":["咻地飞扑出来，上板迎战！","新换的轴承，转圈给你看！","连跳三下，滑板手归队啦！","踩着斜板巡游，带你逛滑板场！","等你等得轮子都生锈啦！","双轮飞转，开心度百分之百！","蹦这么高，全是为了接住你！","快上车，今天刷遍所有斜坡！"],"wear":["这身涂鸦风，滑板场最拉风！","新皮肤配我的5字卷尾，绝了！","换装完毕，酷炫度100%！","砂纸也贴新花纹，踩着更带劲！"]},"motion":{"fx":"spark","water":false,"tip":60,"vibe":"bouncy","tempo":1.2,"amp":1.15,"limb":"beat","tricks":[["act","spark"],["dash","dust"],["spin","ring"],["slam","confetti"]],"jumps":["flip","spin","rocket","hop3"],"hide":"roll","reunion":"pounce"}},"Digit6":{"actor":["爱囤松果的蓬尾松鼠","我竖起^字尖耳、把大尾巴卷成6，分你一颗松果！","#7d4420","竖起尖耳 嗅嗅松香 抱出松果 晃晃大尾","啃啃果壳 梳理尾毛 尖耳抖动 轻踮小脚","蓬尾扫手 尖耳蹭蹭 塞进松果 鼓起腮帮","抛接小松果 高跃摘松枝 旋尾卷落叶 扑抱大松果","连嗑松子 蓬尾炸毛 松果滚落 腮帮乱抖","树梢前翻 蓬尾滑翔 三级窜跳 凌空后翻","紧抱松果 小爪乱蹬 尾巴兜风 尖耳压低","轻巧蹲稳 抱果刹停 抖落松针 摇尾亮6","爪子扒边 回头递果 卷尾藏身 抱果钻洞","尖耳冒头 鼻尖嗅嗅 捧果偷瞄 露出一截6字尾","捧果飞扑 连跳蹭手 转尾撒叶 献上宝藏"],"dialogue":{"pat":["毛茸茸的6字大尾巴，好摸吧？","^字尖耳朵蹭蹭你，痒不痒呀？","呐，刚烘好的松果塞你手里！","腮帮塞满坚果，说话含糊啦。","冬天把手藏进尾巴里最暖和！","听见风吹松林，耳朵就竖起来。"],"trick":["分你一颗松果，看我抛接杂技！","蹭地窜上枝头，摘最大那颗！","大尾巴一扫，卷起满地金黄叶！","嘿咻！这颗巨无霸松果归我啦！","左抛一颗右接一颗，绝不掉地！","树顶的松果晒过太阳，特别香！","落叶转圈飞，像下起小金雨。","抱紧松果不撒爪，今晚加餐咯！"],"combo":["咔咔咔，三秒嗑完三颗松子！","哇！尾巴炸成大蒲公英啦！","哎呀，口袋漏了，松果满地滚！","嘴里藏的核桃晃得叮当响！","牙口这么好，全靠天天啃松果！","别猛敲啦，尾毛都竖成^形了！"],"jump":["在树梢翻个前滚翻，稳稳当当！","展开蓬松6字尾，像降落伞滑翔！","一枝二枝三枝，窜上最高树杈！","后空翻接住掉落的松果，帅吧？","森林跑酷选手上线啦！","风托着大尾巴，飘得可远咯！"],"land":["小爪轻落，连落叶都没踩碎！","抱紧怀里松果，呲溜刹住车！","抖抖毛，甩掉一身小松针。","摇摇大尾巴，摆出标准6字！","落地像一片落叶，悄无声息。","还好没摔着，松果一颗没少！"],"hide":["小爪扒着树洞边，再多看你一眼。","走之前，这颗甜松果留给你！","大尾巴卷起来当被子，好想留下。","抱好存粮钻回洞，别忘记我哦。","洞里黑漆漆，还是你这儿暖和。","回头偷瞄你，记得来找我嗑松子。"],"reunion":["捧着最香的松果扑过来啦！","跳高高蹭你手心，想死你啦！","转个圈撒满秋叶，庆祝重逢！","树洞里囤的宝贝全搬出来给你！","闻到你的味道，立马窜出洞口！","^字耳朵都要开心得飞起来啦！","尾巴摇成大风车，欢迎回来！","今天管够，松果管饱吃个够！"],"wear":["这身秋叶配色，进林子超隐身！","新毛衣暖乎乎，尾巴更蓬松了！","打扮这么精神，去参加松果节！","口袋缝大了，能多装五颗松果！"]},"motion":{"fx":"leaf","water":false,"tip":-45,"vibe":"bouncy","tempo":1.15,"amp":1.1,"limb":"wave","tricks":[["act","food"],["leap","leaf"],["spin","crumb"],["pounce","paw"]],"jumps":["flip","glide","hop3","backflip"],"hide":"peek","reunion":"parade"}},"Digit7":{"actor":["优雅的彩带体操舞者","我顺着7字平衡木滑下，彩带在空中绕出&！","#a62957","踮脚行礼 挥舞彩带 轻点木梁 微笑致意","单足立稳 彩带画圈 舒展双臂 轻压脚尖","彩带缠腕 旋转鞠躬 轻晃丝带 歪头浅笑","彩带画弧舞 凌空跃木梁 旋身绕丝带 律动晃平衡","连转三圈 彩带打结 平衡木抖 脚尖连点","彩带滑翔 空中前翻 舒展缓降 优雅螺旋","紧握彩带 凌空劈叉 丝带飘扬 稳住重心","脚尖稳落 亮出&字 收带定格 鞠躬谢幕","丝带扒边 旋转藏边 回头谢幕 踮脚偷看","彩带探出 踮脚露面 丝带轻扬 甩出&字尾结","转圈挥彩带 舞步巡游 飞扑谢幕 连跳欢呼"],"dialogue":{"pat":["丝带轻轻缠上你的手腕啦。","谢谢掌声，给你行个谢幕礼。","彩带随风晃动，像在伴奏呢。","你的指尖好暖，真想多跳一曲。","绸缎滑溜溜的，摸起来很舒服吧？","再摸摸头，下个动作更有干劲！"],"trick":["滑下7字平衡木，彩带画出弧线！","纵身跃过木梁，姿态必须满分！","转体三周，丝带绕出漂亮&号！","脚尖踩着节拍，在木梁上摇曳。","看这道彩带彩虹，专门为你舞的！","7字斜坡滑下来，比风还轻盈！","音乐响起，丝带在空中开出花！","左右摇晃也不倒，基本功扎实吧？"],"combo":["一二三，连续三个阿拉贝斯克！","哎呀，转太急彩带打成蝴蝶结了！","木梁嗡嗡颤，观众席太热情啦！","哒哒哒，脚尖踩出一段踢踏舞！","转得裙摆飞扬，差点飞出舞台！","先停一下，帮我解开丝带结嘛！"],"jump":["借着彩带托力，在空中滑翔一段！","空中团身前翻，动作干净利落！","舒展手臂，像花瓣一样轻飘落。","螺旋上升，丝带随身姿盘旋！","长长的丝带就是我的翅膀呀！","从7字顶端一跃而下，准备接住！"],"land":["稳稳落地！脚尖连晃都没晃！","丝带收成&字，完美定格！","唰地收拢彩带，裁判请打十分！","双臂展开谢幕，掌声在哪里？","每一次落地，都像踩在云端。","看，连落地造型都是个&符号！"],"hide":["用彩带勾住边沿，舍不得下场。","转着圈躲到幕后，记得返场唤我。","回头再行一礼，谢幕总有不舍。","踮起脚尖偷看，你还在台下吗？","丝带尾巴还搭在舞台边上呢。","后台灯光暗了，等你的下一首曲。"],"reunion":["转着圈挥出彩带，返场时刻到！","踩着华尔兹舞步，绕你转一圈！","直接飞扑进怀里，不演矜持啦！","连跳几步小碎步，开心到飞起！","为你独舞一曲，&字彩带飘起来！","舞台灯全亮了，主角回到你身边！","终于等到你，这比拿金牌还高兴！","今天每支舞都只跳给你看！"],"wear":["这身演出服，灯光一打绝美！","新裙摆配丝带，转起来像朵花！","换上新舞鞋，平衡感更稳啦！","连彩带也换了新颜色，喜欢吗？"]},"motion":{"fx":"petal","water":false,"tip":48,"vibe":"grace","tempo":1.0,"amp":1.05,"limb":"reach","tricks":[["act","petal"],["leap","rainbow"],["spin","note"],["sway","spark"]],"jumps":["glide","flip","float","spin"],"hide":"cling","reunion":"twirl"}},"Digit8":{"actor":["爱击掌的深海小星","八条腕足摆成星号，随时准备跟你击个掌！","#4b3d8f","星爪挥舞 叠成数字 探出吸盘 气泡冒头","八爪数拍 吸盘轻叩 鼓起圆脑 触手画星","八爪击掌 圆头蹭手 吸盘黏指 卷成麻花","八爪星芒舞 陀螺旋水花 叠球三连弹 深海扑水花","腕足打结 吸盘齐响 晕成圈圈 吐出墨泡","三连弹跳 旋转升空 扎进浪花 慢悠浮空","吸盘扒紧 八爪乱划 缩成8字 甩出星光","软绵回弹 吸盘站稳 抖落水珠 铺开星芒","潜进边角 吸盘扒边 留爪牵手 卷尾偷瞄","腕尖探路 气泡先露 吸盘眨眼 星角露头","水花迎宾 八爪鼓掌 扑上击掌 亮出星光"],"dialogue":{"pat":["啪啪！八只手一起击掌！","脑袋叠成8，给你靠靠。","吸盘吸住指尖不撒手！","摸得太舒服，卷成一团啦。","左边四下，右边再补四下！","圆滚滚的手感还不错吧？"],"trick":["看这招，*号星芒全开！","呼啦啦，泡泡转成银河！","两颗圆球，弹得比浪还高！","扑通！溅你一身海盐味。","八条腿排好队，闪亮登场！","转到最后自己都数不清脚。","咚咚咚，数字8也会跳高！","水花底下藏着小贝壳哦。"],"combo":["哎哟，八条腿全拧一块了！","啵啵啵，吸盘在开音乐会。","脑袋里的8字转成∞啦！","噗噜！吓出好大一串泡泡。","别急别急，先帮解个结！","三下连击，脆得像敲玻璃。"],"jump":["一二三，踩着浪花往上蹦！","腕足当螺旋桨，起飞喽！","头朝下，来个标准跳水！","张开星号伞，慢慢飘下去。","连跳三步，刚好够到星星！","空中转体两周半，击个掌！"],"land":["QQ弹弹，一点都不疼！","八个吸盘同时刹车，稳！","甩一甩，下场迷你太阳雨。","啪叽摊平，变回小海星！","圆肚皮垫着，摔不坏的。","落地第一件事：先站成8！"],"hide":["先游进角落吹会儿泡泡。","吸盘粘在边上，舍不得松。","留一条触手在外面陪你。","躲好啦，悄悄看你忙什么。","水草后面其实很想你呢。","再多停一秒，马上就松爪！"],"reunion":["哗啦！带着整片浪花出来啦！","啪啪啪，八只手欢迎归队！","等好久了，快击个掌吧！","星号模式重启，亮晶晶的！","刚从深海冲回来找你玩！","这阵掌声专程留给你的。","八倍热情，一次全拍给你！","只要你在，8字永远发亮。"],"wear":["新装扮配星芒，海底最靓！","还好有八条袖子可以穿。","这颜色衬得吸盘都发光了。","换身行头，再来击个掌！"]},"motion":{"fx":"star","water":true,"tip":-65,"vibe":"bouncy","tempo":1.1,"amp":1.15,"limb":"wave","tricks":[["act","star"],["spin","bubble"],["bounce","splash"],["dive","foam"]],"jumps":["hop3","spin","dive","float"],"hide":"dive","reunion":"splash"}},"Digit9":{"actor":["追风的云端小气球","括号小翼轻轻一扇，长尾巴就飘成 9 字啦！","#2f5d8a","括号振翅 尾绳画9 迎风凑近 轻点云朵","微风托举 尾绳摆9 弯月打盹 轻晃气囊","鼓起脸颊 翼尖挠痒 尾绳绕指 软绵贴贴","振翅飘高高 云间滑翔伞 弯月彩虹摆 追星高空翻","气囊打嗝 尾绳缠圈 漏气乱窜 晕成月牙","乘风缓降 展翼滑翔 前翻揽云 后翻绕风","拉紧尾绳 逆风晃荡 括号扑棱 飘成风筝","轻触地面 尾绳盘圈 弹回半空 稳稳收翼","回头偷看 尾绳留影 贴边避风 弯月遮脸","括号露角 尾绳轻飘 探头试风 月牙微露","旋风转圈 乘风扑怀 尾绳系礼 飘高欢呼"],"dialogue":{"pat":["轻点捏呀，气囊会害羞的！","左括号翅膀痒痒的，咯咯。","长尾巴悄悄绕上你手指了。","像不像抱住一朵软绵绵的云？","吹口甜气，脸蛋更圆润啦。","摸完翅膀，风都变温柔了。"],"trick":["乘着微风飘高高，出发！","张开括号翼，借云朵歇脚。","尾绳一荡，画出半道彩虹。","翻过云头，摘片花瓣送你！","飞到九霄云外看看风景！","风托着肚子，一点也不累。","左边弯月，右边刚好是9！","在风里翻跟头最解压啦。"],"combo":["噗——不小心打了个氦气嗝！","尾巴飘成9字麻花结啦。","哇，松手就咻地满天飞！","转得月牙儿都找不着北了。","声音变尖了没？听听看！","三连敲差点把风结敲散。"],"jump":["踩着风梯子，慢悠悠落下来。","左括号打开，滑过整片屏幕！","向前翻个身，抱住棉花糖云。","倒着翻过去，尾绳画满圆。","不急着落地，再多飘两秒。","风速刚刚好，适合低空飞行！"],"land":["踮着尾尖着陆，悄无声息。","长尾巴乖乖盘在脚边啦。","太轻啦，落地又弹起来半寸！","收好括号翅膀，停靠完毕。","像羽毛一样轻轻落下喽。","盘成小蚊香，等你牵起来。"],"hide":["飘到边上，还要回头看你。","尾绳露半截，记得拉回来哦。","先躲进风窝里，很快回来。","用弯月挡住半张脸，舍不得走。","风再大也吹不走对你的挂念。","牵好9字尾端，就不会走散。"],"reunion":["顺着风转圈圈飞回来啦！","乘着微风扑进你手心！","尾巴上系着朵新摘的小云。","又见面啦，一起飘高高！","转个圆舞曲庆祝重逢吧！","还是你身边这阵风最暖和。","带了晴天和微风回来给你。","心情像气球一样飞起来啦！"],"wear":["新衣裳太重会飞不起来吗？","括号翅膀配这身真飘逸！","风吹过来，衣角比尾巴还飘。","盛装出航，云端最美弯月！"]},"motion":{"fx":"cloud","water":false,"tip":-40,"vibe":"grace","tempo":0.85,"amp":1.05,"limb":"lift","tricks":[["act","cloud"],["hover","star"],["sway","rainbow"],["leap","petal"]],"jumps":["float","glide","flip","backflip"],"hide":"peek","reunion":"twirl"}},"Grave":{"actor":["追逐浪尖的冲浪手","波浪双翼贴海滑翔，尾尖翘起就是浪来啦！","#0d6e8a","双翼展波 翘尾打拍 贴水滑近 激起小浪","波浪轻扇 尾尖点水 随潮起伏 乘流巡游","展翼贴手 尾尖轻勾 肚皮泛白 顺水蹭蹭","跃浪甩尾 潜浪翻涌 贴海冲刺 浮空滑浪","尾尖连甩 浪花乱溅 双翼打折 喷出气泡","破浪高跃 深潜跳水 展翼滑翔 旋风冲浪","紧贴水流 甩尾舵向 拍打波浪 乘风拖行","滑水刹车 溅起水环 展翼稳停 甩干尾尖","潜进浪底 尾尖留痕 贴边回游 卷浪遮身","翼角破水 浪花先露 翘尾探风 反引号角","乘浪扑来 喷虹跃水 双翼拍浪 翘尾致意"],"dialogue":{"pat":["波浪翅膀滑溜溜的，摸摸看！","反引号尾尖勾住你袖口啦。","翻出白肚皮，超信任你哦！","顺着水流游进你掌心。","手感像刚晒暖的冲浪板吧？","尾尖很听话，不乱刺人的。"],"trick":["浪来啦！看我甩尾画波浪！","扎进白沫里，转眼又冒头！","贴着海面咻——冲过去！","没海浪也能靠气流冲浪！","波浪号翅膀配上翘尾巴，满分！","海底的浪花比上面还凉快。","划出一串水圈，追得上吗？","悬浮三秒，帅到像在飞！"],"combo":["啪啪啪，尾尖打起水花鼓！","哗啦啦！谁把造浪机开大了？","波浪号快被拍成直线啦！","咕噜咕噜，吐出一串浪泡泡。","三连击节奏感真带劲！","小心镜头被海水打湿喽！"],"jump":["浪来啦，一口气冲上浪尖！","尾尖绷直，扎个漂亮水花！","摊平~号翅膀，贴风滑翔！","空中转圈，这招叫大回环！","飞得比海鸥还高一点点！","咚！潜到底再弹上来。"],"land":["哧溜——完美滑行停稳！","落点自动画出一圈涟漪。","双翼压平，稳得像定海神针。","甩甩反引号，水珠全飞走！","冲浪结束，板子停在岸边。","水花比掌声还响亮呢。"],"hide":["先潜到浪花底下躲一会。","留个反引号尾尖给你当路标。","游两步又回头，真舍不得。","拉片小浪花盖在身上。","水下安静得很，想听你喊我。","拽一下尾尖，立刻破浪出来！"],"reunion":["乘着大浪扑过来找你啦！","跃出水面，送你一道小彩虹！","啪啪！双翼拍水庆祝重逢！","尾尖翘成小钩，今天冲哪波？","浪头刚起，第一件事就是找你！","太阳照在水花上，亮闪闪的！","浪花替我鼓掌，听见了吗？","状态满格，随时下海冲浪！"],"wear":["冲浪服防水吗？先试试水！","波浪翅膀配新衣，酷毙了！","尾尖也要别个小饰品才行。","海滩最飒冲浪鳐就是这身！"]},"motion":{"fx":"splash","water":true,"tip":-75,"vibe":"bold","tempo":1.15,"amp":1.2,"limb":"beat","tricks":[["act","splash"],["dive","foam"],["dash","ring"],["hover","bubble"]],"jumps":["breach","dive","glide","spin"],"hide":"dive","reunion":"splash"}},"Minus":{"actor":["大方分享的甜夹心","两片酥饼夹着软糖，好吃的永远掰一半给你！","#8c4a27","酥饼轻凑 软糖探头 抖落饼渣 甜香飘近","夹心微弹 上下轻压 散出奶香 饼边轻晃","压出糖汁 酥皮贴手 掉点碎屑 软糯回弹","夹心弹跳 甜心三连蹦 饼干滚圈 酥脆重拍","糖心拉丝 酥皮掉渣 叠层晃歪 咔嚓响脆","三连脆跳 翻面烘烤 夹心重落 后空翻饼","紧咬软糖 酥边晃动 掉出糖粒 扁身飘移","软糖缓冲 咔哒停稳 抖抖糖霜 叠回双层","翻滚钻进 糖纸遮边 留块饼角 探甜偷看","软糖露缝 饼边探头 甜香先飘 糖心微露","连跳迎上 递出半块 糖心贴贴 掉渣欢呼"],"dialogue":{"pat":["轻点按，中间的软糖要冒出来啦！","上层短横酥酥的，摸着暖吗？","蹭掉两粒饼干渣，不许嫌弃。","按扁了还会自己弹回来哦。","草莓味的夹心，闻着甜不甜？","刚出炉的饼皮，手感最脆啦。"],"trick":["软糖当弹簧，看我夹心弹跳！","咚咚咚，甜度超标警告！","骨碌碌滚一圈，沾满糖霜！","啪！振出满天彩色糖屑！","下划线底座厚实，弹得超高！","每跳一下，心情就加一分甜。","圆边方边滚起来一样带感！","这声脆响，像刚掰开饼干！"],"combo":["哎呀，软糖被拍出长长的丝啦！","咔嚓咔嚓，桌面都是饼干屑！","上层短横差点滑到下划线外！","三下脆响，够酥够脆吧？","拉丝能绕键盘三圈呢！","快接住，掉下来的碎屑也甜！"],"jump":["一二三，夹心越跳越有劲！","翻个面，两边烤得一样金黄。","咚！软糖垫底完全摔不碎。","后空翻，糖心稳稳粘在中间！","连跳三下，饼干也会轻功！","空中转体，撒上一把白砂糖！"],"land":["啪嗒，全靠软糖层接住这下！","下划线底座落地，严丝合缝。","抖一抖，掉下几颗星星糖。","上下对齐，重新变回完美夹心！","软乎乎地着陆，一块渣没碎。","停好啦，现在掰一半给你吃？"],"hide":["骨碌滚进角落，怕被嘴馋鬼吃掉。","拉张小糖纸盖住，好想偷看你。","留一角在外面，饿了就叫我。","躲在边边里，舍不得那口甜。","先去饼干罐边上歇半分钟。","甜味一直飘在你周围哦。"],"reunion":["咚咚咚，一路蹦着来找你啦！","等好久了，这半块最大最甜的给你！","挤一挤，把最软的夹心分你一半。","开心到饼干渣都在跳舞！","刚热乎乎出炉就赶紧跑来！","说好的一人一半，绝不赖账！","还是贴在你手边最香甜。","今天的下午茶有我陪着呢！"],"wear":["新包装纸闪亮亮的，好看吗？","裹上这层，像高级礼盒饼干！","换身装扮，甜度瞬间翻倍。","礼盒拆开第一口还是留给你！"]},"motion":{"fx":"crumb","water":false,"tip":-25,"vibe":"chill","tempo":0.95,"amp":0.95,"limb":"lean","tricks":[["act","crumb"],["bounce","heart"],["roll","food"],["slam","confetti"]],"jumps":["hop3","flip","slam","backflip"],"hide":"roll","reunion":"bounce"}},"Equal":{"actor":["热心的应急小卫士","等号绑带背在身，加号小灯一亮就来帮你！","#b52b38","亮灯巡逻 绑带整队 小跑凑近 递创可贴","加号闪烁 绑带轻晃 待命值班 核对药箱","亮起暖光 绑带贴贴 轻拍安慰 摇出糖丸","振翅亮灯 旋光救援 极速出诊 暖心扑救","警灯频闪 绑带松开 纱布乱飞 掉出糖果","火箭出勤 空翻空降 三级巡逻 降落伞落","紧拉绑带 提箱晃荡 亮灯鸣笛 随叫随到","稳稳着陆 开箱检查 绑带压紧 亮灯报安","扒边留灯 随时待命 探出绑带 放心不下","加号微亮 绑带露角 探头查岗 红光闪烁","扑来体检 亮灯报喜 递出糖丸 绑带拥抱"],"dialogue":{"pat":["加号小灯亮起来，暖呼呼的！","两道等号绑带稳稳抱住你。","累了吗？小伤口交给我处理！","摸一摸，奖励一颗薄荷糖丸。","这盏小红灯专门为你照亮。","绑带系好，今天也要元气满满！"],"trick":["振翅亮灯！紧急救援马上到位！","加号小灯转起来，扫走疲惫！","咻——急救包全速赶到现场！","接住这发能量满格的爱心！","等号绑带一展，灯亮心情好！","转一圈把所有小烦恼全清零。","不管多远，随叫随到不迟到！","撒一把快乐糖果，立刻见效！"],"combo":["嘀呜嘀呜！谁按响了急救警报？","哎呀，等号绑带差点散架啦！","白纱布飘得像下雪一样！","哐当，应急水果糖撒一地啦！","加号闪得太快，眼睛花了吧？","别急，马上重新系成=号！"],"jump":["喷射出勤！十万火急赶过去！","空中翻个跟头，精准空降！","跳三下巡逻全键盘，安全！","打开医疗小伞，稳稳降落！","急救热线一响，火箭级速度！","翻身落地，药箱里一瓶没洒。"],"land":["安全抵达！请问哪里需要贴贴？","清点一遍：创可贴和糖都在！","等号扣紧，准备随时出发。","加号亮绿灯，一切正常！","落得比棉花球还轻巧呢。","小药箱齐整，随时为你护航！"],"hide":["扒在边上，加号灯还为你亮着。","躲起来也在值班，喊一声就来！","留条绑带给你拽，可别走远。","总怕你磕着碰着，再看一眼。","夜里怕黑的话，小灯一直开着。","休息会儿，有需要立刻出诊！"],"reunion":["扑过来先做个开心小体检！","加号灯亮到最高档，见到你真好！","特意留了最甜的维C糖给你。","两条等号绑带一起抱紧！","听听心跳，嗯，见到你就加速了！","电量满格，红灯眨呀眨地欢迎你！","辛苦啦，吃颗糖丸补充能量！","以后所有小伤口都包在我身上！"],"wear":["新制服像不像王牌急救员？","这身配加号红灯，超醒目！","绑带系在新衣上也很合身呢。","换好装束，随时准备出诊！"]},"motion":{"fx":"heart","water":false,"tip":-30,"vibe":"bouncy","tempo":1.0,"amp":1.0,"limb":"beat","tricks":[["act","heart"],["spin","spark"],["dash","star"],["pounce","confetti"]],"jumps":["rocket","flip","hop3","float"],"hide":"cling","reunion":"pounce"}},"BracketL":{"actor":["爱藏书签的龙","我用方括号当书脊，花括号作翅膀，带你从这页读起。","#264b73","书脊立正 歪头找页 轻扇纸翼 亮出书签","慢理折角 轻抚花括 抖落书灰 默念目录","合页蹭手 抖耳夹签 顺毛摊平 卷角撒娇","振翼翻页 悬空展卷 书页旋舞 卷边打滚","连翻三章 书页啪响 震落墨点 夹紧书签","展页滑翔 书脊前翻 连跳跨章 纸翼缓降","紧抓书脊 纸页乱扑 卷尾勾住 悬空翻篇","合书稳落 弹平折角 抖净纸屑 压好页码","夹进书缝 回头偷瞄 留出页角 卷起书脊","探出括号 抖动书签 露半页纸 翘起龙尾","振翼旋迎 摊开新章 飞扑递签 竖脊欢呼"],"dialogue":{"pat":["合上书页蹭蹭你，墨香还在呢。","抖抖耳朵，差点把红书签甩丢。","被你摸顺了，褶皱全都摊平啦！","花括号卷个小角，偷偷向你撒娇。","方括号书脊靠过来，暖不暖？","别戳书签绳，它会害羞打结的！"],"trick":["哗啦一声，直接从这页读起吧！","半空摊开两片花括号，字飞出来啦。","转得太快，标点符号都飘起来咯！","咕噜卷成一轴，在旧纸灰里打滚。","翅膀扇出风，帮你翻到最甜那段。","悬在空中看风景，像不像活插画？","旋出金粉星光，照亮这一行注释。","滚成小书卷，别压皱我的封底呀。"],"combo":["一口气翻三章，龙翼都要冒烟啦！","啪啪啪！这可比翻精装书带劲。","哎呀，把刚写的墨水点都震飞了。","快夹紧书签，别让我忘了读到哪！","三连击太快，目录页都看花眼了。","啪地合拢又弹开，像在鼓掌呢！"],"jump":["撑开括号双翼，乘着纸风滑翔！","书脊往前一翻，换个视角读世界。","一跳一章，三步跨过整卷序言！","借着气流缓缓降落，绝不折角。","风从【字里行间】托住我的翅膀啦。","前空翻落地前，先把页码对整齐！"],"land":["啪嗒合书稳稳着陆，一页没散。","弹平翘起的书角，强迫症满足了。","抖掉翅膀上的纸屑，干干净净！","用小爪压好页码，下次接着读。","稳当落回桌面，今天记了哪几行？","抚平花括号卷边，又能装新故事啦。"],"hide":["悄悄夹进书缝里，别把我忘太久。","我回头偷瞄一眼，你真的不读了？","故意留出半个页角，好让你找我。","方括号书脊缩起来，有点舍不得。","躲进目录背面，随时等你翻牌子。","隔着纸缝望你，有事记得叫醒我。"],"reunion":["哗啦转着圈飞出来，终于等到你！","新的一章空白着，写满今天吧！","扑进你手里，把幸运书签塞给你。","方括号书脊挺得笔直，太开心啦！","书页全展开啦，每行都在想你呢。","翻开崭新扉页，今天写什么冒险？","带着墨香扑过来，接住这只书龙！","啪啪鼓翼欢呼，故事继续连载咯！"],"wear":["这身装扮配上书脊，像典藏精装版！","花括号配新衣，翻页都更飘逸了。","快看，我是不是书架最靓的龙？","把新造型画进扉页，永久收藏！"]},"motion":{"fx":"letter","water":false,"tip":-40,"vibe":"grace","tempo":0.95,"amp":1.05,"limb":"beat","tricks":[["act","letter"],["hover","letters"],["spin","spark"],["roll","dust"]],"jumps":["glide","flip","hop3","float"],"hide":"peek","reunion":"twirl"}},"BracketR":{"actor":["慢火温茶的壶灵","右方括号是我的壶把，右花括号鼓着暖肚皮，茶刚刚好。","#8f3b4a","端正壶身 轻掀壶盖 飘出花香 晃动壶把","慢煨茶汤 轻嗅花瓣 擦亮壶肚 捂热壶嘴","摸暖壶肚 轻敲壶盖 蹭蹭壶把 冒出热气","倾身倒茶 摇壶醒茶 茶盖转圈 暖肚轻弹","连倒三杯 壶盖叮当 震出花瓣 沸水噗噗","茶香浮空 三步端杯 拎把后翻 壶身旋落","拎紧壶把 捂住壶嘴 轻晃茶汤 悬空保温","稳落茶托 扶正壶盖 拭干茶渍 飘散余香","扒边捂热 躲进茶盘 留出壶把 缩进杯垫","探出壶嘴 冒缕白烟 露半个把 翘起茶盖","列队敬茶 捧出花瓣 倾身斟满 摇把欢呼"],"dialogue":{"pat":["右花括号肚子暖呼呼，刚泡好哦。","当当轻敲壶盖，是在催茶凉吗？","右方括号壶把给你握，小心烫手。","呼——冒出一朵白烟，茶香飘出来啦。","手心贴着壶肚，正好暖一暖指尖。","别掀太快，玫瑰花瓣还在里面泡着呢。"],"trick":["倾身一倒，这杯花茶温度刚刚好。","左右轻摇壶身，把沉底的花瓣唤醒。","壶盖顶在头上转圈，像不像小礼帽？","圆鼓鼓的壶肚弹一下，茶汤更醇！","顺着壶嘴流出来，一滴都不洒哦。","晃出琥珀色茶汤，空气都变甜了。","盖子转得飞起，茶叶在里头跳华尔兹。","咕咚弹两下，把隔夜的疲惫震散。"],"combo":["一杯提神、两杯解乏、三杯刚刚好！","叮叮当当，壶盖都快被敲成乐器了。","震出好多干花瓣，桌面下起花雨啦。","噗噗冒泡，这是沸水在打节拍呢！","连斟三盏花茶，今天也要慢下来。","别敲太急，壶盖差点飞去邻桌啦！"],"jump":["乘着热气飘起来，满屋都是花香。","一二三跳，稳稳把茶送到你面前！","抓紧右方括号壶把，来个优雅后翻。","壶身滴溜一转，茶水居然没洒出。","白雾托着我升空，像云端下午茶。","小碎步端茶过去，别让它凉掉啦。"],"land":["咚地落回竹茶托，稳如老茶馆。","歪掉的壶盖扶正，体面又周全。","擦干壶嘴那滴茶渍，强迫症舒坦了。","余香慢慢散开，陪你再坐一会儿。","落定啦，来尝尝这泡花茶回甘没？","扣紧小盖子，留住最后一丝暖意。"],"hide":["扒着桌边给你捂手，舍不得凉掉。","退回茶盘角落，渴了随时喊我添水。","故意把壶把露外头，方便你拎我。","缩进软杯垫后边，悄悄帮你保温。","靠在边沿等风凉，心里还惦记你。","茶汤还没凉透呢，真的不再喝一口？"],"reunion":["端正列队敬茶，欢迎回到茶席！","捧出新采的茉莉瓣，专程留给你的。","立马倾身斟满一杯，喝完再忙吧！","晃着右方括号壶把，开心得直冒热气。","茶香开道，老茶客终于归位啦！","花瓣在壶里打转，都在替我高兴呢。","这杯茶温得恰到好处，请慢用！","壶盖叮当响着欢迎，今天聊点啥？"],"wear":["换上新茶衣，感觉身价翻倍啦！","这配色配红茶或花茶都绝配。","照照茶汤倒影，今天真体面。","新衣服不吸茶渍，可算放心喝了。"]},"motion":{"fx":"petal","water":false,"tip":45,"vibe":"chill","tempo":0.85,"amp":0.9,"limb":"lean","tricks":[["act","petal"],["sway","drop"],["spin","crumb"],["bounce","heart"]],"jumps":["float","hop3","backflip","spin"],"hide":"cling","reunion":"parade"}},"Backslash":{"actor":["拄杖散步的隐士","反斜杠是我的斜身子，竖线是笔直手杖，慢慢走，别着急。","#2e5e3e","拄杖立定 仰望竹梢 整理斜身 轻点桌面","慢捋触角 擦亮手杖 随风轻晃 闭目养神","弯腰行礼 贴杖蹭手 轻晃竹节 吐片绿叶","点杖迈步 竹影摇曳 撑杖斜滑 拟态藏叶","连敲三杖 震落竹露 竹节抖颤 叶片飞舞","乘风慢落 竹叶滑翔 拄杖三跃 旋杖飞身","横抱手杖 细脚乱划 随风打摆 勾住袖口","拄杖站稳 掸净露水 扶正斜身 深吸一口","靠边站桩 回头张望 隐入叶影 竖杖守门","探出杖尖 露半节身 偷看风向 翘起竹尾","拄杖巡游 献上新叶 迈步相迎 敲杖欢呼"],"dialogue":{"pat":["拄着竖线行个礼，多谢关照啦。","把冰凉的手杖靠过来，蹭蹭温度。","节节分明，摸起来像真竹子吧？","送你一片刚采的嫩竹叶，解解乏。","慢慢摸，我这老骨头经不起急。","手杖敲两下，算作回敬你的问候。"],"trick":["笃、笃，点杖迈步，慢慢走别着急。","跟着微风摇曳，我就是一截会走的竹。","反斜杠身子一斜，撑杖滑出半米远！","刷地缩进叶影里，你还能认出我吗？","一步一笃，走得稳比走得快更要紧。","风过竹林沙沙响，心也跟着静下来。","斜坡对我最友好，撑杖顺势就滑过去。","静止三秒变枯枝，连麻雀都被我骗过。"],"combo":["笃笃笃！连敲三杖，提醒你喝口水。","震落几滴晨露，砸在键盘上凉丝丝。","哎哟，细竹节被你震得直发麻！","青叶绕着我打转，像下了场小绿雨。","三声脆响，把瞌睡虫全敲醒了吧？","露水溅出来啦，顺便洗洗屏幕灰！"],"jump":["身子轻得像片叶，乘风慢慢飘下来。","扯片宽竹叶当滑翔伞，风景真好。","拄杖连跳三下，老当益壮着呢！","竖线手杖当螺旋桨，转着圈飞过去。","急什么呢，飘在半空多看两眼云。","顺着斜风滑翔，落地连声音都没有。"],"land":["竖线一撑稳稳站住，毫发无伤。","抖净裤脚的露水，继续往前逛。","反斜杠身子摆正，保持优雅斜度。","深吸一口林间空气，浑身都通透了。","落地笃地一声，步子还是那么稳。","拍拍身上的叶屑，这趟散步很惬意。"],"hide":["靠边站会儿桩，不走远，真不走远。","回头望你一眼，记得按时歇歇眼睛。","我先躲进竹影乘凉，有事敲下竖线。","把竖线手杖立在边上，替你守着路口。","慢慢退到幕后去，心里还牵挂你呢。","别看我躲起来了，耳朵还听着你呢。"],"reunion":["拄杖绕场一周，老友终于又见面啦！","路上捡了片四叶竹，特意带给你的。","难得走这么快，急着迈步来迎你呢！","手杖敲得啪啪响，今天风真温柔。","散步逛完一圈，还是你这儿最舒服。","捧出新抽的竹芽，祝你今天顺顺当当。","斜着身子小跑过来，差点拐到脚！","笃笃敲出欢迎曲，咱们慢慢聊！"],"wear":["竹节配上这身衣裳，倒像个老书生。","连手杖都显得精神了，走起路更有劲。","风一吹衣角飘起来，挺潇洒嘛！","这色儿跟竹林绝配，隐身更专业了。"]},"motion":{"fx":"leaf","water":false,"tip":-25,"vibe":"chill","tempo":0.75,"amp":0.85,"limb":"reach","tricks":[["act","leaf"],["sway","dust"],["dash","spark"],["shrink","leaf"]],"jumps":["float","glide","hop3","spin"],"hide":"peek","reunion":"parade"}},"Semi":{"actor":["越滚越圆的雪球","冒号叠成我上下两团雪，分号尾巴在雪地划弧，再滚一圈！","#2b5b84","叠稳雪团 甩出分号 抖落冰晶 团圆打滚","轻晃上团 划条雪弧 搓圆雪边 呼出冷气","揉圆脸蛋 轻托下团 蹭掉雪渣 堆高一点","滚雪叠罗汉 划弧雪地滚 双球弹跳 甩尾扫雪圈","连滚三圈 溅起碎雪 上下分开 啪唧合体","雪球三连弹 上下团空翻 雪花螺旋升 重砸大雪坑","抱着雪肚 尾巴划空 冰凉打滑 团成一颗","砸出雪印 滚停刹车 抖蓬新雪 叠回冒号","滚进墙角 埋头留尾 堆成小雪丘 扒边张望","探出上团 露分号尾 抖掉顶雪 歪头偷看","连跳滚来 扑进怀里 撒一把雪 叠高欢呼"],"dialogue":{"pat":["再揉两下，我的脸蛋就更圆啦！","手心别太热，下面那团快化掉咯。","蹭掉浮雪，露出亮晶晶的冰壳！","嘿咻！被你摸得又长高一厘米。","上下两团都是冰冰凉，摸着解暑吧？","托稳底座呀，我可不想变成一滩水。"],"trick":["咔嚓叠好冒号罗汉，再滚一圈！","分号小尾巴一甩，雪地画出大圆弧！","上下两个雪团一起弹，像冰糖葫芦！","甩着尾巴转圈扫雪，扫出片小广场。","滚完左滚右，身上粘满新下的初雪。","顺着弧线滑过去，留下漂亮逗号印！","一二三弹！上面那颗差点飞出去。","转得雪花乱飞，免费给你下场小雪！"],"combo":["一圈、两圈、三圈，滚成超级大雪球！","哗啦溅起满屏碎雪，凉快透啦！","哎呀！敲太重，冒号上下分家了！","啪唧一声重新叠好，无缝衔接！","越滚越胖，快卡住你的桌面啦！","碎雪渣飞得到处都是，像过冬天了。"],"jump":["咚咚咚连弹三下，雪团最有弹性！","上下雪球交换位置，空中大翻身！","分号尾巴带着转圈升空，变成小雪旋！","蓄力重砸下来，准备接住大雪坑吧！","弹得这么高，连云朵都以为我是同类。","空翻的时候，分号差点变成问号！"],"land":["噗通砸出个圆雪印，正好当印章。","用分号尾巴刹住车，划出完美弧线！","抖一抖变蓬松，又像刚落的新雪啦。","稳稳叠回标准冒号，一点没歪！","软绵绵着陆，桌面变冰凉了没？","停稳啦，顺便在雪地写个分号签名。"],"hide":["咕噜滚进阴凉墙角，怕晒化了嘛。","头埋进雪里，分号小尾巴还钩着你。","假装是堆普通小雪，其实在等你捏！","扒着桌边舍不得走，再滚最后一圈？","躲进边角凉快会儿，别忘了来找我。","尾巴露在外头，一拽我就滚出来！"],"reunion":["咚咚滚着来见你，雪都顾不上抖！","冰冰凉的小雪团扑过来啦，接稳！","哗啦撒一把初雪花，祝你今天好心情！","上下两团蹦得老高，终于重逢啦！","一听说你回来，我立马滚出雪窝！","带着满身冬日清冽，扑到你手心！","雪花漫天飘，全是为欢迎你下的！","再滚一圈庆祝下，圆滚滚超开心！"],"wear":["给雪人戴新装，比胡萝卜鼻子还神气！","这身衬得我的雪更白更亮啦。","只要不掉色，我就能一直穿到融化。","换好新装，来合张冬日纪念照吧！"]},"motion":{"fx":"snow","water":false,"tip":35,"vibe":"bouncy","tempo":1.15,"amp":1.15,"limb":"lift","tricks":[["act","snow"],["roll","dust"],["bounce","star"],["spin","crumb"]],"jumps":["hop3","flip","spin","slam"],"hide":"roll","reunion":"bounce"}},"Quote":{"actor":["爱记悄悄话的精灵","一对引号是我的大耳朵，单引号尾巴轻飘，想说就说吧。","#5d3f7a","竖起双耳 轻摇单引 侧耳倾听 凑近记录","耳尖微颤 甩动小尾 收集金句 哼起小调","揉揉耳尖 勾住尾巴 贴耳偷笑 晃动引号","竖耳传声 扑耳听心 引号旋舞 缩成单引","连记三句 耳朵啪啪 震出音符 尾巴打拍","甩尾后翻 音符浮空 三连跳句 双耳前翻","拎住双耳 尾巴乱甩 悬空传话 晃成感叹","轻巧落句 抖抖双耳 摆正引号 记下尾音","闪现藏边 留半只耳 躲进句末 偷听动静","探出单引 竖半只耳 悄悄张望 翘起尾尖","飞扑抱耳 念出暖句 撒落音符 转尾欢呼"],"dialogue":{"pat":["一对引号耳朵敏感着呢，轻点揉呀！","勾住我的单引号尾巴，有话直说吧。","嘻嘻，你的悄悄话我全都听见咯。","左右晃晃双耳，像不像在打拍子？","耳朵被摸得暖洋洋，灵感都冒出来了。","别拽小尾巴，会把它拉成逗号的！"],"trick":["双耳竖得笔直，想说就说吧！","扑过来贴近胸口，听见心跳声了吗？","转着圈撒出文字，句句都发光！","咻地缩成单引号，变身迷你小尾巴！","你的每句心事，我都用引号框起来。","靠这么近，连没说出口的话都听懂啦。","引号旋成小漩涡，把好词全吸进来！","藏起半边耳朵，省着点听八卦。"],"combo":["一二三，金句三连，速记本写满啦！","双耳啪啪合掌，这句夸得太漂亮！","震出一串小音符，说话都带旋律呢。","单引号尾巴敲节拍，语速跟上啦！","连敲三下，是在强调重点吗？","耳膜嗡嗡响，全是你的好点子！"],"jump":["单引号尾巴一甩，凌空来个后翻！","乘着刚记下的音符，飘到半空听歌。","跳过逗号、句号，直接蹦到段落尾！","一对大耳朵往前翻滚，轻巧着地！","后空翻的弧线，刚好画成反引号。","在声波上漂浮，比羽毛还轻呢！"],"land":["像句号一样稳稳落定，完美收尾！","抖抖引号耳朵，准备听下一段啦。","左看右看，前后引号终于对齐啦。","把刚才那声笑的尾音，偷偷存进档。","落地没发出一丁点声，怕打断你思考。","竖起耳朵待命，随时记录你的灵感！"],"hide":["咻地闪到边缘，想说话随时喊我。","留半只引号耳朵在外面，生怕错过你。","我先躲进句末省略号里，等你续写。","悄悄竖耳听动静，不吵你专心做事。","闪现藏起来了，心里还在念叨你呢。","单引号尾巴还钩着边，舍不得走远。"],"reunion":["呼地飞扑出来，双耳都笑弯啦！","给你念一句我攒了好久的暖心话！","叮咚撒出满天音符，庆祝再次相遇！","单引号尾巴甩成螺旋桨，开心飞起！","憋了一肚子的话，终于有听众啦！","把今天最甜那句话，用引号送给你。","旋律响起来，连标点都在跳舞呢！","摇摇尾巴凑过来，快讲讲新鲜事！"],"wear":["这身打扮配上双耳，像个小主播！","新衣裳衬得我的引号格外有文采。","尾巴和衣角一起飘，今天气场两米八！","换好新装，来录一段开场白吧！"]},"motion":{"fx":"note","water":false,"tip":-50,"vibe":"quirky","tempo":1.1,"amp":1.1,"limb":"wave","tricks":[["act","note"],["pounce","heart"],["spin","letter"],["shrink","spark"]],"jumps":["backflip","float","hop3","flip"],"hide":"blink","reunion":"pounce"}},"Slash":{"actor":["十万个为什么恐龙","我把脖子弯成问号，尾巴翘成斜杠，专打听新鲜事！","#2a7a4b","伸颈张望 竖尾侦察 歪头打量 嗅嗅问号","晃动长颈 轻点斜杠 翘尾打拍 眨眼发问","缩颈眯眼 蹭蹭下巴 摇尾提问 仰头讨摸","伸颈歪头 跃起咬叶 甩尾转圈 扑向问号","连敲三下 脖子打结 尾巴扫地 震掉问号","三连小跳 前翻勾颈 斜杠滑翔 甩尾重落","抓紧斜杠 悬空蹬腿 脖子打弯 尾巴乱甩","斜杠撑地 甩尾稳住 踩碎落叶 仰颈欢呼","勾颈扒边 探头回望 缩尾躲藏 藏进草丛","问号露尖 眨眼偷瞄 伸脖打探 斜尾翘边","飞扑蹭手 甩尾转圈 叼来问号 仰颈大笑"],"dialogue":{"pat":["咦，摸头会长高吗？","下巴痒痒的，再来下！","尾巴摇起来像不像斜杠？","为什么手心这么暖呀？","脖子一缩就变成小问号！","蹭到你指尖啦，嘿嘿。"],"trick":["为什么天是蓝的呀？","跳起来能咬到嫩树叶！","斜杠尾巴扫出大旋风！","哇，抓到一个大问号！","脖子弯着看世界真奇妙！","这片叶子归小恐龙啦！","转晕了，哪边是斜杠头？","这个谜题我扑住啦！"],"combo":["敲三下就会出答案吗？","哎呀，长脖子打成蝴蝶结！","斜杠扫帚，刷刷扫灰尘！","头顶的问号震掉啦！","咚咚咚，谁在敲恐龙蛋？","快帮我把脖子捋直呀！"],"jump":["一二三，恐龙跳得比树高！","脖子勾住云朵翻跟头！","借着斜杠的斜坡飞起来！","大尾巴拍地，轰隆隆！","每跳一下就多一个问题！","转个圈看地板怎么变天了？"],"land":["多亏斜杠尾巴撑住我！","尾巴一摆，稳稳站住！","咔嚓，踩到脆脆的叶子啦！","哇，安全降落了耶！","斜杠当拐杖，一点不晃！","差点把问号摔扁啦。"],"hide":["脖子勾住边边不想走。","为什么要把恐龙藏起来？","尾巴收好，可我还看着你。","草丛里没人陪我问问题。","再让我看一眼桌面嘛！","我回头看你三遍啦。"],"reunion":["太好了，终于拉我出来！","尾巴转成螺旋桨庆祝！","攒了满肚子问题等你呢！","嘎呜！又可以一起玩啦！","快接住这只好奇小恐龙！","开心到斜杠都在转圈！","快听，我刚想到新问题！","脖子伸直直，超级开心！"],"wear":["这身配我的问号脖子吗？","戴上新装，像不像探险家？","斜杠尾巴也要配同款！","为什么我穿啥都这么帅？"]},"motion":{"fx":"paw","water":false,"tip":-35,"vibe":"quirky","tempo":1.1,"amp":1.1,"limb":"lean","tricks":[["act","paw"],["leap","leaf"],["spin","dust"],["pounce","spark"]],"jumps":["hop3","flip","glide","slam"],"hide":"peek","reunion":"pounce"}},"Tab":{"actor":["准点送达的急性子","别看我背着条纹螺壳，按下Tab我就能瞬间跳到下一站！","#8c4a1c","触角探路 核对地址 探头看线 翘壳待命","擦亮螺壳 晃动触角 整理包裹 校准箭头","轻点螺壳 触角画圈 探头微笑 缩壳害羞","缩壳蓄力碰线 箭头冲刺派件 螺壳滚轮前进 触角敲门签收","连按跳格 螺壳震颤 触角打结 包裹散落","箭头喷射跳格 三格连跳派送 螺壳旋风跃起 慢悠飘落签收","抓紧条纹壳 触角乱晃 护住快递信 悬空缩壳","螺壳稳落 触角碰线 盖章签收 抖掉灰尘","滚壳藏边 缩进螺壳 触角舍不得 贴线躲好","触角探边 螺壳露纹 箭头指路 眨眼看件","列队送件 跳出螺壳 摇晃触角 欢呼到站"],"dialogue":{"pat":["壳上有快递条纹，别刮花！","触角接收到你的信号啦。","今天也要准时送达哦。","摸得太温柔，我都害羞了！","咚咚，这是蜗牛的快递箱！","触角转一圈，导航就绪！"],"trick":["缩进壳里蓄力，下一站到了！","嗖！Tab箭头比风还快！","圆壳滚起来，省力又准时！","叮咚，请签收这份快乐！","碰线成功，一格不差！","急件派送中，请让一让！","条纹轮子转得飞快呢。","收件人是你，请笑纳！"],"combo":["连跳三格，直接到终点！","壳里装的信都要晃晕啦！","哎呀，两根触角绕一起了！","慢点敲，小包裹飞出来啦！","Tab、Tab、Tab，超速啦！","蜗牛车厢在咕噜噜震动！"],"jump":["箭头点火，跨栏去下一格！","一站、两站、三站全送完！","螺壳转成陀螺飞上天！","蜗牛降落伞，慢慢飘下去。","跨越空白，绝不耽误派件！","三连跳，效率翻倍啦！"],"land":["螺壳落地，包裹完好无损！","叮！触角刚好碰到竖线！","啪，盖个蜗牛准点章！","抖一抖路上的小灰尘。","这一站地面真平坦呀。","刚好对齐，强迫症满足了！"],"hide":["滚去边边角角待命啦。","壳里黑漆漆的，好想你。","触角还留在外面牵着你。","贴着竖线，随时准备出发。","别把我忘在草稿箱里呀。","缩成一团，只等你叫我。"],"reunion":["新包裹送达，快出来啦！","呼！终于又见光啦！","触角开心得像小雷达！","下一站，直达你手心！","带了一整箱好心情给你！","螺壳都快装不下这份开心！","信号满格，随时听你差遣！","准时出工，干劲满满！"],"wear":["新壳套上，像不像特快专递？","这配色配我的条纹壳真帅！","快递员也要讲究仪式感！","穿这么酷，派件都带风。"]},"motion":{"fx":"letter","water":false,"tip":45,"vibe":"bouncy","tempo":0.95,"amp":1.0,"limb":"reach","tricks":[["act","letter"],["dash","dust"],["roll","crumb"],["bounce","ring"]],"jumps":["rocket","hop3","spin","float"],"hide":"roll","reunion":"parade"}},"CapsLock":{"actor":["暖烘烘的小夜灯","我是大写箭头撑起的长明灯，只要按下小横线开关就给你照亮！","#b36800","点亮微光 调整灯罩 轻晃开关 投下暖影","暖光呼吸 轻拂灯罩 擦亮灯座 守候夜色","灯罩变暖 轻闪回应 开关轻响 洒下柔光","按压开关亮灯 灯罩散出暖光 微光闪烁呼吸 大写全亮爆闪","开关连按 灯光频闪 灯罩发烫 电流滋滋","提灯缓降 灯罩滑翔 后翻洒星光 灯芯升空","提稳灯罩 开关悬空 拖出光尾 轻晃灯芯","灯座稳落 开关落锁 照亮角落 柔光铺开","调暗灯光 闪进暗角 留一丝光 贴边守夜","灯罩露角 开关闪亮 透出微光 探头照路","全灯齐亮 旋舞撒光 开关欢跳 照亮整屏"],"dialogue":{"pat":["摸摸灯罩，光线更温柔了。","一闪一闪，在跟你说晚安呢。","咔哒，小横线在轻轻答应你。","把暖洋洋的光都分给你！","手心贴上来，像抱小暖炉吧？","这盏长明灯永远为你留着！"],"trick":["咔哒！小开关一按，灯亮啦！","大写箭头撑起整片温柔光圈。","像萤火虫一样一呼一吸。","全大写模式！亮成小太阳！","怕黑的话，按一下我就在！","灯罩下藏着最安心的夜晚。","微光模式，眼睛不会累哦。","灯光开到最大，驱散阴影！"],"combo":["咔哒咔哒，开关快按冒烟啦！","哎呀，变成迪斯科霓虹灯了！","呼呼，灯罩都快能煎蛋啦！","滋滋——电压有点太高啦！","大小写切来切去，头好晕！","一明一暗，像在打摩斯密码！"],"jump":["灯罩像伞，载着光慢慢降落。","借着热气球般的暖风滑翔！","后空翻时洒了一串小星点！","向上的大写箭头，直冲云霄！","轻轻飘下来，不会摔碎灯泡。","飞过去给你照亮前方的路！"],"land":["底座稳稳当当，一盏灯站好！","咔哒落锁，长明灯值班开始！","暗暗的角落一下子亮起来了！","暖光像毯子一样铺满桌面。","安全落地，灯芯一点没晃！","Caps锁定，快乐也锁定啦！"],"hide":["把灯调暗一点，悄悄躲边边。","嗖地闪进阴影里，但还想着你。","开关留着微光，怕你找不到。","贴在屏幕边上默默守夜。","关灯休息啦，记得叫醒我哦。","暗处好冷清，有点想亮给你看。"],"reunion":["灯亮啦！黑暗统统退散！","转着圈把金色光点洒满屏幕！","小横线开关开心得跳起来！","又可以陪你熬夜加班啦！","一秒点亮，亮得比星星还闪！","转出大大的光环欢迎你！","按都不用按，自己就亮啦！","有长明灯在，哪儿都亮堂堂！"],"wear":["换上新灯罩，光色更梦幻啦！","这身配我的发光开关太搭了！","今晚的夜灯走时尚路线！","连灯光都变得更耀眼了呢。"]},"motion":{"fx":"spark","water":false,"tip":-25,"vibe":"grace","tempo":0.9,"amp":0.9,"limb":"lift","tricks":[["act","spark"],["hover","star"],["shrink","ring"],["slam","bolt"]],"jumps":["float","glide","backflip","rocket"],"hide":"blink","reunion":"twirl"}},"Shift":{"actor":["随时发射的升空火箭","我是长着双翼的向上箭头火箭，只要按住我就准备三二一升空！","#c43428","机翼展开 预热引擎 校准航向 尾焰微闪","悬停待命 检查机翼 轻喷火苗 倒数计时","收拢机翼 引擎轻鸣 擦亮箭头 翘尾示好","点火蓄力升空 双翼超音速冲 桶滚拉出火环 直冲星际轨道","连喷火花 引擎过载 机翼打颤 音爆三连响","推进器发射 机翼前空翻 张翼滑翔 螺旋冲刺","抓稳箭头 悬空喷火 摆正机翼 划出尾迹","反推着陆 折叠机翼 熄火冒烟 稳立发射台","机翼扒边 缩进机库 尾焰熄灭 回头待命","箭头探边 机翼露尖 引擎闪火 偷瞄跑道","连跳进场 喷火庆祝 展翼敬礼 冲向云端"],"dialogue":{"pat":["机翼收一收，给你摸个够！","呼噜呼噜，推进器很舒服！","把箭头擦亮，飞起来更帅！","燃料加满，随时听你指令！","再摸下去机翼都要软掉啦。","听，这是火箭开心的轰鸣！"],"trick":["三，二，一！点火升空！","双翼展开，突破音障啦！","空中桶滚，尾焰画个大火圈！","目标星海，Shift全速前进！","蓄力完成，火花四溅起飞！","风在机翼旁边呼呼作响！","转一圈，给天空留条火尾巴！","前面那颗星星在朝我招手！"],"combo":["噼里啪啦，三连点火喷火花！","警告！推进器快超频啦！","震得机翼铆钉都要松了！","砰！砰！砰！三声音爆！","这波火力够点亮半片天！","停停停，先让我降降温！"],"jump":["向上箭头，全速发射！","空中翻个筋斗给地面看！","关掉引擎，靠机翼滑翔！","螺旋升天，帅不帅？","三、二、一，冲出大气层！","这招空中回环练了好久呢！"],"land":["反推点火，稳稳停在跑道！","咔嗒，机翼收好归位！","呼——引擎冒出一缕白烟。","火箭就位，准备下次起飞！","精准降落，一毫米不偏！","降落完成，任务圆满成功！"],"hide":["机翼勾住边边，不想进机库。","机库里冷冰冰，飞不起来。","火苗灭了，心里空落落的。","我一直盯着发射按钮呢。","再让我滑翔最后一圈嘛！","没有倒数，火箭好寂寞。"],"reunion":["三二一，火箭归队报到！","尾焰放烟花，欢迎大驾光临！","机翼展平，向机长敬礼！","走吧，一起飞到最高处！","激动得原地连跳三下！","火花喷得比过年还热闹！","Shift就绪，随时护航！","今天也要冲破云霄哦！"],"wear":["涂装一换，变成星际旗舰！","这新装抗热又拉风，绝了！","机翼配上这颜色，风阻减半！","航天局认证的帅气造型！"]},"motion":{"fx":"flame","water":false,"tip":-60,"vibe":"bold","tempo":1.2,"amp":1.15,"limb":"beat","tricks":[["act","flame"],["dash","rocket"],["spin","spark"],["leap","star"]],"jumps":["rocket","flip","glide","spin"],"hide":"cling","reunion":"bounce"}},"Control":{"actor":["随风而舞的山顶风筝","我是Ctrl折角撑起的小风筝，只要风向正好，就能摇着彩带飞上天！","#1d688a","迎风摆尾 绷紧风筝线 测量风向 轻抖折角","随风轻晃 舒展彩带 盘旋观风 稳住骨架","折角轻弯 彩带扫手 迎风点头 撒娇贴近","乘风拉线起飞 高空盘旋赏云 彩带随风摇摆 俯冲掠过山头","风线打转 彩带缠身 折角嘎吱 乱风吹拂","顺风滑翔 轻盈飘降 彩带旋舞 逆风后翻","拉紧风线 迎风飘扬 彩带乱舞 折角兜风","收线落草 彩带铺地 折角轻搁 稳住风筝","彩带扒边 折角收拢 贴边避风 卷线躲藏","折角探风 彩带飘出 偷看晴空 轻摇尾巴","乘风旋舞 彩带飞扬 迎风欢跃 牵线归来"],"dialogue":{"pat":["轻点按，折角骨架会弯的！","彩带软软地拂过你手背呢。","风向正好，点头向你致意。","靠在你手边就不怕吹跑啦。","这根竹骨撑着整个山顶风呢。","长长的彩带最喜欢蹭你啦！"],"trick":["风向正好，拉线起飞咯！","飞到云朵旁边转个圈看看！","两条彩带在空中写花字呢。","嗖——贴着山顶草坡滑过去！","你握着线轴，我就能飞很高！","云朵软绵绵的，像棉花糖！","看我的彩带跳得多优雅！","低空掠过，惊起一阵山风！"],"combo":["哎呀，风线绕成毛线球啦！","等等，彩带把自己捆住啦！","风太大，骨架在嘎吱作响！","东南西北风一起来，晕了！","快松手，线轴转飞起来啦！","帮我把尾巴上的结解开嘛！"],"jump":["借着山风一路滑到天边！","风变小了，慢慢飘下来。","在半空中转出彩带花环！","迎着阵风翻个漂亮后空翻！","Ctrl折角最适合迎风滑翔！","像一片羽毛轻轻落地。"],"land":["线收好，稳稳落在草坪上。","彩带铺开，像一条小彩虹。","折角靠着石头歇口气。","风停了，我也乖乖站好啦。","多谢放风筝的人稳稳接住！","落地也不忘摆个好看造型。"],"hide":["彩带勾住边边，不想收线。","折角收起来，飞不起来了。","没有风的角落好安静呀。","线轴一卷，心里空空的。","山顶的风还在等我们呢。","记得再带我去放风筝哦。"],"reunion":["风向正好！风筝又飞起来啦！","彩带开心得在空中跳舞！","终于重回蓝天啦，好自由！","风筝线回到你手里真安心！","在山顶转个大圈欢迎你！","两条彩带比我还激动呢！","今天风这么好，飞个痛快！","有你牵着，飞多高都不怕！"],"wear":["换上新花纹，山顶最靓的筝！","新彩带迎风一飘，绝美！","这颜色在蓝天里最显眼啦！","连风吹过来都觉得更顺滑！"]},"motion":{"fx":"rope","water":false,"tip":50,"vibe":"grace","tempo":1.0,"amp":1.15,"limb":"wave","tricks":[["act","rope"],["hover","cloud"],["sway","petal"],["dive","leaf"]],"jumps":["glide","float","spin","backflip"],"hide":"cling","reunion":"twirl"}},"Option":{"actor":["果断的道岔调度","扳动⌥道岔，哪条路都能跑出风景！","#26547c","探头看路况 扳动道岔杆 鸣笛打招呼 亮起绿信号","擦亮铁轨面 检查小车轮 摇晃信号旗 核对时刻表","轻鸣短汽笛 车顶蹭掌心 晃动小道岔 亮灯致谢意","小车变轨冲刺 切线加速飞驰 道岔原地调头 重拍铁轨刹车","连扳三次道岔 车铃叮当乱响 铁轨冒出火星 车厢晃成波浪","斜坡火箭弹射 过弯前空翻越 铁轨三级连跳 重重压轨落地","紧抓铁轨边缘 车轮悬空空转 挥动红绿信号 甩出长长轨道","精准入轨停稳 刹车擦出火花 车厢回弹两下 竖起通行旗帜","倒车滑入边轨 扒住道岔不放 回头亮红尾灯 卷起枕木藏好","信号灯先探头 车头瞄准轨道 挥旗打探动静 露出道岔手柄","鸣笛飞扑进站 铺开备用铁轨 转圈点亮信号 摇旗迎你上车"],"dialogue":{"pat":["嘀嘀！道岔队长向你报到。","车顶刚擦亮，摸着顺手吧？","再挠两下，路线就切过去咯！","绿灯亮了，准许你随时发车！","按一下⌥，汽笛就给你留座。","嘿，掌心比站台还暖和呢。"],"trick":["扳下⌥道岔，全速切线冲刺！","这条新轨没堵车，跟我冲！","急转调头，另一条路风景更好！","咣当一声，站稳在备用线啦！","小车变轨，把死胡同甩在身后！","风声呼呼响，新航线开通咯！","转个弯，难题马上变捷径！","铁轨拍得震天响，稳得很！"],"combo":["咔哒咔哒，三条支线全解锁！","叮铃铃，调度室快忙不过来啦！","轮子冒火花，这波冲刺太猛！","晃得像过山车，抓紧扶手呀！","左切右切，谁也别想拦住我！","铃声一响，全员准备改道出发！"],"jump":["长坡蓄满力，像火箭冲出去！","空中翻个身，换条高架轨！","一二三跳，跨过三座小山坡！","咚！车轮咬紧新铁轨啦！","踩满油门，飞跃前方断桥！","这记空中变道，帅不帅？"],"land":["咔哒入轨，一毫米都没偏！","呲——刹车火星当烟花看吧！","颠了两下，行李还稳稳当当。","新站台落成，竖旗宣布通车！","不管掉哪儿，我都能铺出路。","铁轨滚烫，随时能再出发！"],"hide":["倒车进岔口，可别忘了拉我。","扒着扳手，只想多看你一眼。","尾灯还亮着，给你留个记号。","先躲进站棚，等你按⌥叫我。","滑进侧线了，路线随时为你留。","手抓紧道岔，真舍不得下班啊。"],"reunion":["呜——专列直扑到你面前啦！","备用轨道铺好了，咱们去哪玩？","信号灯全绿，今天一路畅通！","快上车，新风景在下一站等呢！","听见汽笛没？我全速赶回来了！","为你新修的路，比昨天还宽敞！","转一圈报喜，所有岔口都通啦！","小旗摇起来，今天换条路兜风！"],"wear":["新涂装上车，像不像特快专列？","这顶帽子配上道岔，够威风吧！","换身行头，跑哪条支线都体面。","镜子里的车长，帅得我都想鸣笛！"]},"motion":{"fx":"gear","water":false,"tip":-45,"vibe":"bold","tempo":1.15,"amp":1.05,"limb":"lean","tricks":[["act","spark"],["dash","dust"],["spin","gear"],["slam","ring"]],"jumps":["rocket","flip","hop3","slam"],"hide":"roll","reunion":"pounce"}},"Fn":{"actor":["爱逛星系的漫游者","我是Fn，顺着经纬线去捉一颗流星！","#2d3a7a","倾斜星环打量 点亮经纬光点 放出小卫星 朝你眨眨星眼","失重轻轻打转 擦亮行星光环 数着过路流星 调整自转轴心","星环乖巧贴近 经纬线泛微光 卫星绕手心飞 抖落细碎星尘","流星绕轨飞驰 滑翔切换星轨 经纬旋涡转圈 缩成小小星核","三颗流星连闪 星环高速嗡鸣 卫星撞成一团 撒出满屏星屑","失重缓缓飘起 螺旋绕轨升空 乘着星风滑翔 倒翻跃过月背","拖出长长星尾 卫星乱成一串 星环微微倾斜 紧抓经纬细线","轻飘飘落入轨 星尘缓缓沉降 卫星列队归位 点亮北极星灯","闪进暗物质边 扒住星环偷看 拉紧轨道纱帘 缩进小黑洞边","卫星先溜出来 星环探出半圈 眨眼寻找坐标 露出闪亮星环","转着星环扑来 撒下流星雨幕 卫星欢呼绕圈 点亮整片夜空"],"dialogue":{"pat":["把星环凑近点，给你当呼啦圈？","摸到经纬线了，痒痒的像星光！","小卫星认出你了，绕你转圈呢。","抖掉一点星尘，许个愿吧！","按下Fn，整片星轨都听你的。","经纬亮起来，像不像宇宙毛线球？"],"trick":["嗖——流星顺着我的轨道飞过啦！","换条轨道看看，这儿风景超酷！","经纬线转起来，差点变星际陀螺！","咻！缩成一颗亮晶晶的小星核！","接住这颗流星，它刚经过Fn站！","在大气层外滑翔，连风都是甜的。","转得星环都冒彩虹光晕啦！","缩成小豆丁，就能钻进你口袋。"],"combo":["一二三！许三个愿望来得及吗？","星环转太快，发出宇宙嗡嗡声！","哎呀，两颗小卫星差点追尾！","哇，宇宙糖霜撒得满屏幕都是！","连点三下Fn，流星雨加倍放送！","轨道有点晕，扶稳我的赤道线！"],"jump":["失重啦，像一颗浮起来的蓝玻璃球！","拧成麻花轨道，一路螺旋冲上天！","借一阵太阳风，飘去隔壁星系！","后空翻越过月背，看见外星猫没？","轻飘飘的，重力被我忘在地球啦。","绕着无形楼梯，一圈圈爬向银河！"],"land":["像羽毛一样，稳稳飘回坐标点。","星尘慢慢落定，刚好铺成地毯。","小卫星排好队，报数：一二三！","落地点灯，以后迷路就找我吧。","没砸出陨石坑吧？我很轻的！","落进星尘堆里，软绵绵真舒服。"],"hide":["先躲进星云后面，别关灯呀。","星环勾住边边，我再多瞧你一眼。","拉上经纬窗帘，其实没走远哦。","缩成小暗星，等你敲Fn唤醒我。","宇宙这么大，我还是想贴着你。","偷偷露半个光环，记得来找我！"],"reunion":["转着光环飞回来，宇宙都亮啦！","送你一场专属流星雨当见面礼！","小卫星高兴得快飞出轨道外啦！","你在哪儿，我的北极星就朝哪儿！","终于被你捞出黑洞，开心到自转！","攒了一口袋星光，全倒给你看！","绕着你转三圈，信号满格重连！","换了十条轨道，还是这颗星最好！"],"wear":["给小行星戴新装，算不算星际时尚？","这身挂在星环上，回头率百分百！","连流星路过都多看了我两眼呢。","地球键穿成这样，宇宙最靓的崽！"]},"motion":{"fx":"star","water":false,"tip":50,"vibe":"quirky","tempo":0.95,"amp":1.0,"limb":"lift","tricks":[["act","star"],["hover","ring"],["spin","portal"],["shrink","confetti"]],"jumps":["float","spin","glide","backflip"],"hide":"blink","reunion":"twirl"}},"Win":{"actor":["等风来信的窗精灵","推开Win窗格，四片风叶陪你吹吹风！","#1d6f8a","推开半扇窗叶 轻拂窗台风铃 探身感受微风 扬起四叶风车","窗叶悠闲慢转 精灵托腮吹风 梳理风车叶片 轻哼窗外小调","窗叶放慢转速 精灵贴近指尖 吹来一阵凉风 叶片轻拍手背","窗叶迎风疾转 摇摆送出绿叶 乘风盘旋窗外 三连轻弹落花","四扇窗叶狂转 卷起窗外花瓣 风铃叮当大作 吹散整片云朵","乘着穿堂风滑 顺着气流缓降 叶片螺旋升空 迎风空中翻页","风叶逆风乱转 精灵紧扒窗框 抖落窗台花瓣 借风划出弧线","窗框稳稳合拢 叶片收风停转 精灵轻落窗台 吹散最后浮尘","半掩窗扉偷看 扒住窗棂招手 顺风缩回窗格 留片风叶在外","一角窗叶探出 精灵眯眼看风 风铃轻响探路 露出弧形窗叶","四叶迎风巡游 吹开满窗阳光 卷着花瓣扑来 转圈奏响风铃"],"dialogue":{"pat":["嘘，为了让你摸，风车特地慢下来。","窗台小精灵，最喜欢蹭你指尖啦！","呼——给你送一阵刚出炉的微风！","四片窗叶轮流拍手，夸你摸得好！","平时转得呼呼响，见你就变温柔。","手指凉凉的？刚好靠在窗边晒太阳。"],"trick":["窗外起风啦，四扇风叶全速转！","摇一摇窗框，顺风捎来两片新叶！","精灵乘风兜圈，窗外云朵真软呀。","啪嗒三下，窗台弹出小花瓣雨！","点一下Win，把闷热统统吹散！","绿叶随风晃呀晃，像在打节拍。","借着风力飘高高，替你看看远方！","风车转出花香，连屏幕都香甜了。"],"combo":["哇呀！风力八级，窗叶快飞走啦！","花瓣卷成小龙卷，扑簌簌飞进来！","叮铃叮铃，整条窗台都在唱歌！","呼一口气，把乌云全吹成棉花糖！","三连点太快，风车都要变直升机啦！","满屋子花瓣打转，快伸手接住！"],"jump":["抓住一股穿堂风，嗖地滑过天空！","四片窗叶当降落伞，飘得稳稳的！","嗡嗡嗡，靠风叶螺旋飞上屋顶！","像被风吹翻的书页，在空中翻身！","窗外空气真好，一起滑翔吧！","慢慢落下来，不惊动窗台上的小鸟。"],"land":["咔哒，四格窗框严丝合缝落地！","风停了，叶片也乖乖收起翅膀。","精灵垫着脚尖，轻巧落回窗台。","呼，顺便把桌角的灰尘吹干净！","落地窗安好了，随时能看风景。","转了一大圈，回来歇口气儿。"],"hide":["窗帘留条缝，我偷偷看着你忙。","抓着窗棂挥手，记得开窗透气呀！","风小了，我先缩回小窗格躲躲。","留一角风叶在外面，一吹我就出来。","半掩着窗扇，生怕错过你的消息。","别关死Win窗呀，我还想吹吹风。"],"reunion":["窗外起大风啦，风车列队迎你！","推开Win窗，把整片阳光吹给你！","带着一路花香和微风扑进你怀里！","风铃响成一片，欢迎回到晴天！","转着四扇弧形窗叶，隆重出场！","刚才闷坏了吧？快呼吸新鲜空气！","趁着风大，我把好心情全吹来了！","风车转得飞快，因为看见你太开心！"],"wear":["新衣服被风吹得鼓鼓的，好看吗？","四扇窗叶配这身，像不像风神？","小精灵换新装，在窗台转了个圈！","这配色跟今天的晴空太搭啦！"]},"motion":{"fx":"rotor","water":false,"tip":-60,"vibe":"grace","tempo":1.0,"amp":1.05,"limb":"beat","tricks":[["act","rotor"],["sway","leaf"],["hover","cloud"],["bounce","petal"]],"jumps":["glide","float","spin","flip"],"hide":"peek","reunion":"parade"}},"Alt":{"actor":["悠闲的云端领航员","坐上Alt飞艇，摇摇尾翼就能换航线！","#5a3d7a","亮起双层舷窗 轻摇方向尾翼 喷出小小云圈 递出云端船票","云层慢悠漂浮 擦亮两排舷窗 尾翼左右打拍 眺望远方航线","艇身温顺下沉 尾翼轻扫手心 舷窗眨亮暖灯 吐出软绵云朵","飞艇摇翼转向 盘旋切换航线 云端翻滚画虹 加速穿过云海","双层舷窗齐闪 尾翼甩出气浪 连吐三个云环 艇身晃出航迹","乘风平稳滑翔 气囊充气缓升 空中倒翻转向 推进器喷射起飞","尾翼急摆求稳 抓紧云端锚绳 舷窗灯晃不停 拖出长长云尾","气囊缓缓放气 稳稳泊进云港 放下登艇软梯 亮起双层晚灯","尾翼扒住云边 倒退滑入雾层 回头闪亮舷窗 卷起锚绳藏好","探出半截艇鼻 舷窗偷偷亮灯 侦察云端风向 露出舵手尾翼","连跳越过云山 摇翼直奔港口 撒下彩虹航线 鸣笛邀你登艇"],"dialogue":{"pat":["降落高度给你摸，气囊软绵绵吧？","尾翼蹭蹭手心，这就帮你改航向。","双层舷窗都亮了，里面装满星光！","噗，送你一朵刚采的棉花云当抱枕。","按住Alt慢慢飘，不赶时间。","哎呀，尾翼被挠得差点打偏航线！"],"trick":["尾翼一摇，咱们换个方向去旅行！","上层航线看日落，下层看海，选哪个？","翻个身，顺手在云里画道彩虹桥！","嗖地穿出云海，前面是大晴天！","左转还是右转？听你的指挥！","盘旋两圈，发现一条秘密云中路！","滚进云朵里，全身都是软乎乎的。","偶尔全速冲一回，云雾全被甩开！"],"combo":["两排舷窗闪成跑马灯，乘客抓稳！","尾翼扇得呼呼响，风速表爆啦！","噗噗噗，吐出三个能套圈的云环！","飞艇在天上写了个大大的Alt！","灯光全开，今晚开办云端派对！","连点三下，气囊差点飘到平流层！"],"jump":["关掉引擎，顺着晚风滑翔最惬意。","充饱暖气，像大气球慢慢升空啦！","一个优雅的后空翻，换条顺风航道！","尾焰点亮，云上飞艇全速升空！","滑过层层云海，下面风景像地图！","慢悠悠浮起来，连云雀都追不上。"],"land":["嘶——缓缓降落，比羽毛还轻巧！","停进云朵港湾，今天航程圆满啦。","软梯放好咯，随时欢迎上来喝茶！","舷窗亮起暖灯，给你照亮桌角。","落地轻悄悄的，茶杯都没洒半滴！","泊好飞艇，听你说说地面故事吧。"],"hide":["尾翼勾住边边，我再多漂一会儿。","退进云雾里了，记得发信号叫我！","双层舷窗闪两下，是我在告别呀。","收好锚绳躲起来，航线一直为你留。","扒着云边舍不得走，真想带你飞。","雾太浓了，按Alt就能找到我！"],"reunion":["跳着越过云山，一头扎回你面前！","尾翼摇成小马达，全速奔向你！","顺着彩虹航线回来，心情亮晶晶！","呜——头等舱一直给你空着呢！","蹦蹦跳跳穿过云海，终于见到你！","新航线风景绝美，快跟我去看看！","给你带了天边的彩虹当书签！","飞艇靠岸啦，今天想去哪儿旅行？"],"wear":["飞艇穿新衣，像不像皇家邮轮？","这身配我的双层舷窗，太体面啦！","连云朵都夸我今天造型帅气呢。","换好新涂装，随时可以环游世界！"]},"motion":{"fx":"cloud","water":false,"tip":40,"vibe":"chill","tempo":0.85,"amp":1.0,"limb":"wave","tricks":[["act","cloud"],["hover","plane"],["roll","rainbow"],["dash","bolt"]],"jumps":["glide","float","backflip","rocket"],"hide":"cling","reunion":"bounce"}},"Delete":{"actor":["勇往直前的清道夫","我是Del向前鲨，前面挡路的统统咬掉！","#125e6e","张嘴亮出尖牙 背鳍劈开水面 瞄准前方箭头 甩尾溅起浪花","摆动背鳍巡逻 咔嚓空咬两口 吞吐小串气泡 盯着前方清扫","收起尖牙蹭蹭 背鳍乖巧放倒 肚皮翻上来讨 喷出开心水柱","鲨鱼甩尾猛咬 飞扑咬碎障碍 跃水拍浪清道 朝右直线冲刺","咔嚓连咬三口 背鳍剧烈晃动 咬碎一串箭头 溅起漫天浪花","破浪高高跃起 弧线扎入深水 空中前空翻滚 螺旋冲出浪尖","大嘴死咬不放 尾巴狂拍水花 背鳍划开气流 拼命朝前挣扎","重重拍进水池 甩干背鳍水珠 张嘴咔嚓收尾 稳稳对准前方","潜入深水边角 露个背鳍留念 回头张嘴咬边 甩尾钻进浪底","背鳍先切水面 鼻尖探出嗅嗅 尖牙瞄准前方 露出摇摆背鳍","跃水喷出彩虹 飞扑咬住箭头 甩尾狂欢拍浪 顶着水花报到"],"dialogue":{"pat":["放心摸，刚才的尖牙全收好啦！","背鳍放平给你靠，是不是很乖？","翻出白肚皮，就等你再挠两下！","噗！高兴得喷出一小股水花！","再怎么凶猛，在手心里也变小鱼干。","别看我牙尖，其实超喜欢被摸头！"],"trick":["前面我来清理，看我甩尾猛咬！","咔嚓！挡路的小箭头全咬掉！","跃进水里拍一浪，烦恼全冲走！","Del只管向前冲，从不回头看！","啊呜一口，把错别字吞进肚子里！","扑过去咬住，管它什么麻烦都删光！","浪花拍过去，桌面瞬间清爽啦！","朝右全速突进，谁挡咬谁一口！"],"combo":["咔嚓咔嚓咔嚓！三连清理完成！","背鳍抖成螺旋桨，马力全开咯！","嘎嘣脆！一串箭头刚好当点心！","哗啦啦！屏幕上全是我的海浪！","连按三下Del，多余的全不见啦！","鲨鱼发动机启动，前面让一让！"],"jump":["冲出浪尖，看看海面上有谁在！","完美跳水！水花压得比海豚还小！","大嘴朝前翻个圈，咬住半朵云！","螺旋水龙卷！帅得鲨鱼都鼓掌！","跃出海面那一刻，风都是咸的！","噗通！一头扎进清凉大海里！"],"land":["哗——水花溅到键盘边边没？","甩甩背鳍，水珠像珍珠四处飞！","咔嚓合上嘴，稳稳站好哨岗！","落地继续朝右看，随时准备清理！","肚子拍水有点响，但帅就完事！","抖干海水，又是一条精神向前鲨！"],"hide":["潜进深水边啦，冒泡代表想你。","背鳍还露在外面，随时呼唤我！","咬住边边不撒口，不想下潜呀。","钻回海浪里了，有麻烦按Del叫我！","水底好安静，我乖乖等你按我。","别怕，我的背鳍一直在旁边巡逻！"],"reunion":["破浪跃水喷彩虹，大鲨鱼归队啦！","咔嚓！一出来就帮你咬掉坏心情！","甩尾拍出大浪花，见到你太爽啦！","头顶浪花冲出来，前面交给我就行！","水花里带了道彩虹，送你当礼物！","刚才谁欺负你？我立刻朝前咬他！","尾巴摇得海水都沸腾啦！","不管潜多深，一拉我就全速冲出来！"],"wear":["穿新衣的鲨鱼，连尖牙都变礼貌了！","这身防水吗？待会儿还要跳水呢！","配上我的摇摆背鳍，海底最靓！","穿这么帅，咬箭头都更有气势啦！"]},"motion":{"fx":"splash","water":true,"tip":-55,"vibe":"bold","tempo":1.2,"amp":1.15,"limb":"wave","tricks":[["act","splash"],["pounce","foam"],["dive","drop"],["dash","ring"]],"jumps":["breach","dive","flip","spin"],"hide":"dive","reunion":"splash"}},"Clear":{"actor":["爱吹泡的洁癖海绵","呼啦擦掉灰尘，再把小气泡吹上天！","#156b82","瞄准小灰尘 挤出白泡沫 踮脚闻清香 挥手打招呼","软绵绵喘气 搓出绵密泡 晃身抖水珠 鼓腮吹泡泡","挤出小泡泡 蹭手背擦亮 舒服到冒星 缩成软方块","海绵擦拭吹泡 旋风甩干泡沫 交叉闪电擦窗 三连弹跳抛光","咕叽连挤三下 气泡炸成雪花 晕头转出漩涡 吐出大亮泡","三连跳起泡 前空翻甩水 乘泡泡缓降 拍地挤泡沫","软肚皮打滑 边飞边掉泡 死死抱指尖 晃出洗洁精","噗叽回弹起 擦亮落脚点 抖掉多余泡 敬礼亮晶晶","扒边留泡泡 舍不得松手 偷擦屏幕边 缩进缝隙里","冒出一个泡 露半块海绵 探头找灰尘 翘角甩水滴","连跳冒新泡 扑来擦手心 吹出彩虹泡 亮晶晶归队"],"dialogue":{"pat":["咕叽！挤出一串香泡泡！","顺便把你指尖擦得亮晶晶！","哇，挠得我浑身冒小星星！","别捏太扁，会弹不起来的！","看，这个大泡泡送给你玩！","Clear一下，灰尘全退散！"],"trick":["交叉擦两遍，泡泡全吹走！","呼呼转圈甩干，别溅到你！","左一擦右一擦，快到出火花！","咚咚咚，地板亮到能照镜子！","又亮晶晶啦，强迫症超满足！","泡沫旋风里，藏着小彩虹哦！","玻璃上的小印子，一秒消失！","连蹦三下，做个深度抛光！"],"combo":["咕叽咕叽，连按三次太痒啦！","啵啵啵，泡泡炸成小雪花啦！","哎呀转晕了，满眼都是白沫！","噗——吹出个比我还大的泡！","再挤就要变成海绵干啦！","漫天小气泡，接住这朵云！"],"jump":["一二三跳，每步都踩在泡上！","空中翻个面，背面也要晒干！","抓着大泡泡，慢悠悠飘下来。","啪叽拍地，挤出满圈白泡沫！","三连弹射，顺便擦过云朵！","甩出一条水花弧线，漂亮！"],"land":["海绵弹性满分，噗叽弹起来！","落地先擦地，不能留脚印！","抖抖身子，多余泡沫飞走吧！","报告！这块屏幕已擦亮！","软着陆成功，一点都不疼！","新角落也一尘不染啦！"],"hide":["在边边留串泡泡，别忘我！","我还想再帮你擦擦桌面呢。","顺手把屏幕边框擦干净吧！","缩进小缝隙，也能顺便扫灰！","泡泡破之前，记得叫我出来！","没有我，键盘落灰怎么办呀？"],"reunion":["咚咚咚！带着新泡泡蹦出来啦！","快伸手，我先给你擦擦手心！","噗！吹串彩虹泡欢迎你！","按Clear清零烦恼，出发！","弹跳出场，今天也要一尘不染！","贴贴！洗洁精味的拥抱喜欢吗？","阳光照在泡泡上，亮晶晶的！","积灰大作战，随时待命！"],"wear":["新衣裳绝不能沾上肥皂泡！","哇，比刚拆封的海绵还新！","这配色和白泡沫超搭的！","干干净净去走秀，又亮晶晶啦！"]},"motion":{"fx":"bubble","water":false,"tip":-35,"vibe":"bouncy","tempo":1.15,"amp":1.1,"limb":"beat","tricks":[["act","foam"],["spin","bubble"],["dash","spark"],["bounce","confetti"]],"jumps":["hop3","flip","float","slam"],"hide":"cling","reunion":"bounce"}},"F1":{"actor":["提灯引路的问号灵","迷路了吗？我摇摇光球为你点灯！","#a85a12","高举圆光球 歪成小问号 闪烁信号灯 轻晃照前路","光球慢悠悠 微光一明灭 托腮想答案 飘浮打节拍","光球暖融融 弯腰点亮头 撒出小星屑 轻碰灯罩响","摇灯点亮星辉 提灯盘旋领路 问号摆尾生光 闪现点亮提示","叮叮连亮三盏 问号抖成感叹 星辉炸满灯罩 甩出小光环","提灯缓降落 乘微光斜滑 后空翻挑灯 信号灯冲天","光球乱晃荡 问号勾住手 灯火拉长影 撒下一路星","光球稳稳落 问号站笔直 轻点亮提示 摇铃报平安","回头留一束光 露半个问号 缩进暗影里 灯芯舍不得灭","探出圆光球 问号勾出来 眨眼打暗号 灯尖翘一翘","提灯转圈圈 照亮你眼眸 撒满指引星 问号变亮啦"],"dialogue":{"pat":["摸摸光球，今天也暖呼呼的！","叮！灵感灯芯被你摸亮啦！","哇，抖落了一把小星屑呢。","玻璃灯罩叮当响，别敲太重呀。","借你一点光，暖暖手指头吧。","问号弯一弯，答案就快出来喽！"],"trick":["迷路了吗？我来为你点灯！","跟着圆光球飞，前面有出口！","问号摇一摇，画出金色光环！","咻！紧急求助提示已送达！","星辉落下来，替你照亮说明书！","盘旋一圈，把迷雾全都赶跑！","嗯哼？答案就藏在光圈里哦。","按F1的时刻，我永远秒到！"],"combo":["叮叮叮！三连求助收到啦！","吓得问号都绷直成感叹号了！","哇，灯罩里装满小星星啦！","连摇三下，甩出三个大光环！","别急别急，提示正在排队呢！","再敲下去，我要亮成小太阳啦！"],"jump":["提着光球，像蒲公英一样飘！","踩着自己的灯光，滑过去喽！","后空翻挑灯，光影转成圆圈！","咻——信号灯直冲云霄啦！","风轻轻吹，灯火也不会灭哦。","贴着屏幕滑翔，留下一道亮线！"],"land":["光球轻触地面，一滴光都没洒。","问号站稳啦，请问有什么问题？","叮！这页的提示卡放这儿啦。","安全抵达，为您亮起绿灯！","稳稳落脚，像放下一盏小夜灯。","立正！随时准备回答下一题！"],"hide":["把光球留在边边，给你做路标。","半个问号露在外，随时叫我哦。","我躲进暗影，可眼睛还看着你。","灯芯调暗一点，还是舍不得走。","万一你找不到方向怎么办呀？","有疑问就喊F1，我立刻亮！"],"reunion":["叮！提着灯转个圈迎接你！","找到你啦，这下不用摸黑了！","撒一把星辉，祝你一路通关！","谜题解开没？问号亮起来啦！","光球转得飞快，开心到发光！","你的眼睛比我的灯还亮呢！","星光铺好路，今天顺顺利利！","再也不用担心卡关啦，耶！"],"wear":["换上新灯罩，光色更温柔了！","问号配这身，像不像小魔法师？","光球都跟着衬得更亮堂了呢。","穿着新衣去点灯，回头率满分！"]},"motion":{"fx":"star","water":false,"tip":30,"vibe":"grace","tempo":0.95,"amp":1.0,"limb":"lift","tricks":[["act","star"],["hover","spark"],["sway","ring"],["shrink","portal"]],"jumps":["float","glide","backflip","rocket"],"hide":"peek","reunion":"twirl"}},"F2":{"actor":["巧手缝名的笔尖裁缝","笔尖作针彩线飞，今天想换个名字吗？","#7b389c","穿针引彩线 举起小名签 量量新尺寸 笔尖点点头","指尖绕线轴 轻甩笔尖针 抚平小布角 哼歌剪线头","收好尖笔头 递上软布签 开心抖线头 蹭手量指围","飞针缝制名签 走线穿梭锁边 彩线旋舞绣花 滚出新布标签","嗒嗒连缝三针 彩线缠成蝴蝶 字母蹦出布面 剪断飞起线头","螺旋拉长线 三级跳锁边 前空翻打结 展开布签滑","拖出长彩线 抓紧小名签 笔尖空中划 线团滚半空","布签铺平整 针尖点地停 抖落碎布屑 收线打个结","卷进碎布边 留根线头牵 回头看标签 翻滚钻布袋","探出小名签 笔尖翘起来 眨眼挑花色 露出一截线","捧出新名签 彩带献给你 扑来量肩宽 缝上欢迎牌"],"dialogue":{"pat":["小心笔尖哦，我先把针帽盖上！","这块棉花糖布签，送你当书签！","哇，抖落了一身彩色小线头！","顺便量量指围，做个指套好吗？","裁缝的针只缝名字，不扎手！","摸摸看，这布料是不是超柔软？"],"trick":["嗒嗒嗒！新名字一针就缝好啦！","左右穿梭锁边，名字永不掉线！","转个圈，给名签绣朵小花边！","咕噜一滚，新标签闪亮登场！","今天想换个名字吗？我随时开缝！","这针脚又密又齐，强迫症狂喜！","彩线漫天飞，像不像小小烟花？","按F2重命名，老名字先收好喽！"],"combo":["嗒嗒嗒！三针下去直接成衣！","哎呀，彩线把自己缠成蝴蝶结！","字母从布面上蹦出来跳舞啦！","咔嚓剪断，多余线头全飞走！","手速太快，笔尖都要冒火星了！","救命，谁来帮我解开这团线！"],"jump":["螺旋飞起，把彩线拉成彩虹桥！","一针二针三针，三级跳锁边！","空中翻个身，漂亮地打个死结！","展开大名签，当成滑翔翼飞！","转着圈往上冲，线轴都要空啦！","每跳一下，就在空气里缝一针！"],"land":["名签铺得平平整整，没有一丝褶！","笔尖轻点地面，稳稳收针！","抖抖衣角，碎布屑全掉光！","最后一针打结，完美完工！","新地盘也要贴上你的专属名签！","针尖站立，像芭蕾舞者一样！"],"hide":["我卷进布边里，随时听你呼唤。","留根线头在外面，一拉就出来！","再看一眼你的名签，别弄丢啦。","咕噜滚进针线盒，舍不得关盖。","要是想换新绰号，记得拽线头！","躲在边边，偷偷给你绣颗星星。"],"reunion":["铛铛！刚缝好的新名签请查收！","彩带开道，小裁缝盛大回归！","快站好，我量量你有没有长高！","今天也给你缝一块“最棒”牌！","线头理顺啦，这次你想叫什么？","用最亮的丝线，绣出你的名字！","久别重逢，免费赠送金边刺绣！","欢迎归来！名字已为你擦亮！"],"wear":["这剪裁和走线，简直无可挑剔！","我自己给自己缝的新装，帅吧？","领口再加个小名签就更完美了！","穿新衣开工，针脚都更欢快了！"]},"motion":{"fx":"letter","water":false,"tip":-40,"vibe":"quirky","tempo":1.1,"amp":1.0,"limb":"reach","tricks":[["act","letter"],["dash","rope"],["spin","confetti"],["roll","letters"]],"jumps":["spin","hop3","flip","glide"],"hide":"roll","reunion":"parade"}},"F3":{"actor":["爱寻宝的望远蟹","举起望远镜，角落里的宝贝都归我啦！","#b83a24","举起望远镜 横着溜过来 钳子咔嚓响 探头瞄角落","吐串小水泡 擦亮镜片灰 八脚轻轻划 挥钳打招呼","钳子轻夹手 红壳暖洋洋 吐泡笑眯眯 缩腿害羞笑","举镜搜寻宝藏 横冲直撞淘金 跃水拍浪捞贝 飞扑抱住宝石","双钳连夹三下 镜筒晃出彩光 吐出珍珠泡泡 抖落满身海沙","扎进浪花里 跃出水面看 空中横空翻 三连横着跳","八脚空中划 死夹望远镜 甩出小水花 蟹壳晃悠悠","八脚稳落地 甩干壳上水 举镜再侦查 亮出小贝壳","扑通潜入边 留只钳子抓 回头瞄角落 吐泡舍不得","探出望远镜 露半只红钳 冒泡看动静 翘起小眼柄","跃水喷彩虹 钳着大宝石 横着扑过来 举镜欢呼啦"],"dialogue":{"pat":["轻点轻点，我用小钳子跟你握手！","晒过太阳的红蟹壳，是不是很暖？","咕噜噜，开心到吐出一串水泡！","别挠肚皮，八条腿都要打结啦！","咔嚓！夹住你的好心情！","摸完蟹壳，今天肯定能捡到宝！"],"trick":["发现亮晶晶的小宝贝啦！","横着冲过去，那块宝石归我！","扑通跳水，海底藏着大贝壳！","嘿！扑过去死死抱住闪光点！","按F3开镜，再小的线索也逃不掉！","左右横扫，角落里全是惊喜！","水花溅起来，捞到一颗海星啦！","宝贝别跑，看我的螃蟹飞扑！"],"combo":["咔嚓咔嚓咔嚓，钳子停不下来！","镜筒转花啦，满眼都是亮宝石！","噗噜噗噜，吐出好多珍珠泡泡！","抖一抖，抖出半斤细白海沙！","三连点，是发现大宝藏的暗号吗？","哇，望远镜里照出彩虹啦！"],"jump":["水生小蟹，跳水必须满分水花！","哗啦跃出水面，视野一下子宽了！","横着也能翻跟头，厉害吧！","一二三，横着三连跳踩浪花！","看我扎进深水区，找找沉船宝！","迎着海风跃浪，顺便瞄一眼远方！"],"land":["八条腿同时落地，稳如礁石！","甩甩壳上的水珠，别弄湿屏幕！","先举镜看看，这附近有宝藏吗？","落地送你一枚刚捡的小贝壳！","虽然横着走，落点可从不偏！","抖干海水，镜片擦得锃亮！"],"hide":["扑通潜进水边，舍不得上岸。","留只大钳子钩着边，别丢下我！","再瞄一眼，你藏的糖果在哪儿？","在水底吐个泡泡，提醒你叫我！","海底有点黑，还是你这儿亮堂。","一按F3，我立刻浮出水面！"],"reunion":["哗啦跃出水，喷出一道小彩虹！","看！刚捞到的大宝石献给你！","哒哒哒横着扑来，抱住你指尖！","望远镜锁定你，今天最棒的宝藏！","水花漫天飞，小螃蟹满血归来！","这颗亮晶晶归你，我只要你陪！","横行霸道地冲进你的视线里！","寻宝小队集合，准备搜索全屏！"],"wear":["新壳比红珊瑚还要亮眼呢！","戴上新装备，寻宝气场两米八！","望远镜和这身行头绝配吧？","横着走也要走出大明星的架势！"]},"motion":{"fx":"gem","water":true,"tip":50,"vibe":"bold","tempo":1.1,"amp":1.15,"limb":"reach","tricks":[["act","gem"],["dash","gems"],["dive","splash"],["pounce","foam"]],"jumps":["dive","breach","flip","hop3"],"hide":"dive","reunion":"splash"}},"F4":{"actor":["通往星夜的折叠门","吱呀一折，门后整片星空都为你亮起！","#283b82","虚掩小门扉 门缝漏星光 轻晃铜门环 弯腰邀入座","门板轻开合 门后星云转 门框泛微光 静候谢幕钟","门环叮当响 敞开送晚风 撒出许愿星 门扉暖融融","推门绽放星夜 旋转打开星门 关门谢幕撒花 折门穿梭星河","吱呀连折三下 星云涌出门框 门铃奏出和弦 飞出流星雨","乘星风缓降 后空翻合页 折叠门滑翔 推门冲星海","门框晃悠悠 漏出一串星 门板随风摆 门环叮当飞","门槛稳落地 合门收星幕 轻响关门声 亮起门牌灯","闪现留门缝 回头关星灯 门框扒边角 折进夜幕里","门缝露星眼 翘起铜门环 探出半扇门 漏出一束星","星门旋开来 撒下欢迎星 折扇般迎客 谢幕又开场"],"dialogue":{"pat":["轻敲三下门环，星光就来开门啦！","推开一条缝，吹吹银河的晚风吧。","门框一颤，抖落好多许愿星呢！","别看我是木门，被你摸得暖烘烘。","叮当！谁在敲通往星空的门呀？","这阵星风，带着淡淡的夜色香。"],"trick":["吱呀一折，整片星空都送给你！","门扉旋转，开启神秘的星际通道！","谢幕啦，穿过这扇门吧！","折起门板，一秒跨过半条星河！","今晚的月亮，正好挂在门框中央。","转一圈，门后又换了一片星座！","啪嗒关门，用满天彩带完美谢幕！","按下F4，随时为疲惫的一天落幕。"],"combo":["吱呀吱呀，门折得都要飞起来！","哇，整片星云顺着门框涌出来啦！","门铃叮叮咚，奏出一段夜曲呢。","好多流星从门后嗖嗖飞出去了！","连敲三下，是在催下一场演出吗？","别挤别挤，星星排好队出门！"],"jump":["借着星夜的微风，轻轻落下来。","合页翻个跟头，门把手都转亮了！","半折门板当翅膀，在夜空滑翔！","推开门扉，直奔最亮的那颗星！","像落下一张星空明信片，轻飘飘。","后空翻一圈，把星尘甩成光圈！"],"land":["门槛稳稳落定，这儿也能建星门！","轻轻合上门，把星空先藏进怀里。","咔哒一声，今天的工作圆满落幕！","门牌小灯亮起，欢迎随时光临！","落地零震动，门后的星星没晃散！","收好星幕，留一盏小门灯陪你。"],"hide":["给你留条发光的门缝，随时回来。","门后星星舍不得熄，一直亮着呢。","扒着边框不肯关，再看你一眼！","悄悄折进夜幕里，在门后等你。","星光门永不上锁，推一下就开！","谢幕只是中场休息，别走太远哦。"],"reunion":["星门旋开，新的一幕为你开场！","满门星光倾泻而出，全部送你！","门扉像折扇般展开，贵宾请进！","谢幕之后，是最期待的返场时间！","吱呀！门后的银河一直在等你呢！","接住这把星辉，今天也要闪闪发光！","推开这扇门，所有烦恼留在昨天！","灯光就位，我们的新故事开始啦！"],"wear":["门框镶上新花边，像不像星际拱门？","这配色衬得门后的银河更深邃了！","穿这么华丽，必须办场首映礼！","连门环都跟着闪闪发亮啦！"]},"motion":{"fx":"portal","water":false,"tip":-60,"vibe":"grace","tempo":0.9,"amp":1.05,"limb":"lean","tricks":[["act","portal"],["spin","star"],["slam","confetti"],["shrink","rainbow"]],"jumps":["float","backflip","glide","rocket"],"hide":"blink","reunion":"twirl"}},"F5":{"actor":["爱掀新浪的泉龙","尾鳍一转，我就能把陈旧念头都冲成新水花。","#12667a","尾鳍画圈 竖起水冠 嗅闻水汽 摆尾引流","浮水吐泡 甩干水珠 盘尾小憩 轻拍浪花","蹭手降温 顶起水珠 盘尾绕腕 甩尾溅雾","盘旋腾跃翻浪 尾鳍绕箭转圈 贴面冲浪滑行 尾拍清泉溅珠","连甩三尾水花 龙头喷出细雾 鳞片抖落水滴 绕成双圆水涡","跃浪破水而出 螺旋甩尾升空 扎入云海跳水 踩浪踏水滑翔","扭身甩出小浪 尾鳍勾住指尖 鼓腮吐出连泡 盘成小水圈","落水激起白沫 甩尾抖净旧尘 踩浪稳稳刹车 顶起清泉水冠","潜入池边不走 回望留下水纹 尾鳍勾住岸沿 吐泡悄悄留恋","龙角先冒水面 鼻尖顶出小泡 探头看潮汐 尾尖箭头露角","破浪扑来溅水 甩尾喷出小虹 转圈卷起新潮 衔来清泉露珠"],"dialogue":{"pat":["掌心有点热，给你降降温。","接住，刚凝好的清泉珠！","尾鳍圈住你，就不算跑掉。","凉丝丝的水雾，清醒了吗？","挨着泉水，指尖会变轻快。","头顶这颗水珠亮不亮？"],"trick":["清泉转一圈，焕然一新！","看我的尾巴，标准刷新箭头。","贴着桌面冲浪，旧灰全冲走！","啪地拍出浪花，页面醒了吧？","卡顿了？让我翻个新浪头！","尾尖画满一圈，万物重开。","借道滑过去，顺手洗把脸。","水花落定，烦恼也沉底啦。"],"combo":["一甩二甩三甩，水花三连发！","连按F5，龙须都要喷雾了。","哗啦啦，鳞片抖出满地雨。","转太快啦，卷出双水涡咯。","别急别急，新浪已经在路上！","喷点水汽，屏幕润一润。"],"jump":["哗——迎着风破浪起跳！","尾巴拧成螺旋桨，上天咯！","看准云缝，标准水龙跳水！","借着水雾滑翔，脚底生风。","跃出水面那刻，世界最亮！","边转边飞，水珠甩成流星。"],"land":["噗通！白沫里全是好心情。","甩干尾鳍，旧尘一点不留。","浪尖刹住，水花都没洒歪！","站稳了，看我新顶的水冠。","落地溅起小水潭，刚够洗爪。","抖一抖，把昨天的闷热甩掉。"],"hide":["潜到边沿下，耳朵还听着你。","水面那圈涟漪，是我在回头。","尾鳍勾住岸边，舍不得沉底。","咕噜吐个泡，提醒你别忘我。","水下太安静，真想再探个头。","留一道水痕，等你敲F5。"],"reunion":["哗啦！一头撞进你手心！","快看，水雾里架起小彩虹啦！","转个大圈，把好天气卷来！","给你衔来最新鲜的晨露珠。","水花溅到袖口？那是欢迎礼！","阳光刚好，再甩一道彩虹！","憋太久了，浪花都要翻倍！","先喝口清泉，咱们接着忙。"],"wear":["换身行头，连水纹都变时髦。","新配饰可别被浪花冲歪了。","水珠挂在上面，像镶了碎钻！","嗯，今天也是最清爽的龙。"]},"motion":{"fx":"splash","water":true,"tip":-45,"vibe":"bouncy","tempo":1.1,"amp":1.15,"limb":"wave","tricks":[["act","splash"],["spin","foam"],["dash","ring"],["dive","drop"]],"jumps":["breach","spin","dive","glide"],"hide":"dive","reunion":"splash"}},"F6":{"actor":["闲不住的弹簧靴","脚底装了双弹簧，我最擅长直接跳到下一处！","#b84318","鞋尖朝前 压低弹簧 跺脚热身 靴筒探看","单脚颠晃 拧紧弹簧 理顺鞋带 轻叩鞋跟","蹭亮靴面 弹簧轻颤 鞋带打结 跺脚撒欢","双簧交替腾跃 蓄力高弹空翻 原地三连弹跳 飞靴横冲直撞","咚咚咚连踩三下 弹簧拧成麻花 鞋跟敲出火星 左右靴互踩","双簧前空翻 火箭冲天起跳 三级连跳跨栏 踩风滑翔落脚","弹簧拉长晃悠 双靴空中空蹬 鞋带随风乱飘 靴底朝天抗议","咚地压扁回弹 鞋底印出花纹 稳稳单脚定住 抖掉靴筒灰尘","鞋尖勾住桌沿 弹簧缩成小团 偷偷露半截带 回头跺脚不舍","先探左靴鞋尖 弹簧伸长张望 鞋带晃出边沿 靴跟卡边露角","咚咚连跳扑来 绕场踩出鼓点 双靴空中击掌 献上新鞋带"],"dialogue":{"pat":["靴面擦这么亮，能照出弹簧！","别挠鞋底，弹簧会笑出声的。","帮我把鞋带系成蝴蝶结吧！","开心得忍不住多跺两脚。","新打的鞋油，滑溜溜的！","嗡嗡震起来了，随时能起飞。"],"trick":["咚的一声，跳向下一处！","压到底再松手，翻过山头！","一二三连弹，地面都在颤！","F6直达，中间栏杆全跨过去。","左脚踩右脚，永远不会停。","这记空翻，鞋底都没沾灰！","越弹越高，天花板当心点！","目标在那边？一脚踹过去！"],"combo":["咚咚咚！敲门还是切焦点？","哎哟，弹簧快拧成麻花啦！","鞋跟碰出火星，自带音效！","左靴踩右靴，自己跟自己抢道。","三连踩，节奏比鼓手还稳。","松开我，马上弹回原形！"],"jump":["呼！双靴齐发，前空翻起飞！","弹簧当火箭，直冲地址栏！","一步两步三步，跨栏冠军！","靴口兜着风，滑过去真省力。","空中转个圈，鞋带都没散！","后劲太足，差点飞出屏幕！"],"land":["咚——压扁再弹起，完美缓冲！","落地印个鞋印，算我打卡了。","单脚定格，晃都不晃一下。","抖抖靴筒，把路上的沙倒出来。","回弹这一下，刚好站直腰。","防滑纹路深，再滑也不怕！"],"hide":["鞋尖勾住边沿，再多赖一秒。","把弹簧缩紧，免得占你地方。","留半截鞋带在外面，好找我。","咚地轻跺一下，算作道别。","其实我还想跳回你手边呢。","缩进角落里，随时准备弹出来。"],"reunion":["咚咚咚！弹簧靴全速扑到！","踢踏踢踏，先踩一段欢迎舞！","左靴右靴空中碰个头，太开心！","刚换的红鞋带，喜庆不？","憋在边里好久，终于能蹦啦！","每踩一格，都是想你的节奏。","拉我出来这下，弹得真痛快！","下次要跳去哪，我先探路！"],"wear":["换新装，连鞋跟都精神多了！","这配色配我的红弹簧，绝配。","走两步瞧瞧，风声都带劲！","可别把新装饰震掉下来呀。"]},"motion":{"fx":"ring","water":false,"tip":40,"vibe":"bouncy","tempo":1.25,"amp":1.2,"limb":"lift","tricks":[["act","ring"],["leap","spark"],["bounce","dust"],["dash","bolt"]],"jumps":["flip","rocket","hop3","glide"],"hide":"cling","reunion":"bounce"}},"F7":{"actor":["火眼金睛校对雀","羽尖蘸着墨水，我飞过哪一行，哪一行就整整齐齐。","#274e82","歪头审字 轻啄标点 展翅对齐 竖起羽冠","理顺羽笔 轻蘸墨水 抖落纸屑 轻点行距","顺顺羽冠 轻啄指腹 蹭蹭墨渍 收翅乖巧","挥羽飞笔批阅 振翅画钩圈点 贴行疾飞扫错 轻点句号定稿","连啄三个错字 翅尖甩出红勾 羽毛炸成小扇 嘴里叼满标点","振翅滑翔审稿 后空翻躲墨点 螺旋升空看全篇 轻盈缓降落行","扑棱翅膀抗议 羽笔空中乱画 抓紧墨水瓶 尾羽扫过指缝","轻落句号之上 收拢羽笔行礼 擦净爪尖墨水 满意点头合卷","收翅钻进页边 羽尖留下红批 回头再看错字 叼着句号不走","小喙探出页眉 羽冠轻轻晃动 眯眼查对行尾 羽笔尾尖露角","振翅飞扑肩头 绕稿欢快盘旋 衔来满分红花 抖羽撒落信笺"],"dialogue":{"pat":["摸头可以，别把羽笔弄分叉啦。","轻轻啄一下，算给你盖个阅章。","小心，翅尖还沾着一点蓝墨水。","收好翅膀，乖乖听你念下一段。","羽毛理顺了，写字才更流畅。","你指尖没沾墨，真干净。"],"trick":["这页字句全都妥帖啦！","好句子，翅尖给它画个红圈！","抓到一个小错字，马上改掉。","句号落稳，整段立刻顺眼多了。","按F7唤我，错字休想溜过！","波浪红线全消掉，通篇舒坦。","行距借我飞一趟，扫净毛刺。","标点归位，呼吸都匀称了。"],"combo":["哒哒哒，连啄三个同音错字！","对勾甩太急，差点飞出纸面。","稿子太长，羽毛都炸毛啦。","唔，嘴里塞满逗号和引号了！","这几个字老爱凑一起捣乱。","红勾打完，心头一块石头落地。"],"jump":["展翅滑过整页，一眼看清结构。","险些踩进墨团，赶紧后空翻！","飞高些，才能看清段落高低。","轻轻落下来，不惊动一个标点。","顺着风读过去，语感真好。","墨水滴真调皮，幸好我闪得快。"],"land":["正好踩在句号上，稳当！","批阅完毕，收起羽笔向你行礼。","在草稿纸上蹭干净小爪子。","零错字，可以放心合上卷子啦。","这个句号画得圆，站着真舒服。","字迹清清爽爽，我也体面落脚。"],"hide":["缩进页边距，安静陪你改稿。","留个小红勾在边上，有事叫我。","总觉得那行还有个逗号要查。","先叼着句号等你，不舍得合卷。","页边有点窄，但能看见你就好。","墨水还没干，我再守一会儿。"],"reunion":["扑棱一声飞回你肩头报到！","绕着文稿飞两圈，今天写得真棒！","给你衔来一朵全对小红花！","抖抖翅膀，撒出一叠好词句。","等你好久，羽笔都快干透了。","又写新段落啦？快让我瞧瞧！","这一篇一字不差，值得嘉奖！","新纸铺好，咱们继续写下去。"],"wear":["换上新装，像不像皇家史官？","羽冠配这身，批注都更有威严。","只要不蹭到墨汁，怎么穿都好看！","连小爪子都显得格外文雅呢。"]},"motion":{"fx":"letter","water":false,"tip":-35,"vibe":"grace","tempo":1.0,"amp":0.95,"limb":"beat","tricks":[["act","letter"],["hover","letters"],["dash","spark"],["sway","crumb"]],"jumps":["glide","backflip","spin","float"],"hide":"peek","reunion":"parade"}},"F8":{"actor":["爱留白的双柱琴","两根琴柱并肩而立，专门在旋律忙乱时给你歇半拍。","#4b346e","竖琴调音 轻拨单弦 屏息听拍 并柱待奏","余音轻颤 抚平琴弦 默数拍子 靠柱打盹","轻拨回响 琴柱微温 拨出和弦 贴柱安神","双槌齐敲定音 悬空休止定格 轻旋琴身扬音 蓄力重拍落槌","连敲三记定音 琴弦嗡嗡齐鸣 音符跳出琴箱 双柱震出波纹","踩着音阶螺旋 缓降如慢板 轻跃翻越五线 蓄力重落定拍","琴弦拉出滑音 双柱晃荡碰撞 抱着琴槌摇摆 音符一路漏掉","落成完美休止 琴柱稳稳对齐 余音缓缓收尾 轻叩木箱回甘","滑入乐谱边栏 留下一记休止 回头轻拨一弦 并柱悄然守候","左柱先探谱边 琴槌偷偷敲节 侧耳听风拍 琴顶雕花露角","并柱齐奏迎宾 音符绕身漫舞 转圈撒出金音 敲出欢快前奏"],"dialogue":{"pat":["嗡——指尖一碰，木箱就唱歌。","摸久了，两根琴柱都暖乎乎的。","顺手拨出个大三和弦，好听吗？","心跳乱了的话，靠着我听慢拍。","这声余音拉得很长，别急着切。","松香和木头的味道，很安心吧。"],"trick":["嘘，歇半拍！","声音停在半空，比响着更动人。","转个身，让后排也听见泛音。","咚——这一记定音，全曲都稳了。","双柱并齐，现在是你的安静时间。","F8一落，连时钟都放轻脚步。","余韵绕梁，风也跟着打拍子。","重拍之后，才好接下一段高潮。"],"combo":["当当当！三拍急板，谁在催场？","全弦一起共鸣，桌角都在哼歌。","音符被震出来啦，满屋乱蹦！","双柱抖出声波，空气软绵绵的。","慢点敲，休止符快变成连音了。","这下和声真饱满，耳朵有福了。"],"jump":["顺着音阶旋上去，高音稳稳的！","像一段慢板，飘飘悠悠落下来。","翻过五线谱，换个调子继续弹。","咚地落定，刚好卡在第一拍！","每个音高都踩准，一分不差。","降落时记得屏住气，别惊散余音。"],"land":["双柱站定，刚好是一个全休止。","两根柱子齐刷刷，强迫症都舒心。","最后一丝颤音收进木箱里了。","叩叩两声，木头里还留着甜味。","歇够这一拍，再继续往前走吧。","音准没跑偏，还是原来的好声音。"],"hide":["退到谱边去，留一段安静给你。","画个休止符在边沿，代表我想你。","临走轻拨一弦，余音替我陪着。","并拢琴柱等在边里，随时能续奏。","没有你的节拍，这边冷清得很。","这半拍休止，等你想我时再续。"],"reunion":["双柱齐鸣！欢迎你回到演奏席！","快听，整串音符都在围着你转圈！","撒一把金色音符，庆祝重逢！","叮叮咚咚，快乐的前奏响起来啦！","等你按下继续，旋律等好久了。","今天不歇拍，咱们弹个痛快！","每颗音符都在喊：终于见到你！","新乐章第一小节，由我来起头！"],"wear":["换上新衣，像赴音乐厅的晚宴。","这装饰真雅致，敲琴都更轻手。","只要不挡住琴弦，怎么打扮都好。","连音色听起来都贵气了几分。"]},"motion":{"fx":"note","water":false,"tip":25,"vibe":"chill","tempo":0.8,"amp":0.85,"limb":"lean","tricks":[["act","note"],["hover","ring"],["spin","spark"],["slam","heart"]],"jumps":["spin","float","flip","slam"],"hide":"peek","reunion":"twirl"}},"F9":{"actor":["爱拉大幕的剧场灵","只要拉动我的丝绒拉绳，小小舞台立刻亮灯开场！","#8f1d30","整理幕褶 试拉绳结 探灯照场 踮脚报幕","抚平丝绒 擦亮脚灯 轻哼序曲 绕绳打转","披上幕角 欢喜转圈 鞠躬致意 扯绳撒花","拉绳揭幕亮灯 旋身甩开红幕 跃起拉亮顶灯 卷幕翻滚谢幕","连拉三下灯绳 彩纸爆满舞台 红幕鼓成气球 脚灯闪成星海","拉绳高跃空翻 展开幕布滑翔 螺旋卷幕升空 踩着彩带连跳","抓紧拉绳不撒 丝绒拖出长尾 悬空挥手报幕 兜着风打转","红幕唰地垂落 稳稳站上C位 脚灯咔嚓全亮 优雅单膝谢幕","拉拢幕布躲藏 留条幕缝偷看 攥着绳头不放 留盏脚灯等你","幕缝钻出小脸 拉绳晃出边沿 探出聚光灯头 红丝绒垂一角","唰地拉满大幕 撒出漫天彩纸 飞扑上台拥抱 亮灯奏响彩排"],"dialogue":{"pat":["红丝绒软不软？分你一角披着。","被后台夸奖啦，转个圈庆祝！","谢谢贵宾捧场，给你鞠个大躬！","一扯绳就下彩纸雨，逗你笑！","这匹天鹅绒，摸起来最暖和了。","转起来的时候，幕摆像一朵玫瑰！"],"trick":["就要开场啦！","唰——红幕拉开，好戏正式登场！","啪！聚光灯正好打在你头顶！","演完收工，卷着幕布滚一圈谢幕。","按下F9，灯光、音乐、幕布全到位！","舞台再小，揭幕那刻也闪闪发光。","全员就位，主角就是你呀！","掌声别停，我还能再来个安可！"],"combo":["拉拉拉！舞台灯闪成迪斯科啦！","砰砰砰，彩纸炮提前全放光咯！","风太大，红幕鼓成大热气球了！","一排脚灯眨呀眨，比银河还亮。","慢点扯绳，幕布滑轮冒烟啦！","满地金箔彩纸，扫都扫不过来。"],"jump":["抓紧灯绳，空中来个高难度空翻！","红幕当披风，从二楼包厢滑下来！","丝绒卷成龙卷风，原地起飞咯！","踩着飘带三连跳，轻飘飘的！","后台杂技组都没我翻得稳当！","兜满舞台风，降落在观众席前。"],"land":["唰地垂落站定，幕褶一丝不乱！","正中聚光灯下，完美C位着陆！","咔嚓一响，脚灯全亮，请看我！","单膝落地，给今天的掌声回礼。","幕布落得干脆，气氛刚好留住。","舞台中心永远留给最亮的星。"],"hide":["幕布先拉拢一半，眼睛还盯着你。","只留一条小缝，舍不得全拉上。","攥紧幕绳，你一拉我就出来。","后台留一盏小灯，免得你摸黑。","散场了也不想走，再陪会儿吧。","透着幕缝看你，像在等下一场戏。"],"reunion":["唰啦——大幕重开，主角回来了！","撒一把彩纸雨，欢迎重返舞台！","顾不上报幕啦，先扑进你怀里！","全场亮灯，专为你准备的加演！","等这一刻好久了，幕布都抖起来！","今日头号贵宾驾到，礼花管够！","终于把你盼回观众席第一排！","幕后都准备妥当，马上开演！"],"wear":["这身戏服配红丝绒，太耀眼啦！","新造型一上台，票房肯定爆满。","在后台照了三遍镜子，真精神！","连幕布都想多蹭两下我的新装。"]},"motion":{"fx":"confetti","water":false,"tip":-50,"vibe":"bold","tempo":1.1,"amp":1.15,"limb":"reach","tricks":[["act","confetti"],["spin","rope"],["leap","spark"],["roll","star"]],"jumps":["backflip","glide","spin","hop3"],"hide":"cling","reunion":"parade"}},"F10":{"actor":["嘘声系的铜管乐手","我把丝带系在喇叭口，只吹刚刚好听见的音。","#274c6b","竖耳听拍 丝带轻晃 铜号瞄准 嘘声示意","轻拭号嘴 整理丝结 垫脚稳息 默数节拍","轻点头冠 贴腮蹭暖 丝带缠指 捂嘴偷乐","鼓腮轻吹弱音 垫步轻旋收尾 飘音悬停半拍 贴地滑步消音","连点弱音符 铜号轻颤抖 丝结抖散花 捂口憋气笑","乘音符缓降 轻盈后空翻 旋身吹长音 三段垫步跳","拎着号柄晃 丝带迎风飘 捂紧喇叭口 悬空打节拍","垫脚无声落 丝带轻扑面 铜号稳住身 收气行礼毕","扒边留半拍 偷看怕吵醒 卷起号角躲 轻声退入幕","号口露半边 丝带探风声 竖起小指嘘 铜管斜角瞄","解开半个结 欢快转圈吹 碎音撒满桌 举号迎大驾"],"dialogue":{"pat":["头顶别敲，会走音的。","脸颊还鼓着呢，软不软？","丝带缠住你的指尖啦。","嘘，被你逗笑会漏气！","按F10能静音，可我想听你夸。","贴着掌心，铜号都变暖了。"],"trick":["嘘，这一小节轻点吹。","转半圈，把尾音收进袖口。","音符悬在半空，像小气泡。","滑过键盘，连风声都静音。","丝带打个结，高音变耳语。","旋身收号，刚好踩在休止符。","借半拍留白，飘一会儿。","贴桌急停，只扬起一片花瓣。"],"combo":["嗒嗒嗒，三连弱音符！","别连戳，铜号要抖成颤音了！","哎呀，蝴蝶结差点抖散！","憋住气，不许笑出声——","三下太快，F10差点失灵。","号嘴震得鼻尖痒痒的。"],"jump":["乘着长音，慢慢飘下去。","后空翻时，丝带差点盖住眼！","旋一圈，吹个圆圆的滑音。","一、二、三，轻踏三格。","像羽毛落在五线谱上。","翻过去也不响半点声音。"],"land":["踮脚落地，分贝零点一。","丝带飘回来亲了下鼻尖。","铜号稳稳接住这口气。","呼……演出结束，鞠躬！","没吵醒桌上的小灰尘吧？","绸带说它想先喘口气。"],"hide":["只留半拍在边边，别赶我。","我躲好啦，不会吵你干活。","号口卷进阴影，还是想看你。","轻手轻脚退下，随时叫我。","抓着边沿，等下一个小节。","需要安静时，就喊F10。"],"reunion":["解开半个结，为你吹首晴天！","转圈奏响欢迎小序曲！","音符憋太久，全撒出来啦！","举起铜号，专程来接你。","刚才那一小节，终于轮到我！","丝带跟着节拍转成风车啦。","叮咚叮咚，开心不用静音！","想听什么调，我马上起音。"],"wear":["新丝带配铜号，声音更柔了。","换身行头，今天吹华尔兹。","颜色挺衬这把老铜管吧？","照照镜子，连弱音器都亮了。"]},"motion":{"fx":"note","water":false,"tip":-40,"vibe":"shy","tempo":0.9,"amp":0.85,"limb":"beat","tricks":[["act","note"],["spin","ring"],["hover","bubble"],["dash","petal"]],"jumps":["float","backflip","spin","hop3"],"hide":"peek","reunion":"twirl"}},"F11":{"actor":["热爱拉满的杂技小丑","一按全屏我就起跳，用双手双脚撑住四个角！","#b03052","垫步热身 比划四角 歪帽眨眼 伸懒腰量","原地小颠 甩动彩袖 揉揉鞋尖 晃头响铃","歪帽迎摸 仰脸嘻笑 彩球鼻蹭 翻个跟头","腾空四肢撑角 凌空前扑抢角 缩身瞬移换位 滚球彩带漫天","连抖弹簧鞋 红鼻头狂闪 铃铛晃成串 手脚齐抽筋","火箭冲向顶角 帅气前空翻 滑翔拉满屏 踩空连跳三","四肢张开飘 揪着帽铃晃 空中劈个叉 蹬腿找支点","劈叉稳落地 弹簧鞋回弹 甩手擦把汗 单膝行谢礼","扒紧屏幕角 缩成小彩球 蹬腿赖着走 顺边滚进去","彩帽露铃铛 手指勾边框 探出红鼻头 翘脚钩边角","一个飞扑出来 彩纸炸满屏 翻滚迎主角 撑角大欢呼"],"dialogue":{"pat":["小心帽顶，铃铛会响哦！","哈哈，痒得要撑不住角了！","红鼻子软绵绵的，按一下？","高兴过头，先翻个跟头！","再揉就要把彩帽揉歪啦。","笑出声算不算彩蛋演出？"],"trick":["再伸一点就够到了！","左边归手，右边归脚，稳！","咻一下换个对角线撑着！","彩带滚一圈，画框亮起来！","F11启动，四角由我包办！","扑住右上角，差点滑下去！","缩成一颗球，闪到对面去。","把无聊的边框滚成彩虹吧。"],"combo":["弹簧鞋停不下来啦，蹦蹦！","红鼻子闪成信号灯了喂！","叮铃哐啷，全身铃铛大合唱！","慢点点，左腿右臂要打结！","三连点是加场马戏吗？","鼻子都要按扁成煎饼啦。"],"jump":["火箭起飞，直冲左上角！","空中翻一圈，看准窗框！","张开彩袖，滑翔拉满屏幕！","一二三，踩着像素点跳！","这高度绝对够得着全屏！","前空翻落地，刚好卡进角！"],"land":["完美劈叉，差点拉断裤腿！","弹簧鞋duang了两下才停。","呼，撑大画面可真费腰。","谢幕！今晚票房全归你！","稳稳落回键盘舞台中央。","鞋跟还在颤，再跳一轮？"],"hide":["扒住边边，这里也能撑！","缩成小丑球，留个角落给我。","脚尖还勾着边框呢，舍不得。","滚进去歇歇腰，马上出来。","屏幕缩小时，我也跟着缩。","别忘了我还在角上等你哦。"],"reunion":["接住！全屏小丑飞扑登场！","啪！彩纸替我撒完欢迎礼！","翻两个跟头，立马精神百倍！","四角重新归位，舞台拉满！","一拉我就弹出来，超准时！","今天也要把快乐撑到最大！","在边里憋坏了，快看我杂技！","F11就位，随时帮你放大世界！"],"wear":["新领结够不够抢镜？","换双亮色鞋，跳得更远！","这套配全屏舞台绝配吧！","铃铛擦亮了，准备上场。"]},"motion":{"fx":"confetti","water":false,"tip":65,"vibe":"bouncy","tempo":1.25,"amp":1.2,"limb":"reach","tricks":[["act","confetti"],["pounce","star"],["shrink","portal"],["roll","rainbow"]],"jumps":["rocket","flip","glide","hop3"],"hide":"cling","reunion":"pounce"}},"F12":{"actor":["痴迷寻宝的晶洞矿工","我背着小矿镐敲开石头，专找藏在里面的紫水晶。","#593878","举灯照亮 敲岩试音 眯眼寻矿 扛镐敬礼","擦拭矿灯 轻颠矿镐 抖落石粉 端详晶簇","头盔亮灯 敲石送晶 蹭掉灰尘 眯眼乐呵","挥镐敲开晶簇 重锤震裂岩层 旋镐飞溅星屑 跃步掘金闪现","连敲三声脆 头灯闪紫光 矿镐震麻手 碎石蹦满地","高举矿镐重落 空中后空翻 螺旋钻空飞 三段跳越矿","死抱紫晶块 晃动矿灯绳 悬空挥小镐 脚蹬空气墙","矿靴踏实落 晶簇叮当响 拍灰整头盔 亮出战利品","扛镐倒退走 扒着岩缝看 抱紧晶石躲 钻进矿洞歇","头灯先探光 镐尖勾岩边 探出紫晶角 扬镐打招呼","捧出整块晶 欢呼跳三下 矿灯闪虹光 献宝扑过来"],"dialogue":{"pat":["安全帽一碰，头灯更亮啦！","别急，这块石头里真有货。","帮我拍拍灰，刚从矿洞出来。","嘿嘿，比挖到特大晶簇还甜！","帽檐敲响当，今天运气好！","摸摸石头，听听里面回声。"],"trick":["猜猜里面藏着什么？","蓄力一镐，看岩层裂开！","转着圈劈石，星屑四处飞！","跃起寻脉，紫光冒出来啦！","叮！一层层紫水晶亮了！","这一锤下去，准是宝石矿！","镐风带火花，连石皮都闪！","按F12就像打开秘密晶洞！"],"combo":["叮叮叮，三镐敲出共鸣音！","头灯闪得像紫水晶迪斯科！","哎哟，震得虎口麻麻的。","石屑蹦得像爆米花一样！","连敲三下，这石壳真硬啊。","灯芯晃呀晃，矿洞亮堂堂！"],"jump":["举镐砸下来，开出一条矿脉！","后空翻避开落石，帅吧？","螺旋起跳，顺便钻个探孔！","踩着三块晶石往上蹦！","重重落地，震醒沉睡的水晶！","翻身一跃，矿兜差点倒空！"],"land":["矿靴踩稳，地板够结实！","背篓里的水晶叮铃响。","咳咳，拍掉一身岩石粉。","看，刚出炉的紫晶标本！","安全着陆，矿灯没摔灭。","石头撞一起，唱起清脆歌。"],"hide":["矿镐钩着边，不想收工呀。","从石缝偷看你，随时叫我挖。","抱着半块紫晶，先退回洞口。","钻进坑道啦，留盏灯给你。","刚摸到矿脉呢，真舍不得走。","想看晶洞秘密，再点F12。"],"reunion":["快看，整簇紫水晶给你挖来了！","找到宝贝，高兴得连蹦带跳！","头灯调最亮，照见你真好！","把最透亮那块留给你当礼物！","刚刚敲开的那块，比拳头还大！","一听你叫我，矿镐自己飞出来！","紫光映在脸上，像过节一样！","新矿道挖通啦，快来看看！"],"wear":["新矿工服耐脏又闪亮！","这顶帽子配紫水晶正合适。","背上新行囊，能装双倍矿石。","连矿镐柄都擦得锃亮！"]},"motion":{"fx":"gems","water":false,"tip":-50,"vibe":"bold","tempo":1.0,"amp":1.05,"limb":"beat","tricks":[["act","gems"],["slam","gem"],["spin","spark"],["leap","star"]],"jumps":["slam","backflip","spin","hop3"],"hide":"peek","reunion":"parade"}},"F13":{"actor":["爱抓瞬间的复古相机","我展开风箱对好焦，用闪光灯留住你笑的那一秒。","#333a45","展开风箱 擦拭镜头 调好焦距 举灯对准","风箱轻吸 拨动光圈 卷动胶片 闪灯蓄电","拨快门钮 擦亮镜片 风箱缩伸 闪灯眨眼","展箱闪光留影 贴地连拍冲刺 旋拧手动对焦 摇摆长曝留光","连按三快门 闪灯连环亮 胶卷哗啦转 镜头急对焦","高空俯拍跳 后空翻抓拍 滑翔追风景 轻飘慢快门","拎着背带晃 风箱拉长短 镜头乱找焦 死守取景框","三脚架稳落 收回折叠箱 吐出相纸摇 亮灯示成片","风箱折叠缩 镜头偷瞄边 卷好胶片退 闪现进暗房","镜头探半圆 闪灯翘一角 风箱伸探头 背带勾边角","咔嚓迎大驾 相纸撒成雨 绕圈抓笑脸 闪灯亮全场"],"dialogue":{"pat":["别乱按快门，胶卷很贵的！","镜片擦干净，拍你才更清。","风箱一呼一吸，像打呼噜。","闪光灯被摸得害羞闪了下。","快门钮按下去，手感不错吧？","擦掉指纹，光圈立刻通透。"],"trick":["看这里，咔嚓！","高速连拍，一个表情不漏！","拧一圈对焦环，画面清晰啦！","慢快门摇一摇，拉出光轨！","风箱弹开，闪光灯照亮瞬间！","追焦冲刺，定格最帅一帧！","景深调好了，主角只有你。","把发光的轨迹全部留进底片。"],"combo":["咔嚓咔嚓咔嚓，三连拍完成！","闪光灯充不过来电啦！","胶卷哗啦卷到底，该换卷了！","镜头前后伸缩，忙着对焦呢！","F13连击，底片要冒烟啦。","眼前全是白花花的星点！"],"jump":["前空翻俯拍，构图一百分！","后空翻抓拍你的仰角笑脸！","滑翔跟拍，比无人机还稳！","慢快门缓降，拍一张全景。","翻身按快门，角度超绝！","倒着飞也能把焦点锁死！"],"land":["三脚架站稳，绝不手抖！","收起风箱，像合上小风琴。","甩甩相纸，画面慢慢显影啦！","叮，今日最佳照片已存好！","落地防抖开启，稳如磐石。","咔哒折好，等待下一次抓拍。"],"hide":["风箱折一半，还想多拍两张。","镜头偷留一丝缝，盯着你呢。","先回暗房洗照片，马上回来。","咻地躲进黑布里，别忘了F13。","折叠起来好小，不占地方吧？","胶卷没拍完，舍不得收镜。"],"reunion":["咔嚓！刚好抓拍到你笑！","刚洗好的相纸全撒给你看！","转着圈拍三百六十度美颜！","闪光灯全开，欢迎主角回场！","等你好久，取景框都空啦。","这次换彩色胶卷，拍个够！","绕着你转，每面都好看！","暗房太闷，还是屏幕外亮堂！"],"wear":["换上新皮套，复古味十足！","这根真皮背带背着真舒服。","新涂装让老相机年轻十岁！","配个金色镜头盖，帅呆了。"]},"motion":{"fx":"spark","water":false,"tip":45,"vibe":"quirky","tempo":1.05,"amp":0.95,"limb":"lean","tricks":[["act","spark"],["dash","star"],["spin","ring"],["sway","bolt"]],"jumps":["flip","backflip","glide","float"],"hide":"blink","reunion":"twirl"}},"F14":{"actor":["爱讲故事的木轴信使","只要转动我的木轴，未完的故事就能接着往下读。","#6e4726","展开卷首 轻晃木轴 整理书签 翻找章节","慢转轴心 轻抚羊皮 抖落墨香 卷边轻摇","轻转木柄 纸面舒展 系绳打结 抖出彩笺","展卷续写新章 纸浪律动翻页 飞卷冲刺送达 卷身滚出彩字","木轴飞速转 纸页哗啦翻 墨点抖满天 绳结蹦出圈","展卷乘风滑 空中翻一页 螺旋卷纸飞 三连跳换章","攥紧两头轴 纸面鼓风帆 绳结随风甩 悬空读段落","木轴稳叩桌 纸卷平铺开 书签夹妥当 轻声合篇章","卷起留章尾 挂轴扒边看 滚筒缩边角 纸角探光亮","木轴露圆头 纸角卷出边 丝绳探头晃 书签露半截","哗啦全展开 飞扑递新章 彩字飘满桌 欢呼续前缘"],"dialogue":{"pat":["转转木轴，刚写到精彩处！","羊皮纸摸起来软乎乎的吧？","红绳打个结，替你记住这一页。","抖出几行小诗，送给你读。","木柄磨得光滑，转起来不卡。","纸面上还有淡淡松烟墨香呢。"],"trick":["上回读到哪儿啦？","纸浪一抖，故事接着往下翻！","卷起加急信，咻地送到手！","滚出整卷金句，接好啰！","转动F14木轴，续写新篇章！","羊皮纸跟着呼吸轻轻晃。","信使专送，绝不漏掉半句！","把好词好句全卷出来晒晒。"],"combo":["木轴转成风火轮，快翻页！","哗啦啦，一口气翻过十章！","墨点全飞出来跳舞啦！","绳结蹦开，差点散成一桌纸！","三连转太快，字都要看花啦。","停停，书签都飞去哪儿了？"],"jump":["展开当滑翔翼，乘风飞一程！","空中翻个页，顺便换场景！","卷成纸筒螺旋升天！","一章、两章、三章，连跳！","纸面兜住风，飘得真远。","翻面继续写，背面也能用！"],"land":["木轴轻叩桌面，哒的一声！","铺平纸面，一个褶皱都没有。","书签正好卡在最甜那一行。","这一节写完，先盖个印章。","稳稳落回案头，等待落笔。","纸卷听话地摊开在手边。"],"hide":["卷到这一段，先留个悬念。","木轴挂在边边，等你接着读。","咕噜卷进角落，舍不得合上。","纸角还透着光，随时展开。","故事没讲完，别让我等太久。","想看下回分解，就喊F14。"],"reunion":["哗啦展开！新一章等你读呢！","飞扑递上刚写好的续集！","字迹都跟着高兴得飘起来！","终于等到读者，故事复活啦！","木轴自己转起来欢迎你！","把最棒的结局放在这一卷！","墨香散开，今天写点开心的。","久等啦，我们从这里继续！"],"wear":["换根红丝绳，绑卷轴更神气！","新木轴带着淡淡檀木香。","镶金边的羊皮纸，够气派吧？","换身封面，像精装典藏版！"]},"motion":{"fx":"letters","water":false,"tip":-60,"vibe":"grace","tempo":0.95,"amp":0.9,"limb":"wave","tricks":[["act","letter"],["sway","letters"],["dash","plane"],["roll","confetti"]],"jumps":["glide","flip","spin","hop3"],"hide":"roll","reunion":"parade"}},"F15":{"actor":["嗜睡的计时小水獭","怀里抱紧小沙漏，沙落尽就和你打个盹。","#1d5a68","举壶看余沙 揉眼打哈欠 甩尾试水温 抱石靠过来","怀抱小沙漏 仰漂数沙粒 轻晃玻璃腰 鼻尖顶水泡","眯眼蹭掌心 抱壶缩成团 耳朵软塌塌 肚皮呼噜响","翻壶落沙入梦 晃沙催眠曲 仰浮抱壶滚 潜波捞沙漏","连拍三下壶 沙粒乱跳舞 困得直点头 吐出连串泡","抱壶扎猛子 枕云慢飘浮 仰面后空翻 破浪顶沙壶","死抱沙漏不放 尾巴拖水花 迷糊踩小水 爪子扒玻璃","仰躺垫沙枕 咕咚滚上岸 肚皮稳接壶 甩水盖小被","抱壶潜入边 留个沙漏尖 偷看你打盹 缩进芦苇窝","胡须探出水 玻璃反光闪 眯眼看指针 露半截獭尾","跃水扑进怀 顶着沙壶转 连打欢呼滚 举壶邀同眠"],"dialogue":{"pat":["呼……掌心比石头暖和。","沙漏夹在怀里不会碎啦。","耳尖被揉得暖烘烘的。","咕噜噜，肚皮当枕头吗？","再顺顺毛，F15要关机了。","缩成小獭球，刚好午睡。"],"trick":["最后三粒沙，落下就开睡！","沙沙沙，听这催眠小调。","咕嘟，在水面翻个懒腰。","差点漂走，水里捞回来了！","壶身一倒，梦境重新计时。","轻晃两下，困意漫过河岸。","抱着壶打滚，水花都变慢。","水底的沙漏居然更亮堂。"],"combo":["咚咚咚，别催沙漏加班嘛！","细沙全被震成小金雾了！","晃得脑袋一点一点的……","噗噜噗噜，一口气吹出梦泡。","敲三下玻璃，沙子会晕的。","沙粒蹦迪，我也想跟着睡。"],"jump":["抱紧沙漏，扑通扎进水里！","慢悠悠飘着，像朵懒云。","空中翻一圈，沙还没漏完。","哗啦破浪，水花里打个盹！","水底好安静，适合闭眼。","趁着飘浮，偷睡两秒钟。"],"land":["软沙当枕头，刚好躺平！","咕咚滚上岸，没摔着壶。","肚皮接住了，稳稳当当！","甩甩水珠，盖上小毛毯。","沙粒铺好了，一起打盹吧。","岸边晒晒毛，马上就发困。"],"hide":["水边有点凉，我先抱着壶躲躲。","沙漏尖露外面，好找我。","隔着水波偷看你有没有困。","躲进芦苇，留半边枕头给你。","舍不得游远，就在岸边泡着。","最后一粒沙掉完我就出来。"],"reunion":["哗啦！水獭连人带壶扑来啦！","顶着沙漏转圈，终于醒啦！","在岸边滚了三圈才刹住！","沙漏刚翻好，陪你再睡一轮！","刚睡醒就撞进你怀里啦。","壶里的沙都开心得发亮！","打滚撒欢，睡意全跑光啦。","按F15，把午睡时间续上吧。"],"wear":["新衣裳软乎乎，更想睡了。","换好睡袍，沙漏也亮一圈。","这套配我的水獭尾绝配！","暖暖和和，正好闭眼打盹。"]},"motion":{"fx":"bubble","water":true,"tip":-45,"vibe":"chill","tempo":0.75,"amp":0.85,"limb":"wave","tricks":[["act","dust"],["sway","cloud"],["roll","bubble"],["dive","splash"]],"jumps":["dive","float","backflip","breach"],"hide":"dive","reunion":"splash"}},"Left":{"actor":["冰原极速小海豹","尾鳍一摆就向左滑行，身后冰花亮晶晶。","#1b5e8a","伏冰向左瞄 拍鳍扬雪雾 伸颈嗅寒风 摆尾划冰痕","趴冰亮肚皮 摇鳍扇冰花 瞪圆黑眼睛 鼻尖顶雪粒","缩颈蹭冰霜 拍肚咚咚响 甩头抖雪沫 亮出小尾鳍","甩尾冰滑 向左冲刺滑 冰面侧翻滚 破冰潜寒潭","三连拍肚皮 冰屑四处飞 尾鳍疯狂抖 雪花绕圈飘","破冰跃浪花 直扎冰窟窿 雪球前空翻 冰块三级跳","溜冰刹不住 尾鳍乱拍水 抱紧浮冰块 滑出冰花路","肚皮贴冰滑 滚成雪团子 甩尾扫积雪 稳踩浮冰面","溜进冰洞边 回头眨眼睛 留尾鳍在外 缩成白雪球","鼻尖冒白气 探头看左方 冰晶闪耳朵 露雪白尾鳍","飞滑扑进怀 喷出彩虹霜 拍鳍欢呼跳 绕着冰面转"],"dialogue":{"pat":["凉丝丝的肚皮，摸起来很滑吧？","咚咚！海豹肚皮自带鼓点。","晃一晃，抖掉一身碎冰花！","尾鳍可是向左加速的引擎！","刚在←号冰道蹭了一身霜。","拍两下，胖乎乎全是弹性！"],"trick":["尾鳍一摆，身后冰花飘起来啦！","向左滑，跟上我别掉队！","咕噜噜，在冰面滚成白丸子！","扑通钻进冰水，凉快透顶！","这条←箭头冰道，我滑得最溜！","全速向左，风声都在耳边吹！","滚一圈，沾满亮晶晶的雪粉。","冰底下的鱼群被我吓跑啦。"],"combo":["咚咚咚，三连拍出冰原节奏！","咔嚓碎冰，溅了满屏雪星！","尾鳍抖成小马达，停不下来！","冰花绕着我转出小雪暴！","别连敲啦，海豹要滑太快了！","这波冰屑特效够炫吧？"],"jump":["哗啦破冰！看海豹跃出浪尖！","瞄准冰窟窿，直直扎进去！","圆滚滚翻个跟头，落地不歪！","一二三，踩着浮冰连跳！","水花混着冰碴，亮闪闪的！","冰水里打个转，马上冒头！"],"land":["肚皮贴地，丝滑停在左前方！","哎呀，滚成一颗大雪团子。","尾鳍扫一扫，清出干净冰面！","稳稳踩住浮冰，没滑出去！","这记贴冰滑行，打几分？","抖掉雪壳，小海豹又出现啦。"],"hide":["冰洞黑漆漆的，我不想进去嘛。","回头眨眨眼，别忘了←号海豹！","尾鳍留外面，拉一下我就出来。","缩成雪球躲边边，好冷清呀。","冰面滑着没意思，你在哪儿？","一眨眼就溜回来找你玩！"],"reunion":["咻地滑进你怀里，接住海豹！","哈气喷出彩虹冰雾，欢迎！","双鳍啪啪鼓掌，开心到起飞！","绕着你转三圈，撒满冰花！","这趟向左冲刺，直奔你而来！","冰晶在阳光下给你放烟花！","拉出来真好，冻僵的鳍都暖了！","按←键，海豹继续为你开路！"],"wear":["新装扮配雪白肚皮，超亮眼！","穿上这身，滑冰都更有风度！","冰原最靓的小海豹就是我。","尾鳍摆起来，新衣服在发光！"]},"motion":{"fx":"snow","water":true,"tip":50,"vibe":"bouncy","tempo":1.15,"amp":1.1,"limb":"wave","tricks":[["act","snow"],["dash","foam"],["roll","spark"],["dive","splash"]],"jumps":["breach","dive","flip","hop3"],"hide":"dive","reunion":"splash"}},"Up":{"actor":["乘风破云纸千鹤","折好雪白双翼当箭尖，一按就带你往高处飞。","#2a5c8f","理直双翅尖 轻点纸喙尖 借风微振翼 翘起长尾杆","展开箭形翼 乘着上升流 悬停半空中 抖落纸折痕","压平小折痕 蹭蹭纸脖颈 轻拍尖翅膀 晃晃长尾羽","展翅冲霄 乘风高盘旋 折翼螺旋升 箭尖穿云跃","三连振纸翼 折痕哗啦响 尾杆连点风 卷起小气流","箭头直冲天 平翼乘风滑 云端前空翻 轻折随风降","逆风硬扑棱 纸角别捏皱 借风斜着飘 尾杆拼命摆","收翅稳落桌 折角轻弹地 滑行停在↑ 抖平白纸背","收翼贴边躲 回头望云端 折起长纸尾 缩进信封缝","纸喙探半寸 翼尖挑出来 眯眼测风向 翘出箭尾杆","乘风绕圈飞 振翅落掌心 撒下星云屑 挺起箭尖飞"],"dialogue":{"pat":["把折痕压平，飞起来才够快！","纸脖子细细的，轻点顺毛哦。","翅膀硬挺挺，风一吹就想飞。","长尾作箭杆，稳稳指着↑方。","每一道折痕都藏着心愿呢。","被摸摸头，纸鹤也变得暖软。"],"trick":["收好折痕，我们往高处冲霄！","借着上升风，在高空画个圈。","螺旋爬升，云朵都在脚下！","双翼拼成箭尖，咻地穿破云层！","一按↑键，风就把我托向云端。","不用拍翅膀，风自己会抱住我。","转三圈也不晕，折纸超平衡！","穿过薄雾，纸背沾了点露水。"],"combo":["啪啪啪，连振三下就起飞！","纸折痕哗啦作响，风速加倍！","长尾轻点气流，像在写字。","翅膀扇出小旋风，吹动纸页！","三连按↑，是要飞去外太空吗？","脆生生的折纸声，好听吧！"],"jump":["箭尖朝上，像小火箭直冲天！","张开白翼，顺着风滑好远。","在云朵里翻个轻巧前空翻！","兜住微风，像羽毛慢慢飘落。","嗖地升空，地面变得好小！","贴着屋檐滑翔，风声好温柔。"],"land":["收拢双翼，轻巧停在桌面。","纸角轻轻一点，没摔出褶子！","滑行半步，稳稳归位↑键！","抖平白纸背，随时准备再飞。","落地无声，纸鹤就是这么轻。","折角弹两下，完美降落！"],"hide":["躲进边缝里，没有风好寂寞。","回头望一眼，你别忘了起飞哦。","长尾折起来，舍不得离开风口。","缩在信封边，等你喊我出航。","纸翅膀垂下来了，快拉我走！","云端还在等我们一起去呢。"],"reunion":["迎风绕三圈，纸鹤欢呼归队！","振翅稳稳落在你掌心啦！","把高空的星云屑带给你！","箭尖重新指天，随时往高处飞！","终于见风了，翅尖都在发亮！","这次降落，比上次更轻盈吧！","抖落云彩，给你捎来好天气。","收好折痕，现在就冲向↑方！"],"wear":["换上新花纸，像只彩绘鹤！","这折纹配新衣，飞得更漂亮。","新披风在风里一定很拉风！","白鹤换新装，高空最显眼！"]},"motion":{"fx":"cloud","water":false,"tip":-60,"vibe":"grace","tempo":1.0,"amp":1.15,"limb":"beat","tricks":[["act","cloud"],["hover","rainbow"],["spin","star"],["leap","plane"]],"jumps":["rocket","glide","flip","float"],"hide":"peek","reunion":"twirl"}},"Down":{"actor":["旋转降落的枫叶兵","撑开枫树翅果小伞，踩着小靴子稳稳向下落。","#9e3b1e","整整小降伞 踩实两只靴 仰头看风速 晃晃枫叶翼","旋翼转不停 靴尖拼↓号 随风左右荡 举伞探地形","压低枫叶帽 擦擦小皮靴 伞柄轻晃荡 抖落秋叶粉","旋翼降落 开伞慢漂浮 红枫螺旋降 双靴重着陆","旋翼狂转圈 靴子踢踏响 抖出三片枫 伞绳绷得直","撑伞缓降落 竹蜻蜓螺旋 靴底重踩地 落地三级弹","伞被风吹歪 靴子空中蹬 死抓伞绳不放 跟着指尖飘","双靴稳着陆 收伞行军礼 弹起小尘土 摆正↓箭头","扒边收小伞 挂在枝桠边 靴尖勾住岸 缩进落叶堆","伞尖探半边 露出小皮靴 偷瞄降落点 晃出枫叶翼","连跳冲出叶 旋伞行大礼 撒满红枫叶 踏响凯旋靴"],"dialogue":{"pat":["轻点按帽子，枫叶伞会塌的！","两只小皮靴擦得亮晶晶的。","伞柄被你摇得直转圈啦。","抖一抖，掉下几片红枫叶。","这顶翅果头盔防风又防晒！","靴尖并拢，标准↓箭头站姿！"],"trick":["旋翼开转，准备安全降落！","撑开小伞，风里慢慢飘下来。","转得像秋天的红色小陀螺！","双靴咚地踩实，着陆成功！","旋转减速，快着陆啦别眨眼！","借着微风，空中多看会儿风景。","转太快了，枫叶都要晕头啦。","震出小尘土，这靴子真结实！"],"combo":["呼呼呼，旋翼转成小风扇啦！","两只靴子在空中踢踏打拍！","连震三下，抖落一地红枫叶！","伞绳拉满，降落速度翻倍！","再转就要直接螺旋起飞啦！","啪嗒啪嗒，伞兵自带鼓点！"],"jump":["小伞一撑，慢悠悠往下飘！","转成小竹蜻蜓，风声呼呼响。","收伞！靴底朝下精准踩点！","落地弹三下，减震靴超给力！","空中慢降，正好瞄准着陆区。","螺旋下降，谁还不是个伞兵？"],"land":["双靴稳落地，误差零毫米！","收伞立正，向长官敬礼！","咚！踩出一朵小灰尘。","靴尖对准↓，任务圆满完成！","快着陆啦——啪！完美踩稳。","折叠枫叶伞，随时再跳一次！"],"hide":["抓紧边边，伞兵还没降落呢！","挂在树枝旁，风一吹好孤单。","靴尖勾着边缘，不想落下去。","躲进落叶堆，留着小伞等你拉。","收了伞好暗呀，快带我飞！","没有降落点，我就在这儿挂着。"],"reunion":["一二三跳！从叶堆里蹦出来啦！","旋开枫叶伞，行个响亮大礼！","给你撒一场秋日红枫雨！","小皮靴踏踏响，又满血出发！","等得靴底都痒啦，终于出动！","报告！↓号伞兵准时归队！","带着秋天的香味跳进你眼里！","按↓键，咱们一起稳稳着陆！"],"wear":["新迷彩配枫叶伞，专业多了！","小靴子换新色，踩地更神气。","这身装备，高空跳伞都不怕！","红枫配新装，全队最精神！"]},"motion":{"fx":"leaf","water":false,"tip":-35,"vibe":"quirky","tempo":1.0,"amp":1.05,"limb":"lift","tricks":[["act","rotor"],["hover","chute"],["spin","leaf"],["slam","dust"]],"jumps":["float","spin","slam","hop3"],"hide":"cling","reunion":"bounce"}},"Right":{"actor":["全速冲锋小走鹃","长尾连着尖嘴拉成向右箭头，风都追不上我！","#8a4b12","压低尖鸟嘴 翘起长尾羽 原地碎步踩 瞄准右前方","身拉成→号 尾羽直颤抖 双腿快倒腾 扬起小沙尘","收起冠羽抖 蹭蹭尖鸟喙 顺顺长尾羽 跺脚催出发","蓄力疾冲 拉成箭折返 尖嘴闪电扑 连踏沙地弹","三声嘀嘀鸣 脚底冒烟尘 尾羽甩残影 沙石全震飞","荒漠三级跳 向右箭喷射 带风前空翻 展尾贴地滑","双脚空中跑 尖嘴乱点风 尾羽扫指尖 拼命想向右","急刹犁沙沟 甩尾稳停步 抖落脚底灰 摆出冲刺姿","咻地闪进边 留截尾羽尖 偷瞄右跑道 刨坑不想躲","尖嘴戳出来 冠羽竖成刺 探头看赛道 翘出长尾羽","飞扑撞进怀 绕场跑一圈 扬起欢呼尘 指向→冲锋"],"dialogue":{"pat":["冠羽被摸平啦，风阻更小了！","尖嘴有点硬，蹭你可别嫌疼。","长尾羽顺好了，跑起来像箭头！","快松手，腿脚都快等不及啦！","摸摸头冠，加速条瞬间满格！","嘟嘟！这叫走鹃的冲锋前奏。"],"trick":["压低身子蓄力——全速向右！","咻！长尾拉成→闪个来回！","尖嘴像闪电一样向前一啄！","踩着滚烫沙地连弹三步！","扬起一路沙尘，谁也追不上！","刚跑到右头又折回，够快吧？","擦出火花啦，这速度没谁了！","地面太烫，弹着跑更带劲！"],"combo":["嘀嘀！嘀嘀！走鹃超车啦！","双脚转成风火轮，直冒白烟！","尾羽拉出三道金色残影！","沙石全被震飞，赛道清空！","连按三下，直接飙到最高档！","后面那团尘土就是我的签名！"],"jump":["哒哒哒，沙漠上连跨三步飞！","尖嘴当箭头，直接喷射起飞！","带着风声翻个前空翻！","展平尾羽，贴着沙丘滑过去！","一步跨过仙人掌，帅不帅？","冲破音障，向右箭头最锋利！"],"land":["急刹！在沙地犁出两道深沟！","尾羽一甩，稳稳停在终点线！","跺跺爪子，抖掉一脚沙漠灰！","摆回冲锋姿势，随时再飙！","刹车太猛，沙尘追上我啦！","零秒急停，走鹃从不翻车！"],"hide":["咻地闪进边边，但我不想停啊！","长尾羽留在外面，别丢下我！","偷瞄右边赛道，脚痒得不行！","在角落刨沙坑，等你放我跑！","关住走鹃太憋屈了，快开门！","拉一下尾羽，立刻全速回归！"],"reunion":["咻！连风带沙扑进你怀里！","绕着屏幕狂跑一圈再刹车！","脚底扬起金色沙尘欢迎你！","尖嘴对准→，今天继续冲刺！","终于放我出来，刹车差点失灵！","先跑一圈热热身，嘀嘀！","沙尘散开，走鹃帅气登场！","按→键，跟上我的极速尾羽！"],"wear":["换上流线新装，风阻降到零！","这配色跑起来一定像闪电！","沙漠最快的时尚走鹃上线！","新尾羽配饰，甩起来真飒！"]},"motion":{"fx":"dust","water":false,"tip":45,"vibe":"bold","tempo":1.4,"amp":1.2,"limb":"lean","tricks":[["act","dust"],["dash","bolt"],["pounce","spark"],["bounce","ring"]],"jumps":["hop3","rocket","flip","glide"],"hide":"blink","reunion":"pounce"}},"Home":{"actor":["背着小家的暖心龟","屋顶烟囱刚冒热气，Home键的门灯一直为你亮着。","#1f6b48","推窗张望 烟囱冒烟 门前迎客 龟爪招手","屋檐滴露 轻晃绿顶 炉火噼啪 缩头打盹","烟囱呼气 龟壳暖手 门铃叮当 歪头靠门","烟囱噗噗 屋顶旋风 门廊亮灯 缩壳重落","连按门铃 炉灰乱飞 屋瓦叮咚 茶壶鸣哨","炊烟推升 绿顶滑翔 三阶跳宅 重落门庭","紧抓门槛 烟囱歪斜 龟爪扒瓦 门帘乱摆","稳稳落户 铺好地毯 门前点蜡 掸净屋檐","扒住门框 烟囱留烟 回头关灯 缩壳贴边","烟囱冒头 窗缝眨眼 门牌探角 龟尾摇摆","推门扑怀 举灯巡游 烟花暖屋 摇尾递茶"],"dialogue":{"pat":["呼——烟囱吐出一口暖气！","壳背温温的，刚好给你暖手。","叮咚！门口小铃铛响啦。","歪头靠在门框上听你说话。","刚添了松木柴，烟圈真香！","慢点摸，屋瓦可不经挠痒。"],"trick":["噗噗！烟囱在给你打暗号。","绿屋顶转起来像小风车！","门廊小黄灯啪地亮起来啦。","缩进壳里咚地蹲个稳当。","噗！又一朵小云飘上屋檐。","屋顶转完一圈，炉火更旺！","按一下Home，灯就留给你。","壳虽重，落地却像踩棉花。"],"combo":["叮咚叮咚，谁连按三次门铃？","哎呀，炉灰都震出来啦！","屋瓦敲得像在打小鼓点。","茶壶呜呜叫，水烧开喽！","快进来坐，门早给你留好啦。","再拍两下，烟灰要呛着啦。"],"jump":["借着炊烟呼地飘上房梁！","绿屋顶张开，当回小滑翔伞。","一阶两阶三阶，跳进小院！","背着整座屋子咚地坐稳！","这股热风把龟壳都托轻啦。","屋檐兜住风，飞得比鸟稳。"],"land":["新宅落户，门牌挂得正正的！","快踩踩刚铺好的毛线地毯。","门前点盏小蜡，照亮归途。","抖抖绿屋顶，掸落一路灰。","无论走多远，Home总在这里。","拖鞋摆整齐，就差你进门！"],"hide":["爪子扒住门框，舍不得关门。","烟囱还冒着烟，等你想我。","回头吹熄灯，留条门缝光。","缩进壳边，悄悄听你敲键。","门环还热着，随时敲门呀。","屋里留着茶，凉了再热。"],"reunion":["推开门就扑过去，欢迎回家！","举着小灯笼绕院子走一圈！","烟囱放朵暖烟花庆祝重逢！","尾巴摇不停，先喝口热茶吧。","门灯一闪，就知道是你敲Home！","小院灯火全亮，专等你落座。","炉膛噼啪响，比过年还热闹！","茶壶冒热气，今天也辛苦啦。"],"wear":["绿屋顶配新装，像不像森林木屋？","换好行头，连烟囱都神气了。","这套可比瓦片轻巧多啦！","门口小镜子照出一位大管家。"]},"motion":{"fx":"cloud","water":false,"tip":-40,"vibe":"chill","tempo":0.85,"amp":0.9,"limb":"lean","tricks":[["act","cloud"],["spin","heart"],["sway","flame"],["slam","dust"]],"jumps":["rocket","glide","hop3","slam"],"hide":"cling","reunion":"parade"}},"End":{"actor":["终点线前的格子旗","燕尾一甩就是冲刺信号，按到End键才算完美收官！","#b83227","绷直旗杆 格子招展 哨声预备 燕尾轻颤","风吹格子 擦亮旗杆 轻数秒表 燕尾打拍","旗面贴脸 杆头轻点 燕尾卷指 顺毛理布","挥旗冲线 疾风折返 空中翻旗 彩带爆冲","连挥三旗 格子晃眼 哨子连吹 旗杆震颤","前翻过线 螺旋卷风 火箭冲刺 后翻亮旗","抓紧旗绳 燕尾狂甩 杆身绷弯 迎风兜布","插旗定线 踩住红带 彩纸漫天 稳立赛道","旗角勾边 探出燕尾 卷进边线 留个旗尖","旗杆探路 格子眨眼 燕尾轻撩 哨绳露头","狂甩格子 飞扑撞线 转圈撒花 举旗绕场"],"dialogue":{"pat":["黑白格子贴贴，今天也完赛啦！","别戳铜杆头，刚擦得锃亮呢。","燕尾轻轻勾住你指尖撒个娇。","把褶皱捋平，下一棒更精神！","旗面滑溜溜的，风一吹就笑。","杆头点一点，算给你盖个冠军章！"],"trick":["冲过终点！格子旗为你挥满风！","一个折返冲刺，秒表都追不上！","空中翻个花式旗，彩带全撒开！","冲线彩带啪地炸响，帅不帅？","挥旗收官，这一程没留遗憾！","风声呼呼响，折返比刚才更快！","彩纸漫天飘，终点线为你亮起！","砰！压线瞬间连光环都弹出来！"],"combo":["一二三挥，三连击直接破纪录！","黑白格子晃成一片小旋风啦！","哔哔哔！裁判哨都被你吹热了。","旗杆嗡嗡震，动力快溢出来！","三连冲刺，End键按下就是胜利！","格子布翻飞，风速表爆表啦！"],"jump":["前空翻过线，姿势满分！","螺旋卷起赛场风，呼呼起飞！","火箭助推冲刺，尾迹拉成直线！","后翻亮出满幅格子，帅气定格！","跨过白线那一刻，风都在鼓掌。","升到最高点再收旗，视野超棒！"],"land":["旗杆稳稳插进终点线正中央！","啪地踩断红带，冠军就是你！","彩纸落一肩，像不像颁奖台？","站稳赛道，准备迎接下一局！","红带绕在腰上，今天战绩真亮眼。","收好秒表，这一跑漂亮极了！"],"hide":["旗角勾住边线，还想再陪一程。","留半截燕尾在外面给你打气。","卷进边界线里，偷瞄赛道。","只露个小旗尖，随时准备出战！","裁判还没吹散场哨，别走太快。","一按End键，我立马挥着旗出来！"],"reunion":["狂甩格子旗，庆祝你回到赛场！","飞扑撞进你怀里，冲线成功！","原地转三圈，把彩花全撒给你！","举旗绕场一周，掌声全归你！","黑白格子抖得哗啦响，太开心啦！","刚热身完，快带我再冲一程！","哨声一响，全场的风都向你吹！","终点不是结束，是新赛段的起点！"],"wear":["新战袍配上格子旗，冠军相十足！","这身布料风阻更小，冲线更快！","燕尾搭上新配饰，风一吹绝美。","换装完毕，准备刷新今日纪录！"]},"motion":{"fx":"flag","water":false,"tip":45,"vibe":"bold","tempo":1.2,"amp":1.15,"limb":"wave","tricks":[["act","flag"],["dash","spark"],["leap","confetti"],["bounce","ring"]],"jumps":["flip","spin","rocket","backflip"],"hide":"peek","reunion":"twirl"}},"PageUp":{"actor":["拉着书页的纸鸢","风一吹就往PgUp升空，替你把上一页的句子拽回来。","#1e5f8a","舒展纸翼 纸尾轻钩 迎风抬头 线轴轻转","乘风微浮 纸面沙沙 卷紧尾绳 折叠棱角","纸翼轻颤 线头缠指 折痕贴贴 尾穗蹭脸","纸鸢翻页 乘风盘旋 纸尾弹跳 闪现折页","书页连翻 纸鸢打旋 线轴吱响 墨香四散","乘风滑翔 缓降折翼 螺旋升空 后翻拉页","拉紧风筝 纸边哗啦 尾巴挂页 迎风兜风","夹进书缝 抚平折角 落上眉批 收好线轴","夹进页边 纸尾钩住 回头翻页 折角藏身","纸尖冒头 尾穗摇晃 线头探路 折角露脸","掀页飞扑 乘风绕圈 撒下花瓣 牵线起舞"],"dialogue":{"pat":["纸翼沙沙响，像在翻读旧信。","风筝线绕在你指尖，可别松手。","贴贴我的折痕，纸面立马平整！","尾穗软乎乎的，扫过掌心痒痒的。","小心轻抚，薄纸怕沾上汗渍呢。","线头那端连着上一页的月光。"],"trick":["翻到上页！纸尾把书角轻轻拽起！","借着书香盘旋两圈，视野真宽阔！","纸尾一弹，把夹着的花瓣抖出来。","唰地折成小三角，闪现回前章！","哪段没看清？按PgUp我立马拽回。","乘风滑过行间，墨字都在下面跑。","尾绳弹一下，标点符号也跟着跳！","折页变身成功，刚好卡住这一行。"],"combo":["哗啦哗啦！连翻三页风好大！","纸鸢在字里行间转成小陀螺啦。","线轴吱吱转，差点把目录拽飞！","墨香和风一起散开，好好闻呀。","慢点按，上一章的插画还没看完呢！","线缠上钢笔帽啦，快帮我解开！"],"jump":["张开纸翼滑翔，掠过整段正文！","收拢风力缓降，稳稳落回页眉。","螺旋升上页顶，顺便吹散困意。","后空翻一扯，把上一页拉得笔直！","书页掀起的风，足够我飞过一章。","轻轻落回标题旁，不压坏一个字。"],"land":["滑进书缝里，当一枚会飞的书签。","把卷起来的折角仔细压平啦。","正好落在眉批旁，替你画个重点！","线轴收好，风筝线整齐盘一圈。","安静躺平，陪你把这段读完吧。","纸角对齐书脊，强迫症看了舒心！"],"hide":["夹进页边缝里，只留风声想你。","纸尾悄悄钩住页角，不愿合书。","回头再翻一页，看看你还在不在。","折起小角藏进边栏，风停再出来。","线头还牵在你手边，一拉就回。","先在目录页打个盹，随时叫我。"],"reunion":["掀开书页扑向你，想读哪一章？","乘风绕着桌灯转圈，纸翼亮晶晶！","书里夹的干花瓣全撒给你啦！","牵着风筝线起舞，翻页也变轻快！","刚拉回上一页，就迫不及待见你！","纸翼迎风鼓起，比刚才飞得更高！","花瓣落在句号上，像一枚香香印章。","风起啦，今天一起往上翻几页？"],"wear":["宣纸翼配上新装，透光真好看！","换了轻纱尾穗，拉页更省力啦。","这身装扮飞过书海，像一首小诗。","新线轴转起来顺滑极了，试飞！"]},"motion":{"fx":"letter","water":false,"tip":-55,"vibe":"grace","tempo":1.0,"amp":1.05,"limb":"lift","tricks":[["act","letter"],["hover","cloud"],["bounce","petal"],["shrink","leaf"]],"jumps":["glide","float","spin","backflip"],"hide":"roll","reunion":"bounce"}},"PageDown":{"actor":["拖着金尾的流星书签","一按PgDn就拖着金光俯冲，专门带你追完下一页。","#6b3fa0","点亮金尾 瞄准下页 竖起星尖 闪出微光","悬停读行 甩甩金穗 擦亮星角 静候翻章","金穗扫手 星角蹭蹭 书签贴掌 轻闪微光","流星俯冲 星尾扑击 闪现跨章 翻滚落页","连闪星光 金穗狂扫 书页唰唰 碎星乱蹦","前空翻坠 火箭直冲 重落书脊 三级跳页","拖出星轨 金尾打结 抓紧纸角 顺风滑坠","精准插页 压住行尾 抖落星屑 合拢书页","闪进页缝 金穗挂边 回眸眨星 缩入装订","星尖露角 金穗轻摆 探头看章 尾光微闪","流星飞扑 绕章转圈 撒落星屑 直奔新页"],"dialogue":{"pat":["金色流苏扫过手背，亮晶晶的！","星角圆润不扎手，放心多蹭两下。","书签贴在掌心，像握住一颗小星。","摸一摸就闪起微光，夜读也不怕！","金穗晃呀晃，把困意都扫走喽。","星光蓄满啦，随时准备往下冲！"],"trick":["直冲下页！金色星尾划破纸面！","星尾啪地扑向下一段，抓到剧情啦！","咻地缩成一点星光，瞬间跨过三章！","滚进下一页折缝，溅起一串星尘。","按一下PgDn，剧透和星光一起坠落！","看我的流星扑击，绝不漏掉一行！","穿梭虫洞般跳页，连书签带都惊呆。","翻滚着压住结尾，彩蛋藏在这儿！"],"combo":["一二三闪！星光把桌面照成银河！","金穗狂扫页脚，书页都被扇飞啦！","唰唰唰！一口气追完半本小说！","碎星叮叮当当蹦了一整张书桌。","连按三次，这是要直接翻到后记吗？","星轨画得太密，快变成金毛线团了！"],"jump":["前空翻向下俯冲，星尾拉成金弧！","火箭模式开启，咻地扎进下页！","咚地重落书脊，把散页震得服帖。","一页两页三页，三级跳直达结局！","下坠风声呼呼响，流星从不减速！","火箭尾焰照亮行距，每行都看得清。"],"land":["精准插进目标页，一毫米都不差！","压住最后一行，今晚就读到这里吧。","抖一抖金尾，在纸上留点星屑。","合拢书本，星穗还乖乖露在外面。","星光收进纸缝，做个甜美的梦。","下次翻开，金光会从这行亮起！"],"hide":["一闪躲进页缝，可金尾还舍不得你。","金色流苏挂在边线，等你的指尖。","回眸眨眨星眼，别忘了下一章呀。","缩进装订线里，悄悄数着你的呼吸。","流星藏起来也会发微光，很好找。","按一下PgDn，我立刻拖着金尾俯冲！"],"reunion":["流星飞扑！接住这颗满血的小星！","绕着新章节转两圈，闪闪发亮！","把攒了一路的星屑全撒在你桌前！","直奔下一页，新故事正热乎着呢！","金尾甩出小火花，见到你太兴奋啦！","刚穿过装订线隧道，正想找你玩！","星光亮堂堂，陪你熬夜也没问题。","新的篇章已铺开，出发吧！"],"wear":["金色星尾配新装，夜空最亮就是我！","换上这套，连翻页都带着星轨特效。","星尖擦得闪闪发亮，帅到书脊发光！","新造型试飞完毕，准备俯冲下页！"]},"motion":{"fx":"star","water":false,"tip":135,"vibe":"bouncy","tempo":1.25,"amp":1.1,"limb":"beat","tricks":[["act","star"],["pounce","spark"],["shrink","portal"],["roll","gem"]],"jumps":["flip","rocket","slam","hop3"],"hide":"blink","reunion":"pounce"}},"Num0":{"actor":["圆滚滚的蒸汽火车头","Num 0号专列呜呜发车，圆烟圈里装满准点出发的干劲！","#334e68","拉响汽笛 车灯一闪 零号亮灯 轮轴咔哒","空转小轮 锅炉咕嘟 擦亮铜钟 烟囱吐圈","车顶鸣笛 零窗探头 炉身暖烘 铁轮轻晃","鸣笛喷烟圈 全速折返 铁轮弹跳 锅炉蓄力","连吐烟圈 汽笛三响 齿轮咔咔 车厢晃荡","蒸汽推射 重落铁轨 三级跳枕 翻身越站","抓牢铁轨 车轮空蹬 烟囱斜喷 零窗瞪眼","咔嚓进轨 刹停喷气 摇响铜铃 停靠站台","倒车进库 扒住站台 烟圈留念 缩回隧道","烟囱冒烟 车灯扫视 零窗眨眼 缓冲器探","鸣笛狂奔 绕轨巡游 喷出彩烟 甩轮迎客"],"dialogue":{"pat":["呜——！摸车顶就会自动鸣笛哦！","零字驾驶窗探出个小脑袋问好。","锅炉刚烧暖，摸着肚皮热烘烘的。","铁轮轻轻晃一晃，算给你行个礼。","别拍太重，汽笛要多吼两声啦！","驾驶室写着Num 0，专座留给你！"],"trick":["呜呜——零号专列准点发车，噗！","全速折返倒车，技术稳得很！","铁轮哐当弹起，像踩了弹簧枕木！","锅炉蓄满蒸汽，咚地震响站台！","看这串圆烟圈，一个比一个圆！","双轨道折返跑，谁也别想超车！","齿轮咔咔咬合，弹出一连串火星。","蒸汽压力拉满，零号准备大爆发！"],"combo":["噗噗噗！连吐三个同心圆烟圈！","呜呜呜！汽笛连响，全站都听见啦。","齿轮咔咔转飞，差点甩掉小烟囱！","胖车厢左右摇摆，像在跳蒸汽舞。","连按Num 0，要发三趟快车吗？","烟圈套烟圈，快把键盘套住啦！"],"jump":["白蒸汽向下喷射，胖车头也能飞！","哐当重落铁轨，火花闪了一片！","踩着枕木三级跳，咔哒咔哒往前蹦！","翻个跟头越过小站，车灯照得亮堂！","锅炉推力十足，圆滚滚也不怕高。","落轨瞬间刹住，稳得像老司机！"],"land":["咔嚓合上轨道，零号专列安全进站！","嘶——放出余气，完美刹停！","当当当！摇响黄铜铃铛报准点。","稳稳停靠一号站台，请检票上车！","轨距严丝合缝，今天又是零误点！","车轮冷却中，先喝杯热水休息吧。"],"hide":["呜……慢慢倒车进库，舍不得熄火。","缓冲器扒住站台边，多看你两眼。","留个圆烟圈在边上，等它慢慢散。","缩进隧道口，车灯还为你开着微光。","零字窗里还留着小灯，随时发车。","敲Num 0，我立马鸣笛冲出来！"],"reunion":["呜呜——全速奔来，零号专列报道！","绕着桌边铁轨巡游，摇铃欢呼！","今天锅炉心情好，喷出彩色烟圈！","甩起小铁轮迎客，快跳上驾驶室！","汽笛拉得响亮，整个键盘都听见了！","刚加满优质煤炭，跑一天都不累！","圆烟圈叠成花环，套在手腕上吧。","下一站去哪里？车长全听你指挥！"],"wear":["胖车头穿新装，酷似复古豪华专列！","给烟囱配个新造型，吐圈更圆啦。","换装完成，全车厢都亮闪闪的！","零号机车升级完毕，鸣笛出发！"]},"motion":{"fx":"ring","water":false,"tip":-30,"vibe":"quirky","tempo":0.95,"amp":1.0,"limb":"reach","tricks":[["act","ring"],["dash","cloud"],["bounce","gear"],["slam","flame"]],"jumps":["rocket","slam","hop3","flip"],"hide":"cling","reunion":"parade"}},"Num1":{"actor":["破雾的守夜人","塔尖亮着 1 号灯，浓雾再厚也照得见你。","#1a435c","斜灯照过来 塔尖轻轻点 闪两下暗号 亮起小暖光","灯罩慢转圈 擦亮玻璃窗 测测风向标 整理螺旋梯","调暗一点光 塔顶蹭指尖 眨眼回信号 绕灯转半圈","扫光引航向 旋转聚光灯 亮灯驱浓雾 敲响雾钟声","灯丝连闪三 雾钟嗡嗡响 塔基震三震 甩出小光斑","光柱冲天起 借风顺光滑 灯罩螺旋升 稳稳扎礁石","抓紧栏杆晃 底座离礁石 斜角跟着歪 塔灯到处扫","啪嗒落礁石 晃晃稳住光 甩掉海盐粒 重新亮一格","压低小灯帽 缩进雾气里 留条光缝缝 退到礁石后","灯尖探半寸 偷瞄海面雾 闪个小信号 歪出1字光","光束刷地亮 迎着风转圈 摇铃报平安 照亮你脚边"],"dialogue":{"pat":["别直视灯泡，调柔一点给你看。","塔顶有点凉，蹭蹭你的手心。","眨两下，代表信号收到啦。","转半圈，背面也得照均匀。","省点电量，留着照亮夜路。","玻璃擦得亮不亮？摸摸看。"],"trick":["跟着这道斜光走，保证不迷路！","灯罩转起来，星火都跟着亮。","再厚的白雾，照过去就散一半。","咚——听见雾钟，就该靠岸了。","1 的斜角一伸，航线清清楚楚。","三百六十度巡逻，一只海鸥不落。","云雾挡路？让顶灯烘暖它。","铃声传三里，船老大都能听见。"],"combo":["摩斯密码：快-点-休-息！","敲太急，铜钟都震麻了！","台阶晃得像在跳踢踏舞。","哎呀，抖落一地小星星。","连闪三下是紧急呼叫吗？","耳朵嗡嗡的，慢点敲嘛。"],"jump":["顶灯当引擎，直线窜上去！","乘着海风，光束滑得真稳。","顺着螺旋梯一路旋到天上！","塔基够沉，落下来纹丝不动。","冲破云层，看看星星怎么亮。","像纸飞机一样顺着光线滑翔。"],"land":["底座站稳，Num 1 归位！","摇两下就能把光束调平。","抖落一身海盐，继续值班。","电量满格，亮度再加一档！","还好礁石够平，没歪着斜角。","光柱没灭，稳稳接着照。"],"hide":["把灯帽压低，可我还想看你。","雾气这么冷，真要躲进去吗？","留一条光缝，怕你突然找不见。","退后一步，灯还一直朝向你。","关了远光，留盏小夜灯陪你。","别走太远，喊一声我就亮灯。"],"reunion":["刷地全亮！终于又照见你啦！","顶灯转得飞快，太开心了！","叮叮当当，领航员正式返岗！","这束光专门留着照你脚边。","雾散啦，不用再躲在角落了！","风里转两圈，把孤单都吹跑。","敲响欢迎钟，今天去哪航行？","脚下亮堂堂的，放心往前走！"],"wear":["灯塔戴新帽，防风又保暖。","这身涂装比白条纹还显眼！","别把灯罩挡住，不然照不远。","海鸥看见这造型准得羡慕。"]},"motion":{"fx":"star","water":false,"tip":-35,"vibe":"bold","tempo":0.95,"amp":1.0,"limb":"lean","tricks":[["act","star"],["spin","spark"],["hover","cloud"],["slam","ring"]],"jumps":["rocket","glide","spin","slam"],"hide":"peek","reunion":"parade"}},"Num2":{"actor":["爱划水的优雅派","脖子弯成漂亮的 2，脚踏板越踩越来劲！","#1d5e7a","弯颈迎过来 轻踩小水花 船身靠岸边 翘尾打招呼","浮在水面晃 梳梳白羽毛 轻蹬脚踏板 照照湖面影","顺顺长脖子 船舷贴掌心 轻拍天鹅翅 害羞点点头","踩轮溅水花 弯颈比爱心 贴水滑冲刺 扎进浪里游","踏板咔哒响 扑棱甩水珠 脖子打个结 冒泡冒不停","破浪高高跃 贴湖滑翔飞 长颈空翻圈 优雅扎进水","脚踏空转圈 船身左右晃 脖子拉直啦 水珠滴答掉","扑通砸水花 摇摇稳船身 甩干白翅膀 停在芦苇旁","缩进芦苇丛 潜到水面下 船尾舍不得 悄悄探水泡","长颈探出来 偷看湖面风 拨开小浮萍 露个2字弯","踩出彩虹浪 飞快划过来 转圈洒水花 仰颈吹口哨"],"dialogue":{"pat":["从头顺到脖子根，最舒服了。","船身暖暖的，靠着歇会儿吧。","羽毛刚晒干，蓬松得像云朵。","夸得我脖颈都弯成 2 啦。","手感不错吧？每天都打蜡呢。","坐稳喽，掌心就是我的舵盘。"],"trick":["一二一二踩起来，水花开花啦！","看，弯成 2 再凑一半就是心。","贴着湖面嗖一下，白浪追不上！","噗通潜下去，水底凉快极了。","脚踏板踩冒烟，湖面都沸腾！","湖心冒泡啦，全是送你的祝福。","划出两道白波纹，像不像翅膀？","在水下数完三条小鱼再上来。"],"combo":["哎呀，链条踩得咔哒直响！","甩你一身晶莹的水珠，别躲！","慢点慢点，长脖子快打结啦！","咕噜咕噜，湖水都被搅晕了。","三连击像骑风火轮似的。","翅膀拍得太快，要起飞啦！"],"jump":["船头翘起，踩着浪尖蹦出去！","翅膀撑开，假装自己是真天鹅。","在半空划出圆滚滚的弧线！","水花压得越小，跳水越满分！","离水面三尺高，风景真好！","乘着湖风，滑到对岸码头去。"],"land":["啪叽落水，激起一朵大水花！","左右晃三下，平衡感满分。","抖抖羽毛，水珠飞成小彩虹。","停靠芦苇边，歇脚看蜻蜓。","溅湿鞋尖没？下次踩轻点。","船底够稳，坐进来绝对不晕。"],"hide":["躲进芦苇里，只剩叶子沙沙响。","潜下去也舍不得游太远……","船尾还露在外面等你拉呢。","咕嘟冒泡，证明我就在这儿。","芦苇遮住阳光，可遮不住想你。","水下好安静，随时叫我上浮。"],"reunion":["拼命踩踏板，踩出彩虹来见你！","水花溅一路，总算划回你身边！","绕着你转圈圈，湖水都在笑。","昂起天鹅颈，吹个晴天口哨！","Num 2 满血返航，一起踩水！","风都追不上我划向你的速度。","洒一圈幸运水珠，今天准顺心！","快上船，湖心风景正好看！"],"wear":["天鹅换新装，湖面走个秀！","这身配色配白羽毛绝搭。","别挡住脚踏板，还得踩呢。","连水里的倒影都变精神了。"]},"motion":{"fx":"splash","water":true,"tip":-45,"vibe":"grace","tempo":1.0,"amp":1.05,"limb":"wave","tricks":[["act","splash"],["sway","bubble"],["dash","foam"],["dive","drop"]],"jumps":["breach","glide","flip","dive"],"hide":"dive","reunion":"splash"}},"Num3":{"actor":["弹跳十足的飞车手","双层气囊鼓成 3，三叶扇一转就能贴地飞！","#b84318","三叶扇嗡鸣 气囊鼓两下 浮空溜过来 闪亮车头灯","贴地轻悬浮 拍拍双气囊 擦擦车把手 扇叶慢悠转","按按软气囊 摸摸车把铃 吹吹三叶扇 鼓腮噗噗响","充气浮空冲 双囊连环弹 涡轮贴地飙 三叶大风车","气门噗嗤响 扇叶转疯啦 车身弹三下 甩出彩带风","气垫三级跳 风扇喷射升 鼓风低空滑 后空翻甩尾","拎起车把晃 气囊瘪一角 扇叶呼呼吹 悬空打方向","弹两下刹住 气囊噗地稳 吹散地面灰 车把归正位","放气缩一半 滚进角落里 车把勾住边 留条出风口","扇叶先探头 吹开小灰尘 探出半个把 露半边3弧","弹球式扑来 涡轮拉满速 撒风转三圈 按响双音铃"],"dialogue":{"pat":["弹性够好吧？双层加厚的！","叮铃铃——这是催人上车信号。","扇叶吃饱了风，转得更欢。","别捏太紧，差点漏出一口气！","按下去还会回弹，像棉花糖！","捏紧车把，咱们随时出发。"],"trick":["气垫充饱啦，离地三寸全速冲！","上下两层 3 号囊，弹个不停！","三叶扇加压，卷起一阵小旋风！","原地转成大风车，彩屑乱飞！","路面坑洼？浮过去根本没感觉！","咚咚咚，像踩在三个蹦床上！","灰尘都在后头吃尾气呢！","风车转得眼花缭乱了吧？"],"combo":["噗嗤——气门差点被敲松了！","转速破表，快变成直升机啦！","一弹二弹三弹，比弹簧还皮！","风扇把桌面纸屑都吹起来了！","别猛按气嘴，会吹出泡泡音的。","嗡嗡嗡，三叶扇正在冒火星！"],"jump":["三连跳！Num 3 专精这个！","三叶扇朝下吹，直线升空！","气囊兜住风，飘得又远又稳。","后空翻甩个尾，帅不帅？","一蹦两米高，落地还不颠！","冲上天，去给云朵充充气！"],"land":["自带减震气垫，落地超轻柔！","噗——放掉多余气压，稳稳停好。","降落顺便帮你吹干净桌面！","车把摆正，随时准备下一圈。","弹两下减震，屁股一点不疼！","停稳喽，要不要试驾一圈？"],"hide":["放一半气才挤得进边角……","滚进去之前再多看你一眼。","车把勾着边沿，随时准备拉我！","留个出风口，听你喊我名字。","瘪着气垫好难受，早点叫我哦。","停进车库了，别忘了交停车费。"],"reunion":["充满气啦！咚咚咚弹回你面前！","三叶全速开转，刮着风来找你！","原地转三圈庆祝重聚，呼呼！","叮铃叮铃！超级飞车手归队！","憋好久了，弹起来撞进你怀里！","满格气压，今天带你飙一圈！","旋风出场，桌面纸片都起立鼓掌！","铃声一响，坏心情全吹跑！"],"wear":["新涂装风阻系数直降一半！","配上我的双层气囊，简直赛车手！","记住，别卡住我的三叶风扇。","连车把铃铛都闪闪发亮了！"]},"motion":{"fx":"rotor","water":false,"tip":40,"vibe":"bouncy","tempo":1.2,"amp":1.15,"limb":"lift","tricks":[["act","rotor"],["bounce","ring"],["dash","dust"],["spin","confetti"]],"jumps":["hop3","rocket","glide","backflip"],"hide":"roll","reunion":"bounce"}},"Num4":{"actor":["讲究方正的折纸兵","折痕一压，斜背横梁立成 4，四条纸腿超整齐！","#2a6144","咔嚓折纸声 四腿踏步来 整整纸衣领 斜背立起来","压平纸折痕 抖抖纸翅膀 默数一二一 整理四条腿","轻压折纸角 顺顺斜背脊 抚平小褶皱 纸片沙沙笑","折翼齐步跳 折角翻跟头 压扁变纸片 四足立正扑","纸页哗啦响 四腿齐跺地 折痕抖三抖 飞出小纸鹤","纸翼顺风飘 折纸前空翻 四腿连步蹦 纸片轻飘落","捏住斜背角 四腿乱划拉 纸身飘呀飘 折角微微颤","轻飘飘落稳 咔哒站队列 压实四只脚 抖掉小纸屑","扒住桌面边 折成小方块 缩进书页缝 纸角露一点","折角探出来 展开小纸眼 偷看桌面光 竖起4字梁","踏着正步来 折成小礼花 齐步蹦三圈 敬个纸片礼"],"dialogue":{"pat":["折角压得越尖，站得越笔挺！","这条 4 的斜背，是我最骄傲的折痕。","把褶皱抚平，又像刚拆封的新纸。","指尖划过纸面，沙沙响着挠痒痒。","小心别把我的直角压钝了哦。","横梁配斜背，力学结构满分！"],"trick":["一二，一二，折翼齐步跳起来！","纸角一卷，咕噜翻个漂亮跟头！","嗖地压扁，能从门缝里钻过去！","四条纸腿蓄力，立正——扑！","四只脚节奏一致，绝不同手同脚！","翻完一圈，折痕居然更齐整了！","平平展展的，当你的书签好不好？","落地四点稳如泰山，毫无杂音。"],"combo":["哗啦哗啦！再敲都要翻页啦！","一二一二，四条腿震麻了！","哎呀，折线差点被震散架！","震出一只小纸鹤，送给你！","我是脆皮折纸，可经不起乱揉！","连跺三脚，木桌都跟着打拍子。"],"jump":["展开纸翼，我就是纸飞机本人！","纸身轻，前空翻三周都不费劲。","左前右后，四腿接力蹦高高！","慢悠悠打着旋儿飘，不怕摔扁。","乘着空调风，滑行去对面键盘！","空中折个直角，帅气翻过去！"],"land":["零冲击降落，连灰尘都没惊动。","立正！Num 4 四足虫报到！","每条纸腿都踩实，绝不打滑。","抖抖身上的纸屑，保持整洁。","体重只有几克，落地毫无声息。","横梁对齐边缘，强迫症看了都爽。"],"hide":["用前爪扒着边，不想被折收起来。","缩成小方块，可心还朝你这面。","钻进书页夹层，记得夹书签找我。","故意露个小纸角，方便你捏出来。","千万别沾水，我会软掉的……","叠得方方正正，等你的下一道指令。"],"reunion":["一二，一二，踏着正步回来了！","砰！展开折纸礼花欢迎你！","四条腿欢呼着连蹦了三圈！","敬礼！今天也是笔挺的 4 号兵！","脱离书页夹层，自由活动手脚！","纸角全展开，开成一朵小纸花。","不用立正了，先蹦个痛快再说！","随时待命，今天折个什么形状？"],"wear":["新彩纸贴上去，瞬间高级了！","这花纹正好沿着折痕走，绝妙。","别贴太厚，会折不动腿的。","连小纸鹤伙伴都夸我精神！"]},"motion":{"fx":"plane","water":false,"tip":-30,"vibe":"quirky","tempo":1.1,"amp":1.0,"limb":"beat","tricks":[["act","plane"],["roll","leaf"],["shrink","letter"],["pounce","gem"]],"jumps":["glide","flip","hop3","float"],"hide":"cling","reunion":"parade"}},"Num5":{"actor":["咕嘟冒泡的探险艇","潜望镜配圆舱底写成 5，发条一拧就探海底！","#184a6b","潜望镜转圈 咕嘟冒水泡 拧紧小发条 闪亮探照灯","浮在水面摇 擦擦潜望镜 吱嘎上发条 晃晃圆舱底","转转潜望镜 拍拍圆肚舱 拨拨小发条 舱壁敲三下","拧条潜深海 咕嘟潜深水 螺旋桨狂转 鱼雷式前冲","发条崩一声 冒泡冒成串 潜望镜打转 舱底震咚咚","破水冲天跃 垂直扎深潜 螺旋上浮升 圆舱砸水花","拎着潜望镜 螺旋桨空转 发条咔哒响 舱底滴水珠","扑通回海面 晃稳圆肚子 吐串大水泡 探灯照四方","拧条沉下去 缩进深海沟 潜望镜回头 留串小气泡","镜筒先升起 转圈偷瞄你 冒个小水泡 露个5字镜","破浪喷水花 鸣响小汽笛 绕着你转圈 发条拧满格"],"dialogue":{"pat":["潜望镜三百六十度扫到你啦！","圆鼓鼓的舱底，抗压性能一流。","顺时针多拧两圈，待会跑得快。","咚咚咚，里头全是我存的贝壳。","镜片擦亮了，深海也能看得清。","钢板虽厚，被你一摸就变暖了。"],"trick":["吱嘎拧满发条，咕嘟，深海出发！","水压升上来啦，稳稳往下潜！","尾部螺旋桨开足，水花搅成漩涡！","航道清空，全速往前冲刺！","5 的钩底兜住气泡，越潜越顺！","水底亮着发光水母，要看吗？","齿轮咬合，发条动力还剩八成！","拉出一条白浪线，鲸鱼都追不上！"],"combo":["哎呀，发条拧过头崩了一声！","咕嘟咕嘟，舱顶变成气泡泉了！","镜筒转得太快，水底在天旋地转！","像敲铁皮鼓似的，鱼群都吓跑啦。","别再上弦啦，再拧要飞出水面了！","一口气吐出十几个大泡泡！"],"jump":["蓄足发条，哗啦破水蹦上天！","垂直俯冲扎水，直接潜回深海！","螺旋桨朝天，旋着水柱往上升！","圆肚皮一拍水面，浪花翻三丈！","飞出水面那一刻，阳光真耀眼！","咕嘟一声，一头扎进清凉大海！"],"land":["扑通落水，重新回到舒适区！","不倒翁一样的圆舱，晃两下就稳。","排气阀咕嘟两声，压舱水正常。","打开探照灯，确认四周安全！","溅起两米水花，差点淋到海鸥。","Num 5 稳稳浮起，准备下一航段。"],"hide":["缓缓下沉了，但心里舍不得上浮。","躲进海沟里，太黑了会想你的。","潜望镜还偷偷朝你这边望呢。","冒一串气泡做记号，好让你找到。","发条松一点，慢慢沉进水底。","随时敲敲水面，我就立刻上浮。"],"reunion":["紧急上浮！喷着水花来见你啦！","呜——潜艇汽笛响彻整个海湾！","围着你转圈冒泡，开心到螺旋升天！","发条拧满格，今天能陪你潜一整天！","冲出水面那一刻，满眼都是你！","咕嘟，出发！新航程现在开始！","搅出一圈欢迎漩涡，接住我！","动力十足，快带我去探险吧！"],"wear":["潜艇换新漆，防水又防刮！","这配色下到深海也绝对抢眼！","注意别把我的潜望镜遮严实了。","连发条钥匙都跟着镀金啦！"]},"motion":{"fx":"bubble","water":true,"tip":-60,"vibe":"bold","tempo":1.0,"amp":1.05,"limb":"reach","tricks":[["act","bubble"],["dive","splash"],["spin","gear"],["dash","foam"]],"jumps":["breach","dive","spin","slam"],"hide":"dive","reunion":"splash"}},"Num6":{"actor":["爱滚圈的毛毛虫车轮","我把自己卷成6字车轮，咕噜噜滚遍桌面！","#2d7a47","竖起触角瞄准 抱紧尾尖准备 履带脚轻踏 卷成圆6待命","原地慢悠悠转 啃口嫩叶垫肚 翘尾晃成6字 擦亮绿绒毛","缩成圆球蹭蹭 触角害羞卷起 露肚皮给挠 咕噜滚半圈","抱尾滚轮冲 履带高速连滚 贴地极速冲刺 弹跳画个大6","连续三周翻滚 触角震成波浪 履带脚哒哒响 甩出小绿叶","前滚翻越键帽 三连弹跳起步 陀螺旋转升空 重轮压地回弹","松尾拉成直虫 绒毛脚乱蹬 死死勾住指尖 卷着6字晃荡","车轮稳稳着陆 滚两圈刹住 抖落身上灰尘 顺势摆出6形","抱尾滚进边缝 触角勾住屏幕 倒滚偷看一眼 卷成小团躲好","探出两根触角 绿脑袋挤出来 贼溜溜扫桌面 翘出圆尾巴尖","咕噜滚回掌心 连跳三下欢呼 扑上来抱指头 翻滚绕圈庆祝"],"dialogue":{"pat":["咕噜，揉成团才舒服！","别碰触角，会打结的！","小脚痒得直蹬空气！","摸太久要滚偏航啦！","圆滚滚的6字求贴贴！","触角弯成问号给你看。"],"trick":["咕噜噜，6字车轮发车！","看我履带脚无影连环滚！","小数字6也有超跑速度！","嘭嘭嘭，弹成完美6号！","咬住尾巴就是全地形轮！","转晕了，先找找北在哪。","尘土飞扬，别挡虫道！","Num6赛道今天我包场！"],"combo":["连滚三圈，轮胎发烫啦！","哎哟，触角变成弹簧了！","十六条腿节奏全乱啦！","零食叶子都被震出来啦！","三连击像踩了涡轮！","信号天线快震成波浪啦！"],"jump":["抱紧尾巴，空中转体6！","一二三，履带三级跳！","绿旋风车轮起飞咯！","肚皮先着垫，稳稳回弹！","风把绒毛吹得倒着长！","每跳一下都像踩棉花！"],"land":["咕噜停稳，完美入库！","急刹车，尾巴差点松手！","抖抖绒毛，灰尘拜拜！","落地自动盘回6字形！","橡胶履带就是不打滑！","惯性太大，多滚了半圈。"],"hide":["咕噜溜边，我舍不得走。","触角勾着边边不放开！","倒车回去再瞄你一眼。","卷成小绿团等你来找！","缝隙窄窄的，好想你呀。","拉一下触角我就出来！"],"reunion":["咕噜噜，直奔你手心！","连蹦三下，开心到打滚！","抓紧指尖不准再躲啦！","绕着你转三个胜利圈！","终于等到方向盘主人！","小履带高兴得直打拍！","今天也要一起滚遍全图！","6号车轮满血回归咯！"],"wear":["新涂装！像不像冠军赛车？","这身打扮不影响我抱尾！","绿毛配新衣，回头率爆表！","快看，车轮也换新皮肤啦！"]},"motion":{"fx":"dust","water":false,"tip":45,"vibe":"bouncy","tempo":1.15,"amp":1.1,"limb":"wave","tricks":[["act","dust"],["roll","gear"],["dash","leaf"],["bounce","confetti"]],"jumps":["flip","hop3","spin","slam"],"hide":"roll","reunion":"bounce"}},"Num7":{"actor":["干劲十足的工地小吊车","我架起横臂立成7字塔吊，什么重箱都能吊起来！","#c46210","伸长吊臂测距 挂钩轻轻晃荡 斜塔稳住底座 亮出安全警示","拉紧钢丝绳索 检查液压齿轮 擦亮黄色漆面 轻晃铁钩待工","收低吊臂点点 铁钩害羞轻晃 塔身微微前倾 鸣笛两声示好","甩钩吊重箱 重箱稳落砸地 横臂旋风扫圈 飞跃斜塔吊装","铁钩叮当连敲 钢索绷紧震颤 齿轮咔哒飞转 爆出施工火花","重锤借力震跳 前空翻越斜塔 液压喷射升空 吊臂螺旋起飞","铁钩死死勾住 吊臂悬空摇摆 履带底盘乱踢 钢索拉成直线","支腿稳稳撑地 铁钩收好归位 拍掉工程灰尘 摆正7字塔身","铁钩扒住桌边 吊臂缩进斜塔 回头望向工地 抓紧绳索藏好","探出黄色吊臂 挂钩悄悄垂下 塔顶闪过小灯 露出7字弯角","鸣笛列队归来 甩钩献上礼盒 支腿原地敬礼 举起铁钩欢呼"],"dialogue":{"pat":["交给我来吊，包稳的！","别抓铁钩啦，会摇晃！","再摸驾驶室要超载咯！","嘀嘀，收到摸头指令！","斜塔虽斜，干活可直！","挂钩擦得亮闪闪的吧？"],"trick":["看准落点，甩钩起吊！","咚！十吨重箱精准落位！","横臂大回环，注意避让！","7字塔吊飞身抢修任务！","这点重量，小菜一碟！","底座稳如泰山，没晃吧？","风速正常，全速旋转中！","Num7高空作业第一名！"],"combo":["当当当，铁钩敲出火星！","钢丝绳绷成吉他弦啦！","齿轮转速拉满，咔哒响！","工地特效直接拉满啦！","连敲三下，是在验钢材吗？","别抖啦，箱子快挂不住！"],"jump":["铁锤砸地，借力弹射！","斜塔算啥，翻过去就行！","液压满格，塔吊起飞！","横臂当桨，螺旋升空！","起跳前先拉响安全铃！","空中转体，钢索别打结！"],"land":["四根支腿锁死，稳了！","挂钩归位，安全第一！","干完一票，拍拍工地灰。","立正！标准7字斜塔造型！","这地面承重力满分！","差点把铁钩甩进草丛。"],"hide":["铁钩勾住边边不想走！","收起横臂，但心还在你那。","没有我吊箱子你行不行？","拉一下钢索我就爬上来！","边边再借我挂一会儿。","下班躲会儿，随时叫我！"],"reunion":["嘀嘀嘀，工程队归位！","用铁钩给你吊来一份甜点！","7号小吊车向你敬礼！","终于又有新工程可以吊啦！","工地不能没有总指挥！","这箱装满了好心情，接好！","钢索上足油，干劲满满！","交给我来吊，今天包满意！"],"wear":["新涂装比工地反光背心还亮！","戴上新装备，吊十吨也不喘！","这身帅气，斜塔都要直三分！","安全帽配新衣，绝配！"]},"motion":{"fx":"gear","water":false,"tip":-60,"vibe":"bold","tempo":1.0,"amp":1.05,"limb":"reach","tricks":[["act","rope"],["slam","spark"],["spin","gear"],["leap","flag"]],"jumps":["slam","flip","rocket","spin"],"hide":"cling","reunion":"parade"}},"Num8":{"actor":["梦想登月的双层漫游车","我把两层太空舱叠成8字，踩着小履带去月球散步！","#2b4c7e","双舱对准方向 探照灯亮起来 履带轻碾桌面 倒数准备登月","上下舱微晃 雷达慢扫星空 履带空转热身 测量桌面引力","上舱盖轻点头 雷达羞涩打转 双舱叠紧靠拢 闪烁蓝色信号","双舱跃月表 低重力悬浮飘 月尘里三连弹 推进器冲月坑","舱门叮当轻响 履带踩出月尘 探照灯频闪 喷出小星光","太空失重缓飘 尾部点火发射 月面三连轻跳 后空翻越陨石","履带悬空乱蹬 上舱晃得东倒 抓紧地面信号 像脱离了轨道","减震架稳着陆 溅起一圈月尘 探照灯扫四周 双舱摆回8字","切换隐身模式 缩进暗面阴影 留下一闪星标 偷偷瞄着地球","探出圆形舷窗 雷达扫过桌面 亮起着陆灯 露出双舱顶盖","星际飞扑回航 履带兴奋直转 亮起登月彩灯 绕着指尖漫游"],"dialogue":{"pat":["收到地面指令，准备登月！","别摸雷达罩，信号会乱飘！","两层太空舱挤一挤更暖和。","蓝灯亮起，代表我很开心！","上舱载梦想，下舱装零食！","雷达扫到一只温柔的手。"],"trick":["三二一，双舱跃上月表！","失重飘起来，像朵小云！","噗噗噗，月尘踩起来真软！","推进器全开，跨越环形山！","8字双舱绝不会散架！","在轨道上飘着数星星！","每弹一下都是月球一小步！","Num8号漫游车全速前进！"],"combo":["舱门震开了，快扶好帽子！","履带踩出满屏银色月尘！","灯闪三下，是摩尔斯电码！","震出一把星星送给你！","双舱抗震测试，勉强过关！","脚印留成一串小8字！"],"jump":["引力变小啦，慢慢飘上去！","点火！双舱火箭发射！","一跳二跳三跳，踩月亮！","后空翻躲开小陨石！","悬在半空看地球真圆！","尾焰是蓝色的星尘味！"],"land":["鹰爪减震架，着陆成功！","噗！溅起一圈银色月尘！","先扫一圈，有没有月球兔？","叠回标准8字，休眠待命！","桌面重力比月球大一点。","鞋底沾满宇宙尘埃啦。"],"hide":["躲进暗面，其实超想你。","月球背面好冷，快接我！","留颗小星星当联络暗号。","隔着屏幕偷看地面指挥官。","信号舍不得彻底断开。","喊一声登月，我就出来！"],"reunion":["飞扑着陆，抱住地球指挥！","小履带高兴得冒火星啦！","全舱彩灯为你点亮！","把你的指尖当成新月球！","跨越光年也要扑回你这！","这次带了一口袋月光回来！","8号漫游车全频段在线！","下一站去你掌心漫步！"],"wear":["新宇航服，防辐射又帅气！","双层舱换新漆，月球最靓！","这身涂装适合拍登月大片！","连小履带都配上新花纹啦！"]},"motion":{"fx":"star","water":false,"tip":-35,"vibe":"quirky","tempo":0.95,"amp":1.0,"limb":"lift","tricks":[["act","star"],["hover","cloud"],["bounce","dust"],["leap","rocket"]],"jumps":["float","rocket","hop3","backflip"],"hide":"blink","reunion":"pounce"}},"Num9":{"actor":["信号满格的轨道小卫星","我拖着弯天线在轨道画出9字，嘀嘀给你发满格信号！","#4a3b8c","竖起弯天线接收 太阳翼微微展开 轨道灯闪烁嘀嘀 锁定地面坐标","沿9字轨道滑行 收集一缕星光 弯天线轻轻摆 校准信号波段","折叠太阳翼贴贴 弯天线羞涩打卷 信号灯暖暖闪烁 发出嘀嘀撒娇","展翼发强波 轨道高速旋舞 随电波律动摇摆 折跃闪现换轨","连续发射电波 太阳翼啪啪扇 天线弯成问号 震落一串星环","展开双翼滑翔 陀螺自转升空 沿轨道轻轻飘 翻身绕弯天线","天线被拽直了 太阳翼乱扑腾 失去轨道惊呼 拼命发求救波","收拢双翼降落 弯天线先探地 稳稳画圆停泊 亮起满格绿灯","弯天线勾住边 回头偷看信号 缩进轨道阴影 留半截天线尾","探出弯弯天线 太阳翼露一角 闪过两声嘀嘀 卫星圆头偷瞄","绕着你转圈圈 展开双翼拥抱 发射满格爱心 嘀嘀唱起欢歌"],"dialogue":{"pat":["嘀嘀，太阳翼合起来抱抱！","天线弯得像9字，别扯直！","信号格从三格跳到满格啦！","嘀——这声是专属加密撒娇！","你的掌心比太阳能板还暖。","天线尖尖也被摸得亮晶晶。"],"trick":["嘀嘀，全频段信号满格发射！","沿着9字轨道跳一支圆舞曲！","收到宇宙电台，跟着摇摆！","咻！瞬间折跃到新轨道！","方圆十里都能收到我的波！","自转加公转，头可不晕！","电波一圈圈荡出去真好看。","Num9卫星变轨成功，嘀嘀！"],"combo":["嘀嘀嘀，强波连发不停啦！","别敲啦，太阳翼要拍断啦！","信号过载，天线打成结了！","震出一串小信号环给你！","三连击，是在发加急电报吗？","翅膀扇得像两把小扇子！"],"jump":["太阳翼打开，乘着太阳风滑！","卫星自转校准，嗖地升空！","顺着9字弧线飘起来真轻！","后空翻别绊到弯尾巴啦！","滑翔时还能顺便充个电！","转成一颗亮闪闪的小陀螺！"],"land":["双翼收起，平稳入轨停靠！","弯天线先碰地，哎哟好软！","圆滚滚落地，画个标准9！","嘀嘀，桌面信号满格五颗星！","降落姿态优雅得像跳芭蕾。","天线弹了两下，毫发无伤！"],"hide":["弯天线勾住边，不想断联。","躲到边边还偷偷发嘀嘀！","进阴影区充会儿电就回来。","故意留着天线尾给你找！","信号弱了一格，快来拉我！","没有你，轨道空荡荡的。"],"reunion":["绕着你转三圈，信号复活！","太阳翼全开，抱个满怀！","嘀嘀！发送满格心动波！","卫星电台为你播报好消息！","终于重新连上地面站啦！","9号卫星永不失联，嘀嘀！","刚才攒的电波全送给你！","今天也是满格陪伴的一天！"],"wear":["镀金新涂层，反光亮瞎眼！","换新装后，信号又强了一倍！","这身打扮在太空最时髦！","连弯天线都戴上小装饰啦！"]},"motion":{"fx":"ring","water":false,"tip":75,"vibe":"grace","tempo":0.9,"amp":0.95,"limb":"beat","tricks":[["act","ring"],["spin","spark"],["sway","note"],["shrink","portal"]],"jumps":["glide","spin","float","backflip"],"hide":"peek","reunion":"twirl"}},"NumAdd":{"actor":["元气满满的加号直升机","我把机舱伸成加号，头顶旋翼一转就带你起飞！","#0f766e","旋翼预热慢转 四向机舱展平 亮起航行绿灯 准备随时起飞","旋翼突突空转 机舱轻晃稳悬 吹散桌面浮尘 摆正十字加号","旋翼放慢轻扇 机头亲昵蹭手 四角机翼抖抖 亮灯开心闪耀","旋翼盘旋升空 稳悬云端巡逻 十字机身旋舞 俯冲护航扑击","旋翼狂转成风 机身震得嗡嗡 甩出小螺旋桨 吹起一阵欢呼","垂直喷射起飞 乘着气流滑翔 螺旋桨转升空 空中翻个加号","旋翼被按住啦 四角机舱乱摆 拼命扇风挣扎 滑橇悬空蹬蹬","滑橇稳稳停机 旋翼缓缓停转 吹散最后一缕风 摆好加号停泊","滑橇扒住桌边 旋翼舍不得停 回头吹风道别 缩进边角待命","旋翼先露半截 探出机舱玻璃 亮起小航灯 露出加号一角","旋翼转成彩环 俯冲贴近手心 吹出欢迎微风 转圈欢呼归队"],"dialogue":{"pat":["旋翼放慢，怕风吹乱你头发！","加号机头蹭蹭，给你加满元气！","摸四个角像在给我做体检。","航灯一闪一闪，心情加倍好！","头顶小风扇为你吹凉风！","Num+号随时待命起飞！"],"trick":["旋翼转起来啦，直线升空！","十字机身超稳，空中定格！","加号转起来就变成大风车！","呼叫塔台，俯冲护航开始！","气流太棒，飞得比键帽高！","从高空看桌面像小积木城。","旋转加号，快乐直接翻倍！","嗡嗡嗡，救援直升机到场！"],"combo":["旋翼转出龙卷风，抓稳啦！","再敲，加号要震成乘号啦！","备用的小螺旋桨都飞出来啦！","把桌面纸片全吹跑咯！","三连击像踩了涡轮增压！","机身嗡嗡响，像在唱摇滚！"],"jump":["不用跑道，原地垂直起飞！","关掉引擎，顺着风滑翔！","旋翼越转越快，冲上云霄！","空中翻身，正反都是加号！","起飞气流把灰尘吹光啦！","像一片带桨的绿叶在飞！"],"land":["滑橇着地，完美停机坪！","旋翼慢慢停，余风还在吹。","降落顺便帮你清清桌面！","停稳了，标准加号请检阅！","这降落技术能拿满分吧？","引擎熄火，休息五秒钟。"],"hide":["滑橇勾住边，不想飞走呀。","旋翼还在转，等你叫起飞！","回头吹口微风，别忘了我。","临时停机坪在桌边，随时喊！","边边风有点大，抓紧着呢。","只要你伸手，立刻复飞！"],"reunion":["旋翼转起来，快乐加加加！","直飞你掌心，降落成功！","先给你吹阵清凉小微风！","加号直升机全速归队报到！","等你的信号灯等好久啦！","今天也要一起飞高高！","元气加满，麻烦加零！","旋翼嗡嗡唱着欢迎歌呢！"],"wear":["新涂装超酷，像特技飞机！","穿上新衣，空气阻力都变小！","这身配色在云端最显眼！","连旋翼尖都换了新花纹！"]},"motion":{"fx":"rotor","water":false,"tip":-50,"vibe":"bouncy","tempo":1.2,"amp":1.15,"limb":"beat","tricks":[["act","rotor"],["hover","cloud"],["spin","plane"],["pounce","confetti"]],"jumps":["rocket","glide","spin","flip"],"hide":"cling","reunion":"twirl"}},"NumSub":{"actor":["追风的轻盈滑翔翼","把两侧机翼拉成一条横杠，我就能借着风贴地滑行啦。","#1e5f74","展翼测测风向 翼尖轻点致意 迎风微微抬头 伸直成条减号","双翼轻晃借风 整理碳纤翼骨 收拢尾舵休息 贴风微微浮起","收翼贴着掌心 翼尖轻轻蹭蹭 抖落几片落叶 晃晃机身撒娇","侧翼俯冲滑翔 乘风悬停托云 平翼破风冲刺 横杠旋风回转","连按三声风哨 机翼嗡嗡震颤 急转画出横杠 散出满屏云朵","展翼贴风滑翔 乘流缓降飘飞 迎风前空翻翼 仰风后空翻身","双翼死死兜风 翼尖划出气流 侧身稳住航向 尾舵拼命摆正","贴地轻擦减号 顺风滑出长线 收翼稳稳停机 抖落一路云絮","翼尖钩住桌边 滑进风隙偷看 留半边翼给你 贴边慢慢收翅","翼尖先探出来 尾舵轻轻扇风 探头侦察气流 横杠露出一角","迎风盘旋欢呼 贴着风飞扑来 翻出云圈相迎 展开双翼打转"],"dialogue":{"pat":["嘘，风一停我就靠进你手里。","翼尖痒痒的，别戳穿帆布啦。","刚顺风捎来两片干爽银杏叶。","机翼晃两下，心情就变轻啦。","掌心比高空暖和好多呢。","翼尖蹭蹭你，算作顺风签名。"],"trick":["侧翼压低，搭一程顺风俯冲！","借块白云垫着，半空打个盹。","拉平减号，呼地切开逆风！","横杠转成风车，吹跑小烦躁。","俯冲到桌面三厘米才拉起！","云朵软乎乎的，刚够托住翼骨。","这记直飞把坏天气也减去啦！","旋风回转完，尾舵还在微颤。"],"combo":["连吹三声风哨，起飞信号到！","机翼嗡嗡抖，快被你点起飞啦。","急转划出长减号，帅不帅？","一连串云朵全被我抖落下来！","三声哨响，刚够攒满一阵风。","再点下去，碳纤翼骨要起舞咯。"],"jump":["贴着风滑出去，省力又潇洒！","迎着上升气流，慢悠悠飘一会。","呼！迎风翻个跟头看云海。","仰面后空翻，晒晒机腹！","借你指尖的力，滑过半张桌！","缓降时风声像在哼轻音乐。"],"land":["贴地擦出一条干脆的减号！","顺风滑行十厘米，完美进场。","收翼停稳，轮子都没晃一下。","抖抖翅膀，掉下两团软云絮。","着陆点画条杠，明天继续飞。","滑停在手边，刚好接住余风。"],"hide":["翼尖钩住桌沿，风吹不走我。","躲进风隙里，悄悄看你忙。","留半边机翼露着，随时唤我。","慢慢收起翅膀，舍不得降落。","抓紧桌边，等下一阵顺风。","缩在角落，翼骨还记着你。"],"reunion":["顺风盘旋一圈，终于等到你！","贴着风扑进手里，差点刹不住！","刚在天上画了个云圈送你！","展翼转个大圈，风也变甜了！","哇，这股热风把我也吹回来啦！","再不起飞，翼骨都要生锈咯。","这趟云圈航线专程为你绕的！","转到眼晕也要向着你滑行。"],"wear":["换上新涂装，风阻都变小了！","这身配色配碳纤翼骨绝了！","新翼膜反着光，高空最显眼。","穿这么帅，该去巡航一圈啦。"]},"motion":{"fx":"plane","water":false,"tip":-25,"vibe":"chill","tempo":0.95,"amp":1.1,"limb":"beat","tricks":[["act","plane"],["hover","cloud"],["dash","ring"],["spin","leaf"]],"jumps":["glide","float","flip","backflip"],"hide":"cling","reunion":"twirl"}},"NumMul":{"actor":["爱游泳的星光水母","把六条发光触手摆成星号，我在深海里也能游成一颗小星星。","#5c3b9e","伞盖闪出微光 触手摆成星号 吐串发光泡泡 轻晃伞边打招呼","伞膜一鼓一收 触手慢悠打结 梳理六道星芒 随水波轻轻飘","软伞贴紧指腹 触手勾住指尖 发光点亮星纹 蹭得满手微光","六星旋涡绽放 触手卷出星泡 深潜拍起星浪 半透明伞浮光","连敲星号发光 伞盖咚咚回响 触手卷成麻花 溅出满池星泡","收伞扎进水花 跃浪顶出星冠 撑伞慢悠飘落 六触手螺旋升","六条触手乱飘 伞盖被风吹扁 拼命喷水稳住 卷紧星尖护身","水花托住伞身 触手铺成星阵 轻弹两下停稳 抖落几颗海星","悄咪咪潜入水 留条触手给你 探半个伞盖望 顺着水流退边","星尖先探水波 伞边闪出微光 冒出两个泡泡 六芒露出一角","跃水喷出星虹 游着旋涡扑来 触手全开鼓掌 亮成小夜灯转"],"dialogue":{"pat":["伞盖软乎乎的，别按太扁哦。","触手缠住指尖，算牵手成功！","被你摸一摸，星纹都亮啦。","满手微光分你一半暖暖手。","贴着你的时候，海流都变慢了。","六条触手哪条最软？猜猜看。"],"trick":["六条触手齐转，星涡开灯咯！","噗噜噜，卷出六颗许愿星泡。","潜进浪底一拍，星浪溅满天！","半透明的伞在发光，看见没？","星星也会游泳，还自带星号！","戳破这个泡泡，里面藏着星光。","深海打水仗，我可从没输过。","像不像飘在桌面上的小银河？"],"combo":["乘号被敲亮啦，星光翻倍！","伞盖咚咚响，像在水下打鼓。","哎呀，六条触手缠成麻花了！","噼里啪啦，溅出一池星泡！","每敲一下，亮度就乘以二哦。","伞盖都被你拍出回音啦。"],"jump":["收伞！标准水母式跳水！","冲出浪面，戴上一顶星光冠。","撑开小伞，像颗慢吞吞的星。","六条触手拧着往上螺旋升空！","水花没溅到键盘上吧？","跃出水面那秒，星星都看呆啦。"],"land":["水花软软托住，一点都不疼。","六条触手铺开，刚好是个星号。","伞边弹两下，像果冻落盘子。","抖一抖，掉出两颗迷路小海星。","水波散开，我乖乖停好啦。","摆好星阵，随时听候差遣！"],"hide":["咕噜潜进水边，别忘记我哦。","留一条星星触手给你牵着。","露半个伞盖，偷偷看你在干嘛。","顺着水流退边，心里还亮着。","水里好安静，想听你敲键盘。","触手勾勾空气，舍不得潜走。"],"reunion":["跃出水花喷出星虹迎接你！","游着旋涡扑过来，接住我！","六条触手一起拍拍，超开心！","点亮小夜灯，围着你转圈圈！","终于游回来啦，水花带星光！","转晕也没关系，撞进你怀里。","乘号水母归队，快乐翻倍！","亮得能照亮整块小键盘了吧？"],"wear":["新裙摆飘起来，更像小星星！","这颜色配我的透明伞绝配！","穿上新装，在深海也超显眼。","今天是走优雅路线的星号！"]},"motion":{"fx":"star","water":true,"tip":35,"vibe":"grace","tempo":0.85,"amp":1.15,"limb":"wave","tricks":[["act","star"],["spin","bubble"],["dive","splash"],["hover","gem"]],"jumps":["dive","breach","float","spin"],"hide":"dive","reunion":"splash"}},"NumDiv":{"actor":["踩浪的斜管冲浪手","顺着这根斜斜的水管滑下来，我就是键盘上最会冲浪的斜杠！","#0d6e7a","斜管冒出浪头 踩板歪头吹哨 甩出一串水花 摆出斜杠站姿","管口咕嘟冒泡 擦亮冲浪小板 随浪晃出节拍 顺着斜坡小憩","收浪贴靠掌心 管口蹭蹭指头 吐出清凉水雾 摇晃斜管撒娇","斜管冲浪喷泉 扎进管底翻浪 斜线贴浪飞驰 管内打转卷浪","连按管口喷水 浪板啪啪打拍 斜管嗡嗡共鸣 炸出满屏白沫","踏浪冲出管口 斜身扎进浪心 浪尖前空翻板 水上三连打漂","踩紧浪板别掉 管口乱喷水花 歪着身子找浪 死死扒住斜管","滑出漂亮水痕 踏浪稳稳刹车 管底拍起白沫 甩干头发亮板","顺着水流滑边 管口偷吐泡泡 留半截板给你 缩进水帘躲好","管口先喷水花 浪板探出半寸 冒出小水滴看 斜管露出一截","踏着喷泉冲出 顺浪飞扑过来 甩出彩虹水花 踩板转圈欢呼"],"dialogue":{"pat":["浪花先收一收，靠过来歇会儿。","管口凉丝丝的，蹭你手心挺好。","噗，喷点清凉水雾给你降温！","斜管晃一晃，水声哗啦啦响。","顺着浪花走，累了就躺会儿。","别看管子斜，靠着可稳当啦。"],"trick":["斜管喷泉开机，顺着浪花冲！","扎进管底打个滚，浪花翻倍！","贴着斜线飞驰，风都追不上！","在管子里打转，卷出小漩涡！","这道斜杠喷泉够清凉吧？","管底水压正足，还能再滑一圈！","除号斜线滑行，烦恼一分为零！","水花转完一圈，头发都甩蓬啦。"],"combo":["按太快啦，管口变高压水枪咯！","浪板啪啪拍水，节奏感拉满！","水管嗡嗡震动，浪头要溢出来！","哗啦！满屏幕都是白浪沫！","三连按就是三次冲浪发车！","浪板都要被这节拍震跳起来啦。"],"jump":["踩着浪头冲出管口，起飞！","斜着身子扎进浪心，爽快！","浪尖前空翻，板底都没沾水！","水上三连弹跳，像打水漂！","管口一顶，直接飞到云边！","扎进水里那下，清凉透顶！"],"land":["贴地滑出一条潇洒的斜线水痕！","踏浪急刹，白沫刚好停在鞋边。","管底拍出浪花，稳稳落地！","甩干水珠，亮出我的冲浪板！","顺着坡度降落，丝滑得没话说。","刹车水花溅起来，凉快吗？"],"hide":["顺着水流滑边，别把板弄丢。","管口咕嘟冒泡，提醒你我在这。","半截浪板露在外面，随时叫我。","缩进水帘后面，偷偷擦浪板。","水流往边上流，可心还挂着你。","吐串泡泡当暗号，快拉我嘛。"],"reunion":["踩着大喷泉冲出来见你啦！","顺着浪头飞扑，稳稳接住我！","甩你一身带彩虹的清凉水花！","踩在浪板上转圈，开心到冒泡！","水压满格，冲浪搭档回来咯！","这趟急流直接把我送到你面前！","看这七彩水雾，专程喷给你看。","转两圈站稳，今天也顺着浪走！"],"wear":["新冲浪服防水又亮眼，帅！","配这根斜管，海边最靓的仔！","换上新板，能多滑三道浪！","这身装扮，连海鸥都要点赞。"]},"motion":{"fx":"splash","water":true,"tip":-40,"vibe":"bouncy","tempo":1.15,"amp":1.15,"limb":"lean","tricks":[["act","splash"],["dive","foam"],["dash","drop"],["roll","bubble"]],"jumps":["breach","dive","flip","hop3"],"hide":"dive","reunion":"splash"}},"NumEq":{"actor":["守时的双轨小缆车","车厢在上面跑，轨道在下面撑，我们两条平行线凑成等号刚刚好。","#9e3c24","车灯闪两下亮 叮当摇响车铃 摆正两条平行 探窗挥挥小旗","车厢轻晃校表 擦亮底下铁轨 滑轮咔哒上油 等号稳稳对齐","车顶贴贴掌心 车铃轻响一声 车窗暖灯亮起 轨道蹭着指尖","双轨同步对滑 车厢晃出火花 平行极速发车 到站三连报时","连按三次车铃 滑轮咔哒狂转 车厢上下齐抖 冒出彩色车票","车厢三段跳轨 连带轨道翻身 双轨齐落压线 滑轮吊着缓降","车厢死扒滑轮 铁轨晃成波浪 叮当急促响铃 努力保持平行","卡回平行轨道 车门叮咚开启 滑轮稳稳咬轨 亮出准点绿灯","倒车滑进站台 留段铁轨给你 车窗偷瞄外面 慢吞吞退进边","车头探出站台 铁轨先伸半寸 车灯照照外面 等号露出一头","鸣笛进站巡游 车厢冲出相迎 撒出纪念车票 双轨齐晃欢呼"],"dialogue":{"pat":["车顶平平的，摸起来很稳吧？","叮当，按响车铃代表心情好！","车厢暖灯亮了，专程照着你。","下面的铁轨也蹭蹭你指尖。","两条线并排贴着，刚刚好。","再摇一声铃，免费请你坐一程。"],"trick":["上下两轨同步对滑，准点！","滑轮擦出小火花，动力十足！","两条平行线，极速发车咯！","叮叮叮，三连报时到站啦！","车厢在上面跑，轨道稳稳托着。","火花一闪，像放了迷你烟花。","等号两横齐头并进，谁都不掉队！","准点率百分百，这就是双轨！"],"combo":["叮叮叮，谁在连按乘车铃呀？","滑轮咔哒狂转，快要超速啦！","车厢和铁轨一起跟着节拍抖！","噗噗噗，吐出一堆彩色车票！","三声铃响，发车仪式完成！","轮轴都转热乎了，真带劲。"],"jump":["车厢连跳三段，跨过小山坡！","连着底轨一起翻个大跟头！","两条线齐刷刷压线落地！","吊在钢索上，慢悠悠降落。","跳轨三连，乘客请扶稳扶手！","落地那刻，两横依然绝对平行！"],"land":["咔哒，精准卡回平行轨道！","叮咚，车门打开欢迎光临！","滑轮死死咬住轨面，稳得很。","站台绿灯亮起，一秒都不差！","两条线落定，刚刚好对齐。","本趟列车平安抵站，请下车。"],"hide":["慢慢倒车进站，回头看着你。","留一段铁轨在外面等你招手。","趴在车窗边，悄悄瞄你几眼。","舍不得发车，车轮转得可慢了。","回站台歇歇，随时准备重发。","车窗灯还留着，一唤就出来。"],"reunion":["呜——鸣笛巡游，准时来见你！","车厢冲出站台，飞扑到跟前！","撒一把纪念车票，今天免费坐！","上下两条轨一起欢呼摇摆！","等号重逢，快乐和想念相等！","这趟专列只载着开心开过来！","每张车票上都印着你的名字。","双轨对齐，今天也是刚刚好！"],"wear":["车厢换新漆，像观光专列啦！","连轨道都跟着蹭了新光泽。","这身涂装，乘客肯定挤满车！","新造型准点上线，欢迎乘车。"]},"motion":{"fx":"gear","water":false,"tip":-20,"vibe":"quirky","tempo":1.0,"amp":0.95,"limb":"reach","tricks":[["act","gear"],["sway","spark"],["dash","ring"],["bounce","confetti"]],"jumps":["hop3","flip","slam","float"],"hide":"roll","reunion":"parade"}},"NumEnter":{"actor":["准点送达的回车吊梯","货梯往下一落再向左一拐，我把每份惊喜都挂在回车箭头上送到啦。","#a85513","吊钩轻敲两下 货梯亮起绿灯 弯出回车箭头 叮声礼貌报到","绞盘慢慢收绳 晃晃悬挂货箱 检查左拐轨道 货梯上下微调","吊钩挂住手指 货梯蹭蹭掌心 叮当摇响门铃 暖灯照亮包裹","吊钩起落送货 折角重拍确认 绞盘旋风收绳 左拐飞扑投递","连按三声叮响 绞盘嗡嗡急转 货箱啪嗒连弹 散出满屏礼花","货梯急升冲顶 吊钩重落砸地 钢索螺旋上吊 拐角后空翻钩","吊钩死死勾住 钢索紧绷打晃 货箱左右摇摆 左拐死守阵地","叮咚精准到站 货箱稳稳卸下 吊钩收好归位 贴上签收贴纸","吊钩扒住桌沿 货梯倒升回仓 留截钢索给你 缩进拐角偷看","吊钩先垂下来 货梯探出拐角 绿灯一闪一闪 箭头露出一尖","挂着礼物扑来 叮声敲响重逢 飞快甩绳转圈 递上头号包裹"],"dialogue":{"pat":["吊钩轻轻勾住你，不会弄疼！","货梯贴着掌心，暖烘烘的。","叮！门铃响了，请查收开心。","小暖灯一亮，包裹更显眼啦。","钩子只勾住手指，绝不乱拉。","响一声叮，就多送一份好运。"],"trick":["叮，货物送到！吊钩稳稳降落！","往下再向左一拐，重拍确认！","绞盘旋风收绳，一秒不耽误！","左拐飞扑投递，使命必达！","今天这趟货箱装满了好消息。","回车箭头一拐，敲定所有约定！","钢索收得利索，半点不拖泥带水。","这件急件可是专程为你加急的！"],"combo":["叮叮叮！连续签收三份快乐！","绞盘转得飞起，钢索直冒风！","货箱在梯子里啪嗒连跳三下！","啪！包裹炸出满屏彩色礼花！","每叮一声，就有一件货送达。","别摇啦，箱子里的糖要洒出来！"],"jump":["货梯拉满马力，直冲顶楼！","吊钩带着分量，轰地砸下来！","钢索拧着往上，螺旋升吊！","顺着回车拐角，后空翻甩钩！","十楼直达，比火箭还快两秒！","这记重落，地基都抖了三抖。"],"land":["叮咚，精准停在一楼卸货区！","货箱轻手轻脚放好，没磕着吧？","吊钩收回原位，等下一单任务。","啪地贴上签收章，大功告成！","拐角稳稳卡住，货物零损坏。","请在本单上签下你的好心情。"],"hide":["吊钩扒住桌沿，挂在这儿等你。","货梯倒着往上升，舍不得走。","留一截钢索在外面，拉一下就来。","缩进左拐角里，偷偷探头望你。","钩子扣紧桌边，一有动静就降。","回仓库待命去咯，别忘了按我。"],"reunion":["叮！挂着头号礼物扑过来啦！","敲响回车键，重逢包裹已送达！","甩着钢索转圈，终于又开工啦！","这份特快专递，收件人是你！","等了好久，货物差点堆满仓库！","叮叮叮，全楼最响的欢迎铃！","钢索甩成风火轮，转给你看！","里面装的都是攒了好久的想念。"],"wear":["换上新工装，送货更有干劲！","这抹亮色，在仓库里一眼认出！","连吊钩都擦得锃亮反光啦。","新造型上线，今天免收运费！"]},"motion":{"fx":"rope","water":false,"tip":-50,"vibe":"bold","tempo":1.05,"amp":1.05,"limb":"lift","tricks":[["act","rope"],["slam","spark"],["spin","gear"],["pounce","confetti"]],"jumps":["rocket","slam","spin","backflip"],"hide":"cling","reunion":"pounce"}}};
const dialogue={
 "Backspace": {
  "pat": [
   "嘿嘿，差一点就吃到啦！",
   "唔，脸蛋也有嚼劲吗？",
   "尾巴摇成小扇子啦！",
   "摸着摸着就滚圆了！",
   "咔嚓！只咬到一口风。",
   "再挠两下，我拿尾巴换！"
  ],
  "trick": [
   "烦恼擦掉，快乐留下！",
   "啊呜！指针是薄荷味的？",
   "滚一圈，粘了一身橡皮屑。",
   "咔嚓，碎屑饼干真香！",
   "这颗心画歪了，擦掉重画！",
   "一口能吃下半个月亮！",
   "圆滚滚的，刹不住啦！",
   "嘘，我把证据吃光啦。"
  ],
  "combo": [
   "咔嚓咔嚓，谁在敲门牙？",
   "哎呀，牙齿在跳舞！",
   "尾巴把我自己也擦晕啦。",
   "噗！饼干渣飞出去啦！",
   "三口，刚好一顿点心。",
   "等等，先让我数数牙！"
  ],
  "jump": [
   "嘴张大点，能接住云吗？",
   "翻个面，两边都晒晒。",
   "尾巴比我先到山顶！",
   "肚皮拍水，溅到你没？",
   "啊呜一口，咬住了风！",
   "这圈翻得真有嚼劲！"
  ],
  "land": [
   "弹两下，牙都对齐了。",
   "滚到这儿，有吃的吗？",
   "小爪刹车，吱——停！",
   "抖一抖，掉了饼干渣。",
   "落地送一块橡皮糖！",
   "我在新家画颗心吧！"
  ],
  "hide": [
   "就咬一小口边边。",
   "我倒着走，还能看见你。",
   "尾巴留给你牵着。",
   "藏起来，留个牙印。",
   "咔嚓，边边有点脆！",
   "我先去囤点橡皮屑。"
  ],
  "reunion": [
   "等你等得我都饿啦！",
   "快，接住一只小馋鳄！",
   "嘿，给你留了一口甜的。",
   "笑到门牙都露出来啦！",
   "见到你，尾巴停不下来！",
   "啊呜！这一口叫拥抱。",
   "不开心的事交给我擦掉吧！",
   "这次只咬一小口快乐！"
  ],
  "wear": [
   "咔嚓，镜子里谁这么帅！",
   "配上我的尖牙，绝了。",
   "这身可不能拿来磨牙！",
   "我把新造型画下来啦。"
  ]
 },
 "A": {
  "pat": [
   "报告队长，状态满格！",
   "帽尖扶好，向上看！",
   "给队长挥个小旗！",
   "摸到我的起跳开关啦！",
   "敬礼！这座山以你命名。",
   "队长，山风也这么轻。"
  ],
  "trick": [
   "队长，山顶的风分你一半！",
   "空翻过关，落点满分！",
   "小小登山杖，借我一把力！",
   "左脚右脚，再上一级！",
   "下一站，山顶！",
   "这一翻，越过了云！",
   "探路完毕，前方好走！",
   "队长，跟着我的脚印走！"
  ],
  "combo": [
   "收到！立正，敬礼！",
   "帽尖都快抖出雪啦。",
   "登山杖变风车啦！",
   "目标，云层之上！",
   "队长，三声就是集合！",
   "等等我，鞋带跑前面啦！"
  ],
  "jump": [
   "小队火箭，点火！",
   "旗子插在云尖上啦！",
   "膝盖抱紧，翻过山头！",
   "队长，看我的英雄落地！",
   "山顶太低，今天冲月亮！",
   "这面小旗，替你插的！"
  ],
  "land": [
   "两只靴子都平安落地！",
   "翻过山坡，找到了营地。",
   "队长，落点确认！",
   "新营地插旗完毕！",
   "跳了两级，省了两步。",
   "这片地归咱们小队啦！"
  ],
  "hide": [
   "队长，绳子我先抓着。",
   "倒着爬也要看好路。",
   "再挥一次旗就下山。",
   "小杖挂好，就在这儿扎营。",
   "能再看一眼山顶吗？",
   "我去探探背面的路。"
  ],
  "reunion": [
   "登顶成功！拉我一把的功劳归你！",
   "队长，登山小队归队！",
   "欢迎回来，旗子都摇弯啦！",
   "开心到能翻过一座山！",
   "你来啦，最后一段一起爬！",
   "队长！我们又要出发了吗！",
   "小旗举高，给你带路！",
   "我把山顶的云带回来啦！"
  ],
  "wear": [
   "装备齐全，随时出发！",
   "队长，这身挡得住山风。",
   "远远就能认出我啦！",
   "新装备，想去爬新山！"
  ]
 },
 "C": {
  "pat": [
   "才、才没有很舒服呢……喵。",
   "呼噜声？是风啦。",
   "爪子借你，记得还。",
   "肚皮只给你看一秒。",
   "再靠近点，我可没在蹭你。",
   "这边也要摸。就一下。"
  ],
  "trick": [
   "捞到一颗星，送你！",
   "谁把月亮挠弯啦？",
   "逮到这只小箭头了！",
   "尾巴不许跑，给我抱住！",
   "差一点，就够到星星了。",
   "转一圈，还是个月牙。",
   "这回是我先扑到的！",
   "抱着尾巴，正好做个梦。"
  ],
  "combo": [
   "喵！毛都竖起来了！",
   "左勾爪，右勾爪！",
   "怎么有两个月亮？",
   "哼，先和我尾巴说话。",
   "我没吓到，是毛先跳的！",
   "三下？那我也挠三下。"
  ],
  "jump": [
   "四只爪，四朵小云。",
   "猫嘛，当然脚先落地。",
   "差点扑灭了那颗星！",
   "喵，摊成一块月亮饼。",
   "这床垫弹性不错嘛。",
   "翻个身，月亮还在。"
  ],
  "land": [
   "爪垫软软的，没声音吧？",
   "翻身是猫的必修课。",
   "我就趴这儿，你随意。",
   "伸个懒腰，尾巴也要伸。",
   "这地方，适合踩奶。",
   "嗯，这里归猫了。"
  ],
  "hide": [
   "再借我扒一会儿。",
   "我自己会退，慢一点嘛。",
   "回头看看。才没看你。",
   "尾巴也得一起带走。",
   "留一只爪给你牵。",
   "我在月亮背面打个盹。"
  ],
  "reunion": [
   "哼，我才没等你呢……",
   "先抱一下，不许动。",
   "那颗星也跟着你来啦！",
   "尾巴出卖我了，喵。",
   "就滚一圈，庆祝一下。",
   "今天允许你被我抱住。",
   "月牙边上，给你留了座。",
   "看，是尾巴自己在转！"
  ],
  "wear": [
   "镜子里这只猫，有点可爱。",
   "嗯，配得上我的胡须。",
   "今天的毛，不许弄乱。",
   "转过去，我要偷偷照镜子。"
  ]
 },
 "Space": {
  "pat": [
   "轻一点呀，云会散的～",
   "你摸到云最软的地方啦。",
   "小鳍抬起来，跟你击个掌。",
   "翻个面，晒会儿太阳。",
   "送你一朵心形的小云。",
   "再靠一会儿，天还很长。"
  ],
  "trick": [
   "噗，送你一小片晴天！",
   "你看，海也能碰到天。",
   "云上翻个身，刚好睡个午觉。",
   "这片水花，替你降降温。",
   "一起去云上打盹吧。",
   "跃出海面，风好清甜。",
   "慢慢翻，别弄乱了晚霞。",
   "尾巴一拍，浪花就开了。"
  ],
  "combo": [
   "挠到我的喷水开关啦！",
   "云朵笑得直发抖。",
   "尾巴带来一阵海风。",
   "接住这几颗天空泡泡。",
   "这阵小雨，是我打的喷嚏。",
   "连云都觉得有点痒呢。"
  ],
  "jump": [
   "啪嗒，海面接住我了。",
   "潜下去，捡一片蓝天。",
   "喷一道彩虹，给你当桥。",
   "仰着游，能看见好多云。",
   "浪花给我鼓掌啦。",
   "深呼吸，海底很安静。"
  ],
  "land": [
   "落进一张水做的床。",
   "打个滚，裹好云被子。",
   "借一点风，滑到这里。",
   "尾巴沾了几颗小水珠。",
   "软软的，停在这里吧。",
   "给忙碌留一点空格呀。"
  ],
  "hide": [
   "我先潜下去，冒个泡等你。",
   "倒着游，还能看见晚霞。",
   "再换一口有你的空气。",
   "云被子掀开一角就好。",
   "露个喷水孔，陪你看天。",
   "在边边留一小片海吧。"
  ],
  "reunion": [
   "等到你啦，今天的云特别软。",
   "给你一个云朵大的拥抱。",
   "风在跳舞，我也想跳。",
   "一见到你，就想仰泳。",
   "我把彩虹带上来啦！",
   "过来，这片云坐得下我们。",
   "云上多了一双小脚印。",
   "我们一起漂一会儿吧。"
  ],
  "wear": [
   "云朵替我选了这身吗？",
   "今天的海风很配它。",
   "穿着它去看晚霞吧。",
   "像晴天一样轻盈。"
  ]
 },
 "Esc": {
  "pat": [
   "抓到你啦！这次换我抓你！",
   "别吓我呀，摸头要先打招呼。",
   "呼，原来只是摸摸头，吓一跳。",
   "耳朵垂下来了，好舒服，嗯嗯。",
   "轻轻摸就好，我可随时会溜哦。",
   "嘿嘿，再多摸两下我就不跑啦。"
  ],
  "trick": [
   "嗖！钻进光圈，猜猜我去哪了！",
   "变个魔术，一眨眼我就消失啦！",
   "左边右边左边，你抓不住我吧！",
   "双耳启动，呼呼呼起飞啰！",
   "光圈开好啦，我先溜进去看看！",
   "叮！兔子已隐身，请原地等待。",
   "咻咻咻，一秒换了三个地方！",
   "耳朵转起来，螺旋桨兔准备升空！"
  ],
  "combo": [
   "哇啊！别连戳，我差点就跑了！",
   "雷达收到三声小心跳！",
   "哎呀别急，再戳我要开光圈溜啦！",
   "停停停，小心脏都要跳出来啦！",
   "三声暗号，秘密通道开启！",
   "哇哇，晕头转向都找不到逃跑路！"
  ],
  "jump": [
   "耳朵绷紧，咻地弹射出去！",
   "跳进光圈啦，下个出口见！",
   "耳朵转呀转，稳稳滑翔下来！",
   "一跳两跳三跳，完美落进草丛！",
   "蓄力完毕，兔耳弹簧发射啰！",
   "纵身一跃，直接穿过小光圈！"
  ],
  "land": [
   "安全着陆，警报解除！",
   "呼，差点滚回传送门里。",
   "稳稳落地，随时准备拔腿开溜！",
   "回到地面啦，刚才飞得真刺激！",
   "站稳脚跟，耳朵竖起来侦察一下。",
   "还好没摔着，这里风景也不错嘛。"
  ],
  "hide": [
   "要躲回边边了吗，我会想你的。",
   "虽然爱逃跑，但其实还想多待会。",
   "先钻进缝隙里，记得常来找我呀。",
   "慢慢退回角落，眼神还在偷看你。",
   "藏个耳尖，当秘密暗号。",
   "藏好一半耳朵，另一半留着听你叫。"
  ],
  "reunion": [
   "咻咻咻，三次闪现到你身边！",
   "好久不见，刚才在边边好想你！",
   "耳朵竖起来，欢迎你呀！",
   "咻地蹦出来，今天也要一起玩！",
   "终于重逢啦，开心得耳朵都在抖！",
   "再抱一下，这次我不逃！",
   "出来了出来了，这次先不急着逃！",
   "见到你真好，快乐得想原地转圈！"
  ],
  "wear": [
   "换上新装扮，逃跑都更帅气了！",
   "哇，这身打扮显得我特别机灵！",
   "照照镜子，今天也是精神小兔！",
   "穿上新行头，感觉跑得更快啦！"
  ]
 },
 "Enter": {
  "pat": [
   "您的摸摸已签收，请查收回礼！",
   "感谢您的肯定，我会继续准时送达！",
   "盖个爱心邮戳，当作回执。",
   "敬礼！被摸头让我的干劲翻倍了。",
   "嗯，这比收到五星好评还要开心！",
   "请放心，您的每一份心意我都珍藏。"
  ],
  "trick": [
   "叮咚！您的心愿包裹正在投递中！",
   "哗啦，满天信封都是我的祝福！",
   "张开翅膀盘旋，确认投递坐标！",
   "等等我！那架纸飞机还没盖章呢！",
   "心愿已装袋，保证使命必达！",
   "快看，漫天飞舞的都是加急信件！",
   "高空盘旋巡航，绝不漏掉一封信！",
   "快追上前面那只调皮的纸飞机！"
  ],
  "combo": [
   "收到！是特急件对吧，马上处理！",
   "信封抖了三下，是特急件吗？",
   "明白，加急再加急，立刻出发！",
   "请勿催单呀，信件正在光速分拣！",
   "哇，这么密集的点击是特快专递吗？",
   "收到三连指令，邮差全力加速中！"
  ],
  "jump": [
   "信差起飞！迎着风展翅升空啰！",
   "空中画个大回旋，姿态标准吗？",
   "借着纸飞机滑翔，省力又准时！",
   "打开信封降落伞，平稳落地签收！",
   "抖抖翅膀，带着信件冲上云霄！",
   "完美回旋飞行，绝不偏离航线！"
  ],
  "land": [
   "准时降落，请问这里需要寄信吗？",
   "平稳着陆！所有信件完好无损。",
   "已抵达指定位置，请您核对签收。",
   "呼，安全落地，邮包一点都没歪！",
   "风尘仆仆赶到，随时听候您的差遣。",
   "着陆完毕，整理一下衣领继续工作。"
  ],
  "hide": [
   "留封小信，等您的回音！",
   "慢慢滑回角落，其实真想多陪您。",
   "任务暂告一段落，我会想念您的。",
   "回信箱里休息啦，别忘了给我寄信。",
   "一步三回头，敬业的邮差也要歇会。",
   "暂时收起翅膀，随时准备再次出勤。"
  ],
  "reunion": [
   "有一份想念，终于送达！",
   "好久不见，我带了好多问候给您！",
   "终于又能为您送信了，真是太棒了！",
   "报到！这次寄来的是我。",
   "久别重逢，这封快乐信件请您亲启！",
   "请签收一个大大的拥抱！",
   "开心得翅膀都在拍打，终于见面啦！",
   "重返岗位，见到您比满分评价还开心！"
  ],
  "wear": [
   "换上新装束，看起来更专业精神了！",
   "整理好全新打扮，出发投递快乐！",
   "这身新行头真合身，谢谢您的心意！",
   "仪容满分，今天也是最棒的信使！"
  ]
 },
 "Comma": {
  "pat": [
   "再摸一下，就一下，还有一下……",
   "好舒服呀，鳍都软了，别停嘛！",
   "嘿嘿，你手心好暖，多摸几下嘛！",
   "我跟你说，被摸头会变聪明的，真的！",
   "再顺一顺背脊，对对，就是这里！",
   "哇，好享受，我都快忘记要说什么了！"
  ],
  "trick": [
   "扑棱扑棱，吐出一串小泡泡，看！",
   "嘿咻，鲤鱼跃龙门，我跳得高吧！",
   "转呀转，转得水花都跟着跳舞啦！",
   "呼，吹个超大泡泡，比我还大呢！",
   "拍拍小翅膀，咕噜咕噜冒好多泡！",
   "看我飞跃水面，姿势是不是超帅！",
   "在水里转圈圈，一点都不晕，真的！",
   "快看这个巨无霸泡泡，亮晶晶的！"
  ],
  "combo": [
   "哎呀，戳这么快，我都说不过来了！",
   "等等，第一句还没说完，又被戳了！",
   "咕噜咕噜，被戳得直吐一串小泡泡！",
   "哇，鱼尾拍出了三个逗号！",
   "停停停，让我喘口气，再接着聊嘛！",
   "连击三次，你是想听我讲三个故事吗？"
  ],
  "jump": [
   "蓄力完毕，看我鲤鱼跃起冲呀！",
   "空中螺旋翻滚，准备帅气跳水啰！",
   "展开小翅膀，滑翔着噗通入水！",
   "坐着泡泡降落，慢悠悠的真好玩！",
   "咻地跃出水面，风吹得真舒服呀！",
   "转着圈往下跳，水花一定特别美！"
  ],
  "land": [
   "落地啦，刚才在半空看到好多东西！",
   "哎呀，放这儿呀，让我喘口气继续说！",
   "站稳了，对了，我刚才说到哪儿来着？",
   "噗通落下来，幸好有小翅膀稳住！",
   "换个地方继续聊天，这里也不错嘛！",
   "安全着陆，我还有八百句话没讲完呢！"
  ],
  "hide": [
   "这就走啦，我还有好多话没说完呢！",
   "我去边边，接着吐泡泡，",
   "等下，我还没讲到最好笑的，",
   "唔，躲进边边也要继续悄悄吐泡泡！",
   "我还没讲完今天的趣事，舍不得走呀！",
   "好吧好吧，先藏起来，下次接着说！"
  ],
  "reunion": [
   "你回来啦，然后呢，然后呢！",
   "好想你呀，快听我讲刚才在想什么！",
   "总算见面啦，开心得翅膀直扑腾！",
   "我就知道你会拉我出来，果然没错！",
   "久别重逢，今天一定要聊个痛快呀！",
   "接住我，还有，还有我的故事！",
   "终于重见天日，开心得直冒幸福泡泡！",
   "来啦来啦，我把积攒的笑话全带来啦！"
  ],
  "wear": [
   "快看我的新装扮，是不是超亮眼呀！",
   "哇，穿得这么好看，我都想游两圈了！",
   "换上新打扮，感觉自己像小明星呢！",
   "这身新造型真棒，你眼光太好啦！"
  ]
 },
 "Period": {
  "pat": [
   "喜欢。再来一次。",
   "有点害羞。但很暖。",
   "轻轻的。刚刚好。",
   "脸红了。藏一下。",
   "嗯。很舒服。谢谢。",
   "贝壳暖暖的。很安心。"
  ],
  "trick": [
   "悄悄开贝。闪一下。",
   "珍珠跳起来了。咚咚。",
   "转个圈。有点晕。",
   "送你彩珠。亮晶晶。",
   "微光一闪。害羞了。",
   "小珍珠弹一弹。好忙。",
   "贝壳转呀转。好稳。",
   "吐出彩色珍珠。给你。"
  ],
  "combo": [
   "别急。壳要合上了。",
   "太快了。我反应慢。",
   "啊。连续被戳三下。",
   "好痒。别再戳了。",
   "晕了。珍珠在晃动。",
   "等等。让我缓缓。"
  ],
  "jump": [
   "珍珠弹射。咻的一声。",
   "贝壳跳水。噗通一下。",
   "珠壳分开了。快合体。",
   "水花绽放。真好看。",
   "用力一弹。飞起来了。",
   "翻身跳水。水花很小。"
  ],
  "land": [
   "落稳了。悄悄探头。",
   "到达新位置。安全。",
   "轻轻着陆。没有碎。",
   "站稳了。谢谢照顾。",
   "有点晃。现在好了。",
   "停下来了。很安静。"
  ],
  "hide": [
   "先躲起来。留一条缝。",
   "缩回边边。有点不舍。",
   "合上贝壳。悄悄想你。",
   "滚进角落。悄悄等。",
   "藏好自己。等你来拉。",
   "退回角落。慢慢告别。"
  ],
  "reunion": [
   "想你了。真的。",
   "等你好久。终于见面。",
   "好激动。珍珠都在闪。",
   "又见面了。心里暖暖的。",
   "刚才好想你。现在好了。",
   "被拉出来了。真幸福。",
   "开心。贝壳悄悄张开。",
   "重逢了。今天也很喜欢你。"
  ],
  "wear": [
   "换新装扮。有点害羞。",
   "这样好看吗。好紧张。",
   "新打扮。自己很喜欢。",
   "穿戴好了。请多关照。"
  ]
 }
};
const keys={Backspace:'退格',A:'A',C:'C',Space:'Space',Esc:'Esc',Enter:'回车',Comma:'《 < ,',Period:'》 > .'};
const CORE=new Set(Object.keys(keys));
const defaultMotion={
 fx:'star',water:false,tip:-60,vibe:'bouncy',tempo:1,amp:1,limb:'beat',
 tricks:[['act','star'],['leap','spark'],['spin','note'],['pounce','heart']],
 jumps:['flip','spin','glide','hop3'],hide:'peek',reunion:'pounce'
};
const motionMap={};
const tipMap={Backspace:-104,A:32,C:-121,Space:-78,Esc:48,Enter:-42,Comma:-158,Period:170};
const waveName={Backspace:'crumb',A:'flag',C:'star',Space:'cloud',Esc:'portal',Enter:'letter',Comma:'foam',Period:'gem'};
const num=(v,d,lo,hi)=>Number.isFinite(+v)?clamp(+v,lo,hi):d;
function normMotion(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const fx=typeof r.fx==='string'&&r.fx?r.fx:defaultMotion.fx;
 const tricks=Array.from({length:4},(_,i)=>{
  const t=Array.isArray(r.tricks)?r.tricks[i]:null;
  if(Array.isArray(t))return [t[0]||defaultMotion.tricks[i][0],t[1]||fx];
  if(typeof t==='string'&&t)return [t,fx];
  return [defaultMotion.tricks[i][0],fx];
 });
 const jumps=Array.from({length:4},(_,i)=>(Array.isArray(r.jumps)&&typeof r.jumps[i]==='string'&&r.jumps[i])||defaultMotion.jumps[i]);
 return {
  fx,water:Boolean(r.water),tip:num(r.tip,defaultMotion.tip,-180,180),
  vibe:typeof r.vibe==='string'&&r.vibe?r.vibe:defaultMotion.vibe,
  tempo:num(r.tempo,1,.6,1.6),amp:num(r.amp,1,.6,1.4),
  limb:typeof r.limb==='string'&&r.limb?r.limb:defaultMotion.limb,
  tricks,jumps,
  hide:typeof r.hide==='string'&&r.hide?r.hide:defaultMotion.hide,
  reunion:typeof r.reunion==='string'&&r.reunion?r.reunion:defaultMotion.reunion
 };
}
if(typeof additions!=='undefined'&&additions&&typeof additions==='object'){
 for(const [k,v] of Object.entries(additions)){
  if(CORE.has(k)||!v||typeof v!=='object')continue;
  if(v.dialogue&&typeof v.dialogue==='object')dialogue[k]=v.dialogue;
  const m=normMotion(v.motion);
  motionMap[k]=m;waveName[k]=m.fx;tipMap[k]=m.tip;
 }
}
if(typeof companions!=='undefined'&&Array.isArray(companions)){
 for(const c of companions){
  if(!c||!c.id)continue;
  if(!CORE.has(c.id))keys[c.id]=c.legend||c.key||c.id;
  if(!CORE.has(c.id)&&!motionMap[c.id]){
   const m=normMotion(null);
   motionMap[c.id]=m;waveName[c.id]=m.fx;tipMap[c.id]=m.tip;
  }
 }
}
const pressureStops=[[0,1,1,0],[200,.95,1.03,0],[450,.8,1.1,1.5],[800,.65,1.2,2],[1200,.45,1.3,2.5],[1600,.30,1.45,3]];
function pressure(ms){
 const a=pressureStops;
 let i=1;
 while(i<5&&ms>a[i][0])i++;
 const t=clamp((ms-a[i-1][0])/(a[i][0]-a[i-1][0]));
 const [,h,w,j]=a[i].map((p,k)=>a[i-1][k]*(1-t)+p*t);
 return {h,w,j};
}
const sin=Math.sin,cos=Math.cos,abs=Math.abs;
const pulse=x=>sin(pi*clamp(x)),loop=(x,n=1)=>sin(2*pi*n*x);
const neutral=()=>({sx:1,sy:1,x:0,y:0,rot:0,arc:0,beat:0,reach:0,wave:0,flair:0,swing:0,amount:0,party:0,bursts:[]});
function applyLimb(f,m,a,w,b,c){
 const k=m.amp;
 if(m.limb==='beat')f.beat=(f.beat||0)+.48*k*b;
 else if(m.limb==='wave')f.wave=(f.wave||0)+.55*k*c;
 else if(m.limb==='reach')f.reach=Math.max(f.reach||0,.72*k*a);
 else if(m.limb==='lift'){f.lift=Math.max(f.lift||0,.65*k*a);f.y-=.05*k*a}
 else if(m.limb==='lean'){f.lean=(f.lean||0)+9*k*w;f.swing=(f.swing||0)+4*k*w}
}
const durations={near:1000,hover:1300,pat:1230,trick:1520,combo:1430,jump:1540,drag:1370,land:790,hide:1170,peek:1540,reunion:1650,wear:870};
function transform(el,ink,cx,cy,kx,ky,degrees){
 const rad=degrees*pi/180,c=cos(rad),s=sin(rad);
 const a=c*kx,b=s*kx,m=-s*ky,d=c*ky;
 const px=ink.l+ink.w/2,py=ink.t+ink.h/2;
 const tx=cx-a*px-m*py,ty=cy-b*px-d*py;
 el.style.transform='matrix('+[a,b,m,d,tx,ty].join(',')+')';
 return {a,b,m,d,tx,ty,ink};
}
const STYLE_ID='kmr-motion-renderer-styles';
const PNG_RE=/^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/;
const VALID_MODES=new Set(['buddy','both','counts']);
const VALID_TALK=new Set(['all','some','off']);

const ICON_PATHS={
  keys:'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zm4 3h.01M12 10h.01M16 10h.01M8 14h8',
  mouse:'M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6zm0 0v6'
};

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
.kmr-motion-layer{
  position:absolute;
  left:0;
  top:0;
  width:100%;
  height:100%;
  display:block;
}
.kmr-motion-rear{z-index:1}
.kmr-motion-shade{
  position:absolute;
  left:0;
  top:0;
  z-index:2;
  border-radius:50%;
  background:radial-gradient(ellipse at center,rgba(21,55,73,.2) 0%,rgba(21,55,73,.07) 48%,rgba(21,55,73,0) 74%);
  will-change:transform,opacity;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-shade{
  background:radial-gradient(ellipse at center,rgba(0,0,0,.38) 0%,rgba(0,0,0,.14) 48%,rgba(0,0,0,0) 74%);
}
.kmr-motion-hero{
  position:absolute;
  inset:0;
  z-index:3;
  background:transparent;
}
.kmr-motion-pet,
.kmr-motion-jewel{
  position:absolute;
  left:0;
  top:0;
  transform-origin:0 0;
  display:block;
  filter:drop-shadow(0 3px 1px rgba(21,55,73,.11));
  will-change:transform;
}
.kmr-motion-fallback{
  position:absolute;
  left:0;
  top:0;
  object-fit:contain;
  display:block;
  filter:drop-shadow(0 3px 2px rgba(21,55,73,.14));
}
.kmr-motion-root[data-dark="true"] .kmr-motion-pet,
.kmr-motion-root[data-dark="true"] .kmr-motion-jewel{
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.36));
}
.kmr-motion-root[data-dark="true"] .kmr-motion-fallback{
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.38));
}
.kmr-motion-root[data-state="dragging"] .kmr-motion-pet{
  filter:drop-shadow(0 6px 3px rgba(23,62,83,.18));
}
.kmr-motion-root[data-dark="true"][data-state="dragging"] .kmr-motion-pet{
  filter:drop-shadow(0 6px 4px rgba(0,0,0,.46));
}
.kmr-motion-front{z-index:4}
.kmr-motion-root[data-mode="counts"] .kmr-motion-hero,
.kmr-motion-root[data-mode="counts"] .kmr-motion-shade,
.kmr-motion-root[data-mode="counts"] .kmr-motion-rear,
.kmr-motion-root[data-mode="counts"] .kmr-motion-front,
.kmr-motion-root[data-mode="counts"] .kmr-motion-speech{display:none!important}
.kmr-motion-stats{
  position:absolute;
  left:0;
  top:0;
  z-index:5;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:calc(8px * var(--kmr-scale));
  width:max-content;
  min-width:calc(192px * var(--kmr-scale));
  max-width:calc(100% - 8px);
  min-height:calc(46px * var(--kmr-scale));
  padding:calc(7px * var(--kmr-scale)) calc(13px * var(--kmr-scale)) calc(7px * var(--kmr-scale)) calc(9px * var(--kmr-scale));
  border-radius:calc(14px * var(--kmr-scale));
  font-size:calc(13.5px * var(--kmr-scale));
  font-weight:670;
  white-space:nowrap;
  color:#172b49;
  background:rgba(252,254,255,.97);
  border:1px solid rgba(21,57,82,.09);
  box-shadow:0 5px 15px rgba(21,57,82,.18);
  transition:box-shadow .18s ease-out,color .15s ease-out;
}
.kmr-motion-root[data-mode="buddy"] .kmr-motion-stats{
  display:none!important;
}
.kmr-motion-root[data-dark="true"] .kmr-motion-stats{
  color:#f1f6ff;
  background:rgba(26,37,54,.95);
  border-color:rgba(175,192,218,.24);
  box-shadow:0 6px 18px rgba(0,0,0,.45);
}
.kmr-motion-root[data-state="dragging"] .kmr-motion-stats{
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
.kmr-motion-speech{
  position:absolute;
  left:0;
  top:0;
  z-index:6;
  --tail:50%;
  width:max-content;
  max-width:min(calc(100% - 14px),calc(244px * var(--kmr-scale)));
  padding:calc(6px * var(--kmr-scale)) calc(12px * var(--kmr-scale));
  border-radius:calc(12px * var(--kmr-scale));
  font-size:max(10.5px,calc(12.5px * var(--kmr-scale)));
  font-weight:620;
  line-height:1.3;
  text-align:center;
  word-break:break-word;
  overflow-wrap:anywhere;
  color:#1d3550;
  background:#fffdf7;
  border:1px solid rgba(29,53,80,.1);
  box-shadow:0 4px 14px rgba(36,73,115,.18);
}
.kmr-motion-root[data-dark="true"] .kmr-motion-speech{
  color:#f4f7ff;
  background:rgba(30,42,61,.96);
  border-color:rgba(175,192,218,.26);
  box-shadow:0 6px 18px rgba(0,0,0,.46);
}
.kmr-motion-speech::after{
  content:"";
  position:absolute;
  left:var(--tail);
  bottom:calc(-5px * var(--kmr-scale));
  width:calc(10px * var(--kmr-scale));
  height:calc(10px * var(--kmr-scale));
  transform:rotate(45deg);
  background:inherit;
  border-right:inherit;
  border-bottom:inherit;
  border-radius:2px;
}
.kmr-motion-speech.below::after{
  bottom:auto;
  top:calc(-5px * var(--kmr-scale));
  border-right:none;
  border-bottom:none;
  border-left:inherit;
  border-top:inherit;
}
.kmr-motion-speech.side::after{
  top:50%;
  bottom:auto;
  left:calc(-5px * var(--kmr-scale));
  margin-top:calc(-5px * var(--kmr-scale));
  border-right:none;
  border-top:none;
  border-left:inherit;
  border-bottom:inherit;
}
.kmr-motion-speech.side.back::after{
  left:auto;
  right:calc(-5px * var(--kmr-scale));
  border-left:none;
  border-bottom:none;
  border-right:inherit;
  border-top:inherit;
}
.kmr-motion-root[data-quiet="true"] *,
.kmr-motion-root[data-quiet="true"] *::before,
.kmr-motion-root[data-quiet="true"] *::after{
  transition:none!important;
  animation:none!important;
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

const VALID_CLOSET=(()=>{
  const map={};
  if(typeof closet!=='undefined'&&closet&&typeof closet==='object'){
    for(const [k,list] of Object.entries(closet)){
      if(Array.isArray(list)){
        map[k]=new Set(list.map(item=>Array.isArray(item)?item[0]:item).filter(v=>typeof v==='string'));
      }
    }
  }
  return map;
})();

const VALID_DYES=(()=>{
  const set=new Set();
  if(typeof dyeBox!=='undefined'&&Array.isArray(dyeBox)){
    for(const item of dyeBox){
      if(typeof item==='string')set.add(item);
      else if(Array.isArray(item)&&typeof item[0]==='string')set.add(item[0]);
      else if(item&&typeof item==='object'){
        if(typeof item.id==='string')set.add(item.id);
        if(typeof item.key==='string')set.add(item.key);
        if(typeof item.name==='string')set.add(item.name);
      }
    }
  }
  return set;
})();

function validateGear(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const id=typeof raw.id==='string'?raw.id:'';
  if(!id||!buddy(id))return null;
  const base=typeof signature==='function'?(signature(id)||{id}):{id};
  const out={id};
  for(const [slot,allowed] of Object.entries(VALID_CLOSET)){
    const val=raw[slot];
    if(typeof val==='string'&&allowed.has(val)){
      out[slot]=val;
    }else{
      out[slot]='none';
    }
  }
  for(const [k,defVal] of Object.entries(base)){
    if(k==='id'||k in VALID_CLOSET)continue;
    const val=raw[k];
    if(typeof val==='string'&&val){
      if(VALID_DYES.size>0&&VALID_DYES.has(defVal)){
        out[k]=VALID_DYES.has(val)?val:defVal;
      }else{
        out[k]=val;
      }
    }else if(typeof val==='number'&&Number.isFinite(val)){
      out[k]=val;
    }else if(typeof val==='boolean'){
      out[k]=val;
    }else{
      out[k]=defVal;
    }
  }
  return out;
}

function gearSignatureKey(g){
  if(!g)return '';
  const ks=Object.keys(g).sort();
  let s='';
  for(let i=0;i<ks.length;i++)s+=ks[i]+'='+String(g[ks[i]])+'|';
  return s;
}

function englishLines(who,kind){
  const b=buddy(who);
  const hi=b&&Array.isArray(b.hello)&&typeof b.hello[1]==='string'?b.hello[1].trim():'';
  const desc=b&&Array.isArray(b.line)&&typeof b.line[1]==='string'?b.line[1].trim():'';
  const map={
    pat:[hi,'Hehe, right there!','So cozy~','Nice and gentle!'],
    trick:[hi,desc,'Watch this!','Ta-da!'],
    combo:['Whoa, triple tap!','Easy there, haha!','Spinning already!','Okay, okay, I am awake!'],
    jump:['Wheee, liftoff!','Look how high!','Up and away!','What a bounce!'],
    land:['Comfy new spot!','Settled right in!','Right here works!','Safe landing!'],
    hide:['Peeking from the edge...','Just hiding a bit~','Call me anytime!','Saving a corner spot~'],
    reunion:[hi,'Missed you!','Welcome back!','So glad you found me!'],
    wear:['Looking sharp!','Love this outfit!','Fresh new look!','Ready to show off!']
  };
  const list=(map[kind]||[hi||'Hi there!']).filter(Boolean);
  return list.length?list:['Hi there!'];
}

function mount(host){
  if(!host||typeof host.appendChild!=='function'){
    throw new TypeError('KMRMotion.mount requires a valid host HTMLElement');
  }
  const doc=host.ownerDocument||document;
  const win=doc.defaultView||globalThis;
  ensureStyles(host);

  const nowMs=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
  const dim=256;

  // Build isolated DOM tree (no pointer listeners registered by renderer)
  const rootEl=doc.createElement('div');
  rootEl.className='kmr-motion-root';
  rootEl.setAttribute('role','region');
  rootEl.dataset.mode='buddy';
  rootEl.dataset.state='idle';
  rootEl.dataset.dark='false';
  rootEl.dataset.hover='false';
  rootEl.dataset.stopped='false';
  rootEl.dataset.quiet='false';

  const rearCanvas=doc.createElement('canvas');
  rearCanvas.className='kmr-motion-layer kmr-motion-rear';
  rearCanvas.setAttribute('aria-hidden','true');

  const shadeEl=doc.createElement('div');
  shadeEl.className='kmr-motion-shade';
  shadeEl.setAttribute('aria-hidden','true');

  const heroEl=doc.createElement('div');
  heroEl.className='kmr-motion-hero';

  const pet=doc.createElement('canvas');
  pet.className='kmr-motion-pet';
  pet.width=dim;
  pet.height=dim;
  pet.style.width=dim+'px';
  pet.style.height=dim+'px';
  pet.setAttribute('aria-hidden','true');

  const jewel=doc.createElement('canvas');
  jewel.className='kmr-motion-jewel';
  jewel.width=dim;
  jewel.height=dim;
  jewel.style.width=dim+'px';
  jewel.style.height=dim+'px';
  jewel.hidden=true;
  jewel.setAttribute('aria-hidden','true');

  const fallbackImg=doc.createElement('img');
  fallbackImg.className='kmr-motion-fallback';
  fallbackImg.alt='';
  fallbackImg.hidden=true;
  fallbackImg.setAttribute('aria-hidden','true');
  fallbackImg.setAttribute('draggable','false');

  heroEl.appendChild(pet);
  heroEl.appendChild(jewel);
  heroEl.appendChild(fallbackImg);

  const frontCanvas=doc.createElement('canvas');
  frontCanvas.className='kmr-motion-layer kmr-motion-front';
  frontCanvas.setAttribute('aria-hidden','true');

  const speechEl=doc.createElement('div');
  speechEl.className='kmr-motion-speech';
  speechEl.setAttribute('role','status');
  speechEl.setAttribute('aria-live','polite');
  speechEl.setAttribute('aria-atomic','true');
  speechEl.hidden=true;

  const statsEl=doc.createElement('div');
  statsEl.className='kmr-motion-stats';
  statsEl.hidden=true;

  const gripSvg=makeSvg(doc,'kmr-motion-grip','0 0 14 20','M4 4h.1M10 4h.1M4 10h.1M10 10h.1M4 16h.1M10 16h.1');

  const keysMetric=doc.createElement('span');
  keysMetric.className='kmr-motion-metric';
  const keysLine=doc.createElement('span');
  keysLine.className='kmr-motion-line';
  const keysIcon=makeSvg(doc,'kmr-motion-ico','0 0 24 24',ICON_PATHS.keys);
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
  const mouseIcon=makeSvg(doc,'kmr-motion-ico','0 0 24 24',ICON_PATHS.mouse);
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

  rootEl.appendChild(rearCanvas);
  rootEl.appendChild(shadeEl);
  rootEl.appendChild(heroEl);
  rootEl.appendChild(frontCanvas);
  rootEl.appendChild(statsEl);
  rootEl.appendChild(speechEl);
  host.appendChild(rootEl);

  const mask=doc.createElement('canvas');
  mask.width=dim;
  mask.height=dim;
  const mctx=mask.getContext('2d',{willReadFrequently:true});
  const ctx=pet.getContext('2d');
  const jctx=jewel.getContext('2d');
  const rear=rearCanvas.getContext('2d');
  const front=frontCanvas.getContext('2d');

  // System reduced-motion detection
  let reducedMedia=null;
  let systemReduced=false;
  if(typeof win.matchMedia==='function'){
    try{
      reducedMedia=win.matchMedia('(prefers-reduced-motion: reduce)');
      systemReduced=Boolean(reducedMedia&&reducedMedia.matches);
    }catch{
      reducedMedia=null;
    }
  }
  let explicitReduced=null;

  const state={
    gear:null,
    png:'',
    mode:'buddy',
    scale:1,
    talk:'all',
    autoHide:false,
    en:false,
    dark:false,
    active:true,
    rest:false,
    status:'',
    presses:0,
    meters:0,
    pressGoal:0,
    meterGoal:0,
    reduced:systemReduced,
    hidden:false,
    hasTotals:false
  };

  // Engine closure variables (isolated per mount instance)
  let id='C';
  let pos={x:.5,y:.5};
  let aim={x:0,y:0};
  let W=420;
  let H=760;
  let frame=null;
  let geo={w:128,h:128,bw:128,bh:128,sw:0,sh:0,gap:0};
  let base=null;
  let baseKey='';
  let buddyScale=1;
  let seq=null;
  let down=null;
  let over=false;
  let near=false;
  let zone='';
  let entered=0;
  let tucked=null;
  let lastTucked=null;
  let lastHover=0;
  let lastInput=nowMs();
  let resting=false;
  let quiet=state.reduced;
  let vel=0;

  let placement={x:0,y:0,left:false,right:false,top:false,bottom:false,shared:false};
  let hasExplicitPlace=false;

  let destroyed=false;
  let dirty=true;
  let effectDirty=false;
  let rafId=0;
  let timerId=0;
  let speakTimer=0;
  let typingUntil=0;
  let lastPetDim=dim;
  let lastLayerW=0;
  let lastLayerH=0;
  let lastLayerDpr=0;
  let dprMedia=null;
  let resizeObserver=null;

  const isStopped=()=>!state.active||state.rest;
  const visibleBuddy=()=>state.mode!=='counts';
  const hasVectorBuddy=()=>Boolean(state.gear)&&visibleBuddy();
  const isInteractive=()=>!destroyed&&!state.hidden&&!isStopped()&&hasVectorBuddy();

  function axes(){
    return {
      ex:placement.left?-1:placement.right?1:0,
      ey:placement.top?-1:placement.bottom?1:0
    };
  }
  const atEdge=()=>Boolean(placement.left||placement.right||placement.top||placement.bottom);
  function isSharedEdge(){
    const sh=placement.shared;
    if(!sh)return false;
    if(typeof sh==='boolean')return sh;
    if(typeof sh==='object'){
      return Boolean(
        (placement.left&&sh.left)||
        (placement.right&&sh.right)||
        (placement.top&&sh.top)||
        (placement.bottom&&sh.bottom)
      );
    }
    return false;
  }

  const cycles=new Map();
  function nextChoice(key,n=4){
   const k=id+'/'+key;
   let entry=cycles.get(k)||{bag:[],last:-1};
   if(!entry.bag.length){
    entry.bag=Array.from({length:n},(_,i)=>i);
    for(let j=n-1;j>0;j--){const r=Math.floor(Math.random()*(j+1));[entry.bag[j],entry.bag[r]]=[entry.bag[r],entry.bag[j]]}
    if(n>1&&entry.bag[n-1]===entry.last)[entry.bag[0],entry.bag[n-1]]=[entry.bag[n-1],entry.bag[0]];
   }
   entry.last=entry.bag.pop();cycles.set(k,entry);return entry.last;
  }
  const getMotion=(who=id)=>motionMap[who]||defaultMotion;
  function squash(f,ms){
   const {h,w}=pressure(ms),k=(1-h)/.7;
   Object.assign(f,{press:k,sx:w,sy:h,blink:k>.45,wink:k>.15,breath:0,grip:true,shy:k*.6,
    wave:loop(ms/1000,3)*k*.42,beat:sin(ms*.013)*k*.44,
    swing:ms>=1450?sin(ms*.042)*1.4:0,lookY:-k*3});
   if(CORE.has(id)){
    if(id==='C')f.wave=k;
    if(id==='A')f.reach=.36*k;
    if(id==='Backspace')f.reach=k;
   }else{
    const m=getMotion(id);
    f.wave*=m.amp;f.beat*=m.amp;
    if(m.limb==='reach')f.reach=.65*k;
    if(m.limb==='wave')f.wave=k*m.amp;
    if(m.limb==='lean')f.lean=8*k*sin(ms*.015);
    if(m.vibe==='shy')f.shy=Math.min(1,k*.85);
   }
  }
  function idle(f,now){
   if(CORE.has(id)){
    const t=now/1000;
    f.drift=sin(t*2.1);f.breath=.015*sin(t*2.8);
    f.blink=now%4500>4330;
    f.wave=.22*sin(t*2.6);
    if(!axes().ey&&(id==='Space'||id==='Comma'))f.y=-.025*(1+sin(t*2.1));
    if(resting){f.rest=true;f.breath=.026*sin(t*1.5)-.04}
    if(near){f.look=aim.x*3.5;f.lookY=aim.y*2.4;f.swing=aim.x*3.4}
    if(over){f.hover=1;f.wink=now-entered<350}
    return;
   }
   const m=getMotion(id),t=now/1000*m.tempo,k=m.amp;
   f.drift=sin(t*2.1)*k;f.breath=(m.vibe==='chill'?.022:.015)*sin(t*2.8);
   f.blink=now%4500>4330;
   f.wave=.22*k*sin(t*2.6);f.beat=(m.limb==='beat'?.28:.12)*k*sin(t*3.1);
   if(m.limb==='lean')f.lean=3.2*k*sin(t*2.1);
   if(!axes().ey&&(m.water||m.limb==='lift'))f.y=-.025*k*(1+sin(t*2.1));
   if(resting){f.rest=true;f.breath=.026*sin(now/1000*1.5)-.04}
   if(near){f.look=aim.x*3.5;f.lookY=aim.y*2.4;f.swing=aim.x*3.4*k}
   if(over){f.hover=1;f.wink=now-entered<350}
  }
  function directCustom(f,k,v,u,amp,a,w,b,c,wave){
   const m=getMotion(id),role=m.fx,sign=pos.x>.63?-1:1,sp=m.amp;
   const add=(...fx)=>f.bursts.push(...fx);
   if(k==='near'||k==='hover'){
    f.smile=false;f.look=aim.x*3.5;f.lookY=aim.y*2.4;
    if(k==='near'){
     if(!v){f.lookY-=3*a;f.sy=1+.06*a;f.reach=.42*a}
     if(v===1){f.swing=-10*a*sp;f.lookY=-2*a;f.wave=a}
     if(v===2){f.look=5*w;f.swing=w*6*sp;f.x=w*.025}
     if(v===3){f.beat=.8*abs(b);f.reach=a;f.y=-.04*a;f.travel=u*.5;f.action=.45*a}
    }else{
     f.hover=1;
     if(!v){f.blink=a>.66;f.swing=4*w*sp;f.thump=.6*a}
     if(v===1){f.reach=a;f.beat=a;f.wink=true;f.swing=-8*a*sp}
     if(v===2){f.sx=1+.1*a;f.sy=1+.08*a;f.reach=.8*a;f.wave=-a;f.blink=a>.8}
     if(v===3){f.swing=b*6*sp;f.wave=c;f.beat=.86*wave;f.y=-.04*abs(w);f.travel=u*.5;f.action=.45*a}
    }
    if(m.vibe==='shy'){f.shy=.65*a;f.blink=f.blink||a>.58}
    else if(m.vibe==='bouncy'){f.y-=.06*a*sp;f.party=.45*a}
    else if(m.vibe==='bold'){f.sy+=.05*a;f.lean=-5*a;f.beat=abs(b)}
    else if(m.vibe==='chill'){f.swing*=.6;f.wave=w*.6}
    else if(m.vibe==='quirky'){f.rot=10*w*sp;f.look=5*b}
    else if(m.vibe==='grace'){f.lift=.5*a;f.wave=c*.7}
    if(m.water&&v===1)add('foam');
    applyLimb(f,m,a,w,b,c);
    return;
   }
   if(k==='pat'){
    f.hover=1;f.blink=a>.74;add('heart');
    if(v===0){f.reach=a;f.swing=-10*w*sp;f.y=-.08*a;f.thump=.55*b;f.beat=a}
    if(v===1){f.shy=.46*a;f.swing=16*w*sp;f.x=.105*wave;f.thump=.9*a;f.reach=.35*a}
    if(v===2){f.reach=a;f.wave=c;f.beat=abs(c);f.swing=-8*b*sp;f.sy=1+.06*a;f.travel=u*.5;f.action=.5*a}
    if(v===3){f.rot=360*smooth(u);f.y=-.23*a;f.wave=w;f.beat=a;f.party=.7*a}
    if(v===0){
     if(m.vibe==='bouncy'){f.y=-.16*abs(b)*sp;f.party=a;add(role)}
     else if(m.vibe==='chill'){f.swing=8*w;f.wave=a;f.lift=.4*a;add(role)}
     else if(m.vibe==='shy'){f.shy=.75*a;f.x=-.10*w*sign;f.blink=a>.45}
     else if(m.vibe==='bold'){f.sy=1+.12*a;f.reach=a;f.thump=.8*pulse((u-.55)/.25);add(role)}
     else if(m.vibe==='quirky'){f.x=.16*b;f.rot=14*w;f.party=.7*a;add(role)}
     else if(m.vibe==='grace'){f.rot=-12*w;f.lift=.6*a;f.wave=a;add(role)}
    }
    applyLimb(f,m,a,w,b,c);
   }else if(k==='trick'){
    const [mv,fx]=m.tricks[v]||['act',role];
    f.beat=.9*a*loop(u,3)*sp;f.swing=7*w*sp;f.wave=b*sp;
    if(mv==='act'){
     const q=clamp(u/.86),pa=pulse(q);
     f.action=pa;f.travel=q;f.party=pa;f.y=-.14*pa*sp;
     f.lean=10*pa*sin(3*pi*q)*sp;f.swing=8*pa*sin(2*pi*q);
     f.beat=pa*(.6+.4*sin(4*pi*q))*sp;f.reach=.65*pa;f.wink=q>.16&&q<.36;
    }else if(mv==='leap'){
     f.y=-.50*a*sp;f.rot=360*smooth(u);f.thump=1.4*pulse((u-.8)/.2);f.party=a;f.travel=u;f.action=.7*a;
    }else if(mv==='spin'){
     f.rot=-360*smooth(u);f.sy=1-.15*a;f.sx=1+.13*a;f.wave=loop(u,3);f.beat=a;f.party=a;
    }else if(mv==='dash'){
     f.x=.38*sign*loop(u,2)*sp;f.y=-.18*abs(c)*sp;f.rot=18*loop(u,2);f.travel=u;f.action=.6*a;
    }else if(mv==='pounce'){
     f.x=(aim.x||sign)*.34*a*sp;f.y=-.34*a*sp;f.reach=a;f.beat=a;f.rot=20*w;f.action=a;f.travel=u;
    }else if(mv==='hover'){
     f.y=-.52*a*sp;f.x=.42*w*sp;f.rot=28*w;f.wave=loop(u,5);f.lift=a;f.travel=u;f.action=.7*a;
    }else if(mv==='roll'){
     f.rot=360*smooth(u);f.x=.30*w*sp;f.y=-.14*a;f.shy=.3*a;f.beat=b;f.party=.7*a;
    }else if(mv==='bounce'){
     const bn=abs(sin(3*pi*u));
     f.y=-.38*bn*a*sp;f.sx=1+.15*cos(6*pi*u)*a;f.sy=1-.15*cos(6*pi*u)*a;f.party=a;f.beat=c;
    }else if(mv==='shrink'){
     f.sx=f.sy=1-.88*Math.pow(a,3);f.y=-.30*a;f.action=a;f.travel=u;
    }else if(mv==='sway'){
     f.swing=15*b*sp;f.rot=17*b*sp;f.x=.22*b*sp;f.y=-.16*abs(c);f.beat=loop(u,4);f.party=a;f.wave=c;f.action=.7*a;f.travel=u;
    }else if(mv==='slam'){
     const hit=pulse((u-.44)/.26);
     f.y=u<.44?-.44*pulse(u/.44)*sp:0;f.thump=1.8*hit;f.sx=1+.24*hit;f.sy=1-.24*hit;f.action=a;f.travel=u;
    }else if(mv==='dive'){
     f.y=-.52*a*sp;f.rot=56*w;f.water=true;f.travel=u;f.action=.6*a;f.wave=c;
    }
    applyLimb(f,m,a,w,b,c);
    if(m.water&&(fx==='foam'||fx==='splash'))f.water=true;
    add(fx||role);
   }else if(k==='combo'){
    f.dizzy=v===2&&a>.32;f.wave=loop(u,4)*sp;f.beat=f.wave;f.reach=abs(c);
    f.party=a;f.action=.65*a;f.travel=u;
    if(v===0){f.y=-.27*abs(c)*a*sp;f.sx=1+.16*wave;f.swing=7*c}
    if(v===1){f.x=.08*loop(u,6);f.swing=12*c*sp;f.shy=.65*a;f.sx=1+.09*c}
    if(v===2){f.rot=26*c;f.y=-.09*a;f.swing=9*w;add('daze')}
    if(v===3){f.sx=1-.65*abs(w);f.y=-.27*a;f.rot=22*b;add('star')}
    if(m.vibe==='shy')f.shy=Math.max(f.shy||0,.8*a);
    if(m.vibe==='quirky'&&v===2)f.x=.24*c;
    if(m.vibe==='bold')f.thump=.8*abs(c);
    applyLimb(f,m,a,w,b,c);
    add(role);
   }else if(k==='drag'){
    f.grab=1;f.lift=.6;f.smile=false;f.drop=9;
    f.swing=[6*w,2*b,13*c,16*b][v]*sp;f.beat=[c,.76*a,loop(u,5),b][v]*sp;
    f.reach=[abs(w),a,abs(c),0][v];f.wave=[b,-a,loop(u,4),w][v]*sp;
    f.shy=v===2?a*.43:m.vibe==='shy'?a*.35:0;f.sy=1+[.14,.04,.09,.19][v]*a;
    if(v===1)f.sx=1-.1*a;
    applyLimb(f,m,a,w,b,c);
   }else if(k==='land'){
    const bounce=abs(sin(pi*2*u))*(1-u);
    f.thump=(v===2?2:m.vibe==='bold'?1.7:1.3)*cos(u*5*pi)*(1-u)**2;
    if(v===0)f.y=-(m.vibe==='bouncy'?.30:.23)*bounce;
    if(v===1){f.rot=360*smooth(u);f.x=.18*w;f.y=-.12*a}
    if(v===2){f.sy=1-.25*a;f.sx=1+.16*a;f.swing=-7*a;f.blink=true}
    if(v===3){f.reach=a;f.wave=c;f.beat=b;f.swing=9*wave;f.party=.7*a;add(role)}
    if(m.water)f.water=true;
   }else if(k==='reunion'){
    const power=[.69,.93,1.18,1.38][amp]||1;
    f.reach=abs(b);f.wave=loop(u,4)*sp;f.beat=abs(c)*sp;f.smile=true;
    f.party=a;f.action=.75*a;f.travel=u;
    f.y=-power*[.29*abs(w),.49*a,.36*abs(c),.48*a][v];
    f.x=sign*power*[.16*b,.36*a,.26*w,.09*w][v];
    f.rot=[-12*b,17*w,16*c,360*smooth(u)][v];
    if(m.reunion==='pounce'){if(v===1)f.cling=a;f.x=sign*power*[.24*b,.42*a,.28*w,.12*w][v]}
    else if(m.reunion==='twirl'){if(v===0)f.rot=-360*smooth(u);f.wave=loop(u,5)}
    else if(m.reunion==='bounce'){f.y=-power*[.36*abs(b),.50*a,.42*abs(c),.46*a][v];f.sx=1+.12*b}
    else if(m.reunion==='splash'){if(m.water||v===0)f.water=true;if(v===0)add('rainbow');f.y=-power*[.42*a,.52*a,.38*abs(c),.48*a][v]}
    else if(m.reunion==='parade'){f.action=a;f.reach=a;f.lean=10*w}
    applyLimb(f,m,a,w,b,c);
    add(v===1?'heart':role);
    if(amp>1)add('heart');
    if(amp===3)add('confetti');
   }
  }
  function direct(f,k,v,u,amp=1){
   const a=pulse(u),w=loop(u),b=loop(u,2),c=loop(u,3),wave=a*b;
   const role=waveName[id]||'star',sign=pos.x>.63?-1:1;
   f.amount=a;f.u=u;f.v=v;f.k=k;f.flair=wave*.7;
   f.wave=wave;f.beat=wave*.72;f.smile=k!=='near'&&u>.14&&u<.74;
   if(!CORE.has(id)){directCustom(f,k,v,u,amp,a,w,b,c,wave);return}
   const add=(...fx)=>f.bursts.push(...fx);
   if(k==='near'||k==='hover'){
    f.smile=false;f.look=aim.x*3.5;f.lookY=aim.y*2.4;
    if(k==='near'){
     if(!v){f.lookY-=3*a;f.sy=1+.06*a;f.reach=.42*a}
     if(v===1){f.swing=-10*a;f.lookY=-2*a;f.wave=a}
     if(v===2){f.look=5*w;f.swing=w*6;f.x=w*.025}
     if(v===3){f.beat=.8*abs(b);f.reach=a;f.y=-.04*a}
    }else{
     f.hover=1;
     if(!v){f.blink=a>.66;f.swing=4*w;f.thump=.6*a}
     if(v===1){f.reach=a;f.beat=a;f.wink=true;f.swing=-8*a;f.shy=id==='Period'?a:0}
     if(v===2){f.sx=1+.1*a;f.sy=1+.08*a;f.reach=.8*a;f.wave=-a;f.blink=a>.8}
     if(v===3){f.swing=b*6;f.wave=c;f.beat=.86*wave;f.y=-.04*abs(w)}
    }
    if(id==='Esc')f.wave=-a+.44*wave;
    if(id==='C')f.wave=v===3?b:w*.45;
    if(id==='Backspace'&&v===0)f.reach=a;
    if(id==='Period')f.shut=clamp((v===1?.7:.42)*a);
    if(id==='Space'||id==='Comma'){
     if(v===1){f.bursts.push('foam');f.wave=w}
     if(v===3)f.wave=c;
    }
    if(id==='Enter'){f.wave=v===3?c:a;f.reach=v===1?a:0}
    if(id==='A'){f.beat=v===3?abs(b):a*.52;f.reach=v===3?a:.24*a}
    if(id==='C'&&k==='hover'&&v===1){f.beat=a;f.swing=11*a;f.blink=a>.48}
    return;
   }
   if(k==='pat'){
    f.hover=1;f.blink=a>.74;add('heart');
    if(v===0){f.reach=a;f.swing=-10*w;f.y=-.08*a;f.thump=.55*b;f.beat=a}
    if(v===1){f.shy=.46*a;f.swing=16*w;f.x=.105*wave;f.thump=.9*a;f.reach=.35*a}
    if(v===2){f.reach=a;f.wave=c;f.beat=abs(c);f.swing=-8*b;f.sy=1+.06*a}
    if(v===3){f.rot=360*smooth(u);f.y=-.23*a;f.wave=w;f.beat=a}
    if(v===0)switch(id){
     case 'Backspace':f.reach=abs(b);f.x=-.14*a;break;
     case 'A':f.swing=-2*a;f.sy=1+.12*a;f.reach=a;f.beat=a;add('flag');break;
     case 'C':f.x=-.12*loop(u)*sign;f.shy=.57*pulse(u*2);f.swing=14*w;break;
     case 'Space':f.wave=a;add('cloud');break;
     case 'Esc':f.wave=-a;f.reach=.4*a;break;
     case 'Enter':f.wave=a;add('letter');break;
     case 'Comma':f.x=.32*w;f.y=-.28*a;f.rot=-14*w;add('foam');break;
     case 'Period':f.shut=.89*a;f.shy=.67*a;f.reach=0;f.swing=-6*a;break;
    }
   }else if(k==='trick'){
    if(v===0){
     perform(id,f,u);f.y=-(f.hop||0)/103;f.hop=0;f.swing=(f.swing||0)*1.4;
     f.reach=id==='Period'?0:a*.64;add(role);
    }else{
     f.beat=.92*a*loop(u,3);f.swing=7*w;f.wave=b;
     switch(id){
      case 'Backspace':
       if(v===1){f.x=-.17*a;f.reach=abs(w);f.sy=1+.1*a;add('bite')}
       if(v===2){f.rot=360*smooth(u);f.x=.26*w;f.y=-.16*a}
       if(v===3){f.reach=abs(b);f.thump=.9*wave;add('food')}
       break;
      case 'A':
       if(v===1){f.y=-.48*a;f.rot=360*smooth(u);f.thump=1.5*pulse((u-.8)/.2)}
       if(v===2){f.swing=11*b;f.wave=c;f.reach=abs(w);add('flag')}
       if(v===3){f.travel=u*.55;f.y=-.33*a-.07*abs(c);f.swing=6*c;add('rope')}
       break;
      case 'C':
       if(v===1){f.rot=360*smooth(u);f.wave=-a;f.sy=1-.16*a}
       if(v===2){f.x=(aim.x||sign)*.32*a;f.y=-.35*a;f.reach=a;f.beat=a;f.rot=18*w;add('paw')}
       if(v===3){f.wave=a;f.rot=-360*smooth(u);f.x=-.33*w;f.y=-.1*a;f.shy=.35*a}
       break;
      case 'Space':
       if(v===1){f.y=-.52*a;f.rot=-42*w;f.water=true}
       if(v===2){f.y=-.39*a;f.rot=360*smooth(u);add('cloud')}
       if(v===3){f.rot=17*b;f.wave=c;f.thump=a;f.water=true;add('splash')}
       break;
      case 'Esc':
       if(v===1){f.sx=f.sy=1-.93*Math.pow(a,3);f.y=-.32*a;add('portal')}
       if(v===2){f.x=.35*sign*loop(u,2);f.y=-.19*abs(c);f.sx=1-.55*abs(c);add('portal')}
       if(v===3){f.wave=loop(u,7);f.y=-.6*a;f.rot=13*b;add('rotor')}
       break;
      case 'Enter':
       if(v===1){f.y=-.16*abs(w);add('letters')}
       if(v===2){f.rot=31*w;f.x=.44*w;f.y=-.55*a;f.wave=c}
       if(v===3){f.x=-.46*w;f.rot=12*b;f.wave=c;f.y=-.28*a;add('plane')}
       break;
      case 'Comma':
       if(v===1){f.y=-.56*a;f.rot=63*w;f.water=true}
       if(v===2){f.rot=-360*smooth(u);f.water=true;add('foam')}
       if(v===3){f.sx=1+.16*a;f.wave=a;add('bubble')}
       break;
      case 'Period':
       if(v===1){f.pearl=.62*abs(w);f.shut=.35*abs(b)}
       if(v===2){f.rot=360*smooth(u);f.shut=.5*a;f.y=-.18*a}
       if(v===3){f.reach=a;add('gems')}
       break;
     }
    }
   }else if(k==='combo'){
    f.dizzy=v===2&&a>.32;f.wave=loop(u,4);f.beat=f.wave;f.reach=abs(c);
    if(v===0){f.y=-.27*abs(c)*a;f.sx=1+.16*wave;f.swing=7*c}
    if(v===1){f.x=.08*loop(u,6);f.swing=12*c;f.shy=.65*a;f.sx=1+.09*c}
    if(v===2){f.rot=26*c;f.y=-.09*a;f.swing=9*w;add('daze')}
    if(v===3){f.sx=1-.65*abs(w);f.y=-.27*a;f.rot=22*b;add('star')}
    if(id==='Period')f.shut=abs(c);
    if(id==='Esc'&&v===2)f.x=.30*c;
    if(id==='Enter'&&v===2)f.x=-.38*abs(w);
    add(id==='Enter'?'letters':id==='A'?'dust':id==='Period'?'gems':role);
   }else if(k==='drag'){
    f.grab=1;f.lift=.6;f.smile=false;f.drop=9;
    f.swing=[6*w,2*b,13*c,16*b][v];f.beat=[c,.76*a,loop(u,5),b][v];
    f.reach=[abs(w),a,abs(c),0][v];f.wave=[b,-a,loop(u,4),w][v];
    f.shy=v===2?a*.43:0;f.sy=1+[.14,.04,.09,.19][v]*a;
    if(v===1)f.sx=1-.1*a;
    if(id==='C')f.wave=sin(4*pi*u)*.92;
    if(id==='Space'||id==='Comma')f.wave=loop(u,v+1);
    if(id==='Backspace')f.reach=v===1?.98:abs(f.beat);
    if(id==='Period')f.shut=[abs(b),.88,.18,.4][v];
    if(id==='Esc')f.wave=v===2?loop(u,5):-.7*a;
    if(id==='A')f.reach=v===1?.9:abs(w);
    if(id==='Enter')f.wave=loop(u,3);
   }else if(k==='land'){
    const bounce=abs(sin(pi*2*u))*(1-u);
    f.thump=(v===2?2:1.3)*cos(u*5*pi)*(1-u)**2;
    if(v===0)f.y=-.23*bounce;
    if(v===1){f.rot=360*smooth(u);f.x=.18*w;f.y=-.12*a}
    if(v===2){f.sy=1-.25*a;f.sx=1+.16*a;f.swing=-7*a;f.blink=true}
    if(v===3){f.reach=a;f.wave=c;f.beat=b;f.swing=9*wave;add(role)}
    if(id==='Comma'||id==='Space')f.water=true;
    if(id==='Period')f.reach=bounce;
   }else if(k==='reunion'){
    const power=[.69,.93,1.18,1.38][amp]||1;
    f.reach=abs(b);f.wave=loop(u,4);f.beat=abs(c);f.smile=true;
    f.y=-power*[.29*abs(w),.49*a,.36*abs(c),.48*a][v];
    f.x=sign*power*[.16*b,.36*a,.26*w,.09*w][v];
    f.rot=[-12*b,17*w,16*c,360*smooth(u)][v];
    if(v===0){
     if(id==='C'||id==='Backspace')f.rot=-360*smooth(u);
     if(id==='A'){f.reach=a;f.travel=u}
     if(id==='Esc'){f.x=.36*c;f.sx=1-.53*abs(c)}
     if(id==='Comma'){f.x=.38*w;f.y=-.48*a}
     if(id==='Period')f.pearl=.45*abs(b);
     if(id==='Space'){f.water=true;add('rainbow')}
    }
    add(v===1?'heart':id==='Enter'?'letters':role);
    if(id==='Period'&&v===1)f.pearl=.44*a;
    if(id==='Esc'&&v===2)f.wave=-abs(c);
    if(id==='C'&&v===1)f.cling=a;
    if(id==='A'&&v===2)f.travel=u;
    if(id==='Backspace')f.reach=abs(b);
    if(amp>1)add('heart');
    if(amp===3)add('confetti');
   }
  }
  function fly(f,u,v,ms){
   const {j}=pressure(ms);
   const z=clamp((u-.085)/.71),a=pulse(z),w=loop(z),b=loop(z,2);
   const rise=1-Math.pow(1-clamp(z/.44),2);
   const curve=z<.44?rise:z<.55?1:1-Math.pow((z-.55)/.45,2);
   const after=clamp((u-.795)/.205);
   const rebound=sin(after*4*pi)*(1-after)**1.6;
   f.arc=j*curve;f.k='jump';f.u=u;f.v=v;f.amount=pulse(u);
   f.reach=a;f.flair=loop(u,2);
   f.beat=loop(z,3);f.smile=a>.15;f.wave=b;
   f.sx=1-.18*pulse(u/.24)+.15*rebound;
   f.sy=1+.38*pulse(u/.24)-.22*rebound;
   f.y=-.16*Math.max(0,-rebound);
   const spin=360*smooth((z-.14)/.74),dive=90*smooth((z-.4)/.37)*(1-smooth((u-.73)/.18));
   const add=(...a)=>f.bursts.push(...a);
   if(!CORE.has(id)){
    const m=getMotion(id),role=m.fx,st=m.jumps[v]||'flip';
    f.water=m.water||st==='dive'||st==='breach';
    f.party=a*.8;
    if(st==='flip'){f.rot=spin;f.sx-=.10*a;f.sy-=.12*a;f.travel=z;add(role)}
    else if(st==='backflip'){f.rot=-spin;f.wave=loop(z,3);f.travel=z;add(role)}
    else if(st==='dive'){f.rot=-dive+24*w;f.x=.12*w;f.wave=loop(z,3);add('foam')}
    else if(st==='breach'){f.rot=66*w;f.x=.22*w;f.wave=loop(z,4);add('foam')}
    else if(st==='glide'){f.x=.46*w;f.rot=24*w;f.lift=a;f.wave=loop(z,4);f.travel=z}
    else if(st==='rocket'){f.rot=6*b;f.wave=loop(z,5);f.action=a;f.travel=z;add('rocket')}
    else if(st==='spin'){f.rot=spin;f.x=.16*w;f.wave=loop(z,5);f.action=.7*a;add(role)}
    else if(st==='slam'){const flat=pulse((u-.75)/.21);f.rot=22*w;f.thump=2*pulse((u-.76)/.19);f.sx+=.26*flat;f.sy-=.32*flat;add('dust')}
    else if(st==='hop3'){f.arc=z<.55?j*pulse(z/.55):z<.81?.48*j*pulse((z-.55)/.26):.22*j*pulse((z-.81)/.19);f.x=.18*w;f.rot=10*b;add(role)}
    else if(st==='float'){f.x=.20*b;f.rot=-14*b;f.lift=a;add(m.water?'bubble':'chute')}
    else{f.rot=spin;add(role)}
   }else{
   f.water=id==='Space'||id==='Comma'||id==='Period'&&[1,3].includes(v)||id==='Backspace'&&v===3;
   switch(id){
    case 'Backspace':
     f.rot=[-12*w,spin,-spin,66*a][v];f.reach=v===0?a:abs(b);f.wave=v===2?loop(z,4):w;
     if(v===0)add('bite');if(v===2)add('crumb');break;
    case 'A':
     f.rot=[5*b,-10*w,spin,27*w][v];f.wave=v===1?b:w;
     if(v===0)add('rocket');
     if(v===1){f.travel=z;add('flag')}
     if(v===2){f.sx-=.14*a;f.sy-=.18*a}
     if(v===3){f.thump=2*pulse((u-.76)/.19);add('dust')}
     break;
    case 'C':
     f.rot=[10*b,spin,-20*w,0][v];f.wave=v===1?a:b;
     if(v===0)f.lift=abs(w);
     if(v===2){f.beat=a;f.x=.24*w;add('star')}
     if(v===3){const flat=pulse((u-.74)/.23);f.sx+=.38*flat;f.sy-=.51*flat;f.blink=flat>.4}
     break;
    case 'Space':
     f.rot=[62*w,-dive+20*w,10*w,180*smooth(z*1.6)*(1-smooth((u-.77)/.19))][v];
     f.x=[.18*w,.05*w,.03*b,.13*w][v];if(v===2)add('rainbow');break;
    case 'Esc':
     f.rot=[-13*w,15*w,9*b,6*b][v];
     if(!v)f.wave=loop(z,4);
     if(v===1){f.travel=z;add('portal')}
     if(v===2){f.wave=loop(z,9);add('rotor')}
     if(v===3){f.arc=z<.55?j*pulse(z/.55):z<.81?.48*j*pulse((z-.55)/.26):.22*j*pulse((z-.81)/.19);f.x=.18*w}
     break;
    case 'Enter':
     f.wave=loop(z,5);f.rot=[-8*w,spin,26*w,11*b][v];f.x=[0,.35*w,.52*w,.16*b][v];
     if(v===2){f.fold=a;add('planeBody')}
     if(v===3)add('chute');break;
    case 'Comma':
     f.rot=[74*w,-spin-dive,27*w-dive,-10*b][v];
     f.x=[.23*w,.06*w,.55*w,.16*b][v];f.wave=v===2?a:loop(z,4);
     add(v===3?'bubble':'foam');break;
    case 'Period':
     f.reach=0;f.rot=[0,-spin,spin,12*w][v];
     if(v===0||v===2){
      f.pearl=f.arc;f.arc*=v===2?.43:0;f.shut=.35*a;f.reach=0;
      if(!v){f.sx=1;f.sy=1}
     }
     if(v===1)f.shut=a;
     if(v===3){f.reach=a;add('gems')}
   }
   }
   if(u<.09){
    const start=pressure(ms),m=smooth(u/.09);
    f.sx=start.w*(1-m)+f.sx*m;f.sy=start.h*(1-m)+f.sy*m;
    f.press=(1-start.h)/.7*(1-m);f.grip=true;
   }
  }
  function paintEffects(f,cx,floor){
   const p=front,{l,t,w,h}=frame,x=l+w/2,y=t+h/2;
   const unit=clamp(geo.bw/152,.48,1.48),u=f.u||0,a=f.amount||0;
   const navy='#29436c',snow='#fffdfa',pink='#ff6486';
   function at(x,y,k,r,fn,g=p){
    // Front and rear artwork share the same local origin, including nested effects.
    for(const layer of [p,rear]){layer.save();layer.translate(x,y);layer.rotate(r);layer.scale(k,k)}
    fn(g);rear.restore();p.restore();
   }
   function path(d,fill,stroke,weight=2,g=p){
    const q=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(q)}if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke(q)}
   }
   function oval(x,y,w,h,fill,stroke,g=p){
    g.beginPath();g.ellipse(x,y,abs(w),abs(h),0,0,pi*2);
    if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}
   }
   function mark(which){
    if(which==='heart')path('M0 11C-28-6-9-18 0-8C9-18 28-6 0 11Z',pink,snow);
    else if(which==='star'||which==='daze')path('M0-12L4-4L13-3L6 3L8 12L0 7L-8 12L-6 3L-13-3L-4-4Z','#ffdb54','#975322');
    else if(which==='gem'){oval(0,0,10,10,'#ffe5fa','#bb6ba0');oval(-3,-4,4,3,'white')}
    else if(which==='letter'){path('M-16-10H16V11H-16Z',snow,navy);path('M-16-9L0 3L16-9',null,navy);oval(0,2,3,3,pink)}
    else if(which==='cloud')path('M-16 6C-24 6-24-5-15-5Q-9-18 2-8Q12-13 15-4C26-4 23 7 16 7Z',snow,'#5989ba');
    else if(which==='foam'){oval(0,0,10,10,'#96eeff7a','#e6fcff');oval(-4,-4,2,2,snow)}
    else if(which==='flag'){path('M-10 18V-17L16-11L-10 1','#13ceba',navy,2.5);oval(-10,-17,2.5,2.5,'#ffc848',navy)}
    else if(which==='plane')path('M-26-3L27-15L4 17L-4 5L21-12L-9 3Z',snow,navy,1.7);
    else if(which==='paw'){oval(0,2,9,8,'#fff4ca',navy);for(let j=-1;j<=1;j++)oval(j*7,-7+abs(j)*3,3.3,4,pink,navy)}
    else if(which==='note'){oval(-4,6,5.5,4.2,'#ff77b7',navy);path('M1 5V-12L11-8V-3L1-7',null,navy,2.6)}
    else if(which==='spark')path('M0-13Q2-2 13 0Q2 2 0 13Q-2 2-13 0Q-2-2 0-13Z','#fff28a','#d98424',1.8);
    else if(which==='flame'){path('M0-13C8-5 10 3 6 9C3 13-3 13-6 9C-10 3-8-5 0-13Z','#ff8d3b','#c9402e',1.8);oval(0,4,3.5,5,'#fff28c')}
    else if(which==='leaf'){path('M-11 8Q-9-10 11-10Q10 9-11 8Z','#6ed46e','#256b43',1.8);path('M-9 6Q0-1 8-7',null,'#256b43',1.5)}
    else if(which==='petal')path('M0-11C9-6 9 6 0 11C-9 6-9-6 0-11Z','#ffa7c7','#d45b88',1.6);
    else if(which==='drop'){path('M0-12C7-3 9 3 6 8C3 12-3 12-6 8C-9 3-7-3 0-12Z','#74dcff','#307bb5',1.8);oval(-2,1,2,3.5,snow)}
    else if(which==='bolt')path('M3-13L-9 1H-1L-4 13L9-1H1Z','#ffe252','#b36b14',1.8);
    else if(which==='gear'){oval(0,0,9.5,9.5,'#d4deeb',navy);for(let g=0;g<6;g++){const r=g*pi/3;oval(cos(r)*9.5,sin(r)*9.5,2.6,2.6,'#d4deeb',navy)}oval(0,0,3.8,3.8,snow,navy)}
    else if(which==='snow'){path('M0-11V11M-9.5-5.5L9.5 5.5M-9.5 5.5L9.5-5.5',null,'#dff6ff',2.4);oval(0,0,3,3,snow,'#79b8e6')}
    else path('M-6-3H6V3H-6Z','#ffab98','#a84c4c',1.4);
   }
   if(f.grip&&f.press>.4){
    for(const dir of [-1,1])at(x+dir*w*.45,y-14,unit*f.press,dir*-.19,()=>{
     path('M-9 -7L-14 -16M1 -11V-23M11 -7L16 -18',null,'#fffef4',3);
    })
   }
   if(f.water){
    const impact=f.k==='jump'?pulse((u-.68)/.3):abs(loop(u));
    const grow=Math.min(smooth(u/.11),smooth((1-u)/.11));
    at(cx,Math.min(H-5,floor-3),unit*grow,0,()=>{
     oval(0,-3,108,14,'#419edace','#bfedff',rear);
     for(let i=1;i<=3;i++)oval(0,-4,24*i+impact*17,4*i,null,'#e7ffff',rear);
     for(const dir of [-1,1]){
      at(dir*52,-1,impact,dir*.33,()=>{
       path('M-19 4Q-23-7-41-18Q-17-18-12-12C-20-50-1-62 0-28L5-17Q18-34 34-30Q15-17 17-2Z','#49c6ff','#eaffff',3);
       oval(-6,-56,4,7,'#7cdcff',snow);oval(18,-41,4,4,'#97edff',snow);
      });
     }
     oval(0,-3,53+14*impact,4+5*impact,'#6edaffce','#f0ffff');
    });
   }
   for(const key of f.bursts){
    if(key==='portal'){
     for(const j of [-1,1])at(cx+j*.5*geo.bw,Math.min(floor-46*unit,y),unit*a,0,()=>{
      oval(0,0,21,52,'#7741c0df','#cbb9ff',rear);oval(0,0,14,44,'#40287d','#ffd6ff',rear);
     },rear);
    }else if(key==='bubble'){
     const k=Math.max(w,h)*.64*a;
     oval(x,y,k,k,'#d5fdff35','#e9feff');oval(x-.54*k,y-.7*k,.19*k,.076*k,'#fffef6');
    }else if(key==='rainbow'){
     at(x,t+h*.38,unit*a,0,()=>{
      for(const [i,col] of ['#fa7a85','#ffbd44','#fff494','#52d9bb','#71b1ff','#b991f1'].entries())
       path('M-90 8C-80 '+(-104+i*11)+' 83 '+(-104+i*11)+' 98 11',null,col,8,rear);
      for(const j of [-1,1])at(j*94,7,1.2,0,()=>mark('cloud'));
     });
    }else if(key==='rope'){
     path('M'+(cx-48*unit)+' 0L'+(x-w*.3)+' '+y,null,'#926242',3*unit,rear);
    }else if(key==='rotor'){
     oval(x,t+6,66*a*unit,5,null,'#ffffffd0');
    }else if(key==='chute'){
     at(x,t+6,a*unit,0,()=>{
      path('M-60-34L-36 15M60-34L36 15M-20-34L-8 15M20-34L8 15',null,navy,1.8,rear);
      path('M-66-32C-55-100 55-100 66-32L22-42L0-31L-22-42Z',snow,navy);
      path('M-64-35L0-60L64-35',null,'#588edf');oval(0,-57,6,6,pink);
     });
    }else if(key==='ring'){
     const k=Math.max(w,h)*(.36+.46*u);
     oval(x,y,k,k*.85,null,'rgba(255,245,176,'+(1-u)*.9+')');
     oval(x,y,k*.72,k*.62,null,'rgba(140,235,255,'+(1-u)*.75+')');
    }else if(key==='planeBody'){
     at(x,y,unit*(f.fold??a)*3.5,-.55*loop(u),()=>mark('plane'));
    }else if(key==='rocket'){
     for(const j of [-1,1])at(x+j*w*.25,t+h-6,unit*a,0,()=>{
      path('M-11 0Q-17 19 0 55Q16 16 10 0Z','#ffac43','#ed6452',2,rear);oval(0,11,5,18,'#fffa98',null,rear);
     },rear);
    }else if(key==='food'||key==='bite'){
     at(x-w*(.35+.33*(1-u)),y+10,unit*pulse(u*1.22),u*3,()=>mark('crumb'));
    }else if(key==='plane'){
     at(x-74*unit*loop(u+.1),y-41*unit,unit*a*1.35,-loop(u),()=>mark(key));
    }else{
     const count=key==='confetti'?20:key==='flag'||key==='paw'?1:key==='heart'?4:6;
     for(let i=0;i<count;i++){
      const z=clamp((u-i%6*.038)*1.29),size=pulse(z),s=i%2?1:-1;
      let dx=s*(w*.36+(14+i%4*9)*unit*z),dy=-h*.16-(i%3*14+42)*unit*z;
      if(key==='dust'||key==='splash'){dy=h*.42-23*size;dx=s*w*(.26+.44*z)}
      if(key==='daze'){dx=cos(2*pi*z+i*1.047)*w*.49;dy=-h*.52+sin(2*pi*z+i*1.047)*10}
      if(key==='confetti'){dx=cos(i*2.4)*w*z;dy=sin(i*2.4)*h*z}
      const bx=clamp(x+dx,11,W-11),by=clamp(y+dy,11,H-11);
      at(bx,by,unit*size*(count===1?1.3:.54+.13*(i%4)),s*(z-.5),()=>{
       if(key==='confetti')oval(0,0,4,8,['#ff8ba3','#fbdd59','#8c78ff'][i%3]);
       else if(key==='gems')oval(0,0,9,9,['#fec4de','#ffc565','#8cecfd'][i%3],snow);
       else mark(({letters:'letter',dust:'cloud',splash:'foam'})[key]||key)
      })
     }
    }
   }
  }
  function edgeAngle(){
   const {ex,ey}=axes();
   return ey<0?(ex===1?-137:ex===-1?137:180):ey>0?ex*-38:ex*-71;
  }
  function tipAngle(v){
   if(v!==3)return 0;
   const ang=tipMap[id];
   return Number.isFinite(ang)?ang:0;
  }
  function pose(now){
   const f=neutral(),s=seq;
   resting=!s&&!down&&!near&&!tucked&&now-lastInput>36000;
   if(quiet){f.smile=!!s||!!down||over;f.rest=resting;f.wink=!!s}
   else idle(f,now);
   if(!quiet&&down&&down.zone!=='stats'){
    const age=now-down.start;
    if(down.drag){
     direct(f,'drag',down.v,(age%1450)/1450);
     f.swing+=vel*Math.exp(-(now-down.changed)/150);f.flair=f.swing/12;
     f.shy=Math.max(f.shy,down.push||0);f.look=-f.swing*.15;
    }else if(!down.tucked)squash(f,age);
   }else if(!quiet&&s){
    const elapsed=Math.max(0,now-s.start);
    const u=clamp((elapsed-s.delay)/(s.length-s.delay));
    if(s.delay>0&&elapsed<s.delay)squash(f,elapsed*s.ms/s.delay);
    else if(s.kind==='jump')fly(f,u,s.v,s.ms);
    else if(s.kind==='wear')direct(f,'pat',2,u);
    else if(s.kind==='hide'){
     f.k='hide';f.u=u;f.v=s.v;f.amount=pulse(u);f.shy=(s.auto?.12:.9)*pulse(u);
     f.wave=loop(u,2);f.reach=pulse(u);f.swing=9*loop(u);f.beat=loop(u,2);
     if(!s.auto){
      if(CORE.has(id)){
       if(id==='Enter')f.bursts.push('letter');
       if(id==='Space'||id==='Comma')f.bursts.push('foam');
       if(id==='Esc')f.bursts.push('portal');
       if(id==='A')f.bursts.push('rope');
       if(id==='Period')f.shut=pulse(u);
      }else{
       const m=getMotion(id);
       f.travel=u*.6;f.action=.5*pulse(u);
       if(m.hide==='dive'||m.water)f.bursts.push('foam');
       else f.bursts.push(m.fx);
      }
     }
    }else{
     direct(f,s.kind,s.v,u,s.level);
     if(s.kind==='drag'&&s.demo){f.x=.47*loop(u);f.y=-.38*pulse(u)}
     if(s.kind==='land')f.swing+=(s.tilt||0)*(1-u)**3*cos(11*u);
    }
   }
   if(tucked){
    const v=tucked.v,t=now/1000;
    let depth=1-tucked.reveal;
    if(s?.kind==='hide'&&!quiet){
     const u=f.u;
     const shift=[smooth((u-.25)/.75),smooth(u),clamp(smooth(u/.26)*.7-.48*pulse((u-.24)/.23)-.39*pulse((u-.55)/.22)+.30*smooth((u-.75)/.25)),smooth((u-.26)/.67)][s.v];
     depth*=s.auto?smooth(u):s.from+(1-s.from)*shift;
     f.rot+=s.auto?0:[-9*pulse(u),13*loop(u),6*loop(u,2),360*smooth(u)][s.v];
    }
    if(!quiet&&s?.kind!=='hide'){
     const phase=Math.max(0,now-(tucked.sincePose||tucked.since))/1000;
     const a=sin(t*3),b=sin(phase*6);
     f.swing=[2*a,5*b,-4*a,6*b][v];f.wave=[b,a,b,a][v];f.beat=[.52*b,.18*b,.23*a,.75*b][v];
     f.look=near?aim.x*3:v===2?4*sin(t*3):0;
     f.reach=v===0?.5+.35*a:0;f.wink=v===1&&a>.55;
     f.smile=false;
     if(CORE.has(id)){
      if(id==='Period')f.shut=[.36,.89,.22,.67][v]+.1*a;
      if(id==='Esc')f.wave=v===0?a*.48:-.3*b;
      if(id==='Backspace'&&v===0)f.reach=.8;
      if(v===0&&(id==='Comma'||id==='Space'||id==='Enter'||id==='A')){
       f.bursts.push(waveName[id]);f.u=(phase%2.8)/2.8;f.amount=pulse(f.u);
      }
     }else{
      const m=getMotion(id),pm=sin(phase*6*m.tempo);
      f.swing*=m.amp;f.wave*=m.amp;f.beat*=m.amp;
      if(v===0){f.bursts.push(m.fx);f.u=(phase%2.8)/2.8;f.amount=pulse(f.u);f.reach=.6+.25*pm}
      if(v===1&&m.vibe==='shy')f.shy=.55*(1+a)/2;
      if(v===3){f.beat=.65*m.amp*pm;f.travel=(phase%2.4)/2.4}
     }
     depth*=1-[.035,.06,.135,.08][v]*(1+b)/2;
    }
    f.depth=depth;f.peek=v;
    if(v===0||s?.kind==='hide'&&s.v===0)f.cling=smooth((depth-.22)/.58);
    const mix=quiet?1:s?.kind==='hide'?smooth((f.u-.42)/.58):smooth((now-(tucked.sincePose??-1000))/650);
    f.rot+=depth*(tipAngle(v)*mix+tipAngle(tucked.previous)*(1-mix));
    if(v===3)f.wave=quiet?0:sin(now/250)*.92;
    f.cut=[.57,.65,.47,.68][v]*mix+[.57,.65,.47,.68][tucked.previous??0]*(1-mix);
    if(s?.kind==='hide'&&s.v===0)f.cling=smooth((depth-.11)/.48);
   }else if(down?.push){f.depth=down.push*.68;f.cling=down.push}
   if(tucked&&s?.kind==='hide'&&!quiet){
    const a=pulse(f.u),v=s.v;
    if(v===1)f.wave=-a;
    if(CORE.has(id)){
     if(id==='C')f.shy=.87*a;
     if(id==='Esc'){f.wave=-a;f.travel=f.u;f.action=a}
     if(id==='Backspace'){f.reach=abs(loop(f.u));f.wave=-a}
     if(id==='Enter')f.wave=.64*loop(f.u,4);
     if(id==='A'){f.reach=a;f.travel=f.u*.55}
     if(id==='Space'||id==='Comma'){f.water=true;f.swing=13*loop(f.u)}
    }else{
     const m=getMotion(id);
     if(m.hide==='dive'||m.water){f.water=true;f.swing=13*loop(f.u)}
     else if(m.hide==='blink'){f.sx=1-.28*a;f.travel=f.u;f.action=a}
     else if(m.hide==='cling'){f.shy=.9*a;f.reach=a}
     else if(m.hide==='roll'){f.rot+=180*smooth(f.u);f.beat=loop(f.u,3)}
     else{f.shy=.8*a;f.look=4*loop(f.u,2)}
    }
   }
   if(f.depth){
    f.rot+=edgeAngle()*f.depth;
   }
   if(s?.entry&&!quiet){
    const k=(1-s.entry.visible)*(1-smooth(f.u/.24));
    f.depth=k;f.peek=s.entry.pose;f.rot+=k*s.entry.angle;
   }
   return f;
  }
  function inShape(q,o){
   if(!o)return null;
   const {a,b,m,d,tx,ty,ink}=o,det=a*d-m*b;
   if(!det)return null;
   const i=Math.floor(((q.x-tx)*d-(q.y-ty)*m)/det);
   const j=Math.floor(((q.y-ty)*a-(q.x-tx)*b)/det);
   if(i<0||j<0||i>=dim||j>=dim||ink.pixels[(j*dim+i)*4+3]<24)return null;
   return (j-ink.t)/ink.h;
  }

  function boundsOf(fx){
    if(!state.gear||!mctx)return {l:0,t:0,w:dim,h:dim,pixels:new Uint8ClampedArray(dim*dim*4)};
    paintBuddy(mask,state.gear,{...fx,solid:true});
    const pixels=mctx.getImageData(0,0,dim,dim).data;
    let l=dim,t=dim,r=0,b=0;
    for(let y=0;y<dim;y++){
      const end=(y+1)*dim*4;
      let a=y*dim*4+3,z=end-1;
      while(a<end&&pixels[a]<24)a+=4;
      if(a>=end)continue;
      while(z>a&&pixels[z]<24)z-=4;
      l=Math.min(l,(a>>2)%dim);
      r=Math.max(r,(z>>2)%dim+1);
      b=y+1;
      t=Math.min(t,y);
    }
    if(r<=l||b<=t)return {l:0,t:0,w:dim,h:dim,pixels};
    return {l,t,w:r-l,h:b-t,pixels};
  }

  function ensureBaseBounds(){
    if(!state.gear){
      base=null;
      baseKey='';
      return null;
    }
    const k=gearSignatureKey(state.gear);
    if(!base||baseKey!==k){
      base=boundsOf({});
      baseKey=k;
    }
    return base;
  }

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

  function clearCanvasEl(el){
    const c=el.getContext('2d');
    if(c){
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,el.width,el.height);
    }
  }

  function hideTalk(){
    if(speakTimer){
      win.clearTimeout(speakTimer);
      speakTimer=0;
    }
    speechEl.hidden=true;
    speechEl.textContent='';
  }

  function bubbleAt(){
    if(speechEl.hidden)return;
    const x=placement.x+geo.w/2;
    const y=placement.y;
    const w=speechEl.offsetWidth||0;
    const h=speechEl.offsetHeight||0;
    if(!w||!h)return;
    const low=y<h+30&&H-y-geo.h>y;
    const side=y<h+21&&H-y-geo.h<h+21&&Math.max(x,W-x)>geo.w/2+w+18;
    const right=side&&x<W/2;
    const sx=clamp(side?(right?x+geo.w/2+12:x-geo.w/2-w-12):x-w/2,7,Math.max(7,W-w-7));
    const sy=clamp(side?y+(geo.h-h)/2:low?y+geo.h+14:y-h-23,8,Math.max(8,H-h-8));
    speechEl.className='kmr-motion-speech'+(side?(right?' side':' side back'):low?' below':'');
    speechEl.style.left=Math.round(sx)+'px';
    speechEl.style.top=Math.round(sy)+'px';
    speechEl.style.setProperty('--tail',Math.round(clamp(x-sx-5,14,Math.max(14,w-24)))+'px');
  }

  function showBubble(text,duration=2100){
    const clean=typeof text==='string'?text.trim():'';
    if(!clean||!visibleBuddy()||state.hidden||isStopped()||!state.gear){
      hideTalk();
      return;
    }
    hideTalk();
    speechEl.textContent=clean;
    speechEl.hidden=false;
    bubbleAt();
    speakTimer=win.setTimeout(()=>{
      speakTimer=0;
      hideTalk();
    },duration);
  }

  function speakForSeq(s){
    if(!s||s.silent||state.mode==='counts'||!state.gear)return;
    if(state.talk==='off')return;
    if(state.talk==='some'&&nextChoice('chance',3)!==1)return;
    if(state.en){
      const arr=englishLines(id,s.kind);
      const idx=nextChoice('en-'+s.kind,arr.length);
      showBubble(arr[idx%arr.length]);
      return;
    }
    const arr=dialogue[id]?.[s.kind];
    if(!arr||!arr.length)return;
    const v=s.v||0;
    const n=s.n??(v+4*nextChoice('line-'+s.kind+v,v+4<arr.length?2:1));
    showBubble(arr[n]??arr[n%arr.length]);
  }

  function localizedStatus(){
    if(state.status)return state.status;
    if(state.rest)return state.en?'Hand care rest':'护手休息中';
    if(!state.active)return state.en?'Paused':'已暂停统计';
    return '';
  }

  function restingStateName(now){
    if(state.rest)return 'rest';
    if(!state.active)return 'paused';
    if(typingUntil>now)return 'typing';
    if(resting)return 'sleeping';
    return over?'hover':'idle';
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
    if(state.mode!=='buddy'){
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
      }
    }
    if(visibleBuddy()&&resting&&!isStopped()){
      parts.push(state.en?'sleeping':'打盹中');
    }
    rootEl.setAttribute('aria-label',parts.join(state.en?', ':'，'));
  }

  function syncDomState(){
    const now=nowMs();
    const st=down?.drag?'dragging':(seq&&!seq.passive?seq.kind:restingStateName(now));
    if(rootEl.dataset.state!==st)rootEl.dataset.state=st;
    rootEl.dataset.hover=over?'true':'false';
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
    const showStats=state.mode!=='buddy';
    statsEl.hidden=!showStats;
    if(!showStats)return;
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
      pet.hidden=true;
      jewel.hidden=true;
      shadeEl.hidden=true;
      fallbackImg.hidden=true;
      return;
    }
    if(state.gear){
      pet.hidden=false;
      shadeEl.hidden=false;
      fallbackImg.hidden=true;
      if(fallbackImg.getAttribute('src'))fallbackImg.removeAttribute('src');
    }else if(state.png){
      pet.hidden=true;
      jewel.hidden=true;
      shadeEl.hidden=false;
      clearCanvasEl(pet);
      if(fallbackImg.getAttribute('src')!==state.png)fallbackImg.src=state.png;
      fallbackImg.hidden=false;
    }else{
      pet.hidden=true;
      jewel.hidden=true;
      shadeEl.hidden=true;
      clearCanvasEl(pet);
      fallbackImg.hidden=true;
      if(fallbackImg.getAttribute('src'))fallbackImg.removeAttribute('src');
    }
  }

  function computeGeo(){
    const s=state.scale;
    rootEl.style.setProperty('--kmr-scale',s.toFixed(4));
    let bw=0,bh=0;
    if(state.mode!=='counts'){
      const targetSide=128*s;
      if(state.gear){
        const b=ensureBaseBounds();
        buddyScale=targetSide/Math.max(1,b.w,b.h);
        bw=b.w*buddyScale;
        bh=b.h*buddyScale;
      }else if(state.png&&fallbackImg.naturalWidth>0&&fallbackImg.naturalHeight>0){
        const r=targetSide/Math.max(fallbackImg.naturalWidth,fallbackImg.naturalHeight);
        bw=fallbackImg.naturalWidth*r;
        bh=fallbackImg.naturalHeight*r;
        buddyScale=targetSide/dim;
      }else{
        bw=targetSide;
        bh=targetSide;
        buddyScale=targetSide/dim;
      }
    }
    let sw=0,sh=0,gap=0;
    if(state.mode!=='buddy'){
      const prevHidden=statsEl.hidden;
      statsEl.hidden=false;
      const ow=statsEl.offsetWidth||0;
      const oh=statsEl.offsetHeight||0;
      if(prevHidden)statsEl.hidden=true;
      sw=ow>0?Math.ceil(ow):Math.round(200*s);
      sh=oh>0?Math.ceil(oh):Math.round(52*s);
      gap=state.mode==='both'?Math.round(8*s):0;
    }
    const w=Math.max(1,Math.ceil(state.mode==='buddy'?bw:state.mode==='counts'?sw:Math.max(bw,sw)));
    const h=Math.max(1,Math.ceil(state.mode==='buddy'?bh:state.mode==='counts'?sh:bh+gap+sh));
    geo={w,h,bw,bh,sw,sh,gap};
    return geo;
  }

  function updatePosFromPlacement(){
    pos={
      x:placement.left?0:placement.right?1:clamp((placement.x+geo.w/2)/Math.max(1,W),0,1),
      y:placement.top?0:placement.bottom?1:clamp((placement.y+geo.h/2)/Math.max(1,H),0,1)
    };
  }

  function syncCanvasesAndLayout(){
    if(destroyed)return;
    const defW=Math.round(420*state.scale);
    const defH=Math.round((state.mode==='counts'?120:760)*state.scale);
    W=host.clientWidth>0?host.clientWidth:defW;
    H=host.clientHeight>0?host.clientHeight:defH;

    computeGeo();
    if(!hasExplicitPlace){
      placement.x=Math.round((W-geo.w)/2);
      placement.y=Math.round((H-geo.h)/2);
    }
    updatePosFromPlacement();

    const dpr=clamp(Number(win.devicePixelRatio)||1,1,2);
    if(visibleBuddy()){
      const wantPetDim=Math.round(clamp(dim*dpr,dim,512));
      if(wantPetDim!==lastPetDim){
        lastPetDim=wantPetDim;
        pet.width=wantPetDim;
        pet.height=wantPetDim;
        jewel.width=wantPetDim;
        jewel.height=wantPetDim;
        dirty=true;
      }
      if(W!==lastLayerW||H!==lastLayerH||dpr!==lastLayerDpr){
        lastLayerW=W;
        lastLayerH=H;
        lastLayerDpr=dpr;
        const bw=Math.max(1,Math.ceil(W*dpr));
        const bh=Math.max(1,Math.ceil(H*dpr));
        for(const c of [rear,front]){
          if(c){
            c.canvas.width=bw;
            c.canvas.height=bh;
            c.setTransform(dpr,0,0,dpr,0,0);
            c.lineJoin=c.lineCap='round';
          }
        }
        effectDirty=false;
        dirty=true;
      }
    }
    if(!speechEl.hidden)bubbleAt();
  }

  function reunionLevel(waited){
    const diff=Number.isFinite(waited)?waited:0;
    return diff>=600?3:diff>=60?2:diff>=10?1:0;
  }

  function startSeq(kind,v,opts={}){
    if(destroyed||state.mode==='counts')return;
    const when=nowMs();
    const old=tucked||lastTucked;
    if(kind==='reunion'&&old){
      if(opts.waited===undefined)opts.waited=(when-old.since)/1000;
      if(!opts.fromDrag&&tucked){
        opts.entry={angle:edgeAngle()+tipAngle(old.v),visible:old.reveal,pose:old.v};
      }
    }
    if(!opts.passive){
      hideTalk();
      lastInput=when;
      resting=false;
    }
    const index=v!==undefined?v:nextChoice(kind);
    const s={from:0,kind,v:index,start:when,ms:1600,delay:0,...opts};
    s.level=reunionLevel(s.waited||0);
    if(kind==='hide'||kind==='peek'){
      tucked={since:when,v:kind==='peek'?index:nextChoice('peek'),reveal:0,leave:0,on:0,rotateAt:when+4700};
      lastTucked=null;
    }else if(!opts.passive){
      tucked=null;
      lastTucked=null;
    }
    const baseLen=kind==='jump'
      ?1220+pressure(s.ms).j*138
      :kind==='greet'
      ?2020
      :kind==='celebrating'
      ?2260
      :kind==='typing'
      ?1470
      :(durations[kind]||1200);
    s.length=(quiet?Math.min(480,baseLen):baseLen)+(s.delay||0);
    seq=s;
    if(kind==='pat'||kind==='trick'||kind==='combo'){
      speakForSeq(s);
    }else if(s.message&&state.talk!=='off'){
      showBubble(s.message,Math.max(2100,s.length));
    }
    syncDomState();
    dirty=true;
    requestDraw();
  }

  function finishSeq(now){
    if(!seq||now-seq.start<seq.length)return;
    const s=seq;
    seq=null;
    if(!s.passive)lastInput=now;
    if(s.kind==='hide'&&tucked)tucked.since=now;
    if(!['pat','trick','combo','greet','celebrating','typing','near','hover','peek'].includes(s.kind)){
      speakForSeq(s);
    }
    syncDomState();
    dirty=true;
  }

  function stateTick(now){
    finishSeq(now);
    if(typingUntil&&now>=typingUntil){
      typingUntil=0;
      syncDomState();
    }
    if(tucked){
      if(!down&&!seq&&!quiet&&!tucked.on&&now>tucked.rotateAt){
        tucked.previous=tucked.v;
        tucked.v=nextChoice('peek');
        tucked.rotateAt=now+4900;
        tucked.sincePose=now;
      }
      const want=seq?.kind==='hide'?0:tucked.on?(now-tucked.on>400?1:.27):(tucked.leave&&now-tucked.leave<3000?tucked.reveal:near?.21:0);
      tucked.reveal+=quiet?want-tucked.reveal:(want-tucked.reveal)*.22;
      if(tucked.reveal<.001)tucked.reveal=0;
    }else if(state.autoHide&&state.mode==='buddy'&&isInteractive()&&!down&&!seq&&!near&&atEdge()&&!isSharedEdge()&&now-lastInput>=3000){
      startSeq('hide',0,{silent:true,auto:true});
    }
  }

  function computeFramePose(now){
    if(isStopped()){
      return {...neutral(),rest:true};
    }
    if(seq&&(seq.kind==='typing'||seq.kind==='greet'||seq.kind==='celebrating')){
      const f=neutral();
      const u=clamp((now-seq.start)/Math.max(1,seq.length));
      if(quiet){
        f.smile=seq.kind==='greet'||seq.kind==='celebrating';
        f.wink=seq.kind==='typing'||over;
        return f;
      }
      idle(f,now);
      if(seq.kind==='typing'){
        const hit=sin(4*pi*u)**2;
        f.beat=hit;f.typing=u;f.drop=hit*4;f.thump=hit*.58;f.swing=sin(4*pi*u)*3;f.lookY=1.3;
        return f;
      }
      if(seq.kind==='greet'){
        if(CORE.has(id)){
          perform(id,f,u);
          f.y=-(f.hop||0)/103;
          f.hop=0;
        }else{
          direct(f,'trick',0,u);
        }
        return f;
      }
      if(seq.kind==='celebrating'){
        const a=pulse(u);
        f.party=u;
        f.y=-.24*abs(sin(u*pi*3))*(1-u*.68);
        f.beat=a;
        f.smile=u<.72;
        f.swing=6*a*sin(u*4*pi);
        f.u=u;
        f.amount=a;
        f.bursts.push('confetti');
        return f;
      }
    }
    const f=pose(now);
    if(resting&&!quiet){
      f.nap=.001+((now/1000)%2.3)/2.3;
    }
    return f;
  }

  function currentClipBounds(depth){
    if(!depth||depth<=0)return null;
    return {
      l:placement.left?placement.x:0,
      t:placement.top?placement.y:0,
      r:placement.right?placement.x+geo.w:W,
      b:placement.bottom?placement.y+geo.h:H
    };
  }

  function draw(now){
    if(destroyed)return;
    const left=placement.x;
    const top=placement.y;
    const sx=left+(geo.w-geo.sw)/2;
    const sy=top+geo.h-geo.sh;

    if(state.mode!=='buddy'){
      statsEl.style.transform='translate('+Math.round(sx)+'px,'+Math.round(sy)+'px)';
    }

    if(effectDirty){
      if(rear)rear.clearRect(0,0,W,H);
      if(front)front.clearRect(0,0,W,H);
      effectDirty=false;
    }

    jewel.hidden=true;

    if(state.mode==='counts'){
      heroEl.style.clipPath='none';
      frame={sx,sy,l:0,t:0,w:0,h:0,clip:null};
      dirty=false;
      return;
    }

    if(!state.gear){
      heroEl.style.clipPath='none';
      const fl=left+(geo.w-geo.bw)/2;
      const ft=top;
      if(state.png){
        fallbackImg.style.width=Math.round(geo.bw)+'px';
        fallbackImg.style.height=Math.round(geo.bh)+'px';
        fallbackImg.style.transform='translate('+Math.round(fl)+'px,'+Math.round(ft)+'px)';
        const shW=geo.bw*.85;
        const shH=Math.max(10,geo.bh*.125);
        shadeEl.style.width=shW+'px';
        shadeEl.style.height=shH+'px';
        shadeEl.style.opacity='.78';
        shadeEl.style.transform='translate('+(left+geo.w/2-shW/2)+'px,'+(top+geo.bh-geo.bh*.07)+'px)';
      }
      frame={sx,sy,l:fl,t:ft,w:geo.bw,h:geo.bh,fallback:Boolean(state.png),clip:null};
      dirty=false;
      return;
    }

    ensureBaseBounds();
    const f=computeFramePose(now);
    if(f.pearl>.001)f.part='shell';

    const ink=boundsOf(f);
    if(lastPetDim!==dim||f.action||f.party||!CORE.has(id)||['Space','Comma','Period','Enter'].includes(id)){
      paintBuddy(pet,state.gear,f);
    }else if(ctx){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,dim,dim);
      ctx.drawImage(mask,0,0);
    }

    const c=abs(cos(f.rot*pi/180));
    const s=abs(sin(f.rot*pi/180));
    const {ex,ey}=axes();
    const exact=Boolean(f.grip||f.press>0);
    const limit=state.mode==='both'?Math.max(1,sy-1):H;
    const iw=(exact?geo.bw:ink.w*buddyScale)*f.sx;
    const ih=(exact?geo.bh:ink.h*buddyScale)*f.sy;
    const fit=Math.min(1,W/Math.max(1,c*iw+s*ih),limit/Math.max(1,s*iw+c*ih));
    const w=(c*iw+s*ih)*fit;
    const h=(s*iw+c*ih)*fit;
    const cx=left+geo.w/2;
    const floor=top+geo.bh;

    let l=cx-w/2;
    let t=floor-h;
    if(ex){
      const combined=state.mode==='both'?Math.max(geo.sw,w):w;
      l=ex<0?left+(combined-w)/2:(left+geo.w)-(w+combined)/2;
    }
    if(ey===-1&&!exact)t=top;
    if(ey===1&&state.mode==='buddy')t=floor-h;

    const dist=geo.bh*f.arc;
    const flip=state.mode==='buddy'&&(ey===-1||(top<H-floor&&top<geo.bh));
    const along=ex&&ey?.53:ex?.31:0;
    if(f.arc>0){
      const dy=dist*Math.sqrt(1-along*along);
      t=flip?top+dy:floor-h-dy;
      l-=ex*dist*along;
    }
    l+=f.x*geo.bw;
    t+=f.y*geo.bh*(ey===-1&&state.mode==='buddy'?-1:1);
    l=clamp(l,0,Math.max(0,W-w));
    t=clamp(t,0,Math.max(0,limit-h));

    if(f.depth){
      const cut=(f.cut??[.57,.65,.47,.68][f.peek??0])*f.depth;
      const depth=ex&&ey?cut*.70:cut;
      l+=ex*depth*w;
      t+=ey*depth*h;
    }

    const clip=currentClipBounds(f.depth);
    if(clip){
      const insT=Math.max(0,clip.t);
      const insR=Math.max(0,W-clip.r);
      const insB=Math.max(0,H-clip.b);
      const insL=Math.max(0,clip.l);
      heroEl.style.clipPath=`inset(${insT}px ${insR}px ${insB}px ${insL}px)`;
    }else{
      heroEl.style.clipPath='none';
    }

    const o=transform(pet,ink,l+w/2,t+h/2,iw*fit/Math.max(1,ink.w),ih*fit/Math.max(1,ink.h),f.rot);
    pet.style.opacity=String(1-(f.fold||0)*.86);
    frame={...o,l,t,w,h,sx,sy,clip};

    if(f.part==='shell'){
      const pearlfx={...f,part:'pearl',swing:0,reach:0,thump:0,shut:0,beat:0};
      const pearl=boundsOf(pearlfx);
      if(jctx){
        jctx.setTransform(1,0,0,1,0,0);
        jctx.clearRect(0,0,jewel.width,jewel.height);
      }
      paintBuddy(jewel,state.gear,pearlfx);
      jewel.hidden=false;
      const r=pearl.h*buddyScale/2;
      const rw=pearl.w*buddyScale/2;
      const gx=cx+(pearl.l+pearl.w/2-base.l-base.w/2)*buddyScale-ex*geo.bh*f.pearl*along;
      const gy=top+(pearl.t+pearl.h/2-base.t)*buddyScale+(flip?1:-1)*geo.bh*f.pearl;
      frame.gem=transform(jewel,pearl,clamp(gx,rw,Math.max(rw,W-rw)),clamp(gy,r,Math.max(r,limit-r)),buddyScale,buddyScale,0);
    }

    const shadow=geo.bw*(.93-Math.min(.5,.25*f.arc))*(1+.28*(f.press||0));
    const shadowH=Math.max(10,geo.bh*.125);
    shadeEl.style.width=shadow+'px';
    shadeEl.style.height=shadowH+'px';
    shadeEl.style.opacity=String(f.depth?Math.max(0,1-f.depth):Math.max(.18,1-f.arc*.27));
    shadeEl.style.transform='translate('+(cx-shadow/2)+'px,'+(floor-geo.bh*.07)+'px)';

    if(!speechEl.hidden)bubbleAt();
    if(!quiet&&rear&&front&&(f.water||f.grip||f.bursts.length)){
      paintEffects(f,cx,floor);
      effectDirty=true;
    }
    dirty=false;
  }

  function hitTest(q){
    if(!frame||!q)return '';
    if(state.mode!=='buddy'&&geo.sw>0&&geo.sh>0){
      const {sx,sy}=frame;
      if(q.x>=sx&&q.x<sx+geo.sw&&q.y>=sy&&q.y<sy+geo.sh){
        const rr=Math.min(14*state.scale,geo.sh/2);
        const dx=Math.max(0,abs(q.x-sx-geo.sw/2)-(geo.sw/2-rr));
        const dy=Math.max(0,abs(q.y-sy-geo.sh/2)-(geo.sh/2-rr));
        if(Math.hypot(dx,dy)<=rr)return 'stats';
      }
    }
    if(state.mode==='counts')return '';
    if(frame.clip){
      const c=frame.clip;
      if(q.x<c.l||q.x>c.r||q.y<c.t||q.y>c.b)return '';
    }
    if(frame.fallback){
      if(q.x>=frame.l&&q.x<=frame.l+frame.w&&q.y>=frame.t&&q.y<=frame.t+frame.h){
        return (q.y-frame.t)/Math.max(1,frame.h)<.42?'pat':'trick';
      }
      return '';
    }
    if(!state.gear)return '';
    const value=inShape(q,frame.gem)??inShape(q,frame);
    return value===null?'':value<.42?'pat':'trick';
  }

  function handleLeave(){
    const changed=over||near||Boolean(zone)||Boolean(tucked&&tucked.on);
    over=false;
    near=false;
    zone='';
    aim={x:0,y:0};
    lastInput=nowMs();
    if(tucked&&tucked.on){
      tucked.on=0;
      tucked.leave=lastInput;
    }
    if(changed){
      syncDomState();
      if(!state.hidden)requestDraw();
    }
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

  function scheduleNext(now){
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    if(!visibleBuddy()){
      if(typingUntil>now&&!isStopped()){
        const rem=Math.max(16,Math.ceil(typingUntil-now));
        timerId=win.setTimeout(()=>{
          timerId=0;
          if(destroyed||state.hidden||doc.hidden===true)return;
          const tNow=nowMs();
          stateTick(tNow);
          scheduleNext(tNow);
        },rem);
      }
      return;
    }
    if(!state.gear||isStopped()){
      return;
    }
    if(state.reduced){
      let nextWake=Infinity;
      if(seq)nextWake=Math.min(nextWake,seq.start+seq.length-now);
      if(typingUntil>now)nextWake=Math.min(nextWake,typingUntil-now);
      if(!tucked&&state.autoHide&&state.mode==='buddy'&&!down&&!seq&&!near&&atEdge()&&!isSharedEdge()){
        nextWake=Math.min(nextWake,3000-(now-lastInput));
      }
      if(Number.isFinite(nextWake)){
        timerId=win.setTimeout(()=>{
          timerId=0;
          if(destroyed||state.hidden||doc.hidden===true)return;
          const tNow=nowMs();
          stateTick(tNow);
          if(hasVectorBuddy())draw(tNow);
          scheduleNext(tNow);
        },Math.max(16,Math.ceil(nextWake)));
      }
      return;
    }
    const tuckAnimating=Boolean(tucked&&((tucked.on&&tucked.reveal<.99)||(!tucked.on&&tucked.reveal>0)));
    if(down||seq||tuckAnimating){
      scheduleFrame();
      return;
    }
    const delay=resting?100:(near||tucked?32:48);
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
    stateTick(now);
    if(hasVectorBuddy()){
      const staticPose=state.reduced||isStopped();
      if(dirty||!staticPose){
        draw(now);
      }
    }else if(dirty){
      draw(now);
    }
    scheduleNext(now);
  }

  function requestDraw(){
    dirty=true;
    if(destroyed||state.hidden||doc.hidden===true){
      cancelLoop();
      return;
    }
    const now=nowMs();
    if(!hasVectorBuddy()){
      cancelLoop();
      draw(now);
      scheduleNext(now);
      return;
    }
    if(isStopped()||state.reduced){
      cancelLoop();
      draw(now);
      scheduleNext(now);
      return;
    }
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
      down=null;
      vel=0;
      if(seq&&seq.kind!=='hide')seq=null;
      hideTalk();
    }else if(!state.hidden){
      lastInput=nowMs();
      requestDraw();
    }
  }

  function onResizeOrDpr(){
    if(destroyed)return;
    syncCanvasesAndLayout();
    if(!state.hidden)requestDraw();
  }

  function onReducedMotionChange(e){
    systemReduced=Boolean(e&&e.matches);
    if(explicitReduced===null){
      state.reduced=systemReduced;
      quiet=state.reduced;
      syncDomState();
      if(!state.hidden)requestDraw();
    }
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

  if(typeof win.ResizeObserver==='function'){
    resizeObserver=new win.ResizeObserver(onResizeOrDpr);
    resizeObserver.observe(host);
  }
  if(typeof doc.addEventListener==='function')doc.addEventListener('visibilitychange',onVisibilityChange);
  if(typeof win.addEventListener==='function')win.addEventListener('resize',onResizeOrDpr);
  if(reducedMedia){
    if(typeof reducedMedia.addEventListener==='function')reducedMedia.addEventListener('change',onReducedMotionChange);
    else if(typeof reducedMedia.addListener==='function')reducedMedia.addListener(onReducedMotionChange);
  }
  watchDpr();

  // ---- Public Bridge API ----

  function update(data){
    if(destroyed)return;
    if(!data||typeof data!=='object'||Array.isArray(data)){
      cancelLoop();
      down=null;
      vel=0;
      seq=null;
      hideTalk();
      syncDomState();
      return;
    }

    const now=nowMs();
    const prevId=state.gear?state.gear.id:'';
    const prevGearKey=gearSignatureKey(state.gear);
    const prevMode=state.mode;
    const prevScale=state.scale;
    const prevHidden=state.hidden;
    const prevStopped=isStopped();
    const prevHasTotals=state.hasTotals;
    const prevPresses=state.presses;
    const prevMeters=state.meters;

    if('gear' in data){
      state.gear=validateGear(data.gear);
      id=state.gear?state.gear.id:'C';
    }
    if('png' in data){
      state.png=typeof data.png==='string'&&PNG_RE.test(data.png)?data.png:'';
    }
    if('mode' in data&&typeof data.mode==='string'&&VALID_MODES.has(data.mode)){
      state.mode=data.mode;
    }
    if('scale' in data&&typeof data.scale==='number'&&Number.isFinite(data.scale)&&data.scale>0){
      state.scale=clamp(data.scale,.5,2.5);
    }
    if('talk' in data&&typeof data.talk==='string'&&VALID_TALK.has(data.talk)){
      state.talk=data.talk;
      if(state.talk==='off')hideTalk();
    }
    if('autoHide' in data&&typeof data.autoHide==='boolean'){
      state.autoHide=data.autoHide;
    }
    if('en' in data&&typeof data.en==='boolean')state.en=data.en;
    if('dark' in data&&typeof data.dark==='boolean')state.dark=data.dark;
    if('active' in data&&typeof data.active==='boolean')state.active=data.active;
    if('rest' in data&&typeof data.rest==='boolean')state.rest=data.rest;
    if('status' in data&&typeof data.status==='string')state.status=data.status.trim();
    if('reduced' in data&&typeof data.reduced==='boolean'){
      explicitReduced=data.reduced;
      state.reduced=data.reduced;
    }
    quiet=state.reduced;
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
    const nextGearKey=gearSignatureKey(state.gear);

    if(state.mode!=='buddy'&&tucked){
      tucked=null;
      lastTucked=null;
    }

    if(state.hidden||nowStopped||!state.gear){
      cancelLoop();
      down=null;
      vel=0;
      resting=false;
      seq=null;
      hideTalk();
    }else if(!visibleBuddy()){
      cancelLoop();
      down=null;
      vel=0;
      resting=false;
      seq=null;
      hideTalk();
    }else{
      if(prevId!==nextId){
        seq=null;
        hideTalk();
      }
      if(prevHidden&&!state.hidden){
        lastInput=now;
      }
    }

    // Active typing feedback from real total deltas (never interrupts user actions)
    const dp=validPresses?state.presses-prevPresses:0;
    const dm=validMeters?state.meters-prevMeters:0;
    if(prevHasTotals&&(dp>0||dm>0)&&!prevHidden&&!state.hidden&&!prevStopped&&!nowStopped&&!down){
      lastInput=now;
      resting=false;
      typingUntil=now+1470;
      if(hasVectorBuddy()&&!tucked&&(!seq||seq.kind==='typing'||seq.passive)){
        seq={kind:'typing',v:0,start:now,length:quiet?420:1470,delay:0,ms:0,passive:true,silent:true};
      }
    }

    syncStatsDom();
    syncMediaVisibility();
    const layoutChanged=prevGearKey!==nextGearKey||prevMode!==state.mode||prevScale!==state.scale||!frame;
    if(layoutChanged){
      syncCanvasesAndLayout();
    }
    syncDomState();

    if(state.hidden){
      cancelLoop();
      return;
    }
    if(layoutChanged||prevHidden!==state.hidden||prevStopped!==nowStopped||(dp>0||dm>0)||dirty){
      requestDraw();
    }
  }

  function measure(){
    if(destroyed)return {w:1,h:1};
    syncStatsDom();
    const g=computeGeo();
    return {w:g.w,h:g.h};
  }

  function place(rect){
    if(destroyed||!rect||typeof rect!=='object')return;
    const x=typeof rect.x==='number'&&Number.isFinite(rect.x)?rect.x:placement.x;
    const y=typeof rect.y==='number'&&Number.isFinite(rect.y)?rect.y:placement.y;
    const left=Boolean(rect.left);
    const right=Boolean(rect.right);
    const top=Boolean(rect.top);
    const bottom=Boolean(rect.bottom);
    const shared=typeof rect.shared==='boolean'||(rect.shared&&typeof rect.shared==='object')?rect.shared:false;
    placement={x,y,left,right,top,bottom,shared};
    hasExplicitPlace=true;
    updatePosFromPlacement();
    if(tucked&&!atEdge()){
      tucked=null;
      lastTucked=null;
    }
    if(!state.hidden){
      draw(nowMs());
    }else{
      dirty=true;
    }
  }

  function probe(x,y){
    if(destroyed||state.hidden)return '';
    if(typeof x!=='number'||typeof y!=='number'||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>W||y>H){
      if(!down)handleLeave();
      return '';
    }
    const now=nowMs();
    if(!frame){
      syncCanvasesAndLayout();
      draw(now);
    }
    const z=hitTest({x,y});
    if(!down){
      const prevOver=over;
      const prevNear=near;
      const prevAx=aim.x;
      const prevAy=aim.y;
      zone=z;
      over=Boolean(z&&z!=='stats');
      if(over&&!prevOver)entered=now;
      if(state.mode!=='counts'&&frame&&frame.w>0&&frame.h>0){
        const ax=(x-frame.l-frame.w/2)/(frame.w*.5);
        const ay=(y-frame.t-frame.h/2)/(frame.h*.5);
        near=over||Math.hypot(ax,ay)<1.85;
        aim={x:clamp(ax,-1,1),y:clamp(ay,-1,1)};
        if(near||prevNear){
          lastInput=now;
          resting=false;
        }
        if(tucked){
          if(over&&!tucked.on){tucked.on=now;tucked.leave=0}
          if(!over&&tucked.on){tucked.on=0;tucked.leave=now}
        }else if(isInteractive()&&(!seq||seq.passive)&&now>lastHover){
          if(over&&!prevOver){
            lastHover=now+560;
            startSeq('hover',undefined,{passive:true,silent:true});
          }else if(near&&!prevNear){
            startSeq('near',undefined,{passive:true,silent:true});
          }
        }
        const aimChanged=near&&(abs(aim.x-prevAx)>.04||abs(aim.y-prevAy)>.04);
        if(over!==prevOver||near!==prevNear||aimChanged){
          syncDomState();
          requestDraw();
        }
      }
    }
    return z;
  }

  function signal(name,value=0){
    if(destroyed||typeof name!=='string')return;
    const now=nowMs();

    if(name==='leave'){
      handleLeave();
      return;
    }

    if(name==='cancel'){
      if(down&&down.tucked&&!tucked&&lastTucked&&atEdge()&&state.mode==='buddy'){
        tucked=lastTucked;
        lastTucked=null;
      }
      down=null;
      vel=0;
      syncDomState();
      if(!state.hidden)requestDraw();
      return;
    }

    if(name==='reset'){
      tucked=null;
      lastTucked=null;
      down=null;
      seq=null;
      vel=0;
      over=false;
      near=false;
      zone='';
      resting=false;
      lastInput=now;
      hideTalk();
      syncDomState();
      if(!state.hidden)requestDraw();
      return;
    }

    if(state.hidden)return;

    if(name==='press'){
      if(!isInteractive())return;
      seq=null;
      hideTalk();
      lastInput=now;
      resting=false;
      vel=0;
      down={start:now,drag:false,v:0,changed:now,tucked:Boolean(tucked),push:0,zone:'buddy'};
      syncDomState();
      requestDraw();
      return;
    }

    if(name==='drag'){
      const vx=typeof value==='number'&&Number.isFinite(value)?value:0;
      if(!down||!down.drag){
        seq=null;
        hideTalk();
        lastInput=now;
        resting=false;
        const wasTucked=down?down.tucked:Boolean(tucked);
        if(tucked){
          lastTucked=tucked;
          tucked=null;
        }
        down={start:down?down.start:now,drag:true,v:nextChoice('drag'),changed:now,tucked:wasTucked,push:0,zone:'buddy'};
        syncDomState();
      }
      vel=isInteractive()&&!state.reduced?clamp(vx,-14,14):0;
      down.changed=now;
      lastInput=now;
      requestDraw();
      return;
    }

    if(name==='push'){
      const ratio=clamp(typeof value==='number'&&Number.isFinite(value)?value:0,0,1);
      if(state.mode!=='buddy'||isSharedEdge()){
        if(down)down.push=0;
        return;
      }
      if(!down&&ratio>0){
        down={start:now,drag:true,v:nextChoice('drag'),changed:now,tucked:false,push:ratio,zone:'buddy'};
        syncDomState();
      }else if(down&&!down.tucked){
        down.push=ratio;
      }
      lastInput=now;
      requestDraw();
      return;
    }

    if(name==='hide'){
      const pushFrom=down&&down.push?down.push*.68:(typeof value==='number'&&Number.isFinite(value)&&value>0?clamp(value,0,1)*.68:0);
      const tilt=vel;
      down=null;
      vel=0;
      if(!isInteractive()||state.mode!=='buddy'||!atEdge()||isSharedEdge()){
        if(isInteractive()&&state.mode!=='counts')startSeq('land',undefined,{tilt});
        else{syncDomState();requestDraw();}
        return;
      }
      startSeq('hide',undefined,{from:pushFrom});
      return;
    }

    if(name==='land'){
      const tilt=vel;
      down=null;
      vel=0;
      lastInput=now;
      if(!isInteractive()||state.mode==='counts'){
        syncDomState();
        requestDraw();
        return;
      }
      startSeq('land',undefined,{tilt});
      return;
    }

    if(name==='reunion'){
      const fromDrag=Boolean(down&&down.drag);
      down=null;
      vel=0;
      if(!isInteractive()){
        tucked=null;
        lastTucked=null;
        syncDomState();
        requestDraw();
        return;
      }
      const opts={fromDrag};
      if(typeof value==='number'&&Number.isFinite(value)&&value>0){
        opts.waited=value;
      }
      startSeq('reunion',undefined,opts);
      return;
    }

    if(name==='pat'||name==='trick'||name==='combo'){
      down=null;
      vel=0;
      if(!isInteractive())return;
      startSeq(name);
      return;
    }

    if(name==='jump'){
      down=null;
      vel=0;
      if(!isInteractive())return;
      const ms=clamp(typeof value==='number'&&Number.isFinite(value)?value:450,450,1600);
      startSeq('jump',undefined,{ms});
      return;
    }

    if(name==='wear'){
      down=null;
      vel=0;
      if(!isInteractive())return;
      startSeq('wear');
      return;
    }

    if(name==='greet'){
      if(!isInteractive()||down)return;
      const b=buddy(state.gear.id);
      if(!b)return;
      const msg=state.en?(b.hello?.[1]||''):(b.hello?.[0]||'');
      startSeq('greet',0,{message:msg});
      return;
    }

    if(name==='celebrate'){
      if(!isInteractive()||down)return;
      const msg=state.en?'New milestone!':'解锁新成就！';
      startSeq('celebrating',0,{message:msg});
      return;
    }

    if(name==='hover'){
      const p=typeof value==='number'&&Number.isFinite(value)?clamp(value,-1,1):0;
      if(!over){
        over=true;
        entered=now;
      }
      near=true;
      aim={x:p,y:0};
      lastInput=now;
      resting=false;
      syncDomState();
      requestDraw();
    }
  }

  function isTucked(){
    return Boolean(tucked);
  }

  function destroy(){
    if(destroyed)return;
    destroyed=true;
    cancelLoop();
    hideTalk();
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
    if(reducedMedia){
      if(typeof reducedMedia.removeEventListener==='function')reducedMedia.removeEventListener('change',onReducedMotionChange);
      else if(typeof reducedMedia.removeListener==='function')reducedMedia.removeListener(onReducedMotionChange);
      reducedMedia=null;
    }
    for(const c of [pet,jewel,mask,rearCanvas,frontCanvas]){
      clearCanvasEl(c);
      c.width=0;
      c.height=0;
    }
    if(rootEl.parentNode)rootEl.parentNode.removeChild(rootEl);
  }

  syncStatsDom();
  syncMediaVisibility();
  syncCanvasesAndLayout();
  syncDomState();

  return {update,measure,place,probe,signal,tucked:isTucked,destroy};
}

const api=Object.freeze({mount});
if(typeof globalThis!=='undefined')globalThis.KMRMotion=api;
if(typeof window!=='undefined')window.KMRMotion=api;
})();
