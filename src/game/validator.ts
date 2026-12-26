/**
 * Automated Puzzle Engine & 200-Level Campaign Validator for Scoop Match.
 * Run with: npx tsx src/game/validator.ts
 */
import { BOOSTER_DEFS, BOOSTER_MAP, createStarterBoosters, getBoosterCount } from './boosters';
import {
  canClaimDailyReward,
  claimDailyReward,
  createDefaultDailyRewardState,
  DAILY_CALENDAR_REWARDS,
  getNextClaimableDay,
  getStreakBonusCoins,
} from './dailyRewards';
import { CAMPAIGN_LEVELS, CHALLENGE_LEVELS, createDailyChallengeConfig } from './levels';
import {
  applyClearEventToObjectives,
  applyGravityAndRefill,
  areObjectivesComplete,
  buildBoardFromLevel,
  canSwapCell,
  computeStars,
  countBoardObstacles,
  createEmptyCell,
  createInitialProgress,
  createPiece,
  executeSpecialSwap,
  findAllValidMoves,
  findMatches,
  getComboMultiplier,
  reshuffleBoard,
  resolveMatches,
} from './matchEngine';
import { COSMETICS, getCosmeticById, grantWorldMasteryRewards, getWorldMasteryProgress } from './progression';
import { createDefaultSave, normalizeSaveData } from './saveManager';
import { createRng } from './rng';
import type { BaseFlavorId, BoardState, LevelConfig, SaveData } from './types';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function makeTestBoard(rows: number, cols: number, grid: BaseFlavorId[][]): BoardState {
  const board: BoardState = {
    rows,
    cols,
    availableFlavors: ['vanilla', 'strawberry', 'chocolate', 'mint', 'blueberry'],
    nextPieceId: 1,
    cells: [],
  };
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const cell = createEmptyCell(r, c, true);
      cell.piece = createPiece(board, grid[r][c]);
      row.push(cell);
    }
    board.cells.push(row);
  }
  return board;
}

const V = 'vanilla' as BaseFlavorId;
const S = 'strawberry' as BaseFlavorId;
const C = 'chocolate' as BaseFlavorId;
const M = 'mint' as BaseFlavorId;
const B = 'blueberry' as BaseFlavorId;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log('=== SCOOP MATCH AUTOMATED TEST SUITE ===');

test('Horizontal 3-match detection', () => {
  const b = makeTestBoard(5, 5, [
    [S, S, S, M, B],
    [C, M, B, V, C],
    [M, B, V, C, M],
    [B, V, C, M, B],
    [V, C, M, B, V],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].length === 3 && m[0].orientation === 'H', 'Expected H3 match');
});

test('Vertical 3-match detection', () => {
  const b = makeTestBoard(5, 5, [
    [M, S, C, B, V],
    [M, C, B, V, S],
    [M, B, V, S, C],
    [B, V, S, C, M],
    [V, S, C, M, B],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].length === 3 && m[0].orientation === 'V', 'Expected V3 match');
});

test('Four-piece horizontal creates STRIPED_V', () => {
  const b = makeTestBoard(5, 5, [
    [S, S, S, S, B],
    [C, M, B, V, C],
    [M, B, V, C, M],
    [B, V, C, M, B],
    [V, C, M, B, V],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].spawnSpecial === 'STRIPED_V', 'Expected STRIPED_V from H4');
});

test('Four-piece vertical creates STRIPED_H', () => {
  const b = makeTestBoard(5, 5, [
    [B, S, C, M, V],
    [B, C, M, V, S],
    [B, M, V, S, C],
    [B, V, S, C, M],
    [V, S, C, M, B],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].spawnSpecial === 'STRIPED_H', 'Expected STRIPED_H from V4');
});

test('Five-piece straight match creates RAINBOW', () => {
  const b = makeTestBoard(5, 5, [
    [C, C, C, C, C],
    [S, M, B, V, S],
    [M, B, V, S, M],
    [B, V, S, M, B],
    [V, S, M, B, V],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].spawnSpecial === 'RAINBOW', 'Expected RAINBOW from straight 5');
});

