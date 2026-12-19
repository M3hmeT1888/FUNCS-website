// Sonsuz mod turu üretici. Skor arttıkça duvar eklenir; her duvarlı tur simülasyonla çözülebilir olarak doğrulanır.
import { PHYSICS_STEP, BALL_RADIUS, stepBall } from '../engine/physics';

export const INFINITE_PHYSICS = { gravity: 0.0002, friction: 0.999, zoom: 0.5 };
// Sonsuz modda sınır ekrana değil dünyaya göre: ±25 birim.
export const WORLD_BOUNDS = { minX: -25, maxX: 25, minY: -25, maxY: 25 };

const MAX_SECONDS = 15;
const MAX_TRIES = 12;

export function wallCountFor(score) {
  if (score >= 6) return 2;
  if (score >= 3) return 1;
  return 0;
}

/** fn ile atılan top hedefe ulaşıyor mu? */
export function solves(level, start, target, fn) {
  const ball = { ...start, vx: 0, vy: 0 };
  const steps = MAX_SECONDS / PHYSICS_STEP;
  for (let i = 0; i < steps; i++) {
    const r = stepBall(ball, fn, level, { target, bounds: WORLD_BOUNDS, time: i * PHYSICS_STEP });
    if (r === 'win') return true;
    if (r === 'dead') return false;
  }
  return false;
}

// Topun düştüğü noktadan hedefin merkezine giden parabol ailesi: a x² + b x + c.
function quadratic(start, target, a, drop) {
  const y1 = start.y - drop - BALL_RADIUS;
  const y2 = target.y - BALL_RADIUS;
  const b = (y2 - y1) / (target.x - start.x) - a * (target.x + start.x);
  const c = y1 - a * start.x * start.x - b * start.x;
  const fn = (x) => a * x * x + b * x + c;
  fn.coeffs = { a, b, c }; // Test ve hata ayıklama için
  return fn;
}

function findSolution(level, start, target) {
  for (const drop of [0.3, 1, 1.8]) {
    for (let k = 0; k <= 30; k++) {
      // 0, +0.02, -0.02, +0.04, ... : küçük eğrilikler önce denenir.
      const a = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.02;
      const fn = quadratic(start, target, a, drop);
      if (solves(level, start, target, fn)) return fn;
    }
  }
  return null;
}

function positions(rng, minGap) {
  const rand = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
  const tx = rand(-15, 15);
  const ty = rand(-15, 5);
  let bx = rand(-18, 18);
  const by = rand(ty + 4, 18);
  if (Math.abs(bx - tx) < minGap) bx = tx + (tx > 0 ? -1 : 1) * (minGap + rand(0, 4));
  return { start: { x: bx, y: by }, target: { x: tx, y: ty } };
}

// Düz çizgiyi (start → target) kesen dikey bir duvar: üstten sarkan ya da alttan yükselen.
function makeWall(rng, start, target, slot, slots) {
  const lo = Math.min(start.x, target.x) + 2;
  const hi = Math.max(start.x, target.x) - 2;
  const span = (hi - lo) / slots;
  const width = 0.8 + rng() * 1.2;
  const x1 = lo + span * slot + rng() * Math.max(span - width, 0);
  const x2 = x1 + width;
  const mid = (x1 + x2) / 2;
  const lineY = start.y + ((target.y - start.y) * (mid - start.x)) / (target.x - start.x);
  if (rng() < 0.6) return { x1, x2, y1: lineY - 1 + rng() * 1.5, y2: Infinity };
  return { x1, x2, y1: -Infinity, y2: lineY + 0.5 - rng() * 1.5 };
}

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * @returns {{ start, target, obstacles, solution?: Function, straight?: Function }}
 */
export function generateRound(score, rng = Math.random) {
  const walls = wallCountFor(score);
  if (walls === 0) return plainRound(rng);

  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const { start, target } = positions(rng, 8 + walls * 2);
    const obstacles = Array.from({ length: walls }, (_, i) => {
      const w = makeWall(rng, start, target, i, walls);
      return { x1: round1(w.x1), x2: round1(w.x2), y1: Number.isFinite(w.y1) ? round1(w.y1) : w.y1, y2: Number.isFinite(w.y2) ? round1(w.y2) : w.y2 };
    });
    const level = { ...INFINITE_PHYSICS, obstacles };
    const straight = quadratic(start, target, 0, 0.3);
    if (solves(level, start, target, straight)) continue; // Duvar işe yaramıyor
    const solution = findSolution(level, start, target);
    if (solution) return { start, target, obstacles, solution, straight };
  }
  return plainRound(rng);
}

// Duvarsız tur; ipucu için bir çözüm de aranır (bulunamazsa ipucu gösterilmez).
function plainRound(rng) {
  const { start, target } = positions(rng, 4);
  const solution = findSolution({ ...INFINITE_PHYSICS, obstacles: [] }, start, target);
  return { start, target, obstacles: [], ...(solution ? { solution } : {}) };
}
