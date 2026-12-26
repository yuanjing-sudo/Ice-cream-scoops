import { createStarterBoosters } from './boosters';
import { createDefaultDailyRewardState } from './dailyRewards';
import { getCosmeticById } from './progression';
import type { BaseFlavorId, SaveData, SpecialPieceType } from './types';

const STORAGE_KEY = 'scoop_match_save_v1';
const BACKUP_KEY = 'scoop_match_save_v1.backup';
const FLAVOR_IDS: BaseFlavorId[] = ['vanilla', 'chocolate', 'strawberry', 'mint', 'blueberry', 'mango', 'pistachio', 'caramel', 'cookies', 'bubblegum', 'matcha', 'raspberry'];
const SPECIAL_IDS: Exclude<SpecialPieceType, 'NONE'>[] = ['STRIPED_H', 'STRIPED_V', 'BOMB', 'SUPER_SUNDAE', 'RAINBOW', 'GIANT'];

type UnknownRecord = Record<string, unknown>;
function asRecord(value: unknown): UnknownRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as UnknownRecord : {};
}
function finiteInt(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}
function uniqueStrings(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return [...fallback];
  return Array.from(new Set(value.filter((item): item is string => typeof item === 'string' && item.length > 0 && item.length <= 100)));
}
function allowedStrings<T extends string>(value: unknown, allowed: readonly T[], fallback: T[] = []): T[] {
  if (!Array.isArray(value)) return [...fallback];
  return Array.from(new Set(value.filter((item): item is T => typeof item === 'string' && allowed.includes(item as T))));
}

export function createDefaultSave(): SaveData {
  return {
    version: 2, coins: 260, totalStars: 0, highestUnlockedLevel: 1, currentLevel: 1,
    levelRecords: {},
    discoveredFlavors: ['vanilla', 'chocolate', 'strawberry', 'mint', 'blueberry'],
    discoveredSpecials: [],
    unlockedCosmetics: ['scoop_classic', 'board_waffle', 'vfx_cream', 'env_world', 'top_none'],
    equippedScoopStyle: 'scoop_classic', equippedBoardTheme: 'board_waffle',
    equippedVfxStyle: 'vfx_cream', equippedEnvTheme: 'env_world', equippedScoopTopping: 'top_none',
    boosters: createStarterBoosters(), dailyReward: createDefaultDailyRewardState(),
    stats: {
      totalMatches: 0, levelsCompleted: 0, threeStarLevels: 0, maxCombo: 0, specialCombos: 0,
      bestScore: 0, endlessBestScore: 0, timeAttackBestScore: 0, winStreak: 0, currentStreak: 0,
      dailyCompleted: 0, lastDailyKey: '', dailyBestScore: 0, zenMatches: 0,
      challengesCompleted: [], shopPurchases: 0, boostersUsed: 0,
    },
    unlockedAchievements: [],
    settings: { musicVolume: 0.4, sfxVolume: 0.72, muted: false, reducedMotion: false },
  };
}

