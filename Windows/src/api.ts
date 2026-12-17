import { invoke } from "@tauri-apps/api/core";
import { appVersion } from "./utils/version";
import { listen } from "@tauri-apps/api/event";
import type {
  AppSettings, RestoreSummary, InsightSource,
  BackupImportMode,
  ConnectionDiagnostic,
  DailyGoalsConfig,
  DashboardSnapshot,
  FriendMembership,
  FriendRow,
  FriendsStateSnapshot,
  GroupChallenge,
  GroupInvitation,
  GroupSession,
  MonthlyBoardResponse,
  WeeklyBoardResponse,
  RecoveryCodeReply,
  ReleaseCheckReply,
  ShortcutDef,
} from "./types";

export const OFFICIAL_FRIENDS_ENDPOINT = "https://keymouserank.objwep.chatgpt.site";

export function isOfficialUrl(raw: string): boolean {
  return raw.trim().replace(/\/+$/, "").toLowerCase() === OFFICIAL_FRIENDS_ENDPOINT.toLowerCase();
}

export function isLoopbackUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.hostname === "127.0.0.1" || u.hostname === "localhost";
  } catch {
    return false;
  }
}

export function serviceOriginLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || isOfficialUrl(trimmed)) return "官方服务 · " + new URL(OFFICIAL_FRIENDS_ENDPOINT).host;
  try {
    const u = new URL(trimmed);
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") {
      return `本机联调（${u.host}）`;
    }
    return `自定义服务（${u.host}）`;
  } catch {
    return "自定义 / 自建服务";
  }
}
const OFFICIAL_PROXY_PREFIX = "/__kmr_official";
const PREVIEW_SETTINGS_KEY = "kmr_preview_settings_v1";
const PREVIEW_FRIENDS_KEY = "kmr_preview_friends_v1";
const PREVIEW_TOKENS_KEY = "kmr_preview_tokens_v1";

const hasTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!hasTauri()) {
    return browserCall<T>(cmd, args);
  }
  return invoke<T>(cmd, args);
}

export async function listenActivityTick(cb: () => void): Promise<() => void> {
  if (!hasTauri()) return () => {};
  return listen("activity-tick", () => cb());
}

export async function listenFriendsUpdated(cb: () => void): Promise<() => void> {
  if (!hasTauri()) return () => {};
  return listen("friends-updated", () => cb());
}

