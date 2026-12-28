mod floating;
mod rotation;
mod worry_crusher;
pub mod friends;
mod history_safety;
mod journal;
mod privacy;
mod privacy_api;
use privacy_api::stop_group;
#[cfg(windows)]
use privacy_api::conceal_windows;
#[cfg(any(windows, test))]
mod publisher;
#[cfg(any(windows, test))]
mod identity_cache;
#[cfg(windows)]
mod win_identity;
pub mod keymap;
pub mod model;
pub mod storage;
pub mod time_util;
pub mod tray;
pub mod win_input;
pub mod win_session;
pub mod win_system;

use std::sync::{Arc, Mutex};
use tauri::{Emitter, Manager, State, WindowEvent};
use tokio::sync::Mutex as AsyncMutex;

use crate::friends::{
    ConnectionDiagnostic, FriendRow, FriendsClient, FriendsStateSnapshot, GroupInvitation,
    RecoveryCodeReply, ReleaseCheckReply,
};
use crate::keymap::{ShortcutDef, WINDOWS_SHORTCUTS};
use crate::model::{
    normalize_appearance_name, normalize_keyboard_layout, normalize_language_name,
    normalize_theme_name, BackupImportMode, DailyGoalsConfig, DashboardSnapshot,
};
use crate::storage::ActivityEngine;
use crate::time_util::{beijing_now, today_key};

pub struct AppState {
    pub engine: Arc<Mutex<ActivityEngine>>,
    pub friends: Arc<AsyncMutex<FriendsClient>>,
    pub pending_invite: Arc<Mutex<Option<GroupInvitation>>>,
}

#[tauri::command]
fn insight_sources(state: State<'_, AppState>) -> Result<Vec<model::ExternalDeviceSnapshot>, String> {
    let eng = state.engine.lock().map_err(|_| "状态锁异常")?;
    Ok(eng
        .data
        .external_devices
        .iter()
        .flat_map(|map| map.values().cloned())
        .collect())
}

#[tauri::command]
fn history_check(app: tauri::AppHandle, state: State<'_, AppState>, retry: bool) -> Result<usize, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
    let result = if retry { eng.retry_archive().and_then(|_|eng.health_check()) } else { eng.health_check() };
    drop(eng);
    if retry { floating::history_changed(&app); }
    result
}

#[tauri::command]
fn preview_restore(
    state: State<'_, AppState>,
    raw_json: String,
    mode: BackupImportMode,
) -> Result<serde_json::Value, String> {
    let eng = state.engine.lock().map_err(|_| "状态锁异常")?;
    eng.preview_restore(&raw_json, mode)
}

#[tauri::command]
fn rollback_json(state: State<'_, AppState>) -> Result<String, String> {
    state.engine.lock().map_err(|_| "状态锁异常")?.rollback_json()
}

#[tauri::command]
fn get_snapshot(state: State<'_, AppState>) -> Result<DashboardSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    Ok(eng.snapshot())
}

#[tauri::command]
fn set_collect_activity(app: tauri::AppHandle, state: State<'_, AppState>, enabled: bool) -> Result<DashboardSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    let result = eng.privacy.collect(enabled);
    eng.apply_privacy();
    let _ = app.emit_to("main", "privacy-changed", ());
    result?;
    Ok(eng.snapshot())
}

#[tauri::command]
fn dismiss_sedentary_banner(state: State<'_, AppState>) -> Result<DashboardSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    eng.dismiss_sedentary_banner();
    Ok(eng.snapshot())
}

#[tauri::command]
fn update_settings(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    device_label: String,
    counts_shortcuts: bool,
    autostart: bool,
    theme: String,
    appearance: Option<String>,
    service_mode: String,
    custom_endpoint: String,
    language: Option<String>,
    sync_folder: Option<String>,
    keyboard_layout: Option<String>,
    goals: Option<DailyGoalsConfig>,
) -> Result<DashboardSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    // Stale settings forms cannot undo a privacy choice. Grants are made only
    // through the versioned confirmation in the privacy center.
    if counts_shortcuts != eng.settings.counts_shortcuts {
        return Err("请在隐私中心核对快捷键授权。".into());
    }
    if let Some(folder) = &sync_folder {
        let trimmed = folder.trim();
        if !trimmed.is_empty() && eng.privacy.overlaps(std::path::Path::new(trimmed)) {
            return Err("个人同步目录不得与隐私保护区重叠。".into());
        }
    }
    if custom_endpoint != eng.settings.custom_endpoint
        || (service_mode != eng.settings.service_mode && service_mode == "custom")
    {
        friends::validate_server_url(&custom_endpoint)?;
    }
    let trimmed_label = device_label.trim();
    if !trimmed_label.is_empty() {
        eng.settings.device_label = trimmed_label.chars().take(24).collect();
    }
    if eng.settings.autostart != autostart {
        win_system::set_autostart(autostart)?;
        eng.settings.autostart = autostart;
    }
    eng.settings.theme = normalize_theme_name(&theme);
    if let Some(app_mode) = appearance {
        eng.settings.appearance = normalize_appearance_name(&app_mode);
    }
    let mut lang_changed = false;
    if let Some(lang) = language {
        let next_lang = normalize_language_name(&lang);
        if next_lang != eng.settings.language {
            eng.settings.language = next_lang;
            lang_changed = true;
        }
    }
    if let Some(folder) = sync_folder {
        let trimmed = folder.trim();
        if eng.settings.sync_folder.as_deref().unwrap_or("") != trimmed {
            eng.last_sync_at = None;
            eng.sync_dirty = !trimmed.is_empty();
            eng.sync_warning = None;
        }
        eng.settings.sync_folder = if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        };
    }
    if let Some(layout) = keyboard_layout {
        eng.settings.keyboard_layout = normalize_keyboard_layout(&layout);
    }
    if let Some(next_goals) = goals {
        eng.settings.goals = next_goals;
    }
    eng.settings.service_mode = service_mode;
    eng.settings.custom_endpoint = custom_endpoint;
    eng.save_settings();
    let lang_for_tray = eng.settings.language.clone();
    let snap = eng.snapshot();
    drop(eng);
    if lang_changed {
        tray::rebuild_tray_menu(&app, &lang_for_tray);
    }
    Ok(snap)
}

