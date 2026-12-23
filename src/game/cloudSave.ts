import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getUtcDayKey, getUtcWeekKey, isOfflineError } from './leaderboard';
import { getDefeatedBossCount, getTotalStars } from './storage';
import { ARROW_SKINS, ArrowSkinId, LEGENDARY_BADGES, PlayerProgress } from './types';

const VALID_SKINS = new Set<string>(ARROW_SKINS.map((s) => s.id));
const VALID_BADGES = new Set<string>(LEGENDARY_BADGES.map((b) => b.id));
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEK_RE = /^\d{4}-W\d{2}$/;
const LOCAL_GUEST_KEY = 'arrow_master_2027_guest_session_v1';

export interface LocalGuestSession {
  active: boolean;
  guestId: string;
  nickname: string;
  createdAt: number;
}

export function isCloudEligibleUser(user: User | null): boolean {
  return Boolean(user && (user.emailVerified || user.isAnonymous));
}

export function loadLocalGuestSession(): LocalGuestSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_GUEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalGuestSession>;
    if (!parsed.active || typeof parsed.guestId !== 'string') return null;
    return {
      active: true,
      guestId: parsed.guestId.slice(0, 48),
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname.slice(0, 20) : 'Guest Player',
      createdAt: Number(parsed.createdAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveLocalGuestSession(nickname: string): LocalGuestSession {
  const existing = loadLocalGuestSession();
  const session: LocalGuestSession = {
    active: true,
    guestId: existing?.guestId || `guest_${Math.random().toString(36).slice(2, 10)}`,
    nickname: nickname.trim().slice(0, 20) || 'Guest Player',
    createdAt: existing?.createdAt || Date.now(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_GUEST_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage quota errors
    }
  }
  return session;
}

export function clearLocalGuestSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_GUEST_KEY);
  } catch {
    // Ignore storage errors
  }
}

function buildCloudSaveFields(uid: string, progress: PlayerProgress) {
  const unlockedSkins = Array.from(
    new Set<ArrowSkinId>(['classic', ...progress.unlockedSkins.filter((s) => VALID_SKINS.has(s))])
  ).slice(0, 20);
  const equippedSkin: ArrowSkinId = unlockedSkins.includes(progress.equippedSkin)
    ? progress.equippedSkin
    : 'classic';
  const badgesUnlocked = Array.from(
    new Set(progress.badgesUnlocked.filter((b) => VALID_BADGES.has(b)))
  ).slice(0, 10);
  const claimedWeeks = Array.from(
    new Set(progress.claimedCompetitionWeeks.filter((w) => WEEK_RE.test(w)))
  ).slice(0, 260);

  const base: Record<string, unknown> = {
    uid,
    currentLevel: Math.max(1, Math.min(1_000_000_000, Math.floor(progress.currentLevel))),
    highestUnlocked: Math.max(1, Math.min(1_000_000_000, Math.floor(progress.highestUnlocked))),
    totalScore: Math.max(0, Math.min(10_000_000_000, Math.floor(progress.totalScore))),
    bestCombo: Math.max(0, Math.min(1_000_000, Math.floor(progress.bestCombo))),
    totalCleared: Math.max(0, Math.min(1_000_000_000, Math.floor(progress.totalCleared))),
    totalStars: Math.max(0, Math.min(3_000_000_000, getTotalStars(progress.starsByLevel))),
    hints: Math.max(0, Math.min(99, Math.floor(progress.hints))),
    coins: Math.max(0, Math.min(100_000_000, Math.floor(progress.coins))),
    diamonds: Math.max(0, Math.min(10_000_000, Math.floor(progress.diamonds))),
    unlockedSkins,
    equippedSkin,
    dailyStreak: Math.max(0, Math.min(7, Math.floor(progress.dailyStreak))),
    totalDailyClaims: Math.max(0, Math.min(1_000_000, Math.floor(progress.totalDailyClaims))),
    bossHighestUnlocked: Math.max(1, Math.min(100_000_000, Math.floor(progress.bossHighestUnlocked))),
    bossesDefeated: Math.max(0, Math.min(100_000_000, getDefeatedBossCount(progress.bossStarsByLevel))),
    badgesUnlocked,
    dailyScoreEarned: Math.max(0, Math.min(500_000_000, Math.floor(progress.dailyScoreEarned))),
    dailyGamesCleared: Math.max(0, Math.min(1_000_000, Math.floor(progress.dailyGamesCleared))),
    weeklyScoreEarned: Math.max(0, Math.min(1_000_000_000, Math.floor(progress.weeklyScoreEarned))),
    weeklyGamesCleared: Math.max(0, Math.min(10_000_000, Math.floor(progress.weeklyGamesCleared))),
    claimedCompetitionWeeks: claimedWeeks,
    soundEnabled: Boolean(progress.soundEnabled),
    sfxVolume: Math.max(0, Math.min(1, Number.isFinite(progress.sfxVolume) ? progress.sfxVolume : 0.85)),
    musicEnabled: Boolean(progress.musicEnabled),
    musicVolume: Math.max(0, Math.min(1, Number.isFinite(progress.musicVolume) ? progress.musicVolume : 0.45)),
    showGuide: Boolean(progress.showGuide),
  };

  if (progress.lastDailyClaimDate && DAY_RE.test(progress.lastDailyClaimDate)) {
    base.lastDailyClaimDate = progress.lastDailyClaimDate;
  }
  if (progress.utcDayKey && DAY_RE.test(progress.utcDayKey)) {
    base.utcDayKey = progress.utcDayKey;
  }
  if (progress.utcWeekKey && WEEK_RE.test(progress.utcWeekKey)) {
    base.utcWeekKey = progress.utcWeekKey;
  }

  return base;
}

