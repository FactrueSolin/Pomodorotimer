import { useCallback, useEffect, useState } from "react";
import type {
  TimerState,
  TimerStatus,
  TimerPhase,
  PhaseCompletePayload,
  SessionCompletePayload,
} from "../types";
import {
  listenTimerPhaseComplete,
  listenTimerSessionComplete,
  listenTimerStateUpdate,
  timerGetState,
  timerPause,
  timerReset,
  timerResume,
  timerSkip,
  timerStart,
} from "../services/tauri";

interface UseTimerResult {
  state: TimerState | null;
  loading: boolean;
  error: string | null;
  lastPhaseComplete: PhaseCompletePayload | null;
  lastSessionComplete: SessionCompletePayload | null;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  reset: () => Promise<void>;
  skip: () => Promise<void>;
}

export function useTimer(): UseTimerResult {
  const [state, setState] = useState<TimerState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPhaseComplete, setLastPhaseComplete] =
    useState<PhaseCompletePayload | null>(null);
  const [lastSessionComplete, setLastSessionComplete] =
    useState<SessionCompletePayload | null>(null);

  // 初始化：获取当前计时器状态并订阅事件
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const current = await timerGetState();
        if (!cancelled) {
          setState(current);
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message ?? "无法获取计时器状态");
        }
      }
    })();

    let unlistenState: (() => void) | null = null;
    let unlistenPhase: (() => void) | null = null;
    let unlistenSession: (() => void) | null = null;

    (async () => {
      unlistenState = await listenTimerStateUpdate((nextState) => {
        setState(nextState);
      });
      unlistenPhase = await listenTimerPhaseComplete((payload) => {
        setLastPhaseComplete(payload);
      });
      unlistenSession = await listenTimerSessionComplete((payload) => {
        setLastSessionComplete(payload);
      });
    })();

    return () => {
      cancelled = true;
      if (unlistenState) unlistenState();
      if (unlistenPhase) unlistenPhase();
      if (unlistenSession) unlistenSession();
    };
  }, []);

  const handleAction = useCallback(
    async (action: () => Promise<TimerState>, label: string) => {
      setLoading(true);
      setError(null);
      try {
        const next = await action();
        setState(next);
      } catch (e) {
        setError((e as Error).message ?? `${label} 操作失败`);
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setState],
  );

  const start = useCallback(async () => {
    await handleAction(timerStart, "开始计时");
  }, [handleAction]);

  const pause = useCallback(async () => {
    await handleAction(timerPause, "暂停计时");
  }, [handleAction]);

  const resume = useCallback(async () => {
    await handleAction(timerResume, "恢复计时");
  }, [handleAction]);

  const reset = useCallback(async () => {
    await handleAction(timerReset, "重置计时器");
  }, [handleAction]);

  const skip = useCallback(async () => {
    await handleAction(timerSkip, "跳过阶段");
  }, [handleAction]);

  return {
    state,
    loading,
    error,
    lastPhaseComplete,
    lastSessionComplete,
    start,
    pause,
    resume,
    reset,
    skip,
  };
}

export function getPhaseLabel(phase: TimerPhase): string {
  switch (phase) {
    case "focus":
      return "专注";
    case "shortBreak":
      return "短休息";
    case "longBreak":
      return "长休息";
    default:
      return "";
  }
}

export function isRunning(status: TimerStatus): boolean {
  return status === "running";
}

export function isPaused(status: TimerStatus): boolean {
  return status === "paused";
}