#[tauri::command]
fn sync_folder_now(state: State<'_, AppState>) -> Result<DashboardSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    let _ = eng.sync_folder_now()?;
    Ok(eng.snapshot())
}


#[tauri::command]
fn export_backup_json(state: State<'_, AppState>) -> Result<String, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    eng.export_backup_json()
}

#[tauri::command]
fn import_backup_json(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    raw_json: String,
    mode: BackupImportMode,
    custom_label: Option<String>,
) -> Result<usize, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    let local=!matches!(mode,BackupImportMode::ExternalDevice);
    let before=eng.history_revision;
    let result=eng.import_backup_json(&raw_json, mode, custom_label);
    let changed=before!=eng.history_revision;
    drop(eng);
    if local && changed { floating::history_changed(&app); }
    result
}

#[tauri::command]
fn remove_external_device(state: State<'_, AppState>, device_id: String) -> Result<bool, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    Ok(eng.remove_external_device(&device_id))
}

#[tauri::command]
fn export_summary_csv(state: State<'_, AppState>) -> Result<String, String> {
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
    Ok(eng.export_summary_csv())
}

#[tauri::command]
fn get_shortcut_catalog() -> Vec<ShortcutDef> {
    WINDOWS_SHORTCUTS.to_vec()
}

#[tauri::command]
fn consume_pending_invite(state: State<'_, AppState>) -> Option<GroupInvitation> {
    state.pending_invite.lock().ok().and_then(|mut g| g.take())
}

#[tauri::command]
fn parse_invitation_link(raw: String) -> Option<GroupInvitation> {
    GroupInvitation::parse(&raw)
}

