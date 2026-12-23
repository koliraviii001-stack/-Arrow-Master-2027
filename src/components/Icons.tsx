import React from 'react';
import { BossArchetype } from '../game/types';

export function HeartIcon({
  filled,
  shaking = false,
  size = 24,
}: {
  filled: boolean;
  shaking?: boolean;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={`shrink-0 transition-transform duration-200 ${shaking ? 'animate-heart-shake' : ''} ${
        filled ? 'scale-100' : 'scale-90 opacity-45'
      }`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heartFillGrad" x1="14" y1="4" x2="14" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5266" />
          <stop offset="55%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
      </defs>
      {/* 3D shadow lip */}
      <path
        d="M14 25.2C13.6 25.2 13.2 25.05 12.9 24.8C7.6 20.4 3.4 16.5 3.4 11.4C3.4 7.7 6.3 4.8 9.9 4.8C11.9 4.8 13.3 5.7 14 6.9C14.7 5.7 16.1 4.8 18.1 4.8C21.7 4.8 24.6 7.7 24.6 11.4C24.6 16.5 20.4 20.4 15.1 24.8C14.8 25.05 14.4 25.2 14 25.2Z"
        fill={filled ? '#881337' : '#CBD5E1'}
        transform="translate(0, 1.3)"
      />
      {/* Main body */}
      <path
        d="M14 24.2C13.6 24.2 13.2 24.05 12.9 23.8C7.6 19.4 3.4 15.5 3.4 10.4C3.4 6.7 6.3 3.8 9.9 3.8C11.9 3.8 13.3 4.7 14 5.9C14.7 4.7 16.1 3.8 18.1 3.8C21.7 3.8 24.6 6.7 24.6 10.4C24.6 15.5 20.4 19.4 15.1 23.8C14.8 24.05 14.4 24.2 14 24.2Z"
        fill={filled ? 'url(#heartFillGrad)' : '#E2E8F0'}
      />
      {/* Specular shine */}
      {filled && (
        <ellipse
          cx="9.3"
          cy="8.9"
          rx="2.3"
          ry="1.4"
          transform="rotate(-32 9.3 8.9)"
          fill="rgba(255,255,255,0.52)"
        />
      )}
    </svg>
  );
}

export function StarIcon({
  filled,
  size = 24,
  delayMs = 0,
  animate = false,
}: {
  filled: boolean;
  size?: number;
  delayMs?: number;
  animate?: boolean;
}) {
  const gradId = filled ? `starGrad-${size}` : undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`shrink-0 ${animate && filled ? 'animate-star-pop' : ''}`}
      style={animate && filled ? { animationDelay: `${delayMs}ms` } : undefined}
      aria-hidden="true"
    >
      {filled && (
        <defs>
          <linearGradient id={gradId} x1="16" y1="3" x2="16" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M16 3.5L19.85 11.3L28.45 12.55L22.22 18.62L23.7 27.18L16 23.14L8.3 27.18L9.78 18.62L3.55 12.55L12.15 11.3L16 3.5Z"
        fill={filled ? '#B45309' : '#CBD5E1'}
        transform="translate(0, 1.8)"
      />
      <path
        d="M16 2.5L19.85 10.3L28.45 11.55L22.22 17.62L23.7 26.18L16 22.14L8.3 26.18L9.78 17.62L3.55 11.55L12.15 10.3L16 2.5Z"
        fill={filled ? `url(#${gradId})` : '#E2E8F0'}
      />
      {filled && (
        <path
          d="M16 5.2L18.4 10.1L16 14L12.2 10.6L16 5.2Z"
          fill="rgba(255,255,255,0.45)"
        />
      )}
    </svg>
  );
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="coinOuterGrad" x1="14" y1="3" x2="14" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="coinInnerGrad" x1="14" y1="6" x2="14" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* 3D coin rim */}
      <circle cx="14" cy="15.2" r="10.8" fill="#92400E" />
      <circle cx="14" cy="13.5" r="10.8" fill="url(#coinOuterGrad)" />
      <circle cx="14" cy="13.5" r="7.8" fill="url(#coinInnerGrad)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
      <path d="M14 9.5L15.25 12.1L18.1 12.5L16 14.5L16.5 17.3L14 15.95L11.5 17.3L12 14.5L9.9 12.5L12.75 12.1L14 9.5Z" fill="#FEF9C3" />
    </svg>
  );
}

