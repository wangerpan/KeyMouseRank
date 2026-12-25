use tauri::{
    menu::{Menu, MenuItem},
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
    let toggle_item = MenuItem::with_id(
        app,
        "toggle",
        if is_en { "Pause / Resume" } else { "暂停 / 恢复统计" },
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
    let privacy = item("privacy", "隐私中心", "Privacy center")?;
    let conceal = item("conceal", "紧急隐藏", "Hide details now")?;
    let game = crate::worry_crusher::menu(app, is_en, "tray-crusher")?;
    let show = item("float-show", "显示悬浮窗", "Show floating window")?;
    let hide = item("float-hide", "关闭悬浮窗", "Hide floating window")?;
    let pass = item("float-pass", "取消穿透", "Restore clicks")?;
    let reset = item("float-reset", "重置悬浮窗位置", "Reset floating position")?;
    Menu::with_items(
        app,
        &[&show_item, &toggle_item, &privacy, &conceal, &game, &show, &hide, &pass, &reset, &quit_item],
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
            "tray-crusher" => crate::worry_crusher::from_menu(app),
            "conceal" => crate::privacy_api::hide_now(app),
            "show" | "privacy" => {
                if event.id.as_ref()=="privacy" {
                    use tauri::Emitter;
                    let _ = app.emit_to("main", "open-privacy", ());
                }
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.set_focus();
                }
            }
            "toggle" => {
                let state = app.state::<AppState>();
                if let Ok(mut eng) = state.engine.lock() {
                    let next = !eng.settings.collect_activity || eng.privacy.timed();
                    eng.set_collect_activity(next);
                    use tauri::Emitter;
                    let _ = app.emit_to("main", "privacy-changed", ());
                };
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
