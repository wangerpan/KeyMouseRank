//! Windows-only. The payload and its replacement are always AEAD ciphertext.
//! A separately persisted control record guards clean shutdown and generation.
//! Credential Manager holds a DPAPI-wrapped random key and a separate
//! DPAPI-wrapped companion revision pointer, with no user or activity fields.
use super::{HistoryPart, Ledger, Rows, FAILED};
use ring::{
    aead,
    rand::{SecureRandom, SystemRandom},
};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::{
    ffi::{OsStr, OsString},
    fs::{self, File, OpenOptions},
    io::Write,
    mem::{size_of, zeroed},
    os::windows::{
        ffi::{OsStrExt, OsStringExt},
        fs::{MetadataExt, OpenOptionsExt},
    },
    path::{Path, PathBuf},
    ptr::{null, null_mut},
};
use windows_sys::Win32::{
    Foundation::*,
    Security::{Authorization::*, Credentials::*, Cryptography::*, *},
    Storage::FileSystem::*,
    System::{
        Com::CoTaskMemFree,
        Threading::{GetCurrentProcess, OpenProcessToken},
    },
    UI::Shell::{FOLDERID_LocalAppData, SHGetKnownFolderPath, KF_FLAG_DEFAULT_PATH},
};
use zeroize::{Zeroize, Zeroizing};

type Result<T> = std::result::Result<T, String>;
const CRED: &str = "KeyMouseRank:privacy-v1";
const STATE: &str = "control.bin";
const DB: &str = "summary.bin";
fn wide(s: impl AsRef<OsStr>) -> Vec<u16> {
    s.as_ref().encode_wide().chain(Some(0)).collect()
}
fn require(ok: bool) -> Result<()> {
    ok.then_some(()).ok_or_else(|| FAILED.into())
}
unsafe fn string(p: *const u16) -> OsString {
    let mut n = 0;
    while *p.add(n) != 0 {
        n += 1;
    }
    OsString::from_wide(std::slice::from_raw_parts(p, n))
}

fn known_folder(flags: u32) -> Result<PathBuf> {
    unsafe {
        let mut p = null_mut();
        require(
            SHGetKnownFolderPath(&FOLDERID_LocalAppData, flags, null_mut(), &mut p) == 0
                && !p.is_null(),
        )?;
        let dir = PathBuf::from(string(p));
        CoTaskMemFree(p.cast());
        Ok(dir)
    }
}

fn with_user<T>(action: impl FnOnce(PSID) -> Result<T>) -> Result<T> {
    unsafe {
        let mut token = null_mut();
        require(OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &mut token) != 0)?;
        let mut buf = [0usize; 128];
        let mut len = 0;
        let ok = GetTokenInformation(
            token,
            TokenUser,
            buf.as_mut_ptr().cast(),
            std::mem::size_of_val(&buf) as u32,
            &mut len,
        );
        CloseHandle(token);
        require(ok != 0)?;
        action((*(buf.as_ptr() as *const TOKEN_USER)).User.Sid)
    }
}

fn create_private_dir(dir: &Path) -> Result<()> {
    with_user(|sid| unsafe {
        let mut p = null_mut();
        require(ConvertSidToStringSidW(sid, &mut p) != 0)?;
        let user = string(p);
        LocalFree(p.cast());
        let sddl = wide(format!("O:{0}D:P(A;OICI;FA;;;{0})", user.to_string_lossy()));
        let mut sd = null_mut();
        require(
            ConvertStringSecurityDescriptorToSecurityDescriptorW(
                sddl.as_ptr(),
                1,
                &mut sd,
                null_mut(),
            ) != 0,
        )?;
        let attrs = SECURITY_ATTRIBUTES {
            nLength: size_of::<SECURITY_ATTRIBUTES>() as u32,
            lpSecurityDescriptor: sd,
            bInheritHandle: 0,
        };
        let ok = CreateDirectoryW(wide(dir).as_ptr(), &attrs);
        LocalFree(sd);
        require(ok != 0)
    })
}

