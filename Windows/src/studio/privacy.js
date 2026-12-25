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
    center:t("隐私概览","Overview"), access:t("应用权限","App permissions"),
    sharing:t("数据共享","Sharing"), local:t("本机数据","Local data"),
    apps:t("应用统计","App statistics"), detail:t("应用详情","App details"), reverse:t("操作分布","Distribution")
  };
  const metrics = {
    keys:t("按键次数","Key presses"), clicks:t("鼠标点击","Clicks"), meters:t("光标移动","Cursor"),
    left:t("左键","Left"), right:t("右键","Right"), middle:t("中键","Middle"),
    notches:t("滚轮格数","Wheel"), scroll:t("连续滚动","Continuous scroll"),
    active:t("输入活跃","Active time"), focus:t("前台停留","Foreground")
  };
  const units = {meters:t("米","m"), notches:t("格","notches"), scroll:t("点","pts"), focus:t("秒","s"), active:t("秒","s")};
  const format = (metric, value) => value == null ? missing : `${value>0 && value<0.01?t("小于 0.01","&lt;0.01"):n(value)} ${units[metric] ?? t("次","times")}`;
  const shield = '<svg width="28" height="31" viewBox="0 0 28 31" fill="none" aria-hidden="true"><path d="M14 2 26 6v8c0 7-5 11-12 15C7 25 2 21 2 14V6Z" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="1.7"/><path d="m8 14 4 4 8-8" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const btn = (key, label, cls = "", disabled = false, attr = "") =>
    `<button type="button" class="${cls}" data-do="${esc(key)}" ${disabled ? "disabled" : ""} ${attr}>${label}</button>`;
  const link = (key, label, disabled) => btn(key, label + ' <span aria-hidden="true">›</span>',"link",disabled);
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
  const hide = () => btn("hide", t("紧急隐藏","Hide now"),"guard");
  const pausedText = () => s.paused ? t("恢复统计","Resume") : t("暂停全部","Pause all");
  const rules = t("只在本机判断前台和必要的鼠标接收软件。不读取窗口内容、网址、文档或输入原文。", "Only the foreground and necessary mouse targets are identified locally. Window contents, URLs, documents and typed text are excluded.");
  const timing = t("前台停留和输入活跃分别累计。仅打开软件阅读也可能生成当天的记录。","Foreground and active time are counted separately. Reading without typing can create a daily record.");
  const release = t("未排除的输入可能计入全局、成长、键盘热力图和已授权共享。","Unexcluded activity can count toward overall statistics, progress, heatmaps and previously authorized sharing.");
  const retention = t("应用汇总只在本机保留，直到手动清理。不会进入好友榜、个人同步目录或分享卡。","App summaries stay on this device until you delete them. They never enter group scores, sync folders or share cards.");
  const pages = ["center","access","sharing","local"];
  const initState = ({page, id, metric, from, to, period}) => ({
    page, id, metric:metric || (page === "reverse" ? "left" : "keys"), from, to,
    period:period ?? (from && to ? "custom" : "today"), q:"", category:"", mode:"", stars:false, reveal:false
  });
  let state = initState(options);
  let s = {}, stack = [], draft, message = "", receipt, busy = false, stopped = false, sequence = 0;
  let stale = false, needsRefresh = false, delay, returnFocus, lastSource;
  const box = document.createElement("div");
  box.className = "kmrp" + (options.dark ? " dark" : "");
  box.lang = options.en ? "en" : "zh-CN";
  const main = document.createElement("div");
  main.className = "view";
  main.tabIndex = -1;
  const popup = document.createElement("dialog");
  popup.setAttribute("aria-labelledby", "kmrp-heading");
  box.append(main, popup);
  root.replaceChildren(box);

  const active = () => document.activeElement;
  const focusKey = el => el?.dataset.do || el?.dataset.field;
  // Never restore focus to a different app or group that moved into a removed row.
  function targetFor(key) {
    const [kind,i] = (key || "").split(":");
    if (["detail","rule","resolve","delete","forget","excludeClean"].includes(kind)) return s.apps?.[i]?.id;
    if (kind==="previewGroup" || kind==="group") return s.groups?.[i]?.id;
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
      s.paused ? btn("pause",pausedText()) : s.appPaused ? btn("appPause",t("恢复应用统计","Resume apps")) : "";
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
    !g.privacy.blocked && !g.privacy.unsaved;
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
    const waiting = all.filter(g => pendingItems(g).length);
    const items = sum(waiting.map(g => pendingItems(g).length));
    const check = all.filter(g => !confirmed(g) || g.privacy.staleLeave ||
      (["sharing","challengeSharing","sharePlatform"].some(k => confirmed(g)[k] == null)) ||
      (!g.sharing && confirmed(g)?.sharing && !whole(g))).length;
    const attention = join(items && t(`${waiting.length} 组 · ${items} 项待撤回`, `${waiting.length} groups · ${items} pending`),
      blocked && t(`${blocked} 组接续待核对`, `${blocked} need a new baseline`),
      check && t(`${check} 组待核对`, `${check} need review`),
      all.some(g=>g.privacy?.unsaved) && t("本次停发，设置未保存","Stopped · change not saved"),
      s.unconfirmedRemovals && t(`${s.unconfirmedRemovals} 组服务端删除未确认`, `${s.unconfirmedRemovals} remote removals unconfirmed`));
    const text = join(scope.length ? t(`好友榜 ${scope.length} 组已授权`, `${scope.length} groups allowed`) :
      items ? t("好友共享待撤回","Withdrawals pending") : check ? t("好友授权待核对","Group permissions unknown") : t("好友榜未共享","No groups sharing"),
      blocked && t(`${blocked} 组停发`, `${blocked} stopped`), scope.some(g=>g.offline) && t("离线","Offline"));
    return {text, attention};
  }
  function summary(home) {
    const {text, attention} = shareSummary();
    const area = (key,label,value) => btn(key,`<small>${label} ›</small><strong>${value}</strong>`,"area");
    const fields = home ? [
      area("access", s.fault || s.paused || s.appPaused ? t("输入统计","Counting") : status(), join(countLabel(), durationStatus())),
      area("local",localOnly,saved()),
      area("sharing",text,folderText())
    ] : [
      area("access",t("输入统计","Counting"),join(status(),pauseReasons())),
      area("durationInfo",t("应用时长","Time"),durationStatus()),
      area("detailsInfo",t("逐键与快捷键","Keys / shortcuts"),unknown() ? pending : appsText(s.detailCount)+" / "+appsText(s.shortcutCount)),
      area("exclusionInfo",t("完全排除","Exclusions"),unknown() ? pending : appsText(s.excludedCount)),
      area("local",t("本机保存","Local records"),saved()),
      area("sharing",t("对外共享","Sharing"),text)
    ];
    return `<section class="summary ${home ? "home" : ""} ${home && s.compact ? "compact" : ""}">
      <div class="head"><h3>${shield}${home ? t("隐私与安全","Privacy") : t("当前隐私保护","Privacy at a glance")}</h3>
      ${home ? line(link("center",t("隐私中心","Privacy center")), btn("more","•••","",false,`aria-label="${t("更多操作","More actions")}"`)) :
        line(btn("hide",t("演示保护","Presentation mode"),"guard"),link("viewSharing",t("查看共享","Review sharing")))}</div>
      <div class="fields">${fields.join("")}</div>
      ${!s.enabled && s.excludedCount && !unknown() ? note(t("应用统计已关，仍为排除判断前台和鼠标接收软件。不读取窗口内容、输入原文、网址或文档。","App stats off. Foreground and mouse targets are still identified for exclusions. No window contents, typed text, URLs or documents are read.")) : ""}
      ${home ? protectionWarning() : ""}
      ${attention ? `<div class="notice">${attention}${link("pendingInfo",t("核对共享","Check sharing"))}</div>` : ""}
      </section>`;
  }
  function overview() {
    const toggle = (key,label,desc,value,disabled) => row(label,desc,switchBtn(key,label,value,disabled));
    const allowed = !unknown();
    const settings = row(t("全局键鼠统计","Global activity"),t("包含全局键频和成长，完全排除的软件不计入。","Includes global key counts and progress except excluded apps."),
      s.fault ? link("recover",t("核对","Review")) : btn("pause",pausedText())) +
      toggle("enable",t("按应用统计","Count by app"),t("按天汇总键鼠总量，逐键和组合另行授权。","Daily totals. Keys and shortcuts require separate approval."),allowed ? s.enabled : null) +
      toggle("duration",t("按软件统计时长","Measure time"),timing,allowed ? s.duration : null,!s.enabled) +
      toggle("appPause",t("仅暂停应用统计","Pause app counting"),t("暂停应用和时长，完全排除始终有效。","Pause app totals and time. Exclusions stay in effect."),allowed ? s.appPaused : null,!s.enabled) +
      toggle("globalShort",t("全局快捷键统计","Global shortcuts"),allowed ?
        t(`关闭将撤销 ${appsText(s.shortcutCount)}应用的组合授权，逐键不受影响。`, `Turning off also revokes shortcut consent for ${appsText(s.shortcutCount)}. Per-key counts stay on.`) :
        t("待核对，可先停止组合统计。","Review required. You can stop shortcuts now."),allowed ? s.globalShort : null) +
      (unknown() ? btn("stopShort",t("先停止快捷键统计","Stop shortcuts")) : "");
    return summary(false) + `<div class="columns"><div>${card(t("统计范围","Counting"),settings,link("manage",t("管理应用权限","Manage apps")))}
      ${card(t("屏幕与快捷操作","Screen and controls"),
        row(t("首页匿名显示","Anonymous home ranking"),t("每次离开首页都会重新隐藏应用名称。","Leaving home always hides names again.")) +
        toggle("compact",t("紧凑隐私栏","Compact privacy bar"),t("仅调整布局，警告仍然显示。","Warnings stay visible."),s.compact) +
        toggle("hotkey",t("紧急隐藏快捷键","Emergency hide shortcut"),"Alt / Option + Shift + H",s.hotkey))}</div>
      <div>${card(t("数据去了哪里","Where data goes"),note(retention) +
        row(t("本机应用记录","Local app records"),saved(),link("health",t("体检与清理","Check and clean"))) +
        row(t("好友榜共享","Group sharing"),shareSummary().text,link("sharingList",t("逐组核对","Review"))) +
        row(t("个人同步目录","Personal sync folder"),join(onOff(s.folder),t("仅同步个人备份","Personal backups only")),link("settings",t("设置","Settings"))))}
      ${card(t("不会记录的内容","Never recorded"),note(t("输入原文、按键顺序、逐次时间、窗口标题、网址、剪贴板与坐标轨迹。","Typed text, key sequences, individual timestamps, window titles, URLs, clipboard contents and pointer paths.")) + rules)}
      </div></div>`;
  }

  const dateAt = (day, delta) => new Date(Date.parse(day+"T00:00:00Z") + 86400000*delta).toISOString().slice(0,10);
  const validDates = (from,to) => !!from && !!to && from <= to && to <= s.today;
  function calendarRange(today) {
    const month = today.slice(0,7), year = today.slice(0,4);
    const monday = dateAt(today,-((new Date(today+"T00:00:00Z").getUTCDay()+6)%7));
    const yesterday = dateAt(today,-1);
    return {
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
    if (unknown()) return summary(true) + card(t("今日应用排行","Today by app"),empty(t("保护状态待核对，暂不展示排行","Ranking hidden until protection is verified")));
    const {result} = ranked(state.metric), active = result.filter(r=>r.rank);
    const title = !s.enabled && result.length ? t("今日历史排行 · 已停止新增","Today’s history · stopped") :
      join(t("今日应用排行","Today by app"),s.enabled && !appRunning() && t("已暂停","Paused"));
    const list = active.slice(0,5).map(({app,value},i) => {
      const label = state.reveal && app.name ? esc(app.name) : t("应用 ","App ") + String(i+1).padStart(2,"0");
      return btn("rank:"+i,`<span class="head"><strong>${label} ${historyTag(app)}</strong><b>${format(state.metric,value)}</b></span>${meter(value,active[0].value)}`,"rank");
    }).join("");
    const tabs = `<div class="tabs">${["keys","clicks","meters"].map(k=>btn("metric:"+k,metrics[k],"",false,`aria-pressed="${k===state.metric}"`)).join("")}</div>`;
    return summary(true) + card(title, tabs +
      (list || empty(result.length ? t("今天此项暂无正值","No activity for this metric") :
        s.enabled ? t("今天暂无记录","No records today") : t("按应用统计未开启","App stats are off"))) +
      `<div class="head"><small>${t(`${metricLabel(state.metric)}有值 ${active.length} 款 · 今日有记录 ${result.length} 款`,`${active.length} with activity · ${result.length} recorded today`)}<br>${t("进入详情或列表会显示名称。","Details and lists show app names.")}</small>
      ${result.length || s.rowCount || s.enabled ? link("apps",t("查看全部","View all")) : link("access",t("了解并开启","Learn more"))}</div>`,
      result.length ? btn("reveal",state.reveal?t("隐藏名称","Hide names"):t("临时显示名称","Show names"),"link") : "");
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
  const appLabel = app => join(app.star && "★",esc(app.name),esc(app.category));
  const modeInfo = app => unknown() ? pending : join(modeLabels[app.mode],app.short && t("快捷键","Shortcuts"));
  function statistics(reverse) {
    if (unknown()) return protectionWarning();
    const keySet = new Set();
    if (reverse) {
      for (const app of s.apps || []) for (const r of rangeRows(app)) for (const key of Object.keys(r.keyCounts || {})) keySet.add(key);
      if (state.metric.startsWith("key:")) keySet.add(state.metric.slice(4));
    }
    const choices = [...Object.entries(metrics).filter(([key])=>!reverse || !["active","focus","keys"].includes(key)),
      ...[...keySet].sort().map(key=>["key:"+key,t("按键 ","Key ")+key])];
    const controls = periodPicker()+line(select("metric",reverse ? t("操作","Action") : t("排序","Sort by"),choices,state.metric),
      reverse ? "" : link("reverse",titles.reverse))+(reverse ? "" : filters());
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
        (reverse ? "" : btn("rule:"+idx,t("管理","Manage"),"",unknown())));
    }).join("");
    const basis = state.metric.startsWith("key:") ?
      t("仅按保留该键明细的应用计算占比。","Shares use retained counts of this key only.") :
      t("按已记录应用的同项合计计算，筛选与收藏不改变名次或占比。","Shares use the full recorded total. Filters and favorites do not change ranks or shares.");
    const hasValue=result.some(item=>item.value!=null);
    return card(reverse ? titles.reverse : titles.apps,controls + note(join(metricLabel(state.metric),format(state.metric,hasValue ? total : null),basis)) +
      (list || empty(t("此范围暂无符合条件的记录","No matching records in this range"))),
      link("access",titles.access));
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
    const keyCounts = keyTotals(rows,"keyCounts"), shortcuts = keyTotals(rows,"shortcuts");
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
      line(btn("rule:"+s.apps.indexOf(app),titles.access,"",unknown()),btn("delete:"+s.apps.indexOf(app),t("清理记录","Clean up"),"danger",!hasRows))) +
      (hasRows ?
        card(t("键盘热力图与常用键","Key heatmap and frequency"),note(join(coverage(keyCounts.length?sum(keyCounts.map(pair=>pair[1])):null),
          app.mode!==3 && t("当前未授权逐键","Key detail off"),t("点按查看应用分布","Select a key for distribution")))+keyboard) +
        card(t("鼠标明细","Mouse details"),`<div class="tiles">${["left","right","middle","notches","scroll"].map(tile).join("")}</div>`) +
        card(t("快捷键","Shortcuts"),note(join(coverage(value("covered")),!app.short && t("当前未授权快捷键","Shortcuts off"))) +
          (shortcuts.map(([k,v])=>row(esc(k),"",format("keys",v))).join("") ||
            empty(value("covered")>0 ? t("触发 0 次","0 triggered") : t("无可用记录","No available records")))) : "");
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
    const list = (s.apps || []).map((app,i)=>matches(app) ?
      row(appLabel(app),join(modeInfo(app),historyOnly(app) && app.recordCount && t("仅历史","History only")),
        btn("rule:"+i,s.enabled?t("修改权限","Edit"):t("历史与保护","History & protection"))) : "").join("");
    return card(titles.access,note(rules+" "+pickHint) +
      line(...modeLabels.map((label,i)=>`<span class="legend"><strong>${label}</strong><small>${modesText[i]}</small></span>`)) +
      filters() + (list || empty(t("暂无符合条件的应用","No matching apps"))),
      line(!s.enabled ? btn("enable",t("了解并开启","Learn and enable"),"primary") : "",
        btn("pick",t("新增排除","Add exclusion"))));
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
      (!s.enabled ? line(link("local",t("清理历史","Manage history")),link("enable",t("了解并开启","Learn and enable"))) : "");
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
    const scope = t("删除个人历史、归档、回滚、应用记录、变更日志、成就进度、伙伴装扮、往期计划与本周进度。撤销应用逐键、快捷键和时长授权。保留排除、仅全局、分类、收藏、暂停和应用开关。",
      "Removes personal history, archives, rollback, app records, permission log, progress, outfits, past plans and weekly progress. Revokes app key, shortcut and time consent. Keeps exclusions, global-only rules, categories, favorites, pauses and the app switch.");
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
    disable:t("撤回整组共享","Withdraw all sharing"), disableChallenge:t("停止挑战共享","Stop challenges"),
    disablePlatform:t("关闭平台标识","Hide platform"), leave:t("退出小组","Leave group"),
    enable:t("授权基础成绩","Allow basic scores"),enableChallenge:t("重新授权挑战","Allow challenges"),
    enablePlatform:t("重新授权平台标识","Allow platform"), transfer:t("转让群主","Transfer ownership"),
    dissolve:t("解散小组","Dissolve group"), remove:t("仅从本机移除","Disconnect locally"),
    discardLeave:t("放弃旧退出","Discard stale leave"),resume:t("核实接续","Verify baseline"),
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
  const canIncrease = g => !unknown() && !g.offline && member(g) && !g.privacy.blocked && !g.privacy.staleLeave &&
    !g.privacy.unsaved && !pendingItems(g).length;
  function sharing() {
    const {text,attention} = shareSummary();
    const total = card(titles.sharing,note(join(text, groups().length && t(`${groups().filter(canBase).length} 组基础成绩可发送`,`${groups().filter(canBase).length} groups can send scores`),folderText())) +
      (attention?warning(attention):"") + note(t("可发送指当前满足条件，不能证明已送达。离线与身份核实不代替服务回执。双人赛逐局同意。应用记录不参与任何共享。",
        "Eligibility is separate from delivery. Reconnecting or verifying identity never replaces a receipt. Pair games require consent per match. App records are never shared.")) +
      (s.unconfirmedRemovals ? warning(t("已断开的连接无法自动重试，请与小组管理员核对远端删除。","Disconnected groups cannot retry. Check remote removal with the group owner.")):""),
      link("friends",t("好友榜","Groups")));
    return total+(groups().map((g,i)=>{
      const command = (op,label=sharingLabels[op],disabled=false,cls="") => btn("group:"+i+":"+op,label,cls,disabled);
      const p = g.privacy || {}, remote = confirmed(g), count = remote?.memberCount;
      const summary = join(role(g),count!=null && t(`${count} 人`,`${count} members`),
        g.offline ? t("离线","Offline") : t("在线","Online"),p.identityVerified ? t("身份已核实","Identity verified") : t("身份待核对","Verify identity"));
      const projects = ["disable","disableChallenge","disablePlatform"].map(k=>{
        const spec = shares[k], local = g[spec.prop];
        const label = join(shares[k].label,canSend(g,k) ? t("可发送","Eligible") : t("已停发","Stopped"));
        const disabled = whole(g) || has(g,k);
        const allow = canIncrease(g) && remote?.[spec.prop]!=null && (k==="disable" || canBase(g));
        const off = local || remote?.[spec.prop]!==false;
        return row(label,join(t("本机","Local"),onOff(local),t("服务端","Remote"),remoteText(g,k)),
          disabled ? "" : line(off ? command(k) : "",!local && allow ? command(spec.enable) : ""));
      }).join("");
      const work = pendingItems(g).map(item=>{
        const spec = shares[item.kind];
        if (!spec) return "";
        const invalid = item.kind==="leave" && (p.staleLeave || !member(g) || remote.owner);
        return row(join(spec.label,t("待确认","Pending")),item.issue ? esc(item.issue) : t("尚无对应回执","No matching receipt"),
          invalid ? (p.staleLeave ? command("discardLeave") : "") :
            item.requiresReview ? command(item.kind,t("重新确认","Confirm again"),!remote) : command(spec.retry,t("重试此项","Retry")));
      }).join("");
      return card(esc(g.title),note(summary) +
        (p.unsaved ? warning(t("本次停发，未保存，未提交。请核实已保存待办后重新确认。","Stopped for this session. Change was not saved or submitted. Check saved requests and confirm again.")) : "") +
        (p.recovered ? note(t("恢复身份不会恢复共享，无法确认其他设备上的撤回意图。","Recovering membership does not restore sharing. Requests on other devices are unknown.")) : "") +
        (p.staleLeave ? warning(t("旧退出已失效。放弃后仍停发，其他待办不变。","The previous leave request expired. Discarding it keeps sharing stopped and other requests intact.")) +
          (!has(g,"leave") ? command("discardLeave") : "") : "") +
        (p.blocked ? row(t("接续待核对","Baseline pending"),t("继续停发，当前不计新成绩。","New scores are on hold."),command("resume")) : "") +
        projects + work +
        line(command("verify"),member(g) && !p.staleLeave && !whole(g) ?
          remote.owner ? command("transfer",undefined,g.offline)+command("dissolve",undefined,g.offline || count==null,"danger") :
            command("leave",undefined,false,"danger") : "",command("remove",undefined,false,"danger")),
        btn("previewGroup:"+i,t("查看发送预览","Preview batch"),"link"));
    }).join("") || empty(s.groups ? t("暂无小组","No groups") : pending));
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
    const descriptions = {
      disableChallenge:challengeLoss+t("保留基础成绩、平台、点赞、成员和已有小组奖章。","Keeps basic scores, platform, kudos, membership and group medals."),
      disablePlatform:t("只清除本组平台标识，保留基础成绩、挑战、成员和点赞。","Removes only the platform label. Keeps scores, challenges, membership and kudos."),
      disable:challengeLoss+t("同时清除基础成绩、双向点赞、平台标识和个人状态。保留成员身份和已有小组奖章。","Also removes basic scores, kudos sent and received, platform and personal status. Membership and existing group medals stay."),
      leave:t("仅退出你自己的成员身份并清除本组个人记录，执行时再核实角色。其他成员不变。","Removes your membership and personal records only. Your role is checked again on execution. Other members stay."),
      transfer:t("在线移交群主管理权限，成功后仍是成员，退出需另行确认。","Transfers ownership online. You remain a member. Leaving requires separate confirmation."),
      dissolve:t(`本组共 ${count} 人，另有 ${count-1} 位成员。解散将清除所有人的榜单、共同记录和访问权限，小组奖章入口不再保留。不可撤销。`,
        `All ${count} members, including ${count-1} others, lose leaderboards, shared records, access and the group medal page. This cannot be undone.`),
      discardLeave:t("丢弃失效的退出请求。继续停发，不改变其他待办，远端状态须单独核实。","Discard the stale leave request. Sharing stays off, other requests stay, and remote status requires verification."),
      remove:!draft.needsAgree ? t("已收到本组整组撤回回执。仅移除本机连接，成员关系保留。","Withdrawal confirmed. Only this connection is removed. Membership stays.") :
        t("不会向服务端请求退出或删除，建议先撤回再断开。断开后失去自动重试能力，远端记录可能仍在。","No server removal will be requested. Withdraw first if needed. Disconnecting loses automatic retries. Server records may remain."),
      enable:t("允许从此刻起共享每日日期、按键总量和光标距离。挑战及平台需分别同意。","Allow daily date, key count and cursor distance from now. Challenges and platform require separate consent."),
      enableChallenge:t("从同意后累计常用键与次数、有效按键、候选键与次数、光标里程、左右点击及滚动估距和格数。没有新输入不发送旧成绩。","Start counting top and alternate keys and counts, valid key totals, cursor distance, left and right clicks and scroll distance and notches. Old scores will not be sent."),
      enablePlatform:t("允许本组立即展示当前设备的平台名称。不改变基础及挑战累计。","Show the platform in this group now. Basic and challenge totals stay unchanged.")
    };
    const members = g.members || [];
    return note(join(esc(g.title),role(g),g.offline && t("离线","Offline"))) +
      warning(descriptions[op]) + note(keep) +
      (op==="transfer" ? select("targetMemberId",t("接收成员","New owner"),[["",t("请选择","Select")],...members.map(m=>[m.id,m.nickname])],draft.targetMemberId) : "") +
      (op==="remove" && pendingItems(g).length ? line(btn("cancel",t("返回并保留待办","Keep requests")),btn("retryAll",t("联网并重试","Retry online"))) : "") +
      (["disable","disablePlatform","disableChallenge","leave"].includes(op) ?
        note(t("本机先停发对应范围，已在途的请求可能仍会送达。仅收到匹配回执才完成。","Local sending stops for this scope. In-flight requests may arrive. Only a matching receipt confirms completion.")) : "") +
      (draft.needsAgree ? checkbox("agree",t("已核对小组、范围和后果。","I checked the group, scope and consequences."),draft.agree) : "");
  }
  const groupById = id=>groups().find(g=>g.id===id);
  const restoreCopy = () => join(status(),unknown() ? pending : countLabel(),release,
    s.fault==="recovery" && t("此前的快捷键授权无法确认。恢复后全局快捷键保持关闭，需另行重新同意。",
      "Previous shortcut consent could not be verified. Global shortcuts stay off until you consent again."),
    t("仅解除当前恢复限制，独立暂停继续有效。","Other pauses remain in effect."));
  const dialogTitle = () => {
    const a = byId(draft.id), g = groupById(draft.groupId);
    return ({
      more:t("隐私快捷操作","Quick controls"), enable:t("开启按应用统计","Enable app statistics"),
      disable:t("关闭应用统计","Turn off app counting"), duration:t("开启时长统计","Measure app time"),
      globalShort:draft.value ? t("开启全局快捷键统计","Enable global shortcuts") : t("停止快捷键统计","Stop shortcut counting"),
      logging:t("开启变更记录","Log permission changes"),
      exclude:t("新增完全排除","Add exclusion"),rule:join(esc(a?.name),s.enabled ? titles.access : t("历史与保护","History and protection")),
      delete:join(draft.stage ? t("确认删除","Confirm deletion") : t("清理范围","Scope"),cleanTarget()),
      forget:join(draft.keepExcluded?t("排除并清理","Exclude & clean"):t("彻底忘记","Forget"),esc(a?.name)),
      clearLog:t("清空权限变更记录","Clear permission log"),wipe:t("清除本机历史","Clear local history"),
      reset:unreadable()?t("放弃原库并重建","Discard and rebuild"):t("停止识别并清除配置","Stop identification and reset"),
      recover:t("核对保护与恢复","Review and resume"),group:sharingLabels[draft.op],
      previewGroup:join(esc(g?.title),t("发送预览","Batch preview")),
      resolve:t("核对应用身份","Review app identity")
    })[draft.kind];
  };
  function dialogContent() {
    const a=byId(draft.id);
    switch(draft.kind) {
      case "more": return line(btn("pause",pausedText()),s.enabled && !unknown() ? btn("appPause",s.appPaused ? t("恢复应用","Resume apps"):t("仅暂停应用","Pause apps")):"",
        state.reveal ? btn("reveal",t("隐藏名称","Hide names")):"",btn("hide",t("演示保护","Presentation mode")),
        link("access",titles.access),link("sharing",titles.sharing),link("local",titles.local),
        btn("compact",s.compact ? t("展开隐私栏","Expand bar") : t("紧凑隐私栏","Compact bar")));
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
      case "reset": return warning(t("先暂停全部。永久删除应用历史、身份映射、授权、分类、收藏、变更日志和全部排除。恢复前可先设置排除。全局历史和好友授权不变。",
        "Pause all. Permanently remove app history, identity mappings, permissions, categories, favorites, logs and exclusions. Add exclusions before resuming. Global history and group consent stay."))+
        checkbox("agree",t("我确认原有保护将失效。","I agree to lose all former exclusions. ")+release,draft.agree);
      case "recover": return unreadable() ?
        warning(t("暂时无法验证加密库和记录数量。请先恢复原密钥并重新检查，或保持暂停。放弃旧库需另行确认。",
          "Cannot verify the encrypted store or counts. Restore the original key and check again, or remain paused. Rebuilding needs separate confirmation."))+
        line(btn("check",t("重新检查","Recheck")),btn("reset",t("核对重建","Review rebuild"),"danger")) :
        s.fault==="identity" ? warning(status())+link("access",t("核对冲突软件","Review conflicts")) :
          warning(restoreCopy())+link("access",t("先核对或添加排除","Review or add exclusions"))+
          checkbox("agree",t("已复核当前范围，允许解除恢复限制。","I reviewed this scope and agree to resume."),draft.agree);
      case "resolve": return warning(join(esc(a?.name),t("原身份与当前软件无法可靠匹配，保存后仍暂停。不转移历史和敏感授权。","Identity mismatch. Counting remains paused after saving. No history or sensitive consent transfers.")))+
        select("choice",t("处理方式","Action"),[["",t("保持暂停","Stay paused")],["protect",t("继续保护新身份","Protect new identity")],
          ["different",t("确认是其他软件","Treat as a different app")],["remove",t("移除旧排除","Remove old exclusion")]],draft.choice)+
        (["different","remove"].includes(draft.choice)?checkbox("release",release+(s.duration?timing:""),draft.release):"");
      case "previewGroup": return previewGroup(groupById(draft.groupId));
      case "group": return groupBody(groupById(draft.groupId));
    }
  }

  function ready() {
    if (busy || !draft) return false;
    if (stale) return draft.kind==="delete" && (draft.id==="*" || byId(draft.id));
    if (draft.needsAgree && !draft.agree) return false;
    switch (draft.kind) {
      case "wipe": return !draft.extended || Array.isArray(s.groups);
      case "delete": return !draft.error && (draft.id==="*" || byId(draft.id)) && validDates(draft.from,draft.to) &&
        (!draft.stage || (draft.preview?.count > 0 && draft.preview?.token));
      case "forget": return byId(draft.id) && (draft.keepExcluded || draft.release);
      case "resolve": return draft.choice==="protect" || (draft.choice && draft.release);
      case "group": {
        const group=groupById(draft.groupId);
        return group && (draft.op!=="transfer" || group.members?.some(m=>m.id===draft.targetMemberId));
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
    const danger = ["delete","reset","forget","wipe","clearLog"].includes(draft.kind) || draft.kind==="disable" && draft.stage ||
      draft.kind==="group" && !draft.op?.startsWith("enable");
    const submitText = stale ? reviewAgain : preview ? t("预览影响","Preview") :
      draft.kind==="delete" ? t("永久删除","Delete permanently") :
      draft.kind==="enable" ? t("同意并开启","Agree and enable") :
      draft.kind==="disable" && draft.clear && !draft.stage ? t("核对清理","Review removal") :
      draft.kind==="recover" ? t("确认恢复","Confirm resume") :
      draft.kind==="group" ? sharingLabels[draft.op] : t("确认","Confirm");
    const hasSubmit = stale ? draft.kind==="delete" && (draft.id==="*" || byId(draft.id)) : !["more","previewGroup"].includes(draft.kind) &&
      !(draft.kind==="recover" && (unreadable() || s.fault==="identity"));
    popup.innerHTML = `<header class="head"><h2 id="kmrp-heading" tabindex="-1">${stale ? reviewAgain : dialogTitle()}</h2>${hide()}</header>
      <article>${stale ? warning(noSubmit) : dialogContent()}</article>
      <footer>${btn("cancel",hasSubmit ? t("取消","Cancel") : t("关闭","Close"),"",busy)}
      ${hasSubmit ? btn("submit",busy ? t("正在核对","Checking…") : submitText,danger && !preview && !stale?"danger filled":"primary",!ready()):""}</footer>`;
    if (!popup.open) popup.showModal();
    if (!initial) popup.querySelector("article").scrollTop=pos;
    focusAt(focus,popup.querySelector("h2"),!initial);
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
    if (popup.open) popup.close();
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
  let rendered = "";
  function render(restore,move = false) {
    if (stopped) return;
    const focus = restore || (!popup.open && remember());
    const page = state.page;
    const nav = pages.includes(page) ? `<nav>${pages.map(k=>btn(k,titles[k],"",false,`aria-current="${k===page?"page":"false"}"`)).join("")}</nav>` : "";
    const heading = page==="home" ? "" : `<div class="head"><div class="line">${btn("back",t("‹ 返回","‹ Back"))}<h2>${nav?t("隐私中心","Privacy center"):titles[page]}</h2></div>${hide()}</div>`;
    const renderer = {home,center:overview,access,local:localData,sharing,apps:()=>statistics(false),reverse:()=>statistics(true),detail};
    const content = !s.today ? empty(t("正在核对…","Checking…")) : renderer[page]();
    const markup = heading+nav+(message ? `<div role="status" class="notice">${esc(message)}${link("reload",reviewAgain)}</div>` : resultNotice(s))+content;
    if (markup === rendered && !move && !restore) return;
    main.innerHTML = markup;
    rendered = markup;
    if (!popup.open) focusAt(focus,move ? main : null,move);
  }
  function conceal() {
    sequence++;
    clearTimeout(delay);
    s={}; stack=[]; message=""; receipt=null; lastSource=null;
    cancel(false);
    state=initState({page:"center"});
    rendered=""; main.replaceChildren();
    stopped=true;
  }
  function destroy() {
    conceal();
    box.removeEventListener("click",click);
    box.removeEventListener("change",change);
    box.removeEventListener("input",input);
    box.removeEventListener("keydown",keydown);
    popup.removeEventListener("cancel",escapeDialog);
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("focus",refresh);
    box.remove();
  }
  function invoke(request) {
    const query = {page:state.page,action:request.action};
    if (state.page==="detail") query.detailId=state.id;
    if (state.page==="home") query.reveal=state.reveal;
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
    if (s.today!==next.today || draft.revision!==next.revision || s.fault!==next.fault || s.paused!==next.paused || s.appPaused!==next.appPaused) return true;
    if (!["rule","group","wipe","previewGroup"].includes(draft.kind)) return false;
    const boundary = groups => (groups||[]).filter(g=>!draft.groupId || g.id===draft.groupId).map(g=>{
      const p=g.privacy || {}, r=p.remote || {};
      return [g.id,g.title,g.sharing,g.challengeSharing,g.sharePlatform,g.offline,
        p.identityVerified,p.blocked,p.unsaved,p.staleLeave,p.withdrawn,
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
    const lost = needsRecheck(next);
    s=next;
    clearTimeout(delay);
    if (next.groupsPending) delay=setTimeout(refresh,1500);
    if (unknown()) state.reveal=false;
    if (state.page==="detail" && s.apps?.length===1) state.id=s.apps[0].id;
    setRange();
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
  async function refresh() {
    if (stopped || document.hidden) return;
    if (busy) {needsRefresh=true;return;}
    const seq = ++sequence;
    try {
      let next = await invoke({action:"read"});
      if (seq!==sequence || stopped) return;
      // Relative presets other than today use explicit native bounds. After midnight
      // fetch the new bounds before rendering or restoring focus to a saved page.
      if (next?.today && !next.protected && !next.fault && state.period!=="today" &&
          ["apps","detail","reverse"].includes(state.page)) {
        const range=calendarRange(next.today);
        if (range && (range[0]!==state.from || range[1]!==state.to)) {
          [state.from,state.to]=range;
          next=await invoke({action:"read"});
          if (seq!==sequence || stopped) return;
        }
      }
      apply(next);
    } catch {
      if (seq!==sequence || stopped) return;
      s={}; message=failureText;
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
    const source = returnFocus || remember();
    if (draft) cancel(false);
    if (state.page==="home") {
      const focus=state.metric==="keys" ? source?.key : state.metric+"|"+(source?.key || "");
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
      stack.push({state,scroll:scrollHost().scrollTop,key:source?.key,target:source?.target});
      if (["reverse","detail"].includes(page)) Object.assign(target,{period:state.period,from:state.from,to:state.to});
      state=initState(target);
      lastSource={scroll:0};
    }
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
    } catch {
      if (stopped || seq!==sequence) return;
      busy=false;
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
        acknowledge:!!draft.agree || !!groupById(draft.groupId)?.privacy?.withdrawn});
      case "duration": case "globalShort": case "logging": return commit(kind,{value:draft.value});
      case "clearLog": case "reset": return commit(kind);
    }
  }

  async function groupAction(g,op) {
    const groupId=g.id;
    if (["retry","verify","resume","retryChallenge","retryPlatform","retryDisable","retryLeave"].includes(op)) {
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
      ["transfer","dissolve"].includes(op) || (op==="remove" && (!latest.privacy?.withdrawn || !remote || !!pendingItems(latest).length))});
  }
  function click(event) {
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
    const app=s.apps?.[index];
    message="";
    switch (key) {
      case "cancel": cancel();break;
      case "submit": void submit();break;
      case "reload": void refresh();break;
      case "settings": case "friends": case "pause":
        if (draft) cancel();
        if (key!=="pause" && state.page==="home") {state.reveal=false;rendered=""; main.replaceChildren();}
        host({action:key});break;
      case "back": case "center": case "access": case "sharing": case "local": navigate(key);break;
      case "detailsInfo": case "exclusionInfo": case "manage": navigate("access");break;
      case "health": navigate("local");break;
      case "viewSharing": case "pendingInfo": case "sharingList": navigate("sharing");break;
      case "apps": navigate("apps",undefined,state.metric);break;
      case "metric": state.metric=index;render();break;
      case "reveal":
        if (draft) cancel();
        state.reveal=!state.reveal;
        if (!state.reveal) render();
        void refresh();break;
      case "rank": {
        const item=ranked(state.metric).result[index];
        if (item?.rank) navigate("detail",item.app.id);
        break;
      }
      case "detail": if (app) navigate("detail",app.id);break;
      case "reverse": navigate("reverse",undefined,index || "left");break;
      case "key": {
        const pair = keyTotals(rangeRows(currentApp()),"keyCounts")[index];
        if (pair) navigate("reverse",undefined,"key:"+pair[0]);
        break;
      }
      case "durationInfo": focusAt({key:"duration"},main,true);break;
      case "compact": case "appPause": case "hotkey":
        void run(key,{value:!s[key]});break;
      case "enable":
        if (s.enabled) open("disable");
        else open("enable",{candidates:[],needsAgree:true});
        break;
      case "duration": case "logging":
        if (s[key]) void run(key,{value:false});
        else open(key,{value:true,needsAgree:key==="duration"});
        break;
      case "globalShort": case "stopShort": open("globalShort",{value:key==="globalShort" && !s.globalShort});break;
      case "more": case "clearLog": open(key);break;
      case "recover":
        if (s.wipePending!=null) {navigate("local");break;}
        if (s.fault==="permission") host({action:"settings"});
        else open(key,{needsAgree:true});break;
      case "wipe": open(key,{needsAgree:true,extended:!!s.wipePending});break;
      case "reset": open(key,{needsAgree:true});break;
      case "check": void run(key);break;
      case "pick": void run("pick",{},"pick");break;
      case "unpick": draft.candidates.splice(Number(index),1);draft.agree=false;showDialog();break;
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
      case "previewGroup": open("previewGroup",{groupId:groups()[index].id});break;
      case "group": void groupAction(groups()[index],op);break;
      case "retryAll": void run("group",{groupId:draft.groupId,op:"retry",confirmed:true});break;
    }
  }
  function input(event) {
    const key=event.target.dataset.field;
    if (busy || event.isComposing || !key) return;
    if (key==="q") {state.q=event.target.value;render();}
    if (key==="category" && draft) draft.category=event.target.value;
  }
  function change(event) {
    const key=event.target.dataset.field;
    if (busy || !key || stopped) return;
    const value=event.target.type==="checkbox"?event.target.checked:event.target.value;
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
    if (popup.open && event.key==="Enter" && focusKey(active())==="submit" && active().classList.contains("danger")) event.preventDefault();
  }
  function escapeDialog(event) {
    event.preventDefault();
    if (!busy) cancel();
  }
  function visibility() {
    if (document.hidden && state.page==="home") {
      sequence++;
      state.reveal=false;
      s={};
      busy=false;
      cancel(false);
      rendered=""; main.replaceChildren();
    } else if (!document.hidden) void refresh();
  }
  box.addEventListener("click",click);
  box.addEventListener("change",change);
  box.addEventListener("input",input);
  box.addEventListener("keydown",keydown);
  popup.addEventListener("cancel",escapeDialog);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("focus",refresh);
  if (options.focus) {
    const [metric,key]=options.focus.split("|",2);
    if (state.page==="home" && key && ["meters","clicks"].includes(metric)) state.metric=metric;
    lastSource={key:key || options.focus};
  }
  render();
  void refresh();
  return {update,refresh,destroy,conceal};
};

