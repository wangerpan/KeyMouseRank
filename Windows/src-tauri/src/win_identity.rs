//! Resolves only the current foreground, required receiver, or a file the user
//! explicitly picked. A window caption, process list and executable path never
//! enter the domain model. An update gets new evidence, not inherited permissions.
use crate::privacy::Identity;
use ring::digest::{digest, SHA256};
use std::{
    sync::Mutex,
    ffi::{OsStr, OsString},
    fs::{File, OpenOptions},
    mem::{size_of, zeroed},
    os::windows::{
        ffi::{OsStrExt, OsStringExt},
        fs::OpenOptionsExt,
        io::AsRawHandle,
    },
    path::{Path, PathBuf},
    ptr::null_mut,
    time::Instant,
};
use windows_sys::Win32::{
    Foundation::*,
    Storage::FileSystem::*,
    System::{StationsAndDesktops::*, Threading::*},
    UI::{Controls::Dialogs::*, WindowsAndMessaging::*},
};

fn wide(p: impl AsRef<OsStr>) -> Vec<u16> {
    p.as_ref().encode_wide().chain(Some(0)).collect()
}
fn fingerprint(bytes: &[u8]) -> String {
    digest(&SHA256, bytes)
        .as_ref()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}
fn time(v: FILETIME) -> u64 {
    ((v.dwHighDateTime as u64) << 32) | v.dwLowDateTime as u64
}
fn file_info(path: &Path) -> Option<(File, BY_HANDLE_FILE_INFORMATION)> {
    let h = OpenOptions::new()
        .read(true)
        .share_mode(FILE_SHARE_READ)
        .custom_flags(FILE_FLAG_OPEN_REPARSE_POINT | FILE_FLAG_BACKUP_SEMANTICS)
        .open(path)
        .ok()?;
    unsafe {
        let mut meta = zeroed();
        if GetFileInformationByHandle(h.as_raw_handle(), &mut meta) == 0
            || meta.dwFileAttributes & FILE_ATTRIBUTE_REPARSE_POINT != 0
        {
            return None;
        }
        Some((h, meta))
    }
}

// Only static version resources are consulted, never code or remote artwork.
unsafe fn product_name(p: &Path) -> Option<String> {
    let path = wide(p);
    let n = GetFileVersionInfoSizeW(path.as_ptr(), null_mut());
    if n == 0 || n > 1024 * 1024 {
        return None;
    }
    let mut buf = vec![0u8; n as usize];
    if GetFileVersionInfoW(path.as_ptr(), 0, n, buf.as_mut_ptr().cast()) == 0 {
        return None;
    }
    let mut data = null_mut();
    let mut len = 0;
    if VerQueryValueW(
        buf.as_ptr().cast(),
        wide(r"\VarFileInfo\Translation").as_ptr(),
        &mut data,
        &mut len,
    ) == 0
        || len < 4
        || data.is_null()
    {
        return None;
    }
    let pair = std::ptr::read_unaligned(data.cast::<[u16; 2]>());
    let key = wide(format!(
        r"\StringFileInfo\{:04x}{:04x}\ProductName",
        pair[0], pair[1]
    ));
    if VerQueryValueW(buf.as_ptr().cast(), key.as_ptr(), &mut data, &mut len) == 0
        || data.is_null()
        || len == 0
        || len > 256
    {
        return None;
    }
    let name =
        String::from_utf16_lossy(std::slice::from_raw_parts(data.cast::<u16>(), len as usize));
    let name: String = name
        .trim_matches('\0')
        .trim()
        .chars()
        .filter(|c| !c.is_control() && !matches!(c,'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}'))
        .take(48)
        .collect();
    (!name.is_empty() && !name.contains(['/', '\\', ':'])).then_some(name)
}

fn identify(path: &Path, created: Option<u64>) -> Option<Identity> {
    if !path.is_absolute() || !path.extension()?.eq_ignore_ascii_case("exe") {
        return None;
    }
    if unsafe { GetDriveTypeW(wide(path.ancestors().last()?).as_ptr()) } != 3 {
        return None;
    }
    // Pin the installation and executable until verification and display-name
    // extraction have finished. No write or delete sharing during this interval.
    let (opened, f) = file_info(path)?;
    let (_directory, parent) = file_info(path.parent()?)?;
    if f.nFileIndexLow == 0 && f.nFileIndexHigh == 0
        || created.is_some_and(|t| time(f.ftLastWriteTime) > t || time(f.ftCreationTime) > t)
    {
        return None;
    }
    let file = fingerprint(
        format!(
            "{}:{}:{}:{}:{}:{}:{}",
            f.dwVolumeSerialNumber,
            f.nFileIndexHigh,
            f.nFileIndexLow,
            time(f.ftCreationTime),
            time(f.ftLastWriteTime),
            f.nFileSizeHigh,
            f.nFileSizeLow
        )
        .as_bytes(),
    );
    let install = fingerprint(
        format!(
            "{}:{}:{}:{}",
            parent.dwVolumeSerialNumber,
            parent.nFileIndexHigh,
            parent.nFileIndexLow,
            path.file_name()?.to_string_lossy().to_lowercase()
        )
        .as_bytes(),
    );
    let evidence = crate::publisher::verify(path, &opened, &install, &file)?;
    let name =
        unsafe { product_name(path) }.unwrap_or_else(|| format!("本机软件 {}", &evidence[..6]));
    Some(Identity {
        install,
        evidence,
        name,
    })
}
pub fn pick(owner: isize) -> Result<Option<Identity>, String> {
    unsafe {
        let mut out = [0u16; 32768];
        let filter = wide("Windows 应用 (*.exe)\0*.exe\0");
        let mut ofn: OPENFILENAMEW = zeroed();
        ofn.lStructSize = size_of::<OPENFILENAMEW>() as u32;
        ofn.hwndOwner = owner as _;
        ofn.lpstrFilter = filter.as_ptr();
        ofn.lpstrFile = out.as_mut_ptr();
        ofn.nMaxFile = out.len() as u32;
        ofn.Flags = OFN_FILEMUSTEXIST
            | OFN_PATHMUSTEXIST
            | OFN_DONTADDTORECENT
            | OFN_NOCHANGEDIR
            | OFN_EXPLORER;
        if GetOpenFileNameW(&mut ofn) == 0 {
            return if CommDlgExtendedError() == 0 {
                Ok(None)
            } else {
                Err("无法打开系统选择器。".into())
            };
        }
        let len = out
            .iter()
            .position(|c| *c == 0)
            .ok_or("软件身份无法验证。")?;
        identify(Path::new(&OsString::from_wide(&out[..len])), None)
            .map(Some)
            .ok_or_else(|| {
                "无法在本机核实该程序的发布者签名、证书状态或安装身份，未修改规则。".into()
            })
    }
}

