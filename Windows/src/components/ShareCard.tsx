import { invoke } from "@tauri-apps/api/core";
import { emitTo } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { enableFloatingAfterOutfitSave, validateCompanionGear } from "./Floating";
import { actionDates, markAction, savedOutfit } from "../utils/medalActions";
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
    (g) => g.membership.id === (friends.activeGroupId ?? friends.workspace.groups[0]?.membership.id),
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
  const week = recap ?? challenge?.recaps?.[0];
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
  let outfit,
    gameInvite = false,
    gameLink = true,
    suggestions = true;
  try {
    outfit = JSON.parse(localStorage.getItem("buddy.v1") ?? "null")?.gear;
    gameInvite = localStorage.getItem("worryCrusher.invite") === "on";
    gameLink = localStorage.getItem("worryCrusher.link") !== "off";
    suggestions = localStorage.getItem("buddy.suggestions.v1") !== "false";
  } catch {
    /* The editor can run without saved preferences. */
  }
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
    localDays: dates.slice(-7).map((id) => day(id, localDays[id])),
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
    tracking:
      snap.status === "active" &&
      !(
        settings.goals?.handCarePressCap && (localDays[today]?.presses ?? 0) >= settings.goals.handCarePressCap
      ),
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
function identity({ snapshot, friends }: Options) {
  const { group, challenge, offline } = context(friends);
  return JSON.stringify([
    snapshot.today,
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

async function weekFields(from:string,to:string,en:boolean,history?:number): Promise<WeekCard> {
  const snap=await invoke<{today:string; history:number; days:Record<string,Record<string,number>>}>("privacy_request",{
    request:{action:"read",page:"week",rangeStart:from,rangeEnd:to,totalsOnly:true}
  });
  const end=shiftDay(from,6);
  if (monday(from)!==from || to!==(end<snap.today?end:snap.today) || (history!=null && history!==snap.history)) throw Error("Range changed");
  const rows=Object.values(snap.days);
  if (!rows.length) throw Error("No records");
  const totals:WeekCard["totals"]={};
  for (const field of ["keys","clicks","meters","notches"]) {
    const values=rows.map(row=>row[field]).filter(Number.isFinite);
    if (values.length) totals[field]={value:values.reduce((a,b)=>a+b,0),days:values.length};
  }
  return {template:"localWeek",en,from,to,days:rows.length,partial:rows.length!==7||to===snap.today,totals};
}

export async function shareWeek(snapshot:DashboardSnapshot,from:string,to:string) {
  const id=++weekGeneration;
  const data=await weekFields(from,to,resolveLang(snapshot.settings.language)==="en",snapshot.historyRevision);
  if (id===weekGeneration) await present({snapshot,close:()=>{}},data);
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
let request: { today:string; history?:number; data: Projection; version: string; withGroup: boolean; appearance: string } | undefined;
let installed: Promise<unknown> | undefined;

// Target the editor only. Nothing is encoded in URLs, persisted to disk or broadcast to floating.
async function present(options: Options, week?:WeekCard) {
  if (!week) weekGeneration++;
  const session = {today:options.snapshot.today,history:options.snapshot.historyRevision,data: week ?? projection(options), version: identity(options), withGroup: !!options.friends, appearance: appearance(options.snapshot)};
  request = session;
  const main = getCurrentWebviewWindow();
  installed ??= Promise.all([
    main.listen<Pick<WeekCard,"from"|"to"|"totals">&{nonce:string}>("week-validate",async ({payload:q})=>{
      const active=request;
      const data=active?.data;
      if (!active || !data || data.template!=="localWeek" || !("totals" in data) || !/^[a-f0-9-]{36}$/.test(q.nonce)) return;
      let ok=false;
      try {
        // Allow ordinary increments on an unfinished day to leave the preview
        // frozen. A replacement, day change, lock or wipe invalidates it.
        const meta=await invoke<{today:string;history:number}>("privacy_request",{request:{action:"read",page:"week"}});
        const current=data.to===meta.today?data:await weekFields(data.from,data.to,data.en,active.history);
        ok=request===active && meta.today===active.today && active.history===meta.history &&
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
  useEffect(() => {
    let active = true;
    const current = getCurrentWebviewWindow();
    const ready = () => emitTo("main", "share-ready");
    const listeners = Promise.all([
      current.listen<{ data: Projection; appearance: string }>("share-data", ({payload}) => {
        if (active) { setData(payload.data); setChrome(payload.appearance); }
      }),
      current.listen<string>("share-appearance", ({payload}) => { if(active) setChrome(payload); }),
      current.listen("share-refresh", () => { if(active) void ready(); }),
    ]);
    void listeners.then(() => { if(active) void ready(); }).catch(() => setFailed(true));
    return () => { active = false; void listeners.then(xs => xs.forEach(stop => stop())); };
  }, []);
  if (failed) return <p role="alert">无法打开分享中心 · Unable to open Share Center</p>;
  return data ? <Studio data={data} chrome={chrome} /> : <progress />;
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
    <Studio data={data} chrome={appearance(props.snapshot)} afterSave={() => setData(projection(latest.current))}
      openCard={() => {void present({...latest.current,template:"buddy"}).catch(()=>setFailed(true));}} />
  </section>;
}

function Studio({data,chrome,afterSave,openCard}:{data:Projection;chrome:string;afterSave?:()=>void;openCard?:()=>void}) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<ReturnType<typeof mountKMRStudio> | null>(null);
  const saved = useRef(false);
  const actions = useRef({afterSave, openCard});
  actions.current = {afterSave,openCard};
  const [css, setCss] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    import("../studio/loader")
      .then((module) => {
        if (alive) setCss(module.css);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  useLayoutEffect(() => {
    if (!css || !host.current) return;
    const element = host.current;
    const root = element.shadowRoot ?? element.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css + "\n#detail,#view{height:100%;max-height:100%}");
    root.adoptedStyleSheets = [sheet];
    const text = (zh: string, en: string) => (data.en ? en : zh);
    const editor = mountKMRStudio(root, {...data,platform:native?"win":undefined}, async (action, png, extra) => {
      if (data.template==="localWeek" && "totals" in data) {
        if (action==="hide" || action==="hideShortcut") return void emitTo("main","week-hide",action);
        if (action==="close") return void emitTo("main","week-dismiss");
        if (!["save","copy"].includes(action) || !png?.startsWith("data:image/png;base64,")) return;
        const selection=()=>Array.from(root.querySelectorAll<HTMLInputElement>("input:checked")).map(x=>x.value).join(",");
        const approved=selection();
        if (!approved || !await verifyWeek(data) || instance.current!==editor || !element.isConnected || selection()!==approved) {
          editor.feedback(text("预览已失效，请重新打开。","Preview expired. Reopen the report.")); return;
        }
      }
      if (data.template === "closet" && action === "playCrusher") {
        if (!native) { window.open("/worry-crusher/index.html", "worry-crusher"); return; }
        try { await invoke("open_crusher"); }
        catch { instance.current?.feedback(text("无法打开小游戏，请重试。", "Could not open the game. Please retry.")); }
        return;
      }
      if (data.template === "closet" && (action === "gameLink" || action === "gameInvite") && (png === "on" || png === "off")) {
        localStorage.setItem(action === "gameLink" ? "worryCrusher.link" : "worryCrusher.invite", png);
        return;
      }
      if (action === "openCloset") return void emitTo("main", "share-closet");
      if (action === "openCard") return actions.current.openCard?.();
      if (action === "viewBuddy" && "outfit" in data && data.outfit) { markAction(42, data.today); return; }
      if (!png?.startsWith("data:image/png;base64,")) return;
      try {
        if (action === "outfit" && extra && "today" in data) {
          const parsed = JSON.parse(extra) as {
            gear?: unknown;
            hello?: unknown;
            joy?: unknown;
            legend?: unknown;
          };
          const validGear = validateCompanionGear(parsed?.gear);
          if (!validGear) throw new Error("Invalid outfit gear");
          const { hello, joy, legend } = parsed;
          localStorage.setItem("buddy.v1", JSON.stringify({ gear: validGear, hello, joy, legend, png }));
          savedOutfit(validGear, data.today);
          window.dispatchEvent(new Event("kmr-outfit"));
          await enableFloatingAfterOutfitSave();
          saved.current = true;
          actions.current.afterSave?.();
        } else if (action === "copy") {
          const bytes = Uint8Array.from(atob(png.split(",")[1]), (c) => c.charCodeAt(0));
          const blob = new Blob([bytes], { type: "image/png" });
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          editor.feedback(text("已复制图片", "Image copied"));
        } else if (action === "save") {
          const a = document.createElement("a");
          a.href = png;
          a.download = "KeyMouseRank.png";
          root.append(a);
          a.click();
          a.remove();
          editor.feedback(text("已请求保存 PNG", "PNG download requested"));
        }
      } catch {
        editor.feedback(
          action === "copy"
            ? text("复制失败，请保存 PNG", "Copy failed. Save the PNG instead.")
            : text("无法保存，请重试", "Could not save. Please retry."),
        );
      }
    });
    instance.current = editor;
    if (saved.current) {
      saved.current = false;
      editor.feedback(text("搭配已保存，侧栏形象已更新", "Outfit saved. Sidebar updated."));
    }
    const observer = new ResizeObserver(() => window.dispatchEvent(new Event("resize")));
    observer.observe(element);
    return () => { instance.current = null; observer.disconnect(); editor.dispose(); };
  }, [data, css]);
  useLayoutEffect(() => {
    instance.current?.command("appearance", chrome);
  }, [chrome, data, css]);
  if (failed) return <p role="alert">{data.en ? "Could not load editor" : "无法加载编辑器"}</p>;
  return <div ref={host} style={{height: "100%", width: "100%"}} />;
}
