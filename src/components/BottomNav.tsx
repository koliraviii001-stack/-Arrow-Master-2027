import { CalendarDays, Home, User } from 'lucide-react';

export type MainTab = 'main' | 'daily' | 'me';

interface BottomNavProps {
  activeTab: MainTab;
  hasDailyPending: boolean;
  onSelectTab: (tab: MainTab) => void;
}

export function BottomNav({ activeTab, hasDailyPending, onSelectTab }: BottomNavProps) {
  const tabs: Array<{ id: MainTab; label: string; icon: typeof Home }> = [
    { id: 'main', label: 'Main', icon: Home },
    { id: 'daily', label: 'Daily', icon: CalendarDays },
    { id: 'me', label: 'Me', icon: User },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="shrink-0 w-full bg-white/95 backdrop-blur-md border-t border-[#e2eaf4] z-30"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}
    >
      <div className="max-w-lg mx-auto grid grid-cols-3 h-15 items-center px-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#1E56A0]'
                  : 'text-[#64748B] hover:text-[#0B2545]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className={`h-5.5 w-5.5 transition-transform ${
                    isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'
                  }`}
                />
                {tab.id === 'daily' && hasDailyPending && (
                  <span
                    className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-[#2563EB] ring-2 ring-white"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className={`text-[11px] leading-none mt-1 whitespace-nowrap ${
                  isActive ? 'font-bold text-[#0B2545]' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
