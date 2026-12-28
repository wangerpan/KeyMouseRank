use crate::{history_safety, model::TrackingStatus, time_util::today_key, tray, AppState};
use serde::{Deserialize, Serialize};
use std::{
    path::PathBuf,
    sync::{Mutex, OnceLock},
    time::{Duration, Instant},
};
use tauri::{
    menu::{CheckMenuItem, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    AppHandle, Emitter, Manager, Monitor, PhysicalPosition, PhysicalSize, WebviewUrl,
    WebviewWindow, WebviewWindowBuilder,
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
    pub(crate) mode: Option<FloatingMode>,
    snap_edge: bool,
    reduced_motion: bool,
    talk: u8,
    auto_hide: bool,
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
            talk: 0,
            auto_hide: false,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct MonitorRect {
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    wa_x: i32,
    wa_y: i32,
    wa_w: u32,
    wa_h: u32,
    scale: f64,
}

impl MonitorRect {
    fn from_monitor(m: &Monitor) -> Self {
        let pos = m.position();
        let size = m.size();
        let wa = m.work_area();
        Self {
            x: pos.x,
            y: pos.y,
            w: size.width,
            h: size.height,
            wa_x: wa.position.x,
            wa_y: wa.position.y,
            wa_w: wa.size.width,
            wa_h: wa.size.height,
            scale: m.scale_factor().max(0.5),
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct SurfaceBox {
    w: f64,
    h: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct SurfacePlacement {
    x: f64,
    y: f64,
    left: bool,
    right: bool,
    top: bool,
    bottom: bool,
    shared: bool,
    win_px: i32,
    win_py: i32,
    win_pw: u32,
    win_ph: u32,
    scale: f64,
    norm_x: f64,
    norm_y: f64,
    monitor: MonitorRect,
}

#[derive(Clone, Copy, Debug)]
struct SurfaceDrag {
    grab_dx: f64,
    grab_dy: f64,
    moved: bool,
    push: f64,
}

#[derive(Serialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
struct SurfaceResponse {
    x: f64,
    y: f64,
    left: bool,
    right: bool,
    top: bool,
    bottom: bool,
    shared: bool,
    px: f64,
    py: f64,
    push: f64,
    double_ms: u32,
}

impl SurfaceResponse {
    fn from_parts(
        placement: Option<SurfacePlacement>,
        px: f64,
        py: f64,
        push: f64,
        double_ms: u32,
    ) -> Self {
        match placement {
            Some(p) => Self {
                x: p.x,
                y: p.y,
                left: p.left,
                right: p.right,
                top: p.top,
                bottom: p.bottom,
                shared: p.shared,
                px,
                py,
                push,
                double_ms,
            },
            None => Self {
                x: 0.0,
                y: 0.0,
                left: false,
                right: false,
                top: false,
                bottom: false,
                shared: false,
                px,
                py,
                push,
                double_ms,
            },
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
    surface_box: Option<SurfaceBox>,
    surface_placement: Option<SurfacePlacement>,
    surface_hit: bool,
    surface_drag: Option<SurfaceDrag>,
    last_ignore_cursor: Option<bool>,
}
impl Floating {
    pub fn load(dir: &std::path::Path) -> Self {
        let file = dir.join("floating-v1.json");
        let mut options: Options = std::fs::read(&file)
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
            .unwrap_or_default();
        options.size = options.size.min(2);
        options.talk = options.talk.min(2);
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
            surface_box: None,
            surface_placement: None,
            surface_hit: false,
            surface_drag: None,
            last_ignore_cursor: None,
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

// Hidden events must invalidate even a frame already queued for the webview.
static FRAME: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
pub(crate) fn next_frame() -> u64 {
    FRAME.fetch_add(1, std::sync::atomic::Ordering::SeqCst) + 1
}

pub(crate) fn history_changed(app: &AppHandle) {
    let _ = app.emit_to("floating","floating-hidden",next_frame());
    let _ = app.emit_to("main","activity-tick",());
    spawn_tick(app);
}

// Serialises existing ticks and retains only the last local totals to detect motion.
static TICK_LOCK: OnceLock<Mutex<Option<u64>>> = OnceLock::new();

fn window_size(opts: Options) -> (f64, f64) {
    let scale: f64 = [0.86, 1.0, 1.2][opts.size.min(2) as usize];
    let base_h: f64 = match opts.mode.unwrap_or(FloatingMode::Counts) {
        FloatingMode::Counts => 84.0,
        FloatingMode::Buddy | FloatingMode::Both => 230.0,
    };
    ((272.0 * scale).round(), (base_h * scale).round())
}

pub(crate) fn options(app:&AppHandle) -> Option<Options> {
    app.state::<Mutex<Floating>>().lock().ok().map(|f| f.options)
}

pub(crate) fn spawn_tick(app: &AppHandle) {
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
            floating.surface_drag = None;
            floating.surface_hit = false;
            floating.last_ignore_cursor = None;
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
        "talk" => {
            if !n.is_finite() || n.fract() != 0.0 || n < 0.0 || n > 2.0 {
                return Err("Invalid talk".into());
            }
            opts.talk = (n as u8).min(2);
        }
        "auto_hide" => {
            if let Some(v) = value {
                if !v.is_finite() || (v != 0.0 && v != 1.0) {
                    return Err("Invalid flag".into());
                }
            }
            opts.auto_hide = n == 1.0;
        }
        "reset" => {
            opts.click_through = false;
            opts.x = 0.8;
            opts.y = 0.1;
            floating.reposition = true;
            floating.reset_primary = true;
            floating.surface_drag = None;
            floating.dragging = false;
            floating.moved = false;
            floating.last_ignore_cursor = None;
        }
        _ => return Err("Unknown preference".into()),
    }
    floating.options = opts;
    let has_surface = floating.surface_box.is_some();
    let surface_hit = floating.surface_hit;
    let drag_active = floating.surface_drag.is_some();
    let last_ignore = floating.last_ignore_cursor;
    let result = floating.save();
    drop(floating);
    if let Some(win) = app.get_webview_window("floating") {
        if !opts.enabled {
            let _ = win.emit_to("floating", "floating-hidden", next_frame());
            let _ = win.hide();
        }
        let ignore = if has_surface {
            !opts.enabled || opts.click_through || (!surface_hit && !drag_active)
        } else {
            opts.click_through
        };
        if action == "pass" || last_ignore != Some(ignore) {
            win.set_ignore_cursor_events(ignore)
                .map_err(|_| "Click through unavailable")?;
            if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
                f.last_ignore_cursor = Some(ignore);
            }
        }
        if action == "reset" {
            let _ = app.emit_to("floating", "floating-reset", ());
        }
    }
    let _ = app.emit_to("main", "floating-settings", opts);
    if !opts.enabled || opts.mode == Some(FloatingMode::Counts) {
        if let Ok(mut e) = app.state::<AppState>().engine.lock() {
            e.rotation.invalidate();
        }
    }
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
    surface: Option<serde_json::Value>,
) -> Result<serde_json::Value, String> {
    if window.label() != "floating" {
        return Err("This window is read only".into());
    }
    match action.as_str() {
        "ready" => {
            spawn_tick(&app);
            Ok(serde_json::Value::Null)
        }
        "menu" => {
            let has_companion = value == Some(1.0);
            let handle = app.clone();
            let _ = app.run_on_main_thread(move || {
                let _ = show_context_menu(&handle, has_companion);
            });
            Ok(serde_json::Value::Null)
        }
        "surface" => handle_surface(&app, &window, surface),
        "pin" | "pass" | "snap" | "reduced" | "auto_hide" => {
            if let Some(v) = value {
                if !v.is_finite() || (v != 0.0 && v != 1.0) {
                    return Err("Invalid flag".into());
                }
            }
            apply_option(&app, action.as_str(), value).map(|_| serde_json::Value::Null)
        }
        "mode" | "sync_mode" | "size" | "opacity" | "talk" | "reset" | "hide" => {
            apply_option(&app, action.as_str(), value).map(|_| serde_json::Value::Null)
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
    open_companions(app, "closet");
}

fn open_companions(app: &AppHandle, target:&str) {
    if !app.state::<AppState>().engine.lock().is_ok_and(|e| !crate::rotation::blocked(&e)) {return}
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.unminimize();
        let _ = main.show();
        let _ = main.set_focus();
    }
    let _ = app.emit_to("main", "floating-open-closet", target);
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
    let (is_en,cur_mode,configured) = {
        let state = app.state::<AppState>();
        state
            .engine
            .lock()
            .map(|e| (tray::resolve_is_en(&e.settings.language),e.rotation.mode(opts),e.rotation.configured()))
            .unwrap_or((false,FloatingMode::Counts,false))
    };
    let t = |zh: &'static str, en: &'static str| if is_en { en } else { zh };

    let mode_both = CheckMenuItem::with_id(
        app,
        "fctx-mode-both",
        t("伙伴与数字", "Buddy & counters"),
        configured,
        cur_mode == FloatingMode::Both,
        None::<&str>,
    )?;
    let mode_buddy = CheckMenuItem::with_id(
        app,
        "fctx-mode-buddy",
        t("仅伙伴", "Buddy only"),
        configured,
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

    let talk_all = CheckMenuItem::with_id(
        app,
        "fctx-talk-0",
        t("每次互动", "Every time"),
        true,
        opts.talk == 0,
        None::<&str>,
    )?;
    let talk_some = CheckMenuItem::with_id(
        app,
        "fctx-talk-1",
        t("偶尔", "Occasionally"),
        true,
        opts.talk == 1,
        None::<&str>,
    )?;
    let talk_off = CheckMenuItem::with_id(
        app,
        "fctx-talk-2",
        t("关闭", "Off"),
        true,
        opts.talk == 2,
        None::<&str>,
    )?;
    let talk_items: &[&dyn IsMenuItem<tauri::Wry>] = &[&talk_all, &talk_some, &talk_off];
    let talk_sub = Submenu::with_items(app, t("气泡对白", "Speech bubbles"), true, talk_items)?;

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
    let auto_hide = CheckMenuItem::with_id(
        app,
        "fctx-autohide",
        t("贴边自动躲藏", "Auto-hide at edge"),
        true,
        opts.auto_hide,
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

    let game = crate::worry_crusher::menu(app, is_en, "fctx-crusher")?;
    let pinned_today = app.state::<AppState>().engine.lock().is_ok_and(|e|e.rotation.pinned());
    let schedule = MenuItem::with_id(app, "fctx-rotation", t("打开轮班", "Open schedule"), true, None::<&str>)?;
    let today = MenuItem::with_id(app, "fctx-today", t("今天固定此伙伴", "Keep this buddy today"),
        has_companion && cur_mode!=FloatingMode::Counts && !pinned_today, None::<&str>)?;
    let resume = MenuItem::with_id(app, "fctx-resume", t("取消今天固定", "Resume schedule"),
        pinned_today, None::<&str>)?;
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
        &mode_sub, &size_sub, &op_sub, &talk_sub, &sep1, &pin, &snap, &auto_hide, &reduced, &pass,
        &sep2, &today, &resume, &schedule, &closet, &game, &reset, &hide,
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
        "fctx-autohide" => {
            let _ = apply_option(
                app,
                "auto_hide",
                Some(if current.auto_hide { 0.0 } else { 1.0 }),
            );
        }
        "fctx-talk-0" => {
            let _ = apply_option(app, "talk", Some(0.0));
        }
        "fctx-talk-1" => {
            let _ = apply_option(app, "talk", Some(1.0));
        }
        "fctx-talk-2" => {
            let _ = apply_option(app, "talk", Some(2.0));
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
        "fctx-crusher" => crate::worry_crusher::from_menu(app),
        "fctx-closet" => open_main_closet(app),
        "fctx-rotation" => open_companions(app, "schedule"),
        "fctx-today" => open_companions(app, "pin"),
        "fctx-resume" => open_companions(app, "unpin"),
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
fn cursor_screen_pos() -> Option<(i32, i32)> {
    use windows_sys::Win32::Foundation::POINT;
    use windows_sys::Win32::UI::WindowsAndMessaging::GetCursorPos;
    let mut pt = POINT { x: 0, y: 0 };
    if unsafe { GetCursorPos(&mut pt) } != 0 {
        Some((pt.x, pt.y))
    } else {
        None
    }
}
#[cfg(not(target_os = "windows"))]
fn cursor_screen_pos() -> Option<(i32, i32)> {
    None
}

#[cfg(target_os = "windows")]
fn double_click_ms() -> u32 {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::GetDoubleClickTime;
    let ms = unsafe { GetDoubleClickTime() };
    if ms == 0 {
        500
    } else {
        ms.clamp(150, 1200)
    }
}
#[cfg(not(target_os = "windows"))]
fn double_click_ms() -> u32 {
    500
}

const POINTER_OUTSIDE: (f64, f64) = (-1000.0, -1000.0);
const POINTER_PROXIMITY_LOGICAL: f64 = 96.0;
const SURFACE_SNAP_LOGICAL: f64 = 14.0;
const SURFACE_EDGE_EPS: f64 = 1.0;

fn pick_monitor_for_point(monitors: &[MonitorRect], px: i32, py: i32) -> Option<MonitorRect> {
    if monitors.is_empty() {
        return None;
    }
    if let Some(&m) = monitors.iter().find(|m| {
        px >= m.x
            && px < m.x.saturating_add(m.w as i32)
            && py >= m.y
            && py < m.y.saturating_add(m.h as i32)
    }) {
        return Some(m);
    }
    monitors
        .iter()
        .copied()
        .min_by_key(|m| {
            let x0 = m.x as i64;
            let y0 = m.y as i64;
            let x1 = x0 + (m.w as i64).saturating_sub(1);
            let y1 = y0 + (m.h as i64).saturating_sub(1);
            let dx = if (px as i64) < x0 {
                x0 - px as i64
            } else if (px as i64) > x1 {
                px as i64 - x1
            } else {
                0
            };
            let dy = if (py as i64) < y0 {
                y0 - py as i64
            } else if (py as i64) > y1 {
                py as i64 - y1
            } else {
                0
            };
            dx * dx + dy * dy
        })
}

fn shared_edges(
    mon: MonitorRect,
    monitors: &[MonitorRect],
    vis_px0: i32,
    vis_py0: i32,
    vis_px1: i32,
    vis_py1: i32,
) -> (bool, bool, bool, bool) {
    let mx0 = mon.x;
    let my0 = mon.y;
    let mx1 = mon.x.saturating_add(mon.w as i32);
    let my1 = mon.y.saturating_add(mon.h as i32);
    let mut left = false;
    let mut right = false;
    let mut top = false;
    let mut bottom = false;
    for &other in monitors {
        if other.x == mon.x && other.y == mon.y && other.w == mon.w && other.h == mon.h {
            continue;
        }
        let ox0 = other.x;
        let oy0 = other.y;
        let ox1 = other.x.saturating_add(other.w as i32);
        let oy1 = other.y.saturating_add(other.h as i32);
        if (ox1 - mx0).abs() <= 4 && oy0 < vis_py1 && oy1 > vis_py0 {
            left = true;
        }
        if (ox0 - mx1).abs() <= 4 && oy0 < vis_py1 && oy1 > vis_py0 {
            right = true;
        }
        if (oy1 - my0).abs() <= 4 && ox0 < vis_px1 && ox1 > vis_px0 {
            top = true;
        }
        if (oy0 - my1).abs() <= 4 && ox0 < vis_px1 && ox1 > vis_px0 {
            bottom = true;
        }
    }
    (left, right, top, bottom)
}

fn surface_host_logical_size(opts: Options, sb: SurfaceBox, wa_lw: f64, wa_lh: f64) -> (f64, f64) {
    let ui_scale: f64 = [0.86, 1.0, 1.2][opts.size.min(2) as usize];
    let (target_w, target_h) = match opts.mode.unwrap_or(FloatingMode::Counts) {
        FloatingMode::Counts => (
            (sb.w + 36.0 * ui_scale).max(240.0 * ui_scale),
            (sb.h + 36.0 * ui_scale).max(96.0 * ui_scale),
        ),
        FloatingMode::Buddy | FloatingMode::Both => (
            (420.0 * ui_scale).max(sb.w + 80.0 * ui_scale),
            (760.0 * ui_scale).max(sb.h + 120.0 * ui_scale),
        ),
    };
    (
        target_w.min(wa_lw).max(sb.w.min(wa_lw)),
        target_h.min(wa_lh).max(sb.h.min(wa_lh)),
    )
}

fn compute_surface_placement_at(
    opts: Options,
    sb: SurfaceBox,
    mon: MonitorRect,
    monitors: &[MonitorRect],
    vis_lx: f64,
    vis_ly: f64,
) -> (SurfacePlacement, (bool, bool, bool, bool)) {
    let scale = mon.scale.max(0.5);
    let wa_lw = mon.wa_w as f64 / scale;
    let wa_lh = mon.wa_h as f64 / scale;
    let vis_w = sb.w.min(wa_lw).max(1.0);
    let vis_h = sb.h.min(wa_lh).max(1.0);
    let max_vx = (wa_lw - vis_w).max(0.0);
    let max_vy = (wa_lh - vis_h).max(0.0);
    let vis_lx = vis_lx.clamp(0.0, max_vx);
    let vis_ly = vis_ly.clamp(0.0, max_vy);

    let (target_win_lw, target_win_lh) =
        surface_host_logical_size(opts, SurfaceBox { w: vis_w, h: vis_h }, wa_lw, wa_lh);
    let win_pw = ((target_win_lw * scale).round() as u32)
        .min(mon.wa_w)
        .max(1);
    let win_ph = ((target_win_lh * scale).round() as u32)
        .min(mon.wa_h)
        .max(1);
    let actual_win_lw = win_pw as f64 / scale;
    let actual_win_lh = win_ph as f64 / scale;

    let desired_win_lx = vis_lx + vis_w * 0.5 - actual_win_lw * 0.5;
    let win_lx = desired_win_lx.clamp(0.0, (wa_lw - actual_win_lw).max(0.0));

    let desired_win_ly = match opts.mode.unwrap_or(FloatingMode::Counts) {
        FloatingMode::Counts => vis_ly + vis_h * 0.5 - actual_win_lh * 0.5,
        FloatingMode::Buddy | FloatingMode::Both => {
            let ui_scale: f64 = [0.86, 1.0, 1.2][opts.size.min(2) as usize];
            let desired_headroom = (vis_h * 4.5).min((actual_win_lh - vis_h).max(0.0));
            let bottom_pad = (actual_win_lh - vis_h - desired_headroom)
                .max(0.0)
                .min(80.0 * ui_scale);
            vis_ly + vis_h + bottom_pad - actual_win_lh
        }
    };
    let win_ly = desired_win_ly.clamp(0.0, (wa_lh - actual_win_lh).max(0.0));

    let max_win_px = mon
        .wa_x
        .saturating_add(mon.wa_w.saturating_sub(win_pw) as i32);
    let max_win_py = mon
        .wa_y
        .saturating_add(mon.wa_h.saturating_sub(win_ph) as i32);
    let win_px = mon
        .wa_x
        .saturating_add((win_lx * scale).round() as i32)
        .clamp(mon.wa_x, max_win_px);
    let win_py = mon
        .wa_y
        .saturating_add((win_ly * scale).round() as i32)
        .clamp(mon.wa_y, max_win_py);

    let actual_win_lx = (win_px - mon.wa_x) as f64 / scale;
    let actual_win_ly = (win_py - mon.wa_y) as f64 / scale;
    let place_x = ((vis_lx - actual_win_lx).clamp(0.0, (actual_win_lw - vis_w).max(0.0)) * 100.0)
        .round()
        / 100.0;
    let place_y = ((vis_ly - actual_win_ly).clamp(0.0, (actual_win_lh - vis_h).max(0.0)) * 100.0)
        .round()
        / 100.0;

    let left = max_vx > 0.5 && vis_lx <= SURFACE_EDGE_EPS;
    let right = max_vx > 0.5 && (max_vx - vis_lx) <= SURFACE_EDGE_EPS;
    let top = max_vy > 0.5 && vis_ly <= SURFACE_EDGE_EPS;
    let bottom = max_vy > 0.5 && (max_vy - vis_ly) <= SURFACE_EDGE_EPS;

    let vis_px0 = mon.wa_x.saturating_add((vis_lx * scale).round() as i32);
    let vis_py0 = mon.wa_y.saturating_add((vis_ly * scale).round() as i32);
    let vis_px1 = vis_px0.saturating_add((vis_w * scale).round().max(1.0) as i32);
    let vis_py1 = vis_py0.saturating_add((vis_h * scale).round().max(1.0) as i32);
    let (s_left, s_right, s_top, s_bottom) =
        shared_edges(mon, monitors, vis_px0, vis_py0, vis_px1, vis_py1);
    let shared = (left && s_left) || (right && s_right) || (top && s_top) || (bottom && s_bottom);

    let norm_x = if max_vx > 0.0 {
        (vis_lx / max_vx).clamp(0.0, 1.0)
    } else {
        0.0
    };
    let norm_y = if max_vy > 0.0 {
        (vis_ly / max_vy).clamp(0.0, 1.0)
    } else {
        0.0
    };

    (
        SurfacePlacement {
            x: place_x,
            y: place_y,
            left,
            right,
            top,
            bottom,
            shared,
            win_px,
            win_py,
            win_pw,
            win_ph,
            scale,
            norm_x,
            norm_y,
            monitor: mon,
        },
        (s_left, s_right, s_top, s_bottom),
    )
}

fn compute_surface_placement_from_norm(
    opts: Options,
    sb: SurfaceBox,
    mon: MonitorRect,
    monitors: &[MonitorRect],
) -> SurfacePlacement {
    let scale = mon.scale.max(0.5);
    let wa_lw = mon.wa_w as f64 / scale;
    let wa_lh = mon.wa_h as f64 / scale;
    let vis_w = sb.w.min(wa_lw).max(1.0);
    let vis_h = sb.h.min(wa_lh).max(1.0);
    let max_vx = (wa_lw - vis_w).max(0.0);
    let max_vy = (wa_lh - vis_h).max(0.0);
    let vis_lx = max_vx * opts.x.clamp(0.0, 1.0);
    let vis_ly = max_vy * opts.y.clamp(0.0, 1.0);
    compute_surface_placement_at(opts, sb, mon, monitors, vis_lx, vis_ly).0
}

fn compute_surface_drag_move(
    opts: Options,
    sb: SurfaceBox,
    mon: MonitorRect,
    monitors: &[MonitorRect],
    grab_dx: f64,
    grab_dy: f64,
    cur_px: i32,
    cur_py: i32,
) -> (SurfacePlacement, f64) {
    let scale = mon.scale.max(0.5);
    let wa_lw = mon.wa_w as f64 / scale;
    let wa_lh = mon.wa_h as f64 / scale;
    let vis_w = sb.w.min(wa_lw).max(1.0);
    let vis_h = sb.h.min(wa_lh).max(1.0);
    let max_vx = (wa_lw - vis_w).max(0.0);
    let max_vy = (wa_lh - vis_h).max(0.0);

    let raw_vx = (cur_px - mon.wa_x) as f64 / scale - grab_dx;
    let raw_vy = (cur_py - mon.wa_y) as f64 / scale - grab_dy;
    let mut vis_lx = raw_vx.clamp(0.0, max_vx);
    let mut vis_ly = raw_vy.clamp(0.0, max_vy);

    if opts.snap_edge {
        if vis_lx <= SURFACE_SNAP_LOGICAL {
            vis_lx = 0.0;
        } else if max_vx - vis_lx <= SURFACE_SNAP_LOGICAL {
            vis_lx = max_vx;
        }
        if vis_ly <= SURFACE_SNAP_LOGICAL {
            vis_ly = 0.0;
        } else if max_vy - vis_ly <= SURFACE_SNAP_LOGICAL {
            vis_ly = max_vy;
        }
    }

    let (placement, (s_left, s_right, s_top, s_bottom)) =
        compute_surface_placement_at(opts, sb, mon, monitors, vis_lx, vis_ly);

    let push = if opts.mode == Some(FloatingMode::Buddy) {
        let over_left = if !s_left && raw_vx < 0.0 {
            -raw_vx
        } else {
            0.0
        };
        let over_right = if !s_right && raw_vx > max_vx {
            raw_vx - max_vx
        } else {
            0.0
        };
        let over_top = if !s_top && raw_vy < 0.0 {
            -raw_vy
        } else {
            0.0
        };
        let over_bottom = if !s_bottom && raw_vy > max_vy {
            raw_vy - max_vy
        } else {
            0.0
        };
        let span_left = (grab_dx.clamp(20.0, vis_w) * 0.85).clamp(18.0, 72.0);
        let span_right = ((vis_w - grab_dx).clamp(20.0, vis_w) * 0.85).clamp(18.0, 72.0);
        let span_top = (grab_dy.clamp(20.0, vis_h) * 0.85).clamp(18.0, 72.0);
        let span_bottom = ((vis_h - grab_dy).clamp(20.0, vis_h) * 0.85).clamp(18.0, 72.0);
        let r = (over_left / span_left)
            .max(over_right / span_right)
            .max(over_top / span_top)
            .max(over_bottom / span_bottom)
            .clamp(0.0, 1.0);
        (r * 1000.0).round() / 1000.0
    } else {
        0.0
    };

    (placement, push)
}

fn pointer_in_window(
    win: &WebviewWindow,
    scale: f64,
    active: bool,
    override_rect: Option<(i32, i32, u32, u32)>,
) -> (f64, f64) {
    if !active {
        return POINTER_OUTSIDE;
    }
    let Some((cx, cy)) = cursor_screen_pos() else {
        return POINTER_OUTSIDE;
    };
    let (wx, wy, ww, wh) = match override_rect {
        Some(rect) => rect,
        None => {
            let Ok(pos) = win.inner_position().or_else(|_| win.outer_position()) else {
                return POINTER_OUTSIDE;
            };
            let Ok(size) = win.inner_size().or_else(|_| win.outer_size()) else {
                return POINTER_OUTSIDE;
            };
            (pos.x, pos.y, size.width, size.height)
        }
    };
    let s = scale.max(0.5);
    let lx = (cx - wx) as f64 / s;
    let ly = (cy - wy) as f64 / s;
    let lw = ww as f64 / s;
    let lh = wh as f64 / s;
    if lx >= -POINTER_PROXIMITY_LOGICAL
        && lx <= lw + POINTER_PROXIMITY_LOGICAL
        && ly >= -POINTER_PROXIMITY_LOGICAL
        && ly <= lh + POINTER_PROXIMITY_LOGICAL
    {
        ((lx * 100.0).round() / 100.0, (ly * 100.0).round() / 100.0)
    } else {
        POINTER_OUTSIDE
    }
}

fn collect_monitor_rects(win: &WebviewWindow) -> Vec<MonitorRect> {
    win.available_monitors()
        .map(|list| list.iter().map(MonitorRect::from_monitor).collect())
        .unwrap_or_default()
}

fn target_monitor_rect(win: &WebviewWindow, reset_primary: bool) -> Option<MonitorRect> {
    let screen = if reset_primary {
        win.primary_monitor()
            .ok()
            .flatten()
            .or_else(|| win.current_monitor().ok().flatten())
    } else {
        win.current_monitor()
            .ok()
            .flatten()
            .or_else(|| win.primary_monitor().ok().flatten())
    };
    screen.as_ref().map(MonitorRect::from_monitor)
}

fn apply_surface_window_geometry(
    win: &WebviewWindow,
    placement: &SurfacePlacement,
) -> tauri::Result<()> {
    let cur_pos = win.outer_position().ok();
    let cur_size = win.inner_size().ok();
    let pos_changed = cur_pos.map_or(true, |p| {
        (p.x - placement.win_px).abs() > 1 || (p.y - placement.win_py).abs() > 1
    });
    let size_changed = cur_size.map_or(true, |s| {
        s.width.abs_diff(placement.win_pw) > 1 || s.height.abs_diff(placement.win_ph) > 1
    });
    if !pos_changed && !size_changed {
        return Ok(());
    }
    if pos_changed {
        if let Ok(mut f) = win.state::<Mutex<Floating>>().lock() {
            f.expected_pos = Some((placement.win_px, placement.win_py));
        }
        win.set_position(PhysicalPosition::new(placement.win_px, placement.win_py))?;
    }
    if size_changed {
        win.set_size(PhysicalSize::new(placement.win_pw, placement.win_ph))?;
        if let Ok(after_pos) = win.outer_position() {
            if (after_pos.x - placement.win_px).abs() > 1
                || (after_pos.y - placement.win_py).abs() > 1
            {
                if let Ok(mut f) = win.state::<Mutex<Floating>>().lock() {
                    f.expected_pos = Some((placement.win_px, placement.win_py));
                }
                win.set_position(PhysicalPosition::new(placement.win_px, placement.win_py))?;
            }
        }
    }
    Ok(())
}

fn sync_ignore_cursor(app: &AppHandle, win: &WebviewWindow, ignore: bool) {
    let changed = app
        .state::<Mutex<Floating>>()
        .lock()
        .map_or(true, |f| f.last_ignore_cursor != Some(ignore));
    if changed {
        if win.set_ignore_cursor_events(ignore).is_ok() {
            if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
                f.last_ignore_cursor = Some(ignore);
            }
        }
    }
}

fn handle_surface(
    app: &AppHandle,
    win: &WebviewWindow,
    surface: Option<serde_json::Value>,
) -> Result<serde_json::Value, String> {
    let Some(serde_json::Value::Object(obj)) = surface else {
        return Err("Invalid surface payload".into());
    };
    let op = obj
        .get("op")
        .and_then(|v| v.as_str())
        .ok_or_else(|| "Invalid surface op".to_string())?;
    let dbl = double_click_ms();
    match op {
        "layout" => {
            let w = obj
                .get("w")
                .and_then(|v| v.as_f64())
                .ok_or_else(|| "Invalid surface size".to_string())?;
            let h = obj
                .get("h")
                .and_then(|v| v.as_f64())
                .ok_or_else(|| "Invalid surface size".to_string())?;
            if !w.is_finite() || !h.is_finite() || w < 16.0 || w > 2400.0 || h < 16.0 || h > 2400.0
            {
                return Err("Invalid surface size".into());
            }
            let sb = SurfaceBox { w, h };
            let (opts, reset_primary, drag, prev_placement) = {
                let state = app.state::<Mutex<Floating>>();
                let mut f = state.lock().map_err(|_| "Window unavailable")?;
                f.surface_box = Some(sb);
                (
                    f.options,
                    f.reset_primary,
                    f.surface_drag,
                    f.surface_placement,
                )
            };
            if let Some(d) = drag {
                let scale = prev_placement
                    .map(|p| p.scale)
                    .unwrap_or_else(|| win.scale_factor().unwrap_or(1.0).max(0.5));
                let (px, py) =
                    pointer_in_window(win, scale, opts.enabled && !opts.click_through, None);
                let resp = SurfaceResponse::from_parts(prev_placement, px, py, d.push, dbl);
                return serde_json::to_value(resp).map_err(|_| "Invalid response".into());
            }
            let monitors = collect_monitor_rects(win);
            let mon = target_monitor_rect(win, reset_primary)
                .or_else(|| monitors.first().copied())
                .or_else(|| prev_placement.map(|p| p.monitor));
            let placement = if let Some(mon) = mon {
                let p = compute_surface_placement_from_norm(opts, sb, mon, &monitors);
                let _ = apply_surface_window_geometry(win, &p);
                if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
                    f.surface_placement = Some(p);
                    f.reposition = false;
                    f.reset_primary = false;
                    f.moved = false;
                }
                Some(p)
            } else {
                prev_placement
            };
            let (scale, rect) = match placement {
                Some(p) => (p.scale, Some((p.win_px, p.win_py, p.win_pw, p.win_ph))),
                None => (win.scale_factor().unwrap_or(1.0).max(0.5), None),
            };
            let (px, py) =
                pointer_in_window(win, scale, opts.enabled && !opts.click_through, rect);
            let resp = SurfaceResponse::from_parts(placement, px, py, 0.0, dbl);
            serde_json::to_value(resp).map_err(|_| "Invalid response".into())
        }
        "poll" => {
            let hit = match obj.get("hit") {
                Some(v) => v.as_bool().ok_or_else(|| "Invalid hit".to_string())?,
                None => false,
            };
            let (opts, placement, drag) = {
                let state = app.state::<Mutex<Floating>>();
                let mut f = state.lock().map_err(|_| "Window unavailable")?;
                f.surface_hit = hit;
                (f.options, f.surface_placement, f.surface_drag)
            };
            let drag_active = drag.is_some();
            let ignore = !opts.enabled || opts.click_through || (!hit && !drag_active);
            sync_ignore_cursor(app, win, ignore);
            let scale = placement
                .map(|p| p.scale)
                .unwrap_or_else(|| win.scale_factor().unwrap_or(1.0).max(0.5));
            let (px, py) =
                pointer_in_window(win, scale, opts.enabled && !opts.click_through, None);
            let push = drag.map_or(0.0, |d| d.push);
            let resp = SurfaceResponse::from_parts(placement, px, py, push, dbl);
            serde_json::to_value(resp).map_err(|_| "Invalid response".into())
        }
        "begin" => {
            let x = obj
                .get("x")
                .and_then(|v| v.as_f64())
                .ok_or_else(|| "Invalid pointer".to_string())?;
            let y = obj
                .get("y")
                .and_then(|v| v.as_f64())
                .ok_or_else(|| "Invalid pointer".to_string())?;
            if !x.is_finite() || !y.is_finite() || x.abs() > 8000.0 || y.abs() > 8000.0 {
                return Err("Invalid pointer".into());
            }
            let (opts, placement) = {
                let state = app.state::<Mutex<Floating>>();
                let mut f = state.lock().map_err(|_| "Window unavailable")?;
                if f.options.enabled && !f.options.click_through {
                    let (place_x, place_y) = f
                        .surface_placement
                        .map_or((0.0, 0.0), |p| (p.x, p.y));
                    f.surface_drag = Some(SurfaceDrag {
                        grab_dx: x - place_x,
                        grab_dy: y - place_y,
                        moved: false,
                        push: 0.0,
                    });
                    f.surface_hit = true;
                }
                (f.options, f.surface_placement)
            };
            if opts.enabled && !opts.click_through {
                sync_ignore_cursor(app, win, false);
            }
            let scale = placement
                .map(|p| p.scale)
                .unwrap_or_else(|| win.scale_factor().unwrap_or(1.0).max(0.5));
            let (px, py) =
                pointer_in_window(win, scale, opts.enabled && !opts.click_through, None);
            let resp = SurfaceResponse::from_parts(placement, px, py, 0.0, dbl);
            serde_json::to_value(resp).map_err(|_| "Invalid response".into())
        }
        "move" => {
            let (opts, surface_box, drag, prev_placement) = {
                let state = app.state::<Mutex<Floating>>();
                let f = state.lock().map_err(|_| "Window unavailable")?;
                (f.options, f.surface_box, f.surface_drag, f.surface_placement)
            };
            if !opts.enabled || opts.click_through {
                let resp = SurfaceResponse::from_parts(
                    prev_placement,
                    POINTER_OUTSIDE.0,
                    POINTER_OUTSIDE.1,
                    0.0,
                    dbl,
                );
                return serde_json::to_value(resp).map_err(|_| "Invalid response".into());
            }
            let Some(mut d) = drag else {
                let scale = prev_placement
                    .map(|p| p.scale)
                    .unwrap_or_else(|| win.scale_factor().unwrap_or(1.0).max(0.5));
                let (px, py) = pointer_in_window(win, scale, true, None);
                let resp = SurfaceResponse::from_parts(prev_placement, px, py, 0.0, dbl);
                return serde_json::to_value(resp).map_err(|_| "Invalid response".into());
            };
            let sb = surface_box.unwrap_or_else(|| {
                let (w, h) = window_size(opts);
                SurfaceBox { w, h }
            });
            let Some((cur_px, cur_py)) = cursor_screen_pos() else {
                let resp = SurfaceResponse::from_parts(
                    prev_placement,
                    POINTER_OUTSIDE.0,
                    POINTER_OUTSIDE.1,
                    d.push,
                    dbl,
                );
                return serde_json::to_value(resp).map_err(|_| "Invalid response".into());
            };
            let monitors = collect_monitor_rects(win);
            let mon = pick_monitor_for_point(&monitors, cur_px, cur_py)
                .or_else(|| target_monitor_rect(win, false))
                .or_else(|| prev_placement.map(|p| p.monitor));
            let Some(mon) = mon else {
                let resp = SurfaceResponse::from_parts(
                    prev_placement,
                    POINTER_OUTSIDE.0,
                    POINTER_OUTSIDE.1,
                    d.push,
                    dbl,
                );
                return serde_json::to_value(resp).map_err(|_| "Invalid response".into());
            };
            let (placement, push) =
                compute_surface_drag_move(opts, sb, mon, &monitors, d.grab_dx, d.grab_dy, cur_px, cur_py);
            let _ = apply_surface_window_geometry(win, &placement);
            d.moved = true;
            d.push = push;
            if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
                if f.surface_drag.is_some() {
                    f.surface_drag = Some(d);
                }
                f.surface_placement = Some(placement);
                f.moved = false;
                f.reposition = false;
            }
            let (px, py) = pointer_in_window(
                win,
                placement.scale,
                true,
                Some((
                    placement.win_px,
                    placement.win_py,
                    placement.win_pw,
                    placement.win_ph,
                )),
            );
            let resp = SurfaceResponse::from_parts(Some(placement), px, py, push, dbl);
            serde_json::to_value(resp).map_err(|_| "Invalid response".into())
        }
        "end" => {
            let (opts, placement, push) = {
                let state = app.state::<Mutex<Floating>>();
                let mut f = state.lock().map_err(|_| "Window unavailable")?;
                let drag = f.surface_drag.take();
                let push = drag.map_or(0.0, |d| d.push);
                if drag.is_some_and(|d| d.moved) {
                    if let Some(p) = f.surface_placement {
                        f.options.x = p.norm_x.clamp(0.0, 1.0);
                        f.options.y = p.norm_y.clamp(0.0, 1.0);
                        f.moved = false;
                        f.reposition = false;
                        let _ = f.save();
                    }
                }
                (f.options, f.surface_placement, push)
            };
            let scale = placement
                .map(|p| p.scale)
                .unwrap_or_else(|| win.scale_factor().unwrap_or(1.0).max(0.5));
            let (px, py) =
                pointer_in_window(win, scale, opts.enabled && !opts.click_through, None);
            let resp = SurfaceResponse::from_parts(placement, px, py, push, dbl);
            serde_json::to_value(resp).map_err(|_| "Invalid response".into())
        }
        "cancel" => {
            let (opts, placement) = {
                let state = app.state::<Mutex<Floating>>();
                let mut f = state.lock().map_err(|_| "Window unavailable")?;
                f.surface_drag = None;
                f.dragging = false;
                (f.options, f.surface_placement)
            };
            let scale = placement
                .map(|p| p.scale)
                .unwrap_or_else(|| win.scale_factor().unwrap_or(1.0).max(0.5));
            let (px, py) =
                pointer_in_window(win, scale, opts.enabled && !opts.click_through, None);
            let resp = SurfaceResponse::from_parts(placement, px, py, 0.0, dbl);
            serde_json::to_value(resp).map_err(|_| "Invalid response".into())
        }
        _ => Err("Unknown surface op".into()),
    }
}

#[cfg(target_os = "windows")]
fn moving(win: &WebviewWindow) -> bool {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetGUIThreadInfo, GetWindowThreadProcessId, GUITHREADINFO, GUI_INMOVESIZE, GUI_INMENUMODE,
    };
    let Ok(hwnd) = win.hwnd() else { return true };
    // Only query the moving flag of this window's own GUI thread.
    unsafe {
        let thread = GetWindowThreadProcessId(hwnd.0 as _, std::ptr::null_mut());
        let mut info: GUITHREADINFO = std::mem::zeroed();
        info.cbSize = std::mem::size_of::<GUITHREADINFO>() as u32;
        thread == 0 || GetGUIThreadInfo(thread, &mut info) == 0 || info.flags & (GUI_INMOVESIZE | GUI_INMENUMODE) != 0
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
        let (opts, moved, legacy_mode) = {
            let state = app.state::<Mutex<Floating>>();
            let Ok(mut f) = state.lock() else { return };
            f.dragging = false;
            f.drag_watcher_active = false;
            f.last_move_pos = None;
            f.last_move_at = None;
            (f.options, f.moved, f.surface_box.is_none())
        };
        if opts.enabled && moved && legacy_mode {
            let _ = position(&win, opts, false, false, true);
        }
        if legacy_mode {
            let _ = app.emit_to("floating", "floating-drag-end", ());
        }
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
        if f.surface_box.is_some() {
            return;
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
        if !f.dragging && f.surface_drag.is_none() {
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

// Reuse the existing timer. Only a change of day, preferences, visibility or
// trusted source invalidates a render. Never inspect key frequencies per tick.
pub fn tick(app: &AppHandle) -> tauri::Result<()> {
    let mut last = TICK_LOCK
        .get_or_init(|| Mutex::new(None))
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    let sequence=next_frame();
    let (
        opts,
        reset,
        reset_primary,
        moved,
        dragging,
        surface_box,
        surface_placement,
        surface_hit,
        surface_dragging,
    ) = {
        let state = app.state::<Mutex<Floating>>();
        let Ok(f) = state.lock() else { return Ok(()) };
        (
            f.options,
            f.reposition,
            f.reset_primary,
            f.moved,
            f.dragging,
            f.surface_box,
            f.surface_placement,
            f.surface_hit,
            f.surface_drag.is_some(),
        )
    };
    if !opts.enabled {
        *last=None;
        if let Ok(mut e)=app.state::<AppState>().engine.lock() {
            crate::rotation::expire(&mut e, &today_key());
            e.rotation.invalidate();
        }
        if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
            f.surface_drag = None;
            f.surface_hit = false;
            f.last_ignore_cursor = None;
        }
        if let Some(win) = app.get_webview_window("floating") {
            if win.is_visible().unwrap_or(false) {
                let _ = win.emit_to("floating", "floating-hidden", next_frame());
                let _ = win.hide();
            }
        }
        return Ok(());
    }
    let day = today_key();
    let summary = {
        let state = app.state::<AppState>();
        let Ok(mut e) = state.engine.lock() else {
            return Ok(());
        };
        crate::rotation::expire(&mut e,&day);
        if crate::rotation::blocked(&e) {
            e.rotation.invalidate();
            *last=None;
            None
        } else {
            let mode=e.rotation.mode(opts);
            let previous=e.rotation.render_stamp();
            let (gear, immediate)=crate::rotation::rendering(&mut e,&day,opts);
            let stamp = e.rotation.render_stamp();
            if previous!=stamp {
                let _=app.emit_to("main","rotation-painted",());
            }
            let active = e.status == TrackingStatus::Active;
            let row = e.data.days.get(&day);
            let goals = &e.settings.goals;
            let presses = row.map_or(0, |r| r.presses);
            let meters = row.map_or(0., |r| r.cursor_meters(e.estimated_meters_per_point));
            let numbers=mode!=FloatingMode::Buddy;
            let rest = active && goals.hand_care_press_cap > 0 && presses >= goals.hand_care_press_cap;
            let can_pulse = !numbers && active && !rest && gear.is_some();
            let pulse = can_pulse && previous == stamp && last.is_some_and(|p| presses > p);
            *last = can_pulse.then_some(presses);
            (numbers || gear.is_some()).then(||(stamp,serde_json::json!({
              "frame": sequence,
              "activityPulse": pulse,
              "gear": gear,
              "immediate": immediate,
              "en": tray::resolve_is_en(&e.settings.language),
              "status": e.status,
              "size": opts.size,
              "opacity": opts.opacity,
              "theme": e.settings.theme,
              "appearance": e.settings.appearance,
              "presses": (active && numbers).then_some(presses),
              "meters": (active && numbers).then_some(meters),
              "pressGoal": if numbers {goals.daily_press_goal} else {0},
              "meterGoal": if numbers {goals.daily_cursor_goal_meters} else {0.},
              "rest": rest,
              "mode": mode,
              "modeSet": true,
              "pinned": opts.pinned,
              "clickThrough": opts.click_through,
              "snapEdge": opts.snap_edge,
              "reduced": opts.reduced_motion,
              "talk": opts.talk,
              "autoHide": opts.auto_hide,
              "hidden": false
            })))
        }
    };
    let existing = app.get_webview_window("floating");
    let Some((stamp,mut summary)) = summary else {
        if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
            f.surface_drag = None;
            f.surface_hit = false;
            f.last_ignore_cursor = None;
        }
        if let Some(win) = existing {
            let _ = win.emit_to("floating", "floating-hidden", next_frame());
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
    let interacting=dragging || surface_dragging || moving(&win);
    if !interacting {
        if win.is_always_on_top()? != opts.pinned {
            win.set_always_on_top(opts.pinned)?;
        }
        if let Some(sb) = surface_box {
            let ignore = opts.click_through || !surface_hit;
            sync_ignore_cursor(app, &win, ignore);
            let cur_mon = target_monitor_rect(&win, reset_primary);
            let monitor_changed = match (surface_placement, cur_mon) {
                (Some(p), Some(m)) => p.monitor != m,
                (None, Some(_)) => true,
                _ => false,
            };
            if reset || created || monitor_changed {
                let monitors = collect_monitor_rects(&win);
                if let Some(mon) = cur_mon.or_else(|| monitors.first().copied()) {
                    let placement = compute_surface_placement_from_norm(opts, sb, mon, &monitors);
                    let _ = apply_surface_window_geometry(&win, &placement);
                    if let Ok(mut f) = app.state::<Mutex<Floating>>().lock() {
                        if f.surface_drag.is_none() {
                            f.surface_placement = Some(placement);
                            f.reposition = false;
                            f.reset_primary = false;
                            f.moved = false;
                        }
                    }
                }
            }
        } else {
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
            sync_ignore_cursor(app, &win, opts.click_through);
            position(&win, opts, reset || created, reset_primary, moved)?;
        }
    }
    let still_visible = app.state::<AppState>().engine.lock().is_ok_and(|e|
        today_key()==day && options(app)==Some(opts) && crate::rotation::valid(&e,&day,opts,&stamp));
    if still_visible && FRAME.load(std::sync::atomic::Ordering::SeqCst)==sequence {
        summary["hold"] = serde_json::json!(interacting);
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
        assert!(opts.mode.is_none());
        assert!(!opts.snap_edge && !opts.reduced_motion);
    }

    #[test]
    fn geometry_scales_for_all_modes_and_sizes() {
        let mut opts = Options::default();
        opts.mode = Some(FloatingMode::Counts);
        opts.size = 1;
        assert_eq!(window_size(opts), (272.0, 84.0));
        opts.size = 0;
        assert_eq!(window_size(opts), (234.0, 72.0));
        opts.size = 2;
        assert_eq!(window_size(opts), (326.0, 101.0));

        opts.mode = Some(FloatingMode::Both);
        opts.size = 1;
        assert_eq!(window_size(opts), (272.0, 230.0));
        opts.mode = Some(FloatingMode::Buddy);
        opts.size = 0;
        assert_eq!(window_size(opts), (234.0, 198.0));
        opts.size = 2;
        assert_eq!(window_size(opts), (326.0, 276.0));
    }

    #[test]
    fn mode_code_validation() {
        assert_eq!(FloatingMode::from_code(0.0), Some(FloatingMode::Counts));
        assert_eq!(FloatingMode::from_code(1.0), Some(FloatingMode::Buddy));
        assert_eq!(FloatingMode::from_code(2.0), Some(FloatingMode::Both));
        assert_eq!(FloatingMode::from_code(1.5), None);
        assert_eq!(FloatingMode::from_code(-1.0), None);
        assert_eq!(FloatingMode::from_code(f64::NAN), None);
    }

    #[test]
    fn options_talk_and_auto_hide_defaults_and_roundtrip() {
        let legacy: Options = serde_json::from_str(r#"{"enabled":true,"size":2}"#).unwrap();
        assert_eq!(legacy.talk, 0);
        assert!(!legacy.auto_hide);

        let modern: Options =
            serde_json::from_str(r#"{"enabled":true,"talk":1,"autoHide":true}"#).unwrap();
        assert_eq!(modern.talk, 1);
        assert!(modern.auto_hide);

        let serialized = serde_json::to_value(modern).unwrap();
        assert_eq!(serialized["talk"], 1);
        assert_eq!(serialized["autoHide"], true);
    }

    #[test]
    fn surface_placement_edges_headroom_and_dpi() {
        let mon = MonitorRect {
            x: 0,
            y: 0,
            w: 2880,
            h: 1620,
            wa_x: 0,
            wa_y: 0,
            wa_w: 2880,
            wa_h: 1560,
            scale: 1.5,
        };
        let mut opts = Options::default();
        opts.mode = Some(FloatingMode::Buddy);
        opts.size = 1;
        opts.x = 1.0;
        opts.y = 1.0;
        let sb = SurfaceBox { w: 128.0, h: 128.0 };
        let p = compute_surface_placement_from_norm(opts, sb, mon, &[mon]);
        assert!(p.right && p.bottom && !p.left && !p.top && !p.shared);
        // Host window stays within work area.
        assert!(p.win_px >= mon.wa_x);
        assert!(p.win_py >= mon.wa_y);
        assert!(p.win_px + p.win_pw as i32 <= mon.wa_x + mon.wa_w as i32);
        assert!(p.win_py + p.win_ph as i32 <= mon.wa_y + mon.wa_h as i32);
        // Visible box right/bottom edge aligns with work area edge within <= 1 logical px.
        let wa_lw = mon.wa_w as f64 / mon.scale;
        let wa_lh = mon.wa_h as f64 / mon.scale;
        let vis_right = (p.win_px - mon.wa_x) as f64 / mon.scale + p.x + sb.w;
        let vis_bottom = (p.win_py - mon.wa_y) as f64 / mon.scale + p.y + sb.h;
        assert!((vis_right - wa_lw).abs() <= 1.0);
        assert!((vis_bottom - wa_lh).abs() <= 1.0);
        // Feet upward headroom >= 4.5 * vis_h.
        assert!(p.y + sb.h >= sb.h * 4.5);

        // Top-left corner: downward space available, flush with top-left.
        opts.x = 0.0;
        opts.y = 0.0;
        let tl = compute_surface_placement_from_norm(opts, sb, mon, &[mon]);
        assert!(tl.left && tl.top && !tl.right && !tl.bottom);
        assert!(tl.x <= 1.0 && tl.y <= 1.0);
    }

    #[test]
    fn surface_shared_edge_and_push_ratio() {
        let left_mon = MonitorRect {
            x: 0,
            y: 0,
            w: 1920,
            h: 1080,
            wa_x: 0,
            wa_y: 0,
            wa_w: 1920,
            wa_h: 1040,
            scale: 1.0,
        };
        let right_mon = MonitorRect {
            x: 1920,
            y: 0,
            w: 1920,
            h: 1080,
            wa_x: 1920,
            wa_y: 0,
            wa_w: 1920,
            wa_h: 1040,
            scale: 1.25,
        };
        let monitors = [left_mon, right_mon];
        let mut opts = Options::default();
        opts.mode = Some(FloatingMode::Buddy);
        opts.snap_edge = true;
        let sb = SurfaceBox { w: 128.0, h: 128.0 };

        // Dragging against shared right edge of left_mon -> shared == true, push == 0.0.
        let (p_shared, push_shared) =
            compute_surface_drag_move(opts, sb, left_mon, &monitors, 64.0, 64.0, 1910, 500);
        assert!(p_shared.right && p_shared.shared);
        assert_eq!(push_shared, 0.0);

        // Dragging against outer left edge of left_mon -> shared == false, push > 0.6.
        let (p_outer, push_outer) =
            compute_surface_drag_move(opts, sb, left_mon, &monitors, 64.0, 64.0, 2, 500);
        assert!(p_outer.left && !p_outer.shared);
        assert!(push_outer >= 0.6 && push_outer <= 1.0);

        // Counts mode never produces push.
        opts.mode = Some(FloatingMode::Counts);
        let (_, push_counts) =
            compute_surface_drag_move(opts, sb, left_mon, &monitors, 64.0, 64.0, 2, 500);
        assert_eq!(push_counts, 0.0);

        // Cross-monitor point lookup picks right_mon when cursor crosses x >= 1920.
        assert_eq!(pick_monitor_for_point(&monitors, 1950, 400), Some(right_mon));
        assert_eq!(pick_monitor_for_point(&monitors, 100, 400), Some(left_mon));
    }

    #[test]
    fn surface_response_json_contract() {
        let resp = SurfaceResponse::from_parts(None, -1000.0, -1000.0, 0.25, 500);
        let v = serde_json::to_value(resp).unwrap();
        for key in [
            "x", "y", "left", "right", "top", "bottom", "shared", "px", "py", "push", "doubleMs",
        ] {
            assert!(v.get(key).is_some(), "missing key {key}");
        }
        assert_eq!(v["px"], -1000.0);
        assert_eq!(v["py"], -1000.0);
        assert_eq!(v["doubleMs"], 500);
    }
}
