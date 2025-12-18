import React from "react";
import type { Statistics } from "../../types";

interface StatisticsCardProps {
  statistics: Statistics | null;
  loading: boolean;
}

function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return `${minutes} 分钟`;
}

const StatisticsCard: React.FC<StatisticsCardProps> = ({ statistics, loading }) => {
  return (
    <div className="statistics-card">
      <h3 className="statistics-card__title">统计</h3>
      {loading && <div className="statistics-card__hint">加载中...</div>}
      {!statistics && !loading ? (
        <div className="statistics-card__empty">暂无统计数据</div>
      ) : null}
      {statistics && (
        <div className="statistics-card__grid">
          <div className="statistics-card__item">
            <div className="statistics-card__label">今日专注</div>
            <div className="statistics-card__value">
              {formatMinutes(statistics.todayFocusTime)} / {statistics.todayCompletedRounds} 轮
            </div>
          </div>
          <div className="statistics-card__item">
            <div className="statistics-card__label">本周专注</div>
            <div className="statistics-card__value">
              {formatMinutes(statistics.weekFocusTime)} / {statistics.weekCompletedRounds} 轮
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatisticsCard;
