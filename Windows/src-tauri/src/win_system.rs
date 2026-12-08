use std::path::PathBuf;

pub fn data_dir() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            return PathBuf::from(local).join("KeyMouseRank");
        }
    }
    std::env::temp_dir().join("KeyMouseRank-dev")
}

#[cfg(not(target_os = "windows"))]
mod mem_cred {
    use std::collections::HashMap;
    use std::sync::{Mutex, OnceLock};

    static TOKENS: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();

    pub fn store(id: &str, token: &str) -> Result<(), String> {
        let mut guard = TOKENS.get_or_init(|| Mutex::new(HashMap::new())).lock().unwrap();
        guard.insert(id.to_string(), token.to_string());
        Ok(())
    }

    pub fn read(id: &str) -> Result<String, String> {
        let guard = TOKENS.get_or_init(|| Mutex::new(HashMap::new())).lock().unwrap();
        guard.get(id).cloned().ok_or_else(|| "未找到凭证".to_string())
    }

    pub fn delete(id: &str) {
        let mut guard = TOKENS.get_or_init(|| Mutex::new(HashMap::new())).lock().unwrap();
        guard.remove(id);
    }
}

#[cfg(not(target_os = "windows"))]
pub struct SingleInstanceGuard;

#[cfg(not(target_os = "windows"))]
pub fn acquire_single_instance() -> Option<SingleInstanceGuard> {
    Some(SingleInstanceGuard)
}

#[cfg(not(target_os = "windows"))]
pub fn reveal_window_message_id() -> u32 {
    0
}

