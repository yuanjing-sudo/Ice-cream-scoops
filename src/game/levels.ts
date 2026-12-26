import { FLAVORS } from './flavors';
import { createRng, hashString } from './rng';
import type {
  BaseFlavorId,
  DifficultyRating,
  LevelConfig,
  LevelObjective,
  WorldDefinition,
} from './types';

export const WORLDS: WorldDefinition[] = [
  {
    id: 1,
    name: 'Vanilla Valley',
    subtitle: 'Gentle cream meadows & classic matches',
    startLevel: 1,
    endLevel: 25,
    primaryColor: '#F7ECD3',
    accentColor: '#D93E6A',
    skyTop: '#FFF1E6',
    skyBottom: '#FCE4EC',
    fogColor: '#FDECF0',
    trayColor: '#F3DFC8',
    tileA: '#FFFBF6',
    tileB: '#FCE8EE',
    flavors: ['vanilla', 'strawberry', 'chocolate', 'mint', 'blueberry'],
    propTheme: 'vanilla',
  },
  {
    id: 2,
    name: 'Chocolate Mountain',
    subtitle: 'Cocoa barriers & rich fudge peaks',
    startLevel: 26,
    endLevel: 50,
    primaryColor: '#8B5A44',
    accentColor: '#E09132',
    skyTop: '#F3E5DA',
    skyBottom: '#E9D3C5',
    fogColor: '#EDD9CC',
    trayColor: '#7A4E3A',
    tileA: '#FAF1EB',
    tileB: '#EBD9CE',
    flavors: ['chocolate', 'vanilla', 'mango', 'strawberry', 'mint'],
    propTheme: 'chocolate',
  },
  {
    id: 3,
    name: 'Strawberry Gardens',
    subtitle: 'Frozen petals & botanical blooms',
    startLevel: 51,
    endLevel: 75,
    primaryColor: '#F48CA4',
    accentColor: '#2E9B76',
    skyTop: '#FFE4EC',
    skyBottom: '#E4F7EE',
    fogColor: '#F2ECF0',
    trayColor: '#F6CCD8',
    tileA: '#FFF8FA',
    tileB: '#E8F6EE',
    flavors: ['strawberry', 'pistachio', 'vanilla', 'blueberry', 'mango'],
    propTheme: 'strawberry',
  },
  {
    id: 4,
    name: 'Rainbow Factory',
    subtitle: 'Special fusions & chain-reaction chutes',
    startLevel: 76,
    endLevel: 100,
    primaryColor: '#FFB84D',
    accentColor: '#8A5AD9',
    skyTop: '#EDE7FF',
    skyBottom: '#FFE9D6',
    fogColor: '#F4E8EE',
    trayColor: '#EEDAF7',
    tileA: '#FFFDF8',
    tileB: '#F2E7FA',
    flavors: ['strawberry', 'mango', 'blueberry', 'mint', 'caramel'],
    propTheme: 'rainbow',
  },
  {
    id: 5,
    name: 'Caramel Canyon',
    subtitle: 'Sticky ribbons & terraced amber cliffs',
    startLevel: 101,
    endLevel: 125,
    primaryColor: '#D8964D',
    accentColor: '#B84A27',
    skyTop: '#FDE8CE',
    skyBottom: '#F5CCA8',
    fogColor: '#F8DABF',
    trayColor: '#D9A573',
    tileA: '#FFF8EE',
    tileB: '#F4E0C8',
    flavors: ['caramel', 'cookies', 'chocolate', 'vanilla', 'mango'],
    propTheme: 'caramel',
  },
  {
    id: 6,
    name: 'Frozen Kingdom',
    subtitle: 'Crystal ice cubes & frosted scoops',
    startLevel: 126,
    endLevel: 150,
    primaryColor: '#9ED6F0',
    accentColor: '#3B78B8',
    skyTop: '#DCEEFF',
    skyBottom: '#F2F9FF',
    fogColor: '#E6F3FC',
    trayColor: '#BDDFF2',
    tileA: '#F6FCFF',
    tileB: '#E0F1FB',
    flavors: ['bubblegum', 'blueberry', 'mint', 'vanilla', 'strawberry'],
    propTheme: 'frozen',
  },
  {
    id: 7,
    name: 'Sundae City',
    subtitle: 'Skyline board shapes & super combos',
    startLevel: 151,
    endLevel: 175,
    primaryColor: '#C98AD6',
    accentColor: '#D93E6A',
    skyTop: '#F7DCF0',
    skyBottom: '#FFEBD9',
    fogColor: '#FAE5EC',
    trayColor: '#E3C3DC',
    tileA: '#FFF9FC',
    tileB: '#F3DFEE',
    flavors: ['matcha', 'strawberry', 'cookies', 'caramel', 'bubblegum'],
    propTheme: 'sundae',
  },
  {
    id: 8,
    name: 'Legendary Scoops',
    subtitle: 'Grand parlor finales & master puzzles',
    startLevel: 176,
    endLevel: 200,
    primaryColor: '#D9436A',
    accentColor: '#C98E1A',
    skyTop: '#F9E6CC',
    skyBottom: '#F8D4E0',
    fogColor: '#F8DDE0',
    trayColor: '#E0B97C',
    tileA: '#FFFBF2',
    tileB: '#F7E2E5',
    flavors: ['raspberry', 'matcha', 'caramel', 'blueberry', 'pistachio'],
    propTheme: 'legendary',
  },
];

