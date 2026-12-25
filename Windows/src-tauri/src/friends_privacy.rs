use super::*;
use reqwest::Method;
use serde_json::{json, Value};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Mutex,
};

static PAUSE: AtomicBool = AtomicBool::new(true);
const UNSAVED: &str = "本机未保存，未提交，请重新确认。";
const UNVERIFIED: &str = "身份待核对，服务端删除未确认。";
const REMOVALS: [&str; 4] = ["leave", "disable", "disableChallenge", "disablePlatform"];

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Remote {
    service_id: String,
    group_id: String,
    member_id: String,
    role_version: u64,
    member_count: u64,
    owner: bool,
    sharing: Option<bool>,
    challenge_sharing: Option<bool>,
    share_platform: Option<bool>,
    basic_version: u64,
    challenge_version: u64,
    platform_version: u64,
}

impl Remote {
    fn version(&self, kind: &str) -> u64 {
        if kind.ends_with("Challenge") {
            self.challenge_version
        } else if kind.ends_with("Platform") {
            self.platform_version
        } else {
            self.basic_version
        }
    }

    fn operation(&self, kind: &str, target: Option<&str>) -> Value {
        let mut op = json!({
            "serviceId":self.service_id,"groupId":self.group_id,"memberId":self.member_id,
            "kind":kind,"version":self.version(kind),"roleVersion":self.role_version,
            "memberCount":self.member_count,"requestId":uuid::Uuid::new_v4().to_string()
        });
        if let Some(id) = target {
            op["targetMemberId"] = json!(id);
        }
        if kind == "enablePlatform" {
            op["platform"] = json!("windows");
        }
        op
    }

    fn matches(&self, op: &Value) -> bool {
        op["serviceId"] == self.service_id
            && op["groupId"] == self.group_id
            && op["memberId"] == self.member_id
    }
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Removal {
    kind: String,
    operation: Option<Value>,
    issue: Option<String>,
    requires_review: bool,
}

#[derive(Clone, Debug, Default, Deserialize, Serialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Privacy {
    pub(super) identity_verified: bool,
    remote: Option<Remote>,
    pub(super) blocked: bool,
    pub(crate) sharing_paused: bool,
    #[serde(skip_deserializing)]
    pub(crate) pause_unsaved: bool,
    stale_leave: bool,
    pub(super) pending: Vec<Removal>,
    pub(super) recovered: bool,
    pub(super) withdrawn: bool,
    #[serde(skip_deserializing)]
    unsaved: bool,
    unresolved_dissolve: Option<Value>,
}

#[derive(Deserialize)]
struct Receipt {
    operation: Value,
    covered: Vec<String>,
    remote: Option<Remote>,
}

impl Receipt {
    fn checked(self, op: &Value) -> Result<Self, ApiErr> {
        let kind = op["kind"].as_str().ok_or(ApiErr::Invalid)?;
        if &self.operation != op || !self.covered.iter().any(|k| k == kind) {
            return Err(ApiErr::Invalid);
        }
        let expected = match kind {
            "leave" | "dissolve" => 4,
            "disable" => 3,
            _ => 1,
        };
        if self.covered.len() != expected {
            return Err(ApiErr::Invalid);
        }
        if matches!(kind, "disable" | "leave" | "dissolve")
            && !REMOVALS[1..]
                .iter()
                .all(|k| self.covered.iter().any(|x| x == k))
        {
            return Err(ApiErr::Invalid);
        }
        if !matches!(kind, "leave" | "dissolve") {
            let r = self.remote.as_ref().ok_or(ApiErr::Invalid)?;
            if !r.matches(op)
                || (kind != "transfer"
                    && op["version"].as_u64().and_then(|v| v.checked_add(1))
                        != Some(r.version(kind)))
            {
                return Err(ApiErr::Invalid);
            }
            let ok = match kind {
                "transfer" => {
                    !r.owner
                        && op["roleVersion"]
                            .as_u64()
                            .is_some_and(|v| v < r.role_version)
                }
                "disable" => {
                    r.sharing == Some(false)
                        && r.share_platform == Some(false)
                        && r.challenge_sharing == Some(false)
                }
                "disablePlatform" => r.share_platform == Some(false),
                "disableChallenge" => r.challenge_sharing == Some(false),
                "enablePlatform" => r.sharing == Some(true) && r.share_platform == Some(true),
                "enableChallenge" => r.sharing == Some(true) && r.challenge_sharing == Some(true),
                "enable" | "resume" => r.sharing == Some(true),
                _ => false,
            };
            if !ok {
                return Err(ApiErr::Invalid);
            }
        }
        Ok(self)
    }
}

