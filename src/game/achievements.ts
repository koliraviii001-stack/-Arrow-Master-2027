import { computeDailyStreak, getLocalDateKey, parseDateKey } from './dailyChallenge';
import { PlayerProgress } from './types';

export type AchievementCategory =
  | 'levels'
  | 'arrows'
  | 'streak'
  | 'playtime'
  | 'difficulty'
  | 'precision'
  | 'combo'
  | 'daily';

export type AchievementIconShape =
  | 'trophy'
  | 'medal'
  | 'crown'
  | 'shield'
  | 'star'
  | 'flame'
  | 'clock'
  | 'bolt'
  | 'heart'
  | 'gem'
  | 'calendar';

export type AchievementColorTheme =
  | 'bronze'
  | 'emerald'
  | 'sapphire'
  | 'violet'
  | 'ruby'
  | 'amber'
  | 'teal'
  | 'gold'
  | 'prism'
  | 'rose'
  | 'indigo'
  | 'sky';

export interface AchievementCatalogItem {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  target: number;
  xpReward: number;
  icon: AchievementIconShape;
  theme: AchievementColorTheme;
  formatUnit?: 'number' | 'minutes' | 'hours' | 'days';
}

export interface EvaluatedAchievement extends AchievementCatalogItem {
  current: number;
  percent: number; // 0..100 integer
  unlocked: boolean;
}

export interface XpLevelInfo {
  level: number;
  title: string;
  currentXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  percent: number;
}

/**
 * Complete catalog of 43 unique professional achievements spanning:
 * levels (8), arrows (6), login streaks (5), playtime (6),
 * Master/Extreme difficulty (6), flawless precision (4),
 * combo chains (4), and Daily Challenges (4).
 */
