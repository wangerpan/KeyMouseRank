import { useSensitive } from "../usePrivacy";
import { TaskDialog, confirmAction } from "./TaskDialog";
import { WeeklyTheme } from "./WeeklyTheme";
import { PairGames } from "./PairGames";
import { ShareCard } from "./ShareCard";
import { CustomEvents } from "./CustomEvents";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, isLoopbackUrl, isOfficialUrl, OFFICIAL_FRIENDS_ENDPOINT, serviceOriginLabel } from "../api";
import { displayKeyName, MEMBER_STATUS_OPTIONS, statusOptionLabel, t, type ResolvedLang } from "../i18n";
import type {
  ConnectionDiagnostic,
  DashboardSnapshot,
  FriendRow,
  FriendsStateSnapshot,
  GroupChallenge,
  GroupInvitation,
  GroupKeyMatch,
  RecoveryCodeReply,
} from "../types";
import { formatDayLabel, formatMeters, recentBeijingDays, REF_METERS_PER_POINT } from "../utils/metrics";

type JoinMode = "join" | "create" | "recover";
type ServiceMode = "official" | "custom";
type SortColumn = "rank" | "nickname" | "topKey" | "presses" | "distance" | "left" | "right" | "kudos";
type ModalKind = "management" | "nickname" | "recovery" | "invite" | "awards" | "recap" | "confirmChallenge" | null;

const EXCLUDED_CHALLENGE_ALT_KEYS = new Set(["退格", "空格", "其他键"]);

function formatWeekLabel(start: string, end: string): string {
  return `${formatDayLabel(start)}–${formatDayLabel(end)}`;
}

function nextMarathonGoal(meters: number): number {
  if (meters < 1000) return 1000;
  if (meters < 2000) return 2000;
  if (meters < 5000) return 5000;
  return 10000;
}

function marathonTierLabel(challenge: GroupChallenge): string | null {
  if (challenge.contributors < 2) return null;
  if (challenge.meters >= 10000) return "黄金 10 km";
  if (challenge.meters >= 5000) return "白银 5 km";
  if (challenge.meters >= 2000) return "青铜 2 km";
  if (challenge.meters >= 1000) return "基础 1 km";
  return null;
}

function marathonStatusText(challenge: GroupChallenge): string {
  if (challenge.marathonComplete) {
    const tier = marathonTierLabel(challenge);
    if (tier && challenge.meters < 10000) {
      const remaining = Math.ceil(nextMarathonGoal(challenge.meters) - challenge.meters);
      return `已解锁 ${tier} · 距下一档还差 ${remaining.toLocaleString()} 米`;
    }
    return "已达成黄金 10 km · 全档奖章已解锁";
  }
  if (challenge.meters >= 1000) {
    return `已达 1 公里 · 还需 ${Math.max(0, 2 - challenge.contributors)} 位成员贡献`;
  }
  const remaining = Math.ceil(1000 - challenge.meters);
  return `${challenge.contributors} 位成员已贡献 · 还差 ${remaining.toLocaleString()} 米`;
}

function awardMeta(kind: string): { title: string; badge: string; goal: string } {
  switch (kind) {
    case "keys":
      return { title: "键帽收集奖章", badge: "6 键", goal: "集齐 6 种键帽" };
    case "marathon_2k":
      return { title: "马拉松青铜奖章", badge: "2 km", goal: "完成 2,000 米（青铜）" };
    case "marathon_5k":
      return { title: "马拉松白银奖章", badge: "5 km", goal: "完成 5,000 米（白银）" };
    case "marathon_10k":
      return { title: "马拉松黄金奖章", badge: "10 km", goal: "完成 10,000 米（黄金）" };
    case "scroll_surfer":
      return { title: "滚轮冲浪手奖章", badge: "100 m", goal: "累计滚轮 100 米" };
    default:
      return { title: "光标迷你马拉松奖章", badge: "1 km", goal: "完成 1,000 米" };
  }
}

function formatKeyMatch(match: GroupKeyMatch, weekly = false): string {
  const names = match.keys.slice(0, 2).map((k) => `「${k}」`).join("、");
  if (match.keys.length === 1) {
    return `${match.memberCount} 位成员的最常用键${weekly ? "曾是" : "都是"}${names}`;
  }
  const others = match.keys.length > 2 ? `等 ${match.keys.length} 种键` : "";
  return `${names}${others}各${weekly ? "曾是" : "是"} ${match.memberCount} 位成员的最常用键`;
}

function todayQualifyingKeys(snapshot: DashboardSnapshot): { primary: string | null; alt: string | null } {
  const entries = Object.entries(snapshot.current.keys).filter(([k, v]) => v > 0 && k !== "其他键");
  const total = Object.values(snapshot.current.keys).reduce((sum, v) => sum + v, 0);
  if (total < 80 || entries.length === 0) return { primary: null, alt: null };
  entries.sort((a, b) => (b[1] === a[1] ? a[0].localeCompare(b[0]) : b[1] - a[1]));
  const [topKey, topCount] = entries[0];
  const primary = topCount >= 10 && topCount * 100 >= total * 8 ? topKey : null;
  const altEntry = entries.find(([k]) => !EXCLUDED_CHALLENGE_ALT_KEYS.has(k));
  const alt = altEntry && altEntry[1] >= 10 && altEntry[1] * 100 >= total * 8 ? altEntry[0] : null;
  return { primary, alt };
}

function contributionPrompt(
  challenge: GroupChallenge,
  qualifyingKey: string | null,
  qualifyingAltKey: string | null
): string | null {
  const needsTeammate = !challenge.marathonComplete && challenge.contributors === 1;
  if (needsTeammate && challenge.ownMeters === 0 && challenge.meters >= 1000) {
    return "同步你的第一段里程，成为第二位贡献者。";
  }
  if (challenge.keys.length < 6) {
    if (qualifyingKey && !challenge.keys.includes(qualifyingKey)) {
      return `你的「${qualifyingKey}」有望补上第 ${challenge.keys.length + 1} 颗键帽，零点结算。`;
    }
    if (qualifyingAltKey && !challenge.keys.includes(qualifyingAltKey)) {
      return `你的备选键「${qualifyingAltKey}」有望替补为第 ${challenge.keys.length + 1} 颗键帽，零点结算。`;
    }
  }
  if (needsTeammate && challenge.ownMeters != null) {
    return challenge.ownMeters > 0
      ? "你已贡献接力里程，还需要一位队友。"
      : "移动光标并同步，成为小组第二位接力队友。";
  }
  if (!challenge.marathonComplete) return "移动光标并同步，把你的里程计入小组接力。";
  if (challenge.meters < 10000) {
    return `已达成基础完赛，继续冲刺 ${nextMarathonGoal(challenge.meters).toLocaleString()} 米进阶奖章。`;
  }
  if (challenge.keys.length < 6) return "当天的常用键达到收集条件后，有机会为小组补一颗键帽。";
  return null;
}

const GUIDE_ITEMS = [
  {
    icon: "🏆",
    color: "var(--primary)",
    title: "每日总量排行榜",
    detail: "默认仅同步日期、每日按键总次数与光标距离，支持多列排序。",
  },
  {
    icon: "⌨️",
    color: "var(--secondary)",
    title: "每周键帽收集（支持黑马替补）",
    detail: "全组每周收集 6 种不同常用键；主用键撞车时自动由备选黑马键替补。",
  },
  {
    icon: "🏃",
    color: "var(--tertiary)",
    title: "光标马拉松阶梯奖牌 & 本周趣榜",
    detail: "至少 2 人接力冲刺 1k / 2k 青铜 / 5k 白银 / 10k 黄金，周末生成小组趣味颁奖。",
  },
  {
    icon: "👥",
    color: "#3b82f6",
    title: "免账号多小组切换",
    detail: "无需注册手机号或邮箱，可同时加入多个小组并随时通过恢复口令换机迁移。",
  },
  {
    icon: "🔒",
    color: "#16a34a",
    title: "隐私可控，随时撤回",
    detail: "暂停保留旧成绩。撤回后本机立即停发，服务端删除以回执为准。",
  },
];