/** Strictly normalizes untrusted persisted data while preserving valid progress from older save versions. */
export function normalizeSaveData(input: unknown): SaveData {
  const defaults = createDefaultSave();
  const root = asRecord(input);
  const stats = asRecord(root.stats);
  const rawBoosters = asRecord(root.boosters);
  const rawDaily = asRecord(root.dailyReward);
  const rawSettings = asRecord(root.settings);
  const rawRecords = asRecord(root.levelRecords);
  const levelRecords: SaveData['levelRecords'] = {};

  for (const [key, value] of Object.entries(rawRecords)) {
    const id = Number(key);
    const record = asRecord(value);
    if (!Number.isInteger(id) || id < 1 || id > 200) continue;
    levelRecords[id] = {
      stars: finiteInt(record.stars, 0, 0, 3),
      bestScore: finiteInt(record.bestScore, 0, 0, 100_000_000),
      completed: record.completed === true,
    };
  }

  const boosters = { ...defaults.boosters };
  for (const key of Object.keys(boosters) as Array<keyof typeof boosters>) {
    boosters[key] = finiteInt(rawBoosters[key], defaults.boosters[key], 0, 999);
  }
  const claimedDays = Array.isArray(rawDaily.claimedDays)
    ? Array.from(new Set(rawDaily.claimedDays.filter((day): day is number =>
      typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 28)))
    : defaults.dailyReward.claimedDays;

  const unlockedCosmetics = uniqueStrings(root.unlockedCosmetics, defaults.unlockedCosmetics)
    .filter((id) => Boolean(getCosmeticById(id)));
  for (const id of defaults.unlockedCosmetics) if (!unlockedCosmetics.includes(id)) unlockedCosmetics.push(id);
  const equipped = (value: unknown, category: string, fallback: string): string =>
    typeof value === 'string' && getCosmeticById(value)?.category === category && unlockedCosmetics.includes(value)
      ? value : fallback;

  const completedRecords = Object.values(levelRecords).filter((record) => record.completed);
  const totalStars = Object.values(levelRecords).reduce((sum, record) => sum + record.stars, 0);
  const highestFromRecords = Math.max(1, ...Object.entries(levelRecords)
    .filter(([, record]) => record.completed).map(([id]) => Math.min(200, Number(id) + 1)));
  const highestUnlockedLevel = Math.max(1, Math.min(200, finiteInt(root.highestUnlockedLevel, 1, 1, 200)), highestFromRecords);
  const currentLevel = Math.max(1, Math.min(highestUnlockedLevel, finiteInt(root.currentLevel, 1, 1, 200)));

  return {
    ...defaults,
    version: 2,
    coins: finiteInt(root.coins, defaults.coins, 0, 1_000_000_000),
    totalStars, highestUnlockedLevel, currentLevel, levelRecords,
    discoveredFlavors: allowedStrings(root.discoveredFlavors, FLAVOR_IDS, defaults.discoveredFlavors),
    discoveredSpecials: allowedStrings(root.discoveredSpecials, SPECIAL_IDS),
    unlockedCosmetics,
    equippedScoopStyle: equipped(root.equippedScoopStyle, 'scoopStyle', defaults.equippedScoopStyle),
    equippedBoardTheme: equipped(root.equippedBoardTheme, 'boardTheme', defaults.equippedBoardTheme),
    equippedVfxStyle: equipped(root.equippedVfxStyle, 'vfxStyle', defaults.equippedVfxStyle),
    equippedEnvTheme: equipped(root.equippedEnvTheme, 'envTheme', defaults.equippedEnvTheme),
    equippedScoopTopping: equipped(root.equippedScoopTopping, 'scoopTopping', defaults.equippedScoopTopping),
    boosters,
    dailyReward: {
      ...defaults.dailyReward,
      lastClaimDateKey: typeof rawDaily.lastClaimDateKey === 'string' ? rawDaily.lastClaimDateKey.slice(0, 10) : '',
      claimedDays,
      currentStreak: finiteInt(rawDaily.currentStreak, 0, 0, 10_000),
      longestStreak: finiteInt(rawDaily.longestStreak, 0, 0, 10_000),
      totalClaims: finiteInt(rawDaily.totalClaims, claimedDays.length, 0, 1_000_000),
      cycleCount: finiteInt(rawDaily.cycleCount, 1, 1, 100_000),
    },
    stats: {
      totalMatches: finiteInt(stats.totalMatches, 0, 0, 100_000_000),
      levelsCompleted: completedRecords.length,
      threeStarLevels: completedRecords.filter((record) => record.stars >= 3).length,
      maxCombo: finiteInt(stats.maxCombo, 0, 0, 100_000),
      specialCombos: finiteInt(stats.specialCombos, 0, 0, 100_000_000),
      bestScore: finiteInt(stats.bestScore, 0, 0, 100_000_000),
      endlessBestScore: finiteInt(stats.endlessBestScore, 0, 0, 100_000_000),
      timeAttackBestScore: finiteInt(stats.timeAttackBestScore, 0, 0, 100_000_000),
      winStreak: finiteInt(stats.winStreak, 0, 0, 100_000),
      currentStreak: finiteInt(stats.currentStreak, 0, 0, 100_000),
      dailyCompleted: finiteInt(stats.dailyCompleted, 0, 0, 100_000),
      lastDailyKey: typeof stats.lastDailyKey === 'string' ? stats.lastDailyKey.slice(0, 10) : '',
      dailyBestScore: finiteInt(stats.dailyBestScore, 0, 0, 100_000_000),
      zenMatches: finiteInt(stats.zenMatches, 0, 0, 100_000_000),
      challengesCompleted: uniqueStrings(stats.challengesCompleted),
      shopPurchases: finiteInt(stats.shopPurchases, 0, 0, 100_000_000),
      boostersUsed: finiteInt(stats.boostersUsed, 0, 0, 100_000_000),
    },
    unlockedAchievements: uniqueStrings(root.unlockedAchievements),
    settings: {
      musicVolume: typeof rawSettings.musicVolume === 'number' && Number.isFinite(rawSettings.musicVolume) ? Math.max(0, Math.min(1, rawSettings.musicVolume)) : defaults.settings.musicVolume,
      sfxVolume: typeof rawSettings.sfxVolume === 'number' && Number.isFinite(rawSettings.sfxVolume) ? Math.max(0, Math.min(1, rawSettings.sfxVolume)) : defaults.settings.sfxVolume,
      muted: typeof rawSettings.muted === 'boolean' ? rawSettings.muted : defaults.settings.muted,
      reducedMotion: typeof rawSettings.reducedMotion === 'boolean' ? rawSettings.reducedMotion : defaults.settings.reducedMotion,
    },
  };
}

export function loadSave(): SaveData {
  const defaults = createDefaultSave();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    try {
      return normalizeSaveData(JSON.parse(raw));
    } catch {
      try { window.localStorage.setItem(BACKUP_KEY, raw); } catch { /* Storage may be unavailable. */ }
      return defaults;
    }
  } catch {
    return defaults;
  }
}

export function persistSave(save: SaveData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const serialized = JSON.stringify(normalizeSaveData(save));
    const previous = window.localStorage.getItem(STORAGE_KEY);
    if (previous && previous !== serialized) {
      try { window.localStorage.setItem(BACKUP_KEY, previous); } catch { /* Best-effort recovery copy. */ }
    }
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Storage quota and privacy-mode failures must never interrupt a game session.
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}