export const ACHIEVEMENT_CATALOG: AchievementCatalogItem[] = [
  // 1. Complete Levels (8)
  {
    id: 'level_1',
    name: 'First Escape',
    description: 'Complete your very first arrow puzzle.',
    category: 'levels',
    target: 1,
    xpReward: 50,
    icon: 'trophy',
    theme: 'bronze',
    formatUnit: 'number',
  },
  {
    id: 'level_10',
    name: 'Rising Tactician',
    description: 'Complete 10 arrow maze levels.',
    category: 'levels',
    target: 10,
    xpReward: 150,
    icon: 'medal',
    theme: 'emerald',
    formatUnit: 'number',
  },
  {
    id: 'level_50',
    name: 'Maze Pathfinder',
    description: 'Complete 50 arrow maze levels.',
    category: 'levels',
    target: 50,
    xpReward: 300,
    icon: 'trophy',
    theme: 'sapphire',
    formatUnit: 'number',
  },
  {
    id: 'level_100',
    name: 'Century Master',
    description: 'Complete 100 arrow maze levels.',
    category: 'levels',
    target: 100,
    xpReward: 500,
    icon: 'crown',
    theme: 'sky',
    formatUnit: 'number',
  },
  {
    id: 'level_500',
    name: 'Labyrinth Legend',
    description: 'Complete 500 arrow maze levels.',
    category: 'levels',
    target: 500,
    xpReward: 1000,
    icon: 'trophy',
    theme: 'violet',
    formatUnit: 'number',
  },
  {
    id: 'level_1000',
    name: 'Grand Architect',
    description: 'Complete 1,000 arrow maze levels.',
    category: 'levels',
    target: 1000,
    xpReward: 1800,
    icon: 'trophy',
    theme: 'gold',
    formatUnit: 'number',
  },
  {
    id: 'level_5000',
    name: 'Mythic Voyager',
    description: 'Complete 5,000 arrow maze levels.',
    category: 'levels',
    target: 5000,
    xpReward: 3500,
    icon: 'star',
    theme: 'ruby',
    formatUnit: 'number',
  },
  {
    id: 'level_10000',
    name: 'Eternal Sovereign',
    description: 'Complete 10,000 arrow maze levels.',
    category: 'levels',
    target: 10000,
    xpReward: 6000,
    icon: 'crown',
    theme: 'prism',
    formatUnit: 'number',
  },

  // 2. Clear Arrows (6)
  {
    id: 'arrows_100',
    name: 'Sharp Eye',
    description: 'Clear 100 arrows across all puzzles.',
    category: 'arrows',
    target: 100,
    xpReward: 100,
    icon: 'shield',
    theme: 'sky',
    formatUnit: 'number',
  },
  {
    id: 'arrows_1000',
    name: 'Swift Release',
    description: 'Clear 1,000 arrows across all puzzles.',
    category: 'arrows',
    target: 1000,
    xpReward: 250,
    icon: 'medal',
    theme: 'teal',
    formatUnit: 'number',
  },
  {
    id: 'arrows_5000',
    name: 'Arrow Storm',
    description: 'Clear 5,000 arrows across all puzzles.',
    category: 'arrows',
    target: 5000,
    xpReward: 600,
    icon: 'bolt',
    theme: 'sapphire',
    formatUnit: 'number',
  },
  {
    id: 'arrows_15000',
    name: 'Precision Engine',
    description: 'Clear 15,000 arrows across all puzzles.',
    category: 'arrows',
    target: 15000,
    xpReward: 1200,
    icon: 'gem',
    theme: 'violet',
    formatUnit: 'number',
  },
  {
    id: 'arrows_50000',
    name: 'Untangled Force',
    description: 'Clear 50,000 arrows across all puzzles.',
    category: 'arrows',
    target: 50000,
    xpReward: 2500,
    icon: 'gem',
    theme: 'gold',
    formatUnit: 'number',
  },
  {
    id: 'arrows_100000',
    name: 'Infinite Current',
    description: 'Clear 100,000 arrows across all puzzles.',
    category: 'arrows',
    target: 100000,
    xpReward: 5000,
    icon: 'crown',
    theme: 'rose',
    formatUnit: 'number',
  },

  // 3. Daily Login Streaks (5)
  {
    id: 'streak_3',
    name: 'Warm Rhythm',
    description: 'Log in and play 3 days in a row.',
    category: 'streak',
    target: 3,
    xpReward: 100,
    icon: 'flame',
    theme: 'amber',
    formatUnit: 'days',
  },
  {
    id: 'streak_7',
    name: 'Dedicated Week',
    description: 'Reach a 7-day daily login streak.',
    category: 'streak',
    target: 7,
    xpReward: 250,
    icon: 'flame',
    theme: 'amber',
    formatUnit: 'days',
  },
  {
    id: 'streak_10',
    name: 'Ten-Day Focus',
    description: 'Reach a 10-day daily login streak.',
    category: 'streak',
    target: 10,
    xpReward: 400,
    icon: 'medal',
    theme: 'rose',
    formatUnit: 'days',
  },
  {
    id: 'streak_30',
    name: 'Monthly Devotion',
    description: 'Reach a 30-day daily login streak.',
    category: 'streak',
    target: 30,
    xpReward: 900,
    icon: 'flame',
    theme: 'gold',
    formatUnit: 'days',
  },
  {
    id: 'streak_100',
    name: 'Unbroken Century',
    description: 'Reach a 100-day daily login streak.',
    category: 'streak',
    target: 100,
    xpReward: 2500,
    icon: 'flame',
    theme: 'prism',
    formatUnit: 'days',
  },

  // 4. Playtime Milestones (6)
  {
    id: 'time_10m',
    name: 'Quick Study',
    description: 'Spend 10 minutes solving arrow mazes.',
    category: 'playtime',
    target: 600,
    xpReward: 75,
    icon: 'clock',
    theme: 'emerald',
    formatUnit: 'minutes',
  },
  {
    id: 'time_30m',
    name: 'Settled In',
    description: 'Spend 30 minutes solving arrow mazes.',
    category: 'playtime',
    target: 1800,
    xpReward: 150,
    icon: 'clock',
    theme: 'sky',
    formatUnit: 'minutes',
  },
  {
    id: 'time_1h',
    name: 'Hour of Clarity',
    description: 'Spend 1 hour solving arrow mazes.',
    category: 'playtime',
    target: 3600,
    xpReward: 300,
    icon: 'clock',
    theme: 'sapphire',
    formatUnit: 'hours',
  },
  {
    id: 'time_5h',
    name: 'Deep Immersion',
    description: 'Spend 5 hours solving arrow mazes.',
    category: 'playtime',
    target: 18000,
    xpReward: 700,
    icon: 'clock',
    theme: 'indigo',
    formatUnit: 'hours',
  },
  {
    id: 'time_15h',
    name: 'Patient Strategist',
    description: 'Spend 15 hours solving arrow mazes.',
    category: 'playtime',
    target: 54000,
    xpReward: 1400,
    icon: 'clock',
    theme: 'violet',
    formatUnit: 'hours',
  },
  {
    id: 'time_50h',
    name: 'Timeless Master',
    description: 'Spend 50 hours solving arrow mazes.',
    category: 'playtime',
    target: 180000,
    xpReward: 3000,
    icon: 'crown',
    theme: 'gold',
    formatUnit: 'hours',
  },

  // 5. Master & Extreme Difficulty (6)
  {
    id: 'master_1',
    name: 'Master Initiated',
    description: 'Clear 1 Master-tier or Daily Challenge maze.',
    category: 'difficulty',
    target: 1,
    xpReward: 200,
    icon: 'star',
    theme: 'indigo',
    formatUnit: 'number',
  },
  {
    id: 'master_10',
    name: 'Master Solver',
    description: 'Clear 10 Master-tier or Daily Challenge mazes.',
    category: 'difficulty',
    target: 10,
    xpReward: 500,
    icon: 'medal',
    theme: 'sapphire',
    formatUnit: 'number',
  },
  {
    id: 'master_50',
    name: 'Master Authority',
    description: 'Clear 50 Master-tier or Daily Challenge mazes.',
    category: 'difficulty',
    target: 50,
    xpReward: 1200,
    icon: 'trophy',
    theme: 'violet',
    formatUnit: 'number',
  },
  {
    id: 'extreme_1',
    name: 'Extreme Dare',
    description: 'Clear 1 Legendary or higher extreme maze.',
    category: 'difficulty',
    target: 1,
    xpReward: 400,
    icon: 'shield',
    theme: 'ruby',
    formatUnit: 'number',
  },
  {
    id: 'extreme_10',
    name: 'Extreme Tactician',
    description: 'Clear 10 Legendary or higher extreme mazes.',
    category: 'difficulty',
    target: 10,
    xpReward: 1000,
    icon: 'trophy',
    theme: 'ruby',
    formatUnit: 'number',
  },
  {
    id: 'extreme_25',
    name: 'Apex Conqueror',
    description: 'Clear 25 Legendary or higher extreme mazes.',
    category: 'difficulty',
    target: 25,
    xpReward: 2200,
    icon: 'crown',
    theme: 'gold',
    formatUnit: 'number',
  },

  // 6. Flawless Precision (4)
  {
    id: 'flawless_1',
    name: 'Clean Sheet',
    description: 'Finish 1 puzzle with all 3 hearts intact.',
    category: 'precision',
    target: 1,
    xpReward: 80,
    icon: 'heart',
    theme: 'rose',
    formatUnit: 'number',
  },
  {
    id: 'flawless_10',
    name: 'Steady Hands',
    description: 'Finish 10 puzzles with all 3 hearts intact.',
    category: 'precision',
    target: 10,
    xpReward: 250,
    icon: 'medal',
    theme: 'rose',
    formatUnit: 'number',
  },
  {
    id: 'flawless_50',
    name: 'Pure Precision',
    description: 'Finish 50 puzzles with all 3 hearts intact.',
    category: 'precision',
    target: 50,
    xpReward: 750,
    icon: 'heart',
    theme: 'ruby',
    formatUnit: 'number',
  },
  {
    id: 'flawless_200',
    name: 'Untouched Genius',
    description: 'Finish 200 puzzles with all 3 hearts intact.',
    category: 'precision',
    target: 200,
    xpReward: 1800,
    icon: 'heart',
    theme: 'prism',
    formatUnit: 'number',
  },

  // 7. Combo Chains (4)
  {
    id: 'combo_10',
    name: 'Smooth Chain',
    description: 'Clear 10 arrows in a row without a mistake.',
    category: 'combo',
    target: 10,
    xpReward: 100,
    icon: 'bolt',
    theme: 'teal',
    formatUnit: 'number',
  },
  {
    id: 'combo_25',
    name: 'Unstoppable Flow',
    description: 'Clear 25 arrows in a row without a mistake.',
    category: 'combo',
    target: 25,
    xpReward: 250,
    icon: 'bolt',
    theme: 'sapphire',
    formatUnit: 'number',
  },
  {
    id: 'combo_50',
    name: 'Perfect Tempo',
    description: 'Clear 50 arrows in a row without a mistake.',
    category: 'combo',
    target: 50,
    xpReward: 600,
    icon: 'bolt',
    theme: 'violet',
    formatUnit: 'number',
  },
  {
    id: 'combo_100',
    name: 'Lightning Mind',
    description: 'Clear 100 arrows in a row without a mistake.',
    category: 'combo',
    target: 100,
    xpReward: 1500,
    icon: 'bolt',
    theme: 'gold',
    formatUnit: 'number',
  },

  // 8. Daily Challenges (4)
  {
    id: 'daily_1',
    name: 'First Daily',
    description: 'Complete your first Daily Challenge puzzle.',
    category: 'daily',
    target: 1,
    xpReward: 120,
    icon: 'calendar',
    theme: 'teal',
    formatUnit: 'number',
  },
  {
    id: 'daily_7',
    name: 'Weekly Challenger',
    description: 'Complete 7 Daily Challenge puzzles.',
    category: 'daily',
    target: 7,
    xpReward: 350,
    icon: 'calendar',
    theme: 'sapphire',
    formatUnit: 'number',
  },
  {
    id: 'daily_30',
    name: 'Calendar Champion',
    description: 'Complete 30 Daily Challenge puzzles.',
    category: 'daily',
    target: 30,
    xpReward: 850,
    icon: 'trophy',
    theme: 'emerald',
    formatUnit: 'number',
  },
  {
    id: 'daily_100',
    name: 'Year-Round Ace',
    description: 'Complete 100 Daily Challenge puzzles.',
    category: 'daily',
    target: 100,
    xpReward: 2000,
    icon: 'crown',
    theme: 'gold',
    formatUnit: 'number',
  },
];

