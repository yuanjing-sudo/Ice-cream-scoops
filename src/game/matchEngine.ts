import { FLAVORS } from './flavors';
import { createRng, pickOne, type Rng } from './rng';
import type {
  BaseFlavorId,
  BoardState,
  Cell,
  CellCoord,
  ClearEvent,
  FallMove,
  LevelConfig,
  LevelObjective,
  LevelProgressMap,
  MatchGroup,
  ObstacleKind,
  Piece,
  SpecialPieceType,
} from './types';

export const COMBO_MULTIPLIERS = [1, 2, 3, 4, 5, 6, 8, 10] as const;

export function getComboMultiplier(comboStep: number): number {
  if (comboStep <= 1) return 1;
  const idx = Math.min(comboStep - 1, COMBO_MULTIPLIERS.length - 1);
  return COMBO_MULTIPLIERS[idx];
}

export function computeStars(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

export function coordKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function isAdjacent(a: CellCoord, b: CellCoord): boolean {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

export function inBounds(board: BoardState, r: number, c: number): boolean {
  return r >= 0 && r < board.rows && c >= 0 && c < board.cols;
}

export function canSwapCell(board: BoardState, r: number, c: number): boolean {
  if (!inBounds(board, r, c)) return false;
  const cell = board.cells[r][c];
  if (!cell.active) return false;
  if (!cell.piece) return false;
  if (cell.waffle > 0) return false;
  if (cell.barrier > 0) return false;
  if (cell.frozen > 0) return false;
  if (cell.caramel > 0) return false;
  if (cell.locked) return false;
  return true;
}

export function canCellHoldPiece(cell: Cell): boolean {
  return cell.active && cell.waffle <= 0 && cell.barrier <= 0;
}

export function isMatchableCell(cell: Cell): boolean {
  return (
    cell.active &&
    cell.piece !== null &&
    cell.waffle <= 0 &&
    cell.barrier <= 0 &&
    cell.frozen <= 0 &&
    cell.piece.special !== 'RAINBOW' &&
    cell.piece.special !== 'GIANT'
  );
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    rows: board.rows,
    cols: board.cols,
    availableFlavors: [...board.availableFlavors],
    nextPieceId: board.nextPieceId,
    cells: board.cells.map((row) =>
      row.map((cell) => ({
        ...cell,
        piece: cell.piece
          ? {
              ...cell.piece,
              modifiers: [...cell.piece.modifiers],
            }
          : null,
      })),
    ),
  };
}

export function createEmptyCell(r: number, c: number, active: boolean): Cell {
  return {
    r,
    c,
    active,
    piece: null,
    iceCube: 0,
    frozen: 0,
    waffle: 0,
    barrier: 0,
    caramel: 0,
    locked: false,
  };
}

export function createPiece(
  board: BoardState,
  flavor: BaseFlavorId,
  special: SpecialPieceType = 'NONE',
): Piece {
  const id = board.nextPieceId++;
  return {
    id,
    flavor,
    special,
    modifiers: [],
  };
}

/**
 * Finds all horizontal and vertical runs of length >= 3, then merges intersecting runs
 * of the same flavor into L, T, or Cross shapes with appropriate special piece spawns.
 */
export function findMatches(board: BoardState, preferredCoords: CellCoord[] = []): MatchGroup[] {
  interface RawRun {
    orientation: 'H' | 'V';
    flavor: BaseFlavorId;
    cells: CellCoord[];
  }

  const runs: RawRun[] = [];

  // Horizontal runs
  for (let r = 0; r < board.rows; r++) {
    let runStart = 0;
    while (runStart < board.cols) {
      const startCell = board.cells[r][runStart];
      if (!isMatchableCell(startCell)) {
        runStart++;
        continue;
      }
      const flavor = startCell.piece!.flavor;
      let runEnd = runStart + 1;
      while (
        runEnd < board.cols &&
        isMatchableCell(board.cells[r][runEnd]) &&
        board.cells[r][runEnd].piece!.flavor === flavor
      ) {
        runEnd++;
      }
      const len = runEnd - runStart;
      if (len >= 3) {
        const cells: CellCoord[] = [];
        for (let c = runStart; c < runEnd; c++) cells.push({ r, c });
        runs.push({ orientation: 'H', flavor, cells });
      }
      runStart = runEnd;
    }
  }

  // Vertical runs
  for (let c = 0; c < board.cols; c++) {
    let runStart = 0;
    while (runStart < board.rows) {
      const startCell = board.cells[runStart][c];
      if (!isMatchableCell(startCell)) {
        runStart++;
        continue;
      }
      const flavor = startCell.piece!.flavor;
      let runEnd = runStart + 1;
      while (
        runEnd < board.rows &&
        isMatchableCell(board.cells[runEnd][c]) &&
        board.cells[runEnd][c].piece!.flavor === flavor
      ) {
        runEnd++;
      }
      const len = runEnd - runStart;
      if (len >= 3) {
        const cells: CellCoord[] = [];
        for (let r = runStart; r < runEnd; r++) cells.push({ r, c });
        runs.push({ orientation: 'V', flavor, cells });
      }
      runStart = runEnd;
    }
  }

  if (runs.length === 0) return [];

  // Union-find to merge intersecting runs of the same flavor
  const parent = runs.map((_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      if (runs[i].flavor !== runs[j].flavor) continue;
      const intersects = runs[i].cells.some((a) =>
        runs[j].cells.some((b) => a.r === b.r && a.c === b.c),
      );
      if (intersects) union(i, j);
    }
  }

  const clusters = new Map<number, RawRun[]>();
  for (let i = 0; i < runs.length; i++) {
    const root = find(i);
    if (!clusters.has(root)) clusters.set(root, []);
    clusters.get(root)!.push(runs[i]);
  }

  const groups: MatchGroup[] = [];

  for (const clusterRuns of clusters.values()) {
    const flavor = clusterRuns[0].flavor;
    const uniqueMap = new Map<string, CellCoord>();
    const cellCount = new Map<string, number>();

    let maxH = 0;
    let maxV = 0;
    let hasH = false;
    let hasV = false;

    for (const run of clusterRuns) {
      if (run.orientation === 'H') {
        hasH = true;
        maxH = Math.max(maxH, run.cells.length);
      } else {
        hasV = true;
        maxV = Math.max(maxV, run.cells.length);
      }
      for (const coord of run.cells) {
        const key = coordKey(coord.r, coord.c);
        uniqueMap.set(key, coord);
        cellCount.set(key, (cellCount.get(key) ?? 0) + 1);
      }
    }

    const allCells = Array.from(uniqueMap.values());
    let intersectionCoord: CellCoord | null = null;
    for (const [k, cnt] of cellCount.entries()) {
      if (cnt >= 2) {
        intersectionCoord = uniqueMap.get(k)!;
        break;
      }
    }

    // Determine shape & special piece
    let orientation: MatchGroup['orientation'] = hasH ? 'H' : 'V';
    let spawnSpecial: SpecialPieceType = 'NONE';

    if (maxH >= 5 || maxV >= 5) {
      orientation = maxH >= 5 ? 'H' : 'V';
      spawnSpecial = 'RAINBOW';
    } else if (hasH && hasV && intersectionCoord) {
      // Distinguish L-shape (intersection is at endpoint of both runs) vs T-shape / Cross
      const hRun = clusterRuns.find((r) => r.orientation === 'H' && r.cells.some((x) => x.r === intersectionCoord!.r && x.c === intersectionCoord!.c));
      const vRun = clusterRuns.find((r) => r.orientation === 'V' && r.cells.some((x) => x.r === intersectionCoord!.r && x.c === intersectionCoord!.c));
      const isCornerH =
        !hRun ||
        (intersectionCoord.c === hRun.cells[0].c ||
          intersectionCoord.c === hRun.cells[hRun.cells.length - 1].c);
      const isCornerV =
        !vRun ||
        (intersectionCoord.r === vRun.cells[0].r ||
          intersectionCoord.r === vRun.cells[vRun.cells.length - 1].r);

      if (isCornerH && isCornerV) {
        orientation = 'L';
        spawnSpecial = 'BOMB';
      } else if (!isCornerH && !isCornerV) {
        orientation = 'CROSS';
        spawnSpecial = 'SUPER_SUNDAE';
      } else {
        orientation = 'T';
        spawnSpecial = 'SUPER_SUNDAE';
      }
    } else if (maxH === 4) {
      orientation = 'H';
      spawnSpecial = 'STRIPED_V';
    } else if (maxV === 4) {
      orientation = 'V';
      spawnSpecial = 'STRIPED_H';
    }

    // Choose spawn coordinate: prefer swapped cell inside the match, else intersection, else center
    let spawnCoord =
      preferredCoords.find((pc) => uniqueMap.has(coordKey(pc.r, pc.c))) ??
      intersectionCoord ??
      allCells[Math.floor(allCells.length / 2)];

    groups.push({
      cells: allCells,
      flavor,
      orientation,
      length: allCells.length,
      spawnSpecial,
      spawnCoord,
    });
  }

  return groups;
}

/**
 * Finds the most abundant regular flavor on the board (used for Rainbow combos).
 */
export function getMostCommonFlavor(board: BoardState): BaseFlavorId {
  const counts = new Map<BaseFlavorId, number>();
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.cells[r][c];
      if (cell.active && cell.piece && cell.waffle <= 0 && cell.barrier <= 0 && cell.piece.special !== 'RAINBOW') {
        counts.set(cell.piece.flavor, (counts.get(cell.piece.flavor) ?? 0) + 1);
      }
    }
  }
  let best: BaseFlavorId = board.availableFlavors[0];
  let bestCount = -1;
  for (const [f, cnt] of counts.entries()) {
    if (cnt > bestCount) {
      bestCount = cnt;
      best = f;
    }
  }
  return best;
}

