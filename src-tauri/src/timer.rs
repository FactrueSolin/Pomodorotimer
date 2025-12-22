use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::Duration;

use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

use tauri::Emitter;
use tauri_plugin_notification::NotificationExt;

use crate::error::Result;
use crate::models::{FocusLog, Settings, TimerPhase, TimerState, TimerStatus};
use crate::storage::LogsStorage;

/// 阶段完成事件 payload
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PhaseCompletePayload {
    phase: TimerPhase,
    round: u32,
}

/// 会话完成事件 payload
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionCompletePayload {
    total_focus_time: u32,
}

/// 计时器管理器
#[derive(Clone)]
pub struct TimerManager {
    state: Arc<Mutex<TimerState>>,
    settings: Arc<Mutex<Settings>>,
    app_handle: tauri::AppHandle,
    logs_storage: Arc<LogsStorage>,
    /// 当前专注阶段的开始时间（用于生成 FocusLog）
    current_focus_start: Arc<Mutex<Option<DateTime<Utc>>>>,
    /// 当前运行中的计时任务
    timer_task: Arc<Mutex<Option<JoinHandle<()>>>>,
    /// 用于通知计时线程停止的标志
    stop_flag: Arc<AtomicBool>,
}

impl TimerManager {
    /// 使用给定设置创建新的计时器管理器
    pub fn new(app_handle: tauri::AppHandle, initial_settings: Settings) -> Self {
        let settings = Arc::new(Mutex::new(initial_settings.clone()));
        let state = Arc::new(Mutex::new(TimerState::new_with_settings(&initial_settings)));
        let logs_storage = Arc::new(LogsStorage::new(app_handle.clone()));

        Self {
            state,
            settings,
            app_handle,
            logs_storage,
            current_focus_start: Arc::new(Mutex::new(None)),
            timer_task: Arc::new(Mutex::new(None)),
            stop_flag: Arc::new(AtomicBool::new(false)),
        }
    }

    /// 开始计时（从 Idle 或 Paused 进入 Running）
    pub fn start(&self) -> Result<TimerState> {
        let mut state = self.state.lock().unwrap();

        if state.status == TimerStatus::Running {
            return Ok(state.clone());
        }

        // 若是首次开始某个阶段，根据设置刷新 total/remaining
        if state.status == TimerStatus::Idle {
            let settings = self.settings.lock().unwrap().clone();
            Self::apply_phase_duration(&mut state, &settings);
        }

        state.status = TimerStatus::Running;
        let snapshot = state.clone();
        drop(state);

        self.mark_focus_start_if_needed(&snapshot);
        self.emit_state_update(&snapshot);
        self.spawn_timer_loop()?;

        Ok(snapshot)
    }

    /// 暂停计时
    pub fn pause(&self) -> Result<TimerState> {
        let mut state = self.state.lock().unwrap();
        if state.status == TimerStatus::Running {
            state.status = TimerStatus::Paused;
        }
        let snapshot = state.clone();
        drop(state);

        self.cancel_timer_loop();
        self.emit_state_update(&snapshot);
        Ok(snapshot)
    }

    /// 恢复计时
    pub fn resume(&self) -> Result<TimerState> {
        let mut state = self.state.lock().unwrap();

        if state.status != TimerStatus::Paused || state.remaining_seconds == 0 {
            // 非法状态，直接返回当前状态（前端可自行处理）
            return Ok(state.clone());
        }

        state.status = TimerStatus::Running;
        let snapshot = state.clone();
        drop(state);

        self.mark_focus_start_if_needed(&snapshot);
        self.emit_state_update(&snapshot);
        self.spawn_timer_loop()?;

        Ok(snapshot)
    }

    /// 重置计时器到初始专注状态
    pub fn reset(&self) -> Result<TimerState> {
        // 若当前在专注阶段，记录未完成日志
        {
            let state = self.state.lock().unwrap();
            if state.phase == TimerPhase::Focus && state.status != TimerStatus::Idle {
                self.finalize_focus_log(false)?;
            }
        }

        self.cancel_timer_loop();

        let settings = self.settings.lock().unwrap().clone();
        let mut state = self.state.lock().unwrap();
        *state = TimerState::new_with_settings(&settings);
        let snapshot = state.clone();
        drop(state);

        self.emit_state_update(&snapshot);
        Ok(snapshot)
    }

    /// 跳过当前阶段，直接进入下一阶段
    pub fn skip(&self) -> Result<TimerState> {
        {
            let state = self.state.lock().unwrap();
            if state.phase == TimerPhase::Focus {
                // 专注阶段被跳过，记录未完成日志
                self.finalize_focus_log(false)?;
            }
        }

        self.cancel_timer_loop();
        self.on_phase_complete()?;

        Ok(self.state.lock().unwrap().clone())
    }