// The global network mutex may be held by a timed-out upload. Record a durable,
// scope-bound stop before waiting for it. This journal never contains scores or tokens.
#[derive(Clone, Debug, Serialize, Deserialize)]
struct LocalStop {
    id: String,
    url: String,
    task: Removal,
}

struct Journal {
    path: PathBuf,
    entries: Vec<LocalStop>,
    unwritten: HashSet<String>,
    failed: bool,
}
static STOPS: Mutex<Option<Journal>> = Mutex::new(None);

pub fn pause_scores(paused: bool) {
    PAUSE.store(paused, Ordering::SeqCst);
}

pub(super) fn save(path: &PathBuf, data: &impl Serialize) -> Result<(), String> {
    use std::io::Write;
    let write = || -> std::io::Result<()> {
        let bytes = serde_json::to_vec(data)?;
        if let Some(dir) = path.parent() {
            fs::create_dir_all(dir)?;
        }
        let tmp = path.with_extension("json.tmp");
        let mut file = fs::File::create(&tmp)?;
        file.write_all(&bytes)?;
        file.sync_all()?;
        drop(file);
        fs::rename(tmp, path)?;
        if fs::read(path)? != bytes {
            return Err(std::io::ErrorKind::InvalidData.into());
        }
        Ok(())
    };
    write().map_err(|_| UNSAVED.to_owned())
}

pub fn stop_now(id: &str, kind: &str) -> Result<(), String> {
    if kind != "pauseSharing" && !REMOVALS.contains(&kind) {
        return Err("不支持的操作。".into());
    }
    let mut lock = STOPS.lock().map_err(|_| UNSAVED)?;
    let journal = lock.as_mut().ok_or(UNSAVED)?;
    if journal.failed {
        return Err(UNSAVED.into());
    }
    let state: FriendsWorkspace = fs::read(journal.path.with_file_name("friends_state.json"))
        .ok()
        .and_then(|v| serde_json::from_slice(&v).ok())
        .ok_or_else(|| {
            journal.unwritten.insert(id.into());
            UNSAVED
        })?;
    let group = state
        .groups
        .iter()
        .find(|g| g.membership.id == id)
        .ok_or(UNVERIFIED)?;
    let task = group.task(kind)?;
    let original = journal.entries.len();
    if !journal
        .entries
        .iter()
        .any(|x| x.id == id && x.task.kind == kind)
    {
        journal.entries.push(LocalStop {
            id: id.into(),
            url: group.url.clone(),
            task,
        });
    }
    if let Err(msg) = save(&journal.path, &journal.entries) {
        journal.entries.truncate(original);
        journal.unwritten.insert(id.into());
        return Err(msg);
    }
    journal.unwritten.remove(id);
    Ok(())
}

fn unsaved_stop(id: &str) -> bool {
    STOPS.lock().ok().is_none_or(|guard| {
        guard
            .as_ref()
            .is_none_or(|j| j.failed || j.unwritten.contains(id))
    })
}

fn stopped(id: &str, challenge: bool) -> bool {
    STOPS
        .lock()
        .map(|j| {
            j.as_ref().is_none_or(|j| {
                j.failed
                    || j.unwritten.contains(id)
                    || j.entries.iter().any(|s| {
                        s.id == id
                            && (matches!(s.task.kind.as_str(), "leave" | "disable" | "pauseSharing")
                                || (challenge && s.task.kind == "disableChallenge"))
                    })
            })
        })
        .unwrap_or(true)
}

