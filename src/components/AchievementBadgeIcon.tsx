import {
  Award,
  CalendarCheck,
  Clock,
  Crown,
  Flame,
  Gem,
  Heart,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  AchievementColorTheme,
  AchievementIconShape,
} from '../game/achievements';

interface AchievementBadgeIconProps {
  icon: AchievementIconShape;
  theme: AchievementColorTheme;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const THEME_CLASSES: Record<
  AchievementColorTheme,
  { bg: string; ring: string; shadow: string; text: string }
> = {
  bronze: {
    bg: 'bg-gradient-to-br from-[#FDBA74] via-[#EA580C] to-[#9A3412]',
    ring: 'ring-[#FED7AA]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(234,88,12,0.45)]',
    text: 'text-white',
  },
  emerald: {
    bg: 'bg-gradient-to-br from-[#6EE7B7] via-[#10B981] to-[#047857]',
    ring: 'ring-[#A7F3D0]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(16,185,129,0.45)]',
    text: 'text-white',
  },
  sapphire: {
    bg: 'bg-gradient-to-br from-[#60A5FA] via-[#2563EB] to-[#1E3A8A]',
    ring: 'ring-[#BFDBFE]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(37,99,235,0.45)]',
    text: 'text-white',
  },
  sky: {
    bg: 'bg-gradient-to-br from-[#7DD3FC] via-[#0EA5E9] to-[#0369A1]',
    ring: 'ring-[#BAE6FD]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(14,165,233,0.45)]',
    text: 'text-white',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#5EEAD4] via-[#14B8A6] to-[#0F766E]',
    ring: 'ring-[#99F6E4]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(20,184,166,0.45)]',
    text: 'text-white',
  },
  indigo: {
    bg: 'bg-gradient-to-br from-[#A5B4FC] via-[#6366F1] to-[#3730A3]',
    ring: 'ring-[#C7D2FE]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(99,102,241,0.45)]',
    text: 'text-white',
  },
  violet: {
    bg: 'bg-gradient-to-br from-[#C4B5FD] via-[#8B5CF6] to-[#5B21B6]',
    ring: 'ring-[#DDD6FE]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(139,92,246,0.45)]',
    text: 'text-white',
  },
  ruby: {
    bg: 'bg-gradient-to-br from-[#FDA4AF] via-[#E11D48] to-[#881337]',
    ring: 'ring-[#FECDD3]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(225,29,72,0.45)]',
    text: 'text-white',
  },
  rose: {
    bg: 'bg-gradient-to-br from-[#F9A8D4] via-[#EC4899] to-[#9D174D]',
    ring: 'ring-[#FBCFE8]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(236,72,153,0.42)]',
    text: 'text-white',
  },
  amber: {
    bg: 'bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309]',
    ring: 'ring-[#FEF08A]',
    shadow: 'shadow-[0_6px_14px_-4px_rgba(245,158,11,0.48)]',
    text: 'text-white',
  },
  gold: {
    bg: 'bg-gradient-to-br from-[#FEF08A] via-[#EAB308] to-[#A16207]',
    ring: 'ring-[#FEF9C3]',
    shadow: 'shadow-[0_6px_16px_-4px_rgba(234,179,8,0.55)]',
    text: 'text-white',
  },
  prism: {
    bg: 'bg-gradient-to-br from-[#38BDF8] via-[#8B5CF6] to-[#EC4899]',
    ring: 'ring-[#E0E7FF]',
    shadow: 'shadow-[0_8px_18px_-4px_rgba(139,92,246,0.55)]',
    text: 'text-white',
  },
};

function renderIconGlyph(icon: AchievementIconShape, className: string) {
  switch (icon) {
    case 'trophy':
      return <Trophy className={className} aria-hidden="true" />;
    case 'medal':
      return <Award className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} fill="currentColor" aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} fill="currentColor" aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'bolt':
      return <Zap className={className} fill="currentColor" aria-hidden="true" />;
    case 'heart':
      return <Heart className={className} fill="currentColor" aria-hidden="true" />;
    case 'gem':
      return <Gem className={className} aria-hidden="true" />;
    case 'calendar':
      return <CalendarCheck className={className} aria-hidden="true" />;
  }
}

export function AchievementBadgeIcon({
  icon,
  theme,
  unlocked,
  size = 'md',
}: AchievementBadgeIconProps) {
  const palette = THEME_CLASSES[theme];
  const boxSize =
    size === 'lg'
      ? 'h-16 w-16 rounded-[20px]'
      : size === 'sm'
        ? 'h-11 w-11 rounded-2xl'
        : 'h-13 w-13 rounded-2xl';
  const glyphSize =
    size === 'lg' ? 'h-8 w-8' : size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';

  if (!unlocked) {
    return (
      <span
        className={`relative ${boxSize} bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] ring-2 ring-[#E2E8F0] flex items-center justify-center shrink-0 text-[#94A3B8]`}
      >
        {renderIconGlyph(icon, glyphSize)}
      </span>
    );
  }

  return (
    <span
      className={`relative ${boxSize} ${palette.bg} ${palette.shadow} ring-2 ${palette.ring} flex items-center justify-center shrink-0 ${palette.text} overflow-hidden`}
    >
      {/* Subtle top gloss highlight */}
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
        aria-hidden="true"
      />
      <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
        {renderIconGlyph(icon, glyphSize)}
      </span>
      {theme === 'prism' || theme === 'gold' ? (
        <Sparkles
          className="absolute top-1 right-1 h-3 w-3 text-white/90"
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}
