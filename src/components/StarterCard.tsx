import { Link } from 'react-router-dom';
import type { StarterWithStatusDTO } from '../core/types';
import { formatDateTime, formatDuration } from '../lib/format';
import { getMethod } from '../core/starterMethods';

interface Props {
  starter: StarterWithStatusDTO;
}

export default function StarterCard({ starter }: Props) {
  const method = getMethod(starter.methodId);
  return (
    <Link to={`/starters/${starter.id}`} className="card" style={{ display: 'block' }}>
      <div className="card-row">
        <div>
          <h3 style={{ margin: 0 }}>{starter.name}</h3>
          <p className="muted" style={{ margin: '2px 0 0' }}>
            {starter.flourType}
            {method && ` · ${method.name}`}
          </p>
        </div>
        {starter.isDue ? (
          <span className="badge badge-due">Due to feed</span>
        ) : (
          <span className="badge badge-ok">Fed</span>
        )}
      </div>
      <p className="muted" style={{ margin: 'var(--space-2) 0 0' }}>
        {starter.lastFedAt
          ? `Last fed ${formatDuration(starter.minutesSinceLastFeeding)} ago · ` +
            `next due ${formatDateTime(starter.nextDueAt)}`
          : 'Never fed yet'}
      </p>
    </Link>
  );
}
