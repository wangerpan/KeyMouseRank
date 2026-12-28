export type TrackingStatus = "active" | "paused" | "unavailable";

export interface CursorDistance {
  points: number;
  meters: number;
}

export interface MouseClicks {
  left: number;
  right: number;
  middle?: number;
}

export interface MouseScroll {
  verticalPoints: number;
  horizontalPoints: number;
  notches: number;
  discreteNotches?: number;
  continuousPoints?: number;
}

export interface RhythmBucket {
  presses: number;
  meters: number;
  activeMinutes: number;
  mouseClicks?: MouseClicks;
}

export interface DailyActivity {
  presses: number;
  distance: number;
  keys: Record<string, number>;
  shortcuts: Record<string, number>;
  observedSeconds?: number;
  shortcutKeysObserved?: number;
  screenDistance?: CursorDistance;
  rhythm?: Record<string, RhythmBucket>;
  mouseClicks?: MouseClicks;
  scroll?: MouseScroll;
}

export interface WorkdayStreakStats {
  currentStreak: number;
  longestStreak: number;
  weekendBonusDays: number;
  bestPressDay: [string, number] | null;
  bestDistanceDay: [string, number] | null;
}

export interface DailyGoalsConfig {
  dailyPressGoal: number;
  dailyCursorGoalMeters: number;
  handCarePressCap: number;
  sedentaryMinutesCap: number;
  remindersEnabled: boolean;
}

export interface AppSettings {
  deviceId: string;
  deviceLabel: string;
  collectActivity: boolean;
  countsShortcuts: boolean;
  autostart: boolean;
  theme: "ocean" | "cyber" | "matcha" | "amber" | "sakura" | string;
  appearance: "system" | "light" | "dark" | string;
  serviceMode: string;
  customEndpoint: string;
  language?: "system" | "zh-Hans" | "en" | string;
  syncFolder?: string | null;
  keyboardLayout?: "compact60" | "macbook" | "ansi75" | "tkl87" | "full104" | string;
  goals?: DailyGoalsConfig;
}

export interface ExternalDeviceSummary {
  deviceId: string;
  label: string;
  platform?: string | null;
  importedAt: string;
  dayCount: number;
  totalPresses: number;
}

export interface RestoreSummary {
  source?: string;
  version: number;
  first?: string;
  last?: string;
  counts: number[];
}
export interface InsightSource {
  deviceId: string;
  label: string;
  platform?: string;
  importedAt?: string;
  days: Record<string, DailyActivity>;
}
export interface DashboardSnapshot {
  historyRevision?: number;
  clearGeneration?: number;
  syncWarning?: string;
  lastSyncAt?: string;
  hasRollback?: boolean;
  status: TrackingStatus;
  today: string;
  current: DailyActivity;
  days: Record<string, DailyActivity>;
  localDays: Record<string, DailyActivity>;
  externalDevices: ExternalDeviceSummary[];
  streak: WorkdayStreakStats;
  unlockedShortcuts: Record<string, string>;
  estimatedMetersPerPoint: number;
  settings: AppSettings;
  archivedYearsCount?: number;
  archivedDayCount?: number;
  sedentaryBannerActive?: boolean;
  continuousActiveMinutes?: number;
  storageWarning?: string | null;
  inputError?: string | null;
}

export type BackupImportMode = "merge" | "replace" | "externalDevice";

export interface ShortcutDef {
  id: string;
  keys: string;
  title: string;
  category: string;
}

export interface FriendRow {
  id: string;
  nickname: string;
  presses?: number | null;
  distance?: number | null;
  topKey?: string | null;
  topKeyCount?: number | null;
  leftClicks?: number | null;
  rightClicks?: number | null;
  platform?: "macos" | "windows" | string | null;
  status?: string | null;
  kudosToday?: number | null;
  kudosWeek?: number | null;
  likedByMe?: boolean | null;
}

export interface MonthlyBoardMember {
  id: string;
  nickname: string;
  presses?: number | null;
  distance?: number | null;
  activeDays: number;
  kudosMonth?: number;
  kudosWeek?: number;
  platform?: string | null;
  status?: string | null;
}

export interface WeeklyBoardResponse {
  weekStart: string;
  weekEnd: string;
  members: MonthlyBoardMember[];
}

