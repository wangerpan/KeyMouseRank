// Read-only query over one revision. Only a page of summaries, a 31-day
// trend window and the explicitly selected receipts cross the webview bridge.
use super::*;
use crate::time_util::parse_day_key;
use chrono::{Datelike, Duration, NaiveDate};
use std::collections::HashSet;

pub(super) const LIMIT: u64 = 9_007_199_254_740_991;
#[derive(Deserialize)]
struct Filter {
    period: String,
    from: Option<String>,
    to: Option<String>,
    cats: Vec<u64>,
    len: u8,
    longest: bool,
    segment: usize,
}
#[derive(Default, Serialize)]
struct Totals {
    count: usize,
    seconds: f64,
    keys: u64,
    clicks: u64,
    longest: f64,
    ties: usize,
}
impl Totals {
    fn add(&mut self, r: &TaskReceipt) -> Option<()> {
        self.count += 1;
        self.seconds += r.seconds;
        self.keys += r.keys;
        self.clicks += r.left + r.middle + r.right;
        if r.seconds > self.longest {
            self.longest = r.seconds;
            self.ties = 1
        } else if r.seconds == self.longest {
            self.ties += 1
        }
        (self.keys <= LIMIT && self.clicks <= LIMIT && self.seconds <= LIMIT as f64).then_some(())
    }
}
fn date(s: &str) -> Option<NaiveDate> {
    parse_day_key(s).filter(|d| d.to_string() == s && d.year() > 0)
}
pub(super) fn valid(r: &TaskReceipt) -> bool {
    !r.id.is_empty()
        && r.kind < 8
        && r.number > 0
        && [
            r.keys, r.left, r.middle, r.right, r.pauses, r.notches, r.number,
        ]
        .iter()
        .all(|v| *v <= LIMIT)
        && r.left + r.middle + r.right <= LIMIT
        && [r.seconds, r.meters, r.scroll]
            .iter()
            .all(|v| v.is_finite() && *v >= 0. && *v <= LIMIT as f64)
}
pub(super) fn validate_history(
    rows: &[TaskReceipt],
    draft: Option<&str>,
    today: &str,
) -> Option<()> {
    let mut seen = HashSet::new();
    let mut checked = HashSet::new();
    for row in rows.iter().rev() {
        let day = row.end.as_deref()?;
        if !valid(row)
            || Some(row.id.as_str()) == draft
            || !seen.insert(&row.id)
            || row.day.as_str() > day
            || day > today
        {
            return None;
        }
        for key in [day, row.day.as_str()] {
            if checked.insert(key) {
                date(key)?;
            }
        }
    }
    Some(())
}
pub(super) fn read(
    rows: &[TaskReceipt],
    draft: Option<&str>,
    today: &str,
    q: &Value,
) -> Option<Value> {
    let f = match q.get("taskFilter").filter(|v| !v.is_null()) {
        Some(value) => serde_json::from_value::<Filter>(value.clone()).ok()?,
        None => Filter {
            period: "all".into(),
            from: None,
            to: None,
            cats: vec![],
            len: 0,
            longest: false,
            segment: 0,
        },
    };
    if f.cats.len() > 8 || f.cats.iter().any(|&k| k >= 8) || f.len > 4 {
        return None;
    }
    let now = date(today)?;
    let (lo, hi) = match f.period.as_str() {
        "all" => (
            date(
                rows.iter()
                    .filter_map(|r| r.end.as_deref())
                    .min()
                    .unwrap_or(today),
            )?,
            now,
        ),
        "today" => (now, now),
        "week" => (
            now - Duration::days(now.weekday().num_days_from_monday().into()),
            now,
        ),
        "month" => (now.with_day(1)?, now),
        "custom" => (date(f.from.as_deref()?)?, date(f.to.as_deref()?)?),
        _ => return None,
    };
    if lo > hi || hi > now {
        return None;
    }
    let (from, to) = (lo.to_string(), hi.to_string());
    let days = (hi - lo).num_days() as usize;
    let segment = f.segment.min(days / 31);
    let end = hi - Duration::days((31 * segment) as i64);
    let mut trend = BTreeMap::new();
    for i in 0..=(days - 31 * segment).min(30) {
        trend.insert(
            (end - Duration::days(i as i64)).to_string(),
            Totals::default(),
        );
    }
    validate_history(rows, draft, today)?;
    let mut list = Vec::new();
    let mut peak = 0_f64;
    for row in rows.iter().rev() {
        let day = row.end.as_deref()?;
        let band = if row.seconds < 900. {
            1
        } else if row.seconds < 1800. {
            2
        } else if row.seconds < 3600. {
            3
        } else {
            4
        };
        if day < from.as_str()
            || day > to.as_str()
            || (!f.cats.is_empty() && !f.cats.contains(&row.kind))
            || (f.len != 0 && f.len != band)
        {
            continue;
        }
        peak = peak.max(row.seconds);
        list.push(row);
    }
    if f.longest {
        list.retain(|r| r.seconds == peak)
    }
    let mut total = Totals::default();
    let mut groups: [Totals; 8] = Default::default();
    for r in &list {
        total.add(r)?;
        groups[r.kind as usize].add(r)?;
        if let Some(d) = trend.get_mut(r.end.as_deref()?) {
            d.add(r)?;
        }
    }
    let mut summary = json!(total);
    summary["from"] = json!(from);
    summary["to"] = json!(to);
    summary["segment"] = json!(segment);
    summary["segments"] = json!(days / 31 + 1);
    summary["groups"] = Value::Array(
        groups
            .iter()
            .enumerate()
            .filter(|(_, g)| g.count > 0)
            .map(|(k, g)| {
                let mut v = json!(g);
                v["k"] = json!(k);
                v
            })
            .collect(),
    );
    summary["trend"] = Value::Array(
        trend
            .into_iter()
            .map(|(d, a)| json!({"date":d,"time":a.seconds,"count":a.count}))
            .collect(),
    );
    let mut out = json!({"taskCount":rows.len(),"taskSummary":summary});
    let mut selected = Vec::new();
    if let Some(ids) = q.get("taskIds").filter(|v| !v.is_null()) {
        let ids = ids.as_array()?;
        if !(2..=4).contains(&ids.len()) {
            return None;
        }
        let mut unique = HashSet::new();
        for id in ids {
            let id = id.as_str()?;
            if !unique.insert(id) {
                return None;
            }
            selected.push(*list.iter().find(|r| r.id == id)?);
        }
        out["taskCompare"] = Value::Array(selected.iter().map(|r| r.view(true)).collect());
    }
    let mut offset = (q["offset"].as_u64().unwrap_or_default() as usize / 10)
        .min(list.len().saturating_sub(1) / 10)
        * 10;
    if let Some(raw) = q.get("receiptId").filter(|v| !v.is_null()) {
        let id = raw.as_str()?;
        let order = if selected.is_empty() {
            &list
        } else {
            &selected
        };
        let i = order.iter().position(|r| r.id == id)?;
        if selected.is_empty() {
            offset = i / 10 * 10
        }
        out["receipt"] = order[i].view(true);
        out["ticketPosition"] = json!(i);
        out["ticketTotal"] = json!(order.len());
        if i > 0 {
            out["previousTicket"] = json!(order[i - 1].id)
        }
        if i + 1 < order.len() {
            out["nextTicket"] = json!(order[i + 1].id)
        }
    }
    out["offset"] = json!(offset);
    out["tickets"] = Value::Array(
        list.iter()
            .skip(offset)
            .take(10)
            .map(|r| r.view(false))
            .collect(),
    );
    Some(out)
}
