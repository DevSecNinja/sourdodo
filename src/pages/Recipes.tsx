import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/apiClient';
import {
  calculateRecipe,
  type CalcBasis,
  type RecipeCalculation,
  type RecipeFormula,
} from '../core/hydration';
import type { IngredientKind, RecipeDTO, RecipeIngredientInputDTO } from '../core/types';

const KINDS: IngredientKind[] = ['flour', 'water', 'salt', 'levain', 'other'];

const emptyIngredient = (sortOrder: number): RecipeIngredientInputDTO => ({
  name: '',
  kind: 'flour',
  bakerPercent: 0,
  sortOrder,
});

const defaultIngredients: RecipeIngredientInputDTO[] = [
  { name: 'Bread flour', kind: 'flour', bakerPercent: 100, sortOrder: 0 },
  { name: 'Water', kind: 'water', bakerPercent: 70, sortOrder: 1 },
  { name: 'Salt', kind: 'salt', bakerPercent: 2, sortOrder: 2 },
  { name: 'Levain', kind: 'levain', bakerPercent: 20, sortOrder: 3 },
];

export default function Recipes() {
  const queryClient = useQueryClient();
  const recipesQuery = useQuery({ queryKey: ['recipes'], queryFn: api.listRecipes });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [levainHydration, setLevainHydration] = useState('100');
  const [ingredients, setIngredients] = useState<RecipeIngredientInputDTO[]>(defaultIngredients);

  const createMutation = useMutation({
    mutationFn: api.createRecipe,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      setShowForm(false);
      setName('');
      setIngredients(defaultIngredients);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteRecipe(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  });

  function updateIngredient(index: number, patch: Partial<RecipeIngredientInputDTO>) {
    setIngredients((prev) => prev.map((ing, i) => (i === index ? { ...ing, ...patch } : ing)));
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      name: name.trim(),
      levainHydrationPercent: Number(levainHydration) || 100,
      ingredients: ingredients.map((ing, i) => ({ ...ing, sortOrder: i })),
    });
  }

  return (
    <>
      <header className="app-header">
        <h1>Recipes</h1>
        <button className="btn-sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : '+ New'}
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleCreate} className="card">
          <h3>New recipe</h3>
          <div className="field">
            <label htmlFor="rname">Name</label>
            <input id="rname" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="lhyd">Levain hydration (%)</label>
            <input
              id="lhyd"
              type="number"
              min="0"
              value={levainHydration}
              onChange={(e) => setLevainHydration(e.target.value)}
            />
          </div>

          <h3>Ingredients (baker&apos;s %)</h3>
          <p className="muted">Flour ingredients must sum to 100%.</p>
          {ingredients.map((ing, index) => (
            <div className="field-row" key={index}>
              <div className="field" style={{ flex: 2 }}>
                <label htmlFor={`ing-name-${index}`}>Name</label>
                <input
                  id={`ing-name-${index}`}
                  value={ing.name}
                  onChange={(e) => updateIngredient(index, { name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor={`ing-kind-${index}`}>Kind</label>
                <select
                  id={`ing-kind-${index}`}
                  value={ing.kind}
                  onChange={(e) => updateIngredient(index, { kind: e.target.value as IngredientKind })}
                >
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`ing-pct-${index}`}>%</label>
                <input
                  id={`ing-pct-${index}`}
                  type="number"
                  min="0"
                  value={ing.bakerPercent}
                  onChange={(e) =>
                    updateIngredient(index, { bakerPercent: Number(e.target.value) || 0 })
                  }
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn-sm btn-secondary"
            onClick={() =>
              setIngredients((prev) => [...prev, emptyIngredient(prev.length)])
            }
          >
            + Add ingredient
          </button>

          {createMutation.isError && (
            <p className="error">{(createMutation.error as ApiError).message}</p>
          )}
          <button type="submit" className="btn-block" disabled={createMutation.isPending} style={{ marginTop: 'var(--space-3)' }}>
            {createMutation.isPending ? 'Saving…' : 'Save recipe'}
          </button>
        </form>
      )}

      {recipesQuery.isLoading && <p className="muted">Loading…</p>}
      {recipesQuery.isError && <p className="error">{(recipesQuery.error as ApiError).message}</p>}
      {recipesQuery.data && recipesQuery.data.length === 0 && (
        <div className="empty">
          <p>No recipes yet. Add one to use the hydration calculator.</p>
        </div>
      )}

      <div className="stack">
        {recipesQuery.data?.map((recipe) => (
          <RecipeCalculatorCard
            key={recipe.id}
            recipe={recipe}
            onDelete={() => {
              if (confirm(`Delete recipe "${recipe.name}"?`)) deleteMutation.mutate(recipe.id);
            }}
          />
        ))}
      </div>
    </>
  );
}

function RecipeCalculatorCard({ recipe, onDelete }: { recipe: RecipeDTO; onDelete: () => void }) {
  const [basisKind, setBasisKind] = useState<CalcBasis['kind']>('flourWeight');
  const [grams, setGrams] = useState('500');

  const calc = useMemo<{ result: RecipeCalculation | null; error: string | null }>(() => {
    const formula: RecipeFormula = {
      levainHydrationPercent: recipe.levainHydrationPercent,
      ingredients: recipe.ingredients.map((i) => ({
        name: i.name,
        kind: i.kind,
        bakerPercent: i.bakerPercent,
      })),
    };
    const g = Number(grams);
    if (!Number.isFinite(g) || g <= 0) return { result: null, error: 'Enter a weight above 0' };
    try {
      return { result: calculateRecipe(formula, { kind: basisKind, grams: g }), error: null };
    } catch (err) {
      return { result: null, error: err instanceof Error ? err.message : 'Invalid recipe' };
    }
  }, [recipe, basisKind, grams]);

  return (
    <div className="card">
      <div className="card-row">
        <h3 style={{ margin: 0 }}>{recipe.name}</h3>
        <button className="btn-sm btn-danger" onClick={onDelete}>
          Delete
        </button>
      </div>

      <div className="field-row" style={{ marginTop: 'var(--space-3)' }}>
        <div className="field">
          <label htmlFor={`basis-${recipe.id}`}>Basis</label>
          <select
            id={`basis-${recipe.id}`}
            value={basisKind}
            onChange={(e) => setBasisKind(e.target.value as CalcBasis['kind'])}
          >
            <option value="flourWeight">Flour weight</option>
            <option value="doughWeight">Dough weight</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={`grams-${recipe.id}`}>Grams</label>
          <input
            id={`grams-${recipe.id}`}
            type="number"
            min="1"
            value={grams}
            onChange={(e) => setGrams(e.target.value)}
          />
        </div>
      </div>

      {calc.error && <p className="error">{calc.error}</p>}
      {calc.result && (
        <>
          <ul className="list-reset">
            {calc.result.ingredients.map((ing, i) => (
              <li key={i} className="card-row" style={{ padding: '4px 0' }}>
                <span>
                  {ing.name} <span className="muted">({ing.bakerPercent}%)</span>
                </span>
                <strong>{ing.grams.toFixed(1)} g</strong>
              </li>
            ))}
          </ul>
          <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)' }} />
          <div className="card-row">
            <span className="muted">Total dough</span>
            <strong>{calc.result.totalDoughGrams.toFixed(1)} g</strong>
          </div>
          <div className="card-row" style={{ marginTop: 'var(--space-1)' }}>
            <span className="muted">Hydration</span>
            <strong>{calc.result.hydrationPercent.toFixed(1)}%</strong>
          </div>
        </>
      )}
    </div>
  );
}