function sanitizeNumberMap(raw: Record<number, number>, maxEntries: number): Record<string, number> {
  const out: Record<string, number> = {};
  const keys = Object.keys(raw)
    .sort((a, b) => Number(b) - Number(a))
    .slice(0, maxEntries);
  for (const k of keys) {
    const v = Math.floor(Number(raw[Number(k)]) || 0);
    if (v > 0) out[k] = v;
  }
  return out;
}

export async function saveCloudProgress(
  user: User,
  progress: PlayerProgress,
  includeMaps = false
): Promise<boolean> {
  if (!isCloudEligibleUser(user)) return false;
  const mainPath = `users/${user.uid}/saves/main`;
  try {
    // Ensure parent profile exists (required by Firestore Master Gate)
    const profileSnap = await getDoc(doc(db, 'users', user.uid));
    if (!profileSnap.exists()) return false;

    const ref = doc(db, mainPath);
    const snap = await getDoc(ref);
    const fields = buildCloudSaveFields(user.uid, progress);

    if (!snap.exists()) {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as Record<string, unknown>;
      const prevScore = Number(existing.totalScore) || 0;
      const prevCoins = Number(existing.coins) || 0;
      const prevDiamonds = Number(existing.diamonds) || 0;
      const prevClaims = Number(existing.totalDailyClaims) || 0;
      const prevHighest = Number(existing.highestUnlocked) || 1;
      const prevBossHighest = Number(existing.bossHighestUnlocked) || 1;
      const prevSkins = Array.isArray(existing.unlockedSkins) ? existing.unlockedSkins : ['classic'];
      const prevBadges = Array.isArray(existing.badgesUnlocked) ? existing.badgesUnlocked : [];
      const prevWeeks = Array.isArray(existing.claimedCompetitionWeeks) ? existing.claimedCompetitionWeeks : [];

      // Keep monotonic invariants & stay within strict anti-tamper delta caps
      const nextScore = Math.max(prevScore, Math.min(prevScore + 50_000, Number(fields.totalScore)));
      const nextCoins = Math.min(prevCoins + 2500, Number(fields.coins));
      const nextDiamonds = Math.min(prevDiamonds + 150, Number(fields.diamonds));
      const nextClaims = Math.max(prevClaims, Math.min(prevClaims + 1, Number(fields.totalDailyClaims)));
      const nextSkins = Array.from(
        new Set([...prevSkins.filter((s): s is string => typeof s === 'string' && VALID_SKINS.has(s)), ...(fields.unlockedSkins as string[])])
      ).slice(0, 20);
      const nextBadges = Array.from(
        new Set([...prevBadges.filter((b): b is string => typeof b === 'string' && VALID_BADGES.has(b)), ...(fields.badgesUnlocked as string[])])
      ).slice(0, 10);
      const nextWeeks = Array.from(
        new Set([...prevWeeks.filter((w): w is string => typeof w === 'string' && WEEK_RE.test(w)), ...(fields.claimedCompetitionWeeks as string[])])
      ).slice(0, 260);

      const updatePayload: Record<string, unknown> = {
        ...fields,
        totalScore: nextScore,
        coins: nextCoins,
        diamonds: nextDiamonds,
        totalDailyClaims: nextClaims,
        highestUnlocked: Math.max(prevHighest, Number(fields.highestUnlocked)),
        bossHighestUnlocked: Math.max(prevBossHighest, Number(fields.bossHighestUnlocked)),
        unlockedSkins: nextSkins,
        badgesUnlocked: nextBadges,
        claimedCompetitionWeeks: nextWeeks,
        updatedAt: serverTimestamp(),
      };
      delete updatePayload.uid;
      await updateDoc(ref, updatePayload);
    }

    if (includeMaps) {
      const mapsPath = `users/${user.uid}/saves/maps`;
      const mapsRef = doc(db, mapsPath);
      const mapsSnap = await getDoc(mapsRef);
      const mapsPayload = {
        starsByLevel: sanitizeNumberMap(progress.starsByLevel, 2500),
        bestLevelScore: sanitizeNumberMap(progress.bestLevelScore, 2500),
        bossStarsByLevel: sanitizeNumberMap(progress.bossStarsByLevel, 500),
        bossBestScore: sanitizeNumberMap(progress.bossBestScore, 500),
        updatedAt: serverTimestamp(),
      };
      if (!mapsSnap.exists()) {
        await setDoc(mapsRef, { uid: user.uid, ...mapsPayload });
      } else {
        await updateDoc(mapsRef, mapsPayload);
      }
    }

    return true;
  } catch (error) {
    if (isOfflineError(error)) return false;
    handleFirestoreError(error, OperationType.WRITE, mainPath);
  }
}