impl GroupSession {
    fn task(&self, kind: &str) -> Result<Removal, String> {
        let p = &self.privacy;
        if kind == "pauseSharing" {
            if !self.sharing || self.pending.is_some() {
                return Err("本组已停发，请核对授权。".into());
            }
            // A local hold has no remote operation, even when replayed after a crash.
            return Ok(Removal { kind: kind.into(), operation: None, issue: None, requires_review: false });
        }
        let remote = p.remote.as_ref().filter(|_| p.identity_verified);
        if kind == "leave" && (p.stale_leave || remote.is_none_or(|r| r.owner)) {
            return Err("须核实为普通成员才能退出。群主请先转让。".into());
        }
        Ok(Removal {
            kind: kind.into(),
            operation: remote.map(|r| r.operation(kind, None)),
            issue: None,
            requires_review: remote.is_none(),
        })
    }

    fn restrict(&mut self, task: Removal) {
        let kind = task.kind.as_str();
        if kind == "pauseSharing" {
            self.privacy.sharing_paused = self.sharing;
            self.privacy.pause_unsaved = false;
            return;
        }
        if kind != "leave" && kind != "disablePlatform" {
            self.challenge_sharing = Some(false);
            self.challenge_receipt = None;
        }
        if kind != "leave" && kind != "disableChallenge" {
            self.share_platform = Some(false);
        }
        if matches!(kind, "disable" | "leave") {
            self.privacy.pause_unsaved = false;
            self.privacy.sharing_paused = kind == "leave" && self.sharing;
            if kind == "disable" {
                self.sharing = false;
                self.privacy.blocked = false;
            }
            self.cache.clear();
        }
        let pending = &mut self.privacy.pending;
        if let Some(i) = pending.iter().position(|p| p.kind == kind) {
            if !pending[i].requires_review && !self.privacy.unsaved {
                return;
            }
            pending.remove(i);
        }
        pending.push(task);
        self.reflect_pending();
    }

    fn reflect_pending(&mut self) {
        self.pending = if self.privacy.pending.iter().any(|p| p.kind == "leave") {
            Some(PendingOp::Leave)
        } else if self.privacy.pending.iter().any(|p| p.kind == "disable") {
            Some(PendingOp::Disable)
        } else {
            None
        };
    }

    pub(super) fn can_share(&self) -> bool {
        self.sharing
            && !self.privacy.blocked
            && !self.privacy.sharing_paused
            && !self.privacy.stale_leave
            && !self.privacy.unsaved
            && self.privacy.identity_verified
            && self.privacy.unresolved_dissolve.is_none()
            && self.pending.is_none()
            && !stopped(&self.membership.id, false)
            && self.privacy.remote.as_ref().and_then(|r| r.sharing) == Some(true)
    }

    pub(super) fn can_challenge(&self) -> bool {
        self.can_share()
            && self.challenge_sharing == Some(true)
            && !stopped(&self.membership.id, true)
            && self
                .privacy
                .remote
                .as_ref()
                .and_then(|r| r.challenge_sharing)
                == Some(true)
            && !self
                .privacy
                .pending
                .iter()
                .any(|p| p.kind == "disableChallenge")
    }

    pub(super) fn proof(&self, challenge: bool) -> Option<Value> {
        if PAUSE.load(Ordering::SeqCst)
            || !(if challenge {
                self.can_challenge()
            } else {
                self.can_share()
            })
        {
            return None;
        }
        let r = self.privacy.remote.as_ref()?;
        Some(
            json!({"serviceId":r.service_id,"groupId":r.group_id,"memberId":r.member_id,
            "version":if challenge{r.challenge_version}else{r.basic_version},
            "scope":if challenge{"challenge"}else{"basic"}}),
        )
    }
}

impl FriendsClient {
    pub(super) fn restore_privacy(&mut self) {
        let path = self.state_path.with_file_name("friends_stops.json");
        let mut journal = Journal {
            path,
            entries: vec![],
            unwritten: HashSet::new(),
            failed: false,
        };
        if journal.path.exists() {
            match fs::read(&journal.path)
                .ok()
                .and_then(|v| serde_json::from_slice(&v).ok())
            {
                Some(entries) => journal.entries = entries,
                None => {
                    journal.failed = true;
                    self.notice = Some(UNSAVED.into());
                }
            }
        }
        for group in &mut self.workspace.groups {
            if group.privacy.pending.is_empty() {
                if let Some(p) = group.pending {
                    let kind = match p {
                        PendingOp::Disable => "disable",
                        PendingOp::Leave => "leave",
                        PendingOp::DisableChallenge => "disableChallenge",
                    };
                    group.privacy.stale_leave = kind == "leave";
                    group.restrict(Removal {
                        kind: kind.into(),
                        operation: None,
                        issue: Some("旧版意图需要重新核对。".into()),
                        requires_review: true,
                    });
                }
            }
            for s in &journal.entries {
                if s.id == group.membership.id && s.url == group.url {
                    group.restrict(s.task.clone());
                }
            }
        }
        if !journal.entries.is_empty()
            && !journal.failed
            && self.persist()
            && save(&journal.path, &Vec::<LocalStop>::new()).is_ok()
        {
            journal.entries.clear();
        }
        if let Ok(mut shared) = STOPS.lock() {
            *shared = Some(journal);
        }
    }

