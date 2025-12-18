use tauri::State;

use crate::error::AppError;
use crate::models::{
    LogQueryParams, LogQueryResult, Settings, Statistics, TimerState,
};
use crate::AppState;

/// Tauri 命令统一返回类型（错误以字符串形式返回给前端）
pub type CommandResult<T> = std::result::Result<T, String>;

fn map_err(e: AppError) -> String {
    e.to_string()
}

/// 开始计时
#[tauri::command]
pub fn timer_start(state: State<AppState>) -> CommandResult<TimerState> {
    state.timer.start().map_err(map_err)
}

/// 暂停计时
#[tauri::command]
pub fn timer_pause(state: State<AppState>) -> CommandResult<TimerState> {
    state.timer.pause().map_err(map_err)
}

/// 恢复计时
#[tauri::command]
pub fn timer_resume(state: State<AppState>) -> CommandResult<TimerState> {
    state.timer.resume().map_err(map_err)
}

/// 重置计时器
#[tauri::command]
pub fn timer_reset(state: State<AppState>) -> CommandResult<TimerState> {
    state.timer.reset().map_err(map_err)
}

/// 跳过当前阶段
#[tauri::command]
pub fn timer_skip(state: State<AppState>) -> CommandResult<TimerState> {
    state.timer.skip().map_err(map_err)
}

/// 获取当前计时器状态
#[tauri::command]
pub fn timer_get_state(state: State<AppState>) -> CommandResult<TimerState> {
    Ok(state.timer.get_state())
}

/// 获取设置
#[tauri::command]
pub fn settings_get(state: State<AppState>) -> CommandResult<Settings> {
    state
        .settings_storage
        .load()
        .map_err(map_err)
}

/// 保存设置
#[tauri::command]
pub fn settings_save(
    state: State<AppState>,
    settings: Settings,
) -> CommandResult<()> {
    // 先持久化，再更新计时器配置
    state
        .settings_storage
        .save(&settings)
        .and_then(|_| state.timer.update_settings(settings))
        .map_err(map_err)
}

/// 查询日志（支持日期范围 + 分页）
#[tauri::command]
pub fn logs_query(
    state: State<AppState>,
    params: LogQueryParams,
) -> CommandResult<LogQueryResult> {
    state.logs_storage.query(params).map_err(map_err)
}

/// 清除所有日志
#[tauri::command]
pub fn logs_clear(state: State<AppState>) -> CommandResult<()> {
    state.logs_storage.clear_all().map_err(map_err)
}

/// 获取统计数据（今日、本周）
#[tauri::command]
pub fn logs_get_statistics(state: State<AppState>) -> CommandResult<Statistics> {
    state.logs_storage.get_statistics().map_err(map_err)
}