import type { DailyActivity } from "../types";

export const XP_PER_DAY = 10;
export const MAX_PINS = 3;
export const JOURNEY_PREFS_VERSION = 1;

const PREFS_STORAGE_KEY = "kmt.journey.prefs";

const LEVEL_THRESHOLDS: readonly number[] = [
  0, 1, 3, 7, 14, 30, 60, 100, 180, 270, 365,
];

const LEVEL_TITLES: readonly { readonly zh: string; readonly en: string }[] = [
  { zh: "准备出发", en: "Ready to start" },
  { zh: "初次启程", en: "First steps" },
  { zh: "键鼠探索者", en: "Key explorer" },
  { zh: "一周收藏家", en: "Week collector" },
  { zh: "两周探索者", en: "Fortnight explorer" },
  { zh: "月历收藏家", en: "Calendar collector" },
  { zh: "节律漫游者", en: "Rhythm rover" },
  { zh: "百日相伴", en: "100-day companion" },
  { zh: "半年收藏家", en: "Half-year collector" },
  { zh: "四季漫游者", en: "Season explorer" },
  { zh: "年度收藏家", en: "Year collector" },
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const ARROW_SLOTS = ["←", "→", "↑", "↓"] as const;
const EDIT_KEYS = ["空格", "回车", "退格", "Esc", "Tab"] as const;
const PAIR_KEYS = ["[", "]", "/", "\\"] as const;
const CLICK_BUTTONS = ["left", "right"] as const;
const SEASONS = ["spring", "summer", "autumn", "winter"] as const;

const BRONZE_KEYCAP_THRESHOLD = 1000;
const EXCLUDED_KEYCAP_NAME = "其他键";

export type MedalSeries =
  | "growth"
  | "keyboard"
  | "mouse"
  | "habits"
  | "friends"
  | "companions"
  | "hidden";

export interface MedalSeriesInfo {
  readonly id: MedalSeries;
  readonly labelZh: string;
  readonly labelEn: string;
}

export const MEDAL_SERIES: readonly MedalSeriesInfo[] = [
  { id: "growth", labelZh: "成长", labelEn: "Growth" },
  { id: "keyboard", labelZh: "键盘", labelEn: "Keyboard" },
  { id: "mouse", labelZh: "鼠标", labelEn: "Mouse" },
  { id: "habits", labelZh: "使用习惯", labelEn: "Habits" },
  { id: "friends", labelZh: "好友互动", labelEn: "Friends" },
  { id: "companions", labelZh: "伙伴收藏", labelEn: "Companions" },
  { id: "hidden", labelZh: "隐藏彩蛋", labelEn: "Hidden" },
];

export type MedalId =
  | "days.1"
  | "days.7"
  | "collection.03"
  | "days.30"
  | "days.100"
  | "collection.06"
  | "collection.07"
  | "collection.08"
  | "letters.26"
  | "collection.10"
  | "collection.11"
  | "collection.12"
  | "collection.13"
  | "collection.14"
  | "collection.15"
  | "collection.16"
  | "scroll.5"
  | "collection.18"
  | "collection.19"
  | "collection.20"
  | "collection.21"
  | "collection.22"
  | "collection.23"
  | "collection.24"
  | "both.3"
  | "collection.26"
  | "collection.27"
  | "collection.28"
  | "collection.29"
  | "collection.30"
  | "collection.31"
  | "collection.32"
  | "collection.33"
  | "collection.34"
  | "collection.35"
  | "collection.36"
  | "collection.37"
  | "collection.38"
  | "collection.39"
  | "collection.40"
  | "collection.41"
  | "collection.42"
  | "months.3"
  | "collection.44"
  | "collection.45"
  | "collection.46"
  | "collection.47"
  | "collection.48";

export interface MedalRule {
  readonly id: MedalId;
  readonly no: number;
  readonly index: number;
  readonly artIndex: number;
  readonly series: MedalSeries;
  readonly img: string;
  readonly target: number;
  readonly hidden: boolean;
  readonly external: boolean;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly motifZh: string;
  readonly motifEn: string;
  readonly conditionZh: string;
  readonly conditionEn: string;
  readonly hintZh?: string;
  readonly hintEn?: string;
  readonly evidenceLabelZh: string;
  readonly evidenceLabelEn: string;
}

export const MEDAL_RULES: readonly MedalRule[] = [
  {
    id: "days.1",
    no: 1,
    index: 0,
    artIndex: 0,
    series: "growth",
    img: "/medals/Medal0.png",
    target: 1,
    hidden: false,
    external: false,
    nameZh: "初次见面",
    nameEn: "First Hello",
    motifZh: "长出嫩芽、挥手的键帽伙伴",
    motifEn: "Sprouting keycap buddy waving hello",
    conditionZh: "首个记录日",
    conditionEn: "Complete your first recorded day",
    evidenceLabelZh: "首个记录日详情",
    evidenceLabelEn: "First recorded day",
  },
  {
    id: "days.7",
    no: 2,
    index: 1,
    artIndex: 1,
    series: "growth",
    img: "/medals/Medal1.png",
    target: 7,
    hidden: false,
    external: false,
    nameZh: "一周留影",
    nameEn: "Week Snapshot",
    motifZh: "带数字 7 和风景照片的相机",
    motifEn: "Camera with a 7 mark and scenic snapshot",
    conditionZh: "累计 7 个记录日",
    conditionEn: "Reach 7 recorded days",
    evidenceLabelZh: "达标记录日",
    evidenceLabelEn: "Qualifying days",
  },
  {
    id: "collection.03",
    no: 3,
    index: 8,
    artIndex: 8,
    series: "growth",
    img: "/medals/Medal8.png",
    target: 14,
    hidden: false,
    external: false,
    nameZh: "双周足迹",
    nameEn: "Two Weeks",
    motifZh: "沿着双周路径延伸的小脚印纪念章",
    motifEn: "Trail badge marking a two-week milestone",
    conditionZh: "累计 14 个记录日",
    conditionEn: "Reach 14 recorded days",
    evidenceLabelZh: "达标记录日",
    evidenceLabelEn: "Qualifying days",
  },
  {
    id: "days.30",
    no: 4,
    index: 2,
    artIndex: 2,
    series: "growth",
    img: "/medals/Medal2.png",
    target: 30,
    hidden: false,
    external: false,
    nameZh: "月历收藏家",
    nameEn: "Calendar Collector",
    motifZh: "翻起一角的 30 日台历",
    motifEn: "30-day desk calendar with a curled corner",
    conditionZh: "累计 30 个记录日",
    conditionEn: "Reach 30 recorded days",
    evidenceLabelZh: "使用纪念",
    evidenceLabelEn: "Milestone record",
  },
  {
    id: "days.100",
    no: 5,
    index: 3,
    artIndex: 3,
    series: "growth",
    img: "/medals/Medal3.png",
    target: 100,
    hidden: false,
    external: false,
    nameZh: "百日相伴",
    nameEn: "100-Day Companion",
    motifZh: "系着 100 字样绶带的金杯",
    motifEn: "Golden cup wrapped in a 100 ribbon",
    conditionZh: "累计 100 个记录日",
    conditionEn: "Reach 100 recorded days",
    evidenceLabelZh: "使用纪念",
    evidenceLabelEn: "Milestone record",
  },
  {
    id: "collection.06",
    no: 6,
    index: 9,
    artIndex: 9,
    series: "growth",
    img: "/medals/Medal9.png",
    target: 180,
    hidden: false,
    external: false,
    nameZh: "半年足迹",
    nameEn: "Half-Year Trail",
    motifZh: "记录 180 个足迹节点的手账印章",
    motifEn: "Travel journal stamp for 180 recorded days",
    conditionZh: "累计 180 个记录日",
    conditionEn: "Reach 180 recorded days",
    evidenceLabelZh: "使用纪念",
    evidenceLabelEn: "Milestone record",
  },
  {
    id: "collection.07",
    no: 7,
    index: 10,
    artIndex: 10,
    series: "growth",
    img: "/medals/Medal10.png",
    target: 365,
    hidden: false,
    external: false,
    nameZh: "年度印记",
    nameEn: "Year Stamp",
    motifZh: "镌刻 365 刻度环的年度邮戳",
    motifEn: "Annual postmark ring engraved with 365 ticks",
    conditionZh: "累计 365 个记录日",
    conditionEn: "Reach 365 recorded days",
    evidenceLabelZh: "使用纪念",
    evidenceLabelEn: "Milestone record",
  },
  {
    id: "collection.08",
    no: 8,
    index: 11,
    artIndex: 11,
    series: "growth",
    img: "/medals/Medal11.png",
    target: 2,
    hidden: false,
    external: false,
    nameZh: "跨年相伴",
    nameEn: "Across Years",
    motifZh: "跨过岁末烟花与新年日历的纪念章",
    motifEn: "Keepsake bridge linking two calendar years",
    conditionZh: "在两个不同自然年留下记录",
    conditionEn: "Record activity in two different calendar years",
    evidenceLabelZh: "自然年记录",
    evidenceLabelEn: "Recorded calendar years",
  },
  {
    id: "letters.26",
    no: 9,
    index: 4,
    artIndex: 4,
    series: "keyboard",
    img: "/medals/Medal4.png",
    target: 26,
    hidden: false,
    external: false,
    nameZh: "字母全家福",
    nameEn: "Alphabet Family",
    motifZh: "拼在一起的 A、B、C 键帽",
    motifEn: "Interlocking A, B, and C keycaps",
    conditionZh: "A 至 Z 全部出现过",
    conditionEn: "Press every English letter from A through Z",
    evidenceLabelZh: "已有字母纪念",
    evidenceLabelEn: "Collected letters",
  },
  {
    id: "collection.10",
    no: 10,
    index: 12,
    artIndex: 12,
    series: "keyboard",
    img: "/medals/Medal12.png",
    target: 10,
    hidden: false,
    external: false,
    nameZh: "数字排排坐",
    nameEn: "Number Line",
    motifZh: "整齐排成一列的主键盘数字键帽",
    motifEn: "Top-row number keycaps lined up from 0 to 9",
    conditionZh: "主键盘 0 至 9 全部出现过",
    conditionEn: "Press all main-keyboard digits 0 through 9 (excluding numpad)",
    evidenceLabelZh: "主键盘数字键",
    evidenceLabelEn: "Main-keyboard digits",
  },
  {
    id: "collection.11",
    no: 11,
    index: 13,
    artIndex: 13,
    series: "keyboard",
    img: "/medals/Medal13.png",
    target: 4,
    hidden: false,
    external: false,
    nameZh: "方向领航员",
    nameEn: "Navigator",
    motifZh: "四向罗盘造型的方向键组合",
    motifEn: "Compass rose formed by the four arrow keys",
    conditionZh: "四个方向键都出现过",
    conditionEn: "Use all four arrow keys",
    evidenceLabelZh: "方向键记录",
    evidenceLabelEn: "Arrow keys collected",
  },
  {
    id: "collection.12",
    no: 12,
    index: 14,
    artIndex: 14,
    series: "keyboard",
    img: "/medals/Medal14.png",
    target: 5,
    hidden: false,
    external: false,
    nameZh: "编辑小队",
    nameEn: "Edit Crew",
    motifZh: "常驻编辑区的五枚功能键帽",
    motifEn: "Five everyday editing keys working as a crew",
    conditionZh: "用过空格、回车、退格、Esc 和 Tab",
    conditionEn: "Use Space, Enter, Backspace, Esc, and Tab",
    evidenceLabelZh: "编辑键记录",
    evidenceLabelEn: "Editing keys collected",
  },
  {
    id: "collection.13",
    no: 13,
    index: 15,
    artIndex: 15,
    series: "keyboard",
    img: "/medals/Medal15.png",
    target: 4,
    hidden: false,
    external: false,
    nameZh: "成双成对",
    nameEn: "Perfect Pairs",
    motifZh: "对称呼应的方括号与斜杠键帽",
    motifEn: "Paired brackets and slashes in balanced symmetry",
    conditionZh: "用过左右方括号和正反斜杠",
    conditionEn: "Use [, ], /, and backslash",
    evidenceLabelZh: "符号键记录",
    evidenceLabelEn: "Symbol keys collected",
  },
  {
    id: "collection.14",
    no: 14,
    index: 16,
    artIndex: 16,
    series: "keyboard",
    img: "/medals/Medal16.png",
    target: 3,
    hidden: false,
    external: false,
    nameZh: "快捷起步",
    nameEn: "Shortcut Starter",
    motifZh: "闪着电光连线的组合键徽章",
    motifEn: "Sparking key combo badge for shortcut starters",
    conditionZh: "有 3 个记录日出现已识别快捷键",
    conditionEn: "Record recognized shortcuts on 3 distinct days",
    evidenceLabelZh: "快捷键记录日",
    evidenceLabelEn: "Shortcut days",
  },
  {
    id: "collection.15",
    no: 15,
    index: 17,
    artIndex: 17,
    series: "keyboard",
    img: "/medals/Medal17.png",
    target: 5,
    hidden: false,
    external: false,
    nameZh: "快捷图鉴",
    nameEn: "Shortcut Atlas",
    motifZh: "收录多组快捷键的折叠图鉴",
    motifEn: "Pocket atlas cataloging recognized shortcuts",
    conditionZh: "累计出现 5 种已识别快捷键",
    conditionEn: "Use 5 distinct recognized shortcuts",
    evidenceLabelZh: "已识别快捷键",
    evidenceLabelEn: "Recognized shortcuts",
  },
  {
    id: "collection.16",
    no: 16,
    index: 18,
    artIndex: 18,
    series: "keyboard",
    img: "/medals/Medal18.png",
    target: 3,
    hidden: false,
    external: false,
    nameZh: "键帽藏家",
    nameEn: "Keycap Collector",
    motifZh: "泛着古铜光泽的三枚高频键帽",
    motifEn: "Three bronze-finish keycaps forged by 1,000 presses each",
    conditionZh: "3 枚不同键帽达到铜质或更高",
    conditionEn: "Reach 1,000 cumulative presses on 3 distinct keys (excluding Other)",
    evidenceLabelZh: "铜质及以上键帽",
    evidenceLabelEn: "Bronze+ keycaps (1,000+)",
  },
  {
    id: "scroll.5",
    no: 17,
    index: 6,
    artIndex: 6,
    series: "mouse",
    img: "/medals/Medal6.png",
    target: 5,
    hidden: false,
    external: false,
    nameZh: "滚轮漫游",
    nameEn: "Scroll Voyager",
    motifZh: "飞越行星环的滚轮鼠标",
    motifEn: "Scroll mouse gliding across planetary rings",
    conditionZh: "5 个不同记录日有滚轮活动",
    conditionEn: "Have scroll wheel activity on 5 distinct days",
    evidenceLabelZh: "滚动统计",
    evidenceLabelEn: "Scroll activity summary",
  },
  {
    id: "collection.18",
    no: 18,
    index: 19,
    artIndex: 19,
    series: "mouse",
    img: "/medals/Medal19.png",
    target: 1,
    hidden: false,
    external: false,
    nameZh: "指针启程",
    nameEn: "First Glide",
    motifZh: "拖出第一道星轨的光标箭头",
    motifEn: "Cursor arrow tracing its very first trail",
    conditionZh: "首次出现正的光标距离",
    conditionEn: "Record positive cursor distance for the first time",
    evidenceLabelZh: "首次移动日",
    evidenceLabelEn: "First cursor movement day",
  },
  {
    id: "collection.19",
    no: 19,
    index: 20,
    artIndex: 20,
    series: "mouse",
    img: "/medals/Medal20.png",
    target: 14,
    hidden: false,
    external: false,
    nameZh: "桌上散步",
    nameEn: "Desk Walk",
    motifZh: "在鼠标垫上漫步的轻快轨迹",
    motifEn: "Playful wandering path across the desk pad",
    conditionZh: "有光标移动的记录日累计 14 天",
    conditionEn: "Record cursor movement on 14 distinct days",
    evidenceLabelZh: "移动记录日",
    evidenceLabelEn: "Cursor movement days",
  },
  {
    id: "collection.20",
    no: 20,
    index: 21,
    artIndex: 21,
    series: "mouse",
    img: "/medals/Medal21.png",
    target: 2,
    hidden: false,
    external: false,
    nameZh: "左右点点",
    nameEn: "Left and Right",
    motifZh: "左右键同时亮起涟漪的鼠标",
    motifEn: "Mouse with twin ripples on left and right buttons",
    conditionZh: "左键、右键均出现过点击",
    conditionEn: "Record both left and right mouse clicks",
    evidenceLabelZh: "左右键记录",
    evidenceLabelEn: "Left & right button record",
  },
  {
    id: "collection.21",
    no: 21,
    index: 22,
    artIndex: 22,
    series: "mouse",
    img: "/medals/Medal22.png",
    target: 7,
    hidden: false,
    external: false,
    nameZh: "双键搭档",
    nameEn: "Button Buddies",
    motifZh: "默契配合的左右双键徽章",
    motifEn: "Paired left and right mouse buttons in sync",
    conditionZh: "7 个不同记录日都有左键和右键点击",
    conditionEn: "Have both left and right clicks on 7 distinct days",
    evidenceLabelZh: "双键达标日",
    evidenceLabelEn: "Dual-click days",
  },
  {
    id: "collection.22",
    no: 22,
    index: 23,
    artIndex: 23,
    series: "mouse",
    img: "/medals/Medal23.png",
    target: 30,
    hidden: false,
    external: false,
    nameZh: "滚轮常客",
    nameEn: "Scroll Regular",
    motifZh: "稳步旋转 30 日的齿轮滚轮",
    motifEn: "Well-traveled scroll wheel turning across 30 days",
    conditionZh: "30 个不同记录日有滚轮活动",
    conditionEn: "Have scroll wheel activity on 30 distinct days",
    evidenceLabelZh: "滚动统计",
    evidenceLabelEn: "Scroll activity summary",
  },
  {
    id: "collection.23",
    no: 23,
    index: 24,
    artIndex: 24,
    series: "mouse",
    img: "/medals/Medal24.png",
    target: 1,
    hidden: false,
    external: false,
    nameZh: "指尖三重奏",
    nameEn: "Trio",
    motifZh: "移动、点击与滚动交织的三重音符",
    motifEn: "Three-part harmony of glide, click, and scroll",
    conditionZh: "同一天有光标移动、点击和滚动",
    conditionEn: "Have cursor movement, clicks, and scrolling on the same day",
    evidenceLabelZh: "达标记录日",
    evidenceLabelEn: "Qualifying day",
  },
  {
    id: "collection.24",
    no: 24,
    index: 25,
    artIndex: 25,
    series: "mouse",
    img: "/medals/Medal25.png",
    target: 6,
    hidden: false,
    external: false,
    nameZh: "环月旅行",
    nameEn: "Moon Tour",
    motifZh: "穿梭六个自然月的月相指针轨迹",
    motifEn: "Cursor orbit spanning six calendar months",
    conditionZh: "6 个不同自然月均有光标移动",
    conditionEn: "Record cursor movement in 6 distinct calendar months",
    evidenceLabelZh: "移动自然月",
    evidenceLabelEn: "Months with movement",
  },
  {
    id: "both.3",
    no: 25,
    index: 5,
    artIndex: 5,
    series: "habits",
    img: "/medals/Medal5.png",
    target: 3,
    hidden: false,
    external: false,
    nameZh: "左右开弓",
    nameEn: "Key & Click Duo",
    motifZh: "一根线连接上箭头键和鼠标",
    motifEn: "Up-arrow key linked by a line to a mouse",
    conditionZh: "3 个记录日均有按键和鼠标点击",
    conditionEn: "Have both key presses and mouse clicks on 3 distinct days",
    evidenceLabelZh: "3 个达标日期",
    evidenceLabelEn: "3 qualifying days",
  },
  {
    id: "collection.26",
    no: 26,
    index: 26,
    artIndex: 26,
    series: "habits",
    img: "/medals/Medal26.png",
    target: 30,
    hidden: false,
    external: false,
    nameZh: "键鼠协奏月",
    nameEn: "Thirty Duets",
    motifZh: "键帽与鼠标共同合奏的月度乐谱",
    motifEn: "Thirty days of keyboard and mouse duet harmony",
    conditionZh: "30 个记录日均有按键和鼠标点击",
    conditionEn: "Have both key presses and mouse clicks on 30 distinct days",
    evidenceLabelZh: "达标日期",
    evidenceLabelEn: "Qualifying days",
  },
  {
    id: "collection.27",
    no: 27,
    index: 27,
    artIndex: 27,
    series: "habits",
    img: "/medals/Medal27.png",
    target: 4,
    hidden: false,
    external: false,
    nameZh: "四周拾光",
    nameEn: "Four Weeks",
    motifZh: "收藏四个周一周期的光斑胶片",
    motifEn: "Four Monday-to-Sunday weeks captured in warm light",
    conditionZh: "在任意 4 个不同北京周有记录",
    conditionEn: "Record activity in 4 distinct Beijing weeks (starting Monday)",
    evidenceLabelZh: "已记录北京周",
    evidenceLabelEn: "Recorded weeks (Mon start)",
  },
  {
    id: "collection.28",
    no: 28,
    index: 28,
    artIndex: 28,
    series: "habits",
    img: "/medals/Medal28.png",
    target: 1,
    hidden: false,
    external: false,
    nameZh: "节奏拼图",
    nameEn: "Rhythm Puzzle",
    motifZh: "快捷键、点击与滚轮严丝合缝的拼图",
    motifEn: "Interlocking puzzle of shortcut, click, and scroll",
    conditionZh: "同一天有快捷键、点击和滚动",
    conditionEn: "Have a recognized shortcut, mouse click, and scroll on the same day",
    evidenceLabelZh: "达标记录日",
    evidenceLabelEn: "Qualifying day",
  },
  {
    id: "collection.29",
    no: 29,
    index: 29,
    artIndex: 29,
    series: "habits",
    img: "/medals/Medal29.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "回望足迹",
    nameEn: "Looking Back",
    motifZh: "并排展开两段历史曲线的放大镜",
    motifEn: "Magnifier comparing two chapters of personal history",
    conditionZh: "主动完成一次历史区间对比",
    conditionEn: "Complete a history date-range comparison",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.30",
    no: 30,
    index: 30,
    artIndex: 30,
    series: "habits",
    img: "/medals/Medal30.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "三种视角",
    nameEn: "Three Views",
    motifZh: "折射按键、点击与滚动的棱镜徽章",
    motifEn: "Prism viewing key, click, and scroll statistics",
    conditionZh: "主动看过按键、点击、滚动三种统计",
    conditionEn: "Inspect keyboard, click, and scroll statistics views",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.31",
    no: 31,
    index: 31,
    artIndex: 31,
    series: "friends",
    img: "/medals/Medal31.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "小组初见",
    nameEn: "Hello Team",
    motifZh: "亮起联机信号的小组招手徽章",
    motifEn: "Friendly team badge lit by your first board sync",
    conditionZh: "主动入组并完成首次基础榜同步",
    conditionEn: "Join a group and complete your first basic board sync",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.32",
    no: 32,
    index: 32,
    artIndex: 32,
    series: "friends",
    img: "/medals/Medal32.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "并肩同行",
    nameEn: "Side by Side",
    motifZh: "接力棒冲过终点线的团队奖章",
    motifEn: "Relay baton crossing the finish line together",
    conditionZh: "已确认参与的团队接力首次达标",
    conditionEn: "Reach a confirmed team relay goal for the first time",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.33",
    no: 33,
    index: 33,
    artIndex: 33,
    series: "friends",
    img: "/medals/Medal33.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "拼齐一排",
    nameEn: "Full Row",
    motifZh: "齐整亮起的六枚协作键帽",
    motifEn: "Six team keycaps lighting up in a complete row",
    conditionZh: "参与一次已达成的团队六键挑战",
    conditionEn: "Participate in a completed team six-key challenge",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.34",
    no: 34,
    index: 34,
    artIndex: 34,
    series: "friends",
    img: "/medals/Medal34.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "一起冲浪",
    nameEn: "Catch the Wave",
    motifZh: "踏上滚轮浪花的伙伴冲浪板",
    motifEn: "Surfboard riding a shared team scroll wave",
    conditionZh: "参与一次已达成的团队滚轮挑战",
    conditionEn: "Participate in a completed team scroll challenge",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.35",
    no: 35,
    index: 35,
    artIndex: 35,
    series: "friends",
    img: "/medals/Medal35.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "默契初赛",
    nameEn: "First Pair Game",
    motifZh: "双人击掌留念的对赛奖牌",
    motifEn: "Duo medal celebrating your first settled pair game",
    conditionZh: "双人赛首次正式结算且共同有效日不少于 2 天",
    conditionEn: "Complete a settled pair game with at least 2 shared valid days",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.36",
    no: 36,
    index: 36,
    artIndex: 36,
    series: "friends",
    img: "/medals/Medal36.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "再来一局",
    nameEn: "Encore",
    motifZh: "叠放着两张活动入场券的返场章",
    motifEn: "Two event tickets celebrating a repeat team session",
    conditionZh: "完成两场同类型、不同场次的小组活动",
    conditionEn: "Complete two distinct sessions of the same group event type",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.37",
    no: 37,
    index: 37,
    artIndex: 37,
    series: "companions",
    img: "/medals/Medal37.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "初遇伙伴",
    nameEn: "First Outfit",
    motifZh: "挂着小衣架的伙伴换装纪念章",
    motifEn: "Wardrobe charm marking your first saved companion outfit",
    conditionZh: "首次主动保存伙伴搭配",
    conditionEn: "Save your first companion outfit",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.38",
    no: 38,
    index: 38,
    artIndex: 38,
    series: "companions",
    img: "/medals/Medal38.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "换个心情",
    nameEn: "Fresh Look",
    motifZh: "双面镜映出不同配饰的伙伴轮廓",
    motifEn: "Mirror badge reflecting two distinct looks for one buddy",
    conditionZh: "为同一角色保存两种不同的配饰组合",
    conditionEn: "Save two different accessory combinations for the same companion",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.39",
    no: 39,
    index: 39,
    artIndex: 39,
    series: "companions",
    img: "/medals/Medal39.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "八位朋友",
    nameEn: "Eight Friends",
    motifZh: "围成一圈合影的八位伙伴剪影",
    motifEn: "Group portrait celebrating all eight founding companions",
    conditionZh: "分别为首批 8 位伙伴保存过搭配",
    conditionEn: "Save an outfit for each of the first 8 companions",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.40",
    no: 40,
    index: 40,
    artIndex: 40,
    series: "companions",
    img: "/medals/Medal40.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "从头到尾",
    nameEn: "Fully Dressed",
    motifZh: "帽饰、眼镜与颈饰齐备的造型章",
    motifEn: "Styled emblem featuring hat, eyewear, and neckwear together",
    conditionZh: "同时戴上帽子、眼镜和颈饰并保存",
    conditionEn: "Save an outfit wearing a hat, glasses, and neck accessory together",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.41",
    no: 41,
    index: 41,
    artIndex: 41,
    series: "companions",
    img: "/medals/Medal41.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "材质匠心",
    nameEn: "Metalwork",
    motifZh: "闪耀金属与晶面切光的匠心徽章",
    motifEn: "Crafted badge gleaming with copper, silver, gold, or diamond finish",
    conditionZh: "首次保存铜、银、金或钻石材质",
    conditionEn: "Save a copper, silver, gold, or diamond material finish",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.42",
    no: 42,
    index: 42,
    artIndex: 42,
    series: "companions",
    img: "/medals/Medal42.png",
    target: 1,
    hidden: false,
    external: true,
    nameZh: "我的名片",
    nameEn: "Calling Card",
    motifZh: "贴有伙伴头像的精致好友名片",
    motifEn: "Personalized friend card stamped with your saved companion",
    conditionZh: "主动预览已保存搭配的好友名片",
    conditionEn: "Preview your friend calling card with a saved outfit",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "months.3",
    no: 43,
    index: 7,
    artIndex: 7,
    series: "hidden",
    img: "/medals/Medal7.png",
    target: 3,
    hidden: true,
    external: false,
    nameZh: "三页日历",
    nameEn: "Three Calendar Pages",
    motifZh: "印有太阳、花朵和雪花的三张日历",
    motifEn: "Three calendar pages with sun, blossom, and snowflake",
    conditionZh: "在 3 个不同自然月留下记录",
    conditionEn: "Record activity in 3 distinct calendar months",
    hintZh: "试试翻到下个月",
    hintEn: "Try turning the calendar page to another month",
    evidenceLabelZh: "月历记录（跨年有效）",
    evidenceLabelEn: "Calendar months (cross-year)",
  },
  {
    id: "collection.44",
    no: 44,
    index: 43,
    artIndex: 43,
    series: "hidden",
    img: "/medals/Medal43.png",
    target: 4,
    hidden: true,
    external: false,
    nameZh: "四季轮转",
    nameEn: "Four Seasons",
    motifZh: "春夏秋冬四瓣流转的时令花环",
    motifEn: "Four-part wreath turning through spring, summer, autumn, and winter",
    conditionZh: "在 3–5、6–8、9–11、12–2 月四个时段各有记录",
    conditionEn: "Record activity across all four seasons (Mar–May, Jun–Aug, Sep–Nov, Dec–Feb)",
    hintZh: "陪着时光走过春夏秋冬",
    hintEn: "Stay along as the seasons turn",
    evidenceLabelZh: "四季记录",
    evidenceLabelEn: "Recorded seasons",
  },
  {
    id: "collection.45",
    no: 45,
    index: 44,
    artIndex: 44,
    series: "hidden",
    img: "/medals/Medal44.png",
    target: 1,
    hidden: true,
    external: false,
    nameZh: "首尾相接",
    nameEn: "Bookends",
    motifZh: "紧扣月初与月末的两枚书挡",
    motifEn: "Twin bookends framing the start and end of a month",
    conditionZh: "同一自然月的首日和末日都有记录",
    conditionEn: "Record activity on both the first and last day of the same calendar month",
    hintZh: "月初的开始与月末的句点",
    hintEn: "Catch both the opening and closing day of a month",
    evidenceLabelZh: "首尾达标月份",
    evidenceLabelEn: "Bookend dates",
  },
  {
    id: "collection.46",
    no: 46,
    index: 45,
    artIndex: 45,
    series: "hidden",
    img: "/medals/Medal45.png",
    target: 1,
    hidden: true,
    external: true,
    nameZh: "徽章鉴赏家",
    nameEn: "Connoisseur",
    motifZh: "举着鉴赏镜细看藏品细节的徽章",
    motifEn: "Curator's loupe inspecting prized medals up close",
    conditionZh: "主动查看过 5 枚不同的已获徽章详情",
    conditionEn: "Inspect details of 5 distinct earned medals",
    hintZh: "细细端详你珍藏的纪念章",
    hintEn: "Take a closer look at the medals you have earned",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.47",
    no: 47,
    index: 46,
    artIndex: 46,
    series: "hidden",
    img: "/medals/Medal46.png",
    target: 1,
    hidden: true,
    external: true,
    nameZh: "长镜头",
    nameEn: "Long Lens",
    motifZh: "背着小相机登高望远的伙伴纪念章",
    motifEn: "Mountain explorer carrying a compact camera",
    conditionZh: "为登山小勇士搭配小相机并保存",
    conditionEn: "Equip the Mountain Explorer with the mini camera and save",
    hintZh: "山顶风光适合带上一件记录工具",
    hintEn: "A mountain trek calls for something to capture the view",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
  {
    id: "collection.48",
    no: 48,
    index: 47,
    artIndex: 47,
    series: "hidden",
    img: "/medals/Medal47.png",
    target: 1,
    hidden: true,
    external: true,
    nameZh: "月下小憩",
    nameEn: "Moonlit Nap",
    motifZh: "在星河夜色中安然游弋的云朵鲸",
    motifEn: "Cloud Whale drifting gently beneath a starry night sky",
    conditionZh: "为云朵鲸保存星空限定外观",
    conditionEn: "Save the starry limited appearance for Cloud Whale",
    hintZh: "夜空降临时，云朵也会染上星光",
    hintEn: "When night falls, even clouds shimmer with starlight",
    evidenceLabelZh: "确认记录",
    evidenceLabelEn: "Confirmed action",
  },
];

const MEDAL_RULE_MAP: Record<string, MedalRule> = {};
for (let i = 0; i < MEDAL_RULES.length; i += 1) {
  const rule = MEDAL_RULES[i];
  MEDAL_RULE_MAP[rule.id] = rule;
}

const MEDAL_SERIES_MAP: Record<string, MedalSeriesInfo> = {};
for (let i = 0; i < MEDAL_SERIES.length; i += 1) {
  const item = MEDAL_SERIES[i];
  MEDAL_SERIES_MAP[item.id] = item;
}

export interface MonthEvidence {
  readonly month: string;
  readonly firstDate: string;
  readonly count: number;
}

export interface WeekEvidence {
  readonly weekStart: string;
  readonly firstDate: string;
  readonly count: number;
}

export interface YearEvidence {
  readonly year: string;
  readonly firstDate: string;
  readonly count: number;
}

export interface KeycapEvidence {
  readonly key: string;
  readonly count: number;
  readonly reachedDate: string | null;
}

export interface ScrollEvidenceStats {
  readonly days: number;
  readonly notches: number;
  readonly verticalPoints: number;
  readonly horizontalPoints: number;
}

export interface MedalEvidence {
  readonly dates: string[];
  readonly letters?: Record<string, string>;
  readonly missingLetters?: string[];
  readonly months?: MonthEvidence[];
  readonly weeks?: WeekEvidence[];
  readonly years?: YearEvidence[];
  readonly items?: Record<string, string>;
  readonly missingItems?: string[];
  readonly keycaps?: KeycapEvidence[];
  readonly scrollStats?: ScrollEvidenceStats;
  readonly externalAction?: boolean;
  readonly partialData: boolean;
}

export interface MedalProgress {
  readonly id: MedalId;
  readonly no: number;
  readonly index: number;
  readonly artIndex: number;
  readonly series: MedalSeries;
  readonly img: string;
  readonly hidden: boolean;
  readonly external: boolean;
  readonly earned: boolean;
  readonly earnedDate: string | null;
  readonly current: number;
  readonly target: number;
  readonly evidence: MedalEvidence;
}

export interface LevelMilestone {
  readonly level: number;
  readonly thresholdDays: number;
  readonly thresholdXp: number;
  readonly reachedDate: string | null;
}

export interface JourneyResult {
  readonly dates: string[];
  readonly daysCount: number;
  readonly xp: number;
  readonly level: number;
  readonly currentThreshold: number;
  readonly nextThreshold: number;
  readonly daysToNext: number;
  readonly todayPending: boolean;
  readonly tomorrowLevel: number;
  readonly earned: Record<string, string>;
  readonly earnedOrder: MedalId[];
  readonly medals: MedalProgress[];
  readonly levels: LevelMilestone[];
}

export interface JourneyPreferences {
  readonly version: number;
  readonly pins: MedalId[];
  readonly seenWelcome: boolean;
  readonly seenLevel: number;
  readonly seenMedals: MedalId[];
  readonly revealedHidden: MedalId[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function finitePositive(value: unknown): number {
  return isPositiveNumber(value) ? value : 0;
}

function hasPositiveRecord(record: unknown): boolean {
  if (!isPlainObject(record)) return false;
  const keys = Object.keys(record);
  for (let i = 0; i < keys.length; i += 1) {
    if (isPositiveNumber(record[keys[i]])) return true;
  }
  return false;
}

function hasPositiveNonEmptyRecord(record: unknown): boolean {
  if (!isPlainObject(record)) return false;
  const keys = Object.keys(record);
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    if (key.trim().length > 0 && isPositiveNumber(record[key])) return true;
  }
  return false;
}

function daysInMonth(year: number, month: number): number {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  if (month === 2) return leap ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function pad4(n: number): string {
  const s = String(n);
  if (s.length >= 4) return s;
  return "0".repeat(4 - s.length) + s;
}

function mondayOfWeek(dateKey: string): string {
  const year = Number(dateKey.slice(0, 4));
  const month = Number(dateKey.slice(5, 7));
  const day = Number(dateKey.slice(8, 10));
  const dt = new Date(Date.UTC(year, month - 1, day));
  const diffToMon = (dt.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(year, month - 1, day - diffToMon));
  return `${pad4(mon.getUTCFullYear())}-${pad2(mon.getUTCMonth() + 1)}-${pad2(mon.getUTCDate())}`;
}

function seasonForMonth(month: number): (typeof SEASONS)[number] {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

function canonicalArrowSlot(keyName: string): (typeof ARROW_SLOTS)[number] | null {
  if (keyName === "←" || keyName === "左" || keyName === "← 左") return "←";
  if (keyName === "→" || keyName === "右" || keyName === "→ 右") return "→";
  if (keyName === "↑" || keyName === "上" || keyName === "↑ 上") return "↑";
  if (keyName === "↓" || keyName === "下" || keyName === "↓ 下") return "↓";
  return null;
}

function canonicalPairSlot(keyName: string): (typeof PAIR_KEYS)[number] | null {
  if (keyName === "[" || keyName === "]" || keyName === "/") return keyName;
  if (keyName === "反斜杠" || keyName === "\\") return "\\";
  return null;
}

function hasKeyboardActivity(day: DailyActivity): boolean {
  return isPositiveNumber(day.presses) || hasPositiveRecord(day.keys);
}

function hasCursorDistanceActivity(day: DailyActivity): boolean {
  if (isPositiveNumber(day.distance)) return true;
  const screen = day.screenDistance;
  if (!isPlainObject(screen)) return false;
  return isPositiveNumber(screen.meters) || isPositiveNumber(screen.points);
}

function hasMouseClickActivity(day: DailyActivity): boolean {
  const clicks = day.mouseClicks;
  if (!isPlainObject(clicks)) return false;
  return (
    isPositiveNumber(clicks.left) ||
    isPositiveNumber(clicks.right) ||
    isPositiveNumber(clicks.middle)
  );
}

function hasScrollActivity(day: DailyActivity): boolean {
  const scroll = day.scroll;
  if (!isPlainObject(scroll)) return false;
  return (
    isPositiveNumber(scroll.verticalPoints) ||
    isPositiveNumber(scroll.horizontalPoints) ||
    isPositiveNumber(scroll.notches)
  );
}

export function isRecordedDay(day: DailyActivity | null | undefined): boolean {
  if (!isPlainObject(day)) return false;
  const activity = day as DailyActivity;
  return (
    hasKeyboardActivity(activity) ||
    hasCursorDistanceActivity(activity) ||
    hasMouseClickActivity(activity) ||
    hasScrollActivity(activity) ||
    hasPositiveNonEmptyRecord(activity.shortcuts)
  );
}

export function threshold(level: number): number {
  if (typeof level !== "number" || !Number.isFinite(level) || level <= 0) {
    return 0;
  }
  const lv = Math.floor(level);
  if (lv < LEVEL_THRESHOLDS.length) {
    return LEVEL_THRESHOLDS[lv];
  }
  return 365 + (lv - 10) * 100;
}

export function levelForDays(daysCount: number): number {
  if (typeof daysCount !== "number" || !Number.isFinite(daysCount) || daysCount <= 0) {
    return 0;
  }
  const count = Math.floor(daysCount);
  if (count >= 365) {
    return 10 + Math.floor((count - 365) / 100);
  }
  let level = 0;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (count >= LEVEL_THRESHOLDS[i]) {
      level = i;
    } else {
      break;
    }
  }
  return level;
}

export function levelTitle(level: number, en: boolean): string {
  const lv =
    typeof level === "number" && Number.isFinite(level) && level > 0
      ? Math.floor(level)
      : 0;
  const idx = lv < LEVEL_TITLES.length ? lv : LEVEL_TITLES.length - 1;
  return en ? LEVEL_TITLES[idx].en : LEVEL_TITLES[idx].zh;
}

export function medalRule(id: string): MedalRule | undefined {
  return hasOwn(MEDAL_RULE_MAP, id) ? MEDAL_RULE_MAP[id] : undefined;
}

export function medalName(id: string, en: boolean): string {
  const rule = medalRule(id);
  if (!rule) return id;
  return en ? rule.nameEn : rule.nameZh;
}

export function medalImage(id: string): string {
  const rule = medalRule(id);
  return rule ? rule.img : "";
}

export function medalSeriesLabel(series: MedalSeries, en: boolean): string {
  const info = hasOwn(MEDAL_SERIES_MAP, series)
    ? MEDAL_SERIES_MAP[series]
    : undefined;
  if (!info) return series;
  return en ? info.labelEn : info.labelZh;
}

function isMedalId(value: unknown): value is MedalId {
  return typeof value === "string" && hasOwn(MEDAL_RULE_MAP, value);
}

function uniqueSortedDatesFromMap(map: Record<string, string>): string[] {
  const seen: Record<string, boolean> = {};
  const dates: string[] = [];
  const keys = Object.keys(map);
  for (let i = 0; i < keys.length; i += 1) {
    const d = map[keys[i]];
    if (!hasOwn(seen, d)) {
      seen[d] = true;
      dates.push(d);
    }
  }
  dates.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return dates;
}

function missingFromList(
  expected: readonly string[],
  found: Record<string, string>
): string[] {
  const out: string[] = [];
  for (let i = 0; i < expected.length; i += 1) {
    const item = expected[i];
    if (!hasOwn(found, item)) {
      out.push(item);
    }
  }
  return out;
}

function emptyEvidenceForRule(rule: MedalRule): MedalEvidence {
  if (rule.external) {
    return { dates: [], externalAction: true, partialData: false };
  }
  switch (rule.id) {
    case "letters.26":
      return {
        dates: [],
        letters: {},
        missingLetters: ALPHABET.split(""),
        partialData: false,
      };
    case "collection.08":
      return { dates: [], years: [], partialData: false };
    case "collection.10":
      return {
        dates: [],
        items: {},
        missingItems: DIGITS.slice(),
        partialData: false,
      };
    case "collection.11":
      return {
        dates: [],
        items: {},
        missingItems: ARROW_SLOTS.slice(),
        partialData: false,
      };
    case "collection.12":
      return {
        dates: [],
        items: {},
        missingItems: EDIT_KEYS.slice(),
        partialData: false,
      };
    case "collection.13":
      return {
        dates: [],
        items: {},
        missingItems: PAIR_KEYS.slice(),
        partialData: false,
      };
    case "collection.15":
      return { dates: [], items: {}, partialData: false };
    case "collection.16":
      return { dates: [], keycaps: [], partialData: false };
    case "scroll.5":
    case "collection.22":
      return {
        dates: [],
        scrollStats: {
          days: 0,
          notches: 0,
          verticalPoints: 0,
          horizontalPoints: 0,
        },
        partialData: false,
      };
    case "collection.20":
      return {
        dates: [],
        items: {},
        missingItems: CLICK_BUTTONS.slice(),
        partialData: false,
      };
    case "collection.24":
    case "months.3":
      return { dates: [], months: [], partialData: false };
    case "collection.27":
      return { dates: [], weeks: [], partialData: false };
    case "collection.44":
      return {
        dates: [],
        items: {},
        missingItems: SEASONS.slice(),
        partialData: false,
      };
    default:
      return { dates: [], partialData: false };
  }
}

function buildEmptyJourney(): JourneyResult {
  const medals: MedalProgress[] = MEDAL_RULES.map((rule) => ({
    id: rule.id,
    no: rule.no,
    index: rule.index,
    artIndex: rule.artIndex,
    series: rule.series,
    img: rule.img,
    hidden: rule.hidden,
    external: rule.external,
    earned: false,
    earnedDate: null,
    current: 0,
    target: rule.target,
    evidence: emptyEvidenceForRule(rule),
  }));

  const levels: LevelMilestone[] = [];
  for (let lv = 0; lv <= 10; lv += 1) {
    const reqDays = threshold(lv);
    levels.push({
      level: lv,
      thresholdDays: reqDays,
      thresholdXp: reqDays * XP_PER_DAY,
      reachedDate: null,
    });
  }

  return {
    dates: [],
    daysCount: 0,
    xp: 0,
    level: 0,
    currentThreshold: 0,
    nextThreshold: threshold(1),
    daysToNext: threshold(1),
    todayPending: false,
    tomorrowLevel: 0,
    earned: {},
    earnedOrder: [],
    medals,
    levels,
  };
}

export function journey(
  days: Record<string, DailyActivity>,
  today: string,
  actions: Readonly<Record<string, string>> = {}
): JourneyResult {
  if (!isPlainObject(days) || !isValidDateKey(today)) {
    return buildEmptyJourney();
  }

  const safeActions: Readonly<Record<string, unknown>> = isPlainObject(actions)
    ? actions
    : {};

  const settledDates: string[] = [];
  const rawKeys = Object.keys(days);
  for (let i = 0; i < rawKeys.length; i += 1) {
    const dateKey = rawKeys[i];
    if (!isValidDateKey(dateKey) || dateKey >= today) continue;
    const entry = days[dateKey];
    if (isRecordedDay(entry)) {
      settledDates.push(dateKey);
    }
  }
  settledDates.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const todayEntry = hasOwn(days, today) ? days[today] : undefined;
  const todayPending = isRecordedDay(todayEntry);

  const daysCount = settledDates.length;
  const xp = daysCount * XP_PER_DAY;
  const level = levelForDays(daysCount);
  const currentThreshold = threshold(level);
  const nextThreshold = threshold(level + 1);
  const daysToNext = Math.max(0, nextThreshold - daysCount);
  const tomorrowLevel = todayPending ? levelForDays(daysCount + 1) : level;

  // Chronological local-history rule trackers
  const yearOrder: string[] = [];
  const yearFirstDate: Record<string, string> = {};
  const yearCounts: Record<string, number> = {};
  let yearsEarnedDate: string | null = null;

  const letterFirstDate: Record<string, string> = {};
  let letterCount = 0;
  let lettersEarnedDate: string | null = null;

  const digitFirstDate: Record<string, string> = {};
  let digitCount = 0;
  let digitsEarnedDate: string | null = null;

  const arrowFirstDate: Record<string, string> = {};
  let arrowCount = 0;
  let arrowsEarnedDate: string | null = null;

  const editFirstDate: Record<string, string> = {};
  let editCount = 0;
  let editEarnedDate: string | null = null;

  const pairFirstDate: Record<string, string> = {};
  let pairCount = 0;
  let pairEarnedDate: string | null = null;

  const keyCumulative: Record<string, number> = {};
  const bronzeKeyOrder: string[] = [];
  const bronzeKeyFirstDate: Record<string, string> = {};
  let bronzeEarnedDate: string | null = null;

  let keysPartialData = false;

  const shortcutDates: string[] = [];
  const shortcutOrder: string[] = [];
  const shortcutFirstDate: Record<string, string> = {};
  let shortcutAtlasEarnedDate: string | null = null;
  let shortcutsPartialData = false;

  const scrollDates: string[] = [];
  let scrollPartialData = false;
  let totalScrollNotches = 0;
  let totalScrollVertical = 0;
  let totalScrollHorizontal = 0;

  const glideDates: string[] = [];
  const glideMonthOrder: string[] = [];
  const glideMonthFirstDate: Record<string, string> = {};
  const glideMonthCounts: Record<string, number> = {};
  let glideMonthsEarnedDate: string | null = null;

  const clickButtonFirstDate: Record<string, string> = {};
  let leftRightEarnedDate: string | null = null;
  const dualClickDates: string[] = [];
  let clicksPartialData = false;

  const trioDates: string[] = [];
  const bothDates: string[] = [];
  const rhythmDates: string[] = [];

  const weekOrder: string[] = [];
  const weekFirstDate: Record<string, string> = {};
  const weekCounts: Record<string, number> = {};
  let weeksEarnedDate: string | null = null;

  const monthOrder: string[] = [];
  const monthFirstDate: Record<string, string> = {};
  const monthCounts: Record<string, number> = {};
  let monthsEarnedDate: string | null = null;

  const seasonFirstDate: Record<string, string> = {};
  let seasonCount = 0;
  let seasonsEarnedDate: string | null = null;

  const monthStartDates: Record<string, string> = {};
  let bookendDates: string[] = [];
  let bookendEarnedDate: string | null = null;

  for (let i = 0; i < settledDates.length; i += 1) {
    const dateKey = settledDates[i];
    const day = days[dateKey];
    const yearNum = Number(dateKey.slice(0, 4));
    const monthNum = Number(dateKey.slice(5, 7));
    const dayNum = Number(dateKey.slice(8, 10));
    const yearStr = dateKey.slice(0, 4);
    const ym = dateKey.slice(0, 7);

    // 08 Across Years
    if (!hasOwn(yearFirstDate, yearStr)) {
      yearOrder.push(yearStr);
      yearFirstDate[yearStr] = dateKey;
      yearCounts[yearStr] = 1;
      if (yearOrder.length === 2 && yearsEarnedDate === null) {
        yearsEarnedDate = dateKey;
      }
    } else {
      yearCounts[yearStr] += 1;
    }

    // Key breakdown medals: 09 letters, 10 digits, 11 arrows, 12 edit, 13 pairs, 16 keycaps
    if (!isPlainObject(day.keys)) {
      if (isPositiveNumber(day.presses)) {
        keysPartialData = true;
      }
    } else {
      const keyNames = Object.keys(day.keys);
      let anyPositiveKey = false;
      for (let k = 0; k < keyNames.length; k += 1) {
        const keyName = keyNames[k];
        const count = day.keys[keyName];
        if (!isPositiveNumber(count)) continue;
        anyPositiveKey = true;

        // 09 letters.26: A..Z
        if (
          keyName.length === 1 &&
          keyName >= "A" &&
          keyName <= "Z" &&
          !hasOwn(letterFirstDate, keyName)
        ) {
          letterFirstDate[keyName] = dateKey;
          letterCount += 1;
          if (letterCount === 26 && lettersEarnedDate === null) {
            lettersEarnedDate = dateKey;
          }
        }

        // 10 collection.10: main-keyboard 0..9 only (excludes numpad)
        if (
          keyName.length === 1 &&
          keyName >= "0" &&
          keyName <= "9" &&
          !hasOwn(digitFirstDate, keyName)
        ) {
          digitFirstDate[keyName] = dateKey;
          digitCount += 1;
          if (digitCount === 10 && digitsEarnedDate === null) {
            digitsEarnedDate = dateKey;
          }
        }

        // 11 collection.11: four arrow keys
        const arrowSlot = canonicalArrowSlot(keyName);
        if (arrowSlot !== null && !hasOwn(arrowFirstDate, arrowSlot)) {
          arrowFirstDate[arrowSlot] = dateKey;
          arrowCount += 1;
          if (arrowCount === 4 && arrowsEarnedDate === null) {
            arrowsEarnedDate = dateKey;
          }
        }

        // 12 collection.12: 空格, 回车, 退格, Esc, Tab
        if (
          (keyName === "空格" ||
            keyName === "回车" ||
            keyName === "退格" ||
            keyName === "Esc" ||
            keyName === "Tab") &&
          !hasOwn(editFirstDate, keyName)
        ) {
          editFirstDate[keyName] = dateKey;
          editCount += 1;
          if (editCount === 5 && editEarnedDate === null) {
            editEarnedDate = dateKey;
          }
        }

        // 13 collection.13: [, ], /, 反斜杠 (or \)
        const pairSlot = canonicalPairSlot(keyName);
        if (pairSlot !== null && !hasOwn(pairFirstDate, pairSlot)) {
          pairFirstDate[pairSlot] = dateKey;
          pairCount += 1;
          if (pairCount === 4 && pairEarnedDate === null) {
            pairEarnedDate = dateKey;
          }
        }

        // 16 collection.16: cumulative >= 1000 per unique key except 其他键 and empty
        const trimmedKey = keyName.trim();
        if (trimmedKey.length > 0 && trimmedKey !== EXCLUDED_KEYCAP_NAME) {
          const prevTotal = hasOwn(keyCumulative, trimmedKey)
            ? keyCumulative[trimmedKey]
            : 0;
          const nextTotal = prevTotal + count;
          keyCumulative[trimmedKey] = nextTotal;
          if (
            nextTotal >= BRONZE_KEYCAP_THRESHOLD &&
            !hasOwn(bronzeKeyFirstDate, trimmedKey)
          ) {
            bronzeKeyFirstDate[trimmedKey] = dateKey;
            bronzeKeyOrder.push(trimmedKey);
            if (bronzeKeyOrder.length === 3 && bronzeEarnedDate === null) {
              bronzeEarnedDate = dateKey;
            }
          }
        }
      }
      if (!anyPositiveKey && isPositiveNumber(day.presses)) {
        keysPartialData = true;
      }
    }

    // Shortcuts: 14, 15, 28 (only .shortcuts non-empty keys with positive counts)
    let hasDayShortcut = false;
    if (!isPlainObject(day.shortcuts)) {
      shortcutsPartialData = true;
    } else {
      const scKeys = Object.keys(day.shortcuts);
      for (let s = 0; s < scKeys.length; s += 1) {
        const rawKey = scKeys[s];
        const trimmed = rawKey.trim();
        if (trimmed.length === 0) continue;
        if (!isPositiveNumber(day.shortcuts[rawKey])) continue;
        hasDayShortcut = true;
        if (!hasOwn(shortcutFirstDate, trimmed)) {
          shortcutFirstDate[trimmed] = dateKey;
          shortcutOrder.push(trimmed);
          if (shortcutOrder.length === 5 && shortcutAtlasEarnedDate === null) {
            shortcutAtlasEarnedDate = dateKey;
          }
        }
      }
      if (hasDayShortcut) {
        shortcutDates.push(dateKey);
      }
    }

    // Cursor distance: 18, 19, 23, 24
    const hasGlide = hasCursorDistanceActivity(day);
    if (hasGlide) {
      glideDates.push(dateKey);
      if (!hasOwn(glideMonthFirstDate, ym)) {
        glideMonthOrder.push(ym);
        glideMonthFirstDate[ym] = dateKey;
        glideMonthCounts[ym] = 1;
        if (glideMonthOrder.length === 6 && glideMonthsEarnedDate === null) {
          glideMonthsEarnedDate = dateKey;
        }
      } else {
        glideMonthCounts[ym] += 1;
      }
    }

    // Mouse clicks: 20, 21, 23, 25, 26, 28
    let hasClicks = false;
    if (!isPlainObject(day.mouseClicks)) {
      clicksPartialData = true;
    } else {
      const hasLeft = isPositiveNumber(day.mouseClicks.left);
      const hasRight = isPositiveNumber(day.mouseClicks.right);
      hasClicks = hasLeft || hasRight || isPositiveNumber(day.mouseClicks.middle);

      if (hasLeft && !hasOwn(clickButtonFirstDate, "left")) {
        clickButtonFirstDate.left = dateKey;
      }
      if (hasRight && !hasOwn(clickButtonFirstDate, "right")) {
        clickButtonFirstDate.right = dateKey;
      }
      if (
        leftRightEarnedDate === null &&
        hasOwn(clickButtonFirstDate, "left") &&
        hasOwn(clickButtonFirstDate, "right")
      ) {
        leftRightEarnedDate = dateKey;
      }
      if (hasLeft && hasRight) {
        dualClickDates.push(dateKey);
      }
      if (hasKeyboardActivity(day) && hasClicks) {
        bothDates.push(dateKey);
      }
    }

    // Scroll: 17, 22, 23, 28
    let hasScroll = false;
    if (!isPlainObject(day.scroll)) {
      scrollPartialData = true;
    } else if (hasScrollActivity(day)) {
      hasScroll = true;
      scrollDates.push(dateKey);
      totalScrollNotches += finitePositive(day.scroll.notches);
      totalScrollVertical += finitePositive(day.scroll.verticalPoints);
      totalScrollHorizontal += finitePositive(day.scroll.horizontalPoints);
    }

    // 23 Trio: same day cursor move + click + scroll
    if (hasGlide && hasClicks && hasScroll) {
      trioDates.push(dateKey);
    }

    // 28 Rhythm Puzzle: same day shortcut + click + scroll
    if (hasDayShortcut && hasClicks && hasScroll) {
      rhythmDates.push(dateKey);
    }

    // 27 Four Weeks: distinct Beijing weeks starting Monday
    const weekKey = mondayOfWeek(dateKey);
    if (!hasOwn(weekFirstDate, weekKey)) {
      weekOrder.push(weekKey);
      weekFirstDate[weekKey] = dateKey;
      weekCounts[weekKey] = 1;
      if (weekOrder.length === 4 && weeksEarnedDate === null) {
        weeksEarnedDate = dateKey;
      }
    } else {
      weekCounts[weekKey] += 1;
    }

    // 43 months.3: distinct calendar months (YYYY-MM)
    if (!hasOwn(monthFirstDate, ym)) {
      monthOrder.push(ym);
      monthFirstDate[ym] = dateKey;
      monthCounts[ym] = 1;
      if (monthOrder.length === 3 && monthsEarnedDate === null) {
        monthsEarnedDate = dateKey;
      }
    } else {
      monthCounts[ym] += 1;
    }

    // 44 Four Seasons: 3-5, 6-8, 9-11, 12-2
    const season = seasonForMonth(monthNum);
    if (!hasOwn(seasonFirstDate, season)) {
      seasonFirstDate[season] = dateKey;
      seasonCount += 1;
      if (seasonCount === 4 && seasonsEarnedDate === null) {
        seasonsEarnedDate = dateKey;
      }
    }

    // 45 Bookends: 1st and last day of same calendar month
    if (dayNum === 1 && !hasOwn(monthStartDates, ym)) {
      monthStartDates[ym] = dateKey;
    }
    if (
      dayNum === daysInMonth(yearNum, monthNum) &&
      hasOwn(monthStartDates, ym) &&
      bookendEarnedDate === null
    ) {
      bookendEarnedDate = dateKey;
      bookendDates = [monthStartDates[ym], dateKey];
    }
  }

  const missingLetters = missingFromList(ALPHABET.split(""), letterFirstDate);
  const missingDigits = missingFromList(DIGITS, digitFirstDate);
  const missingArrows = missingFromList(ARROW_SLOTS, arrowFirstDate);
  const missingEditKeys = missingFromList(EDIT_KEYS, editFirstDate);
  const missingPairKeys = missingFromList(PAIR_KEYS, pairFirstDate);
  const missingClickButtons = missingFromList(CLICK_BUTTONS, clickButtonFirstDate);
  const missingSeasons = missingFromList(SEASONS, seasonFirstDate);

  const yearEvidence: YearEvidence[] = yearOrder.map((y) => ({
    year: y,
    firstDate: yearFirstDate[y],
    count: yearCounts[y],
  }));

  const monthEvidence: MonthEvidence[] = monthOrder.map((ym) => ({
    month: ym,
    firstDate: monthFirstDate[ym],
    count: monthCounts[ym],
  }));

  const glideMonthEvidence: MonthEvidence[] = glideMonthOrder.map((ym) => ({
    month: ym,
    firstDate: glideMonthFirstDate[ym],
    count: glideMonthCounts[ym],
  }));

  const weekEvidence: WeekEvidence[] = weekOrder.map((w) => ({
    weekStart: w,
    firstDate: weekFirstDate[w],
    count: weekCounts[w],
  }));

  const scrollStats: ScrollEvidenceStats = {
    days: scrollDates.length,
    notches: Math.round(totalScrollNotches),
    verticalPoints: Math.round(totalScrollVertical),
    horizontalPoints: Math.round(totalScrollHorizontal),
  };

  // Build keycap evidence: all bronze+ keys (in chronological reach order), plus closest keys if < 3
  const keycapEvidence: KeycapEvidence[] = bronzeKeyOrder.map((key) => ({
    key,
    count: Math.round(keyCumulative[key]),
    reachedDate: bronzeKeyFirstDate[key],
  }));
  if (keycapEvidence.length < 3) {
    const candidates: KeycapEvidence[] = [];
    const allKeyNames = Object.keys(keyCumulative);
    for (let i = 0; i < allKeyNames.length; i += 1) {
      const k = allKeyNames[i];
      if (hasOwn(bronzeKeyFirstDate, k)) continue;
      candidates.push({
        key: k,
        count: Math.round(keyCumulative[k]),
        reachedDate: null,
      });
    }
    candidates.sort((a, b) =>
      b.count !== a.count ? b.count - a.count : a.key < b.key ? -1 : a.key > b.key ? 1 : 0
    );
    const needed = Math.min(3 - keycapEvidence.length, candidates.length);
    for (let i = 0; i < needed; i += 1) {
      keycapEvidence.push(candidates[i]);
    }
  }

  const earned: Record<string, string> = {};
  const medals: MedalProgress[] = MEDAL_RULES.map((rule) => {
    let earnedDate: string | null = null;
    let current = 0;
    let evidence: MedalEvidence;

    if (rule.external) {
      const rawDate = hasOwn(safeActions, rule.id) ? safeActions[rule.id] : undefined;
      if (isValidDateKey(rawDate) && rawDate <= today) {
        earnedDate = rawDate;
        current = 1;
        evidence = {
          dates: [rawDate],
          externalAction: true,
          partialData: false,
        };
      } else {
        earnedDate = null;
        current = 0;
        evidence = {
          dates: [],
          externalAction: true,
          partialData: false,
        };
      }
    } else {
      switch (rule.id) {
        case "days.1":
          earnedDate = daysCount >= 1 ? settledDates[0] : null;
          current = Math.min(daysCount, 1);
          evidence = { dates: settledDates.slice(0, 1), partialData: false };
          break;
        case "days.7":
          earnedDate = daysCount >= 7 ? settledDates[6] : null;
          current = Math.min(daysCount, 7);
          evidence = { dates: settledDates.slice(0, 7), partialData: false };
          break;
        case "collection.03":
          earnedDate = daysCount >= 14 ? settledDates[13] : null;
          current = Math.min(daysCount, 14);
          evidence = { dates: settledDates.slice(0, 14), partialData: false };
          break;
        case "days.30":
          earnedDate = daysCount >= 30 ? settledDates[29] : null;
          current = Math.min(daysCount, 30);
          evidence = { dates: settledDates.slice(0, 30), partialData: false };
          break;
        case "days.100":
          earnedDate = daysCount >= 100 ? settledDates[99] : null;
          current = Math.min(daysCount, 100);
          evidence = { dates: settledDates.slice(0, 100), partialData: false };
          break;
        case "collection.06":
          earnedDate = daysCount >= 180 ? settledDates[179] : null;
          current = Math.min(daysCount, 180);
          evidence = { dates: settledDates.slice(0, 180), partialData: false };
          break;
        case "collection.07":
          earnedDate = daysCount >= 365 ? settledDates[364] : null;
          current = Math.min(daysCount, 365);
          evidence = { dates: settledDates.slice(0, 365), partialData: false };
          break;
        case "collection.08":
          earnedDate = yearsEarnedDate;
          current = Math.min(yearOrder.length, 2);
          evidence = {
            dates: yearOrder.map((y) => yearFirstDate[y]),
            years: yearEvidence,
            partialData: false,
          };
          break;
        case "letters.26":
          earnedDate = lettersEarnedDate;
          current = letterCount;
          evidence = {
            dates: uniqueSortedDatesFromMap(letterFirstDate),
            letters: letterFirstDate,
            missingLetters,
            partialData: keysPartialData,
          };
          break;
        case "collection.10":
          earnedDate = digitsEarnedDate;
          current = digitCount;
          evidence = {
            dates: uniqueSortedDatesFromMap(digitFirstDate),
            items: digitFirstDate,
            missingItems: missingDigits,
            partialData: keysPartialData,
          };
          break;
        case "collection.11":
          earnedDate = arrowsEarnedDate;
          current = arrowCount;
          evidence = {
            dates: uniqueSortedDatesFromMap(arrowFirstDate),
            items: arrowFirstDate,
            missingItems: missingArrows,
            partialData: keysPartialData,
          };
          break;
        case "collection.12":
          earnedDate = editEarnedDate;
          current = editCount;
          evidence = {
            dates: uniqueSortedDatesFromMap(editFirstDate),
            items: editFirstDate,
            missingItems: missingEditKeys,
            partialData: keysPartialData,
          };
          break;
        case "collection.13":
          earnedDate = pairEarnedDate;
          current = pairCount;
          evidence = {
            dates: uniqueSortedDatesFromMap(pairFirstDate),
            items: pairFirstDate,
            missingItems: missingPairKeys,
            partialData: keysPartialData,
          };
          break;
        case "collection.14":
          earnedDate = shortcutDates.length >= 3 ? shortcutDates[2] : null;
          current = Math.min(shortcutDates.length, 3);
          evidence = {
            dates: shortcutDates.slice(0, 3),
            partialData: shortcutsPartialData,
          };
          break;
        case "collection.15":
          earnedDate = shortcutAtlasEarnedDate;
          current = Math.min(shortcutOrder.length, 5);
          evidence = {
            dates: uniqueSortedDatesFromMap(shortcutFirstDate),
            items: shortcutFirstDate,
            partialData: shortcutsPartialData,
          };
          break;
        case "collection.16":
          earnedDate = bronzeEarnedDate;
          current = Math.min(bronzeKeyOrder.length, 3);
          evidence = {
            dates: uniqueSortedDatesFromMap(bronzeKeyFirstDate),
            keycaps: keycapEvidence,
            partialData: keysPartialData,
          };
          break;
        case "scroll.5":
          earnedDate = scrollDates.length >= 5 ? scrollDates[4] : null;
          current = Math.min(scrollDates.length, 5);
          evidence = {
            dates: scrollDates.slice(0, 5),
            scrollStats,
            partialData: scrollPartialData,
          };
          break;
        case "collection.18":
          earnedDate = glideDates.length >= 1 ? glideDates[0] : null;
          current = Math.min(glideDates.length, 1);
          evidence = { dates: glideDates.slice(0, 1), partialData: false };
          break;
        case "collection.19":
          earnedDate = glideDates.length >= 14 ? glideDates[13] : null;
          current = Math.min(glideDates.length, 14);
          evidence = { dates: glideDates.slice(0, 14), partialData: false };
          break;
        case "collection.20":
          earnedDate = leftRightEarnedDate;
          current =
            (hasOwn(clickButtonFirstDate, "left") ? 1 : 0) +
            (hasOwn(clickButtonFirstDate, "right") ? 1 : 0);
          evidence = {
            dates: uniqueSortedDatesFromMap(clickButtonFirstDate),
            items: clickButtonFirstDate,
            missingItems: missingClickButtons,
            partialData: clicksPartialData,
          };
          break;
        case "collection.21":
          earnedDate = dualClickDates.length >= 7 ? dualClickDates[6] : null;
          current = Math.min(dualClickDates.length, 7);
          evidence = {
            dates: dualClickDates.slice(0, 7),
            partialData: clicksPartialData,
          };
          break;
        case "collection.22":
          earnedDate = scrollDates.length >= 30 ? scrollDates[29] : null;
          current = Math.min(scrollDates.length, 30);
          evidence = {
            dates: scrollDates.slice(0, 30),
            scrollStats,
            partialData: scrollPartialData,
          };
          break;
        case "collection.23":
          earnedDate = trioDates.length >= 1 ? trioDates[0] : null;
          current = Math.min(trioDates.length, 1);
          evidence = {
            dates: trioDates.slice(0, 1),
            partialData: clicksPartialData || scrollPartialData,
          };
          break;
        case "collection.24":
          earnedDate = glideMonthsEarnedDate;
          current = Math.min(glideMonthOrder.length, 6);
          evidence = {
            dates: glideMonthOrder.map((ym) => glideMonthFirstDate[ym]),
            months: glideMonthEvidence,
            partialData: false,
          };
          break;
        case "both.3":
          earnedDate = bothDates.length >= 3 ? bothDates[2] : null;
          current = Math.min(bothDates.length, 3);
          evidence = {
            dates: bothDates.slice(0, 3),
            partialData: clicksPartialData,
          };
          break;
        case "collection.26":
          earnedDate = bothDates.length >= 30 ? bothDates[29] : null;
          current = Math.min(bothDates.length, 30);
          evidence = {
            dates: bothDates.slice(0, 30),
            partialData: clicksPartialData,
          };
          break;
        case "collection.27":
          earnedDate = weeksEarnedDate;
          current = Math.min(weekOrder.length, 4);
          evidence = {
            dates: weekOrder.map((w) => weekFirstDate[w]),
            weeks: weekEvidence,
            partialData: false,
          };
          break;
        case "collection.28":
          earnedDate = rhythmDates.length >= 1 ? rhythmDates[0] : null;
          current = Math.min(rhythmDates.length, 1);
          evidence = {
            dates: rhythmDates.slice(0, 1),
            partialData:
              shortcutsPartialData || clicksPartialData || scrollPartialData,
          };
          break;
        case "months.3":
          earnedDate = monthsEarnedDate;
          current = Math.min(monthOrder.length, 3);
          evidence = {
            dates: monthOrder.map((ym) => monthFirstDate[ym]),
            months: monthEvidence,
            partialData: false,
          };
          break;
        case "collection.44":
          earnedDate = seasonsEarnedDate;
          current = Math.min(seasonCount, 4);
          evidence = {
            dates: uniqueSortedDatesFromMap(seasonFirstDate),
            items: seasonFirstDate,
            missingItems: missingSeasons,
            partialData: false,
          };
          break;
        case "collection.45":
          earnedDate = bookendEarnedDate;
          current = bookendEarnedDate !== null ? 1 : 0;
          evidence = {
            dates: bookendDates,
            partialData: false,
          };
          break;
        default:
          evidence = { dates: [], partialData: false };
          break;
      }
    }

    const isEarned = earnedDate !== null;
    if (earnedDate !== null) {
      earned[rule.id] = earnedDate;
    }

    return {
      id: rule.id,
      no: rule.no,
      index: rule.index,
      artIndex: rule.artIndex,
      series: rule.series,
      img: rule.img,
      hidden: rule.hidden,
      external: rule.external,
      earned: isEarned,
      earnedDate,
      current,
      target: rule.target,
      evidence,
    };
  });

  const earnedOrder: MedalId[] = medals
    .filter((m) => m.earned && m.earnedDate !== null)
    .slice()
    .sort((a, b) => {
      const da = a.earnedDate ?? "";
      const db = b.earnedDate ?? "";
      if (da !== db) return da < db ? -1 : 1;
      return a.no - b.no;
    })
    .map((m) => m.id);

  const maxDisplayLevel = Math.max(10, level + 1);
  const levels: LevelMilestone[] = [];
  for (let lv = 0; lv <= maxDisplayLevel; lv += 1) {
    const reqDays = threshold(lv);
    const reachedDate =
      lv === 0
        ? null
        : reqDays <= daysCount
          ? settledDates[reqDays - 1]
          : null;
    levels.push({
      level: lv,
      thresholdDays: reqDays,
      thresholdXp: reqDays * XP_PER_DAY,
      reachedDate,
    });
  }

  return {
    dates: settledDates,
    daysCount,
    xp,
    level,
    currentThreshold,
    nextThreshold,
    daysToNext,
    todayPending,
    tomorrowLevel,
    earned,
    earnedOrder,
    medals,
    levels,
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis === "undefined") return null;
    const storage = (globalThis as { localStorage?: Storage }).localStorage;
    if (
      !storage ||
      typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function" ||
      typeof storage.removeItem !== "function"
    ) {
      return null;
    }
    return storage;
  } catch {
    return null;
  }
}

export function defaultJourneyPreferences(): JourneyPreferences {
  return {
    version: JOURNEY_PREFS_VERSION,
    pins: [],
    seenWelcome: false,
    seenLevel: 0,
    seenMedals: [],
    revealedHidden: [],
  };
}

function sanitizeMedalList(
  raw: unknown,
  options?: { maxLength?: number; hiddenOnly?: boolean }
): MedalId[] {
  if (!Array.isArray(raw)) return [];
  const out: MedalId[] = [];
  const seen: Record<string, boolean> = {};
  const maxLength = options?.maxLength;
  const hiddenOnly = options?.hiddenOnly === true;

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isMedalId(item) || hasOwn(seen, item)) continue;
    if (hiddenOnly && !MEDAL_RULE_MAP[item].hidden) continue;
    seen[item] = true;
    out.push(item);
    if (maxLength !== undefined && out.length >= maxLength) break;
  }
  return out;
}

export function hasUnknownPrefsVersion(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const raw = storage.getItem(PREFS_STORAGE_KEY);
    if (raw === null) return false;
    const parsed: unknown = JSON.parse(raw);
    return !isPlainObject(parsed) || parsed.version !== JOURNEY_PREFS_VERSION;
  } catch {
    return false;
  }
}

