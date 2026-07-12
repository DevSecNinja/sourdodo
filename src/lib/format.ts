// Presentation helpers shared across pages. All display formatting and all
// datetime-local / date inputs use Amsterdam (Europe/Amsterdam) wall-clock time
// regardless of the device timezone (see src/core/datetime.ts).

import {
  formatInTz,
  toTzInputValue,
  toTzDateInputValue,
  wallTimeToUtc,
} from '../core/datetime';

export function formatDateTime(iso: string | null | undefined): string {
  return formatInTz(iso, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function formatDate(iso: string | null | undefined): string {
  return formatInTz(iso, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return '—';
  const abs = Math.abs(Math.round(minutes));
  const days = Math.floor(abs / 1440);
  const hours = Math.floor((abs % 1440) / 60);
  const mins = abs % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins || parts.length === 0) parts.push(`${mins}m`);
  return parts.join(' ');
}

/** Amsterdam wall time for a <input type="datetime-local"> value, from an instant. */
export function toInputValue(date: Date): string {
  return toTzInputValue(date.toISOString());
}

/** Amsterdam wall time for "now" as a datetime-local input value. */
export function nowInputValue(): string {
  return toTzInputValue(new Date().toISOString());
}

/** Convert a datetime-local value (Amsterdam wall time) back to a UTC ISO string. */
export function inputValueToIso(wall: string): string {
  return wallTimeToUtc(wall).toISOString();
}

/** Amsterdam calendar date for a <input type="date"> value, from an instant. */
export function toDateInputValue(date: Date): string {
  return toTzDateInputValue(date.toISOString());
}
