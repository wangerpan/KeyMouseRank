import { Privacy, type PrivacyAction, type PrivacyOptions } from "./components/Privacy";
import { usePrivacy, PrivacyCover, PauseOptions } from "./usePrivacy";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { Journey } from "./components/Journey";
import { CompanionDisplayControl, useCompanionPortrait } from "./components/Floating";
import { cursorMeters } from "./utils/metrics";
import { FirstWeekNotice } from "./components/InputCheck";
import { appVersion } from "./utils/version";
import { InsightView, insightLabels, type InsightTab } from "./components/InsightView";
import { useEffect, useRef, useState } from "react";
import { api, listenActivityTick, listenFriendsUpdated } from "./api";
import type { DashboardSnapshot, FriendsStateSnapshot, GroupInvitation, ShortcutDef } from "./types";
import { computeFunSummary, formatDayLabel } from "./utils/metrics";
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
import { HistoryView } from "./components/HistoryView";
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
  const [navigationID, nextNavigation] = useState(0);
  const [reportScope,setReportScope]=useState<ReportScope>({period:"year",mergeExternal:true});
  const [visibleTool,setVisibleTool] = useState<PrivacyOptions["page"]>();
  const source = useRef<{id?:string;scroll:number} | null>(null);
  function rememberSource() {
    if (route) return;
    source.current={id:(document.activeElement as HTMLElement)?.dataset.origin,
                    scroll:document.querySelector(".content-scroll")?.scrollTop||0};
  }
  const [homeVersion, rebuildHome] = useState(0);
  const [returnFocus, setReturnFocus] = useState<string>();
  function setTab(next:Tab) {
    source.current=null;setVisibleTool(undefined);
    setRoute(null);
    setReturnFocus(undefined);
    setDayDetail(null);
    setInsight(null);
    selectTab(next);
  }
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const portrait = useCompanionPortrait(snapshot?.historyRevision);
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
  }, (page,id) => openPrivacy(page ?? "center",id));
  const openPrivacy = (page: PrivacyOptions["page"], id?: string) => {
    setInsight(null); setDayDetail(null); setStudio(null);
    rememberSource();setVisibleTool(page);setReturnFocus(undefined);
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
        if (snapshot && !guard.state?.protected && req.from && req.to && req.history===snapshot.historyRevision) {
          return shareWeek(snapshot,req.from,req.to);
        }
        return Promise.reject(new Error("Invalid range"));
      case "header": setVisibleTool(req.page);break;
      case "navigate":
        if (req.page === "tasks" && (req.from !== undefined || req.to !== undefined)) {
          if (typeof req.from !== "string" || req.from !== req.to || !isValidCompletionDay(req.from, guard.state?.today)) {
            return;
          }
          rememberSource();
          setVisibleTool("tasks");
          setReturnFocus(req.focus);
          // A day drill-down cannot inherit a receipt or reopen a prior selection.
          setRoute({ page: "tasks", from: req.from, to: req.from });
          document.querySelector(".content-scroll")?.scrollTo(0, 0);
          break;
        }
        rememberSource();setVisibleTool(req.page);
        setReturnFocus(req.focus);
        setRoute({page:req.page ?? "center",id:req.id,metric:req.metric,from:req.from,to:req.to});
        document.querySelector(".content-scroll")?.scrollTo(0,0);
        break;
      case "hide": void guard.run("hide"); break;
      case "pause": guard.pause(); break;
      case "reset": setTab("today"); break;
      case "back": {
        const origin=source.current;
        source.current=null;
        setRoute(null);
        setVisibleTool(undefined);
        if (origin) requestAnimationFrame(()=>{
          const scroller=document.querySelector(".content-scroll");
          scroller?.scrollTo(0,origin.scroll);
          if (origin.id) scroller?.querySelector<HTMLElement>(`[data-origin="${CSS.escape(origin.id)}"]`)?.focus({preventScroll:true});
        });
        break;
      }
      case "settings": case "friends": setTab(req.action); break;
    }
  }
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
    const refreshSnapshot = async () => {
      try {
        const next = await api.getSnapshot();
        if (active) setSnapshot(next);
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
      setSnapshot(snap);
      setFriends(fr);
      setCatalog(cat);
      if (inv) {
        setPendingInvite(inv);
        setTab("friends");
      }
    })();

    let unlisten: (() => void) | undefined;
    void listenActivityTick(refreshSnapshot).then((fn) => {
      unlisten = fn;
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
      unlistenFriends = fn;
    });

    const intervalId = window.setInterval(() => {
      if (!document.hidden) void refreshSnapshot();
    }, 1500);
    const onFocus = () => void refreshSnapshot();
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      unlisten?.();
      unlistenFriends?.();
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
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
    const open = () => setTab("closet");
    window.addEventListener("kmr-closet", open);
    let unlisten: (() => void) | undefined;
    if ("__TAURI_INTERNALS__" in window) {
      void getCurrentWebviewWindow()
        .listen("floating-open-closet", open)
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
    tasks:t("键鼠秒表","Stopwatch",lang),receipt:t("任务结算单","Task receipt",lang),apps:t("应用统计","App statistics",lang),
    detail:t("应用详情","App details",lang),reverse:t("操作分布","Distribution",lang),compare:t("对比与趋势","Compare & trends",lang)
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
  const fun = computeFunSummary([snapshot.current], snapshot.estimatedMetersPerPoint);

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
    journey: t("成长与收藏", "Growth & medals", lang),
    settings: t("设置", "Settings", lang),
  };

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

        <div className="nav-group">
          <div className="nav-group-label">{t("个人统计", "Personal", lang)}</div>
          {(["today", "rhythm", "history", "annual", "atlas"] as Tab[]).map((id) => (
            <button
              key={id}
              className={`nav-btn ${(!route && tab === id) || (tool==="weekly" && id==="annual") ? "active" : ""}`}
              onClick={() => setTab(id)}
            >
              <NavIcon tab={id} />
              {tabTitles[id]}
            </button>
          ))}
          <button className={"nav-btn"+(tool==="board" || tool==="keyWeek"?" active":"")} onClick={()=>openPrivacy("board")}>
            <NavIcon tab="board"/>{t("键帽风云榜","Key charts",lang)}
          </button>
        </div>

        <div className="nav-group">
          <div className="nav-group-label">{t("社交挑战", "Social", lang)}</div>
          <button
            className={`nav-btn ${!route && tab === "friends" ? "active" : ""}`}
            onClick={() => setTab("friends")}
          >
            <NavIcon tab="friends" />
            {tabTitles.friends}
          </button>
          <button className={"nav-btn"+(!route && tab==="journey"?" active":"")} onClick={()=>setTab("journey")}>
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="9" r="7"/><path d="M8 15 6 22l6-3 6 3-2-7"/></svg>
            {tabTitles.journey}
          </button>
          <button className={"nav-btn"+(!route && tab==="closet"?" active":"")} onClick={()=>setTab("closet")}>
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="15" rx="6"/><path d="M8 10v2m8-2v2m-6 3q2 2 4 0M12 5V2"/></svg>
            {t("桌面伙伴","Companions",lang)}
            {portrait && <img src={portrait} width={26} height={26} alt="" style={{marginLeft:"auto", marginBlock:-5}} />}
          </button>
          <button className="nav-btn" onClick={()=>{window.dispatchEvent(new Event("kmr-anonymize"));setStudio({template:"classic"})}}>
            <NavIcon tab="journey" />{t("分享中心", "Share Center",lang)}
          </button>
        </div>

        <div className="nav-group">
          <div className="nav-group-label">{t("系统", "System", lang)}</div>
          <button
            className={`nav-btn ${!route && tab === "settings" ? "active" : ""}`}
            onClick={() => setTab("settings")}
          >
            <NavIcon tab="settings" />
            {tabTitles.settings}
          </button>
          {([
            ["tasks", t("键鼠秒表","Stopwatch",lang)],
            ["apps", t("应用统计","App statistics",lang)],
            ["center", t("隐私中心","Privacy center",lang)]
          ] as const).map(([page,label])=>{
            const active=route && tool && (page==="center"?["center","access","sharing","local"].includes(tool):
              page==="apps"?["apps","detail","reverse","compare","distribution","changes","changeDay"].includes(tool):["tasks","receipt"].includes(tool));
            return <button key={page} className={"nav-btn"+(active?" active":"")} aria-current={active?"page":undefined}
              onClick={()=>openPrivacy(page)}><NavIcon tab={page}/>{label}</button>;
          })}
        </div>

        <div className="sidebar-widgets">
          <div className="sidebar-mini-card" style={{ display: "flex", alignItems: "center", gap: 10 }}>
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
              <div style={{ fontSize: 12, fontWeight: 700 }}>今日专注环</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                活跃 {activeMinutes} 分钟
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                快捷键 {unlockedShortcuts}/{totalShortcuts}
              </div>
            </div>
          </div>

          <div className="sidebar-mini-card alt">
            <div className="row-bar">
              <span style={{ fontSize: 12, fontWeight: 700 }}>
                连续活跃 {snapshot.streak.currentStreak} 天
              </span>
              <span style={{ fontSize: 11, color: "var(--secondary)", fontVariantNumeric: "tabular-nums" }}>
                最长 {snapshot.streak.longestStreak} 天
              </span>
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3, fontVariantNumeric: "tabular-nums" }}>
              今日 {snapshot.current.presses.toLocaleString()} 键 · {fun.trackLapsText ?? "0 圈"}
            </div>
          </div>
        </div>

        <div style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center", padding: "4px 6px 2px" }}>
          仅统计运行期汇总 · 零原始按键落盘
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          {route && <button className="btn" aria-label={t("返回","Back",lang)} title={t("返回","Back",lang)}
            onClick={()=>guard.state?.fault==="preview"?setRoute(null):window.dispatchEvent(new Event("kmr-tool-back"))}><NavIcon tab="back"/></button>}
          <h1 className="topbar-title">{route ? toolTitles[tool ?? route.page] ?? t("隐私中心","Privacy center",lang) : tabTitles[tab]}</h1>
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
              {t("生成分享卡", "Share Card", lang)}
            </button>
          </div>
        </header>

        <div className="content-scroll">
          {guard.error && <p role="alert">{t("保护状态待核对，操作可能未保存。","Review protection. The change may not be saved.",lang)}</p>}
          <PauseOptions guard={guard} en={en}/>
          {route ? guard.state.fault==="preview" ?
            <section className="card"><button className="btn" onClick={()=>setRoute(null)}>{t("返回","Back",lang)}</button>
            {t("浏览器预览不访问本机输入或隐私数据，请在桌面客户端管理。","Privacy settings are available in the desktop app.",lang)}</section>
            : <Privacy key={navigationID} options={{...route,en,dark}} onAction={privacyAction}/> : <>
          {insight&&<InsightView {...insight} snapshot={snapshot} lang={lang} catalog={catalog} close={()=>setInsight(null)}/>}
          {!insight && <>
          {tab === "closet" && <ShareCard key={snapshot.historyRevision} snapshot={snapshot} template="closet" catalog={catalog} close={()=>setTab("today")}/>}
          {tab === "today" && guard.state.fault!=="preview" && <Privacy key={homeVersion} options={{page:"home",en,dark,focus:returnFocus}} onAction={privacyAction}/>}
          {tab === "today" && <FirstWeekNotice snapshot={snapshot} lang={lang} start={async()=>setSnapshot(await api.setCollectActivity(true))} onFirstWeek={()=>setInsight({entry:"profile",initialDays:7})}/>}
          {tab === "today" && (
            <TodayView
              snapshot={snapshot}
              catalog={catalog}
              lang={lang}
              onDismissSedentary={async () => setSnapshot(await api.dismissSedentaryBanner())}
              onOpenReport={() => setTab("annual")}
              onOpenAtlas={() => setTab("atlas")}
              onWeekly={page=>openPrivacy(page)}
              onDistribution={metric=>privacyAction({action:"navigate",page:"reverse",metric})}
            />
          )}
          {tab === "rhythm" && <RhythmView snapshot={snapshot} lang={lang} />}
          {tab === "history" && <HistoryView snapshot={snapshot} />}
          {tab === "annual" && <AnnualReportView scope={reportScope} setScope={setReportScope} openWeek={()=>openPrivacy("weekly")} snapshot={snapshot} lang={lang} />}
          {tab === "atlas" && <AtlasView snapshot={snapshot} catalog={catalog} />}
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
