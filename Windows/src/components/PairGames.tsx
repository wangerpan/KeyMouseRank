import { useEffect, useState } from "react";
import "./PairGames.css";

export type PairPick = "same" | "different";
export type PairOutcome = PairPick | "unknown";
export type PairGameStatus = "pending" | "scheduled" | "active" | "settling" | "finished";
export type PairList = {
  serverDay: string;
  enabled: boolean;
  eligible: boolean;
  candidates: { id: string; nickname: string }[];
  games: {
    id: string;
    requestId?: string | null;
    opponentId: string;
    nickname: string;
    initiator: boolean;
    startDay: string;
    status: PairGameStatus;
    picks: PairPick[];
    validDays: number;
    opponentPicks?: string[] | null;
    outcomes?: PairOutcome[] | null;
    score?: number | null;
    opponentScore?: number | null;
  }[];
};
export type Props = {
  groupId: string;
  en: boolean;
  busy: boolean;
  offline: boolean;
  sharing: boolean;
  waiting: boolean;
  session?: { list?: PairList | null; stale: boolean };
  send: (action: string, id: string, params?: object) => void;
  refresh: () => void;
};

type DraftPicks = [PairPick | null, PairPick | null, PairPick | null];
type InviteDraft = {
  opponentId: string;
  picks: DraftPicks;
  consent: boolean;
  expectedStartDay: string;
  requestId: string;
  replay: boolean;
  dayChanged: boolean;
};
type AcceptDraft = { picks: DraftPicks; consent: boolean };

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const STATUSES = new Set<PairGameStatus>(["pending", "scheduled", "active", "settling", "finished"]);
const DAYS_IDX = [0, 1, 2] as const;

