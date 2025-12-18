// 全局 TypeScript 类型定义

// ============ 计时器相关类型 ============

export type TimerPhase = "focus" | "shortBreak" | "longBreak";

export type TimerStatus = "idle" | "running" | "paused";

export interface TimerState {
  phase: TimerPhase;
  status: TimerStatus;
  /** 剩余时间（秒） */
  remainingSeconds: number;
  /** 总时间（秒） */
  totalSeconds: number;
  /** 当前轮次 */
  currentRound: number;
  /** 总轮次 */
  totalRounds: number;
}

// ============ 页面路由相关类型 ============

export type PageKey = "timer" | "settings" | "history";

// ============ 设置相关类型 ============

export interface Settings {
  /** 专注时间（分钟） */
  focusDuration: number;
  /** 短休息时间（分钟） */
  shortBreakDuration: number;
  /** 长休息时间（分钟） */
  longBreakDuration: number;
  /** 长休息前的轮次数 */
  roundsBeforeLongBreak: number;
  /** 是否在专注结束后自动开始休息 */
  autoStartBreaks: boolean;
  /** 是否在休息结束后自动开始下一轮专注 */
  autoStartFocus: boolean;
  /** 是否启用系统通知 */
  notificationEnabled: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  notificationEnabled: true,
};

// ============ 日志与统计相关类型 ============

export interface FocusLog {
  id: string;
  /** 开始时间（ISO 8601 格式） */
  startTime: string;
  /** 结束时间（ISO 8601 格式） */
  endTime: string;
  /** 专注时长（秒） */
  duration: number;
  /** 是否完成 */
  completed: boolean;
}

export interface LogQueryParams {
  /** 开始日期（YYYY-MM-DD） */
  startDate?: string;
  /** 结束日期（YYYY-MM-DD） */
  endDate?: string;
  /** 分页 - 页码（从 1 开始） */
  page?: number;
  /** 分页 - 每页数量 */
  pageSize?: number;
}

export interface LogQueryResult {
  logs: FocusLog[];
  total: number;
}

export interface Statistics {
  /** 今日专注时长（秒） */
  todayFocusTime: number;
  /** 今日完成轮次 */
  todayCompletedRounds: number;
  /** 本周专注时长（秒） */
  weekFocusTime: number;
  /** 本周完成轮次 */
  weekCompletedRounds: number;
}

// ============ 事件 Payload 类型 ============

export interface PhaseCompletePayload {
  phase: TimerPhase;
  round: number;
}

export interface SessionCompletePayload {
  totalFocusTime: number;
}
