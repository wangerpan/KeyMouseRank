// Independent, local-only game webview. No main-window commands or data projection.
use std::sync::Mutex;
use tauri::{
    menu::{MenuItem, Submenu},
    AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};

pub const LABEL: &str = "worry-crusher";

#[derive(Default)]
pub struct Session {
    opening: tokio::sync::Mutex<()>,
    cue: Mutex<Option<String>>,
    #[cfg(target_os = "windows")]
    layout: Mutex<desktop::Layout>,
}

#[cfg(target_os = "windows")]
static GAME_HWND: std::sync::atomic::AtomicIsize = std::sync::atomic::AtomicIsize::new(0);

#[cfg(target_os = "windows")]
pub fn in_foreground() -> bool {
    let game = GAME_HWND.load(std::sync::atomic::Ordering::Acquire);
    game != 0
        && unsafe { windows_sys::Win32::UI::WindowsAndMessaging::GetForegroundWindow() as isize }
            == game
}

pub fn menu(app: &AppHandle, en: bool, id: &str) -> tauri::Result<Submenu<tauri::Wry>> {
    let play = MenuItem::with_id(
        app,
        id,
        if en {
            "Worry Crusher"
        } else {
            "烦恼粉碎机"
        },
        true,
        None::<&str>,
    )?;
    Submenu::with_items(
        app,
        if en { "Take a break" } else { "摸鱼一下" },
        true,
        &[&play],
    )
}

pub fn from_menu(app: &AppHandle) {
    let handle = app.clone();
    tauri::async_runtime::spawn(async move {
        if open_crusher(handle).await.is_err() {
            #[cfg(target_os = "windows")]
            unsafe {
                use windows_sys::Win32::UI::WindowsAndMessaging::{
                    MessageBoxW, MB_ICONWARNING, MB_OK,
                };
                let text: Vec<u16> =
                    "无法打开小游戏，请重试。 / Could not open the game. Please retry.\0"
                        .encode_utf16()
                        .collect();
                let title: Vec<u16> = "KeyMouseRank\0".encode_utf16().collect();
                MessageBoxW(
                    std::ptr::null_mut(),
                    text.as_ptr(),
                    title.as_ptr(),
                    MB_OK | MB_ICONWARNING,
                );
            }
        }
    });
}

#[tauri::command]
pub async fn open_crusher(app: AppHandle) -> Result<(), String> {
    let state = app.state::<Session>();
    let _lock = state.opening.lock().await;
    let win = if let Some(win) = app.get_webview_window(LABEL) {
        win
    } else {
        let en = app
            .state::<crate::AppState>()
            .engine
            .lock()
            .map(|e| crate::tray::resolve_is_en(&e.settings.language))
            .unwrap_or(false);
        *state.cue.lock().map_err(|_| "Game unavailable")? = None;
        #[cfg(target_os = "windows")]
        {
            *state.layout.lock().map_err(|_| "Game unavailable")? = desktop::Layout::default();
        }
        let builder = WebviewWindowBuilder::new(
            &app,
            LABEL,
            WebviewUrl::App("worry-crusher/index.html".into()),
        )
        .title(if en {
            "Worry Crusher"
        } else {
            "烦恼粉碎机"
        })
        .inner_size(374., 208.)
        .center()
        .visible(false)
        .on_navigation(|url| {
            let packaged = matches!(url.scheme(), "http" | "https")
                && url.host_str() == Some("tauri.localhost")
                || url.scheme() == "tauri" && url.host_str() == Some("localhost");
            let dev = cfg!(debug_assertions)
                && url.scheme() == "http"
                && url.host_str() == Some("localhost")
                && url.port() == Some(1420);
            (packaged || dev) && url.path() == "/worry-crusher/index.html"
        });
        #[cfg(target_os = "windows")]
        let builder = builder.transparent(true).decorations(false).shadow(false);
        let win = builder.build().map_err(|e| e.to_string())?;
        #[cfg(target_os = "windows")]
        {
            let id = win.hwnd().map_err(|e| e.to_string())?.0 as isize;
            GAME_HWND.store(id, std::sync::atomic::Ordering::Release);
            desktop::watch(win.clone(), id);
        }
        win
    };
    win.unminimize().map_err(|e| e.to_string())?;
    win.show().map_err(|e| e.to_string())?;
    win.set_focus().map_err(|e| e.to_string())?;
    win.eval("window.deskWake?.()").map_err(|e| e.to_string())
}

