import React from "react";
import type { TimerState } from "../../types";

interface PhaseIndicatorProps {
  state: TimerState | null;
}

const PhaseIndicator: React.FC<PhaseIndicatorProps> = ({ state }) => {
  if (!state) {
    return null;
  }

  const { phase, currentRound, totalRounds } = state;

  const phaseLabel =
    phase === "focus" ? "专注阶段" : phase === "shortBreak" ? "短休息" : "长休息";

  return (
    <div className="phase-indicator">
      <span className="phase-indicator__label">{phaseLabel}</span>
      <span className="phase-indicator__round">
        第 {currentRound} 轮 / 共 {totalRounds} 轮
      </span>
    </div>
  );
};

export default PhaseIndicator;
