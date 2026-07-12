import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/apiClient';
import { formatDate, toDateInputValue } from '../lib/format';

export default function Logbook() {
  const queryClient = useQueryClient();
  const bakesQuery = useQuery({ queryKey: ['bakes'], queryFn: api.listBakes });
  const recipesQuery = useQuery({ queryKey: ['recipes'], queryFn: api.listRecipes });
  const startersQuery = useQuery({ queryKey: ['starters'], queryFn: api.listStarters });

  const [showForm, setShowForm] = useState(false);
  const [bakeDate, setBakeDate] = useState(() => toDateInputValue(new Date()));
  const [recipeId, setRecipeId] = useState('');
  const [starterId, setStarterId] = useState('');
  const [rating, setRating] = useState('');
  const [notes, setNotes] = useState('');
  const [crumb, setCrumb] = useState('');
  const [crust, setCrust] = useState('');
  const [rise, setRise] = useState('');

  const recipeName = useMemo(
    () => new Map(recipesQuery.data?.map((r) => [r.id, r.name])),
    [recipesQuery.data],
  );
  const starterName = useMemo(
    () => new Map(startersQuery.data?.map((s) => [s.id, s.name])),
    [startersQuery.data],
  );

  const createMutation = useMutation({
    mutationFn: api.createBake,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bakes'] });
      setShowForm(false);
      setNotes('');
      setCrumb('');
      setCrust('');
      setRise('');
      setRating('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteBake(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bakes'] }),
  });

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      bakeDate: new Date(bakeDate).toISOString(),
      recipeId: recipeId || null,
      starterId: starterId || null,
      rating: rating ? Number(rating) : null,
      notes: notes.trim() || null,
      crumb: crumb.trim() || null,
      crust: crust.trim() || null,
      rise: rise.trim() || null,
    });
  }

  return (
    <>
      <header className="app-header">
        <h1>Logbook</h1>
        <button className="btn-sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : '+ Record'}
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleCreate} className="card">
          <h3>Record a bake</h3>
          <div className="field">
            <label htmlFor="bdate">Date</label>
            <input
              id="bdate"
              type="date"
              value={bakeDate}
              onChange={(e) => setBakeDate(e.target.value)}
              required
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="brecipe">Recipe</label>
              <select id="brecipe" value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
                <option value="">—</option>
                {recipesQuery.data?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="bstarter">Starter</label>
              <select id="bstarter" value={starterId} onChange={(e) => setStarterId(e.target.value)}>
                <option value="">—</option>
                {startersQuery.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="brating">Rating (1–5)</label>
            <select id="brating" value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="">—</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {'★'.repeat(n)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="bnotes">Notes</label>
            <textarea id="bnotes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="bcrumb">Crumb</label>
              <input id="bcrumb" value={crumb} onChange={(e) => setCrumb(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="bcrust">Crust</label>
              <input id="bcrust" value={crust} onChange={(e) => setCrust(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="brise">Rise</label>
              <input id="brise" value={rise} onChange={(e) => setRise(e.target.value)} />
            </div>
          </div>
          {createMutation.isError && (
            <p className="error">{(createMutation.error as ApiError).message}</p>
          )}
          <button type="submit" className="btn-block" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Saving…' : 'Save bake'}
          </button>
        </form>
      )}

      {bakesQuery.isLoading && <p className="muted">Loading…</p>}
      {bakesQuery.isError && <p className="error">{(bakesQuery.error as ApiError).message}</p>}
      {bakesQuery.data && bakesQuery.data.length === 0 && (
        <div className="empty">
          <p>No bakes recorded yet. Log your first loaf!</p>
        </div>
      )}

      <ul className="list-reset stack">
        {bakesQuery.data?.map((bake) => (
          <li key={bake.id} className="card">
            <div className="card-row">
              <strong>{formatDate(bake.bakeDate)}</strong>
              <span>
                {bake.rating ? '★'.repeat(bake.rating) : ''}
                <button
                  className="btn-sm btn-danger"
                  style={{ marginLeft: 'var(--space-2)' }}
                  onClick={() => deleteMutation.mutate(bake.id)}
                >
                  Delete
                </button>
              </span>
            </div>
            <p className="muted" style={{ margin: 'var(--space-1) 0 0' }}>
              {[recipeName.get(bake.recipeId ?? ''), starterName.get(bake.starterId ?? '')]
                .filter(Boolean)
                .join(' · ') || 'No recipe/starter linked'}
              {bake.bakedBy && ` · baked by ${bake.bakedBy}`}
            </p>
            {bake.notes && <p style={{ margin: 'var(--space-2) 0 0' }}>{bake.notes}</p>}
            {(bake.crumb || bake.crust || bake.rise) && (
              <p className="muted" style={{ margin: 'var(--space-1) 0 0' }}>
                {[
                  bake.crumb && `Crumb: ${bake.crumb}`,
                  bake.crust && `Crust: ${bake.crust}`,
                  bake.rise && `Rise: ${bake.rise}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
