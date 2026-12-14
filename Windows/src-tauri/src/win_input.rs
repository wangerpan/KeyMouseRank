use std::sync::{Arc, Mutex};
use tauri::AppHandle;
use crate::storage::ActivityEngine;

#[cfg(target_os = "windows")]
pub mod platform {
    use std::collections::HashMap;
    use std::ffi::OsStr;
    use std::mem::{offset_of, size_of};
    use std::os::windows::ffi::OsStrExt;
    use std::ptr;
    use std::sync::{Arc, Mutex, OnceLock};
    use std::time::{Duration, Instant};
    use tauri::{AppHandle, Manager};
    use windows_sys::Win32::Foundation::{GetLastError, BOOL, HWND, LPARAM, LRESULT, POINT, RECT, WPARAM};
    use windows_sys::Win32::Graphics::Gdi::{
        EnumDisplayMonitors, GetMonitorInfoW, HDC, HMONITOR, MONITORINFOEXW,
    };
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::System::RemoteDesktop::{
        WTSRegisterSessionNotification, NOTIFY_FOR_THIS_SESSION,
    };
    use windows_sys::Win32::UI::HiDpi::{GetDpiForMonitor, MDT_EFFECTIVE_DPI};
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
    use windows_sys::Win32::UI::Input::{
        GetRawInputData, RegisterRawInputDevices, HRAWINPUT, RAWINPUT, RAWINPUTDEVICE,
        RAWINPUTHEADER, RAWKEYBOARD, RAWMOUSE, RIDEV_INPUTSINK, RID_INPUT, RIM_TYPEKEYBOARD,
        RIM_TYPEMOUSE,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, GetCursorPos, GetMessageW,
        RegisterClassW, TranslateMessage, MSG, RI_KEY_BREAK, RI_KEY_E0, RI_MOUSE_HWHEEL,
        RI_MOUSE_LEFT_BUTTON_DOWN, RI_MOUSE_LEFT_BUTTON_UP, RI_MOUSE_MIDDLE_BUTTON_DOWN,
        RI_MOUSE_MIDDLE_BUTTON_UP, RI_MOUSE_RIGHT_BUTTON_DOWN, RI_MOUSE_RIGHT_BUTTON_UP,
        RI_MOUSE_WHEEL, WM_DISPLAYCHANGE, WM_INPUT, WM_POWERBROADCAST, WM_WTSSESSION_CHANGE,
        WNDCLASSW, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_POPUP,
    };

    use crate::model::{DisplaySpec, MouseButton};
    use crate::storage::ActivityEngine;
    use crate::time_util::beijing_now;
    use crate::win_session;
    use crate::win_system;

    #[repr(C, align(8))]
    struct AlignedRawBuf([u8; 1024]);

    struct HookState {
        engine: Arc<Mutex<ActivityEngine>>,
        app_handle: Option<AppHandle>,
        reveal_msg: u32,
        down_keys: HashMap<u16, Instant>,
        pending_left: bool,
        pending_left_pt: Option<(i32, i32)>,
        pending_right: bool,
        pending_right_pt: Option<(i32, i32)>,
        pending_middle: bool,
        pending_middle_pt: Option<(i32, i32)>,
    }

    fn hide_suspended_panel(state: &HookState) {
        if state
            .engine
            .lock()
            .is_ok_and(|e| e.session_locked || e.session_disconnected || e.is_suspended)
        {
            if let Some(win) = state
                .app_handle
                .as_ref()
                .and_then(|a| a.get_webview_window("floating"))
            {
                let _ = win.hide();
            }
        }
    }

    static HOOK_STATE: OnceLock<Mutex<HookState>> = OnceLock::new();

    fn wide(s: &str) -> Vec<u16> {
        OsStr::new(s).encode_wide().chain(std::iter::once(0)).collect()
    }

    unsafe fn is_vk_down(vk: i32) -> bool {
        (GetAsyncKeyState(vk) as u16 & 0x8000) != 0
    }

