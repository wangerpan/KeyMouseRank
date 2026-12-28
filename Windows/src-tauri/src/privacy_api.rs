//! Commands are exposed only through the main-window allowlist in lib.rs.
//! Keep the engine's critical section local. Network and OS dialogs can block.
use super::*;
use serde_json::{json, Value};

fn field<'a>(q: &'a Value, k: &str) -> Result<&'a str, String> {
    q[k].as_str()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "操作对象无效，未提交。".into())
}

fn dismiss_secondary_windows(app: &tauri::AppHandle) {
    if let Some(win) = app.get_webview_window("share") {
        let _ = win.destroy();
    }
    if let Some(win) = app.get_webview_window("floating") {
        let _ = win.emit_to("floating", "floating-hidden", crate::floating::next_frame());
        let _ = win.hide();
    }
}

#[cfg(windows)]
pub(crate) fn session_unavailable(app: &tauri::AppHandle) {
    dismiss_secondary_windows(app);
    let _ = app.emit_to("main", "privacy-session-locked", ());
}

pub(crate) fn conceal_windows(app: &tauri::AppHandle) {
    dismiss_secondary_windows(app);
    let _ = app.emit_to("main", "privacy-hidden", ());
}

pub(crate) fn hide_now(app: &tauri::AppHandle) {
    let state = app.state::<AppState>();
    if let Ok(mut eng) = state.engine.lock() {
        let _ = eng.privacy.command(&json!({"action":"hide"}));
        eng.privacy_boundary();
    }
    conceal_windows(app);
}

pub(crate) fn stop_group(state: &AppState, id: &str, kind: &str) -> Result<(), String> {
    // Do not wait behind an in-flight network request to stop collecting or sending.
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
    eng.flush_pending();
    if matches!(kind, "disable" | "leave" | "pauseSharing") {
        eng.active_shared_member_ids.remove(id);
    }
    if kind != "disablePlatform" {
        eng.active_challenge_member_ids.remove(id);
    }
    let result = friends::stop_now(id, kind);
    if result.is_err() && kind != "pauseSharing" {
        eng.privacy.unsaved_stop();
    }
    result
}

async fn group_action(state: State<'_, AppState>, q: &Value) -> Result<Value, String> {
    let id = field(q, "groupId")?.to_owned();
    let op = field(q, "op")?;
    {
        let eng = state.engine.lock().map_err(|_| "状态锁异常")?;
        eng.privacy.validate(q)?;
        if q["confirmed"] != true
            && !matches!(
                op,
                "verify"
                    | "members"
                    | "retry"
                    | "retryChallenge"
                    | "retryPlatform"
                    | "retryDisable"
                    | "retryLeave"
            )
        {
            return Err("请核对后再确认。".into());
        }
        if !eng.privacy.can_send()
            && matches!(
                op,
                "enable" | "enableChallenge" | "enablePlatform" | "resume"
            )
        {
            return Err("请先恢复保护状态。".into());
        }
    }
    match op {
        "pauseSharing" => {
            // Stop locally before waiting on a potentially slow group sync. The journal
            // blocks any not-yet-started uploads, including the challenge half of a batch.
            let recorded = stop_group(&state, &id, op);
            let result = {
                let mut f = state.friends.lock().await;
                let paused = f.privacy_action(&id, op).await;
                if let Some(g) = f.workspace.groups.iter_mut().find(|g| g.membership.id == id && g.privacy.sharing_paused) {
                    if recorded.is_err() { g.privacy.pause_unsaved = true; }
                    let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
                    eng.clear_shared_scores(&id);
                }
                paused
            };
            sync_engine_group_flags(&state).await;
            recorded?;
            result?;
        }
        "enable" | "disable" => {
            friends_set_sharing(state, id, op == "enable").await?;
        }
        "enableChallenge" | "disableChallenge" => {
            friends_set_challenge_sharing(state, id, op == "enableChallenge").await?;
        }
        "enablePlatform" | "disablePlatform" => {
            friends_set_share_platform(state, id, op == "enablePlatform").await?;
        }
        "leave" => {
            friends::check_role(&id, q)?;
            friends_leave_group(state, id).await?;
        }
        "members" => {
            friends_load_members(state, id).await?;
        }
        "transfer" => {
            {
                let mut f = state.friends.lock().await;
                friends::check_role(&id, q)?;
                f.transfer_owner(&id, field(q, "targetMemberId")?).await?;
            }
            let _ = sync_single_group(&state, &id, &today_key()).await;
        }
        "remove" => {
            {
                let mut f = state.friends.lock().await;
                if q["acknowledge"] != true && !f.confirmed_withdrawal(&id) {
                    return Err("请确认远端状态。".into());
                }
                f.force_remove_local_group(&id);
            }
            state
                .engine
                .lock()
                .map_err(|_| "状态锁异常")?
                .clear_shared_scores(&id);
            sync_engine_group_flags(&state).await;
        }
        "resume" | "verify" | "retry" | "discardLeave" | "dissolve" | "retryChallenge"
        | "retryPlatform" | "retryDisable" | "retryLeave" => {
            let result = {
                let mut f = state.friends.lock().await;
                if op == "resume" && f.workspace.groups.iter().any(|g| g.membership.id == id && g.privacy.sharing_paused) {
                    let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
                    eng.clear_shared_scores(&id);
                    if eng.storage_warning.is_some() {
                        return Err("本机累计未能安全清理，仍保持暂停。".into());
                    }
                }
                if op == "dissolve" {
                    friends::check_role(&id, q)?;
                }
                f.privacy_action(&id, op).await
            };
            sync_engine_group_flags(&state).await;
            result?;
        }
        _ => return Err("共享操作无效。".into()),
    }
    Ok(Value::Null)
}

