// Fixtures use only synthetic identities and an isolated in-memory ledger.
// Never start the desktop listener or touch Credential Manager in tests.
use super::*;
use crate::storage::ActivityEngine;
use crate::time_util::{beijing_day_key, beijing_offset};
use chrono::TimeZone;
fn fake(k: &str) -> Identity {
    Identity {
        install: format!("install-{k}"),
        evidence: format!("verified-{k}"),
        name: format!("Fixture {k}"),
    }
}
fn at(t: i64) -> String {
    beijing_day_key(beijing_offset().timestamp_opt(t, 0).unwrap())
}
fn edit(p: &mut Privacy, mut q: Value) -> Result<Value, String> {
    q["confirmed"] = json!(true);
    q["revision"] = json!(p.revision);
    p.command(&q)
}
fn enable(p: &mut Privacy, duration: bool) {
    edit(p, json!({"action":"enable","duration":duration})).unwrap();
}
fn route(p: &mut Privacy, f: &str, r: &str, t: i64) -> bool {
    p.route(Some(fake(f)), Some(fake(r)), t, &at(t))
}
fn grant(p: &mut Privacy, k: &str, short: bool) {
    let id = p.data.find(&fake(k)).unwrap().to_owned();
    edit(
        p,
        json!({"action":"rule","mode":3,"id":id,"detail":true,"short":short}),
    )
    .unwrap();
}

#[test]
fn off_does_not_resolve_or_index_unseen_software() {
    let mut p = Privacy::load(true, true);
    assert!(!p.needs_identity());
    assert!(route(&mut p, "A", "A", 0));
    p.key(&at(0), "A", None);
    assert!(p.data.apps.is_empty());
    let pick = p.candidate(fake("Protected"));
    assert!(p.data.apps.is_empty());
    edit(&mut p, json!({"action":"exclude","id":pick["id"]})).unwrap();
    assert!(!route(&mut p, "Protected", "A", 2));
    assert!(!route(&mut p, "A", "Protected", 2));
    assert!(!p.route(Some(fake("A")), None, 2, &at(2)));
    assert!(route(&mut p, "A", "B", 3));
    p.click(&at(3), MouseButton::Left);
    assert_eq!(p.data.apps.len(), 1);
    assert!(p.data.apps.values().all(|a| a.rows.is_empty()));
}
#[test]
fn permissions_independent_and_uncertain_launch_requires_reconsent() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    assert!(route(&mut p, "A", "A", 0));
    let d = at(0);
    p.key(&d, "A", Some("win:ctrl:A"));
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    assert!(p.data.apps[&k].rows[&d].key_counts.is_empty());
    grant(&mut p, "A", true);
    assert!(route(&mut p, "A", "A", 1));
    p.key(&d, "A", Some("win:ctrl:A"));
    edit(&mut p, json!({"action":"globalShort","value":false})).unwrap();
    edit(&mut p, json!({"action":"globalShort","value":true})).unwrap();
    assert!(route(&mut p, "A", "A", 2));
    p.key(&d, "A", Some("win:ctrl:A"));
    let row = &p.data.apps[&k].rows[&d];
    assert_eq!(
        (row.keys, row.key_counts["A"], row.covered),
        (3, 2, Some(1))
    );
    p.data.uncertain();
    assert!(p.blocked());
    assert!(!p.settings().1);
    edit(&mut p, json!({"action":"restore"})).unwrap();
    assert!(!p.settings().1);
    assert!(!p.data.enabled);
    assert_eq!(p.data.apps[&k].mode, 2);
    let revision = p.revision;
    assert!(p
        .command(&json!({"action":"globalShort","revision":revision,"value":true}))
        .is_err());
    edit(&mut p, json!({"action":"globalShort","value":true})).unwrap();
    assert!(p.settings().1);
}
#[test]
fn foreground_minutes_are_clipped_background_clicks_never_credit_time() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    for t in 0..=15 {
        assert!(route(&mut p, "A", "A", t));
        if t == 7 {
            p.key(&at(t), "A", None)
        }
    }
    edit(&mut p, json!({"action":"appPause","value":true})).unwrap();
    assert!(!p.needs_identity());
    edit(&mut p, json!({"action":"appPause","value":false})).unwrap();
    for t in 25..=40 {
        assert!(route(&mut p, "A", "B", t));
        if t == 28 {
            p.click(&at(t), MouseButton::Right);
        }
    }
    let a = &p.data.apps[p.data.find(&fake("A")).unwrap()].rows[&at(0)];
    let b = &p.data.apps[p.data.find(&fake("B")).unwrap()].rows[&at(0)];
    assert_eq!((a.focus, a.active), (Some(30), Some(15)));
    assert_eq!((b.focus, b.active, b.right), (None, None, 1));
    for t in 57598..57604 {
        assert!(route(&mut p, "A", "A", t));
        if t == 57598 {
            p.key(&at(t), "A", None)
        }
    }
    let a = &p.data.apps[p.data.find(&fake("A")).unwrap()];
    assert_eq!(a.rows[&at(0)].active, Some(17));
    assert_eq!(a.rows[&at(57600)].active, Some(0));
}
#[test]
fn scoped_deletion_revalidates_content_and_does_not_expand() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    let d = at(0);
    assert!(route(&mut p, "A", "A", 0));
    p.key(&d, "A", None);
    grant(&mut p, "A", true);
    assert!(route(&mut p, "A", "A", 2));
    p.key(&d, "A", Some("win:ctrl:A"));
    let id = p.data.find(&fake("A")).unwrap().to_owned();
    let recent = p.snapshot(
        &json!({"page":"detail","detailId":id,"currentDay":true}),
        false,
        false,
    );
    assert_eq!(recent["apps"][0]["recordCount"], 1);
    assert_eq!(recent["apps"][0]["rows"], json!([]));
    let mut q = json!({"action":"preview","from":d,"to":d,"id":id,"type":"keys"});
    let proof = edit(&mut p, q.clone()).unwrap();
    q["action"] = json!("delete");
    q["token"] = proof["preview"]["token"].clone();
    p.key(&d, "A", None);
    assert!(edit(&mut p, q.clone()).is_err());
    q["action"] = json!("preview");
    let second = edit(&mut p, q.clone()).unwrap();
    q["token"] = second["preview"]["token"].clone();
    q["action"] = json!("delete");
    assert!(route(&mut p, "B", "B", 3));
    p.key(&d, "B", None);
    edit(&mut p, q.clone()).unwrap();
    let r = &p.data.apps[&id].rows[&d];
    assert!(r.key_counts.is_empty() && r.shortcuts.is_empty() && r.covered.is_none());
    assert_eq!(r.keys, 3);
    assert!(edit(&mut p, q).is_err());
    assert_eq!(p.data.apps.len(), 2);
}
#[test]
fn hidden_and_home_responses_are_minimized() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    let now = beijing_now().timestamp();
    assert!(route(&mut p, "A", "A", now));
    p.key(&today_key(), "A", None);
    grant(&mut p, "A", true);
    assert!(route(&mut p, "A", "A", now));
    p.key(&today_key(), "A", None);
    let yesterday = beijing_day_key(beijing_now() - chrono::Duration::days(1));
    p.data.apps.values_mut().next().unwrap().rows.insert(yesterday, Row::default());
    let home = p.snapshot(&json!({"page":"home"}), false, false);
    assert_eq!(home["apps"][0]["rows"].as_array().unwrap().len(), 1);
    assert_eq!(home["apps"][0]["rows"][0]["date"], today_key());
    assert_eq!(home["apps"][0]["id"], p.snapshot(&json!({"page":"home"}), false, false)["apps"][0]["id"]);
    let text = home.to_string();
    assert!(!text.contains("Fixture") && !text.contains("verified") && !text.contains("keyCounts"));
    let detail = p.snapshot(
        &json!({"page":"detail","detailId":home["apps"][0]["id"],"currentDay":true}),
        false,
        false,
    );
    assert_eq!(detail["apps"][0]["rows"][0]["keyCounts"]["A"], 1);
    p.command(&json!({"action":"hide"})).unwrap();
    let locked = p.snapshot(&json!({"page":"access"}), false, false);
    assert_eq!(locked["apps"], json!([]));
    p.command(&json!({"action":"showPause","value":true}))
        .unwrap();
    assert!(p.blocked());
    p.command(&json!({"action":"pause","minutes":15})).unwrap();
    p.command(&json!({"action":"endShow"})).unwrap();
    assert!(p.blocked());
    assert!(p.expire(now + 901));
    assert!(!p.blocked());
}
#[test]
fn stale_and_missing_confirmations_fail_closed() {
    let mut p = Privacy::load(true, true);
    let r = p.revision;
    assert!(p
        .command(&json!({"action":"enable","revision":r,"duration":true}))
        .is_err());
    p.command(&json!({"action":"sensitive","value":true}))
        .unwrap();
    assert!(!route(&mut p, "A", "B", 0));
    p.command(&json!({"action":"sensitive","value":false}))
        .unwrap();
    assert!(p
        .command(&json!({"action":"enable","revision":r,"duration":true,"confirmed":true}))
        .is_err());
    enable(&mut p, false);
    let picked = p.candidate(fake("X"));
    edit(&mut p, json!({"action":"exclude","id":picked["id"]})).unwrap();
    let k = p.data.find(&fake("X")).unwrap().to_owned();
    assert!(edit(
        &mut p,
        json!({"action":"rule","id":k,"mode":3,"detail":true})
    )
    .is_err());
    let mut other = fake("X");
    other.evidence = "new".into();
    assert!(!p.route(Some(other), Some(fake("Y")), 0, &at(0)));
    assert_eq!(p.fault(false), "identity");
    assert!(edit(&mut p, json!({"action":"restore"})).is_err());
    edit(
        &mut p,
        json!({"action":"resolve","id":k,"choice":"protect"}),
    )
    .unwrap();
    assert!(p.blocked());
    edit(&mut p, json!({"action":"restore"})).unwrap();
    assert!(!p.blocked());
    edit(&mut p, json!({"action":"reset"})).unwrap();
    assert!(p.blocked() && p.data.apps.is_empty());
    assert!(p.collect(true).is_err());
    assert!(edit(&mut p, json!({"action":"enable","duration":false,"excludeIds":[]})).is_err());
    assert!(edit(&mut p, json!({"action":"globalShort","value":true})).is_err());
    edit(&mut p, json!({"action":"restore"})).unwrap();
    assert!(!p.data.enabled);
    edit(&mut p, json!({"action":"enable","duration":false,"excludeIds":[]})).unwrap();
    assert!(p.data.enabled);
}
#[test]
fn permission_log_uses_fixed_categories_and_batch_changes() {
    let mut p = Privacy::load(true, true);
    edit(&mut p, json!({"action":"logging","value":true})).unwrap();
    let a = p.candidate(fake("A"));
    let b = p.candidate(fake("B"));
    edit(
        &mut p,
        json!({"action":"enable","duration":true,"excludeIds":[a["id"],b["id"]]}),
    )
    .unwrap();
    edit(&mut p, json!({"action":"compact","value":true})).unwrap();
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    edit(&mut p, json!({"action":"exclude","id":k})).unwrap();
    edit(
        &mut p,
        json!({"action":"rule","id":k,"mode":3,"short":false,"detail":true,"release":true}),
    )
    .unwrap();
    let log = &p.data.changes[&today_key()];
    assert_eq!(
        json!(log),
        json!({"enable":1,"exclude":1,"release":1,"rule":1})
    );
}
#[test]
fn synthetic_application_aggregates_never_enter_existing_outputs() {
    let dir = std::env::temp_dir().join(format!("kmr-privacy-{}", id()));
    let mut e = ActivityEngine::load(&dir);
    e.set_collect_activity(true);
    enable(&mut e.privacy, false);
    let now = beijing_now();
    assert!(route(
        &mut e.privacy,
        "SecretSynthetic",
        "SecretSynthetic",
        now.timestamp()
    ));
    e.record_key_at(now, 0x41, false, false, false, false, false);
    e.record_click_at(now, MouseButton::Left);
    e.record_scroll_at(now, 120, false);
    e.save();
    assert_eq!(e.privacy.data.apps.len(), 1);
    let outputs = [
        e.export_backup_json().unwrap(),
        e.export_summary_csv(),
        std::fs::read_to_string(dir.join("activity.json")).unwrap(),
        std::fs::read_to_string(dir.join("settings.json")).unwrap(),
    ];
    for text in outputs {
        assert!(!text.contains("SecretSynthetic"));
    }
    e.clear_local_history().unwrap();
    assert!(e.privacy.data.apps.is_empty() && e.privacy.data.enabled);
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn passive_observation_checks_exclusion_identity_before_creating_a_row() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    let picked = p.candidate(fake("Protected"));
    edit(&mut p, json!({"action":"exclude","id":picked["id"]})).unwrap();
    let mut replacement = fake("Protected");
    replacement.evidence = "new-version".into();
    p.sample(Some(&replacement), 1, &at(1));
    p.sample(Some(&replacement), 2, &at(2));
    assert!(p.blocked());
    assert_eq!(p.fault(false), "identity");
    assert_eq!(p.data.apps.len(), 1);
    assert!(p.data.apps.values().all(|a| a.rows.is_empty()));
}
#[test]
fn atomic_scope_receipt_and_staged_copy_cleanup() {
    let dir = std::env::temp_dir().join(format!("kmr-wipe-{}", id()));
    let mut e = ActivityEngine::load(&dir);
    e.set_collect_activity(true);
    e.set_active_groups(["unit".into()].into(), ["unit".into()].into());
    enable(&mut e.privacy, true);
    let now = beijing_now();
    assert!(route(&mut e.privacy, "A", "A", now.timestamp()));
    e.record_key_at(now, 0x41, false, false, false, false, false);
    let staged = dir.join(format!("archive-2020.{}.staged", id()));
    let unrelated = dir.join("unrelated.staged");
    std::fs::write(&staged, b"fixture").unwrap();
    std::fs::write(&unrelated, b"fixture").unwrap();
    e.start_clear(false).unwrap();
    assert!(e.start_clear(true).is_err());
    assert!(e.privacy.blocked());
    e.complete_clear().unwrap();
    assert!(!staged.exists() && unrelated.exists());
    assert!(e.privacy.data.enabled && !e.privacy.data.duration);
    assert!(!e.scores_for("unit").is_empty());
    assert!(!e.challenge_scores_for("unit").is_empty());
    let receipt = e.privacy.snapshot(&json!({}), false, false)["wipeReceipt"].clone();
    e.start_clear(true).unwrap();
    assert!(!e.privacy.can_send());
    e.complete_clear().unwrap();
    assert!(e.scores_for("unit").is_empty());
    assert!(e.challenge_scores_for("unit").is_empty());
    let newer = e.privacy.snapshot(&json!({}), false, false)["wipeReceipt"].clone();
    assert_ne!(receipt, newer);
    e.privacy
        .command(&json!({"action":"wipeAck","token":receipt}))
        .unwrap();
    assert_eq!(
        e.privacy.snapshot(&json!({}), false, false)["wipeReceipt"],
        newer
    );
    e.privacy
        .command(&json!({"action":"wipeAck","token":newer}))
        .unwrap();
    assert!(e.privacy.data.wipe_receipt.is_none());
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn global_only_and_revoked_apps_retain_history_without_new_rows() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    assert!(route(&mut p, "A", "A", 1));
    p.key(&at(1), "A", None);
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    edit(
        &mut p,
        json!({"action":"rule","id":k,"mode":1,"short":false}),
    )
    .unwrap();
    assert!(route(&mut p, "A", "A", 2));
    p.key(&at(1), "B", None);
    assert_eq!(p.data.apps[&k].rows[&at(1)].keys, 1);
    edit(&mut p, json!({"action":"disable","clear":false})).unwrap();
    assert!(!p.needs_identity());
    let history = p.snapshot(&json!({"page":"apps"}), false, false);
    assert_eq!(history["apps"][0]["mode"], 1);
    assert_eq!(history["apps"][0]["rows"][0]["keys"], 1);
    assert_eq!(history["apps"][0]["rows"][0]["hasKeys"], false);
}
#[test]
fn failed_storage_revokes_permissions_even_on_old_valid_payload() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    assert!(route(&mut p, "A", "A", 1));
    p.key(&at(1), "A", None);
    grant(&mut p, "A", true);
    p.failed();
    assert!(p.blocked());
    assert!(!p.needs_identity() && !p.can_send() && !p.settings().1);
    assert!(p.collect(true).is_err());
    assert!(edit(&mut p, json!({"action":"restore"})).is_err());
    let s = p.snapshot(&json!({"page":"apps"}), false, false);
    assert_eq!(s["fault"], "storage");
    assert!(s.get("rowCount").is_none() && s["apps"] == json!([]));
}