    pub(super) fn clear_journal(&self, id: &str, kind: Option<&str>) -> Result<(), String> {
        let mut lock = STOPS.lock().map_err(|_| UNSAVED)?;
        let journal = lock.as_mut().ok_or(UNSAVED)?;
        if journal.failed {
            return Err(UNSAVED.into());
        }
        if kind.is_none() {
            journal.unwritten.remove(id);
        }
        journal
            .entries
            .retain(|s| s.id != id || kind.is_some_and(|k| s.task.kind != k));
        save(&journal.path, &journal.entries)
    }

    pub(super) fn restrict(&mut self, id: &str, kind: &str) -> Result<(), String> {
        let idx = self.idx(id)?;
        let stored = STOPS.lock().ok().and_then(|j| {
            j.as_ref().and_then(|j| {
                j.entries
                    .iter()
                    .find(|s| {
                        s.id == id && s.url == self.workspace.groups[idx].url && s.task.kind == kind
                    })
                    .map(|s| s.task.clone())
            })
        });
        let group = &mut self.workspace.groups[idx];
        let task = match stored {
            Some(t) => t,
            None => group.task(kind)?,
        };
        if kind == "pauseSharing" {
            group.restrict(task);
            if !self.persist() || self.clear_journal(id, Some(kind)).is_err() {
                self.workspace.groups[idx].privacy.pause_unsaved = true;
                return Err("本次已停发，暂停设置未保存。请重试保存。".into());
            }
            return Ok(());
        }
        let old_pending = group.privacy.pending.clone();
        group.restrict(task);
        group.privacy.unsaved = false;
        if kind != "disablePlatform" {
            self.pairs_by_group.remove(id);
        }
        if kind == "leave" || kind == "disable" {
            self.drop_caches(idx);
        }
        if !self.persist() {
            let g = &mut self.workspace.groups[idx];
            g.privacy.pending = old_pending;
            g.reflect_pending();
            g.privacy.unsaved = true;
            return Err(UNSAVED.into());
        }
        if matches!(kind,"disable"|"leave") {
            self.clear_journal(id, Some("pauseSharing"))?;
        }
        self.clear_journal(id, Some(kind))?;
        Ok(())
    }

    pub(super) fn drop_caches(&mut self, idx: usize) {
        let g = &mut self.workspace.groups[idx];
        let id = &g.membership.id;
        g.cache.clear();
        g.challenge_receipt = None;
        g.events.list = None;
        self.pairs_by_group.remove(id);
        self.monthly_boards_by_group.remove(id);
        self.weekly_boards_by_group.remove(id);
        self.managed_members_by_group.remove(id);
        self.my_status_by_group.remove(id);
        self.challenges_by_group.remove(id);
    }

    pub fn block_scores(&mut self) -> Result<(), String> {
        for i in 0..self.workspace.groups.len() {
            self.workspace.groups[i].privacy.blocked = self.workspace.groups[i].sharing;
            self.drop_caches(i);
        }
        if !self.persist() {
            return Err(UNSAVED.into());
        }
        Ok(())
    }

    pub(super) fn isolate(&mut self, id: &str) {
        if let Ok(idx) = self.idx(id) {
            let g = &mut self.workspace.groups[idx];
            g.sharing = false;
            g.privacy.blocked = false;
            g.privacy.sharing_paused = false;
            g.privacy.pause_unsaved = false;
            g.challenge_sharing = Some(false);
            g.share_platform = Some(false);
            g.privacy.identity_verified = false;
            for task in &mut g.privacy.pending {
                task.requires_review = true;
                task.issue = Some(UNVERIFIED.into());
            }
            self.drop_caches(idx);
            self.persist();
        }
    }