    /// 获取当前状态快照
    pub fn get_state(&self) -> TimerState {
        self.state.lock().unwrap().clone()
    }

    /// 更新设置（通常在 settings_save 命令中调用）
    pub fn update_settings(&self, new_settings: Settings) -> Result<()> {
        {
            let mut settings = self.settings.lock().unwrap();
            *settings = new_settings.clone();
        }

        // 若当前闲置，则直接重建状态
        let mut state = self.state.lock().unwrap();
        if state.status == TimerStatus::Idle {
            *state = TimerState::new_with_settings(&new_settings);
        } else {
            // 运行或暂停状态下不强制改变当前倒计时，以免带来突兀跳变
        }

        Ok(())
    }

    /// 内部：为当前阶段设置 total_seconds / remaining_seconds
    fn apply_phase_duration(state: &mut TimerState, settings: &Settings) {
        let seconds = match state.phase {
            TimerPhase::Focus => settings.focus_duration * 60,
            TimerPhase::ShortBreak => settings.short_break_duration * 60,
            TimerPhase::LongBreak => settings.long_break_duration * 60,
        };
        state.total_seconds = seconds;
        state.remaining_seconds = seconds;
        state.total_rounds = settings.rounds_before_long_break;
    }

    /// 内部：启动定时循环任务
    fn spawn_timer_loop(&self) -> Result<()> {
        self.cancel_timer_loop();

        // 重置停止标志
        self.stop_flag.store(false, Ordering::SeqCst);

        let manager = self.clone();
        let stop_flag = Arc::clone(&self.stop_flag);
        let handle = thread::spawn(move || {
            loop {
                thread::sleep(Duration::from_secs(1));
                
                // 检查是否需要停止
                if stop_flag.load(Ordering::SeqCst) {
                    break;
                }
                
                match manager.tick() {
                    Ok(keep_running) => {
                        if !keep_running {
                            break;
                        }
                    }
                    Err(e) => {
                        eprintln!("timer tick error: {e}");
                        break;
                    }
                }
            }
        });

        let mut guard = self.timer_task.lock().unwrap();
        *guard = Some(handle);
        Ok(())
    }

    /// 内部：取消当前定时任务
    fn cancel_timer_loop(&self) {
        // 设置停止标志，通知线程退出
        self.stop_flag.store(true, Ordering::SeqCst);
        
        let mut guard = self.timer_task.lock().unwrap();
        // 不需要 join 线程，让它自然退出
        let _ = guard.take();
    }

    /// 内部：每秒执行的 tick，返回是否继续当前循环
    fn tick(&self) -> Result<bool> {
        let mut state = self.state.lock().unwrap();

        if state.status != TimerStatus::Running {
            return Ok(false);
        }

        if state.remaining_seconds == 0 {
            drop(state);
            self.on_phase_complete()?;
            return Ok(false);
        }

        state.remaining_seconds = state.remaining_seconds.saturating_sub(1);
        let snapshot = state.clone();
        let remaining = snapshot.remaining_seconds;
        drop(state);

        self.emit_state_update(&snapshot);

        if remaining == 0 {
            self.on_phase_complete()?;
            Ok(false)
        } else {
            Ok(true)
        }
    }

