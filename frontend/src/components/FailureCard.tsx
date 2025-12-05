import type { FailureWithStatus } from '../types';
import './FailureCard.css';

interface FailureCardProps {
  failure: FailureWithStatus;
  spookyMode: boolean;
}

function FailureCard({ failure, spookyMode }: FailureCardProps) {
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleString();
  };

  const getStatusIcon = (status: string) => {
    if (spookyMode) {
      switch (status) {
        case 'pending': return '⏳';
        case 'parsing': return '🔍';
        case 'fixing': return '🔮';
        case 'pr_created': return '📝';
        case 'resurrected': return '✨';
        case 'failed': return '👻';
        default: return '❓';
      }
    } else {
      switch (status) {
        case 'pending': return '⏳';
        case 'parsing': return '🔍';
        case 'fixing': return '🔧';
        case 'pr_created': return '📝';
        case 'resurrected': return '✅';
        case 'failed': return '❌';
        default: return '❓';
      }
    }
  };

  const getFailureTypeLabel = (type: string) => {
    return type.replace(/_/g, ' ').toUpperCase();
  };

  const isResurrected = failure.status === 'resurrected';
  const isFailed = failure.status === 'failed';
  const isFixing = failure.status === 'fixing';

  return (
    <div className={`failure-card ${isResurrected ? 'resurrected' : ''} ${isFailed ? 'failed' : ''}`}>
      {isFixing && spookyMode && <div className="spell-effect"></div>}
      
      <div className="failure-header">
        <div>
          <div className="failure-title">
            {isResurrected && spookyMode && <span className="tombstone-icon">⚰️</span>}
            {isFailed && spookyMode && <span className="ghost-icon">👻</span>}
            {failure.repository}
          </div>
          <div className="failure-repo">
            {failure.parsedFailure && (
              <span className="failure-type-chip">
                {getFailureTypeLabel(failure.parsedFailure.failureType)}
              </span>
            )}
          </div>
        </div>
        <div className="status-badge-container">
          <span className={`status-badge ${failure.status}`}>
            {getStatusIcon(failure.status)} {failure.status}
          </span>
        </div>
      </div>

      <div className="failure-details">
        {failure.parsedFailure && (
          <div className="failure-error">
            <strong>Error:</strong> {failure.parsedFailure.errorMessage}
          </div>
        )}

        {failure.generatedFix && (
          <div className="fix-explanation">
            <div className="explanation-title">
              {spookyMode ? '🔮 AI Analysis' : '🤖 AI Analysis'}
            </div>
            <div className="explanation-content">
              <p className="explanation-text">{failure.generatedFix.explanation}</p>
            </div>
            <span className="confidence-score">
              ⚡ Confidence: {(failure.generatedFix.confidenceScore * 100).toFixed(0)}%
            </span>
          </div>
        )}

        {failure.pullRequest && (
          <div className="pr-info">
            <a 
              href={failure.pullRequest.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="pr-link"
            >
              🔗 {spookyMode ? `View Resurrection PR #${failure.pullRequest.number}` : `View Fix PR #${failure.pullRequest.number}`}
            </a>
          </div>
        )}

        <div className="failure-time">
          ⏰ Failed: {formatTime(failure.failureTime)}
          {failure.resurrectionTime && (
            <span className="resurrection-time">
              {' '}| {spookyMode ? '✨ Resurrected:' : '✅ Fixed:'} {formatTime(failure.resurrectionTime)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default FailureCard;
