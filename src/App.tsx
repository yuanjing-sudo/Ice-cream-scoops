import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Compass,
  Grid2x2,
  Lightbulb,
  Pause,
  Play,
  Settings as SettingsIcon,
  ShoppingBag,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DailyCalendarModal } from './components/DailyCalendarModal';
import { GameModals } from './components/GameModals';
import { PreLevelBoosterModal } from './components/PreLevelBoosterModal';
import { ObjectiveIcon, ScoopTitleLockup, StarSvg } from './components/ScoopIcons';
import { ShopAndCollectionModal } from './components/ShopAndCollectionModal';
import { audioManager } from './game/audioManager';
import { BOOSTER_MAP } from './game/boosters';
import { canClaimDailyReward, claimDailyReward } from './game/dailyRewards';
import {
  createDailyChallengeConfig,
  createEndlessConfig,
  createTimeAttackConfig,
  createZenConfig,
  getCampaignLevel,
} from './game/levels';
import { computeStars } from './game/matchEngine';
import { checkAndUnlockAchievements, getCosmeticById, grantWorldMasteryRewards } from './game/progression';
import { getTodayKey } from './game/rng';
import { loadSave, persistSave, resetSaveData } from './game/saveManager';
import type {
  BaseFlavorId,
  BoosterId,
  CosmeticItem,
  EndScreenSummary,
  FloatingPopup,
  GameHudSnapshot,
  GameModeId,
  LevelConfig,
  ModalId,
  SaveData,
  ScreenId,
  SpecialPieceType,
} from './game/types';
import { ScoopSceneController } from './three/sceneController';

interface ComboBannerState {
  id: number;
  combo: number;
  multiplier: number;
  text?: string;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ScoopSceneController | null>(null);
  const saveRef = useRef<SaveData>(loadSave());
  const hudRef = useRef<GameHudSnapshot | null>(null);
  const currentLevelRef = useRef<LevelConfig>(getCampaignLevel(saveRef.current.currentLevel));
  const currentModeRef = useRef<GameModeId>('CAMPAIGN');
  const screenRef = useRef<ScreenId>('TITLE');
  const modalRef = useRef<ModalId>('NONE');