    unsafe extern "system" fn enum_monitor_cb(
        hmon: HMONITOR,
        _hdc: HDC,
        _rect: *mut RECT,
        data: LPARAM,
    ) -> BOOL {
        let displays = &mut *(data as *mut Vec<DisplaySpec>);
        let mut info: MONITORINFOEXW = std::mem::zeroed();
        info.monitorInfo.cbSize = size_of::<MONITORINFOEXW>() as u32;
        if GetMonitorInfoW(hmon, &mut info as *mut _ as *mut _) != 0 {
            let r = info.monitorInfo.rcMonitor;
            let width = (r.right - r.left) as f64;
            let height = (r.bottom - r.top) as f64;
            let mut dpi_x: u32 = 96;
            let mut dpi_y: u32 = 96;
            let _ = GetDpiForMonitor(hmon, MDT_EFFECTIVE_DPI, &mut dpi_x, &mut dpi_y);
            if let Some(spec) = DisplaySpec::from_dpi(
                r.left as f64,
                r.top as f64,
                width,
                height,
                dpi_x.max(72) as f64,
                dpi_y.max(72) as f64,
            ) {
                displays.push(spec);
            }
        }
        1
    }

    pub fn enumerate_displays() -> Vec<DisplaySpec> {
        let mut displays = Vec::new();
        unsafe {
            EnumDisplayMonitors(
                ptr::null_mut(),
                ptr::null(),
                Some(enum_monitor_cb),
                &mut displays as *mut _ as LPARAM,
            );
        }
        displays
    }

    unsafe extern "system" fn wnd_proc(
        hwnd: HWND,
        msg: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        if let Some(lock) = HOOK_STATE.get() {
            let reveal_msg = lock.lock().map(|s| s.reveal_msg).unwrap_or(0);
            if reveal_msg != 0 && msg == reveal_msg {
                let handle = lock.lock().ok().and_then(|s| s.app_handle.clone());
                if let Some(app) = handle {
                    if let Some(win) = app.get_webview_window("main") {
                        let _ = win.unminimize();
                        let _ = win.show();
                        let _ = win.set_focus();
                    }
                }
                return 0;
            }
        }

        match msg {
            WM_INPUT => {
                handle_raw_input(lparam as HRAWINPUT);
                DefWindowProcW(hwnd, msg, wparam, lparam)
            }
            WM_DISPLAYCHANGE => {
                if let Some(lock) = HOOK_STATE.get() {
                    if let Ok(state) = lock.lock() {
                        if let Ok(mut eng) = state.engine.lock() {
                            eng.set_displays(enumerate_displays());
                        }
                    }
                }
                0
            }
            WM_POWERBROADCAST => {
                if let Some(lock) = HOOK_STATE.get() {
                    if let Ok(mut state) = lock.lock() {
                        state.down_keys.clear();
                        state.pending_left = false;
                        state.pending_right = false;
                        state.pending_middle = false;
                        win_session::handle_power_event(&state.engine, wparam);
                        hide_suspended_panel(&state);
                    }
                }
                1
            }
            WM_WTSSESSION_CHANGE => {
                if let Some(lock) = HOOK_STATE.get() {
                    if let Ok(mut state) = lock.lock() {
                        state.down_keys.clear();
                        state.pending_left = false;
                        state.pending_right = false;
                        state.pending_middle = false;
                        win_session::handle_wts_session_event(&state.engine, wparam);
                        hide_suspended_panel(&state);
                    }
                }
                0
            }
            _ => DefWindowProcW(hwnd, msg, wparam, lparam),
        }
    }

