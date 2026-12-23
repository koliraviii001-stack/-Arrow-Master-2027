import { useState } from 'react';
import {
  Award,
  Check,
  Eye,
  Heart,
  Info,
  Lightbulb,
  Lock,
  Music,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import { getAchievements, getAwards } from '../game/awards';
import { computeDailyStreak } from '../game/dailyChallenge';
import { PlayerProgress } from '../game/types';

function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2545]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="card-3d-white animate-pop-in w-full max-w-md rounded-[28px] max-h-[86vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-b border-[#e9f0f8]">
          <h2 className="font-display text-xl font-extrabold text-[#0B2545] truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-xl bg-[#F4F7FB] hover:bg-[#E6EEF8] flex items-center justify-center text-[#0B2545] shrink-0 cursor-pointer"
            aria-label={`Close ${title}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AwardsModal({
  progress,
  onClose,
}: {
  progress: PlayerProgress;
  onClose: () => void;
}) {
  const streak = computeDailyStreak(progress.dailyCompletedDates);
  const awards = getAwards(progress, streak);
  const unlocked = awards.filter((a) => a.unlocked).length;

  return (
    <ModalFrame title="Awards" onClose={onClose}>
      <p className="text-sm text-[#4a6484] mb-4 tabular-nums">
        {unlocked} of {awards.length} trophies unlocked
      </p>
      <div className="grid grid-cols-1 gap-2.5">
        {awards.map((item) => (
          <div
            key={item.id}
            className={`rounded-2xl border p-3.5 flex items-center gap-3.5 ${
              item.unlocked
                ? 'bg-[#F3F8FF] border-[#cfe0f7]'
                : 'bg-[#F8FAFC] border-[#e2eaf4] opacity-75'
            }`}
          >
            <span
              className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                item.unlocked
                  ? 'bg-[#1E56A0] text-white'
                  : 'bg-[#E2E8F0] text-[#64748B]'
              }`}
            >
              {item.unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-4.5 w-4.5" />}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-[#0B2545]">{item.title}</p>
              <p className="text-xs text-[#64748B] mt-0.5">{item.description}</p>
            </div>
            {item.unlocked && (
              <Check className="h-4.5 w-4.5 text-[#1E56A0] shrink-0 stroke-[2.6]" />
            )}
          </div>
        ))}
      </div>
    </ModalFrame>
  );
}