export const api = {
  insightSources: () => call<InsightSource[]>("insight_sources"),
  historyCheck: (retry: boolean) => call<number>("history_check", { retry }),
  previewRestore: (rawJson: string, mode: BackupImportMode) =>
    call<RestoreSummary>("preview_restore", { rawJson, mode }),
  rollbackJson: () => call<string>("rollback_json"),
  getSnapshot: () => call<DashboardSnapshot>("get_snapshot"),
  setCollectActivity: (enabled: boolean) => call<DashboardSnapshot>("set_collect_activity", { enabled }),
  dismissSedentaryBanner: () => call<DashboardSnapshot>("dismiss_sedentary_banner"),
  updateSettings: (payload: {
    deviceLabel: string;
    countsShortcuts: boolean;
    autostart: boolean;
    theme: string;
    appearance?: string;
    serviceMode: string;
    customEndpoint: string;
    language?: string;
    syncFolder?: string;
    keyboardLayout?: string;
    goals?: DailyGoalsConfig;
  }) => call<DashboardSnapshot>("update_settings", payload),
  syncFolderNow: () => call<DashboardSnapshot>("sync_folder_now"),
  checkUpdates: () => call<ReleaseCheckReply>("check_updates"),
  clearLocalHistory: () => call<DashboardSnapshot>("clear_local_history"),
  exportBackupJson: () => call<string>("export_backup_json"),
  importBackupJson: (rawJson: string, mode: BackupImportMode, customLabel?: string) =>
    call<number>("import_backup_json", { rawJson, mode, customLabel: customLabel ?? null }),
  removeExternalDevice: (deviceId: string) => call<boolean>("remove_external_device", { deviceId }),
  exportSummaryCsv: () => call<string>("export_summary_csv"),
  getShortcutCatalog: () => call<ShortcutDef[]>("get_shortcut_catalog"),
  consumePendingInvite: () => call<GroupInvitation | null>("consume_pending_invite"),
  parseInvitationLink: (raw: string) => call<GroupInvitation | null>("parse_invitation_link", { raw }),

  friendsSnapshot: () => call<FriendsStateSnapshot>("friends_snapshot"),
  friendsTestConnection: (endpoint: string) => call<ConnectionDiagnostic>("friends_test_connection", { endpoint }),
  friendsLookupInvitation: (endpoint: string, invite: string) =>
    call<string>("friends_lookup_invitation", { endpoint, invite }),
  friendsJoinOrCreate: (payload: {
    endpoint: string;
    create: boolean;
    title?: string;
    invite?: string;
    nickname: string;
  }) => call<FriendsStateSnapshot>("friends_join_or_create", payload),
  friendsRecover: (endpoint: string, recoveryCode: string) =>
    call<FriendsStateSnapshot>("friends_recover", { endpoint, recoveryCode }),
  friendsRefresh: (day: string) => call<FriendsStateSnapshot>("friends_refresh", { day }),
  friendsSelectGroup: (groupId: string) => call<FriendsStateSnapshot>("friends_select_group", { groupId }),
  friendsSetSharing: (groupId: string, enabled: boolean) =>
    call<FriendsStateSnapshot>("friends_set_sharing", { groupId, enabled }),
  friendsEvent: (groupId: string, action: string, id: string, params?: object) =>
    call<FriendsStateSnapshot>("friends_event_action", { groupId, action, id, params }),
  friendsPair: (groupId: string, action: string, id: string, params?: object) =>
    call<FriendsStateSnapshot>("friends_pair_action", { groupId, action, id, params }),
  friendsSetChallengeSharing: (groupId: string, enabled: boolean) =>
    call<FriendsStateSnapshot>("friends_set_challenge_sharing", { groupId, enabled }),
  friendsSetSharePlatform: (groupId: string, enabled: boolean) =>
    call<FriendsStateSnapshot>("friends_set_share_platform", { groupId, enabled }),
  friendsSetStatus: (groupId: string, status: string | null) =>
    call<FriendsStateSnapshot>("friends_set_status", { groupId, status }),
  friendsWeeklyBoard: (groupId: string) =>
    call<FriendsStateSnapshot>("friends_weekly_board", { groupId }),
  friendsMonthlyBoard: (groupId: string, month: string) =>
    call<FriendsStateSnapshot>("friends_monthly_board", { groupId, month }),
  friendsToggleKudos: (groupId: string, targetMemberId: string, day: string) =>
    call<FriendsStateSnapshot>("friends_toggle_kudos", { groupId, targetMemberId, day }),
  friendsUpdateNickname: (groupId: string, nickname: string) =>
    call<FriendsStateSnapshot>("friends_update_nickname", { groupId, nickname }),
  friendsTransferOwner: (groupId: string, targetMemberId: string) =>
    call<FriendsStateSnapshot>("friends_transfer_owner", { groupId, targetMemberId }),
  friendsGenerateRecovery: (groupId: string) =>
    call<RecoveryCodeReply>("friends_generate_recovery", { groupId }),
  friendsRotateInvite: (groupId: string) => call<FriendsStateSnapshot>("friends_rotate_invite", { groupId }),
  friendsLoadMembers: (groupId: string) => call<FriendRow[]>("friends_load_members", { groupId }),
  friendsRemoveMember: (groupId: string, memberId: string) =>
    call<FriendsStateSnapshot>("friends_remove_member", { groupId, memberId }),
  friendsLeaveGroup: (groupId: string) => call<FriendsStateSnapshot>("friends_leave_group", { groupId }),
  friendsForceRemoveGroup: (groupId: string) =>
    call<FriendsStateSnapshot>("friends_force_remove_group", { groupId }),
};

// Browser preview mode: local dashboard preview + real friends leaderboard client (via Vite proxy for official server)

class FriendsApiError extends Error {
  kind: "network" | "expired" | "notFound" | "rejected" | "invalid";

  constructor(kind: "network" | "expired" | "notFound" | "rejected" | "invalid", message: string) {
    super(message);
    this.kind = kind;
  }
}

function beijingToday(): string {
  return new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
}

function defaultPreviewSettings(): AppSettings {
  return {
    deviceId: "preview-win",
    deviceLabel: "我的 Windows",
    collectActivity: false,
    countsShortcuts: true,
    autostart: false,
    theme: "ocean",
    appearance: "system",
    serviceMode: "official",
    customEndpoint: OFFICIAL_FRIENDS_ENDPOINT,
  };
}

function loadPreviewSettings(): AppSettings {
  const defaults = defaultPreviewSettings();
  try {
    const raw = localStorage.getItem(PREVIEW_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...defaults,
      ...parsed,
      customEndpoint: parsed.customEndpoint || OFFICIAL_FRIENDS_ENDPOINT,
      serviceMode: parsed.serviceMode || "official",
    };
  } catch {
    return defaults;
  }
}

function savePreviewSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(PREVIEW_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

function buildPreviewSnapshot(settings: AppSettings): DashboardSnapshot {
  const today = beijingToday();
  const sample: DashboardSnapshot = {
    status: settings.collectActivity ? "active" : "paused",
    today,
    current: {
      presses: 4280,
      distance: 92400,
      keys: { 退格: 410, 空格: 520, E: 380, A: 310, 回车: 240, S: 210, I: 195 },
      shortcuts: { "win:ctrl:C": 32, "win:ctrl:V": 18, "win:ctrl:S": 14 },
      mouseClicks: { left: 1120, right: 48, middle: 24 },
      scroll: { verticalPoints: 64800, horizontalPoints: 2100, notches: 120 },
    },
    days: {},
    localDays: {},
    externalDevices: [],
    streak: { currentStreak: 3, longestStreak: 12, weekendBonusDays: 1, bestPressDay: [today, 4280], bestDistanceDay: null },
    unlockedShortcuts: { "win:ctrl:C": today },
    estimatedMetersPerPoint: 0.0254 / 72,
    settings,
  };
  sample.days[today] = sample.current;
  sample.localDays[today] = sample.current;
  return sample;
}

function emptyFriendsState(): FriendsStateSnapshot {
  return {
    workspace: { groups: [], activeGroupId: null },
    activeGroupId: null,
    challengesByGroup: {},
    offlineByGroup: {},
    managedMembersByGroup: {},
    notice: null,
  };
}

function loadFriendsState(): FriendsStateSnapshot {
  try {
    const raw = localStorage.getItem(PREVIEW_FRIENDS_KEY);
    if (!raw) return emptyFriendsState();
    const parsed = JSON.parse(raw) as Partial<FriendsStateSnapshot>;
    const groups = Array.isArray(parsed.workspace?.groups) ? parsed.workspace.groups : [];
    const storedActive = parsed.workspace?.activeGroupId ?? parsed.activeGroupId ?? null;
    const activeGroupId =
      storedActive && groups.some((g) => g.membership.id === storedActive)
        ? storedActive
        : (groups[0]?.membership.id ?? null);
    return {
      workspace: { groups, activeGroupId },
      activeGroupId,
      challengesByGroup: parsed.challengesByGroup ?? {},
      offlineByGroup: parsed.offlineByGroup ?? {},
      managedMembersByGroup: parsed.managedMembersByGroup ?? {},
      notice: parsed.notice ?? null,
    };
  } catch {
    return emptyFriendsState();
  }
}

function saveFriendsState(state: FriendsStateSnapshot): FriendsStateSnapshot {
  const groups = state.workspace.groups;
  const currentActive = state.workspace.activeGroupId ?? state.activeGroupId;
  const activeGroupId =
    currentActive && groups.some((g) => g.membership.id === currentActive)
      ? currentActive
      : (groups[0]?.membership.id ?? null);
  const normalized: FriendsStateSnapshot = {
    ...state,
    workspace: { groups, activeGroupId },
    activeGroupId,
  };
  try {
    localStorage.setItem(PREVIEW_FRIENDS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors in preview mode
  }
  return normalized;
}

function loadTokens(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PREVIEW_TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveTokens(tokens: Record<string, string>): void {
  try {
    localStorage.setItem(PREVIEW_TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

function setToken(groupId: string, token: string): void {
  const tokens = loadTokens();
  tokens[groupId] = token;
  saveTokens(tokens);
}

function getToken(groupId: string): string {
  const token = loadTokens()[groupId];
  if (!token) {
    throw new FriendsApiError("invalid", "缺少小组访问凭证，请重新加入或使用恢复口令。");
  }
  return token;
}

function removeGroupLocally(state: FriendsStateSnapshot, groupId: string): FriendsStateSnapshot {
  const tokens = loadTokens();
  delete tokens[groupId];
  saveTokens(tokens);

  const groups = state.workspace.groups.filter((g) => g.membership.id !== groupId);
  const challengesByGroup = { ...state.challengesByGroup };
  const offlineByGroup = { ...state.offlineByGroup };
  const managedMembersByGroup = { ...state.managedMembersByGroup };
  delete challengesByGroup[groupId];
  delete offlineByGroup[groupId];
  delete managedMembersByGroup[groupId];

  const activeGroupId =
    state.workspace.activeGroupId === groupId ? (groups[0]?.membership.id ?? null) : state.workspace.activeGroupId;
  return saveFriendsState({
    ...state,
    workspace: { groups, activeGroupId },
    activeGroupId,
    challengesByGroup,
    offlineByGroup,
    managedMembersByGroup,
  });
}

function validateServerUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new FriendsApiError("invalid", "请填写好友榜服务地址。远程服务需要使用 HTTPS。");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new FriendsApiError("invalid", "服务地址格式无效。");
  }
  const host = parsed.hostname;
  if (!host) {
    throw new FriendsApiError("invalid", "服务地址缺少主机名。");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new FriendsApiError("invalid", "服务地址不支持附带用户信息、查询参数或锚点。");
  }
  const isLoopback = host.toLowerCase() === "127.0.0.1" || host.toLowerCase() === "localhost";
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLoopback)) {
    throw new FriendsApiError("invalid", "远程服务必须使用 HTTPS（仅本机 127.0.0.1 / localhost 联调允许 HTTP）。");
  }
  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  return `${parsed.origin}${cleanPath}`;
}

function parseInvitationLinkBrowser(raw: string): GroupInvitation | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "keymouserank:" || parsed.hostname !== "join") return null;
    if (parsed.pathname && parsed.pathname !== "/") return null;
    if (parsed.username || parsed.password || parsed.port || parsed.hash) return null;
    const entries = Array.from(parsed.searchParams.entries());
    if (entries.length === 0 || entries.length > 2) return null;
    const rawCode = parsed.searchParams.get("invite")?.trim().toUpperCase() ?? "";
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(rawCode)) return null;
    if (entries.length === 1) {
      return { endpoint: OFFICIAL_FRIENDS_ENDPOINT, code: rawCode };
    }
    const rawServer = parsed.searchParams.get("server");
    if (!rawServer) return null;
    const endpoint = validateServerUrl(rawServer);
    return { endpoint, code: rawCode };
  } catch {
    return null;
  }
}

