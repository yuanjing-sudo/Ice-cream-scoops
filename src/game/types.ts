/**
 * Core domain types for Scoop Match.
 */

export type BaseFlavorId =
  | 'vanilla'
  | 'chocolate'
  | 'strawberry'
  | 'mint'
  | 'blueberry'
  | 'mango'
  | 'pistachio'
  | 'caramel'
  | 'cookies'
  | 'bubblegum'
  | 'matcha'
  | 'raspberry';

export type SpecialPieceType =
  | 'NONE'
  | 'STRIPED_H'
  | 'STRIPED_V'
  | 'BOMB'
  | 'SUPER_SUNDAE'
  | 'RAINBOW'
  | 'GIANT';

export type PieceModifier = 'golden' | 'chocolateCovered' | 'sprinkleCovered';

export type ObstacleKind =
  | 'FROZEN'
  | 'WAFFLE'
  | 'CHOCOLATE_BARRIER'
  | 'STICKY_CARAMEL'
  | 'ICE_CUBE'
  | 'LOCKED';

export type EnginePhase =
  | 'IDLE'
  | 'SELECTED'
  | 'SWAPPING'
  | 'REVERTING'
  | 'MATCH_DETECTION'
  | 'CLEARING'
  | 'FALLING'
  | 'REFILLING'
  | 'CASCADE_CHECK'
  | 'RESHUFFLING'
  | 'LEVEL_END';

export type GameModeId =
  | 'CAMPAIGN'
  | 'ENDLESS'
  | 'DAILY'
  | 'TIME_ATTACK'
  | 'ZEN'
  | 'CHALLENGE';

export type ScreenId = 'TITLE' | 'PLAYING';

export type ModalId =
  | 'NONE'
  | 'LEVELS'
  | 'MODES'
  | 'COLLECTION'
  | 'SHOP'
  | 'CALENDAR'
  | 'PRE_LEVEL'
  | 'ACHIEVEMENTS'
  | 'SETTINGS'
  | 'PAUSE'
  | 'VICTORY'
  | 'GAME_OVER';

export type DifficultyRating = 'Gentle' | 'Sweet' | 'Balanced' | 'Tricky' | 'Master';

export interface CellCoord {
  r: number;
  c: number;
}

export interface Piece {
  id: number;
  flavor: BaseFlavorId;
  special: SpecialPieceType;
  modifiers: PieceModifier[];
  /** Used to avoid clearing a freshly spawned special piece during the same resolution pass */
  spawnedThisTurn?: boolean;
}

export interface Cell {
  r: number;
  c: number;
  /** False means hole/cutout in the board shape */
  active: boolean;
  piece: Piece | null;
  /** Ice cube tile layer under piece (hp 1..2) */
  iceCube: number;
  /** Frozen crust encapsulating scoop (adjacent match or special damages, hp 1..2) */
  frozen: number;
  /** Waffle block occupying the cell (no scoop inside, hp 1..3) */
  waffle: number;
  /** Chocolate barrier preventing pieces from falling through this cell (solid blocker, removable by specials or adjacent matches, hp 1..2) */
  barrier: number;
  /** Sticky caramel coating restricts swapping out of this cell until cleared (hp 1..2) */
  caramel: number;
  /** Locked clasp prevents swapping/falling until matched in place or hit by special */
  locked: boolean;
}

export interface BoardState {
  rows: number;
  cols: number;
  cells: Cell[][];
  availableFlavors: BaseFlavorId[];
  nextPieceId: number;
}

export type ObjectiveType =
  | 'SCORE'
  | 'COLLECT_FLAVOR'
  | 'CLEAR_FROZEN'
  | 'CLEAR_WAFFLE'
  | 'CLEAR_ICE'
  | 'CLEAR_CARAMEL'
  | 'CLEAR_BARRIER'
  | 'CLEAR_LOCKED'
  | 'COLLECT_RAINBOW'
  | 'COLLECT_SPECIAL';

export interface LevelObjective {
  id: string;
  type: ObjectiveType;
  label: string;
  flavor?: BaseFlavorId;
  target: number;
}

export interface LevelProgressMap {
  [objectiveId: string]: number;
}

export interface WorldDefinition {
  id: number;
  name: string;
  subtitle: string;
  startLevel: number;
  endLevel: number;
  primaryColor: string;
  accentColor: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  trayColor: string;
  tileA: string;
  tileB: string;
  flavors: BaseFlavorId[];
  propTheme: 'vanilla' | 'chocolate' | 'strawberry' | 'rainbow' | 'caramel' | 'frozen' | 'sundae' | 'legendary';
}