    unsafe fn handle_raw_input(hraw: HRAWINPUT) {
        let mut size: u32 = 0;
        let header_size = size_of::<RAWINPUTHEADER>() as u32;
        if GetRawInputData(hraw, RID_INPUT, ptr::null_mut(), &mut size, header_size) != 0 || size < header_size {
            return;
        }

        let mut stack_buf = AlignedRawBuf([0u8; 1024]);
        let mut heap_buf: Vec<u64> = Vec::new();
        let raw_ptr: *mut u8 = if (size as usize) <= stack_buf.0.len() {
            stack_buf.0.as_mut_ptr()
        } else {
            heap_buf.resize((size as usize + 7) / 8, 0);
            heap_buf.as_mut_ptr() as *mut u8
        };

        let copied = GetRawInputData(hraw, RID_INPUT, raw_ptr as *mut _, &mut size, header_size);
        if copied == u32::MAX || copied < header_size {
            return;
        }

        let header = ptr::read_unaligned(raw_ptr as *const RAWINPUTHEADER);
        let data_offset = offset_of!(RAWINPUT, data);
        if (copied as usize) < data_offset {
            return;
        }
        let data_ptr = raw_ptr.add(data_offset);

        let Some(lock) = HOOK_STATE.get() else { return };
        let Ok(mut state) = lock.lock() else { return };
        let now = beijing_now();
        let now_inst = Instant::now();

        if header.dwType == RIM_TYPEKEYBOARD {
            if (copied as usize) < data_offset + size_of::<RAWKEYBOARD>() {
                return;
            }
            let kb = ptr::read_unaligned(data_ptr as *const RAWKEYBOARD);
            let vk = kb.VKey;
            if vk == 0xFF || vk == 0 {
                return;
            }
            let is_break = (kb.Flags as u32 & RI_KEY_BREAK) != 0;
            let is_e0 = (kb.Flags as u32 & RI_KEY_E0) != 0;
            if is_break {
                state.down_keys.remove(&vk);
                return;
            }
            // Suppress OS auto-repeat events, while auto-expiring any missed key-up after 1000ms.
            if let Some(prev) = state.down_keys.get(&vk) {
                if now_inst.duration_since(*prev) < Duration::from_millis(1000) {
                    return;
                }
            }
            state.down_keys.insert(vk, now_inst);

            let ctrl = is_vk_down(0x11) || is_vk_down(0xA2) || is_vk_down(0xA3);
            let shift = is_vk_down(0x10) || is_vk_down(0xA0) || is_vk_down(0xA1);
            let alt = is_vk_down(0x12) || is_vk_down(0xA4) || is_vk_down(0xA5);
            let win_key = is_vk_down(0x5B) || is_vk_down(0x5C);
            if let Ok(mut eng) = state.engine.lock() {
                eng.record_key_at(now, vk, is_e0, ctrl, shift, alt, win_key);
            }
        } else if header.dwType == RIM_TYPEMOUSE {
            if (copied as usize) < data_offset + size_of::<RAWMOUSE>() {
                return;
            }
            let mouse = ptr::read_unaligned(data_ptr as *const RAWMOUSE);
            let flags = mouse.Anonymous.Anonymous.usButtonFlags as u32;
            let mut pt = POINT { x: 0, y: 0 };
            let has_pt = GetCursorPos(&mut pt) != 0;

            let dragged = |start: Option<(i32, i32)>| -> bool {
                match (start, has_pt) {
                    (Some((sx, sy)), true) => (pt.x - sx).abs() > 4 || (pt.y - sy).abs() > 4,
                    _ => false,
                }
            };

            if (flags & RI_MOUSE_LEFT_BUTTON_DOWN) != 0 {
                state.pending_left = true;
                state.pending_left_pt = if has_pt { Some((pt.x, pt.y)) } else { None };
            }
            if (flags & RI_MOUSE_LEFT_BUTTON_UP) != 0 && state.pending_left {
                state.pending_left = false;
                let start = state.pending_left_pt.take();
                if !dragged(start) {
                    if let Ok(mut eng) = state.engine.lock() {
                        eng.record_click_at(now, MouseButton::Left);
                    }
                }
            }
            if (flags & RI_MOUSE_RIGHT_BUTTON_DOWN) != 0 {
                state.pending_right = true;
                state.pending_right_pt = if has_pt { Some((pt.x, pt.y)) } else { None };
            }
            if (flags & RI_MOUSE_RIGHT_BUTTON_UP) != 0 && state.pending_right {
                state.pending_right = false;
                let start = state.pending_right_pt.take();
                if !dragged(start) {
                    if let Ok(mut eng) = state.engine.lock() {
                        eng.record_click_at(now, MouseButton::Right);
                    }
                }
            }
            if (flags & RI_MOUSE_MIDDLE_BUTTON_DOWN) != 0 {
                state.pending_middle = true;
                state.pending_middle_pt = if has_pt { Some((pt.x, pt.y)) } else { None };
            }
            if (flags & RI_MOUSE_MIDDLE_BUTTON_UP) != 0 && state.pending_middle {
                state.pending_middle = false;
                let start = state.pending_middle_pt.take();
                if !dragged(start) {
                    if let Ok(mut eng) = state.engine.lock() {
                        eng.record_click_at(now, MouseButton::Middle);
                    }
                }
            }
            if (flags & RI_MOUSE_WHEEL) != 0 {
                let delta = mouse.Anonymous.Anonymous.usButtonData as i16;
                if let Ok(mut eng) = state.engine.lock() {
                    eng.record_scroll_at(now, delta, false);
                }
            }
            if (flags & RI_MOUSE_HWHEEL) != 0 {
                let delta = mouse.Anonymous.Anonymous.usButtonData as i16;
                if let Ok(mut eng) = state.engine.lock() {
                    eng.record_scroll_at(now, delta, true);
                }
            }
            if has_pt && (mouse.lLastX != 0 || mouse.lLastY != 0) {
                if let Ok(mut eng) = state.engine.lock() {
                    eng.record_cursor_move_at(now, pt.x as f64, pt.y as f64);
                }
            }
        }
    }

