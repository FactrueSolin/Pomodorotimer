import React from "react";
import type { TimerPhase, TimerState } from "../../types";

interface TimerDisplayProps {
  state: TimerState | null;
  loading: boolean;
}

function formatTime(seconds?: number): string {
  if (seconds === undefined || seconds === null) {
    return "--:--";
  }
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s
    .toString()
    .padStart(2, "0")}`;
}

function getPhaseLabel(phase?: TimerPhase): string {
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

function getPhaseClass(phase?: TimerPhase): string {
  switch (phase) {
    case "focus":
      return "timer-display--focus";
    case "shortBreak":
      return "timer-display--short";
    case "longBreak":
      return "timer-display--long";
    default:
      return "";
  }
}

const TimerDisplay: React.FC<TimerDisplayProps> = ({ state, loading }) => {
  const remaining = state?.remainingSeconds;
  const total = state?.totalSeconds ?? 1;
  const progress = remaining !== undefined ? 1 - remaining / total : 0;
  const phase = state?.phase;

  return (
    <div className={`timer-display ${getPhaseClass(phase)}`}>
      <div className="timer-display__inner">
        <div className="timer-display__time">{formatTime(remaining)}</div>
        <div className="timer-display__phase">{getPhaseLabel(phase)}</div>
        <div className="timer-display__progress-bar">
          <div
            className="timer-display__progress-fill"
            style={{ width: `${Math.min(Math.max(progress, 0), 1) * 100}%` }}
          />
        </div>
        {loading && <div className="timer-display__hint">同步中...</div>}
      </div>
    </div>
  );
};

export default TimerDisplay;