function damageObstacleAt(
  cell: Cell,
  kind: ObstacleKind,
  hits: ClearEvent['obstacleHits'],
  seenKeys: Set<string>,
): void {
  const key = `${cell.r},${cell.c},${kind}`;
  if (seenKeys.has(key)) return;
  if (kind === 'FROZEN' && cell.frozen > 0) {
    cell.frozen = Math.max(0, cell.frozen - 1);
    hits.push({ r: cell.r, c: cell.c, kind, remainingHp: cell.frozen });
    seenKeys.add(key);
  } else if (kind === 'WAFFLE' && cell.waffle > 0) {
    cell.waffle = Math.max(0, cell.waffle - 1);
    hits.push({ r: cell.r, c: cell.c, kind, remainingHp: cell.waffle });
    seenKeys.add(key);
  } else if (kind === 'CHOCOLATE_BARRIER' && cell.barrier > 0) {
    cell.barrier = Math.max(0, cell.barrier - 1);
    hits.push({ r: cell.r, c: cell.c, kind, remainingHp: cell.barrier });
    seenKeys.add(key);
  } else if (kind === 'STICKY_CARAMEL' && cell.caramel > 0) {
    cell.caramel = Math.max(0, cell.caramel - 1);
    hits.push({ r: cell.r, c: cell.c, kind, remainingHp: cell.caramel });
    seenKeys.add(key);
  } else if (kind === 'ICE_CUBE' && cell.iceCube > 0) {
    cell.iceCube = Math.max(0, cell.iceCube - 1);
    hits.push({ r: cell.r, c: cell.c, kind, remainingHp: cell.iceCube });
    seenKeys.add(key);
  } else if (kind === 'LOCKED' && cell.locked) {
    cell.locked = false;
    hits.push({ r: cell.r, c: cell.c, kind, remainingHp: 0 });
    seenKeys.add(key);
  }
}

/**
 * Expands a set of cells to clear by recursively triggering any special pieces caught inside.
 */
