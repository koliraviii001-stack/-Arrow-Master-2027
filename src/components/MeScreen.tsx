import {
  Award,
  ChevronRight,
  Coins,
  Gift,
  HelpCircle,
  Info,
  Lightbulb,
  Settings,
  ShieldCheck,
  Target,
  Trophy,
} from 'lucide-react';
import {
  evaluateAchievements,
  getXpLevelInfo,
  TOTAL_ACHIEVEMENTS,
} from '../game/achievements';
import { getAwards } from '../game/awards';
import { computeDailyStreak } from '../game/dailyChallenge';
import { PlayerProgress } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

export type MeModalKind =
  | 'awards'
  | 'achievements'
  | 'settings'
  | 'help'
  | 'about'
  | 'privacy';

interface MeScreenProps {
  progress: PlayerProgress;
  onOpenModal: (kind: MeModalKind) => void;
  onOpenRewards: () => void;
}

export function MeScreen({ progress, onOpenModal, onOpenRewards }: MeScreenProps) {
  const currentStreak = computeDailyStreak(progress.dailyCompletedDates);
  const awards = getAwards(progress, currentStreak);
  const evaluatedAchievements = evaluateAchievements(progress);
  const unlockedAwards = awards.filter((a) => a.unlocked).length;
  const completedAchievements = evaluatedAchievements.filter((a) => a.unlocked).length;
  const xpInfo = getXpLevelInfo(progress.xp);

  const progressRows: Array<{
    id: MeModalKind;
    title: string;
    subtitle: string;
    value: string;
    icon: typeof Award;
  }> = [
    {
      id: 'awards',
      title: 'Awards',
      subtitle: 'Trophies earned from your puzzles',
      value: `${unlockedAwards}/${awards.length}`,
      icon: Award,
    },
    {
      id: 'achievements',
      title: 'Achievements',
      subtitle: `Lv. ${xpInfo.level} · ${progress.xp.toLocaleString()} XP earned`,
      value: `${completedAchievements}/${TOTAL_ACHIEVEMENTS}`,
      icon: Target,
    },
  ];

  const utilityRows: Array<{
    id: MeModalKind;
    title: string;
    subtitle: string;
    icon: typeof Settings;
  }> = [
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'Sound, music, guide lines & haptics',
      icon: Settings,
    },
    {
      id: 'help',
      title: 'Help',
      subtitle: 'How to solve arrow maze puzzles',
      icon: HelpCircle,
    },
    {
      id: 'about',
      title: 'About Game',
      subtitle: 'Arrow Master 2027 details',
      icon: Info,
    },
    {
      id: 'privacy',
      title: 'Privacy',
      subtitle: 'How your local data is handled',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-3 pb-6">
      <div className="max-w-lg sm:max-w-xl md:max-w-2xl mx-auto flex flex-col gap-5">
        {/* Clean White & Blue Profile Header */}
        <section className="rounded-3xl bg-white border border-[#e2eaf4] p-5 shadow-[0_8px_24px_-14px_rgba(11,37,69,0.14)]">
          <div className="flex items-center gap-4">
            <div className="h-15 w-15 rounded-2xl bg-gradient-to-br from-[#1E56A0] to-[#0B2545] flex items-center justify-center text-white shadow-[0_6px_14px_-6px_rgba(11,37,69,0.45)] shrink-0">
              <Trophy className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0B2545] truncate">
                Arrow Master
              </h1>
              <p className="text-sm text-[#4a6484] mt-0.5 tabular-nums">
                Level {progress.currentLevel} · Lv. {xpInfo.level} ({progress.xp.toLocaleString()} XP)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-[#e9f0f8] text-center tabular-nums">
            <div>
              <p className="font-display text-xl font-extrabold text-[#0B2545]">
                {progress.totalCleared.toLocaleString()}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">Cleared</p>
            </div>
            <div className="border-x border-[#e9f0f8]">
              <p className="font-display text-xl font-extrabold text-[#1E56A0]">
                {currentStreak}d
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">Streak</p>
            </div>
            <div>
              <p className="font-display text-xl font-extrabold text-[#0B2545]">
                {progress.highestUnlocked.toLocaleString()}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">Best Level</p>
            </div>
          </div>
        </section>

        {/* Awards & Achievements */}
        <section
          aria-label="Awards and Achievements"
          className="rounded-3xl bg-white border border-[#e2eaf4] overflow-hidden shadow-[0_6px_20px_-14px_rgba(11,37,69,0.12)]"
        >
          {progressRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onOpenModal(row.id)}
                className={`w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#F6F9FD] transition-colors cursor-pointer ${
                  idx > 0 ? 'border-t border-[#edf2f9]' : ''
                }`}
              >
                <span className="h-10 w-10 rounded-xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-base text-[#0B2545] leading-snug">
                    {row.title}
                  </span>
                  <span className="block text-xs text-[#64748B] truncate mt-0.5">
                    {row.subtitle}
                  </span>
                </span>
                <span className="text-sm font-bold text-[#1E56A0] tabular-nums shrink-0">
                  {row.value}
                </span>
                <ChevronRight className="h-5 w-5 text-[#94A3B8] shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </section>

        {/* Saved Coins & Hints + Free Rewards */}
        <section
          aria-label="Rewards and Balance"
          className="rounded-3xl bg-white border border-[#e2eaf4] overflow-hidden shadow-[0_6px_20px_-14px_rgba(11,37,69,0.12)]"
        >
          <button
            type="button"
            onClick={onOpenRewards}
            className="w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#F6F9FD] transition-colors cursor-pointer"
          >
            <span className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <Gift className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-base text-[#0B2545] leading-snug">
                Free Hints &amp; Coins
              </span>
              <span className="block text-xs text-[#64748B] truncate mt-0.5 tabular-nums">
                Watch optional ad or exchange coins for hints
              </span>
            </span>
            <span className="flex items-center gap-2 text-xs font-bold tabular-nums shrink-0">
              <span className="inline-flex items-center gap-1 text-[#1E56A0]">
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                {progress.hints}
              </span>
              <span className="inline-flex items-center gap-1 text-[#B45309]">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {progress.coins.toLocaleString()}
              </span>
            </span>
            <ChevronRight className="h-5 w-5 text-[#94A3B8] shrink-0" aria-hidden="true" />
          </button>
        </section>

        {/* Settings, Help, About Game & Privacy */}
        <section
          aria-label="Settings and Information"
          className="rounded-3xl bg-white border border-[#e2eaf4] overflow-hidden shadow-[0_6px_20px_-14px_rgba(11,37,69,0.12)]"
        >
          {utilityRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onOpenModal(row.id)}
                className={`w-full min-h-[60px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#F6F9FD] transition-colors cursor-pointer ${
                  idx > 0 ? 'border-t border-[#edf2f9]' : ''
                }`}
              >
                <span className="h-10 w-10 rounded-xl bg-[#F4F7FB] text-[#0B2545] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-base text-[#0B2545] leading-snug">
                    {row.title}
                  </span>
                  <span className="block text-xs text-[#64748B] truncate mt-0.5">
                    {row.subtitle}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 text-[#94A3B8] shrink-0" aria-hidden="true" />
              </button>
            );
          })}
          <div className="border-t border-[#edf2f9]">
            <PWAInstallButton />
          </div>
        </section>
      </div>
    </div>
  );
}