#[test]
fn reopening_does_not_restore_combinations_or_cancel_an_independent_pause() {
    let mut p = Privacy::load(true, true);
    edit(&mut p, json!({"action":"hotkey","value":false})).unwrap();
    p.command(&json!({"action":"pause","minutes":60})).unwrap();
    let until = p.data.paused_until.unwrap();
    // Simulate an interrupted process with an authenticated but older document.
    let saved = serde_json::to_vec(&p.data).unwrap();
    let mut reopened: Ledger = serde_json::from_slice(&saved).unwrap();
    reopened.uncertain();
    p.data = reopened;
    assert!(!p.hotkey() && !p.settings().1);
    edit(&mut p, json!({"action":"restore","globalShort":true})).unwrap();
    assert!(!p.settings().1 && p.blocked());
    assert!(!p.expire(until - 1));
    assert!(p.expire(until));
    assert!(!p.blocked() && !p.settings().1);
    p.command(&json!({"action":"pause","minutes":0})).unwrap();
    p.command(&json!({"action":"hide"})).unwrap();
    p.command(&json!({"action":"showPause","value":true}))
        .unwrap();
    p.command(&json!({"action":"endShow"})).unwrap();
    assert!(p.blocked());
}

#[test]
fn five_year_history_is_paged_and_verified_by_month() {
    let mut data = Ledger::initial(false, false);
    let ids: Vec<_> = (0..200)
        .map(|i| data.ensure(&fake(&format!("app{i}"))))
        .collect();
    for day in 0..1826 {
        let date = at((day + 20000) * 86400);
        let app = data.apps.get_mut(&ids[day as usize % ids.len()]).unwrap();
        app.rows.insert(
            date,
            Row {
                keys: day as u64 + 1,
                ..Row::default()
            },
        );
    }
    let mut files = Map::new();
    data.pack("2031-01", |_, id, rows| {
        let bytes = serde_json::to_vec(rows).unwrap();
        let size = bytes.len();
        files.insert(id.to_owned(), bytes);
        Ok(size as u64)
    })
    .unwrap();
    let bytes = serde_json::to_vec(&data).unwrap();
    let mut opened: Ledger = serde_json::from_slice(&bytes).unwrap();
    opened.verify().unwrap();
    opened.prune();
    assert!(opened.archives.len() >= 60);
    assert_eq!(opened.apps.len(), 200);
    assert!(opened.apps.values().all(|a| a.rows.is_empty()));
    assert_eq!(opened.historical_counts().values().sum::<usize>(), 1826);
    let month = opened.archives.keys().next().unwrap().clone();
    let count = opened.archives[&month].counts.values().sum::<usize>();
    opened
        .pack("2031-01", |_, _, _| panic!("Unexpected rewrite"))
        .unwrap();
    let mut reads = 0;
    opened
        .expand(&month, &month, None, |_, part| {
            reads += 1;
            Ok(serde_json::from_slice(&files[&part.id]).unwrap())
        })
        .unwrap();
    assert_eq!(reads, 1);
    assert_eq!(
        opened.apps.values().map(|a| a.rows.len()).sum::<usize>(),
        count
    );
    assert!(opened
        .clone()
        .expand("", "9999-12", None, |_, _| Ok(Map::new()))
        .is_err());
    for a in opened.apps.values_mut() {
        a.rows.clear();
    }
    opened
        .expand("", "9999-12", None, |_, p| {
            Ok(serde_json::from_slice(&files[&p.id]).unwrap())
        })
        .unwrap();
    assert_eq!(
        opened.apps.values().map(|a| a.rows.len()).sum::<usize>(),
        1826 - count
    );
    assert!(opened.archives.is_empty());
}

