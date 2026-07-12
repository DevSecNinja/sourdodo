import { describe, it, expect } from 'vitest';
import {
  tzOffsetMinutes,
  wallTimeToUtc,
  toTzInputValue,
  toTzDateInputValue,
  formatInTz,
  AMSTERDAM_TZ,
} from '../datetime';

describe('Amsterdam timezone helpers', () => {
  it('reports +120 minutes (CEST) in summer', () => {
    expect(tzOffsetMinutes(new Date('2026-07-01T12:00:00Z'))).toBe(120);
  });

  it('reports +60 minutes (CET) in winter', () => {
    expect(tzOffsetMinutes(new Date('2026-01-01T12:00:00Z'))).toBe(60);
  });

  it('converts an Amsterdam summer wall time to UTC (−2h)', () => {
    expect(wallTimeToUtc('2026-07-01T12:00').toISOString()).toBe('2026-07-01T10:00:00.000Z');
  });

  it('converts an Amsterdam winter wall time to UTC (−1h)', () => {
    expect(wallTimeToUtc('2026-01-01T12:00').toISOString()).toBe('2026-01-01T11:00:00.000Z');
  });

  it('round-trips wall → UTC → input value', () => {
    const utc = wallTimeToUtc('2026-07-01T12:00');
    expect(toTzInputValue(utc.toISOString())).toBe('2026-07-01T12:00');
  });

  it('renders the Amsterdam calendar date for a late-UTC instant', () => {
    // 23:30Z in summer is 01:30 next day in Amsterdam.
    expect(toTzDateInputValue('2026-06-30T23:30:00Z')).toBe('2026-07-01');
  });

  it('returns a placeholder for invalid input', () => {
    expect(toTzInputValue('not-a-date')).toBe('');
    expect(formatInTz(null, { hour: '2-digit' })).toBe('—');
  });

  it('formats an instant in Amsterdam time', () => {
    const out = formatInTz(
      '2026-07-01T10:00:00Z',
      { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
      AMSTERDAM_TZ,
    );
    expect(out).toContain('12:00');
  });
});
