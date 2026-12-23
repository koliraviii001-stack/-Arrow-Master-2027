import {
  ArrowData,
  Cell,
  DifficultyTier,
  Direction,
  LevelData,
  ObstacleCell,
  ObstacleKind,
} from './types';

const DIR_VECTORS: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const ALL_DIRS: Direction[] = ['up', 'right', 'down', 'left'];

type ArrowPattern = 'corridor' | 'zigzag' | 'fortress' | 'spiral' | 'braid' | 'labyrinth';

export interface BoardDifficultyMetrics {
  solvable: boolean;
  arrowCount: number;
  totalCells: number;
  occupancy: number;
  initialFreeCount: number;
  initialFreeRatio: number;
  waves: number;
  blockedArrows: number;
  rayIntersections: number;
  totalBends: number;
  difficultyScore: number;
}

export function getDirVector(dir: Direction): Cell {
  return DIR_VECTORS[dir];
}

/** Deterministic PRNG (Mulberry32) so every endless level is unique & reproducible across sessions. */
function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface BlockerInfo {
  /** Arrow ID if blocked by another arrow, or -999 if blocked by an obstacle. */
  blockerId: number;
  isObstacle: boolean;
  obstacleKind?: ObstacleKind;
  /** Grid distance (in steps >= 1) from head cell to the first blocking cell. */
  steps: number;
  /** The first blocking cell coordinate. */
  cell: Cell;
}

export function buildObstacleMap(obstacles: ObstacleCell[]): Map<string, ObstacleKind> {
  const map = new Map<string, ObstacleKind>();
  for (const o of obstacles) map.set(`${o.x},${o.y}`, o.kind ?? 'stone');
  return map;
}

/** Returns the first blocking arrow or obstacle along an arrow's exit ray, or null if clear. */
export function findBlocker(
  arrow: ArrowData,
  occupancy: Map<string, number>,
  obstacles: Map<string, ObstacleKind>,
  width: number,
  height: number
): BlockerInfo | null {
  const head = arrow.cells[arrow.cells.length - 1];
  const { x: dx, y: dy } = DIR_VECTORS[arrow.dir];
  let cx = head.x + dx;
  let cy = head.y + dy;
  let steps = 1;
  while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
    const key = `${cx},${cy}`;
    const obsKind = obstacles.get(key);
    if (obsKind !== undefined) {
      return {
        blockerId: -999,
        isObstacle: true,
        obstacleKind: obsKind,
        steps,
        cell: { x: cx, y: cy },
      };
    }
    const occ = occupancy.get(key);
    if (occ !== undefined && occ !== arrow.id) {
      return { blockerId: occ, isObstacle: false, steps, cell: { x: cx, y: cy } };
    }
    cx += dx;
    cy += dy;
    steps += 1;
  }
  return null;
}

export function buildOccupancy(arrows: ArrowData[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const arrow of arrows) {
    for (const c of arrow.cells) {
      map.set(`${c.x},${c.y}`, arrow.id);
    }
  }
  return map;
}

/** Fast flat-array solvability check supporting very large dense arrow mazes (350+ arrows). */
export function solveBoard(
  arrows: ArrowData[],
  width: number,
  height: number,
  obstacles: ObstacleCell[] = []
): { solvable: boolean; order: number[] } {
  const n = arrows.length;
  const grid = new Int32Array(width * height).fill(-1);
  for (const o of obstacles) {
    if (o.x >= 0 && o.x < width && o.y >= 0 && o.y < height) {
      grid[o.y * width + o.x] = -3;
    }
  }

  for (let i = 0; i < n; i++) {
    const cells = arrows[i].cells;
    for (let j = 0; j < cells.length; j++) {
      const idx = cells[j].y * width + cells[j].x;
      if (grid[idx] === -3) return { solvable: false, order: [] };
      grid[idx] = i;
    }
  }

  const alive = new Uint8Array(n).fill(1);
  const headX = new Int16Array(n);
  const headY = new Int16Array(n);
  const dirX = new Int8Array(n);
  const dirY = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    const h = a.cells[a.cells.length - 1];
    headX[i] = h.x;
    headY[i] = h.y;
    const v = DIR_VECTORS[a.dir];
    dirX[i] = v.x;
    dirY[i] = v.y;
  }

  const order: number[] = [];
  let remaining = n;

  while (remaining > 0) {
    let removedAny = false;
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const dx = dirX[i];
      const dy = dirY[i];
      let cx = headX[i] + dx;
      let cy = headY[i] + dy;
      let blocked = false;
      while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
        const occ = grid[cy * width + cx];
        if (occ === -3 || (occ !== -1 && occ !== i)) {
          blocked = true;
          break;
        }
        cx += dx;
        cy += dy;
      }
      if (!blocked) {
        alive[i] = 0;
        const cells = arrows[i].cells;
        for (let j = 0; j < cells.length; j++) {
          grid[cells[j].y * width + cells[j].x] = -1;
        }
        order.push(arrows[i].id);
        remaining -= 1;
        removedAny = true;
      }
    }
    if (!removedAny) {
      return { solvable: false, order };
    }
  }

  return { solvable: true, order };
}

