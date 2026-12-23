export type Direction = 'up' | 'down' | 'left' | 'right';

export type ArrowColor =
  | 'navy'
  | 'teal'
  | 'coral'
  | 'violet'
  | 'emerald'
  | 'gold';

export type DifficultyTier =
  | 'Beginner'
  | 'Easy'
  | 'Medium'
  | 'Hard'
  | 'Expert'
  | 'Master'
  | 'Legendary'
  | 'Mythic'
  | 'Ascendant'
  | 'Infinite';

export type ObstacleKind = 'stone' | 'vault';

export interface Cell {
  x: number;
  y: number;
}

export interface ObstacleCell extends Cell {
  kind?: ObstacleKind;
}

export interface ArrowData {
  id: number;
  /** Ordered cells from tail (index 0) to head (last index). */
  cells: Cell[];
  /** Exit direction aligned with the final segment into the head. */
  dir: Direction;
  /** Subtle tint variant for visual depth among dark navy blues. */
  shade: 0 | 1 | 2;
  /** Visual color family — defaults to classic dark navy blue. */
  color?: ArrowColor;
  /** Bonus coins awarded immediately when this arrow escapes. */
  coinValue?: number;
}

export interface LevelData {
  level: number;
  width: number;
  height: number;
  shapeName: string;
  arrows: ArrowData[];
  /** Impassable 3D obstacles (stone pillars & steel vault blocks). */
  obstacles: ObstacleCell[];
  /** Optional moving patrol shields / traps (also used on high-tier & Trap levels). */
  movingObstacles?: MovingObstacle[];
  /** Active (non-masked) cell coordinates so the board can draw crisp socket dots. */
  activeCells: Cell[];
  /** Endless progression difficulty label. */
  difficulty: DifficultyTier;
  /** Special challenge level with extra obstacles, vivid colors, and boosted coin rewards. */
  isChallenge: boolean;
  /** Boss challenge level (every 25th level and frequent milestones in higher tiers). */
  isBoss: boolean;
  /** Subtitle for Challenge / Trap / Time Rush / Boss levels. */
  challengeLabel?: string;
  /** Optional countdown timer in seconds for Time Challenge levels. */
  timeLimitSec?: number;
}

export type BossArchetype =
  | 'warden'
  | 'titan'
  | 'sentinel'
  | 'colossus'
  | 'emperor';

export type HazardPattern = 'sweep' | 'surge' | 'blink' | 'twin_sync';

export interface MovingObstacle {
  id: number;
  /** Rail orientation: horizontal sweeps X, vertical sweeps Y. */
  axis: 'h' | 'v';
  /** Fixed coordinate perpendicular to rail axis. */
  fixed: number;
  /** Minimum cell index along rail axis (inclusive). */
  minPos: number;
  /** Maximum cell index along rail axis (inclusive). */
  maxPos: number;
  /** Patrol speed in full round-trip cycles per second. */
  speed: number;
  /** Starting phase in [0, 2*PI]. */
  phase: number;
  /** Movement / attack behavior pattern for smarter traps & bosses. */
  pattern?: HazardPattern;
  /** Visual hazard style on canvas. */
  hazardKind?: 'shield' | 'pulse' | 'sentry';
}

export interface BossLevelData extends LevelData {
  bossNumber: number; // 1..∞
  bossName: string;
  archetype: BossArchetype;
  attackPattern: HazardPattern;
  attackLabel: string;
  movingObstacles: MovingObstacle[];
  coinBounty: number;
  hintBounty: number;
  unlockAfterNormalLevel: number;
}

export interface LegendaryBadgeDef {
  id: string;
  name: string;
  requirement: number;
  archetype: BossArchetype;
}

export const LEGENDARY_BADGES: LegendaryBadgeDef[] = [
  { id: 'iron_breaker', name: 'Iron Breaker', requirement: 1, archetype: 'warden' },
  { id: 'solar_slayer', name: 'Solar Slayer', requirement: 10, archetype: 'titan' },
  { id: 'prism_conqueror', name: 'Prism Conqueror', requirement: 25, archetype: 'sentinel' },
  { id: 'frost_sovereign', name: 'Frost Sovereign', requirement: 50, archetype: 'colossus' },
  { id: 'eternal_legend', name: 'Eternal Legend', requirement: 100, archetype: 'emperor' },
];

export type ArrowSkinId =
  | 'classic'
  | 'sapphire'
  | 'emerald'
  | 'ruby'
  | 'amethyst'
  | 'frost'
  | 'obsidian_gold'
  | 'aurora';

export type SkinRarity = 'Classic' | 'Rare' | 'Epic' | 'Legendary';

