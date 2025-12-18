import { describe, it, expect } from "vitest";
import {
  DEFAULT_SETTINGS,
  type Settings,
  type TimerState,
} from "../types";

describe("types definitions", () => {
  it("DEFAULT_SETTINGS matches expected values", () => {
    const expected: Settings = {
      focusDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      roundsBeforeLongBreak: 4,
      autoStartBreaks: true,
      autoStartFocus: false,
      notificationEnabled: true,
    };

    expect(DEFAULT_SETTINGS).toEqual(expected);
  });

  it("TimerState shape is consistent", () => {
    const sample: TimerState = {
      phase: "focus",
      status: "idle",
      remainingSeconds: 1500,
      totalSeconds: 1500,
      currentRound: 1,
      totalRounds: 4,
    };

    expect(sample.phase).toBeTypeOf("string");
    expect(sample.status).toBe("idle");
    expect(sample.remainingSeconds).toBe(1500);
    expect(sample.totalSeconds).toBe(1500);
    expect(sample.currentRound).toBe(1);
    expect(sample.totalRounds).toBe(4);
  });
});
