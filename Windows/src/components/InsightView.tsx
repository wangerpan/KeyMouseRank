import { markAction } from "../utils/medalActions";
import { ShareCard } from "./ShareCard";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { displayKeyName, t as translate, type ResolvedLang } from "../i18n";
import type { DashboardSnapshot, InsightSource, ShortcutDef } from "../types";
import { shiftDay } from "../utils/metrics";
import {
  buildIndex,
  metrics,
  milestones,
  monday,
  period,
  profile,
  range,
  recent,
  weekday,
  type Metric,
  type Period,
} from "../utils/insights";
import { PracticeView, Radar, type Card, type Translate } from "./GrowthTools";

export type InsightTab = "profile" | "compare" | "records" | "practice" | "devices";
export const insightLabels = (t: Translate) => ({
  profile: t("个人档案", "My profile"),
  compare: t("历史对比", "Compare"),
  records: t("个人纪录", "Records"),
  practice: t("快捷键计划", "Practice"),
  devices: t("设备分析", "Devices"),
});
const num = (n: number | null | undefined, d = 0) =>
  n == null ? "—" : n.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d });
const signed = (n: number, d = 1) => (n > 0 ? "+" : "") + num(n, d);
const label = (p: Period) => p.dates[0] + " – " + p.dates[p.dates.length - 1];
const titles = (t: Translate): Record<string, string> => ({
  forming: t("正在形成档案", "Building your profile"),
  night: t("夜行键盘侠", "Night typist"),
  navigator: t("光标航海家", "Cursor navigator"),
  shortcuts: t("快捷键达人", "Shortcut pro"),
  rhythm: t("节奏领航员", "Steady navigator"),
  keyboard: t("键盘演奏家", "Keyboard virtuoso"),
  balanced: t("键鼠多面手", "All-rounder"),
});
function Coverage({ p, t }: { p: Period; t: Translate }) {
  return (
    <details>
      <summary>
        {p.usable.length}/{p.dates.length} {t("天可比", "comparable days")}{" "}
        {p.estimated > 0 && " · " + p.estimated + " " + t("天按节奏估算时长", "estimated from rhythm")}
      </summary>
      <p>
        {t(
          "观测满 30 分钟，或旧记录缺观测时长时按节奏估算满 30 分钟。合账按 15 分钟时段取最大活跃分钟。",
          "30 observed minutes qualify. Missing observation time uses 30 active minutes from rhythm. Devices use the maximum in each slot.",
        )}
      </p>
      {p.days.map((d) => {
        const r = p.index[d];
        return r.estimated || !r.comparable ? (
          <div key={d}>
            {d} ·{" "}
            {r.estimated
              ? t("按节奏估算时长", "Estimated")
              : r.missing
                ? t("缺少时长和节奏", "No timing data")
                : t("不足 30 分钟", "Under 30 min")}
          </div>
        ) : null;
      })}
    </details>
  );
}

function Trend({
  series,
  bar,
  i,
  set,
}: {
  series: (number | null)[][];
  bar: boolean;
  i: number;
  set: (n: number) => void;
}) {
  const count = Math.max(...series.map((a) => a.length)),
    w = 720 / count;
  const max = Math.max(1, ...series.flat().map((n) => n ?? 0));
  const x = (i: number) => (i + 0.5) * w,
    y = (v: number) => 165 - (155 * v) / max;
  return (
    <svg
      className="grow-chart"
      viewBox="0 0 720 180"
      onClick={(e) =>
        set(
          Math.min(
            count - 1,
            Math.max(
              0,
              Math.floor(
                (count * (e.clientX - e.currentTarget.getBoundingClientRect().left)) / e.currentTarget.clientWidth,
              ),
            ),
          ),
        )
      }
    >
      {[10, 60, 110, 165].map((y) => (
        <path key={y} stroke="var(--border)" d={`M0 ${y}H720`} />
      ))}
      <path d={`M${x(i)} 0V170`} stroke="var(--text-muted)" strokeDasharray="3 3" />
      {series.map((values, j) => {
        const color = j ? "var(--secondary)" : "var(--primary)";
        return (
          <g key={j}>
            {!bar && (
              <path
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeDasharray={j ? "6 4" : ""}
                d={values
                  .map((v, k) => (v == null ? "" : (values[k - 1] == null ? "M" : "L") + x(k) + " " + y(v)))
                  .join(" ")}
              />
            )}
            {values.map((n, k) =>
              n == null ? null : bar ? (
                <rect
                  key={k}
                  fill={color}
                  x={x(k) + (j ? 0.04 : -0.36) * w}
                  y={y(n)}
                  width={w * 0.32}
                  height={165 - y(n)}
                />
              ) : (
                <circle key={k} fill={color} cx={x(k)} cy={y(n)} r={k === i ? 5 : count < 50 ? 3 : 1.2} />
              ),
            )}
          </g>
        );
      })}
    </svg>
  );
}