function fullMask(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => Array(cols).fill(1));
}

function makeMaskShape(shape: number, rows: number, cols: number): number[][] {
  const m = fullMask(rows, cols);
  switch (shape) {
    case 0: // Full rectangle
      return m;
    case 1: // Chamfered corners
      m[0][0] = 0;
      m[0][cols - 1] = 0;
      m[rows - 1][0] = 0;
      m[rows - 1][cols - 1] = 0;
      return m;
    case 2: // Side waist
      if (rows >= 7) {
        m[Math.floor(rows / 2)][0] = 0;
        m[Math.floor(rows / 2)][cols - 1] = 0;
      }
      return m;
    case 3: // Top arch cutout
      m[0][0] = 0;
      m[0][1] = 0;
      m[0][cols - 2] = 0;
      m[0][cols - 1] = 0;
      return m;
    case 4: // Diamond parlor
      if (rows >= 7 && cols >= 7) {
        m[0][0] = 0; m[0][1] = 0; m[1][0] = 0;
        m[0][cols - 1] = 0; m[0][cols - 2] = 0; m[1][cols - 1] = 0;
        m[rows - 1][0] = 0; m[rows - 1][1] = 0; m[rows - 2][0] = 0;
        m[rows - 1][cols - 1] = 0; m[rows - 1][cols - 2] = 0; m[rows - 2][cols - 1] = 0;
      }
      return m;
    case 5: // Dual center pillars
      if (rows >= 7 && cols >= 7) {
        m[3][2] = 0;
        m[3][cols - 3] = 0;
      }
      return m;
    case 6: // Heart-inspired crown
      m[0][0] = 0;
      m[0][Math.floor(cols / 2)] = 0;
      m[0][cols - 1] = 0;
      m[rows - 1][0] = 0;
      m[rows - 1][cols - 1] = 0;
      return m;
    default: // Bridge corners
      m[1][0] = 0;
      m[rows - 2][cols - 1] = 0;
      m[0][cols - 1] = 0;
      m[rows - 1][0] = 0;
      return m;
  }
}

const WORLD_LEVEL_NAMES: Record<number, string[]> = {
  1: ['First Scoop', 'Cream Meadow', 'Berry Path', 'Mint Brook', 'Wafer Bridge'],
  2: ['Cocoa Gate', 'Fudge Ridge', 'Truffle Switchback', 'Ganache Vault', 'Summit Bar'],
  3: ['Petal Patch', 'Frost Dew', 'Rose Trellis', 'Pistachio Terrace', 'Orchard Arch'],
  4: ['Ribbon Line', 'Swirl Conveyor', 'Fizz Chamber', 'Prism Press', 'Grand Chute'],
  5: ['Amber Trail', 'Toffee Bend', 'Sticky Basin', 'Dune Ribbon', 'Canyon Lock'],
  6: ['Glacier Step', 'Icicle Hall', 'Crystal Pool', 'Frost Spire', 'Aurora Court'],
  7: ['Parlor Plaza', 'Waffle Tower', 'Neon Soda', 'Sundae Bridge', 'Skyline Cup'],
  8: ['Royal Tasting', 'Golden Chime', 'Ruby Crown', 'Master Parfait', 'Grand Finale'],
};