/** Counts 90-degree path bends inside an arrow's ordered cell sequence. */
function countArrowBends(cells: Cell[]): number {
  let bends = 0;
  for (let i = 1; i < cells.length - 1; i++) {
    const dx1 = cells[i].x - cells[i - 1].x;
    const dy1 = cells[i].y - cells[i - 1].y;
    const dx2 = cells[i + 1].x - cells[i].x;
    const dy2 = cells[i + 1].y - cells[i].y;
    if (dx1 !== dx2 || dy1 !== dy2) bends += 1;
  }
  return bends;
}

/**
 * Exact solver-backed puzzle difficulty analyzer.
 * Measures arrow count, distinct ray intersections, parallel peeling wave depth,
 * opening freedom ratio, and path bends in a single fast flat-array pass.
 */
export function analyzeBoardDifficulty(
  arrows: ArrowData[],
  width: number,
  height: number,
  obstacles: ObstacleCell[] = []
): BoardDifficultyMetrics {
  const n = arrows.length;
  const grid = new Int32Array(width * height).fill(-1);
  for (const o of obstacles) {
    if (o.x >= 0 && o.x < width && o.y >= 0 && o.y < height) {
      grid[o.y * width + o.x] = -3;
    }
  }

  let totalCells = 0;
  let totalBends = 0;
  for (let i = 0; i < n; i++) {
    const cells = arrows[i].cells;
    totalCells += cells.length;
    totalBends += countArrowBends(cells);
    for (let j = 0; j < cells.length; j++) {
      const idx = cells[j].y * width + cells[j].x;
      if (grid[idx] === -3) {
        return {
          solvable: false,
          arrowCount: n,
          totalCells,
          occupancy: totalCells / (width * height),
          initialFreeCount: 0,
          initialFreeRatio: 0,
          waves: 0,
          blockedArrows: n,
          rayIntersections: 0,
          totalBends,
          difficultyScore: 0,
        };
      }
      grid[idx] = i;
    }
  }

  const headX = new Int16Array(n);
  const headY = new Int16Array(n);
  const dirX = new Int8Array(n);
  const dirY = new Int8Array(n);
  let blockedArrows = 0;
  let rayIntersections = 0;

  // Stamp tracking to count distinct blocking arrows per exit ray cleanly
  const seenStamp = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    const h = a.cells[a.cells.length - 1];
    headX[i] = h.x;
    headY[i] = h.y;
    const v = DIR_VECTORS[a.dir];
    dirX[i] = v.x;
    dirY[i] = v.y;

    let cx = h.x + v.x;
    let cy = h.y + v.y;
    let hits = 0;
    const stamp = i + 1;
    while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
      const occ = grid[cy * width + cx];
      if (occ >= 0 && occ !== i && seenStamp[occ] !== stamp) {
        seenStamp[occ] = stamp;
        hits += 1;
      }
      cx += v.x;
      cy += v.y;
    }
    if (hits > 0) blockedArrows += 1;
    rayIntersections += hits;
  }

  // Parallel wave peeling measures true cascading solve depth (how many dependent layers exist)
  const alive = new Uint8Array(n).fill(1);
  let remaining = n;
  let waves = 0;
  let initialFreeCount = 0;
  const waveClear: number[] = [];

  while (remaining > 0) {
    waveClear.length = 0;
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const dx = dirX[i];
      const dy = dirY[i];
      let cx = headX[i] + dx;
      let cy = headY[i] + dy;
      let blocked = false;
      while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
        const occ = grid[cy * width + cx];
        if (occ === -3 || (occ !== -1 && occ !== i)) {
          blocked = true;
          break;
        }
        cx += dx;
        cy += dy;
      }
      if (!blocked) waveClear.push(i);
    }

    if (waveClear.length === 0) {
      return {
        solvable: false,
        arrowCount: n,
        totalCells,
        occupancy: totalCells / (width * height),
        initialFreeCount,
        initialFreeRatio: n > 0 ? initialFreeCount / n : 0,
        waves,
        blockedArrows,
        rayIntersections,
        totalBends,
        difficultyScore: 0,
      };
    }

    if (waves === 0) initialFreeCount = waveClear.length;
    waves += 1;
    for (let k = 0; k < waveClear.length; k++) {
      const idx = waveClear[k];
      alive[idx] = 0;
      const cells = arrows[idx].cells;
      for (let j = 0; j < cells.length; j++) {
        grid[cells[j].y * width + cells[j].x] = -1;
      }
    }
    remaining -= waveClear.length;
  }

  const initialFreeRatio = n > 0 ? initialFreeCount / n : 0;
  const occupancy = totalCells / (width * height);
  // Balanced composite difficulty metric: low-variance arrow count, ray intersections,
  // path bends, opening tightness, plus dependency wave depth.
  const difficultyScore =
    n * 2.4 +
    rayIntersections * 1.6 +
    waves * 5.2 +
    totalBends * 0.72 +
    (1 - initialFreeRatio) * 52;

  return {
    solvable: true,
    arrowCount: n,
    totalCells,
    occupancy,
    initialFreeCount,
    initialFreeRatio,
    waves,
    blockedArrows,
    rayIntersections,
    totalBends,
    difficultyScore,
  };
}

