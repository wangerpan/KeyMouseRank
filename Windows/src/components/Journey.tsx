import { useEffect, useMemo, useRef, useState } from "react";
import type { DailyActivity } from "../types";
import { actionDates, inspected } from "../utils/medalActions";
import {
  MAX_PINS,
  MEDAL_RULES,
  MEDAL_SERIES,
  XP_PER_DAY,
  isValidDateKey,
  journey,
  levelTitle,
  loadJourneyPreferences,
  medalName,
  medalRule,
  medalSeriesLabel,
  reconcilePins,
  saveJourneyPreferences,
  threshold,
} from "../utils/journey";
import type {
  JourneyPreferences,
  JourneyResult,
  MedalId,
  MedalProgress,
  MedalSeries,
} from "../utils/journey";
import "./Journey.css";

export interface JourneyProps {
  days: Record<string, DailyActivity>;
  today: string;
  reliable: boolean;
  en: boolean;
  onDay: (day: string) => void;
  onShare: (ids: string[]) => void;
}

type JourneyView = "overview" | "detail" | "history" | "replace";
type MedalFilter = "all" | "earned" | "progress" | "undiscovered";
type SeriesFilter = "all" | MedalSeries;
type ReturnTarget = "card" | "history" | "pin" | null;

const LEDGER_PAGE_SIZE = 20;
const ALPHABET_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const DIGIT_CHARS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const ARROW_ITEMS = [
  { key: "←", zh: "← 左", en: "← Left" },
  { key: "→", zh: "→ 右", en: "→ Right" },
  { key: "↑", zh: "↑ 上", en: "↑ Up" },
  { key: "↓", zh: "↓ 下", en: "↓ Down" },
] as const;
const EDIT_ITEMS = [
  { key: "空格", zh: "空格", en: "Space" },
  { key: "回车", zh: "回车", en: "Enter" },
  { key: "退格", zh: "退格", en: "Backspace" },
  { key: "Esc", zh: "Esc", en: "Esc" },
  { key: "Tab", zh: "Tab", en: "Tab" },
] as const;
const PAIR_ITEMS = [
  { key: "[", zh: "[", en: "[" },
  { key: "]", zh: "]", en: "]" },
  { key: "/", zh: "/", en: "/" },
  { key: "\\", zh: "\\ 反斜杠", en: "\\ Backslash" },
] as const;
const CLICK_ITEMS = [
  { key: "left", zh: "左键点击", en: "Left click" },
  { key: "right", zh: "右键点击", en: "Right click" },
] as const;
const SEASON_ITEMS = [
  { key: "spring", zh: "春 (3–5月)", en: "Spring (Mar–May)" },
  { key: "summer", zh: "夏 (6–8月)", en: "Summer (Jun–Aug)" },
  { key: "autumn", zh: "秋 (9–11月)", en: "Autumn (Sep–Nov)" },
  { key: "winter", zh: "冬 (12–2月)", en: "Winter (Dec–Feb)" },
] as const;

