import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  EvaluatedAchievement,
  evaluateAchievements,
  formatAchievementProgressValue,
  formatPlaytimeReadable,
  getXpLevelInfo,
  TOTAL_ACHIEVEMENTS,
} from '../game/achievements';
import { PlayerProgress } from '../game/types';
import { AchievementBadgeIcon } from './AchievementBadgeIcon';

type AchievementFilterTab = 'all' | 'suggested' | 'unlocked' | 'locked';

interface AchievementsPageProps {
  progress: PlayerProgress;
  onBack: () => void;
}

function AchievementCard({ item, highlight = false }: { item: EvaluatedAchievement; highlight?: boolean }) {
  const progressLabel = formatAchievementProgressValue(
    item.current,
    item.target,
    item.formatUnit
  );

  return (
    <article
      className={`rounded-2xl border p-3.5 sm:p-4 flex items-center gap-3.5 transition-colors ${
        item.unlocked
          ? 'bg-gradient-to-br from-[#F8FBFF] to-[#EEF5FF] border-[#CFE0F7] shadow-[0_4px_14px_-8px_rgba(30,86,160,0.22)]'
          : highlight
            ? 'bg-white border-[#CBDDF5] shadow-[0_6px_18px_-10px_rgba(11,37,69,0.16)]'
            : 'bg-white border-[#E4ECF6]'
      }`}
    >
      <AchievementBadgeIcon
        icon={item.icon}
        theme={item.theme}
        unlocked={item.unlocked}
        size="md"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-[15px] text-[#0B2545] leading-tight truncate">
              {item.name}
            </h3>
            <p className="text-xs text-[#546E8C] mt-0.5 leading-snug">
              {item.description}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-full shrink-0 tabular-nums ${
              item.unlocked
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : 'bg-[#EEF4FC] text-[#1E56A0]'
            }`}
          >
            {item.unlocked ? (
              <>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                +{item.xpReward.toLocaleString()} XP
              </>
            ) : (
              <>+{item.xpReward.toLocaleString()} XP</>
            )}
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-2.5">
          <div className="flex-1 h-2 rounded-full bg-[#E6EEF8] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                item.unlocked
                  ? 'bg-gradient-to-r from-[#10B981] to-[#059669]'
                  : highlight
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8]'
                    : 'bg-gradient-to-r from-[#3B82F6] to-[#0B2545]'
              }`}
              style={{ width: `${item.percent}%` }}
            />
          </div>
          <span className="text-[11px] font-bold tabular-nums shrink-0 text-[#0B2545]">
            {item.percent}%
          </span>
        </div>

        <div className="mt-1 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
          <span>{progressLabel}</span>
          {item.unlocked ? (
            <span className="font-semibold text-[#15803D]">Unlocked</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#64748B]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Locked
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function AchievementsPage({ progress, onBack }: AchievementsPageProps) {
  const [filter, setFilter] = useState<AchievementFilterTab>('all');

  const evaluated = useMemo(() => evaluateAchievements(progress), [progress]);
  const xpInfo = useMemo(() => getXpLevelInfo(progress.xp), [progress.xp]);

  const unlockedList = useMemo(
    () => evaluated.filter((a) => a.unlocked),
    [evaluated]
  );

  const lockedSorted = useMemo(
    () =>
      evaluated
        .filter((a) => !a.unlocked)
        .sort((a, b) => {
          if (b.percent !== a.percent) return b.percent - a.percent;
          return a.xpReward - b.xpReward;
        }),
    [evaluated]
  );

  // Suggested = up to 4 closest-to-unlock locked achievements
  const suggestedList = useMemo(() => lockedSorted.slice(0, 4), [lockedSorted]);
  const remainingLocked = useMemo(() => {
    const suggestedIds = new Set(suggestedList.map((s) => s.id));
    return lockedSorted.filter((a) => !suggestedIds.has(a.id));
  }, [lockedSorted, suggestedList]);

  const unlockedCount = unlockedList.length;
  const overallPercent = Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100);

  const tabs: Array<{ id: AchievementFilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: TOTAL_ACHIEVEMENTS },
    { id: 'suggested', label: 'Suggested', count: suggestedList.length },
    { id: 'unlocked', label: 'Unlocked', count: unlockedList.length },
    { id: 'locked', label: 'Locked', count: lockedSorted.length },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F6F9FD]">
      {/* Sticky Header */}
      <header className="shrink-0 bg-white border-b border-[#E4ECF6] px-3 sm:px-6 py-2.5 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="h-10 w-10 rounded-xl bg-[#F4F7FB] hover:bg-[#E6EEF8] text-[#0B2545] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          aria-label="Back to Me"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0B2545] leading-none truncate">
            Achievements
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {unlockedCount}/{TOTAL_ACHIEVEMENTS} unlocked · {progress.xp.toLocaleString()} XP
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FC] px-3 py-1.5 text-xs font-extrabold text-[#1E56A0] tabular-nums shrink-0">
          <Trophy className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
          {unlockedCount}/{TOTAL_ACHIEVEMENTS}
        </span>
      </header>

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4 pb-8">
        <div className="max-w-lg sm:max-w-2xl mx-auto flex flex-col gap-5">
          {/* Hero Summary Card */}
          <section className="rounded-3xl bg-gradient-to-br from-[#0B2545] via-[#133B6E] to-[#1E56A0] p-5 text-white shadow-[0_14px_32px_-16px_rgba(11,37,69,0.5)]">
            <div className="flex items-center gap-4">
              <AchievementBadgeIcon
                icon="trophy"
                theme="gold"
                unlocked={true}
                size="lg"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-display text-3xl font-extrabold leading-none tabular-nums">
                    {unlockedCount}
                    <span className="text-lg font-bold text-white/70">/{TOTAL_ACHIEVEMENTS}</span>
                  </p>
                  <span className="text-sm font-bold text-[#FDE68A] tabular-nums">
                    {overallPercent}% Complete
                  </span>
                </div>
                <p className="text-xs text-white/80 mt-1.5 truncate">
                  Lv. {xpInfo.level} · {xpInfo.title}
                </p>

                <div className="mt-2.5 h-2.5 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FDE68A] via-[#FACC15] to-[#F59E0B] transition-all duration-500"
                    style={{ width: `${Math.max(overallPercent > 0 ? 4 : 0, overallPercent)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/15 text-center tabular-nums">
              <div>
                <p className="font-display text-lg font-extrabold text-white">
                  {progress.xp.toLocaleString()}
                </p>
                <p className="text-[11px] text-white/75">Total XP</p>
              </div>
              <div className="border-x border-white/15">
                <p className="font-display text-lg font-extrabold text-[#FDE68A]">
                  {Math.max(progress.loginBestStreak, progress.loginStreakDays)}d
                </p>
                <p className="text-[11px] text-white/75">Best Streak</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-white inline-flex items-center gap-1 justify-center">
                  <Clock className="h-3.5 w-3.5 text-white/75" aria-hidden="true" />
                  {formatPlaytimeReadable(progress.playtimeSeconds)}
                </p>
                <p className="text-[11px] text-white/75">Playtime</p>
              </div>
            </div>
          </section>

          {/* Filter Pills */}
          <nav
            aria-label="Achievement sections"
            className="grid grid-cols-4 gap-1.5 bg-white p-1.5 rounded-2xl border border-[#E4ECF6]"
          >
            {tabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`h-10 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                    active
                      ? 'bg-[#0B2545] text-white shadow-sm'
                      : 'text-[#4a6484] hover:bg-[#F4F7FB]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      active ? 'text-white/80' : 'text-[#94A3B8]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Suggested Section */}
          {(filter === 'all' || filter === 'suggested') && suggestedList.length > 0 && (
            <section aria-labelledby="section-suggested" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2
                  id="section-suggested"
                  className="font-display text-base font-extrabold text-[#0B2545] flex items-center gap-1.5"
                >
                  <Sparkles className="h-4.5 w-4.5 text-[#2563EB]" aria-hidden="true" />
                  Suggested
                </h2>
                <span className="text-xs font-semibold text-[#64748B]">
                  Closest to unlocking
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {suggestedList.map((item) => (
                  <AchievementCard key={item.id} item={item} highlight />
                ))}
              </div>
            </section>
          )}

          {/* Unlocked Section */}
          {(filter === 'all' || filter === 'unlocked') && (
            <section aria-labelledby="section-unlocked" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2
                  id="section-unlocked"
                  className="font-display text-base font-extrabold text-[#0B2545] flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#10B981]" aria-hidden="true" />
                  Unlocked
                </h2>
                <span className="text-xs font-semibold text-[#15803D] tabular-nums">
                  {unlockedList.length} earned
                </span>
              </div>

              {unlockedList.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center">
                  <Trophy className="h-8 w-8 mx-auto text-[#CBD5E1]" aria-hidden="true" />
                  <p className="font-semibold text-sm text-[#0B2545] mt-2">
                    No trophies unlocked yet
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Clear your first puzzle to unlock First Escape and earn +50 XP!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {unlockedList.map((item) => (
                    <AchievementCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Locked Section */}
          {(filter === 'all' || filter === 'locked') && (
            <section aria-labelledby="section-locked" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2
                  id="section-locked"
                  className="font-display text-base font-extrabold text-[#0B2545] flex items-center gap-1.5"
                >
                  <Lock className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  Locked
                </h2>
                <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                  {filter === 'locked' ? lockedSorted.length : remainingLocked.length} remaining
                </span>
              </div>

              {(filter === 'locked' ? lockedSorted : remainingLocked).length === 0 ? (
                <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-6 text-center">
                  <p className="font-display font-extrabold text-base text-[#047857]">
                    All 43 achievements unlocked!
                  </p>
                  <p className="text-xs text-[#059669] mt-1">
                    You have mastered every milestone in Arrow Master 2027.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(filter === 'locked' ? lockedSorted : remainingLocked).map((item) => (
                    <AchievementCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