fn verify_acl(path: &Path, dir: bool) -> Result<()> {
    let meta = fs::symlink_metadata(path).map_err(|_| FAILED)?;
    require(meta.is_dir() == dir && meta.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT == 0)?;
    with_user(|sid| unsafe {
        let mut sd = null_mut();
        let mut owner = null_mut();
        let mut acl = null_mut();
        require(
            GetNamedSecurityInfoW(
                wide(path).as_ptr(),
                SE_FILE_OBJECT,
                OWNER_SECURITY_INFORMATION | DACL_SECURITY_INFORMATION,
                &mut owner,
                null_mut(),
                &mut acl,
                null_mut(),
                &mut sd,
            ) == 0,
        )?;
        let mut ctl = 0;
        let mut rev = 0;
        let mut ace = null_mut();
        let ok = !owner.is_null()
            && !acl.is_null()
            && EqualSid(sid, owner) != 0
            && GetSecurityDescriptorControl(sd, &mut ctl, &mut rev) != 0
            && (!dir || ctl & SE_DACL_PROTECTED != 0)
            && (*acl).AceCount == 1
            && GetAce(acl, 0, &mut ace) != 0
            && !ace.is_null()
            && (*ace.cast::<ACCESS_ALLOWED_ACE>()).Header.AceType == 0
            && EqualSid(
                sid,
                std::ptr::addr_of_mut!((*ace.cast::<ACCESS_ALLOWED_ACE>()).SidStart).cast(),
            ) != 0;
        LocalFree(sd);
        require(ok)
    })
}

fn root() -> Result<PathBuf> {
    let base = known_folder(0)?;
    require(base == known_folder(KF_FLAG_DEFAULT_PATH as u32)? && base.is_absolute())?;
    for p in base.ancestors() {
        require(
            fs::symlink_metadata(p)
                .map_err(|_| FAILED)?
                .file_attributes()
                & FILE_ATTRIBUTE_REPARSE_POINT
                == 0,
        )?;
    }
    let volume = base.ancestors().last().ok_or(FAILED)?;
    require(unsafe { GetDriveTypeW(wide(volume).as_ptr()) } == 3)?;
    Ok(base.join("KeyMouseRank.Private"))
}

