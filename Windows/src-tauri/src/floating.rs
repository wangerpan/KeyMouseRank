use crate::{history_safety, model::TrackingStatus, time_util::today_key, tray, AppState};
use serde::{Deserialize, Serialize};
use std::{
    path::PathBuf,
    sync::{Mutex, OnceLock},
    time::{Duration, Instant},
};
use tauri::{
    menu::{CheckMenuItem, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    AppHandle, Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[serde(rename_all = "camelCase")]
pub enum FloatingMode {
    Counts,
    Buddy,
    Both,
}

impl FloatingMode {
    fn from_code(value: f64) -> Option<Self> {
        if !value.is_finite() {
            return None;
        }
        if value == 0.0 {
            Some(Self::Counts)
        } else if value == 1.0 {
            Some(Self::Buddy)
        } else if value == 2.0 {
            Some(Self::Both)
        } else {
            None
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Debug)]
#[serde(rename_all = "camelCase", default)]
pub struct Options {
    pub enabled: bool,
    size: u8,
    opacity: f64,
    pinned: bool,
    #[serde(skip_deserializing)]
    pub click_through: bool,
    x: f64,
    y: f64,
    mode: Option<FloatingMode>,
    snap_edge: bool,
    reduced_motion: bool,
}
impl Default for Options {
    fn default() -> Self {
        Self {
            enabled: false,
            size: 1,
            opacity: 0.92,
            pinned: true,
            click_through: false,
            x: 0.8,
            y: 0.1,
            mode: None,
            snap_edge: false,
            reduced_motion: false,
        }
    }
}

pub struct Floating {
    file: PathBuf,
    options: Options,
    reposition: bool,
    reset_primary: bool,
    moved: bool,
    expected_pos: Option<(i32, i32)>,
    dragging: bool,
    drag_watcher_active: bool,
    last_move_pos: Option<(i32, i32)>,
    last_move_at: Option<Instant>,
    last_drag_emit_at: Option<Instant>,
}
impl Floating {
    pub fn load(dir: &std::path::Path) -> Self {
        let file = dir.join("floating-v1.json");
        let mut options: Options = std::fs::read(&file)
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
            .unwrap_or_default();
        options.size = options.size.min(2);
        options.opacity = if options.opacity.is_finite() {
            options.opacity.clamp(0.5, 1.0)
        } else {
            0.92
        };
        options.x = if options.x.is_finite() {
            options.x.clamp(0.0, 1.0)
        } else {
            0.8
        };
        options.y = if options.y.is_finite() {
            options.y.clamp(0.0, 1.0)
        } else {
            0.1
        };
        Self {
            file,
            options,
            reposition: true,
            reset_primary: false,
            moved: false,
            expected_pos: None,
            dragging: false,
            drag_watcher_active: false,
            last_move_pos: None,
            last_move_at: None,
            last_drag_emit_at: None,
        }
    }

    fn save(&self) -> Result<(), String> {
        let saved = Options {
            click_through: false,
            ..self.options
        };
        history_safety::write(
            &self.file,
            &serde_json::to_vec(&saved).map_err(|_| "Invalid settings")?,
        )
    }
}

static TICK_LOCK: OnceLock<Mutex<()>> = OnceLock::new();

fn window_size(opts: Options) -> (f64, f64) {
    let scale: f64 = [0.86, 1.0, 1.2][opts.size.min(2) as usize];
    let base_h: f64 = match opts.mode.unwrap_or(FloatingMode::Counts) {
        FloatingMode::Counts => 84.0,
        FloatingMode::Buddy | FloatingMode::Both => 230.0,
    };
    ((272.0 * scale).round(), (base_h * scale).round())
}

fn spawn_tick(app: &AppHandle) {
    let handle = app.clone();
    tauri::async_runtime::spawn(async move {
        let _ = tick(&handle);
    });
}

fn apply_option(app: &AppHandle, action: &str, value: Option<f64>) -> Result<Options, String> {
    let state = app.state::<Mutex<Floating>>();
    let mut floating = state.lock().map_err(|_| "Window unavailable")?;
    let mut opts = floating.options;
    let n = value.unwrap_or(0.0);
    match action {
        "get" => return Ok(opts),
        "celebrate" => {
            let enabled = opts.enabled;
            drop(floating);
            if enabled {
                let _ = app.emit_to("floating", "floating-celebrate", ());
            }
            return Ok(opts);
        }
        "show" => opts.enabled = true,
        "hide" => {
            opts.enabled = false;
            opts.click_through = false;
        }
        "pin" => opts.pinned = n == 1.0,
        "size" => {
            if !n.is_finite() || n.fract() != 0.0 || n < 0.0 || n > 2.0 {
                return Err("Invalid size".into());
            }
            let next_size = (n as u8).min(2);
            if opts.size != next_size {
                opts.size = next_size;
                floating.reposition = true;
            }
        }
        "opacity" => {
            if !n.is_finite() {
                return Err("Invalid opacity".into());
            }
            opts.opacity = n.clamp(0.5, 1.0);
        }
        "pass" => opts.click_through = opts.enabled && n == 1.0,
        "mode" => {
            let next_mode = FloatingMode::from_code(n).ok_or_else(|| "Invalid mode".to_string())?;
            if opts.mode != Some(next_mode) {
                opts.mode = Some(next_mode);
                floating.reposition = true;
            }
        }
        "sync_mode" => {
            let next_mode = FloatingMode::from_code(n).ok_or_else(|| "Invalid mode".to_string())?;
            let should_apply = opts.mode.is_none()
                || (next_mode == FloatingMode::Counts && opts.mode != Some(FloatingMode::Counts));
            if should_apply {
                opts.mode = Some(next_mode);
                floating.reposition = true;
            } else {
                return Ok(opts);
            }
        }
        "snap" => opts.snap_edge = n == 1.0,
        "reduced" => opts.reduced_motion = n == 1.0,
        "reset" => {
            opts.click_through = false;
            opts.x = 0.8;
            opts.y = 0.1;
            floating.reposition = true;
            floating.reset_primary = true;
        }
        _ => return Err("Unknown preference".into()),
    }
    floating.options = opts;
    let result = floating.save();
    drop(floating);
    if let Some(win) = app.get_webview_window("floating") {
        if !opts.enabled {
            let _ = win.emit_to("floating", "floating-hidden", true);
            let _ = win.hide();
        }
        win.set_ignore_cursor_events(opts.click_through)
            .map_err(|_| "Click through unavailable")?;
    }
    let _ = app.emit_to("main", "floating-settings", opts);
    if opts.enabled {
        spawn_tick(app);
    }
    result.map(|_| opts)
}

#[tauri::command]
pub fn floating_options(
    app: AppHandle,
    action: String,
    value: Option<f64>,
) -> Result<Options, String> {
    apply_option(&app, action.as_str(), value)
}

// Narrowly scoped command callable only from the floating webview.
#[tauri::command]
pub fn floating_control(
    app: AppHandle,
    window: WebviewWindow,
    action: String,
    value: Option<f64>,
) -> Result<(), String> {
    if window.label() != "floating" {
        return Err("This window is read only".into());
    }
    match action.as_str() {
        "ready" => {
            spawn_tick(&app);
            Ok(())
        }
        "menu" => {
            let has_companion = value == Some(1.0);
            let handle = app.clone();
            let _ = app.run_on_main_thread(move || {
                let _ = show_context_menu(&handle, has_companion);
            });
            Ok(())
        }
        "pin" | "pass" | "snap" | "reduced" => {
            if let Some(v) = value {
                if !v.is_finite() || (v != 0.0 && v != 1.0) {
                    return Err("Invalid flag".into());
                }
            }
            apply_option(&app, action.as_str(), value).map(|_| ())
        }
        "mode" | "sync_mode" | "size" | "opacity" | "reset" | "hide" => {
            apply_option(&app, action.as_str(), value).map(|_| ())
        }
        _ => Err("Unknown preference".into()),
    }
}

#[tauri::command]
pub fn floating_open_closet(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    if window.label() != "floating" {
        return Err("This window is read only".into());
    }
    open_main_closet(&app);
    Ok(())
}

fn open_main_closet(app: &AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.unminimize();
        let _ = main.show();
        let _ = main.set_focus();
    }
    let _ = app.emit_to("main", "floating-open-closet", ());
}

fn show_context_menu(app: &AppHandle, has_companion: bool) -> tauri::Result<()> {
    let opts = {
        let state = app.state::<Mutex<Floating>>();
        let Ok(f) = state.lock() else { return Ok(()) };
        f.options
    };
    if !opts.enabled || opts.click_through {
        return Ok(());
    }
    let Some(win) = app.get_webview_window("floating") else {
        return Ok(());
    };
    let is_en = {
        let state = app.state::<AppState>();
        state
            .engine
            .lock()
            .map(|e| tray::resolve_is_en(&e.settings.language))
            .unwrap_or(false)
    };
    let t = |zh: &'static str, en: &'static str| if is_en { en } else { zh };
    let cur_mode = opts.mode.unwrap_or(FloatingMode::Counts);

    let mode_both = CheckMenuItem::with_id(
        app,
        "fctx-mode-both",
        t("伙伴与数字", "Buddy & counters"),
        has_companion,
        cur_mode == FloatingMode::Both,
        None::<&str>,
    )?;
    let mode_buddy = CheckMenuItem::with_id(
        app,
        "fctx-mode-buddy",
        t("仅伙伴", "Buddy only"),
        has_companion,
        cur_mode == FloatingMode::Buddy,
        None::<&str>,
    )?;
    let mode_counts = CheckMenuItem::with_id(
        app,
        "fctx-mode-counts",
        t("仅数字", "Counters only"),
        true,
        cur_mode == FloatingMode::Counts,
        None::<&str>,
    )?;
    let mode_items: &[&dyn IsMenuItem<tauri::Wry>] = &[&mode_both, &mode_buddy, &mode_counts];
    let mode_sub = Submenu::with_items(app, t("显示内容", "Display mode"), true, mode_items)?;

    let size_small = CheckMenuItem::with_id(
        app,
        "fctx-size-0",
        t("紧凑", "Small"),
        true,
        opts.size == 0,
        None::<&str>,
    )?;
    let size_reg = CheckMenuItem::with_id(
        app,
        "fctx-size-1",
        t("标准", "Regular"),
        true,
        opts.size == 1,
        None::<&str>,
    )?;
    let size_large = CheckMenuItem::with_id(
        app,
        "fctx-size-2",
        t("宽松", "Large"),
        true,
        opts.size == 2,
        None::<&str>,
    )?;
    let size_items: &[&dyn IsMenuItem<tauri::Wry>] = &[&size_small, &size_reg, &size_large];
    let size_sub = Submenu::with_items(app, t("大小", "Size"), true, size_items)?;

    let pct = (opts.opacity * 100.0).round() as i32;
    let closest_opacity = [100, 92, 80, 65, 50]
        .into_iter()
        .min_by_key(|p| (*p - pct).abs())
        .unwrap_or(92);
    let op_100 = CheckMenuItem::with_id(
        app,
        "fctx-opacity-100",
        "100%",
        true,
        closest_opacity == 100,
        None::<&str>,
    )?;
    let op_92 = CheckMenuItem::with_id(
        app,
        "fctx-opacity-92",
        "92%",
        true,
        closest_opacity == 92,
        None::<&str>,
    )?;
    let op_80 = CheckMenuItem::with_id(
        app,
        "fctx-opacity-80",
        "80%",
        true,
        closest_opacity == 80,
        None::<&str>,
    )?;
    let op_65 = CheckMenuItem::with_id(
        app,
        "fctx-opacity-65",
        "65%",
        true,
        closest_opacity == 65,
        None::<&str>,
    )?;
    let op_50 = CheckMenuItem::with_id(
        app,
        "fctx-opacity-50",
        "50%",
        true,
        closest_opacity == 50,
        None::<&str>,
    )?;
    let op_items: &[&dyn IsMenuItem<tauri::Wry>] = &[&op_100, &op_92, &op_80, &op_65, &op_50];
    let op_sub = Submenu::with_items(app, t("透明度", "Opacity"), true, op_items)?;

    let sep1 = PredefinedMenuItem::separator(app)?;
    let pin = CheckMenuItem::with_id(
        app,
        "fctx-pin",
        t("置顶显示", "Pin on top"),
        true,
        opts.pinned,
        None::<&str>,
    )?;
    let snap = CheckMenuItem::with_id(
        app,
        "fctx-snap",
        t("靠近边缘吸附", "Snap near screen edge"),
        true,
        opts.snap_edge,
        None::<&str>,
    )?;
    let reduced = CheckMenuItem::with_id(
        app,
        "fctx-reduced",
        t("减弱动效", "Reduce motion"),
        true,
        opts.reduced_motion,
        None::<&str>,
    )?;
    let pass = CheckMenuItem::with_id(
        app,
        "fctx-pass",
        t("鼠标穿透（可从托盘恢复）", "Click through (restore in tray)"),
        true,
        opts.click_through,
        None::<&str>,
    )?;

    let sep2 = PredefinedMenuItem::separator(app)?;
    let closet = MenuItem::with_id(
        app,
        "fctx-closet",
        t("打开桌面伙伴衣橱", "Open companion closet"),
        true,
        None::<&str>,
    )?;
    let reset = MenuItem::with_id(
        app,
        "fctx-reset",
        t("重置位置与穿透", "Reset position & clicks"),
        true,
        None::<&str>,
    )?;
    let hide = MenuItem::with_id(
        app,
        "fctx-hide",
        t("隐藏悬浮窗", "Hide floating window"),
        true,
        None::<&str>,
    )?;

    let root_items: &[&dyn IsMenuItem<tauri::Wry>] = &[
        &mode_sub, &size_sub, &op_sub, &sep1, &pin, &snap, &reduced, &pass, &sep2, &closet, &reset,
        &hide,
    ];
    let menu = Menu::with_items(app, root_items)?;
    win.popup_menu(&menu)
}

pub fn handle_menu_event(app: &AppHandle, id: &str) {
    if !id.starts_with("fctx-") {
        return;
    }
    let current = app
        .state::<Mutex<Floating>>()
        .lock()
        .map(|f| f.options)
        .unwrap_or_default();
    match id {
        "fctx-mode-counts" => {
            let _ = apply_option(app, "mode", Some(0.0));
        }
        "fctx-mode-buddy" => {
            let _ = apply_option(app, "mode", Some(1.0));
        }
        "fctx-mode-both" => {
            let _ = apply_option(app, "mode", Some(2.0));
        }
        "fctx-size-0" => {
            let _ = apply_option(app, "size", Some(0.0));
        }
        "fctx-size-1" => {
            let _ = apply_option(app, "size", Some(1.0));
        }
        "fctx-size-2" => {
            let _ = apply_option(app, "size", Some(2.0));
        }
        "fctx-opacity-100" => {
            let _ = apply_option(app, "opacity", Some(1.0));
        }
        "fctx-opacity-92" => {
            let _ = apply_option(app, "opacity", Some(0.92));
        }
        "fctx-opacity-80" => {
            let _ = apply_option(app, "opacity", Some(0.80));
        }
        "fctx-opacity-65" => {
            let _ = apply_option(app, "opacity", Some(0.65));
        }
        "fctx-opacity-50" => {
            let _ = apply_option(app, "opacity", Some(0.50));
        }
        "fctx-pin" => {
            let _ = apply_option(app, "pin", Some(if current.pinned { 0.0 } else { 1.0 }));
        }
        "fctx-snap" => {
            let _ = apply_option(app, "snap", Some(if current.snap_edge { 0.0 } else { 1.0 }));
        }
        "fctx-reduced" => {
            let _ = apply_option(
                app,
                "reduced",
                Some(if current.reduced_motion { 0.0 } else { 1.0 }),
            );
        }
        "fctx-pass" => {
            let _ = apply_option(
                app,
                "pass",
                Some(if current.click_through { 0.0 } else { 1.0 }),
            );
        }
        "fctx-closet" => open_main_closet(app),
        "fctx-reset" => {
            let _ = apply_option(app, "reset", None);
        }
        "fctx-hide" => {
            let _ = apply_option(app, "hide", None);
        }
        _ => {}
    }
}

#[cfg(target_os = "windows")]
fn moving(win: &WebviewWindow) -> bool {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetGUIThreadInfo, GetWindowThreadProcessId, GUITHREADINFO, GUI_INMOVESIZE,
    };
    let Ok(hwnd) = win.hwnd() else { return true };
    // Only query the moving flag of this window's own GUI thread.
    unsafe {
        let thread = GetWindowThreadProcessId(hwnd.0 as _, std::ptr::null_mut());
        let mut info: GUITHREADINFO = std::mem::zeroed();
        info.cbSize = std::mem::size_of::<GUITHREADINFO>() as u32;
        thread == 0 || GetGUIThreadInfo(thread, &mut info) == 0 || info.flags & GUI_INMOVESIZE != 0
    }
}
#[cfg(not(target_os = "windows"))]
fn moving(_: &WebviewWindow) -> bool {
    false
}

fn position(
    win: &WebviewWindow,
    opts: Options,
    reset: bool,
    reset_primary: bool,
    moved: bool,
) -> tauri::Result<()> {
    if moving(win) {
        return Ok(());
    }
    let screen = if reset_primary {
        win.primary_monitor()?.or(win.current_monitor()?)
    } else {
        win.current_monitor()?.or(win.primary_monitor()?)
    };
    let Some(screen) = screen else {
        return Ok(());
    };
    let frame = screen.work_area();
    let size = win.outer_size()?;
    let pos = win.outer_position()?;
    let dx = frame.size.width.saturating_sub(size.width) as f64;
    let dy = frame.size.height.saturating_sub(size.height) as f64;
    let origin = frame.position;
    let (x, y) = if reset {
        (
            (dx * opts.x).round().clamp(0.0, dx),
            (dy * opts.y).round().clamp(0.0, dy),
        )
    } else {
        let mut x = ((pos.x - origin.x) as f64).clamp(0.0, dx);
        let mut y = ((pos.y - origin.y) as f64).clamp(0.0, dy);
        if moved && opts.snap_edge {
            let scale = win.scale_factor().unwrap_or(1.0).max(0.5);
            let snap_px = (22.0 * scale).round();
            if x <= snap_px {
                x = 0.0;
            } else if dx - x <= snap_px {
                x = dx;
            }
            if y <= snap_px {
                y = 0.0;
            } else if dy - y <= snap_px {
                y = dy;
            }
        }
        (x, y)
    };
    let next = PhysicalPosition::new(origin.x + x.round() as i32, origin.y + y.round() as i32);
    if next != pos {
        if let Ok(mut f) = win.state::<Mutex<Floating>>().lock() {
            f.expected_pos = Some((next.x, next.y));
        }
        win.set_position(next)?;
    }
    let state = win.state::<Mutex<Floating>>();
    if let Ok(mut f) = state.lock() {
        if reset {
            f.reposition = false;
            f.reset_primary = false;
        } else if moved && f.moved {
            f.moved = false;
            f.options.x = if dx > 0.0 {
                (x / dx).clamp(0.0, 1.0)
            } else {
                0.0
            };
            f.options.y = if dy > 0.0 {
                (y / dy).clamp(0.0, 1.0)
            } else {
                0.0
            };
            let _ = f.save();
        }
    }
    Ok(())
}

async fn watch_drag_end(app: AppHandle) {
    loop {
        tokio::time::sleep(Duration::from_millis(35)).await;
        let Some(win) = app.get_webview_window("floating") else {
            if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
                f.dragging = false;
                f.drag_watcher_active = false;
                f.last_move_pos = None;
                f.last_move_at = None;
            }
            return;
        };
        let still_moving = {
            #[cfg(target_os = "windows")]
            {
                moving(&win)
            }
            #[cfg(not(target_os = "windows"))]
            {
                app.state::<Mutex<Floating>>()
                    .lock()
                    .ok()
                    .and_then(|f| f.last_move_at)
                    .map_or(false, |t| t.elapsed() < Duration::from_millis(180))
            }
        };
        if still_moving {
            continue;
        }
        let settled = app
            .state::<Mutex<Floating>>()
            .lock()
            .ok()
            .and_then(|f| f.last_move_at)
            .map_or(true, |t| t.elapsed() >= Duration::from_millis(45));
        if !settled {
            continue;
        }
        let (opts, moved) = {
            let state = app.state::<Mutex<Floating>>();
            let Ok(mut f) = state.lock() else { return };
            f.dragging = false;
            f.drag_watcher_active = false;
            f.last_move_pos = None;
            f.last_move_at = None;
            (f.options, f.moved)
        };
        if opts.enabled && moved {
            let _ = position(&win, opts, false, false, true);
        }
        let _ = app.emit_to("floating", "floating-drag-end", ());
        return;
    }
}