pub fn desktop_available() -> bool {
    unsafe {
        let desktop = OpenInputDesktop(0, 0, DESKTOP_READOBJECTS);
        !desktop.is_null() && CloseDesktop(desktop) != 0
    }
}

// Exactly two transient slots, invalidated at every protection/consent boundary.
use crate::identity_cache::Cache;
static CURRENT: Mutex<Cache> = Mutex::new(Cache::new());
pub fn invalidate() {
    if let Ok(mut cache) = CURRENT.lock() { cache.invalidate(); }
}
pub fn epoch() -> Option<u64> {
    CURRENT.lock().ok().map(|c| c.epoch())
}
unsafe fn window(hwnd: HWND, ticket: u64) -> Option<Identity> {
    if hwnd.is_null() {
        return None;
    }
    let mut pid = 0;
    if GetWindowThreadProcessId(hwnd, &mut pid) == 0 || pid == 0 {
        return None;
    }
    let p = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
    if p.is_null() {
        return None;
    }
    let result = (|| {
        let (mut born, mut end, mut kernel, mut user) = (zeroed(), zeroed(), zeroed(), zeroed());
        if GetProcessTimes(p, &mut born, &mut end, &mut kernel, &mut user) == 0 || time(end) != 0 {
            return None;
        }
        let born = time(born);
        if born == 0 { return None; }
        let key = (pid, born);
        {
            let mut cache = CURRENT.lock().ok()?;
            if cache.epoch() != ticket { return None; }
            if let Some(hit) = cache.get(key, Instant::now()) { return hit; }
        }
        // Neither the engine nor the cache is held across WinVerifyTrust.
        let mut path = vec![0u16; 32768];
        let mut n = path.len() as u32;
        if QueryFullProcessImageNameW(p, 0, path.as_mut_ptr(), &mut n) == 0 {
            return None;
        }
        let path = PathBuf::from(OsString::from_wide(&path[..n as usize]));
        let i = identify(&path, Some(born));
        let mut created = zeroed();
        if GetProcessTimes(p, &mut created, &mut end, &mut kernel, &mut user) == 0
            || time(end) != 0 || time(created) != born { return None; }
        if !CURRENT.lock().ok()?.insert(ticket, key, Instant::now(), i.clone()) { return None; }
        i
    })();
    CloseHandle(p);
    let mut again = 0;
    if GetWindowThreadProcessId(hwnd, &mut again) == 0 || pid != again {
        return None;
    }
    result
}
// Used only for immediate before/after comparison in the caller. Never log,
// serialize or use a window handle as process identity.
pub fn current_window() -> usize {
    unsafe { GetForegroundWindow() as usize }
}
#[cfg(not(test))]
pub fn foreground(ticket: u64, expected: usize) -> Option<Identity> {
    if !desktop_available() {
        invalidate();
        return None;
    }
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd as usize != expected { return None; }
        let i = window(hwnd, ticket);
        (GetForegroundWindow() == hwnd).then_some(i).flatten()
    }
}
pub fn route(mouse: bool, scroll: bool, ticket: u64, expected: usize, point: Option<POINT>) -> (Option<Identity>, Option<Identity>) {
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd as usize != expected { return (None, None); }
        let fg = window(hwnd, ticket);
        let target = if mouse {
            let mut gui: GUITHREADINFO = zeroed();
            gui.cbSize = size_of::<GUITHREADINFO>() as u32;
            let Some(pt) = point else { return (fg, None) };
            if GetGUIThreadInfo(0, &mut gui) == 0 {
                return (fg, None);
            }
            let under = WindowFromPoint(pt);
            let hit = if !gui.hwndCapture.is_null() {
                if under != gui.hwndCapture {
                    return (fg, None);
                }
                gui.hwndCapture
            } else {
                under
            };
            let selected = if hit == hwnd {
                fg.clone()
            } else {
                window(hit, ticket)
            };
            if scroll && selected != fg {
                let mut policy = 0u32;
                // Mouse wheel routing 2 means scroll the window under the pointer.
                if SystemParametersInfoW(
                    SPI_GETMOUSEWHEELROUTING,
                    0,
                    (&mut policy as *mut u32).cast(),
                    0,
                ) == 0
                    || policy != 2
                {
                    return (fg, None);
                }
            }
            if WindowFromPoint(pt) != under {
                return (fg, None);
            }
            selected
        } else {
            fg.clone()
        };
        if GetForegroundWindow() != hwnd {
            return (None, None);
        }
        (fg, target)
    }
}
