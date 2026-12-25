import { describe, expect, it } from 'vitest';
import { compileFunction } from '../engine/parser';
import { getBestStars, submitStars } from '../engine/progress';
import { longestStreak, recordDaily } from '../engine/daily';
import { analyze, slopeAt } from './analysis';
import { fitCurve, polynomialText } from './curveFit';
import { buildReport } from './reportCard';
import { collectStars, gradeFor } from './stars';

const f = (text) => compileFunction(text).fn;
const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); } };
};

describe('yıldız ve not', () => {
  it('her yıldız bir kez toplanır', () => {
    const got = new Set();
    const stars = [{ x: 0, y: 0 }, { x: 3, y: 0 }];
    expect(collectStars({ x: 0.2, y: 0 }, stars, got)).toBe(true);
    expect(collectStars({ x: 0.2, y: 0 }, stars, got)).toBe(false);
    expect(got.size).toBe(1);
  });
  it('not 70 ile 100 arasındadır', () => {
    expect([0, 1, 2, 3].map((n) => gradeFor(n).score)).toEqual([70, 80, 90, 100]);
  });
  it('en iyi yıldız sayısı düşmez, bozuk kayıt çökertmez', () => {
    const s = memory();
    submitStars(1, 3, s);
    expect(submitStars(1, 1, s)).toBe(3);
    s.setItem('bestStars', '{"1":99,"2":2}');
    expect(getBestStars(s)).toEqual({ 2: 2 });
  });
});

describe('matematik gözlüğü', () => {
  it('türü yazıma değil değerlere göre bulur', () => {
    expect(analyze(f('2(x+1)')).type).toBe('line');
    expect(analyze(f('3')).type).toBe('constant');
    expect(analyze(f('sin(x)')).type).toBe('curve');
    expect(analyze(f('abs(x)')).type).toBe('curve');
    expect(analyze(f('sqrt(x)')).type).toBe('curve');
    expect(analyze(f('1/x')).points).toEqual([]);
  });
  it('parabolün tepe noktasını bulur', () => {
    const r = analyze(f('0.1(x-2)^2 - 4'));
    expect(r.type).toBe('parabola');
    expect(r.points[1].x).toBeCloseTo(2);
    expect(r.points[1].y).toBeCloseTo(-4);
  });
  it('eğimi hesaplar', () => {
    expect(slopeAt(f('x^2'), 3)).toBeCloseTo(6);
  });
});

describe('çizimden denklem', () => {
  const sample = (fn, from = -6, to = 6) => Array.from({ length: 60 }, (_, i) => {
    const x = from + ((to - from) * i) / 59;
    return { x, y: fn(x) };
  });
  it('düz çizgi için doğru, kavis için parabol yazar', () => {
    expect(fitCurve(sample((x) => -0.5 * x + 1))).toBe('-0.5x + 1');
    expect(fitCurve(sample((x) => 0.1 * x * x - 2))).toBe('0.1x^2 - 2');
  });
  it('yazdığı metin parser ile okunur ve çizime yakındır', () => {
    const pts = sample((x) => 0.02 * x ** 3 - 0.4 * x + 1, -9, 9);
    const { fn, error } = compileFunction(fitCurve(pts));
    expect(error).toBeNull();
    for (const p of pts) expect(Math.abs(fn(p.x) - p.y)).toBeLessThan(0.2);
  });
  it('nokta gibi çizimi reddeder, sıfırı yazabilir', () => {
    expect(fitCurve([{ x: 0, y: 0 }, { x: 0.1, y: 5 }, { x: 0, y: 9 }])).toBeNull();
    expect(polynomialText([0, 0])).toBe('0');
    expect(polynomialText([20, 1, -1])).toBe('-x^2 + x + 20');
  });
});

describe('karne', () => {
  const base = { levels: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }], completed: [], stars: {}, times: {}, highScore: 0, streak: 0, customCount: 0 };
  it('boş karnede ortalama, belge ve rozet yoktur', () => {
    const r = buildReport(base);
    expect(r.average).toBeNull();
    expect(r.certificate).toBeNull();
    expect(r.badges.some((b) => b.earned)).toBe(false);
  });
  it('ortalamaya göre belge verir', () => {
    expect(buildReport({ ...base, completed: [1, 2], stars: { 1: 3, 2: 3 } }).certificate).toBe('Takdir belgesi');
    expect(buildReport({ ...base, completed: [1, 2] }).certificate).toBe('Teşekkür belgesi');
    expect(buildReport({ ...base, completed: [1], stars: { 1: 3 } }).certificate).toBeNull();
  });
  it('en uzun seri bozulan seriyi de sayar', () => {
    const s = memory();
    for (const d of ['2026-01-01', '2026-01-02', '2026-01-03', '2026-02-10']) recordDaily(d, 5, s);
    expect(longestStreak(s)).toBe(3);
  });
});