pub fn window_moved(win: &tauri::Window, pos: PhysicalPosition<i32>) {
    let scale = win.scale_factor().unwrap_or(1.0).max(0.5);
    let now = Instant::now();
    let (emit_vx, start_watcher) = {
        let state = win.state::<Mutex<Floating>>();
        let Ok(mut f) = state.lock() else {
            return;
        };
        if let Some((ex, ey)) = f.expected_pos {
            if (pos.x - ex).abs() <= 2 && (pos.y - ey).abs() <= 2 {
                f.expected_pos = None;
                return;
            }
            f.expected_pos = None;
        }
        f.moved = true;
        let vx = match (f.last_move_pos, f.last_move_at) {
            (Some((px, _)), Some(prev_at)) => {
                let dt_ms = now.duration_since(prev_at).as_secs_f64() * 1000.0;
                if dt_ms > 0.0 && dt_ms < 500.0 {
                    let dx_logical = (pos.x - px) as f64 / scale;
                    let can_emit = f
                        .last_drag_emit_at
                        .map_or(true, |t| now.duration_since(t) >= Duration::from_millis(24));
                    if can_emit {
                        f.last_drag_emit_at = Some(now);
                        Some((dx_logical / dt_ms.max(4.0)).clamp(-4.0, 4.0))
                    } else {
                        None
                    }
                } else {
                    None
                }
            }
            _ => None,
        };
        f.last_move_pos = Some((pos.x, pos.y));
        f.last_move_at = Some(now);
        f.dragging = true;
        let start_watcher = !f.drag_watcher_active;
        if start_watcher {
            f.drag_watcher_active = true;
        }
        (vx, start_watcher)
    };
    if let Some(vx) = emit_vx {
        let _ = win.app_handle().emit_to("floating", "floating-drag", vx);
    }
    if start_watcher {
        let handle = win.app_handle().clone();
        tauri::async_runtime::spawn(watch_drag_end(handle));
    }
}

