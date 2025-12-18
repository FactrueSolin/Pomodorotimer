import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import TimerDisplay from "../components/Timer/TimerDisplay";
import TimerControls from "../components/Timer/TimerControls";
import SettingsForm from "../components/Settings/SettingsForm";
import type { Settings, TimerState } from "../types";

const baseState: TimerState = {
  phase: "focus",
  status: "idle",
  remainingSeconds: 1500,
  totalSeconds: 1500,
  currentRound: 1,
  totalRounds: 4,
};

const baseSettings: Settings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  notificationEnabled: true,
};

describe("TimerDisplay component", () => {
  it("renders formatted time and phase label", () => {
    render(<TimerDisplay state={baseState} loading={false} />);

    expect(screen.getByText("25:00")).toBeInTheDocument();
    expect(screen.getByText("专注")).toBeInTheDocument();
  });

  it("shows placeholder when state is null", () => {
    render(<TimerDisplay state={null} loading={false} />);

    expect(screen.getByText("--:--")).toBeInTheDocument();
  });
});

describe("TimerControls component", () => {
  it("shows correct primary button label based on status", () => {
    const noop = () => {};

    const { rerender } = render(
      <TimerControls
        state={{ ...baseState, status: "idle" }}
        loading={false}
        onStart={noop}
        onPause={noop}
        onResume={noop}
        onReset={noop}
        onSkip={noop}
      />,
    );

    expect(screen.getByRole("button", { name: "开始" })).toBeInTheDocument();

    rerender(
      <TimerControls
        state={{ ...baseState, status: "running" }}
        loading={false}
        onStart={noop}
        onPause={noop}
        onResume={noop}
        onReset={noop}
        onSkip={noop}
      />,
    );
    expect(screen.getByRole("button", { name: "暂停" })).toBeInTheDocument();

    rerender(
      <TimerControls
        state={{ ...baseState, status: "paused" }}
        loading={false}
        onStart={noop}
        onPause={noop}
        onResume={noop}
        onReset={noop}
        onSkip={noop}
      />,
    );
    expect(screen.getByRole("button", { name: "继续" })).toBeInTheDocument();
  });

  it("calls callbacks when buttons are clicked", () => {
    const onStart = vi.fn();
    const onPause = vi.fn();
    const onResume = vi.fn();
    const onReset = vi.fn();
    const onSkip = vi.fn();

    const { rerender } = render(
      <TimerControls
        state={{ ...baseState, status: "idle" }}
        loading={false}
        onStart={onStart}
        onPause={onPause}
        onResume={onResume}
        onReset={onReset}
        onSkip={onSkip}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "开始" }));
    expect(onStart).toHaveBeenCalledTimes(1);

    rerender(
      <TimerControls
        state={{ ...baseState, status: "running" }}
        loading={false}
        onStart={onStart}
        onPause={onPause}
        onResume={onResume}
        onReset={onReset}
        onSkip={onSkip}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "暂停" }));
    expect(onPause).toHaveBeenCalledTimes(1);

    rerender(
      <TimerControls
        state={{ ...baseState, status: "paused" }}
        loading={false}
        onStart={onStart}
        onPause={onPause}
        onResume={onResume}
        onReset={onReset}
        onSkip={onSkip}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    expect(onResume).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "重置" }));
    expect(onReset).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "跳过" }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });
});

describe("SettingsForm component", () => {
  it("updates numeric and boolean fields and submits", () => {
    const handleChange = vi.fn();
    const handleSave = vi.fn();

    render(
      <SettingsForm
        settings={baseSettings}
        loading={false}
        saving={false}
        error={null}
        onChange={handleChange}
        onSave={handleSave}
      />,
    );

    const focusInput = screen.getByLabelText("专注时间（分钟）") as HTMLInputElement;
    fireEvent.change(focusInput, { target: { value: "30" } });
    expect(handleChange).toHaveBeenCalledWith({ focusDuration: 30 });

    const autoBreaksCheckbox = screen.getByLabelText(
      "专注结束后自动开始休息",
    ) as HTMLInputElement;
    fireEvent.click(autoBreaksCheckbox);
    expect(handleChange).toHaveBeenCalledWith({ autoStartBreaks: !baseSettings.autoStartBreaks });

    const form = focusInput.closest("form");
    if (!form) throw new Error("form not found");
    fireEvent.submit(form);
    expect(handleSave).toHaveBeenCalledTimes(1);
  });
});