function resolveSpecialChainExpansion(
  board: BoardState,
  initialCoords: CellCoord[],
  beams: ClearEvent['beams'],
  rng: Rng,
): Set<string> {
  const toClear = new Set<string>();
  const triggered = new Set<string>();
  const queue: CellCoord[] = [];

  for (const coord of initialCoords) {
    const k = coordKey(coord.r, coord.c);
    if (!toClear.has(k) && inBounds(board, coord.r, coord.c) && board.cells[coord.r][coord.c].active) {
      toClear.add(k);
      queue.push(coord);
    }
  }

  while (queue.length > 0) {
    const { r, c } = queue.shift()!;
    const cell = board.cells[r][c];
    const k = coordKey(r, c);
    if (triggered.has(k)) continue;
    const piece = cell.piece;
    if (!piece || piece.special === 'NONE') continue;

    triggered.add(k);
    const color = FLAVORS[piece.flavor].color;

    const enqueue = (nr: number, nc: number) => {
      if (!inBounds(board, nr, nc)) return;
      const target = board.cells[nr][nc];
      if (!target.active) return;
      const nk = coordKey(nr, nc);
      if (!toClear.has(nk)) {
        toClear.add(nk);
        queue.push({ r: nr, c: nc });
      }
    };

    if (piece.special === 'STRIPED_H') {
      beams.push({ kind: 'ROW', r, c, color });
      for (let cc = 0; cc < board.cols; cc++) enqueue(r, cc);
    } else if (piece.special === 'STRIPED_V') {
      beams.push({ kind: 'COL', r, c, color });
      for (let rr = 0; rr < board.rows; rr++) enqueue(rr, c);
    } else if (piece.special === 'BOMB') {
      beams.push({ kind: 'RING', r, c, color });
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) enqueue(r + dr, c + dc);
      }
    } else if (piece.special === 'SUPER_SUNDAE') {
      beams.push({ kind: 'RING', r, c, color: '#C056B8' });
      beams.push({ kind: 'ROW', r, c, color });
      beams.push({ kind: 'COL', r, c, color });
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          if (Math.abs(dr) + Math.abs(dc) <= 3) enqueue(r + dr, c + dc);
        }
      }
    } else if (piece.special === 'GIANT') {
      beams.push({ kind: 'RING', r, c, color: '#D93E6A' });
      for (let dr = -3; dr <= 3; dr++) {
        for (let dc = -3; dc <= 3; dc++) {
          if (Math.abs(dr) + Math.abs(dc) <= 3) enqueue(r + dr, c + dc);
        }
      }
    } else if (piece.special === 'RAINBOW') {
      const targetFlavor = getMostCommonFlavor(board);
      const targetColor = FLAVORS[targetFlavor].color;
      for (let rr = 0; rr < board.rows; rr++) {
        for (let cc = 0; cc < board.cols; cc++) {
          const tc = board.cells[rr][cc];
          if (tc.active && tc.piece && tc.piece.flavor === targetFlavor) {
            beams.push({ kind: 'RAINBOW_ARC', r, c, targetR: rr, targetC: cc, color: targetColor });
            enqueue(rr, cc);
          }
        }
      }
      // Guarantee rng is deterministic if ever used here
      void rng;
    }
  }

  return toClear;
}

/**
 * Checks whether swapping (a, b) triggers a direct special combination
 * (including Rainbow + any piece, or two specials swapped together).
 */
export function isDirectSpecialSwap(board: BoardState, a: CellCoord, b: CellCoord): boolean {
  const pa = board.cells[a.r][a.c].piece;
  const pb = board.cells[b.r][b.c].piece;
  if (!pa || !pb) return false;
  if (pa.special === 'RAINBOW' || pb.special === 'RAINBOW') return true;
  if (pa.special === 'GIANT' || pb.special === 'GIANT') return true;
  return pa.special !== 'NONE' && pb.special !== 'NONE';
}

/**
 * Resolves a direct special swap (Rainbow + X, Bomb + Bomb, Bomb + Striped, etc.)
 * and returns a ClearEvent describing everything cleared & animated.
 */
