import { describe, it, expect } from 'vitest';
import { LEVELS } from './levels';
import { stepBall, PHYSICS_STEP } from '../engine/physics';
import { compileFunction } from '../engine/parser';
import { defaultFitPoints, fitZoom } from './view';
import { getViewport, screenBounds } from './render';
import { collectStars } from './stars';

// Masaüstü, dikey telefon ve yatay telefon canvas boyutları: ekran dışı = ölüm, o yüzden hepsinde denenir.
const SIZES = [
  { width: 960, height: 720 },
  { width: 390, height: 470 },
  { width: 560, height: 390 },
];

function play(level, text, size, launchTime = 0, seconds = 30, collected = new Set()) {
  const { fn } = compileFunction(text);
  const zoom = fitZoom(size, defaultFitPoints(level), level.zoom);
  const bounds = screenBounds(getViewport(size, { zoom, pan: { x: 0, y: 0 } }));
  const ball = { ...level.start, vx: 0, vy: 0 };
  for (let i = 0; i < seconds / PHYSICS_STEP; i++) {
    const r = stepBall(ball, fn, level, { target: level.target, bounds, time: launchTime + i * PHYSICS_STEP });
    collectStars(ball, level.stars, collected);
    if (r) return r;
  }
  return 'timeout';
}

// Her bölüm için bilinen bir çözüm ve geçmemesi gereken basit denemeler.
const CASES = {
  1: { solution: '-0.5x + 0.5', fails: [] },
  2: { solution: '-0.77x - 0.4', fails: [] },
  4: { solution: '0.06x^2', fails: ['-0.25x + 6'] },
  5: { solution: '0.1x^2 - 2', fails: [] },
  6: { solution: '0.8abs(x) - 2', fails: ['-0.2x + 1'] },
  7: { solution: '0.5sin(x) - 0.5x', fails: ['-0.5x', '-0.5x - 0.3', '-0.5x + 0.3'] },
  8: { solution: '0.1(x-2)^2 - 4', fails: ['-x - 2'] },
  9: { solution: '0.5cos(x) - 0.5x', fails: ['-0.5x', '-0.5x + 0.3', '-0.5x - 0.3', '0.5sin(x) - 0.5x'] },
};

describe('bölümler çözülebilir', () => {
  for (const level of LEVELS) {
    const c = CASES[level.id];
    if (!c) continue;
    it(`${level.id}. bölüm: "${c.solution}" her ekranda kazanır`, () => {
      for (const size of SIZES) expect(play(level, c.solution, size)).toBe('win');
    });
    for (const f of c.fails) {
      it(`${level.id}. bölüm: "${f}" geçemez`, () => {
        expect(play(level, f, SIZES[0])).not.toBe('win');
      });
    }
  }

  it('10. bölüm (final) doğru anda ateşlenirse kazanılır, düz çizgi geçemez', () => {
    const level = LEVELS.find((l) => l.id === 10);
    const times = Array.from({ length: 29 }, (_, k) => k * 0.2);
    for (const size of SIZES) {
      expect(times.filter((t) => play(level, '0.7abs(x) - 2.84', size, t) === 'win').length).toBeGreaterThan(5);
    }
    expect(times.some((t) => play(level, '-0.24x + 4.8', SIZES[0], t) === 'win')).toBe(false);
  });

  it('3. bölüm (hareketli kapı) doğru anda ateşlenirse kazanılır', () => {
    const level = LEVELS.find((l) => l.id === 3);
    const times = Array.from({ length: 27 }, (_, k) => k * 0.2); // Kapının bir tam turu (~5.2 sn)
    for (const size of SIZES) {
      const wins = times.filter((t) => play(level, '0.1x^2 - 0.73x - 7.5', size, t) === 'win');
      expect(wins.length).toBeGreaterThan(5); // Zamanlama dar ama imkânsız değil
    }
    // Düz çizgi kapıya her zaman çarpar.
    expect(times.some((t) => play(level, '-0.75x + 2.5', SIZES[0], t) === 'win')).toBe(false);
  });
});

describe('yıldızlar', () => {
  const solutions = { ...Object.fromEntries(Object.entries(CASES).map(([id, c]) => [id, c.solution])), 3: '0.1x^2 - 0.73x - 7.5', 10: '0.7abs(x) - 2.84' };
  const collect = (level, text, time = 0) => {
    const got = new Set();
    return play(level, text, SIZES[0], time, 30, got) === 'win' ? got.size : -1;
  };

  for (const level of LEVELS) {
    it(`${level.id}. bölümde üç yıldız da tek denemede toplanabilir`, () => {
      expect(level.stars).toHaveLength(3);
      const times = Array.from({ length: 29 }, (_, k) => k * 0.2);
      expect(Math.max(...times.map((t) => collect(level, solutions[level.id], t)))).toBe(3);
    });
  }

  it('1. bölümde ipucundaki örnek geçer ama yıldızları toplayamaz', () => {
    expect(collect(LEVELS[0], '-0.5x')).toBe(0);
  });
});