    fn idx(&self, id: &str) -> Result<usize, String> {
        self.workspace
            .groups
            .iter()
            .position(|g| g.membership.id == id)
            .ok_or_else(|| "未找到小组。".into())
    }

    async fn submit(
        &self,
        idx: usize,
        token: &str,
        op: &Value,
        lookup: bool,
    ) -> Result<Receipt, ApiErr> {
        let (url, method) = if lookup {
            ("v1/privacy/receipt", Method::POST)
        } else {
            ("v1/privacy", Method::PUT)
        };
        self.fetch_json::<Receipt>(
            &self.workspace.groups[idx].url,
            url,
            method,
            Some(token),
            Some(op.clone()),
        )
        .await?
        .checked(op)
    }

    pub(super) async fn verify_privacy(&mut self, idx: usize, token: &str) -> Result<bool, ApiErr> {
        let group = &self.workspace.groups[idx];
        let id = group.membership.id.clone();
        let remote = match self
            .fetch_json::<Remote>(
                &group.url,
                "v1/privacy/check",
                Method::POST,
                Some(token),
                Some(json!({})),
            )
            .await
        {
            Ok(r) => r,
            Err(ApiErr::Expired) => {
                let p = &group.privacy;
                let op = p.unresolved_dissolve.as_ref().or_else(|| {
                    p.pending
                        .iter()
                        .find(|x| x.kind == "leave")
                        .and_then(|x| x.operation.as_ref())
                });
                if let Some(op) = op {
                    if self.submit(idx, token, op, true).await.is_ok() {
                        self.reset_local_membership(&id);
                        return Ok(true);
                    }
                }
                self.isolate(&id);
                return Err(ApiErr::Expired);
            }
            Err(ApiErr::NotFound(_)) | Err(ApiErr::Invalid) => {
                self.isolate(&id);
                return Err(ApiErr::Rejected(
                    "服务不支持安全核对，已停发并保留待办。请升级好友榜服务。".into(),
                ));
            }
            Err(e) => return Err(e),
        };
        if remote.member_id != id
            || remote.group_id.is_empty()
            || remote.service_id.is_empty()
            || remote.member_count == 0
            || remote.role_version == 0
            || group
                .privacy
                .remote
                .as_ref()
                .is_some_and(|r| r.service_id != remote.service_id || r.group_id != remote.group_id)
        {
            self.isolate(&id);
            return Err(ApiErr::Invalid);
        }
        let g = &mut self.workspace.groups[idx];
        let p = &mut g.privacy;
        if let Some(old) = &p.remote {
            if old.basic_version > remote.basic_version
                || old.challenge_version > remote.challenge_version
                || old.platform_version > remote.platform_version
                || old.role_version > remote.role_version
            {
                return Err(ApiErr::Invalid);
            }
            if old.basic_version != remote.basic_version {
                g.sharing = false;
            }
            if old.challenge_version != remote.challenge_version {
                g.challenge_sharing = Some(false);
            }
            if old.platform_version != remote.platform_version {
                g.share_platform = Some(false);
            }
        }
        if remote.sharing != Some(true) {
            g.sharing = false;
        }
        if !g.sharing {
            p.blocked = false;
            p.sharing_paused = false;
            p.pause_unsaved = false;
        }
        if !g.sharing || remote.challenge_sharing != Some(true) {
            g.challenge_sharing = Some(false);
        }
        if !g.sharing || remote.share_platform != Some(true) {
            g.share_platform = Some(false);
        }
        if remote.sharing != Some(false) {
            p.withdrawn = false;
        }
        if let Some(leave) = p.pending.iter().find(|x| x.kind == "leave") {
            p.stale_leave |= remote.owner
                || leave.operation.as_ref().is_none_or(|op| {
                    op["roleVersion"] != remote.role_version
                        || op["memberCount"] != remote.member_count
                });
        }
        g.membership.owner = remote.owner;
        if !remote.owner {
            g.membership.invite = None;
            self.managed_members_by_group.remove(&id);
        }
        p.remote = Some(remote);
        p.identity_verified = true;
        p.unresolved_dissolve = None;
        self.offline_by_group.insert(id, false);
        if !self.persist() {
            return Err(ApiErr::Rejected(UNSAVED.into()));
        }
        Ok(false)
    }

