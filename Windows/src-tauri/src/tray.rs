use tauri::{
    menu::{Menu, MenuItem, Submenu},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager,
};

use crate::AppState;

pub fn resolve_is_en(lang: &str) -> bool {
    match lang {
        "en" => true,
        "zh-Hans" => false,
        _ => std::env::var("LANG")
            .or_else(|_| std::env::var("LC_ALL"))
            .map(|v| v.to_lowercase().starts_with("en"))
            .unwrap_or(false),
    }
}

fn build_menu(app: &AppHandle, is_en: bool) -> tauri::Result<Menu<tauri::Wry>> {
    let show_item = MenuItem::with_id(
        app,
        "show",
        if is_en { "Open KeyMouseRank" } else { "打开键鼠趣味榜" },
        true,
        None::<&str>,
    )?;
    let quit_item = MenuItem::with_id(
        app,
        "quit",
        if is_en { "Quit" } else { "退出应用" },
        true,
        None::<&str>,
    )?;
    let item = |id: &str, zh: &str, en: &str| {
        MenuItem::with_id(app, id, if is_en { en } else { zh }, true, None::<&str>)
    };
    let five = item("pause5", "暂停 5 分钟", "5 minutes")?;
    let fifteen = item("pause15", "暂停 15 分钟", "15 minutes")?;
    let hour = item("pause60", "暂停 1 小时", "1 hour")?;
    let midnight = item("midnight", "至北京时间明天零点", "Until midnight in Beijing")?;
    let manual = item("manual", "直到手动恢复", "Until I resume")?;
    let pause = Submenu::with_items(
        app,
        if is_en { "Pause all" } else { "暂停全部" },
        true,
        &[&five, &fifteen, &hour, &midnight, &manual],
    )?;
    let resume = item("resume", "恢复全局统计", "Resume global counting")?;
    let weekly = item("weekly", "个人周报", "Weekly report")?;
    let privacy = item("privacy", "隐私中心", "Privacy center")?;
    let conceal = item("conceal", "紧急隐藏", "Hide details now")?;
    let stopwatch = Submenu::new(app, if is_en { "Stopwatch" } else { "键鼠秒表" }, true)?;
    // Menu IDs carry the revision, never the draft ID or past category.
    let (revision, mode) = app
        .state::<AppState>()
        .engine
        .lock()
        .map(|e| {
            e.privacy
                .task_menu(e.status == crate::model::TrackingStatus::Active && !e.input_unavailable)
        })
        .unwrap_or((0, 0));
    if mode == 2 {
        let start = Submenu::new(
            app,
            if is_en {
                "Start task…"
            } else {
                "开始任务…"
            },
            true,
        )?;
        for (k, (zh, en)) in [
            ("专注", "Focus"),
            ("编程", "Coding"),
            ("写作", "Writing"),
            ("设计", "Design"),
            ("学习", "Study"),
            ("会议", "Meeting"),
            ("游戏", "Gaming"),
            ("其他", "Other"),
        ]
        .into_iter()
        .enumerate()
        {
            start.append(&item(&format!("sw:{revision}:start:{k}"), zh, en)?)?;
        }
        stopwatch.append(&start)?;
    } else if mode >= 3 {
        if mode == 3 {
            stopwatch.append(&item(
                &format!("sw:{revision}:pause"),
                "暂停计时",
                "Pause timer",
            )?)?;
        } else {
            stopwatch.append(&item(
                &format!("sw:{revision}:resume"),
                "继续计时",
                "Resume timer",
            )?)?;
        }
        stopwatch.append(&item(
            &format!("sw:{revision}:finish"),
            "结束并结算",
            "Finish task",
        )?)?;
    } else {
        stopwatch.append(&MenuItem::with_id(
            app,
            "sw-inactive",
            if is_en {
                "Paused or unavailable"
            } else {
                "已暂停或监听不可用"
            },
            false,
            None::<&str>,
        )?)?;
    }
    stopwatch.append(&item("sw-open", "打开键鼠秒表", "Open stopwatch")?)?;
    let game = crate::worry_crusher::menu(app, is_en, "tray-crusher")?;
    let show = item("float-show", "显示悬浮窗", "Show floating window")?;
    let hide = item("float-hide", "关闭悬浮窗", "Hide floating window")?;
    let pass = item("float-pass", "取消穿透", "Restore clicks")?;
    let reset = item("float-reset", "重置悬浮窗位置", "Reset floating position")?;
    Menu::with_items(
        app,
        &[&show_item, &pause, &resume, &stopwatch, &weekly, &privacy, &conceal, &game, &show, &hide, &pass, &reset, &quit_item],
    )
}