export function executeSpecialSwap(
  board: BoardState,
  a: CellCoord,
  b: CellCoord,
  comboStep: number,
  rng: Rng = createRng(1337),
): ClearEvent {
  const cellA = board.cells[a.r][a.c];
  const cellB = board.cells[b.r][b.c];
  const pa = cellA.piece!;
  const pb = cellB.piece!;
  const sa = pa.special;
  const sb = pb.special;

  const beams: ClearEvent['beams'] = [];
  const seeds: CellCoord[] = [a, b];
  let comboEffect: ClearEvent['comboComboEffect'];
  let rainbowTargetFlavor: BaseFlavorId | undefined;
  let shakePower = 0.55;
  let bonusPoints = 350;

  const isRainbow = (s: SpecialPieceType) => s === 'RAINBOW';
  const isStriped = (s: SpecialPieceType) => s === 'STRIPED_H' || s === 'STRIPED_V';
  const isBomb = (s: SpecialPieceType) => s === 'BOMB';
  const isSuper = (s: SpecialPieceType) => s === 'SUPER_SUNDAE';
  const isGiant = (s: SpecialPieceType) => s === 'GIANT';

  if (isRainbow(sa) && isRainbow(sb)) {
    comboEffect = 'RAINBOW_RAINBOW';
    shakePower = 1.0;
    bonusPoints = 1800;
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.cells[r][c].active) {
          seeds.push({ r, c });
        }
      }
      beams.push({ kind: 'ROW', r, c: Math.floor(board.cols / 2), color: '#FFB703' });
    }
  } else if ((isRainbow(sa) && (isBomb(sb) || isSuper(sb))) || (isRainbow(sb) && (isBomb(sa) || isSuper(sa)))) {
    comboEffect = 'RAINBOW_BOMB';
    shakePower = 0.92;
    bonusPoints = 1200;
    const otherPiece = isRainbow(sa) ? pb : pa;
    const rCoord = isRainbow(sa) ? a : b;
    const targetFlavor = otherPiece.flavor;
    rainbowTargetFlavor = targetFlavor;
    const upgradeType: SpecialPieceType = isSuper(otherPiece.special) ? 'SUPER_SUNDAE' : 'BOMB';
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        const tc = board.cells[r][c];
        if (tc.active && tc.piece && tc.piece.flavor === targetFlavor && tc.waffle <= 0 && tc.barrier <= 0) {
          tc.piece.special = upgradeType;
          seeds.push({ r, c });
          beams.push({
            kind: 'RAINBOW_ARC',
            r: rCoord.r,
            c: rCoord.c,
            targetR: r,
            targetC: c,
            color: FLAVORS[targetFlavor].color,
          });
        }
      }
    }
  } else if ((isRainbow(sa) && isStriped(sb)) || (isRainbow(sb) && isStriped(sa))) {
    comboEffect = 'RAINBOW_STRIPED';
    shakePower = 0.85;
    bonusPoints = 1000;
    const otherPiece = isRainbow(sa) ? pb : pa;
    const rCoord = isRainbow(sa) ? a : b;
    const targetFlavor = otherPiece.flavor;
    rainbowTargetFlavor = targetFlavor;
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        const tc = board.cells[r][c];
        if (tc.active && tc.piece && tc.piece.flavor === targetFlavor && tc.waffle <= 0 && tc.barrier <= 0) {
          tc.piece.special = rng() > 0.5 ? 'STRIPED_H' : 'STRIPED_V';
          seeds.push({ r, c });
          beams.push({
            kind: 'RAINBOW_ARC',
            r: rCoord.r,
            c: rCoord.c,
            targetR: r,
            targetC: c,
            color: FLAVORS[targetFlavor].color,
          });
        }
      }
    }
  } else if (isRainbow(sa) || isRainbow(sb)) {
    comboEffect = 'RAINBOW_FLAVOR';
    shakePower = 0.65;
    bonusPoints = 600;
    const otherPiece = isRainbow(sa) ? pb : pa;
    const rCoord = isRainbow(sa) ? a : b;
    const targetFlavor = otherPiece.flavor;
    rainbowTargetFlavor = targetFlavor;
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        const tc = board.cells[r][c];
        if (tc.active && tc.piece && tc.piece.flavor === targetFlavor) {
          seeds.push({ r, c });
          beams.push({
            kind: 'RAINBOW_ARC',
            r: rCoord.r,
            c: rCoord.c,
            targetR: r,
            targetC: c,
            color: FLAVORS[targetFlavor].color,
          });
        }
      }
    }
  } else if (isSuper(sa) && isSuper(sb)) {
    comboEffect = 'SUPER_SUPER';
    shakePower = 0.95;
    bonusPoints = 1100;
    beams.push({ kind: 'RING', r: b.r, c: b.c, color: '#C056B8' });
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (Math.abs(r - b.r) <= 3 && Math.abs(c - b.c) <= 3) seeds.push({ r, c });
        if (r === b.r || c === b.c) seeds.push({ r, c });
      }
    }
  } else if ((isBomb(sa) && isSuper(sb)) || (isSuper(sa) && isBomb(sb))) {
    comboEffect = 'BOMB_SUPER';
    shakePower = 0.88;
    bonusPoints = 900;
    beams.push({ kind: 'RING', r: b.r, c: b.c, color: '#E67E22' });
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        seeds.push({ r: b.r + dr, c: b.c + dc });
      }
    }
    beams.push({ kind: 'ROW', r: b.r, c: b.c, color: '#FF7096' });
    beams.push({ kind: 'COL', r: b.r, c: b.c, color: '#5AC8FA' });
    for (let cc = 0; cc < board.cols; cc++) seeds.push({ r: b.r, c: cc });
    for (let rr = 0; rr < board.rows; rr++) seeds.push({ r: rr, c: b.c });
  } else if (isBomb(sa) && isBomb(sb)) {
    comboEffect = 'BOMB_BOMB';
    shakePower = 0.82;
    bonusPoints = 780;
    beams.push({ kind: 'RING', r: b.r, c: b.c, color: '#E67E22' });
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        seeds.push({ r: b.r + dr, c: b.c + dc });
      }
    }
  } else if ((isBomb(sa) && isStriped(sb)) || (isStriped(sa) && isBomb(sb)) || (isSuper(sa) && isStriped(sb)) || (isStriped(sa) && isSuper(sb))) {
    comboEffect = 'BOMB_STRIPED';
    shakePower = 0.78;
    bonusPoints = 720;
    for (let d = -1; d <= 1; d++) {
      const rr = b.r + d;
      if (rr >= 0 && rr < board.rows) {
        beams.push({ kind: 'ROW', r: rr, c: b.c, color: '#FF7096' });
        for (let cc = 0; cc < board.cols; cc++) seeds.push({ r: rr, c: cc });
      }
      const cc = b.c + d;
      if (cc >= 0 && cc < board.cols) {
        beams.push({ kind: 'COL', r: b.r, c: cc, color: '#5AC8FA' });
        for (let rr2 = 0; rr2 < board.rows; rr2++) seeds.push({ r: rr2, c: cc });
      }
    }
  } else if (isStriped(sa) && isStriped(sb)) {
    comboEffect = 'STRIPED_STRIPED';
    shakePower = 0.58;
    bonusPoints = 500;
    beams.push({ kind: 'ROW', r: b.r, c: b.c, color: '#FF7096' });
    beams.push({ kind: 'COL', r: b.r, c: b.c, color: '#5AC8FA' });
    for (let cc = 0; cc < board.cols; cc++) seeds.push({ r: b.r, c: cc });
    for (let rr = 0; rr < board.rows; rr++) seeds.push({ r: rr, c: b.c });
  } else if (isGiant(sa) || isGiant(sb)) {
    comboEffect = 'GIANT_BLAST';
    shakePower = 0.85;
    bonusPoints = 850;
    const gCoord = isGiant(sa) ? a : b;
    beams.push({ kind: 'RING', r: gCoord.r, c: gCoord.c, color: '#D93E6A' });
    for (let dr = -3; dr <= 3; dr++) {
      for (let dc = -3; dc <= 3; dc++) {
        if (Math.abs(dr) + Math.abs(dc) <= 3) seeds.push({ r: gCoord.r + dr, c: gCoord.c + dc });
      }
    }
  }

  // Prevent recursive double-triggering of the pair we just manually expanded
  cellA.piece!.special = 'NONE';
  cellB.piece!.special = 'NONE';

  const toClear = resolveSpecialChainExpansion(board, seeds, beams, rng);
  const clearResult = applyClearSet(board, toClear, [], comboStep, bonusPoints, rng);
  return {
    ...clearResult,
    comboComboEffect: comboEffect,
    rainbowTargetFlavor,
    shakePower: Math.max(clearResult.shakePower, shakePower),
    focusCoord: b,
    beams: [...beams, ...clearResult.beams],
  };
}