function difficultyFor(worldId: number, idxInWorld: number): DifficultyRating {
  if (worldId === 1 && idxInWorld <= 8) return 'Gentle';
  if (idxInWorld === 25) return 'Master';
  if (worldId <= 2) return idxInWorld > 16 ? 'Balanced' : 'Sweet';
  if (worldId <= 4) return idxInWorld > 18 ? 'Tricky' : 'Balanced';
  if (worldId <= 6) return idxInWorld > 14 ? 'Tricky' : 'Balanced';
  return idxInWorld > 10 ? 'Master' : 'Tricky';
}

function getWorldByLevelId(levelId: number): WorldDefinition {
  return (
    WORLDS.find((w) => levelId >= w.startLevel && levelId <= w.endLevel) ?? WORLDS[0]
  );
}

export function getWorldById(worldId: number): WorldDefinition {
  return WORLDS.find((w) => w.id === worldId) ?? WORLDS[0];
}

function activeCoords(mask: number[][]): Array<{ r: number; c: number }> {
  const res: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < mask.length; r++) {
    for (let c = 0; c < mask[r].length; c++) {
      if (mask[r][c]) res.push({ r, c });
    }
  }
  return res;
}

function buildHandcraftedEarlyLevel(id: number): LevelConfig | null {
  const w1 = WORLDS[0];
  switch (id) {
    case 1:
      return {
        id: 1,
        worldId: 1,
        indexInWorld: 1,
        name: 'First Scoop',
        rows: 7,
        cols: 7,
        moves: 18,
        difficulty: 'Gentle',
        flavors: ['vanilla', 'strawberry', 'chocolate', 'mint'],
        objectives: [
          { id: 'obj_score', type: 'SCORE', label: 'Score', target: 1200 },
          { id: 'obj_straw', type: 'COLLECT_FLAVOR', flavor: 'strawberry', label: FLAVORS.strawberry.name, target: 12 },
        ],
        starThresholds: [1200, 2200, 3400],
        mask: fullMask(7, 7),
        seed: 1001,
        handcrafted: true,
      };
    case 2:
      return {
        id: 2,
        worldId: 1,
        indexInWorld: 2,
        name: 'Cream Meadow',
        rows: 7,
        cols: 7,
        moves: 20,
        difficulty: 'Gentle',
        flavors: ['vanilla', 'strawberry', 'chocolate', 'mint'],
        objectives: [
          { id: 'obj_choco', type: 'COLLECT_FLAVOR', flavor: 'chocolate', label: 'Chocolate', target: 16 },
          { id: 'obj_mint', type: 'COLLECT_FLAVOR', flavor: 'mint', label: 'Mint Chip', target: 16 },
        ],
        starThresholds: [1500, 2700, 4200],
        mask: makeMaskShape(1, 7, 7),
        presetSpecials: [{ r: 3, c: 3, special: 'STRIPED_H', flavor: 'strawberry' }],
        seed: 1002,
        handcrafted: true,
      };
    case 3:
      return {
        id: 3,
        worldId: 1,
        indexInWorld: 3,
        name: 'Berry Frost',
        rows: 7,
        cols: 7,
        moves: 22,
        difficulty: 'Gentle',
        flavors: ['vanilla', 'strawberry', 'chocolate', 'mint', 'blueberry'],
        objectives: [
          { id: 'obj_ice', type: 'CLEAR_ICE', label: 'Ice Cubes', target: 9 },
          { id: 'obj_score', type: 'SCORE', label: 'Score', target: 1800 },
        ],
        starThresholds: [1800, 3200, 4800],
        mask: fullMask(7, 7),
        presetIce: [
          { r: 2, c: 2, hp: 1 }, { r: 2, c: 3, hp: 1 }, { r: 2, c: 4, hp: 1 },
          { r: 3, c: 2, hp: 1 }, { r: 3, c: 3, hp: 1 }, { r: 3, c: 4, hp: 1 },
          { r: 4, c: 2, hp: 1 }, { r: 4, c: 3, hp: 1 }, { r: 4, c: 4, hp: 1 },
        ],
        seed: 1003,
        handcrafted: true,
      };
    case 4:
      return {
        id: 4,
        worldId: 1,
        indexInWorld: 4,
        name: 'Wafer Window',
        rows: 7,
        cols: 7,
        moves: 22,
        difficulty: 'Sweet',
        flavors: ['vanilla', 'strawberry', 'chocolate', 'mint', 'blueberry'],
        objectives: [
          { id: 'obj_waffle', type: 'CLEAR_WAFFLE', label: 'Waffle Blocks', target: 4 },
          { id: 'obj_blue', type: 'COLLECT_FLAVOR', flavor: 'blueberry', label: 'Blueberry', target: 16 },
        ],
        starThresholds: [2000, 3400, 5000],
        mask: fullMask(7, 7),
        presetWaffle: [
          { r: 2, c: 2, hp: 1 },
          { r: 2, c: 4, hp: 1 },
          { r: 4, c: 2, hp: 1 },
          { r: 4, c: 4, hp: 1 },
        ],
        seed: 1004,
        handcrafted: true,
      };
    case 5:
      return {
        id: 5,
        worldId: 1,
        indexInWorld: 5,
        name: 'Ribbon Showcase',
        rows: 8,
        cols: 8,
        moves: 22,
        difficulty: 'Sweet',
        flavors: w1.flavors,
        objectives: [
          { id: 'obj_special', type: 'COLLECT_SPECIAL', label: 'Specials', target: 3 },
          { id: 'obj_score', type: 'SCORE', label: 'Score', target: 2800 },
        ],
        starThresholds: [2800, 4600, 6800],
        mask: makeMaskShape(1, 8, 8),
        presetSpecials: [
          { r: 3, c: 3, special: 'RAINBOW', flavor: 'vanilla' },
          { r: 4, c: 4, special: 'BOMB', flavor: 'strawberry' },
        ],
        seed: 1005,
        handcrafted: true,
      };
    default:
      return null;
  }
}