test('L-shaped match creates BOMB', () => {
  const b = makeTestBoard(5, 5, [
    [S, S, S, M, B],
    [S, C, M, B, V],
    [S, M, B, V, C],
    [B, V, C, M, B],
    [V, C, M, B, V],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].spawnSpecial === 'BOMB', `Expected BOMB from L-shape, got ${m[0]?.spawnSpecial}`);
});

test('T-shaped match creates SUPER_SUNDAE', () => {
  const b = makeTestBoard(5, 5, [
    [S, S, S, M, B],
    [C, S, M, B, V],
    [M, S, B, V, C],
    [B, V, C, M, B],
    [V, C, M, B, V],
  ]);
  const m = findMatches(b);
  assert(m.length === 1 && m[0].spawnSpecial === 'SUPER_SUNDAE', `Expected SUPER_SUNDAE from T-shape, got ${m[0]?.spawnSpecial}`);
});

test('Rainbow + Rainbow clears entire board', () => {
  const b = makeTestBoard(5, 5, [
    [V, S, C, M, B],
    [S, C, M, B, V],
    [C, M, B, V, S],
    [M, B, V, S, C],
    [B, V, S, C, M],
  ]);
  b.cells[2][2].piece!.special = 'RAINBOW';
  b.cells[2][3].piece!.special = 'RAINBOW';
  const ev = executeSpecialSwap(b, { r: 2, c: 2 }, { r: 2, c: 3 }, 1);
  assert(ev.comboComboEffect === 'RAINBOW_RAINBOW', 'Expected RAINBOW_RAINBOW effect');
  assert(ev.clearedCells.length === 25, `Expected all 25 cleared, got ${ev.clearedCells.length}`);
});

test('Rainbow + Bomb transforms matching flavor and blasts', () => {
  const b = makeTestBoard(5, 5, [
    [S, C, M, B, V],
    [C, S, B, V, M],
    [M, B, V, S, C],
    [B, V, C, M, S],
    [V, M, S, C, B],
  ]);
  b.cells[2][2].piece!.special = 'RAINBOW';
  b.cells[2][3].piece!.special = 'BOMB';
  const ev = executeSpecialSwap(b, { r: 2, c: 2 }, { r: 2, c: 3 }, 1);
  assert(ev.comboComboEffect === 'RAINBOW_BOMB', 'Expected RAINBOW_BOMB');
  assert(ev.clearedCells.length >= 12, `Expected large blast >=12, got ${ev.clearedCells.length}`);
});

test('Bomb + Bomb triggers mega 5x5 area', () => {
  const b = makeTestBoard(6, 6, Array.from({ length: 6 }, (_, r) =>
    Array.from({ length: 6 }, (_, c) => [V, S, C, M, B][(r * 2 + c) % 5]),
  ));
  b.cells[2][2].piece!.special = 'BOMB';
  b.cells[2][3].piece!.special = 'BOMB';
  const ev = executeSpecialSwap(b, { r: 2, c: 2 }, { r: 2, c: 3 }, 1);
  assert(ev.comboComboEffect === 'BOMB_BOMB' && ev.clearedCells.length >= 20, 'Expected huge Bomb+Bomb clear');
});

test('Bomb + Row Clearer triggers 3-row & 3-col cross', () => {
  const b = makeTestBoard(6, 6, Array.from({ length: 6 }, (_, r) =>
    Array.from({ length: 6 }, (_, c) => [V, S, C, M, B][(r * 2 + c) % 5]),
  ));
  b.cells[2][2].piece!.special = 'BOMB';
  b.cells[2][3].piece!.special = 'STRIPED_H';
  const ev = executeSpecialSwap(b, { r: 2, c: 2 }, { r: 2, c: 3 }, 1);
  assert(ev.comboComboEffect === 'BOMB_STRIPED' && ev.clearedCells.length >= 25, 'Expected cross beam clear');
});