fn isolated_engine() -> (ActivityEngine, std::path::PathBuf) {
    let dir = std::env::temp_dir().join(format!("kmr-r42-{}", id()));
    let mut e = ActivityEngine::load(&dir);
    e.set_collect_activity(true);
    e.set_active_groups(["unit".into()].into(), ["unit".into()].into());
    (e, dir)
}
fn observe(p: &mut Privacy, who: &str, start: i64, end: i64) {
    for t in start..=end {
        p.sample(Some(&fake(who)), t, &at(t));
    }
}
fn exclude(p: &mut Privacy, who: &str) -> String {
    let x = p.candidate(fake(who));
    edit(p, json!({"action":"exclude","id":x["id"]})).unwrap();
    p.data.find(&fake(who)).unwrap().into()
}
fn preview(p: &mut Privacy, id: &str, from: &str, to: &str, kind: &str, n: u64) -> Value {
    let mut q = json!({"action":"preview","id":id,"from":from,"to":to,"type":kind});
    let proof = edit(p, q.clone()).unwrap();
    assert_eq!(proof["preview"]["count"], n);
    q["action"] = json!("delete");
    q["token"] = proof["preview"]["token"].clone();
    q
}
fn fixture_182() -> (Privacy, String) {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    let mut result = String::new();
    for (index, count) in [35, 25, 25, 25, 24, 24, 24].into_iter().enumerate() {
        let k = p.data.ensure(&fake(&format!("ide-{index}")));
        if index == 0 {
            result = k.clone();
        }
        let app = p.data.apps.get_mut(&k).unwrap();
        for delta in 0..count {
            let date = beijing_day_key(beijing_now() - chrono::Duration::days(delta));
            app.rows.insert(
                date,
                Row {
                    keys: 3,
                    key_counts: Map::from([("A".to_owned(), 2)]),
                    shortcuts: Map::from([("Ctrl+A".to_owned(), 1)]),
                    covered: Some(1),
                    ..Default::default()
                },
            );
        }
    }
    let vault = p.vault.as_mut().unwrap();
    p.data
        .pack(&today_key()[..7], |_, id, rows| {
            vault.parts.insert(id.into(), rows.clone());
            Ok(128)
        })
        .unwrap();
    p.data.verify().unwrap();
    (p, result)
}

#[test]
fn comparison_marks_existing_days_partial_without_counting_unknown_targets() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    for delta in [1, 2] {
        let now = beijing_now().timestamp() + delta * 86400;
        let day = at(now);
        assert!(route(&mut p, "test", "test", now));
        p.key(&day, "A", None);
        assert!(!p.data.apps.values().next().unwrap().rows[&day].partial);
        for _ in 0..10 {
            let front = (delta == 2).then(|| fake("test"));
            assert!(p.route(front, None, now, &day));
            p.key(&day, "A", None);
        }
        assert_eq!(p.data.apps.len(), 1);
        let row = &p.data.apps.values().next().unwrap().rows[&day];
        assert!(row.partial);
        assert_eq!(row.keys, 1);
    }
}

#[test]
fn comparison_is_bounded_aggregate_only_and_fail_closed() {
    let (mut p, k) = fixture_182();
    exclude(&mut p, "Private");
    let day = |d| beijing_day_key(beijing_now() - chrono::Duration::days(d));
    let req = json!({"action":"read","page":"compare","compareIds":[k],
                     "rangeStart":day(365),"rangeEnd":today_key()});
    let rev = p.revision;
    let snap = p.snapshot(&req, false, false);
    let apps = snap["apps"].as_array().unwrap();
    assert_eq!(apps.len(), 7);
    for app in apps {
        assert_eq!(app.as_object().unwrap().len(), 4);
        let rows = app["rows"].as_array().unwrap();
        if app["id"] == k {
            assert_eq!(rows.len(), 35);
            assert!(rows.iter().all(|r| r["keys"] == 3 && r.as_object().unwrap().len() == 9
                && r.get("keyCounts").is_none() && r.get("shortcuts").is_none() && r.get("focus").is_none()));
        } else {
            assert!(rows.is_empty());
        }
    }
    assert_eq!(p.revision, rev);
    for (field, value) in [
        ("compareIds", json!([k,k])), ("compareIds", json!([k,"b","c","d","e"])),
        ("compareIds", json!(null)), ("currentDay", json!(true)), ("action", json!("other")),
        ("rangeStart", json!(day(366))), ("rangeEnd", json!(day(-1))),
        ("rangeStart", json!("2024-02-30")), ("rangeEnd", json!(null)),
    ] {
        let mut bad = req.clone();
        bad[field] = value;
        assert_eq!(p.snapshot(&bad, false, false)["apps"], json!([]));
    }
    p.data.recovery = true;
    assert_eq!(p.snapshot(&req, false, false)["apps"], json!([]));
    p.data.recovery = false;
    p.vault.as_mut().unwrap().parts.clear();
    let mut catalog = req.clone();
    catalog["compareIds"] = json!([]);
    let list = p.snapshot(&catalog, false, false);
    assert_eq!(list["apps"].as_array().unwrap().len(), 7);
    assert!(list["apps"].as_array().unwrap().iter().all(|a| a["rows"] == json!([])));
    let mut current = req.clone();
    current["rangeStart"] = json!(today_key());
    assert_eq!(p.snapshot(&current, false, false)["fault"], "");
    assert_eq!(p.snapshot(&req, false, false)["fault"], "storage");
}

#[test]
fn t02_t36_first_event_and_cancelled_candidate() {
    let mut p = Privacy::load(true, true);
    let cancelled = p.candidate(fake("X"));
    p.command(&json!({"action":"cancelPick"})).unwrap();
    assert!(!p.needs_identity() && p.data.apps.is_empty());
    assert!(edit(
        &mut p,
        json!({"action":"enable","excludeIds":[cancelled["id"]],"duration":false})
    )
    .is_err());
    let next = p.candidate(fake("X"));
    edit(
        &mut p,
        json!({"action":"enable","excludeIds":[next["id"]],"duration":false}),
    )
    .unwrap();
    assert!(!route(&mut p, "X", "X", 0));
    observe(&mut p, "A", 1, 601);
    assert!(p.data.find(&fake("A")).is_none());
    assert_eq!(p.snapshot(&json!({}), false, false)["detailCount"], 0);
    edit(&mut p, json!({"action":"disable","clear":false})).unwrap();
    exclude(&mut p, "Y");
    assert!(!route(&mut p, "Y", "Y", 602));
    assert!(p.data.apps.values().all(|a| a.rows.is_empty()));
}

