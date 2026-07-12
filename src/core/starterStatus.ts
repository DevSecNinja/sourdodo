// Pure helper computing a starter's "last fed", "time since", "due" and
// "next due" from its feedings + interval + now. No React / Cloudflare imports.

export interface FeedingLike {
  fedAt: string; // ISO-8601 UTC
}

export interface StarterStatus {
  lastFedAt: string | null;
  minutesSinceLastFeeding: number | null;
  isDue: boolean;
  nextDueAt: string | null;
}

const MINUTE_MS = 60_000;

/**
 * Derive feeding status. Uses the maximum `fedAt` (not insert order) so
 * back-dated / out-of-order feedings read correctly. A never-fed starter is
 * reported as due with no next-due time.
 */
export function computeStarterStatus(
  feedings: FeedingLike[],
  feedingIntervalMinutes: number,
  now: Date,
): StarterStatus {
  if (!feedings || feedings.length === 0) {
    return {
      lastFedAt: null,
      minutesSinceLastFeeding: null,
      isDue: true,
      nextDueAt: null,
    };
  }

  let lastFedMs = Number.NEGATIVE_INFINITY;
  let lastFedIso: string | null = null;
  for (const feeding of feedings) {
    const ms = Date.parse(feeding.fedAt);
    if (Number.isFinite(ms) && ms > lastFedMs) {
      lastFedMs = ms;
      lastFedIso = feeding.fedAt;
    }
  }

  if (lastFedIso === null) {
    return { lastFedAt: null, minutesSinceLastFeeding: null, isDue: true, nextDueAt: null };
  }

  const nowMs = now.getTime();
  const intervalMs = Math.max(0, feedingIntervalMinutes) * MINUTE_MS;
  const nextDueMs = lastFedMs + intervalMs;
  const minutesSinceLastFeeding = Math.max(0, Math.floor((nowMs - lastFedMs) / MINUTE_MS));

  return {
    lastFedAt: lastFedIso,
    minutesSinceLastFeeding,
    isDue: nowMs >= nextDueMs,
    nextDueAt: new Date(nextDueMs).toISOString(),
  };
}