test('Gravity, refill, and obstacle removal rules', () => {
  const b = makeTestBoard(5, 5, [
    [S, S, S, M, B],
    [C, M, B, V, C],
    [M, B, V, C, M],
    [B, V, C, M, B],
    [V, C, M, B, V],
  ]);
  b.cells[0][0].iceCube = 1;
  b.cells[1][1].frozen = 1;
  b.cells[1][2].waffle = 1;
  b.cells[0][3].caramel = 1;
  const matches = findMatches(b);
  const ev = resolveMatches(b, matches, 1);
  assert(b.cells[0][0].iceCube === 0, 'Ice cube should crack on match');
  assert(b.cells[1][1].frozen === 0, 'Frozen scoop should thaw on adjacent match');
  assert(b.cells[1][2].waffle === 0, 'Waffle block should take damage on adjacent match');
  assert(b.cells[0][3].caramel === 0, 'Sticky caramel should clear on adjacent match');
  const moves = applyGravityAndRefill(b, createRng(7));
  assert(moves.length >= 3, 'Gravity/refill should populate empty slots');
  assert(b.cells[0][0].piece !== null && b.cells[0][1].piece !== null, 'Top cells must be refilled');
  assert(ev.scoreDelta > 0, 'Score delta must be positive');
});

test('Locked & frozen & caramel cells block swapping', () => {
  const b = makeTestBoard(4, 4, [
    [V, S, C, M],
    [S, C, M, V],
    [C, M, V, S],
    [M, V, S, C],
  ]);
  b.cells[0][0].locked = true;
  b.cells[0][1].frozen = 1;
  b.cells[0][2].caramel = 1;
  assert(!canSwapCell(b, 0, 0), 'Locked cell must not swap');
  assert(!canSwapCell(b, 0, 1), 'Frozen cell must not swap');
  assert(!canSwapCell(b, 0, 2), 'Caramel cell must not swap');
  assert(canSwapCell(b, 0, 3), 'Normal cell should swap');
});

test('Dead-board reshuffle recovers valid moves with no immediate matches', () => {
  const b = makeTestBoard(4, 4, [
    [V, S, C, M],
    [C, M, V, S],
    [M, V, S, C],
    [S, C, M, V],
  ]);
  assert(findAllValidMoves(b).length === 0, 'Constructed board should have 0 moves initially');
  const ok = reshuffleBoard(b, createRng(123));
  assert(ok, 'Reshuffle should succeed');
  assert(findAllValidMoves(b).length > 0, 'Reshuffled board must have valid move');
});

test('Combo multipliers, scoring, objectives, and star thresholds', () => {
  assert(getComboMultiplier(1) === 1, '1x');
  assert(getComboMultiplier(2) === 2, '2x');
  assert(getComboMultiplier(3) === 3, '3x');
  assert(getComboMultiplier(4) === 4, '4x');
  assert(getComboMultiplier(99) === 10, 'Capped at 10x');
  assert(computeStars(500, [1000, 2000, 3000]) === 0, '0 stars');
  assert(computeStars(1200, [1000, 2000, 3000]) === 1, '1 star');
  assert(computeStars(2500, [1000, 2000, 3000]) === 2, '2 stars');
  assert(computeStars(3200, [1000, 2000, 3000]) === 3, '3 stars');

  const objs = [
    { id: 's', type: 'SCORE' as const, label: 'Score', target: 100 },
    { id: 'f', type: 'COLLECT_FLAVOR' as const, flavor: S, label: 'Strawberry', target: 3 },
  ];
  let prog = createInitialProgress(objs);
  prog = applyClearEventToObjectives(
    objs,
    prog,
    {
      clearedCells: [
        { r: 0, c: 0, flavor: S, special: 'NONE', modifiers: [] },
        { r: 0, c: 1, flavor: S, special: 'NONE', modifiers: [] },
        { r: 0, c: 2, flavor: S, special: 'NONE', modifiers: [] },
      ],
      spawnedSpecials: [],
      obstacleHits: [],
      scoreDelta: 180,
      comboStep: 1,
      multiplier: 1,
      shakePower: 0,
      focusCoord: { r: 0, c: 1 },
      beams: [],
    },
    180,
  );
  assert(areObjectivesComplete(objs, prog), 'Objectives should complete');
});