fn wrap(bytes: &[u8], encrypt: bool) -> Result<Zeroizing<Vec<u8>>> {
    unsafe {
        let mut out: CRYPT_INTEGER_BLOB = zeroed();
        let blob = CRYPT_INTEGER_BLOB {
            cbData: bytes.len() as u32,
            pbData: bytes.as_ptr().cast_mut(),
        };
        let ok = if encrypt {
            CryptProtectData(
                &blob,
                null(),
                null(),
                null_mut(),
                null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        } else {
            CryptUnprotectData(
                &blob,
                null_mut(),
                null(),
                null_mut(),
                null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        };
        require(ok != 0 && !out.pbData.is_null())?;
        let raw = std::slice::from_raw_parts_mut(out.pbData, out.cbData as usize);
        let data = Zeroizing::new(raw.to_vec());
        raw.zeroize();
        LocalFree(out.pbData.cast());
        Ok(data)
    }
}
fn read_protected(target: &str) -> Result<Option<Zeroizing<Vec<u8>>>> {
    unsafe {
        let mut p = null_mut();
        if CredReadW(wide(target).as_ptr(), CRED_TYPE_GENERIC, 0, &mut p) == 0 {
            return if GetLastError() == ERROR_NOT_FOUND {
                Ok(None)
            } else {
                Err(FAILED.into())
            };
        }
        let c = &*p;
        let result = if c.CredentialBlob.is_null() || c.CredentialBlobSize == 0 {
            Err(FAILED.into())
        } else {
            wrap(
                std::slice::from_raw_parts(c.CredentialBlob, c.CredentialBlobSize as usize),
                false,
            )
        };
        CredFree(p.cast());
        result.map(Some)
    }
}
fn read_key() -> Result<Option<Zeroizing<Vec<u8>>>> {
    let key = read_protected(CRED)?;
    require(key.as_ref().is_none_or(|k| k.len()==32))?;
    Ok(key)
}
fn write_protected(name:&str, bytes:&[u8]) -> Result<()> {
    let mut wrapped = wrap(bytes, true)?;
    require(wrap(&wrapped,false)?.as_slice()==bytes)?;
    let mut cred: CREDENTIALW = unsafe { zeroed() };
    let mut target = wide(name);
    cred.TargetName = target.as_mut_ptr();
    cred.Type = CRED_TYPE_GENERIC;
    cred.Persist = CRED_PERSIST_LOCAL_MACHINE;
    cred.CredentialBlob = wrapped.as_mut_ptr();
    cred.CredentialBlobSize = wrapped.len() as u32;
    require(unsafe { CredWriteW(&cred, 0) } != 0)
}
fn rotate() -> Result<()> {
    let mut key = Zeroizing::new([0u8; 32]);
    SystemRandom::new().fill(key.as_mut()).map_err(|_| FAILED)?;
    write_protected(CRED,key.as_ref())?;
    require(read_key()?.ok_or(FAILED)?.as_slice() == key.as_ref())
}

fn cipher() -> Result<aead::LessSafeKey> {
    let key = read_key()?.ok_or(FAILED)?;
    Ok(aead::LessSafeKey::new(
        aead::UnboundKey::new(&aead::AES_256_GCM, &key).map_err(|_| FAILED)?,
    ))
}
fn seal<T: Serialize>(value: &T, aad: &str) -> Result<Vec<u8>> {
    let mut nonce = [0; 12];
    SystemRandom::new().fill(&mut nonce).map_err(|_| FAILED)?;
    let mut raw = Zeroizing::new(serde_json::to_vec(value).map_err(|_| FAILED)?);
    cipher()?
        .seal_in_place_append_tag(
            aead::Nonce::assume_unique_for_key(nonce),
            aead::Aad::from(aad.as_bytes()),
            &mut *raw,
        )
        .map_err(|_| FAILED)?;
    Ok([nonce.as_slice(), raw.as_slice()].concat())
}
fn unseal<T: serde::de::DeserializeOwned>(dir: &Path, file: &str, aad: &str) -> Result<T> {
    let path = dir.join(file);
    verify_acl(&path, false)?;
    let mut raw = Zeroizing::new(fs::read(path).map_err(|_| FAILED)?);
    require(raw.len() >= 28)?;
    let nonce = aead::Nonce::try_assume_unique_for_key(&raw[..12]).map_err(|_| FAILED)?;
    let bytes = cipher()?
        .open_in_place(nonce, aead::Aad::from(aad.as_bytes()), &mut raw[12..])
        .map_err(|_| FAILED)?;
    serde_json::from_slice(bytes).map_err(|_| FAILED.into())
}
fn atomic(dir: &Path, name: &str, bytes: &[u8]) -> Result<()> {
    let tmp = dir.join("pending.bin");
    let path = dir.join(name);
    let mut f = OpenOptions::new()
        .write(true)
        .create_new(true)
        .share_mode(0)
        .open(&tmp)
        .map_err(|_| FAILED)?;
    let write_result = f
        .write_all(bytes)
        .and_then(|_| f.sync_all())
        .map_err(|_| FAILED.to_owned());
    drop(f);
    if let Err(err) = write_result
        .and_then(|()| verify_acl(&tmp, false))
        .and_then(|()| {
            require(
                unsafe {
                    MoveFileExW(
                        wide(&tmp).as_ptr(),
                        wide(&path).as_ptr(),
                        MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
                    )
                } != 0,
            )
        })
    {
        let _ = fs::remove_file(&tmp);
        return Err(err);
    }
    verify_acl(&path, false)?;
    require(fs::read(&path).map_err(|_| FAILED)? == bytes)
}

#[derive(Serialize, Deserialize, PartialEq, Clone)]
#[serde(deny_unknown_fields)]
struct Control {
    generation: u64,
    clean: bool,
    resetting: bool,
}
pub(super) struct Vault {
    dir: PathBuf,
    _lease: File,
    control: Control,
    live: Option<BTreeSet<String>>,
}
impl Vault {
    fn acquire(allow_create: bool) -> Result<(Self, bool)> {
        let dir = root()?;
        let created = !dir.try_exists().map_err(|_| FAILED)?;
        if created {
            require(allow_create)?;
            create_private_dir(&dir)?;
        }
        verify_acl(&dir, true)?;
        let lease = OpenOptions::new()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .share_mode(0)
            .custom_flags(FILE_FLAG_OPEN_REPARSE_POINT)
            .open(dir.join("lease"))
            .map_err(|_| FAILED)?;
        let store = Self {
            dir,
            _lease: lease,
            live: None,
            control: Control {
                generation: 0,
                clean: false,
                resetting: false,
            },
        };
        Ok((store, created))
    }
    fn discard_pending(&self) -> Result<bool> {
        let tmp = self.dir.join("pending.bin");
        if tmp.try_exists().map_err(|_| FAILED)? {
            verify_acl(&tmp, false)?;
            fs::remove_file(tmp).map_err(|_| FAILED)?;
            return Ok(true);
        }
        Ok(false)
    }
    pub(super) fn rebuild(data: &Ledger) -> Result<Self> {
        let (mut store, _) = Self::acquire(true)?;
        store.discard_pending()?;
        // Persist the stop outside the database before destroying any key.
        // This record is non-sensitive and contains no identities or timeline.
        atomic(&store.dir, STATE, b"reset-incomplete-v1")?;
        rotate()?;
        store.replace_favorites(0)?;
        store.save(&mut data.clone(), false, false)?;
        Ok(store)
    }
    pub(super) fn recover() -> Result<(Self, Ledger)> {
        let (mut store, _) = Self::acquire(false)?;
        let mut data = store.load()?;
        store.check()?;
        data.uncertain();
        Ok((store, data))
    }
    fn load(&mut self) -> Result<Ledger> {
        self.control = unseal(&self.dir, STATE, STATE)?;
        require(!self.control.resetting)?;
        let mut data = match self.read() {
            Ok(d) => d,
            Err(_) => {
                // Only the authenticated immediate successor can result from a
                // crash between the payload replace and the control replace.
                let generation = self.control.generation.checked_add(1).ok_or(FAILED)?;
                let mut d: Ledger = unseal(&self.dir, DB, &format!("v1:{generation}"))?;
                d.verify()?;
                d.uncertain();
                self.discard_pending()?;
                self.control = Control {
                    generation,
                    clean: false,
                    resetting: false,
                };
                atomic(&self.dir, STATE, &seal(&self.control, STATE)?)?;
                self.activate(&mut d)?;
                d
            }
        };
        if self.discard_pending()? || !self.control.clean {
            data.uncertain();
        }
        Ok(data)
    }
    pub(super) fn open(mut initial: Ledger) -> Result<(Self, Ledger)> {
        let (mut store, created) = Self::acquire(true)?;
        let mut data = if created && read_key()?.is_none() {
            // With no reliable prior policy, an active legacy setting is never proof
            // that a previously configured exclusion did not exist.
            if initial.collect {
                initial.uncertain();
            }
            rotate()?;
            initial
        } else {
            store.load()?
        };
        store.save(&mut data, false, false)?;
        Ok((store, data))
    }
    pub(super) fn overlaps(&self, path: &Path) -> bool {
        let path = path.canonicalize().unwrap_or_else(|_| path.to_owned());
        let dir = self.dir.canonicalize().unwrap_or_else(|_| self.dir.clone());
        let norm = |p: &Path| {
            PathBuf::from(
                p.to_string_lossy()
                    .trim_start_matches(r"\\?\")
                    .to_lowercase(),
            )
        };
        norm(&dir).starts_with(norm(&path)) || norm(&path).starts_with(norm(&dir))
    }
    fn validate_control(&self) -> Result<()> {
        require(root()? == self.dir)?;
        verify_acl(&self.dir, true)?;
        require(unseal::<Control>(&self.dir, STATE, STATE)? == self.control)?;
        verify_acl(&self.dir.join(DB), false)
    }
    pub(super) fn check(&self) -> Result<()> {
        let data = self.read()?;
        for month in data.archives.keys() {
            let mut view = data.clone();
            view.expand(month, month, None, |m, p| self.read_part(m, p))?;
        }
        Ok(())
    }
    pub(super) fn read(&self) -> Result<Ledger> {
        self.validate_control()?;
        let mut data: Ledger = unseal(&self.dir, DB, &format!("v1:{}", self.control.generation))?;
        data.verify()?;
        self.activate(&mut data)?;
        Ok(data)
    }
    // A file restore cannot revive a granted mode. Credential Manager owns the
    // sole pointer to the verified slot, outside this directory and independent
    // of the existing Ledger and Control formats. No role or grant in the pointer.
    const ROTATION_CONTROL: &'static str = "KeyMouseRank:rotation-revision-v1";
    const SLOTS: [&'static str;2] = ["companion-rotation-v1-a.bin","companion-rotation-v1-b.bin"];
    fn rotation_pointer(&self) -> Result<crate::rotation::Pointer> {
        let protected=read_protected(Self::ROTATION_CONTROL)?;
        match protected {
            Some(bytes)=>serde_json::from_slice(&bytes).map_err(|_|FAILED.into()),
            None=>Ok(crate::rotation::Pointer::Legacy),
        }
    }
    pub(super) fn rotation(&self) -> Result<Option<crate::rotation::Preferences>> {
        self.validate_control()?;
        let pointer=self.rotation_pointer()?;
        let Some(slot)=pointer.slot() else {
            if pointer==crate::rotation::Pointer::StagingFirstSave {
                return Ok(None);
            }
            if pointer==crate::rotation::Pointer::Legacy {
                for name in Self::SLOTS {
                    require(!self.dir.join(name).try_exists().map_err(|_| FAILED)?)?;
                }
                return Ok(None);
            }
            return Ok(Some(crate::rotation::Preferences::empty_after_wipe()));
        };
        let name=Self::SLOTS[slot];
        let value=unseal::<crate::rotation::Preferences>(&self.dir,name,name)?;
        pointer.verify(&value)?;
        Ok(Some(value))
    }
    pub(super) fn save_rotation(&mut self, expected:Option<&str>, value: &crate::rotation::Preferences) -> Result<()> {
        let current=self.rotation()?;
        require(current.as_ref().map(|v|v.revision.as_str())==expected)?;
        let mut pointer=self.rotation_pointer()?;
        if pointer==crate::rotation::Pointer::Legacy {
            // A first-write crash leaves only an unapproved candidate. Allow
            // retry and import of the original manual look, never the candidate.
            pointer=crate::rotation::Pointer::StagingFirstSave;
            write_protected(Self::ROTATION_CONTROL,&serde_json::to_vec(&pointer).map_err(|_|FAILED)?)?;
            require(self.rotation_pointer()?==pointer)?;
        }
        let next=pointer.next(value);
        let slot=next.slot().ok_or(FAILED)?;
        let bytes=serde_json::to_vec(&next).map_err(|_|FAILED)?;
        self.write_slot(slot,value)?;
        require(self.rotation_pointer()?==pointer)?;
        // Final atomic publication. No fallible post-commit verification can
        // turn this into a reported failure after the new grant took effect.
        write_protected(Self::ROTATION_CONTROL,&bytes)
    }
    fn write_slot(&self, slot:usize,value:&crate::rotation::Preferences) -> Result<()> {
        let name=Self::SLOTS[slot];
        atomic(&self.dir,name,&seal(value,name)?)?;
        require(unseal::<crate::rotation::Preferences>(&self.dir,name,name)?==*value)
    }
    pub(super) fn clear_rotation(&mut self) -> Result<()> {
        self.validate_control()?;
        let empty=crate::rotation::Pointer::Cleared;
        write_protected(Self::ROTATION_CONTROL,&serde_json::to_vec(&empty).map_err(|_|FAILED)?)?;
        require(self.rotation_pointer()?==empty)?;
        for name in Self::SLOTS {
            let file=self.dir.join(name);
            if file.try_exists().map_err(|_| FAILED)? {
                verify_acl(&file,false)?;
                fs::remove_file(&file).map_err(|_|FAILED)?;
            }
            require(!file.try_exists().map_err(|_|FAILED)?)?;
        }
        Ok(())
    }
    const FAVORITES: &'static str = "task-favorites-v1.bin";
    pub(super) fn favorites(&self) -> u8 {
        unseal::<(u8, String, u8)>(&self.dir, Self::FAVORITES, Self::FAVORITES)
            .ok()
            .filter(|(version, rev, _)| *version == 1 && uuid::Uuid::parse_str(rev).is_ok())
            .map_or(0, |(_, _, mask)| mask)
    }
    pub(super) fn save_favorites(&mut self, mask: u8) -> Result<()> {
        self.validate_control()?;
        self.replace_favorites(mask)
    }
    fn replace_favorites(&self, mask: u8) -> Result<()> {
        let value = (1u8, super::id(), mask);
        atomic(&self.dir, Self::FAVORITES, &seal(&value, Self::FAVORITES)?)?;
        require(unseal::<(u8, String, u8)>(&self.dir, Self::FAVORITES, Self::FAVORITES)? == value)
    }
    pub(super) fn read_part(&self, month: &str, part: &HistoryPart) -> Result<Rows> {
        self.validate_control()?;
        let file = format!("part-{}.bin", part.id);
        require(
            fs::symlink_metadata(self.dir.join(&file))
                .map_err(|_| FAILED)?
                .len()
                == part.bytes,
        )?;
        unseal(&self.dir, &file, &format!("history:{month}:{file}"))
    }
    fn activate(&self, data: &mut Ledger) -> Result<()> {
        for part in data.archives.values() {
            let path = self.dir.join(format!("part-{}.bin", part.id));
            verify_acl(&path, false)?;
            require(fs::symlink_metadata(path).map_err(|_| FAILED)?.len() == part.bytes)?;
        }
        let day = super::today_key();
        let month = &day[..7];
        data.expand(month, month, None, |m, p| self.read_part(m, p))
    }
    fn collect(&mut self, data: &Ledger) -> Result<()> {
        let live: BTreeSet<String> = data
            .archives
            .values()
            .map(|p| format!("part-{}.bin", p.id))
            .collect();
        if self.live.as_ref() == Some(&live) {
            return Ok(());
        }
        for item in fs::read_dir(&self.dir).map_err(|_| FAILED)? {
            let entry = item.map_err(|_| FAILED)?;
            let Ok(name) = entry.file_name().into_string() else {
                continue;
            };
            let Some(uuid) = name
                .strip_prefix("part-")
                .and_then(|s| s.strip_suffix(".bin"))
            else {
                continue;
            };
            if uuid::Uuid::parse_str(uuid).is_ok() && !live.contains(&name) {
                verify_acl(&entry.path(), false)?;
                fs::remove_file(entry.path()).map_err(|_| FAILED)?;
            }
        }
        self.live = Some(live);
        Ok(())
    }
    pub(super) fn save(&mut self, data: &mut Ledger, clean: bool, reset: bool) -> Result<()> {
        data.verify()?;
        if self.control.generation != 0 {
            self.validate_control()?;
        }
        if reset {
            let favorites = self.favorites();
            // Re-seal only the approved current slot. A broken optional
            // preference must not prevent an unrelated app permission reset.
            let rotation = self.rotation().ok().flatten().and_then(|value| {
                self.rotation_pointer().ok()?.slot().map(|slot|(slot,value))
            });
            self.control.resetting = true;
            self.control.clean = false;
            atomic(&self.dir, STATE, &seal(&self.control, STATE)?)?;
            rotate()?;
            self.replace_favorites(favorites)?;
            if let Some((slot,value)) = rotation { self.write_slot(slot,&value)?; }
        }
        let yesterday =
            crate::time_util::beijing_day_key(super::beijing_now() - chrono::Duration::days(1));
        data.pack(&yesterday[..7], |month, id, rows| {
            let file = format!("part-{id}.bin");
            let bytes = seal(rows, &format!("history:{month}:{file}"))?;
            atomic(&self.dir, &file, &bytes)?;
            Ok(bytes.len() as u64)
        })?;
        self.commit(data, clean)
    }

    // No partition changes while the live ledger is still counting.
    pub(super) fn save_hot(&mut self, data: &Ledger) -> Result<()> {
        data.verify()?;
        self.validate_control()?;
        self.commit(data, false)
    }

    fn commit(&mut self, data: &Ledger, clean: bool) -> Result<()> {
        let generation = self.control.generation.checked_add(1).ok_or(FAILED)?;
        let next = Control {
            generation,
            clean,
            resetting: false,
        };
        atomic(&self.dir, DB, &seal(data, &format!("v1:{generation}"))?)?;
        atomic(&self.dir, STATE, &seal(&next, STATE)?)?;
        self.control = next;
        self.validate_control()?;
        self.collect(data)
    }
}