export const TOTAL_ACHIEVEMENTS = ACHIEVEMENT_CATALOG.length; // 43

function getMetricValue(progress: PlayerProgress, item: AchievementCatalogItem): number {
  const dailyStreak = computeDailyStreak(progress.dailyCompletedDates);
  const bestStreak = Math.max(
    progress.loginBestStreak,
    progress.loginStreakDays,
    progress.dailyBestStreak,
    dailyStreak
  );
  const bestLevels = Math.max(progress.totalCleared, progress.highestUnlocked - 1);
  const bestMaster = Math.max(
    progress.masterLevelsCleared,
    progress.dailyCompletedDates.length
  );

  switch (item.category) {
    case 'levels':
      return bestLevels;
    case 'arrows':
      return progress.arrowsClearedTotal;
    case 'streak':
      return bestStreak;
    case 'playtime':
      return progress.playtimeSeconds;
    case 'difficulty':
      if (item.id.startsWith('master_')) return bestMaster;
      return progress.extremeLevelsCleared;
    case 'precision':
      return progress.flawlessClears;
    case 'combo':
      return progress.bestCombo;
    case 'daily':
      return progress.dailyCompletedDates.length;
  }
}

export function evaluateAchievements(progress: PlayerProgress): EvaluatedAchievement[] {
  const unlockedSet = new Set(progress.unlockedAchievementIds);
  return ACHIEVEMENT_CATALOG.map((item) => {
    const raw = getMetricValue(progress, item);
    const alreadyUnlocked = unlockedSet.has(item.id);
    const unlocked = alreadyUnlocked || raw >= item.target;
    const current = unlocked ? item.target : Math.max(0, Math.min(item.target, raw));
    const percent = unlocked
      ? 100
      : Math.min(99, Math.floor((current / item.target) * 100));
    return {
      ...item,
      current,
      percent,
      unlocked,
    };
  });
}

