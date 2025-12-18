import React from "react";
import type { TimerState } from "../../types";

interface TimerControlsProps {
  state: TimerState | null;
  loading: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSkip: () => void;
}

const TimerControls: React.FC<TimerControlsProps> = ({
  state,
  loading,
  onStart,
  onPause,
  onResume,
  onReset,
  onSkip,
}) => {
  const status = state?.status ?? "idle";
  const isRunning = status === "running";
  const isPaused = status === "paused";

  const handleStartPauseClick = () => {
    if (isRunning) {
      onPause();
    } else if (isPaused) {
      onResume();
    } else {
      onStart();
    }
  };

  const primaryLabel = isRunning ? "暂停" : isPaused ? "继续" : "开始";

  return (
    <div className="timer-controls">
      <button
        type="button"
        className="btn btn-primary"
        onClick={handleStartPauseClick}
        disabled={loading}
      >
        {primaryLabel}
      </button>
      <button
        type="button"
        className="btn"
        onClick={onReset}
        disabled={loading}
      >
        重置
      </button>
      <button
        type="button"
        className="btn"
        onClick={onSkip}
        disabled={loading}
      >
        跳过
      </button>
    </div>
  );
};

export default TimerControls;