    pub(super) async fn drain_removals(
        &mut self,
        idx: usize,
        token: &str,
        only: Option<&str>,
        manual: bool,
    ) -> Result<bool, ApiErr> {
        for kind in REMOVALS {
            if only.is_some_and(|k| k != kind) {
                continue;
            }
            let g = &mut self.workspace.groups[idx];
            let p = &mut g.privacy;
            if !p.identity_verified || p.unsaved {
                return Ok(false);
            }
            let Some(j) = p.pending.iter().position(|x| x.kind == kind) else {
                continue;
            };
            let task = &mut p.pending[j];
            let r = p.remote.as_ref().ok_or(ApiErr::Invalid)?;
            if kind == "leave" && (r.owner || p.stale_leave) {
                task.issue = Some("原退出已失效，请先放弃旧请求。本机仍停发。".into());
                self.persist();
                continue;
            }
            if task.requires_review && !manual {
                continue;
            }
            let Some(op) = task.operation.clone().filter(|op| r.matches(op)) else {
                task.issue = Some("原请求待核对，请重新确认范围。".into());
                self.persist();
                continue;
            };
            task.requires_review = false;
            if !self.persist() {
                return Err(ApiErr::Rejected(UNSAVED.into()));
            }
            match self.submit(idx, token, &op, false).await {
                Ok(receipt) => {
                    if kind == "leave" {
                        self.reset_local_membership(
                            op["memberId"].as_str().ok_or(ApiErr::Invalid)?,
                        );
                        return Ok(true);
                    }
                    let result = receipt.remote.ok_or(ApiErr::Invalid)?;
                    let g = &mut self.workspace.groups[idx];
                    g.privacy.pending.retain(|x| {
                        x.operation.as_ref() != Some(&op)
                            && !(kind == "disable"
                                && receipt.covered.contains(&x.kind)
                                && x.operation
                                    .as_ref()
                                    .and_then(|o| o["version"].as_u64())
                                    .is_some_and(|v| v < result.version(&x.kind)))
                    });
                    if kind == "disable" {
                        g.privacy.withdrawn = true;
                    }
                    if kind != "disablePlatform" {
                        g.pair_removals = Default::default();
                    }
                    g.membership.owner = result.owner;
                    if !result.owner {
                        g.membership.invite = None;
                    }
                    g.privacy.remote = Some(result);
                    g.reflect_pending();
                }
                Err(ApiErr::Expired) => return Err(ApiErr::Expired),
                Err(e) => {
                    let item = &mut self.workspace.groups[idx].privacy.pending[j];
                    item.requires_review = matches!(e, ApiErr::Rejected(_));
                    item.issue = Some(e.into_message());
                }
            }
            if !self.persist() {
                return Err(ApiErr::Rejected("未能保存回执，请联网核对。".into()));
            }
        }
        Ok(false)
    }

    pub async fn privacy_action(&mut self, id: &str, action: &str) -> Result<(), String> {
        self.execute_action(id, action, None).await
    }

    pub(super) async fn execute_action(
        &mut self,
        id: &str,
        kind: &str,
        target: Option<&str>,
    ) -> Result<(), String> {
        let idx = self.idx(id)?;
        if kind == "pauseSharing" {
            return self.restrict(id, kind);
        }
        let sharing = self.workspace.groups[idx].sharing;
        let p = &mut self.workspace.groups[idx].privacy;
        if kind == "discardLeave" && p.stale_leave {
            p.pending.retain(|t| t.kind != "leave");
            p.stale_leave = false;
            p.sharing_paused = sharing;
            self.workspace.groups[idx].reflect_pending();
            return if self.persist() {
                Ok(())
            } else {
                Err(UNSAVED.into())
            };
        }
        let previous = p.remote.clone().filter(|_| p.identity_verified);
        let token = win_system::read_token(id).map_err(|e| {
            self.isolate(id);
            e
        })?;
        let outcome = self
            .online_action(idx, kind, target, &token, previous)
            .await;
        if let Err(e) = outcome {
            if matches!(e, ApiErr::Expired) {
                self.isolate(id);
            }
            if matches!(e, ApiErr::Network) {
                self.offline_by_group.insert(id.into(), true);
            }
            return Err(e.into_message());
        }
        Ok(())
    }

