import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
            onClick={() => {
              if (
                confirm(
                  t("清空全部收藏？使用记录与计划不变。", "Clear favorites? Activity and plans stay intact."),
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

export function GrowthShare({ card, t, close }: { card: Card; t: Translate; close: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const lines = selected.map((i) => card.fields[i][1]);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    const g = canvas.current!.getContext("2d")!;
    const color = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    g.setTransform(3, 0, 0, 3, 0, 0);
    g.fillStyle = "white";
    g.fillRect(0, 0, 360, 480);
    function line(text: string, y: number, size = 15, fill = "#152239") {
      g.textAlign = "center";
      g.fillStyle = fill;
      do {
        g.font = "600 " + size-- + "px system-ui";
      } while (size > 10 && g.measureText(text).width > 312);
      g.fillText(text.slice(0, 70), 180, y, 315);
    }
    g.fillStyle = color;
    g.fillRect(0, 0, 360, 7);
    line("KeyMouseRank", 42, 16, color);
    line(card.title, 89, 26);
    line(card.summary, 117);
    if (card.scores) {
      const pos = (i: number, n: number) =>
        [180 + Math.sin(i * Math.PI * 0.4) * n * 0.8, 220 - Math.cos(i * Math.PI * 0.4) * n * 0.8] as const;
      for (const r of [20, 40, 60, 80, 100, null]) {
        const a = card.scores.map((n) => r ?? n);
        g.strokeStyle = r ? "#d3dfee" : color;
        g.lineWidth = r ? 1 : 2;
        a.forEach((n, i) => {
          if (n == null) return;
          const j = (i + 1) % 5;
          g.beginPath();
          g.moveTo(...pos(i, n));
          if (a[j] != null) g.lineTo(...pos(j, a[j]!));
          g.stroke();
          if (!r) {
            const [x, y] = pos(i, n);
            g.fillStyle = color;
            g.fillRect(x - 2, y - 2, 4, 4);
          }
        });
      }
      g.fillStyle = "#354357";
      g.font = "bold 11px system-ui";
      ["K", "P", "S", "R", "D"].forEach((k, i) => g.fillText(k, ...pos(i, 117)));
    } else if (card.kind === "devices") {
      const a = card.share ?? 0;
      [a, 1 - a].forEach((v, i) => {
        const x = 116 + 128 * i;
        for (const part of [1, v]) {
          g.beginPath();
          g.arc(x, 218, 43, -Math.PI / 2, Math.PI * (part * 2 - 0.5));
          g.lineWidth = 10;
          g.strokeStyle = part === 1 && v !== 1 ? "#e5eaf1" : i ? "#269e99" : color;
          g.stroke();
        }
        g.fillStyle = "#152239";
        g.font = "bold 26px system-ui";
        g.fillText(i ? "B" : "A", x, 228);
      });
    } else {
      g.save();
      g.translate(180, 218);
      g.fillStyle = color;
      g.globalAlpha = 0.08;
      g.beginPath();
      g.arc(0, 0, 72, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.lineJoin = "round";
      g.lineCap = "round";
      if (card.kind === "wear") {
        g.strokeRect(-48, -25, 96, 52);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) g.fillRect(-41 + i * 11, -17 + j * 10, 6, 6);
        g.fillRect(-24, 14, 48, 5);
      } else if (card.kind === "year") {
        g.strokeRect(-36, -29, 72, 63);
        g.fillRect(-36, -15, 72, 4);
        g.fillRect(-22, -38, 5, 17);
        g.fillRect(17, -38, 5, 17);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) g.fillRect(-27 + i * 12, -3 + j * 12, 6, 6);
      } else {
        g.beginPath();
        g.moveTo(-24, -32);
        g.lineTo(24, -32);
        g.bezierCurveTo(24, 30, -24, 30, -24, -32);
        g.moveTo(-24, -25);
        g.bezierCurveTo(-52, -28, -43, -2, -18, -2);
        g.moveTo(24, -25);
        g.bezierCurveTo(52, -28, 43, -2, 18, -2);
        g.moveTo(0, 15);
        g.lineTo(0, 32);
        g.moveTo(-18, 32);
        g.lineTo(18, 32);
        g.stroke();
      }
      g.restore();
    }
    lines.forEach((text, i) => line(text, 322 + i * 26));
    line(t("在本机生成", "Made locally"), 455, 12, "#53647e");
  }, [card, selected, t]);
  return (
    <dialog ref={dialog} className="growth-share" onCancel={close}>
      <canvas
        ref={canvas}
        width="1080"
        height="1440"
        role="img"
        aria-label={[card.title, card.summary, ...lines].join(" · ")}
      />
      <div>
        <h3>{t("可选分享字段", "Optional details")}</h3>
        {card.fields.map(([label], i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={selected.includes(i)}
              onChange={(e) => setSelected(e.target.checked ? [...selected, i] : selected.filter((v) => v !== i))}
            />
            {label}
          </label>
        ))}
        <p>1080 × 1440 · {t("仅保存到本机", "Local only")}</p>
        <button
          className="btn btn-primary"
          onClick={() => {
            const a = document.createElement("a");
            a.href = canvas.current!.toDataURL("image/png");
            a.download = "KeyMouseRank.png";
            a.click();
          }}
        >
          {t("保存 3× PNG", "Save 3× PNG")}
        </button>
        <button className="btn" onClick={close}>
          {t("关闭", "Close")}
        </button>
      </div>
    </dialog>
  );
}
