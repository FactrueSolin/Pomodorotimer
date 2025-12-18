import React from "react";
import { useTimer } from "../../hooks/useTimer";
import TimerDisplay from "./TimerDisplay";
import TimerControls from "./TimerControls";
import PhaseIndicator from "./PhaseIndicator";

const Timer: React.FC = () => {
  const { state, loading, error, start, pause, resume, reset, skip } = useTimer();

  const handleStart = () => {
    void start();
  };

  const handlePause = () => {
    void pause();
  };

  const handleResume = () => {
    void resume();
  };

  const handleReset = () => {
    void reset();
  };

  const handleSkip = () => {
    void skip();
  };

  return (
    <div className="timer-page">
      <TimerDisplay state={state} loading={loading} />
      <PhaseIndicator state={state} />
      <TimerControls
        state={state}
        loading={loading}
        onStart={handleStart}
        onPause={handlePause}
        onResume={handleResume}
        onReset={handleReset}
        onSkip={handleSkip}
      />
      {error && <div className="page-error">{error}</div>}
    </div>
  );
};

export default Timer;