function generateCampaignLevel(id: number): LevelConfig {
  const handcrafted = buildHandcraftedEarlyLevel(id);
  if (handcrafted) return handcrafted;

  const world = getWorldByLevelId(id);
  const idx = id - world.startLevel + 1;
  const rng = createRng(id * 7919 + world.id * 1013);
  const isBoss = idx === 25;
  const rows = world.id === 1 && idx < 12 ? 7 : 8;
  const cols = world.id === 1 && idx < 12 ? 7 : 8;

  // Deterministic varied board shape
  const shapeIndex = idx === 1 ? 0 : (idx + world.id) % 8;
  const mask = makeMaskShape(shapeIndex, rows, cols);
  const actives = activeCoords(mask);

  // Pick flavor pool (4-5 flavors for great matching depth & cascade fun)
  const numFlavors = world.id === 1 && idx <= 8 ? 4 : 5;
  const flavors: BaseFlavorId[] = world.flavors.slice(0, numFlavors);

  // Populate world-appropriate obstacles
  const presetFrozen: LevelConfig['presetFrozen'] = [];
  const presetWaffle: LevelConfig['presetWaffle'] = [];
  const presetBarrier: LevelConfig['presetBarrier'] = [];
  const presetCaramel: LevelConfig['presetCaramel'] = [];
  const presetIce: LevelConfig['presetIce'] = [];
  const presetLocked: LevelConfig['presetLocked'] = [];
  const presetSpecials: LevelConfig['presetSpecials'] = [];
  const presetModifiers: LevelConfig['presetModifiers'] = [];

  const used = new Set<string>();
  const claim = (r: number, c: number) => {
    const k = `${r},${c}`;
    if (!mask[r]?.[c] || used.has(k)) return false;
    used.add(k);
    return true;
  };

  // Symmetrical placement helper
  const placeSym = (
    targetCount: number,
    cb: (r: number, c: number) => void,
    avoidEdges = false,
  ) => {
    let placed = 0;
    const pool = actives.filter((p) =>
      avoidEdges ? p.r > 0 && p.r < rows - 1 && p.c > 0 && p.c < cols - 1 : true,
    );
    for (let t = 0; t < 200 && placed < targetCount; t++) {
      const p = pool[Math.floor(rng() * pool.length)];
      if (!p) break;
      if (claim(p.r, p.c)) {
        cb(p.r, p.c);
        placed++;
        const mc = cols - 1 - p.c;
        if (placed < targetCount && claim(p.r, mc)) {
          cb(p.r, mc);
          placed++;
        }
      }
    }
  };

  // Introduce obstacles progressively per world
  if (world.id === 1) {
    if (idx >= 7 && idx % 2 === 1) {
      placeSym(Math.min(8, 4 + Math.floor(idx / 5)), (r, c) => presetIce.push({ r, c, hp: 1 }), true);
    }
    if (idx >= 12 && idx % 3 === 0) {
      placeSym(4, (r, c) => presetWaffle.push({ r, c, hp: 1 }), true);
    }
    if (idx >= 18) {
      placeSym(4, (r, c) => presetFrozen.push({ r, c, hp: 1 }), true);
    }
  } else if (world.id === 2) {
    placeSym(isBoss ? 8 : 4 + (idx % 3), (r, c) => presetBarrier.push({ r, c, hp: idx > 14 ? 2 : 1 }), true);
    if (idx >= 6) placeSym(4, (r, c) => presetWaffle.push({ r, c, hp: 1 }), true);
  } else if (world.id === 3) {
    placeSym(isBoss ? 10 : 5 + (idx % 4), (r, c) => presetFrozen.push({ r, c, hp: idx > 16 ? 2 : 1 }), true);
    if (idx >= 10) placeSym(6, (r, c) => presetIce.push({ r, c, hp: 1 }), true);
  } else if (world.id === 4) {
    placeSym(4, (r, c) => presetIce.push({ r, c, hp: 1 }), true);
    if (idx % 2 === 0) placeSym(2, (r, c) => presetLocked.push({ r, c }), true);
    // Fun starter specials in Rainbow Factory!
    const midR = Math.floor(rows / 2);
    const midC = Math.floor(cols / 2);
    if (claim(midR, midC)) {
      presetSpecials.push({ r: midR, c: midC, special: idx % 3 === 0 ? 'RAINBOW' : 'BOMB', flavor: flavors[0] });
    }
    if (idx % 4 === 0 && claim(midR, Math.max(1, midC - 1))) {
      presetSpecials.push({ r: midR, c: Math.max(1, midC - 1), special: 'STRIPED_H', flavor: flavors[1] });
    }
  } else if (world.id === 5) {
    placeSym(isBoss ? 10 : 6, (r, c) => presetCaramel.push({ r, c, hp: idx > 15 ? 2 : 1 }), true);
    if (idx >= 8) placeSym(4, (r, c) => presetWaffle.push({ r, c, hp: 2 }), true);
  } else if (world.id === 6) {
    placeSym(isBoss ? 12 : 8, (r, c) => presetIce.push({ r, c, hp: idx > 12 ? 2 : 1 }), true);
    placeSym(isBoss ? 6 : 4, (r, c) => presetFrozen.push({ r, c, hp: 1 }), true);
  } else if (world.id === 7) {
    placeSym(4, (r, c) => presetLocked.push({ r, c }), true);
    placeSym(4, (r, c) => presetWaffle.push({ r, c, hp: 2 }), true);
    if (idx % 2 === 1) placeSym(4, (r, c) => presetCaramel.push({ r, c, hp: 1 }), true);
    const mr = Math.floor(rows / 2);
    const mc = Math.floor(cols / 2);
    if (claim(mr, mc)) presetSpecials.push({ r: mr, c: mc, special: 'SUPER_SUNDAE', flavor: flavors[0] });
  } else {
    // World 8: Legendary Scoops — multi-obstacle grand challenges
    placeSym(isBoss ? 8 : 6, (r, c) => presetIce.push({ r, c, hp: 2 }), true);
    placeSym(isBoss ? 6 : 4, (r, c) => presetFrozen.push({ r, c, hp: 2 }), true);
    placeSym(4, (r, c) => presetBarrier.push({ r, c, hp: 2 }), true);
    placeSym(isBoss ? 4 : 2, (r, c) => presetLocked.push({ r, c }), true);
    const mr = Math.floor(rows / 2);
    const mc = Math.floor(cols / 2);
    if (claim(mr, mc)) presetSpecials.push({ r: mr, c: mc, special: 'GIANT', flavor: 'raspberry' });
  }

  // Add rare golden scoop garnishes on milestone levels
  if (idx % 5 === 0) {
    const p = actives[Math.floor(actives.length / 3)];
    if (p && !presetWaffle.some((w) => w.r === p.r && w.c === p.c) && !presetBarrier.some((b) => b.r === p.r && b.c === p.c)) {
      presetModifiers.push({ r: p.r, c: p.c, modifier: 'golden' });
    }
  }

  // Build objectives matching actual placed obstacles
  const objectives: LevelObjective[] = [];
  if (presetIce.length > 0 && objectives.length < 2) {
    objectives.push({ id: 'obj_ice', type: 'CLEAR_ICE', label: 'Ice Cubes', target: presetIce.length });
  }
  if (presetFrozen.length > 0 && objectives.length < 2) {
    objectives.push({ id: 'obj_frozen', type: 'CLEAR_FROZEN', label: 'Frozen Scoops', target: presetFrozen.length });
  }
  if (presetBarrier.length > 0 && objectives.length < 2) {
    objectives.push({ id: 'obj_barrier', type: 'CLEAR_BARRIER', label: 'Cocoa Barriers', target: presetBarrier.length });
  }
  if (presetCaramel.length > 0 && objectives.length < 2) {
    objectives.push({ id: 'obj_caramel', type: 'CLEAR_CARAMEL', label: 'Sticky Caramel', target: presetCaramel.length });
  }
  if (presetWaffle.length > 0 && objectives.length < 2) {
    objectives.push({ id: 'obj_waffle', type: 'CLEAR_WAFFLE', label: 'Waffle Blocks', target: presetWaffle.length });
  }
  if (presetLocked.length > 0 && objectives.length < 2) {
    objectives.push({ id: 'obj_locked', type: 'CLEAR_LOCKED', label: 'Locked Scoops', target: presetLocked.length });
  }

  // Add flavor or special objectives
  const primaryFlavor = flavors[idx % flavors.length];
  if (objectives.length === 0) {
    const fTarget = 16 + Math.min(20, world.id * 2 + Math.floor(idx / 3));
    objectives.push({
      id: `obj_${primaryFlavor}`,
      type: 'COLLECT_FLAVOR',
      flavor: primaryFlavor,
      label: FLAVORS[primaryFlavor].name.split(' ').slice(-1)[0],
      target: fTarget,
    });
  }
  if (objectives.length < 2) {
    if (world.id === 4 && idx % 3 === 0) {
      objectives.push({
        id: 'obj_special',
        type: 'COLLECT_SPECIAL',
        label: 'Specials',
        target: isBoss ? 5 : 3,
      });
    } else {
      const secondaryFlavor = flavors[(idx + 2) % flavors.length];
      objectives.push({
        id: `obj_${secondaryFlavor}_2`,
        type: 'COLLECT_FLAVOR',
        flavor: secondaryFlavor,
        label: FLAVORS[secondaryFlavor].name.split(' ').slice(-1)[0],
        target: 14 + Math.min(20, world.id * 2 + Math.floor(idx / 4)),
      });
    }
  }

  const baseScore = 1800 + world.id * 650 + idx * 140 + (isBoss ? 1200 : 0);
  if (objectives.length < 3 && (isBoss || idx % 5 === 0)) {
    objectives.push({ id: 'obj_score', type: 'SCORE', label: 'Score', target: baseScore });
  }

  const moves = Math.max(
    18,
    Math.min(34, 22 + Math.floor(world.id * 0.8) + (isBoss ? 6 : 0) + (presetLocked.length > 0 ? 3 : 0)),
  );

  const namePool = WORLD_LEVEL_NAMES[world.id] ?? WORLD_LEVEL_NAMES[1];
  const baseName = isBoss
    ? `${world.name} Finale`
    : `${namePool[(idx - 1) % namePool.length]} ${idx}`;

  return {
    id,
    worldId: world.id,
    indexInWorld: idx,
    name: baseName,
    rows,
    cols,
    moves,
    difficulty: difficultyFor(world.id, idx),
    flavors,
    objectives,
    starThresholds: [baseScore, Math.round(baseScore * 1.55), Math.round(baseScore * 2.2)],
    mask,
    presetFrozen: presetFrozen.length ? presetFrozen : undefined,
    presetWaffle: presetWaffle.length ? presetWaffle : undefined,
    presetBarrier: presetBarrier.length ? presetBarrier : undefined,
    presetCaramel: presetCaramel.length ? presetCaramel : undefined,
    presetIce: presetIce.length ? presetIce : undefined,
    presetLocked: presetLocked.length ? presetLocked : undefined,
    presetSpecials: presetSpecials.length ? presetSpecials : undefined,
    presetModifiers: presetModifiers.length ? presetModifiers : undefined,
    seed: id * 10007 + world.id * 313,
    handcrafted: idx === 1 || isBoss,
  };
}