export interface ArrowSkinPalette {
  top: string;
  mid: string;
  base: string;
  extrude: string;
  highlight: string;
  trail: string;
}

export interface ArrowSkinDef {
  id: ArrowSkinId;
  name: string;
  tagline: string;
  rarity: SkinRarity;
  diamondPrice: number;
  palettes: [ArrowSkinPalette, ArrowSkinPalette, ArrowSkinPalette];
  previewBg: string;
}

export const ARROW_SKINS: ArrowSkinDef[] = [
  {
    id: 'classic',
    name: 'Classic Navy',
    tagline: 'Timeless architectural blue',
    rarity: 'Classic',
    diamondPrice: 0,
    previewBg: '#EFF5FD',
    palettes: [
      { top: '#174A88', mid: '#0D2F59', base: '#081D3A', extrude: '#030E1F', highlight: 'rgba(186,230,253,0.42)', trail: '#3B82F6' },
      { top: '#1E5BA3', mid: '#123D73', base: '#0A2548', extrude: '#041227', highlight: 'rgba(191,219,254,0.48)', trail: '#60A5FA' },
      { top: '#103969', mid: '#0A2446', base: '#06172E', extrude: '#020B17', highlight: 'rgba(147,197,253,0.36)', trail: '#3B82F6' },
    ],
  },
  {
    id: 'sapphire',
    name: 'Ocean Sapphire',
    tagline: 'Bright azure crystal sheen',
    rarity: 'Rare',
    diamondPrice: 25,
    previewBg: '#ECFEFF',
    palettes: [
      { top: '#38BDF8', mid: '#0284C7', base: '#0369A1', extrude: '#082F49', highlight: 'rgba(224,242,254,0.62)', trail: '#38BDF8' },
      { top: '#22D3EE', mid: '#0891B2', base: '#0E7490', extrude: '#164E63', highlight: 'rgba(207,250,254,0.58)', trail: '#22D3EE' },
      { top: '#60A5FA', mid: '#2563EB', base: '#1D4ED8', extrude: '#1E3A8A', highlight: 'rgba(219,234,254,0.56)', trail: '#60A5FA' },
    ],
  },
  {
    id: 'emerald',
    name: 'Jade Circuit',
    tagline: 'Polished emerald glass',
    rarity: 'Rare',
    diamondPrice: 35,
    previewBg: '#ECFDF5',
    palettes: [
      { top: '#34D399', mid: '#059669', base: '#065F46', extrude: '#022C22', highlight: 'rgba(209,250,229,0.58)', trail: '#34D399' },
      { top: '#2DD4BF', mid: '#0D9488', base: '#115E59', extrude: '#042F2E', highlight: 'rgba(204,251,241,0.56)', trail: '#2DD4BF' },
      { top: '#4ADE80', mid: '#16A34A', base: '#15803D', extrude: '#052E16', highlight: 'rgba(220,252,231,0.54)', trail: '#4ADE80' },
    ],
  },
  {
    id: 'ruby',
    name: 'Crimson Pulse',
    tagline: 'Lacquer ruby & rose glow',
    rarity: 'Rare',
    diamondPrice: 45,
    previewBg: '#FFF1F2',
    palettes: [
      { top: '#FB7185', mid: '#E11D48', base: '#9F1239', extrude: '#4C0519', highlight: 'rgba(255,228,230,0.62)', trail: '#FB7185' },
      { top: '#F87171', mid: '#DC2626', base: '#991B1B', extrude: '#450A0A', highlight: 'rgba(254,226,226,0.58)', trail: '#F87171' },
      { top: '#F472B6', mid: '#DB2777', base: '#9D174D', extrude: '#500724', highlight: 'rgba(252,231,243,0.56)', trail: '#F472B6' },
    ],
  },
  {
    id: 'amethyst',
    name: 'Royal Amethyst',
    tagline: 'Deep violet jewel facets',
    rarity: 'Epic',
    diamondPrice: 60,
    previewBg: '#F5F3FF',
    palettes: [
      { top: '#A78BFA', mid: '#7C3AED', base: '#5B21B6', extrude: '#2E1065', highlight: 'rgba(237,233,254,0.62)', trail: '#A78BFA' },
      { top: '#C084FC', mid: '#9333EA', base: '#6B21A8', extrude: '#3B0764', highlight: 'rgba(243,232,255,0.6)', trail: '#C084FC' },
      { top: '#818CF8', mid: '#4F46E5', base: '#3730A3', extrude: '#1E1B4B', highlight: 'rgba(224,231,255,0.56)', trail: '#818CF8' },
    ],
  },
  {
    id: 'frost',
    name: 'Glacier Diamond',
    tagline: 'Faceted ice-diamond finish',
    rarity: 'Epic',
    diamondPrice: 80,
    previewBg: '#F0F9FF',
    palettes: [
      { top: '#BAE6FD', mid: '#38BDF8', base: '#0284C7', extrude: '#0C4A6E', highlight: 'rgba(255,255,255,0.82)', trail: '#7DD3FC' },
      { top: '#A5F3FC', mid: '#06B6D4', base: '#0E7490', extrude: '#164E63', highlight: 'rgba(255,255,255,0.78)', trail: '#67E8F9' },
      { top: '#C7D2FE', mid: '#6366F1', base: '#4338CA', extrude: '#1E1B4B', highlight: 'rgba(255,255,255,0.72)', trail: '#A5B4FC' },
    ],
  },
  {
    id: 'obsidian_gold',
    name: 'Obsidian Crown',
    tagline: 'Sleek onyx with gilded highlights',
    rarity: 'Legendary',
    diamondPrice: 110,
    previewBg: '#FFFBEB',
    palettes: [
      { top: '#334155', mid: '#0F172A', base: '#020617', extrude: '#000000', highlight: 'rgba(253,224,71,0.78)', trail: '#F59E0B' },
      { top: '#475569', mid: '#1E293B', base: '#0F172A', extrude: '#020617', highlight: 'rgba(254,240,138,0.72)', trail: '#FBBF24' },
      { top: '#27272A', mid: '#18181B', base: '#09090B', extrude: '#000000', highlight: 'rgba(251,191,36,0.8)', trail: '#FDE047' },
    ],
  },
  {
    id: 'aurora',
    name: 'Aurora Prism',
    tagline: 'Luminous teal, iris & rose',
    rarity: 'Legendary',
    diamondPrice: 150,
    previewBg: '#F5F3FF',
    palettes: [
      { top: '#5EEAD4', mid: '#0EA5E9', base: '#4338CA', extrude: '#1E1B4B', highlight: 'rgba(255,255,255,0.78)', trail: '#2DD4BF' },
      { top: '#F0ABFC', mid: '#8B5CF6', base: '#4F46E5', extrude: '#2E1065', highlight: 'rgba(255,255,255,0.76)', trail: '#E879F9' },
      { top: '#7DD3FC', mid: '#6366F1', base: '#9333EA', extrude: '#3B0764', highlight: 'rgba(255,255,255,0.78)', trail: '#38BDF8' },
    ],
  },
];