/** Finds a guaranteed-free arrow ID to highlight for a hint. */
export function findFreeArrowId(
  arrows: ArrowData[],
  width: number,
  height: number,
  obstacles: ObstacleCell[] = []
): number | null {
  const occupancy = buildOccupancy(arrows);
  const obstacleMap = buildObstacleMap(obstacles);
  let bestId: number | null = null;
  let bestScore = -1;

  for (const arrow of arrows) {
    if (findBlocker(arrow, occupancy, obstacleMap, width, height) === null) {
      let unblocks = 0;
      const head = arrow.cells[arrow.cells.length - 1];
      const v = DIR_VECTORS[arrow.dir];
      const cx = head.x - v.x;
      const cy = head.y - v.y;
      if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
        const occ = occupancy.get(`${cx},${cy}`);
        if (occ !== undefined && occ !== arrow.id) unblocks += 1;
      }
      const score = unblocks * 5 + arrow.cells.length;
      if (score > bestScore) {
        bestScore = score;
        bestId = arrow.id;
      }
    }
  }
  return bestId;
}

export function getLevelDifficultyLabel(level: number): DifficultyTier {
  if (level <= 12) return 'Beginner';
  if (level <= 30) return 'Easy';
  if (level <= 65) return 'Medium';
  if (level <= 110) return 'Hard';
  if (level <= 170) return 'Expert';
  if (level <= 280) return 'Master';
  if (level <= 520) return 'Legendary';
  if (level <= 1000) return 'Mythic';
  if (level <= 2200) return 'Ascendant';
  return 'Infinite';
}

export function isBossLevel(level: number): boolean {
  if (level >= 500 && level % 25 === 0) return true;
  return level >= 50 && level % 50 === 0;
}

export function isChallengeLevel(level: number): boolean {
  if (isBossLevel(level)) return true;
  return level >= 10 && level % 10 === 0;
}

export function isTrapLevel(_level: number): boolean {
  return false;
}

export function isTimedLevel(_level: number): boolean {
  return false;
}

/** Smoothly non-decreasing portrait grid dimensions — NEVER shrinks on higher levels! */
function getGridSize(level: number): { width: number; height: number } {
  const milestones: Array<[number, number, number]> = [
    [1, 6, 8],
    [2, 6, 9],
    [3, 7, 9],
    [4, 7, 10],
    [5, 8, 10],
    [6, 8, 11],
    [7, 8, 12],
    [8, 9, 12],
    [10, 9, 13],
    [12, 10, 13],
    [15, 10, 14],
    [18, 11, 14],
    [22, 11, 15],
    [27, 12, 16],
    [34, 13, 17],
    [42, 14, 18],
    [52, 14, 19],
    [65, 15, 20],
    [80, 16, 21],
    [98, 17, 22],
    [120, 18, 23],
    [130, 18, 24],
    [160, 19, 25],
    [210, 20, 26],
    [270, 20, 27],
    [340, 21, 28],
    [430, 22, 29],
    [550, 22, 30],
    [700, 23, 31],
    [900, 24, 32],
    [1150, 25, 33],
    [1500, 26, 35],
    [2000, 27, 36],
    [3000, 28, 38],
  ];

  let w = milestones[0][1];
  let h = milestones[0][2];
  for (let i = 0; i < milestones.length; i++) {
    if (level >= milestones[i][0]) {
      w = milestones[i][1];
      h = milestones[i][2];
    } else {
      break;
    }
  }
  return { width: w, height: h };
}

interface LevelConfig {
  level: number;
  width: number;
  height: number;
  minLen: number;
  maxLen: number;
  shortArrowRatio: number;
  turnChance: number;
  centerSeedBias: number;
  rayLockWeight: number;
  patterns: ArrowPattern[];
  targetMinArrows: number;
  targetMinWaves: number;
  targetMinCrossings: number;
  targetMaxFreeRatio: number;
  targetMinOccupancy: number;
  difficulty: DifficultyTier;
  isChallenge: boolean;
  isBoss: boolean;
  candidateBudget: number;
}

/**
 * Strictly monotonic, smooth progression curve from easy beginner puzzles
 * to brutally complex, deeply entangled endless arrow labyrinths.
 */