#[test]
fn t03_t04_t21_t34_exact_partial_coverage_and_two_grants() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    assert!(route(&mut p, "A", "A", 1));
    for _ in 0..100 {
        p.key(&at(1), "A", None);
    }
    grant(&mut p, "A", false);
    assert!(route(&mut p, "A", "A", 2));
    for _ in 0..10 {
        p.key(&at(2), "C", Some("win:ctrl:C"));
    }
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    assert!(p.data.apps[&k].rows[&at(2)].covered.is_none());
    grant(&mut p, "A", true);
    assert!(route(&mut p, "A", "A", 3));
    for n in 0..10 {
        p.key(&at(3), "C", (n < 4).then_some("win:ctrl:C"));
    }
    assert!(route(&mut p, "B", "B", 4));
    p.click(&at(4), MouseButton::Right);
    grant(&mut p, "B", true);
    let s = p.snapshot(&json!({}), true, false);
    assert_eq!(s["shortcutCount"], 2);
    assert!(p
        .command(&json!({"action":"globalShort","revision":p.revision,"value":true}))
        .is_err());
    assert_eq!(p.snapshot(&json!({}), true, false)["shortcutCount"], 2);
    edit(&mut p, json!({"action":"globalShort","value":false})).unwrap();
    edit(&mut p, json!({"action":"globalShort","value":true})).unwrap();
    let s = p.snapshot(&json!({}), false, false);
    assert_eq!(
        (s["shortcutCount"].as_u64(), s["detailCount"].as_u64()),
        (Some(0), Some(2))
    );
    edit(
        &mut p,
        json!({"action":"rule","id":k,"mode":2,"short":false}),
    )
    .unwrap();
    assert!(route(&mut p, "A", "A", 5));
    for _ in 0..5 {
        p.key(&at(5), "C", Some("win:ctrl:C"));
    }
    let row = &p.data.apps[&k].rows[&at(5)];
    assert_eq!(
        (
            row.keys,
            row.key_counts["C"],
            row.covered,
            row.shortcuts["Ctrl+C"]
        ),
        (125, 20, Some(10), 4)
    );
    for page in ["apps", "local", "access", "home"] {
        let out = p
            .snapshot(&json!({"page":page,"detailId":k}), false, false)
            .to_string();
        assert!(!out.contains("keyCounts") && !out.contains("shortcuts"));
    }
}
#[test]
fn t05_t46_gate_precedes_global_groups_and_app_metrics() {
    let (mut e, dir) = isolated_engine();
    enable(&mut e.privacy, true);
    let now = beijing_now();
    let day = beijing_day_key(now);
    for mode in 0..4 {
        let name = format!("app{mode}");
        let k = exclude(&mut e.privacy, &name);
        if mode > 0 {
            edit(&mut e.privacy,json!({"action":"rule","id":k,"release":true,"mode":mode,"short":false,"detail":true,"star":true})).unwrap();
        }
        for _ in 0..10 {
            if route(&mut e.privacy, &name, &name, now.timestamp()) {
                e.record_key_at(now, 0x41, false, false, false, false, false);
            }
        }
        let r = e.privacy.data.apps[&k].rows.get(&day);
        assert_eq!(r.map(|r| r.keys), (mode >= 2).then_some(10));
        assert_eq!(
            r.and_then(|r| r.key_counts.get("A").copied()),
            (mode == 3).then_some(10)
        );
        let n = 10 * mode;
        assert_eq!(e.data.days.get(&day).map_or(0, |r| r.presses), n);
        assert_eq!(
            e.scores_for("unit").iter().map(|v| v.presses).sum::<u64>(),
            n
        );
        assert_eq!(
            e.challenge_scores_for("unit")
                .iter()
                .map(|v| v.key_total)
                .sum::<u64>(),
            n
        );
    }
    for (f, b) in [
        (Some("app0"), Some("app2")),
        (Some("app2"), Some("app0")),
        (Some("app2"), None),
        (None, Some("app2")),
    ] {
        assert!(!e
            .privacy
            .route(f.map(fake), b.map(fake), now.timestamp(), &day));
    }
    for _ in 0..3 {
        e.privacy
            .command(&json!({"action":"sensitive","value":true}))
            .unwrap();
        e.apply_privacy();
        e.record_key_at(now, 0x43, false, true, false, false, false);
        e.record_click_at(now, MouseButton::Right);
        e.record_scroll_at(now, 120, false);
        observe(&mut e.privacy, "app2", 0, 60);
        e.privacy
            .command(&json!({"action":"sensitive","value":false}))
            .unwrap();
        e.apply_privacy();
    }
    assert_eq!(e.data.days[&day].presses, 30);
    assert!(e.data.days[&day].mouse_clicks.is_none() && e.data.days[&day].scroll.is_none());
    assert_eq!(e.scores_for("unit")[0].presses, 30);
    assert_eq!(e.challenge_scores_for("unit")[0].key_total, 30);
    assert!(e
        .privacy
        .data
        .apps
        .values()
        .flat_map(|a| a.rows.values())
        .all(|r| r.focus.is_none()));
    let k = e.privacy.data.find(&fake("app0")).unwrap().to_owned();
    edit(
        &mut e.privacy,
        json!({"action":"forget","id":k,"keepExcluded":false,"release":true}),
    )
    .unwrap();
    assert!(e
        .privacy
        .route(Some(fake("app2")), None, now.timestamp(), &day));
    e.record_key_at(now, 0x43, false, true, false, false, false);
    assert_eq!(e.data.days[&day].presses, 31);
    assert_eq!(
        e.privacy
            .data
            .apps
            .values()
            .flat_map(|a| a.rows.values())
            .map(|r| r.keys)
            .sum::<u64>(),
        20
    );
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn session_changes_never_start_or_end_user_presentation() {
    for (manual, pause) in [(false, false), (true, false), (true, true)] {
        let (mut e, dir) = isolated_engine();
        if manual {
            e.privacy.command(&json!({"action":"hide"})).unwrap();
        }
        if pause {
            e.privacy.command(&json!({"action":"showPause","value":true})).unwrap();
        }
        e.set_session_locked(true);
        e.set_suspended(true);
        e.set_session_disconnected(true);
        e.set_suspended(false);
        e.set_session_locked(false);
        assert!(e.privacy.blocked() && e.privacy.concealed());
        assert_eq!(e.privacy.hidden, manual);
        assert_eq!(e.privacy.fault(false), "locked");
        e.set_session_disconnected(false);
        let state = e.privacy.snapshot(&json!({"page":"summary"}), false, false);
        assert_eq!(state["protected"], manual);
        assert_eq!(state["showPause"], pause);
        assert_eq!(state["paused"], pause);
        std::fs::remove_dir_all(dir).unwrap();
    }
}

#[test]
fn t06_t08_midnight_session_and_timed_pause_are_independent() {
    let (mut e, dir) = isolated_engine();
    enable(&mut e.privacy, true);
    let midnight = beijing_offset().timestamp_opt(57600, 0).unwrap();
    let before = midnight - chrono::Duration::seconds(1);
    assert!(route(&mut e.privacy, "A", "A", 57599));
    let prior = e.privacy.boundary;
    e.record_cursor_move_at(before, 1., 1.);
    e.record_key_at(before, 0x41, false, false, false, false, false);
    grant(&mut e.privacy, "A", true);
    assert!(route(&mut e.privacy, "B", "B", 57600));
    assert_ne!(prior, e.privacy.boundary);
    e.privacy_boundary();
    e.record_cursor_move_at(midnight, 1000., 1000.);
    e.record_scroll_at(midnight, 120, false);
    e.flush_pending();
    let row = &e.privacy.data.apps[e.privacy.data.find(&fake("B")).unwrap()].rows[&at(57600)];
    assert_eq!((row.meters, row.notches), (0., 1));
    e.privacy
        .command(&json!({"action":"pause","minutes":5}))
        .unwrap();
    e.apply_privacy();
    let until = e.privacy.data.paused_until.unwrap();
    e.set_input_unavailable(true);
    e.set_session_locked(true);
    e.set_suspended(true);
    assert!(e.privacy.expire(until));
    e.set_session_locked(false);
    assert!(e.privacy.blocked());
    e.set_suspended(false);
    for (a, v) in [
        ("appPause", true),
        ("duration", false),
        ("globalShort", false),
    ] {
        edit(&mut e.privacy, json!({"action":a,"value":v})).unwrap();
    }
    e.apply_privacy();
    e.record_key_at(midnight, 0x41, false, false, false, false, false);
    assert_eq!(e.data.days[&at(57600)].presses, 0);
    e.set_input_unavailable(false);
    let s = e.privacy.snapshot(&json!({}), false, false);
    assert_eq!(
        (
            s["appPaused"].as_bool(),
            s["duration"].as_bool(),
            s["globalShort"].as_bool()
        ),
        (Some(true), Some(false), Some(false))
    );
    assert_eq!(s["detailCount"], 1);
    e.record_key_at(midnight, 0x41, false, false, false, false, false);
    assert_eq!(e.data.days[&at(57600)].presses, 1);
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn t07_t31_t49_same_name_replacement_requires_resolution() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    let a = fake("A");
    let mut b = fake("B");
    b.name = a.name.clone();
    assert!(route(&mut p, "A", "A", 0));
    p.key(&at(0), "C", None);
    grant(&mut p, "A", true);
    for n in 0..50 {
        let i = if n % 2 == 0 { a.clone() } else { b.clone() };
        assert!(p.route(Some(i.clone()), Some(i), 1, &at(1)));
        p.key(&at(1), "C", None);
    }
    let second = &p.data.apps[p.data.find(&b).unwrap()];
    assert_eq!(second.mode, 2);
    assert_eq!(second.rows[&at(1)].keys, 25);
    assert!(second.rows[&at(1)].key_counts.is_empty());
    for action in ["cancel", "protect", "different", "remove"] {
        let mut p = Privacy::load(true, true);
        enable(&mut p, true);
        let k = exclude(&mut p, "A");
        assert!(!p.route(Some(b.clone()), Some(b.clone()), 0, &at(0)));
        if action == "cancel" {
            assert!(p.blocked());
            continue;
        }
        edit(
            &mut p,
            json!({"action":"resolve","id":k,"choice":action,"release":true}),
        )
        .unwrap();
        assert!(p.blocked());
        edit(&mut p, json!({"action":"restore"})).unwrap();
        assert_eq!(
            p.route(Some(b.clone()), Some(b.clone()), 2, &at(2)),
            action != "protect"
        );
        assert!(p.data.apps.values().all(|a| !a.short && a.mode < 3));
    }
}

#[test]
fn t17_t18_t45_scoped_cleanup_182_rows_across_months() {
    let (mut p, k) = fixture_182();
    let d = today_key();
    let first = beijing_day_key(beijing_now() - chrono::Duration::days(34));
    let prior = beijing_day_key(beijing_now() - chrono::Duration::days(35));
    let view = p.snapshot(
        &json!({"page":"apps","rangeStart":first,"rangeEnd":d}),
        false,
        false,
    );
    assert_eq!(view["rowCount"], 182);
    assert_eq!(view["appCount"], 7);
    let empty = preview(&mut p, &k, &prior, &prior, "rows", 0);
    assert!(edit(&mut p, empty).is_err());
    let stale = preview(&mut p, &k, &d, &d, "short", 1);
    p.data
        .apps
        .get_mut(&k)
        .unwrap()
        .rows
        .get_mut(&d)
        .unwrap()
        .shortcuts
        .clear();
    assert!(edit(&mut p, stale).is_err());
    let mut command = preview(&mut p, &k, &d, &d, "short", 1);
    let other = p.data.apps.keys().find(|id| **id != k).unwrap().clone();
    p.data
        .apps
        .get_mut(&other)
        .unwrap()
        .rows
        .get_mut(&d)
        .unwrap()
        .keys += 1;
    edit(&mut p, command.clone()).unwrap();
    let r = &p.data.apps[&k].rows[&d];
    assert_eq!((r.keys, r.key_counts["A"], r.covered), (3, 2, None));
    assert!(edit(&mut p, command.clone()).is_err());
    command = preview(&mut p, &k, &d, &d, "keys", 1);
    p.data
        .apps
        .get_mut(&k)
        .unwrap()
        .rows
        .get_mut(&d)
        .unwrap()
        .key_counts
        .insert("A".into(), 1);
    assert!(edit(&mut p, command).is_err());
    let one = preview(&mut p, &k, &d, &d, "rows", 1);
    edit(&mut p, one).unwrap();
    assert_eq!(p.snapshot(&json!({}), false, false)["rowCount"], 181);
    let rest = preview(&mut p, &k, &first, &d, "rows", 34);
    edit(&mut p, rest.clone()).unwrap();
    let s = p.snapshot(&json!({"page":"local"}), false, false);
    assert_eq!(
        (s["appCount"].as_u64(), s["rowCount"].as_u64()),
        (Some(6), Some(147))
    );
    assert!(edit(&mut p, rest).is_err());
    assert!(edit(
        &mut p,
        json!({"action":"preview","id":k,"from":first,"to":d,"type":"rows"})
    )
    .is_err());
}

#[test]
fn t23_t32_unavailable_history_never_appears_as_zero() {
    let (mut p, k) = fixture_182();
    let x = exclude(&mut p, "X");
    p.data.conflict = Some(x);
    for page in ["home", "center", "local", "log"] {
        let s = p.snapshot(&json!({"page":page}), false, false);
        assert_eq!(s["appCount"], 7);
        assert_eq!(s["rowCount"], 182);
        assert!(s.get("excludedCount").is_none() && s.get("shortcutCount").is_none());
        if page == "home" {
            assert_eq!(s["apps"], json!([]));
        }
    }
    edit(&mut p, json!({"action":"globalShort","value":false})).unwrap();
    p.vault.as_mut().unwrap().parts.clear();
    let s = p.snapshot(&json!({"page":"detail","detailId":k}), false, false);
    assert_eq!(s["fault"], "storage");
    assert!(p.blocked() && !p.can_send());
    for page in [
        "home", "center", "access", "local", "apps", "reverse", "detail",
    ] {
        let s = p.snapshot(&json!({"page":page,"detailId":k}), false, false);
        assert!(s.get("rowCount").is_none() && s["apps"] == json!([]));
    }
    assert!(p.command(&json!({"action":"check"})).is_err());
}

#[test]
fn t14_t26_t35_interruption_cannot_reactivate_or_migrate_grants() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    let x = exclude(&mut p, "X");
    assert!(route(&mut p, "A", "A", 2));
    p.key(&at(2), "A", None);
    grant(&mut p, "A", true);
    let before = p.data.clone();
    p.vault.as_mut().unwrap().reject_writes = true;
    assert!(edit(&mut p, json!({"action":"globalShort","value":false})).is_err());
    assert!(p.blocked() && !p.settings().1 && !p.can_send());
    assert!(!route(&mut p, "A", "A", 3));
    let mut reopened = Privacy::load(true, true);
    reopened.data = before;
    reopened.data.uncertain();
    assert!(reopened.blocked() && !reopened.can_send());
    assert!(reopened.data.apps.values().all(|a| a.mode != 3 && !a.short));
    assert_eq!(reopened.data.apps[&x].mode, 0);
    edit(&mut reopened, json!({"action":"restore"})).unwrap();
    reopened
        .command(&json!({"action":"pause","minutes":5}))
        .unwrap();
    let until = reopened.data.paused_until.unwrap();
    edit(&mut reopened, json!({"action":"reset"})).unwrap();
    exclude(&mut reopened, "Y");
    assert!(edit(&mut reopened, json!({"action":"enable","duration":false})).is_err());
    let saved = serde_json::to_vec(&reopened.data).unwrap();
    reopened.data = serde_json::from_slice(&saved).unwrap();
    assert!(reopened.expire(until) && reopened.blocked());
    assert!(reopened.data.find(&fake("X")).is_none());
    assert!(edit(&mut reopened, json!({"action":"enable","duration":false})).is_err());
    edit(&mut reopened, json!({"action":"restore"})).unwrap();
    assert!(!reopened.data.enabled);
    enable(&mut reopened, false);
    assert!(!reopened.settings().1 && !route(&mut reopened, "Y", "Y", 4));
    assert!(route(&mut reopened, "A", "A", 4));
    reopened.data.version += 1;
    assert!(reopened.data.verify().is_err());
}

