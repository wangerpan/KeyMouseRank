use chrono::{DateTime, Datelike, Duration, FixedOffset, NaiveDate, TimeZone, Timelike, Utc};
use std::collections::{BTreeMap, HashSet};

use crate::model::{DailyActivity, WorkdayStreakStats};

pub const BEIJING_OFFSET_SECS: i32 = 8 * 3600;
pub const MINUTES_PER_SLOT: u32 = 15;
pub const SLOTS_PER_DAY: u32 = 24 * 60 / MINUTES_PER_SLOT;

pub fn beijing_offset() -> FixedOffset {
    FixedOffset::east_opt(BEIJING_OFFSET_SECS).expect("valid UTC+8 offset")
}

pub fn beijing_now() -> DateTime<FixedOffset> {
    Utc::now().with_timezone(&beijing_offset())
}

pub fn to_beijing(dt: DateTime<Utc>) -> DateTime<FixedOffset> {
    dt.with_timezone(&beijing_offset())
}

pub fn beijing_day_key(dt: DateTime<FixedOffset>) -> String {
    dt.format("%Y-%m-%d").to_string()
}

pub fn today_key() -> String {
    beijing_day_key(beijing_now())
}

pub fn parse_day_key(day: &str) -> Option<NaiveDate> {
    if day.len() != 10 {
        return None;
    }
    let bytes = day.as_bytes();
    if bytes[4] != b'-' || bytes[7] != b'-' {
        return None;
    }
    NaiveDate::parse_from_str(day, "%Y-%m-%d").ok()
}

pub fn is_valid_day_key(day: &str) -> bool {
    parse_day_key(day).is_some()
}

pub fn day_label(day: &str) -> String {
    if let Some(d) = parse_day_key(day) {
        format!("{}月{}日", d.month(), d.day())
    } else {
        day.to_string()
    }
}

pub fn recent_days(count: usize, from: NaiveDate) -> Vec<String> {
    (0..count)
        .map(|i| (from - Duration::days(i as i64)).format("%Y-%m-%d").to_string())
        .collect()
}

pub fn week_dates(anchor: NaiveDate, offset_weeks: i64) -> Vec<String> {
    let days_from_monday = anchor.weekday().num_days_from_monday() as i64;
    let monday = anchor - Duration::days(days_from_monday) + Duration::weeks(offset_weeks);
    (0..7)
        .map(|i| (monday + Duration::days(i)).format("%Y-%m-%d").to_string())
        .collect()
}

pub fn rhythm_slot(dt: DateTime<FixedOffset>) -> u32 {
    (dt.hour() * 60 + dt.minute()) / MINUTES_PER_SLOT
}

pub fn minute_stamp(dt: DateTime<FixedOffset>) -> i64 {
    dt.timestamp().div_euclid(60)
}

pub fn compute_workday_streak(
    days: &BTreeMap<String, DailyActivity>,
    today: &str,
    estimated_meters_per_point: f64,
) -> WorkdayStreakStats {
    let qualifying: HashSet<String> = days
        .iter()
        .filter_map(|(key, record)| {
            let active_mins: u64 = record
                .rhythm
                .as_ref()
                .map(|r| r.values().map(|b| b.active_minutes).sum())
                .unwrap_or(0);
            if record.presses >= 500 || active_mins >= 30 {
                Some(key.clone())
            } else {
                None
            }
        })
        .collect();

    let mut longest: u32 = 0;
    let mut run: u32 = 0;

    let sorted_keys: Vec<&String> = days.keys().filter(|k| k.as_str() <= today).collect();
    if let (Some(first_str), Some(end_date)) = (sorted_keys.first(), parse_day_key(today)) {
        if let Some(mut cursor) = parse_day_key(first_str) {
            while cursor <= end_date {
                let key = cursor.format("%Y-%m-%d").to_string();
                let wd = cursor.weekday().num_days_from_monday(); // 5=Sat, 6=Sun
                let is_weekend = wd >= 5;
                if qualifying.contains(&key) {
                    run += 1;
                    if run > longest {
                        longest = run;
                    }
                } else if !is_weekend && key.as_str() < today {
                    run = 0;
                }
                cursor += Duration::days(1);
            }
        }
    }

    let mut current: u32 = 0;
    if let Some(end_date) = parse_day_key(today) {
        let mut cursor = end_date;
        for _ in 0..400 {
            let key = cursor.format("%Y-%m-%d").to_string();
            let wd = cursor.weekday().num_days_from_monday();
            let is_weekend = wd >= 5;
            if qualifying.contains(&key) {
                current += 1;
            } else if key == today || is_weekend {
                // Exempt weekends and in-progress today
            } else {
                break;
            }
            cursor -= Duration::days(1);
        }
    }

    let weekend_bonus_days = qualifying
        .iter()
        .filter(|k| parse_day_key(k).map(|d| d.weekday().num_days_from_monday() >= 5).unwrap_or(false))
        .count() as u32;

    let best_press_day = days
        .iter()
        .filter(|(k, v)| k.as_str() <= today && v.presses > 0)
        .max_by_key(|(_, v)| v.presses)
        .map(|(k, v)| (k.clone(), v.presses));

    let best_distance_day = days
        .iter()
        .filter(|(k, _)| k.as_str() <= today)
        .map(|(k, v)| (k.clone(), v.cursor_meters(estimated_meters_per_point)))
        .filter(|(_, m)| *m > 0.0)
        .max_by(|a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal));

    WorkdayStreakStats {
        current_streak: current,
        longest_streak: longest.max(current),
        weekend_bonus_days,
        best_press_day,
        best_distance_day,
    }
}

pub fn beijing_midnight_utc_timestamp(day: NaiveDate) -> Option<i64> {
    day.and_hms_opt(0, 0, 0)
        .and_then(|naive| beijing_offset().from_local_datetime(&naive).single())
        .map(|dt| dt.timestamp())
}
