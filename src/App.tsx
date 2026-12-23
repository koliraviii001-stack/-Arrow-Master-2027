import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronRight,
  Coins,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AchievementsPage } from './components/AchievementsPage';
import { AchievementToast } from './components/AchievementToast';
import { ArrowBoard } from './components/ArrowBoard';
import { BottomNav, MainTab } from './components/BottomNav';
import { DailyScreen } from './components/DailyScreen';
import { GameOverModal, PauseModal, WinModal } from './components/GameModals';
import { BrandEmblem, HeartIcon } from './components/Icons';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RewardedAdModal } from './components/RewardedAdModal';
import {
  AboutModal,
  AwardsModal,
  ConfirmRestartModal,
  HelpModal,
  PrivacyModal,
  SettingsModal,
} from './components/MeModals';
import { MeModalKind, MeScreen } from './components/MeScreen';
import {
  AchievementCatalogItem,
  applyDailyLogin,
  reconcileAchievementUnlocks,
} from './game/achievements';
import {
  computeDailyStreak,
  formatReadableDate,
  generateDailyPuzzle,
  getLocalDateKey,
} from './game/dailyChallenge';
import {
  findFreeArrowId,
  generateLevel,
  getLevelDifficultyLabel,
} from './game/levelGenerator';
import { soundEngine, triggerHaptic } from './game/sound';
import { loadProgress, saveProgress } from './game/storage';
import {
  AD_COIN_REWARD,
  AD_HINT_REWARD,
  initializeAdMob,
  RewardKind,
} from './game/admob';
import {
  ArrowData,
  BlockWarning,
  HINT_COIN_COST,
  LevelData,
  MAX_LIVES,
  ObstacleKind,
  PlayerProgress,
} from './game/types';
import { useAndroidBackButton } from './hooks/useAndroidBackButton';

