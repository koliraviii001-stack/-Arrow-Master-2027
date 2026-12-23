/**
 * Google AdMob Rewarded Ads Integration (Policy-Compliant, Test Mode Default)
 *
 * Uses official Google AdMob Android TEST IDs during development:
 *   App ID:       ca-app-pub-3940256099942544~3347511713
 *   Rewarded ID:  ca-app-pub-3940256099942544/5224354917
 *
 * On Android (Capacitor + @capacitor-community/admob), this automatically
 * delegates to the native AdMob SDK. In web browser previews, it cleanly
 * reports `isNativeAdMobAvailable() === false` so the UI displays a clearly
 * labeled Test Rewarded Ad Simulator without faking native SDK revenue.
 */

export const ADMOB_TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
export const ADMOB_TEST_REWARDED_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917';

export const AD_HINT_REWARD = 2;
export const AD_COIN_REWARD = 50;
export const AD_COOLDOWN_MS = 10_000;
export const MAX_DAILY_REWARDED_ADS = 25;

const AD_META_KEY = 'arrow_master_2027_ad_meta_v1';

interface AdMetaState {
  dateKey: string;
  countToday: number;
  lastWatchedAt: number;
}

export type RewardKind = 'hints' | 'coins';

export interface AdMobConfig {
  appId: string;
  rewardedUnitId: string;
  isTesting: boolean;
}

export function getAdMobConfig(): AdMobConfig {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};
  const appId = (env.VITE_ADMOB_APP_ID || '').trim() || ADMOB_TEST_APP_ID;
  const rewardedUnitId =
    (env.VITE_ADMOB_REWARDED_UNIT_ID || '').trim() || ADMOB_TEST_REWARDED_UNIT_ID;
  const explicitMode = (env.VITE_ADMOB_TEST_MODE || '').trim().toLowerCase();
  const isTesting =
    explicitMode !== 'false' || rewardedUnitId === ADMOB_TEST_REWARDED_UNIT_ID;

  return {
    appId,
    rewardedUnitId,
    isTesting,
  };
}

interface NativeAdMobPlugin {
  initialize?: (opts: {
    requestTrackingAuthorization?: boolean;
    testingDevices?: string[];
    initializeForTesting?: boolean;
  }) => Promise<void>;
  requestConsentInfo?: () => Promise<{ status?: string; isConsentFormAvailable?: boolean }>;
  showConsentForm?: () => Promise<{ status?: string }>;
  prepareRewardVideoAd?: (opts: { adId: string; isTesting?: boolean }) => Promise<void>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | undefined>;
}

interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  Plugins?: {
    AdMob?: NativeAdMobPlugin;
  };
}

function getCapacitorAdMob(): NativeAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.AdMob ?? null;
}

export function isNativeAdMobAvailable(): boolean {
  const plugin = getCapacitorAdMob();
  return Boolean(plugin?.prepareRewardVideoAd && plugin?.showRewardVideoAd);
}

let initialized = false;

export async function initializeAdMob(): Promise<void> {
  if (initialized) return;
  const plugin = getCapacitorAdMob();
  if (!plugin?.initialize) return;

  const config = getAdMobConfig();
  try {
    await plugin.initialize({
      requestTrackingAuthorization: false,
      initializeForTesting: config.isTesting,
    });
    if (plugin.requestConsentInfo && plugin.showConsentForm) {
      const info = await plugin.requestConsentInfo();
      if (info?.isConsentFormAvailable) {
        await plugin.showConsentForm();
      }
    }
    initialized = true;
  } catch {
    // Fail gracefully if device is offline or consent form unavailable
  }
}

export type RewardedAdResult = 'rewarded' | 'dismissed' | 'error' | 'unavailable';

export async function showNativeRewardedAd(): Promise<RewardedAdResult> {
  const plugin = getCapacitorAdMob();
  if (!plugin?.prepareRewardVideoAd || !plugin?.showRewardVideoAd) {
    return 'unavailable';
  }

  await initializeAdMob();
  const config = getAdMobConfig();

  try {
    await plugin.prepareRewardVideoAd({
      adId: config.rewardedUnitId,
      isTesting: config.isTesting,
    });
  } catch {
    return 'error';
  }

  try {
    const reward = await plugin.showRewardVideoAd();
    return reward ? 'rewarded' : 'dismissed';
  } catch {
    return 'dismissed';
  }
}

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadAdMeta(): AdMetaState {
  const today = getTodayKey();
  if (typeof window === 'undefined') {
    return { dateKey: today, countToday: 0, lastWatchedAt: 0 };
  }
  try {
    const raw = window.localStorage.getItem(AD_META_KEY);
    if (!raw) return { dateKey: today, countToday: 0, lastWatchedAt: 0 };
    const parsed = JSON.parse(raw) as Partial<AdMetaState>;
    if (parsed.dateKey !== today) {
      return { dateKey: today, countToday: 0, lastWatchedAt: Number(parsed.lastWatchedAt) || 0 };
    }
    return {
      dateKey: today,
      countToday: Math.max(0, Math.floor(Number(parsed.countToday) || 0)),
      lastWatchedAt: Math.max(0, Number(parsed.lastWatchedAt) || 0),
    };
  } catch {
    return { dateKey: today, countToday: 0, lastWatchedAt: 0 };
  }
}

export function recordAdWatched(now = Date.now()): AdMetaState {
  const current = loadAdMeta();
  const next: AdMetaState = {
    dateKey: getTodayKey(),
    countToday: current.countToday + 1,
    lastWatchedAt: now,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AD_META_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }
  return next;
}

export function getAdCooldownRemainingMs(now = Date.now(), meta = loadAdMeta()): number {
  if (meta.lastWatchedAt <= 0) return 0;
  return Math.max(0, AD_COOLDOWN_MS - (now - meta.lastWatchedAt));
}

export function getRemainingDailyAds(meta = loadAdMeta()): number {
  return Math.max(0, MAX_DAILY_REWARDED_ADS - meta.countToday);
}
