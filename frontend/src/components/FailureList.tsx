import type { FailureWithStatus } from '../types';
import FailureCard from './FailureCard';

interface FailureListProps {
  failures: FailureWithStatus[];
  spookyMode: boolean;
}

function FailureList({ failures, spookyMode }: FailureListProps) {
  if (failures.length === 0) {
    return (
      <div className="empty-state">
        <div className="ghost-icon">{spookyMode ? '👻' : '✅'}</div>
        <p>{spookyMode ? 'No pipelines have failed... yet.' : 'All pipelines are healthy!'}</p>
        <p className="empty-subtitle">
          {spookyMode ? 'The graveyard is empty tonight.' : 'No failures detected.'}
        </p>
      </div>
    );
  }

  return (
    <div className="failure-list">
      {failures.map((failure) => (
        <FailureCard key={failure.id} failure={failure} spookyMode={spookyMode} />
      ))}
    </div>
  );
}

export default FailureList;