type ScreenState = 'hub' | 'playing';
type PlayMode = 'normal' | 'daily';
type PlayOverlay = 'none' | 'paused' | 'win' | 'gameover' | 'settings';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = applyDailyLogin(loadProgress());
    soundEngine.setEnabled(loaded.soundEnabled);
    soundEngine.setSfxVolume(loaded.sfxVolume);
    soundEngine.setMusicEnabled(loaded.musicEnabled);
    soundEngine.setMusicVolume(loaded.musicVolume);
    return loaded;
  });

  const [screen, setScreen] = useState<ScreenState>('hub');
  const [activeTab, setActiveTab] = useState<MainTab>('main');
  const [playMode, setPlayMode] = useState<PlayMode>('normal');
  const [activeLevel, setActiveLevel] = useState<number>(() => Math.max(1, progress.currentLevel));
  const [activeDailyKey, setActiveDailyKey] = useState<string>(() => getLocalDateKey());
  const [playOverlay, setPlayOverlay] = useState<PlayOverlay>('none');
  const [meModal, setMeModal] = useState<MeModalKind | null>(null);
  const [confirmRestartOpen, setConfirmRestartOpen] = useState<boolean>(false);

  const [lives, setLives] = useState<number>(MAX_LIVES);
  const [remainingCount, setRemainingCount] = useState<number>(0);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [hintArrowId, setHintArrowId] = useState<number | null>(null);
  const [warning, setWarning] = useState<BlockWarning | null>(null);
  const [shakingHeartIdx, setShakingHeartIdx] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [combo, setCombo] = useState<number>(0);
  const [rewardsOpen, setRewardsOpen] = useState<boolean>(false);
  const [rewardsFocus, setRewardsFocus] = useState<RewardKind>('hints');
  const [lastCoinsEarned, setLastCoinsEarned] = useState<number>(0);
  const [achievementQueue, setAchievementQueue] = useState<AchievementCatalogItem[]>([]);
  const [activeToast, setActiveToast] = useState<AchievementCatalogItem | null>(null);

  const removedIdsRef = useRef<Set<number>>(new Set());
  const warningSeqRef = useRef<number>(0);
  const warningTimerRef = useRef<number | null>(null);
  const overlayTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const queuedIdsRef = useRef<Set<string>>(new Set());
  const settingsReturnRef = useRef<'none' | 'paused'>('none');

  const todayKey = getLocalDateKey();
  const todayDone = progress.dailyCompletedDates.includes(todayKey);
  const currentStreak = useMemo(
    () => computeDailyStreak(progress.dailyCompletedDates, todayKey),
    [progress.dailyCompletedDates, todayKey]
  );

  const levelData: LevelData = useMemo(
    () =>
      playMode === 'daily'
        ? generateDailyPuzzle(activeDailyKey)
        : generateLevel(activeLevel),
    [playMode, activeDailyKey, activeLevel]
  );

  // Sync progress & audio settings automatically
  useEffect(() => {
    saveProgress(progress);
    soundEngine.setEnabled(progress.soundEnabled);
    soundEngine.setSfxVolume(progress.sfxVolume);
    soundEngine.setMusicEnabled(progress.musicEnabled);
    soundEngine.setMusicVolume(progress.musicVolume);
  }, [progress]);

  // Automatically detect newly completed achievements & award XP strictly ONCE
  useEffect(() => {
    const { nextProgress, newlyUnlocked } = reconcileAchievementUnlocks(progress);
    if (newlyUnlocked.length === 0) return;

    const freshToShow = newlyUnlocked.filter((item) => !queuedIdsRef.current.has(item.id));
    for (const item of freshToShow) queuedIdsRef.current.add(item.id);

    setProgress((prev) => reconcileAchievementUnlocks(prev).nextProgress);
    if (freshToShow.length > 0) {
      setAchievementQueue((prev) => [...prev, ...freshToShow]);
    }
    void nextProgress;
  }, [progress]);

  // Display celebratory achievement unlock notifications one by one
  useEffect(() => {
    if (activeToast || achievementQueue.length === 0) return;
    const [next, ...rest] = achievementQueue;
    setActiveToast(next);
    setAchievementQueue(rest);
    soundEngine.playHint();
    if (progress.hapticsEnabled) triggerHaptic([14, 24, 18]);

    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast(null);
      toastTimerRef.current = null;
    }, 3450);
  }, [achievementQueue, activeToast, progress.hapticsEnabled]);

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  // Track active gameplay playtime (every 5 seconds while actively playing)
  useEffect(() => {
    if (screen !== 'playing' || playOverlay !== 'none') return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setProgress((prev) => ({
        ...prev,
        playtimeSeconds: prev.playtimeSeconds + 5,
      }));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [playOverlay, screen]);

  useEffect(() => {
    void initializeAdMob();
    const onVisibility = () => {
      soundEngine.setMusicPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const maybeHaptic = useCallback(
    (pattern: number | number[]) => {
      if (progress.hapticsEnabled) {
        triggerHaptic(pattern);
      }
    },
    [progress.hapticsEnabled]
  );

  const clearTimers = useCallback(() => {
    if (warningTimerRef.current) {
      window.clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    if (overlayTimerRef.current) {
      window.clearTimeout(overlayTimerRef.current);
      overlayTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const showToast = useCallback((message: string, subMessage: string, critical = false) => {
    warningSeqRef.current += 1;
    setWarning({ id: warningSeqRef.current, message, subMessage, critical });
    if (warningTimerRef.current) window.clearTimeout(warningTimerRef.current);
    warningTimerRef.current = window.setTimeout(() => setWarning(null), 1700);
  }, []);

  const startNormalLevel = useCallback(
    (levelNum: number) => {
      const next = Math.max(1, Math.floor(levelNum));
      clearTimers();
      removedIdsRef.current = new Set();
      setPlayMode('normal');
      setActiveLevel(next);
      setLives(MAX_LIVES);
      setCombo(0);
      setHintArrowId(null);
      setWarning(null);
      setShakingHeartIdx(null);
      setZoom(1);
      setPlayOverlay('none');
      setScreen('playing');
      setResetSignal((n) => n + 1);
      setProgress((prev) =>
        prev.currentLevel === next ? prev : { ...prev, currentLevel: next }
      );
    },
    [clearTimers]
  );

  const startDailyPuzzle = useCallback(
    (dateKey: string) => {
      clearTimers();
      removedIdsRef.current = new Set();
      setPlayMode('daily');
      setActiveDailyKey(dateKey);
      setLives(MAX_LIVES);
      setCombo(0);
      setHintArrowId(null);
      setWarning(null);
      setShakingHeartIdx(null);
      setZoom(1);
      setPlayOverlay('none');
      setScreen('playing');
      setResetSignal((n) => n + 1);
    },
    [clearTimers]
  );

  const handleRestartCurrent = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (playMode === 'daily') {
      startDailyPuzzle(activeDailyKey);
    } else {
      startNormalLevel(activeLevel);
    }
  }, [activeDailyKey, activeLevel, playMode, startDailyPuzzle, startNormalLevel]);

  const handleRestartGameFromLevel1 = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setConfirmRestartOpen(false);
    setMeModal(null);
    setProgress((prev) => ({
      ...prev,
      currentLevel: 1,
    }));
    startNormalLevel(1);
  }, [startNormalLevel]);

  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const next = !prev.soundEnabled;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
        soundEngine.playClick();
      }
      return { ...prev, soundEnabled: next };
    });
  }, []);

  const handleChangeSfxVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    soundEngine.setSfxVolume(clamped);
    setProgress((prev) => ({ ...prev, sfxVolume: clamped }));
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => {
      const next = !prev.musicEnabled;
      soundEngine.setMusicEnabled(next);
      return { ...prev, musicEnabled: next };
    });
  }, []);

  const handleChangeMusicVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    soundEngine.setMusicVolume(clamped);
    setProgress((prev) => ({ ...prev, musicVolume: clamped }));
  }, []);

  const handleToggleGuide = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, showGuide: !prev.showGuide }));
  }, []);

  const handleToggleHaptics = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }));
  }, []);

  const handleClaimAdReward = useCallback(
    (kind: RewardKind) => {
      soundEngine.playHint();
      maybeHaptic([12, 20, 14]);
      setProgress((prev) =>
        kind === 'hints'
          ? { ...prev, hints: Math.min(99, prev.hints + AD_HINT_REWARD) }
          : { ...prev, coins: prev.coins + AD_COIN_REWARD }
      );
    },
    [maybeHaptic]
  );

  const handleBuyHintWithCoins = useCallback(() => {
    soundEngine.unlock();
    setProgress((prev) => {
      if (prev.coins < HINT_COIN_COST) return prev;
      soundEngine.playHint();
      return {
        ...prev,
        coins: prev.coins - HINT_COIN_COST,
        hints: Math.min(99, prev.hints + 1),
      };
    });
  }, []);

  const handleOpenRewards = useCallback((focus: RewardKind = 'hints') => {
    soundEngine.unlock();
    soundEngine.playClick();
    setRewardsFocus(focus);
    setRewardsOpen(true);
  }, []);

  const handleHint = useCallback(() => {
    soundEngine.unlock();
    if (playOverlay !== 'none' || screen !== 'playing') return;

    const remainingArrows = levelData.arrows.filter((a) => !removedIdsRef.current.has(a.id));
    if (remainingArrows.length === 0) return;

    if (hintArrowId !== null && remainingArrows.some((a) => a.id === hintArrowId)) {
      soundEngine.playHint();
      return;
    }

    if (progress.hints <= 0) {
      soundEngine.playClick();
      setRewardsFocus('hints');
      setRewardsOpen(true);
      return;
    }

    const freeId = findFreeArrowId(
      remainingArrows,
      levelData.width,
      levelData.height,
      levelData.obstacles
    );
    if (freeId === null) return;

    setHintArrowId(freeId);
    setProgress((prev) => ({
      ...prev,
      hints: Math.max(0, prev.hints - 1),
      hintsUsed: prev.hintsUsed + 1,
    }));
    soundEngine.playHint();
    maybeHaptic(16);
  }, [hintArrowId, levelData, maybeHaptic, playOverlay, progress.hints, screen]);

  const handleArrowExit = useCallback(
    (arrow: ArrowData, comboValue: number) => {
      removedIdsRef.current.add(arrow.id);
      if (hintArrowId === arrow.id) setHintArrowId(null);
      setCombo(comboValue);
      setProgress((prev) => ({
        ...prev,
        bestCombo: Math.max(prev.bestCombo, comboValue),
        arrowsClearedTotal: prev.arrowsClearedTotal + 1,
      }));
      soundEngine.playSlideOut(comboValue);
      maybeHaptic(10);
    },
    [hintArrowId, maybeHaptic]
  );

  const handleArrowBlocked = useCallback(
    (_arrow: ArrowData, isObstacle: boolean, obstacleKind?: ObstacleKind | 'moving') => {
      setCombo(0);
      const isMoving = obstacleKind === 'moving';
      if (isMoving) {
        soundEngine.playShieldClang();
      } else {
        soundEngine.playBlocked();
      }
      maybeHaptic([32, 26, 46]);

      setLives((prevLives) => {
        const nextLives = Math.max(0, prevLives - 1);
        setShakingHeartIdx(nextLives);
        window.setTimeout(() => setShakingHeartIdx(null), 460);

        const message =
          nextLives === 0
            ? 'Out of hearts!'
            : isMoving
              ? 'Blocked by moving barrier'
              : isObstacle
                ? 'Path blocked by pillar'
                : nextLives === 1
                  ? 'Blocked — last heart!'
                  : 'Blocked!';
        const subMessage =
          nextLives === 0
            ? 'Tap Try Again to retry'
            : isMoving
              ? 'Wait for the lane to open'
              : isObstacle
                ? 'Pick a different arrow first'
                : 'Clear the highlighted arrow first';

        showToast(message, subMessage, nextLives <= 1);

        if (nextLives === 0) {
          if (overlayTimerRef.current) window.clearTimeout(overlayTimerRef.current);
          overlayTimerRef.current = window.setTimeout(() => {
            soundEngine.playGameOver();
            setPlayOverlay('gameover');
          }, 520);
        }

        return nextLives;
      });
    },
    [maybeHaptic, showToast]
  );

  const handleBoardCleared = useCallback(() => {
    if (lives <= 0) return;

    const stars = lives >= 3 ? 3 : lives === 2 ? 2 : 1;
    const isFlawless = lives === MAX_LIVES;

    const diff = levelData.difficulty;
    const isMasterOrHigher =
      playMode === 'daily' ||
      diff === 'Master' ||
      diff === 'Legendary' ||
      diff === 'Mythic' ||
      diff === 'Ascendant' ||
      diff === 'Infinite';
    const isExtremeOrHigher =
      diff === 'Legendary' ||
      diff === 'Mythic' ||
      diff === 'Ascendant' ||
      diff === 'Infinite';

    let coinsAwarded = 0;
    if (playMode === 'daily') {
      const isFirstDailyForDate = !progress.dailyCompletedDates.includes(activeDailyKey);
      coinsAwarded = isFirstDailyForDate ? 30 : 10;
      setProgress((prev) => {
        const nextDates = prev.dailyCompletedDates.includes(activeDailyKey)
          ? prev.dailyCompletedDates
          : [...prev.dailyCompletedDates, activeDailyKey].sort();
        const isFirst = !prev.dailyCompletedDates.includes(activeDailyKey);
        const nextStreak = computeDailyStreak(nextDates, getLocalDateKey());
        return {
          ...prev,
          coins: prev.coins + (isFirst ? 30 : 10),
          dailyCompletedDates: nextDates,
          dailyBestStreak: Math.max(prev.dailyBestStreak, nextStreak),
          flawlessClears: isFlawless ? prev.flawlessClears + 1 : prev.flawlessClears,
          masterLevelsCleared: isFirst
            ? prev.masterLevelsCleared + 1
            : prev.masterLevelsCleared,
        };
      });
    } else {
      const nextLevel = activeLevel + 1;
      const firstClearCheck = (progress.starsByLevel[activeLevel] || 0) === 0;
      coinsAwarded = firstClearCheck ? (isMasterOrHigher ? 25 : 15) : 5;
      setProgress((prev) => {
        const prevStars = prev.starsByLevel[activeLevel] || 0;
        const firstClear = prevStars === 0;
        const bonus = firstClear ? (isMasterOrHigher ? 25 : 15) : 5;
        return {
          ...prev,
          currentLevel: nextLevel,
          highestUnlocked: Math.max(prev.highestUnlocked, nextLevel),
          coins: prev.coins + bonus,
          totalCleared: firstClear ? prev.totalCleared + 1 : prev.totalCleared,
          flawlessClears: isFlawless ? prev.flawlessClears + 1 : prev.flawlessClears,
          masterLevelsCleared:
            firstClear && isMasterOrHigher
              ? prev.masterLevelsCleared + 1
              : prev.masterLevelsCleared,
          extremeLevelsCleared:
            firstClear && isExtremeOrHigher
              ? prev.extremeLevelsCleared + 1
              : prev.extremeLevelsCleared,
          starsByLevel: {
            ...prev.starsByLevel,
            [activeLevel]: Math.max(prevStars, stars),
          },
        };
      });
    }
    setLastCoinsEarned(coinsAwarded);

    soundEngine.playLevelComplete();
    maybeHaptic([18, 36, 28]);

    if (overlayTimerRef.current) window.clearTimeout(overlayTimerRef.current);
    overlayTimerRef.current = window.setTimeout(() => {
      setPlayOverlay('win');
    }, 520);
  }, [activeDailyKey, activeLevel, levelData.difficulty, lives, maybeHaptic, playMode, progress.dailyCompletedDates, progress.starsByLevel]);

  const openPlaySettings = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    settingsReturnRef.current = playOverlay === 'paused' ? 'paused' : 'none';
    setPlayOverlay('settings');
  }, [playOverlay]);

  const closePlaySettings = useCallback(() => {
    soundEngine.playClick();
    setPlayOverlay(settingsReturnRef.current);
    settingsReturnRef.current = 'none';
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (rewardsOpen) {
          setRewardsOpen(false);
          return;
        }
        if (confirmRestartOpen) {
          setConfirmRestartOpen(false);
          return;
        }
        if (meModal) {
          setMeModal(null);
          return;
        }
        if (screen === 'playing') {
          if (playOverlay === 'settings') {
            closePlaySettings();
          } else if (playOverlay === 'none') {
            soundEngine.playClick();
            setPlayOverlay('paused');
          } else if (playOverlay === 'paused') {
            soundEngine.playClick();
            setPlayOverlay('none');
          }
        }
        return;
      }
      if (screen !== 'playing') return;
      if ((e.key === 'p' || e.key === 'P') && (playOverlay === 'none' || playOverlay === 'paused')) {
        soundEngine.playClick();
        setPlayOverlay((prev) => (prev === 'none' ? 'paused' : 'none'));
      } else if ((e.key === 'h' || e.key === 'H') && playOverlay === 'none') {
        handleHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closePlaySettings, confirmRestartOpen, handleHint, meModal, playOverlay, rewardsOpen, screen]);

  const handleAndroidBack = useCallback((): boolean => {
    if (rewardsOpen) {
      setRewardsOpen(false);
      return true;
    }
    if (confirmRestartOpen) {
      setConfirmRestartOpen(false);
      return true;
    }
    if (meModal) {
      setMeModal(null);
      return true;
    }
    if (screen === 'playing') {
      if (playOverlay === 'settings') {
        closePlaySettings();
      } else if (playOverlay === 'none') {
        setPlayOverlay('paused');
      } else if (playOverlay === 'paused') {
        setPlayOverlay('none');
      } else {
        clearTimers();
        setPlayOverlay('none');
        setScreen('hub');
      }
      return true;
    }
    if (activeTab !== 'main') {
      setActiveTab('main');
      return true;
    }
    return false;
  }, [activeTab, clearTimers, closePlaySettings, confirmRestartOpen, meModal, playOverlay, rewardsOpen, screen]);

  useAndroidBackButton(handleAndroidBack);

  const canZoom = levelData.width >= 8 || levelData.height >= 8;
  const playTitleLabel =
    playMode === 'daily'
      ? `Daily · ${formatReadableDate(activeDailyKey)}`
      : `Level ${activeLevel}`;
  const currentDifficulty = getLevelDifficultyLabel(progress.currentLevel);

  if (screen === 'hub') {
    return (
      <div className="relative h-full w-full bg-white flex flex-col overflow-hidden safe-top">
        {activeTab === 'main' && (
          <main className="flex-1 min-h-0 overflow-y-auto bg-arrow-grid px-4 sm:px-6 pt-3 pb-6 flex flex-col">
            <div className="max-w-lg sm:max-w-xl w-full mx-auto flex-1 flex flex-col justify-between gap-6">
              {/* Featured Daily Challenge Card */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  setActiveTab('daily');
                }}
                className="w-full rounded-3xl bg-white border border-[#dce6f4] p-4 shadow-[0_6px_20px_-14px_rgba(11,37,69,0.16)] flex items-center gap-3.5 text-left hover:bg-[#F8FBFF] transition-colors cursor-pointer"
              >
                <span className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#0B2545] text-white flex items-center justify-center shrink-0">
                  <CalendarDays className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-display text-base font-extrabold text-[#0B2545]">
                    Daily Challenge
                  </span>
                  <span className="block text-xs sm:text-sm text-[#4a6484] mt-0.5 tabular-nums truncate">
                    {formatReadableDate(todayKey)}
                    <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
                    Master
                    {currentStreak > 0 && (
                      <>
                        <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 text-[#1E56A0] font-semibold">
                          <Flame className="h-3.5 w-3.5 inline" aria-hidden="true" />
                          {currentStreak}d
                        </span>
                      </>
                    )}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1E56A0] shrink-0">
                  {todayDone ? (
                    <>
                      <Check className="h-4 w-4 stroke-[2.6]" />
                      Done
                    </>
                  ) : (
                    <>
                      Play
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </span>
              </button>

              {/* Center Hero: Emblem, Title & Main Actions */}
              <div className="flex flex-col items-center text-center py-2">
                <BrandEmblem />

                <h1 className="font-display font-extrabold text-[#0B2545] tracking-[-0.03em] leading-[0.95] mt-6 text-[clamp(2.25rem,7vw,3.9rem)] [text-wrap:balance]">
                  Arrow Puzzle
                </h1>
                <p className="font-display font-bold text-[#1E56A0] tracking-[0.22em] text-sm sm:text-base mt-2">
                  ARROW MASTER 2027
                </p>

                <p className="text-sm text-[#4a6484] mt-2.5 tabular-nums">
                  Level {progress.currentLevel}
                  <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
                  {currentDifficulty}
                </p>

                <div className="mt-7 w-full max-w-xs flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playClick();
                      startNormalLevel(progress.currentLevel);
                    }}
                    className="btn-3d-navy w-full h-14 rounded-2xl text-white font-display text-xl font-bold flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    Continue Game
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playClick();
                      setConfirmRestartOpen(true);
                    }}
                    className="btn-3d-surface w-full h-12 rounded-2xl text-[#0B2545] font-display text-base font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="h-4.5 w-4.5 text-[#1E56A0]" />
                    Restart Game
                  </button>
                </div>
              </div>

              {/* Quiet Progress Summary */}
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-xs sm:text-sm text-[#4a6484] tabular-nums">
                <span>
                  Cleared <strong className="font-semibold text-[#0B2545]">{progress.totalCleared.toLocaleString()}</strong>
                </span>
                <span className="text-[#cbd5e1]" aria-hidden="true">·</span>
                <span>
                  Best <strong className="font-semibold text-[#0B2545]">{progress.highestUnlocked.toLocaleString()}</strong>
                </span>
                <span className="text-[#cbd5e1]" aria-hidden="true">·</span>
                <span>
                  Streak <strong className="font-semibold text-[#1E56A0]">{currentStreak}d</strong>
                </span>
                <span className="text-[#cbd5e1]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleOpenRewards('coins')}
                  className="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:text-[#92400E] cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                  {progress.coins.toLocaleString()}
                </button>
              </div>
            </div>
          </main>
        )}

        {activeTab === 'daily' && (
          <DailyScreen
            completedDates={progress.dailyCompletedDates}
            bestStreak={progress.dailyBestStreak}
            onPlayDaily={(dateKey) => {
              soundEngine.unlock();
              soundEngine.playClick();
              startDailyPuzzle(dateKey);
            }}
          />
        )}

        {activeTab === 'me' && meModal === 'achievements' && (
          <AchievementsPage
            progress={progress}
            onBack={() => {
              soundEngine.playClick();
              setMeModal(null);
            }}
          />
        )}

        {activeTab === 'me' && meModal !== 'achievements' && (
          <MeScreen
            progress={progress}
            onOpenModal={(kind) => {
              soundEngine.unlock();
              soundEngine.playClick();
              setMeModal(kind);
            }}
            onOpenRewards={() => handleOpenRewards('coins')}
          />
        )}

        <BottomNav
          activeTab={activeTab}
          hasDailyPending={!todayDone}
          onSelectTab={(tab) => {
            soundEngine.unlock();
            soundEngine.playClick();
            if (tab !== 'me' && meModal === 'achievements') setMeModal(null);
            setActiveTab(tab);
          }}
        />

        {/* Me Modals & Restart Confirmation */}
        {meModal === 'awards' && (
          <AwardsModal progress={progress} onClose={() => setMeModal(null)} />
        )}
        {meModal === 'settings' && (
          <SettingsModal
            soundEnabled={progress.soundEnabled}
            sfxVolume={progress.sfxVolume}
            musicEnabled={progress.musicEnabled}
            musicVolume={progress.musicVolume}
            showGuide={progress.showGuide}
            hapticsEnabled={progress.hapticsEnabled}
            onToggleSound={handleToggleSound}
            onChangeSfxVolume={handleChangeSfxVolume}
            onToggleMusic={handleToggleMusic}
            onChangeMusicVolume={handleChangeMusicVolume}
            onToggleGuide={handleToggleGuide}
            onToggleHaptics={handleToggleHaptics}
            onResetRun={handleRestartGameFromLevel1}
            onClose={() => setMeModal(null)}
          />
        )}
        {meModal === 'help' && <HelpModal onClose={() => setMeModal(null)} />}
        {meModal === 'about' && <AboutModal onClose={() => setMeModal(null)} />}
        {meModal === 'privacy' && <PrivacyModal onClose={() => setMeModal(null)} />}

        {confirmRestartOpen && (
          <ConfirmRestartModal
            currentLevel={progress.currentLevel}
            onCancel={() => setConfirmRestartOpen(false)}
            onConfirm={handleRestartGameFromLevel1}
          />
        )}

        {rewardsOpen && (
          <RewardedAdModal
            hints={progress.hints}
            coins={progress.coins}
            initialFocus={rewardsFocus}
            onClaimAdReward={handleClaimAdReward}
            onBuyHintWithCoins={handleBuyHintWithCoins}
            onClose={() => setRewardsOpen(false)}
          />
        )}

        <OfflineIndicator />

        {activeToast && (
          <AchievementToast
            key={activeToast.id}
            achievement={activeToast}
            onDismiss={() => {
              if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
              setActiveToast(null);
            }}
            onOpenAchievements={() => {
              if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
              setActiveToast(null);
              setActiveTab('me');
              setMeModal('achievements');
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-white flex flex-col overflow-hidden safe-top safe-bottom">
      {/* Top Gameplay Bar: Pause · Level / Arrows / Difficulty · 3 Hearts + Settings */}
      <header className="relative z-20 shrink-0 px-3 sm:px-6 pt-1 pb-1 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setPlayOverlay('paused');
          }}
          className="btn-3d-surface h-11 w-11 rounded-2xl flex items-center justify-center text-[#0B2545] shrink-0 cursor-pointer"
          aria-label="Pause game"
        >
          <Pause className="h-4.5 w-4.5 fill-current" />
        </button>

        <div className="flex flex-col items-center justify-center min-w-0 px-1 text-center">
          <span className="font-display text-base sm:text-xl font-extrabold tracking-tight text-[#0B2545] leading-none whitespace-nowrap tabular-nums">
            {playMode === 'daily' ? 'Daily Challenge' : `Level ${activeLevel}`}
          </span>
          <span className="text-[11px] sm:text-xs text-[#4a6484] mt-1 leading-none whitespace-nowrap tabular-nums">
            {remainingCount} arrows
            <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
            <span className="font-semibold text-[#1E56A0]">{levelData.difficulty}</span>
            {combo >= 3 && (
              <>
                <span className="mx-1.5 text-[#cbd5e1]" aria-hidden="true">·</span>
                <span className="font-semibold text-[#0B2545]">×{combo}</span>
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="flex items-center gap-0.5 sm:gap-1"
            aria-label={`${lives} of ${MAX_LIVES} hearts remaining`}
          >
            {[0, 1, 2].map((i) => (
              <HeartIcon
                key={i}
                filled={i < lives}
                shaking={shakingHeartIdx === i}
                size={21}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={openPlaySettings}
            className="btn-3d-surface h-11 w-11 rounded-2xl flex items-center justify-center text-[#1E56A0] shrink-0 cursor-pointer"
            aria-label="Open settings"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Floating Warning Toast */}
      {warning && (
        <div
          key={warning.id}
          role="alert"
          className={`animate-warning-slide pointer-events-none fixed top-16 left-1/2 z-30 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border shadow-lg whitespace-nowrap ${
            warning.critical
              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
              : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0B2545]'
          }`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <div className="flex flex-col leading-tight">
            <span className="text-xs sm:text-sm font-bold">{warning.message}</span>
            <span className="text-[11px] opacity-80">{warning.subMessage}</span>
          </div>
        </div>
      )}

      {/* Full-Screen Dark-Blue Arrow Maze Stage */}
      <main className="relative flex-1 min-h-0 w-full flex flex-col">
        <ArrowBoard
          levelData={levelData}
          movingObstacles={levelData.movingObstacles}
          resetSignal={resetSignal}
          paused={playOverlay !== 'none'}
          locked={playOverlay !== 'none' || lives <= 0}
          hintArrowId={hintArrowId}
          showGuide={progress.showGuide}
          zoom={zoom}
          onRemainingChange={setRemainingCount}
          onArrowExit={handleArrowExit}
          onArrowBlocked={handleArrowBlocked}
          onBoardCleared={handleBoardCleared}
          onFirstInteract={() => soundEngine.unlock()}
          onZoomChange={setZoom}
        />
      </main>

      {/* Bottom Hint, Lines, Coins & Zoom Strip (fits 320px phones through tablets) */}
      <footer className="relative z-20 shrink-0 bg-white px-2 sm:px-6 pt-1 pb-1.5 flex items-center justify-center gap-1.5 sm:gap-2 max-w-2xl w-full mx-auto">
        <button
          type="button"
          onClick={handleHint}
          className="btn-3d-surface h-10 sm:h-11 px-2.5 sm:px-4.5 rounded-2xl text-[#0B2545] text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
          aria-label={progress.hints > 0 ? `Use hint (${progress.hints} remaining)` : 'Get free hints'}
        >
          <Lightbulb className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#1E56A0] shrink-0" />
          <span>Hint</span>
          <span
            className={`text-[11px] sm:text-xs font-bold tabular-nums px-1 sm:px-1.5 py-0.5 rounded-md ${
              progress.hints > 0
                ? 'bg-[#EDF3FB] text-[#1E56A0]'
                : 'bg-[#FEF3C7] text-[#B45309]'
            }`}
          >
            {progress.hints > 0 ? progress.hints : '+'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleToggleGuide}
          className={`h-10 sm:h-11 px-2.5 sm:px-4.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
            progress.showGuide ? 'btn-3d-navy text-white' : 'btn-3d-surface text-[#0B2545]'
          }`}
          aria-pressed={progress.showGuide}
        >
          {progress.showGuide ? (
            <Eye className="h-4 w-4 sm:h-4.5 sm:w-4.5 shrink-0" />
          ) : (
            <EyeOff className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#4a6484] shrink-0" />
          )}
          <span>Lines</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenRewards('coins')}
          className="btn-3d-surface h-10 sm:h-11 px-2.5 sm:px-3.5 rounded-2xl text-[#0B2545] text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer tabular-nums shrink-0"
          aria-label={`${progress.coins} coins — open free rewards`}
        >
          <Coins className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#D97706] shrink-0" aria-hidden="true" />
          <span>{progress.coins.toLocaleString()}</span>
        </button>

        {canZoom && (
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setZoom((z) => Math.max(1, Number((z - 0.4).toFixed(2))));
              }}
              disabled={zoom <= 1.01}
              className="btn-3d-surface h-10 w-9 sm:h-11 sm:w-11 rounded-2xl flex items-center justify-center text-[#0B2545] disabled:opacity-40 cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setZoom((z) => (z < 1.55 ? 1.75 : z < 2.5 ? 2.75 : 1));
              }}
              className="btn-3d-surface h-10 w-9 sm:h-11 sm:w-11 rounded-2xl flex items-center justify-center text-[#0B2545] cursor-pointer"
              aria-label={zoom >= 2.5 ? 'Reset zoom' : 'Zoom in'}
            >
              {zoom >= 2.5 ? <Maximize2 className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            </button>
          </div>
        )}
      </footer>

      {/* Gameplay Overlays */}
      {playOverlay === 'paused' && (
        <PauseModal
          titleLabel={playTitleLabel}
          difficulty={levelData.difficulty}
          onResume={() => {
            soundEngine.playClick();
            setPlayOverlay('none');
          }}
          onRestartLevel={handleRestartCurrent}
          onOpenSettings={openPlaySettings}
          onGoHome={() => {
            soundEngine.playClick();
            clearTimers();
            setPlayOverlay('none');
            setScreen('hub');
          }}
        />
      )}

      {playOverlay === 'settings' && (
        <SettingsModal
          soundEnabled={progress.soundEnabled}
          sfxVolume={progress.sfxVolume}
          musicEnabled={progress.musicEnabled}
          musicVolume={progress.musicVolume}
          showGuide={progress.showGuide}
          hapticsEnabled={progress.hapticsEnabled}
          onToggleSound={handleToggleSound}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={handleChangeMusicVolume}
          onToggleGuide={handleToggleGuide}
          onToggleHaptics={handleToggleHaptics}
          onResetRun={handleRestartGameFromLevel1}
          onClose={closePlaySettings}
        />
      )}

      {playOverlay === 'win' && (
        <WinModal
          titleLabel={playTitleLabel}
          difficulty={levelData.difficulty}
          isDaily={playMode === 'daily'}
          livesLeft={lives}
          arrowsCleared={levelData.arrows.length}
          coinsEarned={lastCoinsEarned}
          onPrimaryAction={() => {
            soundEngine.playClick();
            if (playMode === 'daily') {
              clearTimers();
              setPlayOverlay('none');
              setActiveTab('daily');
              setScreen('hub');
            } else {
              startNormalLevel(activeLevel + 1);
            }
          }}
          onGoHome={() => {
            soundEngine.playClick();
            clearTimers();
            setPlayOverlay('none');
            setScreen('hub');
          }}
        />
      )}

      {playOverlay === 'gameover' && (
        <GameOverModal
          titleLabel={playTitleLabel}
          difficulty={levelData.difficulty}
          onTryAgain={handleRestartCurrent}
          onGoHome={() => {
            soundEngine.playClick();
            clearTimers();
            setPlayOverlay('none');
            setScreen('hub');
          }}
        />
      )}
      {rewardsOpen && (
        <RewardedAdModal
          hints={progress.hints}
          coins={progress.coins}
          initialFocus={rewardsFocus}
          onClaimAdReward={handleClaimAdReward}
          onBuyHintWithCoins={handleBuyHintWithCoins}
          onClose={() => setRewardsOpen(false)}
        />
      )}

      <OfflineIndicator />

      {activeToast && (
        <AchievementToast
          key={activeToast.id}
          achievement={activeToast}
          onDismiss={() => {
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
            setActiveToast(null);
          }}
          onOpenAchievements={() => {
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
            setActiveToast(null);
            clearTimers();
            setPlayOverlay('none');
            setScreen('hub');
            setActiveTab('me');
            setMeModal('achievements');
          }}
        />
      )}
    </div>
  );
}