/**
 * Pure atomic reconciliation: detects newly met achievements, appends their IDs once,
 * and adds their XP reward strictly ONE TIME per achievement.
 */
export function reconcileAchievementUnlocks(progress: PlayerProgress): {
  nextProgress: PlayerProgress;
  newlyUnlocked: AchievementCatalogItem[];
} {
  const unlockedSet = new Set(progress.unlockedAchievementIds);
  const newlyUnlocked: AchievementCatalogItem[] = [];
  let xpGain = 0;

  for (const item of ACHIEVEMENT_CATALOG) {
    if (unlockedSet.has(item.id)) continue;
    const raw = getMetricValue(progress, item);
    if (raw >= item.target) {
      unlockedSet.add(item.id);
      newlyUnlocked.push(item);
      xpGain += item.xpReward;
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextProgress: progress, newlyUnlocked };
  }

  return {
    nextProgress: {
      ...progress,
      xp: progress.xp + xpGain,
      unlockedAchievementIds: Array.from(unlockedSet),
    },
    newlyUnlocked,
  };
}

/** Updates consecutive daily login streak cleanly based on local calendar date. */
export function applyDailyLogin(progress: PlayerProgress, todayKey: string = getLocalDateKey()): PlayerProgress {
  if (progress.lastLoginDate === todayKey) return progress;

  let nextStreak = 1;
  if (progress.lastLoginDate) {
    const prev = parseDateKey(progress.lastLoginDate);
    prev.setDate(prev.getDate() + 1);
    const expectedNext = getLocalDateKey(prev);
    if (expectedNext === todayKey) {
      nextStreak = Math.max(1, progress.loginStreakDays + 1);
    }
  }

  return {
    ...progress,
    lastLoginDate: todayKey,
    loginStreakDays: nextStreak,
    loginBestStreak: Math.max(progress.loginBestStreak, nextStreak),
  };
}

