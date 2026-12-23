import { ARROW_SKINS, ArrowSkinDef, ArrowSkinId } from './types';

/** Local calendar date key YYYY-MM-DD (timezone-safe for daily resets). */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Exact whole-day difference (toKey - fromKey) using UTC midnight to avoid DST skew. */
export function getDateDiffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  if (a === null || b === null) return 999;
  return Math.round((b - a) / 86_400_000);
}

function parseDateKey(key: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return Date.UTC(y, m - 1, d);
}

/** Milliseconds remaining until the next local midnight (00:00:00.000). */
export function getMsUntilLocalMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

/** Format milliseconds as HH:MM:SS. */
export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface DailyStatus {
  todayKey: string;
  canClaimToday: boolean;
  /** Number of days already stamped claimed in the current 7-day cycle (0..7). */
  claimedDaysInCycle: number;
  /** The day number (1..7) available to claim right now (or coming next tomorrow). */
  activeDay: number;
  /** Effective streak if claimed today (1..7). */
  streakBroken: boolean;
  msUntilNextReward: number;
}

/**
 * Compute daily login state strictly preventing same-day duplicate claims.
 * Also guards against clock rollback (negative day diff locks claiming until date catches up).
 */
export function getDailyStatus(
  lastDailyClaimDate: string | null,
  savedStreak: number,
  now: Date = new Date()
): DailyStatus {
  const todayKey = getLocalDateKey(now);
  const msUntilNextReward = getMsUntilLocalMidnight(now);
  const clampedStreak = Math.max(0, Math.min(7, Math.floor(savedStreak) || 0));

  if (!lastDailyClaimDate) {
    return {
      todayKey,
      canClaimToday: true,
      claimedDaysInCycle: 0,
      activeDay: 1,
      streakBroken: false,
      msUntilNextReward,
    };
  }

  const diff = getDateDiffDays(lastDailyClaimDate, todayKey);

  // Already claimed today (or device clock moved backward before last claim date)
  if (diff <= 0) {
    const claimedDays = Math.max(1, clampedStreak);
    const nextDay = claimedDays >= 7 ? 1 : claimedDays + 1;
    return {
      todayKey,
      canClaimToday: false,
      claimedDaysInCycle: claimedDays,
      activeDay: nextDay,
      streakBroken: false,
      msUntilNextReward,
    };
  }

  // Consecutive day!
  if (diff === 1) {
    const nextCycleStart = clampedStreak >= 7;
    const claimedDays = nextCycleStart ? 0 : clampedStreak;
    return {
      todayKey,
      canClaimToday: true,
      claimedDaysInCycle: claimedDays,
      activeDay: claimedDays + 1,
      streakBroken: false,
      msUntilNextReward,
    };
  }

  // Missed one or more days -> reset streak back to Day 1
  return {
    todayKey,
    canClaimToday: true,
    claimedDaysInCycle: 0,
    activeDay: 1,
    streakBroken: clampedStreak > 0,
    msUntilNextReward,
  };
}

export function getSkinById(id: ArrowSkinId): ArrowSkinDef {
  return ARROW_SKINS.find((s) => s.id === id) ?? ARROW_SKINS[0];
}
