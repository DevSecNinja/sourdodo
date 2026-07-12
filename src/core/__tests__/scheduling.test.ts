import { describe, it, expect } from 'vitest';
import { buildSchedule, defaultProcess, type ProcessStepInput } from '../scheduling';

const TARGET = new Date('2026-07-12T09:00:00Z');
const EARLIEST = new Date('2026-07-11T20:45:00Z'); // target - 735 minutes

describe('buildSchedule — worked example (default process)', () => {
  const steps = defaultProcess();

  it('lays the last step out ending exactly at the target', () => {
    const result = buildSchedule(steps, TARGET, new Date('2026-07-11T18:00:00Z'));
    const bake = result.steps[result.steps.length - 1]!;
    expect(bake.name).toBe('Bake');
    expect(bake.endAt.toISOString()).toBe(TARGET.toISOString());
  });

  it('computes the earliest start as target - total duration', () => {
    const result = buildSchedule(steps, TARGET, new Date('2026-07-11T18:00:00Z'));
    expect(result.earliestStartAt.toISOString()).toBe(EARLIEST.toISOString());
  });

  it('keeps steps contiguous (each start equals the previous end)', () => {
    const result = buildSchedule(steps, TARGET, new Date('2026-07-11T18:00:00Z'));
    for (let i = 1; i < result.steps.length; i++) {
      expect(result.steps[i]!.startAt.getTime()).toBe(result.steps[i - 1]!.endAt.getTime());
    }
  });
});

describe('ordering', () => {
  it('returns steps strictly ordered by sortOrder even if input is shuffled', () => {
    const shuffled: ProcessStepInput[] = [
      { name: 'Bake', durationMinutes: 45, sortOrder: 6 },
      { name: 'Feed', durationMinutes: 0, sortOrder: 0 },
      { name: 'Mix', durationMinutes: 15, sortOrder: 2 },
      { name: 'Levain ready', durationMinutes: 300, sortOrder: 1 },
    ];
    const result = buildSchedule(shuffled, TARGET, new Date('2026-07-11T18:00:00Z'));
    const orders = result.steps.map((s) => s.sortOrder);
    expect(orders).toEqual([0, 1, 2, 6]);
  });
});

describe('achievability', () => {
  it('is achievable when now is before the earliest start', () => {
    const result = buildSchedule(defaultProcess(), TARGET, new Date('2026-07-11T18:00:00Z'));
    expect(result.achievable).toBe(true);
  });

  it('is unachievable when the earliest start is already in the past', () => {
    const result = buildSchedule(defaultProcess(), TARGET, new Date('2026-07-11T22:00:00Z'));
    expect(result.achievable).toBe(false);
    // Still returns computed times so the UI can explain why.
    expect(result.earliestStartAt.toISOString()).toBe(EARLIEST.toISOString());
  });

  it('treats now === earliest start as achievable', () => {
    const result = buildSchedule(defaultProcess(), TARGET, EARLIEST);
    expect(result.achievable).toBe(true);
  });
});

describe('current & next step', () => {
  it('marks the in-progress step current and reports it as the next step', () => {
    // now during Bulk (02:00–06:00 on the bake day).
    const now = new Date('2026-07-12T03:00:00Z');
    const result = buildSchedule(defaultProcess(), TARGET, now);
    const current = result.steps[result.currentStepIndex!]!;
    expect(current.name).toBe('Bulk');
    expect(result.nextStep?.name).toBe('Bulk');
  });

  it('reports the earliest upcoming step when nothing is in progress', () => {
    const now = new Date('2026-07-11T18:00:00Z'); // before anything starts
    const result = buildSchedule(defaultProcess(), TARGET, now);
    expect(result.currentStepIndex).toBeNull();
    expect(result.nextStep?.name).toBe('Feed');
  });

  it('reports no next step once every step is past', () => {
    const now = new Date('2026-07-12T10:00:00Z'); // after the bake
    const result = buildSchedule(defaultProcess(), TARGET, now);
    expect(result.currentStepIndex).toBeNull();
    expect(result.nextStep).toBeNull();
    expect(result.steps.every((s) => s.status === 'past')).toBe(true);
  });
});

describe('edge cases', () => {
  it('handles an empty step list', () => {
    const result = buildSchedule([], TARGET, new Date('2026-07-11T18:00:00Z'));
    expect(result.steps).toHaveLength(0);
    expect(result.earliestStartAt.toISOString()).toBe(TARGET.toISOString());
    expect(result.nextStep).toBeNull();
    expect(result.currentStepIndex).toBeNull();
  });

  it('is deterministic for identical inputs', () => {
    const now = new Date('2026-07-11T18:00:00Z');
    const a = buildSchedule(defaultProcess(), TARGET, now);
    const b = buildSchedule(defaultProcess(), TARGET, now);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
