import { ChevronRight, Download, Share } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { canInstall, isInstalled, isIos, promptInstall } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled) return null;

  if (canInstall) {
    return (
      <button
        type="button"
        onClick={() => {
          void promptInstall();
        }}
        className="w-full min-h-[60px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#F6F9FD] transition-colors cursor-pointer"
      >
        <span className="h-10 w-10 rounded-xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center shrink-0">
          <Download className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold text-base text-[#0B2545] leading-snug">
            Install App
          </span>
          <span className="block text-xs text-[#64748B] truncate mt-0.5">
            Play full-screen and offline on this device
          </span>
        </span>
        <ChevronRight className="h-5 w-5 text-[#94A3B8] shrink-0" aria-hidden="true" />
      </button>
    );
  }

  if (isIos) {
    return (
      <div className="w-full">
        <button
          type="button"
          onClick={() => setShowIosGuide((v) => !v)}
          className="w-full min-h-[60px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#F6F9FD] transition-colors cursor-pointer"
        >
          <span className="h-10 w-10 rounded-xl bg-[#EDF3FB] text-[#1E56A0] flex items-center justify-center shrink-0">
            <Share className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-base text-[#0B2545] leading-snug">
              Add to Home Screen
            </span>
            <span className="block text-xs text-[#64748B] truncate mt-0.5">
              Tap Share, then Add to Home Screen
            </span>
          </span>
          <ChevronRight
            className={`h-5 w-5 text-[#94A3B8] shrink-0 transition-transform ${
              showIosGuide ? 'rotate-90' : ''
            }`}
            aria-hidden="true"
          />
        </button>
        {showIosGuide && (
          <div className="px-5 pb-4 text-xs text-[#4a6484] leading-relaxed">
            In Safari, tap the <strong>Share</strong> button at the bottom of the screen, scroll
            down, and select <strong>Add to Home Screen</strong> to launch Arrow Master 2027 like
            a native app.
          </div>
        )}
      </div>
    );
  }

  return null;
}
