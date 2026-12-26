import { WORLDS } from './levels';
import type { AchievementDef, CosmeticItem, SaveData } from './types';

export const COSMETICS: CosmeticItem[] = [
  // =========================================================
  // BOARD THEMES (10 curated parlor trays)
  // =========================================================
  {
    id: 'board_waffle',
    category: 'boardTheme',
    name: 'Waffle & Marble',
    description: 'Warm toasted waffle trim paired with Carrara cream marble tiles.',
    rarity: 'Classic',
    cost: 0,
    swatch: '#F2DFC8',
    accent: '#C98A55',
    previewColors: ['#F3DFC8', '#FFFBF6', '#FCE8EE'],
  },
  {
    id: 'board_rose',
    category: 'boardTheme',
    name: 'Rose Parlor',
    description: 'Blush ceramic tray lined with champagne rose-gold edging.',
    rarity: 'Classic',
    cost: 120,
    swatch: '#FAD4DF',
    accent: '#D96B8C',
    previewColors: ['#F2C1D0', '#FFF9FB', '#FCE3EA'],
  },
  {
    id: 'board_cocoa',
    category: 'boardTheme',
    name: 'Cocoa Slate',
    description: 'Rich espresso walnut frame highlighting bright pastel scoops.',
    rarity: 'Artisan',
    cost: 180,
    swatch: '#5C3A2E',
    accent: '#E2B488',
    previewColors: ['#5C3A2E', '#FAF2EB', '#EAD6C8'],
  },
  {
    id: 'board_matcha',
    category: 'boardTheme',
    name: 'Kyoto Matcha Stone',
    description: 'Cool celadon bamboo tray with soft stone-cream alternating tiles.',
    rarity: 'Artisan',
    cost: 210,
    swatch: '#9EC5A2',
    accent: '#4F7A54',
    previewColors: ['#8CB58F', '#F7FBF4', '#E1EFE0'],
  },
  {
    id: 'board_honey',
    category: 'boardTheme',
    name: 'Honeycomb Brass',
    description: 'Sun-warmed amber wood framed with burnished brass rails.',
    rarity: 'Artisan',
    cost: 230,
    swatch: '#F0C77B',
    accent: '#B57A1A',
    previewColors: ['#DFB164', '#FFFBF0', '#FBE9C4'],
  },
  {
    id: 'board_lavender',
    category: 'boardTheme',
    name: 'Lavender Patisserie',
    description: 'Soft lilac porcelain tiles accented with dusty plum trim.',
    rarity: 'Rare',
    cost: 260,
    swatch: '#D8C8F2',
    accent: '#7D5BA6',
    previewColors: ['#CBB6EB', '#FCFAFF', '#EFE6FC'],
  },
  {
    id: 'board_frost',
    category: 'boardTheme',
    name: 'Glacier Quartz',
    description: 'Chilled porcelain blue-white tray for crisp icy contrast.',
    rarity: 'Rare',
    cost: 290,
    unlockStars: 20,
    swatch: '#DCEEF8',
    accent: '#68A5C9',
    previewColors: ['#BCDDF0', '#F7FCFF', '#DFEFF9'],
  },
  {
    id: 'board_midnight',
    category: 'boardTheme',
    name: 'Midnight Velvet',
    description: 'Deep plum-indigo lacquered tray with warm antique gold framing.',
    rarity: 'Rare',
    cost: 340,
    swatch: '#3B2F4A',
    accent: '#E2B454',
    previewColors: ['#342842', '#4D3D5E', '#413252'],
  },
  {
    id: 'board_sakura',
    category: 'boardTheme',
    name: 'Sakura Terrace',
    description: 'Petal-pink lacquered hinoki wood with pearl blossom tiles.',
    rarity: 'Legendary',
    cost: 420,
    unlockStars: 40,
    swatch: '#F9C6D4',
    accent: '#D94B72',
    previewColors: ['#F2A9BE', '#FFF7F9', '#FCE0E8'],
    collectionTag: 'Spring Edition',
  },
  {
    id: 'board_obsidian_gold',
    category: 'boardTheme',
    name: 'Royal Marble & Gold',
    description: 'Grand parlor onyx slate inlaid with gleaming champagne gold.',
    rarity: 'Legendary',
    cost: 520,
    unlockStars: 60,
    swatch: '#2C2426',
    accent: '#F5C451',
    previewColors: ['#2C2426', '#45383B', '#372C2F'],
    collectionTag: 'Parlor Reserve',
  },

  // =========================================================
  // BACKGROUND ENVIRONMENTS (10 atmospheric 3D worlds)
  // =========================================================
  {
    id: 'env_world',
    category: 'envTheme',
    name: 'Match World',
    description: 'Automatically adapts the 3D horizon to the current campaign world.',
    rarity: 'Classic',
    cost: 0,
    swatch: '#FCE4EC',
    accent: '#E8A5B8',
    previewColors: ['#FFF1E6', '#FCE4EC', '#F7ECD3'],
  },
  {
    id: 'env_sunset',
    category: 'envTheme',
    name: 'Peach Sorbet Sunset',
    description: 'Golden-apricot evening light over warm pastel dessert hills.',
    rarity: 'Artisan',
    cost: 160,
    swatch: '#FFD2B3',
    accent: '#E97D5E',
    previewColors: ['#FFB49A', '#FFD9BD', '#FCE2C4'],
  },
  {
    id: 'env_mint',
    category: 'envTheme',
    name: 'Mint Conservatory',
    description: 'Cool botanical seafoam haze with bright sunlit cream highlights.',
    rarity: 'Artisan',
    cost: 180,
    swatch: '#D4F3E8',
    accent: '#49B391',
    previewColors: ['#B0E3D1', '#DCF5EC', '#F4FCF9'],
  },
  {
    id: 'env_lavender',
    category: 'envTheme',
    name: 'Twilight Lavender',
    description: 'Serene lilac sky mist surrounded by soft violet sugar dunes.',
    rarity: 'Artisan',
    cost: 210,
    swatch: '#E5DAFA',
    accent: '#8B6BC2',
    previewColors: ['#CFC0EE', '#ECE4FC', '#F7F2FF'],
  },
  {
    id: 'env_berry',
    category: 'envTheme',
    name: 'Raspberry Orchard',
    description: 'Velvet rose-berry mist fading into sweet cream hills.',
    rarity: 'Rare',
    cost: 250,
    swatch: '#F7C1D0',
    accent: '#C93860',
    previewColors: ['#EA9FB4', '#FAD8E2', '#FFF0F4'],
  },
  {
    id: 'env_lemonade',
    category: 'envTheme',
    name: 'Citrus Courtyard',
    description: 'Bright lemon-chiffon sunlight with warm golden horizon fog.',
    rarity: 'Rare',
    cost: 260,
    swatch: '#FFF2B2',
    accent: '#D9A61E',
    previewColors: ['#F9E28C', '#FFF5CC', '#FFFCEF'],
  },
  {
    id: 'env_arctic',
    category: 'envTheme',
    name: 'Glacier Creamery',
    description: 'Crisp pale-blue aurora glow across frosted crystal peaks.',
    rarity: 'Rare',
    cost: 290,
    unlockStars: 25,
    swatch: '#CBE8F7',
    accent: '#4D90B8',
    previewColors: ['#A9D5EC', '#DCF1FC', '#F4FAFF'],
  },
  {
    id: 'env_espresso',
    category: 'envTheme',
    name: 'Velvet Mocha Lounge',
    description: 'Cozy toasted cocoa parlor tones with warm golden ambience.',
    rarity: 'Rare',
    cost: 320,
    swatch: '#D8B9A6',
    accent: '#6B422E',
    previewColors: ['#A67E66', '#E5CFC0', '#F5E8DE'],
  },
  {
    id: 'env_sakura',
    category: 'envTheme',
    name: 'Blossom Promenade',
    description: 'Luminous cherry-blossom haze beneath sunlit pink cream hills.',
    rarity: 'Legendary',
    cost: 400,
    unlockStars: 35,
    swatch: '#FBD2DF',
    accent: '#E0628A',
    previewColors: ['#F7B2C8', '#FDE2EB', '#FFF5F8'],
    collectionTag: 'Spring Edition',
  },
  {
    id: 'env_starlight',
    category: 'envTheme',
    name: 'Starlight Gala',
    description: 'Deep indigo evening salon lit by warm champagne reflections.',
    rarity: 'Legendary',
    cost: 480,
    unlockStars: 55,
    swatch: '#3D375E',
    accent: '#F5C451',
    previewColors: ['#292442', '#3F3861', '#564E7E'],
    collectionTag: 'Grand Salon',
  },

  // =========================================================
  // RARE AESTHETIC SCOOP TOPPINGS (14 real 3D meshes on every scoop!)
  // =========================================================
  {
    id: 'top_none',
    category: 'scoopTopping',
    name: 'Natural Garnish',
    description: 'Each flavour displays its own classic artisan garnish.',
    rarity: 'Classic',
    cost: 0,
    swatch: '#F7ECD3',
    accent: '#D99B5E',
  },
  {
    id: 'top_pearl_sugar',
    category: 'scoopTopping',
    name: 'Sugar Pearls',
    description: 'Delicate ring of shimmering ivory pearl dragées around the crown.',
    rarity: 'Artisan',
    cost: 140,
    swatch: '#FFF8F0',
    accent: '#E2D4C5',
  },
  {
    id: 'top_sprinkle_confetti',
    category: 'scoopTopping',
    name: 'Confetti Sprinkles',
    description: 'Playful rainbow sugar jimmies scattered over every scoop.',
    rarity: 'Artisan',
    cost: 160,
    swatch: '#FF85A1',
    accent: '#69D6B0',
  },
  {
    id: 'top_cocoa_curl',
    category: 'scoopTopping',
    name: 'Cocoa Wafer Curl',
    description: 'Crisp double-dipped rolled chocolate wafer cigar perched at an angle.',
    rarity: 'Artisan',
    cost: 175,
    swatch: '#6B3F2E',
    accent: '#D8A26A',
  },
  {
    id: 'top_honey_drizzle',
    category: 'scoopTopping',
    name: 'Amber Honey Halo',
    description: 'Glossy golden blossom-honey ribbon wrapped across every scoop top.',
    rarity: 'Artisan',
    cost: 190,
    swatch: '#F4B43A',
    accent: '#FFE59E',
  },
  {
    id: 'top_ruby_cherry',
    category: 'scoopTopping',
    name: 'Maraschino Ruby',
    description: 'Glossy candied cherry crowned with a delicate emerald stem.',
    rarity: 'Rare',
    cost: 240,
    swatch: '#C9184A',
    accent: '#2E9B76',
  },
  {
    id: 'top_mint_rosette',
    category: 'scoopTopping',
    name: 'Mint & Cream Rosette',
    description: 'Fluted Chantilly cream peak framed by twin garden mint leaves.',
    rarity: 'Rare',
    cost: 250,
    swatch: '#7DD3B6',
    accent: '#FFFBF5',
  },
  {
    id: 'top_waffle_fan',
    category: 'scoopTopping',
    name: 'Crisp Waffle Fan',
    description: 'Golden fluted Belgian wafer fan tucked into the scoop crest.',
    rarity: 'Rare',
    cost: 270,
    swatch: '#D99E60',
    accent: '#8E5624',
  },
  {
    id: 'top_mini_macaron',
    category: 'scoopTopping',
    name: 'Mini French Macaron',
    description: 'Tiny pastel Parisian macaron resting gracefully atop each dome.',
    rarity: 'Rare',
    cost: 310,
    unlockStars: 15,
    swatch: '#F497B6',
    accent: '#FFF7FA',
    collectionTag: 'Parisian',
  },
  {
    id: 'top_star_charms',
    category: 'scoopTopping',
    name: 'Gilded Sugar Stars',
    description: 'Cluster of gleaming metallic star candies floating at the apex.',
    rarity: 'Rare',
    cost: 330,
    swatch: '#FFD166',
    accent: '#FFF3B0',
  },
  {
    id: 'top_snowflake',
    category: 'scoopTopping',
    name: 'Frosted Sugar Crystal',
    description: 'Translucent glacial ice-sugar star resting atop every scoop.',
    rarity: 'Rare',
    cost: 350,
    swatch: '#B2E2F8',
    accent: '#FFFFFF',
    collectionTag: 'Winter',
  },
  {
    id: 'top_rose_petal',
    category: 'scoopTopping',
    name: 'Candied Rose Bloom',
    description: 'Sculpted blush rose petals crystallized in fine sparkling sugar.',
    rarity: 'Legendary',
    cost: 420,
    unlockStars: 30,
    swatch: '#E55A82',
    accent: '#FFD4E0',
    collectionTag: 'Botanical',
  },
  {
    id: 'top_halo_ring',
    category: 'scoopTopping',
    name: 'Spun Sugar Halo',
    description: 'Slowly orbiting golden spun-sugar ring encircling each scoop.',
    rarity: 'Legendary',
    cost: 480,
    unlockStars: 45,
    swatch: '#FFE08A',
    accent: '#FF9EBB',
    collectionTag: 'Celestial',
  },
  {
    id: 'top_royal_crown',
    category: 'scoopTopping',
    name: 'Royal Gold Crown',
    description: 'Miniature jewel-tipped patisserie tiara reserved for grand masters.',
    rarity: 'Legendary',
    cost: 620,
    unlockStars: 60,
    swatch: '#F5C451',
    accent: '#D93E6A',
    collectionTag: 'Parlor Reserve',
  },

  // =========================================================
  // SCOOP FINISHES (6 material finishes)
  // =========================================================
  {
    id: 'scoop_classic',
    category: 'scoopStyle',
    name: 'Classic Parlor',
    description: 'Smooth hand-scooped domes with soft creamy highlights.',
    rarity: 'Classic',
    cost: 0,
    swatch: '#F48CA4',
    accent: '#F7ECD3',
  },
  {
    id: 'scoop_glazed',
    category: 'scoopStyle',
    name: 'Patisserie Glaze',
    description: 'Mirror-gloss ganache sheen with crisp studio reflections.',
    rarity: 'Artisan',
    cost: 130,
    swatch: '#D9436A',
    accent: '#FFE5EC',
  },
  {
    id: 'scoop_gelato',
    category: 'scoopStyle',
    name: 'Velvet Artisan',
    description: 'Whipped matte-soft gelato with extra sculpted swirl ridges.',
    rarity: 'Artisan',
    cost: 180,
    swatch: '#9EC57C',
    accent: '#F4F1E8',
  },
  {
    id: 'scoop_sorbet',
    category: 'scoopStyle',
    name: 'Sparkling Sorbet',
    description: 'Crystalline satin finish catching bright frosty rim reflections.',
    rarity: 'Rare',
    cost: 240,
    swatch: '#7DD3B6',
    accent: '#FFFFFF',
  },
  {
    id: 'scoop_gilded',
    category: 'scoopStyle',
    name: 'Golden Leaf',
    description: 'Lustrous golden base rings and warm metallic accents.',
    rarity: 'Rare',
    cost: 290,
    unlockStars: 25,
    swatch: '#D8964D',
    accent: '#FFD966',
  },
  {
    id: 'scoop_porcelain',
    category: 'scoopStyle',
    name: 'Royal Porcelain',
    description: 'High-clearcoat translucent glaze inspired by fine dessert ware.',
    rarity: 'Legendary',
    cost: 440,
    unlockStars: 50,
    swatch: '#E5D4F7',
    accent: '#FFD6E8',
  },

  // =========================================================
  // VFX BURST EFFECTS (6 particle palettes)
  // =========================================================
  {
    id: 'vfx_cream',
    category: 'vfxStyle',
    name: 'Creamy Splash',
    description: 'Velvet pastel droplets matching each cleared flavour.',
    rarity: 'Classic',
    cost: 0,
    swatch: '#FFF0F3',
    accent: '#F48CA4',
  },
  {
    id: 'vfx_confetti',
    category: 'vfxStyle',
    name: 'Sprinkle Burst',
    description: 'Vibrant rainbow confetti bursts with larger celebratory pops.',
    rarity: 'Artisan',
    cost: 160,
    swatch: '#FFB84D',
    accent: '#7DD3B6',
  },
  {
    id: 'vfx_berry',
    category: 'vfxStyle',
    name: 'Berry Fizz',
    description: 'Effervescent ruby, rose, and champagne bubble splashes.',
    rarity: 'Artisan',
    cost: 190,
    swatch: '#D93E6A',
    accent: '#FFD6E0',
  },
  {
    id: 'vfx_frost',
    category: 'vfxStyle',
    name: 'Glacier Spark',
    description: 'Cool shimmering ice-blue crystals on every matched scoop.',
    rarity: 'Rare',
    cost: 230,
    swatch: '#9ED6F0',
    accent: '#FFFFFF',
  },
  {
    id: 'vfx_shimmer',
    category: 'vfxStyle',
    name: 'Golden Starlight',
    description: 'Sparkling gold ribbons and warm luminous burst particles.',
    rarity: 'Rare',
    cost: 270,
    unlockStars: 20,
    swatch: '#FFD166',
    accent: '#FFF6D1',
  },
  {
    id: 'vfx_aurora',
    category: 'vfxStyle',
    name: 'Aurora Prism',
    description: 'Iridescent mint, lilac, and peach glowing prismatic droplets.',
    rarity: 'Legendary',
    cost: 390,
    unlockStars: 45,
    swatch: '#A78BFA',
    accent: '#6EE7B7',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_scoop',
    title: 'First Taste',
    description: 'Clear your first 3 matches.',
    rewardCoins: 30,
    target: 3,
    metric: 'totalMatches',
  },
  {
    id: 'match_50',
    title: 'Parlor Regular',
    description: 'Complete 50 total matches.',
    rewardCoins: 75,
    target: 50,
    metric: 'totalMatches',
  },
  {
    id: 'match_250',
    title: 'Master Scooper',
    description: 'Complete 250 total matches.',
    rewardCoins: 180,
    target: 250,
    metric: 'totalMatches',
  },
  {
    id: 'level_1',
    title: 'Grand Opening',
    description: 'Complete your first campaign level.',
    rewardCoins: 40,
    target: 1,
    metric: 'levelsCompleted',
  },
  {
    id: 'level_10',
    title: 'Valley Explorer',
    description: 'Complete 10 campaign levels.',
    rewardCoins: 100,
    target: 10,
    metric: 'levelsCompleted',
  },
  {
    id: 'level_50',
    title: 'Dessert Voyager',
    description: 'Complete 50 campaign levels.',
    rewardCoins: 260,
    target: 50,
    metric: 'levelsCompleted',
  },
  {
    id: 'level_200',
    title: 'Scoop Legend',
    description: 'Complete all 200 campaign levels.',
    rewardCoins: 1000,
    target: 200,
    metric: 'levelsCompleted',
  },
  {
    id: 'perfect_5',
    title: 'Three-Star Chef',
    description: 'Earn 3 stars on 5 different levels.',
    rewardCoins: 90,
    target: 5,
    metric: 'threeStarLevels',
  },
  {
    id: 'perfect_25',
    title: 'Pastry Perfection',
    description: 'Earn 3 stars on 25 different levels.',
    rewardCoins: 250,
    target: 25,
    metric: 'threeStarLevels',
  },
  {
    id: 'combo_3',
    title: 'Triple Swirl',
    description: 'Reach a 3x chain reaction combo.',
    rewardCoins: 50,
    target: 3,
    metric: 'maxCombo',
  },
  {
    id: 'combo_6',
    title: 'Cascade Crafter',
    description: 'Reach a 6x chain reaction combo.',
    rewardCoins: 140,
    target: 6,
    metric: 'maxCombo',
  },
  {
    id: 'special_1',
    title: 'Flavour Fusion',
    description: 'Combine two special pieces together.',
    rewardCoins: 60,
    target: 1,
    metric: 'specialCombos',
  },
  {
    id: 'special_15',
    title: 'Sundae Scientist',
    description: 'Trigger 15 special piece combinations.',
    rewardCoins: 180,
    target: 15,
    metric: 'specialCombos',
  },
  {
    id: 'score_5000',
    title: 'Sweet Streak',
    description: 'Score 5,000 points in a single level or mode.',
    rewardCoins: 80,
    target: 5000,
    metric: 'bestScore',
  },
  {
    id: 'score_15000',
    title: 'Golden Parfait',
    description: 'Score 15,000 points in a single run.',
    rewardCoins: 220,
    target: 15000,
    metric: 'bestScore',
  },
  {
    id: 'discover_8',
    title: 'Curious Palate',
    description: 'Discover 8 different ice cream flavours.',
    rewardCoins: 90,
    target: 8,
    metric: 'discoveredFlavors',
  },
  {
    id: 'discover_12',
    title: 'Full Tasting Menu',
    description: 'Discover all 12 ice cream flavours.',
    rewardCoins: 240,
    target: 12,
    metric: 'discoveredFlavors',
  },
  {
    id: 'streak_5',
    title: 'Hot Streak',
    description: 'Win 5 consecutive levels in a row.',
    rewardCoins: 120,
    target: 5,
    metric: 'winStreak',
  },
  {
    id: 'daily_1',
    title: 'Daily Connoisseur',
    description: 'Complete a Daily Challenge puzzle.',
    rewardCoins: 75,
    target: 1,
    metric: 'dailyCompleted',
  },
  {
    id: 'zen_20',
    title: 'Peaceful Scooping',
    description: 'Make 20 matches in Zen Mode.',
    rewardCoins: 60,
    target: 20,
    metric: 'zenMatches',
  },
];

