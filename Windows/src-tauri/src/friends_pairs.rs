use super::*;
use reqwest::Method;
use serde_json::{json, Value};

const PAIRS: &str = "v1/pair-games";

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PairRemovals {
    pub disable: bool,
    pub ids: Vec<String>,
}

impl PairRemovals {
    fn pending(&self) -> bool {
        self.disable || !self.ids.is_empty()
    }
}

// Only this small allowlist is projected into the webview. No responses enter FriendsWorkspace.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PairList {
    server_day: String,
    enabled: bool,
    eligible: bool,
    candidates: Vec<Candidate>,
    games: Vec<Game>,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
struct Candidate {
    id: String,
    nickname: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Game {
    id: String,
    opponent_id: String,
    nickname: String,
    request_id: Option<String>,
    initiator: bool,
    start_day: String,
    status: String,
    valid_days: u8,
    picks: Vec<String>,
    opponent_picks: Option<Vec<String>>,
    outcomes: Option<Vec<String>>,
    score: Option<u8>,
    opponent_score: Option<u8>,
}
#[derive(Debug, Default, Clone, Serialize)]
pub struct PairSession {
    pub list: Option<PairList>,
    pub stale: bool,
}

fn valid(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 80
        && id
            .bytes()
            .all(|x| x.is_ascii_alphanumeric() || x == b'_' || x == b'-')
}

impl PairList {
    fn checked(self) -> Result<Self, ApiErr> {
        let date =
            |s: &str| chrono::NaiveDate::parse_from_str(s, "%Y-%m-%d").is_ok() && s.len() == 10;
        if !date(&self.server_day)
            || self.candidates.iter().any(|c| !valid(&c.id))
            || self.games.iter().any(|g| {
                !valid(&g.id)
                    || !valid(&g.opponent_id)
                    || !date(&g.start_day)
                    || g.valid_days > 3
                    || (!g.initiator && g.request_id.is_some())
                    || !matches!(
                        g.status.as_str(),
                        "pending" | "scheduled" | "active" | "settling" | "finished"
                    )
                    || g.picks.len()
                        != if g.status == "pending" && !g.initiator {
                            0
                        } else {
                            3
                        }
                    || g.picks
                        .iter()
                        .any(|p| !matches!(p.as_str(), "same" | "different"))
                    || if g.status == "finished" {
                        match (&g.outcomes, &g.opponent_picks) {
                            (Some(outcomes), Some(other)) => {
                                let hits = |picks: &[String]| {
                                    Some(picks.iter().zip(outcomes).filter(|(a, b)| a == b).count()
                                        as u8)
                                };
                                outcomes.len() != 3
                                    || other.len() != 3
                                    || outcomes.iter().any(|v| {
                                        !matches!(v.as_str(), "same" | "different" | "unknown")
                                    })
                                    || other
                                        .iter()
                                        .any(|v| !matches!(v.as_str(), "same" | "different"))
                                    || outcomes.iter().filter(|v| v.as_str() != "unknown").count()
                                        != g.valid_days as usize
                                    || hits(&g.picks) != g.score
                                    || hits(other) != g.opponent_score
                            }
                            _ => true,
                        }
                    } else {
                        g.outcomes.is_some()
                            || g.opponent_picks.is_some()
                            || g.score.is_some()
                            || g.opponent_score.is_some()
                    }
            })
        {
            Err(ApiErr::Invalid)
        } else {
            Ok(self)
        }
    }
}

impl FriendsClient {
    pub(super) async fn pair_support(&mut self, url: &str) -> Result<bool, ApiErr> {
        if let Some((at, _, _, pairs)) = self.event_support.get(url) {
            if at.elapsed().as_secs() < 600 {
                return Ok(*pairs);
            }
        }
        let h: HealthReply = self
            .fetch_json(url, "health", Method::GET, None, None)
            .await?;
        let capabilities = h.capabilities.unwrap_or_default();
        let pairs = capabilities.iter().any(|v| v == "pair_guess_v1");
        let custom = capabilities.iter().any(|v| v == "custom_challenges");
        self.event_support.insert(
            url.to_owned(),
            (Instant::now(), custom, h.version.unwrap_or_default(), pairs),
        );
        Ok(pairs)
    }

    async fn pair_request(
        &mut self,
        url: &str,
        token: &str,
        path: &str,
        method: Method,
        body: Option<Value>,
    ) -> Result<PairList, ApiErr> {
        let result = self
            .fetch_json::<PairList>(url, path, method, Some(token), body)
            .await;
        if matches!(result, Err(ApiErr::NotFound(_))) {
            self.event_support.remove(url);
            let _ = self.pair_support(url).await;
        }
        result?.checked()
    }

