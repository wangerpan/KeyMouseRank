import {privacyRequest} from "./privacyRequest";
import { invoke } from "@tauri-apps/api/core";
import { emitTo } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { fixedGear, validateCompanionGear } from "./Floating";
import { confirmAction } from "./TaskDialog";
import { lookFor, requestRotation, type Schedule } from "./rotationModel";
import { actionDates, markAction, savedOutfit } from "../utils/medalActions";
import type { Gear, Choices, CanvasResult } from "../studio/loader";
import "./StudioEditor.css";
import {CompanionIcon} from "./CompanionIcon";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  DailyActivity,
  DashboardSnapshot,
  FriendsStateSnapshot,
  GroupWeeklyRecap,
  ShortcutDef,
} from "../types";
import { displayKeyName, resolveLang } from "../i18n";
import { computeFunSummary, cursorMeters, scrollMeters, topShortcuts } from "../utils/metrics";
import { shiftDay } from "../utils/metrics";
import { monday } from "../utils/insights";
import { buildIndex, milestones } from "../utils/insights";
import { computeDayTags } from "../utils/dayTags";
import { journey, levelTitle, pinnedMedals } from "../utils/journey";
import { normalizeThemeId } from "../utils/themes";
import type { Card } from "./GrowthTools";

interface Options {
  schedule?:Schedule;
  initialRole?:string;
  snapshot: DashboardSnapshot;
  close: () => void;
  catalog?: ShortcutDef[];
  friends?: FriendsStateSnapshot;
  template?: string;
  selected?: string[];
  card?: Card;
  year?: string;
  merged?: boolean;
  recap?: GroupWeeklyRecap;
}

function context(friends?: FriendsStateSnapshot) {
  const group = friends?.workspace.groups.find(
    (g) => g.membership.id === (friends.activeGroupId ?? friends.workspace.activeGroupId ?? (friends.workspace.groups.length === 1 ? friends.workspace.groups[0].membership.id : undefined)),
  );
  if (!group || group.pending || !friends) return {};
  const id = group.membership.id;
  const offline = !!friends.offlineByGroup[id];
  return { group, offline, challenge: offline ? undefined : friends.challengesByGroup[id] };
}

