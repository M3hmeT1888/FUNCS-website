import { describe, it, expect } from 'vitest';
import { TEMPLATES } from './templates';
import { sanitizeLevel } from '../engine/customLevels';
import { stepBall, PHYSICS_STEP } from '../engine/physics';
import { compileFunction } from '../engine/parser';
import { fitZoom } from './view';
import { getViewport, screenBounds } from './render';

// Tasarla ekranının fiziği ve kamerası (pages/sandbox.jsx ile aynı değerler).
const PHYSICS = { gravity: 0.0002, friction: 0.999 };
const FIT_POINTS = [{ x: -6, y: 6 }, { x: 6, y: -3 }];
const SIZES = [{ width: 960, height: 720 }, { width: 390, height: 470 }];
const SOLUTIONS = { Tünel: '-0.5x + 0.5', Merdiven: '-0.6x + 0.8', 'Salınan Kapı': '-0.5x + 1' };

function play(level, text, size, launchTime) {
  const { fn } = compileFunction(text);
  const bounds = screenBounds(getViewport(size, { zoom: fitZoom(size, FIT_POINTS, 1), pan: { x: 0, y: 0 } }));
  const ball = { ...level.start, vx: 0, vy: 0 };
  for (let i = 0; i < 30 / PHYSICS_STEP; i++) {
    const r = stepBall(ball, fn, level, { target: level.target, bounds, time: launchTime + i * PHYSICS_STEP });
    if (r) return r;
  }
  return 'timeout';
}

describe('şablonlar', () => {
  for (const t of TEMPLATES) {
    it(`${t.name}: kayıt biçimine uygun ve çözülebilir`, () => {
      expect(sanitizeLevel({ name: t.name, ...t.level })).not.toBeNull();
      const level = { ...PHYSICS, ...t.level };
      for (const size of SIZES) {
        const wins = Array.from({ length: 22 }, (_, k) => play(level, SOLUTIONS[t.name], size, k * 0.2)).filter((r) => r === 'win');
        expect(wins.length).toBeGreaterThan(0);
      }
    });
  }
});