#[test]
fn t29_t37_t45_stale_confirmation_rejected_on_expiry_midnight_or_lock() {
    let (mut p, k) = fixture_182();
    let d = today_key();
    let x = exclude(&mut p, "X");
    let mut release = json!({"action":"rule","id":x,"mode":3,"short":false,"confirmed":true,"detail":true,"release":true,"revision":p.revision});
    for field in ["release", "detail"] {
        let mut partial = release.clone();
        partial[field] = json!(false);
        assert!(p.command(&partial).is_err());
    }
    edit(&mut p, json!({"action":"duration","value":true})).unwrap();
    assert!(p.command(&release).is_err());
    edit(&mut p, json!({"action":"duration","value":false})).unwrap();
    release["revision"] = json!(p.revision);
    p.command(&release).unwrap();
    assert_eq!(p.data.apps[&x].mode, 3);
    assert!(!p.data.apps[&x].short);
    for reason in ["expiry", "rollover", "lock"] {
        if reason == "expiry" {
            p.command(&json!({"action":"pause","minutes":5})).unwrap();
        }
        let command = preview(&mut p, &k, &d, &d, "short", 1);
        match reason {
            "expiry" => assert!(p.expire(p.data.paused_until.unwrap())),
            "rollover" => p.advance_day("2000-01-01"),
            _ => {
                p.session(true);
                p.session(false);
            }
        }
        assert!(edit(&mut p, command).is_err());
        assert!(p.data.apps[&k].rows[&d].covered.is_some());
        assert_eq!(p.snapshot(&json!({}), false, false)["rowCount"], 182);
    }
    let command = preview(&mut p, &k, &d, &d, "short", 1);
    edit(&mut p, command).unwrap();
    let r = &p.data.apps[&k].rows[&d];
    assert_eq!((r.keys, r.key_counts["A"], r.covered), (3, 2, None));
}

#[test]
fn t12_t25_t30_t48_cleanup_modes_import_and_no_revival() {
    let (mut e, dir) = isolated_engine();
    let now = beijing_now();
    let d = today_key();
    let x = exclude(&mut e.privacy, "X");
    enable(&mut e.privacy, true);
    assert!(route(&mut e.privacy, "A", "A", now.timestamp()));
    e.record_key_at(now, 0x41, false, false, false, false, false);
    grant(&mut e.privacy, "A", true);
    let k = e.privacy.data.find(&fake("A")).unwrap().to_owned();
    let backup = e.export_backup_json().unwrap();
    let all = preview(&mut e.privacy, "*", &d, &d, "rows", 1);
    edit(&mut e.privacy, all).unwrap();
    assert_eq!(e.privacy.data.apps[&k].mode, 3);
    assert!(e.privacy.data.duration);
    assert!(route(&mut e.privacy, "A", "A", now.timestamp()));
    e.record_key_at(now, 0x43, false, true, false, false, false);
    assert_eq!(e.privacy.data.apps[&k].rows[&d].keys, 1);
    edit(&mut e.privacy, json!({"action":"logging","value":true})).unwrap();
    for _ in 0..2 {
        edit(
            &mut e.privacy,
            json!({"action":"forget","id":k,"keepExcluded":true}),
        )
        .unwrap();
    }
    assert!(!route(&mut e.privacy, "A", "A", now.timestamp()));
    edit(
        &mut e.privacy,
        json!({"action":"forget","id":k,"keepExcluded":false,"release":true}),
    )
    .unwrap();
    edit(&mut e.privacy, json!({"action":"logging","value":false})).unwrap();
    assert_eq!(
        json!(e.privacy.data.changes[&d]),
        json!({"exclude":1,"release":1})
    );
    observe(&mut e.privacy, "A", 0, 60);
    let k2 = e.privacy.data.find(&fake("A")).unwrap();
    assert_ne!(k, k2);
    assert!(e.privacy.data.apps[k2].rows[&at(0)].key_counts.is_empty());
    edit(&mut e.privacy, json!({"action":"disable","clear":true})).unwrap();
    assert!(!e.privacy.data.duration && !e.privacy.data.enabled);
    assert_eq!(e.privacy.data.apps.len(), 1);
    enable(&mut e.privacy, true);
    e.clear_local_history().unwrap();
    e.import_backup_json(&backup, crate::model::BackupImportMode::Replace, None)
        .unwrap();
    assert!(
        e.privacy.data.enabled && !e.privacy.data.duration && e.privacy.data.changes.is_empty()
    );
    assert_eq!(e.privacy.data.apps[&x].mode, 0);
    assert_eq!(e.privacy.snapshot(&json!({}), false, false)["rowCount"], 0);
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn t40_check_survives_reads_but_not_updates_or_policy_changes() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    let check = json!({"action":"check"});
    let local = json!({"page":"local"});
    let status = |p: &mut Privacy| p.snapshot(&local, false, false)["checked"].as_bool();
    assert_eq!(status(&mut p), None);
    assert!(route(&mut p, "A", "A", 10));
    p.command(&check).unwrap();
    for _ in 0..3 {
        assert_eq!(status(&mut p), Some(true));
    }
    assert!(p
        .snapshot(&json!({"page":"home"}), false, false)
        .get("checked")
        .is_none());
    p.key(&at(10), "K", None);
    p.flush().unwrap();
    assert_eq!(status(&mut p), Some(false));
    p.command(&check).unwrap();
    assert_eq!(status(&mut p), Some(true));
    observe(&mut p, "A", 10, 12);
    assert_eq!(status(&mut p), Some(false));
    p.command(&check).unwrap();
    p.collect(false).unwrap();
    assert_eq!(status(&mut p), None);
    p.command(&check).unwrap();
    p.session(true);
    assert_eq!(status(&mut p), None);
    p.session(false);
    assert_eq!(status(&mut p), None);
    p.command(&check).unwrap();
    p.advance_day("2099-01-01");
    assert_eq!(status(&mut p), None);
}

#[test]
fn t40_t46_t50_t52_reading_does_not_credit_background_input() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    observe(&mut p, "A", 0, 600);
    assert!(p.data.apps.is_empty());
    edit(&mut p, json!({"action":"duration","value":true})).unwrap();
    observe(&mut p, "A", 600, 1200);
    edit(&mut p, json!({"action":"duration","value":false})).unwrap();
    observe(&mut p, "A", 1200, 1800);
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    assert_eq!(p.data.apps[&k].rows[&at(0)].focus, Some(600));
    p.begin_wipe(false).unwrap();
    p.finish_wipe().unwrap();
    assert_eq!(
        p.command(&json!({"action":"check"})).unwrap()["checked"],
        true
    );
    edit(&mut p, json!({"action":"duration","value":true})).unwrap();
    observe(&mut p, "A", 0, 600);
    let s = p.snapshot(&json!({"page":"local"}), false, false);
    assert_eq!(
        (s["appCount"].as_u64(), s["rowCount"].as_u64()),
        (Some(1), Some(1))
    );
    assert!(s.get("checked").is_none());
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    let r = &p.data.apps[&k].rows[&at(0)];
    assert_eq!((r.focus, r.active, r.keys), (Some(600), Some(0), 0));
    for t in 600..=660 {
        assert!(route(&mut p, "A", "B", t));
        if t == 620 {
            p.wheel(&at(t), 1, 0.);
            p.click(&at(t), MouseButton::Left);
        }
    }
    let b = p.data.find(&fake("B")).unwrap().to_owned();
    let r = &p.data.apps[&b].rows[&at(0)];
    assert_eq!(
        (r.left, r.notches, r.keys, r.focus, r.active),
        (1, 1, 0, None, None)
    );
    assert_eq!(p.data.apps[&k].rows[&at(0)].active, Some(0));
    assert_eq!(p.data.apps[&k].rows[&at(0)].focus, Some(660));
    edit(
        &mut p,
        json!({"action":"rule","id":b,"mode":1,"short":false}),
    )
    .unwrap();
    assert!(route(&mut p, "A", "B", 661));
    p.wheel(&at(661), 1, 0.);
    assert_eq!(p.data.apps[&b].rows[&at(0)].notches, 1);
    edit(&mut p, json!({"action":"appPause","value":true})).unwrap();
    edit(&mut p, json!({"action":"disable","clear":false})).unwrap();
    assert_eq!(p.snapshot(&json!({}), false, false)["appCount"], 2);
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    assert!(route(&mut p, "A", "A", 1));
    p.click(&at(1), MouseButton::Middle);
    edit(&mut p, json!({"action":"duration","value":true})).unwrap();
    observe(&mut p, "B", 2, 12);
    let rows: Vec<_> = p.data.apps.values().flat_map(|a| a.rows.values()).collect();
    assert_eq!(rows.len(), 2);
    assert!(rows.iter().all(|r| r.keys == 0));
    assert_eq!(
        rows.iter()
            .filter(|r| r.middle == 1 && r.focus.is_none())
            .count(),
        1
    );
    assert_eq!(
        rows.iter()
            .filter(|r| r.middle == 0 && r.focus == Some(10))
            .count(),
        1
    );
}

