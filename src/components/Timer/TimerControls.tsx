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

  const [actionMessage, setActionMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!actionMessage) return;

    const timer = window.setTimeout(() => {
      setActionMessage(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [actionMessage]);
 
  const handleStartPauseClick = () => {
    if (isRunning) {
      onPause();
      setActionMessage("已暂停");
    } else if (isPaused) {
      onResume();
      setActionMessage("已继续");
    } else {
      onStart();
      setActionMessage("已开始");
    }
  };

  const handleResetClick = () => {
    onReset();
    setActionMessage("已重置");
  };

  const handleSkipClick = () => {
    onSkip();
    setActionMessage("已跳过");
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
        onClick={handleResetClick}
        disabled={loading}
      >
        重置
      </button>
      <button
        type="button"
        className="btn"
        onClick={handleSkipClick}
        disabled={loading}
      >
        跳过
      </button>
      {actionMessage && (
        <div
          className="timer-controls__feedback"
          style={{ marginTop: 8, fontSize: 14 }}
        >
          {actionMessage}
        </div>
      )}
    </div>
  );
};

export default TimerControls;
