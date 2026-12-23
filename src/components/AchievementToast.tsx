import { Sparkles, X } from 'lucide-react';
import { AchievementCatalogItem } from '../game/achievements';
import { AchievementBadgeIcon } from './AchievementBadgeIcon';

interface AchievementToastProps {
  achievement: AchievementCatalogItem;
  onDismiss: () => void;
  onOpenAchievements: () => void;
}

const SPARKLE_OFFSETS = [
  { tx: '-38px', ty: '-22px', color: '#FACC15', delay: '0ms' },
  { tx: '36px', ty: '-26px', color: '#38BDF8', delay: '40ms' },
  { tx: '-26px', ty: '28px', color: '#F472B6', delay: '70ms' },
  { tx: '32px', ty: '22px', color: '#34D399', delay: '20ms' },
  { tx: '0px', ty: '-36px', color: '#A78BFA', delay: '90ms' },
  { tx: '-44px', ty: '4px', color: '#FB923C', delay: '60ms' },
];

export function AchievementToast({
  achievement,
  onDismiss,
  onOpenAchievements,
}: AchievementToastProps) {
  return (
    <div
      className="pointer-events-none fixed top-[max(env(safe-area-inset-top,0px),12px)] left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-24px)] max-w-sm"
      role="status"
      aria-live="polite"
    >
      <div
        onClick={onOpenAchievements}
        className="pointer-events-auto animate-achievement-toast relative rounded-3xl bg-white border border-[#CFE0F7] p-3.5 shadow-[0_18px_40px_-12px_rgba(11,37,69,0.28)] flex items-center gap-3.5 cursor-pointer"
      >
        {/* Celebratory Sparkle Burst Particles */}
        <div className="pointer-events-none absolute left-8 top-1/2 -translate-y-1/2" aria-hidden="true">
          {SPARKLE_OFFSETS.map((s, idx) => (
            <span
              key={idx}
              className="animate-achievement-sparkle absolute block h-2 w-2 rounded-full"
              style={
                {
                  backgroundColor: s.color,
                  animationDelay: s.delay,
                  '--tx': s.tx,
                  '--ty': s.ty,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="animate-badge-pop relative z-10">
          <AchievementBadgeIcon
            icon={achievement.icon}
            theme={achievement.theme}
            unlocked={true}
            size="md"
          />
        </div>

        <div className="flex-1 min-w-0 relative z-10">
          <p className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#1E56A0]">
            <Sparkles className="h-3 w-3 text-[#EAB308]" aria-hidden="true" />
            Achievement Unlocked
          </p>
          <p className="font-display font-extrabold text-base text-[#0B2545] leading-tight truncate mt-0.5">
            {achievement.name}
          </p>
          <p className="text-xs font-bold text-[#15803D] tabular-nums mt-0.5">
            +{achievement.xpReward.toLocaleString()} XP earned
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="h-8 w-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Dismiss achievement notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