#[test]
fn t01_t11_existing_history_sync_and_scores_have_no_app_fields() {
    let (mut e, dir) = isolated_engine();
    let day = today_key();
    let now = beijing_now();
    e.record_key_at(now, 0x41, false, false, false, false, false);
    e.save();
    drop(e);
    let mut e = ActivityEngine::load(&dir);
    assert_eq!(e.data.days[&day].presses, 1);
    assert!(!e.privacy.data.enabled && e.privacy.data.apps.is_empty());
    assert!(!e.privacy.settings().1);
    enable(&mut e.privacy, true);
    let name = "CANARY-APP-11";
    let category = "CANARY-CATEGORY-11";
    assert!(route(&mut e.privacy, name, name, now.timestamp()));
    e.record_click_at(now, MouseButton::Middle);
    let k = e.privacy.data.find(&fake(name)).unwrap().to_owned();
    edit(
        &mut e.privacy,
        json!({"action":"rule","id":k,"mode":3,"short":false,"detail":true,"category":category}),
    )
    .unwrap();
    assert!(route(&mut e.privacy, name, name, now.timestamp()));
    e.record_key_at(now, 0x41, false, false, false, false, false);
    e.privacy
        .sample(Some(&fake(name)), now.timestamp() + 1, &day);
    let sync = dir.join("synthetic-sync");
    std::fs::create_dir_all(&sync).unwrap();
    e.settings.sync_folder = Some(sync.to_string_lossy().into_owned());
    e.sync_folder_now().unwrap();
    let file = std::fs::read_dir(&sync)
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path();
    let scores = serde_json::to_string(&e.scores_for("unit")).unwrap();
    let challenge = serde_json::to_string(&e.challenge_scores_for("unit")).unwrap();
    assert!(!challenge.contains("\"keys\""));
    for output in [
        e.export_backup_json().unwrap(),
        e.export_summary_csv(),
        std::fs::read_to_string(file).unwrap(),
        scores,
        challenge,
        serde_json::to_string(&e.snapshot()).unwrap(),
    ] {
        for needle in [
            name,
            category,
            k.as_str(),
            "keyCounts",
            "keyCovered",
            "identity",
            "archives",
            "activeSeconds",
        ] {
            assert!(
                !output.contains(needle),
                "unexpected protected field {needle}"
            );
        }
    }
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn t24_t33_t39_t51_hide_freezes_disclosure_not_collection() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    let t = beijing_now().timestamp();
    assert!(route(&mut p, "X", "X", t));
    p.key(&today_key(), "A", None);
    let k = p.data.find(&fake("X")).unwrap().to_owned();
    let revealed = p.snapshot(&json!({"page":"home","reveal":true}), false, false);
    let anonymous = p.snapshot(&json!({"page":"apps","anonymousNames":true,"currentDay":true}), false, false);
    assert_eq!(anonymous["apps"][0]["name"], "");
    assert_eq!(anonymous["apps"][0]["rows"][0]["keys"], 1);
    assert!(!anonymous.to_string().contains("Fixture"));
    assert_ne!(revealed["apps"][0]["name"], "");
    let alias = revealed["apps"][0]["id"].as_str().unwrap().to_owned();
    assert_ne!(alias, k);
    let _ = preview(&mut p, &k, &today_key(), &today_key(), "rows", 1);
    p.candidate(fake("Y"));
    p.command(&json!({"action":"hide"})).unwrap();
    assert!(p.candidates.is_empty() && p.preview.is_none() && p.resolve(&alias).is_none());
    for page in ["access", "home", "local", "detail", "reverse"] {
        let s = p.snapshot(
            &json!({"page":page,"reveal":true,"detailId":k}),
            false,
            false,
        );
        assert!(!s.to_string().contains("Fixture") && s["apps"] == json!([]));
    }
    assert!(route(&mut p, "X", "X", t));
    p.key(&today_key(), "A", None);
    assert_eq!(p.data.apps[&k].rows[&today_key()].keys, 2);
    p.command(&json!({"action":"showPause","value":true}))
        .unwrap();
    assert!(!route(&mut p, "X", "X", t));
    p.command(&json!({"action":"endShow"})).unwrap();
    assert!(p.resolve(&alias).is_none());
    assert_eq!(
        p.snapshot(&json!({"page":"home"}), false, false)["apps"][0]["name"],
        ""
    );
}
#[test]
fn t48c_interrupted_extended_clear_rejects_new_import_or_scope() {
    let (mut e, dir) = isolated_engine();
    let now = beijing_now();
    e.record_key_at(now, 0x41, false, false, false, false, false);
    let backup = e.export_backup_json().unwrap();
    e.start_clear(true).unwrap();
    let checkpoint = e.privacy.data.clone();
    assert!(e
        .import_backup_json(&backup, crate::model::BackupImportMode::Merge, None)
        .is_err());
    e.privacy.vault.as_mut().unwrap().reject_writes = true;
    assert!(e.complete_clear().is_err());
    assert!(e.privacy.blocked() && !e.privacy.can_send());
    let mut reopened = ActivityEngine::load(&dir);
    reopened.privacy.data = checkpoint;
    reopened.privacy.data.uncertain();
    reopened.apply_privacy();
    assert!(reopened.start_clear(false).is_err());
    reopened.complete_clear().unwrap();
    assert!(reopened.complete_clear().is_err());
    assert!(
        reopened.scores_for("unit").is_empty() && reopened.challenge_scores_for("unit").is_empty()
    );
    assert!(reopened.privacy.blocked());
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn t50b_eligible_segments_are_never_combined() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    observe(&mut p, "A", 0, 8);
    assert!(route(&mut p, "A", "A", 8));
    p.key(&at(8), "A", None);
    observe(&mut p, "A", 9, 15);
    edit(&mut p, json!({"action":"appPause","value":true})).unwrap();
    observe(&mut p, "A", 16, 24);
    edit(&mut p, json!({"action":"appPause","value":false})).unwrap();
    observe(&mut p, "A", 25, 40);
    assert!(route(&mut p, "B", "B", 40));
    p.key(&at(40), "B", None);
    observe(&mut p, "B", 41, 60);
    for (name, focus, active) in [("A", 30, 15), ("B", 20, 20)] {
        let r = &p.data.apps[p.data.find(&fake(name)).unwrap()].rows[&at(0)];
        assert_eq!((r.focus, r.active), (Some(focus), Some(active)));
    }
}

#[test]
fn t31_verified_publisher_cannot_transfer_details_or_disable_a_protection() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    let signed = |leaf: &[u8]| Identity {
        install: "same location".into(),
        name: "Same name".into(),
        evidence: crate::publisher::bind(0, Some(leaf), "same location", "same file").unwrap(),
    };
    let first = signed(b"publisher A");
    let changed = signed(b"publisher B");
    let first_id = p.data.ensure(&first);
    p.data.apps.get_mut(&first_id).unwrap().mode = 3;
    assert_eq!(p.data.mode(&signed(b"publisher A")), 3);
    assert_eq!(p.data.mode(&changed), 2);
    p.data.apps.get_mut(&first_id).unwrap().mode = 0;
    let d = today_key();
    assert!(!p.route(None, None, 0, &d));
    assert!(!p.route(Some(changed.clone()), Some(changed), 1, &d));
    assert_eq!(p.data.conflict.as_ref(), Some(&first_id));
    assert!(!p.can_send());
    for page in ["home", "apps", "reverse"] {
        assert_eq!(
            p.snapshot(&json!({"page":page}), false, false)["apps"],
            json!([])
        );
    }
}
#[test]
fn t16_high_frequency_and_repeated_session_boundaries() {
    let (mut p, _) = fixture_182();
    let i = fake("A");
    let d = today_key();
    let parts = p.data.archives.len();
    let start = std::time::Instant::now();
    for batch in 0..100 {
        assert!(p.route(Some(i.clone()), Some(i.clone()), batch, &d));
        for _ in 0..1000 {
            p.key(&d, "A", None);
        }
        p.session(true);
        assert!(!p.route(Some(i.clone()), Some(i.clone()), batch, &d));
        p.key(&d, "A", None);
        p.session(false);
    }
    eprintln!(
        "R42 Rust 100000 synthetic events, 100 session cycles: {:?}",
        start.elapsed()
    );
    let k = p.data.find(&i).unwrap();
    assert_eq!(p.data.apps[k].rows[&d].keys, 100000);
    assert_eq!(p.data.archives.len(), parts);
    let s = p.snapshot(&json!({"page":"apps","rangeStart":d}), false, false);
    assert_eq!(s["apps"], json!([]));
}

#[test]
fn periodic_write_counts_withdrawal_wipe_and_storage_failure() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, false);
    let now = beijing_now();
    let d = beijing_day_key(now);
    assert!(route(&mut p, "A", "A", now.timestamp()));
    p.key(&d, "A", None);
    grant(&mut p, "A", false);
    assert!(route(&mut p, "A", "A", now.timestamp()));
    p.key(&d, "B", None);
    p.schedule_flush().unwrap();
    assert!(p.pending.is_some());
    for _ in 0..1000 { p.key(&d, "C", None); }
    let k = p.data.find(&fake("A")).unwrap().to_owned();
    edit(&mut p, json!({"action":"rule","id":k,"mode":2,"short":false})).unwrap();
    assert!(p.pending.is_none());
    assert_eq!(p.data.apps[&k].rows[&d].keys, 1002);
    assert!(route(&mut p, "A", "A", now.timestamp()));
    p.key(&d, "D", None);
    assert!(!p.data.apps[&k].rows[&d].key_counts.contains_key("D"));
    p.schedule_flush().unwrap();
    p.begin_wipe(false).unwrap();
    p.finish_wipe().unwrap();
    p.session(true);
    p.session(false);
    assert!(p.data.apps.values().all(|a| a.rows.is_empty()));
    assert!(route(&mut p, "A", "A", now.timestamp()));
    p.key(&d, "A", None);
    p.vault.as_mut().unwrap().reject_writes = true;
    p.schedule_flush().unwrap();
    assert!(p.flush().is_err());
    assert!(p.blocked() && !p.can_send());
}