#[tauri::command]
async fn friends_snapshot(state: State<'_, AppState>) -> Result<FriendsStateSnapshot, String> {
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_test_connection(
    state: State<'_, AppState>,
    endpoint: String,
) -> Result<ConnectionDiagnostic, String> {
    let f = state.friends.lock().await;
    Ok(f.test_connection(&endpoint).await)
}

#[tauri::command]
async fn friends_lookup_invitation(
    state: State<'_, AppState>,
    endpoint: String,
    invite: String,
) -> Result<String, String> {
    let f = state.friends.lock().await;
    f.lookup_invitation(&endpoint, &invite).await
}

async fn sync_engine_group_flags(state: &AppState) {
    let f = state.friends.lock().await;
    if let Ok(mut eng) = state.engine.lock() {
        // Re-check the stop journal while the input boundary is held.
        let (shared, challenge) = f.active_flags();
        eng.set_active_groups(shared, challenge);
    }
}

async fn sync_single_group(state: &AppState, group_id: &str, day: &str) -> Result<(), String> {
    let removed = {
        let mut f = state.friends.lock().await;
        let (scores, challenge_scores) = {
            let mut eng = state.engine.lock().map_err(|_| "状态锁异常".to_string())?;
            if eng.privacy.can_send() {
                (eng.scores_for(group_id), eng.challenge_scores_for(group_id))
            } else { (Vec::new(),Vec::new()) }
        };
        f.synchronize(group_id, day, scores, challenge_scores).await
    };
    sync_engine_group_flags(state).await;
    if removed? {
        if let Ok(mut eng) = state.engine.lock() {
            eng.clear_shared_scores(group_id);
        }
    }
    Ok(())
}

#[tauri::command]
async fn friends_join_or_create(
    state: State<'_, AppState>,
    endpoint: String,
    create: bool,
    title: Option<String>,
    invite: Option<String>,
    nickname: String,
) -> Result<FriendsStateSnapshot, String> {
    let session = {
        let mut f = state.friends.lock().await;
        f.join_or_create(&endpoint, create, title, invite, nickname).await?
    };
    sync_engine_group_flags(&state).await;
    let _ = sync_single_group(&state, &session.membership.id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_recover(
    state: State<'_, AppState>,
    endpoint: String,
    recovery_code: String,
) -> Result<FriendsStateSnapshot, String> {
    let session = {
        let mut f = state.friends.lock().await;
        f.recover_membership(&endpoint, &recovery_code).await?
    };
    sync_engine_group_flags(&state).await;
    let _ = sync_single_group(&state, &session.membership.id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_refresh(state: State<'_, AppState>, day: String) -> Result<FriendsStateSnapshot, String> {
    let active_id = {
        let f = state.friends.lock().await;
        f.active_group_id()
    };
    if let Some(id) = active_id {
        let _ = sync_single_group(&state, &id, &day).await;
    }
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_select_group(
    state: State<'_, AppState>,
    group_id: String,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    f.select_group(&group_id);
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_set_sharing(
    state: State<'_, AppState>,
    group_id: String,
    enabled: bool,
) -> Result<FriendsStateSnapshot, String> {
    if !enabled { stop_group(&state, &group_id, "disable")?; }
    {
        let mut f = state.friends.lock().await;
        f.set_sharing(&group_id, enabled).await?;
    }
    if let Ok(mut eng) = state.engine.lock() {
        eng.clear_shared_scores(&group_id);
    }
    sync_engine_group_flags(&state).await;
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_event_action(
    state: State<'_, AppState>,
    group_id: String,
    action: String,
    id: String,
    params: Option<serde_json::Value>,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    f.event_action(&group_id, &action, &id, params).await?;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_pair_action(
    state: State<'_, AppState>,
    group_id: String,
    action: String,
    id: String,
    params: Option<serde_json::Value>,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    f.pair_action(&group_id, &action, &id, params).await?;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_set_challenge_sharing(
    state: State<'_, AppState>,
    group_id: String,
    enabled: bool,
) -> Result<FriendsStateSnapshot, String> {
    if !enabled { stop_group(&state, &group_id, "disableChallenge")?; }
    {
        let mut f = state.friends.lock().await;
        f.set_challenge_sharing(&group_id, enabled).await?;
    }
    if let Ok(mut eng) = state.engine.lock() {
        eng.clear_challenge_scores(&group_id);
    }
    sync_engine_group_flags(&state).await;
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_set_share_platform(
    state: State<'_, AppState>,
    group_id: String,
    enabled: bool,
) -> Result<FriendsStateSnapshot, String> {
    if !enabled { stop_group(&state, &group_id, "disablePlatform")?; }
    {
        let mut f = state.friends.lock().await;
        f.set_share_platform(&group_id, enabled).await?;
    }
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_set_status(
    state: State<'_, AppState>,
    group_id: String,
    status: Option<String>,
) -> Result<FriendsStateSnapshot, String> {
    {
        let mut f = state.friends.lock().await;
        let _ = f.set_member_status(&group_id, status).await?;
    }
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_weekly_board(
    state: State<'_, AppState>,
    group_id: String,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    let _ = f.fetch_weekly_board(&group_id).await?;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_monthly_board(
    state: State<'_, AppState>,
    group_id: String,
    month: String,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    let _ = f.fetch_monthly_board(&group_id, &month).await?;
    Ok(f.snapshot())
}

#[tauri::command]
async fn check_updates(state: State<'_, AppState>) -> Result<ReleaseCheckReply, String> {
    let f = state.friends.lock().await;
    f.check_latest_release("https://keymouserank.objwep.chatgpt.site/releases/latest.json")
        .await
}

#[tauri::command]
async fn friends_toggle_kudos(
    state: State<'_, AppState>,
    group_id: String,
    target_member_id: String,
    day: String,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    f.toggle_kudos(&group_id, &target_member_id, &day).await?;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_update_nickname(
    state: State<'_, AppState>,
    group_id: String,
    nickname: String,
) -> Result<FriendsStateSnapshot, String> {
    {
        let mut f = state.friends.lock().await;
        f.update_nickname(&group_id, &nickname).await?;
    }
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}


#[tauri::command]
async fn friends_generate_recovery(
    state: State<'_, AppState>,
    group_id: String,
) -> Result<RecoveryCodeReply, String> {
    let f = state.friends.lock().await;
    f.generate_recovery_code(&group_id).await
}

#[tauri::command]
async fn friends_rotate_invite(
    state: State<'_, AppState>,
    group_id: String,
) -> Result<FriendsStateSnapshot, String> {
    let mut f = state.friends.lock().await;
    let _ = f.rotate_invite(&group_id).await?;
    Ok(f.snapshot())
}

#[tauri::command]
async fn friends_load_members(
    state: State<'_, AppState>,
    group_id: String,
) -> Result<Vec<FriendRow>, String> {
    let mut f = state.friends.lock().await;
    f.load_members(&group_id).await
}

#[tauri::command]
async fn friends_remove_member(
    state: State<'_, AppState>,
    group_id: String,
    member_id: String,
) -> Result<FriendsStateSnapshot, String> {
    {
        let mut f = state.friends.lock().await;
        f.remove_member(&group_id, &member_id).await?;
    }
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}

async fn friends_leave_group(
    state: State<'_, AppState>,
    group_id: String,
) -> Result<FriendsStateSnapshot, String> {
    stop_group(&state, &group_id, "leave")?;
    {
        let mut f = state.friends.lock().await;
        f.request_leave(&group_id)?;
    }
    if let Ok(mut eng) = state.engine.lock() {
        eng.clear_shared_scores(&group_id);
    }
    sync_engine_group_flags(&state).await;
    let _ = sync_single_group(&state, &group_id, &today_key()).await;
    let f = state.friends.lock().await;
    Ok(f.snapshot())
}


// Only main can create this fixed, local route. The editor never receives account state or tokens.
#[tauri::command]
async fn present_share(app: tauri::AppHandle, english: bool) -> Result<(), String> {
    {
        let state = app.state::<AppState>();
        let eng = state.engine.lock().map_err(|_| "状态锁异常")?;
        if eng.privacy.concealed() { return Err("请先退出演示保护。".into()); }
    }
    let title = if english { "Share Center" } else { "分享中心" };
    if let Some(window) = app.get_webview_window("share") {
        window.set_title(title).map_err(|e| e.to_string())?;
        window.unminimize().map_err(|e| e.to_string())?;
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
        app.emit_to("share", "share-refresh", ()).map_err(|e| e.to_string())?;
    } else {
        // Tauri reports physical pixels, but its builder expects logical window sizes.
        let parent = app.get_webview_window("main").and_then(|main| {
            let scale = main.scale_factor().ok()?;
            let size = main.inner_size().ok()?.to_logical::<f64>(scale);
            let origin = main.outer_position().ok()?.to_logical::<f64>(scale);
            Some((size, origin, main.is_minimized().unwrap_or(true)))
        });
        let (w, h) = parent.as_ref().map_or((980., 700.), |(size, _, _)| {
            (size.width, size.height)
        });
        let width = (w * 0.9).floor().clamp(720., 960.);
        let height = (h * 0.9).floor().clamp(480., 660.);
        let builder = tauri::WebviewWindowBuilder::new(&app, "share", tauri::WebviewUrl::App("index.html".into()))
            .title(title)
            .decorations(true)
            .resizable(true)
            .inner_size(width, height)
            .min_inner_size(720., 480.);
        let builder = if let Some((_, origin, false)) = parent {
            builder.position(origin.x + (w - width) / 2., origin.y + (h - height) / 2.)
        } else {
            builder.center()
        };
        builder
            .build()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn dismiss_share(app: tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("share") {
        let _ = window.close();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let Some(_single_instance_guard) = win_system::acquire_single_instance() else {
        return;
    };

    friends::pause_scores(true);
    let data_dir = win_system::data_dir();
    let mut engine = ActivityEngine::load(&data_dir);
    let mut friends = FriendsClient::load(&data_dir);
    if engine.privacy.needs_score_review() && friends.block_scores().is_err() {
        engine.privacy.unsaved_stop();
    }
    if let Some(extended) = engine.privacy.wipe_pending() {
        if !extended || friends.block_scores().is_ok() {
            let _ = engine.complete_clear();
        }
    }
    friends::pause_scores(!engine.privacy.can_send());
    let (shared, challenge) = friends.active_flags();
    engine.set_active_groups(shared, challenge);

    let initial_invite = std::env::args()
        .skip(1)
        .find_map(|arg| GroupInvitation::parse(&arg));

    let engine_arc = Arc::new(Mutex::new(engine));
    let friends_arc = Arc::new(AsyncMutex::new(friends));
    let pending_invite = Arc::new(Mutex::new(initial_invite));

    win_system::register_url_scheme();

    let app_state = AppState {
        engine: Arc::clone(&engine_arc),
        friends: Arc::clone(&friends_arc),
        pending_invite: Arc::clone(&pending_invite),
    };

    tauri::Builder::default()
        .manage(app_state)
        .manage(worry_crusher::Session::default())
        .manage(Mutex::new(floating::Floating::load(&data_dir)))
        .setup(move |app| {
            let init_lang = engine_arc
                .lock()
                .map(|e| e.settings.language.clone())
                .unwrap_or_else(|_| "system".to_string());
            tray::setup_tray(app.handle(), &init_lang)?;
            win_input::start_listener(Arc::clone(&engine_arc), Some(app.handle().clone()));

            let handle = app.handle().clone();
            let engine_bg = Arc::clone(&engine_arc);
            let friends_bg = Arc::clone(&friends_arc);

            tauri::async_runtime::spawn(async move {
                let mut tick_count: u64 = 0;
                let mut last_task_menu = None;
                loop {
                    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
                    tick_count += 1;

                    // Verify without the engine or UI locked. Never carry time
                    // across a policy, input or session transition.
                    #[cfg(all(windows, not(test)))]
                    let sample = engine_bg.lock().ok().and_then(|eng| {
                        if eng.status != crate::model::TrackingStatus::Active || !eng.privacy.needs_time() {
                            return None;
                        }
                        Some((eng.privacy.revision, eng.privacy.boundary, crate::win_identity::epoch()?, crate::win_identity::current_window()))
                    });
                    #[cfg(all(windows, not(test)))]
                    let sample = sample.map(|stamp| (stamp, crate::win_identity::foreground(stamp.2, stamp.3)));
                    let mut menu_language=None;
                    let (presses, meters, status_label, is_en, ui_changed, privacy_changed) = {
                        if let Ok(mut eng) = engine_bg.lock() {
                            let revision = eng.privacy.revision;
                            let now = beijing_now();
                            eng.tick_at(now);
                            #[cfg(all(windows, not(test)))]
                            if let Some(((rev, boundary, ticket, window), front)) = sample {
                                if (eng.privacy.revision, eng.privacy.boundary) == (rev, boundary)
                                    && crate::win_identity::epoch() == Some(ticket)
                                    && window == crate::win_identity::current_window()
                                    && eng.status == crate::model::TrackingStatus::Active && eng.privacy.needs_time()
                                {
                                    eng.privacy.sample(front.as_ref(), now.timestamp(), &crate::time_util::beijing_day_key(now));
                                    if eng.privacy.blocked() { eng.apply_privacy(); }
                                }
                            }
                            if tick_count % 5 == 0 { eng.save_periodic(); }
                            if tick_count%60==0 { eng.sync_if_needed(tick_count%120==0); }
                            let notify = revision != eng.privacy.revision || (tick_count % 3 == 0 && eng.privacy.take_update());
                            let stamp = eng.privacy.task_menu(eng.status==crate::model::TrackingStatus::Active && !eng.input_unavailable);
                            if last_task_menu!=Some(stamp) {
                                menu_language=Some(eng.settings.language.clone());
                                last_task_menu=Some(stamp);
                            }
                            let changed = eng.take_ui_dirty();
                            let today = today_key();
                            let snap = eng.data.days.get(&today);
                            let p = snap.map(|d| d.presses).unwrap_or(0);
                            let m = snap.map(|d| d.cursor_meters(eng.estimated_meters_per_point)).unwrap_or(0.0);
                            let en = tray::resolve_is_en(&eng.settings.language);
                            let st = match eng.status {
                                crate::model::TrackingStatus::Active => if en { "Active" } else { "统计中" },
                                crate::model::TrackingStatus::Paused => if en { "Paused" } else { "已暂停" },
                                crate::model::TrackingStatus::Unavailable => if en { "Unavailable" } else { "暂不可用" },
                            };
                            (p, m, st, en, changed, notify)
                        } else {
                            (0, 0.0, "统计中", false, false, false)
                        }
                    };

                    if let Some(lang)=menu_language { tray::rebuild_tray_menu(&handle,&lang); }
                    if privacy_changed { let _ = handle.emit_to("main","privacy-changed",()); }
                    if floating::tick(&handle).is_err() {
                        let _ = floating::floating_options(handle.clone(), "hide".into(), None);
                        let _ = handle.emit_to("main", "floating-failed", ());
                    }
                    if ui_changed || tick_count % 3 == 0 {
                        let tip = if is_en {
                            format!("KeyMouseRank ({status_label})\nToday {presses} keys · ~{meters:.1} m")
                        } else {
                            format!("键鼠趣味榜 ({status_label})\n今日 {presses} 键 · 约 {meters:.1} 米")
                        };
                        tray::update_tray_tooltip(&handle, &tip);
                        let _ = handle.emit("activity-tick", ());
                    }

                    // Periodic background sync every 300s
                    if tick_count % 300 == 0 {
                        let ids: Vec<String> = {
                            let f = friends_bg.lock().await;
                            f.workspace.groups.iter().map(|g| g.membership.id.clone()).collect()
                        };
                        let has_groups = !ids.is_empty();
                        let today = today_key();
                        for gid in ids {
                            let removed = {
                                let mut f = friends_bg.lock().await;
                                let (scores, ch_scores) = {
                                    if let Ok(mut eng) = engine_bg.lock() {
                                        if eng.privacy.can_send() {
                                            (eng.scores_for(&gid), eng.challenge_scores_for(&gid))
                                        } else { (Vec::new(),Vec::new()) }
                                    } else { (Vec::new(), Vec::new()) }
                                };
                                let removed = f.synchronize(&gid, &today, scores, ch_scores).await.unwrap_or(false);
                                if let Ok(mut eng) = engine_bg.lock() {
                                    let (shared, challenge) = f.active_flags();
                                    eng.set_active_groups(shared, challenge);
                                }
                                removed
                            };
                            if removed {
                                if let Ok(mut eng) = engine_bg.lock() {
                                    eng.clear_shared_scores(&gid);
                                }
                            }
                        }
                        if has_groups {
                            let _ = handle.emit("friends-updated", ());
                        }
                    }
                }
            });

            Ok(())
        })
        .on_menu_event(|app, event| {
            floating::handle_menu_event(app, event.id.as_ref());
        })
        .on_window_event(|window, event| {
            if window.label() == worry_crusher::LABEL {
                worry_crusher::window_event(window.app_handle(), event);
                return;
            }
            if window.label() == "share" {
                if let WindowEvent::Destroyed = event {
                    let _ = window.app_handle().emit_to("main", "share-closed", ());
                }
                return;
            }
            if window.label() == "floating" {
                if let WindowEvent::Moved(pos) = event {
                    floating::window_moved(window, *pos);
                }
                if let WindowEvent::ScaleFactorChanged { .. } = event {
                    floating::scale_changed(window);
                }
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = floating::floating_options(window.app_handle().clone(), "hide".into(), None);
                }
                return;
            }
            if let WindowEvent::Focused(true) = event {
                floating::spawn_tick(window.app_handle());
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.emit("privacy-dismissed", ());
                let _ = window.hide();
            }
        })
        .invoke_handler({
          let main_commands: Box<dyn Fn(tauri::ipc::Invoke<tauri::Wry>) -> bool + Send + Sync> = Box::new(tauri::generate_handler![
            privacy_api::privacy_request,
            present_share, dismiss_share, worry_crusher::open_crusher,
            floating::floating_options,
            rotation::rotation_request,
            journal::journal_read, journal::journal_retry, insight_sources, history_check, preview_restore, rollback_json,
            get_snapshot,
            set_collect_activity,
            dismiss_sedentary_banner,
            update_settings,
            export_backup_json,
            import_backup_json,
            remove_external_device,
            export_summary_csv,
            get_shortcut_catalog,
            consume_pending_invite,
            parse_invitation_link,
            friends_snapshot,
            friends_test_connection,
            friends_lookup_invitation,
            friends_join_or_create,
            friends_recover,
            friends_refresh,
            friends_select_group,
            friends_set_sharing,
            friends_event_action,
            friends_pair_action,
            friends_set_challenge_sharing,
            friends_set_share_platform,
            friends_set_status,
            friends_weekly_board,
            friends_monthly_board,
            friends_toggle_kudos,
            friends_update_nickname,
            friends_generate_recovery,
            friends_rotate_invite,
            friends_load_members,
            friends_remove_member,
            sync_folder_now,
            check_updates,
          ]);
          let game_commands: Box<dyn Fn(tauri::ipc::Invoke<tauri::Wry>) -> bool + Send + Sync> = Box::new(tauri::generate_handler![worry_crusher::crusher_event]);
          let floating_commands: Box<dyn Fn(tauri::ipc::Invoke<tauri::Wry>) -> bool + Send + Sync> = Box::new(tauri::generate_handler![
            floating::floating_control,
            floating::floating_open_closet,
          ]);
          move |invoke: tauri::ipc::Invoke<tauri::Wry>| match invoke.message.webview_ref().label() {
              "main" => main_commands(invoke),
              worry_crusher::LABEL if invoke.message.command() == "crusher_event" => game_commands(invoke),
              "floating" => match invoke.message.command() {
                  "floating_control" | "floating_open_closet" => floating_commands(invoke),
                  _ => {
                      invoke.resolver.reject("This window is read only");
                      true
                  }
              },
              _ => {
                  invoke.resolver.reject("This window is read only");
                  true
              }
          }
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app,event| {
            if matches!(event, tauri::RunEvent::Exit) {
                friends::pause_scores(true);
                let state = app.state::<AppState>();
                let idle = state.friends.try_lock().is_ok();
                if let Ok(mut eng) = state.engine.lock() { eng.shutdown(idle); };
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::{TimeZone, Utc};
    use std::collections::{BTreeMap, HashSet};

    use crate::keymap::{is_non_primary_key, match_shortcut, vk_to_key_name};
    use crate::model::{
        DailyActivity, DisplaySpec, MouseButton, WINDOWS_TO_REFERENCE_POINT_SCALE,
    };
    use crate::time_util::{beijing_day_key, compute_workday_streak, to_beijing};

    fn temp_dir(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("kmr-win-test-{}-{}", name, uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn vk_mapping_aligns_with_macos_names() {
        assert_eq!(vk_to_key_name(0x41, false), "A");
        assert_eq!(vk_to_key_name(0x20, false), "空格");
        assert_eq!(vk_to_key_name(0x08, false), "退格");
        assert_eq!(vk_to_key_name(0x0D, false), "回车");
        assert_eq!(vk_to_key_name(0x0D, true), "小键盘回车");
        assert_eq!(vk_to_key_name(0x60, false), "小键盘 0");
        assert_eq!(vk_to_key_name(0x11, false), "⌃ Control");
        assert!(is_non_primary_key("⌃ Control"));
        assert!(is_non_primary_key("Win"));
        assert!(!is_non_primary_key("A"));

        let copy = match_shortcut(0x43, true, false, false, false).unwrap();
        assert_eq!(copy.id, "win:ctrl:C");
        assert!(match_shortcut(0x43, false, false, false, false).is_none());
    }

    #[test]
    fn cursor_96dpi_scales_by_0_75_and_clips_multimonitor() {
        let dir = temp_dir("cursor");
        let mut eng = ActivityEngine::load(&dir);
        // Two side-by-side 1920x1080 monitors at 96 DPI and 144 DPI
        let d1 = DisplaySpec::from_dpi(0.0, 0.0, 1920.0, 1080.0, 96.0, 96.0).unwrap();
        let d2 = DisplaySpec::from_dpi(1920.0, 0.0, 1920.0, 1080.0, 144.0, 144.0).unwrap();
        eng.set_displays(vec![d1, d2]);
        eng.set_collect_activity(true);
        let mut shared = HashSet::new();
        shared.insert("m1".to_string());
        eng.set_active_groups(shared, HashSet::new());

        let now = to_beijing(Utc.with_ymd_and_hms(2026, 12, 5, 10, 0, 0).unwrap());
        eng.record_cursor_move_at(now, 100.0, 100.0);
        eng.record_cursor_move_at(now, 500.0, 100.0); // 400 px horizontally on d1
        eng.flush_pending();

        let day = beijing_day_key(now);
        let expected_meters = (400.0 / 96.0) * 0.0254;
        {
            let record = eng.data.days.get(&day).unwrap();
            // 400 logical px * 0.75 = 300 reference points (matching macOS 72 pt/inch)
            assert!((record.distance - 300.0).abs() < 1e-6);
            // Physical meters on 96 DPI: 400 / 96 * 0.0254 m
            assert!((record.cursor_meters(eng.estimated_meters_per_point) - expected_meters).abs() < 1e-5);
        }
        let scores = eng.scores_for("m1");
        assert_eq!(scores.len(), 1);
        assert!((scores[0].distance - 400.0 * WINDOWS_TO_REFERENCE_POINT_SCALE).abs() < 1e-6);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn scroll_wheel_and_middle_click_keep_cursor_distance_pure() {
        let dir = temp_dir("scroll");
        let mut eng = ActivityEngine::load(&dir);
        eng.set_collect_activity(true);
        let mut shared = HashSet::new();
        shared.insert("m1".to_string());
        let mut chall = HashSet::new();
        chall.insert("m1".to_string());
        eng.set_active_groups(shared, chall);

        let now = to_beijing(Utc.with_ymd_and_hms(2026, 12, 5, 11, 0, 0).unwrap());
        eng.record_scroll_at(now, 120, false);
        eng.record_scroll_at(now, -240, true);
        eng.record_click_at(now, MouseButton::Middle);
        eng.flush_pending();

        let day = beijing_day_key(now);
        let record = eng.data.days.get(&day).unwrap();
        assert_eq!(record.distance, 0.0);
        assert_eq!(record.mouse_clicks.as_ref().unwrap().middle_count(), 1);
        let sc = record.scroll.as_ref().unwrap();
        assert!((sc.vertical_points - 54.0).abs() < 1e-6);
        assert!((sc.horizontal_points - 108.0).abs() < 1e-6);
        assert_eq!(sc.notches, 3);

        // Middle click should not count as left/right clicks, while scroll tracks for Scroll Surfer challenge
        let ch_scores = eng.challenge_scores_for("m1");
        assert_eq!(ch_scores.len(), 1);
        assert_eq!(ch_scores[0].left_clicks, 0);
        assert_eq!(ch_scores[0].right_clicks, 0);
        assert_eq!(ch_scores[0].scroll_notches, Some(3));

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn archive_failures_are_retryable_and_preview_does_not_write() {
        use std::fs;
        let dir = temp_dir("archive_recovery");
        let day = "2024-12-31";
        let archive = dir.join("archive-2024.json");
        let hot = dir.join("activity.json");
        let seed = r#"{"days":{"2024-12-31":{"presses":42,"distance":3,"keys":{},"shortcuts":{}}}}"#;
        let prior = r#"{"2024-12-31":{"presses":41,"distance":4,"keys":{},"shortcuts":{}}}"#;
        fs::write(&hot, seed).unwrap();
        fs::write(&archive, prior).unwrap();
        let mut engine = ActivityEngine::load(&dir);
        assert!(engine.retry_archive().is_err());
        assert_eq!(engine.health_check().unwrap(), 1);
        assert_eq!(fs::read_to_string(&archive).unwrap(), prior);
        fs::write(&archive, "corrupt").unwrap();
        assert!(engine.retry_archive().is_err());
        assert!(engine.health_check().is_err());
        assert_eq!(fs::read_to_string(&archive).unwrap(), "corrupt");
        fs::remove_file(&archive).unwrap();
        fs::create_dir(&archive).unwrap();
        assert!(engine.retry_archive().is_err());
        assert_eq!(engine.data.days[day].presses, 42);
        fs::remove_dir(&archive).unwrap();
        engine.retry_archive().unwrap();
        assert_eq!(engine.health_check().unwrap(), 0);
        assert_eq!(engine.local_personal_days()[day].presses, 42);
        fs::write(&hot, seed).unwrap(); // crash after annual file commit
        let mut engine = ActivityEngine::load(&dir);
        assert_eq!(engine.local_personal_days()[day].presses, 42);
        assert!(!engine.data.days.contains_key(day));
        let replacement = r#"{"version":1,"exportedAt":"2026-01-01T00:00:00Z","days":{}}"#;
        assert!(engine
            .preview_restore(replacement, BackupImportMode::Replace)
            .is_ok());
        assert!(engine.rollback_json().is_err());
        engine
            .import_backup_json(replacement, BackupImportMode::Replace, None)
            .unwrap();
        let rollback = ActivityEngine::validate_backup(&engine.rollback_json().unwrap()).unwrap();
        assert_eq!(rollback.days[day].presses, 42);
        assert!(!engine.local_personal_days().contains_key(day));
        engine.clear_local_history().unwrap();
        assert!(engine.rollback_json().is_err());
        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn annual_archive_cold_hot_split_and_sync_folder_isolation() {
        let dir = temp_dir("v13_archive_sync");
        let sync_dir = dir.join("sync");
        std::fs::create_dir_all(&sync_dir).unwrap();

        let today = today_key();
        let past_day = "2024-05-10";
        let seed = format!(
            r#"{{
              "days": {{
                "{past_day}": {{ "presses": 700, "distance": 900.0, "keys": {{"A": 100}}, "shortcuts": {{}} }},
                "{today}": {{ "presses": 150, "distance": 300.0, "keys": {{"E": 50}}, "shortcuts": {{}} }}
              }},
              "groupShared": {{
                "g1": {{
                  "{today}": {{ "day": "{today}", "presses": 150, "distance": 300.0 }}
                }}
              }}
            }}"#
        );
        std::fs::write(dir.join("activity.json"), seed).unwrap();

        let mut eng = ActivityEngine::load(&dir);
        assert!(dir.join("archive-2024.json").exists());
        assert!(!eng.data.days.contains_key(past_day));
        assert_eq!(eng.local_personal_days().get(past_day).map(|d| d.presses), Some(700));

        // Drop a Mac peer snapshot into sync_dir
        let mac_peer = format!(
            r#"{{
              "version": 2,
              "exportedAt": "2026-12-12T10:00:00Z",
              "deviceId": "mac-peer-1",
              "deviceLabel": "MacBook Pro",
              "platform": "macos",
              "days": {{
                "{today}": {{ "presses": 400, "distance": 800.0, "keys": {{"空格": 80}}, "shortcuts": {{}} }}
              }}
            }}"#
        );
        std::fs::write(sync_dir.join("device-mac-peer-1.json"), &mac_peer).unwrap();

        eng.settings.sync_folder = Some(sync_dir.to_string_lossy().to_string());
        let peers = eng.sync_folder_now().unwrap();
        assert_eq!(peers, 1);
        assert!(sync_dir.join(format!("device-{}.json", eng.settings.device_id)).exists());

        // Combined includes peer, while Friends & Backup export remain strictly isolated
        let snap = eng.snapshot();
        assert_eq!(snap.archived_years_count, 1);
        assert_eq!(snap.days.get(&today).map(|d| d.presses), Some(550));
        assert_eq!(eng.scores_for("g1").first().map(|s| s.presses), Some(150));

        let exported: serde_json::Value = serde_json::from_str(&eng.export_backup_json().unwrap()).unwrap();
        assert_eq!(exported["days"][past_day]["presses"], 700);
        assert_eq!(exported["days"][&today]["presses"], 150);

        let copy = sync_dir.join("device-renamed.json");
        let corrected = mac_peer.replace("400,", "500,");
        std::fs::write(&copy, &corrected).unwrap();
        assert_eq!(eng.sync_folder_now().unwrap(), 0);
        assert!(eng.sync_warning.is_some());
        assert_eq!(eng.combined_days()[&today].presses, 550);
        std::fs::write(&copy, corrected.replace("10:00:00Z", "11:00:00Z")).unwrap();
        assert_eq!(eng.sync_folder_now().unwrap(), 1);
        assert_eq!(eng.combined_days()[&today].presses, 650);
        std::fs::write(&copy, "corrupt").unwrap();
        assert_eq!(eng.sync_folder_now().unwrap(), 0);
        assert_eq!(eng.combined_days()[&today].presses, 650);
        assert!(eng
            .import_backup_json(&mac_peer, BackupImportMode::ExternalDevice, None)
            .is_err());
        let last_success = eng.last_sync_at.clone();
        std::fs::rename(&sync_dir, dir.join("offline")).unwrap();
        assert!(eng.sync_folder_now().is_err());
        assert_eq!(eng.last_sync_at, last_success);
        assert!(eng.sync_dirty);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn pause_session_and_permission_gate_input() {
        let dir = temp_dir("input_gates");
        let mut eng = ActivityEngine::load(&dir);
        let now = beijing_now();
        let key = |e: &mut ActivityEngine| e.record_key_at(now, 0x41, false, false, false, false, false);
        eng.set_collect_activity(true);
        eng.set_input_unavailable(false);
        key(&mut eng);
        eng.set_collect_activity(false);
        key(&mut eng);
        eng.set_collect_activity(true);
        eng.set_session_locked(true);
        eng.set_session_disconnected(true);
        eng.set_session_disconnected(false);
        key(&mut eng);
        eng.set_session_locked(false);
        eng.set_suspended(true);
        key(&mut eng);
        eng.set_suspended(false);
        eng.set_input_unavailable(true);
        key(&mut eng);
        eng.set_input_unavailable(false);
        key(&mut eng);
        assert_eq!(eng.data.days[&beijing_day_key(now)].presses, 2);
        let mut local = DailyActivity {
            distance: 100.,
            screen_distance: Some(crate::model::CursorDistance {
                points: 90.,
                meters: 2.,
            }),
            ..Default::default()
        };
        let peer = DailyActivity {
            distance: 50.,
            ..Default::default()
        };
        local.merge_additive(&peer, 0.1);
        assert!((local.cursor_meters(0.1) - 8.).abs() < 1e-9);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn beijing_midnight_and_workday_streak() {
        let before = to_beijing(Utc.with_ymd_and_hms(2026, 12, 4, 15, 59, 0).unwrap());
        let after = to_beijing(Utc.with_ymd_and_hms(2026, 12, 4, 16, 1, 0).unwrap());
        assert_eq!(beijing_day_key(before), "2026-12-04");
        assert_eq!(beijing_day_key(after), "2026-12-05");

        let mut days = BTreeMap::new();
        let active_day = DailyActivity {
            presses: 600,
            ..Default::default()
        };
        days.insert("2026-12-04".to_string(), active_day.clone()); // Friday
        days.insert("2026-12-07".to_string(), active_day); // Monday (weekend exempt)
        let stats = compute_workday_streak(&days, "2026-12-07", 0.0254 / 72.0);
        assert_eq!(stats.current_streak, 2);
        assert_eq!(stats.longest_streak, 2);
    }

    #[test]
    fn backup_v1_v2_compatibility_and_multidevice_additive_merge() {
        let dir = temp_dir("merge");
        let mut eng = ActivityEngine::load(&dir);
        eng.set_collect_activity(true);
        let mut shared = HashSet::new();
        shared.insert("g1".to_string());
        eng.set_active_groups(shared, HashSet::new());

        let now = to_beijing(Utc.with_ymd_and_hms(2026, 12, 5, 4, 0, 0).unwrap()); // 12:00 Beijing -> 2026-12-05
        eng.record_key_at(now, 0x41, false, false, false, false, false); // A
        eng.flush_pending();

        // macOS-formatted backup v2 JSON (includes stringified Int key for rhythm)
        let mac_backup = r#"{
          "version": 2,
          "exportedAt": "2026-12-05T05:00:00Z",
          "deviceId": "mac-uuid-1",
          "deviceLabel": "家里 Mac",
          "platform": "macos",
          "days": {
            "2026-12-05": {
              "presses": 500,
              "distance": 1200.0,
              "keys": {"A": 200, "空格": 100},
              "mouseClicks": {"left": 40, "right": 5, "middle": 3},
              "scroll": {"verticalPoints": 270.0, "horizontalPoints": 0.0, "notches": 5},
              "rhythm": {"48": {"presses": 500, "meters": 10.0, "activeMinutes": 12}}
            }
          }
        }"#;

        let count = eng
            .import_backup_json(mac_backup, BackupImportMode::ExternalDevice, None)
            .unwrap();
        assert_eq!(count, 1);

        // Combined view adds Mac + Win
        let combined = eng.combined_days();
        let day5 = combined.get("2026-12-05").unwrap();
        assert_eq!(day5.presses, 501);
        assert_eq!(day5.keys.get("A").copied(), Some(201));
        assert_eq!(day5.mouse_clicks.as_ref().unwrap().middle_count(), 3);
        // The same minute may have been active on both devices. V1.4 takes the slot maximum.
        assert_eq!(day5.rhythm.as_ref().unwrap().get(&48).unwrap().active_minutes, 12);
        assert_eq!(day5.rhythm.as_ref().unwrap().get(&48).unwrap().presses, 501);

        // Friends leaderboard upload MUST remain isolated to THIS device only (presses = 1, not 501!)
        let scores = eng.scores_for("g1");
        assert_eq!(scores.len(), 1);
        assert_eq!(scores[0].presses, 1);

        // Removing external device cleanly reverts combined view
        assert!(eng.remove_external_device("mac-uuid-1"));
        assert_eq!(eng.combined_days().get("2026-12-05").unwrap().presses, 1);

        // Invalid day key must fail without touching data
        let bad = r#"{"version": 1, "exportedAt": "2026-12-05T00:00:00Z", "days": {"2026-02-30": {"presses": 1, "distance": 0, "keys": {}}}}"#;
        assert!(eng.import_backup_json(bad, BackupImportMode::Replace, None).is_err());
        assert_eq!(eng.data.days.get("2026-12-05").unwrap().presses, 1);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn friends_url_and_invitation_validation() {
        assert!(friends::validate_server_url("https://rank.example.com:8443").is_ok());
        assert!(friends::validate_server_url("http://127.0.0.1:8765").is_ok());
        assert!(friends::validate_server_url("http://192.168.1.50:8765").is_err());
        assert!(friends::validate_server_url("https://user:pass@rank.example.com").is_err());

        let parsed = GroupInvitation::parse("keymouserank://join?server=https%3A%2F%2Frank.example.com%3A8443&invite=abcd2345").unwrap();
        assert_eq!(parsed.code, "ABCD2345");
        assert_eq!(parsed.endpoint.as_deref(), Some("https://rank.example.com:8443"));

        let short = GroupInvitation::parse("keymouserank://join?invite=EFGH3456").unwrap();
        assert_eq!(short.code, "EFGH3456");
        assert!(short.endpoint.is_none());

        assert!(GroupInvitation::parse("keymouserank://join?server=http%3A%2F%2F192.168.1.1%3A8765&invite=ABCD2345").is_none());
    }

    #[test]
    fn windows_shortcut_catalog_is_comprehensive_and_theme_normalizes() {
        assert!(WINDOWS_SHORTCUTS.len() >= 70);
        let ids: HashSet<&str> = WINDOWS_SHORTCUTS.iter().map(|s| s.id).collect();
        assert_eq!(ids.len(), WINDOWS_SHORTCUTS.len());

        assert_eq!(match_shortcut(0x56, true, true, false, false).unwrap().id, "win:ctrl+shift:V");
        assert_eq!(match_shortcut(0x1B, true, true, false, false).unwrap().id, "win:ctrl+shift:Esc");
        assert_eq!(match_shortcut(0x49, false, false, false, true).unwrap().id, "win:win:I");
        assert_eq!(match_shortcut(0x44, true, false, false, true).unwrap().id, "win:win+ctrl:D");
        assert_eq!(match_shortcut(0x09, false, false, true, false).unwrap().id, "win:alt:Tab");
        assert_eq!(match_shortcut(0x2E, false, true, false, false).unwrap().id, "win:shift:Delete");
        assert_eq!(match_shortcut(0xBF, true, false, false, false).unwrap().id, "win:ctrl:Slash");
        assert_eq!(match_shortcut(0x71, false, false, false, false).unwrap().id, "win:f2");

        assert_eq!(normalize_theme_name("forest"), "matcha");
        assert_eq!(normalize_theme_name("sunset"), "amber");
        assert_eq!(normalize_theme_name("cyber"), "cyber");
        assert_eq!(normalize_theme_name("sakura"), "sakura");
        assert_eq!(normalize_theme_name("unknown"), "ocean");
        assert_eq!(normalize_appearance_name("dark"), "dark");
        assert_eq!(normalize_appearance_name("invalid"), "system");
    }

    #[test]
    fn sedentary_reminder_triggers_cools_down_and_resets_after_break() {
        let dir = std::env::temp_dir().join(format!("kmr_sedentary_{}", uuid::Uuid::new_v4()));
        let mut eng = ActivityEngine::load(&dir);
        eng.set_collect_activity(true);
        eng.settings.goals.reminders_enabled = true;
        eng.settings.goals.sedentary_minutes_cap = 45;

        let base_sec: i64 = 1_765_600_000;
        for m in 0..44 {
            assert!(!eng.evaluate_sedentary(base_sec + m * 60, true));
        }
        assert_eq!(eng.continuous_minutes, 44);
        assert!(!eng.sedentary_banner_active);

        // 45th continuous active minute fires banner
        assert!(eng.evaluate_sedentary(base_sec + 44 * 60, true));
        assert!(eng.sedentary_banner_active);
        assert_eq!(eng.continuous_minutes, 0);

        eng.dismiss_sedentary_banner();
        assert!(!eng.sedentary_banner_active);

        // Immediate follow-up inside cooldown does not re-trigger
        assert!(!eng.evaluate_sedentary(base_sec + 45 * 60, true));
        assert!(!eng.sedentary_banner_active);

        // >= 3-minute break resets window cleanly
        assert!(!eng.evaluate_sedentary(base_sec + 49 * 60, false));
        assert_eq!(eng.continuous_minutes, 0);
        assert!(!eng.evaluate_sedentary(base_sec + 50 * 60, true));
        assert_eq!(eng.continuous_minutes, 1);

        let _ = std::fs::remove_dir_all(&dir);
    }
}
