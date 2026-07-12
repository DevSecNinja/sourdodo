// Timezone helpers so the app shows and accepts times in Amsterdam
// (Europe/Amsterdam) wall-clock, independent of the device's own timezone.
// Pure and DST-aware via the Intl API — no external dependencies.

export const AMSTERDAM_TZ = 'Europe/Amsterdam';

interface WallParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
}

function tzParts(date: Date, timeZone: string): WallParts {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const map: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return {
    year: map.year ?? '1970',
    month: map.month ?? '01',
    day: map.day ?? '01',
    hour: map.hour ?? '00',
    minute: map.minute ?? '00',
    second: map.second ?? '00',
  };
}

/** Minutes to add to UTC to reach local wall time in `timeZone` at `date`. */
export function tzOffsetMinutes(date: Date, timeZone: string = AMSTERDAM_TZ): number {
  const p = tzParts(date, timeZone);
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return Math.round((asUtc - date.getTime()) / 60000);
}

/**
 * Convert an Amsterdam wall-clock string ("YYYY-MM-DDTHH:mm") to a UTC Date.
 * DST-aware: resolves the offset at the target instant (with a one-pass refine
 * for spring-forward / fall-back boundaries).
 */
export function wallTimeToUtc(wall: string, timeZone: string = AMSTERDAM_TZ): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(wall);
  if (!m) return new Date(NaN);
  const asUtc = Date.UTC(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4]),
    Number(m[5]),
  );
  const offset1 = tzOffsetMinutes(new Date(asUtc), timeZone);
  let utc = asUtc - offset1 * 60000;
  const offset2 = tzOffsetMinutes(new Date(utc), timeZone);
  if (offset2 !== offset1) utc = asUtc - offset2 * 60000;
  return new Date(utc);
}

/** Amsterdam wall time as an <input type="datetime-local"> value. */
export function toTzInputValue(iso: string | Date, timeZone: string = AMSTERDAM_TZ): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '';
  const p = tzParts(date, timeZone);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Amsterdam calendar date as an <input type="date"> value. */
export function toTzDateInputValue(iso: string | Date, timeZone: string = AMSTERDAM_TZ): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '';
  const p = tzParts(date, timeZone);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Format an instant in Amsterdam time using Intl options. */
export function formatInTz(
  iso: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
  timeZone: string = AMSTERDAM_TZ,
): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', { ...options, timeZone });
}
