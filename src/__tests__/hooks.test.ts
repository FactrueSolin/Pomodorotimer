import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor, act } from "@testing-library/react";

import { useTimer } from "../hooks/useTimer";
import { useSettings } from "../hooks/useSettings";
import { useLogs } from "../hooks/useLogs";
import type {
  TimerState,
  Settings,
  LogQueryParams,
  LogQueryResult,
  Statistics,
} from "../types";

const baseTimerState: TimerState = {
  phase: "focus",
  status: "idle",
  remainingSeconds: 1500,
  totalSeconds: 1500,
  currentRound: 1,
  totalRounds: 4,
};

const remoteSettings: Settings = {
  focusDuration: 30,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  notificationEnabled: true,
};

const logsResult: LogQueryResult = {
  logs: [
    {
      id: "1",
      startTime: "2024-01-01T00:00:00Z",
      endTime: "2024-01-01T00:25:00Z",
      duration: 1500,
      completed: true,
    },
  ],
  total: 1,
};

const statistics: Statistics = {
  todayFocusTime: 1500,
  todayCompletedRounds: 1,
  weekFocusTime: 3000,
  weekCompletedRounds: 2,
};

const {
  timerStartMock,
  timerPauseMock,
  timerResumeMock,
  timerResetMock,
  timerSkipMock,
  timerGetStateMock,
  settingsGetMock,
  settingsSaveMock,
  logsQueryMock,
  logsClearMock,
  logsGetStatisticsMock,
} = vi.hoisted(() => {
  return {
    timerStartMock: vi.fn<() => Promise<TimerState>>(),
    timerPauseMock: vi.fn<() => Promise<TimerState>>(),
    timerResumeMock: vi.fn<() => Promise<TimerState>>(),
    timerResetMock: vi.fn<() => Promise<TimerState>>(),
    timerSkipMock: vi.fn<() => Promise<TimerState>>(),
    timerGetStateMock: vi.fn<() => Promise<TimerState>>(),
    settingsGetMock: vi.fn<() => Promise<Settings>>(),
    settingsSaveMock: vi.fn<(settings: Settings) => Promise<void>>(),
    logsQueryMock: vi.fn<(params: LogQueryParams) => Promise<LogQueryResult>>(),
    logsClearMock: vi.fn<() => Promise<void>>(),
    logsGetStatisticsMock: vi.fn<() => Promise<Statistics>>(),
  };
});

vi.mock("../services/tauri", () => {
  return {
    timerStart: timerStartMock,
    timerPause: timerPauseMock,
    timerResume: timerResumeMock,
    timerReset: timerResetMock,
    timerSkip: timerSkipMock,
    timerGetState: timerGetStateMock,
    settingsGet: settingsGetMock,
    settingsSave: settingsSaveMock,
    logsQuery: logsQueryMock,
    logsClear: logsClearMock,
    logsGetStatistics: logsGetStatisticsMock,
    listenTimerStateUpdate: vi.fn(async () => () => {}),
    listenTimerPhaseComplete: vi.fn(async () => () => {}),
    listenTimerSessionComplete: vi.fn(async () => () => {}),
  };
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useTimer hook", () => {
  function TimerHookTester() {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    (globalThis as any).timerHook = useTimer();
    return null;
  }

  it("loads initial state and handles start action", async () => {
    timerGetStateMock.mockResolvedValueOnce(baseTimerState);
    timerStartMock.mockResolvedValueOnce({
      ...baseTimerState,
      status: "running",
    });

    render(React.createElement(TimerHookTester));

    await waitFor(() => {
      const hook = (globalThis as any).timerHook as ReturnType<typeof useTimer>;
      expect(hook.state).not.toBeNull();
      expect(hook.state?.status).toBe("idle");
    });

    await act(async () => {
      const hook = (globalThis as any).timerHook as ReturnType<typeof useTimer>;
      await hook.start();
    });

    expect(timerStartMock).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      const hook = (globalThis as any).timerHook as ReturnType<typeof useTimer>;
      expect(hook.state?.status).toBe("running");
    });
  });
});

describe("useSettings hook", () => {
  function SettingsHookTester() {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    (globalThis as any).settingsHook = useSettings();
    return null;
  }

  it("loads remote settings and saves", async () => {
    settingsGetMock.mockResolvedValueOnce(remoteSettings);
    settingsSaveMock.mockResolvedValueOnce(undefined);

    render(React.createElement(SettingsHookTester));

    await waitFor(() => {
      const hook = (globalThis as any).settingsHook as ReturnType<
        typeof useSettings
      >;
      expect(hook.settings.focusDuration).toBe(30);
    });

    act(() => {
      const hook = (globalThis as any).settingsHook as ReturnType<
        typeof useSettings
      >;
      hook.updateLocal({ focusDuration: 35 });
    });

    await waitFor(() => {
      const hook = (globalThis as any).settingsHook as ReturnType<
        typeof useSettings
      >;
      expect(hook.settings.focusDuration).toBe(35);
    });

    await act(async () => {
      const hook = (globalThis as any).settingsHook as ReturnType<
        typeof useSettings
      >;
      await hook.save();
    });

    expect(settingsSaveMock).toHaveBeenCalledTimes(1);
    const savedSettings = settingsSaveMock.mock.calls[0]?.[0] as Settings;
    expect(savedSettings.focusDuration).toBe(35);
  });
});

describe("useLogs hook", () => {
  function LogsHookTester() {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    (globalThis as any).logsHook = useLogs();
    return null;
  }

  it("loads logs and statistics, supports pagination and clear", async () => {
    logsQueryMock.mockResolvedValue(logsResult);
    logsGetStatisticsMock.mockResolvedValue(statistics);
    logsClearMock.mockResolvedValue(undefined);

    render(React.createElement(LogsHookTester));

    await waitFor(() => {
      const hook = (globalThis as any).logsHook as ReturnType<typeof useLogs>;
      expect(hook.logs.length).toBe(1);
      expect(hook.total).toBe(1);
      expect(hook.statistics?.todayFocusTime).toBe(1500);
    });

    act(() => {
      const hook = (globalThis as any).logsHook as ReturnType<typeof useLogs>;
      hook.setQueryParams({ page: 2 });
    });

    await act(async () => {
      const hook = (globalThis as any).logsHook as ReturnType<typeof useLogs>;
      await hook.reload();
    });

    expect(logsQueryMock).toHaveBeenCalled();
    const lastCall =
      logsQueryMock.mock.calls[logsQueryMock.mock.calls.length - 1];
    const paramsAfter = (lastCall?.[0] || {}) as LogQueryParams;
    expect(paramsAfter.page).toBe(2);

    await act(async () => {
      const hook = (globalThis as any).logsHook as ReturnType<typeof useLogs>;
      await hook.clear();
    });

    expect(logsClearMock).toHaveBeenCalledTimes(1);
  });
});