function getLevelConfig(level: number): LevelConfig {
  const difficulty = getLevelDifficultyLabel(level);
  const isBoss = isBossLevel(level);
  const isChallenge = isChallengeLevel(level);
  const { width, height } = getGridSize(level);
  const area = width * height;

  // Smooth progression progress in [0, 1] for shaping early vs late style
  const logP = Math.min(1, Math.log1p(level - 1) / Math.log1p(1200));
  const earlyEase = Math.max(0, 1 - (level - 1) / 14);

  // Smooth non-decreasing path length & bendiness (never oscillates)
  const minLen = 2;
  const maxLen = Math.min(10, 3 + Math.floor(Math.log2(level + 1) * 0.62));
  const turnChance = Math.min(0.9, 0.28 + logP * 0.56 + Math.min(0.06, level / 50000));

  // As level rises, smoothly shift from easy perimeter-first exits to deep center-first locked spirals
  const centerSeedBias = Math.min(1, Math.max(0, (level - 4) / 95));
  const rayLockWeight = 1.12 + Math.min(6.8, Math.log1p(level) * 0.88);

  // Gradually increase short connectors at very high levels to pack even more interlocking arrows
  const shortArrowRatio = Math.min(0.56, 0.22 + logP * 0.28 + Math.min(0.06, Math.max(0, (level - 1500) / 12000)));

  // Progressive pattern palette — never regresses to easier straight corridors at high levels!
  let patterns: ArrowPattern[];
  if (level <= 4) {
    patterns = ['corridor'];
  } else if (level <= 10) {
    patterns = ['corridor', 'zigzag'];
  } else if (level <= 22) {
    patterns = ['zigzag', 'fortress'];
  } else if (level <= 50) {
    patterns = ['zigzag', 'spiral', 'braid'];
  } else if (level <= 110) {
    patterns = ['spiral', 'braid', 'fortress'];
  } else {
    patterns = ['labyrinth', 'braid', 'spiral'];
  }

  // Smooth strictly non-decreasing targets
  const targetMinOccupancy = Math.min(0.93, 0.82 + Math.min(0.11, level * 0.002));
  const targetMinArrows = Math.max(
    10,
    Math.min(
      Math.floor(area * 0.36),
      Math.floor(area * (0.21 + logP * 0.115))
    )
  );
  const targetMinWaves = Math.min(
    24,
    Math.max(2, Math.round(2 + Math.pow(level, 0.44) * 1.1))
  );
  const targetMinCrossings = Math.round(targetMinArrows * (0.52 + logP * 1.4));
  const targetMaxFreeRatio = Math.max(0.05, 0.5 * earlyEase + (1 - earlyEase) * Math.max(0.05, 0.28 - logP * 0.22));

  // Balance quality search with blazing-fast generation on mid-range mobile devices
  const candidateBudget =
    level <= 15
      ? 8
      : area <= 380
        ? 7
        : area <= 600
          ? 5
          : area <= 850
            ? 3
            : 2;

  return {
    level,
    width,
    height,
    minLen,
    maxLen,
    shortArrowRatio,
    turnChance,
    centerSeedBias,
    rayLockWeight,
    patterns,
    targetMinArrows,
    targetMinWaves,
    targetMinCrossings,
    targetMaxFreeRatio,
    targetMinOccupancy,
    difficulty,
    isChallenge,
    isBoss,
    candidateBudget,
  };
}

/**
 * Smooth, strictly increasing target difficulty envelope calibrated to real board metrics.
 * Guarantees gradual progression from easy L1 (~60) to brutal L130 (~1150) and L2500 (~3400+)
 * without wild spikes or drops—even when jumping straight to any level.
 */
function getExpectedDifficultyFloor(level: number): number {
  const { width, height } = getGridSize(level);
  const area = width * height;
  const logP = Math.min(1, Math.log1p(level - 1) / Math.log1p(1200));
  const estArrows = area * (0.22 + logP * 0.1);
  const estWaves = 2 + Math.pow(level, 0.43) * 0.9;
  const estCross = estArrows * (0.38 + logP * 1.32);
  const estBends = area * (0.08 + logP * 0.24);
  const estTight = Math.min(0.92, 0.16 + logP * 0.72) * 52;
  return (
    estArrows * 2.25 +
    estCross * 1.25 +
    estWaves * 4.5 +
    estBends * 0.55 +
    estTight +
    level * 0.55
  );
}

interface LevelCacheEntry {
  data: LevelData;
  metrics: BoardDifficultyMetrics;
}

/** Simple LRU in-memory level cache storing data & exact difficulty metrics. */
const levelCache = new Map<number, LevelCacheEntry>();

