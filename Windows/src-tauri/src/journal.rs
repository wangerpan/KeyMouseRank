//! Local, read-only projections. Never touch the merged dashboard, tasks or app store.
use crate::model::DailyActivity;
use crate::storage::ActivityEngine;
use crate::time_util::{parse_day_key, today_key, SLOTS_PER_DAY};
use chrono::{Datelike, NaiveDate};
use serde_json::{json, Value};
use std::collections::BTreeMap;

const MAX_SAFE: u64 = 9_007_199_254_740_991;

fn canonical(key: &str) -> &str {
    // Only aliases already recognised by the local achievement rules.
    match key {
        "左" | "←" => "← 左",
        "右" | "→" => "→ 右",
        "上" | "↑" => "↑ 上",
        "下" | "↓" => "↓ 下",
        "\\" => "反斜杠",
        _ => key,
    }
}

#[derive(Default)]
struct Ranking<'a> {
    state: &'static str,
    keys: BTreeMap<&'a str, u64>,
    leaders: Vec<&'a str>,
}

fn ranking(d: &DailyActivity) -> Ranking<'_> {
    let unavailable = |state| Ranking {
        state,
        ..Default::default()
    };
    if d.partial {
        return unavailable("partial");
    }
    let total = d.keys.values().try_fold(0u64, |sum, v| sum.checked_add(*v));
    if total != Some(d.presses) || d.presses > MAX_SAFE {
        return unavailable("mismatch");
    }
    if d.presses == 0 {
        return unavailable("zero");
    }
    let mut keys = BTreeMap::new();
    for (key, &count) in &d.keys {
        if count > 0 && !key.trim().is_empty() && key != crate::keymap::UNKNOWN_KEY {
            *keys.entry(canonical(key)).or_insert(0u64) += count;
        }
    }
    let Some(&peak) = keys.values().max() else {
        return unavailable("unknown");
    };
    let mut leaders: Vec<_> = keys
        .iter()
        .filter_map(|(&key, &n)| (n == peak).then_some(key))
        .collect();
    leaders.sort_unstable_by(|a, b| a.encode_utf16().cmp(b.encode_utf16()));
    Ranking {
        state: "ranked",
        keys,
        leaders,
    }
}

fn local<'a>(e: &'a ActivityEngine, day: &str) -> Option<&'a DailyActivity> {
    e.data.days.get(day).or_else(|| e.archived_days.get(day))
}

// Called in-process only, after the scheduler has verified consent, visibility and pin.
pub(crate) fn yesterday(e: &ActivityEngine, today: &str) -> Vec<String> {
    if today != today_key() || !e.journal_available() {
        return vec![];
    }
    parse_day_key(today)
        .and_then(|d| d.pred_opt())
        .filter(|d| e.journal_verified(&d.to_string()))
        .and_then(|d| local(e, &d.to_string()))
        .map(|d| ranking(d).leaders.into_iter().map(str::to_owned).collect())
        .unwrap_or_default()
}

