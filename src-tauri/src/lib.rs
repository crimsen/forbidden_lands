pub mod commands;
pub mod db;
pub mod model;

use tauri::Manager;

use db::Db;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let pool = tauri::async_runtime::block_on(db::connect(
                &dir.join("forbidden-lands.db"),
            ))?;
            app.manage(Db { pool });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::initialize,
            commands::load_character,
            commands::append_character_revision,
            commands::load_ruleset,
            commands::append_ruleset_revision
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