pub fn scale_changed(win: &tauri::Window) {
    let should_tick = if let Ok(mut f) = win.state::<Mutex<Floating>>().lock() {
        if !f.dragging {
            f.reposition = true;
            f.options.enabled
        } else {
            false
        }
    } else {
        false
    };
    if should_tick {
        spawn_tick(win.app_handle());
    }
}

// Called by the existing one-second timer. No new input listener or history query.
pub fn tick(app: &AppHandle) -> tauri::Result<()> {
    let _guard = TICK_LOCK
        .get_or_init(|| Mutex::new(()))
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    let (opts, reset, reset_primary, moved, dragging) = {
        let state = app.state::<Mutex<Floating>>();
        let Ok(f) = state.lock() else { return Ok(()) };
        (f.options, f.reposition, f.reset_primary, f.moved, f.dragging)
    };
    if !opts.enabled {
        if let Some(win) = app.get_webview_window("floating") {
            if win.is_visible().unwrap_or(false) {
                let _ = win.emit_to("floating", "floating-hidden", true);
                let _ = win.hide();
            }
        }
        return Ok(());
    }
    let summary = {
        let state = app.state::<AppState>();
        let Ok(e) = state.engine.lock() else {
            return Ok(());
        };
        if e.session_locked || e.session_disconnected || e.is_suspended {
            None
        } else {
            let active = e.status == TrackingStatus::Active;
            let row = e.data.days.get(&today_key());
            let goals = &e.settings.goals;
            let presses = row.map_or(0, |r| r.presses);
            let meters = row.map_or(0., |r| r.cursor_meters(e.estimated_meters_per_point));
            let mode = opts.mode.unwrap_or(FloatingMode::Counts);
            Some(serde_json::json!({
              "en": tray::resolve_is_en(&e.settings.language),
              "status": e.status,
              "size": opts.size,
              "opacity": opts.opacity,
              "theme": e.settings.theme,
              "appearance": e.settings.appearance,
              "presses": active.then_some(presses),
              "meters": active.then_some(meters),
              "pressGoal": goals.daily_press_goal,
              "meterGoal": goals.daily_cursor_goal_meters,
              "rest": active && goals.hand_care_press_cap > 0 && presses >= goals.hand_care_press_cap,
              "mode": mode,
              "modeSet": opts.mode.is_some(),
              "pinned": opts.pinned,
              "clickThrough": opts.click_through,
              "snapEdge": opts.snap_edge,
              "reduced": opts.reduced_motion,
              "hidden": false
            }))
        }
    };
    let existing = app.get_webview_window("floating");
    let Some(summary) = summary else {
        if let Some(win) = existing {
            let _ = win.emit_to("floating", "floating-hidden", true);
            if win.is_visible()? {
                win.hide()?;
            }
        }
        return Ok(());
    };
    let (width, height) = window_size(opts);
    let created = existing.is_none();
    let win = match existing {
        Some(win) => win,
        None => {
            let builder =
                WebviewWindowBuilder::new(app, "floating", WebviewUrl::App("index.html".into()))
                    .title("KeyMouseRank")
                    .inner_size(width, height)
                    .decorations(false)
                    .shadow(false)
                    .resizable(false)
                    .visible(false)
                    .focusable(false)
                    .focused(false)
                    .skip_taskbar(true);
            #[cfg(target_os = "windows")]
            let builder = builder.transparent(true);
            builder.build()?
        }
    };
    if !dragging && !moving(&win) {
        let scale = win.scale_factor().unwrap_or(1.0).max(0.5);
        let needs_resize = reset
            || created
            || win.inner_size().ok().map_or(false, |s| {
                let logical = s.to_logical::<f64>(scale);
                (logical.width - width).abs() > 1.5 || (logical.height - height).abs() > 1.5
            });
        if needs_resize {
            win.set_size(tauri::LogicalSize::new(width, height))?;
        }
        if win.is_always_on_top()? != opts.pinned {
            win.set_always_on_top(opts.pinned)?;
        }
        let _ = win.set_ignore_cursor_events(opts.click_through);
        position(&win, opts, reset || created, reset_primary, moved)?;
    }
    let still_visible = app
        .state::<Mutex<Floating>>()
        .lock()
        .is_ok_and(|f| f.options.enabled);
    if still_visible {
        win.emit_to("floating", "floating-summary", summary)?;
        if !win.is_visible()? {
            win.show()?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn click_through_never_survives_restart() {
        assert!(!Options::default().enabled);
        let opts: Options =
            serde_json::from_str(r#"{"enabled":true,"clickThrough":true}"#).unwrap();
        assert!(opts.enabled && !opts.click_through);
    }
}
