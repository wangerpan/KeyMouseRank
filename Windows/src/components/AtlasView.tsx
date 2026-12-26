import { useMemo, useState } from "react";
import type { DashboardSnapshot, ShortcutDef } from "../types";

type AtlasTab = "shortcuts" | "keycaps";
type StatusFilter = "all" | "locked" | "unlocked";

function keycapWearTier(count: number): { label: string; target: number; tierColor: string } {
  if (count >= 10_000) return { label: "彻底包浆", target: 10_000, tierColor: "var(--highlight)" };
  if (count >= 5_000) return { label: "明显打油", target: 10_000, tierColor: "var(--secondary)" };
  if (count >= 1_000) return { label: "初现光泽", target: 5_000, tierColor: "var(--primary)" };
  return { label: count > 0 ? "全新哑光" : "待点亮", target: 1_000, tierColor: "var(--text-muted)" };
}

export function AtlasView({
  snapshot,
  catalog,
  en=false,
}: {
  en?:boolean;
  snapshot: DashboardSnapshot;
  catalog: ShortcutDef[];
}) {
  const [tab, setTab] = useState<AtlasTab>("shortcuts");
  const [category, setCategory] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const { lifetimeShortcuts, lifetimeKeys, unlockedSet } = useMemo(() => {
    const scTotals: Record<string, number> = {};
    const keyTotals: Record<string, number> = {};
    for (const dayRecord of Object.values(snapshot.days)) {
      for (const [id, c] of Object.entries(dayRecord.shortcuts ?? {})) {
        scTotals[id] = (scTotals[id] ?? 0) + c;
      }
      for (const [k, c] of Object.entries(dayRecord.keys ?? {})) {
        keyTotals[k] = (keyTotals[k] ?? 0) + c;
      }
    }
    const unlocked = new Set<string>(Object.keys(snapshot.unlockedShortcuts));
    for (const [id, c] of Object.entries(scTotals)) {
      if (c > 0) unlocked.add(id);
    }
    return { lifetimeShortcuts: scTotals, lifetimeKeys: keyTotals, unlockedSet: unlocked };
  }, [snapshot]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const def of catalog) set.add(def.category);
    return Array.from(set);
  }, [catalog]);

  const filteredShortcuts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      const isUnlocked = unlockedSet.has(item.id);
      if (statusFilter === "unlocked" && !isUnlocked) return false;
      if (statusFilter === "locked" && isUnlocked) return false;
      if (q) {
        const hit =
          item.keys.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [catalog, category, statusFilter, query, unlockedSet]);

  const topKeycaps = useMemo(() => {
    return Object.entries(lifetimeKeys)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [lifetimeKeys]);

  const locked=catalog.filter(item=>!unlockedSet.has(item.id));
  const week=Math.floor((Date.parse(snapshot.today+"T00:00:00Z")+3*86400000)/604800000);
  const suggested=locked[week%locked.length];
  const totalCount = catalog.length;
  const unlockedCount = catalog.filter((c) => unlockedSet.has(c.id)).length;
  const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {suggested&&<button className="r3-card r3-row r3-link" onClick={()=>{
        setTab("shortcuts");setCategory("all");setStatusFilter("all");setQuery(suggested.keys);
        requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-shortcut="'+CSS.escape(suggested.id)+'"]')?.focus());
      }}>
        <strong>{en?"Shortcut of the week":"本周推荐快捷键"}</strong> <kbd className="kbd-pill">{suggested.keys}</kbd>{suggested.title}
      </button>}
      <div className="row-bar">
        <div className="segmented">
          <button
            className={`seg-btn ${tab === "shortcuts" ? "active" : ""}`}
            onClick={() => setTab("shortcuts")}
          >
            快捷键图鉴 ({unlockedCount}/{totalCount})
          </button>
          <button
            className={`seg-btn ${tab === "keycaps" ? "active" : ""}`}
            onClick={() => setTab("keycaps")}
          >
            个人键帽馆 ({topKeycaps.length})
          </button>
        </div>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
          解锁进度 {pct}% · 仅在本机记录与统计
        </span>
      </div>

      {tab === "shortcuts" ? (
        <>
          <div className="card card-tinted" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="row-bar" style={{ flexWrap: "wrap", gap: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Windows 效率快捷键图鉴</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                  在日常操作中使用对应快捷键即可永久点亮图鉴并累计次数（共收录 {totalCount} 组常用组合）
                </div>
              </div>
              <div style={{ minWidth: 210, flex: "0 0 auto" }}>
                <div className="row-bar" style={{ fontSize: 12 }}>
                  <span style={{ color: "var(--text-muted)" }}>已点亮</span>
                  <strong style={{ color: "var(--primary)", fontVariantNumeric: "tabular-nums" }}>
                    {unlockedCount} / {totalCount} ({pct}%)
                  </strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <button
                className={`chip-btn ${category === "all" ? "active" : ""}`}
                onClick={() => setCategory("all")}
              >
                全部分类
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`chip-btn ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
                <select
                  className="select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                >
                  <option value="all">全部状态</option>
                  <option value="unlocked">已点亮</option>
                  <option value="locked">未点亮 · 学新技能</option>
                </select>
                <input
                  className="input"
                  style={{ width: 170 }}
                  placeholder="搜索按键或功能…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {filteredShortcuts.length === 0 ? (
            <div className="card" style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
              当前筛选条件下没有匹配的快捷键
            </div>
          ) : (
            <div className="atlas-grid">
              {filteredShortcuts.map((item) => {
                const isUnlocked = unlockedSet.has(item.id);
                const todayUses = snapshot.current.shortcuts?.[item.id] ?? 0;
                const totalUses = lifetimeShortcuts[item.id] ?? 0;
                const unlockedDate = snapshot.unlockedShortcuts[item.id];
                return (
                  <div
                    key={item.id} data-shortcut={item.id} tabIndex={-1}
                    className={`atlas-card ${isUnlocked ? "unlocked" : "locked"}`}
                  >
                    <div className="row-bar">
                      <kbd className="kbd-pill">{item.keys}</kbd>
                      <span className={`status-dot-tag ${isUnlocked ? "on" : "off"}`}>
                        {isUnlocked ? "已点亮" : "未解锁"}
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13.5, marginTop: 6 }}>{item.title}</div>
                    <div className="row-bar" style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>
                      <span>{item.category}</span>
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>
                        {isUnlocked
                          ? `累计 ${totalUses.toLocaleString()} 次${todayUses > 0 ? ` · 今日 ${todayUses}` : ""}`
                          : "等待首次触发"}
                      </span>
                    </div>
                    {isUnlocked && unlockedDate && (
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                        解锁日：{unlockedDate}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="atlas-grid">
          {topKeycaps.length === 0 ? (
            <div className="card" style={{ gridColumn: "1 / -1", textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
              开始敲击键盘后，你的本机键帽成就馆将逐步点亮并记录磨损历程。
            </div>
          ) : (
            topKeycaps.map(([keyName, count]) => {
              const tier = keycapWearTier(count);
              const barPct = Math.min(100, Math.round((count / tier.target) * 100));
              return (
                <div key={keyName} className="atlas-card unlocked">
                  <div className="row-bar">
                    <kbd className="kbd-pill">{keyName}</kbd>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: tier.tierColor }}>
                      {tier.label}
                    </span>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>
                    {count.toLocaleString()} 次
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.max(4, barPct)}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