/**
 * Applies a set of match groups to the board, spawns specials, triggers chain explosions,
 * damages adjacent obstacles, updates score, and returns a ClearEvent.
 */
export function resolveMatches(
  board: BoardState,
  groups: MatchGroup[],
  comboStep: number,
  rng: Rng = createRng(1337),
): ClearEvent {
  const seeds: CellCoord[] = [];
  const spawnList: Array<{ r: number; c: number; flavor: BaseFlavorId; special: SpecialPieceType }> = [];
  const beams: ClearEvent['beams'] = [];

  for (const g of groups) {
    for (const coord of g.cells) {
      seeds.push(coord);
    }
    if (g.spawnSpecial !== 'NONE') {
      spawnList.push({
        r: g.spawnCoord.r,
        c: g.spawnCoord.c,
        flavor: g.flavor,
        special: g.spawnSpecial,
      });
    }
  }

  const toClear = resolveSpecialChainExpansion(board, seeds, beams, rng);
  const baseEvent = applyClearSet(board, toClear, spawnList, comboStep, 0, rng);
  return {
    ...baseEvent,
    beams: [...beams, ...baseEvent.beams],
  };
}

function applyClearSet(
  board: BoardState,
  toClear: Set<string>,
  spawnList: Array<{ r: number; c: number; flavor: BaseFlavorId; special: SpecialPieceType }>,
  comboStep: number,
  bonusPoints: number,
  _rng: Rng,
): ClearEvent {
  const clearedCells: ClearEvent['clearedCells'] = [];
  const spawnedSpecials: ClearEvent['spawnedSpecials'] = [];
  const obstacleHits: ClearEvent['obstacleHits'] = [];
  const hitSeen = new Set<string>();
  const multiplier = getComboMultiplier(comboStep);

  const spawnKeys = new Set(spawnList.map((s) => coordKey(s.r, s.c)));
  let rawPoints = bonusPoints;
  let sumR = 0;
  let sumC = 0;
  let countCoord = 0;

  // First damage directly targeted cells
  for (const key of toClear) {
    const [r, c] = key.split(',').map(Number);
    if (!inBounds(board, r, c)) continue;
    const cell = board.cells[r][c];
    if (!cell.active) continue;

    sumR += r;
    sumC += c;
    countCoord++;

    // Direct hits to cell obstacles
    if (cell.waffle > 0) {
      damageObstacleAt(cell, 'WAFFLE', obstacleHits, hitSeen);
      rawPoints += 120;
      continue;
    }
    if (cell.barrier > 0) {
      damageObstacleAt(cell, 'CHOCOLATE_BARRIER', obstacleHits, hitSeen);
      rawPoints += 140;
      continue;
    }
    if (cell.frozen > 0) {
      damageObstacleAt(cell, 'FROZEN', obstacleHits, hitSeen);
      rawPoints += 110;
      continue;
    }
    if (cell.caramel > 0) {
      damageObstacleAt(cell, 'STICKY_CARAMEL', obstacleHits, hitSeen);
      rawPoints += 90;
    }
    if (cell.locked) {
      damageObstacleAt(cell, 'LOCKED', obstacleHits, hitSeen);
      rawPoints += 100;
      continue;
    }
    if (cell.iceCube > 0) {
      damageObstacleAt(cell, 'ICE_CUBE', obstacleHits, hitSeen);
      rawPoints += 100;
    }

    if (cell.piece) {
      const p = cell.piece;
      const modMult = p.modifiers.includes('golden') ? 3 : 1;
      const modBonus =
        (p.modifiers.includes('chocolateCovered') ? 150 : 0) +
        (p.modifiers.includes('sprinkleCovered') ? 100 : 0);
      rawPoints += 60 * modMult + modBonus;

      clearedCells.push({
        r,
        c,
        flavor: p.flavor,
        special: p.special,
        modifiers: [...p.modifiers],
      });

      if (!spawnKeys.has(key)) {
        cell.piece = null;
      }
    }
  }

  // Damage adjacent obstacles (Frozen, Waffle, Chocolate Barrier, Sticky Caramel)
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const cleared of clearedCells) {
    for (const [dr, dc] of dirs) {
      const nr = cleared.r + dr;
      const nc = cleared.c + dc;
      if (!inBounds(board, nr, nc)) continue;
      const adj = board.cells[nr][nc];
      if (!adj.active) continue;
      if (adj.frozen > 0) {
        damageObstacleAt(adj, 'FROZEN', obstacleHits, hitSeen);
        rawPoints += 80;
      }
      if (adj.waffle > 0) {
        damageObstacleAt(adj, 'WAFFLE', obstacleHits, hitSeen);
        rawPoints += 95;
      }
      if (adj.barrier > 0) {
        damageObstacleAt(adj, 'CHOCOLATE_BARRIER', obstacleHits, hitSeen);
        rawPoints += 105;
      }
      if (adj.caramel > 0) {
        damageObstacleAt(adj, 'STICKY_CARAMEL', obstacleHits, hitSeen);
        rawPoints += 75;
      }
    }
  }

  // Spawn new special pieces where earned
  for (const sp of spawnList) {
    if (!inBounds(board, sp.r, sp.c)) continue;
    const cell = board.cells[sp.r][sp.c];
    if (!cell.active || cell.waffle > 0 || cell.barrier > 0) continue;
    const newPiece = createPiece(board, sp.flavor, sp.special);
    newPiece.spawnedThisTurn = true;
    cell.piece = newPiece;
    spawnedSpecials.push(sp);
    rawPoints += 180;
  }

  const scoreDelta = Math.round(rawPoints * multiplier);
  const focusCoord: CellCoord =
    countCoord > 0
      ? { r: Math.round(sumR / countCoord), c: Math.round(sumC / countCoord) }
      : { r: Math.floor(board.rows / 2), c: Math.floor(board.cols / 2) };

  const shakePower =
    clearedCells.length >= 12
      ? 0.55
      : clearedCells.length >= 7 || spawnedSpecials.length > 0
        ? 0.28
        : comboStep >= 3
          ? 0.22
          : 0;

  return {
    clearedCells,
    spawnedSpecials,
    obstacleHits,
    scoreDelta,
    comboStep,
    multiplier,
    shakePower,
    focusCoord,
    beams: [],
  };
}

