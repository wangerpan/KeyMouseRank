use reqwest::redirect::Policy;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::path::PathBuf;
use std::time::{Duration, Instant};
use url::Url;

use crate::model::{ChallengeScore, SharedScore};
use crate::win_system;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum PendingOp {
    Disable,
    Leave,
    DisableChallenge,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FriendRow {
    pub id: String,
    pub nickname: String,
    pub presses: Option<u64>,
    pub distance: Option<f64>,
    pub top_key: Option<String>,
    pub top_key_count: Option<u64>,
    pub left_clicks: Option<u64>,
    pub right_clicks: Option<u64>,
    pub platform: Option<String>,
    #[serde(default)]
    pub status: Option<String>,
    pub kudos_today: Option<u64>,
    pub kudos_week: Option<u64>,
    pub liked_by_me: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonthlyBoardMember {
    pub id: String,
    pub nickname: String,
    pub presses: Option<u64>,
    pub distance: Option<f64>,
    pub active_days: u64,
    #[serde(default)]
    pub kudos_month: u64,
    #[serde(default)]
    pub kudos_week: u64,
    pub platform: Option<String>,
    pub status: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WeeklyBoardResponse {
    pub week_start: String,
    pub week_end: String,
    pub members: Vec<MonthlyBoardMember>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonthlyBoardResponse {
    pub month: String,
    pub members: Vec<MonthlyBoardMember>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FriendBoard {
    pub members: Vec<FriendRow>,
    pub refreshed_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FriendMembership {
    pub id: String,
    pub title: String,
    pub nickname: String,
    pub owner: bool,
    pub invite: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupAward {
    pub id: String,
    pub kind: String,
    pub week_start: String,
    pub completed: String,
    pub keys: Vec<String>,
    pub meters: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupFunAward {
    pub title: String,
    pub nickname: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupKeyMatch {
    pub keys: Vec<String>,
    pub member_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupWeeklyRecap {
    #[serde(skip_deserializing, skip_serializing_if = "Option::is_none")]
    pub local_meters: Option<f64>,
    pub week_start: String,
    pub week_end: String,
    pub keys: Vec<String>,
    pub meters: f64,
    #[serde(default, rename = "match")]
    pub match_info: Option<GroupKeyMatch>,
    pub fun_awards: Option<Vec<GroupFunAward>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonalMarathonAward {
    pub week_start: String,
    pub completed: String,
    pub tier: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupChallenge {
    pub week_start: String,
    pub week_end: String,
    pub keys: Vec<String>,
    pub meters: f64,
    pub contributors: u64,
    pub marathon_complete: bool,
    pub participating: bool,
    pub awards: Vec<GroupAward>,
    pub snapshot_day: Option<String>,
    pub today_match: Option<GroupKeyMatch>,
    pub recaps: Option<Vec<GroupWeeklyRecap>>,
    pub own_meters: Option<f64>,
    #[serde(default)]
    pub own_key_participation: Option<bool>,
    #[serde(default)]
    pub scroll_meters: Option<f64>,
    #[serde(default)]
    pub own_scroll_meters: Option<f64>,
    #[serde(default)]
    pub scroll_goal: Option<f64>,
    #[serde(default)]
    pub scroll_complete: Option<bool>,
    pub personal_awards: Option<Vec<PersonalMarathonAward>>,
    pub membership: Option<FriendMembership>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChallengeSyncReceipt {
    pub week_start: String,
    pub meters: f64,
    pub synced_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupSession {
    #[serde(default)]
    pub events: friends_events::EventState,
    #[serde(default)]
    pub pair_removals: friends_pairs::PairRemovals,
    pub membership: FriendMembership,
    pub url: String,
    pub sharing: bool,
    pub pending: Option<PendingOp>,
    pub challenge_sharing: Option<bool>,
    pub share_platform: Option<bool>,
    pub challenge_receipt: Option<ChallengeSyncReceipt>,
    #[serde(default)]
    pub cache: BTreeMap<String, FriendBoard>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FriendsWorkspace {
    pub groups: Vec<GroupSession>,
    pub active_group_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionDiagnostic {
    pub ok: bool,
    pub latency_ms: Option<u128>,
    pub version: Option<String>,
    pub capabilities: Vec<String>,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecoveryCodeReply {
    pub recovery_code: String,
    pub expires_at: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupInvitation {
    pub endpoint: Option<String>,
    pub code: String,
}

pub fn resolve_endpoint(raw: &str) -> &str {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        crate::model::OFFICIAL_FRIENDS_ENDPOINT
    } else {
        trimmed
    }
}

pub fn validate_server_url(raw: &str) -> Result<Url, String> {
    let trimmed = raw.trim();
    let url = Url::parse(trimmed).map_err(|_| "服务地址格式无效。".to_string())?;
    let host = url.host_str().ok_or_else(|| "服务地址缺少主机名。".to_string())?;
    if !url.username().is_empty() || url.password().is_some() || url.query().is_some() || url.fragment().is_some() {
        return Err("服务地址不支持附带用户信息、查询参数或锚点。".to_string());
    }
    let scheme = url.scheme();
    let is_loopback = host.eq_ignore_ascii_case("127.0.0.1") || host.eq_ignore_ascii_case("localhost");
    if scheme != "https" && !(scheme == "http" && is_loopback) {
        return Err("远程服务必须使用 HTTPS（仅本机 127.0.0.1 / localhost 联调允许 HTTP）。".to_string());
    }
    let mut normalized = url;
    if normalized.path() == "/" {
        normalized.set_path("");
    }
    Ok(normalized)
}

impl GroupInvitation {
    pub fn parse(raw: &str) -> Option<Self> {
        let url = Url::parse(raw.trim()).ok()?;
        if url.scheme() != "keymouserank" || url.host_str() != Some("join") {
            return None;
        }
        if !url.path().is_empty() || !url.username().is_empty() || url.password().is_some() || url.port().is_some() || url.fragment().is_some() {
            return None;
        }
        let pairs: Vec<(String, String)> = url
            .query_pairs()
            .map(|(k, v)| (k.into_owned(), v.into_owned()))
            .collect();
        if pairs.is_empty() || pairs.len() > 2 {
            return None;
        }
        let code = pairs
            .iter()
            .find(|(k, _)| k == "invite")?
            .1
            .trim()
            .to_uppercase();
        if code.len() != 8 || !code.chars().all(|c| matches!(c, 'A'..='Z' | '2'..='9') && c != 'O' && c != 'I') {
            return None;
        }
        if pairs.len() == 1 {
            return Some(Self { endpoint: None, code });
        }
        let server = &pairs.iter().find(|(k, _)| k == "server")?.1;
        let endpoint = validate_server_url(server).ok()?;
        Some(Self {
            endpoint: Some(endpoint.as_str().trim_end_matches('/').to_string()),
            code,
        })
    }
}

#[derive(Deserialize)]
struct HealthReply {
    ready: bool,
    version: Option<String>,
    capabilities: Option<Vec<String>>,
}

#[derive(Deserialize)]
struct MembershipReply {
    membership: FriendMembership,
    token: String,
    sharing: Option<bool>,
    #[serde(rename = "challengeSharing")]
    challenge_sharing: Option<bool>,
}

#[derive(Deserialize)]
struct MembershipWrapper {
    membership: FriendMembership,
}

#[derive(Deserialize)]
struct ErrorReply {
    message: String,
}

#[derive(Deserialize)]
struct NicknameReply {
    nickname: String,
}

#[derive(Deserialize)]
struct PlatformReply {
    platform: Option<String>,
}

#[derive(Deserialize)]
struct KudosReply {
    day: String,
    #[serde(rename = "targetMemberId")]
    target_member_id: String,
    liked: bool,
    count: u64,
}

#[derive(Deserialize)]
struct InviteReply {
    invite: String,
}

#[derive(Deserialize)]
struct LookupReply {
    title: String,
}

#[derive(Serialize)]
struct PlatformPayload {
    platform: Option<&'static str>,
}

#[derive(Serialize)]
struct StatusPayload {
    status: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatusReply {
    status: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReleaseCheckReply {
    pub tag_name: String,
    pub html_url: String,
}

impl ReleaseCheckReply {
    fn github_release(location: &str) -> Option<Self> {
        let tag = location.strip_prefix("https://github.com/wangerpan/KeyMouseRank/releases/tag/")?;
        let mut parts = tag.strip_prefix('v')?.split('.');
        for _ in 0..3 {
            let part = parts.next()?;
            if part.is_empty() || !part.bytes().all(|b| b.is_ascii_digit()) {
                return None;
            }
        }
        parts.next().is_none().then(|| Self {
            tag_name: tag.to_owned(),
            html_url: location.to_owned(),
        })
    }
}

#[test]
fn github_release_only_accepts_stable_project_tags() {
    let base = "https://github.com/wangerpan/KeyMouseRank/releases/tag/";
    let parse = |tag: &str| ReleaseCheckReply::github_release(&format!("{base}{tag}"));
    assert_eq!(parse("v1.4.1").unwrap().tag_name, "v1.4.1");
    for invalid in ["v1.4.1-beta", "v1.4.1/other", "../v1.4.1", "v1.4.1?next=x", "v1."] {
        assert!(parse(invalid).is_none());
    }
    assert!(ReleaseCheckReply::github_release("https://github.com/other/app/releases/tag/v1.4.1").is_none());
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FriendsStateSnapshot {
    pub board_synced_day: Option<String>,
    pub workspace: FriendsWorkspace,
    pub active_group_id: Option<String>,
    pub challenges_by_group: HashMap<String, GroupChallenge>,
    pub monthly_boards_by_group: HashMap<String, MonthlyBoardResponse>,
    pub weekly_boards_by_group: HashMap<String, WeeklyBoardResponse>,
    pub my_status_by_group: HashMap<String, String>,
    pub pairs_by_group: HashMap<String, friends_pairs::PairSession>,
    pub offline_by_group: HashMap<String, bool>,
    pub managed_members_by_group: HashMap<String, Vec<FriendRow>>,
    pub notice: Option<String>,
}

#[path = "friends_events.rs"]
mod friends_events;
#[path = "friends_pairs.rs"]
mod friends_pairs;

pub struct FriendsClient {
    board_synced_day: Option<String>,
    event_support: HashMap<String,(Instant,bool,String,bool)>,
    state_path: PathBuf,
    pub workspace: FriendsWorkspace,
    pub challenges_by_group: HashMap<String, GroupChallenge>,
    pub monthly_boards_by_group: HashMap<String, MonthlyBoardResponse>,
    pub weekly_boards_by_group: HashMap<String, WeeklyBoardResponse>,
    pub my_status_by_group: HashMap<String, String>,
    pub pairs_by_group: HashMap<String, friends_pairs::PairSession>,
    pub offline_by_group: HashMap<String, bool>,
    pub managed_members_by_group: HashMap<String, Vec<FriendRow>>,
    pub notice: Option<String>,
    http: reqwest::Client,
}

impl FriendsClient {
    pub fn load(data_dir: &PathBuf) -> Self {
        let state_path = data_dir.join("friends_state.json");
        let workspace: FriendsWorkspace = fs::read(&state_path)
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default();

        let http = reqwest::Client::builder()
            .redirect(Policy::none())
            .timeout(Duration::from_secs(10))
            .build()
            .expect("reqwest client");

        Self {
            state_path,
            workspace,
            board_synced_day: None,
            event_support: HashMap::new(),
            challenges_by_group: HashMap::new(),
            monthly_boards_by_group: HashMap::new(),
            weekly_boards_by_group: HashMap::new(),
            my_status_by_group: HashMap::new(),
            pairs_by_group: HashMap::new(),
            offline_by_group: HashMap::new(),
            managed_members_by_group: HashMap::new(),
            notice: None,
            http,
        }
    }

    pub fn active_group_id(&self) -> Option<String> {
        if let Some(id) = &self.workspace.active_group_id {
            if self.workspace.groups.iter().any(|g| &g.membership.id == id) {
                return Some(id.clone());
            }
        }
        self.workspace.groups.first().map(|g| g.membership.id.clone())
    }

    pub fn active_flags(&self) -> (HashSet<String>, HashSet<String>) {
        let shared = self
            .workspace
            .groups
            .iter()
            .filter(|g| g.sharing)
            .map(|g| g.membership.id.clone())
            .collect();
        let challenge = self
            .workspace
            .groups
            .iter()
            .filter(|g| g.sharing && g.challenge_sharing == Some(true))
            .map(|g| g.membership.id.clone())
            .collect();
        (shared, challenge)
    }

    pub fn snapshot(&self) -> FriendsStateSnapshot {
        FriendsStateSnapshot {
            board_synced_day: self.board_synced_day.clone(),
            workspace: self.workspace.clone(),
            active_group_id: self.active_group_id(),
            challenges_by_group: self.challenges_by_group.clone(),
            monthly_boards_by_group: self.monthly_boards_by_group.clone(),
            weekly_boards_by_group: self.weekly_boards_by_group.clone(),
            my_status_by_group: self.my_status_by_group.clone(),
            pairs_by_group: self.pairs_by_group.clone(),
            offline_by_group: self.offline_by_group.clone(),
            managed_members_by_group: self.managed_members_by_group.clone(),
            notice: self.notice.clone(),
        }
    }

    fn persist(&self) {
        if let Some(parent) = self.state_path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        if let Ok(bytes) = serde_json::to_vec(&self.workspace) {
            let tmp = self.state_path.with_extension("json.tmp");
            if fs::write(&tmp, &bytes).is_ok() {
                let _ = fs::rename(&tmp, &self.state_path);
            }
        }
    }

    pub async fn test_connection(&self, endpoint: &str) -> ConnectionDiagnostic {
        let url = match validate_server_url(resolve_endpoint(endpoint)) {
            Ok(u) => u,
            Err(msg) => {
                return ConnectionDiagnostic {
                    ok: false,
                    latency_ms: None,
                    version: None,
                    capabilities: Vec::new(),
                    message: msg,
                }
            }
        };
        let target = format!("{}/health", url.as_str().trim_end_matches('/'));
        let start = Instant::now();
        match self.http.get(&target).send().await {
            Ok(resp) => {
                let ms = start.elapsed().as_millis();
                if resp.status().is_success() {
                    if let Ok(health) = resp.json::<HealthReply>().await {
                        if health.ready {
                            let ver = health.version.clone().unwrap_or_else(|| "1.0".to_string());
                            let capabilities = health.capabilities.unwrap_or_default();
                            let pair_note = if capabilities.iter().any(|item| item == "pair_guess_v1") {
                                "支持双人赛"
                            } else {
                                "此服务暂不支持双人赛"
                            };
                            return ConnectionDiagnostic {
                                ok: true,
                                latency_ms: Some(ms),
                                version: health.version,
                                capabilities,
                                message: format!("连接成功 · 延迟 {ms} ms · 服务端 v{ver} · {pair_note}"),
                            };
                        }
                    }
                }
                ConnectionDiagnostic {
                    ok: false,
                    latency_ms: Some(ms),
                    version: None,
                    capabilities: Vec::new(),
                    message: "服务返回了异常状态。".to_string(),
                }
            }
            Err(_) => ConnectionDiagnostic {
                ok: false,
                latency_ms: None,
                version: None,
                capabilities: Vec::new(),
                message: "无法连接到服务地址，请检查网络或 TLS 配置。".to_string(),
            },
        }
    }

    async fn fetch_json<T: for<'de> Deserialize<'de>>(
        &self,
        base: &str,
        path: &str,
        method: reqwest::Method,
        token: Option<&str>,
        body: Option<serde_json::Value>,
    ) -> Result<T, ApiErr> {
        let full = format!("{}/{}", base.trim_end_matches('/'), path.trim_start_matches('/'));
        let mut req = self.http.request(method, &full).header("Accept", "application/json");
        if let Some(t) = token {
            req = req.header("Authorization", format!("Bearer {t}"));
        }
        if let Some(payload) = body {
            req = req.json(&payload);
        }
        let resp = req.send().await.map_err(|_| ApiErr::Network)?;
        let status = resp.status();
        if status.as_u16() == 401 && token.is_some() {
            return Err(ApiErr::Expired);
        }
        let text = resp.text().await.map_err(|_| ApiErr::Invalid)?;
        if !status.is_success() {
            let msg = serde_json::from_str::<ErrorReply>(&text)
                .map(|e| e.message)
                .unwrap_or_else(|_| {
                    if status.as_u16() == 404 {
                        "找不到该功能。".to_string()
                    } else {
                        "好友榜服务暂不可用。".to_string()
                    }
                });
            if status.as_u16() == 404 {
                return Err(ApiErr::NotFound(msg));
            }
            if status.as_u16() == 429 {
                return Err(ApiErr::Rejected("操作过于频繁，请稍后再试。".to_owned()));
            }
            if status.is_server_error() {
                return Err(ApiErr::Network);
            }
            if path.starts_with("v1/custom-challenges") && !matches!(status.as_u16(), 403 | 409) {
                return Err(ApiErr::Invalid);
            }
            return Err(ApiErr::Rejected(msg));
        }
        serde_json::from_str::<T>(&text).map_err(|_| ApiErr::Invalid)
    }

    pub async fn lookup_invitation(&self, endpoint: &str, invite: &str) -> Result<String, String> {
        let url = validate_server_url(resolve_endpoint(endpoint))?;
        let reply: LookupReply = self
            .fetch_json(
                url.as_str(),
                "v1/invitations/lookup",
                reqwest::Method::POST,
                None,
                Some(serde_json::json!({ "invite": invite.trim().to_uppercase() })),
            )
            .await
            .map_err(|e| e.into_message())?;
        Ok(reply.title)
    }

    pub async fn join_or_create(
        &mut self,
        endpoint: &str,
        create: bool,
        title: Option<String>,
        invite: Option<String>,
        nickname: String,
    ) -> Result<GroupSession, String> {
        let url = validate_server_url(resolve_endpoint(endpoint))?;
        if !create {
            let code = invite.as_deref().unwrap_or_default().trim().to_ascii_uppercase();
            if let Some(existing) = self.workspace.groups.iter().find(|g| {
                !code.is_empty() && g.membership.invite.as_deref() == Some(code.as_str())
                    && g.url.trim_end_matches('/') == url.as_str().trim_end_matches('/')
            }).cloned() {
                self.select_group(&existing.membership.id);
                return Ok(existing);
            }
        }
        let path = if create { "v1/groups" } else { "v1/memberships" };
        let body = if create {
            serde_json::json!({ "title": title.unwrap_or_default(), "nickname": nickname })
        } else {
            serde_json::json!({ "invite": invite.unwrap_or_default().trim().to_uppercase(), "nickname": nickname })
        };
        let reply: MembershipReply = self
            .fetch_json(url.as_str(), path, reqwest::Method::POST, None, Some(body))
            .await
            .map_err(|e| match e {
                ApiErr::Network | ApiErr::Invalid =>
                    "尚未确认是否加入。请先检查小组列表，或向群主核对昵称后再试。".to_string(),
                other => other.into_message(),
            })?;

        win_system::store_token(&reply.membership.id, &reply.token)?;
        let session = GroupSession {
            events: Default::default(),
            pair_removals: Default::default(),
            membership: reply.membership.clone(),
            url: url.to_string(),
            sharing: reply.sharing.unwrap_or(true),
            pending: None,
            challenge_sharing: reply.challenge_sharing,
            share_platform: Some(false),
            challenge_receipt: None,
            cache: BTreeMap::new(),
        };
        self.workspace.groups.retain(|g| g.membership.id != session.membership.id);
        self.workspace.active_group_id = Some(session.membership.id.clone());
        self.workspace.groups.push(session.clone());
        self.persist();
        Ok(session)
    }

    pub async fn recover_membership(&mut self, endpoint: &str, code: &str) -> Result<GroupSession, String> {
        let url = validate_server_url(resolve_endpoint(endpoint))?;
        let reply: MembershipReply = self
            .fetch_json(
                url.as_str(),
                "v1/membership/recover",
                reqwest::Method::POST,
                None,
                Some(serde_json::json!({ "recoveryCode": code.trim().to_uppercase() })),
            )
            .await
            .map_err(|e| e.into_message())?;

        win_system::store_token(&reply.membership.id, &reply.token)?;
        let session = GroupSession {
            events: Default::default(),
            pair_removals: Default::default(),
            membership: reply.membership.clone(),
            url: url.to_string(),
            sharing: reply.sharing.unwrap_or(true),
            pending: None,
            challenge_sharing: reply.challenge_sharing,
            share_platform: Some(false),
            challenge_receipt: None,
            cache: BTreeMap::new(),
        };
        self.workspace.groups.retain(|g| g.membership.id != session.membership.id);
        self.workspace.active_group_id = Some(session.membership.id.clone());
        self.workspace.groups.push(session.clone());
        self.persist();
        Ok(session)
    }

    pub async fn synchronize(
        &mut self,
        group_id: &str,
        day: &str,
        scores: Vec<SharedScore>,
        challenge_scores: Vec<ChallengeScore>,
    ) -> Result<bool, String> {
        let Some(idx) = self.workspace.groups.iter().position(|g| g.membership.id == group_id) else {
            return Ok(false);
        };
        let state = self.workspace.groups[idx].clone();
        let token = win_system::read_token(group_id)?;

        if state.pending == Some(PendingOp::Leave) {
            match self
                .fetch_json::<serde_json::Value>(&state.url, "v1/membership", reqwest::Method::DELETE, Some(&token), None)
                .await
            {
                Ok(_) | Err(ApiErr::Expired) => {
                    self.reset_local_membership(group_id);
                    return Ok(true);
                }
                Err(e) => return self.handle_sync_err(group_id, e),
            }
        }

        if state.pending == Some(PendingOp::Disable) {
            match self
                .fetch_json::<serde_json::Value>(
                    &state.url,
                    "v1/sharing",
                    reqwest::Method::PUT,
                    Some(&token),
                    Some(serde_json::json!({ "enabled": false })),
                )
                .await
            {
                Ok(_) => {
                    if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
                        g.pending = None;
                        g.pair_removals = Default::default();
                    }
                    self.persist();
                }
                Err(e) => return self.handle_sync_err(group_id, e),
            }
        }

        if state.pending == Some(PendingOp::DisableChallenge) {
            match self
                .fetch_json::<serde_json::Value>(
                    &state.url,
                    "v1/challenge-sharing",
                    reqwest::Method::PUT,
                    Some(&token),
                    Some(serde_json::json!({ "enabled": false })),
                )
                .await
            {
                Ok(_) => {
                    if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
                        g.pending = None;
                        g.pair_removals = Default::default();
                    }
                    self.persist();
                }
                Err(e) => return self.handle_sync_err(group_id, e),
            }
        }

        // Withdrawals take priority. A downgraded server must not block regular group sync.
        if let Err(ApiErr::Expired) = self.flush_pairs(idx, &token).await {
            return self.handle_sync_err(group_id, ApiErr::Expired);
        }
        if let Err(e) = self.flush_events(idx, &token).await {
            return self.handle_sync_err(group_id, e);
        }
        let current_sharing = self
            .workspace
            .groups
            .iter()
            .find(|g| g.membership.id == group_id)
            .map(|g| g.sharing)
            .unwrap_or(false);

        if current_sharing && !scores.is_empty() {
            if let Err(e) = self
                .fetch_json::<serde_json::Value>(
                    &state.url,
                    "v1/scores",
                    reqwest::Method::PUT,
                    Some(&token),
                    Some(serde_json::json!({ "scores": scores })),
                )
                .await
            {
                return self.handle_sync_err(group_id, e);
            }
            self.board_synced_day = Some(crate::time_util::today_key());
        }

        if let Ok(challenge) = self
            .fetch_json::<GroupChallenge>(&state.url, "v1/challenges", reqwest::Method::GET, Some(&token), None)
            .await
        {
            if let Some(m) = &challenge.membership {
                if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
                    g.membership = m.clone();
                }
            }
            self.challenges_by_group.insert(group_id.to_string(), challenge);
        }

        let is_challenge_active = self
            .workspace
            .groups
            .iter()
            .find(|g| g.membership.id == group_id)
            .map(|g| g.sharing && g.challenge_sharing == Some(true))
            .unwrap_or(false);

        if is_challenge_active {
            if let Some(ch) = self.challenges_by_group.get(group_id).cloned() {
                if !ch.participating {
                    if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
                        self.pairs_by_group.remove(group_id);
                        g.challenge_sharing = Some(false);
                        g.challenge_receipt = None;
                    }
                } else if !challenge_scores.is_empty() {
                    if let Ok(updated) = self
                        .fetch_json::<GroupChallenge>(
                            &state.url,
                            "v1/challenge-scores",
                            reqwest::Method::PUT,
                            Some(&token),
                            Some(serde_json::json!({ "scores": challenge_scores })),
                        )
                        .await
                    {
                        if let Some(meters) = updated.own_meters {
                            if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
                                g.challenge_receipt = Some(ChallengeSyncReceipt {
                                    week_start: updated.week_start.clone(),
                                    meters,
                                    synced_at: chrono::Utc::now().to_rfc3339(),
                                });
                            }
                        }
                        self.challenges_by_group.insert(group_id.to_string(), updated);
                    }
                }
            }
        }

        // Project only the authenticated user's previously authorized counters for this group.
        if let Some(challenge) = self.challenges_by_group.get_mut(group_id) {
            if let Some(weeks) = &mut challenge.recaps {
                for week in weeks {
                    week.local_meters = None;
                    if is_challenge_active && challenge.participating {
                        let total: f64 = challenge_scores.iter()
                            .filter(|r| r.day >= week.week_start && r.day <= week.week_end)
                            .map(|r| r.meters).sum();
                        if total > 0.0 { week.local_meters = Some(total); }
                    }
                }
            }
        }

        match self
            .fetch_json::<Vec<FriendRow>>(
                &state.url,
                &format!("v1/board?day={day}"),
                reqwest::Method::GET,
                Some(&token),
                None,
            )
            .await
        {
            Ok(members) => {
                if let Some(self_row) = members.iter().find(|m| m.id == group_id) {
                    if let Some(st) = &self_row.status {
                        self.my_status_by_group.insert(group_id.to_string(), st.clone());
                    } else {
                        self.my_status_by_group.remove(group_id);
                    }
                }
                if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
                    g.cache.insert(
                        day.to_string(),
                        FriendBoard {
                            members,
                            refreshed_at: chrono::Utc::now().to_rfc3339(),
                        },
                    );
                }
                self.offline_by_group.insert(group_id.to_string(), false);
                self.notice = None;
                self.load_events(idx,&token).await;
                self.load_pairs(idx, &token).await;
                Ok(false)
            }
            Err(e) => self.handle_sync_err(group_id, e),
        }
    }

    pub async fn set_sharing(&mut self, group_id: &str, enabled: bool) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        if !enabled {
            g.sharing = false;
            self.pairs_by_group.remove(group_id);
            g.challenge_sharing = Some(false);
            g.share_platform = Some(false);
            g.challenge_receipt = None;
            g.pending = Some(PendingOp::Disable);
            g.cache.clear();
            self.my_status_by_group.remove(group_id);
            self.monthly_boards_by_group.remove(group_id);
            self.weekly_boards_by_group.remove(group_id);
            self.persist();
            return Ok(());
        }
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        self.fetch_json::<serde_json::Value>(
            &url,
            "v1/sharing",
            reqwest::Method::PUT,
            Some(&token),
            Some(serde_json::json!({ "enabled": true })),
        )
        .await
        .map_err(|e| e.into_message())?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.sharing = true;
        }
        self.persist();
        Ok(())
    }

    pub async fn set_member_status(&mut self, group_id: &str, status: Option<String>) -> Result<Option<String>, String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        if !g.sharing {
            return Err("请先开启榜单共享。".to_string());
        }
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let body = serde_json::to_value(StatusPayload { status }).unwrap();
        let reply: StatusReply = self
            .fetch_json(&url, "v1/membership/status", reqwest::Method::PUT, Some(&token), Some(body))
            .await
            .map_err(|e| match e {
                ApiErr::NotFound(_) => "当前好友榜服务暂不支持手动状态标签（需将服务端升级至 v1.3）。".to_string(),
                other => other.into_message(),
            })?;
        if let Some(st) = &reply.status {
            self.my_status_by_group.insert(group_id.to_string(), st.clone());
        } else {
            self.my_status_by_group.remove(group_id);
        }
        Ok(reply.status)
    }

    pub async fn fetch_weekly_board(&mut self, group_id: &str) -> Result<WeeklyBoardResponse, String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let reply: WeeklyBoardResponse = self
            .fetch_json(&url, "v1/board?period=week", reqwest::Method::GET, Some(&token), None)
            .await
            .map_err(|e| match e {
                ApiErr::NotFound(_) => "当前好友榜服务暂不支持周度榜单（需将服务端升级至 v1.3）。".to_string(),
                other => other.into_message(),
            })?;
        self.weekly_boards_by_group.insert(group_id.to_string(), reply.clone());
        Ok(reply)
    }

    pub async fn fetch_monthly_board(&mut self, group_id: &str, month: &str) -> Result<MonthlyBoardResponse, String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let reply: MonthlyBoardResponse = self
            .fetch_json(&url, &format!("v1/board?month={month}"), reqwest::Method::GET, Some(&token), None)
            .await
            .map_err(|e| match e {
                ApiErr::NotFound(_) => "当前好友榜服务暂不支持月度榜单（需将服务端升级至 v1.3）。".to_string(),
                other => other.into_message(),
            })?;
        self.monthly_boards_by_group.insert(group_id.to_string(), reply.clone());
        Ok(reply)
    }

    pub async fn check_latest_release(&self, metadata_url: &str) -> Result<ReleaseCheckReply, String> {
        let resp = self
            .http
            .get(metadata_url)
            .header("Accept", "application/json")
            .header("User-Agent", "KeyMouseRank-Windows")
            .send()
            .await
            .map_err(|e| format!("检查更新失败: {e}"))?;
        if resp.status() == reqwest::StatusCode::NOT_FOUND
            && metadata_url == "https://keymouserank.objwep.chatgpt.site/releases/latest.json"
        {
            let latest = self.http
                .head("https://github.com/wangerpan/KeyMouseRank/releases/latest")
                .header("User-Agent", "KeyMouseRank-Windows")
                .send().await.map_err(|e| format!("检查更新失败: {e}"))?;
            if latest.status() == reqwest::StatusCode::FOUND {
                return latest.headers().get(reqwest::header::LOCATION)
                    .and_then(|value| value.to_str().ok())
                    .and_then(ReleaseCheckReply::github_release)
                    .ok_or_else(|| "发布信息格式无效。".to_string());
            }
        }
        if !resp.status().is_success() {
            return Err("暂时无法获取最新版本信息。".to_string());
        }
        resp.json::<ReleaseCheckReply>()
            .await
            .map_err(|_| "发布信息格式无效。".to_string())
    }

    pub async fn set_challenge_sharing(&mut self, group_id: &str, enabled: bool) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        if !enabled {
            self.pairs_by_group.remove(group_id);
            g.challenge_sharing = Some(false);
            g.challenge_receipt = None;
            g.pending = Some(PendingOp::DisableChallenge);
            g.cache.clear();
            self.persist();
            return Ok(());
        }
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        self.fetch_json::<serde_json::Value>(
            &url,
            "v1/challenge-sharing",
            reqwest::Method::PUT,
            Some(&token),
            Some(serde_json::json!({ "enabled": true })),
        )
        .await
        .map_err(|e| e.into_message())?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.challenge_sharing = Some(true);
        }
        self.persist();
        Ok(())
    }

    pub async fn set_share_platform(&mut self, group_id: &str, enabled: bool) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        if !g.sharing {
            return Err("请先开启榜单共享。".to_string());
        }
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let body = serde_json::to_value(PlatformPayload {
            platform: if enabled { Some("windows") } else { None },
        })
        .unwrap();
        let reply: PlatformReply = self
            .fetch_json(&url, "v1/membership/platform", reqwest::Method::PUT, Some(&token), Some(body))
            .await
            .map_err(|e| match e {
                ApiErr::NotFound(_) => "当前好友榜服务暂不支持展示设备平台（需将服务端升级至 v1.2）。".to_string(),
                other => other.into_message(),
            })?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.share_platform = Some(reply.platform.is_some());
        }
        self.persist();
        Ok(())
    }

    pub async fn toggle_kudos(&mut self, group_id: &str, target_member_id: &str, day: &str) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let url = g.url.clone();
        let currently_liked = g
            .cache
            .get(day)
            .and_then(|b| b.members.iter().find(|m| m.id == target_member_id))
            .and_then(|m| m.liked_by_me)
            .unwrap_or(false);
        let token = win_system::read_token(group_id)?;
        let reply: KudosReply = if currently_liked {
            self.fetch_json(
                &url,
                &format!("v1/kudos?targetMemberId={target_member_id}&day={day}"),
                reqwest::Method::DELETE,
                Some(&token),
                None,
            )
            .await
        } else {
            self.fetch_json(
                &url,
                "v1/kudos",
                reqwest::Method::POST,
                Some(&token),
                Some(serde_json::json!({ "targetMemberId": target_member_id, "day": day })),
            )
            .await
        }
        .map_err(|e| match e {
            ApiErr::NotFound(_) => "当前好友榜服务暂不支持点赞功能（需将服务端升级至 v1.2）。".to_string(),
            other => other.into_message(),
        })?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            if let Some(board) = g.cache.get_mut(&reply.day) {
                if let Some(row) = board.members.iter_mut().find(|m| m.id == reply.target_member_id) {
                    let was = row.liked_by_me.unwrap_or(false);
                    row.liked_by_me = Some(reply.liked);
                    row.kudos_today = Some(reply.count);
                    let prev_week = row.kudos_week.unwrap_or(0);
                    row.kudos_week = Some(if reply.liked && !was {
                        prev_week + 1
                    } else if !reply.liked && was {
                        prev_week.saturating_sub(1)
                    } else {
                        prev_week
                    });
                }
            }
        }
        self.persist();
        Ok(())
    }

    pub async fn update_nickname(&mut self, group_id: &str, nickname: &str) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let reply: NicknameReply = self
            .fetch_json(
                &url,
                "v1/membership/nickname",
                reqwest::Method::PUT,
                Some(&token),
                Some(serde_json::json!({ "nickname": nickname })),
            )
            .await
            .map_err(|e| e.into_message())?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.membership.nickname = reply.nickname;
        }
        self.persist();
        Ok(())
    }

    pub async fn transfer_owner(&mut self, group_id: &str, target_member_id: &str) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let reply: MembershipWrapper = self
            .fetch_json(
                &url,
                "v1/group/transfer-owner",
                reqwest::Method::POST,
                Some(&token),
                Some(serde_json::json!({ "targetMemberId": target_member_id })),
            )
            .await
            .map_err(|e| e.into_message())?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.membership = reply.membership;
        }
        self.managed_members_by_group.remove(group_id);
        self.persist();
        Ok(())
    }

    pub async fn generate_recovery_code(&self, group_id: &str) -> Result<RecoveryCodeReply, String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let token = win_system::read_token(group_id)?;
        self.fetch_json(&g.url, "v1/membership/recovery", reqwest::Method::POST, Some(&token), None)
            .await
            .map_err(|e| e.into_message())
    }

    pub async fn rotate_invite(&mut self, group_id: &str) -> Result<String, String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let url = g.url.clone();
        let token = win_system::read_token(group_id)?;
        let reply: InviteReply = self
            .fetch_json(&url, "v1/invite", reqwest::Method::POST, Some(&token), None)
            .await
            .map_err(|e| e.into_message())?;
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.membership.invite = Some(reply.invite.clone());
        }
        self.persist();
        Ok(reply.invite)
    }

    pub async fn load_members(&mut self, group_id: &str) -> Result<Vec<FriendRow>, String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let token = win_system::read_token(group_id)?;
        let rows: Vec<FriendRow> = self
            .fetch_json(&g.url, "v1/members", reqwest::Method::GET, Some(&token), None)
            .await
            .map_err(|e| e.into_message())?;
        self.managed_members_by_group.insert(group_id.to_string(), rows.clone());
        Ok(rows)
    }

    pub async fn remove_member(&mut self, group_id: &str, member_id: &str) -> Result<(), String> {
        let Some(g) = self.workspace.groups.iter().find(|g| g.membership.id == group_id) else {
            return Err("未找到小组".to_string());
        };
        let token = win_system::read_token(group_id)?;
        self.fetch_json::<serde_json::Value>(
            &g.url,
            &format!("v1/members/{member_id}"),
            reqwest::Method::DELETE,
            Some(&token),
            None,
        )
        .await
        .map_err(|e| e.into_message())?;
        let _ = self.load_members(group_id).await;
        Ok(())
    }

    pub fn request_leave(&mut self, group_id: &str) {
        if let Some(g) = self.workspace.groups.iter_mut().find(|g| g.membership.id == group_id) {
            g.sharing = false;
            self.pairs_by_group.remove(group_id);
            g.challenge_sharing = Some(false);
            g.share_platform = Some(false);
            g.challenge_receipt = None;
            g.pending = Some(PendingOp::Leave);
            g.cache.clear();
        }
        self.persist();
    }

    pub fn select_group(&mut self, group_id: &str) {
        if self.workspace.groups.iter().any(|g| g.membership.id == group_id) {
            self.workspace.active_group_id = Some(group_id.to_string());
            self.persist();
        }
    }

    pub fn force_remove_local_group(&mut self, group_id: &str) {
        self.reset_local_membership(group_id);
        self.notice = None;
    }

    fn reset_local_membership(&mut self, group_id: &str) {
        self.pairs_by_group.remove(group_id);
        win_system::delete_token(group_id);
        self.workspace.groups.retain(|g| g.membership.id != group_id);
        if self.workspace.active_group_id.as_deref() == Some(group_id) {
            self.workspace.active_group_id = self.workspace.groups.first().map(|g| g.membership.id.clone());
        }
        self.offline_by_group.remove(group_id);
        self.challenges_by_group.remove(group_id);
        self.managed_members_by_group.remove(group_id);
        self.persist();
    }

    fn handle_sync_err(&mut self, group_id: &str, err: ApiErr) -> Result<bool, String> {
        match err {
            ApiErr::Expired => {
                self.reset_local_membership(group_id);
                self.notice = Some("你已退出小组，或小组已被解散。".to_string());
                Ok(true)
            }
            ApiErr::Network => {
                self.offline_by_group.insert(group_id.to_string(), true);
                self.notice = Some("暂时无法连接好友榜服务。".to_string());
                Ok(false)
            }
            ApiErr::NotFound(msg) | ApiErr::Rejected(msg) => {
                self.offline_by_group.insert(group_id.to_string(), false);
                self.notice = Some(msg.clone());
                Err(msg)
            }
            ApiErr::Invalid => {
                self.offline_by_group.insert(group_id.to_string(), false);
                let msg = "好友榜服务返回了无法识别的结果。".to_string();
                self.notice = Some(msg.clone());
                Err(msg)
            }
        }
    }
}

enum ApiErr {
    Network,
    Expired,
    Invalid,
    NotFound(String),
    Rejected(String),
}

impl ApiErr {
    fn into_message(self) -> String {
        match self {
            ApiErr::Network => "暂时无法连接好友榜服务。".to_string(),
            ApiErr::Expired => "你已退出小组，或小组已被解散。".to_string(),
            ApiErr::Invalid => "好友榜服务返回了无法识别的结果。".to_string(),
            ApiErr::NotFound(msg) | ApiErr::Rejected(msg) => msg,
        }
    }
}
