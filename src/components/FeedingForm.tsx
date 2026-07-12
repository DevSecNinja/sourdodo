import { useState, type FormEvent } from 'react';
import type { FeedingCreate } from '../core/types';
import { nowInputValue, inputValueToIso } from '../lib/format';
import { type StarterMethod, formatRatio, suggestFeeding } from '../core/starterMethods';

interface Props {
  onSubmit: (data: FeedingCreate) => void;
  pending?: boolean;
  method?: StarterMethod | undefined;
}

export default function FeedingForm({ onSubmit, pending, method }: Props) {
  const suggested = method ? suggestFeeding(method) : null;
  const [fedAt, setFedAt] = useState(() => nowInputValue());
  const [flourGrams, setFlourGrams] = useState(() => String(suggested?.flourGrams ?? 50));
  const [waterGrams, setWaterGrams] = useState(() => String(suggested?.waterGrams ?? 50));
  const [notes, setNotes] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      fedAt: inputValueToIso(fedAt),
      flourGrams: Number(flourGrams) || 0,
      waterGrams: Number(waterGrams) || 0,
      notes: notes.trim() || null,
    });
    setNotes('');
    setFedAt(nowInputValue());
  }

  return (
    <form onSubmit={handleSubmit} className="card">
      <h3>Log a feeding</h3>
      {suggested && method && (
        <button
          type="button"
          className="chip"
          style={{ marginBottom: 'var(--space-2)' }}
          onClick={() => {
            setFlourGrams(String(suggested.flourGrams));
            setWaterGrams(String(suggested.waterGrams));
          }}
        >
          Use {method.name} ({formatRatio(method)}): {suggested.flourGrams} g flour ·{' '}
          {suggested.waterGrams} g water
        </button>
      )}
      <div className="field">
        <label htmlFor="fedAt">When (Amsterdam time)</label>
        <input
          id="fedAt"
          type="datetime-local"
          value={fedAt}
          onChange={(e) => setFedAt(e.target.value)}
          required
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="flour">Flour (g)</label>
          <input
            id="flour"
            type="number"
            min="0"
            inputMode="decimal"
            value={flourGrams}
            onChange={(e) => setFlourGrams(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="water">Water (g)</label>
          <input
            id="water"
            type="number"
            min="0"
            inputMode="decimal"
            value={waterGrams}
            onChange={(e) => setWaterGrams(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="notes">Notes</label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Rise, smell, bubbles…"
        />
      </div>
      <button type="submit" className="btn-block" disabled={pending}>
        {pending ? 'Saving…' : 'Log feeding'}
      </button>
    </form>
  );
}