export interface LevelConfig {
  id: number;
  worldId: number;
  indexInWorld: number;
  name: string;
  rows: number;
  cols: number;
  moves: number;
  difficulty: DifficultyRating;
  flavors: BaseFlavorId[];
  objectives: LevelObjective[];
  starThresholds: [number, number, number];
  /** Mask of active cells: 1 = active, 0 = cutout */
  mask: number[][];
  /** Optional preset obstacles and modifiers */
  presetFrozen?: Array<{ r: number; c: number; hp: number }>;
  presetWaffle?: Array<{ r: number; c: number; hp: number }>;
  presetBarrier?: Array<{ r: number; c: number; hp: number }>;
  presetCaramel?: Array<{ r: number; c: number; hp: number }>;
  presetIce?: Array<{ r: number; c: number; hp: number }>;
  presetLocked?: Array<{ r: number; c: number }>;
  presetSpecials?: Array<{ r: number; c: number; special: SpecialPieceType; flavor?: BaseFlavorId }>;
  presetModifiers?: Array<{ r: number; c: number; modifier: PieceModifier }>;
  /** Exact handcrafted initial flavor grid when provided */
  presetGrid?: BaseFlavorId[][];
  seed: number;
  handcrafted?: boolean;
  /** Optional mode restriction for Challenge mode */
  challengeTag?: string;
  timeLimitSec?: number;
  /** Guaranteed valid opening swap */
  verifiedFirstMove?: [CellCoord, CellCoord];
}

export interface MatchGroup {
  cells: CellCoord[];
  flavor: BaseFlavorId;
  orientation: 'H' | 'V' | 'L' | 'T' | 'CROSS';
  length: number;
  spawnSpecial: SpecialPieceType;
  spawnCoord: CellCoord;
}

export interface ClearEvent {
  clearedCells: Array<{
    r: number;
    c: number;
    flavor: BaseFlavorId;
    special: SpecialPieceType;
    modifiers: PieceModifier[];
  }>;
  spawnedSpecials: Array<{
    r: number;
    c: number;
    flavor: BaseFlavorId;
    special: SpecialPieceType;
  }>;
  obstacleHits: Array<{
    r: number;
    c: number;
    kind: ObstacleKind;
    remainingHp: number;
  }>;
  comboComboEffect?:
    | 'RAINBOW_RAINBOW'
    | 'RAINBOW_BOMB'
    | 'RAINBOW_STRIPED'
    | 'RAINBOW_FLAVOR'
    | 'BOMB_BOMB'
    | 'BOMB_STRIPED'
    | 'BOMB_SUPER'
    | 'SUPER_SUPER'
    | 'STRIPED_STRIPED'
    | 'GIANT_BLAST';
  scoreDelta: number;
  comboStep: number;
  multiplier: number;
  shakePower: number;
  focusCoord: CellCoord;
  rainbowTargetFlavor?: BaseFlavorId;
  /** Beams/waves for special visuals */
  beams: Array<{
    kind: 'ROW' | 'COL' | 'RING' | 'RAINBOW_ARC';
    r: number;
    c: number;
    targetR?: number;
    targetC?: number;
    color: string;
  }>;
}

export interface FallMove {
  pieceId: number;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  isNew: boolean;
}

export interface SwapResult {
  valid: boolean;
  specialCombo: boolean;
  clearEvents: ClearEvent[];
  totalScore: number;
  maxCombo: number;
  discoveredFlavors: BaseFlavorId[];
  discoveredSpecials: SpecialPieceType[];
}

export interface FlavorInfo {
  id: BaseFlavorId;
  name: string;
  color: string;
  secondaryColor: string;
  accentColor: string;
  rarity: 'Classic' | 'Artisan' | 'Rare' | 'Legendary';
  unlockWorld: number;
  description: string;
  roughness: number;
  clearcoat: number;
  topping: 'none' | 'chips' | 'berry' | 'leaf' | 'sprinkles' | 'drizzle' | 'cookie' | 'dust' | 'star' | 'shell';
}

export interface SpecialInfo {
  id: Exclude<SpecialPieceType, 'NONE'>;
  name: string;
  howToMake: string;
  effect: string;
  color: string;
  rarity: 'Artisan' | 'Rare' | 'Legendary';
}

export type CosmeticCategory =
  | 'scoopStyle'
  | 'boardTheme'
  | 'vfxStyle'
  | 'envTheme'
  | 'scoopTopping';

