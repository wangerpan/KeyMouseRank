//! One locally encrypted draft and completed totals. Only this process can
//! own a monotonic clock anchor, so re-opening can never restart a task.
use super::*;
use std::{sync::Arc, time::Instant};
#[path = "task_query.rs"]
mod query;

#[derive(Clone, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct TaskReceipt {
    id: String,
    kind: u64,
    number: u64,
    pub(super) day: String,
    end: Option<String>,
    seconds: f64,
    pub(crate) keys: u64,
    pub(crate) left: u64,
    pub(crate) middle: u64,
    pub(crate) right: u64,
    pub(crate) notches: u64,
    pub(crate) meters: f64,
    pub(crate) scroll: f64,
    pauses: u64,
    pub(super) interrupted: bool,
}

impl TaskReceipt {
    fn view(&self, detail: bool) -> Value {
        let mut item = json!({
            "id": self.id, "kind": self.kind, "number": self.number, "day": self.day,
            "seconds": self.seconds, "keys": self.keys, "clicks": self.left+self.middle+self.right,
            "interrupted": self.interrupted
        });
        if let Some(end) = &self.end {
            item["end"] = json!(end);
        }
        if detail {
            item["left"] = json!(self.left);
            item["middle"] = json!(self.middle);
            item["right"] = json!(self.right);
            item["notches"] = json!(self.notches);
            item["scroll"] = json!(self.scroll);
            item["meters"] = json!(self.meters);
            item["pauses"] = json!(self.pauses);
        }
        item
    }
}

impl Privacy {
    pub(super) fn checkpoint_task(&mut self, now: Instant) {
        if let (Some(anchor), Some(item)) = (self.task_anchor, &mut self.data.task_draft) {
            item.seconds += now.saturating_duration_since(anchor).as_secs_f64();
            self.task_anchor = Some(now);
            self.mark_dirty();
        }
    }

    pub(crate) fn interrupt_task(&mut self) {
        if self.task_anchor.is_none() {
            return;
        }
        self.checkpoint_task(Instant::now());
        self.task_anchor = None;
        self.task_move_ready = false;
        self.revision += 1;
        if let Some(item) = &mut self.data.task_draft {
            item.interrupted = true;
            item.pauses += 1;
        }
    }

    pub(crate) fn timing_task(&self) -> bool {
        self.task_anchor.is_some()
    }

    #[cfg(windows)]
    pub(crate) fn task_window(&mut self, own: bool) {
        if own {
            self.task_move_ready = false;
        }
        self.task_own_window = own;
    }

    pub(crate) fn task_motion(&mut self) -> bool {
        let ready = self.task_move_ready;
        self.task_move_ready = self.timing_task() && !self.task_own_window;
        ready && self.task_move_ready
    }

    pub(crate) fn count_task(&mut self, apply: impl FnOnce(&mut TaskReceipt)) {
        if self.task_anchor.is_none() || self.task_own_window || self.hidden || self.blocked() {
            return;
        }
        if let Some(item) = &mut self.data.task_draft {
            apply(item);
            self.mark_dirty();
        }
    }

    pub(crate) fn task_menu(&self, available: bool) -> (u64, u8) {
        let mode = if self.concealed() {
            0
        } else if !available || self.blocked() {
            1
        } else if self.data.task_draft.is_none() {
            2
        } else if self.timing_task() {
            3
        } else {
            4
        };
        (self.revision, mode)
    }

    pub(crate) fn menu_command(&self, revision: u64, op: &str, kind: Option<u64>) -> Value {
        json!({"page":"tasks","action":"task","confirmed":true,"revision":revision,
          "op":op, "kind":kind, "id":self.data.task_draft.as_ref().map(|r|r.id.as_str())})
    }

