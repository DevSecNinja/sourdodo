import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/apiClient';
import StarterCard from '../components/StarterCard';

export default function Starters() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [flourType, setFlourType] = useState('');
  const [interval, setInterval] = useState('1440');
  const [showForm, setShowForm] = useState(false);

  const startersQuery = useQuery({ queryKey: ['starters'], queryFn: api.listStarters });

  const createMutation = useMutation({
    mutationFn: api.createStarter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['starters'] });
      setName('');
      setFlourType('');
      setInterval('1440');
      setShowForm(false);
    },
  });

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      name: name.trim(),
      flourType: flourType.trim(),
      createdAt: new Date().toISOString(),
      feedingIntervalMinutes: Number(interval) || 1440,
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
