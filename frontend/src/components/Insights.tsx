import type { Statistics } from '../types';
import './Insights.css';

interface InsightsProps {
  statistics: Statistics | null;
  spookyMode: boolean;
}

interface PieSlice {
  label: string;
  value: number;
  percentage: number;
  color: string;
  startAngle: number;
  endAngle: number;
}

const FAILURE_TYPE_COLORS: Record<string, string> = {
  test_failure: '#ef4444',
  dependency_error: '#f97316',
  syntax_error: '#f59e0b',
  lint_error: '#eab308',
  timeout: '#a855f7',
  env_variable_missing: '#ec4899',
  unknown: '#6b7280',
};

const FAILURE_TYPE_LABELS: Record<string, string> = {
  test_failure: 'Test Failures',
  dependency_error: 'Dependencies',
  syntax_error: 'Syntax Errors',
  lint_error: 'Lint Errors',
  timeout: 'Timeouts',
  env_variable_missing: 'Env Variables',
  unknown: 'Unknown',
};

function Insights({ statistics, spookyMode }: InsightsProps) {
  if (!statistics || !statistics.failureTypeBreakdown) {
    return (
      <div className="insights-card">
        <h3 className="card-title">
          <span className="title-icon">📊</span>
          {spookyMode ? 'Dark Insights' : 'Insights'}
          <span className="title-icon">📊</span>
        </h3>
        <div className="empty-state">
          {spookyMode ? '🔮 No visions to show...' : '📊 No data available'}
        </div>
      </div>
    );
  }

  // Calculate pie chart data
  const breakdown = statistics.failureTypeBreakdown;
  const total = Object.values(breakdown).reduce((sum, count) => sum + count, 0);
  
  if (total === 0) {
    return (
      <div className="insights-card">
        <h3 className="card-title">
          <span className="title-icon">📊</span>
          {spookyMode ? 'Dark Insights' : 'Insights'}
          <span className="title-icon">📊</span>
        </h3>
        <div className="empty-state">
          {spookyMode ? '🔮 No failures summoned yet...' : '✨ All pipelines healthy!'}
        </div>
      </div>
    );
  }

  let currentAngle = 0;
  const slices: PieSlice[] = Object.entries(breakdown)
    .filter(([_, count]) => count > 0)
    .map(([type, count]) => {
      const percentage = (count / total) * 100;
      const sweepAngle = (percentage / 100) * 360;
      const slice: PieSlice = {
        label: FAILURE_TYPE_LABELS[type] || type,
        value: count,
        percentage,
        color: FAILURE_TYPE_COLORS[type] || '#6b7280',
        startAngle: currentAngle,
        endAngle: currentAngle + sweepAngle,
      };
      currentAngle += sweepAngle;
      return slice;
    })
    .sort((a, b) => b.value - a.value);

  // Create SVG pie chart path
  const createPiePath = (slice: PieSlice): string => {
    const centerX = 100;
    const centerY = 100;
    const radius = 80;
    
    const startAngleRad = (slice.startAngle - 90) * (Math.PI / 180);
    const endAngleRad = (slice.endAngle - 90) * (Math.PI / 180);
    
    const x1 = centerX + radius * Math.cos(startAngleRad);
    const y1 = centerY + radius * Math.sin(startAngleRad);
    const x2 = centerX + radius * Math.cos(endAngleRad);
    const y2 = centerY + radius * Math.sin(endAngleRad);
    
    const largeArcFlag = slice.endAngle - slice.startAngle > 180 ? 1 : 0;
    
    return `
      M ${centerX} ${centerY}
      L ${x1} ${y1}
      A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}
      Z
    `;
  };

  return (
    <div className="insights-card">
      <h3 className="card-title">
        <span className="title-icon">📊</span>
        {spookyMode ? 'Dark Insights' : 'Failure Insights'}
        <span className="title-icon">📊</span>
      </h3>

      <div className="insights-content">
        <div className="pie-chart-container">
          <svg viewBox="0 0 200 200" className="pie-chart">
            {slices.map((slice, index) => (
              <g key={index} className="pie-slice">
                <path
                  d={createPiePath(slice)}
                  fill={slice.color}
                  opacity={spookyMode ? 0.8 : 0.9}
                  className="slice-path"
                />
              </g>
            ))}
            {/* Center circle for donut effect */}
            <circle
              cx="100"
              cy="100"
              r="40"
              fill={spookyMode ? '#12121a' : '#1a1a28'}
              className="center-hole"
            />
            <text
              x="100"
              y="95"
              textAnchor="middle"
              className="center-text"
              fill={spookyMode ? '#a855f7' : '#f5f5f7'}
            >
              {total}
            </text>
            <text
              x="100"
              y="110"
              textAnchor="middle"
              className="center-label"
              fill={spookyMode ? '#9ca3af' : '#9ca3af'}
            >
              Total
            </text>
          </svg>
        </div>

        <div className="legend">
          {slices.map((slice, index) => (
            <div key={index} className="legend-item">
              <div 
                className="legend-color" 
                style={{ backgroundColor: slice.color }}
              />
              <div className="legend-label">
                <span className="legend-name">{slice.label}</span>
                <span className="legend-value">
                  {slice.value} ({slice.percentage.toFixed(1)}%)
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="insights-stats">
          <div className="insight-stat">
            <div className="insight-icon">{spookyMode ? '⚡' : '🎯'}</div>
            <div className="insight-content">
              <div className="insight-label">Success Rate</div>
              <div className="insight-value">{statistics.successRate.toFixed(1)}%</div>
            </div>
          </div>
          <div className="insight-stat">
            <div className="insight-icon">{spookyMode ? '⏱️' : '⏰'}</div>
            <div className="insight-content">
              <div className="insight-label">Avg Fix Time</div>
              <div className="insight-value">
                {statistics.averageTimeToFix > 0 
                  ? `${Math.round(statistics.averageTimeToFix / 1000)}s` 
                  : 'N/A'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Insights;
