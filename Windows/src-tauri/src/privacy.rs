//! Only aggregates cross this boundary. No events, paths, window titles or coordinates
//! are part of the encrypted document, general activity file, backups or friend payloads.
use crate::keymap::{is_non_primary_key, UNKNOWN_KEY};
use crate::model::MouseButton;
use crate::time_util::{beijing_now, is_valid_day_key, today_key};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::BTreeMap;
use uuid::Uuid;

#[cfg(all(windows, not(test)))]
#[path = "win_vault.rs"]
mod vault;
#[cfg(all(windows, not(test)))]
use vault::Vault;
#[cfg(any(not(windows), test))]
#[derive(Default)]
struct Vault {
    rotation: Option<crate::rotation::Preferences>,
    #[cfg(test)]
    parts: Map<Rows>,
    favorites: u8,
    #[cfg(test)]
    reject_writes: bool,
}
#[cfg(any(not(windows), test))]
impl Vault {
    fn rotation(&self) -> Result<Option<crate::rotation::Preferences>, String> {
        Ok(self.rotation.clone())
    }
    fn save_rotation(&mut self, expected:Option<&str>, prefs: &crate::rotation::Preferences) -> Result<(), String> {
        #[cfg(test)]
        if self.reject_writes { return Err(FAILED.into()); }
        if self.rotation.as_ref().map(|p|p.revision.as_str())!=expected {return Err(FAILED.into())}
        self.rotation = Some(prefs.clone());
        Ok(())
    }
    fn clear_rotation(&mut self) -> Result<(), String> {
        #[cfg(test)]
        if self.reject_writes { return Err(FAILED.into()); }
        self.rotation = Some(crate::rotation::Preferences::empty_after_wipe());
        Ok(())
    }
    fn favorites(&self) -> u8 {
        self.favorites
    }
    fn save_favorites(&mut self, mask: u8) -> Result<(), String> {
        #[cfg(test)]
        if self.reject_writes {
            return Err(FAILED.into());
        }
        self.favorites = mask;
        Ok(())
    }
    fn open(initial: Ledger) -> Result<(Self, Ledger), String> {
        // No emulation of protected persistence in production on another platform.
        if !cfg!(test) {
            return Err(FAILED.into());
        }
        initial.verify()?;
        Ok((Self::default(), initial))
    }
    fn read_part(&self, _: &str, _part: &HistoryPart) -> Result<Rows, String> {
        #[cfg(test)]
        if let Some(rows) = self.parts.get(&_part.id) {
            return Ok(rows.clone());
        }
        Err(FAILED.into())
    }
    fn save(&mut self, data: &mut Ledger, _clean: bool, _reset: bool) -> Result<(), String> {
        #[cfg(test)]
        if self.reject_writes {
            return Err(FAILED.into());
        }
        data.verify()
    }
    fn save_hot(&mut self, data: &Ledger) -> Result<(), String> {
        self.save(&mut data.clone(), false, false)
    }
    fn read(&self) -> Result<Ledger, String> {
        Err(FAILED.into())
    }
    fn check(&self) -> Result<(), String> {
        if cfg!(test) {
            Ok(())
        } else {
            Err(FAILED.into())
        }
    }
    fn overlaps(&self, _: &std::path::Path) -> bool {
        false
    }
    fn rebuild(_: &Ledger) -> Result<Self, String> {
        Err(FAILED.into())
    }
    fn recover() -> Result<(Self, Ledger), String> {
        Err(FAILED.into())
    }
}

const FAILED: &str = "本次已停止，隐私保护区无法核验或保存。请检查权限和可用空间后重试。";
const STALE: &str = "范围或状态已变化，未提交。请重新核对。";
const CONFIRM: &str = "请先核对并确认影响范围。";
#[path = "task_clock.rs"]
mod task_clock;
use task_clock::TaskReceipt;

type Map<T> = BTreeMap<String, T>;
fn id() -> String {
    Uuid::new_v4().to_string()
}

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct Identity {
    pub install: String,
    pub evidence: String,
    pub name: String,
}

#[derive(Default, Serialize, Deserialize, Clone)]
struct Row {
    keys: u64,
    left: u64,
    right: u64,
    middle: u64,
    meters: f64,
    notches: u64,
    scroll: f64,
    focus: Option<u64>,
    active: Option<u64>,
    key_counts: Map<u64>,
    shortcuts: Map<u64>,
    covered: Option<u64>,
    partial: bool,
}

#[derive(Serialize, Deserialize, Clone)]
struct App {
    identity: Identity,
    mode: u8,
    short: bool,
    category: String,
    star: bool,
    rows: Map<Row>,
    distinct: std::collections::BTreeSet<String>,
}

impl App {
    fn new(identity: Identity) -> Self {
        Self {
            identity,
            mode: 2,
            short: false,
            category: String::new(),
            star: false,
            rows: Map::new(),
            distinct: Default::default(),
        }
    }
    fn retain(&self) -> bool {
        !self.rows.is_empty() || self.mode != 2 || !self.category.is_empty() || self.star
    }
}

type Rows = Map<Map<Row>>;

#[derive(Clone, Serialize, Deserialize)]
struct HistoryPart {
    id: String,
    bytes: u64,
    counts: Map<usize>,
}

#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Ledger {
    version: u32,
    collect: bool,
    global_short: bool,
    enabled: bool,
    app_paused: bool,
    duration: bool,
    logging: bool,
    compact: bool,
    hotkey: bool,
    paused_until: Option<i64>,
    recovery: bool,
    reset: bool,
    conflict: Option<String>,
    wiping: Option<bool>,
    wipe_receipt: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    task_draft: Option<TaskReceipt>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    task_history: std::sync::Arc<Vec<TaskReceipt>>,
    apps: Map<App>,
    changes: Map<Map<u64>>,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    archives: Map<HistoryPart>,
    // A hint only. Recheck evidence on every hit. Never serialize or grant
    // access from a remembered id after replacement, pruning or revocation.
    #[serde(skip)]
    last_row: Option<String>,
}