#[cfg(target_os = "windows")]
mod win_impl {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use std::ptr;
    use windows_sys::Win32::Foundation::{
        CloseHandle, GetLastError, LocalFree, ERROR_ALREADY_EXISTS, HANDLE,
    };
    use windows_sys::Win32::Security::Credentials::{
        CredDeleteW, CredFree, CredReadW, CredWriteW, CREDENTIALW, CRED_PERSIST_LOCAL_MACHINE,
        CRED_TYPE_GENERIC,
    };
    use windows_sys::Win32::System::Registry::{
        RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegOpenKeyExW, RegSetValueExW,
        HKEY, HKEY_CURRENT_USER, KEY_SET_VALUE, REG_OPTION_NON_VOLATILE, REG_SZ,
    };
    use windows_sys::Win32::System::Threading::CreateMutexW;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        PostMessageW, RegisterWindowMessageW, HWND_BROADCAST,
    };

    pub struct SingleInstanceGuard(HANDLE);

    impl Drop for SingleInstanceGuard {
        fn drop(&mut self) {
            if !self.0.is_null() {
                unsafe {
                    CloseHandle(self.0);
                }
            }
        }
    }

    pub fn reveal_window_message_id() -> u32 {
        let msg_name = to_wide("KeyMouseRank_RevealMainWindow_v1");
        unsafe { RegisterWindowMessageW(msg_name.as_ptr()) }
    }

    pub fn acquire_single_instance() -> Option<SingleInstanceGuard> {
        let mutex_name = to_wide("Local\\KeyMouseRank_SingleInstance_v1");
        let handle = unsafe { CreateMutexW(ptr::null(), 0, mutex_name.as_ptr()) };
        if handle.is_null() {
            return Some(SingleInstanceGuard(ptr::null_mut()));
        }
        let err = unsafe { GetLastError() };
        if err == ERROR_ALREADY_EXISTS {
            unsafe {
                CloseHandle(handle);
            }
            let msg = reveal_window_message_id();
            if msg != 0 {
                unsafe {
                    PostMessageW(HWND_BROADCAST, msg, 0, 0);
                }
            }
            return None;
        }
        Some(SingleInstanceGuard(handle))
    }

    fn to_wide(s: &str) -> Vec<u16> {
        OsStr::new(s).encode_wide().chain(std::iter::once(0)).collect()
    }

    fn cred_target(id: &str) -> Vec<u16> {
        to_wide(&format!("KeyMouseRank:friends:{id}"))
    }

    pub fn store_token(id: &str, token: &str) -> Result<(), String> {
        let target = cred_target(id);
        let user = to_wide("KeyMouseRank");
        let bytes = token.as_bytes();
        let cred = CREDENTIALW {
            Flags: 0,
            Type: CRED_TYPE_GENERIC,
            TargetName: target.as_ptr() as *mut u16,
            Comment: ptr::null_mut(),
            LastWritten: unsafe { std::mem::zeroed() },
            CredentialBlobSize: bytes.len() as u32,
            CredentialBlob: bytes.as_ptr() as *mut u8,
            Persist: CRED_PERSIST_LOCAL_MACHINE,
            AttributeCount: 0,
            Attributes: ptr::null_mut(),
            TargetAlias: ptr::null_mut(),
            UserName: user.as_ptr() as *mut u16,
        };
        let ok = unsafe { CredWriteW(&cred, 0) };
        if ok == 0 {
            Err(format!("无法写入 Windows 凭据管理器 (err={})", unsafe { GetLastError() }))
        } else {
            Ok(())
        }
    }

    pub fn read_token(id: &str) -> Result<String, String> {
        let target = cred_target(id);
        let mut ptr_cred: *mut CREDENTIALW = ptr::null_mut();
        let ok = unsafe { CredReadW(target.as_ptr(), CRED_TYPE_GENERIC, 0, &mut ptr_cred) };
        if ok == 0 || ptr_cred.is_null() {
            return Err("无法从 Windows 凭据管理器读取小组凭证。".to_string());
        }
        let result = unsafe {
            let cred = &*ptr_cred;
            let slice = std::slice::from_raw_parts(cred.CredentialBlob, cred.CredentialBlobSize as usize);
            String::from_utf8(slice.to_vec()).map_err(|_| "小组凭证编码无效。".to_string())
        };
        unsafe { CredFree(ptr_cred as *const _) };
        let _ = LocalFree;
        result
    }

    pub fn delete_token(id: &str) {
        let target = cred_target(id);
        unsafe {
            CredDeleteW(target.as_ptr(), CRED_TYPE_GENERIC, 0);
        }
    }

    pub fn set_autostart(enabled: bool) -> Result<(), String> {
        let subkey = to_wide("Software\\Microsoft\\Windows\\CurrentVersion\\Run");
        let name = to_wide("KeyMouseRank");
        let mut hkey: HKEY = ptr::null_mut();
        let status = unsafe { RegOpenKeyExW(HKEY_CURRENT_USER, subkey.as_ptr(), 0, KEY_SET_VALUE, &mut hkey) };
        if status != 0 {
            return Err(format!("无法打开开机自启注册表项 (err={status})"));
        }
        let res = if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let cmd = to_wide(&format!("\"{}\"", exe.display()));
            let byte_len = (cmd.len() * 2) as u32;
            let st = unsafe { RegSetValueExW(hkey, name.as_ptr(), 0, REG_SZ, cmd.as_ptr() as *const u8, byte_len) };
            if st != 0 { Err(format!("写入开机自启失败 (err={st})")) } else { Ok(()) }
        } else {
            unsafe { RegDeleteValueW(hkey, name.as_ptr()) };
            Ok(())
        };
        unsafe { RegCloseKey(hkey) };
        res
    }

    pub fn register_url_scheme() {
        let Ok(exe) = std::env::current_exe() else { return };
        let root_subkey = to_wide("Software\\Classes\\keymouserank");
        let cmd_subkey = to_wide("Software\\Classes\\keymouserank\\shell\\open\\command");
        let mut hkey: HKEY = ptr::null_mut();
        let st = unsafe {
            RegCreateKeyExW(
                HKEY_CURRENT_USER,
                root_subkey.as_ptr(),
                0,
                ptr::null_mut(),
                REG_OPTION_NON_VOLATILE,
                KEY_SET_VALUE,
                ptr::null(),
                &mut hkey,
                ptr::null_mut(),
            )
        };
        if st == 0 {
            let desc = to_wide("URL:KeyMouseRank Protocol");
            let empty = to_wide("");
            let proto = to_wide("URL Protocol");
            unsafe {
                RegSetValueExW(hkey, ptr::null(), 0, REG_SZ, desc.as_ptr() as *const u8, (desc.len() * 2) as u32);
                RegSetValueExW(hkey, proto.as_ptr(), 0, REG_SZ, empty.as_ptr() as *const u8, (empty.len() * 2) as u32);
                RegCloseKey(hkey);
            }
        }
        let mut cmd_key: HKEY = ptr::null_mut();
        let st_cmd = unsafe {
            RegCreateKeyExW(
                HKEY_CURRENT_USER,
                cmd_subkey.as_ptr(),
                0,
                ptr::null_mut(),
                REG_OPTION_NON_VOLATILE,
                KEY_SET_VALUE,
                ptr::null(),
                &mut cmd_key,
                ptr::null_mut(),
            )
        };
        if st_cmd == 0 {
            let cmd = to_wide(&format!("\"{}\" \"%1\"", exe.display()));
            unsafe {
                RegSetValueExW(cmd_key, ptr::null(), 0, REG_SZ, cmd.as_ptr() as *const u8, (cmd.len() * 2) as u32);
                RegCloseKey(cmd_key);
            }
        }
    }
}

pub fn store_token(id: &str, token: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        return win_impl::store_token(id, token);
    }
    #[cfg(not(target_os = "windows"))]
    {
        mem_cred::store(id, token)
    }
}

pub fn read_token(id: &str) -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        return win_impl::read_token(id);
    }
    #[cfg(not(target_os = "windows"))]
    {
        mem_cred::read(id)
    }
}

pub fn delete_token(id: &str) {
    #[cfg(target_os = "windows")]
    {
        win_impl::delete_token(id);
    }
    #[cfg(not(target_os = "windows"))]
    {
        mem_cred::delete(id);
    }
}

pub fn set_autostart(enabled: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        return win_impl::set_autostart(enabled);
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = enabled;
        Ok(())
    }
}

#[cfg(target_os = "windows")]
pub use win_impl::{acquire_single_instance, reveal_window_message_id, SingleInstanceGuard};

pub fn register_url_scheme() {
    #[cfg(target_os = "windows")]
    {
        win_impl::register_url_scheme();
    }
}
