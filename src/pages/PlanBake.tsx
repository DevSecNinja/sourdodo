import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buildSchedule, defaultProcess, type ProcessStepInput } from '../core/scheduling';
import { api, ApiError } from '../lib/apiClient';
import { formatDateTime, toInputValue, inputValueToIso } from '../lib/format';

export default function PlanBake() {
  const queryClient = useQueryClient();
  const [targetLocal, setTargetLocal] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 14);
    d.setMinutes(0, 0, 0);
    return toInputValue(d);
  });
  const [name, setName] = useState('');
  const [steps, setSteps] = useState<ProcessStepInput[]>(() => defaultProcess());

  const now = new Date();
  const targetDate = useMemo(() => new Date(inputValueToIso(targetLocal)), [targetLocal]);

  const schedule = useMemo(() => {
    if (Number.isNaN(targetDate.getTime())) return null;
    return buildSchedule(steps, targetDate, now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps, targetLocal]);

  function updateStep(index: number, patch: Partial<ProcessStepInput>) {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function removeStep(index: number) {
    setSteps((prev) =>
      prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, sortOrder: i })),
    );
  }

  function addStep() {
    setSteps((prev) => [
      ...prev,
      { name: 'New step', durationMinutes: 30, sortOrder: prev.length },
    ]);
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      api.createSchedule({
        name: name.trim() || null,
        targetBakeAt: targetDate.toISOString(),
        steps: steps.map((s, i) => ({
          name: s.name.trim() || `Step ${i + 1}`,
          durationMinutes: Math.max(0, Math.round(s.durationMinutes)),
          sortOrder: i,
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });

  return (
    <>
      <header className="app-header">
        <h1>Plan a bake</h1>
      </header>

      <div className="card">
        <div className="field">
          <label htmlFor="planName">Label (optional)</label>
          <input
            id="planName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Saturday boule"
          />
        </div>
        <div className="field">
          <label htmlFor="target">Bake ready at (Amsterdam time)</label>
          <input
            id="target"
            type="datetime-local"
            value={targetLocal}
            onChange={(e) => setTargetLocal(e.target.value)}
          />
        </div>
      </div>

      <h2>Process steps</h2>
      <div className="stack">
        {steps.map((step, index) => (
          <div className="card" key={index}>
            <div className="field-row">
              <div className="field" style={{ flex: 2 }}>
                <label htmlFor={`step-name-${index}`}>Step</label>
                <input
                  id={`step-name-${index}`}
                  value={step.name}
                  onChange={(e) => updateStep(index, { name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor={`step-dur-${index}`}>Minutes</label>
                <input
                  id={`step-dur-${index}`}
                  type="number"
                  min="0"
                  value={step.durationMinutes}
                  onChange={(e) => updateStep(index, { durationMinutes: Number(e.target.value) })}
                />
              </div>
            </div>
            <button className="btn-sm btn-secondary" onClick={() => removeStep(index)}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <button className="btn-secondary btn-block" onClick={addStep} style={{ marginTop: 'var(--space-2)' }}>
        + Add step
      </button>

      {schedule && (
        <>
          <h2 style={{ marginTop: 'var(--space-5)' }}>Timeline</h2>
          {!schedule.achievable && (
            <p className="error">
              This target is too soon — the first step would need to start at{' '}
              {formatDateTime(schedule.earliestStartAt.toISOString())}, which is in the past. Pick a
              later bake time.
            </p>
          )}
          <div className="card">
            <ul className="list-reset">
              {schedule.steps.map((step, i) => (
                <li
                  key={i}
                  className={`timeline-step ${step.status}${
                    schedule.currentStepIndex === i ? ' current' : ''
                  }`}
                >
                  <span>
                    {step.name}
                    {schedule.nextStep && schedule.nextStep.sortOrder === step.sortOrder && (
                      <span className="badge badge-ok" style={{ marginLeft: 'var(--space-2)' }}>
                        Next
                      </span>
                    )}
                  </span>
                  <span className="muted">{formatDateTime(step.startAt.toISOString())}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="muted">Earliest start: {formatDateTime(schedule.earliestStartAt.toISOString())}</p>
        </>
      )}

      {saveMutation.isError && <p className="error">{(saveMutation.error as ApiError).message}</p>}
      {saveMutation.isSuccess && <p className="badge badge-ok">Saved</p>}
      <button
        className="btn-block"
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending || Number.isNaN(targetDate.getTime())}
        style={{ marginTop: 'var(--space-3)' }}
      >
        {saveMutation.isPending ? 'Saving…' : 'Save schedule'}
      </button>
    </>
  );
}
