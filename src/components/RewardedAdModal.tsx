import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Lightbulb,
  Loader2,
  PlaySquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AD_COIN_REWARD,
  AD_HINT_REWARD,
  getAdCooldownRemainingMs,
  getAdMobConfig,
  getRemainingDailyAds,
  isNativeAdMobAvailable,
  recordAdWatched,
  RewardKind,
  showNativeRewardedAd,
} from '../game/admob';
import { HINT_COIN_COST } from '../game/types';

interface RewardedAdModalProps {
  hints: number;
  coins: number;
  initialFocus?: RewardKind;
  onClaimAdReward: (kind: RewardKind) => void;
  onBuyHintWithCoins: () => void;
  onClose: () => void;
}

const TEST_AD_DURATION_SEC = 5;

export function RewardedAdModal({
  hints,
  coins,
  initialFocus,
  onClaimAdReward,
  onBuyHintWithCoins,
  onClose,
}: RewardedAdModalProps) {
  const [adState, setAdState] = useState<
    'idle' | 'playing' | 'loading' | 'rewarded' | 'cancelled' | 'error'
  >('idle');
  const [pendingReward, setPendingReward] = useState<RewardKind>(initialFocus ?? 'hints');
  const [secondsLeft, setSecondsLeft] = useState<number>(TEST_AD_DURATION_SEC);
  const [cooldownSec, setCooldownSec] = useState<number>(() =>
    Math.ceil(getAdCooldownRemainingMs() / 1000)
  );
  const [remainingToday, setRemainingToday] = useState<number>(() => getRemainingDailyAds());
  const [lastEarnedText, setLastEarnedText] = useState<string>('');
  const adConfig = getAdMobConfig();

  useEffect(() => {
    const tick = window.setInterval(() => {
      setCooldownSec(Math.ceil(getAdCooldownRemainingMs() / 1000));
    }, 500);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (adState !== 'playing') return;
    if (secondsLeft <= 0) {
      recordAdWatched();
      setRemainingToday(getRemainingDailyAds());
      setCooldownSec(Math.ceil(getAdCooldownRemainingMs() / 1000));
      onClaimAdReward(pendingReward);
      setLastEarnedText(
        pendingReward === 'hints'
          ? `+${AD_HINT_REWARD} Hints added`
          : `+${AD_COIN_REWARD} Bonus Coins added`
      );
      setAdState('rewarded');
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [adState, onClaimAdReward, pendingReward, secondsLeft]);

  const startRewardedAd = async (kind: RewardKind) => {
    if (cooldownSec > 0 || remainingToday <= 0) return;
    setPendingReward(kind);

    if (isNativeAdMobAvailable()) {
      setAdState('loading');
      const result = await showNativeRewardedAd();
      if (result === 'rewarded') {
        recordAdWatched();
        setRemainingToday(getRemainingDailyAds());
        setCooldownSec(Math.ceil(getAdCooldownRemainingMs() / 1000));
        onClaimAdReward(kind);
        setLastEarnedText(
          kind === 'hints'
            ? `+${AD_HINT_REWARD} Hints added`
            : `+${AD_COIN_REWARD} Bonus Coins added`
        );
        setAdState('rewarded');
      } else if (result === 'error') {
        setAdState('error');
      } else {
        setAdState('cancelled');
      }
      return;
    }

    // Web preview fallback: clearly labeled Google AdMob Test Rewarded Ad simulator
    setSecondsLeft(TEST_AD_DURATION_SEC);
    setAdState('playing');
  };

  const canWatchAd = cooldownSec <= 0 && remainingToday > 0;
  const canBuyHint = coins >= HINT_COIN_COST;
  const progressPct = ((TEST_AD_DURATION_SEC - secondsLeft) / TEST_AD_DURATION_SEC) * 100;

  if (adState === 'playing') {
    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#07162C]/92 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label="AdMob Test Rewarded Ad"
      >
        <div className="w-full max-w-sm rounded-[28px] bg-[#0B2545] border border-white/15 p-6 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30">
              Test Ad · AdMob
            </span>
            <button
              type="button"
              onClick={() => setAdState('cancelled')}
              className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white/90 cursor-pointer"
            >
              Close early
            </button>
          </div>

          <div className="my-7 text-center">
            <div className="relative h-20 w-20 mx-auto rounded-3xl bg-gradient-to-br from-[#2563EB] to-[#1E56A0] flex items-center justify-center shadow-lg">
              {pendingReward === 'hints' ? (
                <Lightbulb className="h-10 w-10 text-white" aria-hidden="true" />
              ) : (
                <Coins className="h-10 w-10 text-amber-200" aria-hidden="true" />
              )}
            </div>
            <h2 className="font-display text-2xl font-extrabold mt-4">
              {pendingReward === 'hints'
                ? `Earning +${AD_HINT_REWARD} Hints`
                : `Earning +${AD_COIN_REWARD} Coins`}
            </h2>
            <p className="text-sm text-blue-100/80 mt-1.5 tabular-nums">
              {secondsLeft > 0
                ? `Reward unlocks in ${secondsLeft}s`
                : 'Granting reward…'}
            </p>
          </div>

          <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#60A5FA] to-[#FDE68A] transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(8, progressPct))}%` }}
            />
          </div>

          <p className="text-[11px] text-blue-100/60 text-center mt-4 leading-relaxed">
            Closing before the timer finishes grants no reward. Official test unit:{' '}
            <span className="font-mono">{adConfig.rewardedUnitId.split('/').pop()}</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2545]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Free Rewards"
      onClick={onClose}
    >
      <div
        className="card-3d-white animate-pop-in w-full max-w-sm rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-b border-[#e9f0f8]">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#0B2545] leading-none">
              Hints &amp; Coins
            </h2>
            <p className="text-xs text-[#64748B] mt-1 tabular-nums">
              {hints} hints · {coins.toLocaleString()} coins saved
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-xl bg-[#F4F7FB] hover:bg-[#E6EEF8] flex items-center justify-center text-[#0B2545] shrink-0 cursor-pointer"
            aria-label="Close rewards"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
          {adState === 'rewarded' && (
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5 flex items-center gap-2.5 text-[#065F46]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <div className="text-xs sm:text-sm font-semibold">
                {lastEarnedText}! Saved permanently on this device.
              </div>
            </div>
          )}

          {adState === 'loading' && (
            <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-3.5 flex items-center gap-2.5 text-xs font-semibold text-[#1E56A0]">
              <Loader2 className="h-4.5 w-4.5 animate-spin shrink-0" aria-hidden="true" />
              <span>Loading rewarded video ad…</span>
            </div>
          )}

          {adState === 'error' && (
            <div className="rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] p-3.5 text-xs font-medium text-[#9F1239]">
              Ad couldn&apos;t load right now. Please check your internet connection and try again.
            </div>
          )}

          {adState === 'cancelled' && (
            <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-3.5 text-xs font-medium text-[#9A3412]">
              Ad closed early — no reward was granted. Watch a full ad anytime to claim your bonus.
            </div>
          )}

          {/* Watch Ad for +2 Hints */}
          <button
            type="button"
            disabled={!canWatchAd || adState === 'loading'}
            onClick={() => void startRewardedAd('hints')}
            className={`w-full rounded-2xl border p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
              initialFocus === 'hints'
                ? 'bg-[#EFF6FF] border-[#93C5FD]'
                : 'bg-white border-[#e2eaf4] hover:bg-[#F6F9FD]'
            }`}
          >
            <span className="h-11 w-11 rounded-xl bg-[#1E56A0] text-white flex items-center justify-center shrink-0">
              <Lightbulb className="h-5.5 w-5.5" aria-hidden="true" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-sm text-[#0B2545]">
                +{AD_HINT_REWARD} Free Hints
              </span>
              <span className="block text-xs text-[#64748B] mt-0.5">
                {cooldownSec > 0
                  ? `Next ad ready in ${cooldownSec}s`
                  : remainingToday <= 0
                    ? 'Daily ad limit reached'
                    : 'Watch a short opt-in video ad'}
              </span>
            </span>
            <span className="h-9 px-3 rounded-xl bg-[#0B2545] text-white text-xs font-bold flex items-center gap-1 shrink-0">
              <PlaySquare className="h-3.5 w-3.5" aria-hidden="true" />
              Watch
            </span>
          </button>

          {/* Watch Ad for +50 Bonus Coins */}
          <button
            type="button"
            disabled={!canWatchAd || adState === 'loading'}
            onClick={() => void startRewardedAd('coins')}
            className={`w-full rounded-2xl border p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
              initialFocus === 'coins'
                ? 'bg-[#EFF6FF] border-[#93C5FD]'
                : 'bg-white border-[#e2eaf4] hover:bg-[#F6F9FD]'
            }`}
          >
            <span className="h-11 w-11 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
              <Coins className="h-5.5 w-5.5" aria-hidden="true" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-sm text-[#0B2545]">
                +{AD_COIN_REWARD} Bonus Coins
              </span>
              <span className="block text-xs text-[#64748B] mt-0.5">
                {cooldownSec > 0
                  ? `Next ad ready in ${cooldownSec}s`
                  : remainingToday <= 0
                    ? 'Daily ad limit reached'
                    : 'Watch a short opt-in video ad'}
              </span>
            </span>
            <span className="h-9 px-3 rounded-xl bg-[#0B2545] text-white text-xs font-bold flex items-center gap-1 shrink-0">
              <PlaySquare className="h-3.5 w-3.5" aria-hidden="true" />
              Watch
            </span>
          </button>

          {/* Exchange saved coins for a hint */}
          <button
            type="button"
            disabled={!canBuyHint}
            onClick={() => {
              onBuyHintWithCoins();
              setAdState('idle');
            }}
            className="w-full rounded-2xl border border-[#e2eaf4] bg-[#F8FAFC] hover:bg-[#F1F5F9] p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="h-11 w-11 rounded-xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center shrink-0">
              <Coins className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-sm text-[#0B2545]">
                Get +1 Hint with Coins
              </span>
              <span className="block text-xs text-[#64748B] mt-0.5 tabular-nums">
                {canBuyHint
                  ? `Exchange ${HINT_COIN_COST} coins for 1 hint`
                  : `Need ${HINT_COIN_COST - coins} more coins`}
              </span>
            </span>
            <span className="text-xs font-bold text-[#1E56A0] tabular-nums shrink-0">
              {HINT_COIN_COST}
            </span>
          </button>

          <div className="pt-2 flex items-start gap-2 text-[11px] text-[#64748B] leading-relaxed">
            <ShieldCheck className="h-4 w-4 text-[#1E56A0] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Ads are always optional and use{' '}
              {adConfig.isTesting ? 'Google AdMob test mode during development' : 'Google AdMob'}.
              Remaining today: <strong className="text-[#0B2545] tabular-nums">{remainingToday}</strong>.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
