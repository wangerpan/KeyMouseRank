import { useState } from "react";
import { displayKeyName, t, type ResolvedLang } from "../i18n";

export type KeyboardLayoutMode = "compact60" | "macbook" | "ansi75" | "tkl87" | "full104";

interface KeySpec {
  id: string;
  label: string;
  keyName: string;
  width: number;
}

const WIN_MAIN_ROWS: KeySpec[][] = [
  [
    { id: "esc", label: "Esc", keyName: "Esc", width: 1.2 },
    { id: "f1", label: "F1", keyName: "F1", width: 1 },
    { id: "f2", label: "F2", keyName: "F2", width: 1 },
    { id: "f3", label: "F3", keyName: "F3", width: 1 },
    { id: "f4", label: "F4", keyName: "F4", width: 1 },
    { id: "f5", label: "F5", keyName: "F5", width: 1 },
    { id: "f6", label: "F6", keyName: "F6", width: 1 },
    { id: "f7", label: "F7", keyName: "F7", width: 1 },
    { id: "f8", label: "F8", keyName: "F8", width: 1 },
    { id: "f9", label: "F9", keyName: "F9", width: 1 },
    { id: "f10", label: "F10", keyName: "F10", width: 1 },
    { id: "f11", label: "F11", keyName: "F11", width: 1 },
    { id: "f12", label: "F12", keyName: "F12", width: 1 },
    { id: "del_fwd", label: "Del", keyName: "向前删除", width: 1.3 },
  ],
  [
    { id: "grave", label: "`", keyName: "反引号", width: 1 },
    { id: "1", label: "1", keyName: "1", width: 1 },
    { id: "2", label: "2", keyName: "2", width: 1 },
    { id: "3", label: "3", keyName: "3", width: 1 },
    { id: "4", label: "4", keyName: "4", width: 1 },
    { id: "5", label: "5", keyName: "5", width: 1 },
    { id: "6", label: "6", keyName: "6", width: 1 },
    { id: "7", label: "7", keyName: "7", width: 1 },
    { id: "8", label: "8", keyName: "8", width: 1 },
    { id: "9", label: "9", keyName: "9", width: 1 },
    { id: "0", label: "0", keyName: "0", width: 1 },
    { id: "minus", label: "-", keyName: "-", width: 1 },
    { id: "eq", label: "=", keyName: "=", width: 1 },
    { id: "back", label: "⌫", keyName: "退格", width: 1.8 },
  ],
  [
    { id: "tab", label: "Tab", keyName: "Tab", width: 1.5 },
    { id: "Q", label: "Q", keyName: "Q", width: 1 },
    { id: "W", label: "W", keyName: "W", width: 1 },
    { id: "E", label: "E", keyName: "E", width: 1 },
    { id: "R", label: "R", keyName: "R", width: 1 },
    { id: "T", label: "T", keyName: "T", width: 1 },
    { id: "Y", label: "Y", keyName: "Y", width: 1 },
    { id: "U", label: "U", keyName: "U", width: 1 },
    { id: "I", label: "I", keyName: "I", width: 1 },
    { id: "O", label: "O", keyName: "O", width: 1 },
    { id: "P", label: "P", keyName: "P", width: 1 },
    { id: "lb", label: "[", keyName: "[", width: 1 },
    { id: "rb", label: "]", keyName: "]", width: 1 },
    { id: "bs", label: "\\", keyName: "反斜杠", width: 1.3 },
  ],
  [
    { id: "caps", label: "Caps", keyName: "Caps Lock", width: 1.75 },
    { id: "A", label: "A", keyName: "A", width: 1 },
    { id: "S", label: "S", keyName: "S", width: 1 },
    { id: "D", label: "D", keyName: "D", width: 1 },
    { id: "F", label: "F", keyName: "F", width: 1 },
    { id: "G", label: "G", keyName: "G", width: 1 },
    { id: "H", label: "H", keyName: "H", width: 1 },
    { id: "J", label: "J", keyName: "J", width: 1 },
    { id: "K", label: "K", keyName: "K", width: 1 },
    { id: "L", label: "L", keyName: "L", width: 1 },
    { id: "semi", label: ";", keyName: ";", width: 1 },
    { id: "quote", label: "'", keyName: "'", width: 1 },
    { id: "enter", label: "Enter", keyName: "回车", width: 2.05 },
  ],
  [
    { id: "lshift", label: "Shift", keyName: "⇧ Shift", width: 2.25 },
    { id: "Z", label: "Z", keyName: "Z", width: 1 },
    { id: "X", label: "X", keyName: "X", width: 1 },
    { id: "C", label: "C", keyName: "C", width: 1 },
    { id: "V", label: "V", keyName: "V", width: 1 },
    { id: "B", label: "B", keyName: "B", width: 1 },
    { id: "N", label: "N", keyName: "N", width: 1 },
    { id: "M", label: "M", keyName: "M", width: 1 },
    { id: "comma", label: ",", keyName: ",", width: 1 },
    { id: "dot", label: ".", keyName: ".", width: 1 },
    { id: "slash", label: "/", keyName: "/", width: 1 },
    { id: "rshift", label: "Shift", keyName: "⇧ Shift", width: 1.65 },
    { id: "up", label: "↑", keyName: "↑ 上", width: 1 },
  ],
  [
    { id: "lctrl", label: "Ctrl", keyName: "⌃ Control", width: 1.25 },
    { id: "lwin", label: "Win", keyName: "Win", width: 1.2 },
    { id: "lalt", label: "Alt", keyName: "Alt", width: 1.2 },
    { id: "space", label: "Space", keyName: "空格", width: 5.5 },
    { id: "ralt", label: "Alt", keyName: "Alt", width: 1.15 },
    { id: "rctrl", label: "Ctrl", keyName: "⌃ Control", width: 1.2 },
    { id: "left", label: "←", keyName: "← 左", width: 1 },
    { id: "down", label: "↓", keyName: "↓ 下", width: 1 },
    { id: "right", label: "→", keyName: "→ 右", width: 1 },
  ],
];

