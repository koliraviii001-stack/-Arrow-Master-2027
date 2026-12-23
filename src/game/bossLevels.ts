import { solveBoard } from './levelGenerator';
import {
  ArrowColor,
  ArrowData,
  BossArchetype,
  BossLevelData,
  Cell,
  Direction,
  HazardPattern,
  MovingObstacle,
  ObstacleCell,
} from './types';

const DIR_VECTORS: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const ALL_DIRS: Direction[] = ['up', 'right', 'down', 'left'];
const JEWEL_COLORS: ArrowColor[] = ['teal', 'coral', 'violet', 'emerald'];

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

const ARCHETYPES: BossArchetype[] = ['warden', 'titan', 'sentinel', 'colossus', 'emperor'];

const BOSS_TITLES: Record<BossArchetype, string[]> = {
  warden: ['Iron Warden', 'Steel Bastion', 'Gatekeeper', 'Aegis Keeper'],
  titan: ['Solar Titan', 'Sun Forger', 'Ember Lord', 'Blaze Core'],
  sentinel: ['Prism Sentinel', 'Void Weaver', 'Arc Guardian', 'Rift Watch'],
  colossus: ['Frost Colossus', 'Glacier Guard', 'Cryo Giant', 'Rime Sovereign'],
  emperor: ['Obsidian King', 'Crown Overlord', 'Grand Monarch', 'Omega Emperor'],
};

const ATTACK_BY_ARCHETYPE: Record<BossArchetype, { pattern: HazardPattern; label: string }> = {
  warden: { pattern: 'sweep', label: 'Patrol Sweep' },
  titan: { pattern: 'surge', label: 'Surge Dash' },
  sentinel: { pattern: 'blink', label: 'Phase Pulse' },
  colossus: { pattern: 'twin_sync', label: 'Twin Crossfire' },
  emperor: { pattern: 'twin_sync', label: 'Chaos Storm' },
};

const ROMAN_TIERS = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];

const bossCache = new Map<number, BossLevelData>();

/**
 * Generates an endless stream of unique, solver-verified Legendary Boss Arenas (1, 2, 3, ... ∞).
 * Boss size, rail count, vault density, speed, attack pattern complexity, and bounties scale endlessly.
 */