export interface DailyRewardDef {
  day: number; // 1..7
  coins: number;
  diamonds: number;
  hints: number;
  isMega?: boolean;
  label: string;
}

export const DAILY_REWARDS: DailyRewardDef[] = [
  { day: 1, coins: 100, diamonds: 5, hints: 0, label: 'Day 1' },
  { day: 2, coins: 150, diamonds: 8, hints: 0, label: 'Day 2' },
  { day: 3, coins: 225, diamonds: 12, hints: 1, label: 'Day 3' },
  { day: 4, coins: 300, diamonds: 16, hints: 0, label: 'Day 4' },
  { day: 5, coins: 400, diamonds: 22, hints: 1, label: 'Day 5' },
  { day: 6, coins: 550, diamonds: 30, hints: 2, label: 'Day 6' },
  { day: 7, coins: 1000, diamonds: 75, hints: 3, isMega: true, label: 'Day 7 Mega' },
];

export type AvatarId =
  | 'arrow'
  | 'crown'
  | 'diamond'
  | 'shield'
  | 'bolt'
  | 'star'
  | 'flame'
  | 'gem';

export const AVATAR_IDS: AvatarId[] = [
  'arrow',
  'crown',
  'diamond',
  'shield',
  'bolt',
  'star',
  'flame',
  'gem',
];

export const NICKNAME_PATTERN = /^[a-zA-Z0-9 _\-.]{2,20}$/;

export type LeaderboardPeriod = 'daily' | 'weekly' | 'all';

export interface WeeklyPrizeTier {
  label: string;
  minRank: number;
  maxRank: number;
  coins: number;
  diamonds: number;
  hints: number;
}

export const WEEKLY_PRIZE_TIERS: WeeklyPrizeTier[] = [
  { label: '1st Place · Gold', minRank: 1, maxRank: 1, coins: 1500, diamonds: 100, hints: 5 },
  { label: '2nd Place · Silver', minRank: 2, maxRank: 2, coins: 1000, diamonds: 65, hints: 3 },
  { label: '3rd Place · Bronze', minRank: 3, maxRank: 3, coins: 750, diamonds: 45, hints: 2 },
  { label: '4th–10th · Top 10', minRank: 4, maxRank: 10, coins: 400, diamonds: 25, hints: 1 },
];