export type ItemRarity = 'Classic' | 'Artisan' | 'Rare' | 'Legendary';

export interface CosmeticItem {
  id: string;
  category: CosmeticCategory;
  name: string;
  description: string;
  rarity: ItemRarity;
  cost: number;
  unlockStars?: number;
  swatch: string;
  accent: string;
  /** Optional 3-color preview swatch for themes/environments */
  previewColors?: [string, string, string];
  /** Optional badge label for shop highlights */
  collectionTag?: string;
}

export type BoosterId =
  | 'extra_moves'
  | 'scoop_bomb'
  | 'rainbow_starter'
  | 'ribbon_pair'
  | 'super_sundae'
  | 'double_score'
  | 'frost_thaw';

export interface BoosterDef {
  id: BoosterId;
  name: string;
  shortName: string;
  description: string;
  effectText: string;
  cost: number;
  bundleCost: number;
  bundleQty: number;
  color: string;
  accent: string;
  rarity: ItemRarity;
}

export type BoosterInventory = Record<BoosterId, number>;

export type DailyRewardKind = 'coins' | 'booster' | 'cosmetic' | 'bundle';

export interface DailyRewardDay {
  day: number;
  week: number;
  title: string;
  kind: DailyRewardKind;
  coins?: number;
  boosterId?: BoosterId;
  boosterQty?: number;
  cosmeticId?: string;
  milestone?: boolean;
}

export interface DailyRewardState {
  lastClaimDateKey: string;
  /** 1..28 next/current claimed day count in the cycle */
  claimedDays: number[];
  currentStreak: number;
  longestStreak: number;
  totalClaims: number;
  cycleCount: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  metric:
    | 'totalMatches'
    | 'levelsCompleted'
    | 'threeStarLevels'
    | 'maxCombo'
    | 'specialCombos'
    | 'bestScore'
    | 'discoveredFlavors'
    | 'winStreak'
    | 'dailyCompleted'
    | 'zenMatches';
}

export interface LevelRecord {
  stars: number;
  bestScore: number;
  completed: boolean;
}

export interface SettingsData {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  reducedMotion: boolean;
}

export interface SaveData {
  version: number;
  coins: number;
  totalStars: number;
  highestUnlockedLevel: number;
  currentLevel: number;
  levelRecords: Record<number, LevelRecord>;
  discoveredFlavors: BaseFlavorId[];
  discoveredSpecials: Exclude<SpecialPieceType, 'NONE'>[];
  unlockedCosmetics: string[];
  equippedScoopStyle: string;
  equippedBoardTheme: string;
  equippedVfxStyle: string;
  equippedEnvTheme: string;
  equippedScoopTopping: string;
  boosters: BoosterInventory;
  dailyReward: DailyRewardState;
  stats: {
    totalMatches: number;
    levelsCompleted: number;
    threeStarLevels: number;
    maxCombo: number;
    specialCombos: number;
    bestScore: number;
    endlessBestScore: number;
    timeAttackBestScore: number;
    winStreak: number;
    currentStreak: number;
    dailyCompleted: number;
    lastDailyKey: string;
    dailyBestScore: number;
    zenMatches: number;
    challengesCompleted: string[];
    shopPurchases: number;
    boostersUsed: number;
  };
  unlockedAchievements: string[];
  settings: SettingsData;
}

export interface FloatingPopup {
  id: number;
  text: string;
  subtext?: string;
  x: number; // px relative to viewport
  y: number;
  color: string;
  scale?: number;
}

export interface GameHudSnapshot {
  mode: GameModeId;
  levelId: number;
  levelName: string;
  worldName: string;
  worldId: number;
  score: number;
  movesLeft: number;
  totalMoves: number;
  timeLeftSec: number;
  combo: number;
  multiplier: number;
  phase: EnginePhase;
  objectives: LevelObjective[];
  progress: LevelProgressMap;
  starThresholds: [number, number, number];
  difficulty: DifficultyRating;
  challengeTag?: string;
  doubleScoreActive?: boolean;
  activeBoosters?: BoosterId[];
}

export interface EndScreenSummary {
  won: boolean;
  mode: GameModeId;
  levelId: number;
  levelName: string;
  score: number;
  bestScore: number;
  starsEarned: number;
  coinsEarned: number;
  newAchievements: AchievementDef[];
  newDiscoveries: string[];
  isNewBest: boolean;
  reason?: string;
}