export function DiamondIcon({ size = 20, className = '' }: { size?: number; className?: string }) {
  const uid = `dm-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-top`} x1="6" y1="4" x2="22" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`${uid}-bot`} x1="14" y1="11" x2="14" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>
      {/* 3D shadow lip */}
      <polygon points="7.5,5.5 20.5,5.5 25.5,12 14,26 2.5,12" fill="#0C4A6E" />
      {/* Main lower facets */}
      <polygon points="2.5,10.5 25.5,10.5 14,24.5" fill={`url(#${uid}-bot)`} />
      <polygon points="2.5,10.5 10,10.5 14,24.5" fill="#0284C7" opacity="0.65" />
      <polygon points="25.5,10.5 18,10.5 14,24.5" fill="#38BDF8" opacity="0.55" />
      {/* Center bright pavilion */}
      <polygon points="10,10.5 18,10.5 14,24.5" fill="#7DD3FC" opacity="0.45" />
      {/* Crown */}
      <polygon points="7.5,4 20.5,4 25.5,10.5 2.5,10.5" fill={`url(#${uid}-top)`} />
      <polygon points="10.5,4 17.5,4 18,10.5 10,10.5" fill="#E0F2FE" opacity="0.65" />
      {/* Crisp white glint */}
      <polygon points="9.2,6.2 12.2,6.2 10.7,9.2" fill="rgba(255,255,255,0.9)" />
    </svg>
  );
}

export function GiftChestIcon({ size = 40, mega = false }: { size?: number; mega?: boolean }) {
  const uid = `chest-${mega ? 'm' : 'n'}-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-box`} x1="24" y1="18" x2="24" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={mega ? '#FDE047' : '#38BDF8'} />
          <stop offset="100%" stopColor={mega ? '#D97706' : '#0369A1'} />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="24" y1="10" x2="24" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={mega ? '#FEF08A' : '#7DD3FC'} />
          <stop offset="100%" stopColor={mega ? '#F59E0B' : '#0284C7'} />
        </linearGradient>
      </defs>
      {/* 3D shadow */}
      <rect x="8" y="21" width="32" height="22" rx="5" fill={mega ? '#78350F' : '#0C4A6E'} />
      {/* Box body */}
      <rect x="8" y="19" width="32" height="21" rx="5" fill={`url(#${uid}-box)`} />
      {/* Vertical ribbon */}
      <rect x="20.5" y="19" width="7" height="21" fill={mega ? '#E11D48' : '#FEF08A'} />
      {/* Lid shadow */}
      <rect x="5" y="14" width="38" height="9" rx="3.5" fill={mega ? '#92400E' : '#075985'} />
      {/* Lid */}
      <rect x="5" y="12" width="38" height="8.5" rx="3.5" fill={`url(#${uid}-lid)`} />
      {/* Lid ribbon */}
      <rect x="20.5" y="12" width="7" height="8.5" fill={mega ? '#FB7185' : '#FEF9C3'} />
      {/* Bow loops */}
      <ellipse cx="18.5" cy="9.5" rx="6" ry="3.8" transform="rotate(-22 18.5 9.5)" fill={mega ? '#E11D48' : '#F59E0B'} />
      <ellipse cx="29.5" cy="9.5" rx="6" ry="3.8" transform="rotate(22 29.5 9.5)" fill={mega ? '#E11D48' : '#F59E0B'} />
      <circle cx="24" cy="11.5" r="3.4" fill={mega ? '#FEF08A' : '#FDE047'} />
      {/* Sparkle */}
      {mega && (
        <path
          d="M39 5L40.2 8.2L43.5 9.4L40.2 10.6L39 13.8L37.8 10.6L34.5 9.4L37.8 8.2L39 5Z"
          fill="#FEF08A"
        />
      )}
    </svg>
  );
}

