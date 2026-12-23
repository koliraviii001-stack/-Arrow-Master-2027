import { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Flame, Play } from 'lucide-react';
import {
  buildMonthCalendar,
  computeDailyStreak,
  formatMonthYear,
  formatReadableDate,
  generateDailyPuzzle,
  getLocalDateKey,
} from '../game/dailyChallenge';

interface DailyScreenProps {
  completedDates: string[];
  bestStreak: number;
  onPlayDaily: (dateKey: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function DailyScreen({
  completedDates,
  bestStreak,
  onPlayDaily,
}: DailyScreenProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getLocalDateKey(today), [today]);

  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);
  const currentStreak = useMemo(
    () => computeDailyStreak(completedDates, todayKey),
    [completedDates, todayKey]
  );

  const cells = useMemo(
    () => buildMonthCalendar(viewYear, viewMonth, todayKey),
    [viewYear, viewMonth, todayKey]
  );

  const monthCompletedCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    return completedDates.filter((d) => d.startsWith(prefix)).length;
  }, [completedDates, viewYear, viewMonth]);

  const selectedPuzzle = useMemo(
    () => generateDailyPuzzle(selectedDateKey),
    [selectedDateKey]
  );
  const isSelectedDone = completedSet.has(selectedDateKey);

  const isViewingCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isViewingCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-3 pb-6">
      <div className="max-w-lg sm:max-w-xl md:max-w-2xl mx-auto flex flex-col gap-5">
        {/* Top Heading & Streak Summary */}
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B2545]">
              Daily Challenge
            </h1>
            <p className="text-sm text-[#4a6484] mt-1 tabular-nums">
              {monthCompletedCount} cleared this month
              <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
              Best streak {Math.max(bestStreak, currentStreak)}d
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[#1E56A0] pt-1 shrink-0 tabular-nums">
            <Flame className="h-5 w-5" aria-hidden="true" />
            <span className="font-display text-xl font-extrabold text-[#0B2545]">
              {currentStreak}
            </span>
          </div>
        </header>

        {/* Clean White Monthly Calendar Card */}
        <section
          aria-label="Monthly Daily Challenge calendar"
          className="rounded-3xl bg-white border border-[#e2eaf4] p-4 sm:p-5 shadow-[0_8px_24px_-14px_rgba(11,37,69,0.14)]"
        >
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="h-11 w-11 rounded-2xl border border-[#e2eaf4] bg-[#F8FAFC] hover:bg-[#EDF3FB] flex items-center justify-center text-[#0B2545] transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <h2 className="font-display text-base sm:text-lg font-bold text-[#0B2545]">
              {formatMonthYear(viewYear, viewMonth)}
            </h2>

            <button
              type="button"
              onClick={handleNextMonth}
              disabled={isViewingCurrentMonth}
              className="h-11 w-11 rounded-2xl border border-[#e2eaf4] bg-[#F8FAFC] hover:bg-[#EDF3FB] flex items-center justify-center text-[#0B2545] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {WEEKDAYS.map((d, idx) => (
              <span
                key={`${d}-${idx}`}
                className="text-xs font-semibold text-[#64748B] py-1"
              >
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              const isDone = completedSet.has(cell.dateKey);
              const isSelected = selectedDateKey === cell.dateKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={cell.isFuture || !cell.inCurrentMonth}
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`${formatReadableDate(cell.dateKey)}${isDone ? ', completed' : ''}`}
                  className={`relative aspect-square min-h-[42px] rounded-xl flex items-center justify-center text-sm font-semibold tabular-nums transition-colors ${
                    !cell.inCurrentMonth
                      ? 'text-transparent pointer-events-none'
                      : cell.isFuture
                        ? 'text-[#CBD5E1] cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#0B2545] text-white shadow-sm cursor-pointer'
                          : isDone
                            ? 'bg-[#E6EEF8] text-[#1E56A0] hover:bg-[#d7e5f7] cursor-pointer'
                            : cell.isToday
                              ? 'border-2 border-[#1E56A0] text-[#0B2545] hover:bg-[#F1F6FD] cursor-pointer'
                              : 'text-[#0B2545] hover:bg-[#F4F7FB] cursor-pointer'
                  }`}
                >
                  {cell.inCurrentMonth ? (
                    isDone && !isSelected ? (
                      <Check className="h-4.5 w-4.5 stroke-[2.6]" />
                    ) : (
                      cell.day
                    )
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Challenge Panel */}
        <section className="rounded-3xl bg-[#F5F8FD] border border-[#dce6f4] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1E56A0] flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{selectedDateKey === todayKey ? "Today's Puzzle" : 'Selected Date'}</span>
              </p>
              <h3 className="font-display text-xl font-extrabold text-[#0B2545] mt-1">
                {formatReadableDate(selectedDateKey)}
              </h3>
              <p className="text-xs sm:text-sm text-[#4a6484] mt-1 tabular-nums">
                {selectedPuzzle.arrows.length} arrows
                <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
                {selectedPuzzle.width}×{selectedPuzzle.height} grid
                <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
                Master
              </p>
            </div>
            {isSelectedDone && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1E56A0] shrink-0">
                <Check className="h-4 w-4 stroke-[2.6]" />
                Cleared
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onPlayDaily(selectedDateKey)}
            className="btn-3d-navy w-full h-13 rounded-2xl text-white font-display text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
          >
            <Play className="h-5 w-5 fill-current" />
            {isSelectedDone ? 'Replay Challenge' : 'Play Daily Challenge'}
          </button>
        </section>
      </div>
    </div>
  );
}