export function generateBossLevel(bossNumber: number): BossLevelData {
  const num = Math.max(1, Math.floor(bossNumber));
  const cached = bossCache.get(num);
  if (cached) return cached;

  const archetype: BossArchetype =
    num % 10 === 0 ? 'emperor' : ARCHETYPES[(num - 1) % 4];
  const titles = BOSS_TITLES[archetype];
  const baseTitle = titles[Math.floor((num - 1) / 4) % titles.length];
  const tierCycle = Math.floor((num - 1) / 100);
  const bossName =
    tierCycle === 0
      ? baseTitle
      : tierCycle < ROMAN_TIERS.length
        ? `${baseTitle}${ROMAN_TIERS[tierCycle]}`
        : `${baseTitle} +${tierCycle}`;

  const attackMeta = ATTACK_BY_ARCHETYPE[archetype];
  const rng = createRng((Math.imul(num, 104729) ^ Math.imul(num >>> 8, 7919) + 9973317) >>> 0);

  // Progressive Boss arena size (9x9 -> 13x13; 14x14 on high-tier Emperor milestones)
  const size =
    archetype === 'emperor' && num >= 100
      ? 13
      : num <= 15
        ? 9
        : num <= 45
          ? 10
          : num <= 75
            ? 11
            : num <= 140
              ? 12
              : 13;
  const width = size;
  const height = size;

  // Endless rail scaling (1 -> 4 patrol rails, always strictly non-overlapping!)
  const movingCount = num <= 10 ? 1 : num <= 45 ? 2 : num <= 110 ? 3 : 4;
  const movingObstacles: MovingObstacle[] = [];
  const railReserved = new Set<string>();
  const speedScale = 0.14 + Math.min(0.28, Math.log10(num + 5) * 0.11);

  const candidateRows = shuffle(
    Array.from({ length: height - 4 }, (_, i) => i + 2).filter(
      (r) => r % 2 === 0 || r === Math.floor(height / 2)
    ),
    rng
  );
  const candidateCols = shuffle(
    Array.from({ length: width - 4 }, (_, i) => i + 2).filter(
      (c) => c % 2 === 1 || c === Math.floor(width / 2)
    ),
    rng
  );

  // Rail 1: primary horizontal sweep
  if (candidateRows.length > 0 && movingObstacles.length < movingCount) {
    const ry = num <= 12 ? Math.floor(height / 2) : candidateRows[0];
    const minX = 1;
    const maxX = width - 2;
    movingObstacles.push({
      id: 1,
      axis: 'h',
      fixed: ry,
      minPos: minX,
      maxPos: maxX,
      speed: speedScale,
      phase: rng() * Math.PI * 2,
      pattern: attackMeta.pattern,
      hazardKind: archetype === 'sentinel' ? 'pulse' : archetype === 'titan' ? 'sentry' : 'shield',
    });
    for (let x = minX; x <= maxX; x++) railReserved.add(`${x},${ry}`);
  }

  // Rail 2: vertical interceptor on clear side
  if (movingObstacles.length < movingCount && candidateCols.length > 0) {
    const cx = candidateCols[0];
    const topHalf = num % 2 === 0;
    const minY = topHalf ? 1 : Math.floor(height / 2) + 1;
    const maxY = topHalf ? Math.floor(height / 2) - 1 : height - 2;
    if (maxY - minY >= 2) {
      let overlaps = false;
      for (let y = minY; y <= maxY; y++) {
        if (railReserved.has(`${cx},${y}`)) overlaps = true;
      }
      if (!overlaps) {
        movingObstacles.push({
          id: 2,
          axis: 'v',
          fixed: cx,
          minPos: minY,
          maxPos: maxY,
          speed: Math.min(0.46, speedScale * 1.14),
          phase: attackMeta.pattern === 'twin_sync' && movingObstacles[0]
            ? movingObstacles[0].phase + Math.PI
            : rng() * Math.PI * 2,
          pattern: attackMeta.pattern,
          hazardKind: archetype === 'sentinel' ? 'pulse' : 'shield',
        });
        for (let y = minY; y <= maxY; y++) railReserved.add(`${cx},${y}`);
      }
    }
  }

  // Rail 3: secondary horizontal rail
  if (movingObstacles.length < movingCount) {
    const otherRow = candidateRows.find((r) => Math.abs(r - (movingObstacles[0]?.fixed ?? -10)) >= 2);
    if (otherRow !== undefined) {
      const minX = 2;
      const maxX = width - 3;
      let overlaps = false;
      for (let x = minX; x <= maxX; x++) {
        if (railReserved.has(`${x},${otherRow}`)) overlaps = true;
      }
      if (!overlaps && maxX - minX >= 2) {
        movingObstacles.push({
          id: 3,
          axis: 'h',
          fixed: otherRow,
          minPos: minX,
          maxPos: maxX,
          speed: Math.min(0.48, speedScale * 1.2),
          phase: rng() * Math.PI * 2,
          pattern: archetype === 'emperor' ? 'surge' : attackMeta.pattern,
          hazardKind: archetype === 'emperor' ? 'sentry' : 'pulse',
        });
        for (let x = minX; x <= maxX; x++) railReserved.add(`${x},${otherRow}`);
      }
    }
  }

  // Rail 4: opposing vertical rail for high-tier bosses (111+)
  if (movingObstacles.length < movingCount) {
    const otherCol = candidateCols.find((c) => Math.abs(c - (movingObstacles[1]?.fixed ?? -10)) >= 2);
    if (otherCol !== undefined) {
      const minY = 2;
      const maxY = height - 3;
      let overlaps = false;
      for (let y = minY; y <= maxY; y++) {
        if (railReserved.has(`${otherCol},${y}`)) overlaps = true;
      }
      if (!overlaps && maxY - minY >= 2) {
        movingObstacles.push({
          id: 4,
          axis: 'v',
          fixed: otherCol,
          minPos: minY,
          maxPos: maxY,
          speed: Math.min(0.5, speedScale * 1.24),
          phase: rng() * Math.PI * 2,
          pattern: 'blink',
          hazardKind: 'pulse',
        });
        for (let y = minY; y <= maxY; y++) railReserved.add(`${otherCol},${y}`);
      }
    }
  }

  // Active grid cells (-4 reserves open rail corridor for moving attacks)
  const activeCells: Cell[] = [];
  const grid = new Int32Array(width * height).fill(-1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      activeCells.push({ x, y });
      if (railReserved.has(`${x},${y}`)) {
        grid[y * width + x] = -4;
      }
    }
  }

  // Scaling vault pillars (2 -> 6)
  const obstacles: ObstacleCell[] = [];
  const targetVaults = num <= 20 ? 2 : num <= 55 ? 3 : num <= 100 ? 4 : num <= 180 ? 5 : 6;
  const vaultCandidates = shuffle(
    activeCells.filter(
      (c) =>
        c.x > 0 &&
        c.x < width - 1 &&
        c.y > 0 &&
        c.y < height - 1 &&
        grid[c.y * width + c.x] === -1
    ),
    rng
  );
  const chosenVaults = new Set<string>();
  for (const c of vaultCandidates) {
    if (obstacles.length >= targetVaults) break;
    const key = `${c.x},${c.y}`;
    if (chosenVaults.has(key)) continue;
    let adj = false;
    for (const d of ALL_DIRS) {
      const v = DIR_VECTORS[d];
      if (
        chosenVaults.has(`${c.x + v.x},${c.y + v.y}`) ||
        railReserved.has(`${c.x + v.x},${c.y + v.y}`)
      ) {
        adj = true;
      }
    }
    if (adj) continue;
    chosenVaults.add(key);
    obstacles.push({ x: c.x, y: c.y, kind: 'vault' });
    grid[c.y * width + c.x] = -3;
  }

  const isRayClear = (hx: number, hy: number, dir: Direction): boolean => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    let cx = hx + dx;
    let cy = hy + dy;
    while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
      const val = grid[cy * width + cx];
      if (val >= 0 || val === -3) return false;
      cx += dx;
      cy += dy;
    }
    return true;
  };

  const isOnOwnRay = (hx: number, hy: number, dir: Direction, tx: number, ty: number): boolean => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    return dx !== 0 ? ty === hy && (tx - hx) * dx > 0 : tx === hx && (ty - hy) * dy > 0;
  };

  const growArrowFromHead = (hx: number, hy: number, dir: Direction, targetLen: number): Cell[] | null => {
    const { x: dx, y: dy } = DIR_VECTORS[dir];
    const bx = hx - dx;
    const by = hy - dy;
    if (bx < 0 || bx >= width || by < 0 || by >= height) return null;
    if (grid[by * width + bx] !== -1) return null;

    const rev: Cell[] = [{ x: hx, y: hy }, { x: bx, y: by }];
    const used = new Set<number>([hy * width + hx, by * width + bx]);
    let prevDx = -dx;
    let prevDy = -dy;

    while (rev.length < targetLen) {
      const cur = rev[rev.length - 1];
      const opts: Array<{ x: number; y: number; dx: number; dy: number; w: number }> = [];
      for (const d of ALL_DIRS) {
        const v = DIR_VECTORS[d];
        const nx = cur.x + v.x;
        const ny = cur.y + v.y;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const idx = ny * width + nx;
        if (grid[idx] !== -1 || used.has(idx)) continue;
        if (isOnOwnRay(hx, hy, dir, nx, ny)) continue;
        const straight = v.x === prevDx && v.y === prevDy;
        opts.push({
          x: nx,
          y: ny,
          dx: v.x,
          dy: v.y,
          w: (straight ? 0.65 : 1.48) * (0.75 + rng() * 0.5),
        });
      }
      if (opts.length === 0) break;
      let total = 0;
      for (const o of opts) total += o.w;
      let pick = rng() * total;
      let chosen = opts[opts.length - 1];
      for (const o of opts) {
        pick -= o.w;
        if (pick <= 0) {
          chosen = o;
          break;
        }
      }
      rev.push({ x: chosen.x, y: chosen.y });
      used.add(chosen.y * width + chosen.x);
      prevDx = chosen.dx;
      prevDy = chosen.dy;
    }
    rev.reverse();
    return rev;
  };

  const arrows: ArrowData[] = [];
  let nextId = 1;
  const maxLen = num <= 25 ? 5 : num <= 70 ? 6 : num <= 140 ? 7 : 8;

  const order = shuffle(
    activeCells.filter((c) => grid[c.y * width + c.x] === -1),
    rng
  );

  let progress = true;
  while (progress) {
    progress = false;
    for (const head of order) {
      if (grid[head.y * width + head.x] !== -1) continue;
      const dirs = shuffle(ALL_DIRS, rng);
      for (const dir of dirs) {
        const v = DIR_VECTORS[dir];
        const bx = head.x - v.x;
        const by = head.y - v.y;
        if (bx < 0 || bx >= width || by < 0 || by >= height) continue;
        if (grid[by * width + bx] !== -1) continue;
        if (!isRayClear(head.x, head.y, dir)) continue;

        const targetLen = 2 + Math.floor(rng() * (maxLen - 1));
        const cells = growArrowFromHead(head.x, head.y, dir, targetLen);
        if (!cells || cells.length < 2) continue;

        const id = nextId++;
        for (const c of cells) grid[c.y * width + c.x] = id;
        arrows.push({
          id,
          cells,
          dir,
          shade: ((id + Math.floor(rng() * 3)) % 3) as 0 | 1 | 2,
          color: 'navy',
        });
        progress = true;
        break;
      }
      if (progress) break;
    }
  }

  // Pass 2: Density fill verified solvable
  const fillCandidates = shuffle(
    activeCells.filter((c) => grid[c.y * width + c.x] === -1),
    rng
  );
  for (const head of fillCandidates) {
    if (grid[head.y * width + head.x] !== -1) continue;
    for (const dir of shuffle(ALL_DIRS, rng)) {
      const v = DIR_VECTORS[dir];
      const bx = head.x - v.x;
      const by = head.y - v.y;
      if (bx < 0 || bx >= width || by < 0 || by >= height) continue;
      if (grid[by * width + bx] !== -1) continue;

      const cells = growArrowFromHead(head.x, head.y, dir, 2 + Math.floor(rng() * 3));
      if (!cells || cells.length < 2) continue;

      const id = nextId;
      const cand: ArrowData = { id, cells, dir, shade: (id % 3) as 0 | 1 | 2, color: 'navy' };
      arrows.push(cand);
      if (solveBoard(arrows, width, height, obstacles).solvable) {
        nextId += 1;
        for (const c of cells) grid[c.y * width + c.x] = id;
        break;
      } else {
        arrows.pop();
      }
    }
  }

  const indices = shuffle(arrows.map((_, i) => i), rng);
  const goldCount = Math.min(6, Math.max(3, Math.floor(arrows.length / 5)));
  for (let i = 0; i < goldCount && i < indices.length; i++) {
    arrows[indices[i]].color = 'gold';
    arrows[indices[i]].coinValue = num % 10 === 0 ? 90 : 60;
  }

  const jewelCount = Math.floor(arrows.length * 0.62);
  for (let i = goldCount; i < goldCount + jewelCount && i < indices.length; i++) {
    arrows[indices[i]].color = JEWEL_COLORS[(i + num) % JEWEL_COLORS.length];
  }

  const coinBounty = Math.min(1800, 200 + Math.floor((num - 1) / 5) * 25 + (num % 10 === 0 ? 250 : 0));
  const hintBounty = num % 10 === 0 ? 3 : 2;
  const unlockAfterNormalLevel = Math.max(0, Math.floor((num - 1) / 5) * 100);
  const secPerArrow = Math.max(1.85, 3.2 - Math.log10(num + 5) * 0.55);
  const timeLimitSec =
    num >= 5
      ? Math.max(32, Math.min(165, Math.round(arrows.length * secPerArrow + movingObstacles.length * 10)))
      : undefined;

  const result: BossLevelData = {
    level: num,
    bossNumber: num,
    bossName,
    archetype,
    attackPattern: attackMeta.pattern,
    attackLabel: attackMeta.label,
    width,
    height,
    shapeName: 'Boss Arena',
    arrows,
    obstacles,
    movingObstacles,
    activeCells,
    difficulty: num > 100 ? 'Infinite' : 'Legendary',
    isChallenge: true,
    isBoss: true,
    challengeLabel: bossName,
    coinBounty,
    hintBounty,
    unlockAfterNormalLevel,
    timeLimitSec,
  };

  if (bossCache.size > 36) {
    const firstKey = bossCache.keys().next().value;
    if (firstKey !== undefined) bossCache.delete(firstKey);
  }
  bossCache.set(num, result);
  return result;
}