async function friendsFetch<T>(
  baseUrl: string,
  path: string,
  opts?: { method?: string; token?: string; body?: unknown; groupIdFor401?: string }
): Promise<T> {
  const normalizedBase = validateServerUrl(baseUrl);
  const cleanPath = path.replace(/^\/+/, "");
  const target =
    normalizedBase === OFFICIAL_FRIENDS_ENDPOINT
      ? `${OFFICIAL_PROXY_PREFIX}/${cleanPath}`
      : `${normalizedBase}/${cleanPath}`;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts?.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (opts?.token) {
    headers.Authorization = `Bearer ${opts.token}`;
  }

  let response: Response;
  try {
    response = await fetch(target, {
      method: opts?.method ?? "GET",
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
      redirect: "manual",
    });
  } catch {
    throw new FriendsApiError("network", "暂时无法连接好友榜服务。");
  }

  if (response.type === "opaqueredirect" || response.status === 0) {
    throw new FriendsApiError("invalid", "好友榜服务返回了无法识别的结果。");
  }

  if (response.status === 401 && opts?.token) {
    if (opts.groupIdFor401) {
      const current = loadFriendsState();
      const updated = removeGroupLocally(current, opts.groupIdFor401);
      saveFriendsState({ ...updated, notice: "你已退出小组，或小组已被解散。" });
    }
    throw new FriendsApiError("expired", "你已退出小组，或小组已被解散。");
  }

  const text = await response.text();
  if (!response.ok) {
    let message: string | undefined;
    try {
      const parsed = JSON.parse(text) as { message?: string };
      message = parsed.message;
    } catch {
      // Ignore invalid JSON error payload
    }
    if (response.status === 404) {
      throw new FriendsApiError("notFound", message || "找不到该功能。");
    }
    throw new FriendsApiError("rejected", message || "好友榜服务暂不可用。");
  }

  if (!text.trim()) {
    return {} as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new FriendsApiError("invalid", "好友榜服务返回了无法识别的结果。");
  }
}

function updateGroupInState(
  state: FriendsStateSnapshot,
  groupId: string,
  updater: (session: GroupSession) => GroupSession
): FriendsStateSnapshot {
  const groups = state.workspace.groups.map((g) => (g.membership.id === groupId ? updater(g) : g));
  return saveFriendsState({
    ...state,
    workspace: { ...state.workspace, groups },
  });
}

async function syncGroupBrowser(groupId: string, day: string): Promise<FriendsStateSnapshot> {
  let state = loadFriendsState();
  const session = state.workspace.groups.find((g) => g.membership.id === groupId);
  if (!session) return state;

  let token: string;
  try {
    token = getToken(groupId);
  } catch (err) {
    return saveFriendsState({ ...state, notice: (err as Error).message });
  }

  try {
    if (session.pending === "leave") {
      await friendsFetch<Record<string, unknown>>(session.url, "v1/membership", {
        method: "DELETE",
        token,
        groupIdFor401: groupId,
      });
      return removeGroupLocally(loadFriendsState(), groupId);
    }

    if (session.pending === "disable") {
      await friendsFetch<Record<string, unknown>>(session.url, "v1/sharing", {
        method: "PUT",
        token,
        body: { enabled: false },
        groupIdFor401: groupId,
      });
      state = updateGroupInState(loadFriendsState(), groupId, (g) => ({ ...g, pending: null }));
    }

    if (session.pending === "disableChallenge") {
      await friendsFetch<Record<string, unknown>>(session.url, "v1/challenge-sharing", {
        method: "PUT",
        token,
        body: { enabled: false },
        groupIdFor401: groupId,
      });
      state = updateGroupInState(loadFriendsState(), groupId, (g) => ({ ...g, pending: null }));
    }

    try {
      const challenge = await friendsFetch<GroupChallenge>(session.url, "v1/challenges", {
        token,
        groupIdFor401: groupId,
      });
      state = loadFriendsState();
      const challengesByGroup = { ...state.challengesByGroup, [groupId]: challenge };
      state = saveFriendsState({ ...state, challengesByGroup });
      if (challenge.membership) {
        const latestMembership = challenge.membership;
        state = updateGroupInState(state, groupId, (g) => ({
          ...g,
          membership: latestMembership,
          challengeSharing: challenge.participating ? g.challengeSharing : false,
        }));
      }
    } catch (err) {
      if (err instanceof FriendsApiError && err.kind === "notFound") {
        const latest = loadFriendsState();
        const challengesByGroup = { ...latest.challengesByGroup };
        delete challengesByGroup[groupId];
        state = saveFriendsState({ ...latest, challengesByGroup });
      } else {
        throw err;
      }
    }

    const members = await friendsFetch<FriendRow[]>(
      session.url,
      `v1/board?day=${encodeURIComponent(day)}`,
      { token, groupIdFor401: groupId }
    );
    state = loadFriendsState();
    const offlineByGroup = { ...state.offlineByGroup, [groupId]: false };
    state = updateGroupInState(
      { ...state, offlineByGroup, notice: null },
      groupId,
      (g) => ({
        ...g,
        cache: {
          ...g.cache,
          [day]: { members, refreshedAt: new Date().toISOString() },
        },
      })
    );
    return state;
  } catch (err) {
    if (err instanceof FriendsApiError && err.kind === "expired") {
      return loadFriendsState();
    }
    if (err instanceof FriendsApiError && err.kind === "network") {
      const latest = loadFriendsState();
      return saveFriendsState({
        ...latest,
        offlineByGroup: { ...latest.offlineByGroup, [groupId]: true },
        notice: "暂时无法连接好友榜服务。",
      });
    }
    const latest = loadFriendsState();
    return saveFriendsState({
      ...latest,
      offlineByGroup: { ...latest.offlineByGroup, [groupId]: false },
      notice: (err as Error).message,
    });
  }
}

