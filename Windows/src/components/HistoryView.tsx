import { viewedMetric } from "../utils/medalActions";
import { displayKeyName, type ResolvedLang } from "../i18n";
import { useMemo, useState, type KeyboardEvent, type Dispatch, type SetStateAction } from "react";
import { Journal, type JournalProps } from "./Journal";
import type { JournalPosition } from "./journalModel";
import type { DailyActivity, DashboardSnapshot } from "../types";
import { computeFunSummary, cursorMeters, formatContinuousPoints, formatDayLabel, formatMeters, formatScrollDetails, recentBeijingDays, scrollDiscreteNotches, scrollMeters, topKeys } from "../utils/metrics";
import { KeyboardHeatmap } from "./KeyboardHeatmap";

type Metric = "presses" | "distance" | "scroll" | "left" | "right" | "middle" | "active";

type MetricReading =
  | { status: "value"; value: number }
  | { status: "missing_day"; value: null }
  | { status: "missing_metric"; value: null };

const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDayLabelLocalized(day: string, lang: ResolvedLang): string {
  if (lang === "zh") return formatDayLabel(day);
  const parts = day.split("-");
  if (parts.length !== 3) return day;
  const month = EN_MONTHS[Number(parts[1]) - 1];
  const date = Number(parts[2]);
  if (!month || !Number.isFinite(date)) return day;
  return `${month} ${date}`;
}

function formatMetersLocalized(meters: number, lang: ResolvedLang): string {
  if (lang === "zh") return formatMeters(meters);
  if (meters <= 0) return "0 m";
  if (meters < 0.01) return "<0.01 m";
  const decimals = meters < 1 ? 2 : 1;
  return `~${meters.toFixed(decimals)} m`;
}

function metricLabel(metric: Metric, lang: ResolvedLang): string {
  switch (metric) {
    case "presses": return lang === "en" ? "Key presses" : "按键次数";
    case "distance": return lang === "en" ? "Screen cursor distance" : "屏幕光标距离";
    case "scroll": return lang === "en" ? "Scroll distance (est.)" : "滚轮距离（估算）";
    case "left": return lang === "en" ? "Left clicks" : "左键点击";
    case "right": return lang === "en" ? "Right clicks" : "右键点击";
    case "middle": return lang === "en" ? "Middle clicks" : "中键点击";
    case "active": return lang === "en" ? "Active minutes" : "活跃分钟";
  }
}

function formatMetricValue(metric: Metric, value: number, lang: ResolvedLang): string {
  switch (metric) {
    case "presses":
      return lang === "en"
        ? `${value.toLocaleString()} ${value === 1 ? "press" : "presses"}`
        : `${value.toLocaleString()} 次`;
    case "distance":
    case "scroll":
      return formatMetersLocalized(value, lang);
    case "left":
    case "right":
    case "middle":
      return lang === "en"
        ? `${value.toLocaleString()} ${value === 1 ? "click" : "clicks"}`
        : `${value.toLocaleString()} 次`;
    case "active":
      return lang === "en"
        ? `${value.toLocaleString()} ${value === 1 ? "min" : "mins"}`
        : `${value.toLocaleString()} 分钟`;
  }
}

function readMetric(rec: DailyActivity | undefined, metric: Metric, estMetersPerPt: number): MetricReading {
  if (!rec) return { status: "missing_day", value: null };
  switch (metric) {
    case "presses":
      return { status: "value", value: rec.presses };
    case "distance":
      return { status: "value", value: cursorMeters(rec, estMetersPerPt) };
    case "scroll":
      return rec.scroll == null
        ? { status: "missing_metric", value: null }
        : { status: "value", value: scrollMeters(rec) };
    case "left":
      return rec.mouseClicks == null
        ? { status: "missing_metric", value: null }
        : { status: "value", value: rec.mouseClicks.left };
    case "right":
      return rec.mouseClicks == null
        ? { status: "missing_metric", value: null }
        : { status: "value", value: rec.mouseClicks.right };
    case "middle":
      return rec.mouseClicks == null || rec.mouseClicks.middle == null
        ? { status: "missing_metric", value: null }
        : { status: "value", value: rec.mouseClicks.middle };
    case "active":
      return rec.rhythm == null
        ? { status: "missing_metric", value: null }
        : { status: "value", value: Object.values(rec.rhythm).reduce((s, b) => s + b.activeMinutes, 0) };
  }
}

