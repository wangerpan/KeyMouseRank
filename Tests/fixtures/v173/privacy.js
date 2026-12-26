// Shared offline view for WebView2 and the nonpersistent macOS privacy web view.
// All mutations are native commands. Keep names, filter text and consent drafts in memory only.
globalThis.mountKMRPrivacy = function mountKMRPrivacy(root, options, send) {
  "use strict";
  const t = (zh, en) => options.en ? en : zh;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[ch]);
  const numbers = new Intl.NumberFormat(options.en ? "en" : "zh-CN", {maximumFractionDigits: 2});
  const n = value => numbers.format(Number(value));
  const pending = t("待核对", "Unknown");
  const missing = t("未记录", "Not recorded");
  const onOff = value => value == null ? pending : value ? t("已开", "On") : t("已关", "Off");
  const appsText = value => value == null ? pending : t(`${n(value)} 款`, `${n(value)} apps`);
  const join = (...parts) => parts.filter(Boolean).join(" · ");
  const sum = rows => rows.reduce((a,b) => a + b, 0);
  const records = app => app.rows || [];
  const currentApp = () => s.apps?.find(app => app.id === state.id);
  const modeLabels = [t("完全排除","Exclude"), t("仅全局","Global only"), t("基础汇总","Totals"), t("详细统计","Detailed")];
  const modesText = [
    t("连全局、成长和已授权共享也不计。","Skip global counts, progress and shared scores too."),
    t("只保留全局计数，不按应用记录。","Keep global counts only."),
    t("按天汇总键鼠总量，时长另选。","Keep daily keyboard and mouse totals. Time is optional."),
    t("另存每个按键的次数，快捷键需单独同意。","Also count individual keys. Shortcuts need separate consent.")
  ];
  const titles = {
    board:t("键帽风云榜","Key charts"), weekly:t("个人周报","Weekly report"), changes:t("应用变化分析","App changes"),
    keyWeek:t("键帽详情","Key details"), distribution:t("按键的应用分布","Key by app"), changeDay:t("变化详情","Change details"),
    center:t("隐私概览","Overview"), access:t("应用权限","App permissions"),
    sharing:t("数据共享","Sharing"), local:t("本机数据","Local data"),
    tasks:t("键鼠秒表","Stopwatch"), compare:t("对比与趋势","Compare & trends"), apps:t("应用统计","App statistics"), detail:t("应用详情","App details"), reverse:t("操作分布","Distribution")
  };
  const metrics = {
    keys:t("按键次数","Key presses"), clicks:t("鼠标点击","Clicks"), meters:t("光标移动","Cursor"),
    left:t("左键","Left"), right:t("右键","Right"), middle:t("中键","Middle"),
    notches:t("滚轮格数","Wheel"), scroll:t("连续滚动","Continuous scroll"),
    active:t("输入活跃","Active time"), focus:t("前台停留","Foreground")
  };
  const units = {meters:t("米","m"), notches:t("格","notches"), scroll:t("点","pts"), focus:t("秒","s"), active:t("秒","s")};
  const format = (metric, value) => value == null ? missing : `${value>0 && value<0.01?t("小于 0.01","&lt;0.01"):n(value)} ${units[metric] ?? t("次","times")}`;
  const paths = {
    close:"M5 5l14 14M19 5 5 19",shield:"M12 2 3 5v6q0 6 9 11 9-5 9-11V5zM8 11l3 3 5-5",
    more:"M5 11a1 1 0 1 0 .01 0M12 11a1 1 0 1 0 .01 0M19 11a1 1 0 1 0 .01 0",
    right:"M9 5l7 7-7 7",left:"M15 5l-7 7 7 7",up:"M5 15l7-7 7 7",down:"M5 9l7 7 7-7",
    checkmark:"M5 12l4 5L20 6",
    star:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    access:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    local:"M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 1 0 16 0V6M4 12a8 3 0 1 0 16 0",
    sharing:"M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 20v-2q0-4 7-4t7 4v2M16 4q6 3 0 8m2 3q4 1 4 5",
    chart:"M4 20V9M10 20V4M16 20V7M22 20v-7",timer:"M12 5a8 8 0 1 0 .01 0M10 2h4M12 2v3m6 2 2-2m-8 4v4l3 2",
    hide:"M3 3l18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q7 10 15 5m-8-7q-2 5 5 5",
    play:"M6 4l13 8-13 8Z",pause:"M8 5v14M16 5v14",stop:"M5 5h14v14H5z"
  };
  const glyph=(name,size=16,filled=false)=>`<svg class="symbol" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="${filled?"currentColor":"none"}"><path d="${paths[name]}"/></svg>`;
  const shield = glyph("shield",19);
  const btn = (key, label, cls = "", disabled = false, attr = "") =>
    `<button type="button" class="${cls}" data-do="${esc(key)}" ${disabled ? "disabled" : ""} ${attr}>${label}</button>`;
  const link = (key, label, disabled) => btn(key, label + glyph("right",13),"link",disabled);
  const switchBtn = (key, label, value, disabled = false) => value == null ? pending :
    btn(key, "<i></i>", "switch", disabled, `role="switch" aria-label="${esc(label)}" aria-checked="${!!value}"`);
  const option = (value, text, selected) =>
    `<option value="${esc(value)}" ${String(value) === String(selected) ? "selected" : ""}>${esc(text)}</option>`;
  const select = (key, label, entries, value, disabled = false) =>
    `<label class="field"><span>${label}</span><select data-field="${key}" ${disabled ? "disabled" : ""}>${entries.map(([k,v]) => option(k,v,value)).join("")}</select></label>`;
  const checkbox = (key, label, checked, disabled = false) =>
    `<label class="check"><input type="checkbox" data-field="${key}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}><span>${label}</span></label>`;
  const card = (title, content, action = "") => `<section><div class="head"><h3>${title}</h3>${action}</div>${content}</section>`;
  const row = (title, body, action = "") =>
    `<div class="row"><div class="grow"><strong>${title}</strong>${body ? `<small>${body}</small>` : ""}</div>${action}</div>`;
  const note = (body, cls = "") => `<p class="note ${cls}">${body}</p>`;
  const warning = body => note(body, "warn");
  const empty = text => `<p class="empty">${text}</p>`;
  const pill = text => `<span class="pill">${text}</span>`;
  const line = (...controls) => `<div class="line">${controls.join("")}</div>`;
  const hide = () => btn("hide", glyph("hide")+" "+t("紧急隐藏","Hide now"),"guard");
  const pausedText = () => s.paused ? t("恢复全局统计","Resume global counting") : t("暂停全部","Pause all");
  const rules = t("只在本机判断前台和必要的鼠标接收软件。不读取窗口内容、网址、文档或输入原文。", "Only the foreground and necessary mouse targets are identified locally. Window contents, URLs, documents and typed text are excluded.");
  const timing = t("前台停留和输入活跃分别累计。仅打开软件阅读也可能生成当天的记录。","Foreground and active time are counted separately. Reading without typing can create a daily record.");
  const release = t("未排除的输入可能计入全局、成长、键盘热力图和已授权共享。","Unexcluded activity can count toward overall statistics, progress, heatmaps and previously authorized sharing.");
  const retention = t("应用汇总只在本机保留，直到手动清理。不会进入好友榜、个人同步目录或分享卡。","App summaries stay on this device until you delete them. They never enter group scores, sync folders or share cards.");
  const pages = ["center","access","sharing","local"];
  const initState = ({page, id, metric, from, to, period}) => ({
    page, id, metric:metric || (page === "reverse" ? "left" : "keys"), from, to,
    kind:"0", history:false, offset:0, receiptId:null,
    ids:page==="compare" && id ? [id] : [], bucket:"day", cursor:null,
    period:period ?? (from && to ? "custom" : page==="compare" ? "d30" : "today"), q:"", category:"", mode:"", stars:false, reveal:false
  });
  let state = initState(options);
  let s = {}, stack = [], draft, message = "", receipt, busy = false, stopped = false, sequence = 0;
  let stale = false, needsRefresh = false, delay, returnFocus, lastSource;
  const box = document.createElement("div");
  box.className = "kmrp" + (options.dark ? " dark" : "");
  box.dataset.platform=options.platform || "mac";
  box.lang = options.en ? "en" : "zh-CN";
  const main = document.createElement("div");
  main.className = "view";
  main.tabIndex = -1;
  const popup = document.createElement("dialog");
  popup.setAttribute("aria-labelledby", "kmrp-heading");
  if (options.platform==="win") popup.className="task-dialog";
  box.append(main, popup);
  root.replaceChildren(box);

  const active = () => document.activeElement;
  const focusKey = el => el?.dataset.do || el?.dataset.field;
  // Never restore focus to a different app or group that moved into a removed row.
  function targetFor(key) {
    const [kind,i] = (key || "").split(":");
    if (kind==="wkApp") return s.apps?.[i]?.id;
    if (["detail","rule","favorite","resolve","delete","forget","excludeClean"].includes(kind)) return s.apps?.[i]?.id;
    if (kind==="ticket") return s.tickets?.[i]?.id;
    if (kind==="taskDelete") return s.receipt?.id;
    if (kind==="removeApp") return state.ids[Number(i)];
    if (kind==="previewGroup" || kind==="foldGroup" || kind==="moreGroup" || kind==="group") return s.groups?.[i]?.id;
  }
  function remember() {
    const el = active();
    return box.contains(el) ? {key:focusKey(el), target:targetFor(focusKey(el)), start:el.selectionStart, end:el.selectionEnd} : null;
  }
  function focusAt(info, fallback, scroll = false) {
    if (!info && !fallback) return;
    const scope = popup.open ? popup : main;
    // Resolve within the current surface, skipping hidden duplicate actions and clipped controls.
    const el = info?.key && [...scope.querySelectorAll("[data-do],[data-field]")].find(item =>
      focusKey(item) === info.key && (!info.target || targetFor(info.key)===info.target) && !item.disabled && item.getClientRects().length &&
      getComputedStyle(item).visibility === "visible" && !item.closest("[inert],[hidden]"));
    const target = el || fallback;
    if (!target) return;
    target.focus({preventScroll:true});
    if (el && info.start != null && el.setSelectionRange) el.setSelectionRange(info.start, info.end);
    if (scroll) target.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  const unreadable = () => ["storage","locked"].includes(s.fault);
  const unknown = () => unreadable() || ["identity","recovery"].includes(s.fault);
  const appRunning = () => s.enabled && !s.appPaused && !s.paused && !s.fault;
  const historyOnly = app => !s.enabled || app.mode < 2;
  const status = () => ({
    permission:t("系统输入不可用，已停止新增","Input permission unavailable · stopped"),
    storage:t("加密库不可用，已停止新增","Encrypted data unavailable · stopped"),
    identity:t("排除保护待核对，已停止新增","Exclusions need review · stopped"),
    recovery:t("授权待核对，已停止新增","Consent needs review · stopped"),
    reset:t("原排除规则已失效，恢复前请核对","Exclusions reset · review before resuming")
  })[s.fault] || (s.paused ? t("所有统计已暂停","All counting paused") :
    s.enabled ? s.appPaused ? t("应用暂停，全局仍统计","Apps paused · global on") : t("全局与应用统计中","Global and app stats on") :
    t("仅全局统计","Global counts only"));
  const pauseReasons = () => join(s.fault && s.paused && t("全局暂停","Global paused"),
    s.appPaused && (s.paused || s.fault) && t("应用暂停","Apps paused"),
    s.pauseUntil && t("定时至 ","Until ") + new Date(s.pauseUntil * 1000 + 8*3600000).toISOString().slice(5,16).replace("T"," ")+" UTC+8");
  const durationStatus = () => unknown() ? pending : s.duration ? appRunning() ? t("时长已开","Time on") :
    t("时长已授权 · 暂停累计","Time allowed · paused") : t("时长未开","Time off");
  const saved = () => unreadable() || s.rowCount == null ? pending : s.rowCount ?
    join(appsText(s.appCount), t(`${n(s.rowCount)} 条${s.enabled && !s.fault ? "汇总" : "历史可读"}`, `${n(s.rowCount)} daily records`)) :
    t("尚无汇总","No records");
  const countLabel = () => unknown() ? t("逐键与排除待核对","Review keys and exclusions") :
    join(t(`逐键 ${appsText(s.detailCount)}`, `Keys · ${appsText(s.detailCount)}`), t(`排除 ${appsText(s.excludedCount)}`, `Excluded · ${appsText(s.excludedCount)}`));
  const folderText = () => join(t("个人同步目录","Personal sync"),onOff(s.folder));
  const pauseNotice = () => s.fault || s.paused ?
    t("当前已停，恢复后按新范围累计。","Counting has stopped. New rules apply after resuming.") :
    s.appPaused ? t("全局立即变化，应用恢复后才累计。","Global changes apply now. App counting stays paused.") : "";
  const historyTag = app => historyOnly(app) ? pill(t("仅历史","History only")) : "";
  const localOnly = t("应用汇总仅存本机","App data stays here");
  function protectionWarning() {
    const action = s.wipePending!=null ? link("local",t("继续清理","Retry cleanup")) :
      s.fault === "permission" ? link("settings",t("检查权限","Check permission")) :
      s.fault ? btn("recover", t("核对并恢复","Review recovery")) :
      s.paused ? btn("pause",pausedText()) : s.enabled && s.appPaused ? btn("appPause",t("恢复应用统计","Resume apps")) : "";
    return action ? `<div class="notice">${join(status(),pauseReasons())}${action}</div>` : "";
  }

  // Keep each group's local intent, current identity and remote acknowledgement separate.
  const groups = () => Array.isArray(s.groups) ? s.groups : [];
  const pendingItems = g => g.privacy?.pending || [];
  const has = (g, kind) => pendingItems(g).some(item => item.kind === kind);
  const whole = g => has(g,"disable") || has(g,"leave");
  const authorized = g => g.sharing && !whole(g) && !g.privacy?.staleLeave;
  const confirmed = g => g.privacy?.identityVerified && g.privacy.remote;
  const canBase = g => !unknown() && authorized(g) && g.canSend!==false && confirmed(g)?.sharing === true && !g.offline &&
    !g.privacy.blocked && !g.privacy.sharingPaused && !g.privacy.unsaved && !needsProtection();
  const shares = {
    disable:{prop:"sharing",label:t("基础成绩","Basic scores"),retry:"retryDisable",enable:"enable"},
    disableChallenge:{prop:"challengeSharing",label:t("挑战成绩","Challenges"),retry:"retryChallenge",enable:"enableChallenge"},
    disablePlatform:{prop:"sharePlatform",label:t("平台标识","Platform"),retry:"retryPlatform",enable:"enablePlatform"},
    leave:{label:t("退出小组","Leave group"),retry:"retryLeave"}
  };
  function shareSummary() {
    if (!Array.isArray(s.groups)) return {text:t("好友榜待核对","Sharing unknown"), attention:""};
    const all = groups(), scope = all.filter(authorized);
    const blocked = scope.filter(g => g.privacy?.blocked).length;
    const paused = scope.filter(g => g.privacy?.sharingPaused).length;
    const waiting = all.filter(g => pendingItems(g).length);
    const items = sum(waiting.map(g => pendingItems(g).length));
    const check = all.filter(g => !confirmed(g) || g.privacy.staleLeave ||
      (["sharing","challengeSharing","sharePlatform"].some(k => confirmed(g)[k] == null)) ||
      (!g.sharing && confirmed(g)?.sharing && !whole(g))).length;
    const attention = join(items && t(`${waiting.length} 组 · ${items} 项待撤回`, `${waiting.length} groups · ${items} pending`),
      blocked && t(`${blocked} 组接续待核对`, `${blocked} need a new baseline`),
      check && t(`${check} 组待核对`, `${check} need review`),
      all.some(g=>g.privacy?.staleLeave) && t("退出未完成，本机已停发","Exit incomplete · stopped locally"),
      all.some(g=>g.privacy?.unsaved || g.privacy?.pauseUnsaved) && t("本次停发，设置未保存","Stopped · change not saved"),
      s.unconfirmedRemovals && t(`${s.unconfirmedRemovals} 组服务端删除未确认`, `${s.unconfirmedRemovals} remote removals unconfirmed`));
    const text = join(scope.length ? t(`好友榜 ${scope.length} 组已授权`, `${scope.length} groups allowed`) :
      items ? t("好友共享待撤回","Withdrawals pending") : check ? t("好友授权待核对","Group permissions unknown") : t("好友榜未共享","No groups sharing"),
      paused && t(`${paused} 组已暂停`,`${paused} paused`), blocked && t(`${blocked} 组停发`, `${blocked} stopped`), scope.some(g=>g.offline) && t("离线","Offline"));
    return {text, attention};
  }
  function summary(home) {
    const {text, attention} = shareSummary();
    const area = (key,label,value) => btn(key,`${glyph(key,18)}<span><strong>${label}</strong><small>${value}</small></span>${glyph("right",13)}`,"area");
    const headline = home ? `<div class="head"><h3>${shield}${t("隐私与安全","Privacy")}</h3>
      ${line(link("center",t("隐私中心","Privacy center")), btn("more",glyph("more"),"more",false,`aria-haspopup="menu" aria-label="${t("更多操作","More actions")}"`))}</div>
      <div class="fields">${[
        area("access", s.fault || s.paused || s.appPaused ? t("输入统计","Counting") : status(), join(countLabel(), durationStatus())),
        area("local",localOnly,saved()),
        area("sharing",text,folderText())
      ].join("")}</div>` :
      `<div class="head"><div class="line">${shield}<div class="grow"><strong>${status()}</strong>
        <small>${join(countLabel(),durationStatus(),pauseReasons())}</small></div></div>
        ${s.wipePending!=null ? link("health",t("继续清理","Retry cleanup")) :
          s.fault==="permission" ? link("settings",t("检查权限","Check permission")) :
          s.fault ? btn("recover",t("核对保护","Review protection"),"primary") : btn("pause",pausedText())}</div>`;
    return `<section class="summary ${home ? "home" : s.paused || s.fault ? "attention" : "healthy"} ${home && s.compact ? "compact" : ""}">
      ${headline}
      ${!unknown() && ["running","held"].includes(s.taskStatus) ? link("tasks",glyph("timer")+" "+(s.taskStatus==="running" ?
          t("秒表计时中","Stopwatch running") : t("秒表已暂停","Stopwatch paused"))) : ""}
      ${!s.enabled && s.excludedCount && !unknown() ? note(t("应用统计已关，仍为排除判断前台和鼠标接收软件。不读取窗口内容、输入原文、网址或文档。","App stats off. Foreground and mouse targets are still identified for exclusions. No window contents, typed text, URLs or documents are read.")) : ""}
      ${home ? protectionWarning() : ""}
      ${attention ? `<div class="notice">${attention}${link("pendingInfo",t("处理待办","Review sharing"))}</div>` : ""}
      </section>`;
  }
  function overview() {
    const toggle = (key,label,desc,value,disabled) =>
      row(label,desc,switchBtn(key,label,value,disabled || (needsProtection() && ["enable","duration","globalShort","appPause"].includes(key))));
    const allowed = !unknown();
    const settings = toggle("enable",t("按应用统计","Count by app"),t("按天汇总键鼠总量，逐键和组合另行授权。","Daily totals. Keys and shortcuts require separate approval."),allowed ? s.enabled : null) +
      toggle("duration",t("按软件统计时长","Measure time"),timing,allowed ? s.duration : null,!s.enabled) +
      toggle("appPause",t("仅暂停应用统计","Pause app counting"),t("暂停应用和时长，完全排除始终有效。","Pause app totals and time. Exclusions stay in effect."),allowed ? s.appPaused : null,!s.enabled) +
      toggle("globalShort",t("全局快捷键统计","Global shortcuts"),allowed ?
        t(`关闭将撤销 ${appsText(s.shortcutCount)}应用的组合授权，逐键不受影响。`, `Turning off also revokes shortcut consent for ${appsText(s.shortcutCount)}. Per-key counts stay on.`) :
        t("待核对，可先停止组合统计。","Review required. You can stop shortcuts now."),allowed ? s.globalShort : null) +
      (unknown() ? btn("stopShort",t("先停止快捷键统计","Stop shortcuts")) : "");
    return summary(false) +
      card(t("统计范围","Counting"),settings,link("manage",t("管理应用权限","Manage apps"))) +
      card(t("保存与共享","Storage and sharing"),
        row(t("本机应用记录","Local app records"),join(saved(),t("手动清理","Manual cleanup")),link("health",t("查看数据","View data"))) +
        row(t("好友榜共享","Group sharing"),shareSummary().text,link("sharingList",t("管理共享","Manage sharing"))) +
        row(t("个人同步目录","Personal sync folder"),join(onOff(s.folder),t("不含应用与任务数据","Excludes app and task data")),link("settings",t("前往设置","Settings")))) +
      card(t("屏幕与快捷操作","Screen and controls"),
        row(t("首页匿名显示","Anonymous home ranking"),t("每次离开首页都会重新隐藏应用名称。","Leaving home always hides names again."),`<small>${t("始终开启","Always on")}</small>`) +
        toggle("compact",t("紧凑隐私栏","Compact privacy bar"),t("仅调整布局，警告仍然显示。","Warnings stay visible."),s.compact) +
        toggle("hotkey",t("紧急隐藏快捷键","Emergency hide shortcut"),"Alt / Option + Shift + H",s.hotkey)) +
      card(t("不会记录的内容","Never recorded"),note(t("输入原文、按键顺序、逐次时间、窗口标题、网址、剪贴板与坐标轨迹。","Typed text, key sequences, individual timestamps, window titles, URLs, clipboard contents and pointer paths.")) + rules + note(retention));
  }

  const dateAt = (day, delta) => new Date(Date.parse(day+"T00:00:00Z") + 86400000*delta).toISOString().slice(0,10);
  const validDates = (from,to) => !!from && !!to && from <= to && to <= s.today;
  function calendarRange(today) {
    const month = today.slice(0,7), year = today.slice(0,4);
    const monday = dateAt(today,-((new Date(today+"T00:00:00Z").getUTCDay()+6)%7));
    const yesterday = dateAt(today,-1);
    return {
      d7:[dateAt(today,-6),today], d30:[dateAt(today,-29),today],
      d90:[dateAt(today,-89),today], d365:[dateAt(today,-364),today],
      today:[today,today], yesterday:[yesterday,yesterday], week:[monday,today],
      lastWeek:[dateAt(monday,-7),dateAt(monday,-1)], month:[month+"-01",today],
      year:[year+"-01-01",today]
    }[state.period];
  }
  function setRange() {
    const range = state.period==="all" ? [span(s.apps)[0],s.today] : calendarRange(s.today);
    if (range) [state.from,state.to] = range;
  }
  function span(apps) {
    const dates = (apps || []).flatMap(app => records(app).map(r=>r.date)).sort();
    return [dates[0] || s.today,dates[dates.length-1] || s.today];
  }
  function dateInputs(from,to) {
    const input = (key,label,value) => `<label class="field">${label}<input type="date" data-field="${key}" value="${esc(value)}" max="${s.today}"></label>`;
    return input("from",t("开始","From"),from) + input("to",t("结束","To"),to);
  }
  function periodPicker() {
    return line(select("period",t("北京日期","Beijing date"),[
      ["today",t("今日","Today")],["yesterday",t("昨日","Yesterday")],["week",t("本周","This week")],
      ["lastWeek",t("上周","Last week")],["month",t("本月","This month")],["year",t("今年","This year")],
      ["all",t("全部","All")],["custom",t("自定义","Custom")]
    ],state.period),state.period === "custom" ? dateInputs(state.from,state.to) :
      `<small>${join(state.from,state.from!==state.to && state.to, state.to===s.today && appRunning() && t("今日累计中","Still counting today"))}</small>`);
  }
  const rangeRows = app => records(app).filter(r=>r.date>=state.from && r.date<=state.to);
  function count(rows, metric) {
    const values = rows.map(r=>metric === "clicks" ? r.left+r.right+r.middle :
      metric.startsWith("key:") ? r.keyCounts?.[metric.slice(4)] : r[metric]).filter(Number.isFinite);
    return values.length ? sum(values) : null;
  }
  function ranked(metric) {
    const result = [];
    for (const [idx,app] of (s.apps || []).entries()) {
      if (metric.startsWith("key:") && app.mode!==3) continue;
      const rows = rangeRows(app);
      if (!rows.length) continue;
      result.push({app,idx,rows,value:count(rows,metric)});
    }
    result.sort((a,b)=>(b.value || 0)-(a.value || 0));
    const total = sum(result.map(r=>r.value || 0));
    result.forEach((r,i)=>{
      r.rank = r.value>0 ? result[i-1]?.value===r.value ? result[i-1].rank : i+1 : null;
      r.share = !total ? t("暂无可计算数据","No total") : r.value == null ? missing : n(100*r.value/total)+"%";
    });
    return {result, total};
  }
  function trend(item) {
    if (state.period!=="today" || !item.value) return "";
    const prev = records(item.app).find(r=>r.date===dateAt(s.today,-1));
    if (!prev) return "";
    const previous = count([prev],state.metric);
    if (prev.partial !== false || item.rows[0].partial !== false) return t("部分记录","Partial");
    if (!previous) return "";
    const delta = item.value-previous;
    return t("较昨日 ","vs yesterday ")+(delta ? (delta>0?"+":"")+n(delta/previous*100)+"%" : t("持平","unchanged"));
  }
  const metricLabel = key => metrics[key] || esc(key.slice(4));
  function meter(value,max) {
    return `<span class="meter"><i style="width:${max ? (value || 0)*100/max : 0}%"></i></span>`;
  }
  function home() {
    if (needsProtection()) return summary(true) + card(t("今日应用排行","Today by app"),empty(t("保护状态待核对，暂不展示排行","Ranking hidden until protection is verified")));
    const {result} = ranked(state.metric), active = result.filter(r=>r.rank);
    const title = !s.enabled && result.length ? t("今日历史排行 · 已停止新增","Today’s history · stopped") :
      join(t("今日应用排行","Today by app"),s.enabled && !appRunning() && t("已暂停","Paused"));
    const list = active.slice(0,5).map(({app,value},i) => {
      const label = state.reveal && app.name ? esc(app.name) : t("应用 ","App ") + String(i+1).padStart(2,"0");
      return btn("rank:"+i,`<strong>${label} ${historyTag(app)}</strong>${meter(value,active[0].value)}<b>${format(state.metric,value)}</b>`,"rank");
    }).join("");
    const tabs = `<div class="tabs">${["keys","clicks","meters"].map(k=>btn("metric:"+k,metrics[k],"",false,`aria-pressed="${k===state.metric}"`)).join("")}</div>`;
    return summary(true) + card(glyph("chart")+title,
      `<div class="ranks">${list || empty(result.length ? t("今天此项暂无正值","No activity for this metric") :
        s.enabled ? t("今天暂无记录","No records today") : t("按应用统计未开启","App stats are off"))}</div>` +
      `<div class="head rank-footer"><small>${t(`${metricLabel(state.metric)}有值 ${active.length} 款 · 今日有记录 ${result.length} 款`,`${active.length} with activity · ${result.length} recorded today`)}<br>${t("临时显名只限当前排行，离开即隐藏。详情与列表显示名称。","Names are temporary here. Details and lists show names.")}</small>
      <div class="line">${active.length ? btn("reveal",state.reveal?t("隐藏名称","Hide names"):t("临时显示名称","Show names"),"link",false,`aria-pressed="${state.reveal}"`) : ""}${result.length || s.rowCount || s.enabled ? link("wkGo:changes",t("变化分析","Changes"))+link("apps",t("查看全部","View all")) : link("access",t("了解并开启","Learn more"))}</div></div>`,tabs);
  }

  const filters = () => {
    const categories = [...new Set((s.apps || []).map(a=>a.category).filter(Boolean))];
    return line(`<label class="field">${t("搜索","Search")}<input type="search" autocomplete="off" spellcheck="false" data-field="q" value="${esc(state.q)}" placeholder="${t("应用名称","App name")}"></label>`,
      select("mode",t("权限","Permission"),[["",t("全部","All")],...Object.entries(modeLabels)],state.mode),
      select("category",t("分类","Category"),[["",t("全部","All")],...categories.map(k=>[k,k])],state.category),
      checkbox("stars",t("仅收藏","Favorites"),state.stars));
  };
  const matches = app => (!state.q || app.name.toLowerCase().includes(state.q.toLowerCase())) &&
    (!state.mode || String(app.mode)===state.mode) && (!state.category || app.category===state.category) && (!state.stars || app.star);
  const appLabel = app => join(app.star && glyph("star",14,true),esc(app.name),esc(app.category));
  const modeInfo = app => unknown() ? pending : join(modeLabels[app.mode],app.short && t("快捷键","Shortcuts"));
  // The host owns time, counts and persistence. This clock interpolates only
  // the visible digits between native snapshots. It never writes elapsed time.
  let clockBase=0, clockTick;
  const kinds=[t("专注","Focus"),t("编程","Coding"),t("写作","Writing"),t("设计","Design"),
    t("学习","Study"),t("会议","Meeting"),t("游戏","Gaming"),t("其他","Other")];
  const taskLabel=item=>`${kinds[item.kind] || kinds[7]}${item.number!=null?" #"+n(item.number):""}`;
  const taskDate=item=>join(esc(item.day),item.end && item.end!==item.day && "→ "+esc(item.end));
  function watchTime(seconds) {
    const value=Math.floor(Math.max(0,seconds));
    return [Math.floor(value/3600),Math.floor(value/60)%60,value%60].map(x=>String(x).padStart(2,"0")).join(":");
  }
  function drawClock() {
    if (stopped || state.page!=="tasks" || document.hidden || !s.timing || !s.draftTask) return;
    const elapsed=(performance.now()-clockBase)/1000;
    const node=main.querySelector(".watch-time");
    if (!node) return;
    const seconds=s.draftTask.seconds+elapsed;
    node.textContent=watchTime(seconds);
    main.querySelector(".sweep")?.setAttribute("stroke-dasharray",Math.floor(seconds)%60+" 60");
    if (elapsed>=5 && !busy) { void refresh(); return; }
    clockTick=setTimeout(drawClock,Math.ceil(1000-((s.draftTask.seconds+elapsed)%1)*1000)+5);
  }
  const taskPeriods=[["all",t("全部","All")],["today",t("今天","Today")],["week",t("本周","This week")],
    ["month",t("本月","This month")],["custom",t("自定义","Custom")]];
  const taskLengths=[t("不限时长","Any duration"),t("不足 15 分钟","Under 15 min"),t("15 至不足 30 分钟","15 to <30 min"),
    t("30 至不足 60 分钟","30 to <60 min"),t("60 分钟及以上","60 min and over")];
  const kindColors=["#16857a","#3577ea","#cc691b","#9458cf","#39914b","#bc486d","#9d7042","#64748b"];
  const kindIcon=["focus","code","write","design","study","meeting","game","more"];
  Object.assign(paths,{
    focus:"M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
    code:"m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18",write:"M3 21h18M4 16 17 3l4 4L8 20H4zm10-10 4 4",
    design:"M3 8l4-5h10l4 5-9 13zM3 8h18m-9 13L9 8l3-5 3 5z",study:"M12 6Q7 3 3 5v14q5-2 9 1 4-3 9-1V5q-4-2-9 1v14",
    meeting:"M2 20v-2q0-5 8-5t8 5v2M6 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0m11-4q6 4 0 8m1 3q4 0 4 6",
    game:"M8 6h8q4 0 5 6l1 6q-2 4-6-2H8q-4 6-6 2l1-6q1-6 5-6M6 11h5m-2.5-2.5v5M16 11h1m1 2h1",
    compare:"M3 7h18l-4-4m4 14H3l4 4",filter:"M3 7h6m4 0h8M3 17h11m4 0h3M9 5h4v4H9zm5 10h4v4h-4z",
    repeat:"M4 10a8 8 0 1 1 2 8M4 4v6h6",flag:"M5 22V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0"
  });
  const taskKind=(k,label=kinds[k])=>`<span class="tr-kind" style="--kind:${kindColors[k]}">${glyph(kindIcon[k],16)}${label}</span>`;
  const duration=x=>x>0&&x<1?t("不足 1 秒","&lt;1 s"):watchTime(x);
  const taskTotal=()=>s.taskSummary?.count??s.taskCount??0;
  const initialFilter=(period="all")=>({period,cats:[],len:0,longest:false,segment:0});
  const selection=()=>state.chosen||[];
  const criteria=()=>state.taskFilter||initialFilter();
  function taskRequest(request) {
    const op=request.op;
    if (op==="finish") return {receiptId:request.id,offset:0};
    if (op==="repeat"||(!state.history&&!state.review&&!state.receiptId)) return {timerOnly:true};
    const q={taskFilter:criteria(),offset:state.offset};
    if (state.comparing && op!=="delete") q.taskIds=selection().map(x=>x.id);
    if (op==="delete") {
      if (!state.comparing && (s.nextTicket||s.previousTicket)) q.receiptId=s.nextTicket||s.previousTicket;
    } else if (state.receiptId) q.receiptId=state.receiptId;
    return q;
  }
  function readTask(focus={scroll:0}) {
    lastSource=focus;
    clearTimeout(clockTick);
    s={}; render();void refresh();
  }
  function taskTab(index) {
    if (state.pick && selection().length && index!==1) return open("taskSwitch",{tab:index});
    if (state.history && index===1 || state.review && index===2) return;
    while(stack.at(-1)?.state.page==="tasks") stack.pop();
    state={...initState({page:"tasks"}),history:index===1,review:index===2,kind:state.kind,
      taskFilter:initialFilter(index===2?"week":"all")};
    readTask({key:"taskTab:"+index,scroll:0});
  }
  function drillTask(patch,pick=false) {
    stack.push({state,...remember(),scroll:scrollHost().scrollTop});
    state={...state,review:false,history:true,pick,chosen:[],offset:0,taskFilter:{...criteria(),...patch,segment:0}};
    readTask();
  }
  function filterTasks(patch,key,confirmed=false) {
    const next={...criteria(),...patch};
    if (JSON.stringify(next)===JSON.stringify(criteria())) return;
    if (!confirmed && selection().length) return open("taskSwitch",{patch,key});
    Object.assign(state,{taskFilter:{...next,segment:0},offset:0,chosen:[],baseline:null});
    readTask({key,scroll:0});
  }
  function taskBack() {
    if (state.receiptId) return loadTicket(null,state.offset);
    if (state.comparing) {
      state.comparing=false;
      return readTask(state.selectionSource);
    }
    navigate("back");
  }
  function taskFilterControls(a) {
    const f=criteria(), summary=join(...f.cats.map(i=>kinds[i]),f.len&&taskLengths[f.len],f.longest&&t("最长任务","Longest tasks"));
    const count=taskTotal(), range=a?join(esc(a.from),a.to!==a.from&&esc(a.to)):esc(s.today);
    const any=summary||f.period!=="all";
    const controls=line(select("taskPeriod",t("结算日","End date"),taskPeriods,f.period),
      btn("taskDates",range,"link"),btn("taskFilters",glyph("filter")+" "+(summary||t("筛选","Filter"))),
      any?btn("taskReset",t("清除筛选","Clear filters"),"link"):"");
    const compare=btn("taskPick",state.pick?t("退出多选","Exit selection"):glyph("compare")+" "+t("对比结算单","Compare receipts"),
      state.pick?"":"primary",!state.pick&&count<2);
    return `<div class="head tr-tools">${controls}${compare}</div>`+
      line(`<small>${glyph("shield",14)} ${t("仅本机 · 按北京结算日","Local · Beijing end date")}${["today","week","month"].includes(f.period)?t(" · 截至今天"," · Through today"):""}</small>`,
      count<2?note(t("至少需要 2 张结算单，请调整筛选或完成新任务。","At least 2 receipts required. Adjust filters or finish a task.")):"",
      s.draftTask?link("taskTab:0",s.timing?t("计时中 · 未计入汇总","Running · Excluded from totals"):t("已暂停 · 未计入汇总","Paused · Excluded from totals")):"");
  }
  function reviewTasks(a) {
    const groups=[...a.groups].sort((x,y)=>y.seconds-x.seconds||x.k-y.k);
    const percent=g=>a.seconds?(100*g.seconds/a.seconds).toFixed(1)+"%":"—";
    const tile=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`;
    const summary=`<div class="tr-numbers">${tile(t("完成任务","Tasks"),n(a.count))}${tile(t("累计净计时","Net time"),duration(a.seconds))}
      ${tile(metrics.keys,n(a.keys))}${tile(metrics.clicks,n(a.clicks))}</div>`;
    const byCount=state.taskMetric==="count", series=a.trend, value=p=>byCount?p.count:p.time;
    const max=Math.max(1,...series.map(value)),dense=series.length>7;
    const bars=series.map((p,i)=>{
      const label=esc(p.date)+" · "+(byCount?t(p.count+" 份留存",p.count+" saved"):duration(p.time));
      const tag=byCount?p.count:!p.time?"0":p.time<60?t("不足1分","&lt;1m"):Math.floor(p.time/60)+t("分","m");
      return btn("taskDay:"+i,`<b>${dense?"":tag}</b><i style="height:${Math.max(1,value(p)*109/max)}px"></i>
        <small>${!dense||i%Math.ceil(series.length/5)===0?esc(p.date.slice(dense?-2:-5)):""}</small>`,"",false,`aria-label="${label}" title="${label}"`);
    }).join("");
    const trend=`<div><div class="head"><h3>${t("每日趋势","Daily trend")}</h3><div class="tabs">${[t("净时长","Time"),t("完成数","Tasks")].map((x,i)=>btn("taskMetric:"+i,x,"",false,`aria-pressed="${!!i===byCount}"`)).join("")}</div></div>
      <div class="tr-plot ${dense?"dense":""}">${bars}</div>
      <small class="tr-hint">${t("点日期查看结算单","Select a day to see receipts")}</small>
      ${a.segments>1?line(btn("taskSeg:1",t("更早","Earlier"),"",a.segment+1>=a.segments),`<small>${esc(series[0].date)} – ${esc(series.at(-1).date)}</small>`,btn("taskSeg:-1",t("更近","Later"),"",!a.segment)):""}</div>`;
    let pos=0;
    const arcs=(a.seconds?groups:[]).map(g=>{
      const start=pos;pos+=g.seconds*100/a.seconds;
      return kindColors[g.k]+" "+start+"% "+pos+"%";
    });
    const distribution=`<div><h3>${t("分类时长占比","Time by category")}</h3>${a.seconds?`<div class="tr-shares"><div class="tr-ring" style="background:conic-gradient(${arcs.join(",")})" aria-hidden="true"><b>${groups.length}<small>${t("任务类别","Categories")}</small></b></div>
      <div>${groups.map(g=>btn("taskClass:"+g.k,taskKind(g.k)+"<b>"+percent(g)+"</b>","link")).join("")}</div></div>`:empty(t("总时长为零，无法计算占比。","No shares for zero total time."))}</div>`;
    const labels=[t("类别","Category"),t("完成数","Count"),t("净时长","Time"),t("时长占比","Share"),t("单次平均","Average"),t("最长","Longest"),t("按键","Keys"),t("点击","Clicks")];
    const ledger=groups.map(g=>{
      const values=[taskKind(g.k),n(g.count),duration(g.seconds),percent(g),duration(g.seconds/g.count),duration(g.longest),n(g.keys),n(g.clicks)];
      return btn("taskRow:"+g.k,values.map((x,i)=>`<span>${i?`<small>${labels[i]}</small>`:""}${x}</span>`).join("")+glyph("right",13),"tr-ledger");
    }).join("");
    const longest=join(t("最长任务","Longest task"),duration(a.longest),a.ties>1&&t(a.ties+" 份并列",a.ties+" tied"));
    return `<section>${summary}<div class="tr-charts">${trend}${distribution}</div></section>`+
      card(t("分类汇总","Category breakdown"),`<div class="tr-ledger tr-labels">${labels.map(l=>"<span>"+l+"</span>").join("")}</div>`+ledger+
        line(`<small>${t("单次平均","Average")} ${duration(a.seconds/a.count)}</small>`,link("taskLongest",longest)),
        link("taskAll",t("查看这 "+n(a.count)+" 张结算单","View "+n(a.count)+" receipts")))+
      note(t("按全部匹配的净时长计算占比，四舍五入后合计可能不等于 100%。跨日只计一次，净计时包含空闲。","Shares use all matching time and may not add to 100% after rounding. Overnight tasks count once. Net time includes idle time."));
  }
  function taskList() {
    const count=taskTotal(), chosen=selection(), page=state.offset;
    const list=(s.tickets||[]).map((r,i)=>{
      const checked=chosen.some(x=>x.id===r.id);
      return btn("ticket:"+i,taskKind(r.kind,taskLabel(r))+`<small>${join(esc(r.end||r.day),r.end&&r.end!==r.day&&t("跨日","Overnight"),r.interrupted&&t("曾中断","Interrupted"))}</small><b>${duration(r.seconds)}</b><small>${join(t(n(r.keys)+" 键",n(r.keys)+" keys"),t(n(r.clicks)+" 次点击",n(r.clicks)+" clicks"))}</small>`+
        (state.pick?`<span class="tr-mark">${checked?glyph("checkmark",14):""}</span>`:glyph("right",14)),"tr-record",state.pick&&!checked&&chosen.length>=4,state.pick?`aria-pressed="${checked}"`:"");
    }).join("");
    const pager=count>10?line(btn("tickets:"+Math.max(0,page-10),t("上一页","Previous"),"",!page),
      `<small>${page/10+1} / ${Math.ceil(count/10)}</small>`,btn("tickets:"+(page+10),t("下一页","Next"),"",page+10>=count)):"";
    const footer=state.pick?`<section class="tr-pick"><div class="head">${line("<b>"+t("已选 ","Selected ")+chosen.length+"/4</b>",
      ...chosen.map((r,i)=>btn("taskDrop:"+i,taskLabel(r)+glyph("close",13),"",false,`aria-label="${t("移除 ","Remove ")+taskLabel(r)}"`)),
      "<small>"+(chosen.length===4?t("已达上限，先取消一份","Deselect a receipt first"):t("可跨页选择，首张为默认基准","Pick across pages. First is baseline."))+"</small>")}
      ${btn("taskCompare",t("开始对比","Compare"),"primary",chosen.length<2)}</div></section>`:"";
    return card(join(t("任务记录","History"),n(count)+" / "+n(s.taskCount)),list+pager,
      btn("task:clear",count===s.taskCount?t("清空全部结算单","Clear all receipts"):t("清空全部结算单（含未显示项）","Clear all, including hidden receipts"),"danger",state.pick||!s.available))+footer;
  }
  function compareTickets() {
    const rows=s.taskCompare;
    if(!rows?.length) return empty(t("选择已失效，请重新选择。","Selection expired. Select again."));
    const base=rows.find(x=>x.id===state.baseline)||rows[0];
    const fields=["seconds","pauses","keys","clicks","left","middle","right","meters","notches","scroll","keyRate","clickRate"];
    const labels={...metrics,seconds:t("净时长","Net time"),pauses:t("暂停次数","Pauses"),keyRate:t("按键 / 分钟","Keys / min"),clickRate:t("点击 / 分钟","Clicks / min")};
    const value=(r,k)=>k.endsWith("Rate")?r.seconds<1?null:r[k==="keyRate"?"keys":"clicks"]*60/r.seconds:r[k];
    const fmt=new Intl.NumberFormat(options.en?"en":"zh-CN",{maximumFractionDigits:1});
    const amount=(k,x)=>x==null?"—":k==="seconds"?duration(x):joinUnit(fmt.format(x),units[k]);
    function joinUnit(x,u){return u?x+" "+u:x}
    function delta(r,k) {
      if (r===base) return t("基准","Baseline");
      const x=value(r,k),y=value(base,k);
      if (x==null||y==null) return t("不可比","N/A");
      if (x===y) return t("相同","Equal");
      const d=Math.abs(x-y);
      if (k!=="seconds" && d<0.1) return joinUnit(x>y?t("增加不足 0.1","Up by &lt;0.1"):t("减少不足 0.1","Down by &lt;0.1"),units[k]);
      return (x>y?"+":"−")+amount(k,d);
    }
    const cell=(r,k)=>`<div class="tr-value ${r===base?"tr-base":""}"><b>${amount(k,value(r,k))}</b><small>${delta(r,k)}</small></div>`;
    const head=rows.map((r,i)=>`<div class="tr-title ${r===base?"tr-base":""}">${link("taskView:"+i,taskKind(r.kind,taskLabel(r)))}<small>${taskDate(r)}</small>
      <small>${r.interrupted?t("曾中断","Interrupted"):t("无中断标记","No interruption flag")}</small>
      ${r===base?pill(glyph("flag",13)+t("当前基准","Baseline")):btn("taskBase:"+i,t("设为基准","Set baseline"),"link")}</div>`).join("");
    const wide=fields.map(k=>`<div>${labels[k]}</div>`+rows.map(r=>cell(r,k)).join("")).join("");
    const order=[base,...rows.filter(r=>r!==base)];
    const narrow=fields.map(k=>`<h3>${labels[k]}</h3>`+order.map(r=>`<div class="head ${r===base?"tr-base":""}"><span>${taskLabel(r)} ${r===base?glyph("flag",13):""}</span>${cell(r,k)}</div>`).join("")).join("");
    return line(btn("taskEdit",glyph("left")+t("调整选择","Edit selection")),select("taskBasis",t("对比基准","Baseline"),rows.map((r,i)=>[i,taskLabel(r)]),rows.indexOf(base)))+
      note(t("差值为各项减去基准。点类别查看原单。日期按北京时间，正负不代表优劣。","Each value minus baseline. Select a category for its receipt. Beijing dates. Signs do not rate performance."))+
      `<section class="tr-compare" style="--cols:${rows.length}"><div class="tr-wide"><div class="tr-title">${t("结算单对比","Compare receipts")}</div>${head}${wide}</div><div class="tr-narrow">${head}${narrow}</div></section>`+
      note(t("不足 1 秒不计算频率。暂停次数包括已记录的保护中断。","No rates below one second. Pauses include recorded interruptions."));
  }

  function loadTicket(id,offset) {
    clearTimeout(clockTick);
    if (id && !state.receiptId) state.ticketSource={...remember(),scroll:scrollHost().scrollTop};
    if (id && state.receiptId && !state.comparing) state.ticketSource={target:id};
    state.receiptId=id; state.offset=offset; state.history=true;
    lastSource=!id && state.ticketSource || {scroll:0};
    if (!id) state.ticketSource=null;
    s={}; render(); void refresh();
  }
  function taskNumbers(item,full) {
    const tile=(metric,v)=>`<div><small>${metrics[metric]}</small><b>${format(metric,v)}</b></div>`;
    const rate=(metric,value)=>`<div><small>${metrics[metric]}${t(" / 分钟"," / min")}</small><b>${
      item.seconds>=1 ? n(value*60/item.seconds) : "—"}</b></div>`;
    return `<div class="watch-numbers">${["keys","clicks","meters","notches"].map(k=>tile(k,item[k])).join("")}${
      full ? ["left","middle","right","scroll"].map(k=>tile(k,item[k])).join("")+
        rate("keys",item.keys)+rate("clicks",item.clicks) : ""}</div>`;
  }
  function tasks() {
    if (needsProtection()) return protectionWarning();
    if (s.taskError || s.taskCount==null && !s.draftTask) return warning(t("无法核对结算单，已收起汇总。","Could not verify receipts. Totals hidden."))+line(btn("taskRetry",reviewAgain));
    const item=s.draftTask, running=!!s.timing, saved=s.receipt;
    if (state.comparing && !saved) return compareTickets();
    const boundary=t("仅统计有效的全局输入，完全排除的软件和本应用在前台时不计键鼠。计时包含阅读和空闲，暂停时间扣除。",
      "Uses eligible global input. Excluded apps and this app in the foreground do not add input. Time includes reading and idle time, excluding pauses.");
    if (saved) {
      const interrupted=saved.interrupted ? warning(t("任务曾因保护或退出中断，仅结算已保存的进度。","Interrupted. Only recorded progress is included.")) : "";
      return card(t("任务结算单","Task receipt"),
        `<div class="ticket"><div class="head"><h3>${taskLabel(saved)}</h3><small>${taskDate(saved)} · ${t("北京时间","Beijing time")}</small></div>
        <div class="ticket-time">${duration(saved.seconds)}</div>
        <small>${join(t("净计时","Elapsed"),t(`暂停 ${n(saved.pauses)} 次`,`${n(saved.pauses)} pauses`),
          saved.seconds<1 && t("不足 1 秒，不计算频率","Under 1 second. Rates omitted."))}</small>
        ${taskNumbers(saved,true)}</div>`+interrupted+note(boundary)+
        (s.ticketTotal?line(btn("taskPrev",t("上一条","Previous"),"",!s.previousTicket),n(s.ticketPosition+1)+" / "+n(s.ticketTotal),
          btn("taskNext",t("下一条","Next"),"",!s.nextTicket)):"")+
        line(btn("tickets:"+state.offset,state.comparing?t("返回对比","Back to comparison"):t("返回任务记录","All tasks")),
          item?link("taskTab:0",t("查看当前任务","Current task")):btn("task:repeat",glyph("repeat")+t("再来一次","Repeat task"),"primary",!s.available),
          btn("taskDelete",t("删除结算单","Delete receipt"),"danger",!s.available)),
        `<span class="trend-local">${t("已加密保存 · 仅本机","Encrypted · Local only")}</span>`);
    }
    const tabs=`<div class="tabs task-tabs">${[t("计时","Timer"),t("任务记录","Task history"),t("复盘","Review")].map((text,i)=>
      btn("taskTab:"+i,text,"",false,`aria-pressed="${i===(state.review?2:Number(state.history))}"`)).join("")}</div>`;
    if (state.review || state.history) {
      const a=s.taskSummary;
      const tools=tabs+(!s.available?note(t("当前仅可查看。恢复全局输入后可修改结算单。","Read only. Restore monitoring to edit receipts.")):"")+taskFilterControls(a);
      if (!taskTotal()) return tools+(s.taskCount?
        empty(t("没有匹配的结算单","No matching receipts"))+btn("taskReset",t("清除筛选","Clear filters"),"primary"):
        empty(t("还没有结算单","No receipts yet"))+link("taskTab:0",t("去计时","Start a task")));
      return tools+(state.review?(a?reviewTasks(a):warning(t("汇总不可用","Totals unavailable"))):taskList());
    }
    const pinned=i=>!!(s.taskFavorites & (1<<i));
    const choices=kinds.map((v,i)=>[i,(pinned(i)?t("常用 · ","Favorite · "):"")+v]).sort(([a],[b])=>Number(pinned(b))-Number(pinned(a)));
    const controls=item ?
      line(running ? btn("task:pause",glyph("pause")+" "+t("暂停计时","Pause timer"),"primary") :
          btn("task:resume",glyph("play")+" "+t("继续计时","Resume timer"),"primary",!s.available||item.day>s.today),
        btn("task:finish",glyph("stop")+" "+t("结束并结算","Finish & save"),"",!s.available||item.day>s.today),
        !running ? btn("task:discard",t("放弃","Discard"),"danger",!s.available) : "") :
      line(select("kind",t("任务类别","Task"),choices,state.kind),
        btn("taskFavorites",glyph("star")+t("常用类别","Favorites"),"link",!s.available),
        btn("task:start",glyph("play")+" "+t("开始计时","Start timer"),"primary",!s.available));
    const label=running?t("计时中","Running"):item?t("已暂停","Paused"):t("准备开始","Ready");
    const time=item?.seconds || 0;
    const dial=`<div class="dial"><svg viewBox="0 0 240 240" aria-hidden="true">
        <g fill="none" transform="rotate(-90 120 120)">
          <circle cx="120" cy="120" r="111" stroke="var(--line)" stroke-width="8"/>
          <circle class="sweep" cx="120" cy="120" r="111" pathLength="60" stroke-linecap="round" stroke="var(--accent)" stroke-width="8" stroke-dasharray="${Math.floor(time)%60} 60"/>
          <circle cx="120" cy="120" r="97" pathLength="60" stroke="var(--muted)" opacity=".56" stroke-width="4" stroke-dasharray=".14 .86"/>
          <circle cx="120" cy="120" r="94" pathLength="60" stroke="var(--link)" stroke-width="10" stroke-dasharray=".17 4.83"/>
        </g></svg>
        <div><strong>${label}</strong><div class="watch-time" role="timer">${watchTime(time)}</div>
        <small>${item?join(taskLabel(item),esc(item.day)):t("当前任务","Current task")}</small></div></div>`;
    const guidance=!s.available?warning(join(status(),t("恢复全局输入后，可手动开始或继续。","Restore input first, then start or resume.")))+
      (s.fault==="permission"?link("settings",t("检查权限","Check permission")):s.paused?btn("pause",pausedText()):""):"";
    const info=note(t("本机加密保存。异常退出可能丢失最后几秒。锁屏、隐藏或全局暂停后须手动继续。任务不进入同步、分享或导出。",
      "Saved locally with encryption. A crash may lose the last few seconds. Resume manually after lock, hide or a global pause. Never synced, shared or exported."));
    const rollback=item?.day>s.today?warning(t("系统日期早于开始日，已保留任务。请校正日期后手动重试。","Date precedes the start. Draft kept. Correct the date and try again.")):"";
    return tabs+rollback+`<div class="clock-layout"><section class="watch">${dial}${controls}</section>
      <div>${guidance}${item?.interrupted?warning(t("任务曾中断，保留已保存的进度。","Interrupted. Saved progress retained.")):""}
      ${card(glyph("chart")+t("本次统计","This task"),taskNumbers(item||{keys:0,clicks:0,notches:0,meters:0},false))}
      ${card(glyph("timer")+t("计时规则","Timer rules"),note(boundary)+info)}</div></div>`;
  }

  function statistics(reverse) {
    if (unknown()) return protectionWarning();
    const keySet = new Set();
    if (reverse) {
      for (const app of s.apps || []) if (app.mode===3) for (const r of rangeRows(app)) for (const key of Object.keys(r.keyCounts || {})) keySet.add(key);
      if (state.metric.startsWith("key:")) keySet.add(state.metric.slice(4));
    }
    const choices = [...Object.entries(metrics).filter(([key])=>!reverse || !["active","focus","keys"].includes(key)),
      ...[...keySet].sort().map(key=>["key:"+key,t("按键 ","Key ")+key])];
    const controls = periodPicker()+line(select("metric",reverse ? t("操作","Action") : t("排序","Sort by"),choices,state.metric),
      reverse ? "" : link("reverse",titles.reverse)+link("compare",titles.compare)+link("wkGo:changes",titles.changes))+(reverse ? "" : filters());
    if (!validDates(state.from,state.to)) return controls+warning(t("请核对起止日期。","Check the date range."));
    const {result,total} = ranked(state.metric);
    const shown = result.filter(item=>reverse ? item.value>0 : matches(item.app));
    if (!reverse) shown.sort((a,b)=>Number(b.app.star)-Number(a.app.star));
    const list = shown.map(({app,idx,value,rank,share,rows},i)=>{
      const top = result[0]?.value;
      const label = `<b class="place">${rank||"–"}</b> ${appLabel(app)} ${historyTag(app)}`;
      return row(btn("detail:"+idx,label,"link"),
        join(modeInfo(app),!reverse && trend({app,rows,value}))+meter(value,top),
        `<div class="num"><strong>${format(state.metric,value)}</strong><small>${share}</small></div>` +
        (reverse ? "" : btn("favorite:"+idx,glyph("star",17,app.star),"favorite",needsProtection(),`aria-pressed="${!!app.star}" aria-label="${app.star?t("取消收藏","Unfavorite"):t("收藏","Favorite")} · ${esc(app.name)}"`)+btn("rule:"+idx,t("管理","Manage"),"",needsProtection())));
    }).join("");
    const basis = state.metric.startsWith("key:") ?
      t("仅按保留该键明细的应用计算占比。","Shares use retained counts of this key only.") :
      t("按已记录应用的同项合计计算，筛选与收藏不改变名次或占比。","Shares use the full recorded total. Filters and favorites do not change ranks or shares.");
    const hasValue=result.some(item=>item.value!=null);
    return card(reverse ? t("应用分布","By app") : t("应用列表","Apps"),controls + note(join(metricLabel(state.metric),format(state.metric,hasValue ? total : null),basis)) +
      (list || empty(t("此范围暂无符合条件的记录","No matching records in this range"))),
      link("access",titles.access));
  }
  // Use UTC arithmetic on Beijing calendar labels, independent of the host time zone.
  function compareDays() {
    if (!state.from || !state.to || (s.today && state.to>s.today)) return 0;
    const days=1+(Date.parse(state.to+"T00:00:00Z")-Date.parse(state.from+"T00:00:00Z"))/86400000;
    return days>=1 && days<=366 && Number.isInteger(days) ? days : 0;
  }
  function reloadComparison() {
    sequence++;
    s={...s,comparisonLoaded:false,apps:s.apps.map(a=>({...a,rows:[]}))};
    render();
    if (compareDays()) void refresh();
  }
  function trendData() {
    const days=compareDays(), periods=[];
    for (let i=0;i<days;i++) {
      const date=dateAt(state.from,i), key=state.bucket==="month" ? date.slice(0,7) : date;
      if (periods.at(-1)?.key!==key) periods.push({key,dates:[]});
      periods.at(-1).dates.push(date);
    }
    const series=state.ids.map(id=>s.apps.find(a=>a.id===id)).filter(Boolean).map(app=>{
      const byDay=new Map(rangeRows(app).map(r=>[r.date,r]));
      const points=periods.map(({dates})=>{
        const rows=dates.map(d=>byDay.get(d)).filter(r=>r && count([r],state.metric)!=null);
        return {value:count(rows,state.metric),days:rows.length,partial:rows.filter(r=>r.partial!==false).length};
      });
      const known=points.filter(p=>p.value!=null);
      return {app,points,total:known.length ? sum(known.map(p=>p.value)) : null,
        days:sum(points.map(p=>p.days)),partial:sum(points.map(p=>p.partial))};
    });
    return {series,periods,days};
  }
  const symbols=["●","◆","▲","■"];
  const marker=i=>`<span class="mark c${i}" aria-hidden="true">${symbols[i]}</span>`;
  const coverage=(point,length)=>join(t(`有记录 ${point.days}/${length} 天`,`${point.days}/${length} days recorded`),
    point.partial>0 && t(`其中 ${point.partial} 天部分记录`,`${point.partial} partial`));
  function appNames() {
    const totals=new Map(), seen=new Map();
    for (const app of s.apps) totals.set(app.name,1+(totals.get(app.name)||0));
    return new Map(s.apps.map(a=>{
      seen.set(a.name,1+(seen.get(a.name)||0));
      return [a.id,a.name+(totals.get(a.name)>1 ? " · "+seen.get(a.name) : "")];
    }));
  }
  function pointText({series,periods},index,names) {
    const period=periods[index];
    return `<strong>${period.key}</strong>`+series.map(({app,points},i)=>{
      const p=points[index];
      return `<div>${marker(i)} ${esc(names.get(app.id))} <b>${format(state.metric,p.value)}</b>${
        period.dates.length>1 ? `<small>${coverage(p,period.dates.length)}</small>` :
        p.partial ? `<small>${t("部分记录","Partial")}</small>` : ""}</div>`;
    }).join("");
  }
  const position=(i,length)=>length===1 ? 50 : i*100/(length-1);
  function inspectPoint(value) {
    const slider=main.querySelector('[data-field="point"]');
    if (!slider || state.page!=="compare" || !s.comparisonLoaded) return;
    const data=trendData(), length=data.periods.length;
    const index=Math.min(length-1,Math.max(0,value));
    state.cursor=index;
    slider.value=index;
    slider.setAttribute("aria-valuetext",data.periods[index].key);
    main.querySelector(".trace").style.left=position(index,length)+"%";
    main.querySelector(".reading").innerHTML=pointText(data,index,appNames());
    main.querySelector('[data-do="point:-1"]').disabled=index===0;
    main.querySelector('[data-do="point:1"]').disabled=index===length-1;
  }
  function plot(data,names) {
    const {series,periods}=data, length=periods.length;
    const peak=Math.max(0,...series.flatMap(item=>item.points.map(p=>p.value||0)));
    const step=peak>0 ? 10**(Math.floor(Math.log10(peak))-1) : 1;
    const top=peak ? Math.ceil(peak/step)*step : 1;
    const axis=v=>v>=1000000 ? v.toExponential(1) : v>0 && v<0.01 ? "&lt;0.01" : n(v);
    const index=Math.min(length-1,state.cursor??length-1);
    const scale=v=>100-v*100/top;
    const ticks=[top,top/2,0].map((v,i)=>`<span class="tick" style="top:${i*50}%"><span>${axis(v)}</span></span>`).join("");
    const curves=series.map(({points},i)=>{
      let path="",dots="";
      points.forEach(({value},j)=>{
        if (value==null) return;
        const x=position(j,length), y=scale(value);
        const prior=points[j-1]?.value!=null, next=points[j+1]?.value!=null;
        path+=`${prior?"L":"M"}${x.toFixed(3)},${y.toFixed(3)}`;
        if (length<=35 || !prior || !next) dots+=`<i class="dot c${i}" style="left:${x}%;top:${y}%"></i>`;
      });
      const dash=["none","7 4","2 4","10 3 2 3"][i];
      return `<svg class="c${i}" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash}" vector-effect="non-scaling-stroke"/></svg>${dots}`;
    }).join("");
    const label=i=>periods[i].key.slice(5).replace("-","/");
    const labels=length===1 ? [0] : length===2 ? [0,1] : [0,Math.floor(length/2),length-1];
    return `<div class="plot" aria-hidden="true">${ticks}${curves}<span class="trace" style="left:${position(index,length)}%"></span>
      ${labels.map(i=>`<span class="xdate" style="left:${position(i,length)}%">${state.bucket==="month" ? periods[i].key : label(i)}</span>`).join("")}</div>
      <div class="line scrub">${btn("point:-1",glyph("left"),"",index===0,`aria-label="${t("上一期","Previous period")}"`)}
        <input type="range" min="0" max="${length-1}" value="${index}" data-field="point" aria-label="${t("查看各期数值","Inspect period")}" aria-valuetext="${periods[index].key}" ${length===1?"disabled":""}>
        ${btn("point:1",glyph("right"),"",index===length-1,`aria-label="${t("下一期","Next period")}"`)}</div>
      <div class="reading" aria-live="polite">${pointText(data,index,names)}</div>`;
  }
  function compare() {
    if (unknown() || s.fault==="reset") return warning(status());
    const days=compareDays(), names=appNames(), available=s.apps.map((a,i)=>[i,a])
      .filter(([,a])=>!state.ids.includes(a.id))
      .map(([i,a])=>[i,join(names.get(a.id),historyOnly(a) && t("仅历史","History only"))])
      .sort((a,b)=>a[1].localeCompare(b[1],options.en?"en":"zh-CN"));
    const choices=[["d7",t("近 7 天","Last 7 days")],["d30",t("近 30 天","Last 30 days")],
      ["d90",t("近 90 天","Last 90 days")],["d365",t("近 365 天","Last 365 days")],["custom",t("自定义","Custom")]];
    const limit=state.ids.length>=4;
    const picker=select("addApp",t(`应用 ${state.ids.length}/4`,`Apps ${state.ids.length}/4`),
      [["",limit?t("已选满","Limit reached"):available.length?t("＋ 添加应用","＋ Add app"):t("无更多应用","No more apps")],...available],"",limit||!available.length);
    const controls=line(picker,select("metric",t("指标","Metric"),Object.entries(metrics),state.metric),
      select("period",t("北京日期","Beijing dates"),choices,state.period),
      select("bucket",t("汇总","Group by"),[["day",t("按日","Day")],["month",t("按月","Month")]],state.bucket))+
      (state.period==="custom" ? line(dateInputs(state.from,state.to)) : "");
    const time=["focus","active"].includes(state.metric);
    const counting=state.to===s.today && (!time || s.duration) && s.apps.some(a=>state.ids.includes(a.id) && !historyOnly(a));
    const live=!appRunning()?status():counting && t("今日累计中","Counting today");
    const header=card(state.period==="custom"?t("选择日期","Select dates"):`${state.from} – ${state.to}`,controls,
      `<span class="trend-local">${join(localOnly,live)}</span>`);
    if (!days) return header+warning(t("请核对日期，最多查看 366 天，不能选择未来日期。","Check dates. Choose up to 366 days ending no later than today."));
    if (!state.ids.length) return header+empty(s.apps.length ?
      t("添加一款应用查看趋势，再添加其他应用进行对比。","Add one app for a trend or more to compare.") :
      t("还没有可对比的应用记录。","No recorded apps available."));
    if (!s.comparisonLoaded) return header+empty(t("正在读取本机汇总…","Reading local totals…"));
    const data=trendData();
    const totals=data.series.map(({app,total,days:known,partial},i)=>{
      const name=esc(names.get(app.id));
      return `<div class="series c${i}"><div class="head"><strong>${marker(i)} ${name}</strong>${
        btn("removeApp:"+i,glyph("close"),"link",false,`aria-label="${t("移除 ","Remove ")}${name}"`)}</div>
        <b>${format(state.metric,total)}</b> ${historyTag(app)}<small>${coverage({days:known,partial},days)}</small></div>`;
    }).join("");
    const explanation=join(time && durationStatus(),state.bucket==="month" && t("仅合计所选日期内有记录的天数","Only recorded dates in range contribute to monthly totals"),
      t("空缺表示未记录，零值落在基线上。点按图表或拖动滑块查看数值。","Gaps indicate missing records. Zero sits on the baseline. Click the chart or drag the slider for values."));
    return header+card(join(metrics[state.metric],t("区间合计","Period totals")),`<div class="series-list">${totals}</div>`+
      (data.series.some(a=>a.total!=null) ? plot(data,names) : empty(t("所选范围内此项未记录","No records for this metric in range")))+note(explanation),
      `<small>${join(state.bucket==="month"?t("月合计","Monthly totals"):t("日合计","Daily totals"),units[state.metric] || t("次","times"))}</small>`);
  }

  const keyTotals = (rows,key) => {
    const result = new Map();
    for (const r of rows) for (const [k,v] of Object.entries(r[key] || {})) result.set(k,(result.get(k)||0)+v);
    return [...result].sort((a,b)=>b[1]-a[1]);
  };
  function detail() {
    if (unreadable()) return protectionWarning();
    const app = currentApp();
    if (!app) return empty(t("此应用不再可用","App no longer available"));
    const rows = rangeRows(app), hasRows = rows.length>0;
    const keyCounts = app.mode===3 ? keyTotals(rows,"keyCounts") : [], shortcuts = app.mode===3 && app.short && s.globalShort ? keyTotals(rows,"shortcuts") : [];
    const value = metric => count(rows,metric);
    const tile = metric => {
      const label = `<small>${metrics[metric]}</small><b>${format(metric,value(metric))}</b>`;
      return ["active","focus","keys"].includes(metric) ? `<div>${label}</div>` : btn("reverse:"+metric,label);
    };
    const coverage = amount => amount==null ? missing : t(`覆盖 ${n(amount)} / ${n(value("keys"))} 次按键`, `Covered ${n(amount)} / ${n(value("keys"))} presses`);
    const keyboard = keyCounts.length ? `<div class="heat">${keyCounts.map(([key,hits],i)=>
      btn("key:"+i,`<b>${esc(key)}</b> <small>${n(hits)}</small>`,"",false,`style="--intensity:${0.06+hits/keyCounts[0][1]*0.36}"`)).join("")}</div>` :
      empty(t("无可用记录","No available records"));
    const message = app.mode===0 ? t("该应用已完全排除。以下为排除前的历史，后续操作不会累计。","This app is excluded. Only older history is shown. No new activity counts.") :
      historyOnly(app) ? t("仅显示历史，当前不按此应用累计。","History only. No new app data is counted.") :
      !appRunning() ? status() : "";
    return card(esc(app.name),periodPicker() + note(join(t("当前","Now"),modeInfo(app),message)) +
      (hasRows ? `<div class="tiles">${["keys","clicks","meters","focus","active"].map(tile).join("")}</div>` :
        empty(t("所选日期无可用记录","No records for these dates"))),
      line(!unknown() && s.fault!=="reset" ? link("compare",t("查看趋势","View trend")) : "",
        btn("rule:"+s.apps.indexOf(app),titles.access,"",unknown()),btn("delete:"+s.apps.indexOf(app),t("清理记录","Clean up"),"danger",!hasRows))) +
      (hasRows ?
        card(t("键盘热力图与常用键","Key heatmap and frequency"),note(join(coverage(keyCounts.length?sum(keyCounts.map(pair=>pair[1])):null),
          app.mode!==3 && t("当前未授权逐键","Key detail off"),t("点按查看应用分布","Select a key for distribution")))+keyboard) +
        card(t("鼠标明细","Mouse details"),`<div class="tiles">${["left","right","middle","notches","scroll"].map(tile).join("")}</div>`) +
        card(t("快捷键","Shortcuts"),note(join(coverage(value("covered")),!app.short && t("当前未授权快捷键","Shortcuts off"))) +
          (shortcuts.map(([k,v])=>row(esc(k),"",format("keys",v))).join("") ||
            empty(app.mode===3 && app.short && s.globalShort && value("covered")>0 ? t("触发 0 次","0 triggered") : t("无可用记录","No available records")))) : "");
  }

  const pickHint = t("仅选择需要保护的软件，不扫描安装清单。建议先检查密码管理器、银行、远程桌面和浏览器。",
    "Pick apps explicitly. No installed app scan. Consider password managers, banking, remote desktop and browsers first.") +
    ("__TAURI_INTERNALS__" in window
      ? t(" Windows 仅用本机缓存核验发布者签名。无签名或无法核实时可能少计，软件更新后可能需要重新授权。",
          " Windows verifies the publisher using the local trust cache. Unsigned or unverifiable apps may be omitted. An update may require new consent.")
      : t(" 无法核实签名或鼠标接收方时可能少计。", "Unverified signatures or mouse targets can result in missing counts."));
  function access() {
    if (s.fault==="identity") return card(t("排除保护待核对","Exclusion review"),warning(status())+
      (s.apps || []).map((a,i)=>a.conflict ? row(esc(a.name),t("原排除规则优先，保持暂停。","Existing exclusion takes priority. Counting remains paused."),
        btn("resolve:"+i,t("核对身份","Review identity"))) : "").join("") + note(rules) + btn("pick",t("重新选择并保护","Select and protect")));
    if (unknown()) return protectionWarning() + (!unreadable() ? btn("pick",t("先添加排除","Add exclusions first")) : "");
    const list=(s.apps || []).map((app,i)=>({app,i})).filter(({app})=>matches(app))
      .sort((a,b)=>Number(!!b.app.star)-Number(!!a.app.star)).map(({app,i})=>
      row(join(esc(app.name),esc(app.category)),join(modeInfo(app),historyOnly(app)&&app.recordCount&&t("仅历史","History only")),
        line(btn("favorite:"+i,glyph("star",17,app.star),"favorite",needsProtection(),`aria-pressed="${!!app.star}" aria-label="${app.star?t("取消收藏","Unfavorite"):t("收藏","Favorite")} · ${esc(app.name)}"`),
          btn("rule:"+i,s.enabled?t("管理","Manage"):t("历史与保护","History & protection"))))).join("");
    const hint=needsProtection()?protectionWarning():!s.enabled||s.appPaused ? groupNotice(s.enabled?t("应用统计已暂停","App counting paused"):t("应用统计已关闭","App counting off"),
      t("已有记录可管理，完全排除规则继续生效。","Existing records remain available. Exclusions stay in effect.")):"";
    return card(titles.access, hint +
      row(join(appsText(s.apps?.length||0),t(`已完全排除 ${appsText(s.excludedCount)}`,`Excluded · ${appsText(s.excludedCount)}`)),"",
        btn("modes",state.showModes?t("收起说明","Hide details"):t("了解权限范围","About permissions"),"link",false,`aria-expanded="${!!state.showModes}"`)) +
      (state.showModes?line(...modeLabels.map((label,i)=>`<span class="legend"><strong>${label}</strong><small>${modesText[i]}</small></span>`)):"") +
      filters() + (list || empty(t("暂无符合条件的应用","No matching apps"))) + note(rules+" "+pickHint),
      line(btn("pick",t("新增排除","Add exclusion")),btn("enable",s.enabled?t("关闭应用统计","Turn off app counting"):t("开启应用统计","Turn on app counting"),s.enabled?"link":"primary",needsProtection())));
  }
  function consent() {
    return note(t("开启后覆盖现在及以后可识别的所有软件。保留已有排除和仅全局规则。其他应用只记每日按键、点击、移动与滚动总量，不追溯，不恢复逐键或快捷键。",
      "Includes all identifiable current and future apps. Existing exclusions and global-only rules stay. Other apps start with daily key, click, movement and scroll totals. No backfill or restoration of key or shortcut consent.")) +
      note(rules+" "+retention) + note(join(pickHint,pauseNotice())) +
      draft.candidates.map((a,i)=>row(esc(a.name),t("开启时排除","Exclude on enable"),btn("unpick:"+i,t("移除","Remove")))).join("") +
      btn("pick",t("选择要排除的软件","Choose app to exclude")) +
      checkbox("duration",t("同时开启应用时长","Also measure time")+" · "+timing,draft.duration) +
      checkbox("agree",t("我同意按以上范围在本机保留每日应用汇总。","I agree to store daily app summaries locally as described."),draft.agree);
  }
  function impact(app) {
    const label = value => value == null ? pending : value ? t("计入","Included") : t("不计","Excluded");
    const groupImpact = (mode,challenge) => {
      if (!mode) return label(false);
      if (!s.groups) return pending;
      const eligible = groups().filter(g=>authorized(g) && (!challenge || (g.challengeSharing && !has(g,"disableChallenge"))));
      const held = eligible.filter(g=>g.privacy?.blocked).length;
      return join(t(`已授权 ${eligible.length} 组可计入`,`${eligible.length} authorized groups`),
        held && t(`其中 ${held} 组暂停发送，接续后只计新增`,`${held} paused pending baseline. Only new scores count after resuming`));
    };
    const values = (mode,short) => [
      label(mode>0),label(mode>0),label(s.enabled && mode>=2),label(s.enabled && mode===3),
      label(s.enabled && mode===3 && s.globalShort && short),
      s.enabled && mode>=2 && s.duration ? t("停留与活跃","Foreground & active") : label(false),
      groupImpact(mode,false),groupImpact(mode,true)
    ];
    const labels = [t("全局与成长","Global & progress"),t("全局热力图","Global heatmap"),t("应用总量","App totals"),
      t("应用逐键","Key detail"),t("应用快捷键","Shortcuts"),t("应用时长","App time"),t("已授权好友榜","Group scores"),t("已授权挑战","Challenges")];
    const before = values(app.mode,app.short), after = values(draft.mode,draft.short);
    const items = labels.map((label,i)=>({changed:before[i]!==after[i],text:`<tr><th>${label}</th><td>${before[i]}</td><td>${after[i]}</td></tr>`}));
    const table = values => values.length ? `<table><thead><tr><th>${t("影响","Effect")}</th><th>${t("当前","Current")}</th><th>${t("更改后","After")}</th></tr></thead><tbody>${values.map(v=>v.text).join("")}</tbody></table>` : "";
    const kept = items.filter(item=>!item.changed);
    return table(items.filter(item=>item.changed))+(kept.length ? `<details><summary>${t("核对未变化项","Review unchanged items")} (${kept.length})</summary>${table(kept)}</details>`:"")+
      (draft.mode>=2 && s.duration ? warning(timing) : "")+
      note(join(t("历史保留，不会开启新的共享。","History stays. No new sharing."),pauseNotice()));
  }
  const requireRelease = app => app?.mode===0 && draft.mode>0;
  const requireKeys = app => app?.mode!==3 && draft.mode===3;
  const byId = id => s.apps?.find(app=>app.id===id);
  function ruleBody() {
    const app = byId(draft.id);
    if (!app) return warning(pending);
    return `<div class="grid">${modeLabels.map((label,i)=>
      btn("mode:"+i,`<strong>${label}</strong><small>${modesText[i]}</small>`,"choice",!s.enabled && i>1,`aria-pressed="${draft.mode===i}"`)).join("")}</div>` +
      (draft.mode===0 ? note(rules) : "") +
      (requireRelease(app) ? checkbox("release",t("我确认解除完全排除。","I agree to lift this exclusion. ")+release,draft.release) : "") +
      (requireKeys(app) ? checkbox("detail",t("我同意单独保存这款软件的逐键次数。可能暴露习惯，无法完全识别浏览器标签、无痕页或密码输入，建议排除敏感软件。",
        "I consent to individual key counts for this app. These can reveal habits. Tabs, private browsing and password fields cannot always be detected. Exclude sensitive apps."),draft.detail) : "") +
      (draft.mode===3 ? checkbox("short",s.globalShort ? t("另行同意保存此应用的快捷键次数","Also count shortcuts for this app") :
        t("全局快捷键未开","Global shortcuts are off"),draft.short,!s.globalShort) : "") +
      impact(app) +
      line(`<label class="field">${t("分类","Category")}<input data-field="category" maxlength="24" autocomplete="off" value="${esc(draft.category)}"></label>`,
        checkbox("star",t("收藏置顶","Favorite"),draft.star)) +
      (!s.enabled ? line(link("local",t("清理历史","Manage history")),needsProtection()?"":link("enable",t("了解并开启","Learn and enable"))) : "");
  }

  const logLabels = {
    enable:t("开启应用汇总","App totals enabled"), disable:t("关闭应用汇总","App totals disabled"),
    exclude:t("设置排除","Exclusion added"), release:t("解除排除","Exclusion removed"),
    rule:t("应用权限变更","App permissions changed"), globalShort:t("全局快捷键设置变更","Global shortcut setting changed")
  };
  const cleanTypes = {
    rows:t("整日记录","Entire daily records"),keys:t("逐键与快捷键明细","Key and shortcut details"),
    short:t("仅快捷键","Only shortcut details")
  };
  const dateSpan = app => records(app).length ? span([app]).join(" — ") : t("无历史","No history");
  function localData() {
    const apps = s.apps || [], rows = apps.flatMap(records);
    const keys = rows.filter(r=>r.hasKeys || r.keyCounts).length;
    const combos = rows.filter(r=>r.hasShort || r.covered!=null).length;
    const health = card(t("本机数据体检","Local data check"),
      row(localOnly,join(saved(),durationStatus(),t("手动清理","Manual deletion"))) +
      (!unreadable() ? row(t("明细覆盖","Detail coverage"),rows.some(r=>r.hasKeys==null && !r.keyCounts) ? pending :
        t(`逐键 ${keys} 条 · 快捷键 ${combos} 条`,`${keys} key records · ${combos} shortcut records`),
        s.bytes == null ? "" : "≈ "+n(s.bytes/1024)+" KB") : "") +
      row(t("独立加密库","Separate encrypted store"),unknown() ? pending :
        s.checked===true ? t("本机检查已完成","Local check completed") :
        s.checked===false ? t("核对后数据已更新 · 可重新核对","Data changed since check · Check again") : pending) +
      note(retention) + note(t("备份、个人目录和好友出口按规则排除应用数据。体检只核对本机库，不能确认系统备份或其他设备。",
        "App data is excluded from personal backup, sync and group payloads. This check covers the local store only. System backups and other devices cannot be verified.")),
      btn("check",t("立即核对","Check now")));
    if (s.wipePending!=null) return warning(t("上次清理未完成，后续统计仍暂停。请按原范围重试。","Cleanup incomplete. Counting remains stopped. Retry the original scope."))+
      btn("wipe",t("核对原范围并重试","Review and retry"),"danger");
    if (unreadable()) return protectionWarning()+health;
    const log = (s.log||[]).filter(item=>Object.hasOwn(logLabels,item.kind)).map(item=>row(logLabels[item.kind],esc(item.date),format("keys",item.count))).join("");
    const manage = apps.map((app,i)=>row(appLabel(app),
      join(modeInfo(app),dateSpan(app),t(`${records(app).length} 条`,`${records(app).length} records`)),
      line(btn("delete:"+i,t("清理","Clean up"),"",!records(app).length),
        btn("excludeClean:"+i,t("排除并清理","Exclude & clean"),"danger"),
        btn("forget:"+i,t("彻底忘记","Forget"),"danger")))).join("");
    return health +
      (!unknown() && s.taskCount!=null ? card(t("任务记录","Task records"),
        note(join(t(`已结算 ${n(s.taskCount)} 项`,`${n(s.taskCount)} completed`),s.taskStatus!=="idle" && t("有未结算任务","Unfinished task"),
          t("独立于应用记录。清除本机历史会一并删除。","Separate from app data. Included in local history removal."))),
        link("tasks",titles.tasks)) : "") +
      card(t("应用记录与保护","Records and protection"),manage || empty(t("暂无应用记录","No app records")),
        line(btn("deleteAll",t("按日期清理","Delete by date"),"",!s.rowCount),
          btn("clearAll",t("清空全部应用记录","Clear all app data"),"danger",!s.rowCount))) +
      card(t("权限变更记录","Permission change log"),row(t("在本机记录变更","Log locally"),
        t("只保留北京日期、类别与次数。关闭后保留已有记录。","Only Beijing date, category and count. Turning off retains previous entries."),
        switchBtn("logging",t("权限变更记录","Log changes"),s.logging)) + log,
        btn("clearLog",t("清空日志","Clear log"),"danger",!log)) +
      card(t("其他清理","Additional controls"),
        row(t("清除本机历史","Clear local history"),t("含全局历史、应用记录、权限日志和成长进度。","Includes global and app history, permission log and progress."),
          btn("wipe",t("核对范围","Review scope"),"danger")) +
        row(t("停止识别并清除配置","Stop identification and reset"),t("暂停全部，删除所有应用身份、授权与排除。","Pause all. Remove app identities, permissions and exclusions."),
          btn("reset",t("核对并重置","Review reset"),"danger")));
  }
  const cleanScope = () => ({id:draft.id,from:draft.from,to:draft.to,type:draft.type});
  const cleanTarget = () => draft.id==="*" ? t("全部应用","All apps") : esc(byId(draft.id)?.name);
  function cleanBody() {
    const locked = draft.stage || draft.full;
    const preview = draft.preview;
    const controls = locked ? note(join(cleanTarget(),draft.from+" — "+draft.to,cleanTypes[draft.type])) :
      line(dateInputs(draft.from,draft.to),select("type",t("类型","Type"),Object.entries(cleanTypes),draft.type));
    const keep = draft.type==="rows" ? t("所选日期的汇总、明细和时长全部删除。","Totals, details and time will be deleted for these dates.") :
      draft.type==="keys" ? t("保留按键总量、鼠标与时长，删除逐键、快捷键及覆盖数。","Keep totals, mouse and time. Remove key, shortcut and coverage data.") :
      t("仅删除快捷键明细和对应覆盖数，保留逐键。","Delete shortcuts and their coverage only. Individual key counts stay.");
    return controls +
      (preview ? warning(t(`将影响 ${appsText(preview.appCount ?? (draft.id==="*"?null:1))}应用的 ${preview.count} 条日记录。不可撤销。`,
        `${appsText(preview.appCount ?? (draft.id==="*"?null:1))} · ${preview.count} daily records. Cannot be undone.`)) : "") +
      note(keep+" "+t("保留权限、保护、收藏、分类、变更日志、全局历史与好友共享。以后仍按原设置统计。",
        "Permissions, protections, favorites, categories, log, global history and group sharing stay. Counting follows existing settings."))+
      (draft.error ? warning(draft.error) : "");
  }
  function wipeBody() {
    const scope = t("删除个人历史、归档、回滚、应用记录、秒表草稿与全部任务结算单、秒表常用类别、变更日志、成就进度、伙伴装扮、往期计划与本周进度。撤销应用逐键、快捷键和时长授权。保留排除、仅全局、应用分类、应用收藏、暂停和应用开关。",
      "Removes personal history, archives, rollback, app records, stopwatch draft, task receipts, favorite task categories, permission log, progress, outfits, past plans and weekly progress. Revokes app key, shortcut and time consent. Keeps exclusions, global-only rules, app categories, favorite apps, pauses and the app switch.");
    return warning(scope) + note(t("保留本周选择、快捷键收藏、外部快照和导出文件。不删除服务端成绩，不影响其他设备、好友授权或撤回待办。",
      "Keeps weekly selections, favorite shortcuts, external snapshots and exports. Remote scores, other devices, group permissions and pending withdrawals are unchanged.")) +
      checkbox("extended",t("扩展清理本机好友累计、挑战每日键频、派生数据及待发批次","Also remove local group totals, daily challenge key frequencies, derived data and queued batches"),draft.extended,s.wipePending!=null) +
      (draft.extended ? warning(t("已在途的成绩可能仍会送达。只有核实新边界后才会恢复累计，未核实的小组保持停发。","In-flight scores may still arrive. Groups remain stopped until a fresh baseline is verified.")) +
        (groups().map(g=>row(esc(g.title),g.sharing?t("受影响 · 保留授权","Affected · consent retained"):t("已停发","Stopped"))).join("") ||
          (s.groups ? note(t("无关联小组","No connected groups")) : warning(t("小组名单待核对，请稍后重试。","Check affected groups before retrying.")))) :
        note(t("默认保留最近最多 30 个北京自然日的组内累计和挑战键频。原授权仍可能同步允许的成绩，不发送整张键频表。",
          "By default, up to 30 Beijing days of group totals and challenge key counts stay. Authorized scores may still sync, never the full frequency table."))) +
      checkbox("agree",t("已核对范围，确认不可撤销。","I understand this cannot be undone."),draft.agree);
  }

  const sharingLabels = {
    disable:t("撤回我在本组的共享","Withdraw all sharing"), disableChallenge:t("停止挑战共享","Stop challenges"),
    disablePlatform:t("关闭平台标识","Hide platform"), leave:t("退出小组","Leave group"),
    enable:t("授权基础成绩","Allow basic scores"),enableChallenge:t("重新授权挑战","Allow challenges"),
    enablePlatform:t("重新授权平台标识","Allow platform"), transfer:t("转让群主","Transfer ownership"),
    dissolve:t("解散小组","Dissolve group"), remove:t("仅从本机移除","Disconnect locally"),
    pauseSharing:t("暂停共享","Pause sharing"),discardLeave:t("放弃旧退出","Discard stale leave"),resume:t("继续共享","Resume sharing"),
    verify:t("核实身份与授权","Verify member and permissions")
  };
  const member = g => !!confirmed(g) && typeof g.privacy.remote.owner === "boolean";
  const role = g => member(g) ? g.privacy.remote.owner ? t("群主","Owner") : t("成员","Member") : t("角色待核对","Role unknown");
  const remoteText = (g,k) => {
    const value = confirmed(g)?.[shares[k].prop];
    return has(g,k) || whole(g) ? t("撤回待确认","Withdrawal pending") :
      value===true ? t("已授权","Authorized") : value===false ? t("已关闭","Off") : pending;
  };
  const canSend = (g,k) => canBase(g) && !has(g,k) && g[shares[k].prop] && confirmed(g)?.[shares[k].prop]===true &&
    (k!=="disableChallenge" || g.canSendChallenge!==false);
  const canIncrease = g => !needsProtection() && !g.privacy.sharingPaused && !g.offline && member(g) && !g.privacy.blocked && !g.privacy.staleLeave &&
    !g.privacy.unsaved && !pendingItems(g).length;
  const groupGlyph='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.4"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1"/></svg>';
  const groupButton=(i,op,label=sharingLabels[op],cls="")=>btn("group:"+i+":"+op,label,cls);
  const cleared = g => confirmed(g)?.sharing===false && g.privacy.withdrawn && !g.sharing &&
    !pendingItems(g).length && !g.privacy.unsaved && !g.privacy.pauseUnsaved;
  const needsProtection=()=>unknown() || s.fault==="reset" || s.wipePending!=null;
  const groupNotice=(label,detail,action="",style="")=>`<div class="group-note ${style}" role="status"><div class="grow"><strong>${label}</strong><small>${detail}</small></div>${action}</div>`;
  function sharingGuide(g,i) {
    const p=g.privacy, remote=confirmed(g), items=pendingItems(g);
    const action=(op,label)=>groupButton(i,op,label,"primary");
    const guide=(title,description,next,style="caution")=>groupNotice(title,description,next,style);
    if(p.staleLeave && remote) return guide(t("共享已停止，退出尚未完成","Sending stopped · exit incomplete"),
      t("成员或角色有变化。先放弃旧请求，再按新身份操作。原记录可能仍在。","Membership changed. Discard the stale request and review your role. Earlier records may remain."),
      action("discardLeave"));
    if(p.pauseUnsaved && !whole(g)) return guide(t("本次已停发，暂停设置未保存","Stopped · pause not saved"),
      t("请在退出前重试保存。重试不会提交撤回。","Retry before quitting. This will not withdraw data."),action("pauseSharing",t("重试保存","Retry save")));
    if(!remote || !member(g)) return guide(items.length?t(`服务器还未确认 ${items.length} 项撤回`,`${items.length} withdrawals pending`):t("小组身份待核实","Verify membership"),
      t("无需其他组员确认。核实身份不会恢复共享或删除记录。身份失效可去好友榜找回。","No member vote. Verification neither shares nor deletes data. Recover expired membership in Groups."),
      line(link("friends",t("找回身份","Recover")),action("verify",t("核实小组身份","Verify identity"))));
    if(whole(g)){
      const item=items.find(a=>a.kind==="leave") || items.find(a=>a.kind==="disable");
      const leave=item.kind==="leave", review=item.requiresReview;
      return guide(leave?t("已停发，等待确认退出","Exit pending"):t("我已停止向本组发送，等待服务端确认删除","My sharing stopped · awaiting server deletion"),
        join(t("无需其他组员确认。","No approval from other members is needed."),g.offline && t("离线","Offline"),review?t("请重新核对影响范围。核实身份不代表删除成功。","Review the affected data. Verification is not a receipt."):t("只重试原请求，不会恢复共享。","Retry only the original request. Sharing stays off."),esc(item.issue)),
        review ? action(item.kind,t("查看撤回范围","Review scope")) :
        action(shares[item.kind].retry,leave?t("重试退出","Retry exit"):t("重试我的撤回","Retry withdrawal")));
    }
    if(items.length) return guide(t(`${items.length} 项撤回等待确认`,`${items.length} pending`),
      p.withdrawn?t("删除回执未覆盖全部旧请求，请逐项核对。","The group receipt does not cover every old request. Review each below."):
      p.sharingPaused?t("本组保持暂停。处理待办不会自动继续共享。","Sharing stays paused after withdrawal."):
      t("请逐项处理下方待办。核对完成前不能重新授权。","Resolve the requests below before granting access."),"");
    if(needsProtection())return guide(t("已停发，保护待核对","Review required"),status(),btn("recover",t("核对保护","Review protection"),"primary"));
    if(g.offline || remote.sharing==null)return guide(g.offline?t("连接中断","Offline"):t("授权待核对","Review access"),
      t("重新核实不会自动解除暂停或重新授权。","Verification cannot lift a pause or grant access."),action("verify",t("重新核实","Recheck")));
    if(p.unsaved)return guide(t("本次停发，未保存，未提交","Stopped · not saved or submitted"),t("核对已保存的授权后，请重新确认撤回。","Review saved permissions before retrying."),action("verify"));
    if (!g.sharing && remote.sharing===true) return guide(t("本机已停发，服务端仍有授权","Stopped locally · server still authorized"),
      t("如需移除本人的记录，请核对撤回范围。","Review withdrawal to remove your records."),action("disable",t("查看撤回范围","Review scope")));
    if (g.sharing && remote.sharing===false) return guide(t("服务端未授权，本机已停发","Sharing stopped · server permission missing"),
      t("请重新核实身份和授权，核实不会恢复共享。","Check membership and permissions. Verification does not resume sharing."),action("verify"));
    if (!g.sharing && !canIncrease(g)) return guide(t("共享状态待核对","Review sharing"),
      t("核实身份与保护状态后再授权。","Check membership and protection before granting access."),action("verify"));
    if(!g.sharing)return guide(cleared(g)?t("我的共享已撤回","Withdrawal confirmed"):t("本机未共享","Sharing off here"),
      t("仅从授权后开始累计。挑战与平台需要分别同意。","Only new scores count. Challenges and platform need separate consent."),
      action("enable",cleared(g)?t("重新授权基础成绩","Allow basic scores again"):sharingLabels.enable),"");
    if(p.sharingPaused || p.blocked)return guide(p.sharingPaused?t("授权与已上传成绩保留","Permissions and uploaded scores retained"):t("接续待核对","Baseline pending"),
      join(p.blocked && t("本机累计已清除","Local totals cleared"),t("暂停期间不累计待发成绩，继续后不补发。","No scores are queued or backfilled during a pause.")),
      action("resume",p.sharingPaused?t("继续共享","Resume sharing"):sharingLabels.resume),"");
    if (!canBase(g)) return guide(t("本机暂不能发送","Sending unavailable"),
      t("请核实本组身份与基础成绩授权，核实不会重新授权。","Review membership and basic scores. Verification does not grant access."),action("verify"));
    if(remote.challengeSharing==null || remote.sharePlatform==null) return guide(t("部分授权待核对","Some permissions unknown"),t("未知项目保持停发。","Unknown items stay off."),action("verify"));
    return "";
  }
  function menuActions(g) {
    if (!g) return [
      s.wipePending!=null ? ["local",t("继续清理","Retry cleanup")] :
        s.fault==="permission" ? ["settings",t("检查权限","Check permission")] :
        needsProtection() ? ["center",t("核对保护","Review protection")] : ["pause",pausedText()],
      ...(s.enabled && !unknown() ? [["appPause",s.appPaused?t("恢复应用统计","Resume apps"):t("仅暂停应用统计","Pause apps only"),needsProtection()]] : []),
      ["compact",s.compact?t("标准隐私栏","Standard privacy bar"):t("紧凑隐私栏","Compact privacy bar")],
      ["hide",t("紧急隐藏","Hide now")], ...pages.map(k=>[k,titles[k]])
    ];
    const i=groups().indexOf(g), p=g.privacy, r=confirmed(g);
    const op=(k,label=sharingLabels[k])=>["group:"+i+":"+k,label];
    const items=[op("verify"),["previewGroup:"+i,t("发送预览","Preview")]];
    if (g.sharing && !whole(g)) items.push(op("disable"));
    if (needsProtection()) items.push(["recover",t("核对保护","Review protection")]);
    else if (p.pauseUnsaved) items.push(op("pauseSharing",t("重试保存","Retry save")));
    else if (member(g) && !g.offline && !p.unsaved) {
      if (p.staleLeave || pendingItems(g).length) items.push(["locateGroup:"+i,t("核对待办","Review requests")]);
      else if (r.owner) items.push(op("transfer"),op("dissolve"));
      else items.push(op("leave"));
    }
    items.push(op("remove"));
    return items;
  }
  let menuSource=null;
  function closeMenu(restore=true) {
    const m=menuSource;
    if (!m) return;
    menuSource=null;
    m.el.remove();
    if (restore) focusAt(m.source,main);
  }
  function outside(event) {
    if (menuSource && !menuSource.el.contains(event.target) && !menuSource.anchor.contains(event.target)) closeMenu(false);
  }
  async function showMenu(anchor,g) {
    if (menuSource) { closeMenu();return; }
    const source=remember();
    clearNames();
    if (!anchor.isConnected) {
      focusAt(source,main);
      anchor=active();
      if (focusKey(anchor)!==source?.key) return;
    }
    const items=menuActions(g), el=document.createElement("div");
    const info=menuSource={el,anchor,source,revision:s.revision,items:JSON.stringify(items)};
    el.setAttribute("role","menu");el.className="command-menu";
    el.innerHTML=items.map(([key,label,disabled])=>btn(key,esc(label),"",disabled,'role="menuitem"')).join("");
    const rect=anchor.getBoundingClientRect();
    if (options.platform==="mac" && options.nativeBar) {
      info.native=true;
      try {
        const index=await send({action:"menu",x:rect.right,y:rect.bottom,
          items:items.map(([,label,disabled])=>({label,disabled:!!disabled}))});
        if (info!==menuSource || stopped) return;
        const button=Number.isInteger(index) && el.children[index];
        if (button && !button.disabled) {
          el.hidden=true;main.append(el);button.click();
        }
      } finally { if (info===menuSource) closeMenu(); }
      return;
    }
    main.append(el);
    const bounds=el.getBoundingClientRect(), pad=6;
    el.style.left=(Math.max(pad,Math.min(rect.right-bounds.width,innerWidth-bounds.width-pad))-bounds.left)+"px";
    const y=rect.bottom+bounds.height+pad<=innerHeight ? rect.bottom+4 : Math.max(pad,rect.top-bounds.height-4);
    el.style.top=(y-bounds.top)+"px";
    el.querySelector("button:enabled")?.focus({preventScroll:true});
  }
  function dismissMenu() { closeMenu(false); }
  function sharing() {
    const {text,attention}=shareSummary(), all=groups();
    // Reorder the cards only. Every action still points at the original group index.
    const list=all.map((g,i)=>({g,i})).sort((a,b)=>Number(!!pendingItems(b.g).length)-Number(!!pendingItems(a.g).length)).map(({g,i})=>{
      const p=g.privacy, r=confirmed(g), sending=canBase(g), items=pendingItems(g);
      const label=whole(g)||p.staleLeave?t("我的共享已停止","My sharing stopped"):p.sharingPaused?t("共享已暂停","Paused"):
        sending?t("正在共享","Sharing"):g.offline?t("离线","Offline"):t("已停发","Stopped");
      const guide=sharingGuide(g,i), fixed=!!guide || !!items.length || !sending;
      const expanded=fixed || (state.expanded?.get(g.id) ?? i===0);
      const statusLine=join(r?role(g):t("身份待核对","Verify identity"),g.offline&&t("离线","Offline"),r?.memberCount!=null&&t(`${r.memberCount} 人`,`${r.memberCount} members`),
        confirmed(g)&&g.sharedToday!=null&&t(`榜单最近显示 ${n(g.sharedToday)} 键`,`Last board: ${n(g.sharedToday)} keys`));
      const headline=`<div class="group-title"><span class="group-icon">${groupGlyph}</span><div class="grow"><h3>${esc(g.title)}<span class="${sending?"sending":items.length?"waiting":""}">${label}</span></h3><small>${statusLine}</small></div>`+
        line(fixed?"":btn("foldGroup:"+i,glyph(expanded?"up":"down"),"group-more",false,`aria-expanded="${expanded}" aria-label="${expanded?t("收起","Collapse"):t("展开","Expand")} · ${esc(g.title)}"`),
          authorized(g)&&!p.sharingPaused&&!p.blocked?groupButton(i,"pauseSharing"):"",
          btn("moreGroup:"+i,glyph("more"),"group-more",false,`aria-haspopup="menu" aria-label="${t("更多操作","More")} · ${esc(g.title)}"`))+"</div>";
      if(!expanded) return `<section class="group-card">${headline}</section>`;
      const rows=["disable","disableChallenge","disablePlatform"].map((k,j)=>{
        const spec=shares[k], task=items.find(a=>a.kind===k), active=g[spec.prop];
        const desc=[t("北京日期、按键总数、光标距离","Beijing date, presses and cursor distance"),t("常用键、有效按键数、鼠标点击等","Frequent keys, valid presses, clicks and more"),t("设备的操作系统名称","Operating system name")][j];
        const status=whole(g)||task?t("等待确认","Pending"):canSend(g,k)?t("共享中","Sharing"):active&&p.sharingPaused?t("已暂停","Paused"):active?t("已停发","Stopped"):t("已关闭","Off");
        const action=whole(g)?"":task?(r?groupButton(i,task.requiresReview?k:spec.retry,task.requiresReview?t("核对撤回范围","Review scope"):t("重试撤回","Retry")):""):
          active||r?.[spec.prop]===true&&!g.sharing?groupButton(i,k,j?t("撤回","Withdraw"):t("撤回我的共享","Withdraw my sharing"),"link"):
          j&&canIncrease(g)&&canBase(g)&&r?.[spec.prop]!=null?groupButton(i,spec.enable,t("授权","Allow")):"";
        return row(spec.label,join(desc,t("服务端","Remote"),remoteText(g,k),task?.issue&&esc(task.issue)),
          line(`<span class="scope-state ${canSend(g,k)?"sending":""}">${status}</span>`,action));
      }).join("");
      return `<section class="group-card">${headline}${guide}`+
        (p.unsaved?warning(t("本次停发，未保存，未提交。请核实已保存待办后重新确认。","Stopped locally. Not saved or submitted.")):"")+
        (p.recovered?note(t("恢复身份不会恢复共享，无法确认其他设备上的撤回意图。","Recovery cannot restore permissions or confirm requests on other devices.")):"")+
        rows+row(t("双人赛需逐局同意","Pair games require individual consent"),"",link("previewGroup:"+i,t("查看发送预览","Preview batch")))+"</section>";
    });
    return `<div class="head"><h3>${t("好友榜共享","Group sharing")}</h3><small>${join(text,all.length&&t(`${all.filter(canBase).length} 组基础成绩可发送`,`${all.filter(canBase).length} eligible`))}</small></div>`+
      (attention?note(attention):"")+(s.unconfirmedRemovals?warning(t("已断开的连接无法自动重试，请与小组管理员核对远端删除。","Disconnected groups cannot retry. Check with the group owner.")):"")+
      (list.join("")||empty(s.groups?t("暂无小组","No groups"):pending))+
      note(t("应用记录、逐键明细和任务结算单不会分享给好友。可发送不代表已经送达。","App data, key details and task receipts stay private. Eligibility does not confirm delivery."))+
      card(t("个人同步","Personal sync"),row(t("个人同步目录","Sync folder"),folderText(),link("settings",t("前往设置","Settings"))))+
      line(link("friends",t("前往好友榜","Groups")),btn("scopeHelp",t("暂停和撤回有什么区别？","Pause or withdraw?"),"link"));
  }

  function previewGroup(g) {
    const render = (kind,values,schema) => {
      const label = join(shares[kind].label,remoteText(g,kind));
      if (!canSend(g,kind)) return row(label,t("本机停发，本项不进入发送批次。","Stopped locally. No batch for this item."));
      const batch = values || [];
      return row(label,batch.length ? t(`${batch.length} 条待发`,`${batch.length} queued`) :
        t("暂无待发成绩","No scores queued"))+batch.map(data=>note(schema.filter(([key])=>data[key]!=null).map(([key,field,unit])=>
          join(field,esc(data[key]),unit)).join("<br>"))).join("");
    };
    const times = t("次","times"), m = t("米","m"), date = ["day",t("日期","Day")];
    return render("disable",g.scores,[date,["presses",metrics.keys,times],["distance",metrics.meters,t("参考点","ref pts")]])+
      render("disableChallenge",g.challengeScores,[date,["topKey",t("常用键","Top key")],["keyCount",t("次数","Count"),times],
        ["keyTotal",t("有效按键","Valid keys"),times],["altKey",t("候选键","Alternate key")],["altKeyCount",t("候选次数","Alternate count"),times],
        ["meters",metrics.meters,m],["leftClicks",metrics.left,times],["rightClicks",metrics.right,times],
        ["scrollMeters",t("滚动估距","Estimated scroll"),m],["scrollNotches",metrics.notches,t("格","notches")]])+
      row(shares.disablePlatform.label,canSend(g,"disablePlatform") ? esc(s.platform || ("__TAURI_INTERNALS__" in window ? "Windows" : "macOS")) : t("已停发","Stopped"))+
      row(t("双人赛","Pair games"),join(g.pairCount!=null && t(`本组关联 ${n(g.pairCount)} 场`,`${n(g.pairCount)} linked matches`),t("在好友榜逐局授权与核对。","Review individual matches in Groups.")));
  }
  function groupBody(g) {
    const p=g.privacy, op=draft.op, count=p.remote?.memberCount;
    const challengeLoss=t("清除挑战成绩、自定义挑战参与、个人阶段章和双人赛关联记录。","Removes challenge scores, custom participation, individual badges and linked pair games.");
    const keep=t("其他小组和本机全局历史不变。","Other groups and local global history stay.");
    const scopes=[shares.disable.label,g.challengeSharing&&shares.disableChallenge.label,g.sharePlatform&&shares.disablePlatform.label].filter(Boolean).join("、");
    const descriptions = {
      pauseSharing:p.pauseUnsaved?t("仅重试保存暂停设置，不提交撤回。","Retry saving the local pause only."):
        t("只暂停这台设备向本组发送新成绩。保留授权、已上传的成绩和平台标识。未发批次作废，已在途的请求仍可能送达。个人统计和其他小组不受影响。","Stop sending new scores from this device to this group. Keep permissions, uploaded scores and platform. Discard unsent scores. In-flight requests may arrive. Other groups and local counts continue."),
      resume:t(`核对成功后只恢复原有范围（${scopes}）。仅累计确认后的新活动，不补发暂停期间的记录。若当天已有挑战键频，请在北京时间次日再试。`,
        `Resume only existing permissions (${scopes}). No backfill. If challenge scores already exist today, retry after midnight Beijing time.`),
      disableChallenge:challengeLoss+t("保留基础成绩、平台、点赞、成员和已有小组奖章。","Keeps basic scores, platform, kudos, membership and group medals."),
      disablePlatform:t("只清除本组平台标识，保留基础成绩、挑战、成员和点赞。","Removes only the platform label. Keeps scores, challenges, membership and kudos."),
      disable:challengeLoss+t("同时清除基础成绩、双向点赞、平台标识和个人状态。保留成员身份和已有小组奖章。","Also removes basic scores, kudos sent and received, platform and personal status. Membership and existing group medals stay."),
      leave:t("仅退出你自己的成员身份并清除本组个人记录，执行时再核实角色。其他成员不变。","Removes your membership and personal records only. Your role is checked again on execution. Other members stay."),
      transfer:t("在线移交群主管理权限，成功后仍是成员，退出需另行确认。","Transfers ownership online. You remain a member. Leaving requires separate confirmation."),
      dissolve:t(`本组共 ${count} 人，另有 ${count-1} 位成员。解散将清除所有人的榜单、共同记录和访问权限，小组奖章入口不再保留。不可撤销。`,
        `All ${count} members, including ${count-1} others, lose leaderboards, shared records, access and the group medal page. This cannot be undone.`),
      discardLeave:t("丢弃失效的退出请求。继续停发，不改变其他待办，远端状态须单独核实。","Discard the stale leave request. Sharing stays off, other requests stay, and remote status requires verification."),
      remove:!draft.needsAgree ? t("已收到本组个人数据删除回执。仅移除本机连接，成员关系保留。","Withdrawal confirmed. Only this connection is removed. Membership stays.") :
        t("不会向服务端请求退出或删除，建议先撤回再断开。断开后失去自动重试能力，远端记录可能仍在。","No server removal will be requested. Withdraw first if needed. Disconnecting loses automatic retries. Server records may remain."),
      enable:t("允许从此刻起共享每日日期、按键总量和光标距离。挑战及平台需分别同意。","Allow daily date, key count and cursor distance from now. Challenges and platform require separate consent."),
      enableChallenge:t("从同意后累计常用键与次数、有效按键、候选键与次数、光标里程、左右点击及滚动估距和格数。没有新输入不发送旧成绩。","Start counting top and alternate keys and counts, valid key totals, cursor distance, left and right clicks and scroll distance and notches. Old scores will not be sent."),
      enablePlatform:t("允许本组立即展示当前设备的平台名称。不改变基础及挑战累计。","Show the platform in this group now. Basic and challenge totals stay unchanged.")
    };
    const members = g.members || [];
    return note(join(esc(g.title),role(g),g.offline && t("离线","Offline"))) +
      (["pauseSharing","resume"].includes(op) ? groupNotice(op==="resume"?t("继续本组共享","Resume this group"):t("暂停本组共享","Pause this group"),descriptions[op])+
        note(join(confirmed(g)&&g.sharedToday!=null&&t(`榜单最近显示 ${n(g.sharedToday)} 键`,`Last board: ${n(g.sharedToday)} presses`),
          op==="pauseSharing"&&t("暂停期间不累计，恢复后不补发。","No accumulation or backfill while paused."),s.paused&&t("全局统计仍暂停。","Global counting stays paused."))) :
        warning(descriptions[op]) + note(keep)) +
      (op==="remove"&&pendingItems(g).length?note(t(`还有 ${pendingItems(g).length} 项撤回未确认`,`${pendingItems(g).length} requests pending`)+" · "+pendingItems(g).map(task=>shares[task.kind]?.label).filter(Boolean).join("、")):"") +
      (op==="transfer" ? select("targetMemberId",t("接收成员","New owner"),[["",t("请选择","Select")],...members.map(m=>[m.id,m.nickname])],draft.targetMemberId) : "") +
      (op==="remove" && pendingItems(g).length ? line(btn("cancel",t("返回并保留待办","Keep requests")),btn("retryAll",t("联网并重试","Retry online"))) : "") +
      (["disable","disablePlatform","disableChallenge","leave"].includes(op) ?
        note(t("本机先停发对应范围，已在途的请求可能仍会送达。仅收到匹配回执才完成。","Local sending stops for this scope. In-flight requests may arrive. Only a matching receipt confirms completion.")) : "") +
      (draft.needsAgree ? checkbox("agree",op==="remove"?t("我知道远端记录可能保留，断开后无法自动重试。","Server records may remain and automatic retry will stop."):op.startsWith("enable")?t(`同意向「${esc(g.title)}」共享${shares[op.replace("enable","disable")].label}。`,`Allow ${shares[op.replace("enable","disable")].label} for ${esc(g.title)}.`):t("已核对小组、范围和后果。","I checked the group, scope and consequences."),draft.agree) : "");
  }
  const groupById = id=>groups().find(g=>g.id===id);
  const restoreCopy = () => join(status(),unknown() ? pending : countLabel(),release,
    s.fault==="recovery" && t("此前的快捷键授权无法确认。恢复后全局快捷键保持关闭，需另行重新同意。",
      "Previous shortcut consent could not be verified. Global shortcuts stay off until you consent again."),
    t("仅解除当前恢复限制，独立暂停继续有效。","Other pauses remain in effect."));
  const dialogTitle = () => {
    const a = byId(draft.id), g = groupById(draft.groupId);
    return ({
      taskFilters:t("筛选任务","Filter tasks"),taskDates:t("自定义结算日","Completion dates"),taskFavorites:t("常用类别","Favorite categories"),
      taskSwitch:t("取消已选结算单？","Clear selection?"),
      taskRemove:draft.op==="clear"?t("清空任务记录","Clear task history"):draft.op==="discard"?t("放弃本次任务","Discard task"):t("删除结算单","Delete receipt"),
      more:t("隐私快捷操作","Quick controls"), enable:t("开启按应用统计","Enable app statistics"),
      disable:t("关闭应用统计","Turn off app counting"), duration:t("开启时长统计","Measure app time"),
      globalShort:draft.value ? t("开启全局快捷键统计","Enable global shortcuts") : t("停止快捷键统计","Stop shortcut counting"),
      logging:t("开启变更记录","Log permission changes"),
      exclude:t("新增完全排除","Add exclusion"),rule:join(esc(a?.name),s.enabled ? titles.access : t("历史与保护","History and protection")),
      delete:join(draft.stage ? t("确认删除","Confirm deletion") : t("清理范围","Scope"),cleanTarget()),
      forget:join(draft.keepExcluded?t("排除并清理","Exclude & clean"):t("彻底忘记","Forget"),esc(a?.name)),
      clearLog:t("清空权限变更记录","Clear permission log"),wipe:t("清除本机历史","Clear local history"),
      reset:unreadable()?t("放弃原库并重建","Discard and rebuild"):t("停止识别并清除配置","Stop identification and reset"),
      moreGroup:join(esc(g?.title),t("更多操作","More actions")),scopeHelp:t("暂停和撤回有什么区别？","Pause or withdraw?"),
      recover:t("核对保护与恢复","Review and resume"),group:sharingLabels[draft.op],
      weekBuddy:t("认识伙伴","Meet buddy"),
      previewGroup:join(esc(g?.title),t("发送预览","Batch preview")),
      resolve:t("核对应用身份","Review app identity")
    })[draft.kind];
  };
  function dialogContent() {
    const a=byId(draft.id);
    switch(draft.kind) {
      case "taskDates": return ["startDay","endDay"].map((k,i)=>`<label class="field"><span>${i?t("结束日期","Through"):t("开始日期","From")}</span><input type="date" data-field="${k}" max="${s.today}" value="${esc(draft[k])}"></label>`).join("")+
        (!validDates(draft.startDay,draft.endDay)?warning(t("日期不能倒置或晚于今天。","Use ordered dates through today.")):"");
      case "taskSwitch":return note(t("此操作会清空已选项目，结算单仍然保留。","This resets the selection and keeps all receipts."));
      case "taskFilters": case "taskFavorites": return note(draft.kind==="taskFilters"?
        t("多选类别取并集，留空表示全部。","Choose any matching categories. Leave blank for all."):
        t("仅在本机置顶，按原类别顺序显示。","Pinned locally in the original category order."))+
        `<div class="tr-options">${kinds.map((v,i)=>checkbox("cat"+i,taskKind(i),draft["cat"+i])).join("")}</div>`+
        (draft.kind==="taskFilters"?(criteria().longest?checkbox("longest",t("仅看最长任务（含并列）","Longest tasks including ties"),draft.longest):"")+
        select("len",t("净时长","Net time"),taskLengths.map((v,i)=>[i,v]),draft.len):"");
      case "taskRemove": return warning(draft.op==="clear" ?
          t(`将永久删除全部 ${n(s.taskCount)} 份结算单，包含未显示项。未结算任务会保留，常用类别不变。`,`Permanently delete all ${n(s.taskCount)} receipts including hidden items. Draft and favorites stay.`) :
          t(`将永久删除「${esc(draft.label)}」。`,`Permanently delete “${esc(draft.label)}”.`))+
        note(t("不会改变全局计数、应用记录或好友榜。","Global totals, app records and group scores are unaffected."));
      case "enable": return consent();
      case "disable": return warning(t("停止应用统计，撤销逐键、快捷键和时长授权。全局统计、仅全局与完全排除规则、独立变更日志保留。仍为排除判断软件身份。",
        "Stops app counting. Key, shortcut and time consent is revoked. Global counting, global-only rules, exclusions and the separate permission log stay. Apps are still identified for exclusions."))+
        note(rules)+checkbox("clear",t("另行核对并清空全部应用记录","Also review and delete all app records"),draft.clear)+
        (draft.stage?warning(join(saved(),t("将清空全部日期的汇总、明细和时长，不可撤销。","All dates, details and time will be deleted. Cannot be undone."))):"");
      case "duration": return note(timing)+note(pauseNotice())+checkbox("agree",t("我同意在基础和详细应用中累计时长。","I consent to timing for totals and detailed apps."),draft.agree);
      case "globalShort": return note(draft.value ?
        t("恢复全局快捷键统计，不自动恢复任何软件的组合授权。","App shortcut consent will not be restored automatically.") :
        join(unknown()?pending:appsText(s.shortcutCount),t("同时撤销各款快捷键授权。逐键不变，已有记录保留。重开不自动恢复。","Revoke all app shortcut consent. Existing records and key counts stay. Re-enabling will not restore consent.")))+note(pauseNotice());
      case "logging": return note(t("仅在本机保存北京日期、固定类别和次数，不追溯。停记后保留至手动清理。","Store only Beijing date, fixed category and count locally. No backfill. Entries remain until manually cleared."));
      case "clearLog": return warning(t("清空全部日期的匿名权限变更记录。开关不变，不可撤销。","Remove all anonymous permission entries permanently. The setting stays unchanged."));
      case "exclude": return warning(join(esc(draft.candidate.name),modesText[0]))+note(rules+" "+t("不新增应用记录，保留旧历史。","No new app records. Existing history stays."));
      case "rule": return ruleBody();
      case "delete": return cleanBody();
      case "forget": return warning(join(dateSpan(a),t(`${records(a).length} 条`,`${records(a).length} records`),
        t("删除此应用全部日期记录、明细、授权、分类与收藏，不可撤销。","Permanently removes all dates, details, permissions, categories and favorites for this app.")))+
        (draft.keepExcluded ? note(rules+" "+t("仅保留最小排除规则。","Keep only the exclusion.")) :
          note(release+t("同时移除身份和排除。应用统计开启时，此后按新软件记基础汇总。","Removes identity and exclusions. If enabled, this app starts over with basic totals."))+
          (s.duration ? warning(timing) : "")+checkbox("release",t("确认放弃此应用的原有保护。","I agree to lose this app’s protections."),draft.release));
      case "wipe": return wipeBody();
      case "reset": return warning(unreadable() ?
          t("放弃原库会同时丢失未结算任务、全部结算单和秒表常用类别，无法撤销。","Discarding the store permanently removes the task draft, all receipts and favorite task categories.") :
          t("秒表将暂停，未结算任务、结算单和秒表常用类别保留。","The stopwatch pauses. The draft, receipts and favorite task categories stay."))+
        warning(t("先暂停全部。永久删除应用历史、身份映射、授权、应用分类、应用收藏、变更日志和全部排除。恢复前可先设置排除。全局历史和好友授权不变。",
        "Pause all. Permanently remove app history, identity mappings, permissions, app categories, favorite apps, logs and exclusions. Add exclusions before resuming. Global history and group consent stay."))+
        checkbox("agree",t("我确认原有保护将失效。","I agree to lose all former exclusions. ")+release,draft.agree);
      case "recover": return unreadable() ?
        warning(t("暂时无法验证加密库和记录数量。请先恢复原密钥并重新检查，或保持暂停。放弃旧库需另行确认。",
          "Cannot verify the encrypted store or counts. Restore the original key and check again, or remain paused. Rebuilding needs separate confirmation."))+
        line(btn("check",t("重新检查","Recheck")),btn("reset",t("核对重建","Review rebuild"),"danger")) :
        s.fault==="identity" ? warning(status())+link("access",t("核对冲突软件","Review conflicts")) :
          (Array.isArray(s.restoreExclusions)?(s.restoreExclusions.length?
            row(t("当前完全排除","Currently excluded"),s.restoreExclusions.map(esc).join("、")):
            warning(t("当前没有完全排除规则。恢复后，原先排除的软件也可能计入统计。","No exclusions. Previously excluded apps may be counted after resuming."))):"")+
          warning(restoreCopy())+link("access",t("先核对或添加排除","Review or add exclusions"))+
          checkbox("agree",t("已复核当前范围，允许解除恢复限制。","I reviewed this scope and agree to resume."),draft.agree);
      case "resolve": return warning(join(esc(a?.name),t("原身份与当前软件无法可靠匹配，保存后仍暂停。不转移历史和敏感授权。","Identity mismatch. Counting remains paused after saving. No history or sensitive consent transfers.")))+
        select("choice",t("处理方式","Action"),[["",t("保持暂停","Stay paused")],["protect",t("继续保护新身份","Protect new identity")],
          ["different",t("确认是其他软件","Treat as a different app")],["remove",t("移除旧排除","Remove old exclusion")]],draft.choice)+
        (["different","remove"].includes(draft.choice)?checkbox("release",release+(s.duration?timing:""),draft.release):"");
      case "scopeHelp": return row(sharingLabels.pauseSharing,t("仅本机暂停本组的新成绩，保留已上传成绩与平台。恢复后不补发。","Keep existing scores. No backfill."))+
        row(t("撤回共享","Withdraw"),t("立即停发，向服务端请求删除，确认后才能重新授权。","Stop locally and request deletion. Wait for a receipt before granting access again."))+
        row(t("暂停全部","Pause counting"),t("暂停本机新增统计，保留已有共享决定。","Pause all new local counts without changing permissions."));

      case "weekBuddy": return weeklyUI.buddyInfo(state.id);
      case "previewGroup": return previewGroup(groupById(draft.groupId));
      case "group": return groupBody(groupById(draft.groupId));
    }
  }

  function ready() {
    if (busy || !draft) return false;
    if (stale) return draft.kind==="delete" && (draft.id==="*" || byId(draft.id));
    if (draft.needsAgree && !draft.agree) return false;
    switch (draft.kind) {
      case "taskDates": return validDates(draft.startDay,draft.endDay);
      case "wipe": return !draft.extended || Array.isArray(s.groups);
      case "delete": return !draft.error && (draft.id==="*" || byId(draft.id)) && validDates(draft.from,draft.to) &&
        (!draft.stage || (draft.preview?.count > 0 && draft.preview?.token));
      case "forget": return byId(draft.id) && (draft.keepExcluded || draft.release);
      case "resolve": return draft.choice==="protect" || (draft.choice && draft.release);
      case "group": {
        const group=groupById(draft.groupId);
        if (!group) return false;
        if (draft.op.startsWith("enable") && !canIncrease(group)) return false;
        if (draft.op==="resume" && (!member(group) || group.offline || !group.sharing ||
            !confirmed(group)?.sharing || needsProtection() || pendingItems(group).length)) return false;
        return (draft.op!=="transfer" || group.members?.some(m=>m.id===draft.targetMemberId));
      }
      case "rule": {
        const app = byId(draft.id);
        return app && (!requireRelease(app) || draft.release) && (!requireKeys(app) || draft.detail);
      }
      default: return true;
    }
  }
  const reviewAgain = t("重新核对","Review again");
  const noSubmit = t("状态或范围有变化，原确认失效，未提交。请重新核对。","The state or scope changed. Nothing submitted. Review again.");
  function showDialog(initial = false) {
    const focus = initial ? null : remember(), pos = popup.querySelector("article")?.scrollTop || 0;
    const preview = draft.kind==="delete" && !draft.stage;
    const danger = ["taskRemove","delete","reset","forget","wipe","clearLog"].includes(draft.kind) || draft.kind==="disable" && draft.stage ||
      draft.kind==="group" && !draft.op?.startsWith("enable") && !["resume","pauseSharing"].includes(draft.op);
    const submitText = stale ? reviewAgain : preview ? t("预览影响","Preview") :
      draft.kind==="delete" ? t("永久删除","Delete permanently") :
      draft.kind==="enable" ? t("同意并开启","Agree and enable") :
      draft.kind==="disable" && draft.clear && !draft.stage ? t("核对清理","Review removal") :
      draft.kind==="recover" ? t("确认恢复","Confirm resume") :
      draft.kind==="group" ? sharingLabels[draft.op] : t("确认","Confirm");
    const hasSubmit = stale ? draft.kind==="delete" && (draft.id==="*" || byId(draft.id)) : !["weekBuddy","more","previewGroup","moreGroup","scopeHelp"].includes(draft.kind) &&
      !(draft.kind==="recover" && (unreadable() || s.fault==="identity"));
    const safe=btn("cancel",hasSubmit ? t("取消","Cancel") : t("关闭","Close"),"",busy);
    const accept=hasSubmit ? btn("submit",busy ? t("正在核对","Checking…") : submitText,danger && !preview && !stale?"danger filled":"primary",!ready()):"";
    popup.classList.toggle("sheet",["taskDates","taskFilters","taskFavorites","rule","enable","exclude","resolve","delete","wipe","recover"].includes(draft.kind));
    popup.innerHTML = `<header class="head"><h2 id="kmrp-heading" tabindex="-1">${stale ? reviewAgain : dialogTitle()}</h2>${hide()}</header>
      <article>${stale ? warning(noSubmit) : dialogContent()}</article>
      <footer>${options.platform==="win" ? accept+safe : safe+accept}</footer>`;
    if (draft.kind==="weekBuddy") weeklyUI.paint(popup);
    if (!popup.open) {
      popup.showModal();
      if (options.nativeBar && options.platform==="mac") host({action:"modal",open:true});
    }
    if (!initial) popup.querySelector("article").scrollTop=pos;
    focusAt(focus,initial && danger ? popup.querySelector('[data-do="cancel"]') : popup.querySelector("h2"),!initial);
  }
  function open(kind,data={}) {
    if (!draft) returnFocus = remember();
    stale = false;
    draft={kind,revision:s.revision, ...data};
    showDialog(true);
  }
  function cancel(restore = true) {
    const info = returnFocus;
    if (draft && ["enable","exclude"].includes(draft.kind) && !stopped) host({action:"cancelPick"});
    draft = returnFocus = null;
    stale=false;
    if (popup.open) {
      popup.close();
      if (options.nativeBar && options.platform==="mac") host({action:"modal",open:false});
    }
    popup.replaceChildren();
    if (restore) focusAt(info,main,true);
  }
  function resultNotice(next) {
    if (!receipt) return "";
    if (!next || next.revision!==receipt.revision || next.fault || next.wipePending!=null ||
        next.rowCount!==receipt.count || next.duration!==receipt.duration ||
        next.detailCount!==receipt.detail || next.shortcutCount!==receipt.short || next.today!==receipt.today) {
      receipt=null;
      return "";
    }
    return `<div role="status" class="notice success">${receipt.text}</div>`;
  }
  // Hold only the markup already on this surface. Clear the comparison
  // copy together with the DOM on every concealment or visibility boundary.
  let rendered = "", announced;
  const weeks=globalThis.KMRWeeks;
  const weekly=(page=state.page)=>weeks?.routes.includes(page);
  const weeklyUI=weeks?.ui({t,btn,link,glyph,card,select,pill,empty,note,line,warning,esc,n,format,metrics,titles,historyTag,unknown,protectionWarning});
  function render(restore,move = false) {
    if (stopped) return;
    const focus = restore || (!popup.open && remember());
    const page = state.page;
    box.classList.toggle("privacy-center",pages.includes(page));
    const nav = pages.includes(page) ? `<nav>${pages.map(k=>btn(k,titles[k],"",false,`aria-current="${k===page?"page":"false"}"`)).join("")}</nav>` : "";
    const current=page==="tasks" && s.receipt ? "receipt" : page;
    if (options.nativeBar && page!=="home" && current!==announced) {
      announced=current;
      host({action:"header",page:current});
    }
    const heading = options.nativeBar || page==="home" ? "" : `<div class="head"><div class="line">${btn("back",glyph("left")+t("返回","Back"))}<h2>${nav?t("隐私中心","Privacy center"):titles[page]}</h2></div>${hide()}</div>`;
    const renderer = {home,center:overview,access,local:localData,sharing,compare,tasks,apps:()=>statistics(false),reverse:()=>statistics(true),detail};
    const content = !s.today ? empty(t("正在核对…","Checking…")) : weekly(page) ? weeklyUI.render(s,state) : renderer[page]();
    const markup = heading+nav+(message ? `<div role="status" class="notice">${esc(message)}${link("reload",reviewAgain)}</div>` : resultNotice(s))+content;

    // A counter tick can replace the ranking while a menu is in use. Keep the menu
    // only when both its original target and every command are still current.
    const menu=menuSource;
    if (menu) {
      const id=menu.source?.target;
      const group=id && groupById(id);
      if (move || menu.revision!==s.revision || (id && !group) ||
          JSON.stringify(menuActions(group))!==menu.items) closeMenu(false);
    }
    if (markup === rendered && !move && !restore && menu===menuSource) return;
    main.innerHTML = markup;
    if (weekly()) weeklyUI.paint(main);
    rendered = markup;
    if (menuSource) {
      const anchor=[...main.querySelectorAll("[data-do]")].find(el=>focusKey(el)===menu.source?.key && targetFor(focusKey(el))===menu.source?.target);
      if (!anchor) closeMenu(false);
      else {
        menu.anchor=anchor;
        if (!menu.native) {
          main.append(menu.el);
          ([...menu.el.children].find(item=>focusKey(item)===focus?.key) || menu.el.querySelector("button:enabled"))?.focus({preventScroll:true});
        }
        return;
      }
    }
    if (!popup.open) focusAt(menu?.source || focus,move ? main : null,move);
  }
  function conceal() {
    closeWeeklyShare();
    revealEpoch++;
    closeMenu(false);
    sequence++;
    clearTimeout(delay);
    clearTimeout(clockTick);
    s={}; stack=[]; message=""; receipt=null; lastSource=null;
    cancel(false);
    state=initState({page:"center"});
    rendered=""; main.replaceChildren();
    stopped=true;
  }
  function destroy() {
    closeWeeklyShare();
    conceal();
    box.removeEventListener("focusin",taskFocus);
    box.removeEventListener("mouseover",taskFocus);
    box.removeEventListener("click",click);
    box.removeEventListener("change",change);
    box.removeEventListener("input",input);
    box.removeEventListener("keydown",keydown);
    popup.removeEventListener("cancel",escapeDialog);
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("focus",refresh);
    window.removeEventListener("blur",clearNames);
    document.removeEventListener("pointerdown",outside,true);
    window.removeEventListener("blur",dismissMenu);
    window.removeEventListener("resize",dismissMenu);
    document.removeEventListener("scroll",outside,true);
    box.remove();
  }
  function invoke(request) {
    const query = {page:state.page,action:request.action};
    if (state.page==="home" && state.reveal && request.action==="read") query.reveal=true;
    if (state.page==="detail") query.detailId=state.id;
    if (state.page==="tasks" && ["read","task"].includes(request.action)) {
      Object.assign(query,taskRequest(request));
    }
    if (["apps","detail","reverse"].includes(state.page) && state.period!=="all") {
      // Keep query dates separate from destructive operations' confirmed bounds.
      if (state.period==="today" || !validDates(state.from,state.to)) query.currentDay=true;
      else if (state.from && state.to) {
        query.rangeStart=state.from;
        query.rangeEnd=state.to;
      }
    }
    return Promise.resolve().then(()=>send({...query,...request}));
  }
  function host(request) {
    invoke(request).catch(()=>{if(!stopped){message=t("操作未完成","Action incomplete");render();}});
  }
  function needsRecheck(next) {
    if (!draft) return false;
    if (state.page==="tasks" && s.available!==next.available) return true;
    if (s.today!==next.today || draft.revision!==next.revision || s.fault!==next.fault || s.wipePending!==next.wipePending || s.paused!==next.paused || s.appPaused!==next.appPaused) return true;
    if (draft.kind==="recover" && JSON.stringify(s.restoreExclusions)!==JSON.stringify(next.restoreExclusions)) return true;
    if (!["rule","group","moreGroup","wipe","previewGroup"].includes(draft.kind)) return false;
    const boundary = groups => (groups||[]).filter(g=>!draft.groupId || g.id===draft.groupId).map(g=>{
      const p=g.privacy || {}, r=p.remote || {};
      return [g.id,g.title,g.canSend,g.canSendChallenge,g.sharing,g.challengeSharing,g.sharePlatform,g.offline,
        p.identityVerified,p.blocked,p.sharingPaused,p.pauseUnsaved,p.unsaved,p.staleLeave,p.withdrawn,
        r.owner,r.roleVersion,r.memberCount,r.sharing,r.challengeSharing,r.sharePlatform,
        pendingItems(g).map(item=>[item.kind,item.requiresReview])];
    });
    return JSON.stringify(boundary(s.groups))!==JSON.stringify(boundary(next.groups));
  }
  function invalidate() {
    if (!draft || stale) return;
    if (["enable","exclude"].includes(draft.kind)) host({action:"cancelPick"});
    draft=draft.kind==="delete" ? {kind:"delete",...cleanScope()} : {kind:draft.kind};
    stale=true;
    showDialog(true);
  }
  function apply(next,focus,move=false) {
    if (stopped) return;
    if (next?.protected || next?.fault==="locked") { conceal(); return; }
    if (!next) throw Error("Missing snapshot");
    if (!next.today || next.revision==null) throw Error("Missing snapshot");
    if (state.page==="compare" || weekly()) message="";
    if (weekly() && s.today && (s.today!==next.today || s.revision!==next.revision || s.history!==next.history)) {
      closeWeeklyShare();
      if (draft?.kind==="weekBuddy") cancel(false);
      state.q=""; state.category=""; lastSource=null;
      state.point=null;
    }
    if (state.page==="tasks") {
      if (next.taskError || next.taskCount==null && !next.draftTask || (next.fault && next.fault!=="permission")) {
        if (draft) cancel(false);
        state={...initState({page:"tasks"}),history:true};
        stack=[]; lastSource=null;
        next={today:next.today,revision:next.revision,fault:next.fault,taskError:true,paused:next.paused};
      } else if (state.pick && ((next.taskSummary?.count??next.taskCount)<2 ||
          s.today && (s.today!==next.today || s.revision!==next.revision) && selection().length)) {
        state.chosen=[]; state.comparing=false; state.pick=false; state.baseline=null;
        next={...next,taskCompare:null,receipt:null,previousTicket:null,nextTicket:null};
        state.ticketSource=null;state.selectionSource=null;
      }
      if (next.taskSummary) state.taskFilter={...criteria(),segment:next.taskSummary.segment};
      if (lastSource?.target&&!lastSource.key) {
        const i=next.tickets?.findIndex(r=>r.id===lastSource.target);
        if(i>=0)lastSource.key="ticket:"+i;
      }
      state.offset=next.offset || 0;
      state.receiptId=next.receipt?.id || null;
      clockBase=performance.now();
      clearTimeout(clockTick);
      if (next.timing && next.draftTask && !next.receipt && !state.history && !state.review) clockTick=setTimeout(drawClock,Math.ceil(1000-(next.draftTask.seconds%1)*1000)+5);
    }
    if (weekly() && state.returnRevision!=null && state.returnRevision!==next.revision) {
      state.q="";state.category="";lastSource={scroll:0};
    }
    if (weekly()) state.returnRevision=next.revision;
    const lost = needsRecheck(next);
    s=next;
    clearTimeout(delay);
    if (next.groupsPending) delay=setTimeout(refresh,1500);
    if (state.page==="home") {
      if (needsProtection() || !ranked(state.metric).result.some(row=>row.rank)) state.reveal=false;
      if (!state.reveal) s={...s,apps:(s.apps||[]).map(app=>({...app,name:""}))};
    }
    if (state.page==="sharing" && state.id && !s.groupsPending) {
      const index=groups().findIndex(g=>g.id===state.id);
      if (index>=0) {
        state.expanded=new Map([[state.id,true]]);
        lastSource={key:"moreGroup:"+index,target:state.id};
      } else message=t("找不到原小组，请先核对当前小组。","That group is unavailable. Check your memberships.");
      state.id=undefined;
    }
    if (state.page==="detail" && s.apps?.length===1) state.id=s.apps[0].id;
    if (state.page==="compare") {
      if (unknown() || s.fault==="reset") {
        s={...s,apps:[]};
        state.ids=[];
      } else {
        state.ids=state.ids.filter(id=>s.apps?.some(a=>a.id===id));
      }
    }
    if (weekly() && s.period) {
      state.period="custom";state.from=s.period.start;state.to=s.period.end;
    } else setRange();
    if (lost) invalidate();
    else if (draft?.kind==="previewGroup" && !stale) showDialog();
    render(focus,move);
    if (lastSource && main.isConnected) {
      const {scroll,key,target} = lastSource;
      lastSource=null;
      if (scroll!=null) scrollHost().scrollTop=scroll;
      focusAt({key,target},main,true);
    }
  }
  const failureText = t("操作未确认，可能已停发或未保存。请核对本机权限、可用空间和最新状态。","Result unconfirmed. Changes may be unsaved or sending paused. Check permissions, storage and current status.");
  function update(next) {
    if (next?.protected || next?.fault==="locked") { conceal(); return; }
    if (busy) {needsRefresh=true;return;}
    sequence++;
    apply(next);
  }
  // Reuse only the current, visible comparison. Each native call touches at
  // most one archive month. Never merge slices from different policy revisions.
  async function readComparison(seq) {
    const ids=state.ids.slice();
    const read=(from,to,selected)=>invoke({action:"read",rangeStart:from,rangeEnd:to,compareIds:selected});
    const interrupted=snap=>seq!==sequence || stopped || snap?.protected ||
      (snap?.fault && snap.fault!=="permission");
    let from=state.from, to=state.to;
    if (!s.today && !from && !to) {
      // Both hosts return only the current day and policy metadata for an
      // unbounded comparison. The actual picker always uses a bounded read.
      const initial=await invoke({action:"read",compareIds:[]});
      if (interrupted(initial) || !initial?.today) return initial;
      [from,to]=calendarRange(initial.today);
      state.from=from;state.to=to;
    }
    const delta=s.comparisonLoaded && ids.length && compareDays()>1;
    if (!compareDays() || !ids.length || delta) {
      const day=s.today || to;
      const snapshot=await read(day,day,delta && to===day ? ids : []);
      if (interrupted(snapshot)) return snapshot;
      if (!delta) return {...snapshot,comparisonLoaded:true};
      if (snapshot.today===day && snapshot.revision===s.revision) {
        const previous=new Map(s.apps.filter(a=>ids.includes(a.id)).map(a=>[a.id,records(a)]));
        for (const app of snapshot.apps) {
          const old=previous.get(app.id);
          if (old) app.rows=old.filter(r=>r.date!==day).concat(records(app));
        }
        return {...snapshot,comparisonLoaded:true};
      }
      // Discard the old graph before waiting on archive IO after a deletion.
      s={...snapshot,apps:[],comparisonLoaded:false};
      render();
      [from,to]=calendarRange(snapshot.today) || [from,to];
    }
    for (let attempt=0;attempt<2;attempt++) {
      const accumulated=new Map(ids.map(id=>[id,[]]));
      let revision, end=to;
      while (end>=from) {
        const month=end.slice(0,7)+"-01";
        const start=month>from ? month : from;
        const next=await read(start,end,ids);
        if (interrupted(next)) return next;
        const range=calendarRange(next.today);
        if ((range && range[1]!==to) || (revision!=null && revision!==next.revision)) {
          if (range) [from,to]=range;
          break;
        }
        revision=next.revision;
        for (const app of next.apps) {
          const rows=accumulated.get(app.id);
          if (rows) rows.push(...records(app));
          if (start===from) app.rows=rows || [];
        }
        if (start===from) return {...next,comparisonLoaded:true};
        end=dateAt(start,-1);
      }
    }
    throw Error("Comparison changed during read");
  }
  async function refresh() {
    if (stopped || document.hidden) return;
    if (busy) {needsRefresh=true;return;}
    const seq = ++sequence;
    try {
      // History has no ticking clock. Poll protection and revision only, and
      // recompute a page on an explicit query, a write or Beijing midnight.
      if (state.page==="tasks" && (s.taskSummary || s.taskError)) {
        const stamp=await send({page:"tasks",action:"read",timerOnly:true});
        if (stopped || seq!==sequence) return;
        if (stamp?.protected || stamp?.fault==="locked") return conceal();
        if (stamp?.today && stamp.today===s.today && stamp.revision===s.revision && stamp.fault===s.fault &&
            stamp.paused===s.paused && (s.taskError || (!stamp.taskError && stamp.taskCount===s.taskCount &&
            stamp.available===s.available && stamp.timing===s.timing))) return;
      }
      let next=weekly()?await weeks.read(state,send,()=>seq===sequence&&!stopped,s):state.page==="compare" ? await readComparison(seq) : await invoke({action:"read"});
      if (seq!==sequence || stopped) return;
      if (next?.today && !next.protected && !next.fault && state.period!=="today" &&
          ["apps","detail","reverse"].includes(state.page)) {
        const range=calendarRange(next.today);
        if (range && (range[0]!==state.from || range[1]!==state.to)) {
          [state.from,state.to]=range;
          next=await invoke({action:"read"});
          if (seq!==sequence || stopped) return;
        }
      }
      if (weekly() && s===next) return;
      apply(next);
    } catch {
      if (seq!==sequence || stopped) return;
      s={};state.reveal=false;
      if (state.page==="tasks") {
        state={...initState({page:"tasks"}),history:true};
        stack=[];lastSource=null;message=failureText;
      } else if (weekly()) {
        closeWeeklyShare();
        message=t("无法核对本机数据，已收起结果。","Could not verify this device’s data. Results hidden.");
      } else if (state.page==="compare") {
        state.ids=[];
        message=t("无法核对本机汇总，已隐藏对比结果。","Could not verify local totals. Comparison hidden.");
      } else message=failureText;
      cancel(false);
      render();
    }
  }
  function scrollHost() {
    for (let el=root;el;el=el.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(el).overflowY)) return el;
    }
    return document.scrollingElement || document.documentElement;
  }
  function navigate(page,id,metric) {
    const target = {page,id,metric};
    const weekStart=weekly()?s.period?.start:null;
    if (state.page==="weekly") closeWeeklyShare();
    const source = returnFocus || remember();
    if (draft) cancel(page===state.page);
    if (state.page==="home") {
      revealEpoch++; sequence++;
      const restore=source?.key?.startsWith("rank:") ? "reveal" : source?.key;
      const focus=state.metric==="keys" ? restore : state.metric+"|"+(restore || "");
      const next = {action:"navigate",...target,focus};
      state.reveal=false; s={}; rendered=""; main.replaceChildren();
      host(next);
      return;
    }
    if (page==="back") {
      if (!stack.length) {host({action:"back"});return;}
      const prev = stack.pop();
      state = prev.state;
      lastSource = prev;
    } else {
      if (page===state.page) return;
      if (!pages.includes(state.page) || !pages.includes(page)) stack.push({state,scroll:scrollHost().scrollTop,key:source?.key,target:source?.target});
      if (["reverse","detail"].includes(page)) Object.assign(target,{period:state.period,from:state.from,to:state.to});
      if (page==="compare") {
        const useRange=state.period!=="today" && compareDays()>0;
        Object.assign(target,useRange ? {period:"custom",from:state.from,to:state.to} :
          {period:"d30",from:dateAt(s.today,-29),to:s.today});
      }
      state=initState(target);
      if (weekStart && weekly()) state.pinned=weekStart;
      if (page==="compare" && compareDays()>90) state.bucket="month";
      lastSource={scroll:0,key:pages.includes(page)?page:undefined};
    }
    clearTimeout(clockTick);
    message=""; s={}; render(); void refresh();
  }
  async function run(action,params={},mode="save") {
    if (busy || stopped) return;
    const focus = returnFocus || remember(), seq=++sequence;
    busy=true;
    if (draft) showDialog();
    try {
      const next=await invoke({action,revision:draft?.revision??s.revision,...params});
      if (seq!==sequence || stopped) return;
      busy=false;
      message="";
      if (next?.protected || next?.fault==="locked") {conceal();return;}
      if (!next?.today || next?.error) throw Error("Rejected");
      if (mode==="pick" || mode==="preview") {
        apply(next);
        if (stale) return;
        if (mode==="pick") {
          const candidate = next.candidate;
          if (draft) {
            if (candidate && !draft.candidates.some(a=>a.id===candidate.id)) draft.candidates.push(candidate);
            draft.agree=false;
            showDialog();
          } else if (candidate) open("exclude",{candidate});
        } else {
          if (!next.preview?.count || !next.preview?.token) draft.error=t("未命中可删除记录，请重选范围。","No records matched. Adjust the scope.");
          else {draft.stage=true;draft.preview=next.preview;}
          showDialog(true);
        }
        return;
      }
      if (draft) cancel(false);
      if (action==="task") {
        if (["finish","repeat"].includes(params.op)) {
          while(stack.at(-1)?.state.page==="tasks") stack.pop();
          scrollHost().scrollTop=0;
          state={...initState({page:"tasks"}),history:params.op==="finish",kind:String(next.receipt?.kind??next.draftTask?.kind??0)};
        } else if (["delete","clear"].includes(params.op)) {
          Object.assign(state,{chosen:[],baseline:null,comparing:false,pick:false,ticketSource:next.receipt?{target:next.receipt.id}:null});
          if(params.op==="clear")state.taskFilter=initialFilter();
        }
      }
      if (action==="reset") {
        host({action:"resetDone"});
        conceal();
        return;
      }
      if (["wipe","forget"].includes(action)) {
        stack=[];
        state=initState({page:"local"});
      }
      if (action==="wipe" && next.rowCount===0 && !next.duration && !next.detailCount && !next.shortcutCount) {
        const text=params.extended ?
          t("本机历史和本机好友累计已清除。成员、共享决定与撤回待办保留。请核对接续状态。",
            "Local history and local group totals cleared. Membership, permissions and pending requests remain. Check group baselines.") :
          t("本机历史已清除。保留应用保护规则、本机好友累计与撤回待办。",
            "Local history cleared. App protections, local group scores and pending requests remain.");
        receipt={text,revision:next.revision,count:0,duration:next.duration,detail:0,short:0,today:next.today};
      }
      apply(next,focus,true);
    } catch (error) {
      if (stopped || seq!==sequence) return;
      busy=false;
      if (action==="group") {
        // Never surface arbitrary server strings, tokens or endpoint details.
        const reason=String(error);
        message=/dayConflict|北京时间次日/.test(reason) ?
          t("今天已有成绩，无法安全合并。本组保持停发，请在北京时间次日零点后再试。仍可撤回。","Existing daily scores cannot be merged. Retry after Beijing midnight. Withdrawal remains available.") :
          /oldService|升级好友榜/.test(reason)?t("服务版本过旧，请联系管理员升级。待办已保留。","Ask the administrator to upgrade. Requests retained.") :
          /syncBusy|正在同步/.test(reason)?t("正在同步，请稍后重新核实。","Sync in progress. Recheck shortly.") :
          t("操作尚未确认，请核对本组状态。身份失效可在好友榜找回。","Not confirmed. Check this group and recover expired membership in Groups.");
        cancel(false); needsRefresh=true; render(focus,true);return;
      }
      if (action==="task") {
        s={};
        state=initState({page:"tasks"});stack=[];lastSource=null;
        message=t("状态已变化或保存失败，请核对最新任务。","State changed or save failed. Check your tasks.");
        cancel(false); render(); needsRefresh=true; return;
      }
      message=action==="pick" ? t("未添加软件。请核对本机签名和安装状态，或重新选择。","No app added. Check the local signature and installation, then select again.") : failureText;
      if (draft) invalidate();
      else render(focus,true);
      needsRefresh=true;
    } finally {
      if (seq===sequence && !stopped) {
        busy=false;
        if (needsRefresh) {needsRefresh=false;void refresh();}
      }
    }
  }
  function submit() {
    if (!ready()) return;
    if (stale) {
      const scope=cleanScope();
      open("delete",scope);
      return;
    }
    const {kind,id,mode,short,category,star,release,detail,choice}=draft;
    const commit=(action,params={})=>run(action,{...params,confirmed:true});
    switch(kind) {
      case "taskRemove": return commit("task",{op:draft.op,id,offset:draft.op==="clear"?0:state.offset});
      case "taskSwitch": {
        const {tab,patch,key}=draft;
        cancel(false);
        if (tab!=null) {state.chosen=[];taskTab(tab)}
        else filterTasks(patch,key,true);
        return;
      }
      case "taskFavorites": return commit("task",{op:"favorites",mask:kinds.reduce((a,_,i)=>draft["cat"+i]?a|(1<<i):a,0)});
      case "taskFilters": case "taskDates": {
        const patch=kind==="taskFilters"?{cats:kinds.map((_,i)=>i).filter(i=>draft["cat"+i]),len:Number(draft.len),longest:!!draft.longest}:
          {period:"custom",from:draft.startDay,to:draft.endDay};
        cancel();
        filterTasks(patch,kind);
        return;
      }
      case "enable": return commit(kind,{duration:!!draft.duration,excludeIds:draft.candidates.map(a=>a.id)});
      case "disable":
        if (draft.clear && !draft.stage) {draft.stage=true;showDialog(true);return;}
        return commit(kind,{clear:!!draft.clear});
      case "rule": return commit(kind,{id,mode,short:!!short,category,star,release:!!release,detail:!!detail});
      case "exclude": return commit(kind,{id:draft.candidate.id});
      case "delete":
        if (!draft.stage) return run("preview",cleanScope(),"preview");
        return commit(kind,{...cleanScope(),token:draft.preview.token});
      case "forget": return commit(kind,{id,keepExcluded:draft.keepExcluded,release:!!release});
      case "wipe": return commit(kind,{extended:!!draft.extended});
      case "recover": return commit("restore",{globalShort:false});
      case "resolve": return commit(kind,{id,choice,release:!!release});
      case "group": return commit(kind,{groupId:draft.groupId,op:draft.op,targetMemberId:draft.targetMemberId,
        roleVersion:draft.roleVersion,memberCount:draft.memberCount,
        acknowledge:!!draft.agree});
      case "duration": case "globalShort": case "logging": return commit(kind,{value:draft.value});
      case "clearLog": case "reset": return commit(kind);
    }
  }

  async function groupAction(g,op) {
    const groupId=g.id;
    if (draft) cancel();
    if (["retry","verify","retryChallenge","retryPlatform","retryDisable","retryLeave"].includes(op)) {
      return run("group",{groupId,op,confirmed:true});
    }
    if (op==="transfer") {
      await run("group",{groupId,op:"members"});
      const current = groupById(groupId);
      if (!current || !confirmed(current)?.owner || current.offline || stopped) return;
    }
    const latest=groupById(groupId);
    const remote=confirmed(latest);
    open("group",{groupId,op,roleVersion:remote?.roleVersion,memberCount:remote?.memberCount,needsAgree:op.startsWith("enable") ||
      ["disable","leave","transfer","dissolve"].includes(op) || (op==="remove" && !cleared(latest))});
  }
  let sharingWeek=false;
  function closeWeeklyShare() {
    if (!sharingWeek) return;
    sharingWeek=false;
    void send({action:"weekClose"}).catch(()=>{});
  }
  function chooseWeek(pinned) {
    closeWeeklyShare();
    state.pinned=pinned; state.point=null;
    s={}; render(); void refresh();
  }
  function point(i) {
    const max=main.querySelectorAll(".wk-stick").length;
    state.point=Math.max(0,Math.min(i,max-1));
    render({key:"wkPoint:"+state.point},true);
  }
  function click(event) {
    const ring=event.target.closest(".tr-ring");
    if (ring && event.target===ring && !stopped && !busy && s.taskSummary?.seconds) {
      const rect=ring.getBoundingClientRect();
      const angle=Math.atan2(event.clientX-rect.left-rect.width/2,rect.top+rect.height/2-event.clientY);
      let until=((angle/(2*Math.PI)+1)%1)*s.taskSummary.seconds;
      for (const g of [...s.taskSummary.groups].sort((a,b)=>b.seconds-a.seconds||a.k-b.k)) {
        until-=g.seconds;
        if (until<0) {
          const label=ring.parentElement.querySelector('[data-do="taskClass:'+g.k+'"]');
          label.focus({preventScroll:true});label.click();break;
        }
      }
      return;
    }
    const chart=event.target.closest(".plot");
    if (chart && state.page==="compare" && !stopped) {
      const rect=chart.getBoundingClientRect();
      inspectPoint(Math.round((event.clientX-rect.left)/rect.width*Number(main.querySelector('[data-field="point"]').max)));
      return;
    }
    const target=event.target.closest("button[data-do]");
    if (!target || target.disabled || !box.contains(target) || stopped) return;
    const [key,index,op] = target.dataset.do.split(":");
    if (key==="hide") {
      host({action:"hide"});
      conceal();
      return;
    }
    if (busy) return;
    // Safari doesn't focus buttons on pointer clicks. Capture this exact visible source.
    if (active()!==target) target.focus({preventScroll:true});
    if (menuSource?.el.contains(target)) closeMenu();
    const app=s.apps?.[index];
    message="";
    switch (key) {
      case "wkGo": navigate(index,["detail","distribution"].includes(index)?state.id:undefined);break;
      case "wkPrev": chooseWeek(dateAt(s.period.start,-7));break;
      case "wkNext": chooseWeek(dateAt(s.period.start,7));break;
      case "wkLast": chooseWeek(undefined);break;
      case "wkKey": navigate("keyWeek",decodeURIComponent(index));break;
      case "wkApp": if (app) navigate("changeDay",app.id,state.page==="distribution"?"keys":state.metric); break;
      case "wkTab": state.tab=Number(index);render();void refresh();break;
      case "wkMeet": open("weekBuddy");break;
      case "wkSize": state.size=Number(index);state.point=null;render();break;
      case "wkPoint": point(Number(index));break;
      case "wkSign": state.sign=Number(index);render();break;
      case "wkClear": state.q="";state.category="";state.sign=0;render({key:"q"},true);break;
      case "wkMetric": state.metric=index;state.point=null;render();break;
      case "wkShare":
        if (state.page==="weekly" && s.period) {
          sharingWeek=true;
          host({action:"weekShare",from:s.period.start,to:s.period.end,history:s.history});
        }
        break;
      case "cancel": cancel();break;
      case "submit": void submit();break;
      case "reload": void refresh();break;
      case "settings": case "friends": case "pause":
        if (draft) cancel();
        if (key!=="pause" && state.page==="home") {state.reveal=false;rendered=""; main.replaceChildren();}
        host({action:key});break;
      case "back":
        if (state.page==="tasks") { taskBack(); break; }
        navigate(key);break;
      case "tasks": case "center": case "access": case "sharing": case "local": navigate(key);break;
      case "taskTab": taskTab(Number(index));break;
      case "taskRetry": message="";readTask();break;
      case "taskDates": open(key,{startDay:s.taskSummary?.from||s.today,endDay:s.taskSummary?.to||s.today});break;
      case "taskFilters":case "taskFavorites":{
        const f=criteria(), fields={len:f.len,longest:f.longest};
        kinds.forEach((_,i)=>fields["cat"+i]=key==="taskFilters"?f.cats.includes(i):!!(s.taskFavorites&(1<<i)));
        open(key,fields);break;
      }
      case "taskReset":filterTasks({...initialFilter(),from:undefined,to:undefined},"taskPeriod");break;
      case "taskSeg":state.taskFilter={...criteria(),segment:criteria().segment+Number(index)};readTask({key:target.dataset.do,scroll:scrollHost().scrollTop});break;
      case "taskMetric":state.taskMetric=index==="1"?"count":"time";render();break;
      case "taskLongest":drillTask({longest:true});break;
      case "taskClass":case "taskRow":drillTask({cats:[Number(index)]});break;
      case "taskDay":{const d=s.taskSummary.trend[index].date;drillTask({period:"custom",from:d,to:d});break}
      case "taskAll":drillTask({});break;
      case "taskPick":
        if (state.review) drillTask({},true);
        else {state.pick=!state.pick;state.chosen=[];state.baseline=null;render()}
        break;
      case "taskDrop":state.chosen.splice(Number(index),1);render({key:"taskPick"},true);break;
      case "taskCompare":
        if(selection().length>=2&&selection().length<=4){
          state.selectionSource={...remember(),scroll:scrollHost().scrollTop};
          state.comparing=true;
          if(!selection().some(r=>r.id===state.baseline))state.baseline=selection()[0].id;
          readTask();
        }
        break;
      case "taskView":loadTicket(s.taskCompare[index].id,state.offset);break;
      case "taskBase":state.baseline=s.taskCompare[index].id;render({key:"taskBasis"},true);break;
      case "taskEdit":taskBack();break;
      case "taskPrev":loadTicket(s.previousTicket,state.offset);break;
      case "taskNext":loadTicket(s.nextTicket,state.offset);break;
      case "task": {
        const item=s.draftTask;
        if (index==="repeat" && s.receipt) {
          void run("task",{op:"repeat",id:s.receipt.id,confirmed:true});
        } else if (index==="discard" || index==="clear") {
          open("taskRemove",{op:index,id:index==="discard"?item.id:undefined,label:item?taskLabel(item):""});
        } else {
          const params={op:index,id:item?.id,kind:Number(state.kind),confirmed:true};
          if (index==="finish") Object.assign(params,{receiptId:item.id,offset:0});
          void run("task",params);
        }
        break;
      }
      case "ticket": {
        const r=s.tickets?.[index];
        if(!r)break;
        if(!state.pick)loadTicket(r.id,state.offset);
        else {
          const found=selection().findIndex(x=>x.id===r.id);
          if(found>=0)state.chosen.splice(found,1);
          else if(selection().length<4)state.chosen.push({id:r.id,number:r.number,kind:r.kind});
          render();
        }
        break;
      }
      case "taskDelete": {
        const item=s.receipt;
        if (item) open("taskRemove",{op:"delete",id:item.id,label:join(taskLabel(item),item.end,watchTime(item.seconds))});
        break;
      }
      case "tickets": loadTicket(null,Number(index));break;
      case "manage": navigate("access");break;
      case "health": navigate("local");break;
      case "pendingInfo": case "sharingList": navigate("sharing");break;
      case "apps": navigate("apps",undefined,state.metric);break;
      case "compare": navigate("compare",currentApp()?.id,metrics[state.metric] ? state.metric : "keys");break;
      case "removeApp":
        state.ids.splice(Number(index),1);
        reloadComparison();
        focusAt({key:"addApp"},main);
        break;
      case "point": inspectPoint(Number(main.querySelector('[data-field="point"]').value)+Number(index));break;
      case "metric": clearNames();state.metric=index;render();break;
      case "reveal":
        if (state.reveal) clearNames();
        else void revealNames();
        break;
      case "rank": {
        const item=ranked(state.metric).result[index];
        if (item?.rank) navigate("detail",item.app.id);
        break;
      }
      case "detail": if (app) navigate("detail",app.id);break;
      case "reverse": navigate("reverse",undefined,index || "left");break;
      case "key": {
        if (currentApp()?.mode!==3) break;
        const pair = keyTotals(rangeRows(currentApp()),"keyCounts")[index];
        if (pair) navigate("reverse",undefined,"key:"+pair[0]);
        break;
      }
      case "appPause":
        if (s.enabled && typeof s.appPaused==="boolean" && !needsProtection()) void run(key,{value:!s.appPaused});
        break;
      case "compact": case "hotkey":
        void run(key,{value:!s[key]});break;
      case "enable":
        if (needsProtection()) break;
        if (s.enabled) open("disable");
        else open("enable",{candidates:[],needsAgree:true});
        break;
      case "duration": case "logging":
        if (s[key]) void run(key,{value:false});
        else open(key,{value:true,needsAgree:key==="duration"});
        break;
      case "globalShort": case "stopShort": open("globalShort",{value:key==="globalShort" && !s.globalShort});break;
      case "more": void showMenu(target).catch(dismissMenu);break;
      case "clearLog": open(key);break;
      case "recover":
        if (s.wipePending!=null) {navigate("local");break;}
        if (s.fault==="permission") host({action:"settings"});
        else if (state.page==="home") navigate("center");
        else open(key,{needsAgree:true});break;
      case "wipe": open(key,{needsAgree:true,extended:!!s.wipePending});break;
      case "reset": open(key,{needsAgree:true});break;
      case "check": void run(key);break;
      case "pick": void run("pick",{},"pick");break;
      case "unpick": draft.candidates.splice(Number(index),1);draft.agree=false;showDialog();break;
      case "modes": state.showModes=!state.showModes;render();break;
      case "favorite":
        // Keep the current permission scope and revision. A star cannot grant access.
        if (app && !needsProtection()) void run("rule",{id:app.id,mode:app.mode,short:!!app.short,star:!app.star,confirmed:true});
        break;
      case "rule":
        if (app) open("rule",{id:app.id,mode:app.mode,star:!!app.star,category:app.category || "",short:!!app.short});
        break;
      case "mode":
        if (draft.mode!==Number(index)) {
          Object.assign(draft,{mode:Number(index),release:false,detail:false,short:false});
          showDialog();
        }
        break;
      case "delete": case "deleteAll": case "clearAll": {
        if (key==="delete" && !app) break;
        const [from,to]=state.page==="detail" ? [state.from,state.to] : span(app?[app]:s.apps);
        open("delete",{id:app ? app.id : "*",from,to,type:"rows",full:key==="clearAll"});break;
      }
      case "forget": case "excludeClean":
        if (app) open("forget",{id:app.id,keepExcluded:key==="excludeClean"});break;
      case "resolve": if (app) open("resolve",{id:app.id,choice:""});break;
      case "scopeHelp": open("scopeHelp");break;
      case "foldGroup":
        (state.expanded??=new Map()).set(groups()[index].id,target.getAttribute("aria-expanded")!=="true");
        render();break;
      case "moreGroup": void showMenu(target,groups()[index]).catch(dismissMenu);break;
      case "locateGroup": {
        cancel(false);
        const g=groups()[index], item=pendingItems(g)[0];
        const op=g.privacy.staleLeave?"discardLeave":item?.requiresReview?item.kind:shares[item?.kind]?.retry;
        const node=main.querySelector(`[data-do="group:${index}:${op}"]`);
        if(node){node.focus();node.scrollIntoView({block:"nearest"});}
        else {message=t("请核对本组待办","Review this group's pending items");render();}
        break;
      }
      case "previewGroup": open("previewGroup",{groupId:groups()[index].id});break;
      case "group": void groupAction(groups()[index],op);break;
      case "retryAll": {
        const g=groupById(draft.groupId);
        if(!confirmed(g)) void groupAction(g,"verify");
        else if(pendingItems(g).some(item=>item.requiresReview)||g.privacy.staleLeave) {
          cancel(); message=t("请在本组逐项核对撤回范围。","Review each pending scope below."); render();
        } else void run("group",{groupId:g.id,op:"retry",confirmed:true});
        break;
      }
    }
  }
  function input(event) {
    const key=event.target.dataset.field;
    if (busy || event.isComposing || !key) return;
    if (key==="point") inspectPoint(Number(event.target.value));
    if (key==="q") {state.q=event.target.value;render();}
    if (key==="category" && draft) draft.category=event.target.value;
  }
  function change(event) {
    const key=event.target.dataset.field;
    if (busy || !key || stopped) return;
    const value=event.target.type==="checkbox"?event.target.checked:event.target.value;
    if (state.page==="tasks" && !draft) {
      if (key==="taskPeriod") {
        event.target.value=criteria().period;
        if (value==="custom") open("taskDates",{startDay:s.taskSummary?.from||s.today,endDay:s.taskSummary?.to||s.today});
        else filterTasks({period:value,from:undefined,to:undefined},key);
        return;
      }
      if (key==="taskBasis") {state.baseline=s.taskCompare[value].id;render({key});return;}
    }
    if (weekly() && !draft) {
      if (key==="wkWeek") {chooseWeek(value===calendarRange(s.today).week[0]?"current":value);return;}
      if (key==="wkMetric") {state.metric=value;state.point=null;}
      if (key==="wkCategory") state.category=value;
      if (key==="wkSort") state.sort=value;
      render(); return;
    }
    if (draft) {
      if (stale) return;
      draft[key]=value;
      if (key==="category") return;
      if (["extended","duration","targetMemberId"].includes(key)) draft.agree=false;
      if (key==="choice") draft.release=false;
      if (key==="short") {draft.release=false;draft.detail=false;}
      if (key==="clear") draft.stage=false;
      draft.error="";
      showDialog();
      return;
    }
    if (state.page==="compare") {
      if (key==="point") { inspectPoint(Number(value)); return; }
      if (key==="addApp") {
        const app=s.apps?.[value];
        if (!app || state.ids.includes(app.id) || state.ids.length>=4) return;
        state.ids.push(app.id);
        reloadComparison();
        return;
      }
      if (key==="bucket") {
        const day=trendData().periods[state.cursor]?.dates.at(-1);
        state.bucket=value;
        const i=day ? trendData().periods.findIndex(p=>p.dates.includes(day)) : -1;
        state.cursor=i<0 ? null : i;
      } else state[key]=value;
      if (["period","from","to"].includes(key)) {
        setRange();
        state.bucket=compareDays()>90 ? "month" : "day";
        state.cursor=null;
        reloadComparison();
      } else render();
      return;
    }
    if (key==="period" && value==="custom") [state.from,state.to]=[s.today,s.today];
    state[key]=value;
    setRange();
    if (["period","from","to"].includes(key)) {
      // Discard the previous range before repainting or accepting a deletion.
      s={...s, apps:(s.apps || []).map(app=>({...app,rows:[]}))};
      if (validDates(state.from,state.to)) void refresh();
      else sequence++;
    }
    render();
  }
  function keydown(event) {
    if (!popup.open && !busy && state.page==="tasks" && event.key==="Escape" && !event.target.matches("input,select")) {
      event.preventDefault();
      if (state.receiptId||state.comparing)taskBack();
      else if (state.pick){state.pick=false;state.chosen=[];state.baseline=null;render({key:"taskPick"},true)}
      else if(stack.length)taskBack();
      return;
    }
    if (weekly() && !popup.open && event.target.closest?.(".wk-stick") && ["ArrowLeft","ArrowRight"].includes(event.key)) {
      event.preventDefault();point(state.point==null?main.querySelectorAll(".wk-stick").length-1+(event.key==="ArrowLeft"?-1:1):state.point+(event.key==="ArrowLeft"?-1:1));return;
    }
    if (menuSource) {
      if (["Escape","Tab"].includes(event.key)) {event.preventDefault();closeMenu();return;}
      if (["ArrowDown","ArrowUp","Home","End"].includes(event.key)) {
        event.preventDefault();
        const buttons=[...menuSource.el.querySelectorAll("button:enabled")];
        const next=buttons.indexOf(active())+(event.key==="ArrowUp"?-1:1);
        buttons[event.key==="Home"?0:event.key==="End"?buttons.length-1:(next+buttons.length)%buttons.length]?.focus();
        return;
      }
    }
    if(!popup.open && event.target.closest?.("nav") && ["ArrowLeft","ArrowRight"].includes(event.key)){
      event.preventDefault();
      const page=pages[(pages.indexOf(state.page)+(event.key==="ArrowLeft"?pages.length-1:1))%pages.length];
      navigate(page);return;
    }
    if (popup.open && event.key==="Tab") {
      const focusable=[...popup.querySelectorAll("button:enabled, input:enabled, select:enabled, summary, [tabindex='0']")].filter(el=>el.getClientRects().length);
      const first=focusable[0], last=focusable.at(-1);
      if (first && (event.shiftKey ? active()===first || !focusable.includes(active()) : active()===last)) {
        event.preventDefault(); (event.shiftKey ? last : first).focus();
      }
    }
    if (popup.open && event.key==="Enter" && focusKey(active())==="submit" && active().classList.contains("danger")) event.preventDefault();
  }
  function escapeDialog(event) {
    event.preventDefault();
    if (!busy) cancel();
  }
  let revealEpoch=0;
  async function revealNames() {
    if (state.page!=="home" || needsProtection() || !ranked(state.metric).result.some(r=>r.rank)) return;
    const epoch=++revealEpoch, revision=s.revision;
    try {
      if (options.nativeBar && !await send({action:"confirmReveal"})) return;
      if (stopped || epoch!==revealEpoch || document.hidden || revision!==s.revision ||
          needsProtection() || state.page!=="home") return;
      state.reveal=true;
      await refresh();
    } catch { clearNames(); }
  }
  function clearNames() {
    if (draft?.kind==="previewGroup") cancel(false);
    // AppKit temporarily transfers focus to our own confirmation sheet.
    if (options.platform!=="mac" || state.reveal) revealEpoch++;
    if (!state.reveal || state.page!=="home") return;
    // Invalidate pending reads and purge names from the snapshot as well as the visible DOM.
    state.reveal=false;
    if (!busy) sequence++;
    s={...s,apps:(s.apps||[]).map(a=>({...a,name:""}))};
    rendered="";
    render();
  }
  function back() {
    if (stopped || busy || popup.open) return;
    closeMenu(false);
    if (state.page==="tasks") taskBack();
    else if (state.page!=="home") navigate("back");
  }
  function visibility() {
    if (document.hidden) { revealEpoch++; closeMenu(false); clearNames(); }
    if (document.hidden && (weekly() || ["home","compare","tasks"].includes(state.page))) {
      clearTimeout(clockTick);
      if (state.page==="tasks") {state=initState({page:"tasks"});stack=[];lastSource=null;}
      if (state.page==="compare") state.ids=[];
      sequence++;
      state.reveal=false;
      s={};
      busy=false;
      cancel(false);
      rendered=""; main.replaceChildren();
    } else if (!document.hidden) void refresh();
  }
  function taskFocus(event) {
    const bar=main.querySelector(".tr-plot");
    if (bar?.contains(event.target)) main.querySelector(".tr-hint").textContent=event.target.closest("button")?.title||t("点日期查看结算单","Select a day to see receipts");
    const item=event.target;
    if (event.type!=="focusin" || !item.closest(".tr-record, [data-do^='tickets:']")) return;
    // Tab may scroll the row to the bottom behind the sticky selection bar.
    requestAnimationFrame(()=>{
      if(stopped || active()!==item || !main.contains(item))return;
      const sticky=main.querySelector(".tr-pick");
      if(!sticky)return;
      const host=scrollHost(), row=item.getBoundingClientRect(), limit=sticky.getBoundingClientRect().top-8;
      if(row.bottom>limit)host.scrollTop+=row.bottom-limit;
    });
  }
  box.addEventListener("focusin",taskFocus);
  box.addEventListener("mouseover",taskFocus);
  box.addEventListener("click",click);
  box.addEventListener("change",change);
  box.addEventListener("input",input);
  box.addEventListener("keydown",keydown);
  popup.addEventListener("cancel",escapeDialog);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("focus",refresh);
  window.addEventListener("blur",clearNames);
  document.addEventListener("pointerdown",outside,true);
  window.addEventListener("blur",dismissMenu);
  window.addEventListener("resize",dismissMenu);
  document.addEventListener("scroll",outside,true);
  if (state.page==="tasks") {
    // Only explicit entry points can carry the transient day or completion ID.
    if (options.id) {state.history=true;state.receiptId=options.id;state.id=null}
    else if (options.metric==="review") {state.review=true;state.taskFilter=initialFilter("week")}
    else if (options.from && options.from===options.to && /^\d{4}-\d{2}-\d{2}$/.test(options.from)) {
      state.history=true;state.taskFilter={...initialFilter("custom"),from:options.from,to:options.to};
    }
  }
  if (options.focus) {
    const [metric,key]=options.focus.split("|",2);
    if (state.page==="home" && key && ["meters","clicks"].includes(metric)) state.metric=metric;
    lastSource={key:key || options.focus};
  }
  render();
  void refresh();
  return {update,refresh,destroy,conceal,back,clearNames,appearance(dark){box.classList.toggle("dark",dark);}};
};

