import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDefeatedBossCount } from './storage';
import {
  AvatarId,
  AVATAR_IDS,
  LeaderboardEntry,
  LeaderboardPeriod,
  NICKNAME_PATTERN,
  PlayerProgress,
  WEEKLY_PRIZE_TIERS,
  WeeklyPrizeTier,
} from './types';

// ---- UTC Competition Period Helpers ----
export function getUtcDayKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO-8601 UTC week key formatted as YYYY-Www (e.g. 2026-W52). */
export function getUtcWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getPreviousUtcWeekKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime() - 7 * 86_400_000);
  return getUtcWeekKey(prev);
}

export function getMsUntilNextUtcDay(date: Date = new Date()): number {
  const next = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next - date.getTime());
}

export function getMsUntilNextUtcWeek(date: Date = new Date()): number {
  const utcDay = date.getUTCDay() || 7; // Mon=1 .. Sun=7
  const daysUntilNextMonday = 8 - utcDay;
  const nextMon = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + daysUntilNextMonday,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMon - date.getTime());
}

export function formatCompetitionCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) {
    return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getWeeklyPrizeForRank(rank: number): WeeklyPrizeTier | null {
  return WEEKLY_PRIZE_TIERS.find((t) => rank >= t.minRank && rank <= t.maxRank) ?? null;
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9 _\-.]/g, '').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, 20);
}

export function isValidNickname(name: string): boolean {
  return NICKNAME_PATTERN.test(name.trim());
}

export function deriveDefaultNickname(user: User): string {
  const candidate = sanitizeNickname(user.displayName || user.email?.split('@')[0] || '');
  if (candidate.length >= 2) return candidate;
  return `Player_${user.uid.slice(0, 4)}`;
}

// ---- Firestore Error Detection Helpers ----
export function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  );
}

function getCollectionPath(period: LeaderboardPeriod, now: Date = new Date()): string {
  if (period === 'daily') return `leaderboards_daily/${getUtcDayKey(now)}/entries`;
  if (period === 'weekly') return `leaderboards_weekly/${getUtcWeekKey(now)}/entries`;
  return 'leaderboards_all';
}

// ---- Read Real Top 100 Rankings (ZERO fake data!) ----
export async function fetchLeaderboardTop100(
  period: LeaderboardPeriod,
  overrideKey?: string
): Promise<LeaderboardEntry[]> {
  const now = new Date();
  const path =
    overrideKey && period === 'weekly'
      ? `leaderboards_weekly/${overrideKey}/entries`
      : overrideKey && period === 'daily'
        ? `leaderboards_daily/${overrideKey}/entries`
        : getCollectionPath(period, now);

  try {
    const q = query(collection(db, path), orderBy('score', 'desc'), limit(100));
    const snap = await getDocs(q);

    const raw: Omit<LeaderboardEntry, 'rank'>[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const score = Math.floor(Number(d.score) || 0);
      if (score < 0) return;
      const avatarId: AvatarId = AVATAR_IDS.includes(d.avatarId) ? d.avatarId : 'arrow';
      raw.push({
        uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
        nickname: typeof d.nickname === 'string' ? d.nickname : 'Player',
        avatarId,
        score,
        highestLevel: typeof d.highestLevel === 'number' ? d.highestLevel : undefined,
        gamesCleared: typeof d.gamesCleared === 'number' ? d.gamesCleared : undefined,
        bossesDefeated: typeof d.bossesDefeated === 'number' ? d.bossesDefeated : undefined,
      });
    });

    // Deterministic tie-breaker so rankings never flicker
    raw.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.uid.localeCompare(b.uid)));
    return raw.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  } catch (error) {
    if (isOfflineError(error)) {
      throw new Error('OFFLINE');
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Real-time bounded Top 100 leaderboard listener (onSnapshot, cleaned up via returned unsubscribe). */
export function subscribeLeaderboardTop100(
  period: LeaderboardPeriod,
  onEntries: (entries: LeaderboardEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = getCollectionPath(period, new Date());
  const q = query(collection(db, path), orderBy('score', 'desc'), limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const raw: Omit<LeaderboardEntry, 'rank'>[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const score = Math.floor(Number(d.score) || 0);
        if (score < 0) return;
        const avatarId: AvatarId = AVATAR_IDS.includes(d.avatarId) ? d.avatarId : 'arrow';
        raw.push({
          uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
          nickname: typeof d.nickname === 'string' ? d.nickname : 'Player',
          avatarId,
          score,
          highestLevel: typeof d.highestLevel === 'number' ? d.highestLevel : undefined,
          gamesCleared: typeof d.gamesCleared === 'number' ? d.gamesCleared : undefined,
          bossesDefeated: typeof d.bossesDefeated === 'number' ? d.bossesDefeated : undefined,
        });
      });
      raw.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.uid.localeCompare(b.uid)));
      onEntries(raw.map((entry, idx) => ({ ...entry, rank: idx + 1 })));
    },
    (error) => {
      if (isOfflineError(error)) {
        onError(new Error('OFFLINE'));
        return;
      }
      console.error('Leaderboard listener error:', path, error);
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  );
}