function mergeNumberMaps(
  local: Record<number, number>,
  cloud?: Record<string, unknown>
): Record<number, number> {
  const merged: Record<number, number> = { ...local };
  if (!cloud || typeof cloud !== 'object') return merged;
  for (const key of Object.keys(cloud)) {
    const nKey = Number(key);
    if (!Number.isInteger(nKey) || nKey < 1) continue;
    const cVal = Math.floor(Number(cloud[key]) || 0);
    if (cVal > (merged[nKey] || 0)) {
      merged[nKey] = cVal;
    }
  }
  return merged;
}

export async function loadAndMergeCloudProgress(
  user: User,
  local: PlayerProgress
): Promise<{ merged: PlayerProgress; foundCloudSave: boolean }> {
  const mainPath = `users/${user.uid}/saves/main`;
  try {
    const [mainSnap, mapsSnap] = await Promise.all([
      getDoc(doc(db, mainPath)),
      getDoc(doc(db, `users/${user.uid}/saves/maps`)),
    ]);

    if (!mainSnap.exists() && !mapsSnap.exists()) {
      return { merged: local, foundCloudSave: false };
    }

    const c = (mainSnap.exists() ? mainSnap.data() : {}) as Record<string, unknown>;
    const m = (mapsSnap.exists() ? mapsSnap.data() : {}) as Record<string, unknown>;

    const cloudSkins = Array.isArray(c.unlockedSkins)
      ? c.unlockedSkins.filter((s): s is ArrowSkinId => typeof s === 'string' && VALID_SKINS.has(s))
      : [];
    const unlockedSkins = Array.from(new Set<ArrowSkinId>(['classic', ...local.unlockedSkins, ...cloudSkins]));
    const equippedSkin: ArrowSkinId =
      typeof c.equippedSkin === 'string' && unlockedSkins.includes(c.equippedSkin as ArrowSkinId)
        ? (c.equippedSkin as ArrowSkinId)
        : local.equippedSkin;

    const cloudBadges = Array.isArray(c.badgesUnlocked)
      ? c.badgesUnlocked.filter((b): b is string => typeof b === 'string' && VALID_BADGES.has(b))
      : [];
    const badgesUnlocked = Array.from(new Set([...local.badgesUnlocked, ...cloudBadges]));

    const cloudWeeks = Array.isArray(c.claimedCompetitionWeeks)
      ? c.claimedCompetitionWeeks.filter((w): w is string => typeof w === 'string' && WEEK_RE.test(w))
      : [];
    const claimedCompetitionWeeks = Array.from(new Set([...local.claimedCompetitionWeeks, ...cloudWeeks]));

    const localLastClaim = local.lastDailyClaimDate || '';
    const cloudLastClaim = typeof c.lastDailyClaimDate === 'string' ? c.lastDailyClaimDate : '';
    const useCloudDaily = cloudLastClaim > localLastClaim;

    const todayUtc = getUtcDayKey();
    const weekUtc = getUtcWeekKey();

    const merged: PlayerProgress = {
      ...local,
      currentLevel: Math.max(local.currentLevel, Math.floor(Number(c.currentLevel) || 1)),
      highestUnlocked: Math.max(local.highestUnlocked, Math.floor(Number(c.highestUnlocked) || 1)),
      totalScore: Math.max(local.totalScore, Math.floor(Number(c.totalScore) || 0)),
      bestCombo: Math.max(local.bestCombo, Math.floor(Number(c.bestCombo) || 0)),
      totalCleared: Math.max(local.totalCleared, Math.floor(Number(c.totalCleared) || 0)),
      hints: Math.max(local.hints, Math.min(99, Math.floor(Number(c.hints) || 0))),
      coins: Math.max(local.coins, Math.floor(Number(c.coins) || 0)),
      diamonds: Math.max(local.diamonds, Math.floor(Number(c.diamonds) || 0)),
      unlockedSkins,
      equippedSkin,
      dailyStreak: useCloudDaily
        ? Math.max(0, Math.min(7, Math.floor(Number(c.dailyStreak) || 0)))
        : local.dailyStreak,
      lastDailyClaimDate: useCloudDaily ? cloudLastClaim : local.lastDailyClaimDate,
      totalDailyClaims: Math.max(local.totalDailyClaims, Math.floor(Number(c.totalDailyClaims) || 0)),
      bossHighestUnlocked: Math.max(
        local.bossHighestUnlocked,
        Math.floor(Number(c.bossHighestUnlocked) || 1)
      ),
      badgesUnlocked,
      claimedCompetitionWeeks,
      starsByLevel: mergeNumberMaps(local.starsByLevel, m.starsByLevel as Record<string, unknown> | undefined),
      bestLevelScore: mergeNumberMaps(local.bestLevelScore, m.bestLevelScore as Record<string, unknown> | undefined),
      bossStarsByLevel: mergeNumberMaps(local.bossStarsByLevel, m.bossStarsByLevel as Record<string, unknown> | undefined),
      bossBestScore: mergeNumberMaps(local.bossBestScore, m.bossBestScore as Record<string, unknown> | undefined),
      utcDayKey: todayUtc,
      dailyScoreEarned: Math.max(
        local.utcDayKey === todayUtc ? local.dailyScoreEarned : 0,
        c.utcDayKey === todayUtc ? Math.floor(Number(c.dailyScoreEarned) || 0) : 0
      ),
      dailyGamesCleared: Math.max(
        local.utcDayKey === todayUtc ? local.dailyGamesCleared : 0,
        c.utcDayKey === todayUtc ? Math.floor(Number(c.dailyGamesCleared) || 0) : 0
      ),
      utcWeekKey: weekUtc,
      weeklyScoreEarned: Math.max(
        local.utcWeekKey === weekUtc ? local.weeklyScoreEarned : 0,
        c.utcWeekKey === weekUtc ? Math.floor(Number(c.weeklyScoreEarned) || 0) : 0
      ),
      weeklyGamesCleared: Math.max(
        local.utcWeekKey === weekUtc ? local.weeklyGamesCleared : 0,
        c.utcWeekKey === weekUtc ? Math.floor(Number(c.weeklyGamesCleared) || 0) : 0
      ),
    };

    return { merged, foundCloudSave: true };
  } catch (error) {
    if (isOfflineError(error)) throw new Error('OFFLINE');
    handleFirestoreError(error, OperationType.GET, mainPath);
  }
}