const WIN_NUMPAD_ROWS: KeySpec[][] = [
  [
    { id: "clear", label: "Clr", keyName: "Clear", width: 1 },
    { id: "np_div", label: "/", keyName: "小键盘 /", width: 1 },
    { id: "np_mul", label: "*", keyName: "小键盘 *", width: 1 },
    { id: "np_sub", label: "-", keyName: "小键盘 -", width: 1 },
  ],
  [
    { id: "np7", label: "7", keyName: "小键盘 7", width: 1 },
    { id: "np8", label: "8", keyName: "小键盘 8", width: 1 },
    { id: "np9", label: "9", keyName: "小键盘 9", width: 1 },
    { id: "np_add", label: "+", keyName: "小键盘 +", width: 1 },
  ],
  [
    { id: "np4", label: "4", keyName: "小键盘 4", width: 1 },
    { id: "np5", label: "5", keyName: "小键盘 5", width: 1 },
    { id: "np6", label: "6", keyName: "小键盘 6", width: 1 },
    { id: "np_eq", label: "=", keyName: "小键盘 =", width: 1 },
  ],
  [
    { id: "np1", label: "1", keyName: "小键盘 1", width: 1 },
    { id: "np2", label: "2", keyName: "小键盘 2", width: 1 },
    { id: "np3", label: "3", keyName: "小键盘 3", width: 1 },
    { id: "np_ent", label: "↵", keyName: "小键盘回车", width: 1 },
  ],
  [
    { id: "np0", label: "0", keyName: "小键盘 0", width: 3 },
    { id: "np_dot", label: ".", keyName: "小键盘 .", width: 1 },
  ],
];

