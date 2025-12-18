use serde::{Deserialize, Serialize};

/// 计时器阶段
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimerPhase {
    Focus,
    ShortBreak,
    LongBreak,
}

/// 计时器状态
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimerStatus {
    Idle,
    Running,
    Paused,
}

/// 计时器状态
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimerState {
    /// 当前阶段
    pub phase: TimerPhase,
    /// 当前状态
    pub status: TimerStatus,
    /// 剩余时间（秒）
    pub remaining_seconds: u32,
    /// 总时间（秒）
    pub total_seconds: u32,
    /// 当前轮次
    pub current_round: u32,
    /// 总轮次
    pub total_rounds: u32,
}

impl TimerState {
    /// 使用给定设置构造一个初始的专注阶段状态
    pub fn new_with_settings(settings: &Settings) -> Self {
        let total_seconds = settings.focus_duration * 60;
        Self {
            phase: TimerPhase::Focus,
            status: TimerStatus::Idle,
            remaining_seconds: total_seconds,
            total_seconds,
            current_round: 1,
            total_rounds: settings.rounds_before_long_break,
        }
    }
}

impl Default for TimerState {
    fn default() -> Self {
        let settings = Settings::default();
        Self::new_with_settings(&settings)
    }
}

/// 应用设置
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
#[serde(default)]
pub struct Settings {
    /// 专注时间（分钟）
    pub focus_duration: u32,
    /// 短休息时间（分钟）
    pub short_break_duration: u32,
    /// 长休息时间（分钟）
    pub long_break_duration: u32,
    /// 长休息前的轮次数
    pub rounds_before_long_break: u32,
    /// 是否在专注结束后自动开始休息
    pub auto_start_breaks: bool,
    /// 是否在休息结束后自动开始下一轮专注
    pub auto_start_focus: bool,
    /// 是否启用系统通知
    pub notification_enabled: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            focus_duration: 25,
            short_break_duration: 5,
            long_break_duration: 15,
            rounds_before_long_break: 4,
            auto_start_breaks: true,
            auto_start_focus: false,
            notification_enabled: true,
        }
    }
}

/// 专注日志条目
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FocusLog {
    /// 唯一标识（UUID v4 字符串）
    pub id: String,
    /// 开始时间（ISO 8601）
    pub start_time: String,
    /// 结束时间（ISO 8601）
    pub end_time: String,
    /// 专注时长（秒）
    pub duration: u32,
    /// 是否完成整个专注阶段
    pub completed: bool,
}

/// 日志查询参数
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogQueryParams {
    /// 开始日期（含），格式：YYYY-MM-DD
    pub start_date: Option<String>,
    /// 结束日期（含），格式：YYYY-MM-DD
    pub end_date: Option<String>,
    /// 分页页码（从 1 开始）
    pub page: Option<u32>,
    /// 分页大小
    pub page_size: Option<u32>,
}

/// 日志查询结果
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogQueryResult {
    /// 日志列表
    pub logs: Vec<FocusLog>,
    /// 总条数
    pub total: u32,
}

/// 统计数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Statistics {
    /// 今日专注时长（秒）
    pub today_focus_time: u32,
    /// 今日完成轮次
    pub today_completed_rounds: u32,
    /// 本周专注时长（秒）
    pub week_focus_time: u32,
    /// 本周完成轮次
    pub week_completed_rounds: u32,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn timer_state_new_with_settings_initializes_correctly() {
        let settings = Settings {
            focus_duration: 50,
            short_break_duration: 5,
            long_break_duration: 15,
            rounds_before_long_break: 3,
            auto_start_breaks: true,
            auto_start_focus: false,
            notification_enabled: true,
        };

        let state = TimerState::new_with_settings(&settings);

        assert_eq!(state.phase, TimerPhase::Focus);
        assert_eq!(state.status, TimerStatus::Idle);
        assert_eq!(state.remaining_seconds, settings.focus_duration * 60);
        assert_eq!(state.total_seconds, settings.focus_duration * 60);
        assert_eq!(state.current_round, 1);
        assert_eq!(state.total_rounds, settings.rounds_before_long_break);
    }

    #[test]
    fn settings_default_returns_expected_values() {
        let settings = Settings::default();

        assert_eq!(settings.focus_duration, 25);
        assert_eq!(settings.short_break_duration, 5);
        assert_eq!(settings.long_break_duration, 15);
        assert_eq!(settings.rounds_before_long_break, 4);
        assert!(settings.auto_start_breaks);
        assert!(!settings.auto_start_focus);
        assert!(settings.notification_enabled);
    }

    #[test]
    fn settings_serde_uses_camel_case_and_roundtrips() {
        let settings = Settings::default();

        let json = serde_json::to_string(&settings).expect("serialize settings");

        assert!(json.contains("focusDuration"));
        assert!(json.contains("shortBreakDuration"));
        assert!(json.contains("longBreakDuration"));
        assert!(json.contains("roundsBeforeLongBreak"));
        assert!(json.contains("autoStartBreaks"));
        assert!(json.contains("autoStartFocus"));
        assert!(json.contains("notificationEnabled"));
        assert!(!json.contains("focus_duration"));

        let deserialized: Settings = serde_json::from_str(&json).expect("deserialize settings");
        assert_eq!(deserialized.focus_duration, settings.focus_duration);
        assert_eq!(deserialized.short_break_duration, settings.short_break_duration);
        assert_eq!(deserialized.long_break_duration, settings.long_break_duration);
        assert_eq!(
            deserialized.rounds_before_long_break,
            settings.rounds_before_long_break
        );
        assert_eq!(deserialized.auto_start_breaks, settings.auto_start_breaks);
        assert_eq!(deserialized.auto_start_focus, settings.auto_start_focus);
        assert_eq!(
            deserialized.notification_enabled,
            settings.notification_enabled
        );
    }

    #[test]
    fn focus_log_serde_uses_camel_case() {
        let log = FocusLog {
            id: "id-1".to_string(),
            start_time: "2024-01-01T00:00:00Z".to_string(),
            end_time: "2024-01-01T00:25:00Z".to_string(),
            duration: 1500,
            completed: true,
        };

        let json = serde_json::to_string(&log).expect("serialize focus log");

        assert!(json.contains("startTime"));
        assert!(json.contains("endTime"));
        assert!(json.contains("duration"));
        assert!(json.contains("completed"));
        assert!(!json.contains("start_time"));
        assert!(!json.contains("end_time"));

        let deserialized: FocusLog = serde_json::from_str(&json).expect("deserialize focus log");
        assert_eq!(deserialized.id, log.id);
        assert_eq!(deserialized.start_time, log.start_time);
        assert_eq!(deserialized.end_time, log.end_time);
        assert_eq!(deserialized.duration, log.duration);
        assert_eq!(deserialized.completed, log.completed);
    }
}