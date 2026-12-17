import { confirmAction } from "./TaskDialog";
import { useState } from "react";
import { loadPractice, savePractice, monday } from "../utils/insights";
import { shiftDay } from "../utils/metrics";
import type { DashboardSnapshot, ShortcutDef } from "../types";

export type Translate = (zh: string, en: string) => string;
export type Card = {
  title: string;
  summary: string;
  kind?: "wear" | "year" | "devices";
  share?: number;
  scores?: (number | null)[];
  fields: [string, string][];
};

export function PracticeView({
  snap,
  catalog,
  t,
}: {
  snap: DashboardSnapshot;
  catalog: ShortcutDef[];
  t: Translate;
}) {
  const [book, setBook] = useState(loadPractice);
  const [query, setQuery] = useState("");
  const week = monday(snap.today),
    last = shiftDay(week, -7),
    older = shiftDay(week, -14);
  const plan = book.weeks[week] ?? {},
    ids = Object.keys(plan),
    prev = Object.keys(book.weeks[last] ?? {});
  const enabled = snap.settings.countsShortcuts;
  const known = new Map(catalog.map((c) => [c.id, c]));
  const progress = (id: string, start: string) => {
    const days = Array.from({ length: 7 }, (_, i) => shiftDay(start, i)).filter((d) => d <= snap.today);
    const counts = days.map((d) => snap.localDays[d]?.shortcuts[id] ?? 0).filter((n) => n > 0);
    return { days: counts.length, total: counts.reduce((a, b) => a + b, 0) };
  };
  const met = (id: string, start: string) => progress(id, start).days >= (book.weeks[start]?.[id] ?? 8);
  const save = (next = plan, favorites = book.favorites) => {
    const value = { ...book, weeks: next === plan ? book.weeks : { ...book.weeks, [week]: next }, favorites };
    savePractice(value);
    setBook(value);
  };
  const visible = catalog
    .filter((c) => (c.title + c.keys).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(book.favorites.includes(b.id)) - Number(book.favorites.includes(a.id)));
  return (
    <>
      <section className="card card-tinted">
        <h3>
          {t("本周计划", "Weekly plan")} · {ids.length}/3
        </h3>
        <p>
          {week} – {shiftDay(week, 6)} ·{" "}
          {t("只计本机，包含本周已记录的天数。", "Local only. Includes earlier days this week.")}
        </p>
        {(!enabled || snap.status !== "active") && (
          <p>{t("进度暂停，可在设置检查统计开关。", "Progress paused. Check tracking in Settings.")}</p>
        )}
        {prev.length > 0 && (
          <div className="grow-row">
            {t("上周完成", "Last week")} {prev.filter((id) => met(id, last)).length}/{prev.length}
            {!book.weeks[week] && (
              <button
                className="btn"
                disabled={!enabled}
                onClick={() =>
                  save(
                    Object.fromEntries(prev.filter((id) => known.has(id)).map((id) => [id, book.weeks[last][id]])),
                  )
                }
              >
                {t("沿用上周", "Reuse plan")}
              </button>
            )}
          </div>
        )}
        {!ids.length && <p>{t("从图鉴中选择最多三项。", "Choose up to three shortcuts.")}</p>}
        {ids.map((id) => {
          const p = progress(id, week),
            item = known.get(id);
          const pct = Math.min(100, Math.round((100 * p.days) / plan[id]));
          return (
            <div key={id} className="grow-line">
              <div className="grow-row">
                <kbd>{item?.keys ?? "—"}</kbd>
                <b>{item?.title ?? t("历史项目", "Legacy item")}</b>
                {met(id, week) && <b>{t("本周完成", "Goal met")}</b>}
                {met(id, last) && met(id, older) && <b>{t("已掌握", "Mastered")}</b>}
                <select
                  className="select"
                  value={plan[id]}
                  disabled={!enabled}
                  aria-label={t("使用目标", "Goal")}
                  onChange={(e) => save({ ...plan, [id]: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      {n} {t("天", "days")}
                    </option>
                  ))}
                </select>
                <button
                  className="btn"
                  disabled={!enabled}
                  onClick={() => {
                    const next = { ...plan };
                    delete next[id];
                    save(next);
                  }}
                >
                  {t("移出", "Remove")}
                </button>
              </div>
              <small>
                {p.days}/{plan[id]} {t("天", "days")} · {p.total} {t("次", "uses")} · {pct}%
              </small>
              <progress value={pct} max="100" />
            </div>
          );
        })}
      </section>
      <section className="card">
        <div className="grow-row">
          <h3>{t("快捷键图鉴", "Shortcut atlas")}</h3>
          <input
            className="input"
            placeholder={t("搜索", "Search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            className="btn"
            disabled={!book.favorites.length}
            onClick={async () => {
              if (
                await confirmAction(
                  t("清空全部收藏？使用记录与计划不变。", "Clear favorites? Activity and plans stay intact."),
                  t("清空收藏","Clear favorites"), t("取消","Cancel"),
                )
              )
                save(plan, []);
            }}
          >
            {t("清空收藏", "Clear favorites")} ({book.favorites.length})
          </button>
        </div>
        {ids.length === 3 && (
          <p>{t("已选满 3 项，移出后可更换。", "Limit reached. Remove one to add another.")}</p>
        )}
        {visible.map((c) => {
          const fav = book.favorites.includes(c.id);
          return (
            <div key={c.id} className="grow-row grow-line">
              <button
                className="btn"
                aria-label={t("收藏", "Favorite") + " " + c.title}
                aria-pressed={fav}
                onClick={() =>
                  save(plan, fav ? book.favorites.filter((id) => id !== c.id) : [...book.favorites, c.id])
                }
              >
                {fav ? "★" : "☆"}
              </button>
              <span>{c.title}</span>
              <kbd>{c.keys}</kbd>
              <button
                className="btn"
                disabled={!enabled || ids.length >= 3 || !!plan[c.id]}
                onClick={() => save({ ...plan, [c.id]: 5 })}
              >
                {plan[c.id] ? t("已加入", "Added") : t("加入本周", "Add to plan")}
              </button>
            </div>
          );
        })}
      </section>
    </>
  );
}

export function Radar({ scores, prior }: { scores: (number | null)[]; prior: (number | null)[] }) {
  const pos = (i: number, n: number) => [
    110 + Math.sin(i * Math.PI * 0.4) * n,
    110 - Math.cos(i * Math.PI * 0.4) * n,
  ];
  return (
    <svg viewBox="-23 -20 266 260" width="210" aria-hidden="true">
      {["K", "P", "S", "R", "D"].map((letter, i) => {
        const [x, y] = pos(i, 119);
        return (
          <text
            x={x}
            y={y}
            key={i}
            fill="currentColor"
            fontWeight="600"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {letter}
          </text>
        );
      })}
      {[20, 40, 60, 80, 100].map((n) => (
        <polygon
          key={n}
          points={scores.map((_, i) => pos(i, n).join(",")).join(" ")}
          fill="none"
          stroke="var(--border)"
        />
      ))}
      {[prior, scores].map((a, j) => (
        <g
          key={j}
          stroke={j ? "var(--primary)" : "var(--secondary)"}
          strokeWidth="2"
          strokeDasharray={j ? "" : "5 4"}
        >
          {j === 1 && a.every((n) => n != null) && (
            <polygon
              points={a.map((n, i) => pos(i, n!).join(",")).join(" ")}
              fill="var(--primary-soft)"
              stroke="none"
            />
          )}
          {a.map((n, i) => {
            if (n == null) return null;
            const next = (i + 1) % 5,
              [x, y] = pos(i, n),
              [x2, y2] = pos(next, a[next] ?? 0);
            return (
              <g key={i}>
                {a[next] != null && <line x1={x} y1={y} x2={x2} y2={y2} />}
                <circle cx={x} cy={y} r="3" fill="var(--surface-solid)" />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