fn project(e: &ActivityEngine, date: &str, kind: &str) -> Value {
    let Some(d) = local(e, date) else {
        return Value::Null;
    };
    let rank = ranking(d);
    let mut out = json!({"status":rank.state,"keys":(d.presses <= MAX_SAFE).then_some(d.presses),
        "first":rank.leaders.first(),"ties":rank.leaders.len()});
    if kind == "anniversary" {
        out["leaders"] = json!(rank.leaders);
        return out;
    }
    let meters = d.cursor_meters(e.estimated_meters_per_point);
    if meters.is_finite() && meters >= 0. && d.distance >= 0. {
        out["meters"] = json!(meters);
    }
    if let Some(c) = &d.mouse_clicks {
        if let Some(sum) = c
            .left
            .checked_add(c.right)
            .and_then(|v| v.checked_add(c.middle_count()))
            .filter(|v| *v <= MAX_SAFE)
        {
            out["clicks"] = json!(sum);
            if kind == "detail" {
                out["buttons"] = json!(c);
            }
        }
    }
    if let Some(s) = &d.scroll {
        let notches = s.discrete_notches.unwrap_or(s.notches);
        if notches <= MAX_SAFE {
            out["notches"] = json!(notches);
        }
        if kind == "detail" {
            let meters = s.total_meters();
            if meters.is_finite() && meters >= 0. {
                out["scrollMeters"] = json!(meters);
            }
            out["continuous"] = json!(s.continuous_points.filter(|n| n.is_finite() && *n >= 0.));
        }
    }
    if kind == "detail" {
        out["leaders"] = json!(rank.leaders);
        if !rank.keys.is_empty() {
            out["counts"] = json!(rank.keys);
        }
        if let Some(slots) = &d.rhythm {
            // BTreeMap iteration is chronological. Keep the earlier bucket for ties.
            let mut rhythm = json!({});
            let mut peak = 0;
            let mut slot = 0;
            for (&i, bucket) in slots {
                if i >= SLOTS_PER_DAY || bucket.presses > d.presses || bucket.presses > MAX_SAFE {
                    continue;
                }
                rhythm[i.to_string()] = json!({"presses":bucket.presses, "activeMinutes":bucket.active_minutes.min(15)});
                if bucket.presses > peak {
                    peak = bucket.presses;
                    slot = i;
                }
            }
            out["rhythm"] = rhythm;
            if peak > 0 {
                out["peak"] = json!([slot, peak]);
            }
        }
        if !d.partial {
            let shortcuts = d
                .shortcuts
                .values()
                .try_fold(0u64, |sum, v| sum.checked_add(*v));
            if let Some(n) = shortcuts.filter(|&n| n <= MAX_SAFE) {
                out["shortcutTotal"] = json!(n);
            }
            if let Some(unlocked) = &e.data.unlocked_shortcuts {
                out["unlocked"] = json!(d
                    .shortcuts
                    .iter()
                    .filter_map(|(id, n)| (*n > 0
                        && unlocked.get(id).map(String::as_str) == Some(date))
                    .then_some(id))
                    .collect::<Vec<_>>());
            }
        }
    }
    out
}

fn read(e: &ActivityEngine, kind: &str, day: &str, history: u64) -> Result<Value, String> {
    if !e.journal_available() || history != e.history_revision {
        return Err("Unavailable".into());
    }
    let mut result =
        json!({"today":today_key(),"revision":e.privacy.revision,"history":e.history_revision});
    if kind == "check" {
        return Ok(result);
    }
    let date = parse_day_key(day)
        .filter(|d| {
            d.year() > 0 && d.to_string() == day && day <= result["today"].as_str().unwrap_or("")
        })
        .ok_or("Invalid date")?;
    match kind {
        "month" => {
            let mut days = json!({});
            let mut failed = Vec::new();
            for n in 1..=31 {
                let Some(d) = date.with_day(n) else { break };
                let key = d.to_string();
                if key.as_str() > result["today"].as_str().unwrap_or("") {
                    break;
                }
                if !e.journal_verified(&key) {
                    failed.push(key);
                    continue;
                }
                let row = project(e, &key, kind);
                if !row.is_null() {
                    days[key] = row;
                }
            }
            result["days"] = days;
            if !failed.is_empty() { result["failedDays"] = json!(failed); }
        }
        "detail" | "tile" if e.journal_verified(day) => result["row"] = project(e, day, kind),
        "anniversary" => {
            if let Some(prior) = NaiveDate::from_ymd_opt(date.year() - 1, date.month(), date.day())
                .filter(|d| d.year() > 0)
            {
                if !e.journal_verified(&prior.to_string()) {
                    return Err("Unavailable archive".into());
                }
                result["row"] = project(e, &prior.to_string(), kind);
            }
        }
        _ => return Err("Invalid request".into()),
    }
    Ok(result)
}

fn reload_year(
    engine: &std::sync::Mutex<ActivityEngine>,
    day: &str, today: &str, history: u64, revision: u64,
) -> Result<(), String> {
    let invalid = || "Unavailable".to_owned();
    let date = parse_day_key(day)
        .filter(|d| d.year() > 0 && d.to_string() == day && day <= today)
        .ok_or_else(invalid)?;
    let year = format!("{:04}", date.year());
    let path_for = |e: &ActivityEngine| {
        if today != today_key() || e.history_revision != history || e.privacy.revision != revision {
            return Err(invalid());
        }
        e.journal_retry_path(&year).ok_or_else(invalid)
    };
    let path = {
        let e = engine.lock().map_err(|_| invalid())?;
        path_for(&e)?
    };
    // Keep disk I/O and JSON validation off the input lock.
    let records = crate::history_safety::read_year(&path, &year)?;
    let mut e = engine.lock().map_err(|_| invalid())?;
    if path_for(&e)? != path { return Err(invalid()); }
    e.accept_journal_year(&year, records);
    Ok(())
}