#[test]
fn high_rate_motion_and_cache_cost_with_200_applications() {
    let mut p = Privacy::load(true, true);
    enable(&mut p, true);
    let d = today_key();
    let t = beijing_now().timestamp();
    for n in 0..200 {
        let a = fake(&n.to_string());
        assert!(p.route(Some(a.clone()), Some(a), t, &d));
        p.key(&d, "A", None);
    }
    let app = fake("199");
    let mut c = crate::identity_cache::Cache::new();
    let start = std::time::Instant::now();
    c.insert(c.epoch(), (42, 1), start, Some(app.clone()));
    for n in 0..20_000 {
        let id = c.get((42,1), std::time::Instant::now()).unwrap();
        assert!(p.route(id.clone(), id, t + n/1000, &d));
        p.movement(&d, 0.125);
    }
    let elapsed = start.elapsed();
    eprintln!("KMR_PERF host_rust us_per_event={}", elapsed.as_secs_f64()*50.0);
    let row = &p.data.apps[p.data.find(&app).unwrap()].rows[&d];
    assert_eq!(row.meters, 2500.0);
    assert_eq!(row.keys, 1);
    assert!(row.key_counts.is_empty());
    assert_eq!(p.data.apps.len(), 200);
}
fn watch_op(p: &mut Privacy, op: &str, at: std::time::Instant) -> Result<(), String> {
    let id = p.snapshot(&json!({"page":"tasks"}), false, false)["draftTask"]["id"].clone();
    let q = json!({"action":"task","page":"tasks","confirmed":true,"kind":2,
                   "id":id,"op":op,"revision":p.revision});
    p.task_command(&q, true, at)
}

