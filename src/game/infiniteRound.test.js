import { describe, it, expect } from 'vitest';
import { generateRound, wallCountFor, solves, INFINITE_PHYSICS, WORLD_BOUNDS } from './infiniteRound';

// Tekrarlanabilir rastgelelik (testler hep aynı turları üretsin).
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('sonsuz mod turları', () => {
  it('zorluk skorla artar', () => {
    expect(wallCountFor(0)).toBe(0);
    expect(wallCountFor(2)).toBe(0);
    expect(wallCountFor(3)).toBe(1);
    expect(wallCountFor(8)).toBe(2);
  });

  it('duvarsız turlarda engel yok, konumlar dünya içinde', () => {
    const r = generateRound(0, seeded(1));
    expect(r.obstacles).toEqual([]);
    for (const p of [r.start, r.target]) {
      expect(p.x).toBeGreaterThan(WORLD_BOUNDS.minX);
      expect(p.x).toBeLessThan(WORLD_BOUNDS.maxX);
    }
  });

  it('duvarlı her tur çözülebilir ve düz çizgi geçemez', () => {
    let withWalls = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const r = generateRound(8, seeded(seed));
      if (r.obstacles.length === 0) continue; // Uygun duvar bulunamazsa duvarsız tura düşer
      withWalls++;
      const level = { ...INFINITE_PHYSICS, obstacles: r.obstacles };
      expect(solves(level, r.start, r.target, r.solution)).toBe(true);
      expect(solves(level, r.start, r.target, r.straight)).toBe(false);
    }
    expect(withWalls).toBeGreaterThan(15);
  });

  it('duvarsız turlarda da ipucu için çözüm bulunur', () => {
    let found = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = generateRound(0, seeded(seed));
      if (!r.solution) continue;
      found++;
      expect(solves({ ...INFINITE_PHYSICS, obstacles: [] }, r.start, r.target, r.solution)).toBe(true);
    }
    expect(found).toBeGreaterThan(15);
  });
});
