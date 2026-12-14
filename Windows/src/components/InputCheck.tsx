import { useState } from "react";
import type { DashboardSnapshot } from "../types";
import { t, type ResolvedLang } from "../i18n";
import { cursorMeters, shiftDay } from "../utils/metrics";
import { combine, recorded, recent } from "../utils/insights";

type Props = { snapshot: DashboardSnapshot; lang: ResolvedLang; onFirstWeek: () => void };
export function InputCheck({ snapshot: s, lang }: Pick<Props, "snapshot" | "lang">) {
  const [baseline, setBaseline] = useState<{ day: string; revision?: number; k: number; m: number }>();
  const row = s.localDays[s.today],
    k = row?.presses ?? 0,
    m = row ? cursorMeters(row, s.estimatedMetersPerPoint) : 0;
  const checking = s.status === "active" && baseline?.day === s.today && baseline.revision === s.historyRevision;
  return (
    <div className="grow-row">
      <button
        className="btn"
        disabled={s.status !== "active"}
        onClick={() => setBaseline(checking ? undefined : { day: s.today, revision: s.historyRevision, k, m })}
      >
        {checking ? t("结束自检", "End check", lang) : t("开始自检", "Check input", lang)}
      </button>
      {s.status !== "active"
        ? t("已暂停或输入监听不可用", "Paused or input unavailable", lang)
        : checking &&
          baseline && (
            <span role="status">
              {k > baseline.k || m > baseline.m
                ? t("已收到本机输入", "Local input received", lang)
                : t("请按键或移动鼠标", "Press a key or move the mouse", lang)}{" "}
              · +{Math.max(0, k - baseline.k)} / +{Math.max(0, m - baseline.m).toFixed(2)} m
            </span>
          )}
    </div>
  );
}
export function FirstWeekNotice({ snapshot: s, lang, onFirstWeek }: Props) {
  const [seen, setSeen] = useState(() => Number(localStorage.getItem("firstWeek.seen.v1")));
  const [later, setLater] = useState(() => localStorage.getItem("firstWeek.later.v1"));
  if (seen >= 7 || later === s.today) return null;
  const dates = Object.keys(s.localDays)
    .filter((d) => d <= s.today && recorded(s.localDays[d]))
    .sort();
  const step = dates.length && shiftDay(dates[0], 7) <= s.today ? 7 : dates.length >= 3 ? 3 : 1;
  if (step <= seen) return null;
  const usable = recent(s.today, 7).filter(
    (d) => s.localDays[d] && combine([s.localDays[d]], s.estimatedMetersPerPoint).comparable,
  ).length;
  const caps = new Set(
    dates.flatMap((d) => Object.keys(s.localDays[d].keys).filter((k) => s.localDays[d].keys[k] > 0)),
  );
  const dismiss = () => {
    setSeen(step);
    localStorage.setItem("firstWeek.seen.v1", String(step));
  };
  return (
    <section className="card card-tinted" style={{ marginBottom: 12 }}>
      {step === 1 ? (
        <>
          {t("只统计本机汇总，可在托盘暂停。", "Local totals only. Pause from the tray.", lang)}
          <InputCheck snapshot={s} lang={lang} />
        </>
      ) : (
        <>
          <strong>
            {dates.length} {t("个记录日", "recorded days", lang)} · {caps.size} {t("个键帽", "keycaps", lang)}
          </strong>
          {step === 7 && (
            <p>
              {usable >= 5
                ? t("最近 7 天的个人档案已生成。", "Your 7-day profile is ready.", lang)
                : t(
                    "最近 7 天还需 " + (5 - usable) + " 个可比日才能形成档案。",
                    "Your 7-day profile needs " + (5 - usable) + " more comparable days.",
                    lang,
                  )}
            </p>
          )}
        </>
      )}
      <div className="grow-row">
        {step >= 3 && (
          <button
            className="btn"
            onClick={() => {
              dismiss();
              onFirstWeek();
            }}
          >
            {t("查看最近 7 天", "Last 7 days", lang)}
          </button>
        )}
        <button
          className="btn"
          onClick={() => {
            setLater(s.today);
            localStorage.setItem("firstWeek.later.v1", s.today);
          }}
        >
          {t("今天暂时关闭", "Hide today", lang)}
        </button>
        <button className="btn" onClick={dismiss}>
          {t("知道了", "Dismiss", lang)}
        </button>
      </div>
    </section>
  );
}