#[tauri::command]
pub async fn privacy_request(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    request: Value,
) -> Result<Value, String> {
    let action = field(&request, "action")?;
    if request["page"] == "week" {
        if action != "read" { return Err("周报只允许读取。".into()); }
        return state.engine.lock().map_err(|_| "状态锁异常")?.weekly_read(&request);
    }
    let tasks = request["page"] == "tasks";
    if (tasks && !matches!(action,"read" | "task")) || (!tasks && action == "task") {
        return Err("任务操作无效。".into());
    }
    let weekly = request["page"] == "calendar" || request.get("weeklyTotals").is_some() || request.get("weeklyKey").is_some();
    if (weekly || request["page"] == "compare") && action != "read" {
        return Err("对比页只允许读取。".into());
    }
    {
        let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
        eng.privacy.advance_day(&today_key());
        if eng.privacy.expire(beijing_now().timestamp()) {
            eng.apply_privacy();
        }
    }
    let extra = match action {
        "task" => {
            let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
            eng.execute_task(&request)?;
            Value::Null
        }
        "group" => group_action(state.clone(), &request).await?,
        "pick" => {
            state
                .engine
                .lock()
                .map_err(|_| "状态锁异常")?
                .privacy
                .validate(&request)?;
            #[cfg(windows)]
            let owner = app.get_webview_window("main")
                .and_then(|window| window.hwnd().ok())
                .map(|hwnd| hwnd.0 as isize)
                .ok_or("找不到发起选择的窗口。")?;
            #[cfg(windows)]
            let picked = tauri::async_runtime::spawn_blocking(move || crate::win_identity::pick(owner))
                .await
                .map_err(|_| "无法打开系统选择器。")??;
            #[cfg(not(windows))]
            let picked: Option<crate::privacy::Identity> = None;
            let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
            eng.privacy.advance_day(&today_key());
            if eng.privacy.expire(beijing_now().timestamp()) {
                eng.apply_privacy();
            }
            eng.privacy.validate(&request)?;
            if let Some(i) = picked {
                json!({"candidate":eng.privacy.candidate(i)})
            } else {
                Value::Null
            }
        }
        "wipe" => {
            let extended = request["extended"].as_bool().ok_or("请明确清理范围。")?;
            {
                let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
                eng.privacy.validate(&request)?;
                if request["confirmed"] != true {
                    return Err("请确认本机清除范围。".into());
                }
                if request["rotationScope"]!=eng.rotation.cleanup() || request["today"]!=today_key() {
                    return Err("伙伴设置或日期已变化，请重新核对清理范围。".into());
                }
                eng.start_clear(extended)?;
            }
            dismiss_secondary_windows(&app);
            let _ = app.emit_to("main", "rotation-reset", ());
            if let Some(win) = app.get_webview_window("floating") {
                win.destroy().map_err(|_| "浮窗清理未完成，请重试。")?;
            }
            if extended {
                state.friends.lock().await.block_scores()?;
            }
            state
                .engine
                .lock()
                .map_err(|_| "状态锁异常")?
                .complete_clear()?;
            Value::Null
        }
        _ => {
            let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
            let revision = eng.privacy.revision;
            let result = eng.privacy.command(&request);
            if eng.privacy.revision != revision {
                eng.apply_privacy();
            }
            result?
        }
    };
    if action == "hide" {
        conceal_windows(&app);
    }
    if !matches!(action, "read" | "check" | "preview" | "pick" | "cancelPick") {
        let _ = app.emit_to("main", "privacy-changed", ());
        let _ = app.emit_to("main", "activity-tick", ());
    }
    if tasks {
        let (mut reply, job) = {
            let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
            let unavailable = eng.input_unavailable;
            let mut header = eng.privacy.snapshot(
                &json!({"page":"tasks","timerOnly":true}),
                unavailable,
                false,
            );
            if header.get("taskCount").is_none() {
                return Ok(header);
            }
            // A global pause and a missing input device have different recovery actions.
            if eng.status != crate::model::TrackingStatus::Active {
                header["available"] = json!(false)
            }
            if request["timerOnly"] == true {
                return Ok(header);
            }
            let job = eng.privacy.review_job(
                request.clone(),
                header["today"].as_str().ok_or("日期不可用")?.to_owned(),
            );
            (header, job)
        };
        let fields = tauri::async_runtime::spawn_blocking(job)
            .await
            .map_err(|_| "读取失败")?;
        let eng = state.engine.lock().map_err(|_| "状态锁异常")?;
        if eng.privacy.concealed()
            || reply["revision"] != eng.privacy.revision
            || reply["today"] != today_key()
        {
            return Err("状态已变化".into());
        }
        let Value::Object(fields) = fields else {
            return Err("读取失败".into());
        };
        reply.as_object_mut().ok_or("读取失败")?.extend(fields);
        return Ok(reply);
    }
    let mut eng = state.engine.lock().map_err(|_| "状态锁异常")?;
    let unavailable = eng.input_unavailable;
    let folder = eng.settings.sync_folder.is_some();
    let revision = eng.privacy.revision;
    let mut reply = eng.privacy.snapshot(&request, unavailable, folder);
    if request["page"]=="local" && reply["protected"]!=true {
        reply["rotationScope"]=eng.rotation.cleanup();
    }
    if eng.privacy.revision != revision {
        // A lazy archive read can reveal a protection failure, before another input arrives.
        eng.apply_privacy();
        let _ = app.emit_to("main", "privacy-changed", ());
    }
    if weekly || request["page"] == "compare" {
        return Ok(reply);
    }
    let detailed = reply["protected"] != true && request["page"] == "sharing";
    if let Ok(f) = state.friends.try_lock() {
        let mut groups = f.privacy_snapshot(detailed, &mut eng);
        if request["page"] == "local" && reply["protected"] != true {
            for (group, source) in groups.iter_mut().zip(&f.workspace.groups) {
                group["title"] = json!(source.membership.title);
            }
        }
        reply["groups"] = Value::Array(groups);
        reply["unconfirmedRemovals"] = json!(f.workspace.unconfirmed_removals);
    } else {
        reply["groupsPending"] = json!(true);
    }
    // The engine lock was released after the command. Only the fresh snapshot
    // can tell whether the checked data has already changed.
    if reply["protected"] != true && action != "check" {
        if let Some(extra) = extra.as_object() {
            for (k, v) in extra {
                reply[k] = v.clone();
            }
        }
    }
    Ok(reply)
}