#[test]
fn stopwatch_uses_accepted_counts_once_and_never_exports_receipts() {
    let (mut e, dir) = isolated_engine();
    let now = beijing_now();
    let t = std::time::Instant::now();
    e.record_key_at(now, 0x41, false, false, false, false, false);
    e.record_cursor_move_at(now, 100., 100.);
    watch_op(&mut e.privacy, "start", t).unwrap();
    assert!(watch_op(&mut e.privacy, "start", t).is_err());
    e.record_key_at(now, 0x41, false, false, false, false, false);
    e.record_click_at(now, MouseButton::Right);
    e.record_click_at(now, MouseButton::Left);
    e.record_click_at(now, MouseButton::Middle);
    e.record_cursor_move_at(now, 0., 0.);
    e.record_cursor_move_at(now, 3., 4.);
    e.record_scroll_at(now, 240, false);
    e.record_scroll_at(now, 60, true);
    watch_op(
        &mut e.privacy,
        "pause",
        t + std::time::Duration::from_millis(2500),
    )
    .unwrap();
    e.flush_pending();
    e.record_key_at(now, 0x41, false, false, false, false, false);
    e.record_click_at(now, MouseButton::Left);
    e.record_cursor_move_at(now, 1000., 1000.);
    let snapshot = e.privacy.snapshot(&json!({"page":"tasks"}), false, false);
    let r = &snapshot["draftTask"];
    assert_eq!(r["keys"], 1);
    assert_eq!(r["clicks"], 3);
    assert_eq!(r["notches"], 2);
    assert!(r["scroll"].as_f64().unwrap() > 0.);
    let distance = r["meters"].as_f64().unwrap();
    assert!(distance > 0. && distance < 0.01);
    let key = r["id"].as_str().unwrap();
    watch_op(
        &mut e.privacy,
        "resume",
        t + std::time::Duration::from_secs(300),
    )
    .unwrap();
    e.record_cursor_move_at(now, 100., 100.);
    e.record_key_at(now, 0x43, false, false, false, false, false);
    watch_op(
        &mut e.privacy,
        "finish",
        t + std::time::Duration::from_millis(303500),
    )
    .unwrap();
    assert!(watch_op(&mut e.privacy, "finish", t).is_err());
    let result = e
        .privacy
        .snapshot(&json!({"page":"tasks","receiptId":key}), false, false);
    let receipt = &result["receipt"];
    assert_eq!(receipt["keys"], 2);
    assert_eq!(receipt["seconds"], 6.0);
    assert_eq!(receipt["pauses"], 1);
    assert_eq!(receipt["meters"], distance);
    assert!(receipt.get("keyCounts").is_none());
    assert!(e.privacy.data.apps.is_empty());
    assert_eq!(e.scores_for("unit")[0].presses, 4);
    for output in [
        e.export_backup_json().unwrap(),
        e.export_summary_csv(),
        json!(e.scores_for("unit")).to_string(),
    ] {
        assert!(!output.contains(key));
    }
    for page in [
        "home", "summary", "local", "apps", "detail", "sharing", "compare",
    ] {
        assert!(!e
            .privacy
            .snapshot(&json!({"page":page}), false, false)
            .to_string()
            .contains(key));
    }
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn stopwatch_stops_on_protection_and_never_auto_resumes() {
    let (mut e, dir) = isolated_engine();
    let t = std::time::Instant::now();
    let p = &mut e.privacy;
    let start = json!({"page":"tasks","action":"task","op":"start","kind":0,"confirmed":true,"revision":p.revision});
    assert!(p.task_command(&start, false, t).is_err());
    p.task_command(&start, true, t).unwrap();
    assert!(p.task_command(&start, true, t).is_err());
    p.advance_day("2024-12-31");
    p.count_task(|r| r.keys += 1);
    p.advance_day("2025-01-01");
    p.count_task(|r| r.keys += 2);
    p.command(&json!({"action":"hide"})).unwrap();
    assert!(!p.timing_task());
    assert!(p
        .snapshot(&json!({"page":"tasks"}), false, false)
        .get("draftTask")
        .is_none());
    p.command(&json!({"action":"endShow"})).unwrap();
    assert!(!p.timing_task());
    watch_op(p, "resume", t).unwrap();
    p.session(true);
    assert!(!p.timing_task());
    p.session(false);
    watch_op(p, "resume", t).unwrap();
    p.collect(false).unwrap();
    assert!(watch_op(p, "resume", t).is_err());
    p.collect(true).unwrap();
    assert!(!p.timing_task());
    let resumed = p.snapshot(&json!({"page":"tasks"}), false, false);
    assert_eq!(resumed["draftTask"]["keys"], 3);
    assert_eq!(resumed["draftTask"]["interrupted"], true);
    watch_op(p, "resume", t).unwrap();
    e.set_input_unavailable(true);
    assert!(!e.privacy.timing_task());
    e.set_input_unavailable(false);
    assert!(!e.privacy.timing_task());
    e.clear_local_history().unwrap();
    assert!(e.privacy.data.task_draft.is_none());
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn stopwatch_pages_deletion_and_failed_write_are_isolated() {
    let mut p = Privacy::load(true, true);
    let t = std::time::Instant::now();
    for _ in 0..12 {
        watch_op(&mut p, "start", t).unwrap();
        watch_op(&mut p, "finish", t).unwrap();
    }
    let page = p.snapshot(&json!({"page":"tasks","offset":10}), false, false);
    assert_eq!(page["tickets"].as_array().unwrap().len(), 2);
    let del = json!({"action":"task","op":"delete","page":"tasks","id":page["tickets"][0]["id"],
        "revision":p.revision,"confirmed":true});
    p.task_command(&del, true, t).unwrap();
    assert!(p.task_command(&del, true, t).is_err());
    assert_eq!(p.data.task_history.len(), 11);
    watch_op(&mut p, "start", t).unwrap();
    watch_op(&mut p, "clear", t).unwrap();
    assert!(p.data.task_history.is_empty() && p.timing_task());
    edit(&mut p, json!({"action":"reset"})).unwrap();
    assert!(!p.timing_task());
    assert!(p.snapshot(&json!({"page":"tasks"}), false,false).get("draftTask").is_none());
    edit(&mut p, json!({"action":"restore"})).unwrap();
    let serialized = serde_json::to_vec(&p.data).unwrap();
    let restored: Ledger = serde_json::from_slice(&serialized).unwrap();
    assert!(restored.task_draft.is_some());
    p.vault.as_mut().unwrap().reject_writes = true;
    assert!(watch_op(&mut p, "finish", t).is_err());
    assert!(!p.timing_task());
    assert_eq!(
        p.snapshot(&json!({"page":"tasks"}), false, false)["fault"],
        "storage"
    );
}

#[test]
fn weekly_history_is_bounded_and_individual_keys_require_an_explicit_scope() {
    let dir = std::env::temp_dir().join(format!("kmr-week-{}", id()));
    let mut e = ActivityEngine::load(&dir);
    let date = "2024-01-01";
    let mut d = crate::model::DailyActivity::default();
    d.presses = 31;
    d.keys.insert("A".to_owned(), 31);
    e.archived_days.insert(date.into(), d.clone());
    d.presses = 32;
    d.scroll = Some(crate::model::MouseScroll {
        discrete_notches: Some(5), notches: 999, ..Default::default()
    });
    e.data.days.insert(date.into(), d);
    let mut req = json!({"rangeStart":date,"rangeEnd":"2024-01-07","totalsOnly":true});
    let v = e.weekly_read(&req).unwrap();
    assert_eq!(v["days"][date],json!({"keys":32,"meters":0.0,"notches":5}));
    assert_eq!(v["days"].as_object().unwrap().len(), 1);
    req["rangeEnd"]=json!("2025-01-01");
    assert!(e.weekly_read(&req).is_err());
    e.privacy.hidden=true;
    assert!(e.weekly_read(&json!({})).is_err());
    let (mut p,k)=fixture_182();
    let mut q=json!({"page":"reverse","weeklyKey":"A","rangeStart":today_key(),"rangeEnd":today_key()});
    assert_eq!(p.snapshot(&q,false,false)["apps"],json!([]));
    p.data.apps.get_mut(&k).unwrap().mode=3;
    let snap=p.snapshot(&q,false,false);
    assert_eq!(snap["apps"].as_array().unwrap().len(),1);
    assert_eq!(snap["apps"][0]["rows"],json!([{"date":today_key(),"value":2}]));
    q["weeklyKey"]=json!("B");
    assert_eq!(p.snapshot(&q,false,false)["apps"],json!([]));
    let _ = std::fs::remove_dir_all(dir);
}

fn review_receipt(i: usize, seconds: f64) -> Value {
    json!({"id":format!("r{i}"),"number":i+1,"kind":i%8,"day":"2024-01-01","end":"2024-01-01",
         "keys":1,"left":2,"right":0,"middle":0,"notches":0,"pauses":0,"seconds":seconds,
         "meters":0.,"scroll":0.,"interrupted":false})
}

#[test]
fn task_review_settlement_and_filtering() {
    let mut p = Privacy::load(true, true);
    let mut a = review_receipt(1, 900.);
    let mut b = review_receipt(4, 300.);
    a["day"] = json!("2023-12-31");
    a["keys"] = json!(120);
    a["left"] = json!(8);
    a["middle"] = json!(1);
    a["right"] = json!(3);
    b["keys"] = json!(30);
    b["left"] = json!(3);
    b["interrupted"] = json!(true);
    p.data.task_history = serde_json::from_value(json!([a, b])).unwrap();
    watch_op(&mut p, "start", std::time::Instant::now()).unwrap();
    let draft = p.snapshot(&json!({"page":"tasks","timerOnly":true}), false, false)["draftTask"]
        ["id"]
        .clone();
    let today = "2024-01-01";
    let read = |q: &Value| p.review_job(q.clone(), today.into())();
    let mut q = json!({"taskFilter":{"period":"week","cats":[1,4],"len":0,"longest":false,"segment":0},
       "taskIds":["r1","r4"],"receiptId":"r4"});
    let out = read(&q);
    assert_eq!(
        read(&json!({"taskFilter": null, "taskIds": null, "receiptId": null}))["taskSummary"]
            ["count"],
        2
    );
    let s = &out["taskSummary"];
    assert_eq!(s["from"], today);
    assert_eq!(s["count"], 2);
    assert_eq!(s["seconds"], 1200.);
    assert_eq!(s["keys"], 150);
    assert_eq!(s["clicks"], 15);
    assert_eq!(s["groups"][0]["seconds"], 900.);
    assert_eq!(out["previousTicket"], "r1");
    assert!(out.get("nextTicket").is_none());
    assert_eq!(out["receipt"]["interrupted"], true);
    for ids in [
        json!(["r1"]),
        json!(["r1", "r1"]),
        json!(["r4", "missing"]),
        json!(["r4", draft]),
    ] {
        assert_eq!(read(&json!({"taskIds":ids}))["taskError"], true);
    }
    q["taskFilter"]["cats"] = json!([4]);
    assert_eq!(read(&q)["taskError"], true);
    let mut f = json!({"period":"custom","from":"2023-12-31","to":"2023-12-31","len":0,"cats":[],"longest":false,"segment":0});
    assert_eq!(read(&json!({"taskFilter":f}))["taskSummary"]["count"], 0);
    for day in ["2023-12-30", "2024-01-02", "2023-02-29"] {
        f["to"] = json!(day);
        assert_eq!(read(&json!({"taskFilter":f}))["taskError"], true);
    }
    for rows in [json!([a, a]), json!([review_receipt(0, -1.)])] {
        p.data.task_history = serde_json::from_value(rows).unwrap();
        assert_eq!(p.review_job(json!({}), today.into())()["taskError"], true);
        assert!(watch_op(&mut p, "finish", std::time::Instant::now()).is_err());
    }
}

#[test]
fn task_review_pages_and_bands() {
    let mut p = Privacy::load(true, true);
    let lengths = [0., 0.9, 1., 899., 900., 1800., 3600., 3600.];
    let seed = |count: usize| {
        serde_json::from_value(Value::Array(
            (0..count)
                .map(|i| review_receipt(i, lengths[i % 8]))
                .collect(),
        ))
        .unwrap()
    };
    let read = |p: &Privacy, q: Value| p.review_job(q, "2024-04-02".into())();
    p.data.task_history = seed(8);
    for (i, expected) in [8, 4, 1, 1, 2, 2].iter().enumerate() {
        let s = read(
            &p,
            json!({"taskFilter":{"period":"all","cats":[],"len":i%5,"longest":i==5,"segment":0}}),
        );
        assert_eq!(s["taskSummary"]["count"], *expected);
        if i == 5 {
            assert_eq!(s["taskSummary"]["ties"], 2);
        }
    }
    p.data.task_history = seed(23);
    let last = read(&p, json!({"offset":99999}));
    assert_eq!(last["offset"], 20);
    assert_eq!(last["tickets"].as_array().unwrap().len(), 3);
    let out = read(&p, json!({"receiptId":"r13"}));
    assert_eq!(out["offset"], 0);
    assert_eq!(out["nextTicket"], "r12");
    assert_eq!(read(&p, json!({"receiptId":"r12"}))["offset"], 10);
    p.data.task_history = seed(2300);
    let long = read(&p, json!({"offset":2290}));
    assert_eq!(long["taskSummary"]["segments"], 3);
    assert_eq!(long["taskSummary"]["trend"].as_array().unwrap().len(), 31);
    assert_eq!(long["taskSummary"]["count"], 2300);
    assert_eq!(long["taskSummary"]["clicks"], 4600);
    assert_eq!(long["tickets"].as_array().unwrap().len(), 10);
}

#[test]
fn task_review_protected_favorites_repeat_and_wipe() {
    for extended in [false, true] {
        let mut p = Privacy::load(true, true);
        let t = std::time::Instant::now();
        let mut fav = p.menu_command(p.revision, "favorites", None);
        fav["mask"] = json!(18);
        p.task_command(&fav, true, t).unwrap();
        assert!(!serde_json::to_string(&p.data)
            .unwrap()
            .contains("favorites"));
        let start = p.menu_command(p.revision, "start", Some(2));
        p.task_command(&start, true, t).unwrap();
        p.count_task(|r| r.keys = 99);
        let finish = p.menu_command(p.revision, "finish", None);
        p.task_command(&finish, true, t).unwrap();
        assert!(p.task_command(&finish, true, t).is_err());
        let mut repeat = p.menu_command(p.revision, "repeat", None);
        repeat["id"] = finish["id"].clone();
        p.task_command(&repeat, true, t).unwrap();
        assert!(p.task_command(&start, true, t).is_err());
        let page = json!({"page":"tasks","timerOnly":true});
        let header = p.snapshot(&page, false, false);
        assert_eq!(header["draftTask"]["keys"], 0);
        assert_eq!(header["draftTask"]["kind"], 2);
        assert!(header.get("tickets").is_none());
        let stale = p.menu_command(p.revision, "clear", None);
        watch_op(&mut p, "finish", t).unwrap();
        assert!(p.task_command(&stale, true, t).is_err());
        let mut delete = p.menu_command(p.revision, "delete", None);
        delete["id"] = header["draftTask"]["id"].clone();
        p.task_command(&delete, true, t).unwrap();
        watch_op(&mut p, "start", t).unwrap();
        let next = p.snapshot(&page, false, false);
        assert_eq!(next["draftTask"]["number"], header["draftTask"]["number"]);
        assert_ne!(next["draftTask"]["id"], delete["id"]);
        watch_op(&mut p, "finish", t).unwrap();
        delete["revision"] = json!(p.revision);
        assert!(p.task_command(&delete, true, t).is_err());
        delete["op"] = json!("repeat");
        assert!(p.task_command(&delete, true, t).is_err());
        let clear = p.menu_command(p.revision, "clear", None);
        assert!(p.task_command(&clear, false, t).is_err());
        assert_eq!(
            p.snapshot(&json!({"page":"tasks"}), true, false)["taskCount"],
            2
        );
        watch_op(&mut p, "start", t).unwrap();
        p.session(true);
        assert!(p
            .snapshot(&page, false, false)
            .get("taskFavorites")
            .is_none());
        p.session(false);
        assert!(!p.timing_task());
        watch_op(&mut p, "clear", t).unwrap();
        edit(&mut p, json!({"action":"reset"})).unwrap();
        edit(&mut p, json!({"action":"restore"})).unwrap();
        assert_eq!(p.snapshot(&page, false, false)["taskFavorites"], 18);
        assert!(p.data.task_draft.is_some());
        assert!(p
            .snapshot(&json!({"page":"home"}), false, false)
            .get("taskFavorites")
            .is_none());
        p.begin_wipe(extended).unwrap();
        p.vault.as_mut().unwrap().reject_writes = true;
        assert!(p.finish_wipe().is_err());
        assert_eq!(p.wipe_pending(), Some(extended));
        assert!(p
            .snapshot(&page, false, false)
            .get("taskFavorites")
            .is_none());
        p.vault.as_mut().unwrap().reject_writes = false;
        p.finish_wipe().unwrap();
        assert!(p.data.task_draft.is_none());
        assert_eq!(p.snapshot(&page, false, false)["taskFavorites"], 0);
    }
}

#[test]
fn task_review_exclusion_across_hide_and_reload() {
    let mut p = Privacy::load(true, true);
    let t = std::time::Instant::now();
    enable(&mut p, false);
    exclude(&mut p, "Protected");
    watch_op(&mut p, "start", t).unwrap();
    edit(&mut p, json!({"action":"appPause","value":true})).unwrap();
    assert!(p.timing_task());
    assert!(route(&mut p, "A", "A", 0));
    p.count_task(|r| r.keys += 1);
    assert!(!route(&mut p, "Protected", "A", 1));
    p.command(&json!({"action":"hide"})).unwrap();
    assert!(p.snapshot(&json!({"page":"tasks"}), false, false).get("tickets").is_none());
    p.command(&json!({"action":"endShow"})).unwrap();
    assert!(!p.timing_task());
    watch_op(&mut p, "resume", t).unwrap();
    assert!(!route(&mut p, "A", "Protected", 2));
    assert!(route(&mut p, "A", "A", 3));
    p.count_task(|r| r.keys += 1);
    watch_op(&mut p, "finish", t).unwrap();
    let mut restored = Privacy::load(true, true);
    restored.data = serde_json::from_slice(&serde_json::to_vec(&p.data).unwrap()).unwrap();
    restored.changed();
    assert!(!route(&mut restored, "Protected", "Protected", 4));
    assert_eq!(restored.data.task_history[0].keys, 2);
}

#[test]
fn task_review_rollback_and_failed_favorite_write() {
    let mut p = Privacy::load(true, true);
    let now = std::time::Instant::now();
    let mut command = p.menu_command(p.revision, "favorites", None);
    command["mask"] = json!(16);
    p.vault.as_mut().unwrap().reject_writes = true;
    assert!(p.task_command(&command, true, now).is_err());
    assert_eq!(p.task_favorites, 0);
    p.vault.as_mut().unwrap().reject_writes = false;
    let mut row = review_receipt(0, 4.);
    row["day"] = json!("2099-12-31");
    row["end"] = Value::Null;
    p.data.task_draft = Some(serde_json::from_value(row).unwrap());
    assert!(watch_op(&mut p, "finish", now).is_err());
    assert!(watch_op(&mut p, "resume", now).is_err());
    assert!(!p.timing_task());
    assert!(p.data.task_history.is_empty());
    assert_eq!(p.data.task_draft.as_ref().unwrap().keys, 1);
}