interface MembershipReply {
  membership: FriendMembership;
  token: string;
  sharing?: boolean;
  challengeSharing?: boolean;
}

interface HealthReply {
  ready: boolean;
  version?: string;
  capabilities?: string[];
}

async function browserCall<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  switch (cmd) {
    case "insight_sources": return [] as T;
    case "get_snapshot": {
      return buildPreviewSnapshot(loadPreviewSettings()) as T;
    }
    case "set_collect_activity": {
      const settings = loadPreviewSettings();
      settings.collectActivity = Boolean(args?.enabled);
      savePreviewSettings(settings);
      return buildPreviewSnapshot(settings) as T;
    }
    case "dismiss_sedentary_banner": {
      return { ...buildPreviewSnapshot(loadPreviewSettings()), sedentaryBannerActive: false } as T;
    }
    case "update_settings": {
      const prev = loadPreviewSettings();
      const next: AppSettings = {
        ...prev,
        deviceLabel: typeof args?.deviceLabel === "string" && args.deviceLabel.trim() ? args.deviceLabel.trim() : prev.deviceLabel,
        countsShortcuts: typeof args?.countsShortcuts === "boolean" ? args.countsShortcuts : prev.countsShortcuts,
        autostart: typeof args?.autostart === "boolean" ? args.autostart : prev.autostart,
        theme: typeof args?.theme === "string" ? args.theme : prev.theme,
        appearance: typeof args?.appearance === "string" ? args.appearance : prev.appearance,
        serviceMode: typeof args?.serviceMode === "string" ? args.serviceMode : prev.serviceMode,
        customEndpoint: typeof args?.customEndpoint === "string" ? args.customEndpoint : prev.customEndpoint,
      };
      savePreviewSettings(next);
      return buildPreviewSnapshot(next) as T;
    }
    case "get_shortcut_catalog":
      return [] as T;
    case "consume_pending_invite":
      return null as T;
    case "parse_invitation_link":
      return parseInvitationLinkBrowser(String(args?.raw ?? "")) as T;
    case "friends_snapshot":
      return loadFriendsState() as T;
    case "friends_test_connection": {
      const endpoint = String(args?.endpoint ?? "");
      const started = performance.now();
      try {
        const reply = await friendsFetch<HealthReply>(endpoint, "health");
        const ms = Math.max(1, Math.round(performance.now() - started));
        if (!reply.ready) {
          return {
            ok: false,
            latencyMs: ms,
            version: reply.version ?? null,
            capabilities: reply.capabilities ?? [],
            message: "服务暂未就绪。",
          } satisfies ConnectionDiagnostic as T;
        }
        const ver = reply.version ? ` · 服务端 v${reply.version}` : "";
        return {
          ok: true,
          latencyMs: ms,
          version: reply.version ?? null,
          capabilities: reply.capabilities ?? [],
          message: `连接正常 · ${ms} ms${ver}`,
        } satisfies ConnectionDiagnostic as T;
      } catch (err) {
        return {
          ok: false,
          latencyMs: null,
          version: null,
          capabilities: [],
          message: (err as Error).message,
        } satisfies ConnectionDiagnostic as T;
      }
    }
    case "friends_lookup_invitation": {
      const endpoint = String(args?.endpoint ?? "");
      const invite = String(args?.invite ?? "").trim().toUpperCase();
      const reply = await friendsFetch<{ title: string }>(endpoint, "v1/invitations/lookup", {
        method: "POST",
        body: { invite },
      });
      return reply.title as T;
    }
    case "friends_join_or_create": {
      const endpoint = validateServerUrl(String(args?.endpoint ?? ""));
      const create = Boolean(args?.create);
      const nickname = String(args?.nickname ?? "");
      const title = typeof args?.title === "string" ? args.title : undefined;
      const invite = typeof args?.invite === "string" ? args.invite.trim().toUpperCase() : undefined;
      const reply = await friendsFetch<MembershipReply>(endpoint, create ? "v1/groups" : "v1/memberships", {
        method: "POST",
        body: create ? { title: title ?? "", nickname } : { invite: invite ?? "", nickname },
      });
      setToken(reply.membership.id, reply.token);
      const session: GroupSession = {
        membership: reply.membership,
        url: endpoint,
        sharing: reply.sharing ?? true,
        pending: null,
        challengeSharing: reply.challengeSharing ?? false,
        sharePlatform: false,
        challengeReceipt: null,
        cache: {},
      };
      const current = loadFriendsState();
      const groups = current.workspace.groups.filter((g) => g.membership.id !== session.membership.id);
      groups.push(session);
      saveFriendsState({
        ...current,
        workspace: { groups, activeGroupId: session.membership.id },
        activeGroupId: session.membership.id,
        notice: null,
      });
      return (await syncGroupBrowser(session.membership.id, beijingToday())) as T;
    }
    case "friends_recover": {
      const endpoint = validateServerUrl(String(args?.endpoint ?? ""));
      const recoveryCode = String(args?.recoveryCode ?? "").trim().toUpperCase();
      const reply = await friendsFetch<MembershipReply>(endpoint, "v1/membership/recover", {
        method: "POST",
        body: { recoveryCode },
      });
      setToken(reply.membership.id, reply.token);
      const current = loadFriendsState();
      const existing = current.workspace.groups.find((g) => g.membership.id === reply.membership.id);
      const sharing = reply.sharing ?? true;
      const updatedSession: GroupSession = existing
        ? {
            ...existing,
            membership: reply.membership,
            url: endpoint,
            sharing,
            challengeSharing: reply.challengeSharing !== undefined ? sharing && reply.challengeSharing : existing.challengeSharing,
            pending: null,
          }
        : {
            membership: reply.membership,
            url: endpoint,
            sharing,
            pending: null,
            challengeSharing: reply.challengeSharing ?? false,
            sharePlatform: false,
            challengeReceipt: null,
            cache: {},
          };
      const groups = current.workspace.groups.filter((g) => g.membership.id !== reply.membership.id);
      groups.push(updatedSession);
      saveFriendsState({
        ...current,
        workspace: { groups, activeGroupId: reply.membership.id },
        activeGroupId: reply.membership.id,
        notice: null,
      });
      return (await syncGroupBrowser(reply.membership.id, beijingToday())) as T;
    }
    case "friends_refresh": {
      const day = String(args?.day ?? beijingToday());
      const state = loadFriendsState();
      const groupId = state.activeGroupId ?? state.workspace.groups[0]?.membership.id;
      if (!groupId) return state as T;
      return (await syncGroupBrowser(groupId, day)) as T;
    }
    case "friends_select_group": {
      const groupId = String(args?.groupId ?? "");
      const state = loadFriendsState();
      if (state.workspace.groups.some((g) => g.membership.id === groupId)) {
        saveFriendsState({
          ...state,
          workspace: { ...state.workspace, activeGroupId: groupId },
          activeGroupId: groupId,
          notice: null,
        });
        return (await syncGroupBrowser(groupId, beijingToday())) as T;
      }
      return state as T;
    }
    case "friends_set_sharing": {
      const groupId = String(args?.groupId ?? "");
      const enabled = Boolean(args?.enabled);
      let state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      if (!enabled) {
        state = updateGroupInState(state, groupId, (g) => ({
          ...g,
          sharing: false,
          challengeSharing: false,
          sharePlatform: false,
          challengeReceipt: null,
          pending: "disable",
          cache: {},
        }));
      } else {
        await friendsFetch(session.url, "v1/sharing", {
          method: "PUT",
          token,
          body: { enabled: true },
          groupIdFor401: groupId,
        });
        saveFriendsState(
          updateGroupInState(loadFriendsState(), groupId, (g) => ({
            ...g,
            sharing: true,
            pending: null,
          }))
        );
      }
      return (await syncGroupBrowser(groupId, beijingToday())) as T;
    }
    case "friends_set_challenge_sharing": {
      const groupId = String(args?.groupId ?? "");
      const enabled = Boolean(args?.enabled);
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      if (!enabled) {
        updateGroupInState(state, groupId, (g) => ({
          ...g,
          challengeSharing: false,
          challengeReceipt: null,
          pending: "disableChallenge",
          cache: {},
        }));
      } else {
        await friendsFetch(session.url, "v1/challenge-sharing", {
          method: "PUT",
          token,
          body: { enabled: true },
          groupIdFor401: groupId,
        });
        updateGroupInState(loadFriendsState(), groupId, (g) => ({
          ...g,
          challengeSharing: true,
          pending: null,
        }));
      }
      return (await syncGroupBrowser(groupId, beijingToday())) as T;
    }
    case "friends_set_share_platform": {
      const groupId = String(args?.groupId ?? "");
      const enabled = Boolean(args?.enabled);
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      if (!session.sharing) throw new Error("请先开启榜单共享。");
      const token = getToken(groupId);
      let reply: { platform: string | null };
      try {
        reply = await friendsFetch<{ platform: string | null }>(session.url, "v1/membership/platform", {
          method: "PUT",
          token,
          body: { platform: enabled ? "windows" : null },
          groupIdFor401: groupId,
        });
      } catch (err) {
        if (err instanceof FriendsApiError && err.kind === "notFound") {
          throw new FriendsApiError("notFound", "当前好友榜服务暂不支持展示设备平台（需将服务端升级至 v1.2）。");
        }
        throw err;
      }
      updateGroupInState(loadFriendsState(), groupId, (g) => ({
        ...g,
        sharePlatform: reply.platform != null,
      }));
      return (await syncGroupBrowser(groupId, beijingToday())) as T;
    }
    case "friends_toggle_kudos": {
      const groupId = String(args?.groupId ?? "");
      const targetMemberId = String(args?.targetMemberId ?? "");
      const day = String(args?.day ?? beijingToday());
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const currentlyLiked =
        session.cache[day]?.members.find((m) => m.id === targetMemberId)?.likedByMe === true;
      let reply: { day: string; targetMemberId: string; liked: boolean; count: number };
      try {
        reply = currentlyLiked
          ? await friendsFetch<{ day: string; targetMemberId: string; liked: boolean; count: number }>(
              session.url,
              `v1/kudos?targetMemberId=${encodeURIComponent(targetMemberId)}&day=${encodeURIComponent(day)}`,
              { method: "DELETE", token, groupIdFor401: groupId }
            )
          : await friendsFetch<{ day: string; targetMemberId: string; liked: boolean; count: number }>(
              session.url,
              "v1/kudos",
              { method: "POST", token, body: { targetMemberId, day }, groupIdFor401: groupId }
            );
      } catch (err) {
        if (err instanceof FriendsApiError && err.kind === "notFound") {
          throw new FriendsApiError("notFound", "当前好友榜服务暂不支持点赞功能（需将服务端升级至 v1.2）。");
        }
        throw err;
      }
      return updateGroupInState(loadFriendsState(), groupId, (g) => {
        const board = g.cache[reply.day];
        if (!board) return g;
        return {
          ...g,
          cache: {
            ...g.cache,
            [reply.day]: {
              ...board,
              members: board.members.map((m) => {
                if (m.id !== reply.targetMemberId) return m;
                const wasLiked = m.likedByMe === true;
                const prevWeek = m.kudosWeek ?? 0;
                const nextWeek =
                  reply.liked && !wasLiked ? prevWeek + 1 : !reply.liked && wasLiked ? Math.max(0, prevWeek - 1) : prevWeek;
                return {
                  ...m,
                  likedByMe: reply.liked,
                  kudosToday: reply.count,
                  kudosWeek: nextWeek,
                };
              }),
            },
          },
        };
      }) as T;
    }
    case "friends_update_nickname": {
      const groupId = String(args?.groupId ?? "");
      const nickname = String(args?.nickname ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const reply = await friendsFetch<{ nickname: string }>(session.url, "v1/membership/nickname", {
        method: "PUT",
        token,
        body: { nickname },
        groupIdFor401: groupId,
      });
      updateGroupInState(loadFriendsState(), groupId, (g) => ({
        ...g,
        membership: { ...g.membership, nickname: reply.nickname },
      }));
      return (await syncGroupBrowser(groupId, beijingToday())) as T;
    }
    case "friends_transfer_owner": {
      const groupId = String(args?.groupId ?? "");
      const targetMemberId = String(args?.targetMemberId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const reply = await friendsFetch<{ membership: FriendMembership }>(session.url, "v1/group/transfer-owner", {
        method: "POST",
        token,
        body: { targetMemberId },
        groupIdFor401: groupId,
      });
      const latest = loadFriendsState();
      const managedMembersByGroup = { ...latest.managedMembersByGroup };
      delete managedMembersByGroup[groupId];
      updateGroupInState({ ...latest, managedMembersByGroup }, groupId, (g) => ({
        ...g,
        membership: reply.membership,
      }));
      return (await syncGroupBrowser(groupId, beijingToday())) as T;
    }
    case "friends_generate_recovery": {
      const groupId = String(args?.groupId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      return (await friendsFetch<RecoveryCodeReply>(session.url, "v1/membership/recovery", {
        method: "POST",
        token,
        groupIdFor401: groupId,
      })) as T;
    }
    case "friends_rotate_invite": {
      const groupId = String(args?.groupId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const reply = await friendsFetch<{ invite: string }>(session.url, "v1/invite", {
        method: "POST",
        token,
        groupIdFor401: groupId,
      });
      return updateGroupInState(loadFriendsState(), groupId, (g) => ({
        ...g,
        membership: { ...g.membership, invite: reply.invite },
      })) as T;
    }
    case "friends_load_members": {
      const groupId = String(args?.groupId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const rows = await friendsFetch<FriendRow[]>(session.url, "v1/members", {
        token,
        groupIdFor401: groupId,
      });
      const latest = loadFriendsState();
      saveFriendsState({
        ...latest,
        managedMembersByGroup: { ...latest.managedMembersByGroup, [groupId]: rows },
      });
      return rows as T;
    }
    case "friends_remove_member": {
      const groupId = String(args?.groupId ?? "");
      const memberId = String(args?.memberId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      await friendsFetch(session.url, `v1/members/${encodeURIComponent(memberId)}`, {
        method: "DELETE",
        token,
        groupIdFor401: groupId,
      });
      try {
        const rows = await friendsFetch<FriendRow[]>(session.url, "v1/members", {
          token,
          groupIdFor401: groupId,
        });
        const latest = loadFriendsState();
        saveFriendsState({
          ...latest,
          managedMembersByGroup: { ...latest.managedMembersByGroup, [groupId]: rows },
        });
      } catch {
        // Ignore secondary member reload failure
      }
      return (await syncGroupBrowser(groupId, beijingToday())) as T;
    }
    case "friends_leave_group": {
      const groupId = String(args?.groupId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) return state as T;
      let token: string | null = null;
      try {
        token = getToken(groupId);
      } catch {
        return removeGroupLocally(state, groupId) as T;
      }
      try {
        await friendsFetch(session.url, "v1/membership", {
          method: "DELETE",
          token,
          groupIdFor401: groupId,
        });
        return removeGroupLocally(loadFriendsState(), groupId) as T;
      } catch (err) {
        if (err instanceof FriendsApiError && err.kind === "expired") {
          return loadFriendsState() as T;
        }
        if (err instanceof FriendsApiError && err.kind === "network") {
          if (session.pending === "leave") {
            const removed = removeGroupLocally(loadFriendsState(), groupId);
            return saveFriendsState({ ...removed, notice: "服务暂不可达，已从本机移除该小组。" }) as T;
          }
          const marked = updateGroupInState(loadFriendsState(), groupId, (g) => ({
            ...g,
            sharing: false,
            challengeSharing: false,
            sharePlatform: false,
            challengeReceipt: null,
            pending: "leave",
            cache: {},
          }));
          return saveFriendsState({
            ...marked,
            offlineByGroup: { ...marked.offlineByGroup, [groupId]: true },
            notice: "暂无法连接服务，已标记待退出；再次点击可直接从本机移除。",
          }) as T;
        }
        throw err;
      }
    }
    case "friends_force_remove_group": {
      const groupId = String(args?.groupId ?? "");
      const removed = removeGroupLocally(loadFriendsState(), groupId);
      return saveFriendsState({ ...removed, notice: null }) as T;
    }
    case "friends_weekly_board": {
      const groupId = String(args?.groupId ?? "");
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const reply = await friendsFetch<WeeklyBoardResponse>(
        session.url,
        "v1/board?period=week",
        { token, groupIdFor401: groupId }
      );
      return saveFriendsState({
        ...loadFriendsState(),
        weeklyBoardsByGroup: { ...(loadFriendsState().weeklyBoardsByGroup ?? {}), [groupId]: reply },
      }) as T;
    }
    case "friends_monthly_board": {
      const groupId = String(args?.groupId ?? "");
      const month = String(args?.month ?? beijingToday().slice(0, 7));
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const reply = await friendsFetch<MonthlyBoardResponse>(
        session.url,
        `v1/board?month=${encodeURIComponent(month)}`,
        { token, groupIdFor401: groupId }
      );
      return saveFriendsState({
        ...loadFriendsState(),
        monthlyBoardsByGroup: { ...(loadFriendsState().monthlyBoardsByGroup ?? {}), [groupId]: reply },
      }) as T;
    }
    case "friends_set_status": {
      const groupId = String(args?.groupId ?? "");
      const status = (args?.status as string | null | undefined) ?? null;
      const state = loadFriendsState();
      const session = state.workspace.groups.find((g) => g.membership.id === groupId);
      if (!session) throw new Error("未找到小组");
      const token = getToken(groupId);
      const reply = await friendsFetch<{ status?: string | null }>(session.url, "v1/membership/status", {
        method: "PUT",
        token,
        body: { status },
        groupIdFor401: groupId,
      });
      const latest = loadFriendsState();
      const myStatusByGroup = { ...(latest.myStatusByGroup ?? {}) };
      if (reply.status) myStatusByGroup[groupId] = reply.status;
      else delete myStatusByGroup[groupId];
      return saveFriendsState({ ...latest, myStatusByGroup }) as T;
    }
    case "sync_folder_now": {
      return buildPreviewSnapshot(loadPreviewSettings()) as T;
    }
    case "check_updates": {
      return { tag_name: `v${appVersion}`, html_url: `https://github.com/wangerpan/KeyMouseRank/releases/tag/v${appVersion}` } as T;
    }
    default:
      return null as T;
  }
}