export const CAMPAIGN_LEVELS: LevelConfig[] = Array.from({ length: 200 }, (_, i) =>
  generateCampaignLevel(i + 1),
);

export function getCampaignLevel(id: number): LevelConfig {
  const clamped = Math.max(1, Math.min(200, id));
  return CAMPAIGN_LEVELS[clamped - 1];
}

export function createEndlessConfig(seed = Date.now()): LevelConfig {
  return {
    id: 9001,
    worldId: 4,
    indexInWorld: 1,
    name: 'Endless Scoop',
    rows: 8,
    cols: 8,
    moves: 999,
    difficulty: 'Balanced',
    flavors: ['vanilla', 'strawberry', 'chocolate', 'mint', 'blueberry', 'mango'],
    objectives: [{ id: 'endless_score', type: 'SCORE', label: 'High Score', target: 50000 }],
    starThresholds: [3000, 8000, 15000],
    mask: fullMask(8, 8),
    seed,
  };
}

export function createZenConfig(seed = Date.now()): LevelConfig {
  return {
    id: 9002,
    worldId: 1,
    indexInWorld: 1,
    name: 'Zen Parlor',
    rows: 8,
    cols: 8,
    moves: 9999,
    difficulty: 'Gentle',
    flavors: ['vanilla', 'strawberry', 'mint', 'mango', 'blueberry'],
    objectives: [{ id: 'zen_score', type: 'SCORE', label: 'Relax & Scoop', target: 99999 }],
    starThresholds: [1500, 4000, 7500],
    mask: fullMask(8, 8),
    seed,
  };
}