    async fn online_action(
        &mut self,
        idx: usize,
        kind: &str,
        target: Option<&str>,
        token: &str,
        previous: Option<Remote>,
    ) -> Result<(), ApiErr> {
        if self.verify_privacy(idx, token).await? {
            return Ok(());
        }
        if kind == "verify" {
            return Ok(());
        }
        let only = match kind {
            "retryChallenge" => Some("disableChallenge"),
            "retryPlatform" => Some("disablePlatform"),
            "retryLeave" => Some("leave"),
            "retryDisable" => Some("disable"),
            "retry" => None,
            "enable" | "enableChallenge" | "enablePlatform" | "resume" | "transfer"
            | "dissolve" => {
                let g = &self.workspace.groups[idx];
                let p = &g.privacy;
                let remote = p.remote.as_ref().ok_or(ApiErr::Invalid)?;
                let prev = previous.ok_or(ApiErr::Rejected(UNVERIFIED.into()))?;
                let id = g.membership.id.clone();
                let role = matches!(kind, "transfer" | "dissolve");
                if remote.version(kind) != prev.version(kind)
                    || p.unsaved || p.pause_unsaved
                    || (role
                        && (!prev.owner
                            || !remote.owner
                            || remote.role_version != prev.role_version
                            || remote.member_count != prev.member_count))
                    || (!role
                        && (!p.pending.is_empty()
                            || PAUSE.load(Ordering::SeqCst)
                            || stopped(&id, true)
                            || p.stale_leave
                            || (kind == "resume") != (p.blocked || p.sharing_paused)
                            || (kind != "enable" && !g.can_share() && kind != "resume")
                            || (kind == "resume" && !g.sharing)
                            || (kind == "enableChallenge" && remote.challenge_sharing.is_none())
                            || (kind == "enablePlatform" && remote.share_platform.is_none())))
                {
                    return Err(ApiErr::Rejected(
                        "授权、人数或角色有变，请先核对待办和成绩接续。".into(),
                    ));
                }
                let op = remote.operation(kind, target);
                if kind == "dissolve" {
                    self.workspace.groups[idx].privacy.unresolved_dissolve = Some(op.clone());
                    if !self.persist() {
                        return Err(ApiErr::Rejected(UNSAVED.into()));
                    }
                }
                let receipt = self.submit(idx, token, &op, false).await?;
                if kind == "dissolve" {
                    self.reset_local_membership(&id);
                    return Ok(());
                }
                let g = &mut self.workspace.groups[idx];
                g.privacy.remote = receipt.remote;
                if !role && (stopped(&id, true) || PAUSE.load(Ordering::SeqCst)) {
                    return Err(ApiErr::Rejected(
                        "本机已停发，先前请求可能已到达服务。".into(),
                    ));
                }
                match kind {
                    "transfer" => {
                        g.membership.owner = false;
                        g.membership.invite = None;
                        self.managed_members_by_group.remove(&id);
                    }
                    "resume" => {
                        g.privacy.blocked = false;
                        g.privacy.sharing_paused = false;
                    }
                    "enable" => {
                        g.sharing = true;
                        g.privacy.withdrawn = false;
                    }
                    "enableChallenge" => g.challenge_sharing = Some(true),
                    "enablePlatform" => g.share_platform = Some(true),
                    _ => {}
                }
                if !self.persist() {
                    self.isolate(&id);
                    return Err(ApiErr::Rejected(UNSAVED.into()));
                }
                return Ok(());
            }
            _ => return Err(ApiErr::Invalid),
        };
        self.drain_removals(idx, token, only, true).await?;
        Ok(())
    }

