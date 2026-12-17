import type { GroupChallenge } from "../types";

type ThemeDef = { kind: string; zh: string; en: string; noteZh: string; noteEn: string };

const ANCHOR_MS = Date.UTC(2027, 0, 4);
const WEEK_MS = 7 * 86_400_000;

const THEMES: readonly ThemeDef[] = [
  { kind: "keys", zh: "拼齐一排", en: "Row Complete", noteZh: "团队 6 键奖章", noteEn: "Team 6-key badge" },
  {
    kind: "marathon",
    zh: "一起跑一公里",
    en: "Run 1 km Together",
    noteZh: "团队基础 1,000 m 奖章",
    noteEn: "Team 1,000 m badge",
  },
  {
    kind: "scroll_surfer",
    zh: "滚轮冲浪",
    en: "Scroll Surfer",
    noteZh: "周滚轮 100 m 奖章",
    noteEn: "Weekly 100 m scroll badge",
  },
  {
    kind: "marathon_2k",
    zh: "环城散步",
    en: "City Loop Walk",
    noteZh: "团队 2,000 m 阶段章",
    noteEn: "Team 2,000 m milestone",
  },
];

function parseDayMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]),
    mo = Number(m[2]) - 1,
    d = Number(m[3]);
  const ms = Date.UTC(y, mo, d);
  const dt = new Date(ms);
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo && dt.getUTCDate() === d ? ms : null;
}

function weekSlot(ms: number): number {
  const diff = Math.floor((ms - ANCHOR_MS) / WEEK_MS);
  return ((diff % 4) + 4) % 4;
}

function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function WeeklyTheme({ challenge, en }: { challenge: GroupChallenge; en: boolean }) {
  if (!challenge?.snapshotDay || localStorage.getItem("weeklyTheme.visible.v1") === "false") return null;
  const currentMs = parseDayMs(challenge.weekStart);
  if (currentMs === null) return null;

  const currentIso = isoDay(currentMs);
  const currentSlot = weekSlot(currentMs);
  const hasScroll = challenge.scrollGoal != null;
  const currentTheme = currentSlot === 2 && !hasScroll ? THEMES[1] : THEMES[currentSlot];
  const awards = challenge.awards ?? [];
  const recaps = challenge.recaps ?? [];
  const currentEarned = awards.some(
    (a) => a.weekStart?.slice(0, 10) === currentIso && a.kind === currentTheme.kind,
  );

  const history = [4, 3, 2, 1].map((offset) => {
    const ms = currentMs - offset * WEEK_MS;
    const day = isoDay(ms);
    const slot = weekSlot(ms);
    const weekAwards = awards.filter((a) => a.weekStart?.slice(0, 10) === day);
    const hasRecap = recaps.some((r) => r.weekStart?.slice(0, 10) === day);

    if (slot === 2) {
      const hasScrollAward = weekAwards.some((a) => a.kind === "scroll_surfer");
      if (hasScrollAward) {
        return { day, title: en ? THEMES[2].en : THEMES[2].zh, status: en ? "Earned" : "已达成", earned: true };
      }
      if (hasRecap || weekAwards.length > 0) {
        return {
          day,
          title: en ? "Ordinary week" : "普通周",
          status: en ? "Standard" : "普通周报",
          earned: false,
        };
      }
      return {
        day,
        title: en ? "Ordinary week" : "普通周",
        status: en ? "No result" : "暂无结果",
        earned: false,
      };
    }

    const theme = THEMES[slot];
    const earned = weekAwards.some((a) => a.kind === theme.kind);
    const status = earned
      ? en
        ? "Earned"
        : "已达成"
      : hasRecap
        ? en
          ? "Not earned"
          : "未达成"
        : en
          ? "No result"
          : "暂无结果";
    return { day, title: en ? theme.en : theme.zh, status, earned };
  });

  const badgeStyle = (bg: string, color: string) => ({
    fontSize: 11,
    padding: "2px 6px",
    borderRadius: 4,
    background: bg,
    color,
    fontWeight: 600,
  });

  return (
    <div
      style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, marginTop: 10, fontSize: 13 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div>
          <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {en ? `Weekly Theme · W${currentSlot + 1}` : `本周主题 · 第 ${currentSlot + 1} 周`}
          </div>
          <div style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
            {en ? currentTheme.en : currentTheme.zh}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
            {en ? currentTheme.noteEn : currentTheme.noteZh}
          </div>
        </div>
        {challenge.participating ? (
          <span
            style={badgeStyle(currentEarned ? "#dcfce7" : "#f3f4f6", currentEarned ? "#166534" : "#374151")}
          >
            {currentEarned ? (en ? "Earned" : "已达成") : en ? "In progress" : "进行中"}
          </span>
        ) : (
          <span style={badgeStyle("#fef3c7", "#92400e")}>{en ? "Not joined" : "未开启共享"}</span>
        )}
      </div>

      {!challenge.participating && (
        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
          {en ? "One weekly pick; join above to participate." : "每周一项推荐，可在上方自愿开启挑战共享。"}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginTop: 10 }}>
        {history.map((item) => (
          <div
            key={item.day}
            style={{
              border: "1px solid var(--border)",
              borderRadius: 6,
              padding: "6px 8px",
              background: "var(--surface-muted)",
            }}
          >
            <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{item.day.slice(5)}</div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                marginTop: 2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {item.title}
            </div>
            <div style={{ fontSize: 11, marginTop: 2, color: item.earned ? "#166534" : "var(--text-muted)" }}>
              {item.status}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
