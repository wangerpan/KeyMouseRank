use crate::model::{ActivityFile, DailyActivity};
use crate::time_util::is_valid_day_key;
use serde_json::Value;
use std::collections::{BTreeMap,HashSet};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

type Days = BTreeMap<String, DailyActivity>;
pub const ARCHIVE_ERROR: &str = "归档不可读、写入失败或记录冲突，已保留原数据。请检查后重试。";

pub fn validate(days: &Days, year: Option<&str>) -> Result<(), String> {
    let valid = |x: f64| x.is_finite() && x >= 0.0 && x < i64::MAX as f64;
    for (day, record) in days {
        if !is_valid_day_key(day)
            || year.is_some_and(|y| !day.starts_with(y))
            || !valid(record.distance)
            || !valid(record.observed_seconds.unwrap_or_default())
            || record
                .screen_distance
                .as_ref()
                .is_some_and(|d| !valid(d.points) || !valid(d.meters))
            || record.scroll.as_ref().is_some_and(|s| {
                !valid(s.vertical_points)
                    || !valid(s.horizontal_points)
                    || s.discrete_notches.is_some_and(|d| d > s.notches)
                    || s.continuous_points.is_some_and(|c| !valid(c))
            })
            || record
                .rhythm
                .iter()
                .flatten()
                .any(|(slot, b)| *slot >= 96 || b.active_minutes > 15 || !valid(b.meters))
        {
            return Err("日期、数值或节奏时段无效。".into());
        }
    }
    Ok(())
}

pub fn contains(new: &DailyActivity, old: &DailyActivity) -> bool {
    fn covers(a: &Value, b: &Value) -> bool {
        match (a, b) {
            (Value::Object(x), Value::Object(y)) => y
                .iter()
                .all(|(key, v)| x.get(key).is_some_and(|n| covers(n, v))),
            (Value::Number(x), Value::Number(y)) if x.is_u64() && y.is_u64() => {
                x.as_u64() >= y.as_u64()
            }
            (Value::Number(x), Value::Number(y)) => x.as_f64() >= y.as_f64(),
            _ => a == b,
        }
    }
    new == old
        || matches!((serde_json::to_value(new),serde_json::to_value(old)), (Ok(a),Ok(b)) if covers(&a,&b))
}

pub fn write(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|_| "数据目录不可用。")?;
    }
    write_existing(path, bytes)
}

