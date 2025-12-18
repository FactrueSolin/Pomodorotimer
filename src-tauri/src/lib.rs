use tauri::Manager;

mod error;
mod models;
mod storage;
mod timer;
mod commands;

pub use error::{AppError, Result};
pub use models::*;
pub use storage::{LogsStorage, SettingsStorage};
pub use timer::TimerManager;

/// 全局应用状态，通过 tauri::State 注入到各个命令
pub struct AppState {
    pub timer: TimerManager,
    pub settings_storage: SettingsStorage,
    pub logs_storage: LogsStorage,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let app_handle = app.handle().clone();

            // 初始化存储
            let settings_storage = SettingsStorage::new(app_handle.clone());
            let logs_storage = LogsStorage::new(app_handle.clone());

            // 加载设置（失败则使用默认设置）
            let settings = settings_storage.load().unwrap_or_default();

            // 初始化计时器管理器
            let timer = TimerManager::new(app_handle.clone(), settings);

            // 注册全局状态
            app.manage(AppState {
                timer,
                settings_storage,
                logs_storage,
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::timer_start,
            commands::timer_pause,
            commands::timer_resume,
            commands::timer_reset,
            commands::timer_skip,
            commands::timer_get_state,
            commands::settings_get,
            commands::settings_save,
            commands::logs_query,
            commands::logs_clear,
            commands::logs_get_statistics,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}