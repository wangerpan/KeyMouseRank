use client::{
    friends::{pause_scores, stop_now, FriendsClient},
    model::SharedScore,
    time_util::today_key,
};
use serde_json::{to_value, Value};
use std::path::PathBuf;

fn lookup(f: &FriendsClient, id: &str) -> Value {
    let group = f
        .workspace
        .groups
        .iter()
        .find(|g| g.membership.id == id)
        .unwrap();
    to_value(group).unwrap()
}
async fn test() {
    let dir = PathBuf::from(std::env::args().nth(1).unwrap());
    let url = std::env::args().nth(2).unwrap();
    let day = today_key();
    let mode = |name: &str| std::fs::write(dir.join("scenario"), name).unwrap();
    let mut f = FriendsClient::load(&dir);
    pause_scores(false);
    let a = f
        .join_or_create(&url, true, Some("Fixture".into()), None, "A".into())
        .await
        .unwrap();
    let mut newcomer = FriendsClient::load(&dir.join("new"));
    let b = newcomer
        .join_or_create(&url, false, None, a.membership.invite.clone(), "B".into())
        .await
        .unwrap();
    let (x, y) = (&a.membership.id, &b.membership.id);
    assert_ne!(x, y);
    f.workspace.groups.push(b.clone());
    f.select_group(x);
    drop(newcomer);
    drop(f);
    let mut f = FriendsClient::load(&dir);
    for id in [x, y] {
        assert!(!f.synchronize(id, &day, vec![], vec![]).await.unwrap());
    }
    assert!(f.active_flags().0.contains(y));
    assert!(stop_now(x, "leave").is_err());
    f.set_challenge_sharing(y, true).await.unwrap();
    f.set_share_platform(y, true).await.unwrap();
    assert!(f.active_flags().1.contains(y));
    stop_now(y, "disableChallenge").unwrap();
    assert!(f.active_flags().0.contains(y));
    assert!(!f.active_flags().1.contains(y));
    stop_now(y, "disablePlatform").unwrap();
    drop(f);
    let mut f = FriendsClient::load(&dir);
    assert_eq!(
        lookup(&f, y)["privacy"]["pending"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    mode("wrong");
    f.privacy_action(y, "retryChallenge").await.unwrap();
    assert_eq!(
        lookup(&f, y)["privacy"]["pending"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    mode("");
    f.privacy_action(y, "retryChallenge").await.unwrap();
    let p = lookup(&f, y);
    assert_eq!(p["privacy"]["pending"][0]["kind"], "disablePlatform");
    assert_eq!(p["privacy"]["remote"]["challengeSharing"], false);
    assert_eq!(p["privacy"]["remote"]["sharePlatform"], true);
    f.privacy_action(y, "retryPlatform").await.unwrap();
    assert!(lookup(&f, y)["privacy"]["pending"]
        .as_array()
        .unwrap()
        .is_empty());
    f.set_challenge_sharing(y, true).await.unwrap();
    f.set_share_platform(y, true).await.unwrap();
    stop_now(y, "disablePlatform").unwrap();
    assert!(f.active_flags().1.contains(y));
    stop_now(y, "disableChallenge").unwrap();
    drop(f);
    let mut f = FriendsClient::load(&dir);
    f.privacy_action(y, "retry").await.unwrap();
    assert!(lookup(&f, y)["privacy"]["pending"]
        .as_array()
        .unwrap()
        .is_empty());
    let score = SharedScore {
        day: day.clone(),
        presses: 100,
        distance: 1.5,
    };
    f.synchronize(y, &day, vec![score.clone()], vec![])
        .await
        .unwrap();
    f.block_scores().unwrap();
    assert!(!f.active_flags().0.contains(y));
    drop(f);
    let mut f = FriendsClient::load(&dir);
    assert!(lookup(&f, y)["privacy"]["blocked"].as_bool().unwrap());
    f.privacy_action(y, "resume").await.unwrap();
    assert!(!f.active_flags().0.contains(x));
    for _ in 0..2 {
        let delta = SharedScore {
            day: day.clone(),
            presses: 3,
            distance: 1.5,
        };
        f.synchronize(y, &day, vec![delta], vec![]).await.unwrap();
        let g = f
            .workspace
            .groups
            .iter()
            .find(|g| g.membership.id == *y)
            .unwrap();
        assert_eq!(
            g.cache[&day]
                .members
                .iter()
                .find(|m| m.id == *y)
                .unwrap()
                .presses,
            Some(103)
        );
    }
    f.privacy_action(x, "resume").await.unwrap();
    // A crash before acquiring the network mutex must replay a hold, never a withdrawal.
    mode("offline");
    stop_now(y, "pauseSharing").unwrap();
    assert!(!f.active_flags().0.contains(y) && f.active_flags().0.contains(x));
    drop(f);
    let mut f = FriendsClient::load(&dir);
    let held = lookup(&f,y);
    assert_eq!(held["privacy"]["sharingPaused"], true);
    assert_eq!(held["sharing"], true);
    assert_eq!(held["privacy"]["pending"], serde_json::json!([]));
    // Deny the atomic write in the isolated workspace, then retry the same hold.
    let tmp = dir.join("friends_state.json.tmp");
    std::fs::create_dir(&tmp).unwrap();
    assert!(f.privacy_action(y, "pauseSharing").await.is_err());
    assert_eq!(lookup(&f,y)["privacy"]["pauseUnsaved"], true);
    assert!(!f.active_flags().0.contains(y) && f.active_flags().0.contains(x));
    std::fs::remove_dir(tmp).unwrap();
    f.privacy_action(y, "pauseSharing").await.unwrap();
    assert_eq!(lookup(&f,y)["privacy"]["pauseUnsaved"], false);
    assert_eq!(lookup(&f,y)["privacy"]["pending"], serde_json::json!([]));
    mode("conflict");
    assert!(f.privacy_action(y, "resume").await.is_err());
    mode("");
    f.privacy_action(y,"verify").await.unwrap();
    assert!(!f.active_flags().0.contains(y));
    f.synchronize(y,&day,vec![score.clone()],vec![]).await.unwrap();
    assert!(!f.active_flags().0.contains(y));
    f.privacy_action(y,"resume").await.unwrap();
    for _ in 0..2 {
        let delta=SharedScore {day:day.clone(),presses:7,distance:1.};
        f.synchronize(y,&day,vec![delta],vec![]).await.unwrap();
        let g=f.workspace.groups.iter().find(|g|g.membership.id==*y).unwrap();
        assert_eq!(g.cache[&day].members.iter().find(|m|m.id==*y).unwrap().presses,Some(110));
    }
    mode("hold");
    let folder = dir.clone();
    let id = y.clone();
    let stopper = std::thread::spawn(move || {
        for _ in 0..250 {
            if folder.join("blocked").exists() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
        assert!(folder.join("blocked").exists());
        stop_now(&id, "disable").unwrap();
        std::fs::write(folder.join("scenario"), "partial").unwrap();
    });
    let delta = SharedScore {
        day: day.clone(),
        presses: 4,
        distance: 3.0,
    };
    f.synchronize(y, &day, vec![delta], vec![]).await.unwrap();
    stopper.join().unwrap();
    assert!(!f.active_flags().0.contains(y));
    f.set_sharing(y, false).await.unwrap();
    f.privacy_action(y, "retry").await.unwrap();
    assert!(!f.confirmed_withdrawal(y));
    assert_eq!(
        lookup(&f, y)["privacy"]["pending"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    mode("");
    f.privacy_action(y, "retry").await.unwrap();
    assert!(f.confirmed_withdrawal(y));
    f.set_sharing(y, true).await.unwrap();
    assert!(f.active_flags().0.contains(y));
    stop_now(y, "leave").unwrap();
    f.request_leave(y).unwrap();
    f.transfer_owner(x, y).await.unwrap();
    f.privacy_action(y, "retryLeave").await.unwrap();
    assert_eq!(lookup(&f, y)["privacy"]["staleLeave"], true);
    assert_eq!(lookup(&f, y)["privacy"]["sharingPaused"], true);
    assert!(!f.active_flags().0.contains(y));
    let code = f.generate_recovery_code(y).await.unwrap();
    f.recover_membership(&url, &code.recovery_code)
        .await
        .unwrap();
    assert!(!f.active_flags().0.contains(y));
    assert_eq!(
        lookup(&f, y)["privacy"]["pending"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    mode("identity");
    f.privacy_action(y, "verify").await.unwrap();
    assert!(lookup(&f, y)["privacy"]["remote"]["sharing"].is_null());
    mode("base");
    f.privacy_action(y, "verify").await.unwrap();
    let base = lookup(&f, y);
    assert_eq!(base["privacy"]["remote"]["sharing"], true);
    assert!(base["privacy"]["remote"]["challengeSharing"].is_null());
    assert!(base["privacy"]["remote"]["sharePlatform"].is_null());
    assert!(!f.active_flags().0.contains(y));
    mode("");
    f.privacy_action(y, "verify").await.unwrap();
    assert_eq!(lookup(&f, y)["privacy"]["staleLeave"], true);
    f.privacy_action(y, "discardLeave").await.unwrap();
    assert!(!f.active_flags().0.contains(y));
    f.privacy_action(y, "dissolve").await.unwrap();
    assert_eq!(f.workspace.groups.len(), 1);
    assert!(!f.synchronize(x, &day, vec![score], vec![]).await.unwrap());
    assert_eq!(lookup(&f, x)["privacy"]["identityVerified"], false);
    let c = f
        .join_or_create(&url, true, Some("Fixture2".into()), None, "A".into())
        .await
        .unwrap();
    let z = &c.membership.id;
    f.privacy_action(z, "verify").await.unwrap();
    let journal = dir.join("friends_stops.json");
    let saved = dir.join("journal.saved");
    std::fs::rename(&journal, &saved).unwrap();
    std::fs::create_dir(&journal).unwrap();
    assert!(stop_now(z, "disable").is_err());
    assert!(!f.active_flags().0.contains(z));
    std::fs::remove_dir(&journal).unwrap();
    std::fs::rename(&saved, &journal).unwrap();
    drop(f);
    let mut f = FriendsClient::load(&dir);
    assert!(lookup(&f, z)["privacy"]["pending"]
        .as_array()
        .unwrap()
        .is_empty());
    mode("legacy");
    assert!(f.privacy_action(z, "dissolve").await.is_err());
    assert_eq!(lookup(&f, z)["privacy"]["identityVerified"], false);
    mode("");
    f.privacy_action(z, "verify").await.unwrap();
    stop_now(z, "disable").unwrap();
    f.set_sharing(z, false).await.unwrap();
    mode("offline");
    assert!(f.privacy_action(z, "retry").await.is_err());
    drop(f);
    let mut f = FriendsClient::load(&dir);
    assert_eq!(
        lookup(&f, z)["privacy"]["pending"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    f.force_remove_local_group(z);
    assert_eq!(f.workspace.unconfirmed_removals, 1);
    assert!(client::win_system::read_token(z).is_err());
    mode("");
    let d = f
        .join_or_create(&url, true, Some("Fixture3".into()), None, "A".into())
        .await
        .unwrap();
    let w = &d.membership.id;
    f.privacy_action(w, "verify").await.unwrap();
    stop_now(w, "disable").unwrap();
    f.set_sharing(w, false).await.unwrap();
    f.privacy_action(w, "retry").await.unwrap();
    assert!(f.confirmed_withdrawal(w));
    f.force_remove_local_group(w);
    assert_eq!(f.workspace.unconfirmed_removals, 1);
    let sample = f
        .join_or_create(&url, true, Some("Fixture4".into()), None, "A".into())
        .await
        .unwrap();
    let id = &sample.membership.id;
    f.privacy_action(id, "verify").await.unwrap();
    let code = f.generate_recovery_code(id).await.unwrap();
    let mut fresh = FriendsClient::load(&dir.join("other"));
    fresh
        .recover_membership(&url, &code.recovery_code)
        .await
        .unwrap();
    fresh.privacy_action(id, "verify").await.unwrap();
    let known = lookup(&fresh, id);
    assert_eq!(known["privacy"]["recovered"], true);
    assert_eq!(known["sharing"], false);
    assert!(known["privacy"]["pending"].as_array().unwrap().is_empty());
    println!("Rust client + loopback server checks passed");
}
fn main() {
    tokio::runtime::Runtime::new().unwrap().block_on(test());
}
