use std::sync::{Arc, Mutex};
use crate::storage::ActivityEngine;

#[cfg(target_os = "windows")]
pub fn handle_power_event(engine: &Arc<Mutex<ActivityEngine>>, wparam: usize) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{PBT_APMRESUMEAUTOMATIC, PBT_APMSUSPEND};
    if let Ok(mut eng) = engine.lock() {
        if wparam == PBT_APMSUSPEND as usize {
            eng.set_suspended(true);
        } else if wparam == PBT_APMRESUMEAUTOMATIC as usize {
            eng.set_suspended(false);
        }
    }
}

#[cfg(target_os = "windows")]
pub fn handle_wts_session_event(engine: &Arc<Mutex<ActivityEngine>>, wparam: usize) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        WTS_CONSOLE_CONNECT, WTS_CONSOLE_DISCONNECT, WTS_REMOTE_CONNECT, WTS_REMOTE_DISCONNECT,
        WTS_SESSION_LOCK, WTS_SESSION_UNLOCK,
    };
    if let Ok(mut eng) = engine.lock() {
        match wparam as u32 {
            WTS_SESSION_LOCK => eng.set_session_locked(true),
            WTS_SESSION_UNLOCK => eng.set_session_locked(false),
            WTS_CONSOLE_DISCONNECT | WTS_REMOTE_DISCONNECT => eng.set_session_disconnected(true),
            WTS_CONSOLE_CONNECT | WTS_REMOTE_CONNECT => eng.set_session_disconnected(false),
            _ => {}
        }
    }
}

#[cfg(not(target_os = "windows"))]
#[allow(dead_code)]
pub fn handle_power_event(_engine: &Arc<Mutex<ActivityEngine>>, _wparam: usize) {}

#[cfg(not(target_os = "windows"))]
#[allow(dead_code)]
pub fn handle_wts_session_event(_engine: &Arc<Mutex<ActivityEngine>>, _wparam: usize) {}