#[tauri::command]
pub fn crusher_event(window: tauri::WebviewWindow, event: String) {
    if window.label() != LABEL {
        return;
    }
    #[cfg(target_os = "windows")]
    if event.starts_with("layout:") || matches!(event.as_str(), "pass" | "take" | "drag" | "quit") {
        let _ = desktop::update(&window, &event);
        return;
    }
    let app = window.app_handle();
    let state = app.state::<Session>();
    let Ok(mut cue) = state.cue.lock() else {
        return;
    };
    match event.as_str() {
        "ready" => {
            *cue = Some("away".to_owned());
            let _ = app.emit_to("floating", "crusher-cue", "start");
        }
        "failed" => {
            *cue = None;
            #[cfg(target_os = "windows")]
            let _ = desktop::update(&window, "layout:play:full:solid");
            let _ = window.eval("document.body.className='';document.body.textContent='小游戏暂时无法载入，请关闭窗口后重试。'");
        }
        "away" | "toss" | "kick" | "press" | "crush" | "pop" | "silent" | "draft" | "done"
            if cue.is_some() =>
        {
            *cue = Some(event)
        }
        _ => {}
    }
}

pub fn window_event(app: &AppHandle, event: &WindowEvent) {
    match event {
        WindowEvent::Focused(focus) => {
            if let Some(game) = app.get_webview_window(LABEL) {
                let _ = game.eval(if *focus {
                    "window.deskResume?.()"
                } else {
                    "window.deskPark?.()"
                });
            }
        }
        WindowEvent::CloseRequested { .. } => {
            // Closing from the taskbar should not interrupt the current app.
            if let Some(game) = app.get_webview_window(LABEL) {
                if game.is_minimized().unwrap_or(false) {
                    if let Ok(mut cue) = app.state::<Session>().cue.lock() {
                        *cue = None;
                    }
                }
            }
        }
        WindowEvent::Destroyed => {
            #[cfg(target_os = "windows")]
            GAME_HWND.store(0, std::sync::atomic::Ordering::Release);
            let note = app
                .state::<Session>()
                .cue
                .lock()
                .ok()
                .and_then(|mut v| v.take());
            if let Some(note) = note {
                let _ = app.emit_to("floating", "crusher-cue", note);
            }
        }
        _ => {}
    }
}

// The game webview can only request these fixed presentations for itself.
#[cfg(target_os = "windows")]
mod desktop {
    use super::{Session, GAME_HWND};
    use std::sync::atomic::Ordering;
    use tauri::{
        window::{Effect, EffectsBuilder},
        LogicalSize, Manager, PhysicalPosition, WebviewWindow,
    };

    #[derive(Default)]
    pub(super) struct Layout {
        mode: String,
        corner: Option<(i32, i32)>,
        pass: bool,
        frosted: bool,
    }

