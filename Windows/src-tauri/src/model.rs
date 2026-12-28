use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

use crate::keymap::{is_non_primary_key, UNKNOWN_KEY};

pub const REFERENCE_METERS_PER_POINT: f64 = 0.0254 / 72.0;
/// Windows 96 DPI logical pixels scaled to macOS 72 pt/inch reference for fair leaderboard ranking.
pub const WINDOWS_TO_REFERENCE_POINT_SCALE: f64 = 72.0 / 96.0;
pub const POINTS_PER_NOTCH: f64 = 54.0;
pub const WIN_WHEEL_DELTA_UNITS: u32 = 120;
pub const WIN_WHEEL_DELTA: f64 = WIN_WHEEL_DELTA_UNITS as f64;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum MouseButton {
    Left,
    Right,
    Middle,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CursorDistance {
    #[serde(default)]
    pub points: f64,
    #[serde(default)]
    pub meters: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct DisplaySpec {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub horizontal_meters_per_px: f64,
    pub vertical_meters_per_px: f64,
    pub effective_dpi_x: f64,
    pub effective_dpi_y: f64,
}

impl DisplaySpec {
    pub fn new(x: f64, y: f64, width: f64, height: f64, mm_width: f64, mm_height: f64) -> Option<Self> {
        if width <= 0.0 || height <= 0.0 || !mm_width.is_finite() || !mm_height.is_finite() || mm_width <= 0.0 || mm_height <= 0.0 {
            return None;
        }
        Some(Self {
            x,
            y,
            width,
            height,
            horizontal_meters_per_px: mm_width / (1_000.0 * width),
            vertical_meters_per_px: mm_height / (1_000.0 * height),
            effective_dpi_x: 96.0,
            effective_dpi_y: 96.0,
        })
    }

    pub fn from_dpi(x: f64, y: f64, width: f64, height: f64, dpi_x: f64, dpi_y: f64) -> Option<Self> {
        Self::from_dpi_with_effective(x, y, width, height, dpi_x, dpi_y, dpi_x, dpi_y)
    }

    pub fn from_dpi_with_effective(
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        dpi_x: f64,
        dpi_y: f64,
        effective_dpi_x: f64,
        effective_dpi_y: f64,
    ) -> Option<Self> {
        if width <= 0.0
            || height <= 0.0
            || !dpi_x.is_finite()
            || !dpi_y.is_finite()
            || dpi_x <= 0.0
            || dpi_y <= 0.0
        {
            return None;
        }
        let mm_w = (width / dpi_x) * 25.4;
        let mm_h = (height / dpi_y) * 25.4;
        let mut spec = Self::new(x, y, width, height, mm_w, mm_h)?;
        spec.effective_dpi_x = if effective_dpi_x.is_finite() && effective_dpi_x > 0.0 {
            effective_dpi_x
        } else {
            96.0
        };
        spec.effective_dpi_y = if effective_dpi_y.is_finite() && effective_dpi_y > 0.0 {
            effective_dpi_y
        } else {
            96.0
        };
        Some(spec)
    }

    pub fn contains(&self, px: f64, py: f64) -> bool {
        px >= self.x && px < self.x + self.width && py >= self.y && py < self.y + self.height
    }

    pub fn distance(&self, dx: f64, dy: f64) -> f64 {
        (dx * self.horizontal_meters_per_px).hypot(dy * self.vertical_meters_per_px)
    }

    pub fn segment_interval(&self, start_x: f64, start_y: f64, dx: f64, dy: f64) -> Option<(f64, f64)> {
        let (x0, x1) = interval(start_x, dx, self.x, self.x + self.width)?;
        let (y0, y1) = interval(start_y, dy, self.y, self.y + self.height)?;
        let lower = x0.max(y0);
        let upper = x1.min(y1);
        if upper > lower {
            Some((lower, upper))
        } else {
            None
        }
    }

    pub fn fraction(&self, start_x: f64, start_y: f64, dx: f64, dy: f64) -> f64 {
        self.segment_interval(start_x, start_y, dx, dy)
            .map(|(lower, upper)| upper - lower)
            .unwrap_or(0.0)
    }

    pub fn meters_per_point(&self) -> f64 {
        self.distance(self.width, self.height) / self.width.hypot(self.height)
    }
}

fn interval(start: f64, delta: f64, low: f64, high: f64) -> Option<(f64, f64)> {
    if delta == 0.0 {
        return if start >= low && start < high { Some((0.0, 1.0)) } else { None };
    }
    let first = (low - start) / delta;
    let second = (high - start) / delta;
    let lower = first.min(second).max(0.0);
    let upper = first.max(second).min(1.0);
    if upper > lower { Some((lower, upper)) } else { None }
}

impl CursorDistance {
    pub fn record(&mut self, start_x: f64, start_y: f64, end_x: f64, end_y: f64, length: f64, displays: &[DisplaySpec]) {
        let dx = end_x - start_x;
        let dy = end_y - start_y;
        if let Some(display) = displays.iter().find(|d| d.contains(start_x, start_y) && d.contains(end_x, end_y)) {
            self.points += length;
            self.meters += display.distance(dx, dy);
            return;
        }
        let mut uncovered: Vec<(f64, f64)> = vec![(0.0, 1.0)];
        let mut covered_frac = 0.0_f64;
        let mut covered_meters = 0.0_f64;
        for display in displays {
            let Some((d0, d1)) = display.segment_interval(start_x, start_y, dx, dy) else {
                continue;
            };
            let mut next_uncovered = Vec::with_capacity(uncovered.len() + 1);
            let mut display_frac = 0.0_f64;
            for (u0, u1) in uncovered {
                if d1 <= u0 || d0 >= u1 {
                    next_uncovered.push((u0, u1));
                } else {
                    let o0 = u0.max(d0);
                    let o1 = u1.min(d1);
                    if o1 > o0 {
                        display_frac += o1 - o0;
                    }
                    if o0 > u0 {
                        next_uncovered.push((u0, o0));
                    }
                    if u1 > o1 {
                        next_uncovered.push((o1, u1));
                    }
                }
            }
            uncovered = next_uncovered;
            if display_frac > 0.0 {
                covered_frac += display_frac;
                covered_meters += display.distance(dx, dy) * display_frac;
            }
            if uncovered.is_empty() {
                break;
            }
        }
        let clamped_frac = covered_frac.clamp(0.0, 1.0);
        if clamped_frac > 0.0 {
            self.points += length * clamped_frac;
            self.meters += covered_meters;
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct MouseClicks {
    #[serde(default)]
    pub left: u64,
    #[serde(default)]
    pub right: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub middle: Option<u64>,
}

impl MouseClicks {
    pub fn middle_count(&self) -> u64 {
        self.middle.unwrap_or(0)
    }

    pub fn total_count(&self) -> u64 {
        self.left + self.right + self.middle_count()
    }

    pub fn has_clicks(&self) -> bool {
        self.left > 0 || self.right > 0 || self.middle_count() > 0
    }

    pub fn record(&mut self, button: MouseButton) {
        match button {
            MouseButton::Left => self.left += 1,
            MouseButton::Right => self.right += 1,
            MouseButton::Middle => self.middle = Some(self.middle_count() + 1),
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MouseScroll {
    #[serde(default)]
    pub vertical_points: f64,
    #[serde(default)]
    pub horizontal_points: f64,
    #[serde(default)]
    pub notches: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub discrete_notches: Option<u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub continuous_points: Option<f64>,
}

impl MouseScroll {
    /// Stateless single-event conversion using the reference scroll scale (no cross-event remainder accumulation).
    pub fn normalize_wheel_delta(raw_delta: i16, horizontal: bool) -> (f64, f64, u64) {
        let abs_delta = (raw_delta as i32).unsigned_abs();
        if abs_delta == 0 {
            return (0.0, 0.0, 0);
        }
        let ticks = abs_delta as f64 / WIN_WHEEL_DELTA;
        let pts = ticks * POINTS_PER_NOTCH;
        let notches = (abs_delta / WIN_WHEEL_DELTA_UNITS) as u64;
        if horizontal {
            (0.0, pts, notches)
        } else {
            (pts, 0.0, notches)
        }
    }

    pub fn record(&mut self, vertical: f64, horizontal: f64, notches: u64) {
        if vertical > 0.0 && vertical.is_finite() {
            self.vertical_points += vertical;
        }
        if horizontal > 0.0 && horizontal.is_finite() {
            self.horizontal_points += horizontal;
        }
        self.notches += notches;
    }

    pub fn record_with_continuous(
        &mut self,
        vertical: f64,
        horizontal: f64,
        notches: u64,
        continuous: Option<f64>,
    ) {
        self.record_with_discrete(vertical, horizontal, notches, None, continuous);
    }

    pub fn record_with_discrete(
        &mut self,
        vertical: f64,
        horizontal: f64,
        notches: u64,
        discrete_notches: Option<u64>,
        continuous: Option<f64>,
    ) {
        self.discrete_notches = match (self.discrete_notches, discrete_notches) {
            (None, None) => None,
            (a, b) => Some(a.unwrap_or(self.notches) + b.unwrap_or(notches)),
        };
        self.record(vertical, horizontal, notches);
        if let Some(c) = continuous {
            if c >= 0.0 && c.is_finite() {
                self.continuous_points = Some(self.continuous_points.unwrap_or(0.0) + c);
            }
        }
    }

    pub fn total_meters(&self) -> f64 {
        (self.vertical_points + self.horizontal_points) * REFERENCE_METERS_PER_POINT
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RhythmBucket {
    #[serde(default)]
    pub presses: u64,
    #[serde(default)]
    pub meters: f64,
    #[serde(default)]
    pub active_minutes: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mouse_clicks: Option<MouseClicks>,
}

impl RhythmBucket {
    pub fn add(&mut self, presses: u64, meters: f64, click: Option<MouseButton>, active_minute: bool) {
        self.presses += presses;
        self.meters += meters;
        if active_minute {
            self.active_minutes = (self.active_minutes + 1).min(15);
        }
        if let Some(btn) = click {
            self.mouse_clicks.get_or_insert_with(MouseClicks::default).record(btn);
        }
    }

    pub fn merge(&mut self, other: &Self) {
        self.presses += other.presses;
        self.meters += other.meters;
        self.active_minutes += other.active_minutes;
        if let Some(c) = &other.mouse_clicks {
            let target = self.mouse_clicks.get_or_insert_with(MouseClicks::default);
            target.left += c.left;
            target.right += c.right;
            let mid = target.middle_count() + c.middle_count();
            target.middle = if mid > 0 { Some(mid) } else { None };
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DailyActivity {
    /// Legacy days do not claim full coverage. Keep explicit partial evidence on restore.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub partial: bool,
    #[serde(default)]
    pub presses: u64,
    #[serde(default)]
    pub distance: f64,
    #[serde(default)]
    pub keys: BTreeMap<String, u64>,
    #[serde(default)]
    pub shortcuts: BTreeMap<String, u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub observed_seconds: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shortcut_keys_observed: Option<u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub screen_distance: Option<CursorDistance>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rhythm: Option<BTreeMap<u32, RhythmBucket>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mouse_clicks: Option<MouseClicks>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scroll: Option<MouseScroll>,
}

impl DailyActivity {
    pub fn cursor_meters(&self, estimated_meters_per_point: f64) -> f64 {
        let measured = self.screen_distance.as_ref();
        let measured_meters = measured.map(|d| d.meters).unwrap_or(0.0);
        let measured_pts = measured.map(|d| d.points).unwrap_or(0.0);
        measured_meters + (self.distance - measured_pts).max(0.0) * estimated_meters_per_point
    }

    pub fn record_key(&mut self, key_name: &str, shortcut_id: Option<&str>, count_shortcuts: bool) {
        if count_shortcuts && !is_non_primary_key(key_name) {
            if self.shortcut_keys_observed.is_none() {
                let prior = if self.shortcuts.is_empty() {
                    0
                } else {
                    self.keys
                        .iter()
                        .filter(|(k, _)| !is_non_primary_key(k))
                        .map(|(_, v)| *v)
                        .sum()
                };
                self.shortcut_keys_observed = Some(prior);
            }
            if let Some(obs) = self.shortcut_keys_observed.as_mut() {
                *obs += 1;
            }
        }
        self.presses += 1;
        *self.keys.entry(key_name.to_string()).or_insert(0) += 1;
        if count_shortcuts {
            if let Some(id) = shortcut_id {
                *self.shortcuts.entry(id.to_string()).or_insert(0) += 1;
            }
        }
    }

    pub fn merge_additive(&mut self, other: &Self, estimated_meters_per_point: f64) {
        let self_meters = self.cursor_meters(estimated_meters_per_point);
        let other_meters = other.cursor_meters(estimated_meters_per_point);
        self.partial |= other.partial;
        self.presses += other.presses;
        self.distance += other.distance;
        for (k, v) in &other.keys {
            *self.keys.entry(k.clone()).or_insert(0) += v;
        }
        for (k, v) in &other.shortcuts {
            *self.shortcuts.entry(k.clone()).or_insert(0) += v;
        }
        if let Some(obs) = other.observed_seconds {
            self.observed_seconds = Some(self.observed_seconds.unwrap_or(0.0).max(obs));
        }
        if let Some(sk) = other.shortcut_keys_observed {
            self.shortcut_keys_observed = Some(self.shortcut_keys_observed.unwrap_or(0) + sk);
        }
        if self.screen_distance.is_some() || other.screen_distance.is_some() {
            let total_pts = self.distance; // already summed above
            self.screen_distance = Some(CursorDistance {
                points: total_pts,
                meters: self_meters + other_meters,
            });
        }
        if let Some(other_rhythm) = &other.rhythm {
            let target = self.rhythm.get_or_insert_with(BTreeMap::new);
            for (slot, bucket) in other_rhythm {
                let existing = target.entry(*slot).or_default();
                let minutes = existing.active_minutes.max(bucket.active_minutes);
                existing.merge(bucket);
                existing.active_minutes = minutes.min(15);
            }
        }
        if let Some(clicks) = &other.mouse_clicks {
            let target = self.mouse_clicks.get_or_insert_with(MouseClicks::default);
            target.left += clicks.left;
            target.right += clicks.right;
            let mid = target.middle_count() + clicks.middle_count();
            target.middle = if mid > 0 { Some(mid) } else { None };
        }
        if let Some(sc) = &other.scroll {
            let target = self.scroll.get_or_insert_with(MouseScroll::default);
            target.record_with_discrete(
                sc.vertical_points,
                sc.horizontal_points,
                sc.notches,
                sc.discrete_notches,
                sc.continuous_points,
            );
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SharedScore {
    pub day: String,
    #[serde(default)]
    pub presses: u64,
    #[serde(default)]
    pub distance: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ChallengeScore {
    pub day: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub top_key: Option<String>,
    pub key_count: u64,
    pub key_total: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub alt_key: Option<String>,
    pub alt_key_count: u64,
    pub meters: f64,
    pub left_clicks: u64,
    pub right_clicks: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scroll_meters: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scroll_notches: Option<u64>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ChallengeActivity {
    #[serde(default)]
    pub keys: BTreeMap<String, u64>,
    #[serde(default)]
    pub meters: f64,
    #[serde(default)]
    pub clicks: MouseClicks,
    #[serde(default)]
    pub scroll_meters: f64,
    #[serde(default)]
    pub scroll_notches: u64,
}

impl ChallengeActivity {
    pub fn has_activity(&self) -> bool {
        !self.keys.is_empty()
            || self.meters > 0.0
            || self.clicks.has_clicks()
            || self.scroll_meters > 0.0
            || self.scroll_notches > 0
    }

    pub fn to_score(&self, day: &str) -> ChallengeScore {
        let top = self
            .keys
            .iter()
            .filter(|(k, v)| **v > 0 && k.as_str() != UNKNOWN_KEY)
            .max_by(|a, b| a.1.cmp(b.1).then_with(|| b.0.cmp(a.0)));
        let alt = self
            .keys
            .iter()
            .filter(|(k, v)| **v > 0 && k.as_str() != "退格" && k.as_str() != "空格" && k.as_str() != UNKNOWN_KEY)
            .max_by(|a, b| a.1.cmp(b.1).then_with(|| b.0.cmp(a.0)));
        let key_total: u64 = self.keys.values().sum();
        ChallengeScore {
            day: day.to_string(),
            top_key: top.map(|(k, _)| k.clone()),
            key_count: top.map(|(_, v)| *v).unwrap_or(0),
            key_total,
            alt_key: alt.map(|(k, _)| k.clone()),
            alt_key_count: alt.map(|(_, v)| *v).unwrap_or(0),
            meters: self.meters,
            left_clicks: self.clicks.left,
            right_clicks: self.clicks.right,
            scroll_meters: Some(self.scroll_meters),
            scroll_notches: Some(self.scroll_notches),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ExternalDeviceSnapshot {
    pub device_id: String,
    pub label: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub platform: Option<String>,
    pub imported_at: String,
    pub days: BTreeMap<String, DailyActivity>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityFile {
    #[serde(default)]
    pub days: BTreeMap<String, DailyActivity>,
    #[serde(default)]
    pub shared: BTreeMap<String, SharedScore>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub challenge: Option<BTreeMap<String, ChallengeActivity>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group_shared: Option<BTreeMap<String, BTreeMap<String, SharedScore>>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group_challenge: Option<BTreeMap<String, BTreeMap<String, ChallengeActivity>>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unlocked_shortcuts: Option<BTreeMap<String, String>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub external_devices: Option<BTreeMap<String, ExternalDeviceSnapshot>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalHistoryBackup {
    pub version: u32,
    pub exported_at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub device_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub device_label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub platform: Option<String>,
    pub days: BTreeMap<String, DailyActivity>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unlocked_shortcuts: Option<BTreeMap<String, String>>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum BackupImportMode {
    Merge,
    Replace,
    ExternalDevice,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkdayStreakStats {
    pub current_streak: u32,
    pub longest_streak: u32,
    pub weekend_bonus_days: u32,
    pub best_press_day: Option<(String, u64)>,
    pub best_distance_day: Option<(String, f64)>,
}

fn default_appearance() -> String {
    "system".to_string()
}

fn default_language() -> String {
    "system".to_string()
}

fn default_keyboard_layout() -> String {
    "macbook".to_string()
}

pub fn normalize_language_name(raw: &str) -> String {
    match raw.trim() {
        "zh-Hans" | "zh" => "zh-Hans".to_string(),
        "en" => "en".to_string(),
        _ => "system".to_string(),
    }
}

pub fn normalize_keyboard_layout(raw: &str) -> String {
    match raw.trim() {
        "compact60" | "macbook" | "ansi75" | "tkl87" | "full104" => raw.trim().to_string(),
        _ => "macbook".to_string(),
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DailyGoalsConfig {
    #[serde(default = "default_press_goal")]
    pub daily_press_goal: u64,
    #[serde(default = "default_cursor_goal")]
    pub daily_cursor_goal_meters: f64,
    #[serde(default = "default_hand_care_cap")]
    pub hand_care_press_cap: u64,
    #[serde(default = "default_sedentary_cap")]
    pub sedentary_minutes_cap: u64,
    #[serde(default = "default_true")]
    pub reminders_enabled: bool,
}

fn default_press_goal() -> u64 { 12_000 }
fn default_cursor_goal() -> f64 { 150.0 }
fn default_hand_care_cap() -> u64 { 25_000 }
fn default_sedentary_cap() -> u64 { 50 }
fn default_true() -> bool { true }

impl Default for DailyGoalsConfig {
    fn default() -> Self {
        Self {
            daily_press_goal: default_press_goal(),
            daily_cursor_goal_meters: default_cursor_goal(),
            hand_care_press_cap: default_hand_care_cap(),
            sedentary_minutes_cap: default_sedentary_cap(),
            reminders_enabled: true,
        }
    }
}

pub fn normalize_theme_name(raw: &str) -> String {
    match raw.trim() {
        "ocean" => "ocean".to_string(),
        "cyber" => "cyber".to_string(),
        "matcha" | "forest" => "matcha".to_string(),
        "amber" | "sunset" => "amber".to_string(),
        "sakura" => "sakura".to_string(),
        _ => "ocean".to_string(),
    }
}

pub fn normalize_appearance_name(raw: &str) -> String {
    match raw.trim() {
        "light" => "light".to_string(),
        "dark" => "dark".to_string(),
        _ => "system".to_string(),
    }
}

pub const OFFICIAL_FRIENDS_ENDPOINT: &str = "https://keymouserank.objwep.chatgpt.site";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub device_id: String,
    pub device_label: String,
    pub collect_activity: bool,
    pub counts_shortcuts: bool,
    pub autostart: bool,
    pub theme: String,
    #[serde(default = "default_appearance")]
    pub appearance: String,
    pub service_mode: String,
    pub custom_endpoint: String,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sync_folder: Option<String>,
    #[serde(default = "default_keyboard_layout")]
    pub keyboard_layout: String,
    #[serde(default)]
    pub goals: DailyGoalsConfig,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            device_id: uuid::Uuid::new_v4().to_string(),
            device_label: "我的 Windows".to_string(),
            collect_activity: false,
            counts_shortcuts: true,
            autostart: false,
            theme: "ocean".to_string(),
            appearance: "system".to_string(),
            service_mode: "official".to_string(),
            custom_endpoint: OFFICIAL_FRIENDS_ENDPOINT.to_string(),
            language: "system".to_string(),
            sync_folder: None,
            keyboard_layout: "macbook".to_string(),
            goals: DailyGoalsConfig::default(),
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum TrackingStatus {
    Active,
    Paused,
    Unavailable,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardSnapshot {
    pub status: TrackingStatus,
    pub today: String,
    pub current: DailyActivity,
    pub days: BTreeMap<String, DailyActivity>,
    pub local_days: BTreeMap<String, DailyActivity>,
    pub external_devices: Vec<ExternalDeviceSummary>,
    pub streak: WorkdayStreakStats,
    pub unlocked_shortcuts: BTreeMap<String, String>,
    pub estimated_meters_per_point: f64,
    pub settings: AppSettings,
    pub archived_years_count: usize,
    pub archived_day_count: usize,
    pub sedentary_banner_active: bool,
    pub continuous_active_minutes: u32,
    pub history_revision: u64,
    pub clear_generation: u64,
    pub last_sync_at: Option<String>,
    pub sync_warning: Option<String>,
    pub has_rollback: bool,
    pub storage_warning: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub input_error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExternalDeviceSummary {
    pub device_id: String,
    pub label: String,
    pub platform: Option<String>,
    pub imported_at: String,
    pub day_count: usize,
    pub total_presses: u64,
}
