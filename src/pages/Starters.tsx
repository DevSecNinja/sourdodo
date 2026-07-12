import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/apiClient';
import StarterCard from '../components/StarterCard';
import { STARTER_METHODS, getMethod, formatRatio } from '../core/starterMethods';

export default function Starters() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [flourType, setFlourType] = useState('');
  const [interval, setInterval] = useState('1440');
  const [methodId, setMethodId] = useState('');
  const [showForm, setShowForm] = useState(false);

  const startersQuery = useQuery({ queryKey: ['starters'], queryFn: api.listStarters });

  const createMutation = useMutation({
    mutationFn: api.createStarter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['starters'] });
      setName('');
      setFlourType('');
      setInterval('1440');
      setMethodId('');
      setShowForm(false);
    },
  });

  function handleMethodChange(id: string) {
    setMethodId(id);
    const method = getMethod(id);
    if (method) {
      setFlourType(method.flourType);
      setInterval(String(method.feedingIntervalMinutes));
    }
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      name: name.trim(),
      flourType: flourType.trim(),
      createdAt: new Date().toISOString(),
      feedingIntervalMinutes: Number(interval) || 1440,
      methodId: methodId || null,
    });
  }

  return (
    <>
      <header className="app-header">
        <h1>Starters</h1>
        <button className="btn-sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : '+ New'}
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleCreate} className="card">
          <h3>New starter</h3>
          <div className="field">
            <label htmlFor="method">Follow a method (optional)</label>
            <select
              id="method"
              value={methodId}
              onChange={(e) => handleMethodChange(e.target.value)}
            >
              <option value="">Custom / no method</option>
              {STARTER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({formatRatio(m)})
                </option>
              ))}
            </select>
            {getMethod(methodId) && (
              <p className="muted" style={{ margin: 'var(--space-1) 0 0' }}>
                {getMethod(methodId)!.summary}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="flourType">Flour type</label>
            <input
              id="flourType"
              value={flourType}
              onChange={(e) => setFlourType(e.target.value)}
              placeholder="e.g. rye, AP wheat"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="interval">Feeding interval (minutes)</label>
            <input
              id="interval"
              type="number"
              min="1"
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
            />
          </div>
          {createMutation.isError && (
            <p className="error">{(createMutation.error as ApiError).message}</p>
          )}
          <button type="submit" className="btn-block" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creating…' : 'Create starter'}
          </button>
        </form>
      )}

      {startersQuery.isLoading && <p className="muted">Loading…</p>}
      {startersQuery.isError && (
        <p className="error">{(startersQuery.error as ApiError).message}</p>
      )}

      {startersQuery.data && startersQuery.data.length === 0 && (
        <div className="empty">
          <p>No starters yet. Add your first culture to start tracking feedings.</p>
        </div>
      )}

      <div className="stack">
        {startersQuery.data?.map((starter) => (
          <StarterCard key={starter.id} starter={starter} />
        ))}
      </div>
    </>
  );
}