test('Validate all 200 campaign levels + daily + challenge levels', () => {
  assert(CAMPAIGN_LEVELS.length === 200, `Expected 200 levels, got ${CAMPAIGN_LEVELS.length}`);
  const allToValidate: LevelConfig[] = [
    ...CAMPAIGN_LEVELS,
    ...CHALLENGE_LEVELS,
    createDailyChallengeConfig('2026-12-26'),
  ];

  for (const lvl of allToValidate) {
    assert(lvl.moves > 0, `Level ${lvl.id} must have positive moves`);
    assert(lvl.starThresholds[0] < lvl.starThresholds[1] && lvl.starThresholds[1] < lvl.starThresholds[2],
      `Level ${lvl.id} star thresholds must strictly ascend`);

    const board = buildBoardFromLevel(lvl);
    const startMatches = findMatches(board);
    assert(startMatches.length === 0, `Level ${lvl.id} started with ${startMatches.length} auto-matches`);

    const validMoves = findAllValidMoves(board);
    assert(validMoves.length >= 1, `Level ${lvl.id} has no valid opening moves`);

    // Verify obstacle objectives do not exceed actual placed obstacles
    const obs = countBoardObstacles(board);
    for (const obj of lvl.objectives) {
      if (obj.type === 'CLEAR_ICE') assert(obs.ice >= obj.target, `Level ${lvl.id} ice objective exceeds placed (${obs.ice} < ${obj.target})`);
      if (obj.type === 'CLEAR_FROZEN') assert(obs.frozen >= obj.target, `Level ${lvl.id} frozen objective exceeds placed (${obs.frozen} < ${obj.target})`);
      if (obj.type === 'CLEAR_WAFFLE') assert(obs.waffle >= obj.target, `Level ${lvl.id} waffle objective exceeds placed (${obs.waffle} < ${obj.target})`);
      if (obj.type === 'CLEAR_CARAMEL') assert(obs.caramel >= obj.target, `Level ${lvl.id} caramel objective exceeds placed (${obs.caramel} < ${obj.target})`);
      if (obj.type === 'CLEAR_BARRIER') assert(obs.barrier >= obj.target, `Level ${lvl.id} barrier objective exceeds placed (${obs.barrier} < ${obj.target})`);
      if (obj.type === 'CLEAR_LOCKED') assert(obs.locked >= obj.target, `Level ${lvl.id} locked objective exceeds placed (${obs.locked} < ${obj.target})`);
    }
  }
});

test('Shop cosmetics catalog integrity across all 5 categories', () => {
  assert(COSMETICS.length === 46, `Expected 46 cosmetics, got ${COSMETICS.length}`);
  const ids = new Set<string>();
  const counts: Record<string, number> = {
    boardTheme: 0,
    envTheme: 0,
    scoopTopping: 0,
    scoopStyle: 0,
    vfxStyle: 0,
  };
  for (const item of COSMETICS) {
    assert(!ids.has(item.id), `Duplicate cosmetic ID: ${item.id}`);
    ids.add(item.id);
    assert(item.cost >= 0, `Negative cost on ${item.id}`);
    assert(item.category in counts, `Unexpected category ${item.category}`);
    counts[item.category] += 1;
    assert(getCosmeticById(item.id)?.id === item.id, `getCosmeticById mismatch for ${item.id}`);
  }
  assert(counts.boardTheme === 10, `Expected 10 board themes, got ${counts.boardTheme}`);
  assert(counts.envTheme === 10, `Expected 10 env themes, got ${counts.envTheme}`);
  assert(counts.scoopTopping === 14, `Expected 14 scoop toppings, got ${counts.scoopTopping}`);
  assert(counts.scoopStyle === 6, `Expected 6 scoop styles, got ${counts.scoopStyle}`);
  assert(counts.vfxStyle === 6, `Expected 6 VFX styles, got ${counts.vfxStyle}`);
});