    pub fn privacy_snapshot(
        &self,
        detailed: bool,
        engine: &mut crate::storage::ActivityEngine,
    ) -> Vec<Value> {
        self.workspace.groups.iter().map(|g|{
            let id=&g.membership.id;
            let p=&g.privacy;
            let remote=p.remote.as_ref().filter(|_|p.identity_verified).map(|r| {
                let mut facts=json!({"sharing":r.sharing,"challengeSharing":r.challenge_sharing,"sharePlatform":r.share_platform});
                if detailed {
                    facts["owner"]=json!(r.owner);
                    facts["memberCount"]=json!(r.member_count);
                    facts["roleVersion"]=json!(r.role_version);
                }
                facts
            });
            let tasks:Vec<_>=p.pending.iter().map(|x|json!({"kind":x.kind,"issue":x.issue.as_ref().filter(|_|detailed),"requiresReview":x.requires_review})).collect();
            let can=engine.privacy.can_send() && g.proof(false).is_some();
            let challenge=can && g.proof(true).is_some();
            let mut out=json!({
                "privacy":{"remote":remote,"identityVerified":p.identity_verified,"pending":tasks,"blocked":p.blocked,
                    "sharingPaused":p.sharing_paused,"pauseUnsaved":p.pause_unsaved,
                    "unsaved":p.unsaved || (!p.pause_unsaved && unsaved_stop(id)),"staleLeave":p.stale_leave,"recovered":p.recovered,"withdrawn":p.withdrawn},
                "offline":self.offline_by_group.get(id).copied().unwrap_or(false),"canSend":can,"canSendChallenge":challenge,
                "sharing":g.sharing,"challengeSharing":g.challenge_sharing.unwrap_or(false),"sharePlatform":g.share_platform.unwrap_or(false)
            });
            if detailed {
                out["id"]=json!(id);
                out["title"]=json!(g.membership.title);
                if let Some(remote) = p.remote.as_ref().filter(|_| p.identity_verified) {
                    out["sharedToday"]=json!(g.cache.get(&crate::time_util::today_key())
                        .and_then(|b|b.members.iter().find(|r|r.id==*id)).and_then(|r|r.presses));
                    if remote.owner {
                        out["members"]=json!(self.managed_members_by_group.get(id).into_iter().flatten().filter(|m|m.id!=*id)
                            .map(|m|json!({"id":m.id,"nickname":m.nickname})).collect::<Vec<_>>());
                    }
                }
                out["scores"]=if can{json!(engine.scores_for(id))}else{json!([])};
                out["challengeScores"]=if challenge{json!(engine.challenge_scores_for(id))}else{json!([])};
                out["pairCount"]=json!(self.pairs_by_group.get(id).and_then(|x|serde_json::to_value(x).ok())
                    .and_then(|x|x["list"]["games"].as_array().map(Vec::len)).unwrap_or(0));
            }
            out
        }).collect()
    }
}

impl Privacy {
    pub(super) fn network_failure(&mut self) {
        for task in &mut self.pending {
            task.issue = Some("网络不可用，服务端删除未确认。".into());
        }
    }
}

impl FriendsClient {
    pub fn confirmed_withdrawal(&self, id: &str) -> bool {
        self.workspace
            .groups
            .iter()
            .find(|g| g.membership.id == id)
            .is_some_and(|g| {
                let p = &g.privacy;
                p.identity_verified && p.withdrawn && p.pending.is_empty() && !p.unsaved
                    && p.remote.as_ref().and_then(|r|r.sharing)==Some(false)
                    && !g.sharing && g.pending.is_none() && !unsaved_stop(id)
            })
    }
}

pub fn check_role(id: &str, q: &Value) -> Result<(), String> {
    let lock = STOPS.lock().map_err(|_| UNSAVED)?;
    let journal = lock.as_ref().ok_or(UNSAVED)?;
    let state: FriendsWorkspace = fs::read(journal.path.with_file_name("friends_state.json"))
        .ok()
        .and_then(|v| serde_json::from_slice(&v).ok())
        .ok_or(UNSAVED)?;
    let g = state
        .groups
        .iter()
        .find(|g| g.membership.id == id)
        .ok_or(UNVERIFIED)?;
    let r = g
        .privacy
        .remote
        .as_ref()
        .filter(|_| g.privacy.identity_verified)
        .ok_or(UNVERIFIED)?;
    if q["roleVersion"] != r.role_version
        || q["memberCount"] != r.member_count
        || (q["op"] == "leave") == r.owner
    {
        return Err("人数或角色已变化，请重新确认。".into());
    }
    Ok(())
}
