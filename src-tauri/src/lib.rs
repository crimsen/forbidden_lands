pub mod bridge;
pub mod commands;
pub mod db;
pub mod entity;
pub mod migration;
pub mod model;
pub mod sync;

use std::path::PathBuf;

use tauri::Manager;

use db::{portable_base, resolve_data_dir, Db};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init());

    // Debug-only: erlaubt automatisierte Tests über das MCP (nur Loopback).
    #[cfg(debug_assertions)]
    let builder = builder.plugin(
        tauri_plugin_mcp_bridge::Builder::new()
            .bind_address("127.0.0.1")
            .build(),
    );

    builder
        .setup(|app| {
            let dir = resolve_data_dir(
                std::env::var_os("FORBIDDEN_LANDS_DATA_DIR").map(PathBuf::from),
                portable_base(),
                app.path().app_data_dir()?,
            );
            std::fs::create_dir_all(&dir)?;

            // Logs immer schreiben (auch im Release): Konsole und eine Datei
            // neben der Datenbank, damit man die Relay-Verbindung nachvollziehen
            // kann.
            app.handle().plugin(
                tauri_plugin_log::Builder::default()
                    .level(log::LevelFilter::Info)
                    .targets([
                        tauri_plugin_log::Target::new(
                            tauri_plugin_log::TargetKind::Stdout,
                        ),
                        tauri_plugin_log::Target::new(
                            tauri_plugin_log::TargetKind::Folder {
                                path: dir.clone(),
                                file_name: Some("bridge.log".to_string()),
                            },
                        ),
                    ])
                    .build(),
            )?;

            let connection = tauri::async_runtime::block_on(db::connect(
                &dir.join("forbidden-lands.db"),
            ))?;
            // Kopplungscode der Bridge: beim ersten Start einmalig erzeugt.
            let token = tauri::async_runtime::block_on(db::meta_get_or_create(
                &connection,
                "bridge_token",
            ))
            .map_err(std::io::Error::other)?;
            app.manage(Db { db: connection });

            app.manage(bridge::Bridge::new(token));
            bridge::spawn(app.handle().clone());
            bridge::spawn_relay(app.handle().clone());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::initialize,
            commands::load_character,
            commands::append_character_revision,
            commands::load_ruleset,
            commands::append_ruleset_revision,
            commands::load_picture,
            commands::save_picture,
            commands::list_characters,
            commands::create_character,
            commands::ensure_character,
            commands::delete_character,
            commands::remember_character,
            commands::load_setting,
            commands::save_setting,
            bridge::bridge_status,
            bridge::bridge_token,
            bridge::bridge_regenerate_token,
            bridge::bridge_send,
            bridge::bridge_roll,
            sync::sync_configure,
            sync::sync_status,
            sync::sync_now,
            sync::sync_resolve,
            sync::sync_compare,
            commands::write_text_file,
            commands::read_text_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