    pub(crate) fn task_command(
        &mut self,
        q: &Value,
        available: bool,
        now: Instant,
    ) -> Result<(), String> {
        self.settle()?;
        self.validate(q)?;
        if q["page"] != "tasks"
            || q["action"] != "task"
            || q["confirmed"] != true
            || self.concealed()
            || self.sensitive
            || self.data.conflict.is_some()
            || self.data.recovery
            || self.data.reset
            || self.data.wiping.is_some()
        {
            return Err(STALE.into());
        }
        if q["op"] != "pause" && (!available || self.blocked()) {
            return Err(STALE.into());
        }
        if matches!(
            q["op"].as_str(),
            Some("delete" | "clear" | "repeat" | "start" | "resume" | "finish")
        ) {
            query::validate_history(
                &self.data.task_history,
                self.data.task_draft.as_ref().map(|r| r.id.as_str()),
                &today_key(),
            )
            .ok_or(STALE)?;
        }
        if q["op"] == "favorites" {
            let mask = u8::try_from(q["mask"].as_u64().ok_or(STALE)?).map_err(|_| STALE)?;
            let vault = self.vault.as_mut().ok_or(FAILED)?;
            let result = vault.save_favorites(mask);
            self.task_favorites = vault.favorites();
            self.revision += 1;
            self.preview = None;
            return result;
        }
        let current = self
            .data
            .task_draft
            .as_ref()
            .is_some_and(|d| q["id"] == d.id);
        let can_start = available && !self.blocked() && self.task_anchor.is_none();
        match q["op"].as_str().unwrap_or_default() {
            "start" | "repeat" if can_start && self.data.task_draft.is_none() => {
                let kind = if q["op"] == "repeat" {
                    self.data
                        .task_history
                        .iter()
                        .find(|r| q["id"] == r.id)
                        .ok_or(STALE)?
                        .kind
                } else {
                    q["kind"].as_u64().filter(|n| *n < 8).ok_or(STALE)?
                };
                if self
                    .data
                    .task_history
                    .last()
                    .is_some_and(|r| r.number >= query::LIMIT)
                {
                    return Err(STALE.into());
                }
                self.data.task_draft = Some(TaskReceipt {
                    id: id(),
                    kind,
                    number: self.data.task_history.last().map_or(1, |r| r.number + 1),
                    day: today_key(),
                    ..Default::default()
                });
                self.task_anchor = Some(now);
            }
            "pause" if current && self.task_anchor.is_some() => {
                self.checkpoint_task(now);
                self.task_anchor = None;
                self.data.task_draft.as_mut().ok_or(STALE)?.pauses += 1;
            }
            "resume" if current && can_start => {
                let r = self.data.task_draft.as_ref().ok_or(STALE)?;
                if !query::valid(r)
                    || r.end.is_some()
                    || !is_valid_day_key(&r.day)
                    || r.day > today_key()
                {
                    return Err(STALE.into());
                }
                self.task_anchor = Some(now)
            }
            "finish" if current => {
                let end = today_key();
                if self.data.task_draft.as_ref().is_none_or(|r| {
                    r.day > end
                        || r.end.is_some()
                        || !is_valid_day_key(&r.day)
                        || !query::valid(r)
                        || r.seconds
                            + self
                                .task_anchor
                                .map_or(0., |a| now.saturating_duration_since(a).as_secs_f64())
                            > query::LIMIT as f64
                }) {
                    self.interrupt_task();
                    self.flush()?;
                    return Err(STALE.into());
                }
                self.checkpoint_task(now);
                self.task_anchor = None;
                let mut item = self.data.task_draft.take().ok_or(STALE)?;
                item.end = Some(end);
                Arc::make_mut(&mut self.data.task_history).push(item);
            }
            "discard" if current && self.task_anchor.is_none() => self.data.task_draft = None,
            "delete" => {
                let index = self
                    .data
                    .task_history
                    .iter()
                    .position(|item| q["id"] == item.id)
                    .ok_or(STALE)?;
                Arc::make_mut(&mut self.data.task_history).remove(index);
            }
            "clear" if !self.data.task_history.is_empty() => {
                self.data.task_history = Default::default()
            }
            _ => return Err(STALE.into()),
        }
        self.mark_dirty();
        self.persist(false, false)?;
        self.revision += 1;
        self.preview = None;
        if matches!(q["op"].as_str(), Some("start" | "repeat" | "resume")) {
            self.task_move_ready = false;
            self.cut();
        }
        Ok(())
    }

    pub(super) fn task_view(&self, req: &Value, unavailable: bool, out: &mut Value) {
        out["timing"] = json!(self.task_anchor.is_some());
        out["available"] = json!(!unavailable && !self.blocked());
        if let Some(item) = &self.data.task_draft {
            let mut item = item.clone();
            if let Some(anchor) = self.task_anchor {
                item.seconds += anchor.elapsed().as_secs_f64();
            }
            if !query::valid(&item) || !is_valid_day_key(&item.day) || item.end.is_some() {
                out["taskError"] = json!(true);
                return;
            }
            out["draftTask"] = item.view(true);
        }
        out["taskFavorites"] = json!(self.task_favorites);
        out["taskCount"] = json!(self.data.task_history.len());
        if req["timerOnly"] != true {
            let fields = self.review_job(
                req.clone(),
                out["today"].as_str().unwrap_or_default().to_owned(),
            )();
            out.as_object_mut()
                .unwrap()
                .extend(fields.as_object().unwrap().clone());
        }
    }

    // A cheap Arc clone while holding the input lock. Aggregate after releasing it.
    pub(crate) fn review_job(
        &self,
        q: Value,
        today: String,
    ) -> impl FnOnce() -> Value + Send + 'static {
        let history = self.data.task_history.clone();
        let draft = self.data.task_draft.as_ref().map(|r| r.id.clone());
        move || {
            query::read(&history, draft.as_deref(), &today, &q)
                .unwrap_or_else(|| json!({"taskError":true}))
        }
    }
}
