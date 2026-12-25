// Versioned local projection. No account IDs, credentials, raw events or remote requests.
globalThis.mountKMRStudio = function mountKMRStudio(root, src, send) {
  "use strict";
  const themes = {
    ocean: ["#2E70F0", "#1AB3A8", "#F0703D", "深海极客", "Ocean"],
    cyber: ["#8F4DF5", "#14C2E0", "#F53D9E", "赛博霓虹", "Cyber"],
    matcha: ["#29A370", "#70BD57", "#DB8F33", "森系抹茶", "Matcha"],
    amber: ["#E67A24", "#EBB32E", "#E0424D", "暖阳琥珀", "Amber"],
    sakura: ["#E66194", "#9470EB", "#F58F5C", "樱花物语", "Sakura"],
  };
  if (src.template==="localWeek") return mountLocalWeek(root,src,send,themes);
  const {
    drawPin,
    companions,
    buddy,
    baseOutfit,
    signature,
    closet,
    dyeBox,
    capTiers,
    manualOnly,
    paintBuddy,
    shareKeys,
    shareFigure,
  } = globalThis.KMRArt;
  const $ = (id) => root.querySelector("#" + id);
  const s = { lang: src.en ? "en" : "zh", dark: src.dark, theme: src.theme, share11: null };
  const t = (zh, en) => (src.en ? en : zh);
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const cap = (v, a, b) => Math.max(a, Math.min(v, b));
  const num = (n) => Number(n).toLocaleString(src.en ? "en-US" : "zh-CN", { maximumFractionDigits: 2 });
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const toggle = (arr, k) => (arr.includes(k) ? arr.filter((x) => x !== k) : arr.concat(k));
  const medalCatalog = [
    ["days.1", "初次见面", "First Hello"],
    ["days.7", "一周留影", "Week Snapshot"],
    ["days.30", "月历收藏家", "Calendar Collector"],
    ["days.100", "百日相伴", "100-Day Companion"],
    ["letters.26", "字母全家福", "Alphabet Family"],
    ["both.3", "左右开弓", "Key & Click Duo"],
    ["scroll.5", "滚轮漫游", "Scroll Voyager"],
    ["months.3", "三页日历", "Three Calendar Pages"],
    ["collection.03", "双周足迹", "Two Weeks"],
    ["collection.06", "半年足迹", "Half-Year Trail"],
    ["collection.07", "年度印记", "Year Stamp"],
    ["collection.08", "跨年相伴", "Across Years"],
    ["collection.10", "数字排排坐", "Number Line"],
    ["collection.11", "方向领航员", "Navigator"],
    ["collection.12", "编辑小队", "Edit Crew"],
    ["collection.13", "成双成对", "Perfect Pairs"],
    ["collection.14", "快捷起步", "Shortcut Starter"],
    ["collection.15", "快捷图鉴", "Shortcut Atlas"],
    ["collection.16", "键帽藏家", "Keycap Collector"],
    ["collection.18", "指针启程", "First Glide"],
    ["collection.19", "桌上散步", "Desk Walk"],
    ["collection.20", "左右点点", "Left and Right"],
    ["collection.21", "双键搭档", "Button Buddies"],
    ["collection.22", "滚轮常客", "Scroll Regular"],
    ["collection.23", "指尖三重奏", "Trio"],
    ["collection.24", "环月旅行", "Moon Tour"],
    ["collection.26", "键鼠协奏月", "Thirty Duets"],
    ["collection.27", "四周拾光", "Four Weeks"],
    ["collection.28", "节奏拼图", "Rhythm Puzzle"],
    ["collection.29", "回望足迹", "Looking Back"],
    ["collection.30", "三种视角", "Three Views"],
    ["collection.31", "小组初见", "Hello Team"],
    ["collection.32", "并肩同行", "Side by Side"],
    ["collection.33", "拼齐一排", "Full Row"],
    ["collection.34", "一起冲浪", "Catch the Wave"],
    ["collection.35", "默契初赛", "First Pair Game"],
    ["collection.36", "再来一局", "Encore"],
    ["collection.37", "初遇伙伴", "First Outfit"],
    ["collection.38", "换个心情", "Fresh Look"],
    ["collection.39", "八位朋友", "Eight Friends"],
    ["collection.40", "从头到尾", "Fully Dressed"],
    ["collection.41", "材质匠心", "Metalwork"],
    ["collection.42", "我的名片", "Calling Card"],
    ["collection.44", "四季轮转", "Four Seasons"],
    ["collection.45", "首尾相接", "Bookends"],
    ["collection.46", "徽章鉴赏家", "Connoisseur"],
    ["collection.47", "长镜头", "Long Lens"],
    ["collection.48", "月下小憩", "Moonlit Nap"],
  ];
  const ids = medalCatalog.map(([id]) => id);
  const titles = () => medalCatalog.map(([, zh, en]) => t(zh, en));
  const badgeData = () => ids.map((key, id) => ({ id, name: titles()[id], day: src.earned[key] }));
  const achieved = () =>
    badgeData()
      .filter((b) => b.day)
      .map((x) => x.id);
  const count = (n) => num(n) + t(" 次", "");
  const distance = (n) => (n >= 1000 ? num(n / 1000) + " km" : (n > 0 && n < 0.01 ? "< 0.01" : num(n)) + " m");
  const tierNames = () =>
    t(
      ["原色", "铜质", "银质", "黄金", "钻石", "星空"],
      ["Original", "Bronze", "Silver", "Gold", "Diamond", "Starlight"],
    );
  const date = (d) => d;
  const delta = (day, n) => new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10);
  const btn = (act, label, cls = "", extra = "") =>
    `<button type="button" data-act="${esc(act)}" class="${cls}" ${extra}>${label}</button>`;
  const disabled = (flag) => (flag ? "disabled" : "");
  const empty = (label, act = "") => `<div class="empty"><p>${esc(label)}</p>${act}</div>`;
  const note = (label) => `<p class="note">${esc(label)}</p>`;
  let returnTo;
  const back = () => {
    if (!view.hidden) return;
    const page = $("detail");
    page.hidden = true;
    page.replaceChildren();
    if (src.nativeControls) send("controls", $("scCard") ? "ready" : "", s.share11.id === "closet" ? "closet" : "editor");
    view.hidden = false;
    scResize();
    returnTo?.focus({ preventScroll: true });
  };
  function showDetail(title, body, footer = "") {
    const page = $("detail");
    if (!view.hidden) returnTo = root.activeElement || document.activeElement;
    view.hidden = true;
    page.innerHTML = `<div class="box-title row">${btn("back", "‹ " + t("返回", "Back"))}<h2 id="studioTitle">${esc(title)}</h2></div><div>${body}</div>${footer ? `<div class="actions">${footer}</div>` : ""}`;
    page.hidden = false;
    if (src.nativeControls) send("controls", $("scCard") ? "ready" : "", page.querySelector(".scZoom") ? "zoom" : "detail");
    page.scrollTop = 0;
    page.querySelector("button")?.focus({ preventScroll: true });
  }
  let toastTimer;
  function notify(msg) {
    $("notice").textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if ($("notice")) $("notice").textContent = "";
    }, 2900);
  }
  function tierOf(id) {
    const n = manualOnly.has(id) ? 0 : src.keyTotals?.[buddy(id).key] || 0;
    return { n, tier: capTiers.filter((x) => n >= x).length - 1 };
  }
  function sanitize(gear) {
    const result = { ...baseOutfit() };
    if (!gear || !buddy(gear.id)) return result;
    result.id = gear.id;
    if (Number.isInteger(gear.tone) && dyeBox[gear.tone]) result.tone = gear.tone;
    for (const k of Object.keys(closet)) {
      const item = closet[k].find((x) => x[0] === gear[k]);
      if (item && (item[3] == null || achieved().includes(item[3]))) result[k] = item[0];
    }
    if (
      Number.isInteger(gear.finish) &&
      gear.finish >= 0 &&
      (gear.finish === 5 ? achieved().includes(2) : gear.finish <= tierOf(gear.id).tier)
    )
      result.finish = gear.finish;
    return result;
  }
  s.equipped = sanitize(src.outfit);
  const thresholds = [0, 1, 3, 7, 14, 30, 60, 100, 180, 270, 365];
  const level = (n) =>
    n >= 365 ? 10 + Math.floor((n - 365) / 100) : thresholds.filter((x) => n >= x).length - 1;
  const keyLabel = (k) =>
    src.en
      ? {
          空格: "Space",
          回车: "Return",
          退格: "Backspace",
          其他键: "Other",
          换行: "Return",
          向上: "Up",
          向下: "Down",
          向左: "Left",
          向右: "Right",
        }[k] || k
      : k;
  const heatKey = {
    空格: "Space",
    "⇧ Shift": "Shift",
    "⌘ Command": "Cmd",
    "⌥ Option": "Alt",
    "⌃ Control": "Ctrl",
    回车: "Enter",
    退格: "Backspace",
    "⇥ Tab": "Tab",
    "↩ Return": "Enter",
    "⌫ Delete": "Backspace",
    "←": "Left",
    "→": "Right",
    "↑": "Up",
    "↓": "Down",
  };
  function activity(d) {
    return (
      !!d &&
      (d.presses > 0 ||
        d.meters > 0 ||
        d.scroll > 0 ||
        d.notches > 0 ||
        d.left > 0 ||
        d.right > 0 ||
        d.middle > 0 ||
        d.shortcuts > 0)
    );
  }
  const spans = new Map();
  function period(id) {
    if (spans.has(id)) return spans.get(id);
    const selected = src.periodRange?.template === id ? src.periodRange : null;
    const today = selected?.last || src.today,
      year =
        id === "year" && src.insight?.id === "year"
          ? src.insight.title
          : (id === "annual" ? src.year : null) || today.slice(0, 4);
    const first =
      selected?.first ||
      (id === "week"
        ? delta(today, -((new Date(today).getUTCDay() + 6) % 7))
        : id === "month"
          ? today.slice(0, 7) + "-01"
          : year + "-01-01");
    const last = year < today.slice(0, 4) ? year + "-12-31" : today;
    const inRange = (d) => d >= first && d <= last;
    const rows = src.days.filter((d) => inRange(d.day) && activity(d));
    const settled = src.dates.filter(inRange);
    const earned = badgeData().filter((b) => b.day && inRange(b.day));
    const monthly = id === "month",
      weekly = id === "week";
    const bin = (d) =>
      weekly
        ? Math.round((Date.parse(d) - Date.parse(first)) / 86400000)
        : monthly
          ? Math.floor((Number(d.slice(-2)) - 1) / 7)
          : Number(d.slice(5, 7)) - 1;
    const n = bin(last) + 1,
      totals = range(n).map(() => 0);
    const labels = weekly
      ? t([..."一二三四五六日"], ["M", "T", "W", "T", "F", "S", "S"]).slice(0, n)
      : range(n).map((i) => String(monthly ? i * 7 + 1 : i + 1));
    const summary = { keys: Object.create(null) },
      hourly = range(24).map(() => 0);
    let peak = null;
    for (const d of rows) {
      if (!peak || d.presses > peak.presses) peak = d;
      totals[bin(d.day)] += d.presses;
      if (d.hourly) d.hourly.forEach((v, h) => (hourly[h] += v));
      for (const k of ["presses", "meters", "scroll", "left", "right", "middle", "notches"])
        if (d[k] != null) summary[k] = (summary[k] || 0) + d[k];
      for (const [k, v] of Object.entries(d.keys || {})) summary.keys[k] = (summary.keys[k] || 0) + v;
    }
    const before = src.dates.filter((d) => d < first).length;
    const maxHour = Math.max(...hourly),
      hour = hourly.indexOf(maxHour);
    const padHour = (n) => String(n).padStart(2, "0") + ":00";
    const clock = maxHour > 0 ? padHour(hour) + " – " + padHour((hour + 1) % 24) : null;
    const result = {
      year,
      first,
      last,
      clock,
      date: first + " – " + last,
      active: rows.length,
      summary,
      settled,
      earned,
      labels,
      peak,
      from: level(before),
      to: level(before + settled.length),
      unlocks: (src.unlocks || []).filter(inRange).length,
      breaks: (src.records || []).filter(inRange).length,
      values: totals.map((x) => x / Math.max(1, ...totals)),
    };
    spans.set(id, result);
    return result;
  }
  function scFresh(id = "classic") {
    return { id, fold: [], on: null, marks: null, key: 0, style: "night" };
  }
  function scModel(st) {
    const id = st.id,
      group = scTemplates[id][0],
      report = group === 2,
      team = group === 3,
      daily = ["classic", "receipt", "heatmap"].includes(id);
    const card = src.insight?.id === id ? src.insight : null,
      week = src.team || {};
    const periodCard = report || id === "year",
      span = period(periodCard ? id : "month"),
      gear = s.equipped;
    const badge = id === "badge",
      book = id === "collection",
      fixed = badge || book,
      limit = badge ? 1 : 3;
    const earned = achieved();
    const eligible = [...new Set([...(src.pins || []).map((k) => ids.indexOf(k)), ...earned])].filter(
      (k) => earned.includes(k) && (!periodCard || span.earned.some((b) => b.id === k)),
    );
    const d = report ? span.summary : src.current;
    const sorted = Object.entries(d.keys || {})
      .filter(([k, v]) => v > 0 && k !== "其他键")
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const keyCount = sorted[0]?.[1],
      ties = sorted.filter((x) => x[1] === keyCount).map((x) => keyLabel(x[0])),
      topKey = ties[st.key] || ties[0];
    const heat = Object.fromEntries(sorted.map(([k, v]) => [heatKey[k] || k, v / keyCount]));
    const table = Object.create(null),
      groups = [],
      start = [],
      small = [];
    function section(name, tip = "") {
      groups.push({ name, tip, keys: [] });
    }
    function field(k, label, value, initial = 0, parent = "") {
      if (value == null || value === "" || (parent && !table[parent])) return;
      groups.at(-1).keys.push(k);
      table[k] = { k, label, value: String(value), parent };
      if (initial) start.push(k);
      if (initial === 2) small.push(k);
    }
    const qty = (n) => (n != null ? count(n) : null);
    const stats = () => {
      field("keys", t("按键总次数", "Keystrokes"), qty(d.presses), id === "receipt" || report ? 2 : 0);
      field(
        "distance",
        t("光标移动", "Pointer distance"),
        d.meters == null ? null : distance(d.meters),
        id === "receipt" || report ? 1 : 0,
      );
      field("left", t("左键次数", "Left clicks"), qty(d.left));
      field("right", t("右键次数", "Right clicks"), qty(d.right));
      field("middle", t("中键次数", "Middle clicks"), qty(d.middle));
      field("scroll", t("滚动估距", "Est. scroll distance"), d.scroll == null ? null : distance(d.scroll));
    };
    if (daily || report) {
      const info = report ? src.reports?.[id] || {} : src.extras || {};
      if (id !== "classic") {
        section(
          report
            ? t("报告概览", "Overview")
            : id === "heatmap"
              ? t("热度分布", "Heat distribution")
              : t("小票明细", "Receipt items"),
          id === "heatmap" ? t("键位亮度会透露常用键。", "Brightness reveals common keys.") : "",
        );
        stats();
      }
      if (report) {
        field("trend", t("输入趋势", "Trend"), span.labels.length > 1 ? t("按键趋势", "Input trend") : null, 1);
        field("hot", t("键盘热力图", "Keyboard heatmap"), sorted.length ? t("按键热度", "Key usage") : null);
      }
      section(report ? t("习惯与突破", "Highlights") : t("今日发现", "Today"));
      field(
        "top",
        t("单键与次数", "Key & count"),
        topKey ? topKey + " · " + count(keyCount) : null,
        id === "classic" ? 2 : 0,
      );
      field("rising", t("黑马键", "Rising key"), info.rising);
      field("shortcut", t("快捷键与次数", "Shortcut & count"), info.shortcut);
      if (report) {
        field("unlocks", t("快捷键解锁", "Shortcut unlocks"), span.unlocks);
        if (src.records) field("breaks", t("纪录突破", "Personal bests"), span.breaks);
        field("peakDay", t("峰值日", "Busiest day"), span.peak?.day);
        field("clock", t("输入生物钟", "Active hours"), info.clock || span.clock);
        field("device", t("设备名称", "Device name"), src.deviceName);
        field(
          "merged",
          t("多设备合并", "Combined devices"),
          src.merged ? t("已合并多台设备", "Multiple devices") : null,
        );
      }
      section(t("趣味与节奏", "Fun facts & rhythm"));
      field("undo", t("退格悔改率", "Backspace rate"), info.undo);
      field("paste", t("复制粘贴比", "Copy / paste"), info.paste);
      field("peak", t("最忙 15 分钟", "Peak 15 min"), qty(info.peak));
      field("peakTime", t("附上峰值时段", "Peak time"), info.peakTime, 0, "peak");
      for (const [i, item] of (info.tags || []).entries()) {
        field("tag" + i, item.label, item.label);
        field("reason" + i, t("标签原因", "Reason") + " · " + item.label, item.reason, 0, "tag" + i);
      }
      field("rhythm", t("节奏发现", "Rhythm"), info.rhythm);
      field("when", t("具体时段与说明", "Time & context"), info.when, 0, "rhythm");
      if (id === "classic") {
        section(t("键鼠统计", "Keyboard & mouse"));
        stats();
        if (!topKey) {
          const fallback = d.presses
            ? "keys"
            : d.meters
              ? "distance"
              : d.left
                ? "left"
                : d.right
                  ? "right"
                  : d.middle
                    ? "middle"
                    : "scroll";
          if (table[fallback]) {
            small.push(fallback);
            start.push(fallback);
          }
        }
      }
    } else if (card) {
      section(t("洞察详情", "Insight details"));
      if (card.scores?.length) field("chart", t("分布图", "Chart"), t("变化分布", "Distribution"), 1);
      card.details.forEach((x, i) => field("detail" + i, x.label, x.value));
    } else if (id === "year") {
      section(t("年度纪念", "Year in review"));
      field("active", t("年内记录日", "Days this year"), span.settled.length);
      field("keys", t("按键总次数", "Keystrokes"), qty(span.summary.presses));
      field("distance", t("光标移动", "Pointer distance"), distance(span.summary.meters || 0));
      field("dates", t("统计区间", "Dates"), span.date);
    } else if (team) {
      section(
        t("团队信息", "Group details"),
        id === "invite"
          ? t(
              "邀请码可用于申请加入本组，分享前请核对。",
              "An invite code allows others to join. Check before sharing.",
            )
          : "",
      );
      field("group", t("小组名称", "Group name"), week.name);
      if (id === "invite") {
        field("code", t("邀请码", "Invite code"), week.code);
        field("progress", t("团队进度", "Progress"), week.progress);
      } else {
        field("theme", t("主题", "Theme"), week.label);
        field("award", t("团队奖章", "Team medals"), week.medal);
        field("mine", t("本人接力里程", "My relay distance"), week.mine != null ? distance(week.mine) : null);
      }
      field("match", t("默契键", "Common key"), week.match);
    } else if (fixed) {
      section(
        t("附加信息", "Optional details"),
        t("徽章名称可能透露里程碑。", "Medal names may reveal milestones."),
      );
      field("level", t("等级", "Level"), "Lv." + src.level);
      if (book) {
        field("days", t("累计记录日", "Recorded days"), src.dates.length + t(" 天", " days"));
        field("dates", t("达成日期", "Earned dates"), t("达成日期", "Earned dates"));
      }
    } else if (id === "buddy") {
      section(
        t("伙伴资料", "Companion"),
        t("只显示已保存的造型，不含推荐原因。", "Saved appearance only. No recommendation details."),
      );
      const b = buddy(gear.id);
      field("name", t("伙伴名称", "Name"), t(b.zh, b.en), 1);
      field("legend", t("键标文字", "Key legend"), b.legend, 1);
      field("hello", t("专属问候", "Greeting"), t(...b.hello), 1);
      field("material", t("当前材质", "Finish"), tierNames()[gear.finish]);
      field(
        "outfit",
        t("装扮清单", "Outfit"),
        Object.keys(closet)
          .map((k) => closet[k].find((x) => x[0] === gear[k]))
          .filter((x) => x[0] !== "none")
          .map((x) => t(x[1], x[2]))
          .join(" · ") || t("自然造型", "Natural look"),
      );
    }
    if (!fixed && !team && src.reliable && src.dates.length) {
      if (periodCard || id === "growth") {
        section(
          id === "week"
            ? t("本周成长", "Week progress")
            : id === "annual" || id === "year"
              ? t("年内成长", "Year progress")
              : t("本月成长", "Month progress"),
        );
        field(
          "promote",
          t("等级提升", "Level ups"),
          span.to > span.from ? "Lv." + span.from + " → Lv." + span.to : null,
        );
        field("new", t("新获徽章", "New medals"), span.earned.map((x) => x.name).join(" · "));
        if (report) field("earnedXP", t("结算经验", "Earned XP"), num(span.settled.length * 10) + " XP");
      }
      section(
        t("成长与收藏", "Growth & collection"),
        t(
          "经验与记录日可互推，徽章名称可能透露里程碑。",
          "XP implies days recorded. Medal names may reveal milestones.",
        ),
      );
      const initial = id === "growth" ? 1 : 0;
      if (!initial) field("level", t("等级", "Level"), "Lv." + src.level);
      field("title", t("等级称号", "Level title"), src.levelTitle, initial);
      if (!periodCard && id !== "buddy") {
        field("xp", t("累计经验值", "Total XP"), num(src.dates.length * 10) + " XP", initial);
        field("days", t("累计记录日", "Recorded days"), src.dates.length + t(" 天", " days"), initial);
      }
      if (!periodCard) field("owned", t("已获徽章数", "Medal count"), earned.length + t(" 枚", " medals"));
      if (!periodCard && id !== "buddy" && earned.length) {
        const latest = badgeData()
          .filter((b) => b.day)
          .sort((a, b) => b.day.localeCompare(a.day) || a.id - b.id)[0];
        field("latest", t("最近获得", "Latest medal"), latest.name);
      }
      if (eligible.length)
        field(
          "pins",
          periodCard ? t("本期精选徽章", "Period medals") : t("精选徽章", "Featured medals"),
          t("精选徽章", "Featured medals"),
          initial,
        );
      if (id === "growth") {
        const tier = tierOf(gear.id);
        if (tier.n)
          field(
            "finish",
            t("键帽材质进度", "Key finish"),
            buddy(gear.id).legend +
              " · " +
              tierNames()[tier.tier] +
              " · " +
              num(tier.n) +
              (tier.tier < 4 ? " / " + num(capTiers[tier.tier + 1]) : ""),
          );
      }
    }
    if (!fixed && !team && id !== "buddy" && src.outfit) {
      section(t("桌面伙伴", "Companion"));
      field("pet", t("已保存的伙伴", "Saved look"), t(buddy(gear.id).zh, buddy(gear.id).en));
    }
    if (daily || report) {
      section(t("署名与排名", "Credit & rank"));
      field("nick", t("昵称", "Nickname"), src.nickname);
      if (daily) field("rank", t("群排名", "Group rank"), src.rank != null ? "#" + src.rank : null);
    }
    const selectable = Object.keys(table);
    const on = selectable.filter(
      (k) => (st.on ?? start).includes(k) && (!table[k].parent || (st.on ?? start).includes(table[k].parent)),
    );
    const chosen = (st.marks ?? eligible.slice(0, limit)).filter((k) => eligible.includes(k)).slice(0, limit);
    const pins = fixed || on.includes("pins") ? chosen.map((k) => badgeData()[k]) : [];
    const selected = on.map((k) => table[k]),
      fields = Object.fromEntries(selected.map((f) => [f.k, f.value]));
    const unavailable =
      group === 1 && id !== "year" && !card
        ? t(
            "请先在相应的洞察详情中选择数据，再点分享。",
            "Select data in the corresponding insight, then choose Share.",
          )
        : team && (!week.name || (id === "recap" && !week.target))
          ? t("请先在好友榜选择小组和可用的周报。", "Select a group and a weekly recap in Friends first.")
          : fixed && !earned.length
            ? t("暂无已获得的徽章。", "No medals earned yet.")
            : id === "buddy" && !src.outfit
              ? t("请先选择并保存一位桌面伙伴。", "Save a companion first.")
              : id === "growth" && !src.dates.length
                ? t("还没有已结算的记录日。", "No settled days yet.")
                : (daily && !activity(d)) ||
                    (report && !span.active) ||
                    (id === "year" && !span.active && !card) ||
                    (id === "heatmap" && !sorted.length)
                  ? t("没有符合条件的记录。", "No matching records.")
                  : "";
    const off =
      unavailable ||
      ((fixed || fields.pins) && !pins.length
        ? t("请选一枚已获徽章。", "Choose an earned medal.")
        : (["classic", "receipt"].includes(id) || report) && !on.length
          ? t("请选择分享内容。", "Choose content to share.")
          : "");
    return {
      id,
      group,
      report,
      team,
      daily,
      badge,
      book,
      fixed,
      gear,
      span,
      week,
      card,
      ties,
      tie: ties.length > 1,
      topKey,
      keyCount,
      heat,
      groups: groups.filter((g) => g.keys.length),
      table,
      selectable,
      small,
      start,
      eligible,
      limit,
      on,
      chosen,
      pins,
      selected,
      fields,
      off,
      unavailable,
      style: st.style,
    };
  }

  const paths = {
    expand: "M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6",
    copy: "M9 9h12v12H9zM15 6V3H3v12h3",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
    keyboard:
      "M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8",
    user: "M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
    compare: "M3 3v17h18M6 14l4-5 4 3 6-7M6 17l5-3 3 3 6-5",
    cup: "M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v2a5 5 0 0 0 5 5M17 5h4v2a5 5 0 0 1-5 5M12 14v5M8 21h8M10 19h4",
    shortcut:
      "M9 9h6v6H9zM9 9V6a3 3 0 1 0-3 3h3M15 9h3a3 3 0 1 0-3-3v3M15 15v3a3 3 0 1 0 3-3h-3M9 15H6a3 3 0 1 0 3 3v-3",
    device: "M3 4h18v13H3zM9 21h6M12 17v4M3 14h18",
    friends:
      "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM16 4a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 4 5v2",
    image: "M3 4h18v16H3zM4 17l5-5 3 3 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z",
    window: "M21 10V4H3v16h6M12 13h10v8H12zM3 8h18",
    shield: "M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6",
    share: "M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2",
    moon: "M20.7 14.4A9.1 9.1 0 0 1 9.6 3.3 9.1 9.1 0 1 0 20.7 14.4ZM17 2v6M14 5h6",
    sun: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5",
    refresh: "M3 12a9 9 0 1 0 2.5-6.2L3 8m0-6v6h6",
    right: "m9 6 6 6-6 6",
    close: "m6 6 12 12M18 6 6 18",
    arrow: "M4 12h16M14 6l6 6-6 6",
    swap: "M3 8h17l-4-4M21 16H4l4 4",
    check: "m4 12 5 5L20 6",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2",
    mouse: "M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v4",
    down: "M12 3v12M7 10l5 5 5-5M4 16v5h16v-5",
    star: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    plus: "M5 12h14M12 5v14",
    activity: "M2 12h5l3-8 4 16 3-8h5",
    folder: "M3 5h7l2 3h9v11H3z",
    disk: "M5 5h14l3 11v4H2v-4ZM2 15h20M6 17.5h3",
  };
  const ic = (k) => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;

  const scTemplates = {
    classic: [0, "经典海报", "Classic"],
    receipt: [0, "收工小票", "Receipt"],
    heatmap: [0, "键盘热力图", "Heatmap"],
    growth: [0, "成长名片", "Growth card"],
    buddy: [0, "伙伴名片", "Companion card"],
    profile: [1, "键鼠人格", "Input profile"],
    record: [1, "个人纪录", "Personal best"],
    wear: [1, "键盘磨损对比", "Key wear"],
    year: [1, "年度使用纪念", "Year keepsake"],
    devices: [1, "双设备对比", "Two devices"],
    week: [2, "个人周报", "Weekly report"],
    month: [2, "个人月报", "Monthly report"],
    annual: [2, "个人年报", "Annual report"],
    invite: [3, "小组邀请", "Invitation"],
    recap: [3, "小组每周回顾", "Group recap"],
    collection: [4, "我的收藏", "My collection"],
    badge: [4, "个人徽章", "Profile badge"],
  };
  const scGroups = () =>
    t(
      ["日常与名片", "趣味洞察", "个人报告", "小组分享", "成就收藏"],
      ["Everyday", "Insights", "Reports", "Groups", "Collectibles"],
    );
  const scName = (id) => t(...scTemplates[id].slice(1));
  const scKeys = (g) => Object.keys(scTemplates).filter((id) => scTemplates[id][0] === g);

  function scPalette() {
    const [base, teal, warm] = themes[s.theme];
    const blend = (hex, end, v) =>
      "#" +
      [1, 3, 5]
        .map((i) =>
          Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - v) + parseInt(end.slice(i, i + 2), 16) * v)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
    return {
      ink: "#172944",
      dim: "#51647e",
      accent: blend(base, "#072052", 0.21),
      base,
      teal,
      warm,
      tint: blend(base, "#ffffff", 0.89),
      paper: "#ffffff",
      rule: blend(base, "#ebeff5", 0.91),
      deep: blend(base, "#101c37", 0.68),
    };
  }
  function scBox(c, x, y, w, h, r, fill, stroke, line = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = line;
      c.stroke();
    }
  }
  function scGradient(c, w, h, colors) {
    const g = c.createLinearGradient(0, 0, w, h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function scLine(c, x, y, x2, y2, color, width = 1, dash = []) {
    c.save();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
    c.restore();
  }
  function scFont(c, size, weight = 600, mono = false) {
    c.font =
      weight +
      " " +
      size +
      "px " +
      (mono ? "Menlo, Consolas, " : "") +
      '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  }
  function scText(c, label, x, y, size, color, align = "center", weight = 600, max = 360, mono = false) {
    scFont(c, size, weight, mono);
    const width = c.measureText(label).width;
    if (width > max) scFont(c, Math.max(9, (size * max) / width), weight, mono);
    c.textBaseline = "middle";
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(label, x, y, max);
  }
  function scWrap(c, value, width, size, weight = 600) {
    scFont(c, size, weight);
    const lines = [];
    let line = "";
    for (const word of String(value).match(/[a-zA-Z0-9.,%:+/–-]+|\s+|./gu) || []) {
      if (!line && !word.trim()) continue;
      if (line && c.measureText(line + word).width > width) {
        lines.push(line.trimEnd());
        line = "";
      }
      if (!line && !word.trim()) continue;
      for (const letter of word) {
        if (line && c.measureText(line + letter).width > width) {
          lines.push(line);
          line = "";
        }
        line += letter;
      }
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
  }
  function scStar(c, x, y, r, fill) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(0, -r);
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(1, -1, r, 0);
      c.rotate(Math.PI / 2);
    }
    c.fillStyle = fill;
    c.fill();
    c.restore();
  }
  function scBrand(c, x, y, color) {
    scBox(c, x, y - 8, 22, 16, 4, color);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) scBox(c, x + 3 + i * 4.4, y - 5 + j * 3.3, 2.7, 2, 0.5, "#fff");
    scBox(c, x + 5, y + 2.4, 12, 2, 1, "#fff");
    scText(c, "KeyMouseRank", x + 28, y + 0.4, 13, color, "left", 720);
  }
  function scCap(c, x, y, w, h, label, p, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.translate(-w / 2, -h / 2);
    c.shadowColor = p.accent + "30";
    c.shadowOffsetY = 16;
    c.shadowBlur = 22;
    scBox(c, 0, 5, w, h + 7, 14, p.accent);
    c.shadowColor = "transparent";
    scBox(c, 0, 3, w, h + 6, 14, p.base);
    scBox(c, 1, 1, w - 2, h + 3, 14, scGradient(c, w, h, [p.paper, p.tint]), p.base, 1.6);
    scBox(c, 5, 5, w - 10, h - 5, 10, null, "#ffffff", 2);
    scText(c, label, w / 2, h * 0.52, Math.min(h * 0.53, 40), p.deep, "center", 800, w - 18);
    c.restore();
  }
  function scPet(c, gear, x, y, size) {
    const canvas = document.createElement("canvas");
    paintBuddy(canvas, gear, "calm", "", 1, Math.ceil(size * 3));
    c.drawImage(canvas, x, y, size, size);
  }
  // Fixed 3:4 collection. Extra metadata consumes real height, the remaining space belongs to the artwork.
  function scCollection(c, valid, details, withDay) {
    const p = scPalette(),
      dark = s.dark,
      ink = dark ? "#f2f6ff" : p.ink,
      dim = dark ? "#c5d4ea" : p.dim,
      accent = dark ? "#d5e5ff" : p.accent;
    const n = valid.length,
      bottom = details.length ? 411 : 458,
      top = 96,
      area = bottom - top;
    c.fillStyle = scGradient(c, 360, 480, dark ? [p.deep, "#101e34"] : [p.tint, "#f5f8ff"]);
    c.fillRect(0, 0, 360, 480);
    scBrand(c, 114, 30, accent);
    scText(c, t("我的收藏", "My collection"), 180, 66, 29, ink, "center", 730);
    if (n === 1) {
      const size = area - (withDay ? 76 : 52),
        cy = top + size / 2;
      scStar(c, 39, cy + 16, 12, p.teal);
      scStar(c, 307, cy - 42, 13, p.base);
      drawPin(c, 180 - size / 2, top, size, valid[0].id);
      scText(c, valid[0].name, 180, top + size + 24, 24, ink, "center", 700, 316);
      if (withDay) scText(c, date(valid[0].day), 180, bottom - 14, 15, dim);
    } else {
      const gap = 11,
        rh = (area - gap * (n - 1)) / n;
      valid.forEach((b, i) => {
        const y = top + i * (rh + gap),
          sz = Math.min(132, rh - 8),
          x = 29 + sz + 10;
        scBox(c, 19, y, 322, rh, 16, dark ? "#243658" : "#ffffff");
        drawPin(c, 26, y + (rh - sz) / 2, sz, b.id);
        scText(c, b.name, x, y + rh / 2 - (withDay ? 11 : 0), n === 2 ? 23 : 20, ink, "left", 680, 326 - x);
        if (withDay) scText(c, date(b.day), x, y + rh / 2 + 16, 14, dim, "left");
      });
    }
    if (details.length) {
      scLine(c, 28, 428, 332, 428, dark ? "#ffffff40" : p.rule);
      scText(c, details.join("    ·    "), 180, 451, 16, accent);
    }
  }
  function scBadge(c, b, style, lv) {
    const p = scPalette(),
      light = style === "paper",
      ink = light ? p.ink : "#ffffff";
    scBox(c, 0, 0, 320, 72, 12, light ? p.tint : style === "theme" ? p.accent : "#16243d");
    drawPin(c, 9, 6, 60, b.id);
    scText(c, "KeyMouseRank", 78, 23, 12, light ? p.dim : "#e0ecff", "left", 560);
    scText(c, b.name, 78, 45, 18, ink, "left", 680, lv ? 156 : 230);
    if (lv) scText(c, lv, 302, 44, 16, ink, "right", 700, 60);
  }
  function scCard(canvas, m, scale = 3) {
    const c = canvas.getContext("2d"),
      p = scPalette(),
      { id, fields: f, span } = m;
    const receipt = id === "receipt",
      heat = id === "heatmap",
      w = m.book ? 360 : m.badge ? 320 : receipt ? 360 : heat ? 464 : 420;
    const pad = receipt ? 23 : 24,
      mid = w / 2,
      inside = w - pad * 2;
    const plan = [],
      alt = [scName(id)],
      used = new Set();
    const sections = (canvas.sections = {});
    const mark = (k, draw) => {
      const start = y;
      draw();
      sections[k] = [start, y];
    };
    const take = (...keys) => keys.forEach((k) => used.add(k));
    const add = (size, draw) => {
      const start = y;
      if (draw)
        plan.push(() => {
          c.save();
          draw(start);
          c.restore();
        });
      y += size;
    };
    const say = (
      label,
      x,
      cy,
      size,
      color = p.ink,
      align = "center",
      weight = 600,
      max = inside,
      mono = false,
    ) => scText(c, label, x, cy, size, color, align, weight, max, mono);
    const block = (str, size, col, weight = 650, gap = 0) => {
      if (!str) return;
      const lines = scWrap(c, str, inside - 6, size, weight),
        lh = Math.ceil(size * 1.38);
      add(lh * lines.length + gap, (top) =>
        lines.forEach((v, i) => say(v, mid, top + lh * (i + 0.5), size, col, "center", weight)),
      );
    };
    const heading = (str) => add(31, (y) => say(str, pad, y + 13, 14, p.accent, "left", 720));
    const cut = () => add(21, (cy) => scLine(c, pad, cy + 10, w - pad, cy + 10, p.rule, 1, [4, 4]));
    let y = 0;
    if (m.off) return;
    if (m.fixed) {
      m.pins.forEach((b) => alt.push(b.name + (f.dates ? " " + date(b.day) : "")));
      if (m.badge) add(72, () => scBadge(c, m.pins[0], m.style, f.level));
      else add(480, () => scCollection(c, m.pins, [f.level, f.days].filter(Boolean), !!f.dates));
    } else {
      const stamp = m.daily
        ? src.today
        : m.team
          ? (id === "recap" && m.week.when) || scName(id)
          : m.report
            ? span.date
            : scName(id);
      alt.push(stamp);
      if (receipt) {
        add(10, () => range(24).forEach((i) => scBox(c, i * 15 - 3, -5, 9, 9, 4, p.rule)));
        add(31, (y) => scBrand(c, mid - 64, y + 19, p.accent));
        block(t("收 工 小 票", "Clock-out receipt"), 24, p.ink, 800, 1);
        block(stamp, 13, p.dim, 550);
        cut();
      } else {
        add(58, (y) => {
          scBrand(c, pad, y + 30, p.accent);
          say(stamp, w - pad, y + 30, 12, p.dim, "right", 560, inside - 142);
        });
      }
      function keyboard() {
        const h = Math.round(inside * 0.395);
        const values = m.heat;
        add(h + 10, (cy) => {
          scBox(c, pad, cy + 2, inside, h, 12, "#111d34");
          c.translate(pad, cy + 2);
          shareKeys(c, inside, h, p, values);
        });
        add(22, (cy) => {
          say(t("低频", "Low"), pad, cy + 9, 11, p.dim, "left");
          const spread = Math.min(inside - 82, 230);
          scBox(
            c,
            mid - spread / 2,
            cy + 6,
            spread,
            7,
            3.5,
            scGradient(c, mid + spread / 2, 0, ["#223551", "#135e73", "#16a793", "#8cf7e0"]),
          );
          say(t("高频", "High"), w - pad, cy + 9, 11, p.dim, "right");
        });
      }
      function chart(mode, labels, values, h) {
        alt.push(labels.join(" · "));
        add(h, (y) => {
          c.translate(pad, y);
          shareFigure(c, inside, h, p, mode, labels, values);
        });
      }
      if (id === "classic" && f.top) {
        take("top");
        block(t("今日最忙的键", "Most pressed today"), 23, p.ink, 710, 4);
        add(118, (y) => {
          for (const [dx, dy, r, color] of [
            [-125, 1, 11, p.base],
            [115, -14, 10, p.teal],
            [137, 12, 5, p.base],
            [-97, -25, 4, p.teal],
          ]) {
            scStar(c, mid + dx, y + 51 + dy, r, color);
          }
          scCap(c, mid, y + 49, 154, 74, m.topKey, p);
        });
        block(num(m.keyCount) + t(" 次", " presses"), 34, p.accent, 780, 2);
        block(t("你今天最常按的是哪颗键？", "Which key was your favorite?"), 14, p.dim, 530);
      } else if (id === "classic") {
        block(t("今天的键鼠足迹", "My day in keystrokes"), 24, p.ink, 730, 4);
      } else if (heat) {
        block(t("今日键盘热力图", "Today on my keyboard"), 22, p.ink, 740, 11);
        keyboard();
      } else if (id === "growth") {
        take("title", "days", "xp");
        const value = "Lv." + src.level;
        alt.push(value);
        add(124, (y) => {
          c.save();
          c.translate(mid, y + 58);
          for (let i = 0; i < 28; i++) {
            c.rotate(Math.PI / 14);
            scLine(c, 0, 55, 0, i % 2 ? 58 : 62, p.base + "64", 1.5);
          }
          scBox(c, -50, -50, 100, 100, 50, p.accent);
          scBox(c, -45, -45, 90, 90, 45, null, "#ffffff94", 1.4);
          scStar(c, 0, -26, 7, "#fff5c5");
          say(value, 0, 4, 31, "#fff", "center", 790, 84);
          scLine(c, -12, 26, 12, 26, "#ffffffa8", 2);
          for (const dir of [-1, 1]) {
            c.save();
            c.scale(dir, 1);
            for (let i = 0; i < 6; i++) {
              c.save();
              c.translate(42 + i * 12 - i * i * 0.78, 52 - i * 14);
              c.rotate(-0.8 + i * 0.27);
              c.beginPath();
              c.ellipse(0, 0, 4.3, 10, 0, 0, Math.PI * 2);
              c.fillStyle = i % 2 ? p.teal : p.base;
              c.fill();
              c.restore();
            }
            c.restore();
          }
          c.restore();
        });
        block(f.title, 23, p.ink, 710, 4);
        block([f.xp, f.days].filter(Boolean).join("    ·    "), 16, p.accent, 660);
      } else if (id === "buddy") {
        take("name", "legend", "hello");
        add(202, (y) => {
          scBox(c, mid - 92, y + 4, 184, 184, 92, p.tint);
          for (const [x, dy, r] of [
            [-115, 79, 11],
            [98, 32, 9],
            [121, 121, 5],
            [-88, 162, 6],
          ])
            scStar(c, mid + x, y + dy, r, dy % 2 ? p.base : p.teal);
          scPet(c, m.gear, mid - 99, y, 198);
        });
        block([f.name, f.legend].filter(Boolean).join("  ·  "), 24, p.ink, 740, 4);
        block(f.hello, 15, p.dim, 550);
      } else if (m.report) {
        take("keys", "distance", "trend", "hot");
        block(scName(id), 24, p.ink, 730, 8);
        const stats = [f.keys, f.distance].filter(Boolean);
        if (stats.length) {
          add(76, (y) =>
            stats.forEach((v, i) => {
              const width = (inside + 10) / stats.length - 10,
                x = pad + i * (width + 10);
              scBox(c, x, y, width, 70, 11, p.paper, p.rule);
              say(
                v === f.keys ? t("按键总次数", "Keystrokes") : t("光标移动", "Pointer distance"),
                x + width / 2,
                y + 19,
                12,
                p.dim,
              );
              say(v, x + width / 2, y + 45, 22, p.accent, "center", 740, width - 14);
            }),
          );
        }
        if (f.trend)
          mark("trend", () => {
            heading(
              id === "month"
                ? t("按周汇总 · 每月 1 日起", "Weekly totals from the 1st")
                : id === "annual"
                  ? t("逐月趋势", "Monthly trend")
                  : t("每日趋势", "Daily trend"),
            );
            if (span.labels.length === 1)
              block(t("暂有 1 个周期，趋势将在下一期出现", "Waiting for a second interval"), 14, p.dim);
            else chart("trend", span.labels, span.values, 150);
          });
        if (f.hot)
          mark("hot", () => {
            heading(t("键盘热力图", "Heatmap"));
            keyboard();
          });
      } else if (id === "profile") {
        take("chart");
        block(m.card.title, 25, p.ink, 730, 3);
        block(m.card.summary, 13, p.dim);
        if (f.chart)
          chart(
            "profile",
            t(
              ["键盘", "鼠标", "快捷键", "规律性", "多样性"],
              ["Keys", "Mouse", "Shortcuts", "Regularity", "Variety"],
            ),
            m.card.scores.map((x) => x / 100),
            211,
          );
      } else if (id === "devices") {
        block(m.card.title, 23, p.ink, 720);
        if (m.card.share != null) chart("devices", ["A", "B"], [m.card.share, 1 - m.card.share], 177);
        block(m.card.summary, 14, p.dim, 600);
      } else if (id === "wear") {
        take("chart");
        block(m.card.title, 22, p.ink, 720, 5);
        block(m.card.summary, 14, p.dim, 540, 6);
        if (f.chart)
          chart(
            "wear",
            m.card.scores.map((_, i) => "#" + (i + 1)),
            m.card.scores,
            161,
          );
      } else if (id === "year") {
        alt.push(span.year);
        add(90, (y) => {
          say(span.year, mid, y + 45, 70, p.accent, "center", 800);
          scStar(c, mid - 116, y + 38, 13, p.teal);
          scStar(c, mid + 119, y + 57, 10, p.base);
        });
        block(t("这一年，指尖走过的路", "My year at the keyboard"), 22, p.ink, 700, 4);
      } else if (id === "record") {
        add(83, (y) => {
          c.save();
          c.translate(mid - 33, y + 2);
          c.scale(2.8, 2.8);
          c.strokeStyle = p.accent;
          c.lineJoin = c.lineCap = "round";
          c.lineWidth = 1.85;
          c.stroke(new Path2D(paths.cup));
          c.restore();
          scStar(c, mid - 60, y + 46, 8, p.teal);
          scStar(c, mid + 56, y + 17, 7, p.base);
        });
        block(m.card.title, 23, p.ink, 730, 3);
        block(m.card.summary, 16, p.accent, 620);
      } else if (m.team) {
        if (id === "invite") {
          add(91, (y) =>
            ["K", "M", "R"].forEach((k, i) =>
              scCap(c, mid + (i - 1) * 64, y + (i === 1 ? 30 : 42), 51, 44, k, p, (i - 1) * 0.17),
            ),
          );
          block(t("一起来挑战吧", "Join the challenge"), 24, p.ink, 730, 5);
          const name = m.week.label || t("小组接力", "Group relay");
          block(name, 16, p.accent);
          alt.push(name);
        } else {
          const score = num(m.week.amount) + " / " + num(m.week.target) + m.week.unit;
          alt.push(score);
          block(t("团队挑战回顾", "Group challenge recap"), 19, p.ink, 700, 5);
          block(score, 32, p.accent, 760, 8);
          add(15, (y) => {
            scBox(c, pad, y, inside, 10, 5, p.rule);
            scBox(c, pad, y, inside * Math.min(1, m.week.amount / m.week.target), 10, 5, p.teal);
          });
        }
      }

      // A row is one line only if both measured strings fit. Long values get their own lines.
      function rowFor(field) {
        const { value } = field;
        const label = field.k.startsWith("tag") ? t("今日标签", "Daily tag") : field.label;
        scFont(c, 14, 550);
        const lw = c.measureText(label).width;
        scFont(c, 15, 680, receipt);
        const vw = c.measureText(value).width;
        if (lw + vw + 26 <= inside) {
          add(receipt ? 30 : 32, (cy) => {
            say(label, pad, cy + 15, 14, p.dim, "left", 550);
            if (receipt && inside - lw - vw > 32)
              scLine(c, pad + lw + 9, cy + 18, w - pad - vw - 9, cy + 18, p.rule, 1, [2, 3]);
            say(value, w - pad, cy + 15, 15, p.ink, "right", 680, inside - lw - 12, receipt);
          });
        } else {
          const lines = scWrap(c, value, inside, 15, 650);
          add(lines.length * 21 + 30, (cy) => {
            say(label, pad, cy + 13, 13, p.dim, "left", 550);
            lines.forEach((v, i) => say(v, pad, cy + 34 + i * 21, 15, p.ink, "left", 650));
          });
        }
      }
      function pictures() {
        if (f.pins)
          mark("pins", () => {
            const count = m.pins.length,
              width = inside / count,
              sz = Math.min(94, width - 9);
            if (count === 1) {
              add(88, (y) => {
                drawPin(c, pad, y + 2, 82, m.pins[0].id);
                say(t("精选徽章", "Featured medal"), pad + 99, y + 31, 12, p.dim, "left");
                say(m.pins[0].name, pad + 99, y + 55, 19, p.ink, "left", 700, inside - 106);
              });
            } else {
              add(sz + 29, (cy) =>
                m.pins.forEach((b, i) => {
                  const x = pad + (i + 0.5) * width;
                  drawPin(c, x - sz / 2, cy, sz, b.id);
                  say(b.name, x, cy + sz + 13, 13, p.ink, "center", 660, width - 5);
                }),
              );
            }
            alt.push(...m.pins.map((b) => b.name));
          });
        if (f.pet)
          mark("pet", () => {
            add(92, (cy) => {
              scBox(c, pad, cy + 5, inside, 84, 12, p.tint);
              scPet(c, m.gear, pad + 7, cy + 6, 81);
              say(t("我的键帽伙伴", "My companion"), pad + 103, cy + 34, 13, p.dim, "left");
              say(f.pet, pad + 103, cy + 59, 19, p.ink, "left", 720, inside - 115);
            });
          });
      }
      take("pins", "pet");
      let first = receipt;
      for (const g of m.groups) {
        const rows = g.keys.filter((k) => f[k] && !used.has(k));
        const art = g.keys.some((k) => f[k] && ["pins", "pet"].includes(k));
        if (!rows.length && !art) continue;
        if (!first) cut();
        first = false;
        if (rows.some((k) => ["earnedXP", "promote", "new"].includes(k))) heading(g.name);
        rows.forEach((k) => mark(k, () => rowFor(m.table[k])));
        if (art) pictures();
      }
      if (receipt) {
        cut();
        add(32, (cy) => {
          let x = mid - 83;
          for (let i = 0; x < mid + 81; i++) {
            const bar = [1, 3, 1, 1.5, 2, 3, 1][i % 7];
            scBox(c, x, cy + 3, bar, 23, 0, p.deep);
            x += bar + [1, 2, 1, 2, 3][i % 5];
          }
        });
        block(t("辛苦了，明天见", "See you tomorrow"), 13, p.dim, 550);
      }
      add(receipt ? 15 : 23);
    }
    const height = Math.ceil(y);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(height * scale);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / height, 0, 0);
    if (!m.fixed) {
      c.fillStyle = receipt ? "#fffef9" : scGradient(c, w, height, [p.tint, "#ffffff", "#ffffff", p.tint]);
      c.fillRect(0, 0, w, height);
    }
    plan.forEach((draw) => draw());
    if (!m.fixed && !receipt) {
      scBox(c, 0.75, 0.75, w - 1.5, height - 1.5, 0, null, p.base + "38", 1.5);
    }
    m.selected.forEach((x) => alt.push(x.label === x.value ? x.label : x.label + " · " + x.value));
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", alt.join(" / "));
    canvas.style.setProperty("--logical", w + "px");
  }

  const scOption = (v, label, checked) =>
    `<option value="${v}" ${checked ? "selected" : ""}>${esc(label)}</option>`;
  const scAct = (k, label, cls = "", off = false) => btn("sc:" + k, label, cls, disabled(off));
  function scChoices(m, st) {
    const check = (k, label, on, off = false, kind = "field") =>
      `<label class="scCheck"><input type="checkbox" data-sc="${kind}" value="${k}" ${on ? "checked" : ""} ${disabled(off)}><span>${esc(label)}</span></label>`;
    const open = (g, i) => (st.fold.includes(i) ? !g : g);
    const sections = m.groups
      .map((g, i) => {
        const selected = g.keys.filter((k) => m.on.includes(k)).length;
        const title = `<span>${g.name}</span><small>${selected} / ${g.keys.length}</small>${ic("right")}`;
        const fields = g.keys
          .map((k) => {
            const f = m.table[k],
              blocked = f.parent && !m.on.includes(f.parent);
            return check(k, f.label, m.on.includes(k), blocked).replace(
              "</label>",
              m.team ? "<small>" + esc(f.value) + "</small></label>" : "</label>",
            );
          })
          .join("");
        const tie =
          m.tie && g.keys.includes("top") && m.on.includes("top")
            ? `<label class="scMini">${t("并列第一，展示", "Top key in a tie")}<select data-sc="key">${m.ties.map((key, k) => scOption(k, key, k === st.key)).join("")}</select></label>`
            : "";
        const expanded = open(
          i === 0 || g.keys.includes("level") || m.id === "growth" || m.groups.length < 3,
          i,
        );
        return `<section>${btn("sc:fold:" + i, title, "scFold", `aria-expanded="${expanded}" aria-controls="scBody${i}"`)}
   <div id="scBody${i}" ${expanded ? "" : "hidden"}><div class="scChecks">${fields}</div>${tie}
   ${g.keys.includes("pins") && m.on.includes("pins") ? picker() : ""}${g.tip ? `<p class="scTip">${g.tip}</p>` : ""}</div></section>`;
      })
      .join("");
    function picker() {
      return `<div class="scPicker"><div class="spread"><b>${m.badge ? t("展示徽章", "Choose a medal") : t("选择徽章", "Pick medals")}</b><small>${m.pins.length} / ${m.limit}</small></div>
   <div class="scChecks">${m.eligible
     .map((id) => {
       const active = m.chosen.includes(id),
         off = !m.badge && !active && m.chosen.length >= m.limit;
       return `<label class="scCheck"><input type="${m.badge ? "radio" : "checkbox"}" name="scMedals" data-sc="pin" value="${id}" ${active ? "checked" : ""} ${disabled(off)}><canvas width="72" height="72" aria-hidden="true" data-sc-pin="${id}"></canvas><span>${esc(titles()[id])}</span>${m.book ? "<small>" + date(badgeData()[id].day) + "</small>" : ""}</label>`;
     })
     .join("")}</div></div>`;
    }
    const style = m.badge
      ? `<label class="scMini">${t("徽章背景", "Background")}<select data-sc="style">${[
          ["night", t("深色", "Dark")],
          ["paper", t("浅色", "Light")],
          ["theme", t("主题色", "Theme")],
        ]
          .map(([k, name]) => scOption(k, name, st.style === k))
          .join("")}</select></label>`
      : "";
    return style + (m.fixed ? picker() : "") + sections;
  }
  function shareCenter() {
    const st = (s.share11 ??= scFresh()),
      m = scModel(st);
    return `<div class="scPage">
   <div class="page-title"><h2>${t("分享中心", "Share center")}</h2><div class="actions"><label class="row">${t("配色","Theme")}<select aria-label="${t('配色','Theme')}" data-sc="palette">${Object.entries(themes).map(([id,values]) => scOption(id,t(...values.slice(3)),s.theme===id)).join("")}</select></label>${scAct("browse", ic("image") + t("全部模板", "All templates"))}</div></div>
   <div class="scTypes">
    <select data-sc="category" aria-label="${t("模板分类", "Card category")}">${scGroups()
      .map((name, i) => scOption(i, name, m.group === i))
      .join("")}</select>
    <div role="group" aria-label="${t("选择卡片", "Card type")}">${scKeys(m.group)
      .map((id) => btn("sc:open:" + id, scName(id), "", `aria-pressed="${st.id === id}"`))
      .join("")}</div>
   </div>
   <div class="scWork" data-card="${m.id}">
    <section class="scPreview">
     <div class="scHead"><div class="row"><h2>${t("图片预览", "Preview")}</h2><small id="scDims" aria-live="polite"></small></div>
      <div class="row"><button type="button" class="sm link" id="scFit" data-act="sc:fit"></button>${scAct("zoom", ic("expand") + t("放大", "Enlarge"), "sm")}</div>
     </div>
     <div class="scDesk" id="scDesk" tabindex="0" aria-label="${t("预览区", "Image preview")}"></div>
     <div class="scJump" id="scJump" hidden></div>
    </section>
    <section class="scEdit">
     <div class="scHead"><div class="row"><h2>${t("分享内容", "Content")}</h2><small id="scCount"></small></div>
      <div class="row">${scAct("min", t("精简", "Minimal"), "sm") + scAct("all", t("全选", "Select all"), "sm")}</div>
     </div>
     <div class="scLists" id="scLists"></div>
     <div class="scJump" id="scMore" hidden></div>
    </section>
   </div>
   <footer class="scFooter">
    <small>${ic("lock")}${t("只在本机生成，不会自动发送", "Local only. Nothing is sent.")}</small>
    <div class="actions">${scAct("default", ic("refresh") + t("恢复默认", "Reset"), "link") + scAct("save", ic("down") + t("保存 PNG", "Save PNG")) + scAct("copy", ic("copy") + t("复制图片", "Copy image"), "btn-main")}</div>
   </footer>
  </div>`;
  }
  function scVersion() {
    return JSON.stringify(s.share11);
  }
  let scDrawn = "";

  function scJumpState(editor = false) {
    const desk = $(editor ? "scLists" : "scDesk"),
      jump = $(editor ? "scMore" : "scJump");
    if (!desk || jump.hidden) return;
    const bottom = desk.scrollTop + desk.clientHeight >= desk.scrollHeight - 3;
    if (jump.childElementCount && jump.classList.contains("up") === bottom) return;
    jump.innerHTML = scAct(
      editor ? "more" : bottom ? "up" : "down",
      bottom
        ? t("回到顶部", "Back to top") + ic("right")
        : (editor ? t("更多选项", "More options") : t("查看底部", "See bottom")) + ic("right"),
      "link sm",
    );
    jump.classList.toggle("up", bottom);
  }
  function scResize() {
    if (view.hidden) return;
    const wrap = root.querySelector(".scWork");
    if (!wrap) return;
    const mobile = innerWidth < 680;
    const canvas = $("scCard"),
      desk = $("scDesk"),
      jump = $("scJump"),
      fit = $("scFit"),
      mode = !!s.share11.fit;
    jump.hidden = true;
    fit.hidden = true;
    if (canvas) {
      canvas.style.maxHeight = "";
      canvas.style.width = "";
      const limit =
        (mobile ? parseFloat(getComputedStyle(desk).maxHeight) : desk.clientHeight) -
        parseFloat(getComputedStyle(desk).paddingTop) -
        parseFloat(getComputedStyle(desk).paddingBottom);
      const natural = canvas.getBoundingClientRect().height;
      const autoFit = natural > limit && natural <= limit * 1.33;
      const tall = natural > limit + 1 && !autoFit;
      fit.hidden = !tall;
      fit.textContent = mode ? t("适合宽度", "Fit width") : t("查看全图", "Fit image");
      if (autoFit || (tall && mode)) {
        canvas.style.maxHeight = Math.max(100, limit - 2) + "px";
        canvas.style.width = "auto";
      }
      jump.hidden = !tall || mode;
      scJumpState();
    }
    const list = $("scLists"),
      more = $("scMore");
    more.hidden = true;
    if (!mobile && list.scrollHeight > list.clientHeight + 1) {
      more.hidden = false;
      scJumpState(true);
    }
  }
  function scRefresh(reset = false) {
    const st = s.share11,
      m = scModel(st),
      list = $("scLists"),
      desk = $("scDesk"),
      focused = root.activeElement || document.activeElement;
    const oldList = list.scrollTop,
      oldPreview = desk.scrollTop;
    const focusId = focused?.dataset.sc,
      oldAct = focused?.dataset.act,
      oldTop = focused?.getBoundingClientRect().top;
    const query = focusId
      ? '[data-sc="' + focusId + '"]' + (focused.tagName === "INPUT" ? '[value="' + focused.value + '"]' : "")
      : oldAct
        ? '[data-act="' + oldAct + '"]'
        : null;
    list.innerHTML = m.unavailable
      ? empty(m.unavailable, scAct("browse", t("选择其他模板", "Choose a template")))
      : scChoices(m, st);
    for (const el of list.querySelectorAll("[data-sc-pin]"))
      drawPin(el.getContext("2d"), 0, 0, 72, Number(el.dataset.scPin));
    $("scCount").textContent = m.unavailable
      ? ""
      : (m.fixed ? t("附加信息 ", "Extras ") : t("已选 ", "Selected ")) + m.on.length + " / " + m.selectable.length;
    const canvas = document.createElement("canvas");
    canvas.id = "scCard";
    if (m.off)
      desk.innerHTML = empty(
        m.off,
        m.id === "buddy" && !src.outfit
          ? scAct("open:closet", t("选择伙伴", "Choose companion"))
          : m.unavailable
            ? ""
            : scAct("default", t("恢复默认", "Reset")),
      );
    else {
      scCard(canvas, m);
      desk.replaceChildren(canvas);
    }
    $("scDims").textContent = m.off ? "" : canvas.width + " × " + canvas.height + " px";
    for (const a of ["zoom", "copy", "save", "min", "all"])
      root.querySelector('[data-act="sc:' + a + '"]').disabled = !!(a === "min" || a === "all"
        ? m.unavailable
        : m.off);
    scResize();
    list.scrollTop = reset ? 0 : oldList;
    desk.scrollTop = reset ? 0 : oldPreview;
    if (query && !reset) {
      const el = list.querySelector(query);
      if (el) {
        list.scrollTop += el.getBoundingClientRect().top - oldTop;
        el.focus({ preventScroll: true });
      } else if (focusId === "pin") list.querySelector('input[value="pins"]')?.focus({ preventScroll: true });
    }
    scJumpState();
    scJumpState(true);
    scDrawn = scVersion();
    if (src.nativeControls) send("controls", m.off ? "" : "ready", "editor");
  }
  function scShow(id, st = scFresh(id)) {
    back();
    clearTimeout(toastTimer);
    $("notice").textContent = "";
    s.share11 = st;
    render();
    $("view").scrollTop = 0;
  }
  function scGallery() {
    showDetail(
      t("全部分享模板", "All share templates"),
      `<div class="scGallery">${scGroups()
        .map(
          (label, g) =>
            `<section><h3>${label}</h3><div>${scKeys(g)
              .map((id) =>
                btn(
                  "sc:open:" + id,
                  `<span data-thumb="${id}"></span>${scName(id)}`,
                  "",
                  `aria-pressed="${id === s.share11.id}"`,
                ),
              )
              .join("")}</div></section>`,
        )
        .join("")}</div>`,
    );
    for (const el of $("detail").querySelectorAll("[data-thumb]")) {
      const m = scModel(scFresh(el.dataset.thumb));
      if (!m.off) {
        const canvas = document.createElement("canvas");
        scCard(canvas, m, 1);
        canvas.setAttribute("aria-hidden", "true");
        el.appendChild(canvas);
      } else el.textContent = t("请从详情进入", "Open in context");
    }
    $("detail").scrollTop = 0;
  }
  function scInput(el) {
    const st = s.share11,
      m = scModel(st),
      k = el.value;
    switch (el.dataset.sc) {
      case "palette":
        if (Object.hasOwn(themes, k)) s.theme = k;
        break;
      case "category":
        return scShow(scKeys(+k)[0]);
      case "style":
        st.style = k;
        break;
      case "key":
        st.key = +k;
        break;
      case "pin":
        st.marks = m.badge ? [+k] : toggle(m.chosen, +k);
        if (!st.marks.length) {
          st.on = m.fixed ? [] : m.on.filter((x) => x !== "pins");
          if (!m.fixed) st.marks = null;
        }
        break;
      case "field":
        st.on = toggle(m.on, k).filter((x) => el.checked || m.table[x].parent !== k);
        if (!el.checked && k === "pins") st.marks = null;
        if (!el.checked && k === "top") st.key = 0;
        break;
    }
    scRefresh();
    const canvas = $("scCard"),
      desk = $("scDesk"),
      mark = canvas?.sections?.[el.dataset.sc === "pin" ? "pins" : k];
    if (canvas && mark && el.checked && !st.fit) {
      const factor = canvas.offsetHeight / (canvas.height / 3),
        top = mark[0] * factor,
        bottom = mark[1] * factor;
      if (top < desk.scrollTop || bottom > desk.scrollTop + desk.clientHeight - 48)
        desk.scrollTop = Math.max(0, bottom - desk.clientHeight + 64);
    }
    scJumpState();
  }
  function scAction(k, v) {
    if (k === "open" && src.platform) {
      if (v === "closet") return send("openCloset");
      if (s.share11.id === "closet" && v === "buddy") return send("openCard");
    }
    if (k === "open") {
      if (s.share11.id === v) {
        back();
        return;
      }
      return scShow(v);
    }
    const st = s.share11,
      m = scModel(st);
    if (k === "browse") return scGallery();
    if (k === "fold") {
      st.fold = toggle(st.fold, +v);
      return scRefresh();
    }
    if (k === "min" || k === "all" || k === "default") {
      clearTimeout(toastTimer);
      $("notice").textContent = "";
      const fresh = scFresh(st.id);
      if (k !== "default") {
        fresh.on = k === "min" ? m.small : m.selectable;
        fresh.marks = k === "min" ? m.eligible.slice(0, 1) : m.eligible.slice(0, m.limit);
        fresh.style = st.style;
        fresh.key = st.key;
      }
      s.share11 = fresh;
      scRefresh(true);
      if (
        k === "all" &&
        m.selectable.some((x) =>
          ["code", "nick", "names", "when", "mine", "device", "clock", "peakTime", "rank", "group"].includes(x),
        )
      )
        notify(
          t("已包含可选的个人或小组信息，请先核对图片。", "Check the image for personal or group details."),
        );
      return;
    }
    if (k === "fit") {
      st.fit = !st.fit;
      scResize();
      scDrawn = scVersion();
      return;
    }
    if (k === "more") {
      const list = $("scLists");
      list.scrollTop = $("scMore").classList.contains("up")
        ? 0
        : list.scrollTop + Math.max(60, list.clientHeight - 52);
      return scJumpState(true);
    }
    if (k === "up" || k === "down") {
      $("scDesk").scrollTop = k === "up" ? 0 : $("scDesk").scrollHeight;
      return;
    }
    const canvas = $("scCard");
    if (m.off || !canvas || scVersion() !== scDrawn) {
      scRefresh();
      notify(t("内容有变动，请重新预览。", "Content changed. Review the image again."));
      return;
    }
    if (k === "zoom") {
      showDetail(
        scName(m.id) + "  ·  " + $("scDims").textContent,
        '<div class="scZoom"><canvas id="scLarge"></canvas></div>',
        scAct("save", ic("down") + t("保存 PNG", "Save PNG"), "btn-main"),
      );
      const big = $("scLarge");
      big.width = canvas.width;
      big.height = canvas.height;
      big.setAttribute("aria-label", canvas.getAttribute("aria-label"));
      big.getContext("2d").drawImage(canvas, 0, 0);
      $("detail").scrollTop = 0;
    }
    if (k === "save" || k === "copy") send(k, canvas.toDataURL("image/png"), m.id);
  }

  let disposeCover;
  let gameLink = src.gameLink !== false;
  let gameInvite = !!src.gameInvite;
  function companionHeader() {
    const tab = (key, title, selected) =>
      btn("look:tab:" + key, title, selected ? "btn-main" : "", 'aria-pressed="' + !!selected + '"');
    const tabs = tab("gallery", t("伙伴总览", "Collection"), !s.play && !s.dress) +
      tab("outfit", t("装扮", "Dress up"), s.dress) +
      tab("play", t("摸鱼一下", "Take a break"), s.play);
    return `<div class="page-title"><h2>${t("桌面伙伴", "Companion")}</h2>
      <div class="actions">${tabs}</div>
      <div class="actions">${scAct("open:buddy", ic("share") + t("已保存的名片", "Saved card"))}</div></div>`;
  }
  function breakRoom() {
    return `${companionHeader()}
      <section class="breakRoom">
        <button class="crusherCover" type="button" data-act="crusher">
          <canvas id="crusherArt" width="1080" height="720" aria-hidden="true"></canvas>
          <span class="crusherCopy"><small>${t("橡皮鳄的下班时间", "Off duty with Nibble")}</small>
          <strong>${t("烦恼粉碎机", "Worry Crusher")}</strong>
          <span>${t("甩锅　压急件　捏气泡　碎稿", "Toss · Crush · Pop · Shred")}</span>
          <b>▶　${t("来玩一下", "Play")}</b></span>
        </button>
        <div class="crusherOptions">
          <span>${t("工位模式默认静音，点 ↗ 展开畅玩", "Starts muted in desk mode. Use ↗ to expand.")}</span>
          ${btn("gameInvite", t("摸头邀玩", "Play hint") + "<i></i>", "gameLink", 'role="switch" title="' +
            t("主动摸橡皮鳄的头时，偶尔提示右键入口", "Occasional hint when you pat Nibble") +
            '" aria-checked="' + gameInvite + '"')}
          ${btn("gameLink", t("游戏联动", "Buddy reaction") + "<i></i>", "gameLink", 'role="switch" aria-checked="' + gameLink + '"')}
        </div>
      </section>`;
  }
  function wardrobe() {
    const g = s.look,
      b = buddy(g.id),
      tier = tierOf(g.id),
      next = capTiers[tier.tier + 1];
    const label = (r) => t(r.zh, r.en);
    const recent = (src.localDays || src.days).filter(
      (r) => r.day >= delta(src.today, -7) && r.day < src.today,
    );
    const recommendation =
      src.tracking && src.suggestions && src.reliable
        ? companions
            .filter((x) => !manualOnly.has(x.id))
            .map((x) => {
              const counts = recent.map((r) => r.keys?.[x.key] || 0).filter(Boolean);
              return { ...x, n: counts.reduce((sum, n) => sum + n, 0), used: counts.length };
            })
            .filter((x) => x.n)
            .sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1))
            .slice(0, 3)
        : [];
    const option = (k, title, chosen, off = false) =>
      btn("look:" + k, title, chosen ? "btn-main" : "", disabled(off) + ' aria-pressed="' + chosen + '"');
    const chips = (title, markup) => `<section><h3>${title}</h3><div class="actions">${markup}</div></section>`;
    const appearance = Object.entries(closet)
      .map(([k, items], i) =>
        chips(
          { hat: t("帽子", "Headwear"), neck: t("围巾", "Neckwear"), eyes: t("眼镜", "Eyewear") }[k],
          items
            .map(([v, zh, en, id]) => {
              const locked = id != null && !achieved().includes(id);
              return option(k + ":" + v, t(zh, en) + (locked ? " · " + titles()[id] : ""), g[k] === v, locked);
            })
            .join(""),
        ),
      )
      .join("");
    const controls =
      chips(
        t("外观", "Finish"),
        tierNames()
          .map((name, i) =>
            option(
              "finish:" + i,
              name + (i === 5 ? " · " + titles()[2] : ""),
              g.finish === i,
              i === 5 ? !achieved().includes(2) : i > tier.tier,
            ),
          )
          .join(""),
      ) +
      chips(
        t("配色", "Color"),
        dyeBox
          .map((v, i) =>
            option("tone:" + i, `<span class="tone" style="background:${v[0]}"></span>${i + 1}`, i === g.tone),
          )
          .join(""),
      );
    return `${companionHeader()}
  <div class="wardrobe">
   <div><div class="try"><canvas id="actor" aria-label="${esc(label(b))}"></canvas>
    <h2>${esc(label(b))} · ${esc(b.legend)}</h2><p>${esc(t(...b.hello))}</p>
    <p>${manualOnly.has(g.id) ? t("该键仅可手动选择", "Manual selection only") : tierNames()[tier.tier] + " · " + num(tier.n) + (next ? " / " + num(next) : "")}</p>
    <div class="actions">${option("signature", t("试穿招牌搭配", "Try signature"), false)}${option("reset", t("还原", "Undo"), false)}</div>
    <div class="actions">${btn("look:save", t("保存并使用", "Save look"), "btn-main", disabled(!src.reliable))}</div>
    <small>${t("保存后可在悬浮窗中显示。试穿不改变分享名片。", "Save to use in the floating panel. Trials stay private.")}</small>
   </div></div>
   <div class="outfits">
   ${
     s.dress
       ? appearance + controls + option("remove", t("全部卸下", "Remove all accessories"), false)
       : `${recommendation.length ? chips(t("过去七天 · 仅本机推荐", "Last 7 days · Local suggestions"), recommendation.map((x) => option("recommend:" + x.id, esc(label(x)) + " · " + esc(x.legend) + " · " + x.used + t(" 天 ", " d ") + count(x.n), g.id === x.id)).join("")) : ""}
    ${castGallery()}`
   }
   </div></div>`;
  }
  const galleryOptions = () => [
    ["plain", t("原貌", "Original")],
    ["styled", t("招牌装扮", "Outfits")],
    ["outline", t("剪影", "Silhouettes")],
  ];
  const palGroups = () => [
    ["all", t("全部", "All")],
    ["letters", t("字母", "Letters")],
    ["digits", t("数字", "Digits")],
    ["marks", t("符号", "Symbols")],
    ["system", t("系统", "System")],
    ["function", t("功能", "Function")],
    ["nav", t("导航", "Navigation")],
    ["pad", t("小键盘", "Numpad")],
  ];
  const palAliases = {
    Grave: ["波浪号"],
    Comma: ["逗号", "，"],
    Period: ["句号", "。"],
    Slash: ["斜杠", "问号"],
    Quote: ["引号"],
    Semi: ["分号", "冒号"],
    BracketL: ["左括号"],
    BracketR: ["右括号"],
    Minus: ["减号"],
    Equal: ["等号"],
    Backslash: ["竖线", "、"],
    Esc: ["退出", "Escape"],
    Tab: ["制表", "⇥"],
    Backspace: ["Back Space", "删除"],
    Enter: ["Return", "⏎"],
    Space: ["空格键", "␣"],
    Shift: ["换挡"],
    CapsLock: ["大写", "⇪"],
    Command: ["Cmd", "命令"],
    Option: ["选项"],
    Control: ["控制"],
    Delete: ["删除", "⌦"],
    Clear: ["Ins", "Insert", "清除"],
    Win: ["Windows"],
    NumEnter: ["Num Return", "Num Enter", "小键盘 Enter"],
    PageUp: ["上翻页"],
    PageDown: ["下翻页"],
    Home: ["行首"],
    End: ["行尾"],
    Fn: ["地球", "🌐"],
    F13: ["Prt", "Print Screen", "PrtSc"],
    F14: ["Scr", "Scroll Lock"],
    F15: ["Pau", "Pause"],
  };
  const featured = ["A", "G", "Digit2", "F1", "Comma", "Shift", "Up", "Num0"];
  const pageSize = 8;
  const palFold = (v) => v.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  function visibleBuddies() {
    const q = palFold(s.palQuery);
    const list = companions.filter((b) => s.palGroup === "all" || b.group === s.palGroup);
    if (!q)
      return s.palGroup === "all"
        ? [...featured.map(buddy).filter(Boolean), ...list.filter((b) => !featured.includes(b.id))]
        : list;
    const terms = (b) => {
      const tags = [b.id, b.zh, b.en, b.key, b.legend, ...b.legend.split(" "), ...(palAliases[b.id] || [])];
      if (b.group === "pad") tags.push("numpad" + b.legend.slice(4));
      if (b.group === "digits") tags.push(b.key + b.legend[0]);
      return tags.map(palFold);
    };
    const exact = list.filter((b) => terms(b).includes(q));
    return exact.length ? exact : list.filter((b) => terms(b).some((v) => v.includes(q)));
  }
  function locateBuddy(id) {
    s.palGroup = "all";
    s.palQuery = "";
    s.palPage = Math.floor(visibleBuddies().findIndex((b) => b.id === id) / pageSize);
  }
  function castGallery() {
    const view = s.galleryView;
    const options = galleryOptions();
    const groups = palGroups().map(([v, label]) => [
      v,
      label + " · " + companions.filter((b) => v === "all" || v === b.group).length,
    ]);
    const search = t("搜键名、符号或伙伴", "Search key or buddy");
    return `<div class="spread petIntro galleryIntro"><h2>${t(companions.length + " 位伙伴", companions.length + " buddies")}</h2>${seg("galleryView", options, t("图鉴展示", "Gallery view"))}</div>
 <div class="palTools">${select("palGroup", groups, t("键帽分类", "Key group"))}<input type="search" id="palQuery" value="${esc(s.palQuery)}" maxlength="36" placeholder="${search}" aria-label="${search}" autocomplete="off" spellcheck="false">
 ${btn("keyPicker", t("键盘选角", "Keyboard"), "openKeys")}</div>
 <div id="lookContent">${galleryItems()}</div>`;
  }
  function capTile(b, view, action) {
    const selected = b.id === s.look.id,
      styled = view === "styled";
    const face = avatar(b.id, styled ? 'data-look="styled"' : "");
    const label = capDescription(b);
    const press = action || (styled ? "tryLook:" : "tryCap:");
    return btn(
      press + b.id,
      `<kbd>${legend(b.id)}</kbd>${face}<b>${buddyName(b.id)}</b>` +
        (selected ? '<i class="picked">' + "✓" + "</i>" : ""),
      "castItem",
      `style="--sw:${b.colors[1]}" aria-pressed="${selected}" ${hint((styled ? t("试穿 · ", "Try · ") : "") + label)}`,
    );
  }
  function galleryItems() {
    const view = s.galleryView,
      results = visibleBuddies(),
      pages = Math.ceil(results.length / pageSize);
    if (!pages)
      return empty(
        t("没找到这颗键帽，试试其他键名或符号。", "No matches. Try another key or symbol."),
        btn("palReset", t("查看全部", "Show all")),
      );
    const page = (s.palPage = cap(+s.palPage, 0, pages - 1));
    const opts = Array.from({ length: pages }, (_, i) => [i, i + 1 + " / " + pages]);
    const tip =
      view === "styled"
        ? t("点选即试穿招牌搭配，可在「装扮」中调整。", "Pick a signature look and customize it in Dress up.")
        : view === "outline"
          ? t("猜猜它是哪颗键？点选剪影，预览原角色。", "Guess the key. Pick a silhouette to reveal the buddy.")
          : t(
              "切换伙伴保留配饰。选「招牌装扮」看各自的穿搭。",
              "Keep accessories when switching buddies. Try Outfits for signature looks.",
            );
    return `<div class="cast lookbook ${view === "outline" ? "outlines" : ""}">${results
      .slice(page * pageSize, page * pageSize + pageSize)
      .map((b) => capTile(b, view))
      .join("")}</div>
 <div class="spread palPager"><div class="row"><small aria-live="polite">${t("共 " + results.length + " 位", results.length + " found")}</small>${btn("showAlbum", t("图鉴总览", "View all"), "link sm")}${btn("locateBuddy", t("定位当前", "Find current"), "link sm")}</div>
 <div class="row">${btn("palMove:-1", ic("right"), "sm prevPal", hint(t("上一页", "Previous page")) + " " + disabled(page === 0))}${select("palPage", opts, t("图鉴页码", "Gallery page"))}${btn("palMove:1", ic("right"), "sm", hint(t("下一页", "Next page")) + " " + disabled(page === pages - 1))}</div></div>
 <small class="galleryTip">${tip}</small>`;
  }
  function keyPicker() {
    const chosen = s.look.id;
    const drawKey = (id, w = 1) => {
      if (!buddy(id)) return "";
      const b = buddy(id),
        label = b.group === "pad" ? b.legend.slice(4) : b.legend;
      return choice(
        "keyPick:" + id,
        esc(label),
        id === chosen,
        "mapKey",
        `data-cap="${id}" style="--units:${w}" ${hint(capDescription(b))}`,
      );
    };
    const keyRow = (ids) =>
      '<div class="keyRow">' +
      ids.map((k) => (Array.isArray(k) ? drawKey(...k) : drawKey(k))).join("") +
      "</div>";
    const alpha = [
      ["Esc", ...Array.from({ length: 15 }, (_, i) => "F" + (i + 1))],
      ["Grave", ..."1234567890".split("").map((k) => "Digit" + k), "Minus", "Equal", ["Backspace", 2]],
      [["Tab", 1.5], ..."QWERTYUIOP", "BracketL", "BracketR", ["Backslash", 1.5]],
      [["CapsLock", 1.7], ..."ASDFGHJKL", "Semi", "Quote", ["Enter", 2.3]],
      [["Shift", 2.4], ..."ZXCVBNM", "Comma", "Period", "Slash"],
      ["Fn", ["Control", 1.4], ["Option", 1.4], ["Command", 1.4], ["Space", 5], ["Alt", 1.4], ["Win", 1.4]],
    ];
    const nav = [
      ["Home", "End"],
      ["PageUp", "PageDown"],
      ["Delete", "Clear"],
    ];
    const pad = [
      "NumEq",
      "NumDiv",
      "NumMul",
      "NumSub",
      "Num7",
      "Num8",
      "Num9",
      "NumAdd",
      "Num4",
      "Num5",
      "Num6",
      "Num1",
      "Num2",
      "Num3",
      "NumEnter",
      "Num0",
      "NumDot",
    ];
    const keys = `<div class="keyPicker"><div id="capHover"></div>
 <div class="boardWrap"><div class="boardMap">
 <div class="alphaPlate">${alpha.map(keyRow).join("")}</div>
 <div class="navPlate">${nav.map(keyRow).join("")}<div class="arrows">${keyRow(["Up"])}${keyRow(["Left", "Down", "Right"])}</div></div>
 <div class="numPlate"><small>${t("小键盘", "Numpad")}</small><div class="numpadGrid">${pad.map((id) => drawKey(id)).join("")}</div></div>
 </div></div><small>${t("按键位选一位伙伴试穿。Mac 与 Windows 合并展示，同名左右键共用角色。", "Pick a key to try a buddy. Mac and Windows layouts are combined. Left and right modifiers share a buddy.")}</small></div>`;
    showDetail(t("键盘选角", "Choose by key"), keys);
    const box = $("detail").querySelector(".keyPicker");
    const focus = (e) => {
      const button = e.target.closest("[data-cap]");
      if (button) previewKey(button.dataset.cap);
    };
    box.addEventListener("pointerover", focus);
    box.addEventListener("focusin", focus);
    previewKey(chosen);
  }
  function previewKey(id) {
    const box = $("capHover"),
      b = buddy(id);
    if (!box || box.dataset.preview === id) return;
    box.dataset.preview = id;
    const alt = { F13: "Prt", F14: "Scr", F15: "Pau", Clear: "Ins" }[id];
    const name = legend(id) + (alt ? " / " + alt : "");
    box.innerHTML = `<div>${avatar(id)}<small>${t("原貌", "Original")}</small></div><div>${avatar(id, 'data-look="styled"')}<small>${t("招牌装扮", "Outfit")}</small></div>
 <div><h2>${name} · ${buddyName(id)}</h2><p>${esc(t(...b.line))}</p></div>`;
    paintStudio(box);
  }
  function showAlbum() {
    const header = `<div class="albumTitle"><h2 id="studioTitle">${t("伙伴总览", "All buddies")} · ${companions.length}</h2>
 <div class="segment" role="group" aria-label="${t("总览样式", "Album view")}">${galleryOptions()
   .map(([mode, label]) => choice("albumView:" + mode, label, mode === s.galleryView))
   .join("")}</div></div>`;
    showDetail(t("伙伴总览", "All buddies"), '<div class="album"></div>');
    $("studioTitle").outerHTML = header;
    paintAlbum(s.galleryView);
    $("detail").scrollTop = 0;
  }
  function paintAlbum(view) {
    const box = $("detail").querySelector(".album");
    $("detail")
      .querySelectorAll('[data-act^="albumView:"]')
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.act === "albumView:" + view));
    box.innerHTML = palGroups()
      .slice(1)
      .map(([group, label]) => {
        const groupRows = companions.filter((b) => b.group === group);
        return `<section><div class="albumSection"><h3>${label}</h3><small>${groupRows.length}</small></div><div class="cast lookbook ${view === "outline" ? "outlines" : ""}">${groupRows.map((b) => capTile(b, view, "albumPick:" + view + ":")).join("")}</div></section>`;
      })
      .join("");
    paintStudio(box);
  }
  const choice = (act, label, on, classes = "", attr = "") =>
    btn(act, label, classes, 'aria-pressed="' + on + '" ' + attr);

  const buddyName = (id) => esc(t(buddy(id).zh, buddy(id).en));
  const legend = (id) => esc(buddy(id).legend);
  const capDescription = (b) => b.legend + " · " + t(b.zh, b.en);
  const hint = (label) => 'aria-label="' + esc(label) + '"';
  const avatar = (id, attr = "") =>
    '<canvas class="buddyArt" data-keycap="' + id + '" ' + attr + ' aria-hidden="true"></canvas>';
  const seg = (key, items, label) =>
    '<div class="segment" role="group" ' +
    hint(label) +
    ">" +
    items.map(([v, name]) => choice(key + ":" + v, name, s[key] === v)).join("") +
    "</div>";
  const select = (key, items, label) =>
    '<select id="' +
    key +
    '" ' +
    hint(label) +
    ">" +
    items.map(([v, name]) => scOption(v, name, s[key] === v)).join("") +
    "</select>";
  function paintStudio(box) {
    for (const c of box.querySelectorAll("canvas[data-keycap]")) {
      const outfit =
        c.dataset.look === "styled" ? signature(c.dataset.keycap) : { ...baseOutfit(), id: c.dataset.keycap };
      paintBuddy(c, outfit, "calm", "", 1, box.id === "capHover" ? 270 : 200);
    }
  }
  function refreshCaps() {
    $("lookContent").innerHTML = galleryItems();
    paintStudio($("lookContent"));
  }
  function galleryAction(action, key, value) {
    switch (action) {
      case "showAlbum":
        return showAlbum();
      case "keyPicker":
        return keyPicker();
      case "albumView":
        s.galleryView = key;
        paintAlbum(key);
        for (const button of view.querySelectorAll('[data-act^="galleryView:"]'))
          button.setAttribute("aria-pressed", button.dataset.act === "galleryView:" + key);
        return refreshCaps();
      case "galleryView":
        s.galleryView = key;
        return render();
      case "locateBuddy":
      case "palReset":
        locateBuddy(s.look.id);
        return render();
      case "palMove":
        s.palPage += +key;
        refreshCaps();
        ($("lookContent").querySelector('[data-act="palMove:' + key + '"]:enabled') || $("palPage")).focus({
          preventScroll: true,
        });
        return;
      case "keyPick":
      case "albumPick": {
        const id = action === "keyPick" ? key : value;
        back();
        locateBuddy(id);
        return fit(s.galleryView === "styled" ? "signature" : "choose", id);
      }
      case "tryLook":
        return fit("signature", key);
      case "tryCap":
        return fit("choose", key);
    }
  }
  function fit(k, v) {
    if (k === "save") {
      const image = document.createElement("canvas"),
        { hello, legend } = buddy(s.look.id);
      paintBuddy(image, s.look, "joy", "", 1, 192);
      const joy = image.toDataURL("image/png");
      paintBuddy(image, s.look, "calm", "", 1, 192);
      send("outfit", image.toDataURL("image/png"), JSON.stringify({ gear: s.look, hello, joy, legend }));
      return;
    }
    if (k === "tab") {
      s.play = v === "play";
      s.dress = v === "outfit";
      view.scrollTop = 0;
    }
    else if (k === "reset") {
      s.look = { ...s.equipped };
      locateBuddy(s.look.id);
    } else {
      let attempted;
      if (k === "choose" || k === "recommend") {
        if (k === "recommend") locateBuddy(v);
        attempted = { ...s.look, id: v };
      } else if (k === "signature") attempted = signature(v || s.look.id);
      else if (k === "remove") attempted = { ...s.look, hat: "none", eyes: "none", neck: "none" };
      else attempted = { ...s.look, [k]: ["finish", "tone"].includes(k) ? +v : s.look[k] === v ? "none" : v };
      s.look = sanitize(attempted);
      if (attempted.finish !== s.look.finish)
        notify(
          t("此键帽尚未解锁该材质，已恢复原色。", "This finish is locked for this key. Using original colors."),
        );
      else if (Object.keys(closet).some((k) => attempted[k] !== s.look[k]))
        notify(t("未解锁的单品暂不试穿。", "Locked accessories were skipped."));
    }
    render();
  }

  const host = root.host || document.body;
  root.innerHTML =
    '<main id="view"></main><section id="detail" aria-labelledby="studioTitle" hidden></section><div id="notice" role="status"></div>';
  const view = $("view");
  // A change to the app's appearance must not reset the draft or recolor its PNG.
  let shellTheme = src.theme, shellDark = src.dark;
  function appearance(value) {
    if (value) {
      const [theme, mode] = value.split("/");
      if (Object.hasOwn(themes, theme)) shellTheme = theme;
      shellDark = mode === "dark";
    }
    host.setAttribute("data-appearance", shellDark ? "dark" : "light");
    themes[shellTheme]
      .slice(0, 3)
      .forEach((c, i) => host.style.setProperty("--" + ["primary", "secondary", "highlight"][i], c));
  }
  function render() {
    const y = view.scrollTop;
    host.setAttribute("lang", t("zh-CN", "en"));
    host.setAttribute("data-platform", src.platform || "win");
    host.toggleAttribute("data-native-controls", !!src.nativeControls);
    appearance();
    disposeCover?.();
    disposeCover = undefined;
    if (s.share11.id === "closet" && s.play) {
      view.innerHTML = breakRoom();
      disposeCover = globalThis.paintCrusherCover?.($("crusherArt"), src.en);
    } else if (s.share11.id === "closet") {
      view.innerHTML = wardrobe();
      paintBuddy($("actor"), s.look, "calm", "", 1, 560);
      paintStudio(view);
      view.scrollTop = y;
    } else {
      view.innerHTML = shareCenter();
      scRefresh(true);
      if (src.outfit && s.share11.id === "buddy" && $("scCard")) send("viewBuddy");
    }
  }
  const events = new AbortController(),
    opts = { signal: events.signal };
  root.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest("button[data-act]");
      if (!b || b.disabled) return;
      const [a, k, v] = b.dataset.act.split(":");
      if (a === "crusher") send("playCrusher");
      else if (a === "gameInvite") {
        gameInvite = !gameInvite;
        b.setAttribute("aria-checked", String(gameInvite));
        send(a, gameInvite ? "on" : "off");
      }
      else if (a === "gameLink") {
        gameLink = !gameLink;
        b.setAttribute("aria-checked", String(gameLink));
        send("gameLink", gameLink ? "on" : "off");
      }
      else if (a === "back") back();
      else if (a === "sc") scAction(k, v);
      else if (a === "look") fit(k, v);
      else galleryAction(a, k, v);
    },
    opts,
  );
  root.addEventListener(
    "input",
    (e) => {
      if (e.target.id === "palQuery") {
        s.palQuery = e.target.value;
        s.palPage = 0;
        refreshCaps();
      }
    },
    opts,
  );
  root.addEventListener(
    "change",
    (e) => {
      if (e.target.id === "palGroup") {
        s.palGroup = e.target.value;
        s.palPage = 0;
        refreshCaps();
      } else if (e.target.id === "palPage") {
        s.palPage = +e.target.value;
        refreshCaps();
      } else if (e.target.dataset.sc) scInput(e.target);
    },
    opts,
  );
  root.addEventListener(
    "scroll",
    (e) => {
      if (e.target.id === "scDesk") scJumpState();
      if (e.target.id === "scLists") scJumpState(true);
    },
    { ...opts, capture: true },
  );
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && view.hidden) {
      event.preventDefault();
      event.stopPropagation();
      back();
    }
  }, opts);
  window.addEventListener("resize", scResize, opts);
  s.look = { ...s.equipped };
  s.dress = false;
  s.galleryView = "plain";
  locateBuddy(s.look.id);
  s.share11 = scFresh(
    src.template === "closet" || Object.hasOwn(scTemplates, src.template) ? src.template : "classic",
  );
  if (s.share11.id === "collection" && src.selected?.length)
    s.share11.marks = src.selected.map((x) => ids.indexOf(x));
  render();
  return {
    command(name, value) {
      if (name === "appearance") return appearance(value);
      if (name === "back") return back();
      if (name === "palette" && Object.hasOwn(themes, value)) {
        s.theme = value;
        return scRefresh();
      }
      if (["default","save","copy","browse"].includes(name)) return scAction(name);
    },
    dispose() {
      disposeCover?.();
      events.abort();
      clearTimeout(toastTimer);
      root.replaceChildren();
    },
    feedback(message) {
      notify(message);
    },
  };
};

