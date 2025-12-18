use std::fs;
use std::fs::File;
use std::io::BufReader;
use std::path::PathBuf;

use chrono::{Datelike, Duration, Local, NaiveDate};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::error::{AppError, Result};
use crate::models::{FocusLog, LogQueryParams, LogQueryResult, Settings, Statistics};

/// 存储管理器，负责解析应用数据目录路径
pub struct StorageManager {
    app_handle: AppHandle,
}

impl StorageManager {
    pub fn new(app_handle: AppHandle) -> Self {
        Self { app_handle }
    }

    /// 获取应用数据目录并确保存在
    pub fn data_dir(&self) -> Result<PathBuf> {
        let resolver = self.app_handle.path();
        let dir = resolver
            .app_data_dir()
            .map_err(|e| AppError::Storage(format!("failed to resolve app data dir: {e}")))?;
        fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    /// 设置文件路径: {app_data_dir}/settings.json
    pub fn settings_path(&self) -> Result<PathBuf> {
        Ok(self.data_dir()?.join("settings.json"))
    }

    /// 日志目录: {app_data_dir}/logs/
    pub fn logs_dir(&self) -> Result<PathBuf> {
        let dir = self.data_dir()?.join("logs");
        fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    /// 某年某月日志文件路径: {app_data_dir}/logs/{year}-{month}.json
    pub fn log_file_path(&self, year: i32, month: u32) -> Result<PathBuf> {
        let dir = self.logs_dir()?;
        Ok(dir.join(format!("{:04}-{:02}.json", year, month)))
    }
}

/// 设置存储
pub struct SettingsStorage {
    manager: StorageManager,
}

impl SettingsStorage {
    pub fn new(app_handle: AppHandle) -> Self {
        Self {
            manager: StorageManager::new(app_handle),
        }
    }

    /// 读取设置；若文件不存在则使用默认设置并写入文件
    pub fn load(&self) -> Result<Settings> {
        let path = self.manager.settings_path()?;
        if !path.exists() {
            let settings = Settings::default();
            self.save(&settings)?;
            return Ok(settings);
        }

        let file = File::open(&path)?;
        let reader = BufReader::new(file);
        let settings: Settings = serde_json::from_reader(reader)?;
        Ok(settings)
    }

    /// 保存设置到 JSON 文件
    pub fn save(&self, settings: &Settings) -> Result<()> {
        let path = self.manager.settings_path()?;
        let file = File::create(&path)?;
        serde_json::to_writer_pretty(file, settings)?;
        Ok(())
    }
}

/// 内部日志文件结构
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
struct LogsFile {
    #[serde(default)]
    logs: Vec<FocusLog>,
}

/// 日志存储
pub struct LogsStorage {
    manager: StorageManager,
}

impl LogsStorage {
    pub fn new(app_handle: AppHandle) -> Self {
        Self {
            manager: StorageManager::new(app_handle),
        }
    }

    /// 使用已有 StorageManager 构造（可供内部复用）
    pub fn with_manager(manager: StorageManager) -> Self {
        Self { manager }
    }

    /// 添加一条日志记录，按月份写入对应 JSON 文件
    pub fn add_log(&self, log: FocusLog) -> Result<()> {
        let dt = chrono::DateTime::parse_from_rfc3339(&log.start_time)?;
        let year = dt.year();
        let month = dt.month();

        let path = self.manager.log_file_path(year, month)?;
        let mut logs_file: LogsFile = if path.exists() {
            let file = File::open(&path)?;
            let reader = BufReader::new(file);
            serde_json::from_reader(reader)?
        } else {
            LogsFile::default()
        };

        logs_file.logs.push(log);

        let file = File::create(&path)?;
        serde_json::to_writer_pretty(file, &logs_file)?;
        Ok(())
    }

    /// 按参数查询日志（日期范围 + 分页）
    pub fn query(&self, params: LogQueryParams) -> Result<LogQueryResult> {
        let all_logs = self.load_all_logs()?;

        // 解析日期范围
        let start_date: Option<NaiveDate> = match params.start_date.as_ref() {
            Some(s) => Some(NaiveDate::parse_from_str(s, "%Y-%m-%d")?),
            None => None,
        };
        let end_date: Option<NaiveDate> = match params.end_date.as_ref() {
            Some(s) => Some(NaiveDate::parse_from_str(s, "%Y-%m-%d")?),
            None => None,
        };

        // 过滤
        let mut filtered: Vec<FocusLog> = all_logs
            .into_iter()
            .filter(|log| {
                if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(&log.start_time) {
                    let date = dt.date_naive();
                    if let Some(ref start) = start_date {
                        if date < *start {
                            return false;
                        }
                    }
                    if let Some(ref end) = end_date {
                        if date > *end {
                            return false;
                        }
                    }
                    true
                } else {
                    // 无法解析时间的日志直接过滤掉
                    false
                }
            })
            .collect();

        // 按开始时间排序
        filtered.sort_by_key(|log| log.start_time.clone());

        // 分页
        let page = params.page.unwrap_or(1).max(1);
        let page_size = params.page_size.unwrap_or(50).max(1);
        let total = filtered.len() as u32;

        let start_index = ((page - 1) * page_size) as usize;
        let end_index = (start_index + page_size as usize).min(filtered.len());

        let paged_logs = if start_index < filtered.len() {
            filtered[start_index..end_index].to_vec()
        } else {
            Vec::new()
        };

        Ok(LogQueryResult {
            logs: paged_logs,
            total,
        })
    }

    /// 统计今日与本周数据
    pub fn get_statistics(&self) -> Result<Statistics> {
        let all_logs = self.load_all_logs()?;
        let today = Local::now().date_naive();
        let week_start = today - Duration::days(6);

        let mut today_focus_time = 0u32;
        let mut today_completed_rounds = 0u32;
        let mut week_focus_time = 0u32;
        let mut week_completed_rounds = 0u32;

        for log in all_logs {
            if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(&log.start_time) {
                let date = dt.date_naive();

                if date == today {
                    today_focus_time = today_focus_time.saturating_add(log.duration);
                    if log.completed {
                        today_completed_rounds = today_completed_rounds.saturating_add(1);
                    }
                }

                if date >= week_start && date <= today {
                    week_focus_time = week_focus_time.saturating_add(log.duration);
                    if log.completed {
                        week_completed_rounds = week_completed_rounds.saturating_add(1);
                    }
                }
            }
        }

        Ok(Statistics {
            today_focus_time,
            today_completed_rounds,
            week_focus_time,
            week_completed_rounds,
        })
    }

    /// 清除所有日志（删除 logs 目录下的所有 JSON 文件）
    pub fn clear_all(&self) -> Result<()> {
        let dir = self.manager.logs_dir()?;
        if dir.exists() {
            for entry in fs::read_dir(&dir)? {
                let entry = entry?;
                let path = entry.path();
                if path.is_file() && path.extension().and_then(|s| s.to_str()) == Some("json") {
                    fs::remove_file(path)?;
                }
            }
        }
        Ok(())
    }

    /// 载入全部日志（跨所有月份文件）
    fn load_all_logs(&self) -> Result<Vec<FocusLog>> {
        let dir = self.manager.logs_dir()?;
        let mut all_logs = Vec::new();

        if !dir.exists() {
            return Ok(all_logs);
        }

        for entry in fs::read_dir(&dir)? {
            let entry = entry?;
            let path = entry.path();
            if path.is_file() && path.extension().and_then(|s| s.to_str()) == Some("json") {
                let file = File::open(&path)?;
                let reader = BufReader::new(file);
                let logs_file: LogsFile = serde_json::from_reader(reader).unwrap_or_default();
                all_logs.extend(logs_file.logs);
            }
        }

        Ok(all_logs)
    }
}

// 注意：storage.rs 的测试需要 AppHandle，而 tauri::test::mock_app() 返回的
// AppHandle<MockRuntime> 与业务代码使用的 AppHandle<Wry> 类型不匹配。
// 因此这里不包含依赖 AppHandle 的集成测试。
// 相关功能的测试可以通过端到端测试或手动测试来覆盖。