pub fn rebuild_tray_menu(app: &AppHandle, lang: &str) {
    let is_en = resolve_is_en(lang);
    if let Some(tray) = app.tray_by_id("main-tray") {
        if let Ok(menu) = build_menu(app, is_en) {
            let _ = tray.set_menu(Some(menu));
        }
        let _ = tray.set_tooltip(Some(if is_en { "KeyMouseRank" } else { "键鼠趣味榜" }));
    }
}

pub fn setup_tray(app: &AppHandle, lang: &str) -> tauri::Result<()> {
    let is_en = resolve_is_en(lang);
    let menu = build_menu(app, is_en)?;

    let mut builder = TrayIconBuilder::with_id("main-tray")
        .menu(&menu)
        .tooltip(if is_en { "KeyMouseRank" } else { "键鼠趣味榜" })
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            name if name == "sw-open" || name.starts_with("sw:") => {
                use tauri::Emitter;
                let state = app.state::<AppState>();
                let Ok(mut engine) = state.engine.lock() else {
                    return;
                };
                if engine.privacy.concealed() {
                    return;
                }
                let lang = engine.settings.language.clone();
                let mut executed = false;
                let mut receipt = None;
                if name != "sw-open" {
                    let mut args = name.split(':').skip(1);
                    let Some(rev) = args.next().and_then(|v| v.parse().ok()) else {
                        return;
                    };
                    let Some(op @ ("start" | "pause" | "resume" | "finish")) = args.next() else {
                        return;
                    };
                    let request = engine.privacy.menu_command(
                        rev,
                        op,
                        args.next().and_then(|v| v.parse().ok()),
                    );
                    if let Ok(()) = engine.execute_task(&request) {
                        executed = true;
                        if op == "finish" {
                            receipt = request["id"].as_str().map(str::to_owned)
                        } else {
                            drop(engine);
                            rebuild_tray_menu(app, &lang);
                            let _ = app.emit_to("main", "privacy-changed", ());
                            return;
                        }
                    }
                }
                drop(engine);
                if executed {
                    rebuild_tray_menu(app, &lang);
                }
                let _ = app.emit_to("main", "privacy-changed", ());
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.set_focus();
                    let _ = app.emit_to("main", "open-stopwatch", receipt);
                }
            }
            "tray-crusher" => crate::worry_crusher::from_menu(app),
            "conceal" => crate::privacy_api::hide_now(app),
            "show" | "privacy" | "weekly" => {
                if event.id.as_ref()=="weekly" {
                    use tauri::Emitter;
                    let _ = app.emit_to("main", "open-weekly", ());
                }
                if event.id.as_ref()=="privacy" {
                    use tauri::Emitter;
                    let _ = app.emit_to("main", "open-privacy", ());
                }
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.set_focus();
                }
            }
            action @ ("pause5" | "pause15" | "pause60" | "midnight" | "manual" | "resume") => {
                use tauri::Emitter;
                let state = app.state::<AppState>();
                let Ok(mut eng) = state.engine.lock() else { return };
                if eng.privacy.hidden { return; }
                let result = match action {
                    "resume" if !eng.settings.collect_activity || eng.privacy.timed() => {
                        eng.privacy.collect(true)
                    }
                    "resume" => return,
                    "manual" => {
                        eng.set_collect_activity(false);
                        drop(eng);
                        let _ = app.emit_to("main", "privacy-changed", ());
                        return;
                    }
                    // A timed pause must never shorten an existing manual pause.
                    _ if eng.privacy.blocked() => return,
                    _ => {
                        let minutes = match action {
                            "pause5" => 5, "pause15" => 15, "pause60" => 60, _ => -1,
                        };
                        eng.privacy.command(&serde_json::json!({
                            "action":"pause", "minutes":minutes
                        })).map(|_| ())
                    }
                };
                eng.apply_privacy();
                drop(eng);
                let _ = app.emit_to("main", "privacy-changed", ());
                let _ = app.emit_to("main", "activity-tick", ());
                if result.is_err() {
                    let _ = app.emit_to("main", "open-privacy", ());
                    if let Some(win) = app.get_webview_window("main") {
                        let _ = win.show();
                        let _ = win.set_focus();
                    }
                }
            }
            id if id.starts_with("float-") => {
                let _ = crate::floating::floating_options(app.clone(), id[6..].into(), None);
            }
            "quit" => {
                let state = app.state::<AppState>();
                if let Ok(mut eng) = state.engine.lock() {
                    eng.flush_pending();
                    eng.save();
                    eng.sync_if_needed(false);
                };
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.set_focus();
                }
            }
        });

    if let Some(icon) = app.default_window_icon().cloned() {
        builder = builder.icon(icon);
    }

    builder.build(app)?;
    Ok(())
}

pub fn update_tray_tooltip(app: &AppHandle, text: &str) {
    if let Some(tray) = app.tray_by_id("main-tray") {
        let _ = tray.set_tooltip(Some(text));
    }
}