// A narrow editor with no access to the regular template collection or any
// application, individual key, personal profile, task or group projection.
function mountLocalWeek(root,src,send,themes) {
  const t=(zh,en)=>src.en?en:zh;
  const host=root.host||document.body;
  host.dataset.platform=src.platform;
  const native=src.platform==="mac";
  const fields=[
    ["keys",t("按键次数","Keystrokes"),""],["clicks",t("鼠标点击","Clicks"),""],
    ["meters",t("光标移动","Cursor distance")," m"],["notches",t("滚轮格数","Wheel steps"),""]
  ];
  const section=document.createElement("main");
  section.className="weekShare";
  section.innerHTML=`<div class="actions"><h2>${t("选择周报内容","Choose weekly totals")}</h2>
    ${native?"":`<button data-cmd="hide">${t("紧急隐藏","Hide now")}</button>`}</div>
    <div class="actions">${fields.map(([k,title])=>`<label><input type="checkbox" value="${k}" ${k==="keys"?"checked":""} ${src.totals[k]?"":"disabled"}> ${title}</label>`).join("")}</div>
    <p>${t("以打开时的全局合计生成，不含应用、任务或具体按键。","Totals at opening. No apps, tasks or individual keys.")}</p>
    <canvas width="1200" height="780" role="img"></canvas>
    <div class="actions" ${native?"hidden":""}><button data-cmd="copy" class="primary">${t("复制图片","Copy image")}</button>
    <button data-cmd="save">${t("保存 PNG","Save PNG")}</button><button data-cmd="default">${t("恢复默认","Reset")}</button>
    <button data-cmd="close">${t("关闭","Close")}</button></div>
    <p role="status"></p>`;
  root.replaceChildren(section);
  const canvas=section.querySelector("canvas"),ctx=canvas.getContext("2d");
  const boxes=[...section.querySelectorAll("input")];
  const choices=()=>fields.filter((item,i)=>boxes[i].checked && !boxes[i].disabled);
  const feedback=msg=>{section.querySelector('[role="status"]').textContent=msg;};
  let disposed=false;
  function paint() {
    const selected=choices(),ready=selected.length>0 && src.days>0;
    const labels=[];
    const draw=(msg,x,y,size,color,bold=false)=>{
      ctx.fillStyle=color;
      ctx.font=`${bold?700:500} ${size}px -apple-system,"Segoe UI",sans-serif`;
      ctx.fillText(msg,x,y,500);labels.push(msg);
    };
    ctx.fillStyle="#f3f6fc";ctx.fillRect(0,0,1200,780);
    ctx.fillStyle="#2965d7";ctx.fillRect(0,0,1200,14);
    draw(t("个人周报","Weekly report"),64,112,58,"#182c51",true);
    draw(src.from+" – "+src.to,64,177,32,"#455b83");
    draw(src.days+t(" 天有记录"," recorded days")+(src.partial?t(" · 非整周"," · Partial week"):""),705,177,29,"#455b83");
    selected.forEach(([key,label,suffix],i)=>{
      const row=src.totals[key],x=64+i%2*550,y=230+Math.floor(i/2)*220;
      ctx.fillStyle="#fff";ctx.fillRect(x,y,522,196);
      draw(label+"  ·  "+row.days+t(" 天"," days"),x+25,y+58,30,"#496084");
      draw(row.value.toLocaleString("en-US",{maximumFractionDigits:2})+suffix,x+25,y+145,56,"#224fa6",true);
    });
    draw("KeyMouseRank",64,731,28,"#455b83",true);
    canvas.setAttribute("aria-label",labels.join(" · "));
    canvas.hidden=!ready;
    section.querySelectorAll('[data-cmd="save"],[data-cmd="copy"]').forEach(b=>b.disabled=!ready);
    feedback(ready?"":t("请至少选择一项已记录的指标。","Select a recorded metric."));
    if (native) send("controls",ready?"ready":"","editor");
    return ready;
  }
  function command(action,value="") {
    if (disposed) return;
    if (action==="appearance") {
      const [theme,mode]=value.split("/");
      host.dataset.appearance=mode;
      host.style.setProperty("--primary",themes[theme]?.[0]||themes.ocean[0]);
    }
    if (action==="default") {boxes.forEach((b,i)=>b.checked=i===0);paint();}
    if (action==="hide") {
      canvas.width=0;
      section.replaceChildren();
      send("hide");
      return;
    }
    if (action==="close") send("close");
    if (["save","copy"].includes(action) && paint()) {
      try { send(action,canvas.toDataURL("image/png")); }
      catch { feedback(t("生成失败，请重试。","Image failed. Please retry.")); }
    }
  }
  section.onchange=paint;
  section.onclick=e=>command(e.target.dataset.cmd);
  const escape=e=>{
    if(e.key==="Escape" || (!native && e.ctrlKey && e.code==="KeyW")) {e.preventDefault();command("close");}
    if(!native && e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code==="KeyH") send("hideShortcut");
  };
  window.addEventListener("keydown",escape);
  paint();
  return {command,feedback,dispose(){
    disposed=true;window.removeEventListener("keydown",escape);
    canvas.width=0;section.replaceChildren();
  }};
}
