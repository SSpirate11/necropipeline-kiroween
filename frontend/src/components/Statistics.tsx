import type { Statistics as StatsType } from '../types';
import './Statistics.css';

interface StatisticsProps {
  statistics: StatsType | null;
  spookyMode: boolean;
}

function Statistics({ statistics, spookyMode }: StatisticsProps) {
  if (!statistics) {
    return (
      <div className="statistics-card">
        <h3 className="card-title">
          {spookyMode ? '📊 Dark Statistics' : '📊 Statistics'}
        </h3>
        <div className="loading-stats">Loading...</div>
      </div>
    );
  }

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    }
    return `${seconds}s`;
  };

  return (
    <div className="statistics-card">
      <h3 className="card-title">
        <span className="title-icon">📊</span>
        {spookyMode ? 'Dark Statistics' : 'Statistics'}
        <span className="title-icon">📊</span>
      </h3>
      
      <div className="stats-grid">
        <div className="stat-item">
          <div className="stat-icon">{spookyMode ? '💀' : '❌'}</div>
          <div className="stat-value">{statistics.totalFailures}</div>
          <div className="stat-label">Total Failures</div>
        </div>

        <div className="stat-item success">
          <div className="stat-icon">{spookyMode ? '✨' : '✅'}</div>
          <div className="stat-value">{statistics.totalResurrections}</div>
          <div className="stat-label">{spookyMode ? 'Resurrections' : 'Fixed'}</div>
        </div>

        <div className="stat-item">
          <div className="stat-icon">🎯</div>
          <div className="stat-value">{(statistics.successRate * 100).toFixed(1)}%</div>
          <div className="stat-label">Success Rate</div>
        </div>

        <div className="stat-item">
          <div className="stat-icon">⏱️</div>
          <div className="stat-value">{formatTime(statistics.averageTimeToFix)}</div>
          <div className="stat-label">Avg Time to Fix</div>
        </div>
      </div>

      <div className="failure-breakdown">
        <h4 className="breakdown-title">Failure Types</h4>
        <div className="breakdown-list">
          {Object.entries(statistics.failureTypeBreakdown).map(([type, count]) => {
            const countNum = count as number;
            return countNum > 0 ? (
              <div key={type} className="breakdown-item">
                <span className="breakdown-type">
                  {type.replace(/_/g, ' ')}
                </span>
                <span className="breakdown-count">{countNum}</span>
              </div>
            ) : null;
          })}
        </div>
      </div>
    </div>
  );
}

export default Statistics;
