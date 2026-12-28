import { Privacy, type PrivacyAction, type PrivacyOptions } from "./components/Privacy";
import { requiresReview } from "./components/privacyRequest";
import { usePrivacy, PrivacyCover, PauseOptions } from "./usePrivacy";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { Journey } from "./components/Journey";
import { CompanionDisplayControl, useCompanionPortrait } from "./components/Floating";
import { Companions } from "./components/Rotation";
import { cursorMeters } from "./utils/metrics";
import { FirstWeekNotice } from "./components/InputCheck";
import { appVersion } from "./utils/version";
import { InsightView, insightLabels, type InsightTab } from "./components/InsightView";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, listenActivityTick, listenFriendsUpdated } from "./api";
import type { DashboardSnapshot, FriendsStateSnapshot, GroupInvitation, ShortcutDef } from "./types";
import { formatDayLabel } from "./utils/metrics";
import {
  APPEARANCE_OPTIONS,
  getThemeMeta,
  MACOS_THEMES,
  normalizeAppearanceId,
  normalizeThemeId,
  type AppearanceId,
  type ThemeId,
} from "./utils/themes";
import { resolveLang, t } from "./i18n";
import { TodayView } from "./components/TodayView";
import { RhythmView } from "./components/RhythmView";
import { HistoryView, type HistoryPosition } from "./components/HistoryView";
import { FriendsView } from "./components/FriendsView";
import { actionDates, confirmedResults } from "./utils/medalActions";
import { journey } from "./utils/journey";
import { checkShare, ShareCard, shareWeek, closeWeek } from "./components/ShareCard";
import { AnnualReportView, type ReportScope } from "./components/AnnualReportView";
import { AtlasView } from "./components/AtlasView";
import { SettingsView } from "./components/SettingsView";

type Tab = "today" | "rhythm" | "history" | "annual" | "atlas" | "friends" | "journey" | "closet" | "settings";

