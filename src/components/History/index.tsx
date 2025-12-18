import React from "react";
import { useLogs } from "../../hooks/useLogs";
import LogList from "./LogList";
import StatisticsCard from "./StatisticsCard";

const HistoryPage: React.FC = () => {
  const {
    logs,
    total,
    statistics,
    loadingLogs,
    loadingStats,
    clearing,
    error,
    clear,
  } = useLogs();

  const handleClear = () => {
    void clear();
  };

  return (
    <div className="page history-page">
      <div className="history-page__header">
        <h2 className="page__title">历史记录</h2>
        <button
          type="button"
          className="btn"
          disabled={clearing}
          onClick={handleClear}
        >
          {clearing ? "清空中..." : "清空全部"}
        </button>
      </div>

      {error && <div className="page-error">{error}</div>}

      <div className="history-page__content">
        <div className="history-page__main">
          <LogList logs={logs} total={total} loading={loadingLogs} />
        </div>
        <div className="history-page__sidebar">
          <StatisticsCard statistics={statistics} loading={loadingStats} />
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;