function hasKey(record: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function formatNumber(n: number, en: boolean): string {
  return n.toLocaleString(en ? "en-US" : "zh-CN");
}

function formatMedalNo(no: number): string {
  return no < 10 ? `#0${no}` : `#${no}`;
}

function buildCheckpointDates(dates: readonly string[], target: number): string[] {
  if (dates.length === 0) return [];
  if (dates.length <= 10) return dates.slice();
  const indices =
    target <= 14
      ? [0, 3, 6, 9, dates.length - 1]
      : target <= 30
        ? [0, 6, 13, 20, dates.length - 1]
        : target <= 100
          ? [0, 6, 29, 59, 89, dates.length - 1]
          : target <= 180
            ? [0, 29, 89, 149, dates.length - 1]
            : [0, 29, 99, 179, 269, dates.length - 1];
  const out: string[] = [];
  for (let i = 0; i < indices.length; i += 1) {
    const idx = indices[i];
    if (idx >= 0 && idx < dates.length) {
      const d = dates[idx];
      if (out.indexOf(d) === -1) out.push(d);
    }
  }
  return out;
}

export function Journey({
  days,
  today,
  reliable,
  en,
  onDay,
  onShare,
}: JourneyProps) {
  const effectiveReliable = reliable && isValidDateKey(today);
  const [actionVersion, setActionVersion] = useState<number>(0);

  const liveResult = useMemo(() => {
    void actionVersion;
    void effectiveReliable;
    return journey(days, today, actionDates());
  }, [days, today, effectiveReliable, actionVersion]);

  const [lastTrusted, setLastTrusted] = useState<JourneyResult | null>(() =>
    effectiveReliable ? liveResult : null
  );
  const [lastTrustedToday, setLastTrustedToday] = useState<string>(() =>
    effectiveReliable ? today : ""
  );
  const [prefs, setPrefs] = useState<JourneyPreferences>(() =>
    loadJourneyPreferences()
  );
  const [removedPins, setRemovedPins] = useState<MedalId[]>([]);

  const [activeView, setActiveView] = useState<JourneyView>("overview");
  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>("all");
  const [statusFilter, setStatusFilter] = useState<MedalFilter>("all");
  const [selectedMedalId, setSelectedMedalId] = useState<MedalId | null>(null);
  const [lastSelectedMedalId, setLastSelectedMedalId] = useState<MedalId | null>(
    null
  );
  const [replaceCandidateId, setReplaceCandidateId] = useState<MedalId | null>(
    null
  );
  const [replaceReturnView, setReplaceReturnView] = useState<
    "overview" | "detail"
  >("overview");
  const [returnTarget, setReturnTarget] = useState<ReturnTarget>(null);

  const [ledgerPage, setLedgerPage] = useState<number>(0);
  const [ledgerDesc, setLedgerDesc] = useState<boolean>(true);

  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const historyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const cardButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pinButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevViewRef = useRef<JourneyView>("overview");

  useEffect(() => {
    if (!effectiveReliable) {
      setReplaceCandidateId(null);
      setActiveView((prev) => (prev === "replace" ? replaceReturnView : prev));
      return;
    }

    setLastTrusted(liveResult);
    setLastTrustedToday(today);

    const { valid, removed } = reconcilePins(prefs.pins, liveResult.earned);
    const nextSeenLevel = Math.min(prefs.seenLevel, liveResult.level);
    const nextSeenMedals = prefs.seenMedals.filter((id) =>
      hasKey(liveResult.earned, id)
    );

    const pinsChanged =
      valid.length !== prefs.pins.length ||
      valid.some((id, idx) => prefs.pins[idx] !== id);
    const seenMedalsChanged = nextSeenMedals.length !== prefs.seenMedals.length;
    const seenLevelChanged = nextSeenLevel !== prefs.seenLevel;

    if (removed.length > 0) {
      setRemovedPins((prev) => {
        const next = prev.slice();
        for (let i = 0; i < removed.length; i += 1) {
          if (next.indexOf(removed[i]) === -1) {
            next.push(removed[i]);
          }
        }
        return next;
      });
    }

    if (pinsChanged || seenMedalsChanged || seenLevelChanged) {
      const updated: JourneyPreferences = {
        ...prefs,
        pins: valid,
        seenLevel: nextSeenLevel,
        seenMedals: nextSeenMedals,
      };
      setPrefs(updated);
      saveJourneyPreferences(updated);
    }
  }, [effectiveReliable, liveResult, prefs, today, replaceReturnView]);

  const displayResult: JourneyResult | null = effectiveReliable
    ? liveResult
    : lastTrusted;
  const displayToday = effectiveReliable ? today : lastTrustedToday;

  const totalLedgerPages = displayResult
    ? Math.max(1, Math.ceil(displayResult.dates.length / LEDGER_PAGE_SIZE))
    : 1;

  useEffect(() => {
    if (ledgerPage >= totalLedgerPages) {
      setLedgerPage(Math.max(0, totalLedgerPages - 1));
    }
  }, [ledgerPage, totalLedgerPages]);

  const navigateBack = () => {
    if (activeView === "replace") {
      setReplaceCandidateId(null);
      setActiveView(
        replaceReturnView === "detail" && selectedMedalId !== null
          ? "detail"
          : "overview"
      );
      return;
    }
    if (activeView === "detail") {
      setSelectedMedalId(null);
      setActiveView("overview");
      return;
    }
    if (activeView === "history") {
      setActiveView("overview");
    }
  };

  useEffect(() => {
    if (activeView === "overview") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const isBackCombo =
        event.key === "Escape" ||
        event.key === "BrowserBack" ||
        (event.altKey && event.key === "ArrowLeft");
      if (!isBackCombo || event.defaultPrevented || event.isComposing || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      if (activeView === "replace") {
        setReplaceCandidateId(null);
        setActiveView(
          replaceReturnView === "detail" && selectedMedalId !== null
            ? "detail"
            : "overview"
        );
      } else if (activeView === "detail") {
        setSelectedMedalId(null);
        setActiveView("overview");
      } else if (activeView === "history") {
        setActiveView("overview");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeView, replaceReturnView, selectedMedalId]);

  useEffect(() => {
    const prev = prevViewRef.current;
    prevViewRef.current = activeView;
    if (prev === activeView) return;

    if (activeView !== "overview") {
      backButtonRef.current?.focus();
      return;
    }

    if (returnTarget === "history") {
      historyTriggerRef.current?.focus();
    } else if (
      returnTarget === "pin" &&
      lastSelectedMedalId !== null &&
      pinButtonRefs.current[lastSelectedMedalId]
    ) {
      pinButtonRefs.current[lastSelectedMedalId]?.focus();
    } else if (
      lastSelectedMedalId !== null &&
      cardButtonRefs.current[lastSelectedMedalId]
    ) {
      cardButtonRefs.current[lastSelectedMedalId]?.focus();
    }
  }, [activeView, returnTarget, lastSelectedMedalId]);

  const commitPrefs = (next: JourneyPreferences) => {
    if (!effectiveReliable) return;
    setPrefs(next);
    saveJourneyPreferences(next);
  };

  if (displayResult === null) {
    return (
      <section
        className="journey"
        aria-label={en ? "Personal journey" : "个人成长与收藏馆"}
      >
        <div className="journey-pending-empty" role="status" aria-live="polite">
          <div className="journey-pending-badge">
            {en ? "Verification pending" : "历史待核对"}
          </div>
          <h2 className="journey-pending-title">
            {en
              ? "Local history is temporarily unreadable"
              : "本地历史归档暂不可读"}
          </h2>
          <p className="journey-pending-desc">
            {en
              ? "Levels, medal awards, pin changes, and sharing are paused until your local archive is verified. Everything will recompute automatically once history is restored."
              : "归档恢复前将暂停等级核算、新藏品奖励、置顶修改与分享。历史恢复可读后会自动重新计算。"}
          </p>
          <div className="journey-pending-actions">
            <button
              type="button"
              className="journey-btn journey-btn-primary"
              disabled
            >
              {en ? "Share collection" : "分享收藏"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const validPins = reconcilePins(prefs.pins, displayResult.earned).valid;
  const shareIds =
    validPins.length > 0
      ? validPins.slice(0, MAX_PINS)
      : displayResult.earnedOrder.slice(0, MAX_PINS);
  const canShare = effectiveReliable && shareIds.length > 0;

  const isRevealed = (id: MedalId): boolean =>
    prefs.revealedHidden.indexOf(id) !== -1;

  const isHiddenLocked = (medal: MedalProgress): boolean =>
    !medal.earned && medal.hidden && !isRevealed(medal.id);

  const matchesStatus = (medal: MedalProgress, st: MedalFilter): boolean => {
    if (st === "all") return true;
    if (st === "earned") return medal.earned;
    if (st === "undiscovered") return isHiddenLocked(medal);
    return !medal.earned && !isHiddenLocked(medal);
  };

  const matchesSeries = (medal: MedalProgress, sr: SeriesFilter): boolean => {
    if (sr === "all") return true;
    return medal.series === sr;
  };

  const seriesCounts: Record<SeriesFilter, number> = {
    all: 0,
    growth: 0,
    keyboard: 0,
    mouse: 0,
    habits: 0,
    friends: 0,
    companions: 0,
    hidden: 0,
  };

  const statusCounts: Record<MedalFilter, number> = {
    all: 0,
    earned: 0,
    progress: 0,
    undiscovered: 0,
  };

  const filteredMedals: MedalProgress[] = [];
  for (let i = 0; i < displayResult.medals.length; i += 1) {
    const m = displayResult.medals[i];
    const okSeries = matchesSeries(m, seriesFilter);
    const okStatus = matchesStatus(m, statusFilter);

    if (okStatus) {
      seriesCounts.all += 1;
      seriesCounts[m.series] += 1;
    }

    if (okSeries) {
      statusCounts.all += 1;
      if (m.earned) {
        statusCounts.earned += 1;
      } else if (isHiddenLocked(m)) {
        statusCounts.undiscovered += 1;
      } else {
        statusCounts.progress += 1;
      }
    }

    if (okSeries && okStatus) {
      filteredMedals.push(m);
    }
  }

  const hasActiveFilters = seriesFilter !== "all" || statusFilter !== "all";

  const hasAnyAchievement =
    displayResult.level > 0 || displayResult.earnedOrder.length > 0;
  const showWelcome =
    effectiveReliable && !prefs.seenWelcome && hasAnyAchievement;
  const hasNewLevel =
    effectiveReliable &&
    prefs.seenWelcome &&
    displayResult.level > prefs.seenLevel;
  const skippedLevels = hasNewLevel
    ? displayResult.level - prefs.seenLevel > 1
    : false;
  const newMedals: MedalId[] =
    effectiveReliable && prefs.seenWelcome
      ? displayResult.earnedOrder.filter(
          (id) => prefs.seenMedals.indexOf(id) === -1
        )
      : [];
  const showNewBanner =
    effectiveReliable &&
    prefs.seenWelcome &&
    (hasNewLevel || newMedals.length > 0);

  const tierSpan = Math.max(
    1,
    displayResult.nextThreshold - displayResult.currentThreshold
  );
  const tierDone = Math.max(
    0,
    displayResult.daysCount - displayResult.currentThreshold
  );
  const tierPct = Math.min(100, Math.round((tierDone / tierSpan) * 100));

  const levelDateMap: Record<string, number> = {};
  for (let i = 0; i < displayResult.levels.length; i += 1) {
    const lv = displayResult.levels[i];
    if (lv.level > 0 && lv.reachedDate !== null) {
      levelDateMap[lv.reachedDate] = lv.level;
    }
  }

  const medalMap: Record<string, MedalProgress> = {};
  for (let i = 0; i < displayResult.medals.length; i += 1) {
    const m = displayResult.medals[i];
    medalMap[m.id] = m;
  }

  const selectedMedal =
    selectedMedalId !== null && hasKey(medalMap, selectedMedalId)
      ? medalMap[selectedMedalId]
      : null;

  const replaceCandidate =
    replaceCandidateId !== null && hasKey(medalMap, replaceCandidateId)
      ? medalMap[replaceCandidateId]
      : null;

  const handleOpenMedalDetail = (
    medal: MedalProgress,
    source: "card" | "pin" | "banner" = "card"
  ) => {
    setLastSelectedMedalId(medal.id);
    setSelectedMedalId(medal.id);
    setReplaceCandidateId(null);
    setReturnTarget(source === "pin" ? "pin" : "card");
    setActiveView("detail");

    if (effectiveReliable && medal.earned && isValidDateKey(today)) {
      inspected(medal.id, today);
      setActionVersion((v) => v + 1);
    }
  };

  const handleOpenHistory = () => {
    setReplaceCandidateId(null);
    setReturnTarget("history");
    setActiveView("history");
  };

  const handleDismissWelcome = () => {
    if (!effectiveReliable) return;
    commitPrefs({
      ...prefs,
      seenWelcome: true,
      seenLevel: displayResult.level,
      seenMedals: displayResult.earnedOrder.slice(),
    });
  };

  const handleDismissNewBanner = () => {
    if (!effectiveReliable) return;
    const mergedSeen = prefs.seenMedals.slice();
    for (let i = 0; i < displayResult.earnedOrder.length; i += 1) {
      const id = displayResult.earnedOrder[i];
      if (mergedSeen.indexOf(id) === -1) mergedSeen.push(id);
    }
    commitPrefs({
      ...prefs,
      seenLevel: Math.max(prefs.seenLevel, displayResult.level),
      seenMedals: mergedSeen,
    });
  };

  const handleRevealHidden = (id: MedalId) => {
    if (!effectiveReliable) return;
    if (prefs.revealedHidden.indexOf(id) !== -1) return;
    commitPrefs({
      ...prefs,
      revealedHidden: [...prefs.revealedHidden, id],
    });
  };

  const handlePinAction = (id: MedalId) => {
    if (!effectiveReliable) return;
    if (!hasKey(displayResult.earned, id)) return;
    const existingIdx = validPins.indexOf(id);
    if (existingIdx !== -1) {
      const nextPins = validPins.filter((pinId) => pinId !== id);
      commitPrefs({
        ...prefs,
        pins: nextPins,
      });
      return;
    }
    if (validPins.length < MAX_PINS) {
      commitPrefs({
        ...prefs,
        pins: [...validPins, id],
      });
      return;
    }
    setLastSelectedMedalId(id);
    setReplaceCandidateId(id);
    setReplaceReturnView(activeView === "detail" ? "detail" : "overview");
    if (activeView !== "detail") {
      setReturnTarget("card");
    }
    setActiveView("replace");
  };

  const handleConfirmReplacePin = (slotIndex: number) => {
    if (!effectiveReliable || replaceCandidateId === null) return;
    if (slotIndex < 0 || slotIndex >= validPins.length) return;
    const nextPins = validPins.slice();
    nextPins[slotIndex] = replaceCandidateId;
    commitPrefs({
      ...prefs,
      pins: nextPins,
    });
    setReplaceCandidateId(null);
    setActiveView(
      replaceReturnView === "detail" && selectedMedalId !== null
        ? "detail"
        : "overview"
    );
  };

  const handleShareCollection = () => {
    if (!canShare) return;
    onShare(shareIds);
  };

  const handleShareSingle = (id: MedalId) => {
    if (!effectiveReliable || !hasKey(displayResult.earned, id)) return;
    onShare([id]);
  };

  const handleOpenDay = (day: string) => {
    if (!isValidDateKey(day)) return;
    onDay(day);
  };

  const renderUnreliableBanner = () =>
    !effectiveReliable ? (
      <div className="journey-banner journey-banner-warn" role="status">
        <div className="journey-banner-body">
          <strong className="journey-banner-title">
            {en
              ? "Archive temporarily unreadable · Pending verification"
              : "归档暂不可读 · 待核对"}
          </strong>
          <p className="journey-banner-text">
            {en
              ? "Showing your last verified snapshot. No downgrades or new awards are generated; pinning, reveals, and sharing are paused until history is restored."
              : "当前保留上次可信结果，不生成降级或新奖励，置顶修改、条件揭示与分享已暂停。"}
          </p>
        </div>
      </div>
    ) : null;

  const renderKeyItemGrid = (
    expected: readonly { readonly key: string; readonly zh: string; readonly en: string }[],
    foundMap: Record<string, string>,
    missing: readonly string[] | undefined
  ) => (
    <div className="journey-keyset-block">
      <div className="journey-keyset-grid">
        {expected.map((entry) => {
          const firstDate = hasKey(foundMap, entry.key)
            ? foundMap[entry.key]
            : null;
          const label = en ? entry.en : entry.zh;
          if (firstDate !== null) {
            return (
              <button
                key={entry.key}
                type="button"
                className="journey-keyset-cell is-hit"
                title={`${label} · ${firstDate}`}
                onClick={() => handleOpenDay(firstDate)}
              >
                <span className="journey-keyset-label">{label}</span>
                <span className="journey-keyset-date">{firstDate}</span>
              </button>
            );
          }
          return (
            <span key={entry.key} className="journey-keyset-cell is-miss">
              <span className="journey-keyset-label">{label}</span>
              <span className="journey-keyset-date">
                {en ? "Not yet" : "待出现"}
              </span>
            </span>
          );
        })}
      </div>
      <p className="journey-evidence-hint">
        {missing && missing.length > 0
          ? en
            ? `${missing.length} remaining. Click any collected item to open its first recorded day.`
            : `还差 ${missing.length} 项。点击已收集项可查看其首次出现的记录日。`
          : en
            ? "All collected. Click any item to open the day it first appeared."
            : "已全部集齐。点击任意项可查看其首次出现的记录日。"}
      </p>
    </div>
  );

  const renderEvidence = (medal: MedalProgress) => {
    const rule = medalRule(medal.id);
    if (!rule) return null;
    const { evidence } = medal;

    return (
      <div className="journey-evidence">
        <div className="journey-evidence-head">
          <span className="journey-evidence-label">
            {en ? rule.evidenceLabelEn : rule.evidenceLabelZh}
          </span>
          {evidence.partialData && (
            <span className="journey-partial-note">
              {en ? "Based on available records only" : "仅根据已有记录"}
            </span>
          )}
        </div>

        {evidence.externalAction ? (
          evidence.dates.length > 0 ? (
            <div className="journey-external-evidence">
              <div className="journey-chip-list">
                {evidence.dates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="journey-date-chip is-milestone"
                    disabled={!effectiveReliable || !days[d]}
                    onClick={() => handleOpenDay(d)}
                  >
                    <span>{en ? "Confirmed" : "确认日期"}</span>
                    <span>{d}</span>
                  </button>
                ))}
              </div>
              <p className="journey-evidence-hint">
                {en
                  ? "Confirmed by your action. Dates with local records open the day’s statistics."
                  : "已确认操作。当天有本机记录时，可点日期查看统计。"}
              </p>
            </div>
          ) : (
            <p className="journey-evidence-empty">
              {en
                ? "Not confirmed yet. Complete the matching action in the app to unlock."
                : "尚未确认达成。在应用内完成对应操作后将自动点亮。"}
            </p>
          )
        ) : medal.id === "letters.26" && evidence.letters ? (
          (() => {
            const lettersMap = evidence.letters;
            return (
              <div className="journey-letter-block">
                <div className="journey-letter-grid">
                  {ALPHABET_CHARS.map((ch) => {
                    const firstDate = hasKey(lettersMap, ch)
                      ? lettersMap[ch]
                      : null;
                    if (firstDate !== null) {
                      return (
                        <button
                          key={ch}
                          type="button"
                          className="journey-letter-cell is-hit"
                          title={`${ch} · ${firstDate}`}
                          onClick={() => handleOpenDay(firstDate)}
                        >
                          {ch}
                        </button>
                      );
                    }
                    return (
                      <span key={ch} className="journey-letter-cell is-miss">
                        {ch}
                      </span>
                    );
                  })}
                </div>
                <p className="journey-evidence-hint">
                  {evidence.missingLetters && evidence.missingLetters.length > 0
                    ? en
                      ? `Missing ${evidence.missingLetters.length}: ${evidence.missingLetters.join(", ")}`
                      : `还差 ${evidence.missingLetters.length} 个字母：${evidence.missingLetters.join(" ")}`
                    : en
                      ? "Click any letter to open the day it first appeared."
                      : "点击任意字母可查看其首次出现的记录日。"}
                </p>
              </div>
            );
          })()
        ) : medal.id === "collection.10" && evidence.items ? (
          (() => {
            const digitsMap = evidence.items;
            return (
              <div className="journey-letter-block">
                <div className="journey-digit-grid">
                  {DIGIT_CHARS.map((digit) => {
                    const firstDate = hasKey(digitsMap, digit)
                      ? digitsMap[digit]
                      : null;
                    if (firstDate !== null) {
                      return (
                        <button
                          key={digit}
                          type="button"
                          className="journey-letter-cell is-hit"
                          title={`${digit} · ${firstDate}`}
                          onClick={() => handleOpenDay(firstDate)}
                        >
                          {digit}
                        </button>
                      );
                    }
                    return (
                      <span key={digit} className="journey-letter-cell is-miss">
                        {digit}
                      </span>
                    );
                  })}
                </div>
                <p className="journey-evidence-hint">
                  {evidence.missingItems && evidence.missingItems.length > 0
                    ? en
                      ? `Main-row digits only (numpad excluded). Missing: ${evidence.missingItems.join(", ")}`
                      : `仅统计主键盘数字键（不含小键盘）。还差：${evidence.missingItems.join(" ")}`
                    : en
                      ? "All main-row digits collected. Click any digit to open its first recorded day."
                      : "主键盘 0–9 已集齐。点击任意数字可查看其首次出现的记录日。"}
                </p>
              </div>
            );
          })()
        ) : medal.id === "collection.11" && evidence.items ? (
          renderKeyItemGrid(ARROW_ITEMS, evidence.items, evidence.missingItems)
        ) : medal.id === "collection.12" && evidence.items ? (
          renderKeyItemGrid(EDIT_ITEMS, evidence.items, evidence.missingItems)
        ) : medal.id === "collection.13" && evidence.items ? (
          renderKeyItemGrid(PAIR_ITEMS, evidence.items, evidence.missingItems)
        ) : medal.id === "collection.20" && evidence.items ? (
          renderKeyItemGrid(CLICK_ITEMS, evidence.items, evidence.missingItems)
        ) : medal.id === "collection.44" && evidence.items ? (
          renderKeyItemGrid(SEASON_ITEMS, evidence.items, evidence.missingItems)
        ) : medal.id === "collection.15" && evidence.items ? (
          (() => {
            const scMap = evidence.items;
            const scNames = Object.keys(scMap);
            if (scNames.length === 0) {
              return (
                <p className="journey-evidence-empty">
                  {en
                    ? "No recognized shortcuts recorded yet"
                    : "暂无已识别快捷键记录"}
                </p>
              );
            }
            return (
              <div className="journey-chip-list">
                {scNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="journey-date-chip"
                    onClick={() => handleOpenDay(scMap[name])}
                  >
                    <span>{name}</span>
                    <span className="journey-chip-meta">{scMap[name]}</span>
                  </button>
                ))}
              </div>
            );
          })()
        ) : medal.id === "collection.16" && evidence.keycaps ? (
          evidence.keycaps.length > 0 ? (
            <div className="journey-keycap-list">
              {evidence.keycaps.map((cap) => {
                const reachedDate = cap.reachedDate;
                return reachedDate !== null ? (
                  <button
                    key={cap.key}
                    type="button"
                    className="journey-keycap-row is-reached"
                    onClick={() => handleOpenDay(reachedDate)}
                  >
                    <span className="journey-keycap-name">{cap.key}</span>
                    <span className="journey-keycap-count">
                      {formatNumber(cap.count, en)}
                    </span>
                    <span className="journey-keycap-date">{reachedDate}</span>
                  </button>
                ) : (
                  <div key={cap.key} className="journey-keycap-row">
                    <span className="journey-keycap-name">{cap.key}</span>
                    <span className="journey-keycap-count">
                      {formatNumber(cap.count, en)} / 1,000
                    </span>
                    <span className="journey-keycap-date">
                      {en ? "In progress" : "累计中"}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="journey-evidence-empty">
              {en ? "No keycap press records yet" : "暂无单键累计记录"}
            </p>
          )
        ) : medal.id === "collection.08" && evidence.years ? (
          evidence.years.length > 0 ? (
            <div className="journey-chip-list">
              {evidence.years.map((item) => (
                <button
                  key={item.year}
                  type="button"
                  className="journey-date-chip"
                  onClick={() => handleOpenDay(item.firstDate)}
                >
                  <span>{item.year}</span>
                  <span className="journey-chip-meta">
                    {en ? `${item.count}d` : `${item.count}天`}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="journey-evidence-empty">
              {en ? "No records yet" : "暂无记录"}
            </p>
          )
        ) : medal.id === "collection.27" && evidence.weeks ? (
          evidence.weeks.length > 0 ? (
            <div className="journey-chip-list">
              {evidence.weeks.map((item) => (
                <button
                  key={item.weekStart}
                  type="button"
                  className="journey-date-chip"
                  onClick={() => handleOpenDay(item.firstDate)}
                >
                  <span>
                    {en ? `Wk ${item.weekStart}` : `${item.weekStart} 周`}
                  </span>
                  <span className="journey-chip-meta">
                    {en ? `${item.count}d` : `${item.count}天`}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="journey-evidence-empty">
              {en ? "No recorded weeks yet" : "暂无北京周记录"}
            </p>
          )
        ) : (medal.id === "months.3" || medal.id === "collection.24") &&
          evidence.months ? (
          evidence.months.length > 0 ? (
            <div className="journey-chip-list">
              {evidence.months.map((item) => (
                <button
                  key={item.month}
                  type="button"
                  className="journey-date-chip"
                  onClick={() => handleOpenDay(item.firstDate)}
                >
                  <span>{item.month}</span>
                  <span className="journey-chip-meta">
                    {en ? `${item.count}d` : `${item.count}天`}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="journey-evidence-empty">
              {en ? "No records yet" : "暂无记录"}
            </p>
          )
        ) : (medal.id === "scroll.5" || medal.id === "collection.22") &&
          evidence.scrollStats ? (
          <div className="journey-scroll-evidence">
            <div className="journey-stat-mini-grid">
              <div className="journey-stat-mini">
                <span className="journey-stat-mini-label">
                  {en ? "Scroll days" : "滚轮天数"}
                </span>
                <strong className="journey-stat-mini-val">
                  {formatNumber(evidence.scrollStats.days, en)}
                </strong>
              </div>
              <div className="journey-stat-mini">
                <span className="journey-stat-mini-label">
                  {en ? "Equiv. notches" : "等效格"}
                </span>
                <strong className="journey-stat-mini-val">
                  {formatNumber(evidence.scrollStats.notches, en)}
                </strong>
              </div>
              <div className="journey-stat-mini">
                <span className="journey-stat-mini-label">
                  {en ? "Vertical" : "纵向参考点"}
                </span>
                <strong className="journey-stat-mini-val">
                  {formatNumber(evidence.scrollStats.verticalPoints, en)} pt
                </strong>
              </div>
              <div className="journey-stat-mini">
                <span className="journey-stat-mini-label">
                  {en ? "Horizontal" : "横向参考点"}
                </span>
                <strong className="journey-stat-mini-val">
                  {formatNumber(evidence.scrollStats.horizontalPoints, en)} pt
                </strong>
              </div>
            </div>
            {evidence.dates.length > 0 ? (
              <div className="journey-chip-list">
                {buildCheckpointDates(evidence.dates, medal.target).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={
                      medal.earnedDate === d
                        ? "journey-date-chip is-milestone"
                        : "journey-date-chip"
                    }
                    onClick={() => handleOpenDay(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            ) : (
              <p className="journey-evidence-empty">
                {en ? "No scroll records yet" : "暂无滚轮记录"}
              </p>
            )}
          </div>
        ) : medal.id === "collection.45" && evidence.dates.length === 2 ? (
          <div className="journey-chip-list">
            <button
              type="button"
              className="journey-date-chip"
              onClick={() => handleOpenDay(evidence.dates[0])}
            >
              <span className="journey-chip-meta">
                {en ? "Month start" : "月初"}
              </span>
              <span>{evidence.dates[0]}</span>
            </button>
            <button
              type="button"
              className="journey-date-chip is-milestone"
              onClick={() => handleOpenDay(evidence.dates[1])}
            >
              <span className="journey-chip-meta">
                {en ? "Month end" : "月末"}
              </span>
              <span>{evidence.dates[1]}</span>
            </button>
          </div>
        ) : evidence.dates.length > 0 ? (
          <div className="journey-chip-list">
            {buildCheckpointDates(evidence.dates, medal.target).map((d) => (
              <button
                key={d}
                type="button"
                className={
                  medal.earnedDate === d
                    ? "journey-date-chip is-milestone"
                    : "journey-date-chip"
                }
                onClick={() => handleOpenDay(d)}
              >
                {d}
              </button>
            ))}
          </div>
        ) : (
          <p className="journey-evidence-empty">
            {en ? "No qualifying days yet" : "暂无达标记录"}
          </p>
        )}
      </div>
    );
  };

  // Inline Replace Pin sub-page (no modal/dialog)
  if (activeView === "replace" && replaceCandidate !== null && effectiveReliable) {
    const candidateRule = medalRule(replaceCandidate.id);
    if (candidateRule) {
      return (
        <section
          className="journey"
          aria-label={en ? "Replace a pinned medal" : "替换置顶藏品"}
        >
          <div className="journey-subpage-bar">
            <button
              ref={backButtonRef}
              type="button"
              className="journey-back-btn"
              onClick={navigateBack}
            >
              <span className="journey-back-arrow" aria-hidden="true">
                ←
              </span>
              <span>{en ? "Back" : "返回"}</span>
            </button>
            <div className="journey-subpage-crumb">
              <span className="journey-subpage-title">
                {en ? "Replace a pinned medal" : "替换置顶藏品"}
              </span>
              <span className="journey-subpage-hint">
                {en ? "Esc to cancel" : "按 Esc 返回"}
              </span>
            </div>
          </div>

          <div className="journey-inline-card journey-replace-page">
            <div className="journey-replace-candidate">
              <img
                src={candidateRule.img}
                alt={en ? candidateRule.nameEn : candidateRule.nameZh}
                className="journey-replace-candidate-img"
              />
              <div className="journey-replace-candidate-body">
                <span className="journey-kicker">
                  {en ? "Selected to pin" : "待置顶藏品"}
                </span>
                <h2 className="journey-detail-title">
                  {en ? candidateRule.nameEn : candidateRule.nameZh}
                </h2>
                <p className="journey-detail-cond">
                  {en
                    ? `All ${MAX_PINS} showcase slots are filled. Choose which slot to replace, or go back to keep your current pins.`
                    : `当前 ${MAX_PINS} 个置顶展位已满。请选择要替换的展位，或返回保留原置顶顺序。`}
                </p>
              </div>
            </div>

            <div className="journey-replace-list">
              {validPins.map((pinId, idx) => {
                const pinRule = medalRule(pinId);
                const pinMedal = hasKey(medalMap, pinId)
                  ? medalMap[pinId]
                  : null;
                if (!pinRule || !pinMedal) return null;
                return (
                  <button
                    key={pinId}
                    type="button"
                    className="journey-replace-option"
                    onClick={() => handleConfirmReplacePin(idx)}
                  >
                    <span className="journey-replace-index">{idx + 1}</span>
                    <img
                      src={pinRule.img}
                      alt={en ? pinRule.nameEn : pinRule.nameZh}
                      className="journey-pin-img"
                    />
                    <span className="journey-pin-info">
                      <strong>
                        {en ? pinRule.nameEn : pinRule.nameZh}
                      </strong>
                      <span>{pinMedal.earnedDate}</span>
                    </span>
                    <span className="journey-replace-cta">
                      {en ? "Replace slot" : "替换此展位"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="journey-detail-actions">
              <button
                type="button"
                className="journey-btn journey-btn-ghost"
                onClick={navigateBack}
              >
                {en ? "Cancel" : "取消"}
              </button>
            </div>
          </div>
        </section>
      );
    }
  }

  // Inline Medal Detail sub-page (no modal/dialog)
  if (activeView === "detail" && selectedMedal !== null) {
    const rule = medalRule(selectedMedal.id);
    if (rule) {
      const locked = isHiddenLocked(selectedMedal);
      const pinned = validPins.indexOf(selectedMedal.id) !== -1;
      const progressPct = Math.min(
        100,
        Math.round(
          (selectedMedal.current / Math.max(1, selectedMedal.target)) * 100
        )
      );

      return (
        <section
          className="journey"
          aria-label={
            locked
              ? en
                ? "Hidden collectible details"
                : "隐藏藏品详情"
              : en
                ? rule.nameEn
                : rule.nameZh
          }
        >
          {renderUnreliableBanner()}

          <div className="journey-subpage-bar">
            <button
              ref={backButtonRef}
              type="button"
              className="journey-back-btn"
              onClick={navigateBack}
            >
              <span className="journey-back-arrow" aria-hidden="true">
                ←
              </span>
              <span>{en ? "Back to collection" : "返回收藏馆"}</span>
            </button>
            <div className="journey-subpage-crumb">
              <span className="journey-series-chip">
                {formatMedalNo(rule.no)} · {medalSeriesLabel(rule.series, en)}
              </span>
              <span className="journey-subpage-hint">
                {en ? "Esc to go back" : "按 Esc 返回"}
              </span>
            </div>
          </div>

          <article className="journey-inline-card journey-detail-page">
            <div className="journey-detail-layout">
              <div
                className={
                  selectedMedal.earned
                    ? "journey-detail-stage is-earned"
                    : locked
                      ? "journey-detail-stage is-hidden"
                      : "journey-detail-stage is-progress"
                }
              >
                {locked ? (
                  <div
                    className="journey-mystery-box is-large"
                    aria-hidden="true"
                  >
                    <span className="journey-mystery-mark">?</span>
                  </div>
                ) : (
                  <img
                    src={rule.img}
                    alt={en ? rule.nameEn : rule.nameZh}
                    className={
                      selectedMedal.earned
                        ? "journey-detail-art is-earned"
                        : "journey-detail-art is-silver"
                    }
                  />
                )}
                <span className="journey-detail-state">
                  {selectedMedal.earned
                    ? en
                      ? `Earned · ${selectedMedal.earnedDate}`
                      : `已获得 · ${selectedMedal.earnedDate}`
                    : locked
                      ? en
                        ? "Hidden collectible"
                        : "未发现隐藏款"
                      : `${selectedMedal.current} / ${selectedMedal.target}`}
                </span>
              </div>

              <div className="journey-detail-body">
                <div className="journey-detail-head">
                  <h2 className="journey-detail-title">
                    {locked
                      ? en
                        ? "Hidden collectible"
                        : "隐藏藏品"
                      : en
                        ? rule.nameEn
                        : rule.nameZh}
                  </h2>
                  {pinned && (
                    <span className="journey-pin-tag">
                      {en ? "Pinned" : "已置顶"}
                    </span>
                  )}
                </div>

                {locked ? (
                  <>
                    <p className="journey-detail-motif">
                      {en
                        ? rule.hintEn ?? "Keep exploring"
                        : rule.hintZh ?? "等待发现"}
                    </p>
                    <p className="journey-detail-cond">
                      {en
                        ? "Reveal the full condition to view the silver silhouette and your current progress."
                        : "主动查看条件后将揭示银色图案与当前进度。"}
                    </p>
                    <div className="journey-detail-actions">
                      <button
                        type="button"
                        className="journey-btn journey-btn-primary"
                        disabled={!effectiveReliable}
                        onClick={() => handleRevealHidden(selectedMedal.id)}
                      >
                        {en ? "Reveal condition" : "查看完整条件"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="journey-detail-motif">
                      {en ? rule.motifEn : rule.motifZh}
                    </p>
                    <p className="journey-detail-cond">
                      {en ? rule.conditionEn : rule.conditionZh}
                    </p>

                    <div className="journey-detail-progress">
                      <div className="journey-progress-labels">
                        <span>
                          {selectedMedal.earned
                            ? en
                              ? "Completed"
                              : "已达成"
                            : en
                              ? "Progress"
                              : "当前进度"}
                        </span>
                        <span>
                          {selectedMedal.current} / {selectedMedal.target}
                        </span>
                      </div>
                      <div
                        className="journey-bar"
                        role="progressbar"
                        aria-valuenow={selectedMedal.current}
                        aria-valuemin={0}
                        aria-valuemax={selectedMedal.target}
                      >
                        <div
                          className="journey-bar-fill"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    {renderEvidence(selectedMedal)}

                    {selectedMedal.earned && (
                      <div className="journey-detail-actions">
                        <button
                          type="button"
                          className="journey-btn journey-btn-secondary"
                          disabled={!effectiveReliable}
                          onClick={() => handlePinAction(selectedMedal.id)}
                        >
                          {pinned
                            ? en
                              ? "Unpin from showcase"
                              : "取消置顶"
                            : en
                              ? "Pin to showcase"
                              : "置顶展示"}
                        </button>
                        <button
                          type="button"
                          className="journey-btn journey-btn-primary"
                          disabled={!effectiveReliable}
                          onClick={() => handleShareSingle(selectedMedal.id)}
                        >
                          {en ? "Share medal" : "分享此枚"}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </article>
        </section>
      );
    }
  }

  // Inline Level History & Daily XP Ledger sub-page (no modal/dialog)
  if (activeView === "history") {
    const orderedLedgerDates = ledgerDesc
      ? displayResult.dates.slice().reverse()
      : displayResult.dates;
    const pageStart = ledgerPage * LEDGER_PAGE_SIZE;
    const pageDates = orderedLedgerDates.slice(
      pageStart,
      pageStart + LEDGER_PAGE_SIZE
    );

    return (
      <section
        className="journey"
        aria-label={en ? "Level history and XP ledger" : "等级历程与经验明细"}
      >
        {renderUnreliableBanner()}

        <div className="journey-subpage-bar">
          <button
            ref={backButtonRef}
            type="button"
            className="journey-back-btn"
            onClick={navigateBack}
          >
            <span className="journey-back-arrow" aria-hidden="true">
              ←
            </span>
            <span>{en ? "Back to collection" : "返回收藏馆"}</span>
          </button>
          <div className="journey-subpage-crumb">
            <span className="journey-subpage-title">
              {en ? "Level history & XP ledger" : "等级历程与经验明细"}
            </span>
            <span className="journey-subpage-hint">
              {en
                ? `Lv.${displayResult.level} · ${displayResult.daysCount}d · ${formatNumber(displayResult.xp, true)} XP`
                : `Lv.${displayResult.level} · ${displayResult.daysCount} 天 · ${formatNumber(displayResult.xp, false)} XP`}
            </span>
          </div>
        </div>

        <div className="journey-levels-panel">
          <div className="journey-subpanel">
            <div className="journey-section-head">
              <h2 className="journey-section-title">
                {en ? "Level milestones" : "等级历程"}
              </h2>
              <span className="journey-section-note">
                {en
                  ? "Click any reached level date to inspect that day"
                  : "点击任意已达成等级的日期可查看当日详情"}
              </span>
            </div>

            <div className="journey-level-grid">
              {displayResult.levels.map((item) => {
                const isCurrent = item.level === displayResult.level;
                const isReached =
                  item.level === 0 || item.reachedDate !== null;
                const remaining = Math.max(
                  0,
                  item.thresholdDays - displayResult.daysCount
                );

                return (
                  <div
                    key={item.level}
                    className={
                      isCurrent
                        ? "journey-level-row-card is-current"
                        : isReached
                          ? "journey-level-row-card is-reached"
                          : "journey-level-row-card is-upcoming"
                    }
                  >
                    <div className="journey-level-row-top">
                      <span className="journey-lv-tag">Lv.{item.level}</span>
                      <strong className="journey-lv-name">
                        {levelTitle(item.level, en)}
                      </strong>
                      {isCurrent && (
                        <span className="journey-current-pill">
                          {en ? "Current" : "当前"}
                        </span>
                      )}
                    </div>
                    <div className="journey-level-row-bottom">
                      <span className="journey-lv-req">
                        {en
                          ? `${item.thresholdDays}d · ${formatNumber(item.thresholdXp, true)} XP`
                          : `${item.thresholdDays} 天 · ${formatNumber(item.thresholdXp, false)} XP`}
                      </span>
                      {(() => {
                        const reachedDate = item.reachedDate;
                        if (reachedDate !== null) {
                          return (
                            <button
                              type="button"
                              className="journey-date-link"
                              onClick={() => handleOpenDay(reachedDate)}
                            >
                              {reachedDate}
                            </button>
                          );
                        }
                        if (item.level === 0) {
                          return (
                            <span className="journey-lv-status">
                              {en ? "Start" : "起点"}
                            </span>
                          );
                        }
                        return (
                          <span className="journey-lv-status">
                            {en ? `${remaining}d left` : `还差 ${remaining} 天`}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="journey-subpanel">
            <div className="journey-section-head">
              <h2 className="journey-section-title">
                {en ? "Daily XP ledger" : "每日经验明细"}
                <span className="journey-section-count">
                  {displayResult.daysCount}
                </span>
              </h2>
              <button
                type="button"
                className="journey-btn journey-btn-ghost"
                onClick={() => {
                  setLedgerDesc((prev) => !prev);
                  setLedgerPage(0);
                }}
              >
                {ledgerDesc
                  ? en
                    ? "Newest first"
                    : "最新优先"
                  : en
                    ? "Oldest first"
                    : "时间正序"}
              </button>
            </div>

            {displayResult.todayPending && isValidDateKey(displayToday) && (
              <div className="journey-ledger-row is-preview">
                <button
                  type="button"
                  className="journey-date-link"
                  onClick={() => handleOpenDay(displayToday)}
                >
                  {displayToday}
                </button>
                <span className="journey-ledger-note">
                  {en
                    ? "Today preview (settles after midnight)"
                    : "今日实时预览（过零点结算）"}
                </span>
                <span className="journey-ledger-xp">+{XP_PER_DAY} XP</span>
              </div>
            )}

            {displayResult.dates.length === 0 ? (
              <div className="journey-empty-filter">
                {en ? "No settled recorded days yet." : "暂无已结算记录日。"}
              </div>
            ) : (
              <>
                <div className="journey-ledger-list">
                  {pageDates.map((dateStr, idx) => {
                    const ordinal = ledgerDesc
                      ? displayResult.dates.length - (pageStart + idx)
                      : pageStart + idx + 1;
                    const cumulativeXp = ordinal * XP_PER_DAY;
                    const reachedLv = hasKey(levelDateMap, dateStr)
                      ? levelDateMap[dateStr]
                      : null;

                    return (
                      <div key={dateStr} className="journey-ledger-row">
                        <button
                          type="button"
                          className="journey-date-link"
                          onClick={() => handleOpenDay(dateStr)}
                        >
                          {dateStr}
                        </button>
                        <span className="journey-ledger-note">
                          {en ? `Day #${ordinal}` : `第 ${ordinal} 个记录日`}
                          {reachedLv !== null && (
                            <span className="journey-ledger-lv">
                              Lv.{reachedLv} ({threshold(reachedLv)}
                              {en ? "d" : "天"})
                            </span>
                          )}
                        </span>
                        <span className="journey-ledger-xp">
                          +{XP_PER_DAY} XP · {formatNumber(cumulativeXp, en)} XP
                        </span>
                      </div>
                    );
                  })}
                </div>

                {totalLedgerPages > 1 && (
                  <div className="journey-pagination">
                    <button
                      type="button"
                      className="journey-btn journey-btn-ghost"
                      disabled={ledgerPage <= 0}
                      onClick={() => setLedgerPage((p) => Math.max(0, p - 1))}
                    >
                      {en ? "Previous" : "上一页"}
                    </button>
                    <span className="journey-page-info">
                      {ledgerPage + 1} / {totalLedgerPages}
                    </span>
                    <button
                      type="button"
                      className="journey-btn journey-btn-ghost"
                      disabled={ledgerPage >= totalLedgerPages - 1}
                      onClick={() =>
                        setLedgerPage((p) =>
                          Math.min(totalLedgerPages - 1, p + 1)
                        )
                      }
                    >
                      {en ? "Next" : "下一页"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Main Overview page
  return (
    <section
      className="journey"
      aria-label={
        en ? "Personal journey and medal collection" : "个人成长与成就收藏馆"
      }
    >
      {renderUnreliableBanner()}

      {effectiveReliable && removedPins.length > 0 && (
        <div className="journey-banner journey-banner-info" role="status">
          <div className="journey-banner-body">
            <strong className="journey-banner-title">
              {en ? "Pinned showcase updated" : "置顶陈列已自动核对"}
            </strong>
            <p className="journey-banner-text">
              {en
                ? `Removed pinned medal(s) whose supporting history is no longer present: ${removedPins.map((id) => medalName(id, true)).join(", ")}.`
                : `以下置顶藏品因历史变化失去依据，已自动移出：${removedPins.map((id) => medalName(id, false)).join("、")}。`}
            </p>
          </div>
          <button
            type="button"
            className="journey-btn journey-btn-ghost"
            onClick={() => setRemovedPins([])}
          >
            {en ? "Dismiss" : "知道了"}
          </button>
        </div>
      )}

      {showWelcome && (
        <div className="journey-banner journey-banner-celebrate" role="region">
          <div className="journey-banner-body">
            <span className="journey-kicker">
              {en ? "Welcome summary" : "成长欢迎卡"}
            </span>
            <strong className="journey-banner-title">
              {en
                ? `Lv.${displayResult.level} · ${levelTitle(displayResult.level, true)}`
                : `Lv.${displayResult.level} · ${levelTitle(displayResult.level, false)}`}
            </strong>
            <p className="journey-banner-text">
              {en
                ? `${displayResult.daysCount} recorded day(s) settled (${formatNumber(displayResult.xp, true)} XP) and ${displayResult.earnedOrder.length} medal(s) collected from local history.`
                : `已根据本机历史累计 ${displayResult.daysCount} 个记录日（${formatNumber(displayResult.xp, false)} XP），共获得 ${displayResult.earnedOrder.length} 枚纪念章。`}
            </p>
            {displayResult.earnedOrder.length > 0 && (
              <div className="journey-mini-medals">
                {displayResult.earnedOrder.map((id) => {
                  const rule = medalRule(id);
                  const medal = hasKey(medalMap, id) ? medalMap[id] : undefined;
                  if (!rule || !medal) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      className="journey-mini-medal"
                      onClick={() => handleOpenMedalDetail(medal, "banner")}
                    >
                      <img src={rule.img} alt={en ? rule.nameEn : rule.nameZh} />
                      <span>{en ? rule.nameEn : rule.nameZh}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            className="journey-btn journey-btn-primary"
            onClick={handleDismissWelcome}
          >
            {en ? "Got it" : "收起欢迎卡"}
          </button>
        </div>
      )}

      {showNewBanner && (
        <div className="journey-banner journey-banner-celebrate" role="region">
          <div className="journey-banner-body">
            <span className="journey-kicker">
              {en ? "New milestones" : "新达成记录"}
            </span>
            {hasNewLevel && (
              <strong className="journey-banner-title">
                {en
                  ? `Reached Lv.${displayResult.level} · ${levelTitle(displayResult.level, true)}`
                  : `已升至 Lv.${displayResult.level} · ${levelTitle(displayResult.level, false)}`}
              </strong>
            )}
            {skippedLevels && (
              <p className="journey-banner-text">
                {en
                  ? "Multiple levels were unlocked since your last check. Showing your highest level."
                  : "本次跨越了多个等级，当前展示最高新等级。"}
                {" "}
                <button
                  type="button"
                  className="journey-inline-link"
                  onClick={handleOpenHistory}
                >
                  {en ? "View all reached levels" : "查看其他达成记录"}
                </button>
              </p>
            )}
            {newMedals.length > 0 && (
              <div className="journey-mini-medals">
                {newMedals.map((id) => {
                  const rule = medalRule(id);
                  const medal = hasKey(medalMap, id) ? medalMap[id] : undefined;
                  if (!rule || !medal) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      className="journey-mini-medal"
                      onClick={() => handleOpenMedalDetail(medal, "banner")}
                    >
                      <img src={rule.img} alt={en ? rule.nameEn : rule.nameZh} />
                      <span>{en ? rule.nameEn : rule.nameZh}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            className="journey-btn journey-btn-ghost"
            onClick={handleDismissNewBanner}
          >
            {en ? "Dismiss" : "知道了"}
          </button>
        </div>
      )}

      <header className="journey-hero">
        <div className="journey-hero-main">
          <div className="journey-level-row">
            <span className="journey-level-badge">Lv.{displayResult.level}</span>
            <div className="journey-level-meta">
              <h1 className="journey-level-title">
                {levelTitle(displayResult.level, en)}
              </h1>
              <p className="journey-level-sub">
                {displayResult.daysCount > 0
                  ? en
                    ? `${displayResult.daysCount} recorded day${displayResult.daysCount === 1 ? "" : "s"} · ${formatNumber(displayResult.xp, true)} XP`
                    : `已记录 ${displayResult.daysCount} 天 · ${formatNumber(displayResult.xp, false)} XP`
                  : en
                    ? "No records yet · 0 XP"
                    : "暂无记录 · 0 XP"}
              </p>
            </div>
          </div>

          <div className="journey-progress-block">
            <div className="journey-progress-labels">
              <span>
                {en
                  ? `${displayResult.daysToNext} day${displayResult.daysToNext === 1 ? "" : "s"} to Lv.${displayResult.level + 1} (${levelTitle(displayResult.level + 1, true)})`
                  : `距离 Lv.${displayResult.level + 1}（${levelTitle(displayResult.level + 1, false)}）还差 ${displayResult.daysToNext} 天`}
              </span>
              <span className="journey-progress-xp">
                {formatNumber(displayResult.xp, en)} /{" "}
                {formatNumber(displayResult.nextThreshold * XP_PER_DAY, en)} XP
              </span>
            </div>
            <div
              className="journey-bar"
              role="progressbar"
              aria-valuenow={tierDone}
              aria-valuemin={0}
              aria-valuemax={tierSpan}
            >
              <div
                className="journey-bar-fill"
                style={{ width: `${tierPct}%` }}
              />
            </div>
          </div>

          {displayResult.todayPending ? (
            <div className="journey-today-strip is-active">
              <span className="journey-today-dot" aria-hidden="true" />
              <span>
                {displayResult.tomorrowLevel > displayResult.level
                  ? en
                    ? `Today counted in preview (+${XP_PER_DAY} XP). Reaches Lv.${displayResult.tomorrowLevel} tomorrow — no extra input needed.`
                    : `今天已计入预览（预计 +${XP_PER_DAY} XP），明天可升至 Lv.${displayResult.tomorrowLevel}。无需继续增加输入量。`
                  : en
                    ? `Today counted in preview (+${XP_PER_DAY} XP at midnight). No extra input needed.`
                    : `今天已计入预览（明日结算 +${XP_PER_DAY} XP）。无需继续增加输入量。`}
              </span>
            </div>
          ) : (
            <div className="journey-today-strip">
              <span>
                {displayResult.daysCount === 0
                  ? en
                    ? "No records yet. Any keyboard, mouse, or scroll activity today counts as 10 XP after midnight."
                    : "暂无记录。今天产生任意键鼠或滚轮活动后即可计入预览，过零点结算 10 XP。"
                  : en
                    ? `Each settled local day earns ${XP_PER_DAY} XP once, regardless of volume.`
                    : `每个已结束的本机记录日固定获得 ${XP_PER_DAY} XP，与输入量无关。`}
              </span>
            </div>
          )}
        </div>

        <div className="journey-hero-actions">
          <button
            type="button"
            className="journey-btn journey-btn-primary"
            disabled={!canShare}
            onClick={handleShareCollection}
            title={
              !effectiveReliable
                ? en
                  ? "Sharing is paused while history is pending verification"
                  : "历史待核对期间暂停分享"
                : displayResult.earnedOrder.length === 0
                  ? en
                    ? "Earn at least one medal to share"
                    : "获得至少 1 枚纪念章后可分享"
                  : undefined
            }
          >
            {en ? "Share collection" : "分享收藏"}
            {canShare && (
              <span className="journey-btn-count">{shareIds.length}</span>
            )}
          </button>

          <button
            ref={historyTriggerRef}
            type="button"
            className="journey-btn journey-btn-secondary"
            onClick={handleOpenHistory}
          >
            {en
              ? `Levels & ${displayResult.daysCount} day${displayResult.daysCount === 1 ? "" : "s"}`
              : `等级历程 · ${displayResult.daysCount} 天`}
          </button>
        </div>
      </header>

      <section
        className="journey-pinned"
        aria-label={en ? "Pinned showcase" : "置顶陈列"}
      >
        <div className="journey-section-head">
          <h2 className="journey-section-title">
            {en ? "Pinned showcase" : "置顶陈列"}
            <span className="journey-section-count">
              {validPins.length}/{MAX_PINS}
            </span>
          </h2>
          <span className="journey-section-note">
            {en
              ? "Up to 3 earned medals displayed on your personal report"
              : "最多选择 3 件已获得藏品置顶展示"}
          </span>
        </div>

        <div className="journey-pin-slots">
          {[0, 1, 2].map((slotIdx) => {
            const pinId = validPins[slotIdx];
            const pinnedMedal =
              pinId !== undefined && hasKey(medalMap, pinId)
                ? medalMap[pinId]
                : null;
            const rule = pinnedMedal ? medalRule(pinnedMedal.id) : undefined;

            if (!pinnedMedal || !rule) {
              return (
                <div
                  key={`empty-${slotIdx}`}
                  className="journey-pin-slot is-empty"
                >
                  <span className="journey-pin-placeholder">
                    {en
                      ? `Slot ${slotIdx + 1} · Empty`
                      : `展位 ${slotIdx + 1} · 可置顶`}
                  </span>
                </div>
              );
            }

            return (
              <div key={pinnedMedal.id} className="journey-pin-slot is-filled">
                <button
                  ref={(el) => {
                    pinButtonRefs.current[pinnedMedal.id] = el;
                  }}
                  type="button"
                  className="journey-pin-open"
                  onClick={() => handleOpenMedalDetail(pinnedMedal, "pin")}
                >
                  <img
                    className="journey-pin-img"
                    src={rule.img}
                    alt={en ? rule.nameEn : rule.nameZh}
                  />
                  <span className="journey-pin-info">
                    <strong>{en ? rule.nameEn : rule.nameZh}</strong>
                    <span>{pinnedMedal.earnedDate}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="journey-pin-remove"
                  disabled={!effectiveReliable}
                  aria-label={
                    en ? `Unpin ${rule.nameEn}` : `取消置顶 ${rule.nameZh}`
                  }
                  onClick={() => handlePinAction(pinnedMedal.id)}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section
        className="journey-collection"
        aria-label={en ? "Medal collection" : "成就收藏馆"}
      >
        <div className="journey-section-head">
          <h2 className="journey-section-title">
            {en ? "Medal collection" : "成就收藏馆"}
            <span className="journey-section-count">
              {displayResult.earnedOrder.length}/{MEDAL_RULES.length}
            </span>
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              className="journey-inline-link"
              onClick={() => {
                setSeriesFilter("all");
                setStatusFilter("all");
              }}
            >
              {en ? "Reset filters" : "重置筛选"}
            </button>
          )}
        </div>

        <div className="journey-filters-panel">
          <div
            className="journey-filter-row"
            role="group"
            aria-label={en ? "Filter by series" : "按系列筛选"}
          >
            <span className="journey-filter-group-label">
              {en ? "Series" : "系列"}
            </span>
            <button
              type="button"
              aria-pressed={seriesFilter === "all"}
              className={
                seriesFilter === "all"
                  ? "journey-filter-btn is-active"
                  : "journey-filter-btn"
              }
              onClick={() => setSeriesFilter("all")}
            >
              <span>{en ? "All" : "全部"}</span>
              <span className="journey-filter-count">{seriesCounts.all}</span>
            </button>
            {MEDAL_SERIES.map((series) => (
              <button
                key={series.id}
                type="button"
                aria-pressed={seriesFilter === series.id}
                className={
                  seriesFilter === series.id
                    ? "journey-filter-btn is-active"
                    : "journey-filter-btn"
                }
                onClick={() => setSeriesFilter(series.id)}
              >
                <span>{en ? series.labelEn : series.labelZh}</span>
                <span className="journey-filter-count">
                  {seriesCounts[series.id]}
                </span>
              </button>
            ))}
          </div>

          <div
            className="journey-filter-row"
            role="group"
            aria-label={en ? "Filter by status" : "按状态筛选"}
          >
            <span className="journey-filter-group-label">
              {en ? "Status" : "状态"}
            </span>
            {(
              [
                {
                  key: "all" as const,
                  zh: "全部",
                  en: "All",
                  count: statusCounts.all,
                },
                {
                  key: "earned" as const,
                  zh: "已获得",
                  en: "Earned",
                  count: statusCounts.earned,
                },
                {
                  key: "progress" as const,
                  zh: "进行中",
                  en: "In progress",
                  count: statusCounts.progress,
                },
                {
                  key: "undiscovered" as const,
                  zh: "未发现",
                  en: "Undiscovered",
                  count: statusCounts.undiscovered,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={statusFilter === item.key}
                className={
                  statusFilter === item.key
                    ? "journey-filter-btn is-active"
                    : "journey-filter-btn"
                }
                onClick={() => setStatusFilter(item.key)}
              >
                <span>{en ? item.en : item.zh}</span>
                <span className="journey-filter-count">{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        {filteredMedals.length === 0 ? (
          <div className="journey-empty-filter">
            <p className="journey-empty-filter-text">
              {en
                ? "No medals match the selected series and status filters."
                : "当前系列与状态筛选下暂无藏品。"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="journey-btn journey-btn-secondary"
                onClick={() => {
                  setSeriesFilter("all");
                  setStatusFilter("all");
                }}
              >
                {en ? "Show all medals" : "查看全部藏品"}
              </button>
            )}
          </div>
        ) : (
          <div className="journey-grid">
            {filteredMedals.map((medal) => {
              const rule = medalRule(medal.id);
              if (!rule) return null;
              const locked = isHiddenLocked(medal);
              const pinned = validPins.indexOf(medal.id) !== -1;
              const isLastSelected = lastSelectedMedalId === medal.id;
              const progressPct = Math.min(
                100,
                Math.round((medal.current / Math.max(1, medal.target)) * 100)
              );

              return (
                <article
                  key={medal.id}
                  className={
                    (medal.earned
                      ? "journey-card is-earned"
                      : locked
                        ? "journey-card is-hidden"
                        : "journey-card is-progress") +
                    (isLastSelected ? " is-selected" : "")
                  }
                >
                  <button
                    ref={(el) => {
                      cardButtonRefs.current[medal.id] = el;
                    }}
                    type="button"
                    className="journey-card-surface"
                    onClick={() => handleOpenMedalDetail(medal, "card")}
                  >
                    <div className="journey-card-meta-row">
                      <span className="journey-card-no">
                        {formatMedalNo(rule.no)}
                      </span>
                      <span className="journey-card-series">
                        {medalSeriesLabel(rule.series, en)}
                      </span>
                    </div>

                    <div className="journey-card-art">
                      {locked ? (
                        <div className="journey-mystery-box" aria-hidden="true">
                          <span className="journey-mystery-mark">?</span>
                        </div>
                      ) : (
                        <img
                          src={rule.img}
                          alt={en ? rule.nameEn : rule.nameZh}
                          className={
                            medal.earned
                              ? "journey-medal-img is-earned"
                              : "journey-medal-img is-silver"
                          }
                        />
                      )}
                    </div>

                    <div className="journey-card-status">
                      {medal.earned ? (
                        <span className="journey-status-pill is-earned">
                          {medal.earnedDate}
                        </span>
                      ) : locked ? (
                        <span className="journey-status-pill is-hidden">
                          {en ? "Undiscovered" : "未发现"}
                        </span>
                      ) : (
                        <span className="journey-status-pill is-progress">
                          {medal.current}/{medal.target}
                        </span>
                      )}
                      {pinned && (
                        <span className="journey-pin-tag">
                          {en ? "Pinned" : "已置顶"}
                        </span>
                      )}
                    </div>

                    <h3 className="journey-card-title">
                      {locked
                        ? en
                          ? "Hidden collectible"
                          : "隐藏藏品"
                        : en
                          ? rule.nameEn
                          : rule.nameZh}
                    </h3>

                    <p className="journey-card-desc">
                      {locked
                        ? en
                          ? rule.hintEn ?? "Keep exploring"
                          : rule.hintZh ?? "等待发现"
                        : en
                          ? rule.conditionEn
                          : rule.conditionZh}
                    </p>

                    {!medal.earned && !locked && (
                      <div className="journey-card-bar">
                        <div
                          className="journey-card-bar-fill"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    )}
                  </button>

                  <div className="journey-card-footer">
                    {medal.earned ? (
                      <button
                        type="button"
                        className={
                          pinned
                            ? "journey-card-action is-pinned"
                            : "journey-card-action"
                        }
                        disabled={!effectiveReliable}
                        onClick={() => handlePinAction(medal.id)}
                      >
                        {pinned
                          ? en
                            ? "Unpin"
                            : "取消置顶"
                          : en
                            ? "Pin"
                            : "置顶"}
                      </button>
                    ) : locked ? (
                      <button
                        type="button"
                        className="journey-card-action"
                        disabled={!effectiveReliable}
                        onClick={() => handleRevealHidden(medal.id)}
                      >
                        {en ? "Reveal condition" : "查看条件"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="journey-card-action"
                        onClick={() => handleOpenMedalDetail(medal, "card")}
                      >
                        {en ? "View progress" : "查看进度"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}
