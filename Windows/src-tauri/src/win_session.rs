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
    use windows_sys::Win32::UI::WindowsAndMessaging::{WTS_SESSION_LOCK, WTS_SESSION_UNLOCK};
    if let Ok(mut eng) = engine.lock() {
        if wparam == WTS_SESSION_LOCK as usize {
            eng.set_session_locked(true);
        } else if wparam == WTS_SESSION_UNLOCK as usize {
            eng.set_session_locked(false);
        }
    }
}

#[cfg(not(target_os = "windows"))]
#[allow(dead_code)]
pub fn handle_power_event(_engine: &Arc<Mutex<ActivityEngine>>, _wparam: usize) {}

#[cfg(not(target_os = "windows"))]
#[allow(dead_code)]
pub fn handle_wts_session_event(_engine: &Arc<Mutex<ActivityEngine>>, _wparam: usize) {}