/**
 * Collapses scoops downward (respecting chocolate barriers, waffles, frozen, locked pieces)
 * and refills empty active cells from above. Returns FallMove list for smooth physics animations.
 */
export function applyGravityAndRefill(board: BoardState, rng: Rng): FallMove[] {
  const moves: FallMove[] = [];

  const isFallBlocker = (cell: Cell): boolean =>
    !cell.active || cell.waffle > 0 || cell.barrier > 0 || cell.frozen > 0 || cell.locked;

  // Iterative drop so pieces cascade straight down and diagonally around obstacles
  let moved = true;
  let guard = 0;
  const pieceOrigins = new Map<number, { r: number; c: number; isNew: boolean }>();

  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const p = board.cells[r][c].piece;
      if (p) {
        p.spawnedThisTurn = false;
        pieceOrigins.set(p.id, { r, c, isNew: false });
      }
    }
  }

  while (moved && guard < board.rows * 3 + 4) {
    moved = false;
    guard++;

    // Straight drop pass (bottom to top)
    for (let r = board.rows - 2; r >= 0; r--) {
      for (let c = 0; c < board.cols; c++) {
        const src = board.cells[r][c];
        if (!src.active || !src.piece || isFallBlocker(src)) continue;
        const dst = board.cells[r + 1][c];
        if (canCellHoldPiece(dst) && !dst.piece) {
          dst.piece = src.piece;
          src.piece = null;
          moved = true;
        }
      }
    }

    // Spawn new pieces in top-row open cells (so columns above obstacles stay full)
    for (let c = 0; c < board.cols; c++) {
      for (let r = 0; r < board.rows; r++) {
        const cell = board.cells[r][c];
        if (!cell.active) continue;
        if (canCellHoldPiece(cell) && !cell.piece) {
          const flavor = pickOne(board.availableFlavors, rng);
          const p = createPiece(board, flavor, 'NONE');
          // Occasional rare garnish modifier for visual delight and extra points
          const modRoll = rng();
          if (modRoll < 0.025) p.modifiers.push('golden');
          else if (modRoll < 0.055) p.modifiers.push('sprinkleCovered');
          else if (modRoll < 0.08) p.modifiers.push('chocolateCovered');
          cell.piece = p;
          pieceOrigins.set(p.id, { r: r - 2 - (guard > 1 ? 1 : 0), c, isNew: true });
          moved = true;
        }
        break; // only spawn at the topmost active cell of each column
      }
    }

    // Diagonal slide around waffles/barriers if an empty cell sits beneath a blocker
    if (!moved) {
      for (let r = board.rows - 2; r >= 0; r--) {
        for (let c = 0; c < board.cols; c++) {
          const src = board.cells[r][c];
          if (!src.active || !src.piece || isFallBlocker(src)) continue;
          const diagOrder = rng() > 0.5 ? [-1, 1] : [1, -1];
          for (const dc of diagOrder) {
            const nc = c + dc;
            if (!inBounds(board, r + 1, nc)) continue;
            const dst = board.cells[r + 1][nc];
            const aboveDst = board.cells[r][nc];
            if (canCellHoldPiece(dst) && !dst.piece && isFallBlocker(aboveDst)) {
              dst.piece = src.piece;
              src.piece = null;
              moved = true;
              break;
            }
          }
          if (moved) break;
        }
        if (moved) break;
      }
    }
  }

  // Fallback fill for any unreachable enclosed pockets below barriers
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.cells[r][c];
      if (canCellHoldPiece(cell) && !cell.piece) {
        const flavor = pickOne(board.availableFlavors, rng);
        const p = createPiece(board, flavor, 'NONE');
        cell.piece = p;
        pieceOrigins.set(p.id, { r: r - 2, c, isNew: true });
      }
    }
  }

  // Build FallMove list from pieceOrigins -> current cell
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const p = board.cells[r][c].piece;
      if (!p) continue;
      const origin = pieceOrigins.get(p.id);
      if (origin && (origin.r !== r || origin.c !== c || origin.isNew)) {
        moves.push({
          pieceId: p.id,
          fromR: origin.r,
          fromC: origin.c,
          toR: r,
          toC: c,
          isNew: origin.isNew,
        });
      }
    }
  }

  return moves;
}

/**
 * Finds all valid moves (swaps that either form a match or trigger a direct special swap).
 */
