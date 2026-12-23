import { PlayerProgress } from './types';

export interface AwardDef {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
}

export function getAwards(progress: PlayerProgress, currentStreak: number): AwardDef[] {
  const bestStreak = Math.max(progress.dailyBestStreak, currentStreak);
  const dailyCount = progress.dailyCompletedDates.length;

  return [
    {
      id: 'first_clear',
      title: 'First Escape',
      description: 'Clear your first arrow maze puzzle.',
      unlocked: progress.totalCleared >= 1,
    },
    {
      id: 'ten_clear',
      title: 'Rising Tactician',
      description: 'Clear 10 arrow puzzles.',
      unlocked: progress.totalCleared >= 10,
    },
    {
      id: 'fifty_clear',
      title: 'Maze Pathfinder',
      description: 'Clear 50 arrow puzzles.',
      unlocked: progress.totalCleared >= 50,
    },
    {
      id: 'century_clear',
      title: 'Century Master',
      description: 'Clear 100 arrow puzzles.',
      unlocked: progress.totalCleared >= 100,
    },
    {
      id: 'daily_first',
      title: 'Daily Challenger',
      description: 'Complete your first Daily Challenge.',
      unlocked: dailyCount >= 1,
    },
    {
      id: 'daily_week',
      title: 'Seven-Day Streak',
      description: 'Reach a 7-day Daily Challenge streak.',
      unlocked: bestStreak >= 7,
    },
    {
      id: 'flawless_five',
      title: 'Flawless Focus',
      description: 'Clear 5 puzzles with all 3 hearts remaining.',
      unlocked: progress.flawlessClears >= 5,
    },
    {
      id: 'combo_master',
      title: 'Smooth Flow',
      description: 'Clear 12 arrows in a row without a mistake.',
      unlocked: progress.bestCombo >= 12,
    },
    {
      id: 'endless_explorer',
      title: 'Endless Explorer',
      description: 'Reach Level 250 or beyond.',
      unlocked: progress.highestUnlocked >= 250,
    },
  ];
}

export function getAchievements(progress: PlayerProgress, currentStreak: number): AchievementDef[] {
  const bestStreak = Math.max(progress.dailyBestStreak, currentStreak);
  const dailyCount = progress.dailyCompletedDates.length;

  const list: Array<{ id: string; title: string; description: string; current: number; target: number }> = [
    {
      id: 'puzzles_10',
      title: 'Warm-Up Run',
      description: 'Clear 10 endless puzzles',
      current: progress.totalCleared,
      target: 10,
    },
    {
      id: 'puzzles_50',
      title: 'Dedicated Solver',
      description: 'Clear 50 endless puzzles',
      current: progress.totalCleared,
      target: 50,
    },
    {
      id: 'puzzles_250',
      title: 'Master of Mazes',
      description: 'Clear 250 endless puzzles',
      current: progress.totalCleared,
      target: 250,
    },
    {
      id: 'flawless_10',
      title: 'Zero Mistakes',
      description: 'Win 10 puzzles with 3 full hearts',
      current: progress.flawlessClears,
      target: 10,
    },
    {
      id: 'daily_7',
      title: 'Daily Regular',
      description: 'Complete 7 Daily Challenges',
      current: dailyCount,
      target: 7,
    },
    {
      id: 'daily_30',
      title: 'Monthly Champion',
      description: 'Complete 30 Daily Challenges',
      current: dailyCount,
      target: 30,
    },
    {
      id: 'streak_14',
      title: 'Two-Week Rhythm',
      description: 'Reach a 14-day Daily streak',
      current: bestStreak,
      target: 14,
    },
    {
      id: 'combo_20',
      title: 'Unstoppable Chain',
      description: 'Chain 20 clear arrows in a row',
      current: progress.bestCombo,
      target: 20,
    },
    {
      id: 'level_100',
      title: 'Climbing Higher',
      description: 'Reach Level 100',
      current: progress.highestUnlocked,
      target: 100,
    },
  ];

  return list.map((a) => ({
    ...a,
    current: Math.min(a.current, a.target),
    completed: a.current >= a.target,
  }));
}