test('Booster catalog definitions & starter inventory', () => {
  assert(BOOSTER_DEFS.length === 7, `Expected 7 boosters, got ${BOOSTER_DEFS.length}`);
  const starter = createStarterBoosters();
  for (const b of BOOSTER_DEFS) {
    assert(BOOSTER_MAP[b.id].id === b.id, `Booster map mismatch for ${b.id}`);
    assert(b.cost > 0 && b.bundleCost > 0 && b.bundleQty === 3, `Invalid pricing on ${b.id}`);
    assert(b.bundleCost < b.cost * b.bundleQty, `Bundle must discount ${b.id}`);
    assert(getBoosterCount(starter, b.id) >= 1, `Expected >=1 starter ${b.id}`);
  }
});

test('28-day Daily Reward Calendar claim, streak, duplicate guard & cycle rollover', () => {
  assert(DAILY_CALENDAR_REWARDS.length === 28, `Expected 28 rewards, got ${DAILY_CALENDAR_REWARDS.length}`);
  for (let i = 0; i < 28; i++) {
    const r = DAILY_CALENDAR_REWARDS[i];
    assert(r.day === i + 1, `Expected day ${i + 1}, got ${r.day}`);
    if (r.boosterId) assert(Boolean(BOOSTER_MAP[r.boosterId]), `Unknown booster ${r.boosterId} on day ${r.day}`);
    if (r.cosmeticId) assert(Boolean(getCosmeticById(r.cosmeticId)), `Unknown cosmetic ${r.cosmeticId} on day ${r.day}`);
  }

  const fakeSave: SaveData = {
    version: 2,
    currentLevel: 1,
    highestUnlockedLevel: 1,
    coins: 100,
    totalStars: 0,
    levelRecords: {},
    unlockedAchievements: [],
    discoveredFlavors: [],
    discoveredSpecials: [],
    unlockedCosmetics: ['top_none'],
    equippedScoopStyle: 'scoop_classic',
    equippedBoardTheme: 'board_waffle',
    equippedVfxStyle: 'vfx_cream',
    equippedEnvTheme: 'env_parlor',
    equippedScoopTopping: 'top_none',
    boosters: createStarterBoosters(),
    dailyReward: createDefaultDailyRewardState(),
    settings: { musicVolume: 0.4, sfxVolume: 0.7, muted: false, reducedMotion: false },
    stats: {
      totalMatches: 0,
      maxCombo: 0,
      specialCombos: 0,
      levelsCompleted: 0,
      threeStarLevels: 0,
      bestScore: 0,
      endlessBestScore: 0,
      timeAttackBestScore: 0,
      dailyBestScore: 0,
      dailyCompleted: 0,
      lastDailyKey: '',
      winStreak: 0,
      currentStreak: 0,
      zenMatches: 0,
      challengesCompleted: [],
      shopPurchases: 0,
      boostersUsed: 0,
    },
  };

  assert(canClaimDailyReward(fakeSave.dailyReward, '2026-12-01'), 'Day 1 should be claimable');
  assert(getNextClaimableDay(fakeSave.dailyReward) === 1, 'Next day should be 1');

  const d1 = claimDailyReward(fakeSave, '2026-12-01');
  assert(d1.claimed && d1.reward?.day === 1, 'Should claim Day 1');
  assert(fakeSave.dailyReward.currentStreak === 1, 'Streak should be 1');

  const dup = claimDailyReward(fakeSave, '2026-12-01');
  assert(!dup.claimed, 'Same-day duplicate claim must be rejected');

  // Consecutive day 2
  const d2 = claimDailyReward(fakeSave, '2026-12-02');
  assert(d2.claimed && d2.reward?.day === 2 && fakeSave.dailyReward.currentStreak === 2, 'Streak should advance to 2');

  // Gap resets streak
  const d3 = claimDailyReward(fakeSave, '2026-12-05');
  assert(d3.claimed && d3.reward?.day === 3 && fakeSave.dailyReward.currentStreak === 1, 'Gap should reset streak to 1');

  // Fast-forward to Day 7 milestone unlock
  for (let d = 6; d <= 9; d++) {
    claimDailyReward(fakeSave, `2026-12-${String(d).padStart(2, '0')}`);
  }
  assert(fakeSave.unlockedCosmetics.includes('top_pearl_sugar'), 'Day 7 chest should unlock Pearl Sugar');
  assert(getStreakBonusCoins(3) === 20 && getStreakBonusCoins(7) === 45 && getStreakBonusCoins(14) === 75, 'Streak bonus tiers');

  // Rollover after Day 28
  fakeSave.dailyReward.claimedDays = Array.from({ length: 28 }, (_, i) => i + 1);
  fakeSave.dailyReward.lastClaimDateKey = '2026-12-20';
  const roll = claimDailyReward(fakeSave, '2026-12-21');
  assert(roll.claimed && roll.reward?.day === 1 && fakeSave.dailyReward.cycleCount === 2, 'Cycle should roll over to cycle 2 day 1');
});

