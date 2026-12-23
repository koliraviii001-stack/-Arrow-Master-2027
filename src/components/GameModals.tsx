import { ArrowRight, CalendarDays, Home, Play, RotateCcw, Settings } from 'lucide-react';
import { DifficultyTier, MAX_LIVES } from '../game/types';
import { HeartIcon, StarIcon } from './Icons';

interface PauseModalProps {
  titleLabel: string;
  difficulty: DifficultyTier;
  onResume: () => void;
  onRestartLevel: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

export function PauseModal({
  titleLabel,
  difficulty,
  onResume,
  onRestartLevel,
  onOpenSettings,
  onGoHome,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#0B2545]/30 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      onClick={onResume}
    >
      <div
        className="card-3d-white animate-pop-in w-full max-w-xs rounded-[28px] p-7 text-center max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-semibold text-[#1E56A0] tabular-nums">
          {titleLabel} · {difficulty}
        </p>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0B2545] mt-1">
          Paused
        </h2>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="btn-3d-navy w-full h-13 rounded-2xl text-white font-display text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            Resume
          </button>

          <button
            type="button"
            onClick={onRestartLevel}
            className="btn-3d-surface w-full h-12 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="h-4.5 w-4.5 text-[#1E56A0]" />
            Restart Level
          </button>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-3d-surface h-12 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Settings className="h-4.5 w-4.5 text-[#1E56A0]" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="btn-3d-surface h-12 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Home className="h-4.5 w-4.5 text-[#1E56A0]" />
              <span>Home</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface WinModalProps {
  titleLabel: string;
  difficulty: DifficultyTier;
  isDaily: boolean;
  livesLeft: number;
  arrowsCleared: number;
  coinsEarned?: number;
  onPrimaryAction: () => void;
  onGoHome: () => void;
}

export function WinModal({
  titleLabel,
  difficulty,
  isDaily,
  livesLeft,
  arrowsCleared,
  coinsEarned = 0,
  onPrimaryAction,
  onGoHome,
}: WinModalProps) {
  const stars = livesLeft >= 3 ? 3 : livesLeft === 2 ? 2 : 1;
  const heading =
    stars === 3 ? 'Flawless!' : stars === 2 ? 'Great Clear!' : 'Well Done!';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#0B2545]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Puzzle Cleared"
    >
      <div className="card-3d-white animate-pop-in w-full max-w-xs rounded-[28px] p-7 text-center max-h-[90vh] overflow-y-auto">
        <p className="text-xs font-semibold text-[#1E56A0] tabular-nums">
          {titleLabel} · {difficulty}
        </p>

        <div className="flex items-end justify-center gap-3 mt-4 mb-3">
          {[1, 2, 3].map((s) => (
            <div key={s} className={s === 2 ? '-translate-y-2' : ''}>
              <StarIcon
                filled={s <= stars}
                size={s === 2 ? 50 : 38}
                animate
                delayMs={s * 110}
              />
            </div>
          ))}
        </div>

        <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0B2545]">
          {heading}
        </h2>

        <p className="text-sm text-[#4a6484] mt-2 tabular-nums">
          {arrowsCleared} arrows
          <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
          {livesLeft}/{MAX_LIVES} hearts
          {coinsEarned > 0 && (
            <>
              <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
              <span className="font-semibold text-[#B45309]">+{coinsEarned} coins</span>
            </>
          )}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="btn-3d-navy w-full h-13 rounded-2xl text-white font-display text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {isDaily ? (
              <>
                <CalendarDays className="h-5 w-5" />
                <span>Back to Daily</span>
              </>
            ) : (
              <>
                <span>Next Level</span>
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="btn-3d-surface w-full h-11 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="h-4 w-4 text-[#1E56A0]" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  titleLabel: string;
  difficulty: DifficultyTier;
  onTryAgain: () => void;
  onGoHome: () => void;
}

export function GameOverModal({
  titleLabel,
  difficulty,
  onTryAgain,
  onGoHome,
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#0B2545]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Out of Hearts"
    >
      <div className="card-3d-white animate-pop-in w-full max-w-xs rounded-[28px] p-7 text-center max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-center gap-2 mb-3">
          {[1, 2, 3].map((i) => (
            <HeartIcon key={i} filled={false} size={30} />
          ))}
        </div>

        <p className="text-xs font-semibold text-[#1E56A0] tabular-nums">
          {titleLabel} · {difficulty}
        </p>

        <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0B2545] mt-1">
          Out of Hearts
        </h2>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onTryAgain}
            className="btn-3d-navy w-full h-13 rounded-2xl text-white font-display text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <RotateCcw className="h-5 w-5" />
            Try Again
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="btn-3d-surface w-full h-11 rounded-2xl text-[#0B2545] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="h-4 w-4 text-[#1E56A0]" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