function formatContribCellDescription(day: string, rec: DailyActivity | undefined, lang: ResolvedLang): string {
  if (!rec) {
    return lang === "en" ? `${day} · No record` : `${day} · 暂无记录`;
  }
  return lang === "en"
    ? `${day} · ${rec.presses.toLocaleString()} ${rec.presses === 1 ? "press" : "presses"}`
    : `${day} · ${rec.presses.toLocaleString()} 次按键`;
}

function formatTrendBarDescription(day: string, metric: Metric, reading: MetricReading, lang: ResolvedLang): string {
  const label = metricLabel(metric, lang);
  if (reading.status === "missing_day") {
    return lang === "en" ? `${day} · ${label} · No record for this day` : `${day} · ${label} · 暂无当日记录`;
  }
  if (reading.status === "missing_metric") {
    return lang === "en" ? `${day} · ${label} · Not recorded for this day` : `${day} · ${label} · 当日未记录此项`;
  }
  const formatted = formatMetricValue(metric, reading.value, lang);
  return `${day} · ${label} · ${formatted}`;
}

// Keep one tab stop per chart. Enter/Space are handled by native buttons.
function useDayNavigation(days:string[], selected:string, columns=false) {
  const [focused,setFocused]=useState("");
  const stop=days.includes(focused)?focused:days.includes(selected)?selected:days[days.length-1];
  return (day:string)=>({
    type:"button" as const,
    tabIndex:stop===day?0:-1,
    "aria-pressed":selected===day,
    onFocus:()=>setFocused(day),
    onKeyDown:(event:KeyboardEvent<HTMLButtonElement>)=>{
      if(event.altKey||event.ctrlKey||event.metaKey)return;
      const stride=columns?7:1;
      const step=({ArrowLeft:-stride,ArrowRight:stride,ArrowUp:-1,ArrowDown:1} as Record<string,number>)[event.key];
      const next=event.key==="Home"?0:event.key==="End"?days.length-1:days.indexOf(day)+step;
      if(!Number.isFinite(next))return;
      event.preventDefault();
      event.currentTarget.closest('[role="group"]')?.querySelectorAll("button")[next]?.focus();
    }
  });
}

export type HistoryPosition = {
  selectedDay?:string; range?:7|30|0; metric?:Metric; journal?:JournalPosition; scroll?:number;
};
type Props = Omit<JournalProps,"position"|"change"> & {
  position:HistoryPosition; setPosition:Dispatch<SetStateAction<HistoryPosition>>;
};

export function HistoryView({position,setPosition,...props}:Props) {
  const {snapshot,en}=props;
  const {journal,selectedDay}=position;
  function enter(detail=false) {
    const root=document.querySelector(".content-scroll");
    setPosition(old=>({...old,scroll:root?.scrollTop,journal:{
      day:selectedDay && selectedDay<=snapshot.today?selectedDay:undefined,metric:"keys",detail
    }}));
    root?.scrollTo(0,0);
  }
  function leave(){
    setPosition(old=>({...old,journal:undefined}));
    const host=document.querySelector(".content-scroll");
    requestAnimationFrame(()=>{
      if(!host?.isConnected || document.hidden || !host.querySelector(".contrib-grid"))return;
      host.scrollTo(0,position.scroll??0);
      host.querySelector<HTMLElement>("[data-open-journal]")?.focus({preventScroll:true});
    });
  }
  return <div className="r3-stack">
    <div className="r3-tabs" role="group" aria-label={en?"History view":"历史视图"}>
      <button aria-pressed={!journal} aria-selected={!journal} onClick={()=>journal&&leave()}>{en?"Trends":"趋势"}</button>
      <button aria-pressed={!!journal} aria-selected={!!journal} onClick={()=>!journal&&enter()}>{en?"Journal":"手账"}</button>
      {journal&&<span className="r3-muted" style={{marginInlineStart:"auto"}}>{en?"This device only · Beijing time":"仅本机 · 北京时间"}</span>}
    </div>
    {journal?<Journal {...props} position={journal} change={j=>setPosition(old=>({...old,journal:j}))}/>:
      <Trends snapshot={snapshot} position={position} change={p=>setPosition(old=>({...old,...p}))}
        open={()=>enter(true)} en={en}/>}
  </div>;
}

