import { generateLevel } from './levelGenerator';
import { LevelData } from './types';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatReadableDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export interface CalendarCell {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function buildMonthCalendar(year: number, monthIndex: number, todayKey: string): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrev = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = 0; i < startWeekday; i++) {
    const day = daysInPrev - startWeekday + 1 + i;
    const d = new Date(year, monthIndex - 1, day);
    const key = getLocalDateKey(d);
    cells.push({
      dateKey: key,
      day,
      inCurrentMonth: false,
      isToday: key === todayKey,
      isFuture: key > todayKey,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    const key = getLocalDateKey(d);
    cells.push({
      dateKey: key,
      day,
      inCurrentMonth: true,
      isToday: key === todayKey,
      isFuture: key > todayKey,
    });
  }

  while (cells.length % 7 !== 0) {
    const nextDay = cells.length - startWeekday - daysInMonth + 1;
    const d = new Date(year, monthIndex + 1, nextDay);
    const key = getLocalDateKey(d);
    cells.push({
      dateKey: key,
      day: nextDay,
      inCurrentMonth: false,
      isToday: key === todayKey,
      isFuture: key > todayKey,
    });
  }

  return cells;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Generates a unique, guaranteed-solvable Master-tier daily arrow maze
 * seeded deterministically from the calendar date.
 */
export function generateDailyPuzzle(dateKey: string): LevelData {
  const hash = hashDateKey(dateKey);
  const masterSeed = 1701 + (hash % 3200);
  const base = generateLevel(masterSeed);
  return {
    ...base,
    difficulty: 'Master',
    isChallenge: true,
    challengeLabel: 'Daily Challenge',
  };
}

export function computeDailyStreak(completedDates: string[], todayKey: string = getLocalDateKey()): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  const cursor = parseDateKey(todayKey);

  // Allow streak to stay alive if user hasn't played today yet but completed yesterday
  if (!set.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(getLocalDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (set.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
