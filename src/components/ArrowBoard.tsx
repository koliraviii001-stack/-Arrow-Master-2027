import { useEffect, useRef } from 'react';
import { getMovingObstaclePos, isMovingObstacleActive } from '../game/bossLevels';
import { buildObstacleMap, buildOccupancy, findBlocker, getDirVector } from '../game/levelGenerator';
import {
  ArrowData,
  Cell,
  Direction,
  LevelData,
  MovingObstacle,
  ObstacleKind,
} from '../game/types';

interface ArrowBoardProps {
  levelData: LevelData;
  movingObstacles?: MovingObstacle[];
  hazardSpeedMultiplier?: number;
  resetSignal: number;
  paused: boolean;
  locked: boolean;
  hintArrowId: number | null;
  showGuide: boolean;
  zoom: number;
  onRemainingChange: (count: number) => void;
  onArrowExit: (arrow: ArrowData, comboValue: number) => void;
  onArrowBlocked: (arrow: ArrowData, isObstacle: boolean, obstacleKind?: ObstacleKind | 'moving') => void;
  onBoardCleared: () => void;
  onFirstInteract: () => void;
  onZoomChange?: (zoom: number) => void;
}

interface ExitingAnim {
  arrow: ArrowData;
  elapsed: number;
  advance: number;
  maxAdvance: number;
}

interface BlockedAnim {
  arrowId: number;
  blockerId: number;
  blockerCell: Cell;
  maxLunge: number;
  elapsed: number;
  duration: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'rect' | 'ring';
  rot: number;
  vrot: number;
}

interface Point {
  x: number;
  y: number;
}

// Flat 2D architectural dark navy blue arrow colors on crisp pure white
const COLOR_ARROW = '#0A1F44';
const COLOR_ARROW_HOVER = '#1D4ED8';
const COLOR_HINT = '#2563EB';
const COLOR_BLOCKED = '#DC2626';
const COLOR_BLOCKER_WARN = '#D97706';
const CONFETTI_COLORS = ['#0A1F44', '#1E40AF', '#2563EB', '#60A5FA', '#93C5FD'];

function buildPointList(cells: Cell[], originX: number, originY: number, cellSize: number): Point[] {
  return cells.map((c) => ({
    x: originX + (c.x + 0.5) * cellSize,
    y: originY + (c.y + 0.5) * cellSize,
  }));
}

function getShiftedArrowPath(
  arrow: ArrowData,
  advanceUnits: number
): { points: Cell[]; headAngle: number } {
  const dirVec = getDirVector(arrow.dir);
  const headAngle = Math.atan2(dirVec.y, dirVec.x);
  const base = arrow.cells;
  const origLen = base.length - 1;

  const extDist = Math.max(0, advanceUnits) + 1;
  const head = base[base.length - 1];
  const ext: Cell[] = [
    ...base,
    { x: head.x + dirVec.x * extDist, y: head.y + dirVec.y * extDist },
  ];

  const cum: number[] = [0];
  for (let i = 1; i < ext.length; i++) {
    const dx = ext[i].x - ext[i - 1].x;
    const dy = ext[i].y - ext[i - 1].y;
    cum.push(cum[i - 1] + Math.hypot(dx, dy));
  }

  const startDist = Math.max(0, advanceUnits);
  const endDist = startDist + origLen;

  const sampleAt = (dist: number): Cell => {
    const clamped = Math.max(0, Math.min(cum[cum.length - 1], dist));
    for (let i = 1; i < cum.length; i++) {
      if (clamped <= cum[i] || i === cum.length - 1) {
        const segLen = cum[i] - cum[i - 1] || 1;
        const t = (clamped - cum[i - 1]) / segLen;
        return {
          x: ext[i - 1].x + (ext[i].x - ext[i - 1].x) * t,
          y: ext[i - 1].y + (ext[i].y - ext[i - 1].y) * t,
        };
      }
    }
    return ext[ext.length - 1];
  };

  const pts: Cell[] = [sampleAt(startDist)];
  for (let i = 0; i < ext.length; i++) {
    if (cum[i] > startDist + 1e-4 && cum[i] < endDist - 1e-4) {
      pts.push(ext[i]);
    }
  }
  pts.push(sampleAt(endDist));

  return { points: pts, headAngle };
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function traceRoundedPolyline(ctx: CanvasRenderingContext2D, pts: Point[], radius: number): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(radius, d1 * 0.48, d2 * 0.48);
    if (r > 0.4) {
      ctx.arcTo(curr.x, curr.y, next.x, next.y, r);
    } else {
      ctx.lineTo(curr.x, curr.y);
    }
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}

