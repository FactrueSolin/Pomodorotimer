import { useCallback, useEffect, useState } from "react";
import type { FocusLog, LogQueryParams, LogQueryResult, Statistics } from "../types";
import { logsClear, logsGetStatistics, logsQuery } from "../services/tauri";

interface UseLogsResult {
  logs: FocusLog[];
  total: number;
  statistics: Statistics | null;
  loadingLogs: boolean;
  loadingStats: boolean;
  clearing: boolean;
  error: string | null;
  queryParams: LogQueryParams;
  setQueryParams: (partial: Partial<LogQueryParams>) => void;
  reload: () => Promise<void>;
  clear: () => Promise<void>;
}

const DEFAULT_QUERY: LogQueryParams = {
  page: 1,
  pageSize: 20,
};

export function useLogs(): UseLogsResult {
  const [logs, setLogs] = useState<FocusLog[]>([]);
  const [total, setTotal] = useState(0);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queryParams, setQueryParamsState] = useState<LogQueryParams>(DEFAULT_QUERY);

  const fetchLogs = useCallback(async () => {
    setLoadingLogs(true);
    setError(null);
    try {
      const result: LogQueryResult = await logsQuery(queryParams);
      setLogs(result.logs);
      setTotal(result.total);
    } catch (e) {
      setError((e as Error).message ?? "加载日志失败");
    } finally {
      setLoadingLogs(false);
    }
  }, [queryParams]);

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    setError(null);
    try {
      const stats = await logsGetStatistics();
      setStatistics(stats);
    } catch (e) {
      setError((e as Error).message ?? "加载统计数据失败");
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const reload = useCallback(async () => {
    await Promise.all([fetchLogs(), fetchStats()]);
  }, [fetchLogs, fetchStats]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setQueryParams = useCallback((partial: Partial<LogQueryParams>) => {
    setQueryParamsState((prev) => ({ ...prev, ...partial }));
  }, []);

  const clear = useCallback(async () => {
    setClearing(true);
    setError(null);
    try {
      await logsClear();
      await reload();
    } catch (e) {
      setError((e as Error).message ?? "清空日志失败");
    } finally {
      setClearing(false);
    }
  }, [reload]);

  return {
    logs,
    total,
    statistics,
    loadingLogs,
    loadingStats,
    clearing,
    error,
    queryParams,
    setQueryParams,
    reload,
    clear,
  };
}
