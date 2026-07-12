// Pure feeding-to-bake timeline math. Steps are laid out backward from the
// target bake time. Imports NOTHING from React or the Cloudflare runtime —
// covered by src/core/__tests__/scheduling.test.ts.

export interface ProcessStepInput {
  name: string; // e.g. "Feed", "Levain ready", "Mix", "Bulk", ...
  durationMinutes: number; // length of the step
  sortOrder: number; // 0 = first (Feed) ... n = last (Bake)
}

export interface ScheduledStep {
  name: string;
  durationMinutes: number;
  sortOrder: number;
  startAt: Date; // computed backward from the target
  endAt: Date; // startAt + durationMinutes
  status: 'past' | 'current' | 'upcoming';
}

export interface ScheduleResult {
  targetBakeAt: Date;
  steps: ScheduledStep[]; // ordered by sortOrder
  earliestStartAt: Date; // startAt of the first step
  achievable: boolean; // false if earliestStartAt < now (FR-014)
  currentStepIndex: number | null; // step in progress, or null
  nextStep: ScheduledStep | null; // next step to perform (FR-013)
}

const MINUTE_MS = 60_000;

/**
 * Build a schedule by placing each step so the last step ends exactly at
 * targetBakeAt, computing times backward from the target. Pure & deterministic;
 * `now` is injected so tests are hermetic.
 */
export function buildSchedule(
  steps: ProcessStepInput[],
  targetBakeAt: Date,
  now: Date,
): ScheduleResult {
  const ordered = [...steps].sort((a, b) => a.sortOrder - b.sortOrder);
  const targetMs = targetBakeAt.getTime();
  const nowMs = now.getTime();
  const n = ordered.length;

  const startMs: number[] = new Array<number>(n);
  const endMs: number[] = new Array<number>(n);

  // Lay steps out contiguously ending at the target, working backward.
  let cursorEnd = targetMs;
  for (let i = n - 1; i >= 0; i--) {
    const step = ordered[i]!;
    const durMs = Math.max(0, step.durationMinutes) * MINUTE_MS;
    endMs[i] = cursorEnd;
    startMs[i] = cursorEnd - durMs;
    cursorEnd = startMs[i]!;
  }

  const earliestStartMs = n > 0 ? startMs[0]! : targetMs;

  const scheduled: ScheduledStep[] = ordered.map((step, i) => {
    const s = startMs[i]!;
    const e = endMs[i]!;
    let status: ScheduledStep['status'];
    if (e <= nowMs) {
      status = 'past';
    } else if (s <= nowMs && nowMs < e) {
      status = 'current';
    } else {
      status = 'upcoming';
    }
    return {
      name: step.name,
      durationMinutes: step.durationMinutes,
      sortOrder: step.sortOrder,
      startAt: new Date(s),
      endAt: new Date(e),
      status,
    };
  });

  let currentStepIndex: number | null = null;
  for (let i = 0; i < scheduled.length; i++) {
    if (scheduled[i]!.status === 'current') {
      currentStepIndex = i;
      break;
    }
  }

  let nextStep: ScheduledStep | null = null;
  if (currentStepIndex !== null) {
    nextStep = scheduled[currentStepIndex]!;
  } else {
    for (const step of scheduled) {
      if (step.status === 'upcoming') {
        nextStep = step;
        break;
      }
    }
  }

  return {
    targetBakeAt,
    steps: scheduled,
    earliestStartAt: new Date(earliestStartMs),
    achievable: earliestStartMs >= nowMs,
    currentStepIndex,
    nextStep,
  };
}

/** Sensible standard sourdough default process (spec Assumptions). */
export function defaultProcess(): ProcessStepInput[] {
  return [
    { name: 'Feed', durationMinutes: 0, sortOrder: 0 },
    { name: 'Levain ready', durationMinutes: 300, sortOrder: 1 },
    { name: 'Mix', durationMinutes: 15, sortOrder: 2 },
    { name: 'Bulk', durationMinutes: 240, sortOrder: 3 },
    { name: 'Shape', durationMinutes: 15, sortOrder: 4 },
    { name: 'Proof', durationMinutes: 120, sortOrder: 5 },
    { name: 'Bake', durationMinutes: 45, sortOrder: 6 },
  ];
}
