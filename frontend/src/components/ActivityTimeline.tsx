import { useState } from 'react';
import type { FailureWithStatus } from '../types';
import './ActivityTimeline.css';

interface ActivityTimelineProps {
  failures: FailureWithStatus[];
  spookyMode: boolean;
}

function ActivityTimeline({ failures, spookyMode }: ActivityTimelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (failures.length === 0) {
    return (
      <div className="timeline-card">
        <h3 className="card-title">
          <span className="title-icon">⏱️</span>
          {spookyMode ? 'Resurrection Timeline' : 'Activity Timeline'}
          <span className="title-icon">⏱️</span>
        </h3>
        <div className="empty-state">
          {spookyMode ? '🕸️ No resurrections yet...' : '✨ No activity yet'}
        </div>
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    if (spookyMode) {
      switch (status) {
        case 'pending': return '👁️';
        case 'parsing': return '📜';
        case 'fixing': return '🔮';
        case 'pr_created': return '✨';
        case 'resurrected': return '💀';
        case 'failed': return '⚰️';
        default: return '🎃';
      }
    } else {
      switch (status) {
        case 'pending': return '⏳';
        case 'parsing': return '🔍';
        case 'fixing': return '🔧';
        case 'pr_created': return '📝';
        case 'resurrected': return '✅';
        case 'failed': return '❌';
        default: return '📊';
      }
    }
  };

  const getStatusLabel = (status: string) => {
    if (spookyMode) {
      switch (status) {
        case 'pending': return 'Detected';
        case 'parsing': return 'Reading Ancient Scrolls';
        case 'fixing': return 'Casting Spells';
        case 'pr_created': return 'Summoned PR';
        case 'resurrected': return 'Resurrected';
        case 'failed': return 'Cursed';
        default: return status;
      }
    } else {
      return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'var(--green)';
    if (score >= 0.6) return 'var(--orange)';
    return 'var(--red)';
  };

  return (
    <div className="timeline-card">
      <h3 className="card-title">
        <span className="title-icon">⏱️</span>
        {spookyMode ? 'Resurrection Timeline' : 'Activity Timeline'}
        <span className="title-icon">⏱️</span>
      </h3>

      <div className="timeline-container">
        {failures.slice(0, 10).map((failure) => {
          const isExpanded = expandedId === failure.id;
          const hasDetails = failure.parsedFailure || failure.generatedFix || failure.pullRequest;

          return (
            <div 
              key={failure.id} 
              className={`timeline-item ${failure.status} ${isExpanded ? 'expanded' : ''}`}
            >
              <div className="timeline-line" />
              <div className="timeline-dot">
                <span className="dot-icon">{getStatusIcon(failure.status)}</span>
              </div>
              
              <div 
                className="timeline-content"
                onClick={() => hasDetails && setExpandedId(isExpanded ? null : failure.id)}
                style={{ cursor: hasDetails ? 'pointer' : 'default' }}
              >
                <div className="timeline-header">
                  <div className="timeline-title">
                    <span className="repo-name">{failure.repository}</span>
                    <span className="workflow-name">{failure.workflowName}</span>
                  </div>
                  <div className="timeline-meta">
                    <span className="status-badge">{getStatusLabel(failure.status)}</span>
                    <span className="time-ago">{formatTime(failure.failureTime)}</span>
                  </div>
                </div>

                {/* Expandable Details */}
                {isExpanded && hasDetails && (
                  <div className="timeline-details">
                    {/* Parsed Failure Info */}
                    {failure.parsedFailure && (
                      <div className="detail-section">
                        <div className="detail-header">
                          <span className="detail-icon">🔍</span>
                          <span className="detail-title">Failure Analysis</span>
                        </div>
                        <div className="detail-content">
                          <div className="detail-row">
                            <span className="detail-label">Type:</span>
                            <span className="failure-type-badge">
                              {failure.parsedFailure.failureType.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="detail-row">
                            <span className="detail-label">Error:</span>
                            <span className="detail-value">
                              {failure.parsedFailure.errorMessage}
                            </span>
                          </div>
                          {failure.parsedFailure.stackTrace && (
                            <div className="detail-row">
                              <span className="detail-label">Stack:</span>
                              <pre className="stack-trace">
                                {failure.parsedFailure.stackTrace.substring(0, 200)}
                                {failure.parsedFailure.stackTrace.length > 200 && '...'}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Generated Fix Info */}
                    {failure.generatedFix && (
                      <div className="detail-section">
                        <div className="detail-header">
                          <span className="detail-icon">{spookyMode ? '🔮' : '🔧'}</span>
                          <span className="detail-title">Generated Fix</span>
                        </div>
                        <div className="detail-content">
                          <div className="detail-row">
                            <span className="detail-label">Confidence:</span>
                            <div className="confidence-bar">
                              <div 
                                className="confidence-fill"
                                style={{ 
                                  width: `${failure.generatedFix.confidenceScore * 100}%`,
                                  backgroundColor: getConfidenceColor(failure.generatedFix.confidenceScore)
                                }}
                              />
                              <span className="confidence-text">
                                {(failure.generatedFix.confidenceScore * 100).toFixed(0)}%
                              </span>
                            </div>
                          </div>
                          <div className="detail-row">
                            <span className="detail-label">Explanation:</span>
                            <span className="detail-value explanation">
                              {failure.generatedFix.explanation}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Pull Request Info */}
                    {failure.pullRequest && (
                      <div className="detail-section">
                        <div className="detail-header">
                          <span className="detail-icon">📝</span>
                          <span className="detail-title">Pull Request</span>
                        </div>
                        <div className="detail-content">
                          <div className="detail-row">
                            <span className="detail-label">PR #{failure.pullRequest.number}:</span>
                            <a 
                              href={failure.pullRequest.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pr-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {failure.pullRequest.title}
                              <span className="external-icon">↗</span>
                            </a>
                          </div>
                          <div className="detail-row">
                            <span className="detail-label">Branch:</span>
                            <code className="branch-name">{failure.pullRequest.branchName}</code>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Commit Info */}
                    <div className="detail-section">
                      <div className="detail-header">
                        <span className="detail-icon">📌</span>
                        <span className="detail-title">Commit Details</span>
                      </div>
                      <div className="detail-content">
                        <div className="detail-row">
                          <span className="detail-label">SHA:</span>
                          <code className="commit-sha">{failure.commitSha.substring(0, 8)}</code>
                        </div>
                        <div className="detail-row">
                          <span className="detail-label">Run ID:</span>
                          <span className="detail-value">{failure.runId}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {hasDetails && (
                  <div className="expand-hint">
                    {isExpanded ? '▲ Click to collapse' : '▼ Click for details'}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {failures.length > 10 && (
        <div className="timeline-footer">
          Showing 10 of {failures.length} events
        </div>
      )}
    </div>
  );
}

export default ActivityTimeline;