export function formatAchievementProgressValue(
  value: number,
  target: number,
  unit: AchievementCatalogItem['formatUnit'] = 'number'
): string {
  if (unit === 'minutes') {
    const mins = Math.floor(value / 60);
    const targetMins = Math.round(target / 60);
    return `${mins.toLocaleString()}/${targetMins.toLocaleString()}m`;
  }
  if (unit === 'hours') {
    const hrs = Math.floor(value / 3600);
    const targetHrs = Math.round(target / 3600);
    return `${hrs.toLocaleString()}/${targetHrs.toLocaleString()}h`;
  }
  if (unit === 'days') {
    return `${Math.min(target, value).toLocaleString()}/${target.toLocaleString()}d`;
  }
  return `${Math.min(target, value).toLocaleString()}/${target.toLocaleString()}`;
}

export function formatPlaytimeReadable(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${safe}s`;
}

const RANK_TITLES = [
  'Novice Solver',
  'Sharp Pathfinder',
  'Maze Tactician',
  'Azure Strategist',
  'Precision Expert',
  'Master Navigator',
  'Grand Architect',
  'Mythic Legend',
  'Ascendant Icon',
  'Eternal Master',
];

export function getXpLevelInfo(totalXp: number): XpLevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let threshold = 0;
  let step = 250;

  while (safeXp >= threshold + step) {
    threshold += step;
    level += 1;
    step = Math.round(250 + (level - 1) * 140);
  }

  const into = safeXp - threshold;
  const percent = Math.max(0, Math.min(100, Math.round((into / step) * 100)));
  const title = RANK_TITLES[Math.min(RANK_TITLES.length - 1, Math.floor((level - 1) / 2))];

  return {
    level,
    title,
    currentXp: safeXp,
    levelStartXp: threshold,
    nextLevelXp: threshold + step,
    percent,
  };
}
