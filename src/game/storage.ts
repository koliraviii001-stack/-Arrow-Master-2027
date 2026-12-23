import { ARROW_SKINS, ArrowSkinId, AVATAR_IDS, AvatarId, PlayerProgress } from './types';

const STORAGE_KEY = 'arrow_master_2027_progress_v1';
const VALID_SKIN_IDS = new Set<string>(ARROW_SKINS.map((s) => s.id));
const VALID_AVATAR_IDS = new Set<string>(AVATAR_IDS);

export const DEFAULT_PROGRESS: PlayerProgress = {
  currentLevel: 1,
  highestUnlocked: 1,
  totalScore: 0,
  bestCombo: 0,
  totalCleared: 0,
  starsByLevel: {},
  bestLevelScore: {},
  hints: 5,
  coins: 0,
  soundEnabled: true,
  sfxVolume: 0.85,
  musicEnabled: true,
  musicVolume: 0.45,
  showGuide: false,
  bossHighestUnlocked: 1,
  bossStarsByLevel: {},
  bossBestScore: {},
  badgesUnlocked: [],
  diamonds: 0,
  unlockedSkins: ['classic'],
  equippedSkin: 'classic',
  dailyStreak: 0,
  lastDailyClaimDate: null,
  totalDailyClaims: 0,
  playerNickname: '',
  playerAvatar: 'arrow',
  utcDayKey: null,
  dailyScoreEarned: 0,
  dailyGamesCleared: 0,
  utcWeekKey: null,
  weeklyScoreEarned: 0,
  weeklyGamesCleared: 0,
  claimedCompetitionWeeks: [],
  dailyCompletedDates: [],
  dailyBestStreak: 0,
  flawlessClears: 0,
  hintsUsed: 0,
  hapticsEnabled: true,
  arrowsClearedTotal: 0,
  playtimeSeconds: 0,
  loginStreakDays: 0,
  loginBestStreak: 0,
  lastLoginDate: null,
  masterLevelsCleared: 0,
  extremeLevelsCleared: 0,
  xp: 0,
  unlockedAchievementIds: [],
};

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const highestUnlocked = clampInt(parsed.highestUnlocked, 1, Number.MAX_SAFE_INTEGER, 1);
    const milestoneUnlock = Math.max(1, Math.floor(highestUnlocked / 100) * 5 + 1);
    const rawSkins = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins.filter((x): x is ArrowSkinId => typeof x === 'string' && VALID_SKIN_IDS.has(x))
      : [];
    const unlockedSkins: ArrowSkinId[] = Array.from(new Set<ArrowSkinId>(['classic', ...rawSkins]));
    const equippedCandidate =
      typeof parsed.equippedSkin === 'string' && VALID_SKIN_IDS.has(parsed.equippedSkin)
        ? (parsed.equippedSkin as ArrowSkinId)
        : 'classic';
    const equippedSkin: ArrowSkinId = unlockedSkins.includes(equippedCandidate)
      ? equippedCandidate
      : 'classic';
    const lastClaimDate =
      typeof parsed.lastDailyClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastDailyClaimDate)
        ? parsed.lastDailyClaimDate
        : null;
    const playerAvatar: AvatarId =
      typeof parsed.playerAvatar === 'string' && VALID_AVATAR_IDS.has(parsed.playerAvatar)
        ? (parsed.playerAvatar as AvatarId)
        : 'arrow';
    const utcDayKey =
      typeof parsed.utcDayKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.utcDayKey)
        ? parsed.utcDayKey
        : null;
    const utcWeekKey =
      typeof parsed.utcWeekKey === 'string' && /^\d{4}-W\d{2}$/.test(parsed.utcWeekKey)
        ? parsed.utcWeekKey
        : null;

    return {
      currentLevel: clampInt(parsed.currentLevel, 1, Number.MAX_SAFE_INTEGER, 1),
      highestUnlocked,
      totalScore: Math.max(0, Number(parsed.totalScore) || 0),
      bestCombo: Math.max(0, Number(parsed.bestCombo) || 0),
      totalCleared: Math.max(0, Number(parsed.totalCleared) || 0),
      starsByLevel: isRecord(parsed.starsByLevel) ? parsed.starsByLevel : {},
      bestLevelScore: isRecord(parsed.bestLevelScore) ? parsed.bestLevelScore : {},
      hints: clampInt(parsed.hints, 0, 99, 5),
      coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      sfxVolume: clampFloat(parsed.sfxVolume, 0, 1, 0.85),
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      musicVolume: clampFloat(parsed.musicVolume, 0, 1, 0.45),
      showGuide: typeof parsed.showGuide === 'boolean' ? parsed.showGuide : false,
      bossHighestUnlocked: Math.max(
        milestoneUnlock,
        clampInt(parsed.bossHighestUnlocked, 1, Number.MAX_SAFE_INTEGER, 1)
      ),
      bossStarsByLevel: isRecord(parsed.bossStarsByLevel) ? parsed.bossStarsByLevel : {},
      bossBestScore: isRecord(parsed.bossBestScore) ? parsed.bossBestScore : {},
      badgesUnlocked: Array.isArray(parsed.badgesUnlocked)
        ? parsed.badgesUnlocked.filter((x): x is string => typeof x === 'string')
        : [],
      diamonds: Math.max(0, Math.floor(Number(parsed.diamonds) || 0)),
      unlockedSkins,
      equippedSkin,
      dailyStreak: clampInt(parsed.dailyStreak, 0, 7, 0),
      lastDailyClaimDate: lastClaimDate,
      totalDailyClaims: Math.max(0, Math.floor(Number(parsed.totalDailyClaims) || 0)),
      playerNickname: typeof parsed.playerNickname === 'string' ? parsed.playerNickname.slice(0, 20) : '',
      playerAvatar,
      utcDayKey,
      dailyScoreEarned: Math.max(0, Math.floor(Number(parsed.dailyScoreEarned) || 0)),
      dailyGamesCleared: Math.max(0, Math.floor(Number(parsed.dailyGamesCleared) || 0)),
      utcWeekKey,
      weeklyScoreEarned: Math.max(0, Math.floor(Number(parsed.weeklyScoreEarned) || 0)),
      weeklyGamesCleared: Math.max(0, Math.floor(Number(parsed.weeklyGamesCleared) || 0)),
      claimedCompetitionWeeks: Array.isArray(parsed.claimedCompetitionWeeks)
        ? parsed.claimedCompetitionWeeks.filter((x): x is string => typeof x === 'string' && /^\d{4}-W\d{2}$/.test(x))
        : [],
      dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates)
        ? Array.from(
            new Set(
              parsed.dailyCompletedDates.filter(
                (x): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
              )
            )
          ).sort()
        : [],
      dailyBestStreak: Math.max(0, Math.floor(Number(parsed.dailyBestStreak) || 0)),
      flawlessClears: Math.max(0, Math.floor(Number(parsed.flawlessClears) || 0)),
      hintsUsed: Math.max(0, Math.floor(Number(parsed.hintsUsed) || 0)),
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      arrowsClearedTotal: Math.max(0, Math.floor(Number(parsed.arrowsClearedTotal) || 0)),
      playtimeSeconds: Math.max(0, Math.floor(Number(parsed.playtimeSeconds) || 0)),
      loginStreakDays: Math.max(0, Math.floor(Number(parsed.loginStreakDays) || 0)),
      loginBestStreak: Math.max(0, Math.floor(Number(parsed.loginBestStreak) || 0)),
      lastLoginDate:
        typeof parsed.lastLoginDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastLoginDate)
          ? parsed.lastLoginDate
          : null,
      masterLevelsCleared: Math.max(0, Math.floor(Number(parsed.masterLevelsCleared) || 0)),
      extremeLevelsCleared: Math.max(0, Math.floor(Number(parsed.extremeLevelsCleared) || 0)),
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds)
        ? Array.from(
            new Set(
              parsed.unlockedAchievementIds.filter((x): x is string => typeof x === 'string')
            )
          )
        : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampFloat(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function isRecord(val: unknown): val is Record<number, number> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function getTotalStars(starsByLevel: Record<number, number>): number {
  let sum = 0;
  for (const key of Object.keys(starsByLevel)) {
    sum += Number(starsByLevel[Number(key)]) || 0;
  }
  return sum;
}

export function getDefeatedBossCount(bossStarsByLevel: Record<number, number>): number {
  let count = 0;
  for (const key of Object.keys(bossStarsByLevel)) {
    if ((Number(bossStarsByLevel[Number(key)]) || 0) > 0) count += 1;
  }
  return count;
}
