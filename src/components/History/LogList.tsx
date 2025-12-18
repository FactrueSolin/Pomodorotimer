import React from "react";
import type { FocusLog } from "../../types";

interface LogListProps {
  logs: FocusLog[];
  total: number;
  loading: boolean;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return minutes > 0 ? `${minutes} 分钟` : `${seconds} 秒`;
}

const LogList: React.FC<LogListProps> = ({ logs, total, loading }) => {
  return (
    <div className="log-list">
      <div className="log-list__header">
        <span>历史记录（共 {total} 条）</span>
      </div>
      {loading && <div className="log-list__hint">加载中...</div>}
      {logs.length === 0 && !loading ? (
        <div className="log-list__empty">暂无历史记录</div>
      ) : (
        <ul className="log-list__items">
          {logs.map((log) => (
            <li key={log.id} className="log-list__item">
              <div className="log-list__title">
                {formatDateTime(log.startTime)}
              </div>
              <div className="log-list__meta">
                <span>{formatDuration(log.duration)}</span>
                <span>{log.completed ? "已完成" : "未完成"}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LogList;