export function loadJourneyPreferences(): JourneyPreferences {
  const storage = getStorage();
  if (!storage) return defaultJourneyPreferences();
  try {
    const raw = storage.getItem(PREFS_STORAGE_KEY);
    if (raw === null) return defaultJourneyPreferences();
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed) || parsed.version !== JOURNEY_PREFS_VERSION) {
      return defaultJourneyPreferences();
    }
    const seenLevel =
      typeof parsed.seenLevel === "number" &&
      Number.isFinite(parsed.seenLevel) &&
      parsed.seenLevel >= 0
        ? Math.floor(parsed.seenLevel)
        : 0;
    return {
      version: JOURNEY_PREFS_VERSION,
      pins: sanitizeMedalList(parsed.pins, { maxLength: MAX_PINS }),
      seenWelcome: typeof parsed.seenWelcome === "boolean" ? parsed.seenWelcome : false,
      seenLevel,
      seenMedals: sanitizeMedalList(parsed.seenMedals),
      revealedHidden: sanitizeMedalList(parsed.revealedHidden, { hiddenOnly: true }),
    };
  } catch {
    return defaultJourneyPreferences();
  }
}

export function saveJourneyPreferences(prefs: JourneyPreferences): void {
  const storage = getStorage();
  if (!storage) return;
  const normalized: JourneyPreferences = {
    version: JOURNEY_PREFS_VERSION,
    pins: sanitizeMedalList(prefs.pins, { maxLength: MAX_PINS }),
    seenWelcome: Boolean(prefs.seenWelcome),
    seenLevel:
      typeof prefs.seenLevel === "number" &&
      Number.isFinite(prefs.seenLevel) &&
      prefs.seenLevel >= 0
        ? Math.floor(prefs.seenLevel)
        : 0,
    seenMedals: sanitizeMedalList(prefs.seenMedals),
    revealedHidden: sanitizeMedalList(prefs.revealedHidden, { hiddenOnly: true }),
  };
  try {
    storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or privacy restrictions.
  }
}

export function pinnedMedals(): string[] {
  return loadJourneyPreferences().pins.slice();
}

export function clearJourneyPreferences(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(PREFS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}

export function reconcilePins(
  pins: readonly string[],
  earned: Record<string, string>
): { readonly valid: MedalId[]; readonly removed: MedalId[] } {
  const valid: MedalId[] = [];
  const removed: MedalId[] = [];
  const seen: Record<string, boolean> = {};

  for (let i = 0; i < pins.length; i += 1) {
    const id = pins[i];
    if (!isMedalId(id) || hasOwn(seen, id)) continue;
    seen[id] = true;
    if (hasOwn(earned, id) && valid.length < MAX_PINS) {
      valid.push(id);
    } else {
      removed.push(id);
    }
  }

  return { valid, removed };
}
