use crate::{history_safety, model::TrackingStatus, time_util::today_key, tray, AppState};
use serde::{Deserialize, Serialize};
use std::{path::PathBuf, sync::Mutex};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};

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
        }
    }
}

pub struct Floating {
    file: PathBuf,
    options: Options,
    reposition: bool,
    moved: bool,
}
impl Floating {
    pub fn load(dir: &std::path::Path) -> Self {
        let file = dir.join("floating-v1.json");
        let mut options: Options = std::fs::read(&file)
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
            .unwrap_or_default();
        options.size = options.size.min(2);
        options.opacity = options.opacity.clamp(0.5, 1.);
        Self {
            file,
            options,
            reposition: true,
            moved: false,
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

#[tauri::command]
pub fn floating_options(
    app: AppHandle,
    action: String,
    value: Option<f64>,
) -> Result<Options, String> {
    let state = app.state::<Mutex<Floating>>();
    let mut floating = state.lock().map_err(|_| "Window unavailable")?;
    let mut opts = floating.options;
    let n = value.unwrap_or(0.);
    match action.as_str() {
        "get" => return Ok(opts),
        "show" => opts.enabled = true,
        "hide" => {
            opts.enabled = false;
            opts.click_through = false
        }
        "pin" => opts.pinned = n == 1.,
        "size" => {
            opts.size = (n as u8).min(2);
            floating.reposition = true;
        }
        "opacity" => opts.opacity = n.clamp(0.5, 1.),
        "pass" => opts.click_through = opts.enabled && n == 1.,
        "reset" => {
            opts.click_through = false;
            opts.x = 0.8;
            opts.y = 0.1;
            floating.reposition = true;
        }
        _ => return Err("Unknown preference".into()),
    }
    floating.options = opts;
    let result = floating.save();
    drop(floating);
    if let Some(win) = app.get_webview_window("floating") {
        if !opts.enabled {
            let _ = win.hide();
        }
        win.set_ignore_cursor_events(opts.click_through)
            .map_err(|_| "Click through unavailable")?;
    }
    let _ = app.emit_to("main", "floating-settings", opts);
    result.map(|_| opts)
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

fn position(win: &WebviewWindow, opts: Options, reset: bool, moved: bool) -> tauri::Result<()> {
    if moving(win) {
        return Ok(());
    }
    let Some(screen) = win.current_monitor()?.or(win.primary_monitor()?) else {
        return Ok(());
    };
    let frame = screen.work_area();
    let size = win.outer_size()?;
    let pos = win.outer_position()?;
    let dx = frame.size.width.saturating_sub(size.width) as f64;
    let dy = frame.size.height.saturating_sub(size.height) as f64;
    let origin = frame.position;
    let offset = |d: f64, p: i32, x: f64| {
        if reset {
            (d * x).round().clamp(0., d)
        } else {
            (p as f64).clamp(0., d)
        }
    };
    let x = offset(dx, pos.x - origin.x, opts.x);
    let y = offset(dy, pos.y - origin.y, opts.y);
    let next = PhysicalPosition::new(origin.x + x as i32, origin.y + y as i32);
    if next != pos {
        win.set_position(next)?
    }
    let state = win.state::<Mutex<Floating>>();
    if let Ok(mut f) = state.lock() {
        if reset {
            f.reposition = false;
        } else if moved && f.moved {
            f.moved = false;
            f.options.x = x / dx.max(1.);
            f.options.y = y / dy.max(1.);
            let _ = f.save();
        }
    }
    Ok(())
}

pub fn window_moved(win: &tauri::Window) {
    if let Ok(mut f) = win.state::<Mutex<Floating>>().lock() {
        f.moved = true;
    }
}

// Called by the existing one-second timer. No new input listener or history query.
pub fn tick(app: &AppHandle) -> tauri::Result<()> {
    let (opts, reset, moved) = {
        let state = app.state::<Mutex<Floating>>();
        let Ok(f) = state.lock() else { return Ok(()) };
        (f.options, f.reposition, f.moved)
    };
    if !opts.enabled {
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
            Some(serde_json::json!({
              "en":tray::resolve_is_en(&e.settings.language),"status":e.status,"size":opts.size,
              "opacity":opts.opacity,"theme":e.settings.theme,"appearance":e.settings.appearance,
              "presses":active.then_some(presses),"meters":active.then_some(meters),
              "pressGoal":goals.daily_press_goal,"meterGoal":goals.daily_cursor_goal_meters,
              "rest":active && goals.hand_care_press_cap>0 && presses>=goals.hand_care_press_cap
            }))
        }
    };
    let existing = app.get_webview_window("floating");
    let Some(summary) = summary else {
        if let Some(win) = existing {
            if win.is_visible()? {
                win.hide()?;
            }
        }
        return Ok(());
    };
    let (width, height) = [(232., 74.), (272., 84.), (326., 100.)][opts.size as usize];
    let win = match existing {
        Some(win) => win,
        None => {
            let builder =
                WebviewWindowBuilder::new(app, "floating", WebviewUrl::App("index.html".into()))
                    .title("KeyMouseRank")
                    .inner_size(width, height)
                    .decorations(false)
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
    if reset {
        win.set_size(tauri::LogicalSize::new(width, height))?;
    }
    if win.is_always_on_top()? != opts.pinned {
        win.set_always_on_top(opts.pinned)?;
    }
    position(&win, opts, reset, moved)?;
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