    /// 内部：阶段完成时的处理逻辑（状态迁移 + 日志记录 + 事件）
    fn on_phase_complete(&self) -> Result<()> {
        let settings = self.settings.lock().unwrap().clone();

        let (prev_phase, prev_round) = {
            let state = self.state.lock().unwrap();
            (state.phase, state.current_round)
        };

        match prev_phase {
            TimerPhase::Focus => {
                // 记录完成专注日志
                self.finalize_focus_log(true)?;

                let mut state = self.state.lock().unwrap();
                // 切换到短休息或长休息
                let is_long_break = prev_round >= settings.rounds_before_long_break;
                state.phase = if is_long_break {
                    TimerPhase::LongBreak
                } else {
                    TimerPhase::ShortBreak
                };
                Self::apply_phase_duration(&mut state, &settings);
                state.status = if settings.auto_start_breaks {
                    TimerStatus::Running
                } else {
                    TimerStatus::Idle
                };
                let snapshot = state.clone();
                drop(state);

                // 发送专注结束通知
                let title = "专注结束";
                let body = if is_long_break {
                    "恭喜完成一轮专注，开始长休息吧。"
                } else {
                    "恭喜完成专注，起来活动一下，开始短休息吧。"
                };
                self.send_notification(title, body);

                self.emit_phase_complete(prev_phase, prev_round);
                self.emit_state_update(&snapshot);

                if snapshot.status == TimerStatus::Running {
                    self.spawn_timer_loop()?;
                }
            }
            TimerPhase::ShortBreak => {
                let mut state = self.state.lock().unwrap();
                // 短休结束后，进入下一轮专注
                state.phase = TimerPhase::Focus;
                state.current_round = prev_round.saturating_add(1);
                Self::apply_phase_duration(&mut state, &settings);
                state.status = if settings.auto_start_focus {
                    TimerStatus::Running
                } else {
                    TimerStatus::Idle
                };
                let snapshot = state.clone();
                drop(state);

                // 发送休息结束通知
                let title = "休息结束";
                let body = "休息结束，开始下一轮专注吧。";
                self.send_notification(title, body);

                self.emit_phase_complete(prev_phase, prev_round);
                self.emit_state_update(&snapshot);

                if snapshot.status == TimerStatus::Running {
                    self.mark_focus_start_if_needed(&snapshot);
                    self.spawn_timer_loop()?;
                }
            }
            TimerPhase::LongBreak => {
                // 一轮完整会话结束
                let mut state = self.state.lock().unwrap();
                state.phase = TimerPhase::Focus;
                state.current_round = 1;
                Self::apply_phase_duration(&mut state, &settings);
                state.status = if settings.auto_start_focus {
                    TimerStatus::Running
                } else {
                    TimerStatus::Idle
                };
                let snapshot = state.clone();
                drop(state);

                let total_focus_time =
                    settings.focus_duration * settings.rounds_before_long_break * 60;

                // 发送会话完成 / 长休结束通知
                let title = "会话完成";
                let body = "本次会话已完成，准备开始新一轮专注吧。";
                self.send_notification(title, body);

                self.emit_phase_complete(prev_phase, prev_round);
                self.emit_session_complete(total_focus_time);
                self.emit_state_update(&snapshot);

                if snapshot.status == TimerStatus::Running {
                    self.mark_focus_start_if_needed(&snapshot);
                    self.spawn_timer_loop()?;
                }
            }
        }

        Ok(())
    }

    /// 如当前是专注阶段且尚未标记开始时间，则记录开始时间
    fn mark_focus_start_if_needed(&self, state: &TimerState) {
        if state.phase != TimerPhase::Focus {
            return;
        }
        let mut guard = self.current_focus_start.lock().unwrap();
        if guard.is_none() {
            *guard = Some(Utc::now());
        }
    }

    /// 结束当前专注日志（如果有），写入存储
    fn finalize_focus_log(&self, completed: bool) -> Result<()> {
        let mut guard = self.current_focus_start.lock().unwrap();
        let Some(start_time) = guard.take() else {
            // 没有正在进行的专注
            return Ok(());
        };

        let end_time = Utc::now();
        let duration = (end_time - start_time).num_seconds().max(0) as u32;

        let log = FocusLog {
            id: Uuid::new_v4().to_string(),
            start_time: start_time.to_rfc3339(),
            end_time: end_time.to_rfc3339(),
            duration,
            completed,
        };

        self.logs_storage.add_log(log)?;
        Ok(())
    }

    /// 发送状态更新事件
    fn emit_state_update(&self, state: &TimerState) {
        let _ = self
            .app_handle
            .emit("timer:state-update", state.clone());
    }

    /// 发送阶段完成事件
    fn emit_phase_complete(&self, phase: TimerPhase, round: u32) {
        let payload = PhaseCompletePayload { phase, round };
        let _ = self
            .app_handle
            .emit("timer:phase-complete", payload);
    }

    /// 发送会话完成事件
    fn emit_session_complete(&self, total_focus_time: u32) {
        let payload = SessionCompletePayload { total_focus_time };
        let _ = self
            .app_handle
            .emit("timer:session-complete", payload);
    }
 
    /// 播放系统提示音
    fn play_notification_sound(&self) {
        std::thread::spawn(|| {
            let _ = std::process::Command::new("afplay")
                .arg("/System/Library/Sounds/Glass.aiff")
                .output();
        });
    }
 
    /// 发送系统通知（根据设置控制是否启用）
    fn send_notification(&self, title: &str, body: &str) {
        let settings = self.settings.lock().unwrap();
        if !settings.notification_enabled {
            return;
        }
        drop(settings);
 
        self.play_notification_sound();
 
        let _ = self
            .app_handle
            .notification()
            .builder()
            .title(title)
            .body(body)
            .show();
    }
}
 
// 注意：timer.rs 的测试需要 AppHandle，而 tauri::test::mock_app() 返回的
// AppHandle<MockRuntime> 与业务代码使用的 AppHandle<Wry> 类型不匹配。
// 因此这里不包含依赖 AppHandle 的集成测试。
// 相关功能的测试可以通过端到端测试或手动测试来覆盖。
//
// TimerState 和 Settings 的纯逻辑测试已在 models.rs 中覆盖。