export function LegendaryBadgeIcon({
  archetype,
  unlocked,
  size = 44,
}: {
  archetype: BossArchetype;
  unlocked: boolean;
  size?: number;
}) {
  const palette: Record<BossArchetype, { top: string; bot: string; lip: string; accent: string }> = {
    warden: { top: '#60A5FA', bot: '#1E40AF', lip: '#1E3A8A', accent: '#E0F2FE' },
    titan: { top: '#FDE047', bot: '#D97706', lip: '#92400E', accent: '#FFFBEB' },
    sentinel: { top: '#C4B5FD', bot: '#6D28D9', lip: '#4C1D95', accent: '#F5F3FF' },
    colossus: { top: '#67E8F9', bot: '#0E7490', lip: '#155E75', accent: '#ECFEFF' },
    emperor: { top: '#FBBF24', bot: '#9F1239', lip: '#4C0519', accent: '#FEF08A' },
  };
  const c = palette[archetype];
  const gid = `badge-${archetype}-${size}-${unlocked ? 'on' : 'off'}`;

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="24" y1="4" x2="24" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={unlocked ? c.top : '#CBD5E1'} />
          <stop offset="100%" stopColor={unlocked ? c.bot : '#94A3B8'} />
        </linearGradient>
      </defs>
      {/* 3D lip */}
      <path
        d="M24 5L40 12.5V25.5C40 34.5 32.8 40.8 24 44.5C15.2 40.8 8 34.5 8 25.5V12.5L24 5Z"
        fill={unlocked ? c.lip : '#64748B'}
        transform="translate(0, 2)"
      />
      {/* Shield face */}
      <path
        d="M24 3.5L40 11V24C40 33 32.8 39.3 24 43C15.2 39.3 8 33 8 24V11L24 3.5Z"
        fill={`url(#${gid})`}
        stroke={unlocked ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.3)'}
        strokeWidth="1.5"
      />
      {/* Inner crest */}
      <path
        d="M24 13L27.1 19.3L34 20.3L29 25.1L30.2 32L24 28.7L17.8 32L19 25.1L14 20.3L20.9 19.3L24 13Z"
        fill={unlocked ? c.accent : '#E2E8F0'}
        opacity={unlocked ? 0.96 : 0.65}
      />
    </svg>
  );
}

/** Tactile 3D dark-blue arrow maze emblem for the title screen. */
export function BrandEmblem() {
  return (
    <div className="relative flex items-center justify-center animate-float-slow select-none">
      <div
        className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-[28px] bg-white border border-[#dce6f4]"
        style={{
          boxShadow:
            '0 10px 0 #d5e1f2, 0 24px 44px -14px rgba(11, 37, 69, 0.25), inset 0 2px 0 rgba(255,255,255,0.95)',
        }}
      >
        <svg viewBox="0 0 96 96" className="h-16 w-16 sm:h-20 sm:w-20" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="embA" x1="16" y1="20" x2="72" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E56A0" />
              <stop offset="100%" stopColor="#0B2545" />
            </linearGradient>
            <linearGradient id="embB" x1="20" y1="68" x2="78" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#164682" />
              <stop offset="100%" stopColor="#091D38" />
            </linearGradient>
          </defs>
          {/* Extrusion shadows */}
          <path
            d="M22 68V34C22 27.373 27.373 22 34 22H58"
            stroke="#041126"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="translate(0, 4.5)"
          />
          <polygon points="75,26.5 52,13.5 52,39.5" fill="#041126" />
          {/* Main L-arrow 1 */}
          <path
            d="M22 68V34C22 27.373 27.373 22 34 22H58"
            stroke="url(#embA)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="75,22 52,9 52,35" fill="url(#embA)" />
          <path
            d="M22 62V34C22 27.373 27.373 22 34 22H55"
            stroke="rgba(186,230,253,0.45)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Extrusion shadow 2 */}
          <path
            d="M44 74H62C68.627 74 74 68.627 74 62V54"
            stroke="#041126"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="translate(0, 4.2)"
          />
          <polygon points="74,40.2 62,58.2 86,58.2" fill="#041126" />
          {/* Main arrow 2 */}
          <path
            d="M44 74H62C68.627 74 74 68.627 74 62V54"
            stroke="url(#embB)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="74,36 62,54 86,54" fill="url(#embB)" />
          <path
            d="M46 72H62C67.5 72 72 67.5 72 62V54"
            stroke="rgba(186,230,253,0.38)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