    pub(super) async fn load_pairs(&mut self, idx: usize, token: &str) {
        let g = &self.workspace.groups[idx];
        if g.pending.is_some() || g.pair_removals.pending() {
            return;
        }
        let url = g.url.clone();
        let id = g.membership.id.clone();
        let sharing = g.sharing && g.challenge_sharing == Some(true);
        match self.pair_support(&url).await {
            Ok(false) => {
                self.pairs_by_group.remove(&id);
                return;
            }
            Err(_) => {
                if let Some(old) = self.pairs_by_group.get_mut(&id) {
                    old.stale = true
                }
                return;
            }
            Ok(true) => {}
        }
        if !sharing {
            self.pairs_by_group.insert(id, PairSession::default());
            return;
        }
        match self
            .pair_request(&url, token, PAIRS, Method::GET, None)
            .await
        {
            Ok(list) => {
                self.pairs_by_group.insert(
                    id,
                    PairSession {
                        list: Some(list),
                        stale: false,
                    },
                );
            }
            Err(_) => self.pairs_by_group.entry(id).or_default().stale = true,
        }
    }

    pub(super) async fn flush_pairs(&mut self, idx: usize, token: &str) -> Result<(), ApiErr> {
        let pending = self.workspace.groups[idx].pair_removals.clone();
        if !pending.pending() {
            return Ok(());
        }
        let url = self.workspace.groups[idx].url.clone();
        if !self.pair_support(&url).await? {
            return Err(ApiErr::Invalid);
        }
        if pending.disable {
            let reply = self
                .pair_request(
                    &url,
                    token,
                    "v1/pair-games/preference",
                    Method::PUT,
                    Some(json!({"enabled":false,"consentVersion":1})),
                )
                .await?;
            if reply.enabled {
                return Err(ApiErr::Invalid);
            }
            self.workspace.groups[idx].pair_removals = Default::default();
            self.persist();
        } else {
            for id in pending.ids {
                if !valid(&id) {
                    return Err(ApiErr::Invalid);
                }
                let reply = self
                    .pair_request(&url, token, &format!("{PAIRS}/{id}"), Method::DELETE, None)
                    .await?;
                if reply.games.iter().any(|g| g.id == id) {
                    return Err(ApiErr::Invalid);
                }
                self.workspace.groups[idx]
                    .pair_removals
                    .ids
                    .retain(|v| v != &id);
                self.persist();
            }
        }
        Ok(())
    }