function Trends({snapshot,position,change,open,en}:{snapshot:DashboardSnapshot;position:HistoryPosition;
  change:(p:HistoryPosition)=>void;open:()=>void;en:boolean}){
  const {range=30,metric="presses",selectedDay=snapshot.today}=position;
  const lang=en?"en":"zh";
  const t=(zh:string,english:string)=>en?english:zh;
  const meters=(value:number)=>formatMetersLocalized(value,lang);
  const noData=t("未记录","Not recorded");
  const setRange=(range:7|30|0)=>change({range});
  const setSelectedDay=(selectedDay:string)=>change({selectedDay});
  const setMetric=(metric:Metric)=>{change({metric});viewedMetric(metric,snapshot.today)};

  const rangeDays = useMemo(() => {
    if (range === 0) return Object.keys(snapshot.days).filter(d=>d<=snapshot.today).sort();
    return recentBeijingDays(range, snapshot.today).reverse();
  }, [range, snapshot.days, snapshot.today]);

  const recordsInRange: DailyActivity[] = useMemo(
    () => rangeDays.map((d) => snapshot.days[d]).filter(Boolean),
    [rangeDays, snapshot.days]
  );

  const fun = useMemo(
    () => computeFunSummary(recordsInRange, snapshot.estimatedMetersPerPoint),
    [recordsInRange, snapshot.estimatedMetersPerPoint]
  );

  const chartDays = rangeDays.slice(-30);
  const bars = chartDays.map(d=>readMetric(snapshot.days[d],metric,snapshot.estimatedMetersPerPoint));
  const maxChartVal=Math.max(1,...bars.map(b=>b.value??0));
  const trendNav=useDayNavigation(chartDays,selectedDay);

  // 16-week contribution calendar
  const contribWeeks = useMemo(() => {
    const days112 = recentBeijingDays(112, snapshot.today).reverse();
    const weeks: string[][] = [];
    for (let i = 0; i < days112.length; i += 7) {
      weeks.push(days112.slice(i, i + 7));
    }
    return weeks;
  }, [snapshot.today]);

  const contribNav=useDayNavigation(contribWeeks.flat(),selectedDay,true);
  const maxContrib = Math.max(
    1,
    ...contribWeeks.flat().map((d) => snapshot.days[d]?.presses ?? 0)
  );

  const detailRecord = snapshot.days[selectedDay];
  const detailKeys = detailRecord ? topKeys(detailRecord, 8) : [];
  const totalPresses = recordsInRange.reduce((s, r) => s + r.presses, 0);
  const totalDist = recordsInRange.reduce((s, r) => s + cursorMeters(r, snapshot.estimatedMetersPerPoint), 0);
  const scrollRecords=recordsInRange.filter(r=>r.scroll!=null);
  const totalScroll=scrollRecords.reduce((s,r)=>s+scrollMeters(r),0);
  const ticks=scrollRecords.reduce((s,r)=>s+scrollDiscreteNotches(r.scroll),0);
  const points=scrollRecords.reduce((s,r)=>s+(r.scroll?.continuousPoints??0),0);
  const scrollSubParts:string[]=[];
  if(ticks>0)scrollSubParts.push(t("滚轮 "+ticks.toLocaleString()+" 格",ticks.toLocaleString()+" wheel ticks"));
  if(points>0)scrollSubParts.push(t("连续滚动 "+formatContinuousPoints(points)+" 等效点",formatContinuousPoints(points)+" scroll points"));
  if(fun.scrollHeightText)scrollSubParts.push(t(fun.scrollHeightText,totalScroll>=3?"≈ "+(totalScroll/3).toFixed(1)+" floors":meters(totalScroll)));
  const clicks=recordsInRange.flatMap(r=>r.mouseClicks?[r.mouseClicks]:[]);
  const left=clicks.reduce((s,c)=>s+c.left,0),right=clicks.reduce((s,c)=>s+c.right,0);
  const totalClicks=left+right+clicks.reduce((s,c)=>s+(c.middle??0),0);
  const covered=recordsInRange.length;
  const coverage=(count:number)=>count<rangeDays.length?t("有记录 "+count+"/"+rangeDays.length+" 天",count+"/"+rangeDays.length+" days recorded"):"";
  const note=(text:string,count=covered)=>[text,coverage(count)].filter(Boolean).join(" · ");
  const clickNote=clicks.some(c=>c.middle==null)?t("部分中键未记录","Some middle clicks not recorded"):
    t(fun.clickRatioSummary??"左 / 右 / 中键合计",left&&right?"Left / right "+(left/right).toFixed(1)+" ∶ 1":"Left / right / middle");
  const weight=totalPresses>=20000?(totalPresses/20000).toFixed(1)+" t":Math.round(totalPresses*.05)+" kg";
  const laps=totalDist/400;
  const noRange=t("区间内暂无记录","No records in range");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="row-bar">
        <div>
          <strong style={{ fontSize: 17 }}>{t("历史统计","History statistics")}</strong>
          {snapshot.externalDevices.length > 0 && (
            <span className="badge-platform mac">{en?"Other devices merged · "+snapshot.externalDevices.length:"已合账 "+snapshot.externalDevices.length+" 台其他设备"}</span>
          )}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {([7, 30, 0] as const).map((r) => (
            <button
              key={r}
              className={`btn ${range === r ? "btn-primary" : ""}`}
              onClick={() => setRange(r)}
            >
              {r === 7 ? t("最近 7 天","Last 7 days") : r === 30 ? t("最近 30 天","Last 30 days") : t("全部记录","All records")}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 8 }}>
          <strong>{t("活跃贡献图 · 近 16 周","Activity · Last 16 weeks")}</strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {t("工作日连胜 ","Workday streak ")}{snapshot.streak.currentStreak}{t(" 天 · 最长 "," days · Best ")}{snapshot.streak.longestStreak}{t(" 天"," days")}
            {snapshot.streak.weekendBonusDays>0&&<>{t(" · 周末加练 "," · Weekend bonus ")}{snapshot.streak.weekendBonusDays}{t(" 天"," days")}</>}
          </span>
        </div>
        <div className="contrib-grid" role="group" aria-label={t("活跃贡献图","Activity calendar")}>
          {contribWeeks.map((week, wi) => (
            <div className="contrib-col" key={wi}>
              {week.map((day) => {
                const rec=snapshot.days[day];
                const label=formatContribCellDescription(day,rec,lang);
                const alpha=rec?.presses?Math.min(1,0.2+rec.presses/maxContrib*0.8):0;
                return <button key={day} {...contribNav(day)} className="contrib-cell"
                  title={label} aria-label={label} onClick={()=>setSelectedDay(day)}
                  style={{padding:0,borderStyle:rec?"solid":"dashed",
                    background:alpha?"rgba(var(--primary-rgb), "+alpha+")":rec?"var(--surface-muted)":"transparent",
                    boxShadow:selectedDay===day?"inset 0 0 0 2px var(--highlight)":undefined}}/>;
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-title">{t("区间按键","Key presses")}</div>
          <div className="kpi-value">{covered?totalPresses.toLocaleString():noData}</div>
          <div className="kpi-sub">{!covered?noRange:fun.fingerWeightText?note(t(fun.fingerWeightText,"≈ "+weight+" cumulative force")):coverage(covered)||t("覆盖 "+covered+" 天",covered+" days")}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">{t("区间屏幕光标","Cursor distance")}</div>
          <div className="kpi-value">{covered?meters(totalDist):noData}</div>
          <div className="kpi-sub">{!covered?noRange:note(fun.trackLapsText?t(fun.trackLapsText,"≈ "+(laps<1?Math.round(laps*100)+"% of a lap":laps.toFixed(1)+" laps")+" (400 m)"):t("物理尺寸换算","Physical display estimate"))}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">{t("区间滚轮（估算）","Scroll distance (est.)")}</div>
          <div className="kpi-value">{scrollRecords.length?meters(totalScroll):noData}</div>
          <div className="kpi-sub">{note(scrollSubParts.join(" · "),scrollRecords.length)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-title">{t("区间点击","Clicks")}</div>
          <div className="kpi-value">{clicks.length?totalClicks.toLocaleString()+t(" 次",""):noData}</div>
          <div className="kpi-sub">{note(clicks.length?clickNote:"",clicks.length)}</div>
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 12 }}>
          <strong>{t("每日趋势（选择柱条查看单日明细）","Daily trend · Select a bar for details")}</strong>
          <select aria-label={t("趋势指标","Trend metric")} className="select" value={metric} onChange={e=>setMetric(e.target.value as Metric)}>
            {(["presses","distance","scroll","left","right","middle","active"] as Metric[]).map(m=>
              <option key={m} value={m}>{metricLabel(m,lang)}</option>)}
          </select>
        </div>
        <div role="group" aria-label={t("每日趋势","Daily trend")} style={{display:"flex",gap:4,height:120,paddingTop:10}}>
          {chartDays.map((d,index)=>{
            const reading=bars[index],n=reading.value;
            const label=formatTrendBarDescription(d,metric,reading,lang);
            return <button key={d} {...trendNav(d)} onClick={()=>setSelectedDay(d)} title={label} aria-label={label}
              style={{display:"flex",alignItems:"end",justifyContent:"center",flex:1,minWidth:0,padding:0,border:0,
                background:"transparent",color:d===selectedDay?"var(--highlight)":"var(--text-muted)",cursor:"pointer"}}>
              {n==null?"—":<span style={{width:"100%",height:Math.max(3,n/maxChartVal*100)+"%",
                background:d===selectedDay?"var(--highlight)":"var(--primary)",opacity:n===0?.45:1,borderRadius:"4px 4px 0 0"}}/>}
            </button>;
          })}
        </div>
      </div>

      <div className="card">
        <div className="row-bar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
          <strong>{t("单日明细","Day details")} · {formatDayLabelLocalized(selectedDay,lang)} ({selectedDay})</strong>
          <button className="btn" data-open-journal onClick={open}>{en?"Open day in journal":"看这天的手账"}</button>
          {detailRecord && (
            <span style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.4 }}>
              {t("按键 ","Presses ")}{detailRecord.presses.toLocaleString()} · {t("屏幕光标 ","Cursor ")}{meters(cursorMeters(detailRecord,snapshot.estimatedMetersPerPoint))} ·{" "}
              {formatScrollDetails(detailRecord,lang)??t("滚轮 ","Scroll ")+(detailRecord.scroll?meters(scrollMeters(detailRecord)):noData)}
            </span>
          )}
        </div>
        {!detailRecord ? (
          <div style={{ color: "var(--text-muted)" }}>{t("当天暂无统计记录。","No record for this day.")}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <KeyboardHeatmap keys={detailRecord.keys} lang={lang} compact />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
              {detailKeys.map((k) => (
                <div key={k.name} className="row-bar" style={{ padding: "6px 10px", background: "var(--surface-muted)", borderRadius: 8, fontSize: 12 }}>
                  <strong>{displayKeyName(k.name,lang)}</strong>
                  <span>{k.count.toLocaleString()}{t(" 次"," presses")}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
