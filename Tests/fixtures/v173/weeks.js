// Shared, read-only weekly analysis. Dates here are Beijing day labels supplied by
// the host, never local browser dates. No raw input or persistent caches.
globalThis.KMRWeeks = (() => {
  "use strict";
  const at = (day,n) => new Date(Date.parse(day+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
  const monday = day => at(day,-((new Date(day+"T00:00:00Z").getUTCDay()+6)%7));
  const days = (start,n=7) => Array.from({length:n},(_,i)=>at(start,i));
  const sum = a => a.reduce((x,y)=>x+y,0);
  const cmp = (a,b) => a<b ? -1 : a>b ? 1 : 0;
  const globalMetrics=["keys","clicks","meters","notches"];
  const appMetrics=[...globalMetrics,"scroll","active","focus"];
  function period(today, pinned) {
    const current=monday(today);
    const start=pinned==="current"?current:pinned && pinned<=current?monday(pinned):at(current,-7);
    const all=days(start), live=start===current;
    const dates=all.filter(d=>d<=today), compared=dates.filter(d=>d<today);
    return {start,all,dates,end:dates.at(-1),live,compared,previous:compared.map(d=>at(d,-7))};
  }
  function value(row,m) {
    const v=m==="clicks" && row && row.left!=null ? row.left+row.middle+row.right : row?.[m];
    return Number.isFinite(v) && v>=0?v:null;
  }
  function summary(source,dates,m) {
    const vals=dates.map(d=>value(source[d],m)).filter(Number.isFinite);
    return {total:vals.length?sum(vals):null, recorded:vals.length,
      full:!!vals.length && vals.length===dates.length && !dates.some(d=>source[d]?.partial)};
  }
  // Older or incomplete rows may have a global total without a matching histogram.
  // They can contribute to a report, but cannot prove a key was absent.
  const keyDay=row=>!!row?.counts && !row.partial && sum(Object.values(row.counts))===row.keys;
  function ranked(source,dates) {
    const counts=new Map();
    for (const d of dates) for (const [key,v] of Object.entries(source[d]?.counts||{})) {
      if (key && key!=="其他键" && Number.isSafeInteger(v) && v>0) counts.set(key,(counts.get(key)||0)+v);
    }
    const rows=Array.from(counts,([key,total])=>({key,total})).sort((a,b)=>b.total-a.total||cmp(a.key,b.key));
    rows.forEach((r,i)=>{r.rank=rows[i-1]?.total===r.total?rows[i-1].rank:i+1;});
    return new Map(rows.map(r=>[r.key,r]));
  }
  function board(source,p,history=false) {
    const valid=ds=>ds.length===7 && ds.every(d=>keyDay(source[d]));
    const full=!p.live && valid(p.dates), prior=days(at(p.start,-7)), comparable=full && valid(prior);
    const rows=[...ranked(source,p.dates).values()], before=ranked(source,prior);
    for (const r of rows) {
      r.before=before.get(r.key);
      r.gain=comparable && r.before ? r.before.rank-r.rank : null;
      r.streak=full && r.rank<=3 ? 1 : 0;
    }
    let verified=comparable && history;
    if (history) {
      const earliest=Object.keys(source).sort()[0];
      const candidates=rows.filter(r=>r.rank<=10);
      for (let start=prior[0],i=1; earliest && at(start,6)>=earliest;start=at(start,-7),i++) {
        const ds=days(start);
        if (!valid(ds)) {verified=false; break;}
        const week=i===1?before:ranked(source,ds);
        for (const r of candidates) {
          const place=week.get(r.key)?.rank;
          if (place<=10) r.seen=true;
          if (place<=3 && r.streak===i) r.streak++;
        }
      }
    }
    const risers=rows.filter(r=>r.gain>0).sort((a,b)=>b.gain-a.gain||a.rank-b.rank);
    return {rows,full,verified,comparable,risers,tabs:[rows,risers,
      rows.filter(r=>verified && r.rank<=10 && !r.seen),
      rows.filter(r=>r.streak>=2).sort((a,b)=>b.streak-a.streak||a.rank-b.rank)]};
  }
  function keyFacts(source,p,key) {
    const dates=Object.keys(source).sort().filter(d=>d<=p.end);
    let best, peak;
    for (const date of dates) {
      const n=source[date].counts?.[key];
      if (n>0 && (!peak || n>peak.n)) peak={date,n};
      if (monday(date)!==date || at(date,6)>p.end || (p.live && date===p.start)) continue;
      const ds=days(date);
      if (ds.every(d=>keyDay(source[d]))) {
        const rank=ranked(source,ds).get(key)?.rank;
        if (rank && (!best || rank<best)) best=rank;
      }
    }
    return {peak,best};
  }
  function changes(apps,p,m) {
    const rows=apps.flatMap((app,idx)=>{
      if (app.mode<2) return [];
      if (!app.recordCount && !app.rows?.length) return [];
      const byDay=Object.fromEntries((app.rows||[]).map(r=>[r.date,r]));
      const a=summary(byDay,p.compared,m), b=summary(byDay,p.previous,m);
      const reason=app.conflict?"identity":!p.compared.length?"monday":
        !a.recorded && !b.recorded?"empty":!a.recorded || !b.recorded?"missing":
        !a.full || !b.full?"partial":!b.total?"baseline":!a.total?"zero":"";
      const diff=reason?null:a.total-b.total;
      return [{app,idx,byDay,a,b,reason,diff,rate:reason?null:100*diff/b.total,today:p.live?value(byDay[p.end],m):null}];
    });
    const present=rows.filter(r=>r.a.recorded || r.b.recorded);
    if (m==="keys" && present.every(r=>r.a.full && r.b.full && !r.app.conflict)) {
      const x=sum(present.map(r=>r.a.total)),y=sum(present.map(r=>r.b.total));
      if (x>0 && y>0) for (const r of present) if (!r.reason) {
        r.share=r.a.total/x*100; r.previousShare=r.b.total/y*100; r.points=r.share-r.previousShare;
      }
    }
    const order=(a,b)=>Number(a.diff==null)-Number(b.diff==null)||Math.abs(b.diff)-Math.abs(a.diff)||b.a.total-a.a.total||cmp(a.app.id,b.app.id);
    const movers=rows.filter(r=>r.diff).sort(order);
    return {rows,order,up:movers.find(r=>r.diff>0),down:movers.find(r=>r.diff<0)};
  }
  const routes=["board","weekly","keyWeek","distribution","changes","changeDay"];
  const inApps=page=>["changes","changeDay","distribution"].includes(page);
  const needsHistory=v=>v.page==="keyWeek" || v.page==="board" && v.tab>=2;
  async function read(v,send,alive,old) {
    const apps=inApps(v.page), dist=v.page==="distribution";
    if (dist && !v.id) throw Error("Missing key");
    const snapshot=q=>send({action:"read",page:"week",...q});
    const meta=await snapshot(apps && !dist?{page:"calendar"}:{});
    if (!alive() || meta.protected || !meta.today) return meta;
    const p=period(meta.today,v.pinned);
    const scan=needsHistory(v);
    const same=r=>r.today===meta.today && r.revision===meta.revision && !r.protected;
    if (apps) {
      const result=await snapshot({page:dist?"reverse":"apps",rangeStart:dist?p.start:at(p.start,-7),rangeEnd:p.end,
        ...(dist?{weeklyKey:v.id}:{weeklyTotals:true})});
      if (!alive() || result.protected) return result;
      if (!same(result)) throw Error("Scope changed");
      if (!dist) return {...result,period:p};
      const global=await snapshot({rangeStart:p.start,rangeEnd:p.end});
      if (!same(global) || meta.history!==global.history) throw Error("History changed");
      return {...result,period:p,global:ranked(global.days,p.dates).get(v.id)?.total};
    }
    const reuse=old.period?.start===p.start && old.days && same(old) && old.history===meta.history && old.scan===scan;
    if (reuse && !p.live) return old;
    if (reuse && scan) {
      const now=await snapshot({rangeStart:p.end,rangeEnd:p.end});
      if (!same(now) || now.history!==meta.history) throw Error("History changed");
      if (JSON.stringify(now.days[p.end])===JSON.stringify(old.days[p.end])) return old;
      const fresh={...old.days};
      delete fresh[p.end];
      return {...meta,period:p,scan,days:Object.assign(fresh,now.days)};
    }
    const collected={};
    let end=p.end;
    while (alive()) {
      const start=scan?at(end,-181):at(p.start,-7);
      const part=await snapshot({rangeStart:start,rangeEnd:end,scan});
      if (!alive() || part.protected) return part;
      if (!same(part) || meta.history!==part.history || !part.days) throw Error("History changed");
      Object.assign(collected,part.days);
      if (!scan || !part.earlier) break;
      end=at(start,-1);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    return {...meta,days:collected,period:p,scan};
  }


  function ui({t,btn,link,glyph,card,select,pill,empty,note,line,warning,esc,n,format,metrics,titles,historyTag,unknown,protectionWarning}) {
    const art=()=>globalThis.KMRArt;
    const buddy=k=>art()?.companions.find(c=>c.key===k);
    const name=k=>esc(t(k,buddy(k)?.id||k));
    const partner=k=>{const b=buddy(k);return b?esc(t(b.zh,b.en)):"";};
    const cap=k=>`<kbd>${name(k)}</kbd>`;
    const face=(k,size=66)=>{
      const b=buddy(k);
      return b?`<canvas role="img" aria-label="${partner(k)}" data-week-buddy="${esc(b.id)}" style="width:${size}px;height:${size}px"></canvas>`:cap(k);
    };
    function paint(main) {
      for (const el of main.querySelectorAll("[data-week-buddy]")) {
        art().paintBuddy(el,art().signature(el.dataset.weekBuddy),"joy","",1,Math.max(150,el.clientWidth*3));
      }
    }
    const list=a=>a.join("");
    const tabs=[t("冠军榜","Top keys"),t("飙升榜","Risers"),t("新晋榜","Debuts"),t("连冠榜","Streaks")];
    const none=t("未记录","Not recorded"), unavailable=t("不可比","Not comparable");
    const labels=[t("一","Mon"),t("二","Tue"),t("三","Wed"),t("四","Thu"),t("五","Fri"),t("六","Sat"),t("日","Sun")];
    const range=ds=>ds.length?ds[0]+" – "+ds.at(-1):"";
    const keyAction=k=>"wkKey:"+encodeURIComponent(k);
    const nav=(k,label=titles[k])=>link("wkGo:"+k,label);
    const segmented=(cmd,options,current)=>`<div class="wk-tabs">${list(options.map(([key,title])=>btn(cmd+":"+key,title,"",false,`aria-pressed="${key===current}"`)))}</div>`;
    const search=(v,label)=>`<input type="search" autocomplete="off" data-field="q" placeholder="${label}" aria-label="${label}" value="${esc(v.q)}">`;
    const read=(m,v)=>v==null?none:["active","focus"].includes(m)?v>0&&v<1?t("不足 1 秒","&lt;1s"):
      [Math.floor(v/3600),Math.floor(v/60)%60,Math.floor(v)%60].map(a=>String(a).padStart(2,"0")).join(":"):format(m,v);
    const sign=v=>v>0?"+":v<0?"−":"";
    const pct=(v,u="%")=>sign(v)+(v && Math.abs(v)<.05?"&lt;0.1":Math.abs(v).toFixed(1))+u;
    const stat=(title,val,sub="")=>`<span class="wk-stat"><small>${title}</small><b>${val}</b><small>${sub}</small></span>`;
    const summaryBox=body=>`<div class="wk-stats">${body}</div>`;
    const moves=r=>r.gain==null?"—":!r.gain?t("持平","Same"):`${glyph(r.gain>0?"up":"down")}${r.gain>0?t("上升 ","Up "):t("下降 ","Down ")}${Math.abs(r.gain)}`;
    const bar=(v,max)=>v==null?"<i></i>":`<i style="height:${v?Math.max(2,v/max*100):0}%" class="present"></i>`;
    const reading=(s,d,k)=>s.days[d]?.counts?.[k]??(keyDay(s.days[d])?0:null);
    const lack=t("记录不足，无法比较完整的两周。","Not enough records for two full weeks.");
    function plot(v,ds,vals,m,prev,source) {
      const max=Math.max(...vals,...(prev||[]),1), i=Math.min(v.point??ds.length-1,ds.length-1);
      const text=j=>ds[j]+"　"+read(m,vals[j])+(source?.[ds[j]]?.partial?t("（部分）"," (partial)"):"")+
        (prev?"　/　"+at(ds[j],-7)+"　"+read(m,prev[j])+(source?.[at(ds[j],-7)]?.partial?t("（部分）"," (partial)"):""):"");
      return `<div class="wk-chart">${list(ds.map((d,j)=>btn("wkPoint:"+j,bar(vals[j],max)+(prev?bar(prev[j],max):""),"wk-stick",false,
        `tabindex="${j===i?0:-1}" aria-pressed="${i===j}" aria-label="${esc(text(j))}" title="${esc(text(j))}"`)))}</div>
        <div class="wk-axis">${ds.length<=7?list(ds.map((d,j)=>`<small>${labels[j]} ${d.slice(5)}</small>`)):`<small>${ds[0]}</small><small>${ds.at(-1)}</small>`}</div>
        <p class="wk-reading" aria-live="polite">${text(i)}</p>`;
    }
    function header(s,v) {
      const p=s.period, app=inApps(v.page) && v.page!=="distribution";
      const weeks=Array.from({length:14},(_,i)=>[at(monday(s.today),-7*i),i===0?t("本周","This week"):i===1?t("上周","Last week"):at(monday(s.today),-7*i)]);
      if (!weeks.some(([d])=>d===p.start)) weeks.push([p.start,p.start]);
      return `<div class="head">${line(btn("wkPrev",glyph("left"),"",false,`aria-label="${t("前一周","Previous week")}"`),
        select("wkWeek",t("北京周","Beijing week"),weeks,p.start),btn("wkNext",glyph("right"),"",p.live,`aria-label="${t("后一周","Next week")}"`),
        `<strong>${range(p.dates)}</strong>`,pill(t("仅本机","This device")))}
        ${line(v.page==="board"?nav("weekly"):v.page==="weekly"?nav("board"):"",v.pinned?btn("wkLast",t("查看上周","Last week"),"link"):"")}</div>`+
        (p.live?warning(app?t("本周进行中，只比较已结束的同星期日期。今日累计单列。","In progress. Matching completed weekdays only. Today is separate."):
          t("本周累计中，暂不结算名次变化、新晋和连冠。","Provisional totals. No rank changes, debuts or streaks yet.")):"");
    }
    function buddyInfo(k) {
      const c=buddy(k);
      return c?`<div class="wk-meet">${face(k,148)}<h3>${partner(k)}</h3>${note(esc(t(...c.hello)))}${note(esc(t(...c.line)))}</div>`:"";
    }
    function boardView(s,v) {
      const p=s.period,b=s.boardData??=board(s.days,p,s.scan), tab=v.tab||0;
      const explain=[t("按已记录次数排名，相同次数并列。","Equal recorded counts share a place."),
        t("两周都有名次，按上升位数排列。","Ranked in both weeks, ordered by places gained."),
        t("在可核实的本机留存记录内首次进入前十，含并列。","First top ten in verifiable retained history, including ties."),
        t("连续至少两周位列前三，遇缺周中断。","Top three for consecutive weeks, stopping at gaps.")][tab];
      const q=v.q.toLowerCase();
      const rows=b.tabs[tab].filter(r=>[r.key,buddy(r.key)?.id,partner(r.key)].some(str=>str?.toLowerCase().includes(q)));
      const leaders=rows.filter(r=>r.rank<=3);
      const podium=!q && !tab && leaders.length===3 && leaders.every((r,i)=>r.rank===i+1)?
        `<div class="wk-podium">${list([1,0,2].map(i=>{
          const r=leaders[i];return btn(keyAction(r.key),face(r.key,i?72:91)+`<strong>#${i+1}　${name(r.key)}</strong><small>${partner(r.key)}</small><b>${n(r.total)}</b>`,"wk-pod");
        }))}</div>`:"";
      const items=list(rows.map(r=>{
        const vals=p.all.map(d=>reading(s,d,r.key));
        const sub=tab===3?t("连续 "+r.streak+" 周前三",r.streak+" weeks in top 3"):partner(r.key);
        return btn(keyAction(r.key),`<strong>#${r.rank}</strong><span>${cap(r.key)} ${sub}</span><span class="wk-spark" aria-hidden="true">${list(vals.map(a=>bar(a,Math.max(1,...vals))))}</span><b>${n(r.total)}</b><span class="wk-old">${r.before?n(r.before.total):"—"}</span><span>${moves(r)}</span>`,"wk-row");
      }));
      const emptyText=q?t("没有匹配的键","No matching keys"):tab===2&&!b.verified?t("需有可核实且没有缺周的前史。","Earlier complete weeks are required."):
        tab&&!b.comparable?lack:t("本榜暂无记录","No entries");
      return card(b.full?titles.board:t("已记录排名","Recorded ranking"),
        line(segmented("wkTab",tabs.map((x,i)=>[i,x]),tab),search(v,t("搜索键名或伙伴","Key or buddy")))+note(explain)+podium+
        (items?`<div class="wk-row wk-label"><span>#</span><span>${t("键帽","Key")}</span><span class="wk-spark">${t("周一至周日","Mon – Sun")}</span><span>${t("本期","Current")}</span><span class="wk-old">${t("上期","Previous")}</span><span>${t("名次","Places")}</span></div>`+items:
          empty(emptyText)+(q?btn("wkClear",t("清空搜索","Clear search")):tab?btn("wkTab:0",tabs[0]):"")));
    }
    function keyView(s,v) {
      const p=s.period,k=v.id,r=ranked(s.days,p.dates).get(k),c=buddy(k), info=s.facts??=keyFacts(s.days,p,k);
      const size=v.size||7,ds=days(at(p.end,1-size),size);
      return card(cap(k)+"　"+partner(k),
        line(face(k,92),`<div class="grow">${c?esc(t(...c.line))+"<br>"+btn("wkMeet",t("认识伙伴","Meet buddy"),"link"):""}</div>`,
          r?nav("distribution",t("查看应用分布（显示名称）","App breakdown · shows names")):"")+
        summaryBox(stat(t("本期次数","Count"),r?n(r.total):p.dates.every(d=>keyDay(s.days[d]))?"0":"—")+stat(t("本期名次","Rank"),r?"#"+r.rank:"—")+
          stat(t("单日最高","Peak day"),info.peak?n(info.peak.n):"—",info.peak?.date||"")+stat(t("最佳完整周名次","Best full week"),info.best?"#"+info.best:"—"))) +
        card(t("截至 ","Through ")+p.end,plot(v,ds,ds.map(d=>reading(s,d,k)),"keys",null,s.days),
          segmented("wkSize",[7,30,90].map(i=>[i,i+t(" 天"," days")]),size));
    }
    function distribution(s,v) {
      const rows=(s.enabled?s.apps:[]).map((a,i)=>({a,i,total:sum(a.rows.map(r=>r.value))})).filter(r=>r.total>0 && r.a.mode===3);
      const total=sum(rows.map(r=>r.total));
      return card(name(v.id)+" · "+titles.distribution,
        summaryBox(stat(t("全局","Global"),s.global==null?"—":n(s.global))+stat(t("可见明细","Visible total"),total?n(total):"—")+stat(t("贡献应用","Apps"),total?n(rows.length):"—"))+
        note(t("占比只按可见明细计算。点应用可核对该软件的全部按键总量。","Shares use visible counts only. Open an app to check all its keystrokes."))+
        (total?list(rows.sort((a,b)=>b.total-a.total).map(({a,i,total:x})=>btn("wkApp:"+i,`<span>${esc(a.name)}</span><strong>${n(x)}　${(100*x/total).toFixed(1)}%</strong>`,"wk-dist"))):
          empty(t("未开启逐键统计，或此周没有可见明细。","Individual counts disabled or unavailable for this week."))),link("access",titles.access));
    }


    function appView(s,v) {
      const p=s.period,m=v.metric,detail=v.page==="changeDay";
      const {rows,up,down,order}=changes(s.apps,p,m);
      const time=m==="active" || m==="focus";
      const reasons={identity:t("身份变化","Identity changed"),monday:t("暂无已结束日期","No completed days"),
        empty:time && !s.duration?t("未授权时长","Time permission off"):t("无留存记录","No retained data"),
        missing:none,partial:t("记录不完整","Partial coverage"),baseline:t("上期为零","Previous total zero"),zero:t("本期为零","Current total zero")};
      const delta=r=>r.reason?reasons[r.reason]:!r.diff?t("持平","No change"):
        `<span class="wk-diff">${glyph(r.diff>0?"up":"down")}${sign(r.diff)}${read(m,Math.abs(r.diff))}　${pct(r.rate)}</span>`;
      const share=r=>r.points==null?"":t("按键占比 ","Share ")+r.previousShare.toFixed(1)+"% → "+r.share.toFixed(1)+"%　"+pct(r.points,t(" 个百分点"," pp"));
      const appTitle=r=>esc(r.app.name)+" "+historyTag(r.app);
      const subtitle=r=>share(r)+(p.live?"　"+t("今日 ","Today ")+read(m,r.today):"");
      const count=r=>r.recorded+"/"+p.compared.length+t(" 天"," days");
      const top=line(select("wkMetric",t("指标","Metric"),appMetrics.map(k=>[k,metrics[k]]),m),link("access",titles.access))+
        (time && !s.duration?warning(t("时长未开启，仅显示已有历史。","Time tracking off. Retained history only.")):"")+
        (!s.enabled?warning(t("应用统计未开启，仅显示已有历史。","App statistics off. Retained history only.")):"")+
        note(p.compared.length?range(p.compared)+"　/　"+range(p.previous):reasons.monday);
      const totals=r=>summaryBox((p.compared.length?stat(t("本期","Current"),read(m,r.a.total),count(r.a))+
        stat(t("上期","Previous"),read(m,r.b.total),count(r.b))+stat(t("变化","Change"),delta(r),share(r)):"")+
        (p.live?stat(t("今日","Today"),read(m,r.today)):""));
      if (detail) {
        const r=rows.find(a=>a.app.id===v.id);
        if (!r) return top+empty(t("已无可见历史。","No longer available."));
        const by=d=>value(r.byDay[d],m);
        const val=d=>read(m,by(d))+(r.byDay[d]?.partial?t("（部分）"," (partial)"):"");
        return card(appTitle(r)+" · "+metrics[m],top+totals(r),nav("detail",titles.detail))+
          (!p.compared.length?"":card(t("逐日核对 · 本期 / 上期","Daily values · Current / previous"),
            plot(v,p.compared,p.compared.map(by),m,p.previous.map(by),r.byDay)+
            list(p.compared.map((d,i)=>btn("wkPoint:"+i,`<span>${d}　${val(d)}</span><span>${at(d,-7)}　${val(at(d,-7))}</span>`,"wk-dist")))));
      }
      const mover=(r,title)=>r?btn("wkApp:"+r.idx,stat(title,appTitle(r),delta(r)),"wk-mover"):stat(title,"—",unavailable);
      const signs=[t("全部","All"),t("增加","Up"),t("减少","Down"),unavailable];
      const categories=[...new Set(rows.map(r=>r.app.category).filter(Boolean))].sort();
      const filters=line(segmented("wkSign",signs.map((a,i)=>[i,a]),v.sign||0),search(v,t("搜索应用","Find app")),
        select("wkCategory",t("分类","Category"),[["",signs[0]],...categories.map(x=>[x,x])],v.category),
        select("wkSort",t("排序","Sort"),[["total",t("本期总量","Current")],["diff",t("变化绝对值","Magnitude")],["name",t("名称","Name")]],v.sort||"total"));
      const visible=rows.filter(r=>(!v.sign||[true,r.diff>0,r.diff<0,!!r.reason][v.sign]) &&
        (!v.category || v.category===r.app.category) && r.app.name.toLowerCase().includes(v.q.toLowerCase()));
      visible.sort((a,b)=>v.sort==="name"?a.app.name.localeCompare(b.app.name):v.sort==="diff"?Number(!!a.reason)-Number(!!b.reason)||order(a,b):
        ((p.compared.length?b.a.total:b.today)??-1)-((p.compared.length?a.a.total:a.today)??-1)||cmp(a.app.id,b.app.id));
      const max=Math.max(1,...rows.flatMap(r=>[r.a.total,r.b.total]));
      const cells=list(visible.map(r=>btn("wkApp:"+r.idx,`<span><b>${appTitle(r)}</b><small>${esc(r.app.category)}</small><small>${subtitle(r)}</small></span>`+
        (p.compared.length?`<span class="wk-pair" aria-hidden="true">${list([r.a,r.b].map(x=>`<i style="width:${100*x.total/max}%"></i>`))}</span>
        <span>${read(m,r.a.total)}<small>${count(r.a)}</small></span><span>${read(m,r.b.total)}<small>${count(r.b)}</small></span><b>${delta(r)}</b>`:""),"wk-change")));
      return card(metrics[m],top+(p.compared.length?summaryBox(mover(up,t("增加最多","Largest gain"))+mover(down,t("减少最多","Largest drop")))+
        (!up&&!down?note(t("暂无明确增减。零值、缺日和身份变化不参与增减排名。","No eligible changes. Zeros, gaps and identity changes are excluded.")):""):""))+
        card(t("按应用核对","By app"),filters+(p.compared.length?`<div class="wk-change wk-label"><span>${t("应用","App")}</span><span class="wk-pair"></span><span>${t("本期","Current")}</span><span>${t("上期","Previous")}</span><span>${t("变化","Change")}</span></div>`:"")+
          (cells||empty(t("没有匹配记录","No matching data"))+btn("wkClear",t("清除筛选","Clear filters"))));
    }
    function report(s,v) {
      const p=s.period, b=s.boardData??=board(s.days,p),m=v.metric,rows=b.rows;
      const lead=rows[0],rise=b.risers[0],who=rise||lead;
      const winners=rows.filter(r=>r.rank===1).map(r=>name(r.key));
      const peak=p.dates.filter(d=>s.days[d]?.keys>0).sort((a,b)=>s.days[b].keys-s.days[a].keys)[0];
      const story=rise?t(name(rise.key)+" 上升 "+rise.gain+" 位，来到第 "+rise.rank+" 名",name(rise.key)+" climbed "+rise.gain+" places to #"+rise.rank):
        lead?t("最常用的键是 ","Most used · ")+winners.join(" / "):t("暂无按键排名","No ranked keys");
      const opening=(b.full?"":t("在有记录的日子里，","On recorded days, "))+story;
      const available=p.dates.filter(d=>s.days[d]).length;
      const next=nav("changes",t("查看本机应用变化（显示名称）","Local app changes · shows names"));
      if (!available) return empty(t("本周没有本机记录","No local records this week"))+next;
      const leaders=winners.length>1 && rise?note(t("并列第一　","Tied for first　")+winners.join(" / ")):"";
      const order=["1234567890","QWERTYUIOP","ASDFGHJKL","ZXCVBNM"].map(x=>[...x]);
      const keys=new Map(rows.map(r=>[r.key,r.total]));
      const heat=k=>keys.has(k)?btn(keyAction(k),name(k),"wk-heat",false,
        `style="--heat:${Math.round(12+74*keys.get(k)/lead.total)}%" title="${name(k)} · ${n(keys.get(k))}" aria-label="${name(k)} · ${n(keys.get(k))}"`):`<kbd>${name(k)}</kbd>`;
      return card(t("这一周发生了什么","Your week"),line(who?btn(keyAction(who.key),face(who.key,95),"link"):"",
        `<div class="grow"><h3>${opening}</h3>${leaders}${peak?note(t("按键最多　","Busiest day　")+peak+" · "+n(s.days[peak].keys)):""}</div>`,pill(available+t(" 天有记录"," recorded days"))),
        btn("wkShare",t("分享周报","Share report"),"primary"))+
        card(t("每日读数","Daily readings"),summaryBox(list(globalMetrics.map(k=>{
          const x=summary(s.days,p.dates,k);
          return btn("wkMetric:"+k,stat(metrics[k],read(k,x.total),x.recorded+t(" 天"," days")),"wk-mover",false,`aria-pressed="${k===m}"`);
        })))+plot(v,p.dates,p.dates.map(d=>value(s.days[d],m)),m,null,s.days))+
        (lead?card(t("键帽亮点","Key highlights"),line(...rows.slice(0,5).map(r=>btn(keyAction(r.key),name(r.key)+" · "+n(r.total))))+
          `<div class="wk-keys">${list(order.map(a=>`<div>${list(a.map(heat))}</div>`))}<div>${list(rows.filter(r=>!order.flat().includes(r.key)).map(r=>heat(r.key)))}</div></div>`,nav("board")):"")+next;
    }
    function render(s,v) {
      if (inApps(v.page) && (unknown() || s.fault==="reset" || s.wipePending!=null)) return protectionWarning();
      const draw={board:boardView,keyWeek:keyView,distribution,changes:appView,changeDay:appView,weekly:report};
      return `<div class="wk">${header(s,v)}${draw[v.page](s,v)}</div>`;
    }
    return {render,paint,buddyInfo};
  }
  return {at,period,summary,ranked,board,keyFacts,changes,read,ui,routes,inApps};
})();