export interface MonthlyBoardResponse {
  month: string;
  members: MonthlyBoardMember[];
}

export interface FriendBoard {
  members: FriendRow[];
  refreshedAt: string;
}

export interface FriendMembership {
  id: string;
  title: string;
  nickname: string;
  owner: boolean;
  invite?: string | null;
}

export interface GroupAward {
  id: string;
  kind: string;
  weekStart: string;
  completed: string;
  keys: string[];
  meters: number;
}

export interface GroupFunAward {
  title: string;
  nickname: string;
  detail: string;
}

export interface GroupKeyMatch {
  keys: string[];
  memberCount: number;
}

export interface GroupWeeklyRecap {
  localMeters?: number;
  weekStart: string;
  weekEnd: string;
  keys: string[];
  meters: number;
  match?: GroupKeyMatch | null;
  funAwards?: GroupFunAward[] | null;
}

export interface PersonalMarathonAward {
  weekStart: string;
  completed: string;
  tier?: number | null;
}

export interface GroupChallenge {
  weekStart: string;
  weekEnd: string;
  keys: string[];
  meters: number;
  contributors: number;
  marathonComplete: boolean;
  participating: boolean;
  awards: GroupAward[];
  snapshotDay?: string | null;
  todayMatch?: GroupKeyMatch | null;
  recaps?: GroupWeeklyRecap[] | null;
  ownMeters?: number | null;
  ownKeyParticipation?: boolean | null;
  scrollMeters?: number | null;
  ownScrollMeters?: number | null;
  scrollGoal?: number | null;
  scrollComplete?: boolean | null;
  personalAwards?: PersonalMarathonAward[] | null;
  membership?: FriendMembership | null;
}

export interface ChallengeSyncReceipt {
  weekStart: string;
  meters: number;
  syncedAt: string;
}

export interface GroupEvent {
  id: string;
  kind: string;
  startDay: string;
  endDay: string;
  status: string;
  target?: number;
  progress?: number;
  participants?: number;
  contributors?: number;
  completedDay?: string;
  joined: boolean;
  canJoin: boolean;
  canCancel: boolean;
}
export interface GroupSession {
  privacy?: {
    identityVerified: boolean;
    remote?: { owner: boolean; roleVersion: number; memberCount: number; sharing?: boolean; challengeSharing?: boolean } | null;
    pending: {kind: string; requiresReview?: boolean}[];
    staleLeave: boolean;
    sharingPaused?: boolean;
    pauseUnsaved?: boolean;
    blocked: boolean;
    unsaved: boolean;
  };
  pairRemovals?: {disable: boolean; ids: string[]};
  events?: {list?:{serverDay:string;items:GroupEvent[]}; legacyVersion?:string; stale:boolean; removals:Record<string,boolean>};
  membership: FriendMembership;
  url: string;
  sharing: boolean;
  pending?: "disable" | "leave" | "disableChallenge" | null;
  challengeSharing?: boolean | null;
  sharePlatform?: boolean | null;
  challengeReceipt?: ChallengeSyncReceipt | null;
  cache: Record<string, FriendBoard>;
}

export interface FriendsStateSnapshot {
  boardSyncedDay?: string | null;
  workspace: {
    groups: GroupSession[];
    activeGroupId?: string | null;
  };
  activeGroupId?: string | null;
  challengesByGroup: Record<string, GroupChallenge>;
  monthlyBoardsByGroup?: Record<string, MonthlyBoardResponse>;
  weeklyBoardsByGroup?: Record<string, WeeklyBoardResponse>;
  myStatusByGroup?: Record<string, string>;
  pairsByGroup?: Record<string, {list?:import("./components/PairGames").PairList | null; stale:boolean}>;
  offlineByGroup: Record<string, boolean>;
  managedMembersByGroup: Record<string, FriendRow[]>;
  notice?: string | null;
}

export interface ReleaseCheckReply {
  tag_name: string;
  html_url: string;
}

export interface ConnectionDiagnostic {
  ok: boolean;
  latencyMs?: number | null;
  version?: string | null;
  capabilities: string[];
  message: string;
}

export interface RecoveryCodeReply {
  recoveryCode: string;
  expiresAt: string;
}

export interface GroupInvitation {
  endpoint?: string | null;
  code: string;
}