const WIN_75_NAV_COL: KeySpec[] = [
  { id: "n75_del", label: "Del", keyName: "向前删除", width: 1 },
  { id: "n75_hm", label: "Hm", keyName: "Home", width: 1 },
  { id: "n75_pu", label: "PU", keyName: "Page Up", width: 1 },
  { id: "n75_pd", label: "PD", keyName: "Page Down", width: 1 },
  { id: "n75_end", label: "End", keyName: "End", width: 1 },
  { id: "n75_r", label: "→", keyName: "→ 右", width: 1 },
];

const WIN_TKL_NAV_ROWS: (KeySpec | null)[][] = [
  [
    { id: "tkl_prt", label: "Prt", keyName: "F13", width: 1 },
    { id: "tkl_scr", label: "Scr", keyName: "F14", width: 1 },
    { id: "tkl_pau", label: "Pau", keyName: "F15", width: 1 },
  ],
  [
    { id: "tkl_ins", label: "Ins", keyName: "Clear", width: 1 },
    { id: "tkl_hm", label: "Hm", keyName: "Home", width: 1 },
    { id: "tkl_pu", label: "PU", keyName: "Page Up", width: 1 },
  ],
  [
    { id: "tkl_del", label: "Del", keyName: "向前删除", width: 1 },
    { id: "tkl_end", label: "End", keyName: "End", width: 1 },
    { id: "tkl_pd", label: "PD", keyName: "Page Down", width: 1 },
  ],
  [null, null, null],
  [null, { id: "tkl_up", label: "↑", keyName: "↑ 上", width: 1 }, null],
  [
    { id: "tkl_left", label: "←", keyName: "← 左", width: 1 },
    { id: "tkl_down", label: "↓", keyName: "↓ 下", width: 1 },
    { id: "tkl_right", label: "→", keyName: "→ 右", width: 1 },
  ],
];

function wearLabel(count: number, lang: ResolvedLang): string {
  if (count >= 10_000) return t("彻底包浆", "Mirror Shine", lang);
  if (count >= 5_000) return t("明显打油", "Heavy Wear", lang);
  if (count >= 1_000) return t("初现光泽", "Light Gloss", lang);
  return t("全新哑光", "Matte Fresh", lang);
}