test('Save normalization repairs malformed values and derives progression safely', () => {
  const normalized = normalizeSaveData({
    coins: -500, currentLevel: 9999, highestUnlockedLevel: 9999, totalStars: 999999,
    levelRecords: {
      '1': { stars: 3, bestScore: 2500, completed: true },
      '2': { stars: 99, bestScore: -1, completed: true },
      '999': { stars: 3, bestScore: 9999, completed: true },
      bad: { stars: 3, bestScore: 1, completed: true },
    },
    boosters: { extra_moves: -5, unknown: 500 },
    settings: { musicVolume: 4, sfxVolume: -2, muted: 'yes', reducedMotion: true },
    discoveredFlavors: ['vanilla', 'not-a-flavor'],
    unlockedCosmetics: ['board_waffle', 'not-a-cosmetic'],
  });
  assert(normalized.coins === 0, 'Coins must be clamped');
  assert(normalized.currentLevel === 200 && normalized.highestUnlockedLevel === 200, 'Out-of-range progress must be capped at the campaign maximum');
  assert(normalized.totalStars === 6, 'Stars must be derived from validated records');
  assert(normalized.stats.levelsCompleted === 2 && normalized.stats.threeStarLevels === 2, 'Completion statistics must be derived');
  assert(normalized.levelRecords[2].stars === 3 && normalized.levelRecords[2].bestScore === 0, 'Record fields must be clamped');
  assert(normalized.boosters.extra_moves === 0, 'Booster inventory must be clamped');
  assert(normalized.settings.musicVolume === 1 && normalized.settings.sfxVolume === 0, 'Audio settings must be clamped');
  assert(!normalized.settings.muted && normalized.settings.reducedMotion, 'Boolean settings must be type-safe');
  assert(normalized.discoveredFlavors.length === 1 && normalized.unlockedCosmetics.length >= 5, 'Unknown catalog IDs must be removed and starter items retained');
  assert(normalizeSaveData(null).coins === createDefaultSave().coins, 'Null saves must safely fall back to defaults');
});

test('Eight world mastery keepsakes unlock exactly once after all 25 levels', () => {
  const save = createDefaultSave();
  const initial = getWorldMasteryProgress(save, 1);
  assert(initial.completed === 0 && initial.total === 25 && !initial.claimed, 'Fresh mastery progress should be empty');
  for (let id = 1; id <= 24; id++) save.levelRecords[id] = { stars: 3, bestScore: 5000, completed: true };
  assert(grantWorldMasteryRewards(save).length === 0, 'Reward must not unlock before the final level');
  save.levelRecords[25] = { stars: 2, bestScore: 4000, completed: true };
  const first = grantWorldMasteryRewards(save);
  assert(first.length === 1 && first[0].id === 'scoop_gelato', 'World 1 should grant its keepsake');
  assert(grantWorldMasteryRewards(save).length === 0, 'Keepsakes must not be granted twice');
  for (let worldId = 2; worldId <= 8; worldId++) {
    for (let id = (worldId - 1) * 25 + 1; id <= worldId * 25; id++) {
      save.levelRecords[id] = { stars: 1, bestScore: 1000, completed: true };
    }
  }
  assert(grantWorldMasteryRewards(save).length === 7, 'All remaining worlds should grant their keepsakes');
});

console.log(`\nALL ${passed}/${passed} TESTS PASSED (including 200 campaign levels + Daily + 4 Challenges + Shop/Calendar/Boosters).`);