export interface LeaderboardEntry {
  uid: string;
  nickname: string;
  avatarId: AvatarId;
  score: number;
  highestLevel?: number;
  gamesCleared?: number;
  bossesDefeated?: number;
  rank: number;
}

export interface PlayerProgress {
  currentLevel: number;
  highestUnlocked: number;
  totalScore: number;
  bestCombo: number;
  totalCleared: number;
  starsByLevel: Record<number, number>;
  bestLevelScore: Record<number, number>;
  hints: number;
  coins: number;
  soundEnabled: boolean;
  sfxVolume: number; // 0..1
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  showGuide: boolean;
  // Legendary Boss progression (added cleanly with backward-compatible defaults)
  bossHighestUnlocked: number;
  bossStarsByLevel: Record<number, number>;
  bossBestScore: Record<number, number>;
  badgesUnlocked: string[];
  // Diamond currency, Arrow Skins & Daily Login Rewards (backward-compatible)
  diamonds: number;
  unlockedSkins: ArrowSkinId[];
  equippedSkin: ArrowSkinId;
  dailyStreak: number; // 0..7 completed consecutive days in current cycle
  lastDailyClaimDate: string | null; // YYYY-MM-DD local date
  totalDailyClaims: number;
  // World Leaderboard profile & period score trackers (backward-compatible)
  playerNickname: string;
  playerAvatar: AvatarId;
  utcDayKey: string | null;
  dailyScoreEarned: number;
  dailyGamesCleared: number;
  utcWeekKey: string | null;
  weeklyScoreEarned: number;
  weeklyGamesCleared: number;
  claimedCompetitionWeeks: string[];
  // Complete Arrow Puzzle tracking (backward-compatible)
  dailyCompletedDates: string[];
  dailyBestStreak: number;
  flawlessClears: number;
  hintsUsed: number;
  hapticsEnabled: boolean;
  // Professional 43-Achievement & XP tracking (backward-compatible)
  arrowsClearedTotal: number;
  playtimeSeconds: number;
  loginStreakDays: number;
  loginBestStreak: number;
  lastLoginDate: string | null;
  masterLevelsCleared: number;
  extremeLevelsCleared: number;
  xp: number;
  unlockedAchievementIds: string[];
}

export type GameScreen = 'title' | 'playing';
export type ModalState =
  | 'none'
  | 'paused'
  | 'complete'
  | 'gameover'
  | 'levels'
  | 'settings'
  | 'bosses'
  | 'daily'
  | 'shop'
  | 'leaderboard'
  | 'account';

export interface BlockWarning {
  id: number;
  message: string;
  subMessage: string;
  critical: boolean;
}

export interface LevelCompleteStats {
  level: number;
  difficulty: DifficultyTier;
  stars: number;
  livesLeft: number;
  baseScore: number;
  lifeBonus: number;
  comboBonus: number;
  totalEarned: number;
  coinsEarned: number;
  diamondsEarned?: number;
  challengeBonusCoins: number;
  hintReward: number;
  goldArrowsCleared: number;
  isChallenge: boolean;
  isBoss: boolean;
  isLegendaryBoss?: boolean;
  bossNumber?: number;
  bossName?: string;
  bossArchetype?: BossArchetype;
  newBadge?: LegendaryBadgeDef | null;
  isNewBest: boolean;
  maxCombo: number;
}

export interface TierRange {
  id: DifficultyTier;
  label: string;
  start: number;
  end: number | null; // null = endless open-ended tier
}

export const TIER_RANGES: TierRange[] = [
  { id: 'Beginner', label: 'Beginner', start: 1, end: 200 },
  { id: 'Easy', label: 'Easy', start: 201, end: 500 },
  { id: 'Medium', label: 'Medium', start: 501, end: 900 },
  { id: 'Hard', label: 'Hard', start: 901, end: 1300 },
  { id: 'Expert', label: 'Expert', start: 1301, end: 1700 },
  { id: 'Master', label: 'Master', start: 1701, end: 1900 },
  { id: 'Legendary', label: 'Legendary', start: 1901, end: 2500 },
  { id: 'Mythic', label: 'Mythic', start: 2501, end: 3500 },
  { id: 'Ascendant', label: 'Ascendant', start: 3501, end: 5000 },
  { id: 'Infinite', label: 'Infinite', start: 5001, end: null },
];

export const MAX_LIVES = 3;
export const HINT_COIN_COST = 50;