    pub(super) fn update(win: &WebviewWindow, event: &str) -> tauri::Result<()> {
        let state = win.state::<Session>();
        if event == "quit" {
            return win.close();
        }
        if event == "drag" {
            return win.start_dragging();
        }
        let Ok(mut layout) = state.layout.lock() else {
            return Ok(());
        };
        if matches!(event, "take" | "pass") {
            return win.set_ignore_cursor_events(layout.pass && event == "pass");
        }
        let fields: Vec<_> = event.split(':').collect();
        let ["layout", mode @ ("work" | "play" | "folded"), bg @ ("clear" | "frost" | "full"), pass @ ("pass" | "solid")] =
            fields.as_slice()
        else {
            return Ok(());
        };
        let (mode, bg) = (*mode, *bg);
        let compact = mode != "play";
        if layout.mode != mode {
            let Some(monitor) = win.current_monitor()?.or(win.primary_monitor()?) else {
                return Ok(());
            };
            let area = monitor.work_area();
            let scale = monitor.scale_factor();
            let (x, y) = (area.position.x, area.position.y);
            let (w, h) = (area.size.width as i32, area.size.height as i32);
            if matches!(layout.mode.as_str(), "work" | "folded") {
                let pos = win.outer_position()?;
                let size = win.outer_size()?;
                layout.corner = Some((pos.x + size.width as i32, pos.y + size.height as i32));
            }
            if win.is_maximized()? {
                win.unmaximize()?;
            }
            win.set_min_size(None::<LogicalSize<f64>>)?;
            win.set_resizable(!compact)?;
            win.set_decorations(!compact)?;
            win.set_always_on_top(compact)?;
            if compact {
                let (cw, ch) = if mode == "work" {
                    (374., 208.)
                } else {
                    (132., 98.)
                };
                let (pw, ph) = ((cw * scale).round() as i32, (ch * scale).round() as i32);
                let (right, bottom) = layout.corner.unwrap_or((x + w - 24, y + h - 22));
                win.set_size(LogicalSize::new(cw, ch))?;
                win.set_position(PhysicalPosition::new(
                    (right - pw).clamp(x, x + (w - pw).max(0)),
                    (bottom - ph).clamp(y, y + (h - ph).max(0)),
                ))?;
            } else {
                win.set_size(LogicalSize::new(
                    (w as f64 * 0.91 / scale).min(1200.),
                    (h as f64 * 0.88 / scale).min(760.),
                ))?;
                win.set_min_size(Some(LogicalSize::new(625., 462.)))?;
                win.center()?;
            }
            layout.mode = mode.into();
        }
        let frost = bg == "frost" && mode != "folded";
        if layout.frosted != frost {
            let effect = frost.then(|| EffectsBuilder::new().effect(Effect::Acrylic).build());
            let _ = win.set_effects(effect);
            layout.frosted = frost;
        }
        let _ = win.set_shadow(!compact && bg != "clear");
        layout.pass = *pass == "pass" && (bg == "clear" || mode == "folded");
        win.set_ignore_cursor_events(false)?;
        win.eval("window.crusherResetHit?.()")
    }

    // Only submit local hit tests while the cursor is inside this transparent client.
    // Never interrupt a drag. No raw input leaves the game or goes to storage.
    pub(super) fn watch(win: WebviewWindow, id: isize) {
        use std::{thread, time::Duration};
        use windows_sys::Win32::{
            Foundation::{POINT, RECT},
            Graphics::Gdi::ScreenToClient,
            UI::{
                Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON},
                WindowsAndMessaging::{GetClientRect, GetCursorPos, IsIconic},
            },
        };
        thread::spawn(move || {
            let hwnd = id as *mut _;
            let mut inside = false;
            while GAME_HWND.load(Ordering::Acquire) == id {
                let enabled = win.state::<Session>().layout.lock().is_ok_and(|l| l.pass);
                thread::sleep(Duration::from_millis(if enabled { 32 } else { 160 }));
                if !enabled || GAME_HWND.load(Ordering::Acquire) != id {
                    continue;
                }
                let mut pt = POINT { x: 0, y: 0 };
                let mut bounds = RECT {
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                };
                unsafe {
                    if IsIconic(hwnd) != 0 || GetAsyncKeyState(VK_LBUTTON as i32) < 0 {
                        continue;
                    }
                    if GetCursorPos(&mut pt) == 0
                        || ScreenToClient(hwnd, &mut pt) == 0
                        || GetClientRect(hwnd, &mut bounds) == 0
                    {
                        continue;
                    }
                }
                if pt.x >= 0 && pt.y >= 0 && pt.x < bounds.right && pt.y < bounds.bottom {
                    inside = true;
                    let _ = win.eval(format!("window.crusherHit?.({},{})", pt.x, pt.y));
                } else if inside {
                    inside = false;
                    let _ = win.set_ignore_cursor_events(false);
                    let _ = win.eval("window.crusherResetHit?.()");
                }
            }
        });
    }
}