export function evaluateAchievementProgress(save: SaveData, ach: AchievementDef): number {
  switch (ach.metric) {
    case 'totalMatches':
      return save.stats.totalMatches;
    case 'levelsCompleted':
      return save.stats.levelsCompleted;
    case 'threeStarLevels':
      return save.stats.threeStarLevels;
    case 'maxCombo':
      return save.stats.maxCombo;
    case 'specialCombos':
      return save.stats.specialCombos;
    case 'bestScore':
      return save.stats.bestScore;
    case 'discoveredFlavors':
      return save.discoveredFlavors.length;
    case 'winStreak':
      return save.stats.winStreak;
    case 'dailyCompleted':
      return save.stats.dailyCompleted;
    case 'zenMatches':
      return save.stats.zenMatches;
  }
}

export function checkAndUnlockAchievements(save: SaveData): AchievementDef[] {
  const newlyUnlocked: AchievementDef[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (save.unlockedAchievements.includes(ach.id)) continue;
    const progress = evaluateAchievementProgress(save, ach);
    if (progress >= ach.target) {
      save.unlockedAchievements.push(ach.id);
      save.coins += ach.rewardCoins;
      newlyUnlocked.push(ach);
    }
  }
  return newlyUnlocked;
}

export function getCosmeticById(id: string): CosmeticItem | undefined {
  return COSMETICS.find((c) => c.id === id);
}