export function findAllValidMoves(board: BoardState): Array<[CellCoord, CellCoord]> {
  const valid: Array<[CellCoord, CellCoord]> = [];

  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      if (!canSwapCell(board, r, c)) continue;
      const neighbors: CellCoord[] = [
        { r, c: c + 1 },
        { r: r + 1, c },
      ];
      for (const n of neighbors) {
        if (!canSwapCell(board, n.r, n.c)) continue;
        if (isDirectSpecialSwap(board, { r, c }, n)) {
          valid.push([{ r, c }, n]);
          continue;
        }
        // Temporarily swap
        const ca = board.cells[r][c];
        const cb = board.cells[n.r][n.c];
        if (ca.piece!.flavor === cb.piece!.flavor) continue;
        const tmp = ca.piece;
        ca.piece = cb.piece;
        cb.piece = tmp;
        const matches = findMatches(board);
        // Swap back
        cb.piece = ca.piece;
        ca.piece = tmp;
        if (matches.length > 0) {
          valid.push([{ r, c }, n]);
        }
      }
    }
  }

  return valid;
}

export function findBestHintMove(board: BoardState): [CellCoord, CellCoord] | null {
  const moves = findAllValidMoves(board);
  if (moves.length === 0) return null;

  let bestMove = moves[0];
  let bestScore = -1;

  for (const [a, b] of moves) {
    if (isDirectSpecialSwap(board, a, b)) {
      return [a, b];
    }
    const ca = board.cells[a.r][a.c];
    const cb = board.cells[b.r][b.c];
    const tmp = ca.piece;
    ca.piece = cb.piece;
    cb.piece = tmp;
    const matches = findMatches(board, [a, b]);
    cb.piece = ca.piece;
    ca.piece = tmp;

    let score = 0;
    for (const g of matches) {
      score += g.length * 10;
      if (g.spawnSpecial === 'RAINBOW') score += 100;
      else if (g.spawnSpecial === 'SUPER_SUNDAE' || g.spawnSpecial === 'BOMB') score += 70;
      else if (g.spawnSpecial !== 'NONE') score += 45;
    }
    if (score > bestScore) {
      bestScore = score;
      bestMove = [a, b];
    }
  }

  return bestMove;
}

/**
 * Reshuffles all movable normal pieces on the board until there are no auto-matches
 * and at least one valid move exists.
 */
export function reshuffleBoard(board: BoardState, rng: Rng): boolean {
  const slots: CellCoord[] = [];
  const pieces: Piece[] = [];

  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.cells[r][c];
      if (canSwapCell(board, r, c) && cell.piece && cell.piece.special === 'NONE') {
        slots.push({ r, c });
        pieces.push(cell.piece);
      }
    }
  }

  if (slots.length < 3) return false;

  for (let attempt = 0; attempt < 40; attempt++) {
    // Fisher-Yates shuffle
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pieces[i];
      pieces[i] = pieces[j];
      pieces[j] = tmp;
    }
    for (let i = 0; i < slots.length; i++) {
      board.cells[slots[i].r][slots[i].c].piece = pieces[i];
    }
    if (findMatches(board).length === 0 && findAllValidMoves(board).length > 0) {
      return true;
    }
  }

  // Fallback: force a guaranteed valid swap pattern using available flavors
  const f = board.availableFlavors[0];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols - 3; c++) {
      if (
        canSwapCell(board, r, c) &&
        canSwapCell(board, r, c + 1) &&
        canSwapCell(board, r, c + 2) &&
        canSwapCell(board, r, c + 3) &&
        board.cells[r][c].piece!.special === 'NONE' &&
        board.cells[r][c + 1].piece!.special === 'NONE' &&
        board.cells[r][c + 2].piece!.special === 'NONE' &&
        board.cells[r][c + 3].piece!.special === 'NONE'
      ) {
        board.cells[r][c].piece!.flavor = f;
        board.cells[r][c + 1].piece!.flavor = f;
        board.cells[r][c + 2].piece!.flavor = board.availableFlavors[1] ?? f;
        board.cells[r][c + 3].piece!.flavor = f;
        return true;
      }
    }
  }
  return findAllValidMoves(board).length > 0;
}

/**
 * Builds a clean, balanced initial board from a LevelConfig with:
 * - Zero accidental starting matches
 * - At least one valid opening move
 * - All preset obstacles, specials, and modifiers placed cleanly
 */