type Props = {
  snapshot: DashboardSnapshot;
  catalog: ShortcutDef[];
  lang: ResolvedLang;
  entry: InsightTab;
  initialDays: number;
  close: () => void;
};
function Compared({today}: {today:string}) {
  useEffect(() => markAction(29, today), [today]);
  return null;
}

export function InsightView({ snapshot: s, catalog, lang, entry, initialDays, close }: Props) {
  const t: Translate = (zh, en) => translate(zh, en, lang);
  const names = insightLabels(t),
    today = s.today;
  const [tab, setTab] = useState(entry),
    [days, setDays] = useState(initialDays),
    [scope, setScope] = useState("local");
  const [peers, setPeers] = useState<InsightSource[]>([]),
    [error, setError] = useState("");
  const [axis, setAxis] = useState<number | null>(null),
    [hide, setHide] = useState(() => localStorage.getItem("profile.hide.v1") === "1");
  const [preset, setPreset] = useState(7),
    [swapped, setSwapped] = useState(false),
    [unit, setUnit] = useState(0);
  const [plot, setPlot] = useState(0),
    [metric, setMetric] = useState<Metric>("presses"),
    [point, setPoint] = useState(0),
    [detail, setDetail] = useState(false);
  const [custom, setCustom] = useState(() => [-7, -1, -14, -8].map((n) => shiftDay(today, n)));
  const [selectedYear, setYear] = useState("");
  const [filter, setFilter] = useState(-1),
    [card, setCard] = useState<Card | null>(null);
  const [read, setRead] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("records.read.v1") ?? "[]");
    } catch {
      return [];
    }
  });
  const page = useRef<HTMLElement>(null);
  useEffect(() => { page.current?.focus(); }, []);
  useEffect(() => {
    let alive = true;
    setCard(null);
    setPeers([]);
    api
      .insightSources()
      .then((rows) => {
        if (alive) {
          setPeers(rows);
          setError("");
          if (scope !== "all" && scope !== "local" && !rows.some((r) => "device:" + r.deviceId === scope))
            setScope("local");
        }
      })
      .catch((e) => {
        if (alive) setError(String(e));
      });
    return () => {
      alive = false;
    };
  }, [s.historyRevision, today]);
  useEffect(() => {
    setAxis(null);
    setCard(null);
  }, [scope, days, s.settings.countsShortcuts]);
  const local: InsightSource = {
    deviceId: s.settings.deviceId,
    label: s.settings.deviceLabel,
    days: s.localDays,
    platform: "windows",
  };
  const sources = [local, ...peers],
    id = (d: InsightSource) => (d === local ? "local" : "device:" + d.deviceId);
  const factor = s.estimatedMetersPerPoint;
  const index = useMemo(
    () =>
      buildIndex(
        sources.filter((d) => scope === "all" || id(d) === scope),
        today,
        factor,
      ),
    [scope, peers, s.historyRevision, today, factor],
  );
  const selected = recent(today, days),
    p = period(index, selected);
  const axes = [
    t("键盘使用", "Keyboard"),
    t("鼠标使用", "Mouse"),
    t("快捷键", "Shortcuts"),
    t("规律性", "Regularity"),
    t("键位多样性", "Key variety"),
    t("夜间按键", "Night keys"),
  ];
  const labels: Record<Metric, string> = {
    presses: t("按键", "Keys"),
    cursor: t("屏幕光标", "Screen cursor"),
    scroll: t("滚轮（估算）", "Scroll (est.)"),
    shortcuts: axes[2],
    left: t("左键", "Left"),
    right: t("右键", "Right"),
    middle: t("中键", "Middle"),
    clicks: t("点击合计", "Clicks"),
    notches: t("滚轮格数", "Notches"),
    minutes: t("活跃分钟", "Active min"),
  };
  const fmtMeters = (v: number) => {
    if (v === 0) return "0 m";
    if (v > 0 && v < 0.01) return t("小于 0.01 m", "<0.01 m");
    if (v < 0 && v > -0.01) return t("大于 -0.01 m", ">-0.01 m");
    return num(v, Math.abs(v) < 1 ? 2 : 1) + " m";
  };
  const fmt = (k: Metric, v?: number | null, avg = false) =>
    v == null ? "—" : k === "cursor" || k === "scroll" ? fmtMeters(v) : num(v, avg ? 1 : 0);
  const dayView = (day: string) =>
    index[day] ? (
      <div className="grow-line">
        <b>{day}</b>
        <div className="grow-row">
          {metrics.map((k) => (
            <small key={k}>
              {labels[k]} {fmt(k, index[day].values[k])}
            </small>
          ))}
        </div>
      </div>
    ) : null;
  function openCompare(n: number, from?: number | null) {
    page.current?.scrollTo(0, 0);
    setTab("compare");
    setPreset(n);
    setSwapped(false);
    setMetric(from === 1 ? "cursor" : from === 2 ? "shortcuts" : "presses");
    setPlot(from === 4 ? 1 : from === 3 || from === 5 ? 2 : 0);
    setUnit(from == null ? 0 : 2);
    setPoint(0);
    setDetail(false);
  }
  function profileView() {
    const now = profile(p, s.settings.countsShortcuts),
      prior = profile(period(index, recent(today, days, days)), s.settings.countsShortcuts);
    const title = hide ? names.profile : titles(t)[now.kind];
    const formulas = [
      "÷ 10,000",
      "÷ 150 m",
      "× 1,000 ÷ 40",
      t("日高峰在众数 ±1 小时内", "Peak within ±1 h of mode"),
      t("每天至少 5 次的字母种数 ÷ 26", "Letters used ≥5 times daily ÷ 26"),
      "00:00–05:00 + 21:00–24:00 ≥ 35% · K ≥ P · K ≥ 20",
    ];
    const runs: { from: string; to: string; kind: typeof now.kind }[] = [];
    const first = Object.keys(index).sort()[0];
    for (let i = 0; i < 12 && first; i++) {
      const ds = recent(today, days, days * i);
      if (ds[days - 1] < first) break;
      const { kind } = profile(period(index, ds), s.settings.countsShortcuts);
      if (runs.length && runs[runs.length - 1].kind === kind) runs[runs.length - 1].from = ds[0];
      else runs.push({ from: ds[0], to: ds[days - 1], kind });
    }
    return (
      <>
        <section className="card card-tinted grow-row profile-head">
          <div>
            <h2>{title}</h2>
            <p>{label(p)}</p>
            <p>
              {t("日均按键", "Keys/day")} <b>{num(p.sample("presses", true).value)}</b> ·{" "}
              {fmt("cursor", p.sample("cursor", true).value, true)}
            </p>
            {now.kind === "forming" ? (
              <p>
                {t("还需可比日", "More comparable days needed")} · {5 - p.usable.length}
              </p>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  const fields: Card["fields"] = [
                    [t("日期", "Dates"), label(p)],
                    [
                      t("精确数值", "Exact counts"),
                      num(now.ratios[0][0]) + " " + labels.presses + " · " + fmt("cursor", now.ratios[1][0]),
                    ],
                  ];
                  if (now.peak != null) fields.push([t("高峰时段", "Peak hour"), now.peak + ":00"]);
                  if (now.top) fields.push([t("常用键", "Top letter"), now.top]);
                  setCard({ title, summary: days + t(" 天的五维档案", "-day profile"), scores: now.axes, fields });
                }}
              >
                {t("生成分享卡", "Share card")}
              </button>
            )}
            <label>
              <input
                type="checkbox"
                checked={hide}
                onChange={(e) => {
                  setHide(e.target.checked);
                  localStorage.setItem("profile.hide.v1", e.target.checked ? "1" : "0");
                }}
              />
              {t("隐藏称号", "Hide titles")}
            </label>
          </div>
          <div className="radar-legend">
            <Radar scores={now.axes} prior={prior.axes} />
            <small>{t("本期实线 · 上期虚线", "Current solid · Prior dashed")}</small>
          </div>
          <div>
            {axes.map((name, i) => (
              <button className="grow-axis" aria-pressed={axis === i} key={i} onClick={() => setAxis(i)}>
                {i < 5 ? ["K", "P", "S", "R", "D"][i] + " · " + name : name}
                <b>{i === 5 ? (now.night == null ? "—" : num(now.night * 100, 1) + "%") : (now.axes[i] ?? "—")}</b>
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <Coverage p={p} t={t} />
          {now.kind === "forming" && p.days.length > 0 && (
            <p>
              {t("已记录累计", "Recorded totals")} · {num(p.sample("presses").value)} {labels.presses} ·{" "}
              {fmt("cursor", p.sample("cursor").value)}
            </p>
          )}
          {p.hourly && (
            <div className="grow-hours">
              {p.hourly.map((v, h) => (
                <span
                  key={h}
                  title={h + ":00 · " + num(v, 1)}
                  style={{
                    height: Math.max(1, (72 * v) / Math.max(1, ...p.hourly!)),
                    background: h < 5 || h >= 21 ? "var(--primary)" : "var(--secondary)",
                  }}
                >
                  {h % 6 === 0 && <small>{h}:00</small>}
                </span>
              ))}
            </div>
          )}
          {now.kind !== "forming" && (
            <div className="grow-row">
              {now.peak != null && (
                <button className="btn" onClick={() => setAxis(3)}>
                  {t("高峰", "Peak")} {now.peak}:00
                </button>
              )}
              {now.axes[2] != null && (
                <button className="btn" onClick={() => setAxis(2)}>
                  {t("每千键快捷键", "Shortcuts per 1k")} {num((1000 * now.ratios[2][0]) / now.ratios[2][1], 1)}
                </button>
              )}
              {now.top && (
                <button className="btn" onClick={() => setAxis(4)}>
                  {t("常用字母", "Top letter")} {now.top}
                </button>
              )}
            </div>
          )}
          {axis != null && (
            <div className="grow-line">
              <b>
                {axes[axis]} · {now.ratios[axis].map((n) => num(n, 1)).join(" / ")} · {formulas[axis]}
              </b>
              <p>
                {now.samples[axis].length < 5 ? t("样本不足或未开启统计", "Insufficient sample or disabled") : ""}{" "}
                {now.samples[axis].join(" · ")}
              </p>
            </div>
          )}
          <button className="btn" onClick={() => openCompare(days, axis)}>
            {t("对比这两段时间", "Compare periods")}
          </button>
        </section>
        {!hide && (
          <section className="card">
            <h3>{t("称号变化", "Profile history")}</h3>
            {runs.map((r) => (
              <div className="grow-row grow-line" key={r.from}>
                {r.from} – {r.to} <b>{titles(t)[r.kind]}</b>
              </div>
            ))}
          </section>
        )}
      </>
    );
  }
  function comparison() {
    const dates =
      preset === 0
        ? [range(custom[0], custom[1], today), range(custom[2], custom[3], today)]
        : preset === -1
          ? [recent(monday(today), 7), recent(monday(today), 7, 7)]
          : preset === -2
            ? [false, true].map((w) => recent(today, 30).filter((d) => weekday(d) >= 5 === w))
            : [recent(today, preset), recent(today, preset, preset)];
    if (swapped) dates.reverse();
    const [a, b] = dates.map((ds) => period(index, ds));
    const avg =
      unit === 2 ||
      (unit === 0 &&
        (preset === -2 ||
          a.dates.length !== b.dates.length ||
          a.days.length !== b.days.length ||
          a.usable.length !== b.usable.length ||
          a.sample(metric, true).n !== b.sample(metric, true).n ||
          a.sample(metric).n !== b.sample(metric).n));
    const controls = (
      <section className="card card-tinted">
        {a.usable.length > 0 && b.usable.length > 0 && <Compared today={today} />}
        <div className="grow-row">
          <select
            className="select"
            value={preset}
            onChange={(e) => {
              setPreset(+e.target.value);
              setSwapped(false);
              setPoint(0);
              setUnit(0);
            }}
          >
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                {t("最近", "Last")} {n} {t("天", "days")}
              </option>
            ))}
            <option value={-1}>{t("上个自然周", "Last calendar week")}</option>
            <option value={-2}>{t("周内与周末", "Weekdays vs weekends")}</option>
            <option value={0}>{t("自定义区间", "Custom dates")}</option>
          </select>
          <button
            className="btn"
            onClick={() =>
              preset === 0 ? setCustom([custom[2], custom[3], custom[0], custom[1]]) : setSwapped(!swapped)
            }
          >
            {t("交换", "Swap")}
          </button>
          <button
            className="btn"
            onClick={() => {
              openCompare(7);
              setCustom([-7, -1, -14, -8].map((n) => shiftDay(today, n)));
            }}
          >
            {t("恢复默认", "Reset")}
          </button>
          <div className="segmented">
            {[t("自动", "Auto"), t("总量", "Total"), t("日均", "Daily mean")].map((name, i) => (
              <button key={i} className={"seg-btn " + (i === unit ? "active" : "")} onClick={() => setUnit(i)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        {preset === 0 && (
          <div className="grow-row">
            {custom.map((v, i) => (
              <label key={i}>
                {i < 2 ? "A" : "B"} {i % 2 ? t("止", "end") : t("起", "start")}{" "}
                <input
                  type="date"
                  value={v}
                  max={shiftDay(today, -1)}
                  onChange={(e) => {
                    setCustom(custom.map((d, n) => (i === n ? e.target.value : d)));
                    setPoint(0);
                  }}
                />
              </label>
            ))}
          </div>
        )}
        <div className="grow-row">
          {[a, b].map(
            (r, j) =>
              r.dates.length > 0 && (
                <div key={j}>
                  <strong>
                    {j ? "B" : "A"} · {label(r)}
                  </strong>
                  <Coverage p={r} t={t} />
                </div>
              ),
          )}
        </div>
      </section>
    );
    if (!a.dates.length || !b.dates.length)
      return (
        <>
          {controls}
          <p role="alert">
            {t("检查起止日期。每段 1～366 天，最晚到昨天。", "Choose 1–366 days in order, ending by yesterday.")}
          </p>
        </>
      );
    const series = [a, b].map((r) =>
      plot === 2
        ? (r.hourly ?? Array<null>(24).fill(null))
        : r.dates.map((d) => (avg && !index[d]?.comparable ? null : (index[d]?.values[metric] ?? null))),
    );
    const n = Math.max(...series.map((v) => v.length)),
      i = Math.min(point, n - 1);
    const keys =
      Object.keys(a.shares).length && Object.keys(b.shares).length
        ? Array.from(new Set([...Object.keys(a.shares), ...Object.keys(b.shares)]))
            .sort()
            .map((k) => ({ k, d: (a.shares[k] ?? 0) - (b.shares[k] ?? 0) }))
        : [];
    return (
      <>
        {controls}
        <section className="card">
          <div className="grow-row">
            <div className="segmented">
              {[t("双线趋势", "Trend"), t("键位差异", "Key map"), t("24 小时节奏", "24 hours")].map((name, j) => (
                <button
                  key={j}
                  className={"seg-btn " + (j === plot ? "active" : "")}
                  onClick={() => {
                    setPoint(0);
                    setPlot(j);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            {plot === 0 && (
              <select className="select" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
                {metrics.map((k) => (
                  <option key={k} value={k}>
                    {labels[k]}
                  </option>
                ))}
              </select>
            )}
          </div>
          {plot === 1 ? (
            keys.length ? (
              <>
                <p>{t("非修饰键占比变化 · 百分点", "Non-modifier share · pp")}</p>
                <div className="grow-keys">
                  {keys.map(({ k, d }) => (
                    <button
                      className="btn"
                      key={k}
                      title={`A ${num(a.shares[k] ?? 0, 1)}% · B ${num(b.shares[k] ?? 0, 1)}%`}
                      style={{ borderBottom: "3px solid var(--" + (d < 0 ? "highlight" : "primary") + ")" }}
                    >
                      {displayKeyName(k, lang)} {signed(d)}
                    </button>
                  ))}
                </div>
                <button
                  className="btn"
                  onClick={() => {
                    const top = [...keys].sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 5);
                    setCard({
                      title: t("键盘磨损对比", "Key wear"),
                      kind: "wear",
                      scores: top.map(v=>v.d/100),
                      summary:
                        top[0].d === 0
                          ? t("两期键位占比相同", "Key shares were unchanged")
                          : t("两期键位占比发生变化", "Key shares shifted"),
                      fields: [
                        [t("日期", "Dates"), label(a) + " / " + label(b)],
                        [
                          t("键名差异", "Key names"),
                          top
                            .map((v) => displayKeyName(v.k, lang) + (v.d > 0 ? " ↑" : v.d < 0 ? " ↓" : " ="))
                            .join(" · "),
                        ],
                        [t("最大变化", "Largest shift"), signed(top[0].d) + " pp"],
                      ],
                    });
                  }}
                >
                  {t("分享键盘磨损对比", "Share key wear")}
                </button>
              </>
            ) : (
              <p>{t("缺少非修饰键汇总", "No comparable key data")}</p>
            )
          ) : (
            <>
              {plot === 2 && (
                <p>
                  {t("节奏覆盖", "Rhythm coverage")} · A {a.timed.length} / B {b.timed.length}
                </p>
              )}
              <Trend series={series} i={i} bar={plot === 2} set={setPoint} />
              <input
                type="range"
                aria-label={t("选择数据点", "Select point")}
                min={0}
                max={n - 1}
                value={i}
                onChange={(e) => setPoint(+e.target.value)}
              />
              <div className="grow-row">
                {series.map((v, j) => (
                  <b key={j} style={{ color: j ? "var(--secondary)" : "var(--primary)" }}>
                    {j ? "B" : "A"} · {plot === 2 ? i + ":00" : (dates[j][i] ?? "—")} ·{" "}
                    {fmt(plot === 2 ? "presses" : metric, v[i], plot === 2)}
                  </b>
                ))}
                {plot === 0 && (
                  <button className="btn" onClick={() => setDetail(!detail)}>
                    {t("单日明细", "Day details")}
                  </button>
                )}
              </div>
              {plot === 0 && detail && dates.map((ds, j) => <div key={j}>{dayView(ds[i])}</div>)}
            </>
          )}
        </section>
        <section className="card">
          <table>
            <thead>
              <tr>
                {[avg ? t("日均", "Daily mean") : t("总量", "Totals"), "A", "B", "A − B", t("变化", "Change")].map(
                  (k) => (
                    <th key={k}>{k}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {metrics.map((k) => {
                const x = a.sample(k, avg),
                  y = b.sample(k, avg),
                  v = x.value,
                  w = y.value;
                const change =
                  v == null || w == null
                    ? t("无法比较", "Unavailable")
                    : v === w
                      ? t("持平", "Equal")
                      : !w
                        ? t("新增", "New")
                        : signed((100 * (v - w)) / w) + "%";
                return (
                  <tr key={k}>
                    <td>
                      <button
                        className="btn"
                        onClick={() => {
                          setMetric(k);
                          setPlot(0);
                        }}
                      >
                        {labels[k]}
                      </button>
                    </td>
                    <td>
                      {fmt(k, v, avg)}{" "}
                      <small>
                        {x.n}/{a.dates.length}
                      </small>
                    </td>
                    <td>
                      {fmt(k, w, avg)}{" "}
                      <small>
                        {y.n}/{b.dates.length}
                      </small>
                    </td>
                    <td>{v == null || w == null ? "—" : (v > w ? "+" : "") + fmt(k, v - w, avg)}</td>
                    <td style={{ color: v != null && w != null && v < w ? "var(--highlight)" : "var(--primary)" }}>
                      {change}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </>
    );
  }
  function recordsView() {
    const categories = [
      t("单日纪录", "Personal best"),
      t("累计里程碑", "Milestone"),
      t("使用纪念", "Days recorded"),
      t("键帽纪念", "Keycaps"),
    ];
    const events = milestones(index).filter((e) => filter === -1 || filter === e.category);
    const groups = new Map<string, typeof events>();
    for (const e of events) {
      const id = [e.day, e.category, e.metric ?? e.key ?? ""].join("/");
      const group = groups.get(id) ?? [];
      group.push(e);
      groups.set(id, group);
    }
    const years = Array.from(new Set(Object.keys(index).map((k) => k.slice(0, 4))))
      .sort()
      .reverse();
    const year = years.includes(selectedYear) ? selectedYear : (years[0] ?? today.slice(0, 4)),
      yearly = period(
        index,
        Object.keys(index)
          .filter((d) => d.startsWith(year))
          .sort(),
      );
    return (
      <section className="card">
        <div className="grow-row">
          <select className="select" value={filter} onChange={(e) => setFilter(+e.target.value)}>
            {[t("全部", "All"), ...categories].map((name, i) => (
              <option key={i} value={i - 1}>
                {name}
              </option>
            ))}
          </select>
          {years.length > 1 && (
            <select
              className="select"
              value={year}
              aria-label={t("年份", "Year")}
              onChange={(e) => setYear(e.target.value)}
            >
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          )}
          <button
            className="btn"
            disabled={!yearly.days.length}
            onClick={() =>
              setCard({
                title: year,
                kind: "year",
                summary: t("年度使用纪念", "Year in review"),
                fields: [
                  [t("日期", "Dates"), label(yearly)],
                  [t("记录日", "Days"), yearly.days.length + t(" 天", " days")],
                  [labels.presses, num(yearly.sample("presses").value) + " " + labels.presses],
                  [labels.cursor, fmt("cursor", yearly.sample("cursor").value)],
                ],
              })
            }
          >
            {t("年度使用纪念", "Year card")}
          </button>
        </div>
        {!events.length && <p>{t("暂无已结算纪录", "No completed records yet")}</p>}
        {Array.from(groups.entries()).map(([groupID, group]) => {
          const e = group[0];
          const title = (e.metric ? labels[e.metric] + " · " : "") + categories[e.category];
          const amount = group
            .slice()
            .reverse()
            .map((v) => (v.metric ? fmt(v.metric, v.value) : num(v.value)))
            .join(" · ");
          const ids = group.map((v) => "v1:" + scope + ":" + v.id);
          const unread = ids.some((id) => !read.includes(id));
          return (
            <details
              className="grow-line"
              key={scope + groupID}
              onToggle={(ev) => {
                if (ev.currentTarget.open && unread) {
                  const arr = Array.from(new Set([...read, ...ids]));
                  setRead(arr);
                  localStorage.setItem("records.read.v1", JSON.stringify(arr));
                }
              }}
            >
              <summary>
                {unread && <span style={{ color: "var(--primary)" }}>● </span>}
                {e.day} · {title} · {e.key && displayKeyName(e.key, lang)} {amount}
              </summary>
              {dayView(e.day)}
              <button
                className="btn"
                onClick={() => {
                  const prev = shiftDay(e.day, -1);
                  openCompare(0);
                  setCustom([e.day, e.day, prev, prev]);
                  setMetric(e.metric ?? "presses");
                  setUnit(1);
                  setDetail(true);
                }}
              >
                {t("查看当天", "Compare day")}
              </button>
              <button
                className="btn"
                onClick={() => {
                  const fields: Card["fields"] = [
                    [t("日期", "Date"), e.day],
                    [t("数量", "Amount"), amount],
                  ];
                  if (e.key) fields.push([t("键名", "Key name"), displayKeyName(e.key, lang)]);
                  setCard({ title, summary: t("记录这一刻", "A milestone worth keeping"), fields });
                }}
              >
                {t("生成纪念卡", "Share record")}
              </button>
            </details>
          );
        })}
      </section>
    );
  }
  function devicesView() {
    const all = sources.map((d) => period(buildIndex([d], today, factor), selected));
    const amounts = (k: Metric) => all.map((r) => r.sample(k).value ?? 0);
    const press = amounts("presses");
    return (
      <>
        <p>
          {t(
            "合账只影响个人分析。练习、好友榜和备份仅使用本机记录。",
            "Combined data is private. Practice, sharing and backups use local data.",
          )}
        </p>
        {all.length === 1 && <p>{t("可在设置中选择同步目录。", "Choose a sync folder in Settings.")}</p>}
        {all.map((r, i) => {
          const d = sources[i],
            peak = r.hourly?.indexOf(Math.max(...r.hourly));
          return (
            <section className="card" key={d.deviceId}>
              <h3>
                {d.label} · {d.platform} {d.importedAt}
              </h3>
              <p>
                {label(r)} · {r.days.length} {t("个记录日", "recorded days")}
              </p>
              {(["presses", "cursor", "scroll", "clicks"] as Metric[]).map((k) => {
                const counts = amounts(k),
                  total = counts.reduce((v, n) => v + n, 0),
                  ratio = total ? counts[i] / total : 0;
                return (
                  <div key={k}>
                    {labels[k]} · {fmt(k, r.sample(k).value)} · {total ? num(100 * ratio, 1) + "%" : "—"}
                    <progress value={ratio} max={1} />
                  </div>
                );
              })}
              <p>
                {t("高峰", "Peak")} {peak == null ? "—" : peak + ":00"} ·{" "}
                {Object.keys(r.shares)
                  .sort()
                  .sort((a, b) => r.shares[b] - r.shares[a])[0] ?? "—"}{" "}
                · {labels.shortcuts} {num(r.sample("shortcuts").value)}
              </p>
              <div className="grow-row">
                <button
                  className="btn"
                  onClick={() => {
                    setScope(id(d));
                    setTab("profile");
                    page.current?.scrollTo(0, 0);
                  }}
                >
                  {names.profile}
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    setScope(id(d));
                    openCompare(days);
                  }}
                >
                  {names.compare}
                </button>
                {i > 0 && press[0] + press[i] > 0 && r.days.length > 0 && all[0].days.length > 0 && (
                  <button
                    className="btn"
                    onClick={() => {
                      const ratio = (100 * press[0]) / (press[0] + press[i]);
                      setCard({
                        title: t("双设备按键对比", "Key share"),
                        kind: "devices",
                        share: ratio / 100,
                        summary: `A ${num(ratio, 1)}% · B ${num(100 - ratio, 1)}%`,
                        fields: [
                          [t("设备名称", "Device names"), local.label + " / " + d.label],
                          [t("数量", "Counts"), num(press[0]) + " / " + num(press[i])],
                          [t("日期", "Dates"), label(r)],
                        ],
                      });
                    }}
                  >
                    {t("与本机生成分享卡", "Share with local")}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </>
    );
  }
  return (
    <section ref={page} tabIndex={-1} className="insights" onKeyDown={e => {
      if(e.key === "Escape" && !e.defaultPrevented && !card) close();
    }}>
      <div className="grow-row">
        <button className="btn" onClick={close}>‹ {t("返回", "Back")}</button>
        <div className="segmented">
          {(Object.keys(names) as InsightTab[]).map((k) => (
            <button
              className={"seg-btn " + (k === tab ? "active" : "")}
              key={k}
              onClick={() => {
                setTab(k);
                page.current?.scrollTo(0, 0);
              }}
            >
              {names[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="grow-row">
        {(tab === "profile" || tab === "devices") && (
          <div className="segmented">
            {[7, 30, 90].map((n) => (
              <button key={n} className={"seg-btn " + (n === days ? "active" : "")} onClick={() => setDays(n)}>
                {n} {t("天", "days")}
              </button>
            ))}
          </div>
        )}
        {tab !== "devices" && tab !== "practice" && (
          <select
            className="select"
            value={scope}
            aria-label={t("设备范围", "Device scope")}
            onChange={(e) => setScope(e.target.value)}
          >
            {sources.map((d) => (
              <option key={id(d)} value={id(d)}>
                {d.label}
              </option>
            ))}
            <option value="all">{t("全部设备", "All devices")}</option>
          </select>
        )}
        <small>{today} · UTC+8</small>
      </div>
      {error && <p role="alert">{error}</p>}
      {tab === "profile" ? (
        profileView()
      ) : tab === "compare" ? (
        comparison()
      ) : tab === "records" ? (
        recordsView()
      ) : tab === "practice" ? (
        <PracticeView snap={s} catalog={catalog} t={t} />
      ) : (
        devicesView()
      )}
      {card && <ShareCard card={card} snapshot={s} catalog={catalog} close={() => setCard(null)} />}
    </section>
  );
}