    pub async fn pair_action(
        &mut self,
        group_id: &str,
        action: &str,
        id: &str,
        params: Option<Value>,
    ) -> Result<(), String> {
        let idx = self
            .workspace
            .groups
            .iter()
            .position(|g| g.membership.id == group_id)
            .ok_or("请先选择小组。")?;
        let g = &self.workspace.groups[idx];
        if self.active_group_id().as_deref() != Some(group_id)
            || g.pending.is_some()
            || !g.sharing
            || g.challenge_sharing != Some(true)
        {
            return Err("共享状态已变化，请刷新。".into());
        }
        let url = g.url.clone();
        let session = self.pairs_by_group.get(group_id).ok_or("请刷新小组。")?;
        if matches!(action, "remove" | "disable") {
            if action == "disable" {
                self.workspace.groups[idx].pair_removals.disable = true
            } else if valid(id)
                && session
                    .list
                    .as_ref()
                    .is_some_and(|l| l.games.iter().any(|x| x.id == id))
            {
                self.workspace.groups[idx]
                    .pair_removals
                    .ids
                    .push(id.to_owned());
            } else {
                return Err("对局已变化。".into());
            }
            self.pairs_by_group.remove(group_id);
            self.persist();
            let token = win_system::read_token(group_id)?;
            if let Err(err) = self.flush_pairs(idx, &token).await {
                self.notice = Some(err.into_message());
                return Ok(());
            }
            self.load_pairs(idx, &token).await;
            return Ok(());
        }
        if session.stale
            || g.pair_removals.pending()
            || self.offline_by_group.get(group_id) == Some(&true)
        {
            return Err("请联网刷新。".into());
        }
        let state = session
            .list
            .as_ref()
            .filter(|l| l.eligible)
            .ok_or("需要先开启挑战共享。")?;
        let (path, method, body) = match action {
            "enable" => (
                "v1/pair-games/preference".to_owned(),
                Method::PUT,
                json!({"enabled":true,"consentVersion":1}),
            ),
            "accept" | "invite" if state.enabled => {
                let input = params.ok_or("选择不完整。")?;
                let picks = input["picks"]
                    .as_array()
                    .filter(|v| {
                        v.len() == 3
                            && v.iter()
                                .all(|p| matches!(p.as_str(), Some("same" | "different")))
                    })
                    .ok_or("请完成三项预测。")?;
                let mut body = json!({"picks":picks,"consentVersion":1,"expectedStartDay":input["expectedStartDay"].as_str().ok_or("日期无效。")?});
                if action == "invite" {
                    let peer = input["opponentId"]
                        .as_str()
                        .filter(|v| state.candidates.iter().any(|c| c.id == *v))
                        .ok_or("对方暂不可参与。")?;
                    body["opponentId"] = json!(peer);
                    body["requestId"] = json!(input["requestId"]
                        .as_str()
                        .filter(|x| valid(x))
                        .ok_or("请求编号无效。")?);
                    (PAIRS.to_owned(), Method::POST, body)
                } else if valid(id)
                    && state
                        .games
                        .iter()
                        .any(|x| x.id == id && !x.initiator && x.status == "pending")
                {
                    (format!("{PAIRS}/{id}/accept"), Method::PUT, body)
                } else {
                    return Err("对局已变化。".into());
                }
            }
            _ => return Err("请刷新小组。".into()),
        };
        let token = win_system::read_token(group_id)?;
        self.notice = None;
        match self
            .pair_request(&url, &token, &path, method, Some(body))
            .await
        {
            Ok(list) => {
                self.pairs_by_group.insert(
                    group_id.to_owned(),
                    PairSession {
                        list: Some(list),
                        stale: false,
                    },
                );
            }
            Err(err) => {
                self.notice = Some(err.into_message());
                self.load_pairs(idx, &token).await
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;

    #[test]
    fn pending_game_must_not_return_opponent_answers() {
        let mut wire = json!({"serverDay":"2026-12-30","enabled":true,"eligible":true,"candidates":[],
            "games":[{"id":"game","opponentId":"player","nickname":"B","initiator":false,
                    "startDay":"2027-01-01","status":"pending","validDays":0,"picks":[]}]});
        assert!(serde_json::from_value::<PairList>(wire.clone())
            .unwrap()
            .checked()
            .is_ok());
        wire["games"][0]["opponentPicks"] = json!(["same", "same", "different"]);
        assert!(serde_json::from_value::<PairList>(wire)
            .unwrap()
            .checked()
            .is_err());
    }

    #[test]
    fn pending_removal_survives_failed_delivery_and_a_legacy_server() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let server = std::thread::spawn(move || {
            let mut paths = Vec::new();
            let health = r#"{"ready":true,"version":"1.5","capabilities":["pair_guess_v1"]}"#;
            let reply = r#"{"serverDay":"2026-12-30","enabled":true,"eligible":true,"candidates":[],"games":[]}"#;
            for (status, body) in [
                (
                    "200 OK",
                    r#"{"ready":true,"version":"1.4","capabilities":[]}"#,
                ),
                ("200 OK", health),
                ("503 Service Unavailable", "{}"),
                ("200 OK", health),
                ("200 OK", reply),
            ] {
                let (mut stream, _) = listener.accept().unwrap();
                stream
                    .set_read_timeout(Some(Duration::from_secs(5)))
                    .unwrap();
                let mut input = BufReader::new(&stream);
                let mut route = String::new();
                input.read_line(&mut route).unwrap();
                paths.push(route);
                loop {
                    let mut line = String::new();
                    if input.read_line(&mut line).unwrap() == 0 || line == "\r\n" {
                        break;
                    }
                    assert!(
                        !line.to_ascii_lowercase().starts_with("content-length: ")
                            || line.trim().ends_with(" 0")
                    );
                }
                write!(stream,"HTTP/1.1 {status}\r\nContent-Type: application/json\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",body.len()).unwrap();
            }
            paths
        });
        let dir = std::env::temp_dir().join(format!("kmr-pair-{}", uuid::Uuid::new_v4()));
        tauri::async_runtime::block_on(async {
            let mut f = FriendsClient::load(&dir);
            f.workspace.groups.push(
                serde_json::from_value(json!({
                    "membership":{"id":"local","title":"test","nickname":"sample","owner":false},
                    "url":url,"sharing":true,"challengeSharing":true,"pairRemovals":{"ids":["game"]}
                }))
                .unwrap(),
            );
            f.persist();
            assert!(matches!(f.flush_pairs(0, "").await, Err(ApiErr::Invalid)));
            let mut failed = FriendsClient::load(&dir);
            assert!(matches!(
                failed.flush_pairs(0, "").await,
                Err(ApiErr::Network)
            ));
            let mut retry = FriendsClient::load(&dir);
            assert_eq!(retry.workspace.groups[0].pair_removals.ids, vec!["game"]);
            assert!(retry.flush_pairs(0, "").await.is_ok());
            assert!(!FriendsClient::load(&dir).workspace.groups[0]
                .pair_removals
                .pending());
        });
        let paths = server.join().unwrap();
        for i in [0, 1, 3] {
            assert!(paths[i].starts_with("GET /health "));
        }
        assert!(paths[2].starts_with("DELETE /v1/pair-games/game "));
        assert_eq!(paths[2], paths[4]);
        fs::remove_dir_all(dir).unwrap();
    }
}
