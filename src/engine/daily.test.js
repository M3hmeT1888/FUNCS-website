import { describe, it, expect } from 'vitest';
import { seededRandom, dateKey, dailyRound, recordDaily, getDailyResults, currentStreak } from './daily';
import { solves, INFINITE_PHYSICS } from '../game/infiniteRound';

function memoryStorage() {
  const data = {};
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}

describe('günlük bulmaca', () => {
  it('aynı tohum aynı sayıları verir', () => {
    const a = seededRandom('2026-12-19');
    const b = seededRandom('2026-12-19');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(seededRandom('2026-12-20')()).not.toBe(seededRandom('2026-12-19')());
  });

  it('tarih anahtarı yerel gündür', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('aynı gün aynı tur; tur duvarlı ve çözülebilir', () => {
    for (const day of ['2026-12-19', '2026-12-20', '2027-01-01', '2027-02-14']) {
      const r1 = dailyRound(day);
      const r2 = dailyRound(day);
      expect(r1.start).toEqual(r2.start);
      expect(r1.obstacles).toEqual(r2.obstacles);
      expect(r1.obstacles.length).toBeGreaterThan(0);
      expect(solves({ ...INFINITE_PHYSICS, obstacles: r1.obstacles }, r1.start, r1.target, r1.solution)).toBe(true);
    }
    expect(dailyRound('2026-12-19').start).not.toEqual(dailyRound('2026-12-20').start);
  });

  it('en iyi süre saklanır, seri ardışık günleri sayar', () => {
    const s = memoryStorage();
    expect(recordDaily('2026-12-17', 5, s)).toEqual({ best: 5, isNew: true });
    recordDaily('2026-12-18', 4, s);
    expect(recordDaily('2026-12-18', 6, s)).toEqual({ best: 4, isNew: false });
    recordDaily('2026-12-19', 3, s);
    expect(getDailyResults(s)).toEqual({ '2026-12-17': 5, '2026-12-18': 4, '2026-12-19': 3 });
    expect(currentStreak('2026-12-19', s)).toBe(3);
    // Bugün henüz çözülmediyse dünkü seri hâlâ sayılır.
    expect(currentStreak('2026-12-20', s)).toBe(3);
    expect(currentStreak('2026-12-22', s)).toBe(0);
  });

  it('bozuk veri çökertmez', () => {
    const s = memoryStorage();
    s.setItem('dailyResults', '[bozuk');
    expect(getDailyResults(s)).toEqual({});
    s.setItem('dailyResults', '{"2026-12-19": -1, "x": 3, "2026-12-18": 2}');
    expect(getDailyResults(s)).toEqual({ '2026-12-18': 2 });
  });
});