/// A missing shared folder must stay missing until it is mounted again.
pub fn write_existing(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let tmp = path.with_extension(format!("{}.tmp", uuid::Uuid::new_v4()));
    let result = (|| -> std::io::Result<()> {
        let mut f = OpenOptions::new().write(true).create_new(true).open(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
        drop(f);
        if fs::read(&tmp)? != bytes {
            return Err(std::io::ErrorKind::InvalidData.into());
        }
        fs::rename(&tmp, path)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    result.map_err(|_| "写入或校验失败，请检查磁盘空间和权限。".into())
}

fn archive_name(path: &Path) -> Option<&str> {
    let y = path
        .file_name()?
        .to_str()?
        .strip_prefix("archive-")?
        .strip_suffix(".json")?;
    (y.len() == 4 && y.bytes().all(|c| c.is_ascii_digit())).then_some(y)
}

// A read error in an older year must not mask a verified hot day.
// The empty label denotes a directory-level failure, affecting every cold day.
// A missing file after a read failure is not evidence of a valid empty archive.
pub(crate) fn read_year(path: &Path, year: &str) -> Result<Days, String> {
    let bytes = fs::read(path).map_err(|_| ARCHIVE_ERROR.to_string())?;
    let records: Days = serde_json::from_slice(&bytes).map_err(|_| ARCHIVE_ERROR.to_string())?;
    validate(&records, Some(year))?;
    Ok(records)
}

pub fn load(dir: &Path) -> (Days, HashSet<String>) {
    let mut days = Days::new();
    let mut failed = HashSet::new();
    let Ok(entries) = fs::read_dir(dir) else {
        if !matches!(dir.try_exists(),Ok(false)) {failed.insert(String::new());}
        return (days, failed);
    };
    for entry in entries {
        let Ok(entry) = entry else {
            failed.insert(String::new());
            continue;
        };
        let path = entry.path();
        let Some(year) = archive_name(&path) else {
            continue;
        };
        match read_year(&path, year) {
            Ok(records) => days.extend(records),
            Err(_) => { failed.insert(year.to_owned()); }
        }
    }
    (days, failed)
}

pub fn roll(
    dir: &Path,
    data: &mut ActivityFile,
    archived: &mut Days,
    failed_years: &HashSet<String>,
    year: &str,
) -> Result<(), String> {
    let mut groups: BTreeMap<String, Days> = BTreeMap::new();
    for (day, r) in &data.days {
        if let Some(y) = day.get(..4).filter(|y| *y < year) {
            // Leave hot records intact until the existing archive is readable.
            // A known read failure must not be mistaken for a failed write.
            if failed_years.contains("") || failed_years.contains(y) { continue; }
            groups
                .entry(y.into())
                .or_default()
                .insert(day.clone(), r.clone());
        }
    }
    let err = |_| ARCHIVE_ERROR.to_string();
    for (y, entries) in groups {
        let path = dir.join(format!("archive-{y}.json"));
        let old = match fs::read(&path) {
            Ok(v) => Some(v),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => None,
            Err(_) => return Err(ARCHIVE_ERROR.into()),
        };
        let mut merged: Days = old
            .as_deref()
            .map(serde_json::from_slice)
            .transpose()
            .map_err(err)?
            .unwrap_or_default();
        validate(&merged, Some(&y))?;
        let mut changed = false;
        for (day, r) in &entries {
            if let Some(prev) = merged.get(day) {
                if contains(prev, r) {
                    continue;
                }
                if !contains(r, prev) {
                    return Err(ARCHIVE_ERROR.into());
                }
            }
            merged.insert(day.clone(), r.clone());
            changed = true;
        }
        validate(&merged, Some(&y))?;
        if changed {
            if let Some(previous) = old {
                write(&path.with_extension("json.previous"), &previous)?;
            }
            let bytes = serde_json::to_vec(&merged).map_err(err)?;
            if serde_json::from_slice::<Days>(&bytes).map_err(err)? != merged {
                return Err(ARCHIVE_ERROR.into());
            }
            write(&path, &bytes)?;
        }
        let check = fs::read(&path).map_err(|_| ARCHIVE_ERROR)?;
        if serde_json::from_slice::<Days>(&check).map_err(err)? != merged {
            return Err(ARCHIVE_ERROR.into());
        }
        let mut next = data.clone();
        next.days.retain(|day, r| entries.get(day) != Some(r));
        let hot = dir.join("activity.json");
        write(&hot, &serde_json::to_vec(&next).map_err(err)?)?;
        let check = fs::read(&hot).map_err(|_| ARCHIVE_ERROR)?;
        if serde_json::from_slice::<ActivityFile>(&check)
            .map_err(err)?
            .days
            != next.days
        {
            return Err(ARCHIVE_ERROR.into());
        }
        *data = next;
        archived.extend(merged);
    }
    Ok(())
}

pub fn replace(dir: &Path, next: &ActivityFile, clear: bool) -> Result<(), String> {
    let mut staged: Vec<(PathBuf, PathBuf)> = Vec::new();
    let result = (|| {
        for entry in fs::read_dir(dir).map_err(|_| ARCHIVE_ERROR)? {
            let path = entry.map_err(|_| ARCHIVE_ERROR)?.path();
            if archive_name(&path).is_some()
                || (path.extension().is_some_and(|s| s == "previous")
                    && archive_name(&path.with_extension("")).is_some())
                || (clear && path == dir.join("restore.rollback"))
            {
                let tmp = path.with_extension(format!("{}.staged", uuid::Uuid::new_v4()));
                fs::rename(&path, &tmp).map_err(|_| ARCHIVE_ERROR)?;
                staged.push((path, tmp));
            }
        }
        write(
            &dir.join("activity.json"),
            &serde_json::to_vec(next).map_err(|_| ARCHIVE_ERROR)?,
        )
    })();
    for (path, tmp) in staged {
        if result.is_err() {
            fs::rename(tmp, path).map_err(|_| ARCHIVE_ERROR)?;
        } else {
            let _ = fs::remove_file(tmp);
        }
    }
    result
}

/// Only our UUID-named, owned staging files. A crash can leave one behind
/// before an archive rename or a rollback replacement completes.
pub fn finish_clear(dir: &Path) -> Result<(), String> {
    for entry in fs::read_dir(dir).map_err(|_| ARCHIVE_ERROR)? {
        let path = entry.map_err(|_| ARCHIVE_ERROR)?.path();
        let Some(name) = path.file_name().and_then(|v| v.to_str()) else { continue };
        let Some(rest) = name.strip_suffix(".tmp").or_else(|| name.strip_suffix(".staged"))
            else { continue };
        let Some((owner, token)) = rest.rsplit_once('.') else { continue };
        if uuid::Uuid::parse_str(token).is_err() { continue; }
        let archive = owner.strip_suffix(".json").unwrap_or(owner);
        let ours = matches!(owner, "activity" | "restore")
            || archive.strip_prefix("archive-").is_some_and(|y|y.len()==4 && y.bytes().all(|c|c.is_ascii_digit()));
        if ours { fs::remove_file(&path).map_err(|_| ARCHIVE_ERROR)?; }
    }
    Ok(())
}