export function buildBoardFromLevel(level: LevelConfig): BoardState {
  const rng = createRng(level.seed);
  const board: BoardState = {
    rows: level.rows,
    cols: level.cols,
    availableFlavors: [...level.flavors],
    nextPieceId: 1,
    cells: [],
  };

  for (let r = 0; r < level.rows; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < level.cols; c++) {
      const active = Boolean(level.mask[r]?.[c]);
      row.push(createEmptyCell(r, c, active));
    }
    board.cells.push(row);
  }

  // Place structural blockers first (waffle & chocolate barrier)
  for (const w of level.presetWaffle ?? []) {
    if (inBounds(board, w.r, w.c) && board.cells[w.r][w.c].active) {
      board.cells[w.r][w.c].waffle = w.hp;
    }
  }
  for (const b of level.presetBarrier ?? []) {
    if (inBounds(board, b.r, b.c) && board.cells[b.r][b.c].active) {
      board.cells[b.r][b.c].barrier = b.hp;
    }
  }

  // Fill pieces avoiding starting 3-in-a-row matches
  for (let attempt = 0; attempt < 25; attempt++) {
    board.nextPieceId = 1;
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const cell = board.cells[r][c];
        if (!canCellHoldPiece(cell)) {
          cell.piece = null;
          continue;
        }
        if (level.presetGrid?.[r]?.[c]) {
          cell.piece = createPiece(board, level.presetGrid[r][c], 'NONE');
          continue;
        }
        const forbidden = new Set<BaseFlavorId>();
        if (
          c >= 2 &&
          board.cells[r][c - 1].piece &&
          board.cells[r][c - 2].piece &&
          board.cells[r][c - 1].piece!.flavor === board.cells[r][c - 2].piece!.flavor
        ) {
          forbidden.add(board.cells[r][c - 1].piece!.flavor);
        }
        if (
          r >= 2 &&
          board.cells[r - 1][c].piece &&
          board.cells[r - 2][c].piece &&
          board.cells[r - 1][c].piece!.flavor === board.cells[r - 2][c].piece!.flavor
        ) {
          forbidden.add(board.cells[r - 1][c].piece!.flavor);
        }
        const candidates = level.flavors.filter((fl) => !forbidden.has(fl));
        const chosen = candidates.length > 0 ? pickOne(candidates, rng) : pickOne(level.flavors, rng);
        cell.piece = createPiece(board, chosen, 'NONE');
      }
    }

    // Apply overlays
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        board.cells[r][c].iceCube = 0;
        board.cells[r][c].frozen = 0;
        board.cells[r][c].caramel = 0;
        board.cells[r][c].locked = false;
      }
    }
    for (const ic of level.presetIce ?? []) {
      if (inBounds(board, ic.r, ic.c) && canCellHoldPiece(board.cells[ic.r][ic.c])) {
        board.cells[ic.r][ic.c].iceCube = ic.hp;
      }
    }
    for (const fr of level.presetFrozen ?? []) {
      if (inBounds(board, fr.r, fr.c) && canCellHoldPiece(board.cells[fr.r][fr.c])) {
        board.cells[fr.r][fr.c].frozen = fr.hp;
      }
    }
    for (const ca of level.presetCaramel ?? []) {
      if (inBounds(board, ca.r, ca.c) && canCellHoldPiece(board.cells[ca.r][ca.c])) {
        board.cells[ca.r][ca.c].caramel = ca.hp;
      }
    }
    for (const lk of level.presetLocked ?? []) {
      if (inBounds(board, lk.r, lk.c) && canCellHoldPiece(board.cells[lk.r][lk.c])) {
        board.cells[lk.r][lk.c].locked = true;
      }
    }
    for (const sp of level.presetSpecials ?? []) {
      if (inBounds(board, sp.r, sp.c) && canCellHoldPiece(board.cells[sp.r][sp.c])) {
        const cell = board.cells[sp.r][sp.c];
        if (!cell.piece) {
          cell.piece = createPiece(board, sp.flavor ?? level.flavors[0], sp.special);
        } else {
          cell.piece.special = sp.special;
          if (sp.flavor) cell.piece.flavor = sp.flavor;
        }
      }
    }
    for (const mod of level.presetModifiers ?? []) {
      if (inBounds(board, mod.r, mod.c) && board.cells[mod.r][mod.c].piece) {
        if (!board.cells[mod.r][mod.c].piece!.modifiers.includes(mod.modifier)) {
          board.cells[mod.r][mod.c].piece!.modifiers.push(mod.modifier);
        }
      }
    }

    if (findMatches(board).length === 0 && findAllValidMoves(board).length > 0) {
      return board;
    }
  }

  // Last resort reshuffle
  reshuffleBoard(board, rng);
  return board;
}

export function createInitialProgress(objectives: LevelObjective[]): LevelProgressMap {
  const map: LevelProgressMap = {};
  for (const obj of objectives) map[obj.id] = 0;
  return map;
}

export function applyClearEventToObjectives(
  objectives: LevelObjective[],
  progress: LevelProgressMap,
  event: ClearEvent,
  totalScore: number,
): LevelProgressMap {
  const next: LevelProgressMap = { ...progress };
  for (const obj of objectives) {
    if (obj.type === 'SCORE') {
      next[obj.id] = Math.min(obj.target, totalScore);
    } else if (obj.type === 'COLLECT_FLAVOR' && obj.flavor) {
      const gained = event.clearedCells.filter((cc) => cc.flavor === obj.flavor).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'COLLECT_RAINBOW') {
      const gained = event.clearedCells.filter((cc) => cc.special === 'RAINBOW').length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'COLLECT_SPECIAL') {
      const gained =
        event.spawnedSpecials.length +
        event.clearedCells.filter((cc) => cc.special !== 'NONE').length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'CLEAR_FROZEN') {
      const gained = event.obstacleHits.filter((h) => h.kind === 'FROZEN' && h.remainingHp === 0).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'CLEAR_WAFFLE') {
      const gained = event.obstacleHits.filter((h) => h.kind === 'WAFFLE' && h.remainingHp === 0).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'CLEAR_ICE') {
      const gained = event.obstacleHits.filter((h) => h.kind === 'ICE_CUBE' && h.remainingHp === 0).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'CLEAR_CARAMEL') {
      const gained = event.obstacleHits.filter((h) => h.kind === 'STICKY_CARAMEL' && h.remainingHp === 0).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'CLEAR_BARRIER') {
      const gained = event.obstacleHits.filter((h) => h.kind === 'CHOCOLATE_BARRIER' && h.remainingHp === 0).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    } else if (obj.type === 'CLEAR_LOCKED') {
      const gained = event.obstacleHits.filter((h) => h.kind === 'LOCKED' && h.remainingHp === 0).length;
      next[obj.id] = Math.min(obj.target, (next[obj.id] ?? 0) + gained);
    }
  }
  return next;
}

export function areObjectivesComplete(
  objectives: LevelObjective[],
  progress: LevelProgressMap,
): boolean {
  return objectives.every((obj) => (progress[obj.id] ?? 0) >= obj.target);
}

/**
 * Counts remaining obstacles on a board (useful for verifying objective feasibility).
 */
export function countBoardObstacles(board: BoardState) {
  let frozen = 0;
  let waffle = 0;
  let ice = 0;
  let caramel = 0;
  let barrier = 0;
  let locked = 0;
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.cells[r][c];
      if (!cell.active) continue;
      if (cell.frozen > 0) frozen++;
      if (cell.waffle > 0) waffle++;
      if (cell.iceCube > 0) ice++;
      if (cell.caramel > 0) caramel++;
      if (cell.barrier > 0) barrier++;
      if (cell.locked) locked++;
    }
  }
  return { frozen, waffle, ice, caramel, barrier, locked };
}