// ---- Live On-Demand Firebase Connection & Security Rules Test ----
export interface DbTestResult {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export async function runDatabaseHealthTest(user: User | null): Promise<DbTestResult[]> {
  const results: DbTestResult[] = [];

  // 1. Server reachability check
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    results.push({ id: 'conn', label: 'Firestore Connection', ok: true, detail: 'Online and responding' });
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    const offline = msg.includes('the client is offline');
    results.push({
      id: 'conn',
      label: 'Firestore Connection',
      ok: !offline,
      detail: offline ? 'Client is offline' : 'Connected (default-deny active)',
    });
  }

  // 2. Auth status
  const localGuest = !user ? loadLocalGuestSession() : null;
  results.push({
    id: 'auth',
    label: 'Player Authentication',
    ok: Boolean(isCloudEligibleUser(user) || localGuest),
    detail: user
      ? user.isAnonymous
        ? 'Guest session (private cloud sync)'
        : user.emailVerified
          ? 'Verified Google session'
          : 'Email verification required'
      : localGuest
        ? 'Local Guest (enable Anonymous Auth for cloud)'
        : 'Not signed in',
  });

  // 3. Leaderboard Top 100 bounded read queries
  const dayKey = getUtcDayKey();
  const weekKey = getUtcWeekKey();
  try {
    const [allSnap, daySnap, weekSnap] = await Promise.all([
      getDocs(query(collection(db, 'leaderboards_all'), orderBy('score', 'desc'), limit(100))),
      getDocs(query(collection(db, `leaderboards_daily/${dayKey}/entries`), orderBy('score', 'desc'), limit(100))),
      getDocs(query(collection(db, `leaderboards_weekly/${weekKey}/entries`), orderBy('score', 'desc'), limit(100))),
    ]);
    results.push({
      id: 'leaderboards',
      label: 'Daily / Weekly / All-Time Queries',
      ok: true,
      detail: `${daySnap.size} daily · ${weekSnap.size} weekly · ${allSnap.size} all-time`,
    });
  } catch (err) {
    results.push({
      id: 'leaderboards',
      label: 'Daily / Weekly / All-Time Queries',
      ok: false,
      detail: err instanceof Error ? err.message.slice(0, 60) : 'Query failed',
    });
  }

