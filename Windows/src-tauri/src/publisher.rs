//! A trusted publisher is necessary but not sufficient for matching a local app.
//! Never persist a certificate, subject, path, or a publisher-wide identifier.
use ring::digest::{Context, SHA256};

pub(super) fn bind(
    status: i32,
    certificate: Option<&[u8]>,
    installation: &str,
    file: &str,
) -> Option<String> {
    // WinVerifyTrust returns LONG. Even a positive status is not success.
    if status != 0 || installation.is_empty() || file.is_empty() {
        return None;
    }
    let leaf = certificate.filter(|v| !v.is_empty() && v.len() <= 1024 * 1024)?;
    let mut h = Context::new(&SHA256);
    h.update(b"KMR-authenticode-v1\0");
    for part in [installation.as_bytes(), file.as_bytes(), leaf] {
        h.update(&(part.len() as u64).to_le_bytes());
        h.update(part);
    }
    Some(
        h.finish()
            .as_ref()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect(),
    )
}

#[cfg(windows)]
mod native {
    use super::bind;
    use std::{
        fs::File,
        mem::{size_of, zeroed},
        os::windows::{ffi::OsStrExt, io::AsRawHandle},
        path::Path,
        ptr::null_mut,
    };
    use windows_sys::Win32::{
        Foundation::{HANDLE, INVALID_HANDLE_VALUE},
        Security::WinTrust::*,
        System::LibraryLoader::{GetModuleHandleW, GetProcAddress},
    };

    // The helper exports are optional. Failure to read the actual signer's
    // chain must never fall back to version metadata or the timestamp signer.
    unsafe fn signer(handle: HANDLE, install: &str, file: &str) -> Option<String> {
        if handle.is_null() {
            return None;
        }
        let module = GetModuleHandleW(windows_sys::w!("wintrust.dll"));
        if module.is_null() {
            return None;
        }
        type Provider = unsafe extern "system" fn(HANDLE) -> *mut CRYPT_PROVIDER_DATA;
        type Signer = unsafe extern "system" fn(
            *mut CRYPT_PROVIDER_DATA,
            u32,
            i32,
            u32,
        ) -> *mut CRYPT_PROVIDER_SGNR;
        let provider: Provider = std::mem::transmute(GetProcAddress(
            module,
            windows_sys::s!("WTHelperProvDataFromStateData"),
        )?);
        let primary: Signer = std::mem::transmute(GetProcAddress(
            module,
            windows_sys::s!("WTHelperGetProvSignerFromChain"),
        )?);
        let chain = provider(handle);
        if chain.is_null() {
            return None;
        }
        let signer = primary(chain, 0, 0, 0).as_ref()?;
        if signer.dwError != 0 || signer.csCertChain == 0 {
            return None;
        }
        let first = signer.pasCertChain.as_ref()?;
        if first.dwError != 0 || first.fTestCert != 0 {
            return None;
        }
        let cert = first.pCert.as_ref()?;
        if cert.pbCertEncoded.is_null() || !(1..=1048576).contains(&cert.cbCertEncoded) {
            return None;
        }
        // Copy only the combined digest before the trust state is released.
        let der = std::slice::from_raw_parts(cert.pbCertEncoded, cert.cbCertEncoded as usize);
        bind(0, Some(der), install, file)
    }

    pub(crate) fn verify(path: &Path, opened: &File, install: &str, file: &str) -> Option<String> {
        let wide: Vec<_> = path.as_os_str().encode_wide().chain(Some(0)).collect();
        unsafe {
            let mut action = WINTRUST_ACTION_GENERIC_VERIFY_V2;
            let mut target = WINTRUST_FILE_INFO {
                cbStruct: size_of::<WINTRUST_FILE_INFO>() as u32,
                pcwszFilePath: wide.as_ptr(),
                hFile: opened.as_raw_handle(),
                pgKnownSubject: null_mut(),
            };
            let mut trust: WINTRUST_DATA = zeroed();
            trust.cbStruct = size_of::<WINTRUST_DATA>() as u32;
            trust.dwUIChoice = WTD_UI_NONE;
            trust.fdwRevocationChecks = WTD_REVOKE_WHOLECHAIN;
            trust.dwUnionChoice = WTD_CHOICE_FILE;
            trust.Anonymous.pFile = &mut target;
            trust.dwStateAction = WTD_STATEACTION_VERIFY;
            trust.dwProvFlags = WTD_CACHE_ONLY_URL_RETRIEVAL
                | WTD_REVOCATION_CHECK_CHAIN_EXCLUDE_ROOT
                | WTD_DISABLE_MD2_MD4;
            let status = WinVerifyTrust(
                INVALID_HANDLE_VALUE,
                &mut action,
                std::ptr::addr_of_mut!(trust).cast(),
            );
            let proof = if status == 0 {
                signer(trust.hWVTStateData, install, file)
            } else {
                None
            };
            // Close on both success and failure, including incomplete provider chains.
            trust.dwStateAction = WTD_STATEACTION_CLOSE;
            WinVerifyTrust(
                INVALID_HANDLE_VALUE,
                &mut action,
                std::ptr::addr_of_mut!(trust).cast(),
            );
            proof
        }
    }
}
#[cfg(windows)]
pub(crate) use native::verify;

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn trust_failure_or_missing_publisher_cannot_authorize_an_app() {
        for status in [
            1,
            -1,
            0x800B0100u32 as i32,
            0x80096010u32 as i32,
            0x800B010Cu32 as i32,
            0x80092013u32 as i32,
        ] {
            assert!(bind(status, Some(b"test leaf"), "install", "file").is_none());
        }
        assert!(bind(0, None, "install", "file").is_none());
        assert!(bind(0, Some(b""), "install", "file").is_none());
        assert!(bind(0, Some(b"x"), "", "file").is_none());
    }
    #[test]
    fn publisher_installation_and_file_are_independent_evidence() {
        let proof = |leaf: &[u8], loc: &str, file: &str| bind(0, Some(leaf), loc, file).unwrap();
        let a = proof(b"A", "A", "A");
        assert_eq!(a, proof(b"A", "A", "A"));
        for other in [
            proof(b"B", "A", "A"),
            proof(b"A", "B", "A"),
            proof(b"A", "A", "B"),
        ] {
            assert_ne!(a, other);
        }
        assert_eq!(a.len(), 64);
        assert_ne!(proof(b"a", "ab", "c"), proof(b"a", "a", "bc"));
    }
    #[cfg(windows)]
    #[test]
    fn unsigned_file_is_not_a_verified_publisher() {
        let file = std::env::temp_dir().join(format!("{}.exe", uuid::Uuid::new_v4()));
        std::fs::write(&file, b"KeyMouseRank unsigned synthetic fixture").unwrap();
        let opened = std::fs::File::open(&file).unwrap();
        let result = verify(&file, &opened, "install", "file");
        drop(opened);
        std::fs::remove_file(file).unwrap();
        assert!(result.is_none());
    }
}
