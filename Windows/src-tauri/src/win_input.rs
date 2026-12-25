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
    use tauri::{AppHandle, Emitter, Manager};
    use windows_sys::Win32::Foundation::{GetLastError, BOOL, HWND, LPARAM, LRESULT, POINT, RECT, WPARAM};
    use windows_sys::Win32::Graphics::Gdi::{
        EnumDisplayMonitors, GetMonitorInfoW, HDC, HMONITOR, MONITORINFOEXW,
    };
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::System::RemoteDesktop::{
        WTSRegisterSessionNotification, NOTIFY_FOR_THIS_SESSION,
    };
    use windows_sys::Win32::UI::HiDpi::{
        GetDpiForMonitor, SetThreadDpiAwarenessContext,
        DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2, MDT_EFFECTIVE_DPI, MDT_RAW_DPI,
    };
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
    use windows_sys::Win32::UI::Input::{
        GetRawInputData, RegisterRawInputDevices, HRAWINPUT, RAWINPUT, RAWINPUTDEVICE,
        RAWINPUTHEADER, RAWKEYBOARD, RAWMOUSE, RIDEV_INPUTSINK, RID_INPUT, RIM_TYPEKEYBOARD,
        RIM_TYPEMOUSE,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, GetCursorPos, GetMessageW,
        RegisterClassW, SystemParametersInfoW, TranslateMessage, MSG, RI_KEY_BREAK, RI_KEY_E0,
        RI_MOUSE_HWHEEL, RI_MOUSE_LEFT_BUTTON_DOWN, RI_MOUSE_LEFT_BUTTON_UP,
        RI_MOUSE_MIDDLE_BUTTON_DOWN, RI_MOUSE_MIDDLE_BUTTON_UP, RI_MOUSE_RIGHT_BUTTON_DOWN,
        RI_MOUSE_RIGHT_BUTTON_UP, RI_MOUSE_WHEEL, SPI_GETWHEELSCROLLCHARS,
        SPI_GETWHEELSCROLLLINES, WM_DISPLAYCHANGE, WM_INPUT, WM_POWERBROADCAST, WM_SETTINGCHANGE,
        WM_WTSSESSION_CHANGE, WNDCLASSW, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_POPUP,
    };

    use crate::model::{DisplaySpec, MouseButton};
    use crate::storage::ActivityEngine;
    use crate::time_util::beijing_now;
    use crate::win_session;
    use crate::win_system;

    #[repr(C, align(8))]
    struct AlignedRawBuf([u8; 1024]);

    static REVEAL: std::sync::OnceLock<u32> = std::sync::OnceLock::new();
    struct HookState {
        engine: Arc<Mutex<ActivityEngine>>,
        app_handle: Option<AppHandle>,

        in_game: bool,
        boundary: u64,
        down_keys: HashMap<u16, Instant>,
        pending_left: bool,
        pending_left_pt: Option<(i32, i32)>,
        pending_right: bool,
        pending_right_pt: Option<(i32, i32)>,
        pending_middle: bool,
        pending_middle_pt: Option<(i32, i32)>,
    }

    impl HookState {
        fn discard(&mut self) {
            self.down_keys.clear();
            self.pending_left = false;
            self.pending_right = false;
            self.pending_middle = false;
            self.pending_left_pt = None;
            self.pending_right_pt = None;
            self.pending_middle_pt = None;
        }
    }

    fn hide_suspended_panel(state: &HookState) {
        crate::win_identity::invalidate();
        if state
            .engine
            .lock()
            .is_ok_and(|e| e.session_locked || e.session_disconnected || e.is_suspended)
        {
            if let Some(app) = state.app_handle.as_ref() {
                crate::conceal_windows(app);
            }
        } else if let Some(app) = state.app_handle.as_ref() {
            let _ = app.emit_to("main", "privacy-changed", ());
        }
    }

    static HOOK_STATE: OnceLock<Mutex<HookState>> = OnceLock::new();

    fn wide(s: &str) -> Vec<u16> {
        OsStr::new(s).encode_wide().chain(std::iter::once(0)).collect()
    }

    unsafe fn is_vk_down(vk: i32) -> bool {
        (GetAsyncKeyState(vk) as u16 & 0x8000) != 0
    }

    fn is_reasonable_dpi(dpi_x: u32, dpi_y: u32) -> bool {
        (48..=960).contains(&dpi_x) && (48..=960).contains(&dpi_y)
    }

    fn sanitize_wheel_units(raw: u32) -> Option<u32> {
        if raw == u32::MAX || raw > 100 {
            None
        } else {
            Some(raw)
        }
    }

    pub fn query_wheel_scroll_settings() -> (Option<u32>, Option<u32>) {
        let mut lines: u32 = 0;
        let mut chars: u32 = 0;
        let vertical = unsafe {
            if SystemParametersInfoW(
                SPI_GETWHEELSCROLLLINES,
                0,
                &mut lines as *mut u32 as *mut _,
                0,
            ) != 0
            {
                sanitize_wheel_units(lines)
            } else {
                None
            }
        };
        let horizontal = unsafe {
            if SystemParametersInfoW(
                SPI_GETWHEELSCROLLCHARS,
                0,
                &mut chars as *mut u32 as *mut _,
                0,
            ) != 0
            {
                sanitize_wheel_units(chars)
            } else {
                None
            }
        };
        (vertical, horizontal)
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

            let mut eff_x: u32 = 0;
            let mut eff_y: u32 = 0;
            let eff_ok = GetDpiForMonitor(hmon, MDT_EFFECTIVE_DPI, &mut eff_x, &mut eff_y) == 0
                && is_reasonable_dpi(eff_x, eff_y);
            let (effective_dpi_x, effective_dpi_y) = if eff_ok {
                (eff_x as f64, eff_y as f64)
            } else {
                (96.0, 96.0)
            };

            let mut raw_x: u32 = 0;
            let mut raw_y: u32 = 0;
            let raw_ok = GetDpiForMonitor(hmon, MDT_RAW_DPI, &mut raw_x, &mut raw_y) == 0
                && is_reasonable_dpi(raw_x, raw_y);
            let (phys_dpi_x, phys_dpi_y) = if raw_ok {
                (raw_x as f64, raw_y as f64)
            } else {
                (effective_dpi_x, effective_dpi_y)
            };

            if let Some(spec) = DisplaySpec::from_dpi_with_effective(
                r.left as f64,
                r.top as f64,
                width,
                height,
                phys_dpi_x,
                phys_dpi_y,
                effective_dpi_x,
                effective_dpi_y,
            ) {
                displays.push(spec);
            }
        }
        1
    }

    pub fn enumerate_displays() -> Vec<DisplaySpec> {
        let mut displays = Vec::new();
        unsafe {
            let prev_ctx = SetThreadDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
            EnumDisplayMonitors(
                ptr::null_mut(),
                ptr::null(),
                Some(enum_monitor_cb),
                &mut displays as *mut _ as LPARAM,
            );
            if !prev_ctx.is_null() {
                SetThreadDpiAwarenessContext(prev_ctx);
            }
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
            let reveal_msg = REVEAL.get().copied().unwrap_or(0);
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
                let displays = enumerate_displays();
                if let Some(engine) = HOOK_STATE
                    .get()
                    .and_then(|lock| lock.lock().ok().map(|s| Arc::clone(&s.engine)))
                {
                    if let Ok(mut eng) = engine.lock() {
                        eng.set_displays(displays);
                    }
                }
                0
            }
            WM_SETTINGCHANGE => {
                let (lines, chars) = query_wheel_scroll_settings();
                let displays = enumerate_displays();
                if let Some(engine) = HOOK_STATE
                    .get()
                    .and_then(|lock| lock.lock().ok().map(|s| Arc::clone(&s.engine)))
                {
                    if let Ok(mut eng) = engine.lock() {
                        eng.set_wheel_scroll_settings(lines, chars);
                        if eng.displays != displays {
                            eng.set_displays(displays);
                        }
                    }
                }
                0
            }
            WM_POWERBROADCAST => {
                if let Some(lock) = HOOK_STATE.get() {
                    if let Ok(mut state) = lock.lock() {
                        state.discard();
                        win_session::handle_power_event(&state.engine, wparam);
                        hide_suspended_panel(&state);
                    }
                }
                1
            }
            WM_WTSSESSION_CHANGE => {
                if let Some(lock) = HOOK_STATE.get() {
                    if let Ok(mut state) = lock.lock() {
                        state.discard();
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
        let engine = Arc::clone(&state.engine);
        let Ok(mut eng) = engine.lock() else {return};
        let received = beijing_now();
        let now_inst = Instant::now();
        if state.boundary != eng.privacy.boundary {
            state.discard();
            eng.privacy_boundary();
            state.boundary = eng.privacy.boundary;
        }
        let in_game = crate::worry_crusher::in_foreground();
        if in_game != state.in_game {
            state.in_game = in_game;
            state.discard();
            eng.reset_input_state();
            eng.privacy.cut();
        }
        if !crate::win_identity::desktop_available() {
            state.discard();
            eng.privacy.cut();
            eng.privacy_boundary();
            return;
        }
        // Consume the concealment action even while paused. Never submit H as a
        // key or a catalog shortcut. No active software identity is queried here.
        if eng.privacy.hotkey() && header.dwType == RIM_TYPEKEYBOARD &&
            (copied as usize) >= data_offset + size_of::<RAWKEYBOARD>() {
            let kb = ptr::read_unaligned(data_ptr as *const RAWKEYBOARD);
            if kb.VKey == 0x48 && kb.Flags as u32 & RI_KEY_BREAK == 0 && is_vk_down(0x12) && is_vk_down(0x10)
                && !is_vk_down(0x11) && !is_vk_down(0x5B) && !is_vk_down(0x5C) {
                state.discard();
                let _ = eng.privacy.command(&serde_json::json!({"action":"hide"}));
                eng.privacy_boundary();
                let handle = state.app_handle.clone();
                drop(eng);
                drop(state);
                if let Some(app) = handle { crate::conceal_windows(&app); }
                return;
            }
        }
        if in_game || eng.status != crate::model::TrackingStatus::Active {
            state.discard();
            return;
        }
        // Raw Input is queued. Never attribute input delivered late or generated
        // before a policy commit to a newly authorized scope.
        let uptime = windows_sys::Win32::System::SystemInformation::GetTickCount64();
        let age = (uptime as u32).wrapping_sub(
            windows_sys::Win32::UI::WindowsAndMessaging::GetMessageTime() as u32);
        if age > 150 || uptime.saturating_sub(age as u64) <= eng.policy_changed_at {
            state.discard();
            eng.privacy.cut();
            eng.privacy_boundary();
            return;
        }
        let mouse = header.dwType == RIM_TYPEMOUSE;
        if mouse && (copied as usize) < data_offset + size_of::<RAWMOUSE>() { return; }
        let wheel = mouse && ptr::read_unaligned(data_ptr as *const RAWMOUSE)
            .Anonymous.Anonymous.usButtonFlags as u32 & (RI_MOUSE_WHEEL | RI_MOUSE_HWHEEL) != 0;
        let mut pt = POINT { x: 0, y: 0 };
        let has_pt = mouse && GetCursorPos(&mut pt) != 0;
        let (front, target) = if eng.privacy.needs_identity() {
            let policy = (eng.privacy.revision, eng.privacy.boundary);
            let window = crate::win_identity::current_window();
            let Some(ticket) = crate::win_identity::epoch() else { state.discard(); return };
            drop(eng);
            drop(state);
            let resolved = crate::win_identity::route(mouse, wheel, ticket, window, has_pt.then_some(pt));
            let Ok(hook) = lock.lock() else { return };
            state = hook;
            let Ok(current) = engine.lock() else { return };
            eng = current;
            if policy != (eng.privacy.revision, eng.privacy.boundary)
                || crate::win_identity::epoch() != Some(ticket)
                || window != crate::win_identity::current_window()
                || uptime.saturating_sub(age as u64) <= eng.policy_changed_at
                || eng.status != crate::model::TrackingStatus::Active
                || state.in_game || crate::worry_crusher::in_foreground()
                || !crate::win_identity::desktop_available()
            {
                state.discard();
                eng.privacy.cut();
                eng.privacy_boundary();
                return;
            }
            resolved
        } else { (None, None) };
        let now = beijing_now();
        if now.date_naive() != received.date_naive() {
            state.discard();
            eng.privacy.cut();
            eng.privacy_boundary();
            return;
        }
        let allowed = eng.privacy.route(front, target, now.timestamp(), &crate::time_util::beijing_day_key(now));
        if state.boundary != eng.privacy.boundary {
            state.discard();
            eng.privacy_boundary();
            state.boundary = eng.privacy.boundary;
        }
        if !allowed {
            if eng.privacy.blocked() {
                eng.apply_privacy();
                let handle = state.app_handle.clone();
                drop(eng);
                drop(state);
                if let Some(app) = handle { let _ = app.emit_to("main", "privacy-changed", ()); }
            }
            return;
        }

        if eng.privacy.timing_task() {
            // Only compare the foreground PID to our own. Never resolve or store
            // application identities just because a stopwatch is running.
            use windows_sys::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};
            let mut pid = 0;
            GetWindowThreadProcessId(GetForegroundWindow(), &mut pid);
            eng.privacy.task_window(pid == 0 || pid == std::process::id());
        }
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
            // Hold only the pending modifier flags, not key events. When the
            // emergency chord is consumed discard() wipes both modifiers too.
            let deferred = eng.privacy.hotkey() && matches!(vk, 0x10 | 0x12 | 0xA0 | 0xA1 | 0xA4 | 0xA5);
            if is_break {
                if state.down_keys.remove(&vk).is_some() && deferred {
                    eng.record_key_at(now, vk, is_e0, false, false, false, false);
                }
                return;
            }
            // Suppress OS auto-repeat events, while auto-expiring any missed key-up after 1000ms.
            if let Some(prev) = state.down_keys.get(&vk) {
                if now_inst.duration_since(*prev) < Duration::from_millis(1000) {
                    return;
                }
            }
            state.down_keys.insert(vk, now_inst);
            if deferred { return; }

            // Only modifiers beginning on the current authorized side of the boundary.
            let held = |key| state.down_keys.contains_key(&key);
            let ctrl = held(0x11) || held(0xA2) || held(0xA3);
            let shift = held(0x10) || held(0xA0) || held(0xA1);
            let alt = held(0x12) || held(0xA4) || held(0xA5);
            let win_key = held(0x5B) || held(0x5C);
            eng.record_key_at(now, vk, is_e0, ctrl, shift, alt, win_key);
        } else if header.dwType == RIM_TYPEMOUSE {
            if (copied as usize) < data_offset + size_of::<RAWMOUSE>() {
                return;
            }
            let mouse = ptr::read_unaligned(data_ptr as *const RAWMOUSE);
            let flags = mouse.Anonymous.Anonymous.usButtonFlags as u32;

            let dragged = |start: Option<(i32, i32)>| -> bool {
                match (start, has_pt) {
                    (Some((sx, sy)), true) => (pt.x - sx).abs() > 4 || (pt.y - sy).abs() > 4,
                    _ => true,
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
                    eng.record_click_at(now, MouseButton::Left);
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
                    eng.record_click_at(now, MouseButton::Right);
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
                    eng.record_click_at(now, MouseButton::Middle);
                }
            }
            let cursor_pos = has_pt.then_some((pt.x as f64, pt.y as f64));
            if (flags & RI_MOUSE_WHEEL) != 0 {
                let delta = mouse.Anonymous.Anonymous.usButtonData as i16;
                eng.record_scroll_at_pos(now, delta, false, cursor_pos);
            }
            if (flags & RI_MOUSE_HWHEEL) != 0 {
                let delta = mouse.Anonymous.Anonymous.usButtonData as i16;
                eng.record_scroll_at_pos(now, delta, true, cursor_pos);
            }
            if has_pt && (mouse.lLastX != 0 || mouse.lLastY != 0) {
                eng.record_cursor_move_at(now, pt.x as f64, pt.y as f64);
            }
        }
    }

    pub fn spawn_raw_input_listener(engine: Arc<Mutex<ActivityEngine>>, app_handle: Option<AppHandle>) {
        let displays = enumerate_displays();
        let (scroll_lines, scroll_chars) = query_wheel_scroll_settings();
        if let Ok(mut eng) = engine.lock() {
            eng.set_input_unavailable(true);
            eng.set_displays(displays);
            eng.set_wheel_scroll_settings(scroll_lines, scroll_chars);
        }
        let _ = REVEAL.set(win_system::reveal_window_message_id());
        let _ = HOOK_STATE.set(Mutex::new(HookState {
            engine: Arc::clone(&engine),
            app_handle,
            in_game: false,
            boundary: 0,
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
                let _ = SetThreadDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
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
                if WTSRegisterSessionNotification(hwnd, NOTIFY_FOR_THIS_SESSION) == 0 {
                    if let Ok(mut eng) = engine.lock() {
                        eng.set_input_error(Some("无法核验 Windows 会话状态，已暂停统计。".into()));
                        eng.set_input_unavailable(true);
                    }
                    return;
                }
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
                if let Ok(mut eng) = engine.lock() { eng.set_input_unavailable(true); }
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