/** Crisp flat sharp triangular arrowhead centered near the arrow tip. */
function drawSharpArrowHead(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  angle: number,
  headLen: number,
  headHalfW: number
): void {
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(headLen * 0.62, 0);
  ctx.lineTo(-headLen * 0.48, -headHalfW);
  ctx.lineTo(-headLen * 0.2, 0);
  ctx.lineTo(-headLen * 0.48, headHalfW);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function dirToAngle(dir: Direction): number {
  switch (dir) {
    case 'right': return 0;
    case 'down': return Math.PI / 2;
    case 'left': return Math.PI;
    case 'up': return -Math.PI / 2;
  }
}

export function ArrowBoard({
  levelData,
  movingObstacles = [],
  hazardSpeedMultiplier = 1,
  resetSignal,
  paused,
  locked,
  hintArrowId,
  showGuide,
  zoom,
  onRemainingChange,
  onArrowExit,
  onArrowBlocked,
  onBoardCleared,
  onFirstInteract,
  onZoomChange,
}: ArrowBoardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    levelData,
    movingObstacles,
    hazardSpeedMultiplier,
    paused,
    locked,
    hintArrowId,
    showGuide,
    zoom,
    onRemainingChange,
    onArrowExit,
    onArrowBlocked,
    onBoardCleared,
    onFirstInteract,
    onZoomChange,
  });
  propsRef.current = {
    levelData,
    movingObstacles,
    hazardSpeedMultiplier,
    paused,
    locked,
    hintArrowId,
    showGuide,
    zoom,
    onRemainingChange,
    onArrowExit,
    onArrowBlocked,
    onBoardCleared,
    onFirstInteract,
    onZoomChange,
  };

  const stateRef = useRef<{
    activeArrows: ArrowData[];
    exiting: ExitingAnim[];
    blocked: BlockedAnim | null;
    blockerHighlightTimer: number;
    blockerHighlightId: number | null;
    particles: Particle[];
    hoveredId: number | null;
    spawnElapsed: number;
    combo: number;
    clearedFired: boolean;
    localZoom: number;
    layout: {
      width: number;
      height: number;
      originX: number;
      originY: number;
      cellSize: number;
      dpr: number;
    };
    pan: { x: number; y: number };
    pointers: Map<number, { x: number; y: number }>;
    pinchStart: { dist: number; zoom: number } | null;
    pointerDown: {
      id: number;
      x: number;
      y: number;
      startPanX: number;
      startPanY: number;
      dragging: boolean;
    } | null;
  }>({
    activeArrows: [],
    exiting: [],
    blocked: null,
    blockerHighlightTimer: 0,
    blockerHighlightId: null,
    particles: [],
    hoveredId: null,
    spawnElapsed: 0,
    combo: 0,
    clearedFired: false,
    localZoom: 1,
    layout: { width: 320, height: 320, originX: 0, originY: 0, cellSize: 20, dpr: 1 },
    pan: { x: 0, y: 0 },
    pointers: new Map(),
    pinchStart: null,
    pointerDown: null,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.activeArrows = levelData.arrows.map((a) => ({
      ...a,
      cells: a.cells.map((c) => ({ ...c })),
    }));
    s.exiting = [];
    s.blocked = null;
    s.blockerHighlightTimer = 0;
    s.blockerHighlightId = null;
    s.particles = [];
    s.hoveredId = null;
    s.spawnElapsed = 0;
    s.combo = 0;
    s.clearedFired = false;
    s.localZoom = 1;
    s.pan = { x: 0, y: 0 };
    s.pointers.clear();
    s.pinchStart = null;
    s.pointerDown = null;
    propsRef.current.onRemainingChange(s.activeArrows.length);
  }, [levelData, resetSignal]);

  useEffect(() => {
    stateRef.current.localZoom = zoom;
    if (zoom <= 1.01) {
      stateRef.current.pan = { x: 0, y: 0 };
    }
  }, [zoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const updateLayout = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }

      const lvl = propsRef.current.levelData;
      // Minimal breathing margin so the dense arrow maze fills almost the entire white viewport
      const padX = w < 480 ? 8 : 16;
      const padY = h < 480 ? 6 : 12;
      const availW = Math.max(120, w - padX * 2);
      const availH = Math.max(120, h - padY * 2);

      const baseCell = Math.min(availW / lvl.width, availH / lvl.height);
      const s = stateRef.current;
      const effectiveZoom = Math.max(1, Math.min(3.6, s.localZoom));
      const cellSize = baseCell * effectiveZoom;
      const boardW = lvl.width * cellSize;
      const boardH = lvl.height * cellSize;

      const maxPanX = Math.max(0, (boardW - availW * 0.4) / 2);
      const maxPanY = Math.max(0, (boardH - availH * 0.4) / 2);
      s.pan.x = Math.max(-maxPanX, Math.min(maxPanX, s.pan.x));
      s.pan.y = Math.max(-maxPanY, Math.min(maxPanY, s.pan.y));

      const originX = (w - boardW) / 2 + s.pan.x;
      const originY = (h - boardH) / 2 + s.pan.y;

      s.layout = { width: w, height: h, originX, originY, cellSize, dpr };
    };

    const drawFlatArrow = (
      pts: Point[],
      headAngle: number,
      cellSize: number,
      options: {
        isHovered: boolean;
        isHint: boolean;
        isBlockerWarning: boolean;
        isBlockedShake: boolean;
        hintPulse: number;
        alpha: number;
      }
    ) => {
      if (pts.length < 2) return;

      // Thin, crisp flat 2D dark-navy line with small sharp arrowhead (scales cleanly up to 28x38)
      const strokeW = Math.max(1.35, Math.min(4.8, cellSize * 0.165));
      const headLen = Math.max(4.6, Math.min(14.5, cellSize * 0.37));
      const headHalfW = Math.max(2.6, Math.min(8.6, cellSize * 0.22));
      const cornerR = Math.max(1.8, cellSize * 0.22);

      const tipRaw = pts[pts.length - 1];
      const ux = Math.cos(headAngle);
      const uy = Math.sin(headAngle);
      const lastPrev = pts[pts.length - 2];
      const segLen = Math.hypot(tipRaw.x - lastPrev.x, tipRaw.y - lastPrev.y);

      const shaftPts = pts.slice();
      const pullback = Math.min(headLen * 0.3, Math.max(0, segLen - 1.5));
      shaftPts[shaftPts.length - 1] = {
        x: tipRaw.x - ux * pullback,
        y: tipRaw.y - uy * pullback,
      };
      const headCenterX = tipRaw.x - ux * (headLen * 0.08);
      const headCenterY = tipRaw.y - uy * (headLen * 0.08);

      const color = options.isBlockedShake
        ? COLOR_BLOCKED
        : options.isBlockerWarning
          ? COLOR_BLOCKER_WARN
          : options.isHint
            ? COLOR_HINT
            : options.isHovered
              ? COLOR_ARROW_HOVER
              : COLOR_ARROW;

      ctx.save();
      ctx.globalAlpha = options.alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Subtle flat halo strictly for Hint or Warning state (never 3D shadow!)
      if (options.isHint) {
        ctx.strokeStyle = `rgba(37, 99, 235, ${0.16 + options.hintPulse * 0.14})`;
        ctx.lineWidth = strokeW + 7 + options.hintPulse * 3;
        traceRoundedPolyline(ctx, shaftPts, cornerR);
        ctx.stroke();
      } else if (options.isBlockedShake) {
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.2)';
        ctx.lineWidth = strokeW + 6;
        traceRoundedPolyline(ctx, shaftPts, cornerR);
        ctx.stroke();
      } else if (options.isBlockerWarning) {
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.2)';
        ctx.lineWidth = strokeW + 6;
        traceRoundedPolyline(ctx, shaftPts, cornerR);
        ctx.stroke();
      }

      // Main crisp flat 2D line stroke
      ctx.strokeStyle = color;
      ctx.lineWidth = options.isHint || options.isBlockedShake ? strokeW + 0.6 : strokeW;
      traceRoundedPolyline(ctx, shaftPts, cornerR);
      ctx.stroke();

      // Small sharp triangular arrowhead
      ctx.fillStyle = color;
      drawSharpArrowHead(ctx, headCenterX, headCenterY, headAngle, headLen, headHalfW);

      ctx.restore();
    };

    const spawnBlockRing = (x: number, y: number) => {
      stateRef.current.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 5,
        life: 0,
        maxLife: 0.36,
        color: COLOR_BLOCKED,
        shape: 'ring',
        rot: 0,
        vrot: 0,
      });
    };

    const spawnVictoryConfetti = () => {
      const s = stateRef.current;
      const { width, height } = s.layout;
      for (let i = 0; i < 64; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
        const speed = 220 + Math.random() * 340;
        s.particles.push({
          x: width * 0.5 + (Math.random() - 0.5) * width * 0.36,
          y: height * 0.6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 4.5,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.7,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          shape: 'rect',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
        });
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      updateLayout();
      const s = stateRef.current;
      const { width, height, originX, originY, cellSize, dpr } = s.layout;
      const lvl = propsRef.current.levelData;

      if (!propsRef.current.paused) {
        s.spawnElapsed += dt;
        if (s.blockerHighlightTimer > 0) {
          s.blockerHighlightTimer = Math.max(0, s.blockerHighlightTimer - dt);
          if (s.blockerHighlightTimer === 0) s.blockerHighlightId = null;
        }

        for (let i = s.exiting.length - 1; i >= 0; i--) {
          const ex = s.exiting[i];
          ex.elapsed += dt;
          const speed = 20 + ex.elapsed * 52;
          ex.advance += speed * dt;
          if (ex.advance >= ex.maxAdvance) {
            s.exiting.splice(i, 1);
          }
        }

        if (s.activeArrows.length === 0 && s.exiting.length === 0 && !s.clearedFired) {
          s.clearedFired = true;
          spawnVictoryConfetti();
          propsRef.current.onBoardCleared();
        }

        if (s.blocked) {
          s.blocked.elapsed += dt;
          if (s.blocked.elapsed >= s.blocked.duration) {
            s.blocked = null;
          }
        }

        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.life += dt;
          if (pt.life >= pt.maxLife) {
            s.particles.splice(i, 1);
            continue;
          }
          if (pt.shape === 'ring') {
            pt.size += dt * Math.max(60, cellSize * 2.4);
          } else {
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vy += 490 * dt;
            pt.vx *= 0.99;
            pt.rot += pt.vrot * dt;
          }
        }
      }

      // Crisp pure white background — NO square box, NO border, NO gray fill!
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      // Optional faint guide lines when player toggles Lines ON
      if (propsRef.current.showGuide) {
        ctx.save();
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(30, 86, 160, 0.22)';
        for (const arrow of s.activeArrows) {
          const head = arrow.cells[arrow.cells.length - 1];
          const v = getDirVector(arrow.dir);
          const sx = originX + (head.x + 0.5 + v.x * 0.25) * cellSize;
          const sy = originY + (head.y + 0.5 + v.y * 0.25) * cellSize;
          const edgeX = originX + (head.x + 0.5 + v.x * Math.max(lvl.width, lvl.height)) * cellSize;
          const edgeY = originY + (head.y + 0.5 + v.y * Math.max(lvl.width, lvl.height)) * cellSize;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(edgeX, edgeY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Subtle micro-dots strictly on empty grid intersections once arrows begin clearing
      // (keeps spatial orientation clean without ever looking like a boxed grid)
      if (s.activeArrows.length < lvl.arrows.length) {
        ctx.fillStyle = 'rgba(10, 31, 68, 0.08)';
        const dotR = Math.max(0.9, Math.min(1.5, cellSize * 0.04));
        const occ = buildOccupancy(s.activeArrows);
        for (const c of lvl.activeCells) {
          if (occ.has(`${c.x},${c.y}`)) continue;
          ctx.beginPath();
          ctx.arc(originX + (c.x + 0.5) * cellSize, originY + (c.y + 0.5) * cellSize, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw optional flat moving barriers if a level ever includes them
      const movingList = propsRef.current.movingObstacles;
      const speedMult = propsRef.current.hazardSpeedMultiplier;
      if (movingList.length > 0) {
        const tSec = s.spawnElapsed;
        for (const mo of movingList) {
          const pos = getMovingObstaclePos(mo, tSec, speedMult);
          const active = isMovingObstacleActive(mo, tSec, speedMult);
          const sx = originX + ((mo.axis === 'h' ? mo.minPos : mo.fixed) + 0.5) * cellSize;
          const sy = originY + ((mo.axis === 'h' ? mo.fixed : mo.minPos) + 0.5) * cellSize;
          const ex = originX + ((mo.axis === 'h' ? mo.maxPos : mo.fixed) + 0.5) * cellSize;
          const ey = originY + ((mo.axis === 'h' ? mo.fixed : mo.maxPos) + 0.5) * cellSize;

          ctx.save();
          ctx.strokeStyle = 'rgba(10, 31, 68, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.globalAlpha = active ? 1 : 0.3;
          ctx.fillStyle = '#0A1F44';
          const sz = cellSize * 0.56;
          ctx.beginPath();
          ctx.roundRect(
            originX + (pos.x + 0.5) * cellSize - sz / 2,
            originY + (pos.y + 0.5) * cellSize - sz / 2,
            sz,
            sz,
            3
          );
          ctx.fill();
          ctx.restore();
        }
      }

      const hintPulse = 0.5 + 0.5 * Math.sin(now * 0.007);
      const fadeIn = Math.min(1, s.spawnElapsed / 0.18);

      // Draw all tightly packed flat 2D dark-navy maze arrows
      for (let idx = 0; idx < s.activeArrows.length; idx++) {
        const arrow = s.activeArrows[idx];
        const isBlockedThis = s.blocked !== null && s.blocked.arrowId === arrow.id;
        const isBlockerWarn = s.blockerHighlightId === arrow.id && s.blockerHighlightTimer > 0;
        const isHint = propsRef.current.hintArrowId === arrow.id;
        const isHovered = s.hoveredId === arrow.id && !propsRef.current.locked;

        let advance = 0;
        let shakeOffsetX = 0;
        let shakeOffsetY = 0;

        if (isBlockedThis && s.blocked) {
          const p = s.blocked.elapsed / s.blocked.duration;
          if (p < 0.28) {
            const lp = p / 0.28;
            advance = s.blocked.maxLunge * (1 - Math.pow(1 - lp, 2));
          } else {
            const rp = (p - 0.28) / 0.72;
            advance = s.blocked.maxLunge * Math.max(0, 1 - rp * 2.2);
            const v = getDirVector(arrow.dir);
            const perp = Math.sin(rp * Math.PI * 6) * (1 - rp) * Math.min(3.5, cellSize * 0.14);
            shakeOffsetX = -v.y * perp;
            shakeOffsetY = v.x * perp;
          }
        }

        const shifted = advance > 0.001
          ? getShiftedArrowPath(arrow, advance)
          : { points: arrow.cells, headAngle: dirToAngle(arrow.dir) };

        const pts = shifted.points.map((c) => ({
          x: originX + (c.x + 0.5) * cellSize + shakeOffsetX,
          y: originY + (c.y + 0.5) * cellSize + shakeOffsetY,
        }));

        drawFlatArrow(pts, shifted.headAngle, cellSize, {
          isHovered,
          isHint,
          isBlockerWarning: isBlockerWarn,
          isBlockedShake: isBlockedThis,
          hintPulse,
          alpha: fadeIn,
        });

        if (isHint) {
          const head = pts[pts.length - 1];
          const v = getDirVector(arrow.dir);
          const flow = (now * 0.0028) % 1;
          ctx.save();
          ctx.strokeStyle = COLOR_HINT;
          ctx.lineWidth = Math.max(1.6, cellSize * 0.075);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let k = 0; k < 3; k++) {
            const dist = cellSize * (0.48 + (k + flow) * 0.42);
            ctx.globalAlpha = Math.max(0, 1 - (k + flow) / 3) * 0.85;
            ctx.save();
            ctx.translate(head.x + v.x * dist, head.y + v.y * dist);
            ctx.rotate(shifted.headAngle);
            ctx.beginPath();
            ctx.moveTo(-cellSize * 0.12, -cellSize * 0.14);
            ctx.lineTo(cellSize * 0.06, 0);
            ctx.lineTo(-cellSize * 0.12, cellSize * 0.14);
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        }
      }

      // Draw smooth exiting arrows
      for (const ex of s.exiting) {
        const shifted = getShiftedArrowPath(ex.arrow, ex.advance);
        const pts = shifted.points.map((c) => ({
          x: originX + (c.x + 0.5) * cellSize,
          y: originY + (c.y + 0.5) * cellSize,
        }));
        const fadeOut = ex.advance > ex.maxAdvance - 2.5
          ? Math.max(0, (ex.maxAdvance - ex.advance) / 2.5)
          : 1;
        drawFlatArrow(pts, shifted.headAngle, cellSize, {
          isHovered: false,
          isHint: false,
          isBlockerWarning: false,
          isBlockedShake: false,
          hintPulse: 0,
          alpha: fadeOut,
        });
      }

      // Draw subtle impact ring & crisp victory confetti
      for (const pt of s.particles) {
        const progress = pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        if (pt.shape === 'ring') {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = Math.max(1.2, 2.5 * (1 - progress));
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          ctx.fillRect(-pt.size / 2, -pt.size * 0.28, pt.size, pt.size * 0.56);
        }
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(frame);
    };

    const pickArrowAt = (clientX: number, clientY: number): ArrowData | null => {
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const s = stateRef.current;
      const { originX, originY, cellSize } = s.layout;
      // Generous closest-match radius scaled to dense grid spacing for effortless mobile tapping
      const hitRadius = Math.max(cellSize * 0.58, 13);

      let closest: ArrowData | null = null;
      let closestDist = hitRadius;

      for (const arrow of s.activeArrows) {
        const pts = buildPointList(arrow.cells, originX, originY, cellSize);
        let dMin = Infinity;
        for (let i = 0; i < pts.length - 1; i++) {
          const d = distToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
          if (d < dMin) dMin = d;
        }
        const head = pts[pts.length - 1];
        const v = getDirVector(arrow.dir);
        const tipDist = Math.hypot(
          px - (head.x + v.x * cellSize * 0.14),
          py - (head.y + v.y * cellSize * 0.14)
        );
        dMin = Math.min(dMin, tipDist * 0.88);

        if (dMin < closestDist) {
          closestDist = dMin;
          closest = arrow;
        }
      }

      return closest;
    };

    const handleTapArrow = (clientX: number, clientY: number) => {
      if (propsRef.current.paused || propsRef.current.locked) return;
      const s = stateRef.current;
      if (s.blocked !== null) return;

      const arrow = pickArrowAt(clientX, clientY);
      if (!arrow) return;

      propsRef.current.onFirstInteract();

      const lvl = propsRef.current.levelData;
      const occupancy = buildOccupancy(s.activeArrows);
      const obstacleMap = buildObstacleMap(lvl.obstacles);
      let blocker = findBlocker(arrow, occupancy, obstacleMap, lvl.width, lvl.height);
      let hitMovingShield = false;

      const movingList = propsRef.current.movingObstacles;
      const speedMult = propsRef.current.hazardSpeedMultiplier;
      if (movingList.length > 0) {
        const head = arrow.cells[arrow.cells.length - 1];
        const v = getDirVector(arrow.dir);
        let bestMovingSteps = blocker ? blocker.steps : Infinity;
        let bestMovingCell: Cell | null = null;

        for (const mo of movingList) {
          if (!isMovingObstacleActive(mo, s.spawnElapsed, speedMult)) continue;
          const pos = getMovingObstaclePos(mo, s.spawnElapsed, speedMult);
          const distAlong = v.x !== 0 ? (pos.x - head.x) * v.x : (pos.y - head.y) * v.y;
          const perpDist = v.x !== 0 ? Math.abs(pos.y - head.y) : Math.abs(pos.x - head.x);
          if (distAlong > 0.25 && perpDist < 0.6 && distAlong < bestMovingSteps) {
            bestMovingSteps = distAlong;
            bestMovingCell = { x: pos.x, y: pos.y };
          }
        }
        if (bestMovingCell) {
          hitMovingShield = true;
          blocker = {
            blockerId: -998,
            isObstacle: true,
            obstacleKind: 'vault',
            steps: Math.max(0.55, bestMovingSteps),
            cell: bestMovingCell,
          };
        }
      }

      if (blocker) {
        const { originX, originY, cellSize } = s.layout;
        s.combo = 0;
        s.blocked = {
          arrowId: arrow.id,
          blockerId: blocker.blockerId,
          blockerCell: blocker.cell,
          maxLunge: Math.max(0.22, blocker.steps - 0.34),
          elapsed: 0,
          duration: 0.46,
        };
        s.blockerHighlightId = !hitMovingShield && !blocker.isObstacle ? blocker.blockerId : null;
        s.blockerHighlightTimer = s.blockerHighlightId !== null ? 1.2 : 0;
        spawnBlockRing(
          originX + (blocker.cell.x + 0.5) * cellSize,
          originY + (blocker.cell.y + 0.5) * cellSize
        );
        propsRef.current.onArrowBlocked(
          arrow,
          blocker.isObstacle,
          hitMovingShield ? 'moving' : blocker.obstacleKind
        );
      } else {
        s.activeArrows = s.activeArrows.filter((a) => a.id !== arrow.id);
        s.combo += 1;
        const { width, height, cellSize } = s.layout;
        const maxDistCells =
          Math.ceil(Math.hypot(width, height) / Math.max(8, cellSize)) + arrow.cells.length + 2;
        s.exiting.push({
          arrow,
          elapsed: 0,
          advance: 0.06,
          maxAdvance: maxDistCells,
        });

        propsRef.current.onRemainingChange(s.activeArrows.length);
        propsRef.current.onArrowExit(arrow, s.combo);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch {
        // Some Android WebViews throw when capturing synthetic or canceled pointers
      }
      const s = stateRef.current;
      s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (s.pointers.size === 2) {
        const pts = Array.from(s.pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        s.pinchStart = { dist: Math.max(10, dist), zoom: s.localZoom };
        s.pointerDown = null;
        return;
      }
      s.pointerDown = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startPanX: s.pan.x,
        startPanY: s.pan.y,
        dragging: false,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      const s = stateRef.current;
      if (s.pointers.has(e.pointerId)) {
        s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (s.pointers.size === 2 && s.pinchStart) {
        const pts = Array.from(s.pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const nextZoom = Number(
          Math.max(1, Math.min(3.6, s.pinchStart.zoom * (dist / s.pinchStart.dist))).toFixed(2)
        );
        s.localZoom = nextZoom;
        if (nextZoom <= 1.01) s.pan = { x: 0, y: 0 };
        propsRef.current.onZoomChange?.(nextZoom);
        return;
      }
      if (s.pointerDown && s.pointerDown.id === e.pointerId) {
        const dx = e.clientX - s.pointerDown.x;
        const dy = e.clientY - s.pointerDown.y;
        if (s.localZoom > 1.05 && Math.hypot(dx, dy) > 8) {
          s.pointerDown.dragging = true;
          s.pan.x = s.pointerDown.startPanX + dx;
          s.pan.y = s.pointerDown.startPanY + dy;
        }
      }
      if (e.pointerType === 'mouse' && !propsRef.current.paused && !propsRef.current.locked) {
        const hit = pickArrowAt(e.clientX, e.clientY);
        s.hoveredId = hit ? hit.id : null;
        canvas.style.cursor = hit ? 'pointer' : s.localZoom > 1.05 ? 'grab' : 'default';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const s = stateRef.current;
      s.pointers.delete(e.pointerId);
      if (s.pointers.size < 2) s.pinchStart = null;
      const down = s.pointerDown;
      s.pointerDown = null;
      if (down && down.id === e.pointerId && !down.dragging) {
        handleTapArrow(e.clientX, e.clientY);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.paused) return;
      e.preventDefault();
      const s = stateRef.current;
      const delta = e.deltaY < 0 ? 0.18 : -0.18;
      const nextZoom = Number(Math.max(1, Math.min(3.6, s.localZoom + delta)).toFixed(2));
      s.localZoom = nextZoom;
      if (nextZoom <= 1.01) s.pan = { x: 0, y: 0 };
      propsRef.current.onZoomChange?.(nextZoom);
    };

    const onPointerLeave = () => {
      stateRef.current.hoveredId = null;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    updateLayout();
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full min-h-0 overflow-hidden bg-white select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        aria-label="Arrow maze puzzle board"
      />
    </div>
  );
}
