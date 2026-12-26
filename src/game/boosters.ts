import type { BoosterDef, BoosterId, BoosterInventory } from './types';

export const BOOSTER_DEFS: BoosterDef[] = [
  {
    id: 'extra_moves',
    name: 'Extra Moves (+5)',
    shortName: '+5 Moves',
    description: 'Adds five generous bonus moves right at the start of the level.',
    effectText: '+5 starting moves',
    cost: 65,
    bundleCost: 170,
    bundleQty: 3,
    color: '#D93E6A',
    accent: '#FFD6E0',
    rarity: 'Classic',
  },
  {
    id: 'scoop_bomb',
    name: 'Scoop Bomb Drop',
    shortName: 'Bomb Drop',
    description: 'Places a primed Waffle Bomb Scoop onto the board before your first move.',
    effectText: 'Starts with 1 Waffle Bomb',
    cost: 80,
    bundleCost: 210,
    bundleQty: 3,
    color: '#E67E22',
    accent: '#FFE5C2',
    rarity: 'Artisan',
  },
  {
    id: 'ribbon_pair',
    name: 'Ribbon Scoop Duo',
    shortName: 'Ribbon Duo',
    description: 'Drops both a Row Ribbon and a Column Ribbon scoop for instant cross combos.',
    effectText: 'Starts with Striped H + V',
    cost: 95,
    bundleCost: 245,
    bundleQty: 3,
    color: '#3B9EDB',
    accent: '#D8F1FF',
    rarity: 'Artisan',
  },
  {
    id: 'frost_thaw',
    name: 'Warm Syrup Splash',
    shortName: 'Syrup Thaw',
    description: 'Melts up to 3 obstacle layers (ice, frost, caramel, waffle, or lock) immediately.',
    effectText: 'Damages up to 3 obstacles',
    cost: 90,
    bundleCost: 235,
    bundleQty: 3,
    color: '#C97A1A',
    accent: '#FCE4BC',
    rarity: 'Rare',
  },
  {
    id: 'super_sundae',
    name: 'Super Sundae Cup',
    shortName: 'Sundae Cup',
    description: 'Starts the board with a grand 5×5 Super Sundae Cup waiting to detonate.',
    effectText: 'Starts with 1 Super Sundae',
    cost: 120,
    bundleCost: 310,
    bundleQty: 3,
    color: '#9B51B8',
    accent: '#F0D9FA',
    rarity: 'Rare',
  },
  {
    id: 'rainbow_starter',
    name: 'Rainbow Swirl Starter',
    shortName: 'Rainbow',
    description: 'Begins every puzzle with a shimmering Rainbow Swirl Scoop ready to swap.',
    effectText: 'Starts with 1 Rainbow Scoop',
    cost: 140,
    bundleCost: 360,
    bundleQty: 3,
    color: '#D99B00',
    accent: '#FFF3BD',
    rarity: 'Legendary',
  },
  {
    id: 'double_score',
    name: 'Double Score Glaze',
    shortName: '2× Score',
    description: 'Coats the level in golden syrup so every match and cascade scores double points.',
    effectText: '2× points for the level',
    cost: 110,
    bundleCost: 290,
    bundleQty: 3,
    color: '#1B8F7A',
    accent: '#D2F5EC',
    rarity: 'Rare',
  },
];

export const BOOSTER_MAP: Record<BoosterId, BoosterDef> = BOOSTER_DEFS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BoosterId, BoosterDef>,
);

export function createStarterBoosters(): BoosterInventory {
  return {
    extra_moves: 2,
    scoop_bomb: 2,
    rainbow_starter: 1,
    ribbon_pair: 1,
    super_sundae: 1,
    double_score: 1,
    frost_thaw: 1,
  };
}

export function getBoosterCount(inv: BoosterInventory, id: BoosterId): number {
  return Math.max(0, inv[id] ?? 0);
}
