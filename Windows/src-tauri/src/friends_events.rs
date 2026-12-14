use super::*;
use reqwest::Method;
use serde_json::{json, Value};

const PATH: &str = "v1/custom-challenges";

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct EventState {
    pub list: Option<EventList>,
    pub legacy_version: Option<String>,
    pub stale: bool,
    pub removals: BTreeMap<String, bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EventList {
    server_day: String,
    items: Vec<Event>,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Event {
    id: String,
    kind: String,
    start_day: String,
    end_day: String,
    status: String,
    target: Option<u32>,
    progress: Option<f64>,
    participants: Option<u32>,
    contributors: Option<u32>,
    completed_day: Option<String>,
    joined: bool,
    can_join: bool,
    can_cancel: bool,
}

fn valid(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 80
        && id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}
impl FriendsClient {
    async fn query_events(&mut self, idx: usize, token: &str) -> Result<(), ApiErr> {
        let url = self.workspace.groups[idx].url.clone();
        if !self
            .event_support
            .get(&url)
            .is_some_and(|(at, _, _)| at.elapsed().as_secs() < 600)
        {
            let h: HealthReply = self
                .fetch_json(&url, "health", Method::GET, None, None)
                .await?;
            let supported = h
                .capabilities
                .unwrap_or_default()
                .iter()
                .any(|s| s == "custom_challenges");
            self.event_support.insert(
                url.clone(),
                (Instant::now(), supported, h.version.unwrap_or_default()),
            );
        }
        let (_, supported, version) = &self.event_support[&url];
        if !supported {
            let events = &mut self.workspace.groups[idx].events;
            events.list = None;
            events.legacy_version = Some(version.clone());
            return Ok(());
        }
        let list: EventList = self
            .fetch_json(&url, PATH, Method::GET, Some(token), None)
            .await?;
        if !list.items.iter().all(|e| valid(&e.id)) {
            return Err(ApiErr::Invalid);
        }
        let events = &mut self.workspace.groups[idx].events;
        events.legacy_version = None;
        events.list = Some(list);
        Ok(())
    }

    pub(super) async fn load_events(&mut self, idx: usize, token: &str) {
        let result = self.query_events(idx, token).await;
        let group = &mut self.workspace.groups[idx];
        if matches!(result, Err(ApiErr::NotFound(_))) {
            self.event_support.remove(&group.url);
        }
        group.events.stale = result.is_err();
        self.persist();
    }

    // The queue is nested in the service/member session and persisted before the first attempt.
    pub(super) async fn flush_events(&mut self, idx: usize, token: &str) -> Result<(), ApiErr> {
        let url = self.workspace.groups[idx].url.clone();
        for (id, cancel) in self.workspace.groups[idx].events.removals.clone() {
            if !valid(&id) {
                return Err(ApiErr::Invalid);
            }
            let result = if cancel {
                self.fetch_json::<Value>(
                    &url,
                    &format!("{PATH}/{id}"),
                    Method::DELETE,
                    Some(token),
                    None,
                )
                .await
            } else {
                self.fetch_json::<Value>(
                    &url,
                    &format!("{PATH}/{id}/participation"),
                    Method::PUT,
                    Some(token),
                    Some(json!({"enabled":false})),
                )
                .await
            };
            match result {
                Ok(_) => {}
                Err(ApiErr::NotFound(_)) => {
                    self.event_support.remove(&url);
                    self.fetch_json::<EventList>(&url, PATH, Method::GET, Some(token), None)
                        .await?;
                }
                Err(ApiErr::Rejected(msg)) => self.notice = Some(msg),
                Err(e) => return Err(e),
            }
            let events = &mut self.workspace.groups[idx].events;
            events.removals.remove(&id);
            events.list = None;
            self.persist();
        }
        Ok(())
    }

    pub async fn event_action(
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
        if g.pending.is_some() || self.active_group_id().as_deref() != Some(group_id) {
            return Err("小组状态已变化。".into());
        }
        let list = g.events.list.as_ref().ok_or("请先刷新。")?;
        let item = list.items.iter().find(|x| x.id == id && valid(id));
        let online = !g.events.stale
            && !self
                .offline_by_group
                .get(group_id)
                .copied()
                .unwrap_or(false);
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let request = match action {
            "create" if online && g.membership.owner => {
                Some((PATH.to_owned(), Method::POST, params))
            }
            "join"
                if online
                    && g.sharing
                    && g.challenge_sharing == Some(true)
                    && item.is_some_and(|i| i.can_join) =>
            {
                Some((
                    format!("{PATH}/{id}/participation"),
                    Method::PUT,
                    Some(json!({"enabled":true,"consentVersion":1})),
                ))
            }
            "cancel" | "exit"
                if item.is_some_and(|i| {
                    if action == "cancel" {
                        i.can_cancel
                    } else {
                        i.joined
                    }
                }) =>
            {
                self.workspace.groups[idx]
                    .events
                    .removals
                    .insert(id.into(), action == "cancel");
                self.persist();
                None
            }
            _ => return Err("该活动当前不可操作，请刷新。".into()),
        };
        self.notice = None;
        if let Err(err) = self.flush_events(idx, &token).await {
            self.workspace.groups[idx].events.stale = true;
            self.notice = Some(err.into_message());
            self.persist();
            return Ok(());
        }
        if let Some((path, method, body)) = request {
            if let Err(err) = self
                .fetch_json::<Value>(&url, &path, method, Some(&token), body)
                .await
            {
                if matches!(err, ApiErr::NotFound(_)) {
                    self.event_support.remove(&url);
                }
                self.notice = Some(err.into_message());
            }
        }
        self.load_events(idx, &token).await;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;

    #[test]
    fn withdrawal_retries_after_restart_and_legacy_service_only_receives_health() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let peer = std::thread::spawn(move || {
            let mut requests = Vec::new();
            for (code, body) in [
                ("503 Service Unavailable", r#"{"message":"offline"}"#),
                ("200 OK", "{}"),
                (
                    "200 OK",
                    r#"{"ready":true,"version":"1.3","capabilities":[]}"#,
                ),
            ] {
                let (mut stream, _) = listener.accept().unwrap();
                stream
                    .set_read_timeout(Some(Duration::from_secs(5)))
                    .unwrap();
                let mut reader = BufReader::new(&stream);
                let mut route = String::new();
                reader.read_line(&mut route).unwrap();
                requests.push(route);
                let mut length = 0usize;
                loop {
                    let mut header = String::new();
                    if reader.read_line(&mut header).unwrap() == 0 || header == "\r\n" {
                        break;
                    }
                    if let Some(n) = header.to_ascii_lowercase().strip_prefix("content-length:") {
                        length = n.trim().parse().unwrap();
                    }
                }
                if length > 0 {
                    let mut bytes = vec![0; length];
                    std::io::Read::read_exact(&mut reader, &mut bytes).unwrap();
                    assert_eq!(
                        serde_json::from_slice::<Value>(&bytes).unwrap(),
                        json!({"enabled":false})
                    );
                }
                write!(stream,"HTTP/1.1 {code}\r\nContent-Type: application/json\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",body.len()).unwrap();
            }
            requests
        });
        let dir = std::env::temp_dir().join(format!("kmr-event-{}", uuid::Uuid::new_v4()));
        tauri::async_runtime::block_on(async {
            let mut f = FriendsClient::load(&dir);
            let group: GroupSession = serde_json::from_value(json!({
                "membership":{"id":"local","title":"test","nickname":"sample","owner":false},
                "url":url,"sharing":true,"events":{"removals":{"event":false}}
            }))
            .unwrap();
            f.workspace.groups.push(group);
            f.persist();
            assert!(matches!(f.flush_events(0, "").await, Err(ApiErr::Network)));
            let mut restarted = FriendsClient::load(&dir);
            assert_eq!(restarted.workspace.groups[0].events.removals.len(), 1);
            assert!(restarted.flush_events(0, "").await.is_ok());
            assert!(FriendsClient::load(&dir).workspace.groups[0]
                .events
                .removals
                .is_empty());
            restarted.load_events(0, "").await;
            restarted.load_events(0, "").await;
            assert_eq!(
                restarted.workspace.groups[0]
                    .events
                    .legacy_version
                    .as_deref(),
                Some("1.3")
            );
        });
        let requests = peer.join().unwrap();
        assert_eq!(requests[0], requests[1]);
        assert!(requests[0].starts_with("PUT /v1/custom-challenges/event/participation "));
        assert!(requests[2].starts_with("GET /health "));
        fs::remove_dir_all(dir).unwrap();
    }
}
