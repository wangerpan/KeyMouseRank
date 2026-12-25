(() => {
  "use strict";
  const { companions, buddy, baseOutfit, signature, paintBuddy, closet, dyeBox } = KMRArt;
  const groups = { all: "全部", letters: "字母", digits: "数字行", marks: "符号", system: "系统",
    function: "功能", nav: "导航", pad: "小键盘" };
  const scenes = { near: "靠近", hover: "悬停", pat: "摸头", trick: "点身体", combo: "三连击",
    jump: "蓄力弹射", drag: "拖动", land: "落地", hide: "躲藏", peek: "探头", reunion: "重逢", wear: "换装" };
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const active = (selector, value) => document.querySelectorAll(selector).forEach(button =>
    button.setAttribute("aria-pressed", String(button.value === value)));
  const number = id => String(companions.indexOf(buddy(id)) + 1).padStart(3, "0");

  function catalog() {
    const aliases = { Comma: "逗号 ，", Period: "句号 。", Slash: "问号 斜杠", Grave: "波浪号",
      Minus: "减号 下划线", Equal: "等号 加号", Quote: "引号", Backslash: "竖线 、", Semi: "分号 冒号",
      BracketL: "左括号", BracketR: "右括号", Enter: "Return ⏎", Command: "命令 cmd", Control: "控制",
      Esc: "退出 escape", Tab: "制表 ⇥", Space: "空格键 ␣", Shift: "换挡", Option: "选项", CapsLock: "大写 ⇪",
      Backspace: "删除", Delete: "删除 ⌦", Win: "Windows", Clear: "Ins Insert 清除", Fn: "地球 🌐",
      PageUp: "上翻页", PageDown: "下翻页", F13: "PrtSc Prt PrintScreen", F14: "Scr ScrollLock", F15: "Pause Pau",
      NumEnter: "NumReturn NumEnter 小键盘Enter" };
    const fold = s => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
    const params = new URLSearchParams(location.search);
    const input = $("input");
    input.value = params.get("q") || "";
    let group = Object.hasOwn(groups, params.get("group")) ? params.get("group") : "all";
    let look = params.get("look") === "plain" ? "plain" : "styled";
    $("nav").innerHTML = Object.entries(groups).map(([id, name]) =>
      `<button value="${id}">${name} <small>${companions.filter(b => id === "all" || b.group === id).length}</small></button>`
    ).join("");

    const rows = companions.map(b => {
      const terms = [b.id, b.key, b.legend, b.zh, b.en, ...(aliases[b.id] || "").split(" ")];
      if (b.group === "pad") terms.push("numpad" + b.legend.slice(4));
      else terms.push(...b.legend.split(" "), ...b.key.split(" "));
      const card = document.createElement("a");
      card.className = "card";
      card.innerHTML = `<kbd>${esc(b.legend)}</kbd><canvas aria-hidden="true"></canvas>
        <strong>${esc(b.zh)}</strong><span lang="en">${esc(b.en)}</span>`;
      $("#roster").append(card);
      return { b, card, terms: terms.map(fold) };
    });

    function show() {
      active("nav button", group);
      active(".switch button", look);
      const q = fold(input.value);
      const inGroup = rows.filter(row => group === "all" || row.b.group === group);
      const exact = q ? inGroup.filter(row => row.terms.includes(q)) : [];
      const matches = new Set(exact.length ? exact : inGroup.filter(row => row.terms.some(t => t.includes(q))));
      const query = new URLSearchParams();
      if (group !== "all") query.set("group", group);
      if (input.value) query.set("q", input.value);
      if (look !== "styled") query.set("look", look);
      const suffix = query.toString() ? "?" + query : "";
      // Keep the filter on the return link even for local files without History API access.
      try { history.replaceState(null, "", "index.html" + suffix); } catch {}
      for (const row of rows) {
        const { b, card } = row;
        card.hidden = !matches.has(row);
        if (card.hidden) continue;
        card.href = "roles/" + b.id + "/preview.html" + suffix;
        if (card.dataset.look === look) continue;
        const gear = look === "plain" ? { ...baseOutfit(), id: b.id } : signature(b.id);
        paintBuddy(card.querySelector("canvas"), gear, "calm", "", 1, 300);
        card.dataset.look = look;
      }
      $(".result").textContent = q ? `找到 ${matches.size} 位伙伴` : "";
      $("#empty").hidden = matches.size !== 0;
    }
    input.oninput = show;
    $("nav").onclick = e => {
      const button = e.target.closest("button");
      if (button) { group = button.value; show(); }
    };
    $(".switch").onclick = e => {
      if (e.target.matches("button")) { look = e.target.value; show(); }
    };
    $("#empty button").onclick = () => { group = "all"; input.value = ""; show(); input.focus(); };
    show();
  }


  function detail(id) {
    const b = buddy(id), index = companions.indexOf(b);
    const { version, persona, actions, dialogue, motion, look, hasReaction } = KMRMotion.profile(id);
    const link = d => "../" + companions[(index+d+companions.length)%companions.length].id + "/preview.html" + esc(location.search);
    const worn = ["hat","eyes","neck"].filter(k => look[k] !== "none")
      .map(k => closet[k].find(item => item[0] === look[k])[1]);
    const dye = dyeBox[look.tone];
    const swatch = (color,label) => `<span><i style="background:${esc(color)}"></i>${esc(label)}</span>`;
    document.title = b.zh + " · " + id + " · 键帽伙伴档案";
    document.documentElement.style.setProperty("--accent", persona.accent);
    document.documentElement.style.setProperty("--tint", b.colors[0]);
    $("main").innerHTML = `
      <header>
        <a href="../../index.html${esc(location.search)}">← 伙伴图鉴</a>
        <div class="pager"><a href="${link(-1)}">上一位</a><span>${number(id)} / ${companions.length}</span>
          <a href="${link(1)}">下一位</a></div>
      </header>
      <article>
        <div class="stage">
          <div id="actor" aria-label="动态预览"></div>
          <div class="stage-controls">
            <div class="switch" role="group" aria-label="预览穿搭">
              <button value="plain">原貌</button><button value="styled">招牌装扮</button>
            </div>
            <button class="greet">打招呼</button>
          </div>
        </div>
        <div class="identity">
          <div class="meta"><kbd>${esc(b.legend)}</kbd> ${groups[b.group]}${id===b.legend ? "" : "　/　"+esc(id)}　·　v${esc(version)}</div>
          <h1>${esc(b.zh)} <span lang="en">${esc(b.en)}</span></h1>
          <p><b>${esc(persona.title)}</b>　${esc(persona.quote)}</p>
          <p>${esc(b.line[0])}<span class="translation" lang="en">${esc(b.line[1])}</span></p>
          <dl>
            <dt>问候</dt><dd>${esc(b.hello[0])} <span lang="en">${esc(b.hello[1])}</span></dd>
            <dt>穿搭</dt><dd>${swatch(dye[0],dye[3])} · ${esc(worn.join("、"))}</dd>
            <dt>色板</dt><dd class="colors">${b.colors.map(c => swatch(c,c)).join("")}</dd>
          </dl>
        </div>
      </article>
      <section class="interactions">
        <div class="headline">
          <h2>动作与对白 <small>${Object.values(actions).flat().length} 个动作 · ${Object.values(dialogue).flat().length} 句对白</small></h2>
          <label class="hold" hidden>蓄力 <input type="range" min="450" max="1600" step="50" value="1100"><output>1.10 秒</output></label>
        </div>
        <div class="scenes" role="group" aria-label="互动场景">${Object.entries(scenes).map(([k,label]) =>
          `<button value="${k}">${label}</button>`).join("")}</div>
        <div class="lines" aria-live="polite"></div>
      </section>
      <details>
        <summary>角色文件与动画参数</summary>
        <p class="sources"><a href="PROFILE.md">专属档案</a><a href="character.json">形象与配色</a>
          <a href="artwork.js">静态绘制</a><a href="animation.js">动态绘制</a>
          <a href="interaction.json">交互设定</a>${hasReaction ? '<a href="interaction.js">动作脚本</a>' : ""}
          <a href="dialogue.json">对白</a><a href="CHANGELOG.md">更新记录</a>
          <a href="../../README.md">调整指南 ↗</a></p>
        <pre>${esc(JSON.stringify(motion,null,2))}</pre>
      </details>`;
    const host = $("#actor"), player = KMRMotion.mount(host);
    const hold = $(".hold input");
    hold.oninput = () => $("output").textContent = (Number(hold.value)/1000).toFixed(2) + " 秒";
    let kind = "trick", edge = false;
    let outfit = new URLSearchParams(location.search).get("look") === "plain" ? "plain" : "styled";
    function place() {
      const { w,h } = player.measure();
      player.place({ x:edge ? 0 : (host.clientWidth-w)/2, left:edge,
        y:kind === "jump" ? host.clientHeight-h-10 : (host.clientHeight-h)/2+18 });
    }
    function dress(value) {
      outfit = value;
      const gear = value === "plain" ? {...baseOutfit(),id} : signature(id);
      active(".switch button", value);
      player.update({gear,mode:"buddy",scale:kind === "jump" ? .85 : Math.min(1.42,host.clientHeight/215),active:true,talk:"all",hidden:false});
      place();
    }
    function play(variant, line) {
      edge = ["hide","peek","reunion"].includes(kind);
      place();
      player.preview(kind,variant,line,Number(hold.value));
      document.querySelectorAll(".take").forEach(el => el.classList.toggle("playing",Number(el.dataset.variant)===variant));
    }
    function showScene(value, playFirst=true) {
      kind = value;
      active(".scenes button", kind);
      $(".hold").hidden = kind !== "jump";
      const lines = dialogue[kind] || [];
      $(".lines").innerHTML = (actions[kind] || lines).map((action,i) => `
        <div class="take" data-variant="${i}">
          <button class="play"><small>0${i+1}</small>${esc(kind === "wear" ? "换装" : action)}<span>▶</span></button>
          ${[i,i+4].filter(n => lines[n]).map(n => `<button class="line" data-index="${n}">${esc(lines[n])}</button>`).join("")}
        </div>`).join("");
      dress(outfit);
      if (playFirst) play(0,0);
    }
    $(".switch").onclick = e => { if(e.target.matches("button")) dress(e.target.value); };
    $(".scenes").onclick = e => { if(e.target.matches("button")) showScene(e.target.value); };
    $(".lines").onclick = e => {
      const button = e.target.closest("button");
      if(!button)return;
      const v = Number(button.closest(".take").dataset.variant);
      play(v,Number(button.dataset.index ?? v));
    };
    $(".greet").onclick = () => {
      edge=false;
      place();
      player.signal("greet");
      $(".playing")?.classList.remove("playing");
    };
    function probe(event) {
      const rect = host.getBoundingClientRect();
      return player.probe(event.clientX-rect.left,event.clientY-rect.top);
    }
    host.onpointermove = e => { host.style.cursor = probe(e) ? "pointer" : ""; };
    host.onpointerleave = () => player.signal("leave");
    host.onclick = e => {
      const hit = probe(e);
      if(!hit)return;
      const next = player.tucked() ? "reunion" : hit;
      const last = next === kind ? Number($(".playing")?.dataset.variant ?? -1) : -1;
      showScene(next,false);
      play((last+1)%4);
    };
    showScene(kind,false);
    const observer = new ResizeObserver(place);
    observer.observe(host);
    window.addEventListener("pagehide", e => {
      if(!e.persisted){ observer.disconnect(); player.destroy(); }
    });
  }

  const id = $("main").dataset.id;
  if(id) detail(id);
  else catalog();
})();