  if (user) {
    // 4. Private Profile read
    try {
      const pSnap = await getDoc(doc(db, 'users', user.uid));
      results.push({
        id: 'profile',
        label: 'Private Profile Read',
        ok: true,
        detail: pSnap.exists() ? 'Profile verified' : 'Ready to create on save',
      });
    } catch {
      results.push({
        id: 'profile',
        label: 'Private Profile Read',
        ok: false,
        detail: 'Permission denied',
      });
    }

    // 5. Private Cloud Save read
    try {
      const sSnap = await getDoc(doc(db, `users/${user.uid}/saves/main`));
      results.push({
        id: 'save',
        label: 'Cloud Save Read',
        ok: true,
        detail: sSnap.exists() ? 'Cloud backup found' : 'Ready to back up',
      });
    } catch {
      results.push({
        id: 'save',
        label: 'Cloud Save Read',
        ok: false,
        detail: 'Permission denied',
      });
    }
  }

  // 6. Negative security rules enforcement probe (reading another user's private doc MUST fail!)
  try {
    await getDoc(doc(db, 'users', '__security_probe_other_user__'));
    results.push({
      id: 'rules',
      label: 'Privacy Rule Enforcement',
      ok: false,
      detail: 'Warning: foreign profile was readable',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    const denied = msg.includes('permission') || msg.includes('insufficient');
    results.push({
      id: 'rules',
      label: 'Privacy Rule Enforcement',
      ok: denied,
      detail: denied ? 'Blocked foreign read as expected' : 'Probe inconclusive (offline?)',
    });
  }

  return results;
}