export function createTimeAttackConfig(seed = Date.now()): LevelConfig {
  return {
    id: 9003,
    worldId: 7,
    indexInWorld: 1,
    name: 'Time Attack',
    rows: 8,
    cols: 8,
    moves: 999,
    difficulty: 'Tricky',
    timeLimitSec: 90,
    flavors: ['strawberry', 'mango', 'mint', 'blueberry', 'bubblegum'],
    objectives: [
      { id: 'ta_score', type: 'SCORE', label: 'Rush Score', target: 6000 },
      { id: 'ta_special', type: 'COLLECT_SPECIAL', label: 'Specials', target: 4 },
    ],
    starThresholds: [2500, 5000, 8500],
    mask: fullMask(8, 8),
    presetSpecials: [
      { r: 3, c: 3, special: 'STRIPED_H', flavor: 'strawberry' },
      { r: 4, c: 4, special: 'BOMB', flavor: 'mango' },
    ],
    seed,
  };
}

export function createDailyChallengeConfig(dateKey: string): LevelConfig {
  const seed = hashString(`scoop-match-daily-${dateKey}`);
  const rng = createRng(seed);
  const world = WORLDS[Math.floor(rng() * WORLDS.length)];
  const rows = 8;
  const cols = 8;
  const shape = Math.floor(rng() * 6);
  const mask = makeMaskShape(shape, rows, cols);
  const fPool = world.flavors.slice(0, 5);

  const presetIce = [
    { r: 2, c: 2, hp: 1 },
    { r: 2, c: 5, hp: 1 },
    { r: 5, c: 2, hp: 1 },
    { r: 5, c: 5, hp: 1 },
    { r: 3, c: 3, hp: 2 },
    { r: 4, c: 4, hp: 2 },
  ].filter((p) => mask[p.r]?.[p.c]);

  return {
    id: 9500,
    worldId: world.id,
    indexInWorld: 1,
    name: `Daily Scoop · ${dateKey}`,
    rows,
    cols,
    moves: 24,
    difficulty: 'Tricky',
    flavors: fPool,
    objectives: [
      { id: 'daily_ice', type: 'CLEAR_ICE', label: 'Ice Cubes', target: presetIce.length },
      { id: 'daily_fl', type: 'COLLECT_FLAVOR', flavor: fPool[0], label: FLAVORS[fPool[0]].name.split(' ').slice(-1)[0], target: 22 },
      { id: 'daily_score', type: 'SCORE', label: 'Score', target: 4200 },
    ],
    starThresholds: [4200, 6800, 9600],
    mask,
    presetIce,
    presetSpecials: [{ r: 3, c: 4, special: 'RAINBOW', flavor: fPool[0] }],
    seed,
    handcrafted: true,
    challengeTag: 'Daily Seed',
  };
}