impl Ledger {
    fn initial(collect: bool, global_short: bool) -> Self {
        Self {
            version: 1,
            collect,
            global_short,
            hotkey: true,
            ..Self::default()
        }
    }
    fn verify(&self) -> Result<(), String> {
        let mut evidence = std::collections::BTreeSet::new();
        let mut part_ids = std::collections::BTreeSet::new();
        if self.version != 1
            || self
                .conflict
                .as_ref()
                .is_some_and(|id| self.apps.get(id).is_none_or(|a| a.mode != 0))
            || self.changes.iter().any(|(day, kinds)| {
                !is_valid_day_key(day)
                    || kinds.iter().any(|(k, n)| {
                        *n == 0
                            || !matches!(
                                k.as_str(),
                                "enable"
                                    | "disable"
                                    | "exclude"
                                    | "release"
                                    | "rule"
                                    | "globalShort"
                            )
                    })
            })
            || self.duration && !self.enabled
            || self.archives.iter().any(|(month, part)| {
                !is_valid_day_key(&format!("{month}-01"))
                    || Uuid::parse_str(&part.id).is_err()
                    || !part_ids.insert(&part.id)
                    || part.bytes < 28
                    || part.counts.is_empty()
                    || part
                        .counts
                        .iter()
                        .any(|(k, n)| !self.apps.contains_key(k) || !(1..=31).contains(n))
            })
            || self.apps.iter().any(|(k, a)| {
                Uuid::parse_str(k).is_err()
                    || a.identity.evidence.is_empty()
                    || !evidence.insert(&a.identity.evidence)
                    || a.identity.install.is_empty()
                    || a.mode > 3
                    || (a.mode == 3 && !self.enabled)
                    || (a.short && (a.mode != 3 || !self.global_short))
                    || a.rows.iter().any(|(d, r)| {
                        !is_valid_day_key(d)
                            || self.archives.contains_key(&d[..7])
                            || r.active.is_some() != r.focus.is_some()
                            || r.active > r.focus
                            || !r.meters.is_finite()
                            || r.meters < 0.0
                            || !r.scroll.is_finite()
                            || r.scroll < 0.0
                            || r.covered.unwrap_or(0) > r.keys
                            || r.key_counts
                                .values()
                                .try_fold(0u64, |s, n| s.checked_add(*n))
                                .is_none_or(|n| n > r.keys)
                            || r.shortcuts
                                .values()
                                .try_fold(0u64, |s, n| s.checked_add(*n))
                                .is_none_or(|n| n > r.covered.unwrap_or(0))
                    })
            })
        {
            return Err(FAILED.into());
        }
        Ok(())
    }
    fn restrict(&mut self) {
        self.duration = false;
        for a in self.apps.values_mut() {
            if a.mode == 3 {
                a.mode = 2;
            }
            a.short = false;
        }
    }
    fn uncertain(&mut self) {
        if let Some(item) = &mut self.task_draft { item.interrupted = true; }
        self.recovery = true;
        self.enabled = false;
        self.logging = false;
        self.global_short = false;
        self.restrict();
    }
    fn find(&self, i: &Identity) -> Option<&str> {
        if let Some(k) = &self.last_row {
            if self.apps.get(k).is_some_and(|a| a.identity.evidence == i.evidence) {
                return Some(k);
            }
        }
        self.apps
            .iter()
            .find(|(_, a)| a.identity.evidence == i.evidence)
            .map(|(k, _)| k.as_str())
    }
    fn has_exclusions(&self) -> bool {
        self.apps.values().any(|a| a.mode == 0)
    }
    fn mode(&self, i: &Identity) -> u8 {
        self.find(i).map_or(2, |k| self.apps[k].mode)
    }
    fn ensure(&mut self, i: &Identity) -> String {
        if let Some(k) = self.find(i) {
            return k.to_owned();
        }
        let k = id();
        self.apps.insert(k.clone(), App::new(i.clone()));
        k
    }
    fn row(&mut self, i: &Identity, day: &str, partial: bool) -> (&mut Row, bool, bool) {
        let k = self.ensure(i);
        if self.last_row.as_ref() != Some(&k) { self.last_row = Some(k.clone()); }
        let app = self.apps.get_mut(&k).unwrap();
        let row = app.rows.entry(day.to_owned()).or_default();
        row.partial |= partial;
        (row, app.mode == 3, app.short && self.global_short)
    }
    fn historical_counts(&self) -> Map<usize> {
        let mut out = Map::new();
        for part in self.archives.values() {
            for (k, n) in &part.counts {
                *out.entry(k.clone()).or_default() += n;
            }
        }
        out
    }
    fn prune(&mut self) {
        let counts = self.historical_counts();
        self.apps
            .retain(|k, a| a.retain() || counts.contains_key(k));
    }
    // A completed month is immutable. New files must be durable before their
    // random names can enter a new authenticated manifest.
    #[cfg(any(windows, test))]
    fn pack(
        &mut self,
        cutoff: &str,
        mut write: impl FnMut(&str, &str, &Rows) -> Result<u64, String>,
    ) -> Result<(), String> {
        let mut past = Map::<Rows>::new();
        for (k, a) in &mut self.apps {
            let hot = a.rows.split_off(cutoff);
            for (d, row) in std::mem::replace(&mut a.rows, hot) {
                past.entry(d.get(..7).ok_or(FAILED)?.to_owned())
                    .or_default()
                    .entry(k.clone())
                    .or_default()
                    .insert(d, row);
            }
        }
        for (month, rows) in past {
            if self.archives.contains_key(&month) {
                return Err(FAILED.into());
            }
            let name = id();
            let bytes = write(&month, &name, &rows)?;
            let counts = rows.iter().map(|(k, r)| (k.clone(), r.len())).collect();
            self.archives.insert(
                month,
                HistoryPart {
                    id: name,
                    bytes,
                    counts,
                },
            );
        }
        Ok(())
    }
    fn expand(
        &mut self,
        from: &str,
        to: &str,
        target: Option<&str>,
        mut read: impl FnMut(&str, &HistoryPart) -> Result<Rows, String>,
    ) -> Result<(), String> {
        let parts: Vec<_> = self
            .archives
            .iter()
            .filter(|(m, p)| {
                m.as_str() >= from
                    && m.as_str() <= to
                    && target.is_none_or(|k| p.counts.contains_key(k))
            })
            .map(|(m, _)| m.clone())
            .collect();
        if parts.is_empty() {
            return Ok(());
        }
        for month in parts {
            let part = self.archives.get(&month).ok_or(FAILED)?;
            let rows = read(&month, part)?;
            if rows.len() != part.counts.len() {
                return Err(FAILED.into());
            }
            for (k, days) in rows {
                let app = self.apps.get_mut(&k).ok_or(FAILED)?;
                if part.counts.get(&k) != Some(&days.len())
                    || days
                        .keys()
                        .any(|d| d.get(..7) != Some(month.as_str()) || app.rows.contains_key(d))
                {
                    return Err(FAILED.into());
                }
                app.rows.extend(days);
            }
            self.archives.remove(&month);
        }
        self.verify()
    }
}

// Session-only sampling. Never store the opening/closing instant or an event list.
struct Segment {
    who: Identity,
    last: i64,
    start: i64,
    active: bool,
}
#[derive(PartialEq)]
struct Selection {
    target: String,
    from: String,
    to: String,
    kind: String,
}
impl Selection {
    fn parse(req: &Value, ledger: &Ledger) -> Result<Self, String> {
        let read = |k: &str| req[k].as_str().map(str::to_owned).ok_or(STALE);
        let s = Self {
            target: read("id")?,
            from: read("from")?,
            to: read("to")?,
            kind: read("type")?,
        };
        if !is_valid_day_key(&s.from)
            || !is_valid_day_key(&s.to)
            || s.from > s.to
            || s.to > today_key()
            || !matches!(s.kind.as_str(), "rows" | "keys" | "short")
            || (s.target != "*" && !ledger.apps.contains_key(&s.target))
        {
            return Err(STALE.into());
        }
        Ok(s)
    }
    fn hit(&self, id: &str, d: &str, r: &Row) -> bool {
        (self.target == "*" || self.target == id)
            && (self.from.as_str()..=self.to.as_str()).contains(&d)
            && match self.kind.as_str() {
                "keys" => !r.key_counts.is_empty() || r.covered.is_some(),
                "short" => r.covered.is_some(),
                _ => true,
            }
    }
    fn fingerprint(&self, data: &Ledger) -> (usize, usize, Vec<u8>) {
        use ring::digest::{Context, SHA256};
        let mut ctx = Context::new(&SHA256);
        let (mut count, mut apps) = (0, 0);
        for (k, a) in &data.apps {
            let before = count;
            for (d, r) in &a.rows {
                if self.hit(k, d, r) {
                    count += 1;
                    let b = match self.kind.as_str() {
                        "keys" => serde_json::to_vec(&(&r.key_counts, &r.shortcuts, r.covered)),
                        "short" => serde_json::to_vec(&(&r.shortcuts, r.covered)),
                        _ => serde_json::to_vec(r),
                    };
                    ctx.update(k.as_bytes());
                    ctx.update(d.as_bytes());
                    ctx.update(&b.unwrap_or_default());
                }
            }
            if count > before {
                apps += 1;
            }
        }
        (count, apps, ctx.finish().as_ref().to_vec())
    }
}