function NavIcon({ tab }: { tab: Tab | "board" | "tasks" | "apps" | "center" | "back" | "hide" | "pause" | "resume" }) {
  const common = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (tab) {
    case "board": return <svg {...common}><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.2M10 9h.2M14 9h.2M18 9h.2M6 12h.2M10 12h.2M14 12h.2M18 12h.2M8 15h8"/></svg>;
    case "tasks": return <svg {...common}><path d="M9 2h6m-3 0v3m6 2 2-2m-8 4v5m8-1a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z"/></svg>;
    case "apps": return <svg {...common}><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>;
    case "center": return <svg {...common}><path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6L12 2ZM8 12l3 3 5-6"/></svg>;
    case "back": return <svg {...common}><path d="M20 12H4m7-7-7 7 7 7"/></svg>;
    case "hide": return <svg {...common}><path d="M3 3l18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q7 10 15 5m-8-7q-2 5 5 5"/></svg>;
    case "pause": return <svg {...common}><path d="M8 5v14M16 5v14"/></svg>;
    case "resume": return <svg {...common}><path d="M6 4l13 8-13 8z"/></svg>;
    case "today":
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10" />
        </svg>
      );
    case "rhythm":
      return (
        <svg {...common}>
          <path d="M2 12h3l3-7 4 14 3-7h7" />
        </svg>
      );
    case "history":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "annual":
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="M7 16v-4M12 16V8M17 16v-6" />
        </svg>
      );
    case "atlas":
      return (
        <svg {...common}>
          <path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4" />
          <path d="M6 3h12v6a6 6 0 0 1-12 0V3zM12 15v6M8 21h8" />
        </svg>
      );
    case "friends":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "closet":
      return <svg {...common} aria-hidden="true">
        <ellipse cx="4.5" cy="10" rx="1.8" ry="2.5" transform="rotate(-25 4.5 10)"/>
        <ellipse cx="9" cy="5.5" rx="1.7" ry="2.6"/>
        <ellipse cx="15" cy="5.5" rx="1.7" ry="2.6"/>
        <ellipse cx="19.5" cy="10" rx="1.8" ry="2.5" transform="rotate(25 19.5 10)"/>
        <path d="M12 11c-2.4 0-3.2 1.9-5.5 4.5C4 18.4 6 22 9 21l3-.8 3 .8c3 1 5-2.6 2.5-5.5C15.2 12.9 14.4 11 12 11Z"/>
      </svg>;
    case "journey":
      return (
        <svg {...common}>
          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <polyline points="16 6 12 2 8 6" />
          <line x1="12" y1="2" x2="12" y2="15" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

export function App() {
  const [studio,setStudio] = useState<{template:string;selected?:string[]}|null>(null);
  const [dayDetail,setDayDetail] = useState<string|null>(null);
  const [insight,setInsight] = useState<{entry:InsightTab;initialDays:number}|null>(null);
  const [tab, selectTab] = useState<Tab>("today");
  const [route, setRoute] = useState<PrivacyOptions | null>(null);
  const [taskTabs,setTaskTabs]=useState<HTMLDivElement|null>(null);
  const [navigationID, nextNavigation] = useState(0);
  const [reportScope,setReportScope]=useState<ReportScope>({period:"year",mergeExternal:true});
  const [visibleTool,showTool] = useState<PrivacyOptions["page"]>();
  const [hasToolParent,setToolParent]=useState(false);
  const [taskView,setTaskView]=useState<PrivacyAction["taskView"]>();
  function setVisibleTool(page?:PrivacyOptions["page"],nested=false,view?:PrivacyAction["taskView"]){
    showTool(page);
    setToolParent(nested);
    setTaskView(view);
  }
  type Origin={tab:Tab;route:PrivacyOptions|null;id?:string;scroll:number;group?:string};
  const stack=useRef<Origin[]>([]);
  const restore=useRef(0);
  const [historyPosition, setHistoryPosition] = useState<HistoryPosition>({});
  const clearGeneration=useRef<number>();
  function rememberSource() {
    restore.current++;
    const id=(document.activeElement as HTMLElement)?.dataset.origin;
    stack.current.push({tab,route,id,scroll:document.querySelector(".content-scroll")?.scrollTop||0,
      group:tab==="friends"?friends?.activeGroupId??undefined:undefined});
  }
  const [homeVersion, rebuildHome] = useState(0);
  const [returnFocus, setReturnFocus] = useState<string>();
  function setTab(next:Tab) {
    if(next!=="closet")setCompanionIntent(prev=>prev.target==="closet"?prev:{target:"closet",id:prev.id});
    setHistoryPosition({});
    restore.current++;stack.current=[];setVisibleTool(undefined);
    setRoute(null);
    setReturnFocus(undefined);
    setDayDetail(null);
    setInsight(null);
    selectTab(next);
    document.querySelector(".content-scroll")?.scrollTo(0,0);
  }
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  useLayoutEffect(()=>{
    if (clearGeneration.current!==snapshot?.clearGeneration) {
      clearGeneration.current=snapshot?.clearGeneration;
      setHistoryPosition({});
      // An invalidated journal must not leave a shortcut back to a stale detail.
      if (stack.current.some(o=>o.tab==="history")) setTab("history");
    }
  },[snapshot?.clearGeneration]);
  const [companionIntent,setCompanionIntent]=useState({target:"closet",id:0});
  const [friends, setFriends] = useState<FriendsStateSnapshot | null>(null);
  const [catalog, setCatalog] = useState<ShortcutDef[]>([]);
  const [pendingInvite, setPendingInvite] = useState<GroupInvitation | null>(null);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const guard = usePrivacy(() => {
    setStudio(null);
    setPendingInvite(null);
    setThemeMenuOpen(false);
    rebuildHome(value=>value+1);
    setTab("today");
  }, (page,id) => {
    setTab(page==="weekly"?"annual":"today");
    if(page==="weekly")stack.current=[{tab:"annual",route:null,scroll:0}];
    openPrivacy(page??"center",id,false);
  });
  const companionBlocked=!guard.state || guard.state.protected || guard.error || guard.state.wipePending!=null ||
    !!guard.state.fault && !["preview","permission"].includes(guard.state.fault);
  const portrait = useCompanionPortrait(snapshot?.historyRevision,companionBlocked,snapshot?.today);
  const openPrivacy = (page: PrivacyOptions["page"], id?: string, remember=true) => {
    setInsight(null); setDayDetail(null); setStudio(null);
    if(remember)rememberSource();setVisibleTool(page);setReturnFocus(undefined);
    // A nested detail may still have the same parent route. Explicit sidebar
    // navigation starts that route again, unlike theme or snapshot updates.
    nextNavigation(value=>value+1);
    setRoute({page,id});
    document.querySelector(".content-scroll")?.scrollTo(0,0);
  };
  function isValidCompletionDay(day: string, today?: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !today || day > today) return false;
    const [y, m, d] = day.split("-").map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d));
    return parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d;
  }
  function privacyAction(req: PrivacyAction) {
    switch (req.action) {
      case "weekClose": closeWeek();break;
      case "weekShare":
        if (snapshot && visibleTool==="weekly" && !guard.state?.protected && req.from && req.to && req.history===snapshot.historyRevision && req.revision!=null) {
          return shareWeek(snapshot,req.from,req.to,req.revision);
        }
        return Promise.reject(new Error("Invalid range"));
      case "header": setVisibleTool(req.page,req.nested,req.taskView);break;
      case "navigate":
        if (req.page === "tasks" && (req.from !== undefined || req.to !== undefined)) {
          if (typeof req.from !== "string" || req.from !== req.to || !isValidCompletionDay(req.from, snapshot?.today)) {
            return;
          }
          nextNavigation(v=>v+1);rememberSource();
          setVisibleTool("tasks");
          setReturnFocus(req.focus);
          // A day drill-down cannot inherit a receipt or reopen a prior selection.
          setRoute({ page: "tasks", from: req.from, to: req.from });
          document.querySelector(".content-scroll")?.scrollTo(0, 0);
          break;
        }
        nextNavigation(v=>v+1);rememberSource();setVisibleTool(req.page);
        setReturnFocus(req.focus);
        setRoute({page:req.page ?? "center",id:req.id,metric:req.metric,from:req.from,to:req.to});
        document.querySelector(".content-scroll")?.scrollTo(0,0);
        break;
      case "hide": void guard.run("hide"); break;
      case "pause": guard.pause(); break;
      case "reset": setTab("today"); break;
      case "back": {
        const origin=stack.current.pop();
        if(!origin)return;
        const valid=!origin.group||friends?.activeGroupId===origin.group;
        const mark=++restore.current;
        selectTab(origin.tab);
        setRoute(origin.route);
        setVisibleTool(origin.route?.page);
        nextNavigation(v=>v+1);
        const deadline=performance.now()+1000;
        const restoreSource=()=>{
          if(mark!==restore.current)return;
          const scroller=document.querySelector(".content-scroll");
          if(!scroller||document.querySelector("dialog[open]"))return;
          if(document.activeElement!==document.body&&document.activeElement?.isConnected)return;
          if(scroller.querySelector("[aria-busy=true]")&&performance.now()<deadline){
            requestAnimationFrame(restoreSource);return;
          }
          if(valid)scroller?.scrollTo(0,origin.scroll);
          const control=valid&&origin.id?scroller?.querySelector<HTMLElement>(`[data-origin="${CSS.escape(origin.id)}"]`):null;
          (control?.getClientRects().length?control:document.querySelector<HTMLElement>(".topbar-title"))?.focus({preventScroll:true});
        };
        requestAnimationFrame(restoreSource);
        break;
      }
      case "settings": case "friends": setTab(req.action); break;
    }
  }
  const back=()=>{
    if(!window.dispatchEvent(new Event("kmr-tool-back",{cancelable:true})))return;
    privacyAction({action:"back"});
  };
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||guard.state?.protected||document.querySelector("dialog[open]")||
         e.isComposing||e.repeat||insight||dayDetail)return;
      if(e.key!=="Escape"&&e.key!=="BrowserBack"&&!(e.altKey&&e.key==="ArrowLeft"))return;
      if(themeMenuOpen){setThemeMenuOpen(false);return}
      if((e.target as HTMLElement)?.matches?.("input,textarea,select,[contenteditable]"))return;
      if(route||stack.current.length){e.preventDefault();back()}
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[route,guard.state?.protected,themeMenuOpen,insight,dayDetail,friends?.activeGroupId]);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const prevSedentaryRef = useRef(false);
  const [floatingEnabled, setFloatingEnabled] = useState(false);
  const [medalActionRev, setMedalActionRev] = useState(0);
  const progressRef = useRef<{
    rev: number | undefined;
    level: number;
    count: number;
    actionsKey: string;
    checkedAt: number;
  } | null>(null);

  useEffect(() => {
    const active = Boolean(snapshot?.sedentaryBannerActive);
    if (active && !prevSedentaryRef.current) {
      const currentLang = resolveLang(snapshot?.settings.language);
      const cap = snapshot?.settings.goals?.sedentaryMinutesCap ?? 50;
      const body = t(
        `连续输入已达 ${cap} 分钟，起身喝口水、活动一下手腕吧。`,
        `Continuous activity reached ${cap} min — stretch your wrists and grab some water.`,
        currentLang
      );
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification(t("护手轻提醒", "Hand-Care Break", currentLang), { body });
      }
    }
    prevSedentaryRef.current = active;
  }, [snapshot?.sedentaryBannerActive, snapshot?.settings.goals?.sedentaryMinutesCap, snapshot?.settings.language]);

  useEffect(() => {
    let active = true;
    let request=0;
    const refreshSnapshot = async () => {
      const sequence=++request;
      try {
        const next = await api.getSnapshot();
        if (active && sequence===request) setSnapshot(next);
      } catch {
        // Ignore transient ticks during shutdown
      }
    };

    void (async () => {
      const [snap, fr, cat, inv] = await Promise.all([
        api.getSnapshot(),
        api.friendsSnapshot(),
        api.getShortcutCatalog(),
        api.consumePendingInvite(),
      ]);
      if (!active) return;
      setSnapshot(existing=>existing??snap);
      setFriends(fr);
      setCatalog(cat);
      if (inv) {
        setPendingInvite(inv);
        setTab("friends");
      }
    })();

    let unlisten: (() => void) | undefined;
    // Native ticks also drive break reminders and the companion's celebration.
    // Keep them live while hidden, and suspend only the extra visual polling.
    void listenActivityTick(refreshSnapshot).then((fn) => {
      if(active) unlisten=fn; else fn();
    });

    let unlistenFriends: (() => void) | undefined;
    void listenFriendsUpdated(async () => {
      try {
        const next = await api.friendsSnapshot();
        if (active) setFriends(next);
      } catch {
        // Ignore transient sync fetch errors
      }
    }).then((fn) => {
      if(active) unlistenFriends=fn; else fn();
    });

    let intervalId: number | undefined;
    const updatePolling = () => {
      window.clearInterval(intervalId);
      intervalId = undefined;
      if (!document.hidden) intervalId = window.setInterval(refreshSnapshot, 1500);
    };
    updatePolling();
    document.addEventListener("visibilitychange", updatePolling);
    window.addEventListener("focus", refreshSnapshot);

    return () => {
      active = false;
      unlisten?.();
      unlistenFriends?.();
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", updatePolling);
      window.removeEventListener("focus", refreshSnapshot);
    };
  }, []);

  useEffect(() => {
    const closeMenu = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", closeMenu);
    return () => window.removeEventListener("mousedown", closeMenu);
  }, []);

  const themeId = normalizeThemeId(snapshot?.settings.theme);
  const appearanceId = normalizeAppearanceId(snapshot?.settings.appearance);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeId);
    document.documentElement.setAttribute("data-appearance", appearanceId);
  }, [themeId, appearanceId]);

  useEffect(() => {
    let active = true;
    const openTarget = (target:string) => {
      setTab("closet");
      setCompanionIntent(prev=>({target,id:prev.id+1}));
    };
    const open = () => openTarget("closet");
    window.addEventListener("kmr-closet", open);
    let unlisten: (() => void) | undefined;
    if ("__TAURI_INTERNALS__" in window) {
      void getCurrentWebviewWindow()
        .listen<string>("floating-open-closet", ({payload})=>openTarget(payload||"closet"))
        .then((fn) => {
          if (active) unlisten = fn;
          else fn();
        });
    }
    return () => {
      active = false;
      window.removeEventListener("kmr-closet", open);
      unlisten?.();
    };
  }, []);
  useEffect(() => {
    if (snapshot && friends) {
      checkShare(snapshot, friends);
      confirmedResults(friends, snapshot.today);
    }
  }, [snapshot, friends]);
  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) return;
    let active = true;
    let unlisten: (() => void) | undefined;
    void invoke<{ enabled?: boolean }>("floating_options", { action: "get" })
      .then((opts) => {
        if (active) setFloatingEnabled(Boolean(opts?.enabled));
      })
      .catch(() => {});
    void getCurrentWebviewWindow()
      .listen<{ enabled?: boolean }>("floating-settings", (e) => {
        if (active) setFloatingEnabled(Boolean(e.payload?.enabled));
      })
      .then((fn) => {
        if (active) unlisten = fn;
        else fn();
      });
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.includes("medal")) {
        setMedalActionRev((v) => v + 1);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      unlisten?.();
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  useEffect(() => {
    if (!floatingEnabled || guard.state?.protected) {
      progressRef.current = null;
      return;
    }
    if (!snapshot || snapshot.storageWarning || !("__TAURI_INTERNALS__" in window)) return;
    const actions = actionDates();
    const actionsKey = JSON.stringify(actions);
    const prev = progressRef.current;
    const now = Date.now();
    const reset = !prev || prev.rev !== snapshot.historyRevision;
    const actionsChanged = !prev || actionsKey !== prev.actionsKey;
    const due = snapshot.status === "active" && prev !== null && now - prev.checkedAt >= 60_000;
    if (!reset && !actionsChanged && !due) return;

    const { level, earned } = journey(snapshot.localDays, snapshot.today, actions);
    const count = Object.keys(earned).length;
    progressRef.current = {
      rev: snapshot.historyRevision,
      level,
      count,
      actionsKey,
      checkedAt: now,
    };
    if (!prev || reset) return;
    if (level > prev.level || count > prev.count) {
      void invoke("floating_options", { action: "celebrate" }).catch(() => {});
    }
  }, [floatingEnabled, snapshot, friends, medalActionRev]);
  if (!snapshot || !friends) {
    return <div style={{ padding: 32, color: "var(--text-muted)" }}>正在加载键鼠趣味榜…</div>;
  }


  const activeTheme = getThemeMeta(themeId);
  const lang = resolveLang(snapshot.settings.language);
  const en = lang === "en";
  const tool=visibleTool ?? route?.page;
  const toolTitles:Partial<Record<PrivacyOptions["page"],string>>={
    board:t("键帽风云榜","Key charts",lang),weekly:t("个人周报","Weekly report",lang),changes:t("应用变化分析","App changes",lang),
    keyWeek:t("键帽详情","Key details",lang),distribution:t("按键的应用分布","Key by app",lang),changeDay:t("变化详情","Change details",lang),
    tasks:t("键鼠秒表","Stopwatch",lang),apps:t("应用统计","App statistics",lang),
    receipt:taskView==="compare"?t("结算单对比","Compare receipts",lang):
      taskView==="history"?t("任务记录","Task history",lang):t("任务结算单","Task receipt",lang),
    detail:t("应用详情","App details",lang),reverse:t("操作分布","Distribution",lang),compare:t("对比与趋势","Compare & trends",lang),
    local:t("本机数据","Local data",lang),access:t("应用权限","App permissions",lang)
  };
  const dark = appearanceId === "dark" || (appearanceId === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (!guard.state) return <div role="status" style={{padding:30}}>
    {guard.error ? t("隐私状态无法核对","Privacy unavailable",lang) : t("正在核对隐私保护…","Checking privacy…",lang)}
    {guard.error && <button className="btn" onClick={()=>void guard.run("read")}>{t("重试","Retry",lang)}</button>}
  </div>;
  if (guard.state.protected) return <PrivacyCover guard={guard} en={en} total={snapshot.current.presses}/>;
  const statusText =
    snapshot.status === "active"
      ? t("统计中", "Active", lang)
      : snapshot.status === "unavailable"
        ? t("暂不可用", "Unavailable", lang)
        : t("已暂停", "Paused", lang);

  const activeMinutes = Object.values(snapshot.current.rhythm ?? {}).reduce(
    (sum, b) => sum + (b.activeMinutes ?? 0),
    0
  );
  const focusProgress = Math.min(1, activeMinutes / 240);
  const circumference = 2 * Math.PI * 14;
  const unlockedShortcuts = Object.keys(snapshot.unlockedShortcuts).length;
  const totalShortcuts = catalog.length || 85;


  const applyThemeChange = async (nextTheme?: ThemeId, nextAppearance?: AppearanceId) => {
    const s = snapshot.settings;
    const updated = await api.updateSettings({
      deviceLabel: s.deviceLabel,
      countsShortcuts: s.countsShortcuts,
      autostart: s.autostart,
      theme: nextTheme ?? themeId,
      appearance: nextAppearance ?? appearanceId,
      serviceMode: s.serviceMode,
      customEndpoint: s.customEndpoint,
    });
    setSnapshot(updated);
  };

  const entries: Partial<Record<Tab, InsightTab[]>> = {
    today: ["profile"],
    annual: ["profile"],
    history: ["compare"],
    atlas: ["records", "practice"],
    settings: ["devices"],
  };
  const labels = insightLabels((zh, en) => t(zh, en, lang));
  const tabTitles: Record<Tab, string> = {
    today: t("今日概览", "Today", lang),
    rhythm: t("使用节奏", "Rhythm", lang),
    history: t("历史趋势", "History", lang),
    annual: t("周期报告", "Reports", lang),
    atlas: t("图鉴成就", "Atlas", lang),
    friends: t("好友榜", "Friends", lang),
    closet: t("桌面伙伴", "Companions", lang),
    journey: t("成长与徽章", "Growth & medals", lang),
    settings: t("设置", "Settings", lang),
  };

  const section=route?(tool==="tasks"||tool==="receipt"?"tasks":
    ["center","access","local","sharing"].includes(tool??route.page)?"center":"rhythm"):
    ["rhythm","history","annual"].includes(tab)?"rhythm":["closet","atlas","journey"].includes(tab)?"closet":tab;
  const titles={...tabTitles,rhythm:t("统计洞察","Insights",lang),closet:t("伙伴与收藏","Companions & collection",lang),
    tasks:t("键鼠秒表","Stopwatch",lang),center:t("隐私中心","Privacy center",lang)};
  const groups=[
    [t("工作与数据","Work & data",lang),["today","rhythm","tasks"]],
    [t("趣味与社交","Fun & social",lang),["closet","friends"]],
    [t("隐私与系统","Privacy & system",lang),["center","settings"]]
  ] as const;
  type Destination=Tab|"tasks"|"center"|"board"|"apps"|"sharing"|"local"|"access";
  const navigate=(id:Destination)=>{
    if(id==="tasks"||id==="center"||id==="board"||id==="apps"||id==="sharing"||id==="local"||id==="access"){
      setTab("today");openPrivacy(id,undefined,false);
    } else setTab(id);
  };
  const sub: [Destination,string][]=section==="rhythm"?[
    ["rhythm",t("节奏与趋势","Rhythm & trends",lang)],["board",toolTitles.board!],["apps",toolTitles.apps!],["annual",tabTitles.annual]
  ]:section==="closet"?[["closet",tabTitles.closet],["journey",tabTitles.journey],["atlas",t("快捷键图鉴","Shortcut atlas",lang)]]:
    section==="center"?[["center",t("隐私概览","Overview",lang)],["access",t("应用权限","App permissions",lang)],
      ["sharing",t("数据共享","Sharing",lang)],["local",t("本机数据","Local data",lang)]]:[];
  const segment=section==="rhythm"?(route?(["board","keyWeek","distribution"].includes(tool??route.page)?"board":
    tool==="weekly"?"annual":"apps"):tab==="history"?"rhythm":tab):tool??tab;
  const nested=route&&(hasToolParent||tool!==route.page);
  const risk=guard.error||requiresReview(guard.state);
  return (
    <div className="app-shell" data-theme={themeId} data-appearance={appearanceId}>
      <aside className="sidebar">
        <div className="brand">
          <img src="/icon.png" alt="键鼠趣味榜" className="brand-icon" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t("键鼠趣味榜", "KeyMouseRank", lang)}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Windows · v{appVersion}</div>
          </div>
        </div>

        {groups.map(([label,items])=><div className="nav-group" key={label}>
          <div className="nav-group-label">{label}</div>
          {items.map(id=><button key={id} className={"nav-btn"+(section===id?" active":"")}
            aria-current={section===id?"page":undefined} onClick={()=>{if(section!==id||nested)navigate(id)}}>
            <NavIcon tab={id}/>{titles[id]}
            {id==="center"&&risk&&<span role="img" aria-label={t("有待核对项目","Review needed",lang)} className="r3-dot"/>}
            {id==="closet"&&portrait&&<img src={portrait} width={24} height={24} alt="" style={{marginLeft:"auto"}}/>}
          </button>)}
        </div>)}
        <div className="r3-footer">
          <strong>{statusText}</strong> · {snapshot.current.presses.toLocaleString()} {t("键","keys",lang)} · ≈ {cursorMeters(snapshot.current,snapshot.estimatedMetersPerPoint).toFixed(1)} m
          <div>{t("仅统计运行且已授权的时段","Only while active and authorized",lang)}</div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          {(stack.current.length>0||nested)&&!insight&&!dayDetail&&<button className="btn" aria-label={t("返回","Back",lang)} title={t("返回","Back",lang)} onClick={back}><NavIcon tab="back"/></button>}
          <h1 className="topbar-title" tabIndex={-1}>{nested&&tool?toolTitles[tool]??titles[section]:titles[section]}</h1>
          {!route && <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{formatDayLabel(snapshot.today)}</span>}

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", flexWrap:"wrap", justifyContent:"end", gap: 8 }}>
            {!route && !insight && entries[tab]?.map(entry=><button className="btn" key={entry} onClick={()=>setInsight({entry,initialDays:30})}>{labels[entry]}</button>)}
            {!route && tab === "journey" && !dayDetail &&
              <button className="btn" disabled={!!snapshot.storageWarning} onClick={()=>setStudio({template:"growth"})}>{t("成长名片","Growth card",lang)}</button>}
            {!route && tab === "closet" && portrait && <CompanionDisplayControl en={lang==="en"} />}
            <span className={`pill ${snapshot.status}`}>
              <span className="dot" />
              {statusText}
            </span>
            <button className="btn" onClick={()=>void guard.run("hide")}><NavIcon tab="hide"/>{t("紧急隐藏","Hide now",lang)}</button>
            <button className="btn" onClick={guard.pause} title={guard.state.paused ? t("恢复全局统计","Resume global counting",lang) : t("暂停全部","Pause all",lang)}
              aria-label={guard.state.paused ? t("恢复全局统计","Resume global counting",lang) : t("暂停全部","Pause all",lang)}>
              <NavIcon tab={guard.state.paused ? "resume":"pause"}/>
            </button>
            <div className="theme-popover-wrap" ref={themeMenuRef}>
              <button className="btn" onClick={() => setThemeMenuOpen((v) => !v)} title="切换主题配色与浅深外观">
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: `linear-gradient(135deg, ${activeTheme.preview[0]}, ${activeTheme.preview[1]})`,
                    display: "inline-block",
                  }}
                />
                {activeTheme.name}
              </button>
              {themeMenuOpen && (
                <div className="theme-popover">
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", padding: "2px 6px" }}>
                    主题配色
                  </div>
                  {MACOS_THEMES.map((item) => (
                    <button
                      key={item.id}
                      className={`theme-pop-item ${themeId === item.id ? "selected" : ""}`}
                      onClick={() => {
                        void applyThemeChange(item.id, undefined);
                        setThemeMenuOpen(false);
                      }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: item.preview[0],
                          display: "inline-block",
                          flexShrink: 0,
                        }}
                      />
                      <span>{item.name}</span>
                      {themeId === item.id && <span style={{ marginLeft: "auto" }}>✓</span>}
                    </button>
                  ))}
                  <div style={{ borderTop: "1px solid var(--border)", margin: "4px 0" }} />
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", padding: "2px 6px" }}>
                    浅色 / 深色模式
                  </div>
                  <div className="segmented" style={{ width: "100%" }}>
                    {APPEARANCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        style={{ flex: 1 }}
                        className={`seg-btn ${appearanceId === opt.id ? "active" : ""}`}
                        onClick={() => void applyThemeChange(undefined, opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button className="btn btn-primary" onClick={()=>{window.dispatchEvent(new Event("kmr-anonymize"));setStudio({template:"classic"})}}>
              {t("分享中心", "Share center", lang)}
            </button>
          </div>
        </header>

        {sub.length>0&&!insight&&!dayDetail&&!nested&&<div className="r3-tabs r3-hub" role="tablist" aria-label={titles[section]}>
          {sub.map(([id,title])=><button key={id} role="tab" aria-selected={id===segment} onClick={()=>{if(id!==segment){
              if(section==="center"){
                setVisibleTool(id as PrivacyOptions["page"]);
                setRoute({page:id as PrivacyOptions["page"]});
                nextNavigation(v=>v+1);document.querySelector(".content-scroll")?.scrollTo(0,0)
              }else navigate(id)
            }}}>{title}</button>)}
        </div>}
        {section==="tasks"&&<div ref={setTaskTabs}/>}
        <div className="content-scroll">
          {guard.error && <p role="alert">{t("保护状态待核对，操作可能未保存。","Review protection. The change may not be saved.",lang)}</p>}
          <PauseOptions guard={guard} en={en}/>
          {route ? guard.state.fault==="preview" ?
            <section className="card"><button className="btn" onClick={()=>setRoute(null)}>{t("返回","Back",lang)}</button>
            {t("浏览器预览不访问本机输入或隐私数据，请在桌面客户端管理。","Privacy settings are available in the desktop app.",lang)}</section>
            : <Privacy key={navigationID} options={{...route,en,dark}} onAction={privacyAction} taskTabs={taskTabs}/> : <>
          {insight&&<InsightView {...insight} snapshot={snapshot} lang={lang} catalog={catalog} close={()=>setInsight(null)}/>}
          {!insight && <>
          {tab === "closet" && (companionBlocked ? <p role="alert">{t("请先在隐私中心核对保护状态。","Review protection in Privacy first.",lang)}</p> :
            <Companions key={snapshot.historyRevision} snapshot={snapshot} en={en} intent={companionIntent}
              catalog={catalog} close={()=>setTab("today")}/>)}
          {tab === "today" && guard.state.fault!=="preview" && <Privacy key={homeVersion} options={{page:"home",en,dark,focus:returnFocus}} onAction={privacyAction}/>}
          {tab==="today"&&<div className="r3-today">
          <div className="r3-card" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="36" height="36" viewBox="0 0 36 36" style={{ flexShrink: 0 }}>
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="rgba(var(--primary-rgb), 0.18)"
                strokeWidth="4.5"
              />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - focusProgress)}
                transform="rotate(-90 18 18)"
              />
            </svg>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{t("今日专注环","Today’s focus",lang)}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                {activeMinutes} {t("活跃分钟","active minutes",lang)}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                {t("快捷键","Shortcuts",lang)} {unlockedShortcuts}/{totalShortcuts}
              </div>
            </div>
          </div>

            <div className="r3-row">
              {(["annual","atlas","closet","friends"] as const).map(id=><button className="btn" data-origin={id} key={id} onClick={()=>{rememberSource();selectTab(id);document.querySelector(".content-scroll")?.scrollTo(0,0)}}><NavIcon tab={id}/>{tabTitles[id]}</button>)}
            </div></div>}
          {tab === "today" && <FirstWeekNotice snapshot={snapshot} lang={lang} start={async()=>setSnapshot(await api.setCollectActivity(true))} onFirstWeek={()=>setInsight({entry:"profile",initialDays:7})}/>}
          {tab === "today" && (
            <TodayView
              snapshot={snapshot}
              catalog={catalog}
              lang={lang}
              onDismissSedentary={async () => setSnapshot(await api.dismissSedentaryBanner())}
              onOpenReport={() => {rememberSource();selectTab("annual")}}
              onOpenAtlas={() => {rememberSource();selectTab("atlas")}}
              onWeekly={page=>openPrivacy(page)}
              onDistribution={metric=>privacyAction({action:"navigate",page:"reverse",metric})}
            />
          )}
          {(tab==="history"||tab==="rhythm")&&<div className="segmented" style={{marginBottom:16}}>
            {(["rhythm","history"] as const).map(id=><button key={id} className={"seg-btn"+(id===tab?" active":"")} onClick={()=>setTab(id)}>{tabTitles[id]}</button>)}
          </div>}
          {tab === "rhythm" && <RhythmView snapshot={snapshot} lang={lang} />}
          {tab === "history" && <HistoryView snapshot={snapshot} catalog={catalog} en={en}
            position={historyPosition} setPosition={setHistoryPosition}
            unavailable={guard.error || guard.state.wipePending!=null}
            revision={guard.state.revision} onHide={()=>void guard.run("hide")}
            open={(dest,date,id)=>{
              if(guard.error||guard.state?.protected||!isValidCompletionDay(date,snapshot.today))return;
              if(dest==="atlas"||dest==="journey"){
                rememberSource();selectTab(dest);document.querySelector(".content-scroll")?.scrollTo(0,0);
              } else privacyAction({action:"navigate",page:dest,from:date,to:date,id});
            }} />}
          {tab === "annual" && <AnnualReportView scope={reportScope} setScope={setReportScope} openWeek={()=>openPrivacy("weekly")} snapshot={snapshot} lang={lang} />}
          {tab==="journey"&&!dayDetail&&<div className="r3-card r3-row" style={{marginBottom:14}}><strong>{t("工作日连胜","Workday streak",lang)} · {snapshot.streak.currentStreak} {t("天","days",lang)}</strong>{t("最长","Longest",lang)} {snapshot.streak.longestStreak} {t("天","days",lang)}</div>}
          {tab==="settings"&&<button className="btn" style={{marginBottom:12}} onClick={()=>setStudio({template:"classic"})}>{t("分享中心","Share center",lang)}</button>}
          {tab === "atlas" && <AtlasView snapshot={snapshot} catalog={catalog} en={en}/>}
          {tab === "friends" && (
            <FriendsView
              snapshot={snapshot}
              friends={friends}
              pendingInvite={pendingInvite}
              lang={lang}
              onClearPendingInvite={() => setPendingInvite(null)}
              openSharing={id=>openPrivacy("sharing",id)}
              onFriendsChange={setFriends}
              onOpenShare={() => setStudio({template:"classic"})}
            />
          )}
          {tab === "journey" && <div hidden={!!dayDetail && !!snapshot.localDays[dayDetail]}>
            <Journey days={snapshot.localDays} today={snapshot.today} reliable={!snapshot.storageWarning} en={lang==="en"}
              onDay={setDayDetail} onShare={selected=>setStudio({template:"collection",selected})}/>
          </div>}
          {dayDetail && snapshot.localDays[dayDetail] && <section className="card" onKeyDown={e=>{
            if(e.key==="Escape" || (e.altKey && e.key==="ArrowLeft") || e.key==="BrowserBack") {
              e.preventDefault();
              e.stopPropagation();
              setDayDetail(null);
            }
          }}>
            <div>
              <button autoFocus className="btn" onClick={()=>setDayDetail(null)}>‹ {t("返回","Back",lang)}</button>
              <h2>{dayDetail}</h2>
              <p>{t("本机按键","Local keys",lang)} · {snapshot.localDays[dayDetail].presses.toLocaleString()}</p>
              <p>{t("光标移动","Pointer",lang)} · {cursorMeters(snapshot.localDays[dayDetail],snapshot.estimatedMetersPerPoint).toFixed(1)} m</p>
              {Object.entries(snapshot.localDays[dayDetail].keys).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([key,n])=><p key={key}>{key} × {n}</p>)}
            </div>
          </section>}
          {tab === "settings" && (
            <SettingsView
              onFirstWeek={()=>setInsight({entry:"profile",initialDays:7})}
              snapshot={snapshot}
              friends={friends}
              onSnapshotChange={setSnapshot}
              openPrivacy={openPrivacy}
            />
          )}
          </>}
          </>}
          {studio && <ShareCard {...studio} snapshot={snapshot} catalog={catalog} friends={friends} close={()=>setStudio(null)}/>}
        </div>
      </main>
    </div>
  );
}