    pub fn spawn_raw_input_listener(engine: Arc<Mutex<ActivityEngine>>, app_handle: Option<AppHandle>) {
        let displays = enumerate_displays();
        if let Ok(mut eng) = engine.lock() {
            eng.set_displays(displays);
        }
        let reveal_msg = win_system::reveal_window_message_id();
        let _ = HOOK_STATE.set(Mutex::new(HookState {
            engine: Arc::clone(&engine),
            app_handle,
            reveal_msg,
            down_keys: HashMap::new(),
            pending_left: false,
            pending_left_pt: None,
            pending_right: false,
            pending_right_pt: None,
            pending_middle: false,
            pending_middle_pt: None,
        }));

        std::thread::Builder::new()
            .name("kmr-raw-input".to_string())
            .spawn(move || unsafe {
                let hinstance = GetModuleHandleW(ptr::null());
                let class_name = wide("KeyMouseRankRawInputWindow_v1");
                let wc = WNDCLASSW {
                    style: 0,
                    lpfnWndProc: Some(wnd_proc),
                    cbClsExtra: 0,
                    cbWndExtra: 0,
                    hInstance: hinstance,
                    hIcon: ptr::null_mut(),
                    hCursor: ptr::null_mut(),
                    hbrBackground: ptr::null_mut(),
                    lpszMenuName: ptr::null(),
                    lpszClassName: class_name.as_ptr(),
                };
                if RegisterClassW(&wc) == 0 {
                    let err = GetLastError();
                    if let Ok(mut eng) = engine.lock() {
                        eng.set_input_error(Some(format!("无法注册输入监听窗口类 (err={err})")));
                        eng.set_input_unavailable(true);
                    }
                    return;
                }
                // Use a hidden top-level tool window (not HWND_MESSAGE) so WM_INPUT,
                // WTS session notifications, and HWND_BROADCAST reveal messages all arrive.
                let hwnd = CreateWindowExW(
                    WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW,
                    class_name.as_ptr(),
                    class_name.as_ptr(),
                    WS_POPUP,
                    0,
                    0,
                    0,
                    0,
                    ptr::null_mut(),
                    ptr::null_mut(),
                    hinstance,
                    ptr::null(),
                );
                if hwnd.is_null() {
                    let err = GetLastError();
                    if let Ok(mut eng) = engine.lock() {
                        eng.set_input_error(Some(format!("无法创建隐藏输入监听窗口 (err={err})")));
                        eng.set_input_unavailable(true);
                    }
                    return;
                }
                let _ = WTSRegisterSessionNotification(hwnd, NOTIFY_FOR_THIS_SESSION);
                let devices = [
                    RAWINPUTDEVICE {
                        usUsagePage: 0x01,
                        usUsage: 0x06,
                        dwFlags: RIDEV_INPUTSINK,
                        hwndTarget: hwnd,
                    },
                    RAWINPUTDEVICE {
                        usUsagePage: 0x01,
                        usUsage: 0x02,
                        dwFlags: RIDEV_INPUTSINK,
                        hwndTarget: hwnd,
                    },
                ];
                if RegisterRawInputDevices(
                    devices.as_ptr(),
                    devices.len() as u32,
                    size_of::<RAWINPUTDEVICE>() as u32,
                ) == 0
                {
                    let err = GetLastError();
                    if let Ok(mut eng) = engine.lock() {
                        eng.set_input_error(Some(format!("无法注册 Win32 Raw Input 全局键鼠设备 (err={err})")));
                        eng.set_input_unavailable(true);
                    }
                    return;
                }
                if let Ok(mut eng) = engine.lock() {
                    eng.set_input_error(None);
                    eng.set_input_unavailable(false);
                }
                let mut msg: MSG = std::mem::zeroed();
                while GetMessageW(&mut msg, ptr::null_mut(), 0, 0) > 0 {
                    TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
            })
            .ok();
    }
}

pub fn start_listener(engine: Arc<Mutex<ActivityEngine>>, app_handle: Option<AppHandle>) {
    #[cfg(target_os = "windows")]
    {
        platform::spawn_raw_input_listener(engine, app_handle);
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (engine, app_handle);
    }
}