// ---- Private Player Profile ----
export interface CloudPlayerProfile {
  uid: string;
  nickname: string;
  avatarId: AvatarId;
}

export async function fetchPlayerProfile(uid: string): Promise<CloudPlayerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const avatarId: AvatarId = AVATAR_IDS.includes(d.avatarId) ? d.avatarId : 'arrow';
    return {
      uid: d.uid,
      nickname: typeof d.nickname === 'string' ? d.nickname : 'Player',
      avatarId,
    };
  } catch (error) {
    if (isOfflineError(error)) throw new Error('OFFLINE');
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePlayerProfile(
  user: User,
  rawNickname: string,
  avatarId: AvatarId
): Promise<CloudPlayerProfile> {
  const nickname = sanitizeNickname(rawNickname);
  if (!isValidNickname(nickname)) {
    throw new Error('Nickname must be 2–20 characters (letters, numbers, spaces, _ - .)');
  }
  const safeAvatar: AvatarId = AVATAR_IDS.includes(avatarId) ? avatarId : 'arrow';
  const path = `users/${user.uid}`;

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      await updateDoc(userRef, {
        nickname,
        avatarId: safeAvatar,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        ...(user.email ? { email: user.email.slice(0, 254) } : {}),
        nickname,
        avatarId: safeAvatar,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Best-effort profile propagation to existing leaderboard entries (verified Google players only)
    if (!user.isAnonymous && user.emailVerified) {
      const now = new Date();
      const dayKey = getUtcDayKey(now);
      const weekKey = getUtcWeekKey(now);
      await Promise.allSettled([
        propagateProfileUpdate(`leaderboards_all/${user.uid}`, nickname, safeAvatar),
        propagateProfileUpdate(`leaderboards_daily/${dayKey}/entries/${user.uid}`, nickname, safeAvatar),
        propagateProfileUpdate(`leaderboards_weekly/${weekKey}/entries/${user.uid}`, nickname, safeAvatar),
      ]);
    }

    return { uid: user.uid, nickname, avatarId: safeAvatar };
  } catch (error) {
    if (isOfflineError(error)) throw new Error('OFFLINE');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function propagateProfileUpdate(
  docPath: string,
  nickname: string,
  avatarId: AvatarId
): Promise<void> {
  const ref = doc(db, docPath);
  const existing = await getDoc(ref);
  if (!existing.exists()) return;
  await updateDoc(ref, {
    nickname,
    avatarId,
    updatedAt: serverTimestamp(),
  });
}

// ---- Sync Real Earned Scores to Daily, Weekly & All-Time ----
export async function syncPlayerScores(
  user: User,
  progress: PlayerProgress,
  profile: CloudPlayerProfile
): Promise<void> {
  if (!user.emailVerified) return;
  const now = new Date();
  const dayKey = getUtcDayKey(now);
  const weekKey = getUtcWeekKey(now);
  const bossesDefeated = Math.min(100_000_000, getDefeatedBossCount(progress.bossStarsByLevel));
  const highestLevel = Math.max(1, Math.min(1_000_000_000, Math.floor(progress.highestUnlocked)));
  const allTimeScore = Math.max(0, Math.min(10_000_000_000, Math.floor(progress.totalScore)));
  const dailyScore =
    progress.utcDayKey === dayKey
      ? Math.max(0, Math.min(500_000_000, Math.floor(progress.dailyScoreEarned)))
      : 0;
  const dailyGames =
    progress.utcDayKey === dayKey
      ? Math.max(0, Math.min(1_000_000, Math.floor(progress.dailyGamesCleared)))
      : 0;
  const weeklyScore =
    progress.utcWeekKey === weekKey
      ? Math.max(0, Math.min(1_000_000_000, Math.floor(progress.weeklyScoreEarned)))
      : 0;
  const weeklyGames =
    progress.utcWeekKey === weekKey
      ? Math.max(0, Math.min(10_000_000, Math.floor(progress.weeklyGamesCleared)))
      : 0;

  // Ensure /users/{uid} exists first
  const existingUser = await getDoc(doc(db, 'users', user.uid));
  if (!existingUser.exists()) {
    await savePlayerProfile(user, profile.nickname, profile.avatarId);
  }

  // 1. All-Time (matches tightened 50,000 single-update anti-tamper cap)
  await upsertMonotonic(
    `leaderboards_all/${user.uid}`,
    allTimeScore,
    50_000,
    5_000_000,
    (existing) => ({
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      score: existing ? Math.max(existing.score, allTimeScore) : allTimeScore,
      highestLevel: existing ? Math.max(existing.highestLevel || 1, highestLevel) : highestLevel,
      bossesDefeated: existing ? Math.max(existing.bossesDefeated || 0, bossesDefeated) : bossesDefeated,
      updatedAt: serverTimestamp(),
    }),
    () => ({
      uid: user.uid,
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      score: allTimeScore,
      highestLevel,
      bossesDefeated,
      updatedAt: serverTimestamp(),
    })
  );

  // 2. Daily (only write when player has score > 0 today)
  if (dailyScore > 0) {
    await upsertMonotonic(
      `leaderboards_daily/${dayKey}/entries/${user.uid}`,
      dailyScore,
      50_000,
      250_000,
      (existing) => ({
        nickname: profile.nickname,
        avatarId: profile.avatarId,
        score: existing ? Math.max(existing.score, dailyScore) : dailyScore,
        gamesCleared: existing ? Math.max(existing.gamesCleared || 0, dailyGames) : dailyGames,
        updatedAt: serverTimestamp(),
      }),
      () => ({
        uid: user.uid,
        dayKey,
        nickname: profile.nickname,
        avatarId: profile.avatarId,
        score: dailyScore,
        gamesCleared: dailyGames,
        updatedAt: serverTimestamp(),
      })
    );
  }

  // 3. Weekly Competition (only write when player has score > 0 this week)
  if (weeklyScore > 0) {
    await upsertMonotonic(
      `leaderboards_weekly/${weekKey}/entries/${user.uid}`,
      weeklyScore,
      50_000,
      500_000,
      (existing) => ({
        nickname: profile.nickname,
        avatarId: profile.avatarId,
        score: existing ? Math.max(existing.score, weeklyScore) : weeklyScore,
        gamesCleared: existing ? Math.max(existing.gamesCleared || 0, weeklyGames) : weeklyGames,
        bossesDefeated: existing ? Math.max(existing.bossesDefeated || 0, bossesDefeated) : bossesDefeated,
        updatedAt: serverTimestamp(),
      }),
      () => ({
        uid: user.uid,
        weekKey,
        nickname: profile.nickname,
        avatarId: profile.avatarId,
        score: weeklyScore,
        gamesCleared: weeklyGames,
        bossesDefeated,
        updatedAt: serverTimestamp(),
      })
    );
  }
}

async function upsertMonotonic(
  docPath: string,
  targetScore: number,
  maxDelta: number,
  maxCreateScore: number,
  buildUpdate: (existing: Record<string, number>) => Record<string, unknown>,
  buildCreate: () => Record<string, unknown>
): Promise<void> {
  try {
    const ref = doc(db, docPath);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      if (targetScore > maxCreateScore) return;
      await setDoc(ref, buildCreate());
      return;
    }
    const existing = snap.data() as Record<string, number>;
    const prevScore = Number(existing.score) || 0;
    if (targetScore < prevScore) return;
    if (targetScore - prevScore > maxDelta) return;
    const payload = buildUpdate(existing);
    // Skip no-op writes to stay ultra quota-friendly
    if (
      payload.score === prevScore &&
      (payload.highestLevel === undefined || payload.highestLevel === existing.highestLevel) &&
      (payload.bossesDefeated === undefined || payload.bossesDefeated === existing.bossesDefeated) &&
      (payload.gamesCleared === undefined || payload.gamesCleared === existing.gamesCleared)
    ) {
      return;
    }
    await updateDoc(ref, payload);
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ---- Weekly Top 10 Reward Verification & Claiming ----
export interface PendingCompetitionReward {
  weekKey: string;
  rank: number;
  score: number;
  prize: WeeklyPrizeTier;
}

export async function checkPendingWeeklyReward(
  uid: string,
  localClaimedWeeks: string[]
): Promise<PendingCompetitionReward | null> {
  const prevWeekKey = getPreviousUtcWeekKey();
  if (localClaimedWeeks.includes(prevWeekKey)) return null;

  try {
    // Check Firestore claim receipt first to block cross-device duplicate claims
    const claimSnap = await getDoc(doc(db, `users/${uid}/reward_claims/${prevWeekKey}`));
    if (claimSnap.exists()) return null;

    // Inspect the real completed previous week's Top 10
    const prevTop = await fetchLeaderboardTop100('weekly', prevWeekKey);
    const me = prevTop.slice(0, 10).find((e) => e.uid === uid && e.score > 0);
    if (!me) return null;

    const prize = getWeeklyPrizeForRank(me.rank);
    if (!prize) return null;

    return {
      weekKey: prevWeekKey,
      rank: me.rank,
      score: me.score,
      prize,
    };
  } catch {
    return null;
  }
}

export async function recordWeeklyRewardClaim(
  user: User,
  reward: PendingCompetitionReward
): Promise<void> {
  const path = `users/${user.uid}/reward_claims/${reward.weekKey}`;
  try {
    await setDoc(doc(db, path), {
      uid: user.uid,
      weekKey: reward.weekKey,
      rank: reward.rank,
      coinsAwarded: reward.prize.coins,
      diamondsAwarded: reward.prize.diamonds,
      hintsAwarded: reward.prize.hints,
      claimedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) throw new Error('OFFLINE');
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
