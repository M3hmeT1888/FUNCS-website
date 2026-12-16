import { describe, it, expect } from 'vitest';
import { createTrail, createBurst, stepParticles } from './effects';

describe('top izi', () => {
  it('en fazla max nokta tutar, eskiler düşer', () => {
    const t = createTrail(3);
    for (let i = 0; i < 5; i++) t.push({ x: i, y: 0 });
    expect(t.points.map((p) => p.x)).toEqual([2, 3, 4]);
  });

  it('çok yakın noktaları eklemez ve temizlenebilir', () => {
    const t = createTrail(10);
    t.push({ x: 0, y: 0 });
    t.push({ x: 0.001, y: 0 });
    expect(t.points.length).toBe(1);
    t.clear();
    expect(t.points.length).toBe(0);
  });
});

describe('parçacıklar', () => {
  const rng = () => 0.5;

  it('patlama istenen sayıda, verilen noktada parçacık üretir', () => {
    const ps = createBurst({ x: 2, y: 3 }, 12, rng);
    expect(ps).toHaveLength(12);
    expect(ps.every((p) => p.x === 2 && p.y === 3 && p.life === 1)).toBe(true);
  });

  it('zamanla hareket eder, ömrü bitenler silinir', () => {
    const ps = createBurst({ x: 0, y: 0 }, 4, rng);
    const later = stepParticles(ps, 0.1);
    expect(later).toHaveLength(4);
    expect(later[0].life).toBeLessThan(1);
    expect(later.some((p) => p.x !== 0 || p.y !== 0)).toBe(true);
    expect(stepParticles(later, 5)).toHaveLength(0);
  });
});