export function FriendsView({
  snapshot,
  friends,
  pendingInvite,
  lang = "zh",
  onClearPendingInvite,
  onFriendsChange,
  onOpenShare,
  openSharing,
}: {
  snapshot: DashboardSnapshot;
  friends: FriendsStateSnapshot;
  pendingInvite: GroupInvitation | null;
  lang?: ResolvedLang;
  onClearPendingInvite: () => void;
  onFriendsChange: (next: FriendsStateSnapshot) => void;
  onOpenShare?: () => void;
  openSharing: (id:string) => void;
}) {
  const initialCustom =
    snapshot.settings.customEndpoint.trim() && !isOfficialUrl(snapshot.settings.customEndpoint)
      ? snapshot.settings.customEndpoint.trim()
      : "http://127.0.0.1:8765";
  const initialMode: ServiceMode =
    snapshot.settings.serviceMode === "official" ||
    !snapshot.settings.customEndpoint.trim() ||
    isOfficialUrl(snapshot.settings.customEndpoint)
      ? "official"
      : "custom";

  const [day, setDay] = useState(snapshot.today);
  const [boardPeriod, setBoardPeriod] = useState<"daily" | "weekly" | "monthly">("daily");
  const [sortCol, setSortCol] = useState<SortColumn>("presses");
  const [ascending, setAscending] = useState(false);
  const [addingGroup, setAddingGroup] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [joinMode, setJoinMode] = useState<JoinMode>("join");
  const [serviceMode, setServiceMode] = useState<ServiceMode>(initialMode);
  const [customEndpoint, setCustomEndpoint] = useState(initialCustom);
  const [nickname, setNickname] = useState("");
  const [title, setTitle] = useState("");
  const [invite, setInvite] = useState("");
  const [joiningTitle, setJoiningTitle] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [diagnostic, setDiagnostic] = useState<ConnectionDiagnostic | null>(null);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [studio,setStudio] = useState<"invite"|"recap"|null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [editingNickname, setEditingNickname] = useState("");
  const [recoveryReply, setRecoveryReply] = useState<RecoveryCodeReply | null>(null);
  const [managedMembers, setManagedMembers] = useState<FriendRow[]>([]);
  const [selectedRecapWeek, setSelectedRecapWeek] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState("");

  const activeEndpoint = serviceMode === "official" ? OFFICIAL_FRIENDS_ENDPOINT : customEndpoint.trim();
  const reviewed = useRef("");
  const code = invite.trim().toUpperCase();
  const validCode = /^[A-Z2-9]{8}$/.test(code);
  const joinKey = JSON.stringify([activeEndpoint,joinMode,code,title,nickname]);
  const currentJoinKey = useRef(joinKey);
  currentJoinKey.current = joinKey;
  useEffect(()=>{if(reviewed.current!==joinKey) setConfirm(false);},[joinKey]);
  const groups = friends.workspace.groups;
  const activeId = friends.activeGroupId ?? groups[0]?.membership.id ?? null;
  const activeSession = groups.find((g) => g.membership.id === activeId) ?? null;
  const inputReady = useSensitive(!activeSession || addingGroup || modal === "nickname" || modal === "recovery" || modal === "invite");
  const recoveryGeneration = useRef(0);
  const inJoin = !activeSession || addingGroup;
  const clearJoin = useCallback(()=>{
    reviewed.current="";
    currentJoinKey.current="";
    setInvite("");setTitle("");setNickname("");setRecoveryInput("");setJoiningTitle("");
    setConfirm(false);setCustomEndpoint(initialCustom);setServiceMode(initialMode);setDiagnostic(null);
  },[initialCustom,initialMode]);
  useEffect(()=>{
    if (!inJoin) clearJoin();
  },[inJoin,clearJoin]);
  useEffect(()=>{
    if (modal!=="recovery") {recoveryGeneration.current++;setRecoveryReply(null);setCopyFeedback("")}
    if (modal!=="nickname") setEditingNickname("");
    const leave = ()=>{
      if (inJoin) clearJoin();
      if (modal==="recovery" || modal==="nickname" || modal==="invite") {
        recoveryGeneration.current++;
        setRecoveryReply(null);setEditingNickname("");setModal(null);
      }
    };
    const visibility=()=>{ if (document.hidden) leave() };
    window.addEventListener("blur",leave);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      window.removeEventListener("blur",leave);
      document.removeEventListener("visibilitychange",visibility);
    };
  },[inJoin,modal,clearJoin]);
  const activeChallenge = activeId ? friends.challengesByGroup[activeId] : undefined;
  const isOffline = activeId ? friends.offlineByGroup[activeId] === true : false;

  const refreshingRef = useRef(false);
  const lastRefreshRef = useRef(0);
  const busyRef = useRef(false);
  busyRef.current = busy;
  const onFriendsChangeRef = useRef(onFriendsChange);
  onFriendsChangeRef.current = onFriendsChange;
  const prevTodayRef = useRef(snapshot.today);

  useEffect(() => {
    const prevToday = prevTodayRef.current;
    if (snapshot.today !== prevToday) {
      prevTodayRef.current = snapshot.today;
      const validDays = recentBeijingDays(30, snapshot.today);
      setDay((curr) => (curr === prevToday || !validDays.includes(curr) ? snapshot.today : curr));
    }
  }, [snapshot.today]);

  const performSilentRefresh = useCallback(async (targetDay: string) => {
    if (busyRef.current || refreshingRef.current) return;
    refreshingRef.current = true;
    try {
      const next = await api.friendsRefresh(targetDay);
      onFriendsChangeRef.current(next);
      lastRefreshRef.current = Date.now();
    } catch {
      // Silent refresh preserves existing board state
    } finally {
      refreshingRef.current = false;
    }
  }, []);

  const canAutoRefresh = Boolean(activeId) && !addingGroup && !confirm && modal === null;

  useEffect(() => {
    if (!activeId || addingGroup || confirm) return;
    void performSilentRefresh(day);
  }, [activeId, addingGroup, confirm, day, performSilentRefresh]);

  useEffect(() => {
    if (!canAutoRefresh) return;
    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        void performSilentRefresh(day);
      }
    }, 10_000);
    const onForeground = () => {
      if (!document.hidden && Date.now() - lastRefreshRef.current >= 5_000) {
        void performSilentRefresh(day);
      }
    };
    window.addEventListener("focus", onForeground);
    document.addEventListener("visibilitychange", onForeground);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onForeground);
      document.removeEventListener("visibilitychange", onForeground);
    };
  }, [canAutoRefresh, day, performSilentRefresh]);

  useEffect(() => {
    if (pendingInvite) {
      const base = (pendingInvite.endpoint || OFFICIAL_FRIENDS_ENDPOINT).replace(/\/+$/,"");
      const existing = groups.find(g=>g.url.replace(/\/+$/,"")===base && g.membership.invite===pendingInvite.code);
      if (existing) {
        onClearPendingInvite();
        setAddingGroup(false);
        setConfirm(false);
        void api.friendsSelectGroup(existing.membership.id).then(onFriendsChange).catch(()=>setErrMsg("请重新打开小组。"));
        return;
      }
      setAddingGroup(true);
      setJoinMode("join");
      setConfirm(false);
      setInvite(pendingInvite.code);
      if (pendingInvite.endpoint && !isOfficialUrl(pendingInvite.endpoint)) {
        setServiceMode("custom");
        setCustomEndpoint(pendingInvite.endpoint);
      } else {
        setServiceMode("official");
      }
      setDiagnostic(null);
      onClearPendingInvite();
    }
  }, [pendingInvite, onClearPendingInvite]);

  const board = activeSession?.cache[day];
  const todayBoard = activeSession?.cache[snapshot.today];
  const myStats = todayBoard?.members.find(r=>r.id===activeId);
  const joinStatus = isOffline ? t("等待重试","Waiting to retry",lang)
    : !todayBoard ? t("等待首次同步","Waiting for the first sync",lang)
    : myStats?.presses == null && myStats?.distance == null ? t("等待首次记录","Waiting for activity",lang)
    : t("同步成功","Synced",lang);

  const rankedRows = useMemo(() => {
    if (!board) return [];
    const base = [...board.members].sort((a, b) => {
      const p1 = a.presses ?? -1;
      const p2 = b.presses ?? -1;
      if (p1 !== p2) return p2 - p1;
      if (a.nickname !== b.nickname) return a.nickname.localeCompare(b.nickname);
      return a.id.localeCompare(b.id);
    });
    let prev: number | null = null;
    let currentRank = 0;
    const withRank = base.map((row, index) => {
      if (row.presses == null) return { row, rank: null as number | null };
      if (row.presses !== prev) {
        currentRank = index + 1;
        prev = row.presses;
      }
      return { row, rank: currentRank };
    });

    return [...withRank].sort((lhs, rhs) => {
      if (sortCol === "nickname") {
        const cmp = lhs.row.nickname.localeCompare(rhs.row.nickname, "zh-CN", { numeric: true });
        if (cmp !== 0) return ascending ? cmp : -cmp;
        return 0;
      }
      const val = (entry: { row: FriendRow; rank: number | null }): number | null => {
        switch (sortCol) {
          case "rank":
            return entry.rank;
          case "topKey":
            return entry.row.topKeyCount ?? null;
          case "presses":
            return entry.row.presses ?? null;
          case "distance":
            return entry.row.distance ?? null;
          case "left":
            return entry.row.leftClicks ?? null;
          case "right":
            return entry.row.rightClicks ?? null;
          case "kudos":
            return entry.row.kudosToday ?? null;
          default:
            return null;
        }
      };
      const left = val(lhs);
      const right = val(rhs);
      if (left != null && right != null && left !== right) {
        return ascending ? left - right : right - left;
      }
      if (left == null && right != null) return 1;
      if (left != null && right == null) return -1;
      return 0;
    });
  }, [board, sortCol, ascending]);

  const macCount = (board?.members ?? []).filter((m) => m.platform === "macos").length;
  const winCount = (board?.members ?? []).filter((m) => m.platform === "windows").length;

  const canProceedJoinForm = useMemo(() => {
    if (busy || !activeEndpoint) return false;
    switch (joinMode) {
      case "join":
        return nickname.trim().length > 0 && validCode;
      case "create":
        return nickname.trim().length > 0 && title.trim().length > 0;
      case "recover":
        return recoveryInput.trim().length > 0;
    }
  }, [busy, activeEndpoint, joinMode, nickname, invite, title, recoveryInput]);

  const runAction = async (fn: () => Promise<void>) => {
    busyRef.current = true;
    setBusy(true);
    setErrMsg(null);
    try {
      await fn();
      lastRefreshRef.current = Date.now();
    } catch (e) {
      setErrMsg(typeof e === "string" ? e : (e as Error).message || "操作失败");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleTest = () =>
    runAction(async () => {
      const res = await api.friendsTestConnection(activeEndpoint);
      setDiagnostic(res);
    });

  const handlePrimaryProceed = () => {
    if (joinMode === "recover") {
      void runAction(async () => {
        const next = await api.friendsRecover(activeEndpoint, recoveryInput);
        onFriendsChange(next);
        setAddingGroup(false);
        setRecoveryInput("");
      });
      return;
    }
    reviewed.current=joinKey;
    if (joinMode === "create") {
      setErrMsg(null);
      setConfirm(true);
      return;
    }
    void runAction(async () => {
      const existing = groups.find(g=>g.url.replace(/\/+$/,"")===activeEndpoint.replace(/\/+$/,"") && g.membership.invite===code);
      if (existing) {
        onFriendsChange(await api.friendsSelectGroup(existing.membership.id));
        setAddingGroup(false);
        return;
      }
      const groupName = await api.friendsLookupInvitation(activeEndpoint, code);
      if (currentJoinKey.current!==joinKey) return;
      setJoiningTitle(groupName);
      setConfirm(true);
    });
  };

  const handleConfirmJoinOrCreate = () =>
    runAction(async () => {
      if (reviewed.current!==joinKey) { setConfirm(false); return; }
      const next = await api.friendsJoinOrCreate({
        endpoint: activeEndpoint,
        create: joinMode === "create",
        title: joinMode === "create" ? title : undefined,
        invite: joinMode === "join" ? code : undefined,
        nickname,
      });
      onFriendsChange(next);
      setAddingGroup(false);
      setConfirm(false);
      setInvite("");
      setTitle("");
      setNickname("");
    });

  const handleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setAscending((prev) => !prev);
    } else {
      setSortCol(col);
      setAscending(col === "rank" || col === "nickname");
    }
  };

  const guideCard = (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <strong style={{ fontSize: 15 }}>好友榜怎么玩？</strong>
      <div className="guide-list">
        {GUIDE_ITEMS.map((item) => (
          <div key={item.title} className="guide-row">
            <div
              className="guide-icon"
              style={{ background: "var(--surface-solid)", border: "1px solid var(--border)", color: item.color }}
            >
              {item.icon}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{item.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{item.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (!inputReady) return <p role="status">{t("正在保护敏感输入…","Protecting sensitive input…",lang)}</p>;
  if (!activeSession || addingGroup) {
    if (confirm) {
      const isCreate = joinMode === "create";
      return (
        <div className="friends-split">
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <strong style={{ fontSize: 18 }}>确认榜单共享</strong>
            <div style={{ fontSize: 15, fontWeight: 600 }}>
              {isCreate ? `创建「${title.trim()}」` : `加入「${joiningTitle}」`}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              同步服务：{serviceOriginLabel(activeEndpoint)}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>小组成员可看到以下内容</div>
            <div className="consent-list">
              <div className="consent-row">👤 组内昵称（{nickname.trim()}）</div>
              <div className="consent-row">⌨️ 每日按键总次数</div>
              <div className="consent-row">🖱️ 每日光标移动距离</div>
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              逐键和快捷键次数仅保存在本机（Windows 96 DPI 已按 0.75 倍对齐 macOS 72pt 基准）。榜单从开启共享后开始累计。
            </div>
            {!isCreate && (
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                可在好友榜停止共享或退出。挑战共享和双人赛默认关闭，分别确认后参加。
              </div>
            )}
            {errMsg && <div style={{ color: "#dc2626", fontSize: 13 }}>{errMsg}</div>}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn" disabled={busy} onClick={() => setConfirm(false)}>
                返回
              </button>
              <button className="btn btn-primary" disabled={busy} onClick={handleConfirmJoinOrCreate}>
                {busy ? "提交中…" : isCreate ? "同意并创建" : "同意并加入"}
              </button>
            </div>
          </div>
          {guideCard}
        </div>
      );
    }

    return (
      <div className="friends-split">
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="row-bar">
            <div>
              <strong style={{ fontSize: 18 }}>
                {joinMode === "create" ? "创建好友小组" : joinMode === "recover" ? "恢复小组身份" : "加入好友小组"}
              </strong>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                {joinMode === "recover"
                  ? "在新电脑上凭恢复口令找回原有成员或群主身份，原设备凭证将自动失效。"
                  : "与同事或好友组队，每日轻松比拼键鼠活跃度。"}
              </div>
            </div>
            {addingGroup && groups.length > 0 && (
              <button
                className="btn"
                onClick={() => {
                  setAddingGroup(false);
                  setConfirm(false);
                }}
              >
                返回小组
              </button>
            )}
          </div>

          <div className="segmented" style={{ alignSelf: "flex-start" }}>
            {(
              [
                ["join", "加入小组"],
                ["create", "创建小组"],
                ["recover", "找回身份"],
              ] as [JoinMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                className={`seg-btn ${joinMode === m ? "active" : ""}`}
                onClick={() => {
                  setJoinMode(m);
                  setConfirm(false);
                  setErrMsg(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {joinMode === "recover" ? (
            <input
              className="input"
              style={{ fontFamily: "monospace" }}
              placeholder="恢复口令（例如 KMR-REC-XXXX-XXXX-XXXX-XXXX）"
              value={recoveryInput}
              onChange={(e) => setRecoveryInput(e.target.value)}
            />
          ) : joinMode === "create" ? (
            <>
              <input
                className="input"
                placeholder="小组名称"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                className="input"
                placeholder="组内昵称（1–24 字符）"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </>
          ) : (
            <>
              <input
                className="input"
                placeholder="8 位小组邀请码（或粘贴 keymouserank:// 邀请链接）"
                value={invite}
                onChange={async (e) => {
                  const val = e.target.value;
                  if (val.startsWith("keymouserank://")) {
                    const parsed = await api.parseInvitationLink(val);
                    if (parsed) {
                      setInvite(parsed.code);
                      if (parsed.endpoint && !isOfficialUrl(parsed.endpoint)) {
                        setServiceMode("custom");
                        setCustomEndpoint(parsed.endpoint);
                      } else {
                        setServiceMode("official");
                      }
                      return;
                    }
                  }
                  setInvite(val);
                }}
              />
              <input
                className="input"
                placeholder="组内昵称（1–24 字符）"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="row-bar">
              <div className="segmented">
                <button
                  className={`seg-btn ${serviceMode === "official" ? "active" : ""}`}
                  onClick={() => {
                    setServiceMode("official");
                    setDiagnostic(null);
                  }}
                >
                  官方托管
                </button>
                <button
                  className={`seg-btn ${serviceMode === "custom" ? "active" : ""}`}
                  onClick={() => {
                    setServiceMode("custom");
                    setDiagnostic(null);
                  }}
                >
                  自定义 / 自建
                </button>
              </div>
              <button className="btn" onClick={handleTest} disabled={busy || !activeEndpoint}>
                {busy ? "测试中…" : "测试连接"}
              </button>
            </div>
            {serviceMode === "custom" && (
              <input
                className="input"
                placeholder="远程服务使用 HTTPS；本机联调用 http://127.0.0.1:8765"
                value={customEndpoint}
                onChange={(e) => setCustomEndpoint(e.target.value)}
              />
            )}
            {diagnostic && (
              <div style={{ fontSize: 12, color: diagnostic.ok ? "#16a34a" : "#ea580c" }}>
                {diagnostic.ok ? "✓ " : "⚠ "}
                {diagnostic.message}
              </div>
            )}
          </div>

          {errMsg && <div style={{ color: "#dc2626", fontSize: 13 }}>{errMsg}</div>}

          <div
            className="row-bar"
            style={{ borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 2 }}
          >
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              将连接至 {serviceOriginLabel(activeEndpoint)}
              {joinMode==="join" && <p>{invite && !validCode
                ? t("请输入 8 位邀请码，使用 A–Z 或 2–9。","Enter 8 characters using A–Z or 2–9.",lang)
                : t("核对主机后再查询。查询只发送邀请码。","Verify the host before looking up the code.",lang)}</p>}
            </span>
            <button className="btn btn-primary" disabled={!canProceedJoinForm || busy} onClick={handlePrimaryProceed}>
              {busy
                ? "处理中…"
                : joinMode === "create"
                  ? "创建小组"
                  : joinMode === "recover"
                    ? "找回并恢复身份"
                    : "确认服务并查询"}
            </button>
          </div>
        </div>
        {guideCard}
      </div>
    );
  }

  const membership = activeSession.membership;
  const policy = activeSession.privacy;
  const verified = policy?.identityVerified && policy.remote;
  const wholePending = policy?.pending.some(item=>item.kind==="disable"||item.kind==="leave");
  const canManage = !!verified && verified.owner && !policy?.staleLeave && !wholePending;
  const canShare = !!verified && verified.sharing === true && activeSession.sharing &&
    !wholePending && !policy?.staleLeave && !policy?.sharingPaused && !policy?.blocked && !policy?.unsaved;
  const challengeAllowed = canShare && !!verified && verified.challengeSharing === true &&
    !policy?.pending.some(item=>item.kind==="disableChallenge");
  const challengeParticipating =
    challengeAllowed &&
    activeSession.challengeSharing === true &&
    (!activeChallenge || (activeChallenge.weekStart <= snapshot.today && snapshot.today <= activeChallenge.weekEnd));
  const { primary: qKey, alt: qAltKey } = challengeParticipating
    ? todayQualifyingKeys(snapshot)
    : { primary: null, alt: null };
  const promptText =
    activeChallenge && challengeParticipating
      ? contributionPrompt(activeChallenge, qKey, qAltKey) ?? "本周挑战进度很棒，继续保持！"
      : activeSession.challengeSharing
        ? "正在等待本周挑战进度更新。"
        : "参加挑战后，你的常用键和光标里程可以为小组贡献进度。";
  const personalCurrentAward =
    challengeParticipating && activeChallenge?.personalAwards
      ? activeChallenge.personalAwards
          .filter((a) => a.weekStart === activeChallenge.weekStart)
          .sort((a, b) => (b.tier ?? 1000) - (a.tier ?? 1000))[0] ?? null
      : null;

  const columns: { key: SortColumn; label: string; align?: "left" | "right" }[] = [
    { key: "rank", label: "按键名次" },
    { key: "nickname", label: "昵称" },
    { key: "topKey", label: "最常用键" },
    { key: "presses", label: "按键总次数", align: "right" },
    { key: "distance", label: "光标移动", align: "right" },
    { key: "left", label: "左键点击", align: "right" },
    { key: "right", label: "右键点击", align: "right" },
    { key: "kudos", label: "点赞", align: "right" },
  ];

  const recaps = activeChallenge?.recaps ?? [];
  const activeRecap = recaps.find((r) => r.weekStart === selectedRecapWeek) ?? recaps[0] ?? null;

  const refreshedTime = board?.refreshedAt
    ? new Date(board.refreshedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false })
    : null;

  const inviteUrl =
    membership.invite && activeSession.url.startsWith("https://")
      ? `${activeSession.url.replace(/\/$/, "")}/join/${membership.invite}`
      : membership.invite
        ? `keymouserank://join?server=${encodeURIComponent(activeSession.url.replace(/\/$/, ""))}&invite=${membership.invite}`
        : "";

  const detail = modal === "management" || (modal === "awards" && !!activeChallenge) ||
    (modal === "recap" && !!activeRecap) || (modal === "invite" && !!membership.invite);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}
      onKeyDown={e => {
        if (detail && e.key === "Escape" && !e.nativeEvent.isComposing && !document.querySelector("dialog[open]")) {
          setModal(null);
        }
      }}>
      {detail ? <button style={{alignSelf:"flex-start"}} className="btn" autoFocus
        onClick={()=>setModal(null)}>‹ {t("返回好友榜","Back to friends",lang)}</button> : <>
      <div className="row-bar" style={{ flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {groups.length > 1 ? (
            <select
              className="select"
              value={membership.id}
              onChange={(e) => runAction(async () => onFriendsChange(await api.friendsSelectGroup(e.target.value)))}
            >
              {groups.map((g) => (
                <option key={g.membership.id} value={g.membership.id}>
                  {g.membership.title}（{g.membership.nickname}）
                </option>
              ))}
            </select>
          ) : (
            <strong style={{ fontSize: 18 }}>{membership.title}</strong>
          )}
          <span className="pill">{serviceOriginLabel(activeSession.url)}</span>
          {canShare && <small role="status">{t("已加入","Joined",lang)} · {joinStatus}</small>}
          {(macCount > 0 || winCount > 0) && (
            <span className="pill" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}>
              {macCount > 0 ? `Mac ${macCount}` : ""}
              {macCount > 0 && winCount > 0 ? " · " : ""}
              {winCount > 0 ? `Win ${winCount}` : ""}
            </span>
          )}
          <button
            className="btn"
            title="加入或创建新小组"
            onClick={() => {
              setJoinMode("join");
              setConfirm(false);
              setDiagnostic(null);
              setErrMsg(null);
              setAddingGroup(true);
            }}
          >
            +
          </button>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            className="btn"
            disabled={busy || !verified || wholePending || policy?.staleLeave}
            onClick={() => {
              setEditingNickname(membership.nickname);
              setModal("nickname");
            }}
          >
            改昵称
          </button>
          <button
            className="btn"
            disabled={busy || !verified || wholePending || policy?.staleLeave}
            onClick={() => {
              setRecoveryReply(null);
              setCopyFeedback("");
              setModal("recovery");
            }}
          >
            恢复口令
          </button>
          {canManage && (
            <button
              className="btn"
              disabled={activeSession.pending === "leave"}
              onClick={() =>
                runAction(async () => {
                  const rows = await api.friendsLoadMembers(membership.id);
                  setManagedMembers(rows);
                  setModal("management");
                })
              }
            >
              管理
            </button>
          )}
          <div className="segmented">
            <button
              className={`seg-btn ${boardPeriod === "daily" ? "active" : ""}`}
              onClick={() => setBoardPeriod("daily")}
            >
              {t("今日", "Today", lang)}
            </button>
            <button
              className={`seg-btn ${boardPeriod === "weekly" ? "active" : ""}`}
              onClick={() => {
                setBoardPeriod("weekly");
                void runAction(async () =>
                  onFriendsChange(await api.friendsWeeklyBoard(membership.id))
                );
              }}
            >
              {t("本周", "Week", lang)}
            </button>
            <button
              className={`seg-btn ${boardPeriod === "monthly" ? "active" : ""}`}
              onClick={() => {
                setBoardPeriod("monthly");
                void runAction(async () =>
                  onFriendsChange(await api.friendsMonthlyBoard(membership.id, snapshot.today.slice(0, 7)))
                );
              }}
            >
              {t("本月", "Month", lang)}
            </button>
          </div>
          {boardPeriod === "daily" && (
            <select
              className="select"
              value={day}
              onChange={(e) => {
                const nextDay = e.target.value;
                setDay(nextDay);
                runAction(async () => onFriendsChange(await api.friendsRefresh(nextDay)));
              }}
            >
              {recentBeijingDays(30, snapshot.today).map((d) => (
                <option key={d} value={d}>
                  {d === snapshot.today ? `今天 · ${formatDayLabel(d)}` : formatDayLabel(d)}
                </option>
              ))}
            </select>
          )}
          <button
            className="btn"
            disabled={!activeChallenge}
            onClick={() => setModal("awards")}
          >
            🏅 小组奖章
          </button>
          {membership.invite && (
            <button
              className="btn btn-primary"
              disabled={!activeChallenge || activeChallenge.weekEnd < snapshot.today || activeSession.pending != null}
              onClick={() => {
                setCopyFeedback("");
                setModal("invite");
              }}
            >
              邀请好友
            </button>
          )}
        </div>
      </div>

      {activeChallenge ? (
        <>
          <div className="grid-2" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="card card-tinted">
              <div className="row-bar">
                <strong>本周键帽收集</strong>
                <span style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                  {activeChallenge.keys.length} / 6
                </span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                {formatWeekLabel(activeChallenge.weekStart, activeChallenge.weekEnd)}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 6, marginTop: 10 }}>
                {Array.from({ length: 6 }).map((_, i) => {
                  const keyName = activeChallenge.keys[i];
                  return keyName ? (
                    <span
                      key={keyName}
                      style={{
                        textAlign: "center",
                        padding: "5px 4px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        background: "var(--surface-solid)",
                        border: "1px solid var(--border)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={keyName}
                    >
                      {keyName}
                    </span>
                  ) : (
                    <span
                      key={i}
                      style={{
                        textAlign: "center",
                        padding: "5px 4px",
                        borderRadius: 6,
                        fontSize: 12,
                        color: "var(--text-muted)",
                        border: "1px dashed var(--border)",
                      }}
                    >
                      ?
                    </span>
                  );
                })}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
                {activeChallenge.keys.length === 6
                  ? "已集齐 · 奖章已解锁"
                  : qKey && !activeChallenge.keys.includes(qKey)
                    ? `你的「${qKey}」有望成为第 ${activeChallenge.keys.length + 1} 颗 · 零点结算`
                    : qKey && qAltKey && !activeChallenge.keys.includes(qAltKey)
                      ? `「${qKey}」已收录 · 备选键「${qAltKey}」有望补上第 ${activeChallenge.keys.length + 1} 颗`
                      : qKey
                        ? `你的「${qKey}」本周已收录`
                        : "每天结算一次，集齐 6 种键帽解锁奖章。"}
              </div>
            </div>

            <div className="card">
              <div className="row-bar">
                <strong>光标迷你马拉松</strong>
                <span style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                  {Math.floor(Math.min(nextMarathonGoal(activeChallenge.meters), activeChallenge.meters)).toLocaleString()} /{" "}
                  {nextMarathonGoal(activeChallenge.meters).toLocaleString()} 米
                </span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                {formatWeekLabel(activeChallenge.weekStart, activeChallenge.weekEnd)}
              </div>
              <div className="progress-track" style={{ marginTop: 10 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, (activeChallenge.meters / nextMarathonGoal(activeChallenge.meters)) * 100)}%`,
                    background: "var(--secondary)",
                  }}
                />
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
                {marathonStatusText(activeChallenge)}
              </div>
              {personalCurrentAward && (
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--secondary)", marginTop: 4 }}>
                  🏅 已获得个人 {Math.round((personalCurrentAward.tier ?? 1000) / 1000)} 公里阶段章
                </div>
              )}
            </div>
          </div>

          {activeChallenge.scrollMeters != null && (
            <div className="card" style={{ padding: "10px 14px" }}>
              <div className="row-bar">
                <strong>🌊 {t("本周挑战 · 滚轮冲浪手", "Weekly Challenge · Scroll Surfer", lang)}</strong>
                <span style={{ fontSize: 12, color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                  {t("约 ", "~", lang)}
                  {Math.min(activeChallenge.scrollGoal ?? 100, activeChallenge.scrollMeters).toFixed(1)} /{" "}
                  {(activeChallenge.scrollGoal ?? 100).toFixed(0)} m
                </span>
              </div>
              <div className="progress-track" style={{ marginTop: 6 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, (activeChallenge.scrollMeters / (activeChallenge.scrollGoal ?? 100)) * 100)}%`,
                    background: "var(--highlight)",
                  }}
                />
              </div>
              <div className="row-bar" style={{ marginTop: 6, fontSize: 12, color: "var(--text-muted)" }}>
                <span>
                  {activeChallenge.scrollComplete
                    ? t("已达成小组滚轮冲浪手奖章", "Scroll Surfer badge unlocked!", lang)
                    : t("全组共同滚轮冲刺 100 米（估算）", "Group sprint to 100 m total scroll (est.)", lang)}
                </span>
                {(activeChallenge.ownScrollMeters ?? 0) > 0 && (
                  <span>
                    {t("我的贡献", "My scroll", lang)}: {t("约 ", "~", lang)}
                    {(activeChallenge.ownScrollMeters ?? 0).toFixed(1)} m{t("（估算）", " (est.)", lang)}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="row-bar">
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{promptText}</span>
            <button
              className="btn"
              disabled={!activeSession.sharing || activeSession.pending != null || busy}
              onClick={() => {
                if (challengeParticipating) {
                  void runAction(async () =>
                    onFriendsChange(await api.friendsSetChallengeSharing(membership.id, false))
                  );
                } else {
                  setModal("confirmChallenge");
                }
              }}
            >
              {challengeParticipating ? "停止挑战共享" : "参加挑战"}
            </button>
          </div>

          {activeChallenge.snapshotDay === snapshot.today && (
            <div
              className="card"
              style={{
                padding: "9px 12px",
                background: "var(--primary-soft)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 13,
              }}
            >
              <strong>👥 今日默契键</strong>
              <span style={{ color: "var(--text-muted)" }}>
                {activeChallenge.todayMatch ? formatKeyMatch(activeChallenge.todayMatch) : "等两位成员的最常用键相遇"}
              </span>
            </div>
          )}
        </>
      ) : (
        board &&
        !isOffline &&
        !busy && (
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>更新好友榜服务后可查看小组挑战。</div>
        )
      )}

      {!activeChallenge && activeSession.challengeSharing && activeSession.sharing && (
        <button
          className="btn"
          disabled={busy || activeSession.pending != null}
          onClick={() =>
            runAction(async () => onFriendsChange(await api.friendsSetChallengeSharing(membership.id, false)))
          }
        >
          {lang === "en" ? "Stop challenge sharing" : "停止挑战共享"}
        </button>
      )}
      {activeChallenge && !activeSession.pending && <WeeklyTheme challenge={activeChallenge} en={lang==="en"} />}
      {!activeSession.pending && <PairGames
        key={`pair-games:${membership.id}`} groupId={membership.id} en={lang==="en"} busy={busy} offline={isOffline}
        sharing={challengeAllowed && activeSession.challengeSharing===true}
        waiting={!!(activeSession.pairRemovals?.disable || activeSession.pairRemovals?.ids.length)}
        session={friends.pairsByGroup?.[membership.id]}
        refresh={()=>void performSilentRefresh(day)}
        send={(action,id,body)=>void runAction(async()=>onFriendsChange(await api.friendsPair(membership.id,action,id,body)))}
      />}
      <CustomEvents
        key={`custom-events:${membership.id}`}
        group={activeSession}
        en={lang === "en"}
        offline={isOffline}
        busy={busy}
        send={(action, id, body) =>
          runAction(async () => onFriendsChange(await api.friendsEvent(membership.id, action, id, body)))
        }
      />
      {(activeSession.pending != null || !!policy?.pending.length || isOffline || !canShare || friends.notice || errMsg) && (
        <div
          className="card"
          style={{ padding: 10, fontSize: 13, color: "var(--text)", background: "var(--primary-soft)", textAlign: "center" }}
        >
          {errMsg ||
            (!verified || policy?.staleLeave || policy?.blocked || policy?.unsaved
              ? t("共享状态待核对，请前往隐私中心。","Review sharing in Privacy.",lang)
              : policy?.pending.length
              ? t("有项目待撤回，其他已授权项目独立处理。","Pending withdrawals. Other permissions are independent.",lang)
              : policy?.sharingPaused
                ? t("本机已暂停本组共享，已上传的成绩保留。请在隐私中心继续。","Sharing is paused here. Previous scores remain. Resume in Privacy.",lang)
              : isOffline
                ? isLoopbackUrl(activeSession.url)
                  ? "当前小组连接本机联调地址（未启动）· 可点击上方「+」加入官方托管小组，或在「设置 → 好友榜」移除本机旧组"
                  : "当前离线 · 恢复连接后自动补传"
                : !activeSession.sharing
                  ? t("我已停止向本组发送","My sharing is stopped",lang)
                  : friends.notice)}
          <button className="btn" style={{marginInlineStart:10}} data-origin="friends-status" onClick={()=>openSharing(membership.id)}>
            {t("管理我的共享","Manage my sharing",lang)}
          </button>
        </div>
      )}

      {canShare && (
        <div className="card row-bar" style={{ padding: "8px 12px", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>
              {t("状态：", "Status:", lang)}
            </span>
            {MEMBER_STATUS_OPTIONS.map((opt) => {
              const currentStatus = friends.myStatusByGroup?.[membership.id];
              const active = currentStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  className={`btn ${active ? "btn-primary" : ""}`}
                  style={{ padding: "3px 9px", fontSize: 12 }}
                  disabled={busy}
                  onClick={() =>
                    void runAction(async () =>
                      onFriendsChange(await api.friendsSetStatus(membership.id, active ? null : opt.id))
                    )
                  }
                >
                  {opt.emoji} {lang === "en" ? opt.en : opt.zh}
                </button>
              );
            })}
          </div>
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {t("手动选择 · 次日零点清空 · 不探测前台应用", "Manual only · Clears at midnight · No app tracking", lang)}
          </span>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        {boardPeriod !== "daily" ? (
          (() => {
            const isWeekly = boardPeriod === "weekly";
            const periodBoard = isWeekly
              ? friends.weeklyBoardsByGroup?.[membership.id]
              : friends.monthlyBoardsByGroup?.[membership.id];
            return (
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("名次", "Rank", lang)}</th>
                    <th>{t("昵称", "Member", lang)}</th>
                    <th style={{ textAlign: "right" }}>{t("活跃天", "Days", lang)}</th>
                    <th style={{ textAlign: "right" }}>
                      {isWeekly ? t("本周按键", "Week Presses", lang) : t("本月按键", "Month Presses", lang)}
                    </th>
                    <th style={{ textAlign: "right" }}>
                      {isWeekly ? t("本周光标", "Week Distance", lang) : t("本月光标", "Month Distance", lang)}
                    </th>
                    <th style={{ textAlign: "right" }}>
                      {isWeekly ? t("本周获赞", "Week Kudos", lang) : t("本月获赞", "Month Kudos", lang)}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {!periodBoard ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                        {busy
                          ? isWeekly
                            ? t("正在加载本周榜单…", "Loading weekly board…", lang)
                            : t("正在加载本月榜单…", "Loading monthly board…", lang)
                          : isWeekly
                            ? t("点击刷新获取本周榜单", "Click Refresh to load weekly board", lang)
                            : t("点击刷新获取本月榜单", "Click Refresh to load monthly board", lang)}
                      </td>
                    </tr>
                  ) : (
                    periodBoard.members.map((m, idx) => {
                      const own = m.id === membership.id;
                      const stLabel = statusOptionLabel(m.status, lang);
                      const kudosVal = isWeekly ? (m.kudosWeek ?? 0) : (m.kudosMonth ?? 0);
                      return (
                        <tr key={m.id} className={own ? "own" : ""}>
                          <td>#{idx + 1}</td>
                          <td>
                            {own ? `${t("我", "Me", lang)} · ${m.nickname}` : m.nickname}
                            {m.platform === "macos" && <span className="badge-platform mac">Mac</span>}
                            {m.platform === "windows" && <span className="badge-platform win">Win</span>}
                            {stLabel && (
                              <span className="pill" style={{ marginLeft: 6, fontSize: 11 }}>{stLabel}</span>
                            )}
                          </td>
                          <td style={{ textAlign: "right" }}>{m.activeDays}</td>
                          <td style={{ textAlign: "right" }}>{m.presses != null ? m.presses.toLocaleString() : "—"}</td>
                          <td style={{ textAlign: "right" }}>
                            {m.distance != null ? formatMeters(m.distance * REF_METERS_PER_POINT) : "—"}
                          </td>
                          <td style={{ textAlign: "right" }}>♥ {kudosVal}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            );
          })()
        ) : (
        <table className="table">
          <thead>
            <tr>
              {columns.map((col) => {
                const selected = sortCol === col.key;
                return (
                  <th key={col.key} style={{ textAlign: col.align ?? "left" }}>
                    <button
                      type="button"
                      className={`th-sort-btn ${selected ? "selected" : ""}`}
                      onClick={() => handleSort(col.key)}
                    >
                      {col.label}
                      <span style={{ fontSize: 10 }}>{selected ? (ascending ? "▲" : "▼") : "⇅"}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {!board ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                  {busy ? "正在加载…" : "该日期暂无已同步的榜单"}
                </td>
              </tr>
            ) : rankedRows.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                  该日期暂无成员记录
                </td>
              </tr>
            ) : (
              rankedRows.map(({ row: m, rank }) => {
                const own = m.id === membership.id;
                const liked = m.likedByMe === true;
                const count = m.kudosToday ?? 0;
                const weekCount = m.kudosWeek ?? count;
                return (
                  <tr key={m.id} className={own ? "own" : ""}>
                    <td>{rank != null ? rank : "—"}</td>
                    <td>
                      {own ? `我 · ${m.nickname}` : m.nickname}
                      {m.platform === "macos" && <span className="badge-platform mac">Mac</span>}
                      {m.platform === "windows" && <span className="badge-platform win">Win</span>}
                      {statusOptionLabel(m.status, lang) && (
                        <span className="pill" style={{ marginLeft: 6, fontSize: 11 }}>
                          {statusOptionLabel(m.status, lang)}
                        </span>
                      )}
                    </td>
                    <td>{m.topKey ? `${displayKeyName(m.topKey, lang)} · ${(m.topKeyCount ?? 0).toLocaleString()} 次` : "—"}</td>
                    <td style={{ textAlign: "right" }}>{m.presses != null ? m.presses.toLocaleString() : "—"}</td>
                    <td style={{ textAlign: "right" }}>
                      {m.distance != null ? formatMeters(m.distance * REF_METERS_PER_POINT) : "—"}
                    </td>
                    <td style={{ textAlign: "right" }}>{m.leftClicks != null ? m.leftClicks.toLocaleString() : "—"}</td>
                    <td style={{ textAlign: "right" }}>{m.rightClicks != null ? m.rightClicks.toLocaleString() : "—"}</td>
                    <td style={{ textAlign: "right" }}>
                      {own ? (
                        <span title={`本周获赞 ${weekCount} 次`} style={{ color: count > 0 ? "var(--highlight)" : "var(--text-muted)" }}>
                          {count > 0 ? `♥ ${count}` : "♡"}
                        </span>
                      ) : (
                        <button
                          className="btn"
                          style={{
                            padding: "3px 8px",
                            color: liked ? "var(--highlight)" : "var(--text-muted)",
                          }}
                          disabled={!canShare || isOffline || busy}
                          title={liked ? `取消点赞 · 本周获赞 ${weekCount} 次` : `给 TA 点赞 · 本周获赞 ${weekCount} 次`}
                          onClick={() =>
                            runAction(async () =>
                              onFriendsChange(await api.friendsToggleKudos(membership.id, m.id, day))
                            )
                          }
                        >
                          {liked ? "♥" : "♡"} {count > 0 ? count : ""}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        )}
      </div>

      <div className="row-bar">
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {refreshedTime ? `上次更新 ${refreshedTime}` : ""}
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn"
            disabled={recaps.length === 0}
            onClick={() => {
              setSelectedRecapWeek(recaps[0]?.weekStart ?? null);
              setModal("recap");
            }}
          >
            每周回顾
          </button>
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              runAction(async () => {
                const refreshed = await api.friendsRefresh(day);
                if (boardPeriod === "weekly") {
                  onFriendsChange(await api.friendsWeeklyBoard(membership.id));
                } else if (boardPeriod === "monthly") {
                  onFriendsChange(await api.friendsMonthlyBoard(membership.id, snapshot.today.slice(0, 7)));
                } else {
                  onFriendsChange(refreshed);
                }
              })
            }
          >
            {isOffline && !challengeParticipating ? "重试" : "刷新"}
          </button>
          {onOpenShare && (
            <button
              className="btn btn-primary"
              disabled={snapshot.current.presses === 0 && snapshot.current.distance === 0}
              onClick={onOpenShare}
            >
              晒我的
            </button>
          )}
        </div>
      </div>

      </>}
      {modal === "confirmChallenge" && (
        <TaskDialog label="参加小组挑战" cancel={()=>setModal(null)}>
            <strong style={{ fontSize: 16 }}>参加小组挑战？</strong>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6 }}>
              开启后，组员可查看你每天的最常用键及次数、左右键点击总数。每日光标米数、滚轮米数与格数、有效按键总数及备选常用键和次数（除退格/空格）用于结算挑战与本周趣榜。停止共享会撤回个人统计与阶段章，已颁发的小组奖章会保留。
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>

              <button
                className="btn btn-primary"
                onClick={() =>
                  runAction(async () => {
                    onFriendsChange(await api.friendsSetChallengeSharing(membership.id, true));
                    setModal(null);
                  })
                }
              >
                同意并参加
              </button>
              <button data-safe className="btn" onClick={() => setModal(null)}>
                取消
              </button>
            </div>
        </TaskDialog>
      )}

      {modal === "awards" && activeChallenge && (
        <section className="card friends-detail">
            <strong style={{ fontSize: 18 }}>{membership.title}</strong>
            <div style={{ fontSize: 13, color: "var(--text-muted)", margin: "4px 0 12px" }}>小组奖章</div>
            {activeChallenge.awards.length === 0 && (activeChallenge.personalAwards?.length ?? 0) === 0 ? (
              <div style={{ padding: "36px 0", textAlign: "center", color: "var(--text-muted)" }}>
                完成本周挑战后，奖章会收藏在这里。
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {activeChallenge.awards.length > 0 && (
                  <div className="award-grid">
                    {activeChallenge.awards.map((award) => {
                      const meta = awardMeta(award.kind);
                      return (
                        <div key={award.id} className="award-card">
                          <div style={{ fontSize: 24 }}>{award.kind === "keys" ? "⌨️" : "🏅"}</div>
                          <span className="pill" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}>
                            {meta.badge}
                          </span>
                          <strong>{meta.title}</strong>
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {formatDayLabel(award.completed)} · {meta.goal}
                          </span>
                          {award.kind === "keys" && award.keys.length > 0 && (
                            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
                              {award.keys.map((k) => (
                                <span key={k} className="kbd-pill" style={{ fontSize: 11 }}>
                                  {k}
                                </span>
                              ))}
                            </div>
                          )}
                          <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text-muted)" }}>
                            {award.id}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {challengeParticipating && (activeChallenge.personalAwards?.length ?? 0) > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <strong>我的阶段章</strong>
                    {activeChallenge.personalAwards!.map((pa) => (
                      <div
                        key={`${pa.weekStart}:${pa.tier ?? 1000}`}
                        className="row-bar"
                        style={{ padding: "8px 12px", background: "var(--surface-muted)", borderRadius: 8 }}
                      >
                        <span style={{ fontWeight: 600, color: "var(--secondary)" }}>
                          🏅 个人 {Math.round((pa.tier ?? 1000) / 1000)} 公里阶段章
                        </span>
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {formatDayLabel(pa.weekStart)}当周 · {formatDayLabel(pa.completed)}达成
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

        </section>
      )}

      {studio && <ShareCard snapshot={snapshot} friends={friends} template={studio} recap={activeRecap ?? undefined} close={()=>setStudio(null)} />}
      {modal === "recap" && activeRecap && (
        <section className="card friends-detail">
            <div className="row-bar" style={{ marginBottom: 12 }}>
              <strong style={{ fontSize: 17 }}>每周小组回顾</strong>
              <button className="btn" onClick={()=>setStudio("recap")}>{t("分享周报","Share recap",lang)}</button>
              <select
                className="select"
                value={activeRecap.weekStart}
                onChange={(e) => setSelectedRecapWeek(e.target.value)}
              >
                {recaps.map((r) => (
                  <option key={r.weekStart} value={r.weekStart}>
                    {formatWeekLabel(r.weekStart, r.weekEnd)}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="card card-tinted">
                <div className="row-bar">
                  <strong>键帽收集</strong>
                  <span>{activeRecap.keys.length} / 6</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {activeRecap.keys.length > 0 ? (
                    activeRecap.keys.map((k) => (
                      <span key={k} className="kbd-pill">
                        {k}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>本周暂无收录键帽</span>
                  )}
                </div>
              </div>
              <div className="card">
                <div className="row-bar">
                  <strong>小组接力</strong>
                  <span>{formatMeters(activeRecap.meters)}</span>
                </div>
              </div>
              {activeRecap.match && (
                <div style={{ fontSize: 13 }}>👥 本周默契键 · {formatKeyMatch(activeRecap.match, true)}</div>
              )}
              {activeRecap.funAwards && activeRecap.funAwards.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <strong style={{ fontSize: 13 }}>✨ 本周小组趣榜</strong>
                  {activeRecap.funAwards.map((fa) => (
                    <div
                      key={`${fa.title}:${fa.nickname}`}
                      className="row-bar"
                      style={{ padding: "7px 10px", background: "var(--surface-muted)", borderRadius: 8, fontSize: 12.5 }}
                    >
                      <span>
                        <span className="pill" style={{ marginRight: 6 }}>
                          {fa.title}
                        </span>
                        <strong>{fa.nickname}</strong>
                      </span>
                      <span style={{ color: "var(--text-muted)" }}>{fa.detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
        </section>
      )}

      {modal === "nickname" && (
        <TaskDialog label="修改昵称" cancel={()=>setModal(null)}>
            <strong>修改组内昵称</strong>
            <input
              className="input"
              placeholder="新昵称（1 到 24 个可见字符）"
              value={editingNickname}
              onChange={(e) => setEditingNickname(e.target.value)}
              style={{ margin: "12px 0 8px" }}
            />
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 12 }}>
              仅修改当前小组中的展示名称，历史与本周趣榜会即时更新。
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>

              <button
                data-submit className="btn btn-primary"
                disabled={busy || !editingNickname.trim()}
                onClick={() =>
                  runAction(async () => {
                    onFriendsChange(await api.friendsUpdateNickname(membership.id, editingNickname));
                    setModal(null);
                  })
                }
              >
                保存
              </button>
              <button data-safe className="btn" onClick={() => setModal(null)}>
                取消
              </button>
            </div>
        </TaskDialog>
      )}

      {modal === "recovery" && (
        <TaskDialog label="恢复口令" cancel={()=>setModal(null)}>
            <strong>小组身份恢复口令</strong>
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
              无需注册账号。若需更换电脑或重装系统，可生成一枚 7 天有效的一次性口令，在新设备找回当前小组身份与历史进度；恢复后旧设备凭证将立即失效。
            </p>
            {recoveryReply && (
              <div style={{ padding: 12, background: "var(--surface-muted)", borderRadius: 8, fontFamily: "monospace", fontSize: 15, marginBottom: 10 }}>
                <div style={{ textAlign: "center", fontWeight: 700 }}>{recoveryReply.recoveryCode}</div>
                <div className="row-bar" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 8 }}>
                  <span>有效期至 {recoveryReply.expiresAt}（单次有效）</span>
                  <button
                    className="btn"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(recoveryReply.recoveryCode);
                      setCopyFeedback("已复制恢复口令，请妥善保存");
                    }}
                  >
                    复制口令
                  </button>
                </div>
                {copyFeedback && <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4 }}>{copyFeedback}</div>}
              </div>
            )}
            <div className="row-bar" style={{ marginTop: 12 }}>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    setCopyFeedback("");
                    const generation=++recoveryGeneration.current;
                    const reply=await api.friendsGenerateRecovery(membership.id);
                    if(generation===recoveryGeneration.current) setRecoveryReply(reply);
                  })
                }
              >
                {recoveryReply ? "重新生成" : "生成恢复口令"}
              </button>
              <button data-safe className="btn btn-primary" onClick={() => setModal(null)}>
                完成
              </button>
            </div>
        </TaskDialog>
      )}

      {modal === "invite" && membership.invite && (
        <section className="card friends-detail">
            <strong>邀请好友加入 {membership.title}</strong>
            <button className="btn" onClick={()=>setStudio("invite")}>{t("分享邀请卡","Share invitation",lang)}</button>
            <div
              style={{
                margin: "12px 0",
                padding: 14,
                background: "var(--surface-muted)",
                borderRadius: 10,
                textAlign: "center",
                fontSize: 22,
                fontFamily: "monospace",
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              {membership.invite}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", wordBreak: "break-all" }}>
              邀请链接：{inviteUrl}
            </div>
            {isLoopbackUrl(activeSession.url) && (
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                当前邀请使用本机联调服务，仅能在本机打开。
              </div>
            )}
            {copyFeedback && <div style={{ fontSize: 12, color: "#16a34a", marginTop: 6 }}>{copyFeedback}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <button
                className="btn"
                onClick={async () => {
                  await navigator.clipboard?.writeText(membership.invite ?? "");
                  setCopyFeedback("已复制邀请码");
                }}
              >
                复制邀请码
              </button>
              <button
                className="btn"
                onClick={async () => {
                  await navigator.clipboard?.writeText(inviteUrl);
                  setCopyFeedback("已复制邀请链接");
                }}
              >
                复制邀请链接
              </button>
            </div>
        </section>
      )}

      {modal === "management" && canManage && (
        <section className="card friends-detail">
            <div className="row-bar">
              <strong>小组管理</strong>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    if (await confirmAction("旧邀请码将立即失效。", "更换邀请码", "取消"))
                      onFriendsChange(await api.friendsRotateInvite(membership.id));
                  })
                }
              >
                更换邀请码
              </button>
            </div>
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              {managedMembers.filter((m) => m.id !== membership.id).length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "8px 0" }}>暂无其他小组成员。</div>
              ) : (
                managedMembers
                  .filter((m) => m.id !== membership.id)
                  .map((m) => (
                    <div key={m.id} className="row-bar" style={{ padding: 8, background: "var(--surface-muted)", borderRadius: 8 }}>
                      <span>{m.nickname}</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn" data-origin="friends-sharing" onClick={()=>openSharing(membership.id)}>
                          {t("前往隐私中心转让","Transfer in Privacy",lang)}
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() =>
                            runAction(async () => {
                              if (!await confirmAction(`将「${m.nickname}」移出小组并删除其组内记录？`, "移除成员", "取消")) return;
                              onFriendsChange(await api.friendsRemoveMember(membership.id, m.id));
                              setManagedMembers((prev) => prev.filter((x) => x.id !== m.id));
                            })
                          }
                        >
                          移除
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 10 }}>
              如需退出小组且仍有其他成员，建议先转让群主再退出。
            </div>

        </section>
      )}
    </div>
  );
}