function addCivilDays(iso: unknown, offset: number): string | null {
  if (typeof iso !== "string") return null;
  const m = DAY_RE.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]),
    mo = Number(m[2]),
    d = Number(m[3]);
  const base = new Date(Date.UTC(y, mo - 1, d));
  if (base.getUTCFullYear() !== y || base.getUTCMonth() !== mo - 1 || base.getUTCDate() !== d) return null;
  const t = new Date(Date.UTC(y, mo - 1, d + offset));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`;
}

function threeDays(start: unknown): [string, string, string] | null {
  const d0 = addCivilDays(start, 0),
    d1 = addCivilDays(start, 1),
    d2 = addCivilDays(start, 2);
  return d0 && d1 && d2 ? [d0, d1, d2] : null;
}

const makeRequestId = (): string =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const patchPick = (picks: DraftPicks, i: 0 | 1 | 2, pick: PairPick): DraftPicks => {
  const next: DraftPicks = [picks[0], picks[1], picks[2]];
  next[i] = pick;
  return next;
};
const finiteNum = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const clampValid = (v: unknown): number => {
  const n = finiteNum(v);
  return n === null ? 0 : Math.max(0, Math.min(3, Math.trunc(n)));
};
const safeNick = (v: unknown, en: boolean): string =>
  typeof v === "string" && v.trim() ? v.trim() : en ? "Group member" : "同组成员";
const pickText = (v: unknown, en: boolean): string =>
  v === "same" ? (en ? "Same" : "相同") : v === "different" ? (en ? "Different" : "不同") : "—";
const outcomeText = (v: unknown, en: boolean): string =>
  v === "unknown" ? (en ? "Insufficient data" : "资料不足") : pickText(v, en);
const statusText = (s: PairGameStatus, init: boolean, en: boolean): string =>
  s === "pending"
    ? init
      ? en
        ? "Pending reply"
        : "待对方接受"
      : en
        ? "Invite received"
        : "待你接受"
    : s === "scheduled"
      ? en
        ? "Scheduled"
        : "已约定"
      : s === "active"
        ? en
          ? "In progress"
          : "进行中"
        : s === "settling"
          ? en
            ? "Settling"
            : "补传中"
          : en
            ? "Finished"
            : "已结算";

export function PairGames({ groupId, en, busy, offline, sharing, waiting, session, send, refresh }: Props) {
  const [enableConsent, setEnableConsent] = useState(false);
  const [invite, setInvite] = useState<InviteDraft | null>(null);
  const [accepts, setAccepts] = useState<Record<string, AcceptDraft>>({});
  const t = (zh: string, s: string) => (en ? s : zh);

  const supported = session !== undefined;
  const list = session?.list ?? null;
  const stale = Boolean(session?.stale);
  const candidates = Array.isArray(list?.candidates)
    ? list.candidates.filter((c) => Boolean(c && typeof c.id === "string" && c.id.trim()))
    : [];
  const games = Array.isArray(list?.games)
    ? list.games.filter((g) => Boolean(g && typeof g.id === "string" && g.id.trim() && STATUSES.has(g.status)))
    : [];
  const hasUnfinished = games.some((g) => g.status !== "finished");
  const inviteStartDay = list ? addCivilDays(list.serverDay, 2) : null;
  const inviteDays = threeDays(inviteStartDay);
  const eligible = Boolean(list && sharing && list.eligible);
  const canPositive = Boolean(supported && list && eligible && !busy && !offline && !stale && !waiting);

  useEffect(() => {
    setEnableConsent(false);
    setInvite(null);
    setAccepts({});
  }, [groupId]);
  useEffect(() => {
    if (list?.enabled || !eligible) setEnableConsent(false);
    if (!eligible || !list?.enabled) setAccepts({});
    if (!list?.enabled || !eligible || hasUnfinished) setInvite(null);
  }, [list?.enabled, eligible, hasUnfinished]);
  useEffect(() => {
    if (!invite || !inviteStartDay || invite.expectedStartDay === inviteStartDay) return;
    setInvite((p) =>
      p && p.expectedStartDay !== inviteStartDay
        ? {
            ...p,
            expectedStartDay: inviteStartDay,
            consent: false,
            requestId: makeRequestId(),
            dayChanged: true,
          }
        : p,
    );
  }, [invite, inviteStartDay]);

  if (!supported && !waiting) return null;

  const openInvite = (opponentId: string, replay: boolean) => {
    if (!inviteStartDay) return;
    setInvite({
      opponentId,
      picks: [null, null, null],
      consent: false,
      expectedStartDay: inviteStartDay,
      requestId: makeRequestId(),
      replay,
      dayChanged: false,
    });
  };

  const submitInvite = () => {
    if (
      !canPositive ||
      !list?.enabled ||
      !invite ||
      !inviteStartDay ||
      invite.expectedStartDay !== inviteStartDay ||
      !invite.consent
    )
      return;
    if (!candidates.some((c) => c.id === invite.opponentId)) return;
    const [p0, p1, p2] = invite.picks;
    if (!p0 || !p1 || !p2) return;
    send("invite", "", {
      opponentId: invite.opponentId,
      requestId: invite.requestId,
      expectedStartDay: inviteStartDay,
      picks: [p0, p1, p2],
      consentVersion: 1,
    });
  };

  const submitAccept = (id: string, startDay: string) => {
    const start = addCivilDays(startDay, 0);
    const draft = accepts[id];
    if (!canPositive || !list?.enabled || !start || !draft?.consent) return;
    const [p0, p1, p2] = draft.picks;
    if (!p0 || !p1 || !p2) return;
    send("accept", id, { expectedStartDay: start, picks: [p0, p1, p2], consentVersion: 1 });
  };

  const renderPicksForm = (
    days: [string, string, string],
    picks: DraftPicks,
    consent: boolean,
    disabled: boolean,
    extraNote: string,
    onPick: (i: 0 | 1 | 2, p: PairPick) => void,
    onConsent: (v: boolean) => void,
  ) => {
    const delDay = addCivilDays(days[0], 11);
    return (
      <>
        <p className="pair-games__muted">
          {t(
            `截止：${days[0]} 00:00（北京时间）。仅比对已授权的挑战主键汇总（有效按键≥80、主键≥10且占比≥8%），只显示相同/不同/资料不足，不展示键名或次数。结算后保留 7 天${delDay ? `（${delDay} 零点删除）` : ""}。${extraNote}`,
            `Deadline: ${days[0]} 00:00 (UTC+8). Uses already-authorized top-key summaries (>=80 valid keys, top key >=10 & >=8%); shows Same/Different/Insufficient only, no key names or raw counts. Kept 7 days after settling${delDay ? ` (deleted ${delDay})` : ""}.${extraNote}`,
          )}
        </p>
        <div className="pair-games__picks">
          {DAYS_IDX.map((i) => (
            <div className="pair-games__pick-row" key={days[i]}>
              <span>{days[i]}</span>
              <div className="pair-games__actions">
                {(["same", "different"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`pair-games__btn${picks[i] === c ? " pair-games__btn--active" : ""}`}
                    aria-pressed={picks[i] === c}
                    disabled={disabled}
                    onClick={() => onPick(i, c)}
                  >
                    {pickText(c, en)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <label className="pair-games__consent">
          <input
            type="checkbox"
            checked={consent}
            disabled={disabled}
            onChange={(e) => onConsent(e.target.checked)}
          />
          <span>
            {t(
              "我已核对本场对手、三天日期、截止时间、数据说明与我的三日预测。",
              "I reviewed the opponent, 3 dates, deadline, data scope, and my picks.",
            )}
          </span>
        </label>
      </>
    );
  };

  const inviteOpp = invite ? (candidates.find((c) => c.id === invite.opponentId) ?? null) : null;

  return (
    <section className="pair-games" aria-label={t("双人赛", "Pair Games")}>
      <div className="pair-games__row">
        <h3 className="pair-games__title">{t("双人赛 · 猜默契", "Pair Games · Guess the Match")}</h3>
        <button
          type="button"
          className="pair-games__btn pair-games__btn--ghost"
          disabled={busy}
          onClick={refresh}
        >
          {t("刷新", "Refresh")}
        </button>
      </div>

      {waiting && (
        <div className="pair-games__notice" role="status">
          <span>
            {t(
              "退出或关闭请求尚未得到服务端确认，暂未确认删除，请联网后刷新核对。",
              "Removal or disable is still waiting for server confirmation (not confirmed deleted yet). Refresh once connected.",
            )}
          </span>
        </div>
      )}

      {supported && (offline || stale || !list) && (
        <div className="pair-games__notice" role="status">
          <span>
            {offline
              ? t(
                  "当前离线：暂停开启、邀请与接受；仍可关闭双人赛或退出/删除对局。",
                  "Offline: enabling, inviting, and accepting are paused. Disabling and leaving/removing remain available.",
                )
              : t(
                  "双人赛状态尚未确认或已过期，请先刷新再开启、邀请或接受。",
                  "Pair game state is unconfirmed or out of date. Refresh before enabling, inviting, or accepting.",
                )}
          </span>
          <button type="button" className="pair-games__btn" disabled={busy} onClick={refresh}>
            {t("立即刷新", "Refresh now")}
          </button>
        </div>
      )}

      {list && (
        <>
          {!eligible && (
            <p className="pair-games__muted">
              {t(
                "需先同时开启基础榜共享与挑战共享，才能单独开启双人赛。若只想看榜，可保持关闭。",
                "Enable both basic group sharing and challenge sharing first to opt in to Pair Games. Leave Pair Games off if you only want the leaderboard.",
              )}
            </p>
          )}

          {list.enabled ? (
            <div className="pair-games__row">
              <span className="pair-games__muted">
                {t(
                  "本组已开启双人赛。关闭后将删除你在本组的对局与保留结果，不影响原有共享。",
                  "Pair Games enabled for this group. Turning off deletes your pair games and retained results here.",
                )}
              </span>
              <button
                type="button"
                className="pair-games__btn"
                disabled={busy}
                onClick={() => send("disable", "")}
              >
                {t("关闭双人赛", "Turn off")}
              </button>
            </div>
          ) : eligible ? (
            <div className="pair-games__card">
              <p className="pair-games__muted">
                {t(
                  "默认关闭。开启后，本组同样开启双人赛的成员可以邀请你参加三日「猜默契」。双人赛仅显示相同、不同或资料不足（不展示键名或次数），原好友榜可见字段不变；拒绝邀请不通知全组。",
                  "Off by default. Turning on lets other members in this group who also enabled Pair Games invite you to a 3-day prediction game. Only Same/Different/Insufficient is shown here (no key names or raw counts); leaderboard visibility is unchanged. Declining does not notify the group.",
                )}
              </p>
              <label className="pair-games__consent">
                <input
                  type="checkbox"
                  checked={enableConsent}
                  disabled={!canPositive}
                  onChange={(e) => setEnableConsent(e.target.checked)}
                />
                <span>
                  {t(
                    "我已知晓并独立同意为本组开启双人赛。",
                    "I understand and independently agree to enable Pair Games for this group.",
                  )}
                </span>
              </label>
              <div className="pair-games__actions">
                <button
                  type="button"
                  className="pair-games__btn"
                  disabled={!canPositive || !enableConsent}
                  onClick={() => send("enable", "")}
                >
                  {t("同意并开启双人赛", "Agree & Enable")}
                </button>
              </div>
            </div>
          ) : null}

          {games.map((g) => {
            const nick = safeNick(g.nickname, en);
            const days = threeDays(g.startDay);
            const validDays = clampValid(g.validDays);
            const isIncoming = g.status === "pending" && !g.initiator;
            const isFinished = g.status === "finished";
            const draft = accepts[g.id] ?? { picks: [null, null, null] as DraftPicks, consent: false };
            const [ap0, ap1, ap2] = draft.picks;
            const canAccept = Boolean(
              canPositive && list.enabled && days && draft.consent && ap0 && ap1 && ap2,
            );
            const canReplay = Boolean(
              canPositive &&
                list.enabled &&
                !hasUnfinished &&
                inviteStartDay &&
                candidates.some((c) => c.id === g.opponentId),
            );
            const myScore = isFinished ? finiteNum(g.score) : null;
            const oppScore = isFinished ? finiteNum(g.opponentScore) : null;
            const removeLabel =
              g.status === "pending"
                ? g.initiator
                  ? t("撤销邀请", "Cancel invite")
                  : t("拒绝", "Decline")
                : isFinished
                  ? t("删除本场记录", "Delete record")
                  : t("退出本场", "Leave game");

            return (
              <div className="pair-games__card" key={g.id}>
                <div className="pair-games__row">
                  <strong>{nick}</strong>
                  <span className="pair-games__badge">{statusText(g.status, g.initiator, en)}</span>
                </div>
                <p className="pair-games__muted">
                  {days ? `${days[0]} ~ ${days[2]}` : g.startDay || "—"}
                  {(g.status === "active" || g.status === "settling") &&
                    ` · ${t(`共同有效日：${validDays}/3 天`, `Valid shared days: ${validDays}/3`)}`}
                </p>
                {isIncoming ? (
                  days ? (
                    renderPicksForm(
                      days,
                      draft.picks,
                      draft.consent,
                      !canPositive || !list.enabled,
                      t(
                        " 结算前看不到对方预测；拒绝不会通知全组。",
                        " Partner's picks stay hidden until settled. Declining does not notify the group.",
                      ),
                      (i, p) =>
                        setAccepts((prev) => ({
                          ...prev,
                          [g.id]: {
                            picks: patchPick((prev[g.id]?.picks ?? [null, null, null]) as DraftPicks, i, p),
                            consent: false,
                          },
                        })),
                      (v) =>
                        setAccepts((prev) => ({
                          ...prev,
                          [g.id]: {
                            picks: (prev[g.id]?.picks ?? [null, null, null]) as DraftPicks,
                            consent: v,
                          },
                        })),
                    )
                  ) : (
                    <p className="pair-games__muted">
                      {t(
                        "比赛日期无效，请先刷新再决定是否接受。",
                        "Invalid match date — refresh before accepting.",
                      )}
                    </p>
                  )
                ) : !isFinished ? (
                  <p className="pair-games__muted">
                    {t("你的预测：", "Your picks: ")}
                    {DAYS_IDX.map((i) => `${days ? days[i] : i + 1}: ${pickText(g.picks?.[i], en)}`).join(
                      " · ",
                    )}
                    {g.status === "settling"
                      ? t(
                          "（补传期内重算结果，结算前不可复玩。）",
                          " (Settling late summaries; replay unavailable until finished.)",
                        )
                      : t("（结算前不展示对方预测。）", " (Partner's picks hidden until settled.)")}
                  </p>
                ) : (
                  <>
                    {validDays < 2 ? (
                      <p className="pair-games__muted">
                        {t("资料不足，本场未判胜负。", "Insufficient data — no winner declared.")}
                      </p>
                    ) : myScore !== null && oppScore !== null ? (
                      <div className="pair-games__score">{`${myScore} : ${oppScore} · ${myScore > oppScore ? t("你赢了", "You won") : myScore < oppScore ? t(`${nick} 获胜`, `${nick} won`) : t("平局", "Tie")}`}</div>
                    ) : null}
                    <p className="pair-games__muted">
                      {t(
                        `共同有效 ${validDays} 天，跳过 ${3 - validDays} 天（不展示键名或精确次数）。`,
                        `${validDays} valid shared day(s), ${3 - validDays} skipped (no key names or raw counts shown).`,
                      )}
                    </p>
                    <table className="pair-games__table">
                      <thead>
                        <tr>
                          <th>{t("日期", "Date")}</th>
                          <th>{t("你", "You")}</th>
                          <th>{nick}</th>
                          <th>{t("判定", "Result")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {DAYS_IDX.map((i) => (
                          <tr key={days ? days[i] : i}>
                            <td>{days ? days[i] : `#${i + 1}`}</td>
                            <td>{pickText(g.picks?.[i], en)}</td>
                            <td>{pickText(g.opponentPicks?.[i], en)}</td>
                            <td>{outcomeText(g.outcomes?.[i], en)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
                <div className="pair-games__actions">
                  {isIncoming && (
                    <button
                      type="button"
                      className="pair-games__btn"
                      disabled={!canAccept}
                      onClick={() => submitAccept(g.id, g.startDay)}
                    >
                      {t("同意并接受", "Agree & Accept")}
                    </button>
                  )}
                  {isFinished && (
                    <button
                      type="button"
                      className="pair-games__btn"
                      disabled={!canReplay}
                      onClick={() => openInvite(g.opponentId, true)}
                    >
                      {t("再来一局", "Play again")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="pair-games__btn pair-games__btn--ghost"
                    disabled={busy}
                    onClick={() => send("remove", g.id)}
                  >
                    {removeLabel}
                  </button>
                </div>
              </div>
            );
          })}

          {list.enabled && eligible && !hasUnfinished && (
            <div className="pair-games__card">
              {!invite ? (
                <>
                  <div className="pair-games__row">
                    <strong>{t("发起三日猜默契", "Start a 3-day game")}</strong>
                    {inviteDays && (
                      <span className="pair-games__muted">{`${inviteDays[0]} ~ ${inviteDays[2]}`}</span>
                    )}
                  </div>
                  {!inviteStartDay ? (
                    <p className="pair-games__muted">
                      {t(
                        "服务端日期无效，请刷新获取比赛日期。",
                        "Server date unavailable. Refresh to load match dates.",
                      )}
                    </p>
                  ) : candidates.length === 0 ? (
                    <p className="pair-games__muted">
                      {t(
                        "组内暂无其他已开启双人赛的成员。",
                        "No other group members have Pair Games enabled yet.",
                      )}
                    </p>
                  ) : (
                    <div className="pair-games__chips">
                      {candidates.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="pair-games__btn"
                          disabled={!canPositive}
                          onClick={() => openInvite(c.id, false)}
                        >
                          {t(`邀请 ${safeNick(c.nickname, en)}`, `Invite ${safeNick(c.nickname, en)}`)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="pair-games__row">
                    <strong>
                      {invite.replay
                        ? t("再来一局（新建邀请）", "New replay invite")
                        : t("核对并邀请", "Review & invite")}
                    </strong>
                    <select
                      className="pair-games__select"
                      aria-label={t("对手", "Opponent")}
                      disabled={!canPositive}
                      value={inviteOpp ? inviteOpp.id : ""}
                      onChange={(e) =>
                        setInvite((p) =>
                          p
                            ? { ...p, opponentId: e.target.value, consent: false, requestId: makeRequestId() }
                            : null,
                        )
                      }
                    >
                      {!inviteOpp && <option value="">{t("选择对手", "Select opponent")}</option>}
                      {candidates.map((c) => (
                        <option key={c.id} value={c.id}>
                          {safeNick(c.nickname, en)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {invite.dayChanged && (
                    <p className="pair-games__muted">
                      {t(
                        "比赛日期已跨天更新，请重新核对并确认。",
                        "Match dates changed after midnight — please review and confirm again.",
                      )}
                    </p>
                  )}
                  {inviteDays ? (
                    renderPicksForm(
                      inviteDays,
                      invite.picks,
                      invite.consent,
                      !canPositive,
                      "",
                      (i, pick) =>
                        setInvite((p) =>
                          p
                            ? {
                                ...p,
                                picks: patchPick(p.picks, i, pick),
                                consent: false,
                                requestId: makeRequestId(),
                              }
                            : null,
                        ),
                      (v) => setInvite((p) => (p ? { ...p, consent: v } : null)),
                    )
                  ) : (
                    <p className="pair-games__muted">
                      {t(
                        "服务端日期无效，请刷新获取比赛日期。",
                        "Server date unavailable. Refresh to load match dates.",
                      )}
                    </p>
                  )}
                  <div className="pair-games__actions">
                    <button
                      type="button"
                      className="pair-games__btn"
                      disabled={
                        !canPositive ||
                        !inviteOpp ||
                        !inviteStartDay ||
                        invite.expectedStartDay !== inviteStartDay ||
                        !invite.consent ||
                        !invite.picks[0] ||
                        !invite.picks[1] ||
                        !invite.picks[2]
                      }
                      onClick={submitInvite}
                    >
                      {t("同意并邀请", "Agree & Invite")}
                    </button>
                    <button
                      type="button"
                      className="pair-games__btn pair-games__btn--ghost"
                      onClick={() => setInvite(null)}
                    >
                      {t("取消", "Cancel")}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
