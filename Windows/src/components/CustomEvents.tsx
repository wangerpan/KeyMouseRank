import { confirmAction } from "./TaskDialog";
import { useState, useMemo, useEffect } from "react";
import type { GroupSession, GroupEvent } from "../types";
import { shiftDay } from "../utils/metrics";

const DURATION_OPTIONS = [3, 7, 14, 28] as const;
const START_DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

type ReplayDraft = {
  groupId: string;
  sourceId: string;
  kind: string;
  durationDays: number;
  index: number;
  start: number;
};

function parseDayMs(day: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return ms;
}

function inferDurationDays(startDay: string, endDay: string): number {
  const startMs = parseDayMs(startDay);
  const endMs = parseDayMs(endDay);
  if (startMs === null || endMs === null || endMs < startMs) return 7;
  const diffDays = Math.round((endMs - startMs) / 86_400_000);
  if ((DURATION_OPTIONS as readonly number[]).includes(diffDays + 1)) return diffDays + 1;
  if ((DURATION_OPTIONS as readonly number[]).includes(diffDays)) return diffDays;
  return 7;
}

function getChoices(kind: string, durationDays: number): number[] {
  return (targets[kind] ?? []).filter((v) => kind !== "matching" || v <= durationDays);
}

const targets: Record<string, number[]> = {
  cursor_relay: [1000, 5000, 10000],
  scroll_climb: [100, 500, 1000],
  key_set: [6, 10, 15],
  matching: [2, 3, 5],
  everyone: [],
};
type Props = {
  group: GroupSession;
  en: boolean;
  busy: boolean;
  offline: boolean;
  send: (action: string, id: string, body?: object) => void;
};
export function CustomEvents({ group: g, en, busy, offline, send }: Props) {
  const t = (zh: string, enUS: string) => (en ? enUS : zh);
  const names: Record<string, string> = {
    cursor_relay: t("环城接力 · m", "Cursor relay · m"),
    scroll_climb: t("滚轮登山 · m", "Scroll climb · m"),
    key_set: t("键帽拼图 · 种", "Key set · keys"),
    matching: t("默契挑战 · 天", "Matching · days"),
    everyone: t("全员参与", "Everyone"),
  };
  const phases: Record<string, string> = {
    scheduled: t("报名中", "Registration"),
    active: t("进行中", "Active"),
    settling: t("补传结算中", "Settling"),
    cancelled: t("已取消", "Cancelled"),
    completed: t("已获团队奖章", "Team medal"),
    expired: t("已结束", "Ended"),
  };
  const [kind, setKind] = useState("cursor_relay"),
    [durationDays, setDays] = useState(7),
    [index, setIndex] = useState(0),
    [start, setStart] = useState(1);
  const [draft, setDraft] = useState<ReplayDraft | null>(null);
  const state = g.events,
    list = state?.list,
    stale = offline || state?.stale;
  const isOwner = Boolean(g.membership?.owner);
  const hasPendingRemoval = Boolean(g.pending) || Object.keys(state?.removals ?? {}).length > 0;
  const open = list?.items.find((i) => ["scheduled", "active", "settling"].includes(i.status));
  const activeDraft = draft && draft.groupId === g.membership.id && isOwner && !open ? draft : null;
  useEffect(() => {
    if (!isOwner || open) {
      setDraft(null);
      return;
    }
    setDraft((prev) => (prev && prev.groupId === g.membership.id ? prev : null));
  }, [g.membership.id, isOwner, open?.id]);
  const requestId = useMemo(
    () => crypto.randomUUID(),
    [kind, index, start, durationDays, list?.serverDay, open?.id],
  );
  const replayRequestId = useMemo(
    () => crypto.randomUUID(),
    [
      activeDraft?.sourceId,
      activeDraft?.kind,
      activeDraft?.index,
      activeDraft?.start,
      activeDraft?.durationDays,
      list?.serverDay,
      open?.id,
      g.membership.id,
    ],
  );
  if (state?.legacyVersion != null)
    return (
      <small>
        {t("服务端仅支持原有挑战", "Weekly challenges only")} · v{state.legacyVersion}
      </small>
    );
  if (!list) {
    if (!stale && Object.keys(state?.removals ?? {}).length === 0 && !g.pending) return null;
    return (
      <section className="card">
        <div className="grow-row">
          <strong>{t("小组自定义挑战", "Group challenges")}</strong>
          <small>{t("离线，待刷新", "Offline · awaiting refresh")}</small>
        </div>
        <p>
          {g.pending || Object.keys(state?.removals ?? {}).length > 0
            ? t("撤回或取消尚待确认，重连后优先处理。", "Removal pending. Retrying before uploads.")
            : t("暂未获取到最新活动状态，恢复连接后自动刷新。", "Unable to reach server. Will refresh when back online.")}
        </p>
      </section>
    );
  }
  const choices = getChoices(kind, durationDays);
  const replayChoices = activeDraft ? getChoices(activeDraft.kind, activeDraft.durationDays) : [];
  const replayBlockReason = !isOwner
    ? t("仅群主可沿用并创建活动。", "Only the group owner can replay and create events.")
    : hasPendingRemoval
      ? t("撤回或取消尚待确认，暂不可创建活动。", "Removal pending; cannot create a new event yet.")
      : stale
        ? t("离线或缓存状态，恢复连接后方可创建活动。", "Offline or cached; reconnect to create an event.")
        : open
          ? t(
              "当前组仍有开放或补传期活动，禁止重复创建。",
              "An open or settling event is active; duplicate creation is disabled.",
            )
          : null;
  const isReplayable = (item: GroupEvent) =>
    (item.status === "completed" || item.status === "expired") &&
    Object.prototype.hasOwnProperty.call(targets, item.kind);
  const startReplay = (item: GroupEvent) => {
    if (busy || replayBlockReason || !isReplayable(item)) return;
    const nextDuration = inferDurationDays(item.startDay, item.endDay);
    const nextChoices = getChoices(item.kind, nextDuration);
    const matchedIdx =
      item.target != null && nextChoices.length > 0 ? nextChoices.indexOf(item.target) : -1;
    setDraft({
      groupId: g.membership.id,
      sourceId: item.id,
      kind: item.kind,
      durationDays: nextDuration,
      index: matchedIdx >= 0 ? matchedIdx : 0,
      start: 1,
    });
  };
  const action = (item: GroupEvent, verb: string, label: string) => (
    <button
      className="btn"
      disabled={busy || (!!stale && verb === "join")}
      onClick={async () => {
        const consent = t(
          "使用本组活动日内的每日主键、备选键及次数、有效按键数、光标米数、左右点击、滚轮米数与格数结算。至少两人贡献，可随时退出。",
          "Uses daily top and alternate keys and counts, eligible presses, cursor meters, left/right clicks, scroll meters and ticks during this event. Two contributors required. You can withdraw.",
        );
        if (
          await confirmAction(
            [
              label,
              names[item.kind] + " · " + (item.target ?? "—"),
              item.startDay + " – " + item.endDay,
              verb === "join"
                ? consent
                : t(
                    "仅影响本场。离线操作需等服务端确认。",
                    "Only this event. Offline changes await confirmation.",
                  ),
            ].join("\n"), label, t("取消","Cancel"), verb !== "join"
          )
        )
          send(verb, item.id);
      }}
    >
      {label}
    </button>
  );
  const past = list.items.filter((i) => i !== open);
  return (
    <section className="card">
      <div className="grow-row">
        <strong>{t("小组自定义挑战", "Group challenges")}</strong>
        <small>
          {stale && t("离线缓存 ", "Cached ")}
          {list.serverDay} · UTC+8
        </small>
      </div>
      {hasPendingRemoval ? (
        <p>{t("撤回或取消尚待确认，重连后优先处理。", "Removal pending. Retrying before uploads.")}</p>
      ) : open ? (
        <>
          <div>
            {names[open.kind]} · {phases[open.status]} · {open.startDay} – {open.endDay}
          </div>
          <div className="grow-row">
            {open.participants} {t("人报名", "signed up")} · {open.contributors} {t("人贡献", "contributors")} ·{" "}
            {open.progress?.toFixed(1)} / {open.target}
            {open.completedDay && t("暂时达标", "Provisional")}
            {open.joined
              ? action(open, "exit", t("退出本场", "Withdraw"))
              : open.canJoin && g.challengeSharing && g.sharing
                ? action(open, "join", t("同意并报名", "Agree and join"))
                : open.status === "scheduled" &&
                  t("请先开启榜单与挑战共享。", "Enable leaderboard and challenge sharing first.")}
            {open.canCancel && action(open, "cancel", t("取消活动", "Cancel event"))}
          </div>
        </>
      ) : isOwner ? (
        <details>
          <summary>{t("创建小组活动", "Create challenge")}</summary>
          <div className="grow-row">
            <select
              className="select"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setIndex(0);
              }}
            >
              {Object.keys(names).map((k) => (
                <option value={k} key={k}>
                  {names[k]}
                </option>
              ))}
            </select>
            {choices.length > 0 && (
              <select
                className="select"
                aria-label={t("目标", "Target")}
                value={index}
                onChange={(e) => setIndex(+e.target.value)}
              >
                {choices.map((n, i) => (
                  <option value={i} key={n}>
                    {n}
                  </option>
                ))}
              </select>
            )}
            <select
              className="select"
              aria-label={t("开始日", "Start")}
              value={start}
              onChange={(e) => setStart(+e.target.value)}
            >
              {START_DAY_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {shiftDay(list.serverDay, n)}
                </option>
              ))}
            </select>
            <select
              className="select"
              aria-label={t("天数", "Duration")}
              value={durationDays}
              onChange={(e) => {
                setDays(+e.target.value);
                setIndex(0);
              }}
            >
              {DURATION_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} {t("天", "days")}
                </option>
              ))}
            </select>
            <button
              className="btn"
              disabled={busy || stale}
              onClick={() =>
                send("create", "", {
                  requestId,
                  kind,
                  target: choices[index] ?? null,
                  startDay: shiftDay(list.serverDay, start),
                  durationDays,
                })
              }
            >
              {t("创建，不自动报名", "Create without joining")}
            </button>
          </div>
        </details>
      ) : (
        t("等待群主发起活动。", "No open challenge.")
      )}
      {past.length > 0 && (
        <details>
          <summary>{t("最近结束", "Past events")}</summary>
          {isOwner && replayBlockReason && past.some(isReplayable) && (
            <small>{replayBlockReason}</small>
          )}
          {past.map((i) => (
            <div className="grow-row" key={i.id}>
              <span>
                {names[i.kind] ?? i.kind} · {phases[i.status] ?? i.status} · {i.completedDay ?? i.endDay}
              </span>
              {isOwner && isReplayable(i) && (
                <button
                  className="btn"
                  disabled={busy || Boolean(replayBlockReason)}
                  onClick={() => startReplay(i)}
                >
                  {t("沿用规则", "Replay")}
                </button>
              )}
            </div>
          ))}
          {activeDraft && (
            <div>
              <div className="grow-row">
                <strong>
                  {t("沿用规则 · ", "Replay · ")}
                  {names[activeDraft.kind] ?? activeDraft.kind}
                </strong>
                {activeDraft.kind === "everyone" && (
                  <small>
                    {t("全员参与按本场报名人数计算", "Everyone target recalculates from sign-ups")}
                  </small>
                )}
              </div>
              <div className="grow-row">
                {replayChoices.length > 0 && (
                  <select
                    className="select"
                    aria-label={t("目标", "Target")}
                    value={activeDraft.index}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, index: +e.target.value } : null))
                    }
                  >
                    {replayChoices.map((n, i) => (
                      <option value={i} key={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  className="select"
                  aria-label={t("开始日", "Start")}
                  value={activeDraft.start}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, start: +e.target.value } : null))
                  }
                >
                  {START_DAY_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {shiftDay(list.serverDay, n)}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  aria-label={t("天数", "Duration")}
                  value={activeDraft.durationDays}
                  onChange={(e) => {
                    const nextDuration = +e.target.value;
                    const nextChoices = getChoices(activeDraft.kind, nextDuration);
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            durationDays: nextDuration,
                            index: prev.index < nextChoices.length ? prev.index : 0,
                          }
                        : null,
                    );
                  }}
                >
                  {DURATION_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n} {t("天", "days")}
                    </option>
                  ))}
                </select>
                <button
                  className="btn"
                  disabled={busy || Boolean(replayBlockReason)}
                  onClick={() => {
                    if (busy || replayBlockReason) return;
                    send("create", "", {
                      requestId: replayRequestId,
                      kind: activeDraft.kind,
                      target: replayChoices[activeDraft.index] ?? null,
                      startDay: shiftDay(list.serverDay, activeDraft.start),
                      durationDays: activeDraft.durationDays,
                    });
                  }}
                >
                  {t("确认创建，不自动报名", "Confirm & create without joining")}
                </button>
                <button className="btn" disabled={busy} onClick={() => setDraft(null)}>
                  {t("取消草稿", "Discard draft")}
                </button>
              </div>
              <small>
                {t(
                  "新场次不复制成员、成绩、报名同意或奖章，群主也需另行报名。",
                  "Members, scores, consent, and medals are not copied; owner must also join separately.",
                )}
              </small>
            </div>
          )}
        </details>
      )}
    </section>
  );
}