  const [save, setSave] = useState<SaveData>(saveRef.current);
  const [screen, setScreen] = useState<ScreenId>('TITLE');
  const [modal, setModal] = useState<ModalId>('NONE');
  const [hud, setHud] = useState<GameHudSnapshot | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [comboBanner, setComboBanner] = useState<ComboBannerState | null>(null);
  const [endSummary, setEndSummary] = useState<EndScreenSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingLaunch, setPendingLaunch] = useState<{ level: LevelConfig; mode: GameModeId } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const commitSave = useCallback((updater: (draft: SaveData) => void) => {
    const next: SaveData = structuredClone(saveRef.current);
    updater(next);
    // Recompute total stars & three-star count cleanly
    let totalStars = 0;
    let threeStars = 0;
    let completedCount = 0;
    for (const rec of Object.values(next.levelRecords)) {
      totalStars += rec.stars;
      if (rec.stars >= 3) threeStars++;
      if (rec.completed) completedCount++;
    }
    next.totalStars = totalStars;
    next.stats.threeStarLevels = threeStars;
    next.stats.levelsCompleted = completedCount;

    const newAchs = checkAndUnlockAchievements(next);
    if (newAchs.length > 0) {
      audioManager.playAchievement();
      showToast(`Achievement: ${newAchs[0].title} (+${newAchs[0].rewardCoins} coins)`);
    }

    saveRef.current = next;
    persistSave(next);
    setSave(next);
    return newAchs;
  }, [showToast]);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    audioManager.setVolumes(
      saveRef.current.settings.musicVolume,
      saveRef.current.settings.sfxVolume,
      saveRef.current.settings.muted,
    );

    const ctrl = new ScoopSceneController(container, currentLevelRef.current, {
      onHudUpdate: (snapshot) => {
        hudRef.current = snapshot;
        setHud(snapshot);
        if (snapshot.combo > saveRef.current.stats.maxCombo) {
          commitSave((d) => {
            d.stats.maxCombo = snapshot.combo;
          });
        }
      },
      onPopup: (popup) => {
        setPopups((prev) => [...prev.slice(-10), popup]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => p.id !== popup.id));
        }, 900);
      },
      onComboBanner: (combo, multiplier, text) => {
        const id = Date.now() + Math.floor(Math.random() * 1000);
        setComboBanner({ id, combo, multiplier, text });
        window.setTimeout(() => {
          setComboBanner((prev) => (prev?.id === id ? null : prev));
        }, 1100);
      },
      onDiscovery: (flavors: BaseFlavorId[], specials: SpecialPieceType[]) => {
        let changed = false;
        const s = saveRef.current;
        for (const f of flavors) {
          if (!s.discoveredFlavors.includes(f)) changed = true;
        }
        for (const sp of specials) {
          if (sp !== 'NONE' && !s.discoveredSpecials.includes(sp)) changed = true;
        }
        if (changed) {
          commitSave((d) => {
            for (const f of flavors) {
              if (!d.discoveredFlavors.includes(f)) d.discoveredFlavors.push(f);
            }
            for (const sp of specials) {
              if (sp !== 'NONE' && !d.discoveredSpecials.includes(sp)) d.discoveredSpecials.push(sp);
            }
          });
        }
      },
      onSpecialCombo: () => {
        commitSave((d) => {
          d.stats.specialCombos += 1;
        });
      },
      onMatchCount: (count, mode) => {
        commitSave((d) => {
          d.stats.totalMatches += count;
          if (mode === 'ZEN') d.stats.zenMatches += count;
        });
      },
      onLevelEnd: (won, score, reason) => {
        const level = currentLevelRef.current;
        const mode = currentModeRef.current;
        const starsEarned = won ? Math.max(1, computeStars(score, level.starThresholds)) : 0;
        const prevRec = saveRef.current.levelRecords[level.id];
        const prevBest =
          mode === 'ENDLESS'
            ? saveRef.current.stats.endlessBestScore
            : mode === 'TIME_ATTACK'
              ? saveRef.current.stats.timeAttackBestScore
              : mode === 'DAILY'
                ? saveRef.current.stats.dailyBestScore
                : prevRec?.bestScore ?? 0;

        const isNewBest = score > prevBest;
        const coinsEarned = won
          ? 25 + starsEarned * 15 + (mode === 'DAILY' ? 50 : 0) + (mode === 'CHALLENGE' ? 60 : 0)
          : Math.max(5, Math.floor(score / 400));

        let masteryRewards: CosmeticItem[] = [];
        const newAchs = commitSave((d) => {
          d.coins += coinsEarned;
          if (score > d.stats.bestScore) d.stats.bestScore = score;

          if (mode === 'CAMPAIGN') {
            const existing = d.levelRecords[level.id] ?? { stars: 0, bestScore: 0, completed: false };
            if (won) {
              d.levelRecords[level.id] = {
                stars: Math.max(existing.stars, starsEarned),
                bestScore: Math.max(existing.bestScore, score),
                completed: true,
              };
              masteryRewards = grantWorldMasteryRewards(d);
              d.stats.currentStreak += 1;
              d.stats.winStreak = Math.max(d.stats.winStreak, d.stats.currentStreak);
              if (level.id + 1 <= 200) {
                d.highestUnlockedLevel = Math.max(d.highestUnlockedLevel, level.id + 1);
                d.currentLevel = Math.max(d.currentLevel, level.id + 1);
              }
            } else {
              d.levelRecords[level.id] = {
                ...existing,
                bestScore: Math.max(existing.bestScore, score),
              };
              d.stats.currentStreak = 0;
            }
          } else if (mode === 'DAILY') {
            const today = getTodayKey();
            if (won) {
              if (d.stats.lastDailyKey !== today) d.stats.dailyCompleted += 1;
              d.stats.lastDailyKey = today;
            }
            d.stats.dailyBestScore = Math.max(d.stats.dailyBestScore, score);
          } else if (mode === 'ENDLESS') {
            d.stats.endlessBestScore = Math.max(d.stats.endlessBestScore, score);
          } else if (mode === 'TIME_ATTACK') {
            d.stats.timeAttackBestScore = Math.max(d.stats.timeAttackBestScore, score);
          } else if (mode === 'CHALLENGE' && won) {
            const idStr = String(level.id);
            if (!d.stats.challengesCompleted.includes(idStr)) {
              d.stats.challengesCompleted.push(idStr);
            }
          }
        });

        if (won && starsEarned === 3) audioManager.playPerfectClear();
        if (masteryRewards.length > 0) {
          audioManager.playWorldUnlock();
          showToast(`World mastery unlocked: ${masteryRewards.map((item) => item.name).join(', ')}`);
        }

        setEndSummary({
          won,
          mode,
          levelId: level.id,
          levelName: level.name,
          score,
          bestScore: Math.max(prevBest, score),
          starsEarned,
          coinsEarned,
          newAchievements: newAchs,
          newDiscoveries: [],
          isNewBest,
          reason,
        });
        setModal(won ? 'VICTORY' : 'GAME_OVER');
        modalRef.current = won ? 'VICTORY' : 'GAME_OVER';
      },
    });

    ctrl.setCosmetics({
      scoopStyle: saveRef.current.equippedScoopStyle,
      boardTheme: saveRef.current.equippedBoardTheme,
      vfxStyle: saveRef.current.equippedVfxStyle,
      envTheme: saveRef.current.equippedEnvTheme,
      scoopTopping: saveRef.current.equippedScoopTopping,
      reducedMotion: saveRef.current.settings.reducedMotion,
    });

    controllerRef.current = ctrl;

    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [commitSave]);

  // Pause active puzzles when the tab is backgrounded; time-attack clocks must not run off-screen.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (!document.hidden) return;
      audioManager.suspend();
      if (screenRef.current === 'PLAYING' && modalRef.current === 'NONE') {
        modalRef.current = 'PAUSE';
        setModal('PAUSE');
        controllerRef.current?.setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Keep refs synced for keyboard handler
  useEffect(() => {
    screenRef.current = screen;
    modalRef.current = modal;
  }, [screen, modal]);

  const launchLevel = useCallback(
    (baseLevel: LevelConfig, mode: GameModeId, selectedBoosters: BoosterId[] = []) => {
      audioManager.unlock();
      let cfg = baseLevel;
      if (mode === 'ENDLESS') cfg = createEndlessConfig();
      else if (mode === 'ZEN') cfg = createZenConfig();
      else if (mode === 'TIME_ATTACK') cfg = createTimeAttackConfig();
      else if (mode === 'DAILY') cfg = createDailyChallengeConfig(getTodayKey());

      const usableBoosters: BoosterId[] = [];
      if (selectedBoosters.length > 0) {
        commitSave((d) => {
          for (const id of selectedBoosters) {
            if ((d.boosters[id] ?? 0) > 0) {
              d.boosters[id] -= 1;
              d.stats.boostersUsed += 1;
              usableBoosters.push(id);
            }
          }
        });
      }

      currentLevelRef.current = cfg;
      currentModeRef.current = mode;
      setPendingLaunch(null);
      setScreen('PLAYING');
      setModal('NONE');
      setEndSummary(null);
      setPopups([]);
      setComboBanner(null);
      controllerRef.current?.loadLevel(cfg, mode, false, usableBoosters);
    },
    [commitSave],
  );

  const handleOpenPreLevel = useCallback(
    (baseLevel: LevelConfig, mode: GameModeId) => {
      audioManager.unlock();
      if (mode === 'ENDLESS' || mode === 'ZEN' || mode === 'TIME_ATTACK') {
        launchLevel(baseLevel, mode, []);
        return;
      }
      const cfg = mode === 'DAILY' ? createDailyChallengeConfig(getTodayKey()) : baseLevel;
      setPendingLaunch({ level: cfg, mode });
      setModal('PRE_LEVEL');
    },
    [launchLevel],
  );

  const handleResume = useCallback(() => {
    audioManager.unlock();
    setModal('NONE');
    controllerRef.current?.setPaused(false);
  }, []);

  const handlePause = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    if (modalRef.current !== 'NONE') return;
    setModal('PAUSE');
    controllerRef.current?.setPaused(true);
  }, []);

  const handleReturnTitle = useCallback(() => {
    setModal('NONE');
    setPendingLaunch(null);
    setScreen('TITLE');
    setEndSummary(null);
    controllerRef.current?.setPaused(false);
    controllerRef.current?.loadLevel(getCampaignLevel(saveRef.current.currentLevel), 'CAMPAIGN', true);
  }, []);

  const handleReplay = useCallback(() => {
    launchLevel(currentLevelRef.current, currentModeRef.current, []);
  }, [launchLevel]);

  const handleNextLevel = useCallback(() => {
    const nextId = Math.min(200, currentLevelRef.current.id + 1);
    handleOpenPreLevel(getCampaignLevel(nextId), 'CAMPAIGN');
  }, [handleOpenPreLevel]);

  const handleToggleMute = useCallback(() => {
    audioManager.unlock();
    commitSave((d) => {
      d.settings.muted = !d.settings.muted;
      audioManager.setVolumes(d.settings.musicVolume, d.settings.sfxVolume, d.settings.muted);
    });
  }, [commitSave]);

  const handleUpdateSettings = useCallback((partial: Partial<SaveData['settings']>) => {
    audioManager.unlock();
    commitSave((d) => {
      d.settings = { ...d.settings, ...partial };
      audioManager.setVolumes(d.settings.musicVolume, d.settings.sfxVolume, d.settings.muted);
      controllerRef.current?.setCosmetics({ reducedMotion: d.settings.reducedMotion });
    });
  }, [commitSave]);

  const handleBuyOrEquip = useCallback((item: CosmeticItem) => {
    audioManager.unlock();
    let purchased = false;
    commitSave((d) => {
      const owned = d.unlockedCosmetics.includes(item.id);
      if (!owned) {
        if (item.unlockStars && d.totalStars < item.unlockStars) return;
        if (d.coins < item.cost) return;
        d.coins -= item.cost;
        d.unlockedCosmetics.push(item.id);
        d.stats.shopPurchases += 1;
        purchased = true;
        audioManager.playSpecialCreate();
      } else {
        audioManager.playSelect();
      }
      if (item.category === 'scoopStyle') d.equippedScoopStyle = item.id;
      else if (item.category === 'boardTheme') d.equippedBoardTheme = item.id;
      else if (item.category === 'vfxStyle') d.equippedVfxStyle = item.id;
      else if (item.category === 'envTheme') d.equippedEnvTheme = item.id;
      else if (item.category === 'scoopTopping') d.equippedScoopTopping = item.id;

      controllerRef.current?.setCosmetics({
        scoopStyle: d.equippedScoopStyle,
        boardTheme: d.equippedBoardTheme,
        vfxStyle: d.equippedVfxStyle,
        envTheme: d.equippedEnvTheme,
        scoopTopping: d.equippedScoopTopping,
      });
    });
    if (purchased) {
      showToast(`Unlocked & equipped ${item.name}`);
    }
  }, [commitSave, showToast]);

  const handleBuyBooster = useCallback((id: BoosterId, qty: number, cost: number) => {
    audioManager.unlock();
    let bought = false;
    commitSave((d) => {
      if (d.coins < cost) return;
      d.coins -= cost;
      d.boosters[id] = (d.boosters[id] ?? 0) + qty;
      d.stats.shopPurchases += 1;
      bought = true;
      audioManager.playSpecialCreate();
    });
    if (bought) {
      const def = BOOSTER_MAP[id];
      showToast(`Added ${qty}× ${def.shortName}`);
    }
  }, [commitSave, showToast]);

  const handleClaimDailyReward = useCallback(() => {
    audioManager.unlock();
    const todayKey = getTodayKey();
    let message: string | null = null;
    commitSave((d) => {
      const outcome = claimDailyReward(d, todayKey);
      if (!outcome.claimed || !outcome.reward) return;
      audioManager.playVictory();
      const parts: string[] = [];
      const totalCoins = (outcome.reward.coins ?? 0) + outcome.streakBonusCoins;
      if (totalCoins > 0) parts.push(`+${totalCoins} coins`);
      if (outcome.reward.boosterId && outcome.reward.boosterQty) {
        parts.push(`${outcome.reward.boosterQty}× ${BOOSTER_MAP[outcome.reward.boosterId].shortName}`);
      }
      if (outcome.unlockedCosmeticId) {
        const cos = getCosmeticById(outcome.unlockedCosmeticId);
        if (cos) parts.push(cos.name);
      }
      message = `Day ${outcome.reward.day} Claimed: ${parts.join(' · ')}`;
    });
    if (message) {
      showToast(message);
    }
  }, [commitSave, showToast]);

  const handleResetProgress = useCallback(() => {
    const fresh = resetSaveData();
    saveRef.current = fresh;
    setSave(fresh);
    audioManager.setVolumes(fresh.settings.musicVolume, fresh.settings.sfxVolume, fresh.settings.muted);
    controllerRef.current?.setCosmetics({
      scoopStyle: fresh.equippedScoopStyle,
      boardTheme: fresh.equippedBoardTheme,
      vfxStyle: fresh.equippedVfxStyle,
      envTheme: fresh.equippedEnvTheme,
      scoopTopping: fresh.equippedScoopTopping,
      reducedMotion: fresh.settings.reducedMotion,
    });
    setPendingLaunch(null);
    setModal('NONE');
    showToast('Progress reset');
  }, [showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modalRef.current === 'PAUSE') handleResume();
        else if (modalRef.current !== 'NONE' && modalRef.current !== 'VICTORY' && modalRef.current !== 'GAME_OVER') {
          setModal('NONE');
        } else if (screenRef.current === 'PLAYING' && modalRef.current === 'NONE') {
          handlePause();
        }
      } else if ((e.key === 'Enter' || e.key === ' ') && screenRef.current === 'TITLE' && modalRef.current === 'NONE') {
        e.preventDefault();
        handleOpenPreLevel(getCampaignLevel(saveRef.current.currentLevel), 'CAMPAIGN');
      } else if ((e.key === 'h' || e.key === 'H') && screenRef.current === 'PLAYING' && modalRef.current === 'NONE') {
        controllerRef.current?.triggerHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePause, handleResume, handleOpenPreLevel]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#FCE4EC]">
      {/* Isolated Full-Bleed Three.js Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0" />

      {/* TITLE SCREEN OVERLAY — live 3D board visible on the right side, crisp lockup on the left */}
      {screen === 'TITLE' && modal === 'NONE' && (
        <div className="scoop-title-overlay fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10 lg:p-14 max-[640px]:justify-start max-[640px]:p-2">
          <div className="flex-1 flex items-center max-[640px]:flex-none max-[640px]:items-start max-[640px]:justify-center">
            <div
              className="scoop-title-card pointer-events-auto max-w-md w-full rounded-2xl p-6 sm:p-8 border border-[#EAD4CC] shadow-xl max-[640px]:max-h-[46dvh] max-[640px]:overflow-y-auto max-[640px]:p-3"
              style={{ backgroundColor: 'rgba(255, 250, 248, 0.92)' }}
            >
              <ScoopTitleLockup />
              <p className="text-sm text-[#6F4E45] mt-2 mb-6 leading-relaxed max-[640px]:hidden">
                Hand-scooped 3D matching across 8 pastel worlds, special sundae fusions, and 200 crafted puzzles.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 mb-5">
                <button
                  onClick={() => handleOpenPreLevel(getCampaignLevel(save.currentLevel), 'CAMPAIGN')}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-[#D93E6A] hover:bg-[#BE2F59] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {save.currentLevel > 1 ? `Continue · Lvl ${save.currentLevel}` : 'Play'}
                </button>
                <button
                  onClick={() => handleOpenPreLevel(getCampaignLevel(1), 'DAILY')}
                  className="py-3.5 px-4 rounded-xl bg-[#FFF0D6] hover:bg-[#FDE3B8] border border-[#E6C080] text-[#5B3A00] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Daily Scoop
                </button>
              </div>

              {/* Clean secondary menu grid */}
              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#EFE0D9]">
                <button
                  onClick={() => setModal('LEVELS')}
                  className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl hover:bg-[#F7E9E3] text-[#3A241E] transition-colors cursor-pointer"
                >
                  <Grid2x2 className="w-4 h-4 text-[#D93E6A]" />
                  <span className="text-xs font-semibold whitespace-nowrap">Levels</span>
                </button>
                <button
                  onClick={() => setModal('SHOP')}
                  className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl hover:bg-[#F7E9E3] text-[#3A241E] transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#C97A1A]" />
                  <span className="text-xs font-semibold whitespace-nowrap">Shop</span>
                </button>
                <button
                  onClick={() => setModal('CALENDAR')}
                  className="relative flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl hover:bg-[#F7E9E3] text-[#3A241E] transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#1B8F7A]" />
                  <span className="text-xs font-semibold whitespace-nowrap">Calendar</span>
                  {canClaimDailyReward(save.dailyReward, getTodayKey()) && (
                    <span className="text-[10px] font-bold text-[#D93E6A] leading-none whitespace-nowrap">
                      Claim
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setModal('MODES')}
                  className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl hover:bg-[#F7E9E3] text-[#3A241E] transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#8A5AD9]" />
                  <span className="text-xs font-semibold whitespace-nowrap">Modes</span>
                </button>
                <button
                  onClick={() => setModal('COLLECTION')}
                  className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl hover:bg-[#F7E9E3] text-[#3A241E] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#3B9EDB]" />
                  <span className="text-xs font-semibold whitespace-nowrap">Collection</span>
                </button>
                <button
                  onClick={() => setModal('ACHIEVEMENTS')}
                  className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl hover:bg-[#F7E9E3] text-[#3A241E] transition-colors cursor-pointer"
                >
                  <Award className="w-4 h-4 text-[#C97A1A]" />
                  <span className="text-xs font-semibold whitespace-nowrap">Awards</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-[#6F4E45] mt-4 pt-3 border-t border-[#EFE0D9] tabular-nums">
                <div className="flex items-center gap-1.5 font-semibold">
                  <StarSvg filled size={15} />
                  <span>{save.totalStars} Stars</span>
                  <span className="text-[#C7B3AA]">·</span>
                  <span>{save.coins.toLocaleString()} Coins</span>
                </div>
                <button
                  onClick={() => setModal('SETTINGS')}
                  className="flex items-center gap-1 font-semibold hover:text-[#D93E6A] transition-colors cursor-pointer"
                >
                  <SettingsIcon className="w-3.5 h-3.5" />
                  Settings
                </button>
              </div>
            </div>
          </div>

          <div className="text-xs font-medium text-[#5B3D35] max-[640px]:hidden">
            Click or drag adjacent scoops to swap · Enter to start · H for hint · Esc to pause
          </div>
        </div>
      )}

      {/* ACTIVE GAMEPLAY HUD — minimal top perimeter strip keeping >= 85% playfield unobstructed */}
      {screen === 'PLAYING' && hud && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Left cluster: Level & Score */}
            <div
              className="pointer-events-auto flex items-center gap-3 sm:gap-4 px-4 py-2 rounded-xl border border-[#EAD4CC] shadow-sm"
              style={{ backgroundColor: 'rgba(255, 250, 248, 0.94)' }}
            >
              <div className="leading-tight">
                <div className="text-[11px] font-semibold text-[#6F4E45] whitespace-nowrap">
                  {hud.mode === 'CAMPAIGN' ? `World ${hud.worldId} · Level ${hud.levelId}` : hud.mode.replace('_', ' ')}
                </div>
                <div className="font-display text-lg font-bold text-[#3A241E] tabular-nums leading-none mt-0.5">
                  {hud.score.toLocaleString()}
                </div>
              </div>

              <div className="h-7 w-px bg-[#EAD8D0]" />

              {/* Moves or Timer */}
              <div className="leading-tight text-center min-w-[50px]">
                <div className="text-[11px] font-semibold text-[#6F4E45]">
                  {hud.mode === 'TIME_ATTACK' ? 'Time' : hud.mode === 'ZEN' || hud.mode === 'ENDLESS' ? 'Mode' : 'Moves'}
                </div>
                <div
                  className={`font-display text-xl font-bold tabular-nums leading-none mt-0.5 ${
                    hud.mode !== 'ZEN' && hud.mode !== 'ENDLESS' && hud.mode !== 'TIME_ATTACK' && hud.movesLeft <= 5
                      ? 'text-[#D93E6A]'
                      : 'text-[#3A241E]'
                  }`}
                >
                  {hud.mode === 'TIME_ATTACK'
                    ? formatTimer(hud.timeLeftSec)
                    : hud.mode === 'ZEN'
                      ? '∞'
                      : hud.mode === 'ENDLESS'
                        ? '∞'
                        : hud.movesLeft}
                </div>
              </div>

              {hud.combo >= 2 && (
                <>
                  <div className="h-7 w-px bg-[#EAD8D0]" />
                  <div className="text-sm font-extrabold text-[#C97A1A] tabular-nums whitespace-nowrap">
                    {hud.multiplier}×
                  </div>
                </>
              )}

              {hud.doubleScoreActive && (
                <>
                  <div className="h-7 w-px bg-[#EAD8D0]" />
                  <div className="text-xs font-extrabold text-[#1B8F7A] tabular-nums whitespace-nowrap">
                    2× PTS
                  </div>
                </>
              )}
            </div>

            {/* Center cluster: Objectives */}
            <div
              className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-xl border border-[#EAD4CC] shadow-sm"
              style={{ backgroundColor: 'rgba(255, 250, 248, 0.94)' }}
            >
              {hud.objectives.map((obj) => {
                const cur = hud.progress[obj.id] ?? 0;
                const rem = Math.max(0, obj.target - cur);
                const done = rem === 0;
                return (
                  <div key={obj.id} className="flex items-center gap-1.5 whitespace-nowrap">
                    <ObjectiveIcon obj={obj} size={22} />
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        done ? 'text-[#1B8F7A]' : 'text-[#3A241E]'
                      }`}
                    >
                      {done ? '✓' : obj.type === 'SCORE' ? obj.target.toLocaleString() : rem}
                    </span>
                  </div>
                );
              })}
              <div className="hidden sm:flex items-center gap-0.5 pl-2 border-l border-[#EAD8D0]">
                {[0, 1, 2].map((i) => (
                  <StarSvg
                    key={i}
                    filled={hud.score >= hud.starThresholds[i]}
                    size={16}
                  />
                ))}
              </div>
            </div>

            {/* Right cluster: Hint, Shuffle, Audio, Pause */}
            <div
              className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl border border-[#EAD4CC] shadow-sm"
              style={{ backgroundColor: 'rgba(255, 250, 248, 0.94)' }}
            >
              <button
                onClick={() => controllerRef.current?.triggerHint()}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5B3D35] hover:bg-[#F5E5DF] hover:text-[#D93E6A] transition-colors cursor-pointer"
                title="Hint (H)"
                aria-label="Hint"
              >
                <Lightbulb className="w-4 h-4" />
              </button>
              <button
                onClick={() => controllerRef.current?.triggerManualShuffle()}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5B3D35] hover:bg-[#F5E5DF] hover:text-[#8A5AD9] transition-colors cursor-pointer"
                title="Shuffle Board"
                aria-label="Shuffle Board"
              >
                <Shuffle className="w-4 h-4" />
              </button>
              <button
                onClick={handleToggleMute}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5B3D35] hover:bg-[#F5E5DF] transition-colors cursor-pointer"
                title={save.settings.muted ? 'Unmute' : 'Mute'}
                aria-label="Toggle Sound"
              >
                {save.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                onClick={handlePause}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#3A241E] bg-[#F5E7E1] hover:bg-[#EAD4CC] transition-colors cursor-pointer"
                title="Pause (Esc)"
                aria-label="Pause"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom subtle hint line for Endless / Zen so player can finish anytime */}
          {(hud.mode === 'ENDLESS' || hud.mode === 'ZEN') && (
            <div className="flex justify-center">
              <div
                className="pointer-events-auto flex items-center gap-3 px-4 py-1.5 rounded-xl border border-[#EAD4CC] text-xs font-semibold text-[#5B3D35]"
                style={{ backgroundColor: 'rgba(255, 250, 248, 0.92)' }}
              >
                <span>{hud.levelName}</span>
                <span className="text-[#C7B3AA]">·</span>
                <button
                  onClick={handleReturnTitle}
                  className="text-[#D93E6A] hover:underline cursor-pointer"
                >
                  Exit to Menu
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating 3D-projected Score Popups */}
      <div className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
        {popups.map((p) => (
          <div
            key={p.id}
            className="absolute animate-float-popup font-display font-extrabold whitespace-nowrap drop-shadow-sm"
            style={{
              left: `${p.x}px`,
              top: `${p.y}px`,
              color: p.color,
              fontSize: `${Math.round(22 * (p.scale ?? 1))}px`,
              textShadow: '0 2px 0 #FFFFFF, 0 0 8px rgba(255,255,255,0.9)',
            }}
          >
            {p.text}
            {p.subtext && (
              <span className="ml-1 text-base text-[#C97A1A]">{p.subtext}</span>
            )}
          </div>
        ))}

        {comboBanner && (
          <div
            key={comboBanner.id}
            className="absolute left-1/2 top-[28%] animate-combo-banner text-center whitespace-nowrap"
          >
            <div
              className="font-display text-3xl sm:text-4xl font-extrabold text-[#D93E6A]"
              style={{ textShadow: '0 3px 0 #FFFFFF, 0 6px 20px rgba(58,36,30,0.22)' }}
            >
              {comboBanner.text ?? `${comboBanner.multiplier}× Cascade!`}
            </div>
          </div>
        )}
      </div>

      {/* Achievement Toast */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border border-[#EBC97C] shadow-lg text-xs font-semibold text-[#3A241E]"
          style={{ backgroundColor: '#FFF7E0' }}
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      <GameModals
        activeModal={
          modal === 'SHOP' || modal === 'COLLECTION' || modal === 'CALENDAR' || modal === 'PRE_LEVEL'
            ? 'NONE'
            : modal
        }
        save={save}
        endSummary={endSummary}
        currentMode={currentModeRef.current}
        currentLevelId={currentLevelRef.current.id}
        onClose={() => setModal('NONE')}
        onStartLevel={handleOpenPreLevel}
        onNextLevel={handleNextLevel}
        onReplay={handleReplay}
        onReturnTitle={handleReturnTitle}
        onResume={handleResume}
        onBuyOrEquipCosmetic={handleBuyOrEquip}
        onUpdateSettings={handleUpdateSettings}
        onResetProgress={handleResetProgress}
      />

      {(modal === 'SHOP' || modal === 'COLLECTION') && (
        <ShopAndCollectionModal
          initialTab={modal === 'COLLECTION' ? 'flavors' : 'featured'}
          save={save}
          onClose={() => setModal('NONE')}
          onBuyOrEquipCosmetic={handleBuyOrEquip}
          onBuyBooster={handleBuyBooster}
        />
      )}

      {modal === 'CALENDAR' && (
        <DailyCalendarModal
          save={save}
          onClose={() => setModal('NONE')}
          onClaimToday={handleClaimDailyReward}
        />
      )}

      {modal === 'PRE_LEVEL' && pendingLaunch && (
        <PreLevelBoosterModal
          level={pendingLaunch.level}
          mode={pendingLaunch.mode}
          save={save}
          onClose={() => {
            setPendingLaunch(null);
            setModal('NONE');
          }}
          onBuyBooster={handleBuyBooster}
          onLaunch={launchLevel}
        />
      )}
    </div>
  );
}
