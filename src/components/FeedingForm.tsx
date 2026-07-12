import { useState, type FormEvent } from 'react';
import type { FeedingCreate } from '../core/types';
import { toLocalInputValue } from '../lib/format';

interface Props {
  onSubmit: (data: FeedingCreate) => void;
  pending?: boolean;
}

export default function FeedingForm({ onSubmit, pending }: Props) {
  const [fedAt, setFedAt] = useState(() => toLocalInputValue(new Date()));
  const [flourGrams, setFlourGrams] = useState('50');
  const [waterGrams, setWaterGrams] = useState('50');
  const [notes, setNotes] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      fedAt: new Date(fedAt).toISOString(),
      flourGrams: Number(flourGrams) || 0,
      waterGrams: Number(waterGrams) || 0,
      notes: notes.trim() || null,
    });
    setNotes('');
    setFedAt(toLocalInputValue(new Date()));
  }

  return (
    <form onSubmit={handleSubmit} className="card">
      <h3>Log a feeding</h3>
      <div className="field">
        <label htmlFor="fedAt">When</label>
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
