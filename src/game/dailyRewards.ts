import { getTodayKey } from './rng';
import type { BoosterId, DailyRewardDay, DailyRewardState, SaveData } from './types';

/**
 * 28-Day Rotating Daily Reward Calendar.
 * Weekly milestones deliver generous booster bundles and a rare topping / coin jackpot.
 */
export const DAILY_CALENDAR_REWARDS: DailyRewardDay[] = [
  // Week 1 — Welcome Sundae
  { day: 1, week: 1, title: 'Coin Scoop', kind: 'coins', coins: 60 },
  { day: 2, week: 1, title: 'Extra Moves', kind: 'booster', boosterId: 'extra_moves', boosterQty: 1 },
  { day: 3, week: 1, title: 'Coin Dish', kind: 'coins', coins: 90 },
  { day: 4, week: 1, title: 'Scoop Bomb', kind: 'booster', boosterId: 'scoop_bomb', boosterQty: 1 },
  { day: 5, week: 1, title: 'Parlor Coins', kind: 'coins', coins: 120 },
  { day: 6, week: 1, title: 'Ribbon Duo', kind: 'booster', boosterId: 'ribbon_pair', boosterQty: 1 },
  {
    day: 7,
    week: 1,
    title: 'Week 1 Chest',
    kind: 'bundle',
    coins: 220,
    boosterId: 'rainbow_starter',
    boosterQty: 1,
    cosmeticId: 'top_pearl_sugar',
    milestone: true,
  },

  // Week 2 — Artisan Treat
  { day: 8, week: 2, title: 'Warm Coins', kind: 'coins', coins: 100 },
  { day: 9, week: 2, title: 'Syrup Thaw', kind: 'booster', boosterId: 'frost_thaw', boosterQty: 1 },
  { day: 10, week: 2, title: 'Double Glaze', kind: 'booster', boosterId: 'double_score', boosterQty: 1 },
  { day: 11, week: 2, title: 'Caramel Purse', kind: 'coins', coins: 140 },
  { day: 12, week: 2, title: 'Super Sundae', kind: 'booster', boosterId: 'super_sundae', boosterQty: 1 },
  { day: 13, week: 2, title: 'Golden Coins', kind: 'coins', coins: 165 },
  {
    day: 14,
    week: 2,
    title: 'Week 2 Chest',
    kind: 'bundle',
    coins: 300,
    boosterId: 'extra_moves',
    boosterQty: 2,
    cosmeticId: 'top_ruby_cherry',
    milestone: true,
  },

  // Week 3 — Patisserie Reserve
  { day: 15, week: 3, title: 'Berry Coins', kind: 'coins', coins: 130 },
  { day: 16, week: 3, title: 'Bomb Pair', kind: 'booster', boosterId: 'scoop_bomb', boosterQty: 2 },
  { day: 17, week: 3, title: 'Mint Purse', kind: 'coins', coins: 170 },
  { day: 18, week: 3, title: 'Rainbow Scoop', kind: 'booster', boosterId: 'rainbow_starter', boosterQty: 1 },
  { day: 19, week: 3, title: 'Syrup Stack', kind: 'booster', boosterId: 'frost_thaw', boosterQty: 2 },
  { day: 20, week: 3, title: 'Vault Coins', kind: 'coins', coins: 210 },
  {
    day: 21,
    week: 3,
    title: 'Week 3 Chest',
    kind: 'bundle',
    coins: 380,
    boosterId: 'double_score',
    boosterQty: 2,
    cosmeticId: 'top_mini_macaron',
    milestone: true,
  },

  // Week 4 — Legendary Parlor
  { day: 22, week: 4, title: 'Honey Coins', kind: 'coins', coins: 160 },
  { day: 23, week: 4, title: 'Ribbon Stack', kind: 'booster', boosterId: 'ribbon_pair', boosterQty: 2 },
  { day: 24, week: 4, title: 'Royal Coins', kind: 'coins', coins: 230 },
  { day: 25, week: 4, title: 'Sundae Pair', kind: 'booster', boosterId: 'super_sundae', boosterQty: 2 },
  { day: 26, week: 4, title: 'Grand Purse', kind: 'coins', coins: 260 },
  { day: 27, week: 4, title: 'Rainbow Pair', kind: 'booster', boosterId: 'rainbow_starter', boosterQty: 2 },
  {
    day: 28,
    week: 4,
    title: 'Grand Parlor Jackpot',
    kind: 'bundle',
    coins: 650,
    boosterId: 'rainbow_starter',
    boosterQty: 2,
    cosmeticId: 'top_royal_crown',
    milestone: true,
  },
];