#[tauri::command]
pub(crate) async fn journal_retry(
    app: tauri::AppHandle, window: tauri::WebviewWindow, state: tauri::State<'_, crate::AppState>,
    day: String, today: String, history: u64, revision: u64,
) -> Result<(), String> {
    if window.label() != "main" { return Err("Unavailable".into()); }
    let engine = state.engine.clone();
    tauri::async_runtime::spawn_blocking(move || reload_year(&engine, &day, &today, history, revision))
        .await.map_err(|_| "Unavailable".to_owned())??;
    crate::floating::history_changed(&app);
    Ok(())
}

#[tauri::command]
pub(crate) fn journal_read(
    window: tauri::WebviewWindow,
    state: tauri::State<'_, crate::AppState>,
    kind: String,
    day: String,
    history: u64,
) -> Result<Value, String> {
    if window.label() != "main" {
        return Err("Unavailable".into());
    }
    let e = state.engine.lock().map_err(|_| "Unavailable")?;
    read(&e, &kind, &day, history)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture(check: impl FnOnce(&mut ActivityEngine)) {
        let dir = std::env::temp_dir().join(format!("kmr-journal-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let mut e = ActivityEngine::load(&dir);
        check(&mut e);
        drop(e);
        std::fs::remove_dir_all(dir).unwrap();
    }

    fn record() -> DailyActivity {
        serde_json::from_value(json!({"presses":26,"keys":{"A":8,"B":8,"其他键":10},
            "shortcuts":{"s":1,"old":1},"rhythm":{"95":{"presses":7},"1":{"presses":7}}}))
        .unwrap()
    }

    #[test]
    fn all_shared_leaders_and_validation() {
        let cases: Value =
            serde_json::from_str(include_str!("../../../docs/v1.7.5/samples.json")).unwrap();
        for case in cases["yesterday"].as_array().unwrap() {
            let d = serde_json::from_value::<DailyActivity>(json!({
                "presses":case["total"],"keys":case["counts"],"partial":case["partial"]
            }))
            .ok();
            let local = d.as_ref().filter(|_| case["source"] == "local");
            let winners = local.map(|r| ranking(r).leaders).unwrap_or_default();
            assert_eq!(json!(winners), case["leaders"], "{}", case["case"]);
        }
        let mut d = record();
        assert_eq!(ranking(&d).leaders, vec!["A", "B"]);
        d.keys = BTreeMap::from([
            ("←".to_string(), 8),
            ("左".to_string(), 6),
            ("A".to_string(), 12),
        ]);
        assert_eq!(ranking(&d).leaders, vec!["← 左"]);
        d.keys = BTreeMap::from([("😀".to_string(), 13), ("\u{e000}".to_string(), 13)]);
        assert_eq!(ranking(&d).leaders, vec!["😀", "\u{e000}"]);
        d.keys.insert("".into(), u64::MAX);
        assert_eq!(ranking(&d).state, "mismatch");
    }

    #[test]
    fn month_is_light_and_hot_wins_no_external_data() {
        fixture(|e| {
            let old = "2024-02-29";
            e.archived_days.insert(old.into(), DailyActivity::default());
            e.data.days.insert(old.into(), record());
            e.data.unlocked_shortcuts = Some(BTreeMap::from([
                ("s".into(), old.into()),
                ("old".into(), "2023-01-01".into()),
            ]));
            let m = read(e, "month", old, 0).unwrap();
            assert_eq!(m["days"].as_object().unwrap().len(), 1);
            let cell = &m["days"][old];
            assert_eq!(cell["keys"], 26);
            assert_eq!(cell["first"], "A");
            assert_eq!(cell["ties"], 2);
            for field in [
                "counts", "leaders", "peak", "unlocked", "clicks", "notches", "apps", "tasks",
                "buttons",
            ] {
                assert!(cell.get(field).is_none(), "{field}");
            }
            let r = read(e, "detail", old, 0).unwrap();
            assert_eq!(r["row"]["peak"], json!([1, 7]));
            assert_eq!(r["row"]["unlocked"], json!(["s"]));
            assert!(read(e, "anniversary", old, 0).unwrap()["row"].is_null());
            e.data
                .days
                .get_mut(old)
                .unwrap()
                .rhythm
                .as_mut()
                .unwrap()
                .remove(&1);
            assert_eq!(
                read(e, "detail", old, 0).unwrap()["row"]["peak"],
                json!([95, 7])
            );
            let mut invalid = record();
            invalid.presses = 27;
            e.data.days.insert("2023-01-01".into(), invalid);
            let prev = read(e, "anniversary", "2024-01-01", 0).unwrap();
            assert_eq!(prev["row"]["keys"], 27);
            assert_eq!(prev["row"]["leaders"], json!([]));
            assert!(read(e, "detail", "2023-01-01", 0).unwrap()["row"]["counts"].is_null());
            assert!(read(e, "detail", "2023-02-29", 0).is_err());
            assert!(read(e, "detail", "9999-10-01", 0).is_err());
        });
    }

    #[test]
    fn journal_safe_integer_boundaries_keep_other_metrics() {
        fixture(|e| {
            for count in [MAX_SAFE, MAX_SAFE + 1, MAX_SAFE + 2, i64::MAX as u64] {
                let record = serde_json::from_value(json!({
                    "presses":count, "keys":{"A":count}, "mouseClicks":{"left":2,"right":1}
                })).unwrap();
                e.data.days.insert("2025-03-01".into(), record);
                let valid = count == MAX_SAFE;
                let expected = json!(valid.then_some(count));
                let month = read(e, "month", "2025-03-01", 0).unwrap();
                let day = &month["days"]["2025-03-01"];
                assert_eq!(day["keys"], expected);
                assert_eq!(day["clicks"], 3);
                let last = read(e, "anniversary", "2026-03-01", 0).unwrap();
                assert_eq!(last["row"]["keys"], expected);
                assert_eq!(last["row"]["leaders"], if valid { json!(["A"]) } else { json!([]) });
            }
        });
    }

    #[test]
    fn invalidation_and_concealment_reject_reads() {
        fixture(|e| {
            let today = today_key();
            let old = parse_day_key(&today)
                .unwrap()
                .pred_opt()
                .unwrap()
                .to_string();
            e.archived_days.insert(old.clone(), record());
            assert_eq!(yesterday(e, &today), vec!["A", "B"]);
            assert!(yesterday(e, &old).is_empty());
            e.history_revision += 1;
            assert!(read(e, "detail", &old, 0).is_err());
            e.privacy.hidden = true;
            assert!(yesterday(e, &today).is_empty());
            assert!(read(e, "month", &old, 1).is_err());
            e.privacy.hidden = false;
            e.session_locked = true;
            assert!(yesterday(e, &today).is_empty());
            e.session_locked = false;
            e.archived_days.clear();
            assert!(yesterday(e, &today).is_empty());
            e.storage_warning = Some("fixture".into());
            assert!(read(e, "month", &old, 1).is_err());
        });
    }

    #[test]
    fn retry_only_reloads_one_verified_year_and_preserves_hot_data() {
        let dir = std::env::temp_dir().join(format!("kmr-retry-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("archive-2022.json");
        let other = dir.join("archive-2021.json");
        for path in [&file, &other] { std::fs::write(path, b"bad").unwrap(); }
        let hot = serde_json::to_vec(&json!({"days":{"2022-01-08":record()}})).unwrap();
        std::fs::write(dir.join("activity.json"), &hot).unwrap();
        let e = ActivityEngine::load(&dir);
        let mut settings = ActivityEngine::load(&dir);
        let rev = e.privacy.revision;
        let month = read(&e, "month", "2022-01-01", 0).unwrap();
        assert_eq!(month["days"]["2022-01-08"]["keys"], 26);
        assert_eq!(month["failedDays"].as_array().unwrap().len(), 30);
        let engine = std::sync::Mutex::new(e);
        let retry = |h,r| reload_year(&engine, "2022-01-01", &today_key(), h, r);
        assert!(retry(0, rev).is_err());
        std::fs::remove_file(&file).unwrap();
        assert!(retry(0, rev).is_err());
        std::fs::write(&file, br#"{"2021-01-02":{"presses":33}}"#).unwrap();
        assert!(retry(0, rev).is_err());
        let repaired = br#"{"2022-01-08":{"presses":12},"2022-01-09":{"presses":33}}"#;
        std::fs::write(&file, repaired).unwrap();
        assert!(retry(1, rev).is_err());
        assert!(retry(0, rev + 1).is_err());
        engine.lock().unwrap().session_locked = true;
        assert!(retry(0, rev).is_err());
        engine.lock().unwrap().session_locked = false;
        retry(0, rev).unwrap();
        assert!(retry(0, rev).is_err());
        let e = engine.lock().unwrap();
        assert!(read(&e, "month", "2022-01-01", 0).is_err());
        let month = read(&e, "month", "2022-01-01", 1).unwrap();
        assert!(month.get("failedDays").is_none());
        assert_eq!(month["days"]["2022-01-08"]["keys"], 26);
        assert_eq!(month["days"]["2022-01-09"]["keys"], 33);
        assert!(read(&e, "detail", "2021-01-08", 1).is_err());
        // Settings can retry both years at once. Keep the repaired data even
        // when the other year still prevents a full recovery.
        assert!(settings.retry_archive().is_err());
        let month = read(&settings, "month", "2022-01-01", 1).unwrap();
        assert_eq!(month["days"]["2022-01-08"]["keys"], 26);
        assert_eq!(month["days"]["2022-01-09"]["keys"], 33);
        assert!(read(&settings, "detail", "2021-01-08", 1).is_err());
        assert_eq!(std::fs::read(dir.join("activity.json")).unwrap(), hot);
        assert_eq!(std::fs::read(&file).unwrap(), repaired);
        assert_eq!(std::fs::read(&other).unwrap(), b"bad");
        drop(e);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn broken_prior_year_is_not_an_empty_day_or_a_global_outage() {
        let dir = std::env::temp_dir().join(format!("kmr-prior-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("archive-2022.json");
        std::fs::write(&file, b"bad").unwrap();
        let mut e = ActivityEngine::load(&dir);
        e.data.days.insert("2023-01-01".into(), record());
        assert_eq!(
            read(&e, "detail", "2023-01-01", 0).unwrap()["row"]["keys"],
            26
        );
        assert!(read(&e, "anniversary", "2023-01-01", 0).is_err());
        assert_eq!(read(&e, "month", "2022-01-01", 0).unwrap()["failedDays"].as_array().unwrap().len(), 31);
        assert!(e.weekly_read(&Value::Null).is_err());
        std::fs::write(&file, b"{}").unwrap();
        e.retry_archive().unwrap();
        assert!(
            read(&e, "anniversary", "2023-01-01", e.history_revision).unwrap()["row"].is_null()
        );
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn bounded_read_cost() {
        fixture(|e| {
            let day = NaiveDate::from_ymd_opt(2025, 12, 31).unwrap();
            let d = DailyActivity {
                presses: 104,
                keys: (0..104).map(|n| (format!("K{n}"), 1)).collect(),
                ..Default::default()
            };
            for i in 0..3650 {
                e.archived_days
                    .insert((day - chrono::Duration::days(i)).to_string(), d.clone());
            }
            let mut times = Vec::new();
            let mut bytes = 0;
            for _ in 0..60 {
                let start = std::time::Instant::now();
                let m = read(e, "month", "2025-12-31", 0).unwrap();
                bytes = serde_json::to_vec(&m).unwrap().len();
                times.push(start.elapsed().as_micros());
                assert_eq!(m["days"].as_object().unwrap().len(), 31);
            }
            times.sort();
            eprintln!(
                "3650 days, 104 keys, 31 summaries: {bytes} bytes, P50 {} us, P95 {} us",
                times[29], times[56]
            );
            assert!(bytes < 8192);
        });
    }
}
