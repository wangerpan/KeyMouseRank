import { TaskDialog, confirmAction } from "./TaskDialog";
import { clearActions } from "../utils/medalActions";
import { clearJourneyPreferences } from "../utils/journey";
import { FloatingSettings } from "./Floating";
import { appVersion, isNewerRelease } from "../utils/version";
import { clearProgress, recorded } from "../utils/insights";
import { InputCheck } from "./InputCheck";
import { useEffect, useState } from "react";
import { api, isOfficialUrl, OFFICIAL_FRIENDS_ENDPOINT, serviceOriginLabel } from "../api";
import { resolveLang, t } from "../i18n";
import type {
  BackupImportMode,
  ConnectionDiagnostic,
  DailyGoalsConfig,
  DashboardSnapshot,
  FriendsStateSnapshot,
  GroupSession,
} from "../types";
import {
  APPEARANCE_OPTIONS,
  MACOS_THEMES,
  normalizeAppearanceId,
  normalizeThemeId,
} from "../utils/themes";

export function SettingsView({
  snapshot,
  friends,
  onFirstWeek,
  onSnapshotChange,
  onFriendsChange,
}: {
  snapshot: DashboardSnapshot;
  friends: FriendsStateSnapshot;
  onFirstWeek: () => void;
  onSnapshotChange: (s: DashboardSnapshot) => void;
  onFriendsChange: (f: FriendsStateSnapshot) => void;
}) {
  const s = snapshot.settings;
  const [deviceLabel, setDeviceLabel] = useState(s.deviceLabel);
  const [countsShortcuts, setCountsShortcuts] = useState(s.countsShortcuts);
  const [autostart, setAutostart] = useState(s.autostart);
  const [theme, setTheme] = useState(normalizeThemeId(s.theme));
  const [appearance, setAppearance] = useState(normalizeAppearanceId(s.appearance));
  const [serviceMode, setServiceMode] = useState<"official" | "custom">(
    s.serviceMode === "official" || !s.customEndpoint.trim() || isOfficialUrl(s.customEndpoint)
      ? "official"
      : "custom"
  );
  const [customEndpoint, setCustomEndpoint] = useState(
    s.customEndpoint.trim() && !isOfficialUrl(s.customEndpoint)
      ? s.customEndpoint.trim()
      : "http://127.0.0.1:8765"
  );
  const [diagnostic, setDiagnostic] = useState<ConnectionDiagnostic | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [leavingGroup, setLeavingGroup] = useState<GroupSession | null>(null);
  const [forceRemovingGroup, setForceRemovingGroup] = useState<GroupSession | null>(null);
  const [friendsErr, setFriendsErr] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<BackupImportMode>("externalDevice");
  const [externalLabel, setExternalLabel] = useState("");
  const [notice, setNotice] = useState("");
  const [language, setLanguage] = useState(s.language ?? "system");
  const [syncFolder, setSyncFolder] = useState(s.syncFolder ?? "");
  const [goals, setGoals] = useState<DailyGoalsConfig>(
    s.goals ?? {
      dailyPressGoal: 12000,
      dailyCursorGoalMeters: 150,
      handCarePressCap: 25000,
      sedentaryMinutesCap: 50,
      remindersEnabled: true,
    }
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState("");
  const lang = resolveLang(language);

  const runFriendsAction = async (fn: () => Promise<FriendsStateSnapshot>) => {
    setFriendsErr(null);
    try {
      onFriendsChange(await fn());
    } catch (e) {
      const msg = typeof e === "string" ? e : (e as Error).message || "操作失败";
      setFriendsErr(msg);
      setNotice(msg);
    }
  };

  useEffect(() => {
    setTheme(normalizeThemeId(s.theme));
    setAppearance(normalizeAppearanceId(s.appearance));
  }, [s.theme, s.appearance]);

  const saveSettings = async (overrides?: Partial<typeof s>) => {
    const nextMode = (overrides?.serviceMode ?? serviceMode) === "official" ? "official" : "custom";
    const nextEndpoint =
      overrides?.customEndpoint ?? (nextMode === "official" ? OFFICIAL_FRIENDS_ENDPOINT : customEndpoint.trim());
    try {
      const next = await api.updateSettings({
        deviceLabel: overrides?.deviceLabel ?? deviceLabel,
        countsShortcuts: overrides?.countsShortcuts ?? countsShortcuts,
        autostart: overrides?.autostart ?? autostart,
        theme: overrides?.theme ?? theme,
        appearance: overrides?.appearance ?? appearance,
        serviceMode: nextMode,
        customEndpoint: nextEndpoint,
        language: overrides?.language ?? language,
        syncFolder: overrides?.syncFolder ?? syncFolder,
        keyboardLayout: overrides?.keyboardLayout ?? s.keyboardLayout,
        goals: overrides?.goals ?? goals,
      });
      onSnapshotChange(next);
      setNotice("设置已保存");
    } catch (e) {
      setNotice(String(e));
    }
  };

  const handleExportBackup = async () => {
    const json = await api.exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `KeyMouseRank-backup-${snapshot.today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("已导出本机备份 JSON（v2 格式，支持跨 Mac / Win 导入或合账）");
  };

  const inputDays = Object.values(snapshot.localDays).filter(recorded);
  const check = async (retry: boolean) => {
    try {
      const days = await api.historyCheck(retry);
      setNotice(t("数据检查完成，冷热重叠天数", "History checked · overlapping days", lang) + " " + days);
      onSnapshotChange(await api.getSnapshot());
    } catch (e) {
      setNotice(String(e));
    }
  };
  const handleImportFile = async (file?: File, rollback = false) => {
    if (!file && !rollback) return;
    try {
      const text = rollback ? await api.rollbackJson() : await file!.text();
      const mode = rollback ? "replace" : importMode;
      const preview = await api.previewRestore(text, mode);
      const [added, replaced, conflicts, skipped] = preview.counts;
      const heading =
        t("恢复预览", "Restore preview", lang) + " · " + (preview.source || "Backup") + " v" + preview.version;
      if (
        !await confirmAction(
          [
            heading,
            preview.first + " – " + preview.last,
            t("新增 / 替换 / 冲突 / 跳过", "New / Replace / Conflict / Skip", lang),
            [added, replaced, conflicts, skipped].join(" / "),
            mode === "merge"
              ? t("冲突日保留本机记录。", "Conflicts keep the local day.", lang)
              : mode === "externalDevice"
                ? t("替换此设备整份快照。", "Replace this device snapshot.", lang)
                : t("覆盖本机历史前将先创建回滚副本。", "Replace local history after saving a rollback copy.", lang),
          ].join("\n"),
          mode === "replace" ? t("覆盖本机历史", "Replace local history", lang) : t("导入", "Import", lang),
          t("取消", "Cancel", lang), mode !== "merge",
        )
      )
        return;
      const count = await api.importBackupJson(text, mode, externalLabel || undefined);

      onSnapshotChange(await api.getSnapshot());
      setExternalLabel("");
      setNotice(t("已导入天数", "Imported days", lang) + " " + count);
    } catch (e) {
      setNotice(t("导入失败", "Import failed", lang) + " " + String(e));
    }
  };

  const handleExportCSV = async () => {
    const csv = await api.exportSummaryCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `KeyMouseRank-summary-${snapshot.today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("已导出每日统计汇总 CSV");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 820 }}>
      <section className="card">
        <strong>{t("本机统计与数据检查", "Local input & history check", lang)}</strong>
        <p>
          {t(
            "仅比较本机计数变化，可随时暂停。记录天数",
            "Compares only local totals. Pause anytime. Recorded days",
            lang,
          )}{" "}
          {inputDays.length} · {new Set(inputDays.flatMap((d) => Object.keys(d.keys))).size}{" "}
          {t("个键帽", "keycaps", lang)}
        </p>
        <div className="grow-row">
          <InputCheck snapshot={snapshot} lang={lang} />
          <button className="btn" onClick={onFirstWeek}>
            {t("最近 7 天", "Last 7 days", lang)}
          </button>
        </div>
        <div className="grow-row">
          <button className="btn" onClick={() => void check(false)}>
            {t("检查历史与归档", "Check history", lang)}
          </button>
          <button className="btn" onClick={() => void check(true)}>
            {t("重试归档", "Retry archive", lang)}
          </button>
          {snapshot.hasRollback && (
            <button className="btn" onClick={() => void handleImportFile(undefined, true)}>
              {t("预览回滚副本", "Preview rollback", lang)}
            </button>
          )}
          {snapshot.lastSyncAt && (
            <small>
              {t("上次同步", "Last sync", lang)} {snapshot.lastSyncAt}
            </small>
          )}
        </div>
        {snapshot.storageWarning && <p role="alert">{snapshot.storageWarning}</p>}
        {snapshot.syncWarning && <p role="alert">{snapshot.syncWarning}</p>}
      </section>
      <label className="card">
        <input type="checkbox" defaultChecked={localStorage.getItem("weeklyTheme.visible.v1") !== "false"}
          onChange={e => localStorage.setItem("weeklyTheme.visible.v1", String(e.target.checked))} />
        {t("显示小组每周主题与纪念册", "Show weekly group theme and history", lang)}
      </label>
      <FloatingSettings en={lang === "en"} />
      {notice && (
        <div className="card" style={{ padding: 10, fontSize: 13, color: "var(--primary)" }}>
          {notice}
        </div>
      )}

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="row-bar" style={{ flexWrap: "wrap", gap: 8 }}>
          <strong style={{ fontSize: 15 }}>{t("外观、主题与语言（与 macOS 一致）", "Appearance, Theme & Language", lang)}</strong>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <select
              className="select"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                void saveSettings({ language: e.target.value });
              }}
            >
              <option value="system">{t("跟随系统语言", "System Language", lang)}</option>
              <option value="zh-Hans">简体中文</option>
              <option value="en">English</option>
            </select>
            <div className="segmented">
              {APPEARANCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  className={`seg-btn ${appearance === opt.id ? "active" : ""}`}
                  onClick={() => {
                    setAppearance(opt.id);
                    void saveSettings({ appearance: opt.id });
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="theme-grid">
          {MACOS_THEMES.map((item) => {
            const selected = theme === item.id;
            return (
              <button
                key={item.id}
                className={`theme-swatch-card ${selected ? "selected" : ""}`}
                onClick={() => {
                  setTheme(item.id);
                  void saveSettings({ theme: item.id });
                }}
              >
                <div className="row-bar">
                  <strong style={{ fontSize: 13 }}>{item.name}</strong>
                  <div style={{ display: "flex", gap: 4 }}>
                    {item.preview.map((c, idx) => (
                      <span
                        key={idx}
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: "50%",
                          background: c,
                          display: "inline-block",
                        }}
                      />
                    ))}
                  </div>
                </div>
                <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{item.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <strong style={{ fontSize: 15 }}>采集、安全与设备信息</strong>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            checked={snapshot.status === "active"}
            onChange={async (e) => onSnapshotChange(await api.setCollectActivity(e.target.checked))}
          />
          开启全局键鼠只读统计（基于 Win32 Raw Input，不注入钩子、不存原始按键）
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            checked={countsShortcuts}
            onChange={(e) => {
              setCountsShortcuts(e.target.checked);
              void saveSettings({ countsShortcuts: e.target.checked });
            }}
          />
          统计 Windows 常见快捷键组合（仅存本机）
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            checked={autostart}
            onChange={(e) => {
              setAutostart(e.target.checked);
              void saveSettings({ autostart: e.target.checked });
            }}
          />
          开机自动启动并常驻系统托盘
        </label>
        <div style={{ fontSize: 12, color: "var(--text-muted)", background: "var(--surface-muted)", padding: 10, borderRadius: 8 }}>
          隐私与 UIPI 说明：锁屏（Win+L）、休眠与切换用户期间自动暂停统计；受 Windows 安全边界限制，普通权限下不会统计“以管理员身份运行”窗口或 UAC 安全桌面的输入。
        </div>
        <div className="row-bar">
          <label style={{ fontSize: 13 }}>
            本机设备名称（用于双持导出合账）：
            <input
              className="input"
              style={{ width: 220, marginLeft: 8, display: "inline-block" }}
              value={deviceLabel}
              onChange={(e) => setDeviceLabel(e.target.value)}
            />
          </label>
          <button className="btn" onClick={() => void saveSettings()}>
            保存设备名
          </button>
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="row-bar">
            <strong style={{ fontSize: 13 }}>{t("多设备同步目录（M2 自动合账）", "Multi-Device Sync Folder (Auto-Merge)", lang)}</strong>
            {(snapshot.archivedYearsCount ?? 0) > 0 && (
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {t(`冷归档 ${snapshot.archivedYearsCount} 年 / ${snapshot.archivedDayCount} 天`,
                   `Archived ${snapshot.archivedYearsCount}y / ${snapshot.archivedDayCount}d`, lang)}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder={t("输入 OneDrive / Dropbox / NAS 本地同步目录路径", "Enter OneDrive / Dropbox / NAS folder path", lang)}
              value={syncFolder}
              onChange={(e) => setSyncFolder(e.target.value)}
            />
            <button className="btn" onClick={() => void saveSettings({ syncFolder })}>
              {t("保存目录", "Save Folder", lang)}
            </button>
            <button
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await saveSettings({ syncFolder });
                  onSnapshotChange(await api.syncFolderNow());
                  setNotice(t("已完成同步目录写入与跨设备扫描", "Sync folder written & scanned", lang));
                } catch (e) {
                  setNotice(String(e));
                }
              }}
            >
              {t("立即同步", "Sync Now", lang)}
            </button>
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <strong style={{ fontSize: 13 }}>{t("每日轻目标与反内卷护手上限（M5）", "Daily Goal & Hand-Care Cap", lang)}</strong>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", fontSize: 12.5 }}>
            <label>
              {t("轻目标按键：", "Press Goal:", lang)}
              <input
                type="number"
                className="input"
                style={{ width: 96, marginLeft: 6, display: "inline-block" }}
                value={goals.dailyPressGoal}
                onChange={(e) => setGoals({ ...goals, dailyPressGoal: Math.max(1000, Number(e.target.value) || 12000) })}
              />
            </label>
            <label>
              {t("护手上限：", "Hand-Care Cap:", lang)}
              <input
                type="number"
                className="input"
                style={{ width: 96, marginLeft: 6, display: "inline-block" }}
                value={goals.handCarePressCap}
                onChange={(e) => setGoals({ ...goals, handCarePressCap: Math.max(2000, Number(e.target.value) || 25000) })}
              />
            </label>
            <label>
              {t("久坐提醒(分)：", "Break Cap(m):", lang)}
              <input
                type="number"
                className="input"
                style={{ width: 74, marginLeft: 6, display: "inline-block" }}
                value={goals.sedentaryMinutesCap}
                min={15}
                max={180}
                onChange={(e) => setGoals({ ...goals, sedentaryMinutesCap: Math.max(15, Math.min(180, Number(e.target.value) || 50)) })}
              />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <input
                type="checkbox"
                checked={goals.remindersEnabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  const next = { ...goals, remindersEnabled: enabled };
                  setGoals(next);
                  if (enabled && typeof Notification !== "undefined" && Notification.permission === "default") {
                    void Notification.requestPermission();
                  }
                }}
              />
              {t("启用护手通知", "Desktop Alerts", lang)}
            </label>
            <button className="btn" onClick={() => void saveSettings({ goals })}>
              {t("保存目标", "Save Goals", lang)}
            </button>
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }} className="row-bar">
          <div>
            <strong style={{ fontSize: 13 }}>{t("版本与更新", "Version & Updates", lang)} · v{appVersion}</strong>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {updateMsg || t("仅查询版本，不上传设备标识", "Read-only version check. No device identifiers are sent.", lang)}
            </div>
          </div>
          <button
            className="btn"
            disabled={checkingUpdate}
            onClick={async () => {
              setCheckingUpdate(true);
              try {
                const rel = await api.checkUpdates();
                setUpdateMsg(
                  isNewerRelease(rel.tag_name)
                    ? t(`发现新版本 ${rel.tag_name}`, `New release available: ${rel.tag_name}`, lang)
                    : t("当前已是最新版本", "Up to date", lang)
                );
              } catch (e) {
                setUpdateMsg(String(e));
              } finally {
                setCheckingUpdate(false);
              }
            }}
          >
            {checkingUpdate ? t("检查中…", "Checking…", lang) : t("检查更新", "Check Updates", lang)}
          </button>
        </div>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <strong style={{ fontSize: 15 }}>好友榜</strong>
        {friends.workspace.groups.length === 0 ? (
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>尚未加入任何好友小组。</span>
        ) : (
          friends.workspace.groups.map((g) => {
            const isOffline = friends.offlineByGroup[g.membership.id] === true;
            return (
              <div
                key={g.membership.id}
                style={{ padding: 10, background: "var(--surface-muted)", borderRadius: 8, display: "flex", flexDirection: "column", gap: 6 }}
              >
                <div className="row-bar">
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <strong>{g.membership.title}</strong>
                    {g.membership.owner && (
                      <span className="pill" style={{ background: "var(--primary-soft)", color: "var(--primary)", fontSize: 11 }}>
                        群主
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{serviceOriginLabel(g.url)}</span>
                </div>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>昵称：{g.membership.nickname}</span>
                <label style={{ fontSize: 13 }}>
                  <input
                    type="checkbox"
                    disabled={g.pending != null}
                    checked={g.sharing}
                    onChange={(e) => void runFriendsAction(() => api.friendsSetSharing(g.membership.id, e.target.checked))}
                  />{" "}
                  共享每日总量（关闭立即撤回服务端个人记录）
                </label>
                <label style={{ fontSize: 13 }}>
                  <input
                    type="checkbox"
                    disabled={!g.sharing || g.pending != null}
                    checked={g.sharing && g.sharePlatform === true}
                    onChange={(e) => void runFriendsAction(() => api.friendsSetSharePlatform(g.membership.id, e.target.checked))}
                  />{" "}
                  在好友榜展示设备平台（Windows）
                </label>
                {g.pending != null && (
                  <span style={{ fontSize: 12, color: "#ea580c" }}>待同步移除。联网后会自动重试。</span>
                )}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
                  <button
                    className="btn btn-danger"
                    disabled={g.pending === "leave"}
                    onClick={() => setLeavingGroup(g)}
                  >
                    {g.membership.owner ? "解散 / 退出…" : "退出小组…"}
                  </button>
                  {(g.pending === "leave" || isOffline) && (
                    <button
                      className="btn btn-danger"
                      onClick={() => setForceRemovingGroup(g)}
                    >
                      仅从本机移除…
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="row-bar">
            <span style={{ fontSize: 13, fontWeight: 600 }}>新小组服务模式</span>
            <div className="segmented">
              <button
                className={`seg-btn ${serviceMode === "official" ? "active" : ""}`}
                onClick={() => {
                  setServiceMode("official");
                  setDiagnostic(null);
                  void saveSettings({ serviceMode: "official", customEndpoint: OFFICIAL_FRIENDS_ENDPOINT });
                }}
              >
                官方托管
              </button>
              <button
                className={`seg-btn ${serviceMode === "custom" ? "active" : ""}`}
                onClick={() => {
                  setServiceMode("custom");
                  setDiagnostic(null);
                  void saveSettings({ serviceMode: "custom", customEndpoint: customEndpoint.trim() });
                }}
              >
                自定义 / 自建
              </button>
            </div>
          </div>

          {serviceMode === "official" ? (
            <div className="row-bar">
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>默认直连官方托管服务（{OFFICIAL_FRIENDS_ENDPOINT}）。</span>
              <button
                className="btn"
                disabled={testingConnection}
                onClick={async () => {
                  setTestingConnection(true);
                  setDiagnostic(await api.friendsTestConnection(OFFICIAL_FRIENDS_ENDPOINT));
                  setTestingConnection(false);
                }}
              >
                {testingConnection ? "测试中…" : "测试连接"}
              </button>
            </div>
          ) : (
            <>
              <div className="row-bar">
                <input
                  className="input"
                  placeholder={`默认好友榜服务地址（如 ${OFFICIAL_FRIENDS_ENDPOINT}）`}
                  value={customEndpoint}
                  onChange={(e) => setCustomEndpoint(e.target.value)}
                />
                <button
                  className="btn"
                  disabled={testingConnection || !customEndpoint.trim()}
                  onClick={async () => {
                    setTestingConnection(true);
                    setDiagnostic(await api.friendsTestConnection(customEndpoint.trim()));
                    setTestingConnection(false);
                  }}
                >
                  {testingConnection ? "测试中…" : "测试连接"}
                </button>
                <button className="btn" onClick={() => void saveSettings({ serviceMode: "custom", customEndpoint: customEndpoint.trim() })}>
                  保存地址
                </button>
              </div>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                加入小组前填写好友榜服务地址。远程服务要求 HTTPS，本地联调填写 http://127.0.0.1:8765。
              </span>
            </>
          )}

          {diagnostic && (
            <div style={{ fontSize: 12, color: diagnostic.ok ? "#16a34a" : "#ea580c" }}>
              {diagnostic.ok ? "✓ " : "⚠ "}
              {diagnostic.message}
            </div>
          )}
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>逐键和快捷键次数仅保存在本机。</span>
          {friendsErr && <span style={{ fontSize: 12, color: "#dc2626" }}>{friendsErr}</span>}
          {friends.notice && <span style={{ fontSize: 12, color: "#ea580c" }}>{friends.notice}</span>}
        </div>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <strong style={{ fontSize: 15 }}>数据备份、双持多设备合账与导出</strong>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={handleExportBackup}>
            导出本机备份 (JSON v2)
          </button>
          <button className="btn" onClick={handleExportCSV}>
            导出每日汇总 (CSV)
          </button>
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <strong style={{ fontSize: 13 }}>导入其他设备 / 历史备份</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <select
              className="select"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as BackupImportMode)}
            >
              <option value="externalDevice">作为其他设备叠加合账（推荐 Mac+Win 双持）</option>
              <option value="merge">单设备合并（冲突保留本机）</option>
              <option value="replace">完全覆盖本机记录</option>
            </select>
            {importMode === "externalDevice" && (
              <input
                className="input"
                style={{ width: 180 }}
                placeholder="设备备注名（如 家里 Mac）"
                value={externalLabel}
                onChange={(e) => setExternalLabel(e.target.value)}
              />
            )}
            <label className="btn" style={{ cursor: "pointer" }}>
              选择备份 JSON 导入…
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: "none" }}
                onChange={(e) => {
                  void handleImportFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            合账数据仅用于本机历史、热力图与年度报告展示，绝不混入好友榜或挑战上报。
          </span>
        </div>

        {snapshot.externalDevices.length > 0 && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
            <strong style={{ fontSize: 13 }}>已合账的外部设备</strong>
            {snapshot.externalDevices.map((ext) => (
              <div key={ext.deviceId} className="row-bar" style={{ padding: 8, background: "var(--surface-muted)", borderRadius: 8, fontSize: 13 }}>
                <span>
                  {ext.label}
                  {ext.platform && <span className={`badge-platform ${ext.platform === "macos" ? "mac" : "win"}`}>{ext.platform}</span>}
                  {" · "}{ext.dayCount} 天 · {ext.totalPresses.toLocaleString()} 键
                </span>
                <button
                  className="btn btn-danger"
                  onClick={async () => {
                    if(!await confirmAction(t("只移除本机展示，目录同步可能再次导入。","Remove from this view? Folder sync can import this device again.",lang), t("移除合账","Remove device",lang), t("取消","Cancel",lang)))return;
                    await api.removeExternalDevice(ext.deviceId);
                    onSnapshotChange(await api.getSnapshot());
                    setNotice(`已移除外部设备「${ext.label}」的合账数据`);
                  }}
                >
                  移除合账
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}>
          <button className="btn btn-danger" onClick={async () => {
            if (!await confirmAction(
              t("将清除本机历史、归档、回滚副本、成就进度、伙伴装扮和往期计划。本周进度归零，保留快捷键收藏、本周选择、外部设备与导出文件。",
                "This removes local history, archives, rollback copies, achievement progress, companion outfits and past plans. This week’s progress resets. Favorites, current choices, external devices and exported files stay.",
                lang),
              t("清除本机历史", "Clear local history", lang), t("取消", "Cancel", lang),
            )) return;
            try {
              onSnapshotChange(await api.clearLocalHistory());
              clearProgress(snapshot.today);
              clearJourneyPreferences();
              clearActions();
              localStorage.removeItem("buddy.v1");
              localStorage.removeItem("buddy.visible.v1");
              localStorage.removeItem("buddy.only.v1");
            } catch (e) {
              setNotice(String(e));
              return;
            }
            setNotice(t("已清除本机历史记录", "Local history cleared", lang));
          }}>{t("清除本机历史记录…", "Clear local history…", lang)}</button>
        </div>
      </div>

      {leavingGroup && (
        <TaskDialog label="退出或解散小组" cancel={()=>setLeavingGroup(null)}>
            <strong>{leavingGroup.membership.owner ? "解散或退出小组？" : "退出小组？"}</strong>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6 }}>
              {leavingGroup.membership.owner
                ? `若「${leavingGroup.membership.title}」还有其他成员，建议先去「好友榜 → 管理」转让群主后再退出；直接解散将移除全部成员权限与组内榜单。`
                : `你从「${leavingGroup.membership.title}」退出后，服务端榜单记录会被移除，本机个人历史继续保留。`}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>

              <button
                className="btn btn-danger"
                onClick={() => {
                  const id = leavingGroup.membership.id;
                  setLeavingGroup(null);
                  void runFriendsAction(() => api.friendsLeaveGroup(id));
                }}
              >
                {leavingGroup.membership.owner ? "直接解散小组" : "确认退出"}
              </button>
              <button data-safe className="btn" onClick={() => setLeavingGroup(null)}>
                取消
              </button>
            </div>
        </TaskDialog>
      )}

      {forceRemovingGroup && (
        <TaskDialog label="移除本机小组" cancel={()=>setForceRemovingGroup(null)}>
            <strong>仅从本机移除小组？</strong>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6 }}>
              将清除本机对「{forceRemovingGroup.membership.title}」的连接与本地缓存，服务端小组与成员记录不受影响；本机个人历史数据继续保留。
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>

              <button
                className="btn btn-danger"
                onClick={() => {
                  const id = forceRemovingGroup.membership.id;
                  setForceRemovingGroup(null);
                  void runFriendsAction(() => api.friendsForceRemoveGroup(id));
                }}
              >
                仅从本机移除
              </button>
              <button data-safe className="btn" onClick={() => setForceRemovingGroup(null)}>
                取消
              </button>
            </div>
        </TaskDialog>
      )}
    </div>
  );
}