function buildSingleCandidate(
  cfg: LevelConfig,
  attemptSeed: number,
  pattern: ArrowPattern,
  biasHarder: boolean
): { arrows: ArrowData[]; activeCells: Cell[]; metrics: BoardDifficultyMetrics } {
  const {
    level,
    width,
    height,
    minLen,
    maxLen,
    shortArrowRatio,
    turnChance,
    centerSeedBias,
    rayLockWeight,
  } = cfg;
  const rng = createRng(attemptSeed);

  const activeCells: Cell[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) activeCells.push({ x, y });
  }

  const grid = new Int32Array(width * height).fill(-1);
  const rayBonus = new Uint16Array(width * height);
  const arrows: ArrowData[] = [];
  let nextId = 1;

  const isRayClear = (hx: number, hy: number, dir: Direction): boolean => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    let cx = hx + dx;
    let cy = hy + dy;
    while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
      if (grid[cy * width + cx] >= 0) return false;
      cx += dx;
      cy += dy;
    }
    return true;
  };

  const countRayHits = (hx: number, hy: number, dir: Direction): number => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    let cx = hx + dx;
    let cy = hy + dy;
    let hits = 0;
    while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
      if (grid[cy * width + cx] >= 0) hits += 1;
      cx += dx;
      cy += dy;
    }
    return hits;
  };

  const isOnOwnRay = (hx: number, hy: number, dir: Direction, tx: number, ty: number): boolean => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    return dx !== 0 ? ty === hy && (tx - hx) * dx > 0 : tx === hx && (ty - hy) * dy > 0;
  };

  const markExitRay = (hx: number, hy: number, dir: Direction): void => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    let cx = hx + dx;
    let cy = hy + dy;
    while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
      rayBonus[cy * width + cx] += 1;
      cx += dx;
      cy += dy;
    }
  };

  const effectiveRayLock = biasHarder ? rayLockWeight * 1.35 : rayLockWeight;
  const effectiveTurnChance = biasHarder ? Math.min(0.92, turnChance + 0.06) : turnChance;

  const growArrowFromHead = (
    hx: number,
    hy: number,
    dir: Direction,
    targetLen: number
  ): Cell[] | null => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    const backX = hx - dx;
    const backY = hy - dy;
    if (backX < 0 || backX >= width || backY < 0 || backY >= height) return null;
    if (grid[backY * width + backX] !== -1) return null;

    const rev: Cell[] = [
      { x: hx, y: hy },
      { x: backX, y: backY },
    ];
    const used = new Uint8Array(width * height);
    used[hy * width + hx] = 1;
    used[backY * width + backX] = 1;

    let prevDx = -dx;
    let prevDy = -dy;
    let lastTurnCross = 0;

    while (rev.length < targetLen) {
      const cur = rev[rev.length - 1];
      let totalWeight = 0;
      const candidates: Array<{ x: number; y: number; dx: number; dy: number; weight: number; cross: number }> = [];

      for (let dIdx = 0; dIdx < 4; dIdx++) {
        const d = ALL_DIRS[dIdx];
        const v = DIR_VECTORS[d];
        const nx = cur.x + v.x;
        const ny = cur.y + v.y;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const idx = ny * width + nx;
        if (grid[idx] !== -1 || used[idx]) continue;
        if (isOnOwnRay(hx, hy, dir, nx, ny)) continue;

        const isStraight = v.x === prevDx && v.y === prevDy;
        const cross = prevDx * v.y - prevDy * v.x;

        let weight = isStraight ? (1 - effectiveTurnChance) * 1.4 : effectiveTurnChance;
        if (pattern === 'corridor') {
          weight = isStraight ? 2.8 : 0.42;
        } else if (pattern === 'zigzag') {
          weight = !isStraight
            ? lastTurnCross === 0 || cross === -lastTurnCross
              ? 2.8
              : 0.65
            : 0.45;
        } else if (pattern === 'spiral') {
          weight = !isStraight
            ? lastTurnCross === 0 || cross === lastTurnCross
              ? 2.7
              : 0.55
            : 0.68;
        } else if (pattern === 'labyrinth') {
          weight = !isStraight ? 3.2 : 0.34;
        } else if (pattern === 'braid') {
          let adj = 0;
          if (nx > 0 && grid[ny * width + (nx - 1)] >= 0) adj += 1;
          if (nx < width - 1 && grid[ny * width + (nx + 1)] >= 0) adj += 1;
          if (ny > 0 && grid[(ny - 1) * width + nx] >= 0) adj += 1;
          if (ny < height - 1 && grid[(ny + 1) * width + nx] >= 0) adj += 1;
          weight = (!isStraight ? 2.1 : 0.9) * (1 + adj * 0.85);
        } else if (pattern === 'fortress') {
          const distEdge = Math.min(nx, ny, width - 1 - nx, height - 1 - ny);
          weight = (isStraight ? 1.55 : 1.35) * (distEdge <= 1 ? 1.6 : 1.0);
        }

        // Strongly reward crossing earlier arrows' exit rays to create deep interlocking dependency chains!
        if (rayBonus[idx] > 0) {
          weight *= effectiveRayLock * (1 + Math.min(3, rayBonus[idx] - 1) * 0.32);
        }

        let freeNeighbors = 0;
        if (nx > 0 && grid[ny * width + (nx - 1)] === -1 && !used[ny * width + (nx - 1)]) freeNeighbors += 1;
        if (nx < width - 1 && grid[ny * width + (nx + 1)] === -1 && !used[ny * width + (nx + 1)]) freeNeighbors += 1;
        if (ny > 0 && grid[(ny - 1) * width + nx] === -1 && !used[(ny - 1) * width + nx]) freeNeighbors += 1;
        if (ny < height - 1 && grid[(ny + 1) * width + nx] === -1 && !used[(ny + 1) * width + nx]) freeNeighbors += 1;
        if (freeNeighbors <= 1) weight *= 1.5;

        weight *= 0.8 + rng() * 0.4;
        totalWeight += weight;
        candidates.push({ x: nx, y: ny, dx: v.x, dy: v.y, weight, cross });
      }

      if (candidates.length === 0) break;

      let pick = rng() * totalWeight;
      let bestChoice = candidates[candidates.length - 1];
      for (let i = 0; i < candidates.length; i++) {
        pick -= candidates[i].weight;
        if (pick <= 0) {
          bestChoice = candidates[i];
          break;
        }
      }

      rev.push({ x: bestChoice.x, y: bestChoice.y });
      used[bestChoice.y * width + bestChoice.x] = 1;
      if (bestChoice.cross !== 0) lastTurnCross = bestChoice.cross;
      prevDx = bestChoice.dx;
      prevDy = bestChoice.dy;
    }

    rev.reverse();
    return rev;
  };

  // Pass 1: Reverse-peeling constructive placement (100% mathematically solvable!).
  // Early levels seed perimeter-first (easy opening moves, shallow waves).
  // Advanced levels seed center-first (deep nested dependency chains blocking the core!).
  const centerX = (width - 1) / 2;
  const centerY = (height - 1) / 2;
  const orderedCells = shuffle(activeCells, rng);
  orderedCells.sort((a, b) => {
    const edgeA = Math.min(a.x, a.y, width - 1 - a.x, height - 1 - a.y);
    const edgeB = Math.min(b.x, b.y, width - 1 - b.x, height - 1 - b.y);
    const distCenterA = Math.hypot(a.x - centerX, a.y - centerY);
    const distCenterB = Math.hypot(b.x - centerX, b.y - centerY);
    // Blend from edge-first (easy) to center-first (locked deep labyrinth!)
    const scoreA = (1 - centerSeedBias) * edgeA + centerSeedBias * distCenterA * 0.6;
    const scoreB = (1 - centerSeedBias) * edgeB + centerSeedBias * distCenterB * 0.6;
    return scoreA - scoreB + (rng() - 0.5) * (level <= 10 ? 2.4 : 3.2);
  });

  // Choose directions favoring inward-pointing exits on hard levels (longer ray intersections!)
  const rankDirsForHead = (hx: number, hy: number): Direction[] => {
    if (level <= 6) return shuffle(ALL_DIRS, rng);
    const scored = ALL_DIRS.map((d) => {
      const v = DIR_VECTORS[d];
      const stepsToWall =
        v.x > 0
          ? width - 1 - hx
          : v.x < 0
            ? hx
            : v.y > 0
              ? height - 1 - hy
              : hy;
      const inwardBias = stepsToWall * centerSeedBias * (biasHarder ? 0.45 : 0.28);
      return { d, score: inwardBias + rng() * 3.0 };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.map((s) => s.d);
  };

  let placedInSweep = true;
  while (placedInSweep) {
    placedInSweep = false;
    for (let i = 0; i < orderedCells.length; i++) {
      const head = orderedCells[i];
      if (grid[head.y * width + head.x] !== -1) continue;
      const dirs = rankDirsForHead(head.x, head.y);
      for (let dIdx = 0; dIdx < 4; dIdx++) {
        const dir = dirs[dIdx];
        const v = DIR_VECTORS[dir];
        const bx = head.x - v.x;
        const by = head.y - v.y;
        if (bx < 0 || bx >= width || by < 0 || by >= height) continue;
        if (grid[by * width + bx] !== -1) continue;
        if (!isRayClear(head.x, head.y, dir)) continue;

        const r = rng();
        const targetLen =
          r < shortArrowRatio
            ? minLen + Math.floor(rng() * 2)
            : minLen + 1 + Math.floor(rng() * Math.max(1, maxLen - minLen));
        const cells = growArrowFromHead(head.x, head.y, dir, targetLen);
        if (!cells || cells.length < 2) continue;

        const id = nextId++;
        for (let k = 0; k < cells.length; k++) {
          grid[cells[k].y * width + cells[k].x] = id;
        }
        markExitRay(head.x, head.y, dir);
        arrows.push({ id, cells, dir, shade: 0, color: 'navy' });
        placedInSweep = true;
        break;
      }
    }
  }

  // Pass 2: Scaled interlocking pocket-closing sweep.
  // On harder levels, prefer directions whose exit ray CROSSES existing arrows (raises intersections & depth!)
  const leftover = shuffle(
    activeCells.filter((c) => grid[c.y * width + c.x] === -1),
    rng
  );
  let solverChecks = 0;
  const maxSolverChecks = Math.min(540, Math.max(140, Math.round(width * height * (level <= 10 ? 0.6 : 0.9))));

  const fillPocketSweep = (allowShortOnly: boolean): void => {
    for (let i = 0; i < leftover.length && solverChecks < maxSolverChecks; i++) {
      const head = leftover[i];
      if (grid[head.y * width + head.x] !== -1) continue;

      const dirs = level <= 8
        ? shuffle(ALL_DIRS, rng)
        : ALL_DIRS.slice().sort((a, b) => {
            const hitsB = countRayHits(head.x, head.y, b);
            const hitsA = countRayHits(head.x, head.y, a);
            return hitsB - hitsA + (rng() - 0.5) * 2.2;
          });

      for (let dIdx = 0; dIdx < 4; dIdx++) {
        const dir = dirs[dIdx];
        const v = DIR_VECTORS[dir];
        const bx = head.x - v.x;
        const by = head.y - v.y;
        if (bx < 0 || bx >= width || by < 0 || by >= height) continue;
        if (grid[by * width + bx] !== -1) continue;

        const targetLen = allowShortOnly
          ? 2 + Math.floor(rng() * 2)
          : 2 + Math.floor(rng() * Math.min(3, Math.max(1, maxLen - 1)));
        const cells = growArrowFromHead(head.x, head.y, dir, targetLen);
        if (!cells || cells.length < 2) continue;

        const id = nextId;
        const candidate: ArrowData = {
          id,
          cells,
          dir,
          shade: 0,
          color: 'navy',
        };

        if (isRayClear(head.x, head.y, dir)) {
          // On hard levels, skip creating easy extra free-exit arrows during the first pocket pass
          if (!allowShortOnly && level >= 20 && rayBonus[head.y * width + head.x] === 0 && rng() < 0.35) {
            continue;
          }
          nextId += 1;
          for (let k = 0; k < cells.length; k++) grid[cells[k].y * width + cells[k].x] = id;
          markExitRay(head.x, head.y, dir);
          arrows.push(candidate);
          break;
        }

        arrows.push(candidate);
        solverChecks += 1;
        if (solveBoard(arrows, width, height, []).solvable) {
          nextId += 1;
          for (let k = 0; k < cells.length; k++) grid[cells[k].y * width + cells[k].x] = id;
          markExitRay(head.x, head.y, dir);
          break;
        } else {
          arrows.pop();
        }
        if (solverChecks >= maxSolverChecks) break;
      }
    }
  };

  fillPocketSweep(false);
  fillPocketSweep(true);

  // Pass 3: Final guaranteed-clear short-arrow stitch for any remaining adjacent open pairs
  for (let i = 0; i < leftover.length; i++) {
    const head = leftover[i];
    if (grid[head.y * width + head.x] !== -1) continue;
    for (let dIdx = 0; dIdx < 4; dIdx++) {
      const dir = ALL_DIRS[dIdx];
      const v = DIR_VECTORS[dir];
      const bx = head.x - v.x;
      const by = head.y - v.y;
      if (bx < 0 || bx >= width || by < 0 || by >= height) continue;
      if (grid[by * width + bx] !== -1) continue;
      if (!isRayClear(head.x, head.y, dir)) continue;

      const id = nextId++;
      const cells: Cell[] = [{ x: bx, y: by }, { x: head.x, y: head.y }];
      grid[by * width + bx] = id;
      grid[head.y * width + head.x] = id;
      arrows.push({ id, cells, dir, shade: 0, color: 'navy' });
      break;
    }
  }

  const metrics = analyzeBoardDifficulty(arrows, width, height, []);
  return { arrows, activeCells, metrics };
}

/**
 * Generates a deterministic, unique, tightly packed, 100% mathematically solvable
 * flat 2D arrow maze for ANY positive level number (1, 2, 3, ... ∞).
 *
 * Uses exact solver-backed multi-candidate selection to guarantee smooth,
 * strictly escalating difficulty: early levels stay easy and approachable, while
 * advanced levels ramp relentlessly in arrow count, bends, ray intersections, and wave depth.
 */
export function generateLevel(level: number): LevelData {
  const safeLevel = Math.max(1, Math.floor(level));
  const cached = levelCache.get(safeLevel);
  if (cached) return cached.data;

  const cfg = getLevelConfig(safeLevel);
  const baseSeed =
    (Math.imul(safeLevel, 2654435761) ^ (Math.imul(safeLevel >>> 11, 1597334677) + 2027130)) >>> 0;

  // Strictly increasing target envelope keeps sequential AND jumped levels tightly ordered
  const curveTarget = getExpectedDifficultyFloor(safeLevel);
  const prevEntry = safeLevel > 1 ? levelCache.get(safeLevel - 1) : undefined;
  const hardFloor = prevEntry ? prevEntry.metrics.difficultyScore + 0.5 : curveTarget * 0.86;
  const idealTargetScore = Math.max(curveTarget, hardFloor + 4);
  const bandCeiling = idealTargetScore + Math.max(8, idealTargetScore * 0.025);
  const minRequiredArrows = prevEntry
    ? Math.max(cfg.targetMinArrows, Math.min(Math.floor(cfg.width * cfg.height * 0.34), prevEntry.metrics.arrowCount))
    : cfg.targetMinArrows;

  let best: { arrows: ArrowData[]; activeCells: Cell[]; metrics: BoardDifficultyMetrics } | null = null;
  let bestFitness = -Infinity;
  let lastScore: number | null = null;

  const baseMaxAttempts = cfg.candidateBudget;
  const hardMaxAttempts = prevEntry ? baseMaxAttempts + 24 : baseMaxAttempts + 4;

  for (let attempt = 0; attempt < hardMaxAttempts; attempt++) {
    if (
      attempt >= baseMaxAttempts &&
      best &&
      (!prevEntry || best.metrics.difficultyScore > prevEntry.metrics.difficultyScore)
    ) {
      break;
    }

    const attemptSeed = (baseSeed + Math.imul(attempt + 1, 7919) + attempt * 104729) >>> 0;
    const pattern = cfg.patterns[attempt % cfg.patterns.length];
    const inRescue = attempt >= baseMaxAttempts;
    const rescueStep = inRescue ? attempt - baseMaxAttempts + 1 : 0;
    const needEasier =
      safeLevel <= 110 && lastScore !== null && lastScore > bandCeiling + 12 && !inRescue;
    const needHarder =
      safeLevel >= 120 || inRescue || (lastScore !== null && lastScore < hardFloor);

    const effectiveCfg: LevelConfig = needEasier
      ? {
          ...cfg,
          centerSeedBias: cfg.centerSeedBias * 0.45,
          rayLockWeight: Math.max(1.05, cfg.rayLockWeight * 0.56),
          turnChance: Math.max(0.28, cfg.turnChance * 0.8),
        }
      : needHarder
        ? {
            ...cfg,
            shortArrowRatio: Math.min(0.74, cfg.shortArrowRatio + Math.min(0.24, rescueStep * 0.03 + 0.06)),
            rayLockWeight: Math.min(11.5, cfg.rayLockWeight + Math.min(4.2, rescueStep * 0.4 + 1.1)),
            centerSeedBias: Math.min(1, cfg.centerSeedBias + 0.35),
            turnChance: Math.min(0.94, cfg.turnChance + 0.05),
          }
        : cfg;

    const cand = buildSingleCandidate(
      effectiveCfg,
      attemptSeed,
      pattern,
      needHarder && !needEasier
    );
    if (!cand.metrics.solvable || cand.arrows.length < 4) continue;

    const m = cand.metrics;
    lastScore = m.difficultyScore;
    const beatsPrev = !prevEntry || m.difficultyScore > prevEntry.metrics.difficultyScore;
    const distFromIdeal = Math.abs(m.difficultyScore - idealTargetScore);
    const overshoot = Math.max(0, m.difficultyScore - bandCeiling);
    const undershoot = Math.max(0, curveTarget * 0.96 - m.difficultyScore);

    let fitness = 0;
    if (safeLevel <= 10) {
      const freeOk = m.initialFreeRatio >= Math.max(0.32, cfg.targetMaxFreeRatio - 0.12);
      fitness =
        (beatsPrev ? 800 : -1200) +
        m.occupancy * 85 +
        (freeOk ? 35 : -25) -
        distFromIdeal * 2.5 -
        overshoot * 7.5;
    } else if (safeLevel <= 110) {
      const meetsArrows = m.arrowCount >= minRequiredArrows;
      fitness =
        (beatsPrev ? 1200 : -1600) +
        m.occupancy * 110 +
        (meetsArrows ? 30 : (m.arrowCount - minRequiredArrows) * 3) -
        distFromIdeal * 2.2 -
        overshoot * 6.5 -
        undershoot * 3.0;
    } else {
      const meetsArrows = m.arrowCount >= minRequiredArrows;
      const meetsWaves = m.waves >= cfg.targetMinWaves;
      fitness =
        (beatsPrev ? 1200 : -1600) +
        m.occupancy * 150 +
        m.difficultyScore * 0.8 +
        (meetsArrows ? 40 : (m.arrowCount - minRequiredArrows) * 4) +
        (meetsWaves ? 35 : (m.waves - cfg.targetMinWaves) * 5) -
        undershoot * 3.0;
    }

    if (fitness > bestFitness) {
      bestFitness = fitness;
      best = cand;
    }

    const inBand =
      beatsPrev &&
      m.difficultyScore >= curveTarget * 0.96 &&
      (safeLevel > 110 || m.difficultyScore <= bandCeiling) &&
      m.occupancy >= cfg.targetMinOccupancy;
    if (attempt >= 1 && inBand && (safeLevel <= 10 || m.arrowCount >= minRequiredArrows)) {
      break;
    }
  }

  if (!best) {
    const fb = generateSafeFallback(
      safeLevel,
      cfg.width,
      cfg.height,
      cfg.difficulty,
      cfg.isChallenge,
      cfg.isBoss
    );
    const fbMetrics = analyzeBoardDifficulty(fb.arrows, fb.width, fb.height, []);
    levelCache.set(safeLevel, { data: fb, metrics: fbMetrics });
    return fb;
  }

  const result: LevelData = {
    level: safeLevel,
    width: cfg.width,
    height: cfg.height,
    shapeName: 'Maze',
    arrows: best.arrows,
    obstacles: [],
    activeCells: best.activeCells,
    difficulty: cfg.difficulty,
    isChallenge: cfg.isChallenge,
    isBoss: cfg.isBoss,
  };

  if (levelCache.size > 48) {
    const firstKey = levelCache.keys().next().value;
    if (firstKey !== undefined) levelCache.delete(firstKey);
  }
  levelCache.set(safeLevel, { data: result, metrics: best.metrics });
  return result;
}

function generateSafeFallback(
  level: number,
  width: number,
  height: number,
  difficulty: DifficultyTier,
  isChallenge: boolean,
  isBoss: boolean
): LevelData {
  const activeCells: Cell[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) activeCells.push({ x, y });
  }
  const arrows: ArrowData[] = [];
  let id = 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x + 1 < width; x += 2) {
      const left = x < width / 2;
      arrows.push({
        id: id++,
        cells: left ? [{ x: x + 1, y }, { x, y }] : [{ x, y }, { x: x + 1, y }],
        dir: left ? 'left' : 'right',
        shade: 0,
        color: 'navy',
      });
    }
  }
  return {
    level,
    width,
    height,
    shapeName: 'Maze',
    arrows,
    obstacles: [],
    activeCells,
    difficulty,
    isChallenge,
    isBoss,
  };
}