export function KeyboardHeatmap({
  keys,
  onKey,
  compact = false,
  showControls = true,
  initialLayout = "macbook",
  lang = "zh",
}: {
  keys: Record<string, number>;
  onKey?: (name:string) => void;
  compact?: boolean;
  showControls?: boolean;
  initialLayout?: KeyboardLayoutMode;
  lang?: ResolvedLang;
}) {
  const [layout, setLayout] = useState<KeyboardLayoutMode>(initialLayout);
  const [hovered, setHovered] = useState<KeySpec | null>(null);

  const totalPresses = Object.values(keys).reduce((a, b) => a + b, 0);
  const maxVal = Math.max(1, ...Object.values(keys));

  const intensity = (count: number) => {
    if (count <= 0) return 0;
    return Math.log1p(count) / Math.log1p(maxVal);
  };

  const unit = compact ? 24 : 32;

  const heatColor = (ratio: number, count: number): string => {
    if (count <= 0 || ratio <= 0) return "var(--key-empty)";
    if (ratio < 0.38) {
      return `rgba(var(--primary-rgb), ${(0.22 + ratio * 0.65).toFixed(2)})`;
    }
    if (ratio < 0.72) {
      return `rgba(var(--secondary-rgb), ${(0.55 + (ratio - 0.38) * 0.90).toFixed(2)})`;
    }
    return `rgba(var(--highlight-rgb), ${(0.78 + (ratio - 0.72) * 0.78).toFixed(2)})`;
  };

  const drillDown = (key:string) => onKey ? {
    role:"button",tabIndex:0,"data-origin":"key:"+key,
    "aria-label":t("查看按键分布","View key distribution",lang)+" "+displayKeyName(key,lang),
    onClick:()=>onKey(key),
    onKeyDown:(event:React.KeyboardEvent)=>{
      if (event.key==="Enter" || event.key===" ") {event.preventDefault();onKey(key);}
    }
  } : {};
  const renderGrid = (rows: KeySpec[][]) => (
    <div className="heatmap-grid">
      {rows.map((row, idx) => (
        <div className="heatmap-row" key={idx}>
          {row.map((spec) => {
            const count = keys[spec.keyName] ?? 0;
            const ratio = intensity(count);
            const bg = heatColor(ratio, count);
            const color = ratio > 0.45 ? "#fff" : "var(--text)";
            return (
              <div
                key={spec.id}
                className="keycap" {...drillDown(spec.keyName)}
                onMouseEnter={() => setHovered(spec)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  width: `${spec.width * unit + (spec.width - 1) * 4}px`,
                  height: compact ? "24px" : "31px",
                  background: bg,
                  color,
                }}
              >
                <span>{spec.label}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  const activeLayout: KeyboardLayoutMode = compact ? "macbook" : layout;
  const mainRows = activeLayout === "compact60" ? WIN_MAIN_ROWS.slice(1) : WIN_MAIN_ROWS;
  const layouts: { id: KeyboardLayoutMode; label: string }[] = [
    { id: "compact60", label: "60%" },
    { id: "macbook", label: "MacBook" },
    { id: "ansi75", label: "75%" },
    { id: "tkl87", label: "TKL 87" },
    { id: "full104", label: t("全尺寸", "Full 104", lang) },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {showControls && (
        <div className="row-bar" style={{ flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {hovered
              ? `${displayKeyName(hovered.keyName, lang)} · ${(keys[hovered.keyName] ?? 0).toLocaleString()} ${t("次", "presses", lang)}（${
                  totalPresses > 0 ? (((keys[hovered.keyName] ?? 0) / totalPresses) * 100).toFixed(1) : "0.0"
                }% · ${wearLabel(keys[hovered.keyName] ?? 0, lang)}）`
              : t("悬停键帽查看次数、占比与磨损等级", "Hover any keycap to inspect count & wear", lang)}
          </span>
          <div className="segmented">
            {layouts.map((item) => (
              <button
                key={item.id}
                className={`seg-btn ${activeLayout === item.id ? "active" : ""}`}
                onClick={() => setLayout(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", overflowX: "auto", paddingBottom: 4 }}>
        {renderGrid(mainRows)}
        {activeLayout === "ansi75" && renderGrid(WIN_75_NAV_COL.map((k) => [k]))}
        {(activeLayout === "tkl87" || activeLayout === "full104") && (
          <div className="heatmap-grid">
            {WIN_TKL_NAV_ROWS.map((row, idx) => (
              <div className="heatmap-row" key={idx}>
                {row.map((spec, colIdx) =>
                  spec ? (
                    <div
                      key={spec.id}
                      className="keycap" {...drillDown(spec.keyName)}
                      onMouseEnter={() => setHovered(spec)}
                      onMouseLeave={() => setHovered(null)}
                      style={{
                        width: `${unit}px`,
                        height: compact ? "24px" : "31px",
                        background: heatColor(intensity(keys[spec.keyName] ?? 0), keys[spec.keyName] ?? 0),
                        color: intensity(keys[spec.keyName] ?? 0) > 0.45 ? "#fff" : "var(--text)",
                      }}
                    >
                      <span>{spec.label}</span>
                    </div>
                  ) : (
                    <div key={`sp-${idx}-${colIdx}`} style={{ width: `${unit}px`, height: compact ? "24px" : "31px" }} />
                  )
                )}
              </div>
            ))}
          </div>
        )}
        {activeLayout === "full104" && (
          <div style={{ paddingTop: compact ? 29 : 36 }}>{renderGrid(WIN_NUMPAD_ROWS)}</div>
        )}
      </div>
    </div>
  );
}
