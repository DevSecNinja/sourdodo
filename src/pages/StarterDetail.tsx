import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/apiClient';
import FeedingForm from '../components/FeedingForm';
import { formatDateTime, formatDuration } from '../lib/format';
import { getMethod, formatRatio } from '../core/starterMethods';

export default function StarterDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const starterQuery = useQuery({
    queryKey: ['starter', id],
    queryFn: () => api.getStarter(id),
    enabled: Boolean(id),
  });

  const feedingsQuery = useQuery({
    queryKey: ['feedings', id],
    queryFn: () => api.listFeedings(id),
    enabled: Boolean(id),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['starter', id] });
    queryClient.invalidateQueries({ queryKey: ['feedings', id] });
    queryClient.invalidateQueries({ queryKey: ['starters'] });
  }

  const feedMutation = useMutation({
    mutationFn: (data: Parameters<typeof api.createFeeding>[1]) => api.createFeeding(id, data),
    onSuccess: invalidate,
  });

  const deleteFeedingMutation = useMutation({
    mutationFn: (feedingId: string) => api.deleteFeeding(feedingId),
    onSuccess: invalidate,
  });

  const deleteStarterMutation = useMutation({
    mutationFn: () => api.deleteStarter(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['starters'] });
      navigate('/');
    },
  });

  const starter = starterQuery.data;

  return (
    <>
      <Link to="/" className="back-link">
        ← Starters
      </Link>

      {starterQuery.isError && <p className="error">{(starterQuery.error as ApiError).message}</p>}

      {starter && (
        <>
          <header className="app-header">
            <div>
              <h1 style={{ marginBottom: 2 }}>{starter.name}</h1>
              <p className="muted" style={{ margin: 0 }}>
                {starter.flourType} · feeds every {formatDuration(starter.feedingIntervalMinutes)}
              </p>
            </div>
            {starter.isDue ? (
              <span className="badge badge-due">Due</span>
            ) : (
              <span className="badge badge-ok">Fed</span>
            )}
          </header>

          <div className="card">
            <div className="card-row">
              <span className="muted">Last fed</span>
              <strong>{formatDateTime(starter.lastFedAt)}</strong>
            </div>
            <div className="card-row" style={{ marginTop: 'var(--space-2)' }}>
              <span className="muted">Next due</span>
              <strong>{formatDateTime(starter.nextDueAt)}</strong>
            </div>
          </div>

          {(() => {
            const method = getMethod(starter.methodId);
            if (!method) return null;
            return (
              <div className="card">
                <div className="card-row">
                  <strong>Following {method.name}</strong>
                  <span className="badge badge-ok">{formatRatio(method)}</span>
                </div>
                <p className="muted" style={{ margin: 'var(--space-1) 0 var(--space-2)' }}>
                  {method.summary}
                </p>
                <ul className="stack" style={{ margin: 0, paddingLeft: '1.1em' }}>
                  {method.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
                <p style={{ margin: 'var(--space-2) 0 0' }}>
                  <a href={method.url} target="_blank" rel="noopener noreferrer">
                    {method.source} ↗
                  </a>
                </p>
              </div>
            );
          })()}

          <FeedingForm
            onSubmit={(data) => feedMutation.mutate(data)}
            pending={feedMutation.isPending}
            method={getMethod(starter.methodId)}
          />
          {feedMutation.isError && (
            <p className="error">{(feedMutation.error as ApiError).message}</p>
          )}

          <h2 style={{ marginTop: 'var(--space-5)' }}>Feeding history</h2>
          {feedingsQuery.data && feedingsQuery.data.length === 0 && (
            <p className="muted">No feedings logged yet.</p>
          )}
          <ul className="list-reset stack">
            {feedingsQuery.data?.map((feeding) => (
              <li key={feeding.id} className="card">
                <div className="card-row">
                  <strong>{formatDateTime(feeding.fedAt)}</strong>
                  <button
                    className="btn-sm btn-danger"
                    onClick={() => deleteFeedingMutation.mutate(feeding.id)}
                    aria-label="Delete feeding"
                  >
                    Delete
                  </button>
                </div>
                <p className="muted" style={{ margin: 'var(--space-1) 0 0' }}>
                  {feeding.flourGrams} g flour · {feeding.waterGrams} g water
                  {feeding.fedBy && ` · fed by ${feeding.fedBy}`}
                </p>
                {feeding.notes && <p style={{ margin: 'var(--space-2) 0 0' }}>{feeding.notes}</p>}
              </li>
            ))}
          </ul>

          <div style={{ marginTop: 'var(--space-6)' }}>
            <button
              className="btn-danger btn-block"
              onClick={() => {
                if (confirm(`Delete "${starter.name}" and all its feedings?`)) {
                  deleteStarterMutation.mutate();
                }
              }}
            >
              Delete starter
            </button>
          </div>
        </>
      )}
    </>
  );
}
