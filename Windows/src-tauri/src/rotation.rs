//! Local companion preferences. Only manual choices are persisted. The one
//! currently rendered result lives under the same lock as the daily records.
use crate::{
    floating::{self, FloatingMode, Options},
    privacy::Privacy,
    storage::ActivityEngine,
    time_util::{parse_day_key, today_key},
    AppState,
};
use chrono::{Datelike, Duration};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, BTreeSet},
    sync::OnceLock,
};
use tauri::{AppHandle, Emitter, State};
use uuid::Uuid;

fn roster() -> &'static BTreeMap<String, String> {
    static ROLES: OnceLock<BTreeMap<String, String>> = OnceLock::new();
    ROLES.get_or_init(|| {
        serde_json::from_str(include_str!("../../../Characters/roster.json")).unwrap_or_default()
    })
}
fn known(id: &str) -> bool {
    roster().contains_key(id)
}
fn manual(id: &str) -> bool {
    matches!(id, "Fn" | "F13" | "F14" | "F15")
}
fn fresh() -> String {
    Uuid::new_v4().to_string()
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
enum Mode {
    #[default]
    Fixed,
    Random,
    Week,
    Queue,
    Champion,
}

#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
struct Plan {
    mode: Mode,
    fixed: String,
    fallback: String,
    favorites: Vec<String>,
    excluded: Vec<String>,
    week: [String; 7],
    queue: Vec<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
struct Pin {
    day: String,
    id: String,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub(crate) struct Gear {
    id: String,
    hat: String,
    neck: String,
    eyes: String,
    tone: u8,
    finish: u8,
}
impl Gear {
    fn plain(id: &str) -> Self {
        Self {
            id: id.into(),
            hat: "none".into(),
            neck: "none".into(),
            eyes: "none".into(),
            tone: 0,
            finish: 0,
        }
    }
    // Only a gated accessory or finish requires the existing closet unlock
    // calculation. Never count a hot date twice or include today's pending XP.
    fn checked(&self, engine: &ActivityEngine, today: &str) -> Self {
        let mut g = self.clone();
        let mut days = 0;
        let mut count = 0u64;
        if matches!(g.hat.as_str(), "bow" | "crown")
            || matches!(g.neck.as_str(), "leaf" | "camera")
            || g.finish > 0
        {
            if engine.history_available() {
                let key = roster().get(&g.id);
                for (date, row) in engine.data.days.iter().chain(
                    engine
                        .archived_days
                        .iter()
                        .filter(|(d, _)| !engine.data.days.contains_key(*d)),
                ) {
                    if date.as_str() >= today || parse_day_key(date).is_none() {
                        continue;
                    }
                    if row.presses > 0
                        || row.distance > 0.
                        || row
                            .screen_distance
                            .as_ref()
                            .is_some_and(|s| s.meters > 0. || s.points > 0.)
                        || row.mouse_clicks.as_ref().is_some_and(|v| v.has_clicks())
                        || row.scroll.as_ref().is_some_and(|v| {
                            v.vertical_points > 0. || v.horizontal_points > 0. || v.notches > 0
                        })
                        || row
                            .shortcuts
                            .iter()
                            .any(|(k, v)| !k.trim().is_empty() && *v > 0)
                        || row.keys.values().any(|v| *v > 0)
                    {
                        days += 1;
                        if !manual(&g.id) {
                            count = count.saturating_add(
                                key.and_then(|k| row.keys.get(k))
                                    .copied()
                                    .unwrap_or_default(),
                            );
                        }
                    }
                }
            }
        }
        if !matches!(
            g.hat.as_str(),
            "none" | "beret" | "wool" | "cap" | "cowboy" | "wizard" | "bucket" | "chef" | "aviator"
        ) && !(g.hat == "bow" && days >= 7 || g.hat == "crown" && days >= 30)
        {
            g.hat = "none".into()
        }
        if !matches!(
            g.neck.as_str(),
            "none" | "knit" | "sailor" | "tie" | "bell" | "phones" | "watch" | "longtie" | "wreath"
        ) && !(g.neck == "leaf" && days >= 1 || g.neck == "camera" && days >= 7)
        {
            g.neck = "none".into()
        }
        if !matches!(
            g.eyes.as_str(),
            "none"
                | "round"
                | "square"
                | "sun"
                | "star"
                | "monocle"
                | "heart"
                | "goggles"
                | "half"
                | "pixel"
                | "pilot"
        ) {
            g.eyes = "none".into()
        }
        if ![0, 1000, 5000, 20000, 50000]
            .get(g.finish as usize)
            .is_some_and(|&n| count >= n)
            && !(g.finish == 5 && days >= 30)
        {
            g.finish = 0
        }
        if g.tone > 4 {
            g.tone = 0
        }
        g
    }
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub(crate) struct Preferences {
    version: u8,
    pub(crate) revision: String,
    seed: String,
    plan: Plan,
    start: String,
    consent: bool,
    pin: Option<Pin>,
    outfits: BTreeMap<String, Gear>,
}

#[cfg(any(windows, test))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) enum Pointer {
    #[serde(skip)]
    Legacy,
    StagingFirstSave,
    Cleared,
    Current {
        second: bool,
        revision: String,
    },
}
#[cfg(any(windows, test))]
impl Pointer {
    pub(crate) fn slot(&self) -> Option<usize> {
        if let Self::Current { second, .. } = self {
            Some(usize::from(*second))
        } else {
            None
        }
    }
    pub(crate) fn next(&self, prefs: &Preferences) -> Self {
        Self::Current {
            second: self.slot() == Some(0),
            revision: prefs.revision.clone(),
        }
    }
    pub(crate) fn verify(&self, prefs: &Preferences) -> Result<(), String> {
        if matches!(self,Self::Current{revision,..} if *revision==prefs.revision&&Uuid::parse_str(revision).is_ok_and(|id|!id.is_nil()))
        {
            Ok(())
        } else {
            Err("stale".into())
        }
    }
}
impl Default for Preferences {
    fn default() -> Self {
        Self {
            version: 1,
            revision: fresh(),
            seed: fresh(),
            plan: Plan::default(),
            start: String::new(),
            consent: false,
            pin: None,
            outfits: BTreeMap::new(),
        }
    }
}

#[derive(Clone, Debug, Serialize, PartialEq)]
struct Selection {
    day: String,
    id: Option<String>,
    reason: &'static str,
}

impl Preferences {
    pub(crate) fn empty_after_wipe() -> Self {
        Self {
            revision: Uuid::nil().to_string(),
            ..Self::default()
        }
    }
    fn auto(&self, id: &str) -> bool {
        known(id) && !manual(id) && !self.plan.excluded.iter().any(|v| v == id)
    }
    fn gear(&self, id: &str) -> Gear {
        self.outfits
            .get(id)
            .filter(|g| g.id == id)
            .cloned()
            .unwrap_or_else(|| Gear::plain(id))
    }
    fn random(&self, day: &str) -> Option<String> {
        let set: BTreeSet<_> = self
            .plan
            .favorites
            .iter()
            .filter(|id| self.auto(id))
            .map(String::as_str)
            .collect();
        if set.is_empty() {
            return None;
        }
        let ids: Vec<_> = set.into_iter().collect();
        let hash = format!("{}|{}|{}", self.seed, day, ids.join(","))
            .bytes()
            .fold(2166136261u32, |h, b| {
                (h ^ u32::from(b)).wrapping_mul(16777619)
            });
        Some(ids[hash as usize % ids.len()].to_owned())
    }
    fn active_pin(&self, day: &str) -> Option<&str> {
        self.pin
            .as_ref()
            .filter(|p| p.day == day && known(&p.id))
            .map(|p| p.id.as_str())
    }
    fn reads_yesterday(&self, day: &str, visible: bool) -> bool {
        self.plan.mode == Mode::Champion
            && self.consent
            && visible
            && self.active_pin(day).is_none()
    }
    // None means a read was not permitted. An empty slice means a read was
    // permitted but there was no trustworthy winner.
    fn select(&self, day: &str, leaders: Option<&[String]>) -> Selection {
        let pick = |id: Option<&str>, reason| Selection {
            day: day.to_owned(),
            id: id.map(str::to_owned),
            reason,
        };
        let fallback = |why| {
            pick(
                self.auto(&self.plan.fallback)
                    .then_some(self.plan.fallback.as_str()),
                why,
            )
        };
        let choose = |id: &str, why| {
            if self.auto(id) {
                pick(Some(id), why)
            } else {
                fallback("unavailable")
            }
        };
        let random = || {
            self.random(day)
                .map(|id| pick(Some(&id), "random"))
                .unwrap_or_else(|| fallback("empty"))
        };
        if let Some(id) = self.active_pin(day) {
            return pick(Some(id), "pin");
        }
        let Some(date) = parse_day_key(day) else {
            return pick(None, "unavailable");
        };
        match self.plan.mode {
            Mode::Fixed => pick(
                known(&self.plan.fixed).then_some(self.plan.fixed.as_str()),
                "fixed",
            ),
            Mode::Random => random(),
            Mode::Week => {
                match self.plan.week[date.weekday().num_days_from_monday() as usize].as_str() {
                    "" => fallback("fallback"),
                    "random" => random(),
                    id => choose(id, "week"),
                }
            }
            Mode::Queue => {
                let Some(start) = parse_day_key(&self.start) else {
                    return fallback("unavailable");
                };
                let n = self.plan.queue.len() as i64;
                if n == 0 {
                    return fallback("empty");
                }
                choose(
                    &self.plan.queue[(date - start).num_days().rem_euclid(n) as usize],
                    "queue",
                )
            }
            Mode::Champion => {
                let Some(leaders) = leaders.filter(|_| self.consent) else {
                    return pick(None, "later");
                };
                for key in leaders {
                    if let Some((id, _)) =
                        roster().iter().find(|(id, k)| *k == key && self.auto(id))
                    {
                        return pick(Some(id), if leaders.len() > 1 { "tie" } else { "champion" });
                    }
                }
                fallback("noWinner")
            }
        }
    }
    fn validate(&self, day: &str) -> Result<(), String> {
        let p = &self.plan;
        for ids in [&p.queue, &p.favorites, &p.excluded] {
            if ids.len() > roster().len()
                || ids.iter().collect::<BTreeSet<_>>().len() != ids.len()
                || ids.iter().any(|id| !known(id))
            {
                return Err("invalid".into());
            }
        }
        if p.mode == Mode::Fixed && !known(&p.fixed) {
            return Err("fixed".into());
        }
        if p.mode != Mode::Fixed && !self.auto(&p.fallback) {
            return Err("fallback".into());
        }
        if p.queue.iter().any(|id| !self.auto(id))
            || p.week
                .iter()
                .any(|id| !id.is_empty() && id != "random" && !self.auto(id))
            || !p.fallback.is_empty() && !self.auto(&p.fallback)
        {
            return Err("conflict".into());
        }
        if p.mode == Mode::Queue && p.queue.is_empty() {
            return Err("queue".into());
        }
        if (p.mode == Mode::Random
            || p.mode == Mode::Week && p.week.iter().any(|id| id == "random"))
            && self.random(day).is_none()
        {
            return Err("empty".into());
        }
        Ok(())
    }
    fn edited(&self, plan: Plan, day: &str) -> Self {
        let mut next = self.clone();
        if plan.mode != self.plan.mode || plan.fixed != self.plan.fixed {
            next.pin = None
        }
        if plan.mode == Mode::Queue
            && (self.plan.mode != Mode::Queue || self.plan.queue != plan.queue)
        {
            next.start = day.into();
        }
        next.consent = plan.mode == Mode::Champion && self.consent;
        next.plan = plan;
        next
    }
}

#[derive(Clone, PartialEq, Eq)]
pub(crate) struct Stamp {
    day: String,
    history: u64,
    protection: u64,
    revision: String,
    available: bool,
    visible: bool,
}
struct Render {
    stamp: Stamp,
    choice: Selection,
    gear: Option<Gear>,
}
pub(crate) struct Rotation {
    prefs: Preferences,
    persisted: Option<String>,
    legacy: bool,
    damaged: bool,
    render: Option<Render>,
    legacy_mode: FloatingMode,
    expiry_pending: bool,
}

impl Rotation {
    pub(crate) fn cleared() -> Self {
        Self {
            prefs: Preferences::default(),
            persisted: Some(Uuid::nil().to_string()),
            legacy: false,
            damaged: false,
            render: None,
            legacy_mode: FloatingMode::Counts,
            expiry_pending: false,
        }
    }
    pub(crate) fn load(privacy: &Privacy) -> Self {
        let mut state = Self::cleared();
        match privacy.rotation() {
            Ok(Some(p))
                if p.version == 1
                    && Uuid::parse_str(&p.revision).is_ok()
                    && !p.seed.is_empty()
                    && p.consent == (p.plan.mode == Mode::Champion) =>
            {
                if p.revision != Uuid::nil().to_string() {
                    state.persisted = Some(p.revision.clone());
                    state.prefs = p;
                }
            }
            Ok(None) => {
                state.legacy = true;
                state.persisted = None
            }
            _ => state.damaged = true,
        }
        state
    }
    pub(crate) fn mode(&self, opts: Options) -> FloatingMode {
        opts.mode.unwrap_or(self.legacy_mode)
    }
    pub(crate) fn pinned(&self) -> bool {
        self.prefs.active_pin(&today_key()).is_some()
    }
    pub(crate) fn configured(&self) -> bool {
        self.pinned() || self.prefs.plan.mode != Mode::Fixed || known(&self.prefs.plan.fixed)
    }
    pub(crate) fn cleanup(&self) -> Value {
        json!({"revision":self.prefs.revision,"outfits":self.prefs.outfits.len(),
            "favorites":self.prefs.plan.favorites.len(),"excluded":self.prefs.plan.excluded.len(),
            "queued":self.prefs.plan.queue.len(),"damaged":self.damaged})
    }
    pub(crate) fn invalidate(&mut self) {
        self.render = None
    }
    fn restrict(&mut self) {
        // A prior in-memory fixed look is the only safe fallback. Never
        // infer consent, migrate a stale browser copy or rewrite a damaged slot.
        self.damaged = true;
        self.legacy = false;
        self.prefs.consent = false;
        self.prefs.plan.mode = Mode::Fixed;
        self.prefs.pin = None;
        self.prefs.revision = fresh();
        self.invalidate();
    }
    fn recheck(&mut self, privacy: &mut Privacy) {
        if !self.damaged
            && self
                .persisted
                .as_deref()
                .is_some_and(|id| !privacy.verify_rotation(id))
        {
            self.restrict();
        }
    }
    pub(crate) fn render_stamp(&self) -> Option<Stamp> {
        self.render.as_ref().map(|r| r.stamp.clone())
    }
}

pub(crate) fn valid(e: &ActivityEngine, day: &str, opts: Options, last: &Option<Stamp>) -> bool {
    !blocked(e)
        && last.as_ref() == Some(&stamp(e, day, opts))
        && e.rotation.render.as_ref().map(|v| &v.stamp) == last.as_ref()
}

pub(crate) fn blocked(e: &ActivityEngine) -> bool {
    e.privacy.local_review_blocked() || e.session_locked || e.session_disconnected || e.is_suspended
}

fn stamp(e: &ActivityEngine, day: &str, opts: Options) -> Stamp {
    Stamp {
        day: day.to_owned(),
        history: e.history_revision,
        protection: e.privacy.revision,
        revision: e.rotation.prefs.revision.clone(),
        available: e.history_available(),
        visible: opts.enabled && e.rotation.mode(opts) != FloatingMode::Counts && !blocked(e),
    }
}
fn commit(e: &mut ActivityEngine, mut prefs: Preferences) -> Result<(), String> {
    if e.rotation.damaged || blocked(e) {
        return Err("blocked".into());
    }
    prefs.revision = fresh();
    if e.privacy
        .save_rotation(e.rotation.persisted.as_deref(), &prefs)
        .is_err()
    {
        e.rotation.recheck(&mut e.privacy);
        return Err("storage".into());
    }
    e.rotation.persisted = Some(prefs.revision.clone());
    e.rotation.prefs = prefs;
    e.rotation.expiry_pending = false;
    e.rotation.legacy = false;
    e.rotation.invalidate();
    Ok(())
}
pub(crate) fn expire(e: &mut ActivityEngine, day: &str) {
    if e.rotation.prefs.pin.as_ref().is_some_and(|p| p.day != day) {
        // Expiry is irrevocable in this session even when persistence fails.
        e.rotation.prefs.pin = None;
        e.rotation.expiry_pending = true;
        e.rotation.invalidate();
    }
    if e.rotation.expiry_pending
        && !blocked(e)
        && !e.rotation.damaged
        && commit(e, e.rotation.prefs.clone()).is_err()
    {
        e.rotation.restrict();
    }
}
pub(crate) fn rendering(e: &mut ActivityEngine, day: &str, opts: Options) -> (Option<Gear>, bool) {
    expire(e, day);
    if blocked(e) {
        e.rotation.invalidate();
        return (None, true);
    }
    let mut current = stamp(e, day, opts);
    if let Some(last) = &e.rotation.render {
        if last.stamp == current {
            return (last.gear.clone(), false);
        }
    }
    if current.visible {
        e.rotation.recheck(&mut e.privacy);
        if blocked(e) {
            e.rotation.invalidate();
            return (None, true);
        }
        current = stamp(e, day, opts);
    }
    let urgent = e.rotation.damaged
        || e.rotation.render.as_ref().is_some_and(|r| {
            r.stamp.day == current.day && r.stamp.history != current.history
                || r.stamp.available != current.available
                || r.stamp.protection != current.protection
        });
    let p = &e.rotation.prefs;
    let leaders = p
        .reads_yesterday(day, current.visible)
        .then(|| crate::journal::yesterday(e, day));
    let choice = p.select(day, leaders.as_deref());
    let gear = choice
        .id
        .as_ref()
        .filter(|_| current.visible)
        .map(|id| p.gear(id).checked(e, day));
    e.rotation.render = Some(Render {
        stamp: current,
        choice,
        gear: gear.clone(),
    });
    (gear, urgent)
}

fn preview(
    e: &ActivityEngine,
    p: &Preferences,
    day: &str,
    opts: Options,
) -> Result<Vec<Selection>, String> {
    let date = parse_day_key(day).ok_or("date")?;
    let current = stamp(e, day, opts);
    Ok((0..7)
        .map(|offset| {
            let date = (date + Duration::days(offset)).to_string();
            let mut selected = p.select(&date, None);
            if selected.reason == "later" && offset == 0 {
                if p.plan == e.rotation.prefs.plan && p.pin == e.rotation.prefs.pin {
                    if let Some(render) = e.rotation.render.as_ref().filter(|r| r.stamp == current)
                    {
                        selected = render.choice.clone();
                    }
                } else if !p.consent {
                    selected.reason = "example"
                }
            }
            selected
        })
        .collect())
}

fn respond(e: &mut ActivityEngine, request: &Value, opts: Options) -> Result<Value, String> {
    if blocked(e) {
        return Err("blocked".into());
    }
    let day = today_key();
    expire(e, &day);
    let action = request["action"].as_str().ok_or("invalid")?;
    if matches!(action, "read" | "init") {
        e.rotation.recheck(&mut e.privacy);
        if blocked(e) {
            return Err("blocked".into());
        }
    }
    if action == "init" && request["history"] == e.history_revision {
        if e.rotation.legacy {
            if let Ok(gear) = serde_json::from_value::<Gear>(request["legacy"].clone()) {
                if known(&gear.id) {
                    e.rotation.prefs.plan.fixed = gear.id.clone();
                    e.rotation.prefs.outfits.insert(gear.id.clone(), gear);
                    e.rotation.invalidate();
                }
            }
            e.rotation.legacy = false;
        }
        if let Ok(mode) = serde_json::from_value(request["legacyMode"].clone()) {
            e.rotation.legacy_mode = mode;
        }
    }
    if !matches!(action, "read" | "init") {
        if request["today"] != day
            || request["history"] != e.history_revision
            || request["revision"] != e.rotation.prefs.revision
            || request["protection"] != e.privacy.revision
        {
            return Err("stale".into());
        }
        let old = &e.rotation.prefs;
        let mut prefs = old.clone();
        match action {
            "preview" | "save" => {
                let plan: Plan =
                    serde_json::from_value(request["plan"].clone()).map_err(|_| "invalid")?;
                prefs = old.edited(plan, &day);
                if action == "preview" {
                    return Ok(
                        json!({"days":preview(e,&prefs,&day,opts)?,"problem":prefs.validate(&day).err()}),
                    );
                }
                prefs.validate(&day)?;
                if prefs.plan.mode == Mode::Champion && !old.consent {
                    if request["consent"] != true {
                        return Err("consent".into());
                    }
                    prefs.consent = true;
                }
                if old.pin.is_some() && prefs.pin.is_none() && request["confirmed"] != true {
                    return Err("confirm".into());
                }
            }
            "pin" => {
                let id = request["id"]
                    .as_str()
                    .filter(|id| known(id))
                    .ok_or("invalid")?;
                if request["confirmed"] != true {
                    return Err("confirm".into());
                }
                prefs.pin = Some(Pin {
                    day: day.clone(),
                    id: id.into(),
                });
            }
            "unpin" => prefs.pin = None,
            "outfit" | "fixed" => {
                let gear: Gear =
                    serde_json::from_value(request["gear"].clone()).map_err(|_| "invalid")?;
                if !known(&gear.id) || gear.checked(e, &day) != gear {
                    return Err("invalid".into());
                }
                if action == "fixed" {
                    if request["confirmed"] != true {
                        return Err("confirm".into());
                    }
                    let mut plan = prefs.plan.clone();
                    plan.fixed = gear.id.clone();
                    plan.mode = Mode::Fixed;
                    prefs = old.edited(plan, &day);
                } else if gear.id == prefs.plan.fixed
                    && prefs.plan.mode != Mode::Fixed
                    && request["confirmed"] != true
                {
                    return Err("confirm".into());
                }
                prefs.outfits.insert(gear.id.clone(), gear);
            }
            _ => return Err("invalid".into()),
        }
        if today_key() != day {
            return Err("stale".into());
        }
        commit(e, prefs)?;
    }
    let prefs = &e.rotation.prefs;
    let fixed = known(&prefs.plan.fixed).then(|| prefs.gear(&prefs.plan.fixed).checked(e, &day));
    let meta = json!({"today":day,"history":e.history_revision,"revision":prefs.revision,"protection":e.privacy.revision,
        "fixed":fixed,"configured":e.rotation.configured()});
    if action == "init" {
        return Ok(meta);
    }
    let mut result = meta;
    result["plan"] = json!(prefs.plan);
    result["outfits"] = json!(prefs.outfits);
    result["pin"] = json!(prefs.pin);
    result["start"] = json!(prefs.start);
    result["damaged"] = json!(e.rotation.damaged);
    result["mode"] = json!(e.rotation.mode(opts));
    result["enabled"] = json!(opts.enabled);
    result["days"] = json!(preview(e, prefs, &day, opts)?);
    if day != today_key() {
        return Err("stale".into());
    }
    Ok(result)
}

#[tauri::command]
pub(crate) fn rotation_request(
    app: AppHandle,
    state: State<'_, AppState>,
    request: Value,
) -> Result<Value, String> {
    let mut e = state.engine.lock().map_err(|_| "blocked")?;
    let opts = floating::options(&app).ok_or("blocked")?;
    let result = respond(&mut e, &request, opts)?;
    drop(e);
    if !matches!(request["action"].as_str(), Some("read" | "preview")) {
        if request["action"] != "init" {
            let _ = app.emit_to("main", "rotation-changed", ());
        }
        if opts.enabled {
            floating::spawn_tick(&app);
        }
    }
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn samples() -> Value {
        serde_json::from_str(include_str!("../../../docs/v1.7.5/samples.json")).unwrap()
    }
    fn strings(v: &Value) -> Vec<String> {
        serde_json::from_value(v.clone()).unwrap()
    }
    fn with_engine(run: impl FnOnce(&mut ActivityEngine)) {
        let dir = std::env::temp_dir().join(format!("kmr-rotation-{}", fresh()));
        std::fs::create_dir_all(&dir).unwrap();
        run(&mut ActivityEngine::load(&dir));
        std::fs::remove_dir_all(dir).unwrap();
    }
    fn options(mode: FloatingMode) -> Options {
        let mut opts = Options::default();
        opts.mode = Some(mode);
        opts.enabled = true;
        opts
    }
    fn request(e: &mut ActivityEngine, mut req: Value) -> Result<Value, String> {
        req["today"] = json!(today_key());
        req["protection"] = json!(e.privacy.revision);
        req["history"] = json!(e.history_revision);
        req["revision"] = json!(e.rotation.prefs.revision);
        respond(e, &req, Options::default())
    }
    #[test]
    fn deterministic_sample_days_weekend_pin_and_gaps() {
        let sample = samples();
        let days = strings(&sample["days"]);
        let mut p = Preferences::default();
        p.plan.mode = Mode::Random;
        p.plan.fallback = "C".into();
        let random = &sample["randomFavorites"];
        p.seed = random["seed"].as_str().unwrap().into();
        p.plan.favorites = strings(&random["ids"]);
        p.plan.favorites.reverse();
        p.plan.favorites.extend(["A".into(), "F13".into()]);
        for (day, id) in days.iter().zip(strings(&random["expected"])) {
            assert_eq!(p.select(day, None).id.as_deref(), Some(id.as_str()));
        }
        p.plan.mode = Mode::Week;
        p.plan.week[5] = "random".into();
        p.plan.week[6] = "NumDot".into();
        assert_eq!(p.select(&days[4], None).id.unwrap(), "C");
        assert_eq!(p.select(&days[5], None).id.unwrap(), "A");
        assert_eq!(p.select(&days[6], None).id.unwrap(), "NumDot");
        let queue = &sample["rotation"];
        p.plan.mode = Mode::Queue;
        p.start = queue["start"].as_str().unwrap().into();
        p.plan.queue = strings(&queue["queue"]);
        p.pin = Some(Pin {
            day: days[1].clone(),
            id: "D".into(),
        });
        for (day, id) in days.iter().zip(strings(&queue["expected"])) {
            assert_eq!(p.select(day, None).id.unwrap(), id);
        }
        p.plan.queue[2] = "missing".into();
        assert_eq!(p.select(&days[2], None).reason, "unavailable");
        assert_eq!(p.select(&days[3], None).id.unwrap(), "A");
        assert_eq!(p.select("2026-12-26", None).id.unwrap(), "B");
    }
    #[test]
    fn roster_mapping_ties_and_no_runner_up() {
        assert_eq!(roster().len(), 102);
        let mut p = Preferences::default();
        p.plan.mode = Mode::Champion;
        p.consent = true;
        p.plan.fallback = "C".into();
        for case in samples()["yesterday"].as_array().unwrap() {
            p.plan.excluded = strings(&case["exclude"]);
            let selected = p.select("2026-12-27", Some(&strings(&case["leaders"])));
            assert_eq!(json!(selected.id), case["role"], "{}", case["case"]);
        }
        for id in ["Fn", "F13", "F14", "F15", "notMapped"] {
            assert_eq!(
                p.select("2026-12-27", Some(&[id.to_owned()])).id.unwrap(),
                "C"
            );
        }
        p.plan.excluded = vec!["C".into()];
        assert_eq!(p.select("2026-12-27", Some(&[])).id, None);
    }
    #[test]
    fn sample_gates_and_non_champion_modes_skip_history() {
        let mut p = Preferences::default();
        for case in samples()["gates"].as_array().unwrap() {
            p.plan.mode = Mode::Champion;
            p.consent = case["consent"] == true;
            p.pin = case["pin"].as_str().map(|id| Pin {
                day: "2026-12-27".into(),
                id: id.into(),
            });
            let visible = case["hidden"] == false
                && matches!(case["display"].as_str(), Some("both" | "companion"));
            assert_eq!(
                json!(p.reads_yesterday("2026-12-27", visible)),
                case["readYesterday"]
            );
        }
        for mode in [Mode::Fixed, Mode::Random, Mode::Week, Mode::Queue] {
            p.plan.mode = mode;
            p.pin = None;
            assert!(!p.reads_yesterday("2026-12-27", true));
        }
    }
    #[test]
    fn consent_previews_gates_and_replaced_yesterday() {
        with_engine(|e| {
            let today = today_key();
            let yesterday = parse_day_key(&today)
                .unwrap()
                .pred_opt()
                .unwrap()
                .to_string();
            let row = e.data.days.entry(yesterday.clone()).or_default();
            row.keys.insert("0".into(), 8);
            row.keys.insert("B".into(), 8);
            row.presses = 16;
            let plan = Plan {
                mode: Mode::Champion,
                fallback: "C".into(),
                ..Plan::default()
            };
            let old = e.rotation.prefs.clone();
            let preview = request(e, json!({"action":"preview","plan":plan})).unwrap();
            assert_eq!(preview["days"][0]["reason"], "example");
            assert_eq!(
                request(e, json!({"action":"save","plan":plan})).unwrap_err(),
                "consent"
            );
            assert_eq!(e.rotation.prefs, old);
            request(e, json!({"action":"save","plan":plan,"consent":true})).unwrap();
            assert!(rendering(e, &today, Options::default()).0.is_none());
            assert!(rendering(e, &today, options(FloatingMode::Counts))
                .0
                .is_none());
            let both = options(FloatingMode::Both);
            assert_eq!(rendering(e, &today, both).0.unwrap().id, "Digit0");
            assert_eq!(e.rotation.render.as_ref().unwrap().choice.reason, "tie");
            let durable = serde_json::to_string(&e.privacy.rotation().unwrap().unwrap()).unwrap();
            assert!(!durable.contains("Digit0") && !durable.contains(&yesterday));
            let stale = e.rotation.render_stamp();
            e.data.days.get_mut(&yesterday).unwrap().presses = 17;
            e.history_revision += 1;
            assert!(!valid(e, &today, both, &stale));
            assert_eq!(rendering(e, &today, both).0.unwrap().id, "C");
            e.session_locked = true;
            assert!(rendering(e, &today, both).0.is_none());
            e.session_locked = false;
            let fixed = Plan {
                mode: Mode::Fixed,
                fixed: "D".into(),
                ..Plan::default()
            };
            request(e, json!({"action":"save","plan":fixed})).unwrap();
            assert!(!e.rotation.prefs.consent);
            assert_eq!(
                request(e, json!({"action":"save","plan":plan})).unwrap_err(),
                "consent"
            );
        })
    }
    #[test]
    fn old_look_per_role_validation_and_revision_conflicts() {
        with_engine(|e| {
            let mut a = Gear::plain("A");
            a.hat = "wool".into();
            let init =
                request(e, json!({"action":"init","legacy":a,"legacyMode":"buddy"})).unwrap();
            assert_eq!(init["fixed"], json!(a));
            assert!(e.privacy.rotation().unwrap().is_none());
            let stale = json!({"today":init["today"],"history":init["history"],"revision":init["revision"],"protection":init["protection"],"action":"outfit","gear":a});
            let mut b = Gear::plain("B");
            b.eyes = "sun".into();
            let saved = request(e, json!({"action":"outfit","gear":b})).unwrap();
            assert_eq!(saved["fixed"], json!(a));
            let restored = Rotation::load(&e.privacy);
            assert_eq!(restored.prefs.gear("B"), b);
            assert_eq!(restored.prefs.gear("A"), a);
            assert_eq!(respond(e, &stale, Options::default()).unwrap_err(), "stale");
            b.hat = "crown".into();
            b.finish = 5;
            b.neck = "unknown".into();
            assert_eq!(b.checked(e, &today_key()), restored.prefs.gear("B"));
            assert!(request(e, json!({"action":"outfit","gear":b})).is_err());
            request(e, json!({"action":"pin","id":"D","confirmed":true})).unwrap();
            request(e, json!({"action":"outfit","gear":a})).unwrap();
            assert!(e.rotation.pinned());
            expire(e, "1999-12-31");
            assert!(!e.rotation.pinned());
            assert!(Rotation::load(&e.privacy).prefs.pin.is_none());
        })
    }
    #[test]
    fn invalid_plans_and_reset_only_when_order_changes() {
        let mut p = Preferences::default();
        p.plan.mode = Mode::Queue;
        p.plan.fallback = "C".into();
        p.plan.queue = vec!["A".into(), "B".into()];
        p.start = "2026-12-26".into();
        let mut q = p.plan.clone();
        q.favorites.push("B".into());
        assert_eq!(p.edited(q.clone(), "2026-12-27").start, p.start);
        q.queue.reverse();
        assert_eq!(p.edited(q.clone(), "2026-12-27").start, "2026-12-27");
        q.queue.push("B".into());
        assert!(p.edited(q, "2026-12-27").validate("2026-12-27").is_err());
        p.plan.mode = Mode::Random;
        assert!(p.validate("2026-12-27").is_err());
        p.plan.favorites.push("C".into());
        p.plan.excluded.push("C".into());
        assert!(p.validate("2026-12-27").is_err());
        assert_eq!(p.select("2026-12-27", None).id, None);
    }
    #[test]
    fn credential_pointer_rejects_rolled_back_or_unverified_slots() {
        let mut prior = Preferences::default();
        prior.plan.mode = Mode::Champion;
        prior.consent = true;
        let pointer = Pointer::Legacy.next(&prior);
        assert_eq!(pointer.slot(), Some(0));
        pointer.verify(&prior).unwrap();
        let newer = Preferences::default();
        let revoked = pointer.next(&newer);
        assert_eq!(revoked.slot(), Some(1));
        // A staged but unverified file is powerless until its sole pointer is published.
        assert!(pointer.verify(&newer).is_err());
        assert!(revoked.verify(&prior).is_err());
        assert!(Pointer::Cleared.verify(&prior).is_err());
        assert!(Pointer::Legacy.verify(&prior).is_err());
        assert!(serde_json::from_str::<Pointer>("{}").is_err());
        let serialized = serde_json::to_string(&revoked).unwrap();
        assert_eq!(
            serde_json::from_str::<Pointer>(&serialized).unwrap(),
            revoked
        );
        assert!(!serialized.contains("consent") && !serialized.contains("plan"));
    }
    #[test]
    fn replacement_and_hidden_midnight_fail_closed() {
        with_engine(|e| {
            let plan = Plan {
                mode: Mode::Champion,
                fallback: "C".into(),
                ..Plan::default()
            };
            request(e, json!({"action":"save","plan":plan,"consent":true})).unwrap();
            request(e, json!({"action":"pin","id":"B","confirmed":true})).unwrap();
            e.session_locked = true;
            expire(e, "1999-12-31");
            assert!(!e.rotation.pinned());
            e.session_locked = false;
            expire(e, &today_key());
            assert!(!Rotation::load(&e.privacy).pinned());
            let previous = e.rotation.prefs.clone();
            let replacement = Preferences::default();
            e.privacy
                .save_rotation(Some(&previous.revision), &replacement)
                .unwrap();
            assert_eq!(
                request(e, json!({"action":"pin","id":"D","confirmed":true})).unwrap_err(),
                "storage"
            );
            assert!(e.rotation.damaged);
            assert!(!e.rotation.prefs.consent);
            assert!(e.rotation.prefs.pin.is_none());
            assert_eq!(e.privacy.rotation().unwrap().unwrap(), replacement);
        });
    }
    #[test]
    fn both_wipes_block_stale_saves_and_old_look_until_receipt() {
        for extended in [false, true] {
            with_engine(|e| {
                let mut old = request(
                    e,
                    json!({"action":"fixed","gear":Gear::plain("A"),"confirmed":true}),
                )
                .unwrap();
                old["action"] = json!("pin");
                old["id"] = json!("D");
                old["confirmed"] = json!(true);
                e.start_clear(extended).unwrap();
                assert_eq!(respond(e, &old, Options::default()).unwrap_err(), "blocked");
                e.complete_clear().unwrap();
                assert_eq!(
                    e.privacy.rotation().unwrap().unwrap().revision,
                    Uuid::nil().to_string()
                );
                assert_eq!(respond(e, &old, Options::default()).unwrap_err(), "blocked");
                let token = e.privacy.snapshot(&json!({}), false, false)["wipeReceipt"].clone();
                e.privacy
                    .command(&json!({"action":"wipeAck","token":token}))
                    .unwrap();
                assert_eq!(respond(e, &old, Options::default()).unwrap_err(), "stale");
                let init = request(e, json!({"action":"init","legacy":Gear::plain("A")})).unwrap();
                assert_eq!(init["configured"], false);
                assert!(Rotation::load(&e.privacy).prefs.outfits.is_empty());
            });
        }
    }
}