/**
 * Computes exact continuous position (x, y) in grid coordinates for a moving obstacle/trap
 * at elapsed time `tSeconds`, supporting sweep, surge, blink, and twin_sync attack patterns.
 */
export function getMovingObstaclePos(
  obs: MovingObstacle,
  tSeconds: number,
  speedMultiplier = 1
): Cell {
  const angle = tSeconds * obs.speed * speedMultiplier * Math.PI * 2 + obs.phase;
  const pattern = obs.pattern ?? 'sweep';
  let wave = 0.5 + 0.5 * Math.sin(angle);

  if (pattern === 'surge') {
    // Fast lunge across the center, brief readable pause near edges
    const s = Math.sin(angle);
    wave = 0.5 + 0.5 * Math.sign(s) * Math.pow(Math.abs(s), 0.52);
  } else if (pattern === 'twin_sync') {
    // Crisp triangular/sinusoidal harmonic crossfire
    wave = 0.5 + 0.5 * Math.sin(angle + 0.25 * Math.sin(angle * 2));
  } else if (pattern === 'blink') {
    // Stepped phase-shift glide between anchor lanes
    const s = 0.5 + 0.5 * Math.sin(angle);
    wave = Math.round(s * 6) / 6;
  }

  const along = obs.minPos + (obs.maxPos - obs.minPos) * wave;
  return obs.axis === 'h'
    ? { x: along, y: obs.fixed }
    : { x: obs.fixed, y: along };
}

/**
 * For 'blink' / 'pulse' traps, returns whether the trap is currently armed/solid (always fair
 * with a clear rhythmic open window!). Non-blink hazards are always active.
 */
export function isMovingObstacleActive(
  obs: MovingObstacle,
  tSeconds: number,
  speedMultiplier = 1
): boolean {
  if (obs.pattern !== 'blink') return true;
  const cycle = Math.sin(tSeconds * obs.speed * speedMultiplier * Math.PI * 2.4 + obs.phase);
  // Active ~68% of the time, clearly telegraphed open phase ~32% of the time
  return cycle > -0.35;
}
