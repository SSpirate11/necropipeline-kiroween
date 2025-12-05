import type { LeaderboardEntry } from '../types';
import './Leaderboard.css';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  spookyMode: boolean;
}

function Leaderboard({ entries, spookyMode }: LeaderboardProps) {
  const getBadgeIcon = (badge: string) => {
    if (spookyMode) {
      if (badge.includes('Master Necromancer')) return '🧙‍♂️';
      if (badge.includes('Graveyard Keeper')) return '⚰️';
      if (badge.includes('Spirit Summoner')) return '👻';
      if (badge.includes('Dark Apprentice')) return '🔮';
      return '💀';
    } else {
      if (badge.includes('Master')) return '🏆';
      if (badge.includes('Keeper')) return '⭐';
      if (badge.includes('Summoner')) return '🌟';
      if (badge.includes('Apprentice')) return '📌';
      return '🎯';
    }
  };

  const getRankIcon = (index: number) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return spookyMode ? '💀' : '📍';
  };

  return (
    <div className="leaderboard-card">
      <h3 className="card-title">
        <span className="title-icon">🏆</span>
        {spookyMode ? 'Most Haunted Repos' : 'Top Repositories'}
        <span className="title-icon">🏆</span>
      </h3>

      {entries.length === 0 ? (
        <div className="empty-leaderboard">
          <div className="ghost-icon">{spookyMode ? '👻' : '📊'}</div>
          <p>{spookyMode ? 'No resurrections yet...' : 'No fixes yet...'}</p>
        </div>
      ) : (
        <div className="repo-grid">
          {entries.map((entry, index) => (
            <div key={entry.repository} className={`repo-tile rank-${index + 1}`}>
              <div className="tile-header">
                <div className="rank-badge">{getRankIcon(index)}</div>
                <div className="badge-icon">{getBadgeIcon(entry.badge)}</div>
              </div>
              
              <div className="tile-content">
                <div className="repo-name">{entry.repository}</div>
                <div className="repo-badge">{entry.badge}</div>
              </div>

              <div className="tile-stats">
                <div className="tile-stat">
                  <div className="tile-stat-value">{entry.resurrections}</div>
                  <div className="tile-stat-label">{spookyMode ? 'resurrections' : 'fixes'}</div>
                </div>
                <div className="tile-stat">
                  <div className="tile-stat-value success-rate">
                    {(entry.successRate * 100).toFixed(0)}%
                  </div>
                  <div className="tile-stat-label">success</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Leaderboard;