export function AchievementsModal({
  progress,
  onClose,
}: {
  progress: PlayerProgress;
  onClose: () => void;
}) {
  const streak = computeDailyStreak(progress.dailyCompletedDates);
  const items = getAchievements(progress, streak);
  const completed = items.filter((a) => a.completed).length;

  return (
    <ModalFrame title="Achievements" onClose={onClose}>
      <p className="text-sm text-[#4a6484] mb-4 tabular-nums">
        {completed} of {items.length} milestones completed
      </p>
      <div className="space-y-3">
        {items.map((a) => {
          const pct = Math.max(0, Math.min(100, (a.current / a.target) * 100));
          return (
            <div
              key={a.id}
              className="rounded-2xl border border-[#e2eaf4] bg-white p-3.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Target
                    className={`h-4.5 w-4.5 shrink-0 ${
                      a.completed ? 'text-[#1E56A0]' : 'text-[#94A3B8]'
                    }`}
                  />
                  <span className="font-semibold text-sm text-[#0B2545] truncate">
                    {a.title}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#1E56A0] tabular-nums shrink-0">
                  {a.current}/{a.target}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">{a.description}</p>
              <div className="mt-2.5 h-2 rounded-full bg-[#E6EEF8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#0B2545] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

interface SettingsModalProps {
  soundEnabled: boolean;
  sfxVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  showGuide: boolean;
  hapticsEnabled: boolean;
  onToggleSound: () => void;
  onChangeSfxVolume: (v: number) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (v: number) => void;
  onToggleGuide: () => void;
  onToggleHaptics: () => void;
  onResetRun: () => void;
  onClose: () => void;
}

export function SettingsModal({
  soundEnabled,
  sfxVolume,
  musicEnabled,
  musicVolume,
  showGuide,
  hapticsEnabled,
  onToggleSound,
  onChangeSfxVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleGuide,
  onToggleHaptics,
  onResetRun,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <ModalFrame title="Settings" onClose={onClose}>
      <div className="space-y-5">
        {/* Sound Effects */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#0B2545]">
              <Volume2 className="h-4.5 w-4.5 text-[#1E56A0]" />
              Sound Effects
            </span>
            <button
              type="button"
              onClick={onToggleSound}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-[#E2E8F0] text-[#475569]'
              }`}
            >
              {soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sfxVolume}
            disabled={!soundEnabled}
            onChange={(e) => onChangeSfxVolume(Number(e.target.value))}
            aria-label="Sound effects volume"
            className="audio-slider w-full"
            style={{
              background: `linear-gradient(to right, #1E56A0 0%, #1E56A0 ${sfxVolume * 100}%, #dce5f2 ${sfxVolume * 100}%, #dce5f2 100%)`,
            }}
          />
        </div>

        {/* Music */}
        <div className="space-y-2.5 pt-4 border-t border-[#edf2f9]">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#0B2545]">
              <Music className="h-4.5 w-4.5 text-[#1E56A0]" />
              Music
            </span>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                musicEnabled
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-[#E2E8F0] text-[#475569]'
              }`}
            >
              {musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={musicVolume}
            disabled={!musicEnabled}
            onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
            aria-label="Music volume"
            className="audio-slider w-full"
            style={{
              background: `linear-gradient(to right, #1E56A0 0%, #1E56A0 ${musicVolume * 100}%, #dce5f2 ${musicVolume * 100}%, #dce5f2 100%)`,
            }}
          />
        </div>

        {/* Guide Lines & Haptics */}
        <div className="space-y-3 pt-4 border-t border-[#edf2f9]">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#0B2545]">
              <Eye className="h-4.5 w-4.5 text-[#1E56A0]" />
              Guide Lines
            </span>
            <button
              type="button"
              onClick={onToggleGuide}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                showGuide
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-[#E2E8F0] text-[#475569]'
              }`}
            >
              {showGuide ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#0B2545]">
              <Smartphone className="h-4.5 w-4.5 text-[#1E56A0]" />
              Vibration Feedback
            </span>
            <button
              type="button"
              onClick={onToggleHaptics}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                hapticsEnabled
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-[#E2E8F0] text-[#475569]'
              }`}
            >
              {hapticsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Restart Run */}
        <div className="pt-4 border-t border-[#edf2f9]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-3d-surface w-full h-11 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#1E56A0]" />
              Restart From Level 1
            </button>
          ) : (
            <div className="rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] p-3.5 space-y-2.5 text-center">
              <p className="text-xs font-semibold text-[#9F1239]">
                Return current level back to Level 1? Your cleared awards stay saved.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-10 rounded-xl bg-white border border-[#e2eaf4] text-xs font-bold text-[#0B2545] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetRun();
                  }}
                  className="h-10 rounded-xl bg-[#E11D48] text-xs font-bold text-white cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}

export function HelpModal({ onClose }: { onClose: () => void }) {
  const tips = [
    {
      icon: Check,
      title: 'Tap Clear Arrows',
      body: 'Tap any dark blue arrow whose exit path is completely open to slide it off the board.',
    },
    {
      icon: Heart,
      title: 'Watch Your Three Hearts',
      body: 'If another arrow, pillar, or moving barrier blocks the path, you lose one heart.',
    },
    {
      icon: Lightbulb,
      title: 'Use Hint & Guide Lines',
      body: 'Tap Hint to highlight a guaranteed clear move, or turn on Lines to preview every exit path.',
    },
    {
      icon: Smartphone,
      title: 'Zoom Large Mazes',
      body: 'On large Master boards, use Zoom In and drag the canvas to inspect tight corners comfortably.',
    },
  ];

  return (
    <ModalFrame title="Help" onClose={onClose}>
      <div className="space-y-4">
        {tips.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.title} className="flex items-start gap-3">
              <span className="h-9 w-9 rounded-xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="font-semibold text-sm text-[#0B2545]">{t.title}</p>
                <p className="text-xs sm:text-sm text-[#4a6484] mt-0.5 leading-relaxed">
                  {t.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

export function AboutModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalFrame title="About Game" onClose={onClose}>
      <div className="space-y-4 text-sm text-[#4a6484] leading-relaxed">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center shrink-0">
            <Info className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display font-extrabold text-base text-[#0B2545]">
              ARROW MASTER 2027
            </p>
            <p className="text-xs text-[#64748B]">Endless Arrow Maze Puzzle</p>
          </div>
        </div>
        <p>
          Clear increasingly complex dark-blue arrow mazes with no level cap. Every puzzle is
          procedurally generated and verified solvable, paired with a unique Master Daily
          Challenge every day.
        </p>
        <p>
          Designed for smooth, responsive play across Android phones, tablets, and desktop
          browsers with automatic on-device saving.
        </p>
        <div className="pt-2 border-t border-[#edf2f9]">
          <a
            href="/arrow-master-2027-android-project.zip"
            download="arrow-master-2027-android-project.zip"
            className="btn-3d-surface w-full h-11 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 no-underline"
          >
            Download Android Project (.zip)
          </a>
          <p className="text-[11px] text-[#64748B] text-center mt-2">
            Includes full source code, Capacitor config, icons, Windows build script, and Play Store guide.
          </p>
        </div>
      </div>
    </ModalFrame>
  );
}

export function PrivacyModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalFrame title="Privacy" onClose={onClose}>
      <div className="space-y-4 text-sm text-[#4a6484] leading-relaxed">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-2xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <p className="font-semibold text-[#0B2545]">Your progress stays on your device</p>
        </div>
        <p>
          Arrow Master 2027 saves your current level, coins, hints, Daily Challenge completions,
          awards, achievements, and audio preferences locally on your device.
        </p>
        <p>
          No account sign-in is required to play. Optional rewarded video ads (powered by Google
          AdMob on Android, using test ads during development) play only when you choose to watch
          one for bonus hints or coins.
        </p>
        <p>
          Before production ads are shown in regions requiring consent (such as the EEA/UK),
          Google User Messaging Platform consent options will be presented. You can reset your
          current run at any time from Settings.
        </p>
      </div>
    </ModalFrame>
  );
}

export function ConfirmRestartModal({
  currentLevel,
  onCancel,
  onConfirm,
}: {
  currentLevel: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#0B2545]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Restart Game"
      onClick={onCancel}
    >
      <div
        className="card-3d-white animate-pop-in w-full max-w-xs rounded-[28px] p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="h-12 w-12 mx-auto rounded-2xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center">
          <RotateCcw className="h-5.5 w-5.5" />
        </span>
        <h2 className="font-display text-2xl font-extrabold text-[#0B2545] mt-3">
          Restart Game?
        </h2>
        <p className="text-sm text-[#4a6484] mt-2 leading-relaxed tabular-nums">
          This starts a fresh run from Level 1 instead of Level {currentLevel}. Your earned awards
          and Daily Challenge streak remain saved.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="btn-3d-surface h-12 rounded-2xl text-[#0B2545] text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-3d-navy h-12 rounded-2xl text-white text-sm font-bold cursor-pointer"
          >
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}
