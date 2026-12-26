import { createStarterBoosters } from './boosters';
import { createDefaultDailyRewardState } from './dailyRewards';
import type { SaveData } from './types';

const STORAGE_KEY = 'scoop_match_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    coins: 260,
    totalStars: 0,
    highestUnlockedLevel: 1,
    currentLevel: 1,
    levelRecords: {},
    discoveredFlavors: ['vanilla', 'chocolate', 'strawberry', 'mint', 'blueberry'],
    discoveredSpecials: [],
    unlockedCosmetics: ['scoop_classic', 'board_waffle', 'vfx_cream', 'env_world', 'top_none'],
    equippedScoopStyle: 'scoop_classic',
    equippedBoardTheme: 'board_waffle',
    equippedVfxStyle: 'vfx_cream',
    equippedEnvTheme: 'env_world',
    equippedScoopTopping: 'top_none',
    boosters: createStarterBoosters(),
    dailyReward: createDefaultDailyRewardState(),
    stats: {
      totalMatches: 0,
      levelsCompleted: 0,
      threeStarLevels: 0,
      maxCombo: 0,
      specialCombos: 0,
      bestScore: 0,
      endlessBestScore: 0,
      timeAttackBestScore: 0,
      winStreak: 0,
      currentStreak: 0,
      dailyCompleted: 0,
      lastDailyKey: '',
      dailyBestScore: 0,
      zenMatches: 0,
      challengesCompleted: [],
      shopPurchases: 0,
      boostersUsed: 0,
    },
    unlockedAchievements: [],
    settings: {
      musicVolume: 0.4,
      sfxVolume: 0.72,
      muted: false,
      reducedMotion: false,
    },
  };
}

export function loadSave(): SaveData {
  const defaults = createDefaultSave();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return defaults;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...defaults,
      ...parsed,
      boosters: {
        ...defaults.boosters,
        ...(parsed.boosters ?? {}),
      },
      dailyReward: {
        ...defaults.dailyReward,
        ...(parsed.dailyReward ?? {}),
        claimedDays: Array.isArray(parsed.dailyReward?.claimedDays)
          ? parsed.dailyReward!.claimedDays
          : defaults.dailyReward.claimedDays,
      },
      stats: {
        ...defaults.stats,
        ...(parsed.stats ?? {}),
      },
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      levelRecords: parsed.levelRecords ?? {},
      discoveredFlavors: Array.isArray(parsed.discoveredFlavors)
        ? parsed.discoveredFlavors
        : defaults.discoveredFlavors,
      discoveredSpecials: Array.isArray(parsed.discoveredSpecials)
        ? parsed.discoveredSpecials
        : defaults.discoveredSpecials,
      unlockedCosmetics: Array.isArray(parsed.unlockedCosmetics)
        ? Array.from(new Set([...parsed.unlockedCosmetics, 'top_none']))
        : defaults.unlockedCosmetics,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : defaults.unlockedAchievements,
    };
  } catch {
    return defaults;
  }
}

export function persistSave(save: SaveData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}
