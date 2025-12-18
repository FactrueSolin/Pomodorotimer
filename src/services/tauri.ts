import { invoke } from "@tauri-apps/api/core";
import { Event, UnlistenFn, listen } from "@tauri-apps/api/event";

import type {
  TimerState,
  Settings,
  LogQueryParams,
  LogQueryResult,
  Statistics,
  PhaseCompletePayload,
  SessionCompletePayload,
} from "../types";

// ============ 计时器相关命令封装 ============

export async function timerStart(): Promise<TimerState> {
  return invoke<TimerState>("timer_start");
}

export async function timerPause(): Promise<TimerState> {
  return invoke<TimerState>("timer_pause");
}

export async function timerResume(): Promise<TimerState> {
  return invoke<TimerState>("timer_resume");
}

export async function timerReset(): Promise<TimerState> {
  return invoke<TimerState>("timer_reset");
}

export async function timerSkip(): Promise<TimerState> {
  return invoke<TimerState>("timer_skip");
}

export async function timerGetState(): Promise<TimerState> {
  return invoke<TimerState>("timer_get_state");
}

// ============ 设置相关命令封装 ============

export async function settingsGet(): Promise<Settings> {
  return invoke<Settings>("settings_get");
}

export async function settingsSave(settings: Settings): Promise<void> {
  await invoke("settings_save", { settings });
}

// ============ 日志与统计相关命令封装 ============

export async function logsQuery(params: LogQueryParams): Promise<LogQueryResult> {
  return invoke<LogQueryResult>("logs_query", { params });
}

export async function logsClear(): Promise<void> {
  await invoke("logs_clear");
}

export async function logsGetStatistics(): Promise<Statistics> {
  return invoke<Statistics>("logs_get_statistics");
}

// ============ 事件监听封装 ============

export async function listenTimerStateUpdate(
  handler: (state: TimerState, event: Event<TimerState>) => void,
): Promise<UnlistenFn> {
  return listen<TimerState>("timer:state-update", (event) => {
    handler(event.payload, event);
  });
}

export async function listenTimerPhaseComplete(
  handler: (payload: PhaseCompletePayload, event: Event<PhaseCompletePayload>) => void,
): Promise<UnlistenFn> {
  return listen<PhaseCompletePayload>("timer:phase-complete", (event) => {
    handler(event.payload, event);
  });
}

export async function listenTimerSessionComplete(
  handler: (payload: SessionCompletePayload, event: Event<SessionCompletePayload>) => void,
): Promise<UnlistenFn> {
  return listen<SessionCompletePayload>("timer:session-complete", (event) => {
    handler(event.payload, event);
  });
}