pub(crate) struct Privacy {
    vault: Option<Vault>,
    pending: Option<std::thread::JoinHandle<(Vault, Result<(), String>)>>,
    data: Ledger,
    pub revision: u64,
    pub boundary: u64,
    pub hidden: bool,
    show_pause: bool,
    sensitive: bool,
    locked: bool,
    paused_storage: bool,
    closed: bool,
    stop_unsaved: bool,
    dirty: bool,
    // Session only. None means unchecked, Some(false) means data changed since the check.
    checked: Option<bool>,
    updated: bool,
    gap: bool,
    attribution_gap: bool,
    task_anchor: Option<std::time::Instant>,
    task_own_window: bool,
    task_move_ready: bool,
    task_favorites: u8,
    day: String,
    foreground: Option<Identity>,
    target: Option<Identity>,
    segment: Option<Segment>,
    candidates: Map<Identity>,
    preview: Option<(Selection, String, Vec<u8>)>,
    aliases: Map<String>,
    conflict_candidate: Option<Identity>,
}

impl Privacy {
    pub fn load(collect: bool, global_short: bool) -> Self {
        let (vault, data) = match Vault::open(Ledger::initial(collect, global_short)) {
            Ok((v, d)) => (Some(v), d),
            Err(_) => (None, Ledger::initial(false, false)),
        };
        Self {
            task_favorites: vault.as_ref().map_or(0, Vault::favorites),
            paused_storage: vault.is_none(),
            pending: None,
            vault,
            data,
            revision: 1,
            boundary: 0,
            hidden: false,
            show_pause: false,
            sensitive: false,
            locked: false,
            closed: false,
            stop_unsaved: false,
            dirty: false,
            checked: None,
            updated: false,
            gap: true,
            attribution_gap: false,
            task_anchor: None,
            task_own_window: false,
            task_move_ready: false,
            day: today_key(),
            foreground: None,
            target: None,
            segment: None,
            candidates: Map::new(),
            preview: None,
            aliases: Map::new(),
            conflict_candidate: None,
        }
    }
    pub fn overlaps(&mut self, path: &std::path::Path) -> bool {
        self.settle().is_err() || self.vault.as_ref().is_none_or(|v| v.overlaps(path))
    }
    pub fn settings(&self) -> (bool, bool) {
        (
            self.data.collect,
            self.data.global_short && !self.paused_storage,
        )
    }
    pub fn hotkey(&self) -> bool {
        self.data.hotkey
    }
    pub fn concealed(&self) -> bool {
        self.hidden || self.locked
    }
    pub fn needs_identity(&self) -> bool {
        !self.blocked() && (self.app_active() || self.data.has_exclusions())
    }
    pub fn needs_time(&self) -> bool {
        !self.blocked() && self.app_active() && self.data.duration
    }
    fn app_active(&self) -> bool {
        self.data.enabled && !self.data.app_paused
    }
    // A temporary verification stop is not a request to clear or rebase scores.
    pub fn needs_score_review(&self) -> bool {
        self.paused_storage || self.data.recovery || self.data.wiping == Some(true)
    }
    pub fn can_send(&self) -> bool {
        !self.closed
            && !self.locked
            && !self.needs_score_review()
            && self.data.conflict.is_none()
            && !self.data.reset
            && self.data.wiping.is_none()
    }
    pub(crate) fn weekly_unavailable(&self) -> bool {
        self.hidden || self.locked || self.data.wiping.is_some()
    }
    pub fn blocked(&self) -> bool {
        self.closed
            || self.locked
            || self.paused_storage
            || self.sensitive
            || self.show_pause
            || self.data.recovery
            || self.data.reset
            || self.data.wiping.is_some()
            || self.data.conflict.is_some()
            || !self.data.collect
            || self.data.paused_until.is_some()
    }
    pub fn fault(&self, unavailable: bool) -> &'static str {
        if self.locked {
            "locked"
        } else if self.paused_storage {
            "storage"
        } else if self.data.wiping.is_some() {
            "recovery"
        } else if self.data.conflict.is_some() {
            "identity"
        } else if self.data.reset {
            "reset"
        } else if self.data.recovery {
            "recovery"
        } else if unavailable {
            "permission"
        } else {
            ""
        }
    }
    pub fn take_update(&mut self) -> bool {
        std::mem::take(&mut self.updated)
    }
    pub fn global_time_available(&self) -> bool {
        !self.data.has_exclusions() || self.foreground.is_some()
    }
    fn mark_dirty(&mut self) {
        self.dirty = true;
        if self.checked.is_some() {
            self.checked = Some(false);
        }
    }
    pub fn changed(&mut self) {
        if self.blocked() || self.hidden { self.interrupt_task(); }
        self.data.last_row = None;
        #[cfg(windows)]
        crate::win_identity::invalidate();
        self.checked = None;
        self.revision += 1;
        self.cut();
        self.preview = None;
        self.aliases.clear();
        self.gap = true;
        self.segment = None;
    }
    pub fn cut(&mut self) {
        self.boundary += 1;
        self.target = None;
        self.foreground = None;
    }
    fn failed(&mut self) {
        self.task_favorites = 0;
        self.task_anchor = None;
        self.paused_storage = true;
        self.changed();
        self.candidates.clear();
        self.data.uncertain();
        self.dirty = false;
    }
    // Only the writer owns the vault while a snapshot is being saved.
    // It never takes the engine lock and cannot replace newer in-memory counts.
    fn settle(&mut self) -> Result<(), String> {
        let Some(job) = self.pending.take() else { return Ok(()) };
        if let Ok((vault, result)) = job.join() {
            self.vault = Some(vault);
            if result.is_ok() { return Ok(()); }
        }
        self.failed();
        Err(FAILED.into())
    }
    pub fn poll_write(&mut self) -> Result<(), String> {
        if self.pending.as_ref().is_some_and(|job| job.is_finished()) {
            self.settle()?;
        }
        Ok(())
    }
    pub fn schedule_flush(&mut self) -> Result<(), String> {
        self.checkpoint_task(std::time::Instant::now());
        self.poll_write()?;
        if self.pending.is_some() || !self.dirty { return Ok(()) }
        if self.paused_storage || self.locked || self.closed { return Err(FAILED.into()); }
        let yesterday = crate::time_util::beijing_day_key(beijing_now() - chrono::Duration::days(1));
        if self.data.apps.values().any(|a| a.rows.keys().any(|d| d.as_str() < &yesterday[..7])) {
            return self.flush();
        }
        self.data.prune();
        let Some(mut vault) = self.vault.take() else { self.failed(); return Err(FAILED.into()) };
        let snapshot = self.data.clone();
        let job = std::thread::Builder::new().name("private-aggregates".into()).spawn(move || {
            let result = vault.save_hot(&snapshot);
            (vault, result)
        });
        match job {
            Ok(handle) => { self.pending = Some(handle); self.dirty = false; Ok(()) }
            Err(_) => { self.failed(); Err(FAILED.into()) }
        }
    }
    fn persist(&mut self, clean: bool, reset: bool) -> Result<(), String> {
        self.settle()?;
        if self.paused_storage || self.locked || self.closed {
            return Err(FAILED.into());
        }
        self.data.prune();
        if self
            .vault
            .as_mut()
            .ok_or(FAILED)?
            .save(&mut self.data, clean, reset)
            .is_err()
        {
            self.failed();
            return Err(FAILED.into());
        }
        self.dirty = false;
        Ok(())
    }
    pub fn flush(&mut self) -> Result<(), String> {
        self.settle()?;
        if self.dirty {
            self.persist(false, false)?;
        }
        Ok(())
    }
    // A failed withdrawal write must not let a previous grant survive reboot.
    pub fn unsaved_stop(&mut self) {
        self.stop_unsaved = true;
    }
    pub fn shutdown(&mut self, clean: bool) {
        self.interrupt_task();
        let _ = self.settle();
        if !self.closed
            && clean
            && !self.stop_unsaved
            && self.data.wiping.is_none()
            && !self.paused_storage
            && !self.locked
        {
            let _ = self.persist(true, false);
        }
        self.closed = true;
        self.changed();
    }
    pub fn session(&mut self, lock: bool) {
        if self.locked == lock {
            return;
        }
        self.interrupt_task();
        self.changed();
        self.candidates.clear();
        self.conflict_candidate = None;
        self.sensitive = false;
        if lock {
            let _ = self.flush();
            self.locked = true;
            #[cfg(not(test))]
            {
                self.data = Ledger::initial(false, false);
                self.task_favorites = 0;
            }
        } else {
            self.locked = false;
            if !cfg!(test) {
                match self
                    .vault
                    .as_ref()
                    .ok_or(FAILED.to_owned())
                    .and_then(|v| v.read())
                {
                    Ok(d) => {
                        self.data = d;
                        self.task_favorites = self.vault.as_ref().map_or(0, Vault::favorites);
                    },
                    Err(_) => self.failed(),
                }
            }
        }
    }
    pub fn expire(&mut self, now: i64) -> bool {
        if self.data.paused_until.is_some_and(|t| now >= t) {
            self.data.paused_until = None;
            self.changed();
            let _ = self.persist(false, false);
            return true;
        }
        false
    }
    pub fn collect(&mut self, enabled: bool) -> Result<(), String> {
        if self.paused_storage || self.locked || self.closed {
            return Err(FAILED.into());
        }
        if enabled
            && (self.data.recovery
                || self.data.reset
                || self.data.conflict.is_some()
                || self.data.wiping.is_some())
        {
            return Err(CONFIRM.into());
        }
        self.data.collect = enabled;
        if enabled {
            self.data.paused_until = None;
        }
        self.changed();
        self.persist(false, false)
    }
    pub fn timed(&self) -> bool {
        self.data.paused_until.is_some()
    }
    pub fn wipe_pending(&self) -> Option<bool> {
        self.data.wiping
    }
    pub(crate) fn local_review_blocked(&self) -> bool {
        self.closed || self.concealed() || self.sensitive || self.data.wipe_receipt.is_some()
            || !self.fault(false).is_empty()
    }
    pub(crate) fn rotation(&self) -> Result<Option<crate::rotation::Preferences>, String> {
        self.vault.as_ref().ok_or(FAILED)?.rotation()
    }
    pub(crate) fn verify_rotation(&mut self, expected:&str)->bool {
        self.settle().is_ok() && self.rotation().is_ok_and(|value|value.is_some_and(|v|v.revision==expected))
    }
    pub(crate) fn save_rotation(&mut self, expected:Option<&str>, prefs: &crate::rotation::Preferences) -> Result<(), String> {
        self.settle()?;
        if self.local_review_blocked() {return Err(FAILED.into())}
        self.vault.as_mut().ok_or(FAILED)?.save_rotation(expected,prefs)
    }
    pub fn begin_wipe(&mut self, extended: bool) -> Result<(), String> {
        if self.hidden || self.data.wiping.is_some_and(|v| v != extended) {
            return Err(STALE.into());
        }
        self.data.wiping = Some(extended);
        self.changed();
        self.persist(false, false)
    }
    pub fn finish_wipe(&mut self) -> Result<(), String> {
        self.settle()?;
        self.vault.as_mut().ok_or(FAILED)?.clear_rotation()?;
        self.vault.as_mut().ok_or(FAILED)?.save_favorites(0)?;
        self.task_favorites = 0;
        self.data.wipe_receipt = Some(id());
        self.data.restrict();
        for a in self.data.apps.values_mut() {
            a.rows.clear();
        }
        self.data.archives.clear();
        self.data.changes.clear();
        self.data.task_draft = None;
        self.data.task_history = Default::default();
        self.data.wiping = None;
        self.changed();
        self.persist(false, false)
    }
    // Input gate runs with the same engine lock as all downstream counters. A
    // missing receiver can never inherit the preceding foreground identity.
    fn history(&mut self, from: &str, to: &str, target: Option<&str>) -> Result<Ledger, String> {
        if !self.data.archives.keys().any(|m| m.as_str() >= from && m.as_str() <= to) {
            self.poll_write()?;
            return Ok(self.data.clone());
        }
        self.settle()?;
        let mut view = self.data.clone();
        let vault = self.vault.as_ref().ok_or(FAILED)?;
        if view
            .expand(from, to, target, |m, p| vault.read_part(m, p))
            .is_err()
        {
            self.failed();
            return Err(FAILED.into());
        }
        Ok(view)
    }
    // If the clock moves backwards, reopen that partition before adding to a day.
    fn ensure_day(&mut self, day: &str) -> bool {
        let Some(month) = day.get(..7) else {
            return false;
        };
        if self.data.archives.contains_key(month) {
            let Ok(view) = self.history(month, month, None) else {
                return false;
            };
            self.data = view;
            self.mark_dirty();
        }
        true
    }
    // Expire stale confirmations even when the day changes without input.
    // The prior timing segment remains available for the midnight split.
    pub fn advance_day(&mut self, day: &str) {
        if self.day != day {
            #[cfg(windows)]
            crate::win_identity::invalidate();
            self.day = day.into();
            self.checked = None;
            self.revision += 1;
            self.preview = None;
            self.aliases.clear();
            self.cut();
            self.gap = self.blocked() || !self.app_active();
            self.attribution_gap = false;
        }
    }
    pub fn route(
        &mut self,
        fg: Option<Identity>,
        receiver: Option<Identity>,
        seconds: i64,
        day: &str,
    ) -> bool {
        self.advance_day(day);
        if self.poll_write().is_err() || self.blocked() {
            self.cut();
            return false;
        }
        if !self.needs_identity() {
            return true;
        }
        if !self.ensure_day(day) {
            return false;
        }
        // Unknown attribution affects coverage, not the routing decision. Do
        // this once per day and never create history for the missing input.
        if self.app_active() && !self.attribution_gap && (fg.is_none() || receiver.is_none()) {
            self.attribution_gap = true;
            self.gap = true;
            let mut changed = false;
            for app in self.data.apps.values_mut() {
                if let Some(row) = app.rows.get_mut(day) {
                    changed |= !row.partial;
                    row.partial = true;
                }
            }
            if changed {
                self.mark_dirty();
            }
        }
        if self.foreground != fg || self.target != receiver {
            self.cut()
        }
        if fg.as_ref().is_some_and(|i| self.conflict(i))
            || (receiver != fg && receiver.as_ref().is_some_and(|i| self.conflict(i))) {
            return false;
        }
        let denied = |i: &Option<Identity>| i.as_ref().map_or_else(|| self.data.has_exclusions(), |i| self.data.mode(i) == 0);
        let deny_front = denied(&fg);
        if deny_front || (receiver != fg && denied(&receiver)) {
            self.cut();
            if deny_front {
                self.segment = None;
            }
            return false;
        }
        if fg.is_none() || receiver.is_none() {
            self.cut();
            self.segment = None;
            return true;
        }
        self.sample(fg.as_ref(), seconds, day);
        self.foreground = fg;
        self.target = receiver;
        true
    }
    fn conflict(&mut self, i: &Identity) -> bool {
        if self.data.find(i).is_some() {
            return false;
        }
        let conflict = self.data.apps.iter().find(|(_, a)| {
            a.mode == 0
                && !a.distinct.contains(&i.evidence)
                && (a.identity.install == i.install || a.identity.name == i.name)
        });
        if let Some((k, _)) = conflict {
            self.data.conflict = Some(k.clone());
            self.conflict_candidate = Some(i.clone());
            self.changed();
            let _ = self.persist(false, false);
            return true;
        }
        false
    }
    pub fn sample(&mut self, fg: Option<&Identity>, seconds: i64, day: &str) {
        if !self.needs_time() || !self.ensure_day(day) {
            self.segment = None;
            return;
        }
        let Some(i) = fg.filter(|i| self.data.mode(i) >= 2) else {
            self.segment = None;
            return;
        };
        if self.conflict(i) {
            return;
        }
        if let Some(seg) = self.segment.as_mut() {
            if &seg.who == i && (0..=3).contains(&(seconds - seg.last)) {
                let elapsed = (seconds - seg.last) as u64;
                if elapsed == 0 {
                    return;
                }
                let minute_end = (seg.last.div_euclid(60) + 1) * 60;
                let first = seconds.min(minute_end) - seg.last;
                // The last sample belongs to the previous date at Beijing midnight.
                let prior_day = chrono::DateTime::from_timestamp(seg.last, 0)
                    .map(|d| crate::time_util::beijing_day_key(crate::time_util::to_beijing(d)))
                    .unwrap_or_else(|| day.into());
                let (row, _, _) = self.data.row(i, &prior_day, self.gap);
                *row.focus.get_or_insert(0) += first as u64;
                *row.active.get_or_insert(0) += if seg.active { first as u64 } else { 0 };
                self.updated = true;
                if seconds >= minute_end {
                    seg.start = minute_end;
                    seg.active = false;
                    if seconds > minute_end {
                        let (row, _, _) = self.data.row(i, day, self.gap);
                        *row.focus.get_or_insert(0) += (seconds - minute_end) as u64;
                        row.active.get_or_insert(0);
                    }
                }
                seg.last = seconds;
                self.mark_dirty();
                return;
            }
        }
        self.segment = Some(Segment {
            who: i.clone(),
            last: seconds,
            start: seconds,
            active: false,
        });
    }
    fn update(&mut self, day: &str, movement: bool, apply: impl FnOnce(&mut Row, bool, bool)) {
        if self.blocked() || !self.app_active() {
            return;
        }
        let Some(i) = (if movement {
            &self.foreground
        } else {
            &self.target
        }) else {
            return;
        };
        if self.data.mode(i) < 2 {
            return;
        }
        let (r, detail, short) = self.data.row(i, day, self.gap);
        apply(r, detail, short);
        if let Some(seg) = self.segment.as_mut() {
            if &seg.who == i && !seg.active {
                if seg.last > seg.start {
                    *r.active.get_or_insert(0) += (seg.last - seg.start) as u64;
                }
                seg.active = true;
            }
        }
        self.updated = true;
        self.mark_dirty();
    }
    pub fn key(&mut self, day: &str, key: &str, shortcut: Option<&str>) {
        self.update(day, false, |r, detail, short| {
            r.keys += 1;
            if detail && key != UNKNOWN_KEY {
                *r.key_counts.entry(key.to_owned()).or_default() += 1;
            }
            if short && !is_non_primary_key(key) {
                *r.covered.get_or_insert(0) += 1;
                if let Some(s) = shortcut
                    .and_then(|k| crate::keymap::WINDOWS_SHORTCUTS.iter().find(|s| s.id == k))
                {
                    *r.shortcuts.entry(s.keys.into()).or_default() += 1;
                }
            }
        })
    }
    pub fn click(&mut self, day: &str, b: MouseButton) {
        self.update(day, false, |r, _, _| match b {
            MouseButton::Left => r.left += 1,
            MouseButton::Middle => r.middle += 1,
            MouseButton::Right => r.right += 1,
        })
    }
    pub fn movement(&mut self, day: &str, meters: f64) {
        self.update(day, true, |r, _, _| r.meters += meters);
    }
    pub fn wheel(&mut self, day: &str, ticks: u64, points: f64) {
        self.update(day, false, |r, _, _| {
            r.notches += ticks;
            r.scroll += points;
        });
    }
    fn resolve(&self, k: &str) -> Option<&str> {
        self.data
            .apps
            .get_key_value(k)
            .map(|(k, _)| k.as_str())
            .or_else(|| {
                self.aliases
                    .iter()
                    .find_map(|(real, alias)| (alias == k).then_some(real.as_str()))
            })
    }
    pub fn candidate(&mut self, i: Identity) -> Value {
        let k = self
            .data
            .find(&i)
            .map(str::to_owned)
            .or_else(|| {
                self.candidates
                    .iter()
                    .find(|(_, v)| v.evidence == i.evidence)
                    .map(|(k, _)| k.clone())
            })
            .unwrap_or_else(id);
        let info = json!({"name":i.name,"id":k});
        self.candidates.insert(k, i);
        info
    }
    fn exclude(&mut self, k: &str) -> Result<(), String> {
        let actual = if let Some(i) = self.candidates.get(k) {
            self.data.ensure(i)
        } else {
            self.resolve(k).ok_or(STALE)?.to_owned()
        };
        let app = self.data.apps.get_mut(&actual).ok_or(STALE)?;
        app.mode = 0;
        app.short = false;
        if let Some(old) = self
            .data
            .conflict
            .as_ref()
            .and_then(|id| self.data.apps.get(id))
        {
            let new = &self.data.apps[&actual].identity;
            if old.identity.install == new.install || old.identity.name == new.name {
                self.data.conflict = None;
                self.data.reset = true;
            }
        }
        Ok(())
    }
    pub fn validate(&self, req: &Value) -> Result<(), String> {
        if self.closed || self.locked || self.paused_storage {
            return Err(FAILED.into());
        }
        if req["revision"].as_u64() != Some(self.revision) {
            return Err(STALE.into());
        }
        if self.hidden {
            return Err("请先退出演示保护。".into());
        }
        Ok(())
    }
    fn recover(&mut self) -> Result<(), String> {
        self.vault.take();
        let (store, mut d) = Vault::recover()?;
        d.uncertain();
        self.data = d;
        self.task_favorites = store.favorites();
        self.vault = Some(store);
        self.paused_storage = false;
        self.changed();
        self.persist(false, false)
    }
    pub fn command(&mut self, req: &Value) -> Result<Value, String> {
        let action = req["action"].as_str().ok_or("缺少操作")?;
        if !matches!(action, "read" | "hide" | "cancelPick") { self.settle()?; }
        let value = || req["value"].as_bool().ok_or("需要明确选择。");
        let confirmed = req["confirmed"] == true;
        let target = req["id"].as_str().unwrap_or_default();
        match action {
            "read" => return Ok(Value::Null),
            "hide" => {
                self.hidden = true;
                self.changed();
                self.candidates.clear();
                return Ok(Value::Null);
            }
            "sensitive" => {
                self.sensitive = value()?;
                self.changed();
                return Ok(Value::Null);
            }
            "showPause" if self.hidden => {
                self.show_pause = value()?;
                self.changed();
                return Ok(Value::Null);
            }
            "endShow" if self.hidden && !self.locked => {
                self.hidden = false;
                self.show_pause = false;
                self.changed();
                return Ok(Value::Null);
            }
            "pause" => {
                let mins = req["minutes"].as_i64().ok_or(STALE)?;
                let now = beijing_now();
                match mins {
                    0 => return self.collect(false).map(|_| Value::Null),
                    -1 => {
                        self.data.paused_until = Some(
                            (now.timestamp() + 28800).div_euclid(86400) * 86400 + 86400 - 28800,
                        )
                    }
                    5 | 15 | 60 => self.data.paused_until = Some(now.timestamp() + mins * 60),
                    _ => return Err(STALE.into()),
                }
                self.changed();
                return self.persist(false, false).map(|_| Value::Null);
            }
            "resume" => return self.collect(true).map(|_| Value::Null),
            "cancelPick" => {
                self.candidates.clear();
                return Ok(Value::Null);
            }
            "wipeAck" => {
                if self.locked || self.paused_storage {
                    return Err(FAILED.into());
                }
                if self
                    .data
                    .wipe_receipt
                    .as_deref()
                    .is_some_and(|id| req["token"] == id)
                {
                    self.data.wipe_receipt = None;
                    self.persist(false, false)?;
                }
                return Ok(Value::Null);
            }
            "reset"
                if self.paused_storage
                    && confirmed
                    && req["revision"] == self.revision
                    && !self.concealed()
                    && !self.closed =>
            {
                // A newly readable original must be reviewed before any replacement.
                if self.recover().is_ok() {
                    return Err(STALE.into());
                }
                self.vault.take();
                let mut next = Ledger::initial(false, false);
                next.reset = true;
                self.vault = Some(Vault::rebuild(&next)?);
                self.paused_storage = false;
                self.data = next;
                self.changed();
                return Ok(Value::Null);
            }
            "check" => {
                if self.locked || self.closed {
                    return Err(FAILED.into());
                }
                if self.paused_storage {
                    self.recover()?;
                }
                self.flush()?;
                if self.vault.as_ref().ok_or(FAILED)?.check().is_err() {
                    self.failed();
                    return Err(FAILED.into());
                }
                self.checked = Some(true);
                return Ok(json!({"checked":true}));
            }
            _ => {}
        }
        self.validate(req)?;
        if !confirmed
            && !matches!(
                action,
                "appPause" | "compact" | "hotkey" | "preview" | "pick"
            )
            && !(matches!(action, "logging" | "duration" | "globalShort") && req["value"] == false)
        {
            return Err(CONFIRM.into());
        }
        if self.data.wiping.is_some() {
            return Err("上一次清理尚未完成，请按原范围重试。".into());
        }
        let was_enabled = self.data.enabled;
        let was_short = self.data.global_short;
        let was_duration = self.data.duration;
        let exclusions = self.data.apps.values().filter(|a| a.mode == 0).count();
        let permission = |data: &Ledger| {
            data.apps
                .iter()
                .filter(|(_, a)| a.mode == 1 || a.mode == 3)
                .map(|(k, a)| (k.clone(), (a.mode, a.short)))
                .collect::<Map<_>>()
        };
        let prior_permission = permission(&self.data);
        match action {
            "resolve" if self.data.conflict.as_deref() == Some(target) => {
                match req["choice"].as_str() {
                    Some("remove") if req["release"] == true => {
                        self.data.apps.get_mut(target).ok_or(STALE)?.mode = 2;
                    }
                    Some("protect") | Some("different") => {
                        let i = self
                            .conflict_candidate
                            .as_ref()
                            .ok_or("请用选择器重新指定要保护的软件。")?;
                        if req["choice"] == "protect" {
                            let k = self.data.ensure(i);
                            self.data.apps.get_mut(&k).ok_or(STALE)?.mode = 0;
                        } else if req["release"] == true {
                            // Keep just enough evidence to distinguish a confirmed installation.
                            self.data
                                .apps
                                .get_mut(target)
                                .ok_or(STALE)?
                                .distinct
                                .insert(i.evidence.clone());
                        } else {
                            return Err(CONFIRM.into());
                        }
                    }
                    _ => return Err(CONFIRM.into()),
                }
                self.data.conflict = None;
                self.conflict_candidate = None;
                self.data.reset = true;
            }
            "enable" => {
                if self.data.reset || self.data.recovery || self.data.conflict.is_some() {
                    return Err(STALE.into());
                }
                if self.data.enabled {
                    return Err(STALE.into());
                }
                let duration = req["duration"].as_bool().ok_or(STALE)?;
                if let Some(ids) = req.get("excludeIds") {
                    let keys = ids.as_array().ok_or(STALE)?;
                    if keys.iter().any(|k| {
                        k.as_str().is_none_or(|k| {
                            !self.candidates.contains_key(k) && self.resolve(k).is_none()
                        })
                    }) {
                        return Err(STALE.into());
                    }
                    for k in keys {
                        self.exclude(k.as_str().ok_or(STALE)?)?;
                    }
                }
                self.data.enabled = true;
                self.data.duration = duration;
                self.data.app_paused = false;
                self.candidates.clear();
            }
            "disable" => {
                let clear = req["clear"].as_bool().ok_or(STALE)?;
                self.data.restrict();
                self.data.enabled = false;
                self.data.app_paused = false;
                if clear {
                    self.data.archives.clear();
                    for a in self.data.apps.values_mut() {
                        a.rows.clear();
                    }
                }
            }
            "appPause" if self.data.enabled => self.data.app_paused = value()?,
            "duration" if self.data.enabled => {
                if value()?
                    && (self.data.reset || self.data.recovery || self.data.conflict.is_some())
                {
                    return Err(STALE.into());
                }
                self.data.duration = value()?;
            }
            "globalShort" => {
                let next = value()?;
                if next && (self.data.reset || self.data.recovery || self.data.conflict.is_some()) {
                    return Err("请先核对并恢复，再单独同意全局快捷键。".into());
                }
                self.data.global_short = next;
                if !next {
                    for a in self.data.apps.values_mut() {
                        a.short = false;
                    }
                }
            }
            "logging" => self.data.logging = value()?,
            "compact" => self.data.compact = value()?,
            "hotkey" => self.data.hotkey = value()?,
            "exclude" => {
                self.exclude(target)?;
                self.candidates.remove(target);
            }
            "rule" => {
                let mode = req["mode"].as_u64().filter(|v| *v <= 3).ok_or(STALE)? as u8;
                let k = self.resolve(target).ok_or(STALE)?.to_owned();
                let a = self.data.apps.get_mut(&k).ok_or(STALE)?;
                if req["short"].as_bool().is_none()
                    || (a.mode == 0 && mode != 0 && req["release"] != true)
                    || (mode == 3
                        && (self.data.recovery
                            || self.data.reset
                            || self.data.conflict.is_some()
                            || !self.data.enabled
                            || (a.mode != 3 && req["detail"] != true)))
                    || (req["short"] == true && (mode != 3 || !self.data.global_short))
                {
                    return Err(CONFIRM.into());
                }
                a.mode = mode;
                a.short = mode == 3 && req["short"] == true;
                if let Some(category) = req["category"].as_str() {
                    a.category = category
                        .chars()
                        .filter(|c| !c.is_control())
                        .take(24)
                        .collect();
                }
                if let Some(star) = req["star"].as_bool() {
                    a.star = star;
                }
                if mode != 0 && self.data.conflict.as_ref() == Some(&k) {
                    self.data.conflict = None;
                    self.data.reset = true;
                }
            }
            "forget" => {
                let k = self.resolve(target).ok_or(STALE)?.to_owned();
                let a = self.data.apps.get(&k).ok_or(STALE)?;
                let keep = req["keepExcluded"].as_bool().ok_or(STALE)?;
                if a.mode == 0 && !keep && req["release"] != true {
                    return Err(CONFIRM.into());
                }
                if !self.data.archives.is_empty() {
                    self.data = self.history("", "9999-12", Some(&k))?;
                }
                let a = self.data.apps.get(&k).ok_or(STALE)?;
                if keep {
                    let mut rule = App::new(a.identity.clone());
                    rule.mode = 0;
                    self.data.apps.insert(k, rule);
                } else {
                    let forgotten = a.identity.evidence.clone();
                    self.data.apps.remove(&k);
                    for other in self.data.apps.values_mut() {
                        other.distinct.remove(&forgotten);
                    }
                    if self.data.conflict.as_ref() == Some(&k) {
                        self.data.conflict = None;
                        self.data.reset = true;
                    }
                }
            }
            "clearLog" => self.data.changes.clear(),
            "preview" | "delete" => {
                let mut corrected = req.clone();
                if let Some(id) = self.resolve(target) {
                    corrected["id"] = json!(id);
                }
                let scope = Selection::parse(&corrected, &self.data)?;
                let view = self.history(
                    &scope.from[..7],
                    &scope.to[..7],
                    (scope.target != "*").then_some(scope.target.as_str()),
                )?;
                let (count, apps, fingerprint) = scope.fingerprint(&view);
                if action == "preview" {
                    let token = id();
                    self.preview = Some((scope, token.clone(), fingerprint));
                    return Ok(json!({"preview":{"count":count,"appCount":apps,"token":token}}));
                }
                let (old, token, previous) = self.preview.take().ok_or(STALE)?;
                if count == 0 || old != scope || req["token"] != token || fingerprint != previous {
                    return Err(STALE.into());
                }
                self.data = view;
                for (id, a) in &mut self.data.apps {
                    a.rows.retain(|day, row| {
                        if !scope.hit(id, day, row) {
                            return true;
                        }
                        if scope.kind == "rows" {
                            return false;
                        }
                        if scope.kind == "keys" {
                            row.key_counts.clear();
                        }
                        row.shortcuts.clear();
                        row.covered = None;
                        true
                    });
                }
            }
            "reset" => {
                let mut next = Ledger::initial(self.data.collect, self.data.global_short);
                next.paused_until = self.data.paused_until;
                next.task_draft = self.data.task_draft.take();
                next.task_history = std::mem::take(&mut self.data.task_history);
                next.wipe_receipt = self.data.wipe_receipt.clone();
                next.reset = true;
                next.recovery = self.data.recovery;
                self.data = next;
                self.candidates.clear();
            }
            "restore"
                if self.data.conflict.is_none() && (self.data.reset || self.data.recovery) =>
            {
                self.data.reset = false;
                self.data.recovery = false;
            }
            _ => return Err(STALE.into()),
        }
        if self.data.logging {
            let after = self.data.apps.values().filter(|a| a.mode == 0).count();
            let changes = [
                ("enable", !was_enabled && self.data.enabled),
                ("disable", was_enabled && !self.data.enabled),
                ("exclude", after > exclusions),
                ("release", after < exclusions),
                ("globalShort", was_short != self.data.global_short),
                (
                    "rule",
                    action == "duration" && was_duration != self.data.duration
                        || (matches!(action, "rule" | "forget")
                            && after <= exclusions
                            && prior_permission != permission(&self.data)),
                ),
            ];
            for (kind, changed) in changes {
                if changed {
                    *self
                        .data
                        .changes
                        .entry(today_key())
                        .or_default()
                        .entry(kind.into())
                        .or_default() += 1;
                }
            }
        }
        self.changed();
        self.persist(false, action == "reset")?;
        Ok(Value::Null)
    }
    pub fn snapshot(&mut self, req: &Value, unavailable: bool, folder: bool) -> Value {
        let page = req["page"].as_str().unwrap_or("summary");
        let today = today_key();
        let hidden = self.hidden || self.locked;
        if self.timing_task() && self.data.task_draft.as_ref().is_some_and(|r| r.day > today) {
            self.interrupt_task();
            let _ = self.flush();
        }
        let mut out = json!({
            "revision":self.revision,"today":today,"paused":self.blocked(),
            "fault":self.fault(unavailable),"protected":hidden,"showPause":self.show_pause,
            "pauseUntil":self.data.paused_until,"hotkey":self.hotkey(),"compact":self.data.compact,
            "apps":[]
        });
        if self.paused_storage || hidden {
            return out;
        }
        let show_tasks = self.data.conflict.is_none()
            && !self.data.recovery
            && !self.data.reset
            && self.data.wiping.is_none()
            && !self.closed;
        if page == "tasks" {
            if show_tasks && !self.sensitive {
                self.task_view(req, unavailable, &mut out);
            }
            return out;
        }
        if show_tasks && !self.sensitive && matches!(page, "home" | "center" | "local") {
            out["taskStatus"] = json!(if self.task_anchor.is_some() {
                "running"
            } else if self.data.task_draft.is_some() {
                "held"
            } else {
                "idle"
            });
            if page == "local" {
                out["taskCount"] = json!(self.data.task_history.len());
            }
        }
        if page == "local" {
            if let Some(checked) = self.checked {
                out["checked"] = json!(checked);
            }
        }
        if let Some(token) = &self.data.wipe_receipt {
            out["wipeReceipt"] = json!(token);
        }
        let detail = req["detailId"]
            .as_str()
            .and_then(|k| self.resolve(k))
            .map(str::to_owned);
        let yesterday =
            crate::time_util::beijing_day_key(beijing_now() - chrono::Duration::days(1));
        let comparing = page == "compare";
        let mut selected = Vec::new();
        if comparing {
            let Some(ids) = req["compareIds"].as_array() else { return out };
            if req["action"] != "read" || req.get("currentDay").is_some() || ids.len() > 4 {
                return out;
            }
            for id in ids {
                let Some(k) = id.as_str() else { return out };
                if k.is_empty() || k.len() > 128 || selected.contains(&k) {
                    return out;
                }
                selected.push(k);
            }
            selected.retain(|k| self.data.apps.contains_key(*k));
        }
        let (start, end) = if page == "home" {
            (today.as_str(), today.as_str())
        } else if !matches!(page, "apps" | "detail" | "reverse" | "compare") {
            ("0001-01-01", "9999-12-31")
        } else if req["currentDay"] == true {
            (
                if page == "apps" {
                    yesterday.as_str()
                } else {
                    today.as_str()
                },
                today.as_str(),
            )
        } else if let (Some(a), Some(b)) = (req["rangeStart"].as_str(), req["rangeEnd"].as_str()) {
            if !is_valid_day_key(a) || !is_valid_day_key(b) || a > b || b > today.as_str() {
                return out;
            }
            if comparing {
                use crate::time_util::parse_day_key;
                let (Some(low), Some(high)) = (parse_day_key(a), parse_day_key(b)) else {
                    return out;
                };
                if low.to_string() != a || high.to_string() != b || a.starts_with("0000") || (high - low).num_days() >= 366 {
                    return out;
                }
            }
            (a, b)
        } else if comparing || req.get("rangeStart").is_some() || req.get("rangeEnd").is_some() {
            return out;
        } else {
            ("0001-01-01", "9999-12-31")
        };
        let suppress_history = matches!(page, "home" | "apps" | "reverse" | "compare")
            && (self.data.conflict.is_some()
                || self.data.reset
                || self.data.recovery
                || self.data.wiping.is_some());
        let expanded;
        let view = if !suppress_history
            && matches!(page, "local" | "apps" | "detail" | "reverse" | "compare")
            && self.data.archives.iter().any(|(month, part)| {
                month.as_str() >= &start[..7] && month.as_str() <= &end[..7]
                    && (!comparing || selected.iter().any(|id| part.counts.contains_key(*id)))
            })
        {
            let target = if comparing && selected.len() == 1 {
                Some(selected[0])
            } else if page == "detail" {
                Some(detail.as_deref().unwrap_or(""))
            } else {
                None
            };
            match self.history(&start[..7], &end[..7], target) {
                Ok(v) => {
                    expanded = v;
                    &expanded
                }
                Err(_) => return self.snapshot(&Value::Null, unavailable, folder),
            }
        } else {
            &self.data
        };
        let apps = &view.apps;
        let historical = view.historical_counts();
        let count = |mode| apps.values().filter(|a| a.mode == mode).count();
        let mut base = json!({
            "enabled":self.data.enabled,"appPaused":self.data.app_paused,"duration":self.data.duration,
            "globalShort":self.data.global_short,"logging":self.data.logging,
            "detailCount":count(3),"shortcutCount":apps.values().filter(|a|a.short).count(),
            "excludedCount":count(0),"appCount":apps.iter().filter(|(k,a)|!a.rows.is_empty() || historical.contains_key(*k)).count(),
            "rowCount":apps.values().map(|a|a.rows.len()).sum::<usize>() + historical.values().sum::<usize>(),"folder":folder,
            "wipePending":self.data.wiping
        });
        if self.data.conflict.is_some() || self.data.recovery || self.data.wiping.is_some() {
            for k in ["detailCount", "shortcutCount", "excludedCount"] {
                base.as_object_mut().unwrap().remove(k);
            }
        }
        out.as_object_mut()
            .unwrap()
            .append(base.as_object_mut().unwrap());
        if (self.data.reset || self.data.recovery) && matches!(page, "access" | "center" | "local" | "sharing") {
            let mut exclusions: Vec<_> = apps.values().filter(|a| a.mode == 0).map(|a| &a.identity.name).collect();
            exclusions.sort();
            out["restoreExclusions"] = json!(exclusions);
        }
        if matches!(page, "local" | "log") {
            out["bytes"] = json!(
                serde_json::to_vec(&self.data).map_or(0, |b| b.len() as u64)
                    + self.data.archives.values().map(|p| p.bytes).sum::<u64>()
            );
            let mut log = Vec::new();
            for (d, kinds) in self.data.changes.iter().rev() {
                for (k, v) in kinds {
                    log.push(json!({"date":d,"kind":k,"count":v}));
                }
            }
            out["log"] = Value::Array(log);
        }
        if !matches!(
            page,
            "home" | "local" | "access" | "apps" | "detail" | "reverse" | "identity" | "compare"
        ) {
            return out;
        }
        let mut items = vec![];
        let home = page == "home";
        if suppress_history {
            return out;
        }
        for (k, a) in apps {
            if page == "apps" && req["weeklyTotals"] == true
                && (a.mode < 2 || (a.rows.is_empty() && !historical.contains_key(k))) {
                continue;
            }
            let single = if page == "reverse" { req["weeklyKey"].as_str() } else { None };
            if single.is_some() && (a.mode != 3 || !self.data.enabled) {
                continue;
            }
            let focused = page == "detail" && detail.as_ref() == Some(k);
            if comparing && a.rows.is_empty() && !historical.contains_key(k)
                || home && !a.rows.contains_key(&today)
                || page == "detail" && !focused
                || page == "identity" && self.data.conflict.as_ref() != Some(k)
            {
                continue;
            }
            let alias = if home {
                self.aliases.entry(k.clone()).or_insert_with(id).clone()
            } else {
                k.clone()
            };
            let hide_name = if home { req["reveal"] != true } else { req["anonymousNames"] == true };
            let mut item = json!({"id":alias,"mode":a.mode,"name":if hide_name {""}else{a.identity.name.as_str()}});
            if !home && !comparing {
                item["short"] = json!(a.short);
                item["category"] = json!(a.category);
                item["star"] = json!(a.star);
                item["recordCount"] =
                    json!(a.rows.len() + historical.get(k).copied().unwrap_or_default());
                item["conflict"] = json!(self.data.conflict.as_ref() == Some(k));
            }
            let mut rows = Vec::new();
            if !matches!(page, "access" | "identity") && (!comparing || selected.contains(&k.as_str())) {
                // Bounds are validated above. Avoid scanning every hot day when
                // serving Today or a short date range on the input engine lock.
                use std::ops::Bound::Included;
                for (date, r) in a.rows.range::<str, _>((Included(start), Included(end))) {
                    if let Some(key) = single {
                        if let Some(count) = r.key_counts.get(key).filter(|n| **n > 0) {
                            rows.push(json!({"date":date, "value":count}));
                        }
                        continue;
                    }
                    let mut row = json!({"date":date,"keys":r.keys,"left":r.left,"middle":r.middle,
                        "right":r.right,"meters":r.meters,"notches":r.notches,"scroll":r.scroll,"partial":r.partial});
                    if !home {
                        if let Some(s) = r.focus {
                            row["focus"] = json!(s);
                            row["active"] = json!(r.active.unwrap_or_default());
                        }
                        if comparing || (page == "apps" && req["weeklyTotals"] == true) {
                            rows.push(row);
                            continue;
                        }
                        row["hasKeys"] = json!(!r.key_counts.is_empty());
                        row["hasShort"] = json!(r.covered.is_some());
                        if !r.key_counts.is_empty() {
                            row["keyCovered"] = json!(r.key_counts.values().sum::<u64>());
                        }
                        if r.covered.is_some() {
                            row["covered"] = json!(r.covered);
                        }
                        if focused || page == "reverse" {
                            if !r.key_counts.is_empty() {
                                row["keyCounts"] = json!(r.key_counts);
                            }
                            if focused && r.covered.is_some() {
                                row["covered"] = json!(r.covered);
                                row["shortcuts"] = json!(r.shortcuts);
                            }
                        }
                    }
                    rows.push(row);
                }
            }
            if single.is_some() && rows.is_empty() { continue; }
            item["rows"] = Value::Array(rows);
            items.push(item);
        }
        out["apps"] = Value::Array(items);
        out
    }
}

#[cfg(test)]
#[path = "privacy_tests.rs"]
mod tests;