export function createDefaultDailyRewardState(): DailyRewardState {
  return {
    lastClaimDateKey: '',
    claimedDays: [],
    currentStreak: 0,
    longestStreak: 0,
    totalClaims: 0,
    cycleCount: 1,
  };
}

function parseDateKey(key: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

export function getNextClaimableDay(state: DailyRewardState): number {
  if (state.claimedDays.length >= 28) return 1;
  return state.claimedDays.length + 1;
}

export function canClaimDailyReward(state: DailyRewardState, todayKey = getTodayKey()): boolean {
  return state.lastClaimDateKey !== todayKey;
}

export function getStreakBonusCoins(streak: number): number {
  if (streak >= 14) return 75;
  if (streak >= 7) return 45;
  if (streak >= 3) return 20;
  return 0;
}

export interface DailyClaimOutcome {
  claimed: boolean;
  reward?: DailyRewardDay;
  streakBonusCoins: number;
  unlockedCosmeticId?: string;
}

export function claimDailyReward(save: SaveData, todayKey = getTodayKey()): DailyClaimOutcome {
  const dr = save.dailyReward;
  if (!canClaimDailyReward(dr, todayKey)) {
    return { claimed: false, streakBonusCoins: 0 };
  }

  // Check if streak continues (claimed yesterday) or resets
  let newStreak = 1;
  const prevMs = parseDateKey(dr.lastClaimDateKey);
  const nowMs = parseDateKey(todayKey);
  if (prevMs !== null && nowMs !== null) {
    const diffDays = Math.round((nowMs - prevMs) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      newStreak = dr.currentStreak + 1;
    } else if (diffDays <= 0) {
      return { claimed: false, streakBonusCoins: 0 };
    }
  }

  // Reset cycle cleanly after day 28
  let claimedDays = [...dr.claimedDays];
  let cycleCount = dr.cycleCount;
  if (claimedDays.length >= 28) {
    claimedDays = [];
    cycleCount += 1;
  }

  const dayNum = claimedDays.length + 1;
  const reward = DAILY_CALENDAR_REWARDS[dayNum - 1];
  claimedDays.push(dayNum);

  const streakBonusCoins = getStreakBonusCoins(newStreak);
  save.coins += (reward.coins ?? 0) + streakBonusCoins;

  if (reward.boosterId && reward.boosterQty) {
    const id = reward.boosterId as BoosterId;
    save.boosters[id] = (save.boosters[id] ?? 0) + reward.boosterQty;
  }

  let unlockedCosmeticId: string | undefined;
  if (reward.cosmeticId) {
    if (!save.unlockedCosmetics.includes(reward.cosmeticId)) {
      save.unlockedCosmetics.push(reward.cosmeticId);
      unlockedCosmeticId = reward.cosmeticId;
    } else {
      // Duplicate milestone cosmetic converts to generous coins
      save.coins += 180;
    }
  }

  save.dailyReward = {
    lastClaimDateKey: todayKey,
    claimedDays,
    currentStreak: newStreak,
    longestStreak: Math.max(dr.longestStreak, newStreak),
    totalClaims: dr.totalClaims + 1,
    cycleCount,
  };

  return {
    claimed: true,
    reward,
    streakBonusCoins,
    unlockedCosmeticId,
  };
}