/** One permanent cosmetic keepsake for completing every level in a world. */
export const WORLD_MASTERY_REWARDS: Record<number, string> = {
  1: 'scoop_gelato', 2: 'board_cocoa', 3: 'env_sakura', 4: 'vfx_confetti',
  5: 'board_honey', 6: 'env_arctic', 7: 'board_midnight', 8: 'top_royal_crown',
};

export function getWorldMasteryProgress(save: SaveData, worldId: number): {
  completed: number; total: number; reward: CosmeticItem | undefined; claimed: boolean;
} {
  const world = WORLDS.find((item) => item.id === worldId);
  if (!world) return { completed: 0, total: 0, reward: undefined, claimed: false };
  let completed = 0;
  for (let id = world.startLevel; id <= world.endLevel; id++) {
    if (save.levelRecords[id]?.completed) completed++;
  }
  const reward = COSMETICS.find((item) => item.id === WORLD_MASTERY_REWARDS[worldId]);
  return { completed, total: world.endLevel - world.startLevel + 1, reward, claimed: Boolean(reward && save.unlockedCosmetics.includes(reward.id)) };
}

/** Grants world keepsakes once, only after all 25 campaign stages are cleared. */
export function grantWorldMasteryRewards(save: SaveData): CosmeticItem[] {
  const unlocked: CosmeticItem[] = [];
  for (const world of WORLDS) {
    const progress = getWorldMasteryProgress(save, world.id);
    if (progress.total === 0 || progress.completed < progress.total || progress.claimed || !progress.reward) continue;
    save.unlockedCosmetics.push(progress.reward.id);
    unlocked.push(progress.reward);
  }
  return unlocked;
}
