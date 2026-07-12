import { describe, it, expect } from 'vitest';
import { computeStarterStatus } from '../starterStatus';

describe('computeStarterStatus', () => {
  it('treats a never-fed starter as due with no next-due time', () => {
    const status = computeStarterStatus([], 1440, new Date('2026-07-12T09:00:00Z'));
    expect(status.lastFedAt).toBeNull();
    expect(status.minutesSinceLastFeeding).toBeNull();
    expect(status.isDue).toBe(true);
    expect(status.nextDueAt).toBeNull();
  });

  it('is not due within the interval and reports the next-due time', () => {
    const status = computeStarterStatus(
      [{ fedAt: '2026-07-12T06:00:00Z' }],
      1440,
      new Date('2026-07-12T09:00:00Z'),
    );
    expect(status.isDue).toBe(false);
    expect(status.minutesSinceLastFeeding).toBe(180);
    expect(status.nextDueAt).toBe('2026-07-13T06:00:00.000Z');
  });

  it('is due once the interval has elapsed', () => {
    const status = computeStarterStatus(
      [{ fedAt: '2026-07-11T06:00:00Z' }],
      1440,
      new Date('2026-07-12T09:00:00Z'),
    );
    expect(status.isDue).toBe(true);
  });

  it('uses the maximum fedAt, not insert order (back-dated feedings)', () => {
    const status = computeStarterStatus(
      [
        { fedAt: '2026-07-12T06:00:00Z' }, // most recent, inserted first
        { fedAt: '2026-07-10T06:00:00Z' }, // back-dated, inserted later
      ],
      1440,
      new Date('2026-07-12T09:00:00Z'),
    );
    expect(status.lastFedAt).toBe('2026-07-12T06:00:00Z');
    expect(status.isDue).toBe(false);
  });

  it('treats now exactly at next-due as due', () => {
    const status = computeStarterStatus(
      [{ fedAt: '2026-07-11T09:00:00Z' }],
      1440,
      new Date('2026-07-12T09:00:00Z'),
    );
    expect(status.isDue).toBe(true);
  });
});
