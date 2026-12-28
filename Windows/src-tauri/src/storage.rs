use crate::history_safety as safety;
use chrono::{DateTime, FixedOffset, Utc};
use std::collections::{BTreeMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

use crate::keymap::{is_non_primary_key, match_shortcut, vk_to_key_name};
use crate::model::{
    normalize_appearance_name, normalize_keyboard_layout, normalize_language_name, normalize_theme_name,
    ActivityFile, AppSettings, BackupImportMode, ChallengeScore, CursorDistance, DailyActivity,
    DashboardSnapshot, DisplaySpec, ExternalDeviceSnapshot, ExternalDeviceSummary, LocalHistoryBackup,
    MouseButton, MouseClicks, MouseScroll, SharedScore, TrackingStatus, POINTS_PER_NOTCH,
    REFERENCE_METERS_PER_POINT, WINDOWS_TO_REFERENCE_POINT_SCALE, WIN_WHEEL_DELTA,
    WIN_WHEEL_DELTA_UNITS,
};
use crate::time_util::{
    beijing_day_key, beijing_now, compute_workday_streak, is_valid_day_key, minute_stamp,
    recent_days, rhythm_slot, today_key,
};

const MOVE_FLUSH_MS: i64 = 250;

#[derive(Debug, Clone)]
struct PendingMove {
    day: String,
    minute_stamp: i64,
    started_at_ms: i64,
    last_at: DateTime<FixedOffset>,
    ref_points: f64,
    meters: f64,
}

#[derive(Debug, Clone)]
struct PendingScroll {
    day: String,
    minute_stamp: i64,
    started_at_ms: i64,
    last_at: DateTime<FixedOffset>,
    vertical_points: f64,
    horizontal_points: f64,
    notches: u64,
    discrete_notches: u64,
    continuous_points: f64,
}

pub struct ActivityEngine {
    pub(crate) privacy: crate::privacy::Privacy,
    #[cfg(windows)]
    pub(crate) policy_changed_at: u64,
    data_dir: PathBuf,
    activity_path: PathBuf,
    settings_path: PathBuf,
    pub data: ActivityFile,
    pub archived_days: BTreeMap<String, DailyActivity>,
    pub settings: AppSettings,
    pub status: TrackingStatus,
    pub is_suspended: bool,
    pub session_locked: bool,
    pub session_disconnected: bool,
    pub input_unavailable: bool,
    pub input_error: Option<String>,
    pub storage_warning: Option<String>,
    pub displays: Vec<DisplaySpec>,
    pub estimated_meters_per_point: f64,
    pub active_shared_member_ids: HashSet<String>,
    pub active_challenge_member_ids: HashSet<String>,
    unreadable: bool,
    archive_warning: Option<String>,
    archive_write_failed: bool,
    failed_years: HashSet<String>,
    pub sync_dirty: bool,
    pub last_sync_at: Option<String>,
    pub sync_warning: Option<String>,
    pub history_revision: u64,
    clear_generation: u64,
    pub(crate) rotation: crate::rotation::Rotation,
    dirty: bool,
    ui_dirty: bool,
    last_point: Option<(f64, f64)>,
    last_point_day: Option<String>,
    rhythm_day: Option<String>,
    active_rhythm_minutes: HashSet<i64>,
    observed_at: Option<DateTime<FixedOffset>>,
    pending_move: Option<PendingMove>,
    pending_scroll: Option<PendingScroll>,
    wheel_remainder_day: Option<String>,
    wheel_vertical_remainder: u32,
    wheel_horizontal_remainder: u32,
    wheel_scroll_lines: Option<u32>,
    wheel_scroll_chars: Option<u32>,
    last_active_minute_stamp: Option<i64>,
    pub continuous_minutes: u32,
    last_rest_notified_sec: Option<i64>,
    pub sedentary_banner_active: bool,
}

impl ActivityEngine {
    pub fn load(data_dir: &Path) -> Self {
        let activity_path = data_dir.join("activity.json");
        let settings_path = data_dir.join("settings.json");
        let mut storage_warning = None;

        let mut settings: AppSettings = match fs::read(&settings_path) {
            Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_default(),
            Err(_) => AppSettings::default(),
        };
        settings.theme = normalize_theme_name(&settings.theme);
        settings.appearance = normalize_appearance_name(&settings.appearance);
        settings.language = normalize_language_name(&settings.language);
        settings.keyboard_layout = normalize_keyboard_layout(&settings.keyboard_layout);

        let mut data = match fs::read(&activity_path) {
            Ok(bytes) => match serde_json::from_slice::<ActivityFile>(&bytes) {
                Ok(parsed) if safety::validate(&parsed.days, None).is_ok() => parsed,
                _ => {
                    storage_warning = Some("历史记录无法读取，清除本机历史后可重新保存。".to_string());
                    ActivityFile::default()
                }
            },
            Err(e) => {
                if e.kind() != std::io::ErrorKind::NotFound {
                    storage_warning = Some("无法读取本机记录，已暂停覆盖。".into());
                }
                ActivityFile::default()
            }
        };
        let (mut archived_days, failed) = safety::load(data_dir);
        let mut archive_write_failed = false;
        let mut archive_warning = (!failed.is_empty()).then(|| safety::ARCHIVE_ERROR.to_string());
        if storage_warning.is_none() {
            if let Err(e) = safety::roll(data_dir, &mut data, &mut archived_days, &failed, &today_key()[..4]) {
                archive_write_failed = true;
                archive_warning = Some(e);
            }
        }
        Self::backfill_unlocked_shortcuts(&mut data, &archived_days);

        // Only a verified protected ledger can re-enable a prior shortcut choice.
        // A missing ledger with existing files cannot be treated as a fresh install.
        let fresh = settings_path.try_exists().ok() == Some(false)
            && activity_path.try_exists().ok() == Some(false);
        let privacy = crate::privacy::Privacy::load(
            settings.collect_activity, settings.counts_shortcuts && fresh,
        );
        (settings.collect_activity, settings.counts_shortcuts) = privacy.settings();
        let status = if privacy.blocked() {
            TrackingStatus::Paused
        } else {
            TrackingStatus::Active
        };

        let engine = Self {
            rotation: crate::rotation::Rotation::load(&privacy),
            privacy,
            #[cfg(windows)]
            policy_changed_at: unsafe { windows_sys::Win32::System::SystemInformation::GetTickCount64() },
            data_dir: data_dir.to_path_buf(),
            activity_path,
            settings_path,
            data,
            archived_days,
            settings,
            status,
            is_suspended: false,
            session_locked: false,
            session_disconnected: false,
            input_unavailable: false,
            input_error: None,
            unreadable: storage_warning.is_some(),
            archive_warning,
            archive_write_failed,
            failed_years: failed,
            sync_dirty: true,
            last_sync_at: None,
            sync_warning: None,
            history_revision: 0,
            clear_generation: 0,
            storage_warning,
            displays: Vec::new(),
            estimated_meters_per_point: REFERENCE_METERS_PER_POINT,
            active_shared_member_ids: HashSet::new(),
            active_challenge_member_ids: HashSet::new(),
            dirty: false,
            ui_dirty: false,
            last_point: None,
            last_point_day: None,
            rhythm_day: None,
            active_rhythm_minutes: HashSet::new(),
            observed_at: None,
            pending_move: None,
            pending_scroll: None,
            wheel_remainder_day: None,
            wheel_vertical_remainder: 0,
            wheel_horizontal_remainder: 0,
            wheel_scroll_lines: None,
            wheel_scroll_chars: None,
            last_active_minute_stamp: None,
            continuous_minutes: 0,
            last_rest_notified_sec: None,
            sedentary_banner_active: false,
        };
        engine.save_settings();
        engine
    }

    pub fn retry_archive(&mut self) -> Result<(), String> {
        if self.unreadable {
            return Err(safety::ARCHIVE_ERROR.into());
        }
        self.flush_pending();
        let (archives, failed) = safety::load(&self.data_dir);
        // Install records and failure markers from the same scan. A second
        // damaged year must not turn a newly verified day into an empty day.
        self.archived_days = archives;
        self.failed_years = failed;
        if !self.failed_years.is_empty() {
            self.archive_warning = Some(safety::ARCHIVE_ERROR.into());
            self.history_revision += 1;
            return Err(safety::ARCHIVE_ERROR.into());
        }
        let result = safety::roll(
            &self.data_dir,
            &mut self.data,
            &mut self.archived_days,
            &self.failed_years,
            &today_key()[..4],
        );
        self.archive_write_failed = result.is_err();
        self.archive_warning = result.clone().err();
        self.history_revision += 1;
        result
    }

    pub fn set_displays(&mut self, displays: Vec<DisplaySpec>) {
        self.estimated_meters_per_point = displays
            .first()
            .map(|d| d.meters_per_point() / WINDOWS_TO_REFERENCE_POINT_SCALE)
            .unwrap_or(REFERENCE_METERS_PER_POINT);
        self.displays = displays;
        self.reset_input_state();
    }

    pub fn set_wheel_scroll_settings(
        &mut self,
        vertical_lines: Option<u32>,
        horizontal_chars: Option<u32>,
    ) {
        self.wheel_scroll_lines = vertical_lines.filter(|&v| v <= 100);
        self.wheel_scroll_chars = horizontal_chars.filter(|&v| v <= 100);
    }

    fn clear_wheel_remainders(&mut self) {
        self.wheel_remainder_day = None;
        self.wheel_vertical_remainder = 0;
        self.wheel_horizontal_remainder = 0;
    }

    pub fn set_collect_activity(&mut self, enabled: bool) {
        let _ = self.privacy.collect(enabled);
        self.apply_privacy();
        if !enabled {
            self.clear_wheel_remainders();
            self.flush_pending();
            self.save();
        }
    }

    pub(crate) fn apply_privacy(&mut self) {
        if !(self.is_suspended || self.session_locked || self.session_disconnected) {
            (self.settings.collect_activity, self.settings.counts_shortcuts) = self.privacy.settings();
            self.save_settings();
        }
        self.reset_input_state();
        self.refresh_status();
        self.ui_dirty = true;
        #[cfg(windows)]
        { self.policy_changed_at = unsafe { windows_sys::Win32::System::SystemInformation::GetTickCount64() }; }
        #[cfg(not(test))]
        crate::friends::pause_scores(!self.privacy.can_send());
    }

    fn session_changed(&mut self) {
        self.rotation.invalidate();
        self.privacy.session(self.is_suspended || self.session_locked || self.session_disconnected);
        self.apply_privacy();
    }

    pub(crate) fn shutdown(&mut self, clean: bool) {
        self.flush_pending();
        self.save();
        self.privacy.shutdown(clean && !self.dirty);
        self.refresh_status();
    }

    // Both the tray and the webview enter under the same engine lock.
    pub(crate) fn execute_task(&mut self, q: &serde_json::Value) -> Result<(), String> {
        self.privacy.advance_day(&today_key());
        let available = self.status == TrackingStatus::Active && !self.input_unavailable;
        let result = self
            .privacy
            .task_command(q, available, std::time::Instant::now());
        if result.is_err() && self.privacy.blocked() {
            self.apply_privacy()
        }
        result?;
        if matches!(q["op"].as_str(), Some("start" | "resume" | "repeat")) {
            self.privacy_boundary();
            #[cfg(windows)]
            {
                self.policy_changed_at =
                    unsafe { windows_sys::Win32::System::SystemInformation::GetTickCount64() };
            }
        }
        Ok(())
    }
    pub(crate) fn privacy_boundary(&mut self) {
        self.flush_pending();
        self.clear_wheel_remainders();
        self.last_point = None;
        self.last_point_day = None;
    }

    pub fn set_suspended(&mut self, suspended: bool) {
        self.is_suspended = suspended;
        self.session_changed();
        if suspended {
            self.flush_pending();
            self.save();
        }
    }

    pub fn set_session_locked(&mut self, locked: bool) {
        self.session_locked = locked;
        self.session_changed();
        if locked {
            self.flush_pending();
            self.save();
        }
    }

    pub fn set_session_disconnected(&mut self, disconnected: bool) {
        self.session_disconnected = disconnected;
        self.session_changed();
        if disconnected {
            self.flush_pending();
            self.save();
        }
    }

    pub fn set_input_unavailable(&mut self, unavailable: bool) {
        if unavailable != self.input_unavailable { self.privacy.changed(); }
        self.input_unavailable = unavailable;
        self.refresh_status();
    }

    pub fn set_input_error(&mut self, error: Option<String>) {
        self.input_error = error;
        self.ui_dirty = true;
    }

    pub fn take_ui_dirty(&mut self) -> bool {
        let was = self.ui_dirty;
        self.ui_dirty = false;
        was
    }

    pub fn refresh_status(&mut self) {
        let next = if self.privacy.blocked() || !self.settings.collect_activity || self.is_suspended || self.session_locked || self.session_disconnected {
            TrackingStatus::Paused
        } else if self.input_unavailable {
            TrackingStatus::Unavailable
        } else {
            TrackingStatus::Active
        };
        if next != TrackingStatus::Active { self.privacy.interrupt_task(); }
        if next != self.status {
            self.reset_input_state();
            self.status = next;
            self.ui_dirty = true;
        }
    }

    pub fn reset_input_state(&mut self) {
        self.flush_pending();
        self.clear_wheel_remainders();
        self.last_point = None;
        self.last_point_day = None;
        self.last_active_minute_stamp = None;
        self.continuous_minutes = 0;
    }

    pub fn dismiss_sedentary_banner(&mut self) {
        self.sedentary_banner_active = false;
        self.ui_dirty = true;
    }

    pub fn evaluate_sedentary(&mut self, now_sec: i64, had_input: bool) -> bool {
        if self.status != TrackingStatus::Active {
            return false;
        }
        let stamp = now_sec.div_euclid(60);
        if !had_input {
            if let Some(last) = self.last_active_minute_stamp {
                if stamp - last > 2 {
                    self.continuous_minutes = 0;
                    self.last_active_minute_stamp = None;
                }
            }
            return false;
        }
        if let Some(last) = self.last_active_minute_stamp {
            if stamp == last {
                return false;
            }
            if stamp - last <= 2 {
                self.continuous_minutes += (stamp - last) as u32;
            } else {
                self.continuous_minutes = 1;
            }
        } else {
            self.continuous_minutes = 1;
        }
        self.last_active_minute_stamp = Some(stamp);

        let cap = self.settings.goals.sedentary_minutes_cap;
        if self.settings.goals.reminders_enabled && cap > 0 && u64::from(self.continuous_minutes) >= cap {
            let cooldown_passed = self
                .last_rest_notified_sec
                .map(|t| now_sec - t >= (cap as i64) * 60)
                .unwrap_or(true);
            if cooldown_passed {
                self.last_rest_notified_sec = Some(now_sec);
                self.continuous_minutes = 0;
                self.sedentary_banner_active = true;
                self.ui_dirty = true;
                return true;
            }
        }
        false
    }

    pub fn set_active_groups(&mut self, shared: HashSet<String>, challenge: HashSet<String>) {
        if shared != self.active_shared_member_ids || challenge != self.active_challenge_member_ids {
            self.flush_pending();
            self.clear_wheel_remainders();
            self.last_point = None;
            self.last_point_day = None;
            self.active_shared_member_ids = shared;
            self.active_challenge_member_ids = challenge;
        }
    }

    pub fn record_key_at(
        &mut self,
        now: DateTime<FixedOffset>,
        vk: u16,
        is_e0: bool,
        ctrl: bool,
        shift: bool,
        alt: bool,
        win_key: bool,
    ) {
        if self.status != TrackingStatus::Active {
            return;
        }
        self.flush_pending();
        let day = beijing_day_key(now);
        let key_name = vk_to_key_name(vk, is_e0);
        let shortcut = match_shortcut(vk, ctrl, shift, alt, win_key).map(|s| s.id);
        let counts_shortcuts = self.settings.counts_shortcuts;
        self.privacy.count_task(|row| row.keys += 1);
        self.privacy.key(&day, key_name, shortcut);

        self.data
            .days
            .entry(day.clone())
            .or_default()
            .record_key(key_name, shortcut, counts_shortcuts);

        if counts_shortcuts {
            if let Some(id) = shortcut {
                let unlocked = self.data.unlocked_shortcuts.get_or_insert_with(BTreeMap::new);
                unlocked.entry(id.to_string()).or_insert_with(|| day.clone());
            }
        }

        if !self.active_shared_member_ids.is_empty() {
            let group_shared = self.data.group_shared.get_or_insert_with(BTreeMap::new);
            for mid in &self.active_shared_member_ids {
                let member_days = group_shared.entry(mid.clone()).or_default();
                let score = member_days.entry(day.clone()).or_insert_with(|| SharedScore {
                    day: day.clone(),
                    presses: 0,
                    distance: 0.0,
                });
                score.presses += 1;
            }
        }

        if !is_non_primary_key(key_name) {
            let challenge_ids: Vec<String> = self
                .active_shared_member_ids
                .intersection(&self.active_challenge_member_ids)
                .cloned()
                .collect();
            if !challenge_ids.is_empty() {
                let group_challenge = self.data.group_challenge.get_or_insert_with(BTreeMap::new);
                for mid in challenge_ids {
                    let entries = group_challenge.entry(mid).or_default();
                    let entry = entries.entry(day.clone()).or_default();
                    *entry.keys.entry(key_name.to_string()).or_insert(0) += 1;
                }
            }
        }

        self.record_rhythm(now, &day, 1, 0.0, None);
        self.sync_dirty = true;
        self.dirty = true;
        self.ui_dirty = true;
    }

    pub fn record_cursor_move_at(&mut self, now: DateTime<FixedOffset>, x: f64, y: f64) {
        if self.status != TrackingStatus::Active {
            return;
        }
        let day = beijing_day_key(now);
        let include_motion = self.privacy.timing_task() && self.privacy.task_motion();
        let prev = self.last_point;
        let same_day = self.last_point_day.as_deref() == Some(day.as_str());
        self.last_point = Some((x, y));
        self.last_point_day = Some(day.clone());

        let Some((px, py)) = prev else {
            return;
        };
        if !same_day {
            return;
        }
        let raw_px_segment = (x - px).hypot(y - py);
        if !raw_px_segment.is_finite() || raw_px_segment <= 0.0 {
            return;
        }
        // Scale 96 DPI Windows logical pixels to 72 pt/inch reference points so Mac & Win share one leaderboard scale.
        let ref_points = raw_px_segment * WINDOWS_TO_REFERENCE_POINT_SCALE;

        let mut movement = CursorDistance::default();
        if !self.displays.is_empty() {
            movement.record(px, py, x, y, raw_px_segment, &self.displays);
        }
        let covered_ref_points = (movement.points * WINDOWS_TO_REFERENCE_POINT_SCALE).min(ref_points);
        let fallback_meters = (ref_points - covered_ref_points).max(0.0) * self.estimated_meters_per_point;
        let segment_meters = movement.meters + fallback_meters;
        if include_motion { self.privacy.count_task(|row| row.meters += segment_meters); }
        self.privacy.movement(&day, segment_meters);

        let stamp = minute_stamp(now);
        let now_ms = now.timestamp_millis();
        if let Some(existing) = &self.pending_move {
            if existing.day != day || existing.minute_stamp != stamp {
                self.flush_move_buffer();
            }
        }
        if let Some(move_buf) = self.pending_move.as_mut() {
            move_buf.last_at = now;
            move_buf.ref_points += ref_points;
            move_buf.meters += segment_meters;
            if now_ms - move_buf.started_at_ms >= MOVE_FLUSH_MS {
                self.flush_move_buffer();
            }
        } else {
            self.pending_move = Some(PendingMove {
                day,
                minute_stamp: stamp,
                started_at_ms: now_ms,
                last_at: now,
                ref_points,
                meters: segment_meters,
            });
        }
    }

    pub fn record_click_at(&mut self, now: DateTime<FixedOffset>, button: MouseButton) {
        if self.status != TrackingStatus::Active {
            return;
        }
        self.flush_pending();
        let day = beijing_day_key(now);
        let record = self.data.days.entry(day.clone()).or_default();
        record.mouse_clicks.get_or_insert_with(MouseClicks::default).record(button);
        self.privacy.count_task(|row| match button {
            MouseButton::Left => row.left += 1,
            MouseButton::Middle => row.middle += 1,
            MouseButton::Right => row.right += 1,
        });
        self.privacy.click(&day, button);

        if button != MouseButton::Middle {
            let challenge_ids: Vec<String> = self
                .active_shared_member_ids
                .intersection(&self.active_challenge_member_ids)
                .cloned()
                .collect();
            if !challenge_ids.is_empty() {
                let group_challenge = self.data.group_challenge.get_or_insert_with(BTreeMap::new);
                for mid in challenge_ids {
                    let entries = group_challenge.entry(mid).or_default();
                    entries.entry(day.clone()).or_default().clicks.record(button);
                }
            }
        }

        self.record_rhythm(now, &day, 0, 0.0, Some(button));
        self.sync_dirty = true;
        self.dirty = true;
        self.ui_dirty = true;
    }

    fn estimate_scroll_points(
        &self,
        ticks: f64,
        horizontal: bool,
        cursor_pos: Option<(f64, f64)>,
    ) -> f64 {
        let units = if horizontal {
            self.wheel_scroll_chars
        } else {
            self.wheel_scroll_lines
        };
        if units == Some(0) {
            return 0.0;
        }
        let display = cursor_pos
            .and_then(|(x, y)| self.displays.iter().find(|d| d.contains(x, y)))
            .or_else(|| self.displays.first());
        if let (Some(units), Some(display)) = (units, display) {
            let dip_per_unit = if horizontal { 8.0 } else { 16.0 };
            let eff_dpi = if horizontal {
                display.effective_dpi_x
            } else {
                display.effective_dpi_y
            };
            let meters_per_px = if horizontal {
                display.horizontal_meters_per_px
            } else {
                display.vertical_meters_per_px
            };
            if eff_dpi.is_finite()
                && eff_dpi > 0.0
                && meters_per_px.is_finite()
                && meters_per_px > 0.0
            {
                let meters =
                    ticks * (units as f64) * dip_per_unit * (eff_dpi / 96.0) * meters_per_px;
                if meters.is_finite() && meters > 0.0 {
                    return meters / REFERENCE_METERS_PER_POINT;
                }
            }
        }
        ticks * POINTS_PER_NOTCH
    }

    pub fn record_scroll_at(
        &mut self,
        now: DateTime<FixedOffset>,
        raw_delta: i16,
        horizontal: bool,
    ) {
        self.record_scroll_at_pos(now, raw_delta, horizontal, None);
    }

    pub fn record_scroll_at_pos(
        &mut self,
        now: DateTime<FixedOffset>,
        raw_delta: i16,
        horizontal: bool,
        cursor_pos: Option<(f64, f64)>,
    ) {
        if self.status != TrackingStatus::Active {
            return;
        }
        let abs_delta = (raw_delta as i32).unsigned_abs();
        if abs_delta == 0 {
            return;
        }
        let day = beijing_day_key(now);
        if self.wheel_remainder_day.as_deref() != Some(day.as_str()) {
            self.wheel_remainder_day = Some(day.clone());
            self.wheel_vertical_remainder = 0;
            self.wheel_horizontal_remainder = 0;
        }
        let rem = if horizontal {
            &mut self.wheel_horizontal_remainder
        } else {
            &mut self.wheel_vertical_remainder
        };
        let total_delta = *rem + abs_delta;
        let notches = (total_delta / WIN_WHEEL_DELTA_UNITS) as u64;
        *rem = total_delta % WIN_WHEEL_DELTA_UNITS;

        let ticks = abs_delta as f64 / WIN_WHEEL_DELTA;
        let pts = self.estimate_scroll_points(ticks, horizontal, cursor_pos);
        let (v, h) = if horizontal { (0.0, pts) } else { (pts, 0.0) };
        let (discrete_notches, continuous_points) = if abs_delta % WIN_WHEEL_DELTA_UNITS == 0 {
            ((abs_delta / WIN_WHEEL_DELTA_UNITS) as u64, 0.0)
        } else {
            (0, ticks * POINTS_PER_NOTCH)
        };
        // Same discrete / precision split as the app totals. No inherited wheel fraction.
        self.privacy.count_task(|row| {
            row.notches += discrete_notches;
            row.scroll += continuous_points;
        });
        self.privacy.wheel(&day, discrete_notches, continuous_points);

        let stamp = minute_stamp(now);
        let now_ms = now.timestamp_millis();
        if let Some(existing) = &self.pending_scroll {
            if existing.day != day || existing.minute_stamp != stamp {
                self.flush_scroll_buffer();
            }
        }
        if let Some(scroll_buf) = self.pending_scroll.as_mut() {
            scroll_buf.last_at = now;
            scroll_buf.vertical_points += v;
            scroll_buf.horizontal_points += h;
            scroll_buf.notches += notches;
            scroll_buf.discrete_notches += discrete_notches;
            scroll_buf.continuous_points += continuous_points;
            if now_ms - scroll_buf.started_at_ms >= MOVE_FLUSH_MS {
                self.flush_scroll_buffer();
            }
        } else {
            self.pending_scroll = Some(PendingScroll {
                day,
                minute_stamp: stamp,
                started_at_ms: now_ms,
                last_at: now,
                vertical_points: v,
                horizontal_points: h,
                notches,
                discrete_notches,
                continuous_points,
            });
        }
    }

    pub fn tick_at(&mut self, now: DateTime<FixedOffset>) {
        self.privacy.advance_day(&beijing_day_key(now));
        if self.privacy.expire(now.timestamp()) { self.apply_privacy(); }
        if self.privacy.poll_write().is_err() { self.apply_privacy(); }
        self.flush_pending();
        if let Some(prev) = self.observed_at {
            if beijing_day_key(now) != beijing_day_key(prev) {
                self.clear_wheel_remainders();
                self.history_revision += 1;
                self.ui_dirty = true;
                if !self.unreadable {
                    if let Err(e) = safety::roll(
                        &self.data_dir,
                        &mut self.data,
                        &mut self.archived_days,
                        &self.failed_years,
                        &beijing_day_key(now)[..4],
                    ) {
                        self.archive_write_failed = true;
                        self.archive_warning = Some(e);
                    }
                }
            }
            if self.status == TrackingStatus::Active && self.privacy.global_time_available() {
                let elapsed = (now.timestamp_millis() - prev.timestamp_millis()) as f64 / 1000.0;
                if elapsed > 0.0 && elapsed <= 10.0 {
                    let day = beijing_day_key(now);
                    if beijing_day_key(prev) == day {
                        if let Some(record) = self.data.days.get_mut(&day) {
                            record.observed_seconds = Some(record.observed_seconds.unwrap_or(0.0) + elapsed);
                            self.dirty = true;
                        }
                    }
                }
            }
        }
        self.observed_at = Some(now);
        let _ = self.evaluate_sedentary(now.timestamp(), false);
        self.prune_shared_older_than_30_days(now);
    }

    pub fn flush_pending(&mut self) {
        self.flush_move_buffer();
        self.flush_scroll_buffer();
    }

    fn flush_move_buffer(&mut self) {
        let Some(mv) = self.pending_move.take() else {
            return;
        };
        if mv.ref_points <= 0.0 && mv.meters <= 0.0 {
            return;
        }
        let record = self.data.days.entry(mv.day.clone()).or_default();
        let existing_sd = record.screen_distance.take().unwrap_or_default();
        record.screen_distance = Some(CursorDistance {
            points: existing_sd.points + mv.ref_points,
            meters: existing_sd.meters + mv.meters,
        });
        record.distance += mv.ref_points;

        if !self.active_shared_member_ids.is_empty() {
            let shared_distance = mv.meters / REFERENCE_METERS_PER_POINT;
            let group_shared = self.data.group_shared.get_or_insert_with(BTreeMap::new);
            for mid in &self.active_shared_member_ids {
                let member_days = group_shared.entry(mid.clone()).or_default();
                let score = member_days.entry(mv.day.clone()).or_insert_with(|| SharedScore {
                    day: mv.day.clone(),
                    presses: 0,
                    distance: 0.0,
                });
                score.distance += shared_distance;
            }
        }

        if mv.meters > 0.0 {
            let challenge_ids: Vec<String> = self
                .active_shared_member_ids
                .intersection(&self.active_challenge_member_ids)
                .cloned()
                .collect();
            if !challenge_ids.is_empty() {
                let group_challenge = self.data.group_challenge.get_or_insert_with(BTreeMap::new);
                for mid in challenge_ids {
                    let entries = group_challenge.entry(mid).or_default();
                    entries.entry(mv.day.clone()).or_default().meters += mv.meters;
                }
            }
        }

        self.record_rhythm(mv.last_at, &mv.day, 0, mv.meters, None);
        self.sync_dirty = true;
        self.dirty = true;
        self.ui_dirty = true;
    }

    fn flush_scroll_buffer(&mut self) {
        let Some(sc) = self.pending_scroll.take() else {
            return;
        };
        if sc.vertical_points <= 0.0
            && sc.horizontal_points <= 0.0
            && sc.notches == 0
            && sc.discrete_notches == 0
            && sc.continuous_points <= 0.0
        {
            return;
        }
        let record = self.data.days.entry(sc.day.clone()).or_default();
        record
            .scroll
            .get_or_insert_with(MouseScroll::default)
            .record_with_discrete(
                sc.vertical_points,
                sc.horizontal_points,
                sc.notches,
                Some(sc.discrete_notches),
                Some(sc.continuous_points),
            );
        let delta_meters = (sc.vertical_points + sc.horizontal_points) * REFERENCE_METERS_PER_POINT;
        if delta_meters > 0.0 || sc.notches > 0 {
            let challenge_ids: Vec<String> = self
                .active_shared_member_ids
                .intersection(&self.active_challenge_member_ids)
                .cloned()
                .collect();
            if !challenge_ids.is_empty() {
                let group_challenge = self.data.group_challenge.get_or_insert_with(BTreeMap::new);
                for mid in challenge_ids {
                    let entries = group_challenge.entry(mid).or_default();
                    let item = entries.entry(sc.day.clone()).or_default();
                    item.scroll_meters += delta_meters;
                    item.scroll_notches += sc.notches;
                }
            }
        }
        self.record_rhythm(sc.last_at, &sc.day, 0, 0.0, None);
        self.sync_dirty = true;
        self.dirty = true;
        self.ui_dirty = true;
    }

    fn record_rhythm(
        &mut self,
        dt: DateTime<FixedOffset>,
        day: &str,
        presses: u64,
        meters: f64,
        click: Option<MouseButton>,
    ) {
        if self.rhythm_day.as_deref() != Some(day) {
            self.rhythm_day = Some(day.to_string());
            self.active_rhythm_minutes.clear();
        }
        let stamp = minute_stamp(dt);
        let slot = rhythm_slot(dt);
        let first_in_minute = self.active_rhythm_minutes.insert(stamp);
        let record = self.data.days.entry(day.to_string()).or_default();
        let rhythm = record.rhythm.get_or_insert_with(BTreeMap::new);
        rhythm.entry(slot).or_default().add(presses, meters, click, first_in_minute);
        let _ = self.evaluate_sedentary(dt.timestamp(), true);
    }

    fn prune_shared_older_than_30_days(&mut self, now: DateTime<FixedOffset>) {
        let cutoff = recent_days(30, now.date_naive()).pop().unwrap_or_else(|| beijing_day_key(now));
        if let Some(group_shared) = self.data.group_shared.as_mut() {
            let mut empty_members = Vec::new();
            for (mid, map) in group_shared.iter_mut() {
                let before = map.len();
                map.retain(|day, _| day.as_str() >= cutoff.as_str());
                if map.len() != before {
                    self.dirty = true;
                }
                if map.is_empty() {
                    empty_members.push(mid.clone());
                }
            }
            for mid in empty_members {
                group_shared.remove(&mid);
            }
            if group_shared.is_empty() {
                self.data.group_shared = None;
            }
        }
        if let Some(group_challenge) = self.data.group_challenge.as_mut() {
            let mut empty_members = Vec::new();
            for (mid, map) in group_challenge.iter_mut() {
                let before = map.len();
                map.retain(|day, _| day.as_str() >= cutoff.as_str());
                if map.len() != before {
                    self.dirty = true;
                }
                if map.is_empty() {
                    empty_members.push(mid.clone());
                }
            }
            for mid in empty_members {
                group_challenge.remove(&mid);
            }
            if group_challenge.is_empty() {
                self.data.group_challenge = None;
            }
        }
    }

    pub fn clear_shared_scores(&mut self, member_id: &str) {
        self.flush_pending();
        if let Some(gs) = self.data.group_shared.as_mut() {
            gs.remove(member_id);
            if gs.is_empty() {
                self.data.group_shared = None;
            }
        }
        if let Some(gc) = self.data.group_challenge.as_mut() {
            gc.remove(member_id);
            if gc.is_empty() {
                self.data.group_challenge = None;
            }
        }
        self.dirty = true;
        self.save();
    }

    pub fn clear_challenge_scores(&mut self, member_id: &str) {
        self.flush_pending();
        if let Some(gc) = self.data.group_challenge.as_mut() {
            gc.remove(member_id);
            if gc.is_empty() {
                self.data.group_challenge = None;
            }
        }
        self.dirty = true;
        self.save();
    }

    pub fn scores_for(&mut self, member_id: &str) -> Vec<SharedScore> {
        self.flush_pending();
        let valid: HashSet<String> = recent_days(30, beijing_now().date_naive()).into_iter().collect();
        let mut out: Vec<SharedScore> = self
            .data
            .group_shared
            .as_ref()
            .and_then(|m| m.get(member_id))
            .map(|days| days.values().filter(|s| valid.contains(&s.day)).cloned().collect())
            .unwrap_or_default();
        out.sort_by(|a, b| a.day.cmp(&b.day));
        out
    }

    pub fn challenge_scores_for(&mut self, member_id: &str) -> Vec<ChallengeScore> {
        self.flush_pending();
        let recent = recent_days(30, beijing_now().date_naive());
        let Some(entries) = self.data.group_challenge.as_ref().and_then(|m| m.get(member_id)) else {
            return Vec::new();
        };
        recent
            .into_iter()
            .rev()
            .filter_map(|day| {
                entries.get(&day).filter(|c| c.has_activity()).map(|c| c.to_score(&day))
            })
            .collect()
    }

    pub fn clear_local_history(&mut self) -> Result<(), String> {
        self.start_clear(false)?;
        self.complete_clear()
    }

    pub(crate) fn start_clear(&mut self, extended: bool) -> Result<(), String> {
        let result = self.privacy.begin_wipe(extended);
        self.apply_privacy();
        result
    }

    pub(crate) fn complete_clear(&mut self) -> Result<(), String> {
        let extended = self.privacy.wipe_pending().ok_or("缺少清理范围")?;
        let mut next = self.data.clone();
        if extended {
            next.group_shared = None;
            next.group_challenge = None;
            self.active_shared_member_ids.clear();
            self.active_challenge_member_ids.clear();
        }
        next.days.clear();
        next.unlocked_shortcuts = None;
        safety::replace(&self.data_dir, &next, true)?;
        safety::finish_clear(&self.data_dir)?;
        self.data = next;
        self.pending_move = None;
        self.pending_scroll = None;
        self.archived_days.clear();
        self.archive_warning = None;
        self.archive_write_failed = false;
        self.failed_years.clear();
        self.unreadable = false;
        self.sync_dirty = true;
        self.history_revision += 1;
        self.clear_generation += 1;
        self.rhythm_day = None;
        self.active_rhythm_minutes.clear();
        self.observed_at = None;
        self.storage_warning = None;
        self.reset_input_state();
        self.dirty = true;
        self.save();
        if self.dirty {return Err("清理结果未能核验，请按原范围重试。".into());}
        let result = self.privacy.finish_wipe();
        self.rotation = crate::rotation::Rotation::cleared();
        self.apply_privacy();
        result
    }

    pub(crate) fn journal_available(&self) -> bool {
        !self.unreadable && self.storage_warning.is_none() && !self.session_locked
            && !self.session_disconnected && !self.is_suspended && !self.privacy.local_review_blocked()
    }
    // A journal retry must never roll, rewrite, or clear a write failure.
    pub(crate) fn journal_retry_path(&self, year: &str) -> Option<PathBuf> {
        (self.journal_available() && !self.archive_write_failed && !self.failed_years.contains("")
            && year.len() == 4 && year.bytes().all(|c| c.is_ascii_digit())
            && self.failed_years.contains(year))
            .then(|| self.data_dir.join(format!("archive-{year}.json")))
    }

    pub(crate) fn accept_journal_year(&mut self, year: &str, records: BTreeMap<String, DailyActivity>) {
        self.archived_days.retain(|date, _| !date.starts_with(year));
        self.archived_days.extend(records);
        self.failed_years.remove(year);
        if self.failed_years.is_empty() && !self.archive_write_failed {
            self.archive_warning = None;
        }
        self.history_revision += 1;
    }

    pub(crate) fn journal_verified(&self, day:&str) -> bool {
        self.data.days.contains_key(day) || self.archive_warning.is_none()
            || (!self.failed_years.is_empty() && !self.failed_years.contains("")
                && !self.failed_years.contains(day.get(..4).unwrap_or("")))
    }
    pub(crate) fn history_available(&self) -> bool {
        !self.unreadable && self.storage_warning.is_none() && self.archive_warning.is_none()
    }
    // Bounded reads only. Hot data wins at the archive boundary. No external snapshots.
    pub(crate) fn weekly_read(&self, req: &serde_json::Value) -> Result<serde_json::Value, String> {
        use serde_json::json;
        let today = today_key();
        if self.privacy.weekly_unavailable() || self.unreadable || self.storage_warning.is_some()
            || self.archive_warning.is_some() || self.session_locked || self.session_disconnected {
            return Err("本机历史不可用。".into());
        }
        let mut result = json!({"today":today, "revision":self.privacy.revision, "history":self.history_revision});
        if req.get("rangeStart").is_none() && req.get("rangeEnd").is_none() {
            return Ok(result);
        }
        let label = |k: &str| req[k].as_str().and_then(crate::time_util::parse_day_key).ok_or("日期无效");
        let from = label("rangeStart")?;
        let end = label("rangeEnd")?;
        if end < from || (end - from).num_days() >= 182 || end.to_string() > today {
            return Err("日期无效".into());
        }
        let mut days = json!({});
        for offset in 0..=(end - from).num_days() {
            let key = (from + chrono::Duration::days(offset)).to_string();
            if let Some(d) = self.data.days.get(&key).or_else(|| self.archived_days.get(&key)) {
                let mut row = json!({"keys":d.presses, "meters":d.cursor_meters(self.estimated_meters_per_point)});
                if req["totalsOnly"] != true { row["counts"] = json!(d.keys); }
                if let Some(clicks) = &d.mouse_clicks { row["clicks"] = json!(clicks.total_count()); }
                if let Some(wheel) = &d.scroll { row["notches"] = json!(wheel.discrete_notches.unwrap_or(wheel.notches)); }
                days[key] = row;
            }
        }
        result["days"] = days;
        if req["scan"] == true {
            let start = from.to_string();
            result["earlier"] = json!(self.data.days.keys().chain(self.archived_days.keys()).any(|d| d < &start));
        }
        Ok(result)
    }

    pub fn local_personal_days(&self) -> BTreeMap<String, DailyActivity> {
        let mut out = self.archived_days.clone();
        for (day, rec) in &self.data.days {
            out.insert(day.clone(), rec.clone());
        }
        out
    }

    pub fn combined_days(&self) -> BTreeMap<String, DailyActivity> {
        let mut merged = self.local_personal_days();
        if let Some(externals) = &self.data.external_devices {
            for snapshot in externals.values() {
                for (day, ext_record) in &snapshot.days {
                    merged
                        .entry(day.clone())
                        .and_modify(|existing| existing.merge_additive(ext_record, self.estimated_meters_per_point))
                        .or_insert_with(|| ext_record.clone());
                }
            }
        }
        merged
    }

    pub fn export_backup_json(&mut self) -> Result<String, String> {
        if self.unreadable {return Err(safety::ARCHIVE_ERROR.into())}
        self.flush_pending();
        let backup = LocalHistoryBackup {
            version: 2,
            exported_at: Utc::now().to_rfc3339(),
            device_id: Some(self.settings.device_id.clone()),
            device_label: Some(self.settings.device_label.clone()),
            platform: Some("windows".to_string()),
            days: self.local_personal_days(),
            unlocked_shortcuts: self.data.unlocked_shortcuts.clone(),
        };
        serde_json::to_string_pretty(&backup).map_err(|e| format!("序列化失败: {e}"))
    }

    pub fn validate_backup(raw_json: &str) -> Result<LocalHistoryBackup, String> {
        let backup: LocalHistoryBackup = serde_json::from_str(raw_json)
            .map_err(|_| "备份文件格式无效，无法解析为键鼠汇总记录。".to_string())?;
        if backup.version != 1 && backup.version != 2 {
            return Err("不支持的备份文件版本。".to_string());
        }
        safety::validate(&backup.days,None)?;
        if let Some(unlocked) = &backup.unlocked_shortcuts {
            for unlock_day in unlocked.values() {
                if !is_valid_day_key(unlock_day) {
                    return Err(format!("备份中包含无效解锁日期「{unlock_day}」。"));
                }
            }
        }
        Ok(backup)
    }

    pub fn rollback_json(&self) -> Result<String, String> {
        fs::read_to_string(self.data_dir.join("restore.rollback")).map_err(|_| "无法打开回滚副本。".into())
    }

    pub fn health_check(&self) -> Result<usize, String> {
        if self.unreadable || !safety::load(&self.data_dir).1.is_empty() {
            return Err(safety::ARCHIVE_ERROR.into());
        }
        safety::validate(&self.data.days, None)?;
        if self.activity_path.exists() {
            let raw = fs::read(&self.activity_path).map_err(|_| safety::ARCHIVE_ERROR)?;
            let hot: ActivityFile = serde_json::from_slice(&raw).map_err(|_| safety::ARCHIVE_ERROR)?;
            safety::validate(&hot.days, None)?;
        }
        if self.data_dir.join("restore.rollback").is_file() {
            Self::validate_backup(&self.rollback_json()?)?;
        }
        for (id, peer) in self.data.external_devices.iter().flatten() {
            if id != &peer.device_id || id == &self.settings.device_id {
                return Err("重复或无效设备。".into());
            }
            safety::validate(&peer.days, None)?;
        }
        Ok(self
            .data
            .days
            .keys()
            .filter(|day| self.archived_days.contains_key(*day))
            .count())
    }

    pub fn preview_restore(&self, raw: &str, mode: BackupImportMode) -> Result<serde_json::Value, String> {
        let backup = Self::validate_backup(raw)?;
        let mut counts = [0usize; 4];
        let existing = if mode == BackupImportMode::ExternalDevice {
            let id = backup.device_id.as_deref().unwrap_or_default().trim();
            if id == self.settings.device_id {
                return Err("不能重复合账本机。".into());
            }
            self.data
                .external_devices
                .as_ref()
                .and_then(|m| m.get(id))
                .map(|s| s.days.clone())
                .unwrap_or_default()
        } else {
            self.local_personal_days()
        };
        for (day, row) in &backup.days {
            let i = match existing.get(day) {
                None => 0,
                Some(prev)
                    if prev == row || (mode == BackupImportMode::Merge && safety::contains(prev, row)) =>
                {
                    3
                }
                Some(prev) if mode != BackupImportMode::Merge || safety::contains(row, prev) => 1,
                _ => 2,
            };
            counts[i] += 1;
        }
        Ok(
            serde_json::json!({"source":backup.device_label,"version":backup.version,"first":backup.days.keys().next(),
                              "last":backup.days.keys().next_back(),"counts":counts}),
        )
    }

    pub fn import_backup_json(
        &mut self,
        raw_json: &str,
        mode: BackupImportMode,
        custom_label: Option<String>,
    ) -> Result<usize, String> {
        // Retrying a pending clear must never absorb a newly imported history.
        if self.privacy.wipe_pending().is_some() {
            return Err("本机清理尚未完成，请按原范围重试后再导入。".into());
        }
        let backup = Self::validate_backup(raw_json)?;
        if self.unreadable {return Err(safety::ARCHIVE_ERROR.into())}
        self.flush_pending();
        let mut imported = backup.days.len();
        match mode {
            BackupImportMode::Replace => {
                if self.archive_warning.is_some() {
                    return Err(safety::ARCHIVE_ERROR.into());
                }
                let raw = self.export_backup_json()?;
                Self::validate_backup(&raw)?;
                safety::write(&self.data_dir.join("restore.rollback"), raw.as_bytes())?;
                let mut next = self.data.clone();
                next.days = backup.days.clone();
                next.unlocked_shortcuts = backup.unlocked_shortcuts.clone();
                safety::replace(&self.data_dir, &next, false)?;
                self.data = next;
                self.archived_days.clear();
            }
            BackupImportMode::Merge => {
                let existing=self.local_personal_days();
                for (day, incoming) in &backup.days {
                    if existing
                        .get(day)
                        .is_none_or(|prev| prev != incoming && safety::contains(incoming, prev))
                    {
                        self.data.days.insert(day.clone(), incoming.clone());
                    } else {
                        imported -= 1;
                    }
                }
                if let Some(unlocked) = &backup.unlocked_shortcuts {
                    let target = self.data.unlocked_shortcuts.get_or_insert_with(BTreeMap::new);
                    for (id, d) in unlocked {
                        match target.get(id) {
                            Some(existing) if existing <= d => {}
                            _ => {
                                target.insert(id.clone(), d.clone());
                            }
                        }
                    }
                }
            }
            BackupImportMode::ExternalDevice => {
                if backup.device_id.as_deref().map(str::trim) == Some(self.settings.device_id.as_str()) {
                    return Err("不能将本机重复导入为其他设备。".into());
                }
                let ext_id = backup
                    .device_id
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty() && *s != self.settings.device_id)
                    .map(|s| s.to_string())
                    .unwrap_or_else(|| format!("ext-{}", uuid::Uuid::new_v4()));
                if let Some(old) = self.data.external_devices.as_ref().and_then(|m| m.get(&ext_id)) {
                    if let Ok(prev) = DateTime::parse_from_rfc3339(&old.imported_at) {
                        if !DateTime::parse_from_rfc3339(&backup.exported_at).is_ok_and(|x| x >= prev) {
                            return Err("已有更新的设备快照，已保留现有数据。".into());
                        }
                    }
                }
                let fallback_label = match backup.platform.as_deref() {
                    Some("macos") => "导入的 Mac",
                    Some("windows") => "导入的 Windows",
                    _ => "其他设备",
                };
                let label = custom_label
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .or_else(|| backup.device_label.as_deref().map(str::trim).filter(|s| !s.is_empty()))
                    .unwrap_or(fallback_label)
                    .to_string();
                let snapshot = ExternalDeviceSnapshot {
                    device_id: ext_id.clone(),
                    label,
                    platform: backup.platform.clone(),
                    imported_at: backup.exported_at.clone(),
                    days: backup.days.clone(),
                };
                self.data
                    .external_devices
                    .get_or_insert_with(BTreeMap::new)
                    .insert(ext_id, snapshot);
            }
        }

        if mode != BackupImportMode::ExternalDevice {
            if let Err(e) = safety::roll(
                &self.data_dir,
                &mut self.data,
                &mut self.archived_days,
                &self.failed_years,
                &today_key()[..4],
            ) {
                self.archive_write_failed = true;
                self.archive_warning = Some(e);
            }
            self.sync_dirty = true;
        }
        self.history_revision += 1;
        Self::backfill_unlocked_shortcuts(&mut self.data, &self.archived_days);
        self.storage_warning = None;
        self.dirty = true;
        self.save();
        if let Some(error) = &self.storage_warning {
            return Err(error.clone());
        }
        Ok(imported)
    }

    pub fn sync_folder_now(&mut self) -> Result<usize, String> {
        let result = self.sync_folder(true);
        if let Err(e) = &result {
            self.sync_warning = Some(e.clone());
            self.sync_dirty = true
        }
        result
    }

    pub fn sync_if_needed(&mut self, scan: bool) {
        if self.settings.sync_folder.is_none() || (!scan && !self.sync_dirty) {
            return;
        }
        if let Err(e) = self.sync_folder(self.sync_dirty) {
            self.sync_warning = Some(e);
            self.sync_dirty = true
        }
        self.ui_dirty = true;
    }

    fn sync_folder(&mut self, write: bool) -> Result<usize, String> {
        if self.unreadable {
            return Err(safety::ARCHIVE_ERROR.into());
        }
        let dir = PathBuf::from(
            self.settings
                .sync_folder
                .as_deref()
                .filter(|s| !s.is_empty())
                .ok_or("未配置同步目录。")?,
        );
        if self.privacy.overlaps(&dir) {
            return Err("个人同步目录不得与隐私保护区重叠。".into());
        }
        if !dir.is_dir() {
            return Err("同步目录不可用，已保留快照。".into());
        }
        if write && self.archive_warning.is_some() {
            return Err(safety::ARCHIVE_ERROR.into());
        }
        let own = format!("device-{}.json", self.settings.device_id);
        if write {
            let json = self.export_backup_json()?;
            safety::write_existing(&dir.join(&own), json.as_bytes())?;
            self.last_sync_at = Some(Utc::now().to_rfc3339());
            self.sync_dirty = false;
        }
        let mut candidates: BTreeMap<String, (DateTime<FixedOffset>, ExternalDeviceSnapshot)> = BTreeMap::new();
        let mut conflicts = HashSet::new();
        let mut invalid = false;
        for entry in fs::read_dir(&dir).map_err(|_| "同步目录不可用，已保留快照。")? {
            let Ok(entry) = entry else {
                invalid = true;
                continue;
            };
            let Some(name) = entry.file_name().to_str().map(str::to_string) else {
                continue;
            };
            if !name.starts_with("device-") || !name.ends_with(".json") {
                continue;
            }
            let Some(b) = fs::read_to_string(entry.path())
                .ok()
                .and_then(|raw| Self::validate_backup(&raw).ok())
                .filter(|b| b.version == 2)
            else {
                invalid = true;
                continue;
            };
            let Some(id) = b
                .device_id
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_string)
            else {
                invalid = true;
                continue;
            };
            if id == self.settings.device_id {
                continue;
            }
            let Ok(stamp) = DateTime::parse_from_rfc3339(&b.exported_at) else {
                invalid = true;
                continue;
            };
            let peer = ExternalDeviceSnapshot {
                device_id: id.clone(),
                platform: b.platform,
                label: b.device_label.unwrap_or_else(|| "其他设备".into()),
                imported_at: b.exported_at,
                days: b.days,
            };
            if let Some((prev, other)) = candidates.get(&id) {
                if stamp < *prev {
                    continue;
                }
                if stamp == *prev {
                    if other.days != peer.days || other.label != peer.label || other.platform != peer.platform {
                        conflicts.insert(id);
                    }
                    continue;
                }
            }
            conflicts.remove(&id);
            candidates.insert(id, (stamp, peer));
        }
        let mut changed = 0;
        for (id, (stamp, peer)) in candidates {
            if conflicts.contains(&id) {
                continue;
            }
            let map = self.data.external_devices.get_or_insert_with(BTreeMap::new);
            if let Some(old) = map.get(&id) {
                if let Ok(prev) = DateTime::parse_from_rfc3339(&old.imported_at) {
                    if stamp <= prev {
                        if stamp == prev
                            && (old.days != peer.days
                                || old.label != peer.label
                                || old.platform != peer.platform)
                        {
                            conflicts.insert(id);
                        }
                        continue;
                    }
                }
            }
            map.insert(id, peer);
            changed += 1;
        }
        self.sync_warning = (invalid || !conflicts.is_empty())
            .then(|| "跳过无效或同一时间内容冲突的快照，请手动核对备份。".into());
        if changed > 0 {
            self.history_revision += 1;
            self.dirty = true;
            self.save();
        }
        Ok(changed)
    }

    pub fn remove_external_device(&mut self, device_id: &str) -> bool {
        let Some(map) = self.data.external_devices.as_mut() else {
            return false;
        };
        let removed = map.remove(device_id).is_some();
        if map.is_empty() {
            self.data.external_devices = None;
        }
        if removed {
            self.history_revision+=1;
            self.dirty = true;
            self.save();
        }
        removed
    }

    pub fn export_summary_csv(&mut self) -> String {
        self.flush_pending();
        let days = self.combined_days();
        let mut lines = vec![
            "date,presses,cursor_meters,left_clicks,right_clicks,active_minutes,shortcuts,middle_clicks,scroll_meters,scroll_notches".to_string()
        ];
        for (day, record) in &days {
            let meters = record.cursor_meters(self.estimated_meters_per_point);
            let left = record.mouse_clicks.as_ref().map(|c| c.left).unwrap_or(0);
            let right = record.mouse_clicks.as_ref().map(|c| c.right).unwrap_or(0);
            let middle = record.mouse_clicks.as_ref().map(|c| c.middle_count()).unwrap_or(0);
            let active_min: u64 = record
                .rhythm
                .as_ref()
                .map(|r| r.values().map(|b| b.active_minutes).sum())
                .unwrap_or(0);
            let shortcuts: u64 = record.shortcuts.values().sum();
            let scroll_meters = record.scroll.as_ref().map(|s| s.total_meters()).unwrap_or(0.0);
            let scroll_notches = record.scroll.as_ref().map(|s| s.notches).unwrap_or(0);
            lines.push(format!(
                "{},{},{:.2},{},{},{},{},{},{:.2},{}",
                day, record.presses, meters, left, right, active_min, shortcuts, middle, scroll_meters, scroll_notches
            ));
        }
        format!("\u{FEFF}{}\n", lines.join("\n"))
    }

    pub fn snapshot(&mut self) -> DashboardSnapshot {
        self.flush_pending();
        let today = today_key();
        let days = self.combined_days();
        let current = days.get(&today).cloned().unwrap_or_default();
        let streak = compute_workday_streak(&days, &today, self.estimated_meters_per_point);
        let external_devices = self
            .data
            .external_devices
            .as_ref()
            .map(|m| {
                m.values()
                    .map(|ext| ExternalDeviceSummary {
                        device_id: ext.device_id.clone(),
                        label: ext.label.clone(),
                        platform: ext.platform.clone(),
                        imported_at: ext.imported_at.clone(),
                        day_count: ext.days.len(),
                        total_presses: ext.days.values().map(|d| d.presses).sum(),
                    })
                    .collect()
            })
            .unwrap_or_default();

        let archived_years: HashSet<&str> = self.archived_days.keys().filter_map(|k| k.get(..4)).collect();
        let archived_years_count = archived_years.len();
        let archived_day_count = self.archived_days.len();
        let local_days = self.local_personal_days();

        DashboardSnapshot {
            status: self.status,
            today,
            current,
            days,
            local_days,
            external_devices,
            streak,
            unlocked_shortcuts: self.data.unlocked_shortcuts.clone().unwrap_or_default(),
            estimated_meters_per_point: self.estimated_meters_per_point,
            settings: self.settings.clone(),
            archived_years_count,
            archived_day_count,
            sedentary_banner_active: self.sedentary_banner_active,
            continuous_active_minutes: self.continuous_minutes,
            storage_warning: self.storage_warning.clone().or(self.archive_warning.clone()),
            history_revision: self.history_revision,
            clear_generation: self.clear_generation,
            last_sync_at: self.last_sync_at.clone(),
            sync_warning: self.sync_warning.clone(),
            has_rollback: self.data_dir.join("restore.rollback").is_file(),
            input_error: self.input_error.clone(),
        }
    }

    pub fn save(&mut self) { self.save_inner(false); }
    pub(crate) fn save_periodic(&mut self) { self.save_inner(true); }
    fn save_inner(&mut self, periodic: bool) {
        self.flush_pending();
        let result = if periodic { self.privacy.schedule_flush() } else { self.privacy.flush() };
        if result.is_err() {
            self.apply_privacy();
        }
        if !self.dirty || self.unreadable {
            return;
        }
        if let Ok(bytes) = serde_json::to_vec(&self.data) {
            if safety::write(&self.activity_path, &bytes).is_ok() {
                self.dirty = false;
                self.storage_warning = None;
                return;
            }
        }
        self.storage_warning = Some("无法保存累计数据，应用会继续尝试保存。".to_string());
    }

    pub fn save_settings(&self) {
        if let Some(parent) = self.settings_path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        if let Ok(bytes) = serde_json::to_vec_pretty(&self.settings) {
            let tmp = self.settings_path.with_extension("json.tmp");
            if fs::write(&tmp, &bytes).is_ok() {
                let _ = fs::rename(&tmp, &self.settings_path);
            }
        }
    }

    fn backfill_unlocked_shortcuts(data: &mut ActivityFile, archived: &BTreeMap<String, DailyActivity>) {
        let mut unlocked = data.unlocked_shortcuts.clone().unwrap_or_default();
        let mut changed = false;
        for (day, record) in archived.iter().chain(data.days.iter()) {
            for (id, count) in &record.shortcuts {
                if *count > 0 && !unlocked.contains_key(id) {
                    unlocked.insert(id.clone(), day.clone());
                    changed = true;
                }
            }
        }
        if changed && !unlocked.is_empty() {
            data.unlocked_shortcuts = Some(unlocked);
        }
    }
}