function appearance({settings}: DashboardSnapshot) {
  const dark = settings.appearance === "dark" ||
    (settings.appearance === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  return normalizeThemeId(settings.theme) + (dark ? "/dark" : "/light");
}

function projection({
  snapshot: snap,
  schedule,
  friends,
  card,
  template,
  year,
  selected,
  catalog = [],
  merged,
  recap,
}: Options) {
  const { today, settings, localDays, current, estimatedMetersPerPoint: factor } = snap;
  const lang = resolveLang(settings.language);
  const en = lang === "en";
  const reliable = !snap.storageWarning;
  const { dates, earned, level } = journey(reliable ? localDays : {}, today, reliable ? actionDates() : {});
  const keyTotals: Record<string, number> = Object.create(null);
  for (const day of dates)
    for (const [id, n] of Object.entries(localDays[day].keys)) keyTotals[id] = (keyTotals[id] ?? 0) + n;
  let outfit,
    gameInvite = false,
    gameLink = true,
    suggestions = true;
  try {
    outfit = template==="closet" && schedule ? schedule.fixed??undefined : fixedGear();
    gameInvite = localStorage.getItem("worryCrusher.invite") === "on";
    gameLink = localStorage.getItem("worryCrusher.link") !== "off";
    suggestions = localStorage.getItem("buddy.suggestions.v1") !== "false";
  } catch {
    /* The editor can run without saved preferences. */
  }
  const tracking = snap.status === "active" &&
    !(settings.goals?.handCarePressCap && (localDays[today]?.presses ?? 0) >= settings.goals.handCarePressCap);
  if (template === "closet") {
    const recent = tracking && suggestions && reliable
      ? Array.from({length:7}, (_,i)=>shiftDay(today,-i-1))
          .filter(id=>localDays[id]).map(day=>({day,keys:localDays[day].keys}))
      : [];
    return {template,en,today,theme:normalizeThemeId(settings.theme),outfit,keyTotals,
      tracking,suggestions,reliable,earned,localDays:recent,gameLink,gameInvite};
  }
  const day = (date: string, row: DailyActivity) => ({
    day: date,
    presses: row.presses,
    keys: row.keys,
    meters: cursorMeters(row, factor),
    left: row.mouseClicks?.left,
    right: row.mouseClicks?.right,
    middle: row.mouseClicks?.middle,
    scroll: row.scroll ? scrollMeters(row) : undefined,
    notches: row.scroll?.notches,
    hourly:
      row.rhythm &&
      Array.from({ length: 24 }, (_, h) =>
        [0, 1, 2, 3].reduce((total, i) => total + (row.rhythm?.[h * 4 + i]?.presses ?? 0), 0),
      ),
    shortcuts: Object.values(row.shortcuts).reduce((s, n) => s + n, 0),
  });
  const rows = (source: Record<string, DailyActivity>) =>
    Object.entries(source)
      .filter(([key]) => key <= today)
      .map(([key, value]) => day(key, value));
  const fun = computeFunSummary([current], factor);
  const key = fun.darkHorse;
  const shortcut = topShortcuts(current.shortcuts, catalog)[0];
  const tags = computeDayTags(current, cursorMeters(current, factor), scrollMeters(current), lang);
  const source = { deviceId: "local", label: "", importedAt: "", days: localDays };
  const records = reliable ? milestones(buildIndex([source], today, factor)).map((r) => r.day) : undefined;
  const { group, challenge, offline } = context(friends);
  const me = group?.membership;
  const members = group?.cache[today]?.members ?? [];
  const mine = members.find((m) => m.id === me?.id)?.presses;
  const age = Date.now() - Date.parse(group?.cache[today]?.refreshedAt ?? "");
  const rank =
    group?.sharing && !offline && age >= 0 && age < 600_000 && mine != null
      ? members.filter((m) => (m.presses ?? 0) > mine).length + 1
      : undefined;
  const week = recap ? challenge?.recaps?.find(row=>row.weekStart===recap.weekStart) : challenge?.recaps?.[0];
  const receipt = group?.challengeReceipt;
  const team =
    challenge && me
      ? {
          name: me.title,
          code: me.invite,
          progress: challenge.keys.length + " / 6 · " + Math.floor(challenge.meters) + " m",
          when: week && week.weekStart + " – " + week.weekEnd,
          label: en ? "Cursor relay" : "光标接力",
          unit: " m",
          amount: week?.meters,
          target: week ? 1000 : undefined,
          match: (week ? week.match : challenge.todayMatch)?.keys.join(" · "),
          medal: challenge.awards
            .filter((a) => a.weekStart === week?.weekStart)
            .map(
              (a) =>
                (
                  ({
                    keys: en ? "6 keys" : "6 键",
                    marathon: "1 km",
                    marathon_2k: "2 km",
                    marathon_5k: "5 km",
                    marathon_10k: "10 km",
                    scroll_surfer: "100 m",
                  }) as Record<string, string>
                )[a.kind],
            )
            .filter(Boolean)
            .join(" · "),
          mine:
            group?.challengeSharing && challenge.participating
              ? (week?.localMeters ??
                (receipt && receipt.weekStart === week?.weekStart ? receipt.meters : undefined))
              : undefined,
        }
      : undefined;
  const insight = card && {
    id: card.kind ?? (card.scores ? "profile" : "record"),
    title: card.title,
    summary: card.summary,
    share: card.share,
    scores: card.scores?.every((x) => x != null) ? card.scores : undefined,
    details: card.fields.map(([label, value]) => ({ label, value })),
  };
  return {
    en,
    today,
    theme: normalizeThemeId(settings.theme),
    gameLink, gameInvite,
    template: insight?.id ?? template ?? "classic",
    dark:
      settings.appearance === "dark" ||
      (settings.appearance === "system" && matchMedia("(prefers-color-scheme: dark)").matches),
    days: rows(merged ? snap.days : localDays),
    localDays: [],
    current: day(today, current),
    keyTotals,
    reliable,
    earned,
    dates,
    level,
    levelTitle: levelTitle(level, en),
    pins: pinnedMedals(),
    selected,
    unlocks: Object.values(snap.unlockedShortcuts),
    records,
    deviceName: settings.deviceLabel,
    merged: merged && snap.externalDevices.length > 0,
    outfit,
    suggestions,
    nickname: me?.nickname,
    rank,
    team,
    insight,
    year,
    tracking,
    extras: {
      rising: key && displayKeyName(key.name, lang) + " × " + key.count,
      shortcut: shortcut && shortcut.def.keys + " × " + shortcut.count,
      undo: fun.backspaceSummary,
      paste: fun.copyPasteSummary,
      peak: fun.peakBurst?.presses,
      tags: tags.map((t) => ({ label: t.title, reason: t.reason })),
      rhythm: fun.inputBalanceLabel,
      peakTime: fun.peakBurst?.interval,
    },
  };
}

// Keep one immutable snapshot for a preview. Invalidate on withdrawal, service changes or a new day.
function identity({ snapshot, friends, schedule }: Options) {
  const { group, challenge, offline } = context(friends);
  return JSON.stringify([
    snapshot.today,
    schedule?.fixed,
    snapshot.settings.language,
    snapshot.historyRevision,
    snapshot.storageWarning,
    snapshot.status,
    group?.url,
    group?.membership,
    challenge?.participating,
    challenge?.weekStart,
    group?.sharing,
    group?.challengeSharing,
    offline,
  ]);
}

type WeekCard = {
  template:"localWeek"; from:string; to:string; days:number; partial:boolean; en:boolean;
  totals:Record<string,{value:number;days:number}>;
};
type Projection = ReturnType<typeof projection> | WeekCard;
let weekGeneration=0;

type WeekSource = {today:string; history:number; revision:number; protected?:boolean};
async function weekFields(from:string,to:string,en:boolean,expected:WeekSource): Promise<WeekCard> {
  const snap=await privacyRequest<WeekSource & {days:Record<string,Record<string,number>>}>({
    action:"read",page:"week",rangeStart:from,rangeEnd:to,totalsOnly:true
  });
  const end=shiftDay(from,6);
  if (snap.protected || monday(from)!==from || to!==(end<snap.today?end:snap.today) ||
      expected.today!==snap.today || expected.history!==snap.history || expected.revision!==snap.revision)
    throw Error("Range changed");
  const rows=Object.keys(snap.days).sort().map(day=>snap.days[day]);
  if (!rows.length) throw Error("No records");
  const totals:WeekCard["totals"]={};
  for (const field of ["keys","clicks","meters","notches"]) {
    const values=rows.map(row=>row[field]).filter(Number.isFinite);
    if (values.length) totals[field]={value:values.reduce((a,b)=>a+b,0),days:values.length};
  }
  return {template:"localWeek",en,from,to,days:rows.length,partial:rows.length!==7||to===snap.today,totals};
}

export async function shareWeek(snapshot:DashboardSnapshot,from:string,to:string,revision:number) {
  const id=++weekGeneration;
  const history=snapshot.historyRevision;
  if (history==null || !Number.isSafeInteger(revision)) throw Error("Unverified report");
  const source={today:snapshot.today,history,revision};
  const data=await weekFields(from,to,resolveLang(snapshot.settings.language)==="en",source);
  if (id===weekGeneration) await present({snapshot,close:()=>{}},data,source);
}
export function closeWeek() {
  weekGeneration++;
  if (request?.data.template==="localWeek") {
    request=undefined;
    void invoke("dismiss_share");
  }
}
// Only the main window can read local totals. The editor gets a yes/no reply.
async function verifyWeek(data:WeekCard) {
  const nonce=crypto.randomUUID();
  const current=getCurrentWebviewWindow();
  return new Promise<boolean>((resolve)=>{
    const timeout=window.setTimeout(()=>resolve(false),4000);
    void current.once<boolean>("week-result-"+nonce,e=>{
      window.clearTimeout(timeout);resolve(e.payload);
    }).then(stop=> {
      window.setTimeout(stop,4100);
      return emitTo("main","week-validate",{nonce,from:data.from,to:data.to,totals:data.totals});
    }).catch(()=>resolve(false));
  });
}
const native = "__TAURI_INTERNALS__" in window;
let request: { source?: WeekSource; data: Projection; version: string; withGroup: boolean; appearance: string } | undefined;
let installed: Promise<unknown> | undefined;

// Target the editor only. Nothing is encoded in URLs, persisted to disk or broadcast to floating.
async function present(options: Options, week?:WeekCard, source?:WeekSource) {
  if (!week) weekGeneration++;
  const session = {source,data: week ?? projection(options), version: identity(options), withGroup: !!options.friends, appearance: appearance(options.snapshot)};
  request = session;
  const main = getCurrentWebviewWindow();
  installed ??= Promise.all([
    main.listen<Pick<WeekCard,"from"|"to"|"totals">&{nonce:string}>("week-validate",async ({payload:q})=>{
      const active=request;
      const data=active?.data;
      if (!active?.source || !data || data.template!=="localWeek" || !("totals" in data) || !/^[a-f0-9-]{36}$/.test(q.nonce)) return;
      let ok=false;
      try {
        // Allow ordinary increments on an unfinished day to leave the preview
        // frozen. A replacement, day change, lock or wipe invalidates it.
        const meta=await privacyRequest<WeekSource>({action:"read",page:"week"});
        const expected=active.source;
        if (meta.protected || meta.today!==expected.today || meta.history!==expected.history ||
            meta.revision!==expected.revision || request!==active) throw Error("Expired");
        const current=data.to===meta.today?data:await weekFields(data.from,data.to,data.en,expected);
        ok=request===active &&
          q.from===data.from && q.to===data.to && JSON.stringify(current)===JSON.stringify(data) &&
          Object.keys(data.totals).every(k=>q.totals[k]?.value===data.totals[k].value && q.totals[k]?.days===data.totals[k].days);
      } catch { /* fail closed */ }
      await emitTo("share","week-result-"+q.nonce,ok);
      if (!ok && request===active) closeWeek();
    }),
    main.listen("week-dismiss",closeWeek),
    main.listen("share-ready", () => {
      if (request) void emitTo("share", "share-data", { data: request.data, appearance: request.appearance });
      else void invoke("dismiss_share");
    }),
    main.listen("share-closed", () => { request = undefined; }),
    main.listen("share-closet", () => {
      window.dispatchEvent(new Event("kmr-closet"));
      void main.setFocus();
    }),
  ]);
  await installed;
  if (session === request) await invoke("present_share", {english: session.data.en});
}

export function checkShare(snapshot: DashboardSnapshot, friends: FriendsStateSnapshot) {
  if (!native || !request) return;
  if (identity({snapshot,friends:request.withGroup ? friends : undefined, close:()=>{}}) !== request.version) {
    request = undefined;
    void invoke("dismiss_share");
  } else if (request.appearance !== appearance(snapshot)) {
    request.appearance = appearance(snapshot);
    void emitTo("share", "share-appearance", request.appearance);
  }
}

export function ShareWindow() {
  const [data, setData] = useState<Projection>();
  const [chrome, setChrome] = useState("");
  const [failed, setFailed] = useState(false);
  const [generation,replace] = useState(0);
  useEffect(() => {
    let active = true;
    const current = getCurrentWebviewWindow();
    const ready = () => emitTo("main", "share-ready");
    const listeners = Promise.all([
      current.listen<{ data: Projection; appearance: string }>("share-data", ({payload}) => {
        if (active) { replace(n=>n+1); setData(payload.data); setChrome(payload.appearance); }
      }),
      current.listen<string>("share-appearance", ({payload}) => { if(active) setChrome(payload); }),
      current.listen("share-refresh", () => { if(active) {setData(undefined); void ready();} }),
      current.listen("privacy-hidden",()=>{if(active)setData(undefined)}),
      current.listen("privacy-session-locked",()=>{if(active)setData(undefined)}),
    ]);
    void listeners.then(() => { if(active) void ready(); }).catch(() => setFailed(true));
    return () => { active = false; void listeners.then(xs => xs.forEach(stop => stop())); };
  }, []);
  if (failed) return <p role="alert">无法打开分享中心 · Unable to open Share Center</p>;
  return data ? <Studio key={generation} data={data} chrome={chrome} /> : <progress />;
}

export function ShareCard(props: Options) {
  const inline = props.template === "closet" || !native;
  const latest = useRef(props);
  latest.current = props;
  const [version, setVersion] = useState(() => identity(props));
  const [failed, setFailed] = useState(false);
  const [data, setData] = useState(() => inline ? projection(props) : undefined);
  const current = identity(props);
  useEffect(() => {
    if (!inline) {
      let active = true;
      void Promise.resolve().then(async () => {
        if (!active) return;
        try {
          await present(latest.current);
          if (active) latest.current.close();
        } catch {
          if (active) setFailed(true);
        }
      });
      return () => { active = false; };
    }
    if (current !== version) {
      if (latest.current.template === "closet") {
        setVersion(current);
        setData(projection(latest.current));
      } else latest.current.close();
    }
  }, [inline, current, version]);
  if(failed) return <button className="btn" onClick={props.close}>无法打开分享中心 · 返回</button>;
  if (!data) return null;
  return <section className="inline-studio">
    {!native && <button className="btn" onClick={props.close}>{data.en ? "Back" : "返回"}</button>}
    <Studio data={data} chrome={appearance(props.snapshot)} schedule={props.schedule} initialRole={props.initialRole}
      afterSave={() => setData(projection(latest.current))}
      openCard={() => {void present({...latest.current,template:"buddy"}).catch(()=>setFailed(true));}} />
  </section>;
}

function Studio({data,chrome,afterSave,openCard,schedule,initialRole}:{data:Projection;chrome:string;afterSave?:()=>void;openCard?:()=>void;schedule?:Schedule;initialRole?:string}) {
  const [choice,setChoice]=useState<Choices>(()=>initialRole?{gear:lookFor(schedule,initialRole)}:{});
  const [preview,setPreview]=useState<CanvasResult>();
  const [message,notice]=useState("");
  const [query,search]=useState("");
  const [group,filter]=useState("");
  const [gameLink,link]=useState("gameLink" in data && data.gameLink);
  const [gameInvite,invite]=useState("gameInvite" in data && data.gameInvite);
  const [page,setPage]=useState(0);
  const [album,expand]=useState(false);
  const [look,pose]=useState("plain");
  const [zoom,setZoom]=useState(false);
  const [busy,setBusy]=useState(false);
  const generation=useRef(0);
  const weekly="totals" in data;
  const t=(zh:string,en:string)=>data.en?en:zh;
  const [theme,style]=chrome.split("/");
  function change(next:Choices) {
    generation.current++;
    setChoice(next);
    notice("");
  }
  useLayoutEffect(()=>{
    const current=++generation.current;
    setBusy(true);
    void import("../studio/loader").then(m=>{
      if(generation.current!==current) return;
      const projection = "keyTotals" in data && data.template==="closet" ? {
        template:data.template,en:data.en,theme:data.theme,today:data.today,earned:data.earned,
        keyTotals:data.keyTotals,outfit:data.outfit,reliable:data.reliable,suggestions:data.suggestions,
        tracking:data.tracking,localDays:data.localDays.map(({day,keys})=>({day,keys}))
      } : data;
      const drawing = m.draw(projection,{...choice,dark:style==="dark",palette:choice.palette||theme});
      setPreview(drawing);
      setBusy(false);
      if(drawing.id==="buddy" && "outfit" in data && data.outfit)markAction(42,data.today);
    }).catch(()=>{if(generation.current===current){setPreview(undefined);setBusy(false);notice(t("图片生成失败，请重试","Image unavailable. Try again."))}});
    return ()=>{generation.current++};
  },[choice,data,chrome]);
  useEffect(()=>{
    if (!native || afterSave) return;
    const shortcut=(event:KeyboardEvent)=>{
      if(event.altKey && event.shiftKey && event.code==="KeyH" && !event.repeat)
        void emitTo("main","week-hide","hideShortcut");
    };
    window.addEventListener("keydown",shortcut);
    return ()=>window.removeEventListener("keydown",shortcut);
  },[afterSave]);
  async function output(copy:boolean) {
    const current=generation.current;
    if(!preview?.png||busy)return;
    setBusy(true);
    try {
      if (weekly && !await verifyWeek(data)) throw Error("expired");
      if (generation.current!==current) return;
      if (copy) {
        const bytes=Uint8Array.from(atob(preview.png.split(",")[1]),c=>c.charCodeAt(0));
        await navigator.clipboard.write([new ClipboardItem({"image/png":new Blob([bytes],{type:"image/png"})})]);
      } else {
        const a=document.createElement("a");
        a.href=preview.png;
        a.download="KeyMouseRank.png";
        a.click();
      }
      if(generation.current===current)notice(copy?t("已复制图片","Image copied"):t("已请求保存 PNG","PNG download requested"));
    } catch {
      if(generation.current===current)notice(t("预览失效或写入失败，请重新打开","Preview expired or write failed. Reopen the card."));
    } finally {if(generation.current===current)setBusy(false)}
  }
  const outfit=preview?.outfit;
  async function saveLook(fixed=false) {
    if(!preview || !outfit || !("today" in data) || busy)return;
    const gear=validateCompanionGear(outfit.gear);
    if(!gear)return;
    const seq=generation.current;
    const name=outfit.roles.find(r=>r.id===gear.id)?.label||gear.id;
    if(!schedule)return;
    const cancelPin=schedule.pin&&(schedule.plan.fixed!==gear.id||schedule.plan.mode!=="fixed");
    if((fixed||schedule.plan.fixed===gear.id)&&!await confirmAction(
      name+" · "+(fixed?t("改为长期固定，分享中心使用这套搭配。","Use this fixed outfit on desktop and in Share Center.")+
      (cancelPin?t("同时取消今天固定。","This also cancels today's override."):""):
      t("将更新分享中心的固定搭配，排班不变。","Update the fixed outfit in Share Center. Your schedule stays.")),
      fixed?t("设为固定伙伴","Set fixed buddy"):t("更新固定搭配","Update fixed outfit"),t("取消","Cancel"),false))return;
    if(seq!==generation.current)return;
    setBusy(true);
    try {
      await requestRotation(fixed?"fixed":"outfit",schedule,{gear,confirmed:true});
      if(seq!==generation.current)return;
      savedOutfit(gear,data.today);
      afterSave?.();
      notice(fixed?t("已设为固定伙伴，浮窗开关不变。","Fixed buddy saved. Visibility unchanged."):t("已保存这位的穿搭，排班不变。","Outfit saved. Schedule unchanged."));
    } catch {notice(t("未能确认保存，请重新打开衣橱核对。","Save not verified. Reopen the closet to review."))}
    finally {setBusy(false)}
  }
  function toggleGame(isLink:boolean,value:boolean) {
    try {
      localStorage.setItem(isLink?"worryCrusher.link":"worryCrusher.invite",value?"on":"off");
      (isLink?link:invite)(value);
    } catch {notice(t("设置未保存","Setting not saved"))}
  }
  const reset=()=>change({id:choice.id,palette:choice.palette});
  const toggles = preview?.fields.map(f=><label key={f.id} title={f.group}>
    <input type="checkbox" checked={f.checked} disabled={f.disabled} onChange={()=>{
      const on=preview.fields.filter(x=>x.id===f.id?!x.checked:x.checked&&x.parent!==f.id).map(x=>x.id);
      change({...choice,on,key:f.id==="top"?0:choice.key,marks:f.id==="pins"?undefined:choice.marks});
    }}/>{f.label}</label>);
  const wear=(gear:Gear)=>change({...choice,gear});
  const matches=outfit?.roles.filter(b=>(!group||group===b.group)&&
    (b.label+b.id+b.search).normalize("NFKC").toLowerCase().includes(query.normalize("NFKC").toLowerCase().trim()));
  const recommendations=outfit?.roles.filter(b=>b.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,3);
  return <section className="kmr-editor" data-theme={theme} data-appearance={style}>
    <div className="kmr-tools">
      <strong>{outfit?t("桌面伙伴","Companions"):weekly?t("本机周报","Local weekly report"):t("分享中心","Share Center")}</strong>
      {preview && !!preview.templates.length && <>
        <select className="select" aria-label={t("模板","Template")} value={preview.id} onChange={e=>change({id:e.target.value,palette:choice.palette})}>
          {preview.templates.map(x=><option key={x.id} value={x.id}>{x.group} · {x.label}</option>)}
        </select>
        <select className="select" aria-label={t("配色","Palette")} value={choice.palette||theme} onChange={e=>change({...choice,palette:e.target.value})}>
          {["ocean","cyber","matcha","amber","sakura"].map((c,i)=><option key={c} value={c}>{data.en?c:["深海极客","赛博霓虹","森系抹茶","暖阳琥珀","樱花物语"][i]}</option>)}
        </select></>}
      {native && !afterSave && <button className="btn" onClick={()=>void emitTo("main","week-hide","hide")}>{t("紧急隐藏","Hide now")}</button>}
      {weekly && <button className="btn" onClick={()=>{generation.current++;void emitTo("main","week-dismiss")}}>{t("关闭","Close")}</button>}
    </div>
    {preview && <div className="kmr-workspace">
      <div className="kmr-print">
        {preview.png && <button className="kmr-image" aria-pressed={zoom} aria-label={t("缩放预览","Zoom preview")} onClick={()=>setZoom(!zoom)}>
          <img src={preview.png} className={zoom?"large":""} alt={preview.alt}/></button>}
        {preview.off && <p>{preview.off}</p>}
        {preview.id==="buddy"&&!preview.png && <button className="btn" onClick={()=>void emitTo("main","share-closet")}>{t("打开衣橱","Open wardrobe")}</button>}
        {outfit && <><strong>{preview.alt} · {outfit.count.toLocaleString()}</strong><p>{outfit.detail}</p>
          <div className="kmr-tools"><button className="btn" onClick={()=>wear(outfit.signature)}>{t("专属造型","Signature")}</button>
            <button className="btn" onClick={()=>wear({...outfit.gear,hat:"none",eyes:"none",neck:"none"})}>{t("卸下配饰","Remove accessories")}</button></div>
          <div className="kmr-tools">
            <select aria-label={t("造型","Look")} className="select" value={look} onChange={e=>pose(e.target.value)}>
              <option value="plain">{t("原貌","Original")}</option><option value="styled">{t("招牌装扮","Signature")}</option><option value="outline">{t("剪影","Silhouette")}</option>
            </select>
            <button className="btn" onClick={()=>expand(!album)}>{album?t("分页","Pages"):t("全部伙伴","Album")}</button>
            {!album&&<><button className="btn" disabled={!page} onClick={()=>setPage(p=>p-1)}>{t("上一页","Previous")}</button>
              <button className="btn" disabled={(page+1)*8>=(matches?.length||0)} onClick={()=>setPage(p=>p+1)}>{t("下一页","Next")}</button></>}
          </div>
          <div className="kmr-album">{(album?matches:matches?.slice(page*8,page*8+8))?.map(b=>
            <button className="btn" key={b.id} title={b.label} aria-label={b.label} aria-pressed={b.id===outfit.gear.id} onClick={()=>wear(lookFor(schedule,b.id))}><CompanionIcon keyName={b.id} variant={look}/><small>{b.id}</small></button>)}</div>
          </>}
      </div>
      <div className="kmr-options">
        {outfit ? <>
          <input type="search" className="select" value={query} placeholder={t("搜索键帽或伙伴","Search key or companion")} aria-label={t("搜索伙伴","Find companion")} onChange={e=>{search(e.target.value);setPage(0)}}/>
          <select className="select" value={group} aria-label={t("分类","Filter")} onChange={e=>{filter(e.target.value);setPage(0)}}>
            <option value="">{t("全部伙伴","All companions")} · {outfit.roles.length}</option>
            {[...new Set(outfit.roles.map(r=>r.group))].map(g=><option key={g} value={g}>{g}</option>)}
          </select>
          {!!recommendations?.length && <div className="kmr-tools"><small>{t("最近常用","Recently used")}</small>
            {recommendations.map(r=><button key={r.id} className="btn" onClick={()=>wear(lookFor(schedule,r.id))}>{r.id}</button>)}</div>}
          <select className="select" size={5} aria-label={t("伙伴","Companion")} value={outfit.gear.id} onChange={e=>wear(lookFor(schedule,e.target.value))}>
            {matches?.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select>
          {!matches?.length && <small>{t("没有匹配的伙伴","No matches")}</small>}
          {outfit.options.map(o=><label key={o.id}>{o.label}
            <select className="select" value={outfit.gear[o.id as keyof Gear]} onChange={e=>wear({...outfit.gear,[o.id]:["tone","finish"].includes(o.id)?Number(e.target.value):e.target.value})}>
              {o.items.map(v=><option disabled={v.disabled} value={v.id} key={v.id}>{v.label}</option>)}
            </select></label>)}
          <button className="btn" onClick={()=>native?void invoke("open_crusher").catch(()=>notice(t("游戏无法打开","Game unavailable"))):window.open("/worry-crusher/index.html","_blank","noopener")}>{t("烦恼粉碎机","Worry Crusher")}</button>
          <label><input type="checkbox" checked={gameLink} onChange={e=>toggleGame(true,e.target.checked)}/>{t("游戏联动","Game integration")}</label>
          <label><input type="checkbox" checked={gameInvite} onChange={e=>toggleGame(false,e.target.checked)}/>{t("摸头邀玩","Invite to play")}</label>
        </>:<>
          <strong>{t("选择分享内容","Choose content")}</strong>
          {toggles}
          {preview.ties.length>1 && <select aria-label={t("并列第一","Top key")} className="select" value={choice.key??0} onChange={e=>change({...choice,key:Number(e.target.value)})}>
            {preview.ties.map((k,i)=><option key={i} value={i}>{k}</option>)}</select>}
          {preview.id==="badge" && <select aria-label={t("背景","Background")} className="select" value={choice.style??"night"} onChange={e=>change({...choice,style:e.target.value})}>
            <option value="night">{t("深色","Dark")}</option><option value="paper">{t("浅色","Light")}</option><option value="theme">{t("主题色","Theme")}</option></select>}
          {preview.medals.map(m=>{
            const id=Number(m.id),active=preview.marks.includes(id);
            return <label key={id}><input type={preview.limit===1?"radio":"checkbox"} checked={active} disabled={!active&&preview.limit>1&&preview.marks.length>=preview.limit} onChange={()=>change({...choice,marks:preview.limit===1?[id]:active?preview.marks.filter(x=>x!==id):[...preview.marks,id]})}/>{m.label}</label>
          })}
        </>}
      </div>
    </div>}
    <div className="kmr-tools">
      <span role="status">{message||(!outfit&&t("仅在本机生成，不会自动发送","Created locally. Nothing is sent."))}</span>
      {outfit?<><button className="btn btn-primary" disabled={busy||!schedule||schedule.damaged} onClick={()=>void saveLook()}>{schedule?t("保存这位的穿搭","Save this outfit"):t("保存搭配","Save outfit")}</button>
        {schedule&&<button className="btn" disabled={busy||schedule.damaged} onClick={()=>void saveLook(true)}>{t("设为固定伙伴","Set fixed buddy")}</button>}
        <button className="btn" onClick={openCard}>{t("伙伴名片","Companion card")}</button></>:<>
        <button className="btn btn-primary" disabled={!preview?.png||busy} onClick={()=>void output(true)}>{t("复制图片","Copy image")}</button>
        <button className="btn" disabled={!preview?.png||busy} onClick={()=>void output(false)}>{t("保存 PNG","Save PNG")}</button></>}
      <button className="btn" onClick={reset}>{t("恢复默认","Reset")}</button>
    </div>
  </section>;
}