export const CHALLENGE_LEVELS: LevelConfig[] = [
  {
    id: 9601,
    worldId: 4,
    indexInWorld: 1,
    name: 'Chain Reaction Lab',
    rows: 8,
    cols: 8,
    moves: 14,
    difficulty: 'Tricky',
    challengeTag: 'Specials Only Focus',
    flavors: ['strawberry', 'vanilla', 'blueberry', 'mint'],
    objectives: [
      { id: 'ch1_sp', type: 'COLLECT_SPECIAL', label: 'Specials', target: 8 },
      { id: 'ch1_score', type: 'SCORE', label: 'Score', target: 7000 },
    ],
    starThresholds: [7000, 10500, 14500],
    mask: makeMaskShape(4, 8, 8),
    presetSpecials: [
      { r: 3, c: 3, special: 'RAINBOW', flavor: 'strawberry' },
      { r: 3, c: 4, special: 'BOMB', flavor: 'vanilla' },
      { r: 4, c: 3, special: 'STRIPED_V', flavor: 'blueberry' },
      { r: 4, c: 4, special: 'SUPER_SUNDAE', flavor: 'mint' },
    ],
    seed: 960101,
    handcrafted: true,
  },
  {
    id: 9602,
    worldId: 6,
    indexInWorld: 2,
    name: 'Permafrost Vault',
    rows: 8,
    cols: 8,
    moves: 20,
    difficulty: 'Master',
    challengeTag: 'Double Ice',
    flavors: ['blueberry', 'mint', 'bubblegum', 'vanilla', 'strawberry'],
    objectives: [
      { id: 'ch2_ice', type: 'CLEAR_ICE', label: 'Ice Cubes', target: 16 },
      { id: 'ch2_fr', type: 'CLEAR_FROZEN', label: 'Frozen Scoops', target: 6 },
    ],
    starThresholds: [5000, 8000, 11500],
    mask: makeMaskShape(1, 8, 8),
    presetIce: Array.from({ length: 16 }, (_, i) => ({
      r: 2 + Math.floor(i / 4),
      c: 2 + (i % 4),
      hp: 2,
    })),
    presetFrozen: [
      { r: 1, c: 3, hp: 1 }, { r: 1, c: 4, hp: 1 },
      { r: 6, c: 3, hp: 1 }, { r: 6, c: 4, hp: 1 },
      { r: 3, c: 1, hp: 1 }, { r: 4, c: 6, hp: 1 },
    ],
    seed: 960202,
    handcrafted: true,
  },
  {
    id: 9603,
    worldId: 5,
    indexInWorld: 3,
    name: 'Caramel Labyrinth',
    rows: 8,
    cols: 8,
    moves: 22,
    difficulty: 'Master',
    challengeTag: 'Sticky Puzzle',
    flavors: ['caramel', 'chocolate', 'cookies', 'vanilla', 'mango'],
    objectives: [
      { id: 'ch3_car', type: 'CLEAR_CARAMEL', label: 'Sticky Caramel', target: 10 },
      { id: 'ch3_bar', type: 'CLEAR_BARRIER', label: 'Cocoa Barriers', target: 4 },
    ],
    starThresholds: [4600, 7400, 10800],
    mask: makeMaskShape(5, 8, 8),
    presetBarrier: [
      { r: 2, c: 1, hp: 1 }, { r: 2, c: 6, hp: 1 },
      { r: 5, c: 1, hp: 1 }, { r: 5, c: 6, hp: 1 },
    ],
    presetCaramel: [
      { r: 2, c: 3, hp: 2 }, { r: 2, c: 4, hp: 2 },
      { r: 3, c: 3, hp: 1 }, { r: 3, c: 4, hp: 1 },
      { r: 4, c: 3, hp: 1 }, { r: 4, c: 4, hp: 1 },
      { r: 5, c: 3, hp: 2 }, { r: 5, c: 4, hp: 2 },
      { r: 1, c: 2, hp: 1 }, { r: 1, c: 5, hp: 1 },
    ],
    seed: 960303,
    handcrafted: true,
  },
  {
    id: 9604,
    worldId: 8,
    indexInWorld: 4,
    name: 'Twelve-Move Sprint',
    rows: 7,
    cols: 7,
    moves: 12,
    difficulty: 'Master',
    challengeTag: 'Low Moves',
    flavors: ['raspberry', 'pistachio', 'vanilla', 'caramel'],
    objectives: [
      { id: 'ch4_score', type: 'SCORE', label: 'Score', target: 5500 },
      { id: 'ch4_rasp', type: 'COLLECT_FLAVOR', flavor: 'raspberry', label: 'Raspberry', target: 20 },
    ],
    starThresholds: [5500, 8200, 12000],
    mask: fullMask(7, 7),
    presetSpecials: [
      { r: 3, c: 2, special: 'GIANT', flavor: 'raspberry' },
      { r: 3, c: 4, special: 'RAINBOW', flavor: 'vanilla' },
    ],
    seed: 960404,
    handcrafted: true,
  },
];
