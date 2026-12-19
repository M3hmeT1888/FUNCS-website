import { describe, it, expect, beforeEach } from 'vitest';
import { getUnlockedLevel, unlockLevel } from './progress';

function memoryStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

describe('progress', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  it('başlangıçta 1. bölüm açıktır', () => {
    expect(getUnlockedLevel(storage)).toBe(1);
  });

  it('kilit açılır', () => {
    unlockLevel(3, storage);
    expect(getUnlockedLevel(storage)).toBe(3);
  });

  it('eski bölümü tekrar oynamak ilerlemeyi geri almaz', () => {
    unlockLevel(5, storage);
    unlockLevel(2, storage); // 1. bölümü tekrar kazandı
    expect(getUnlockedLevel(storage)).toBe(5);
  });

  it('bozuk veya erişilemeyen storage çökertmez', () => {
    storage.setItem('unlockedLevel', 'abc');
    expect(getUnlockedLevel(storage)).toBe(1);
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    expect(getUnlockedLevel(broken)).toBe(1);
    expect(() => unlockLevel(2, broken)).not.toThrow();
  });
});

import { getCompletedLevels, markCompleted, getHighScore, submitScore } from './progress';

describe('tamamlanan bölümler ve rekor', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  it('başta hiçbir bölüm tamamlanmamıştır', () => {
    expect(getCompletedLevels(storage)).toEqual([]);
  });

  it('tamamlanan bölümler tekrarsız ve sıralı tutulur', () => {
    markCompleted(3, storage);
    markCompleted(1, storage);
    markCompleted(3, storage);
    expect(getCompletedLevels(storage)).toEqual([1, 3]);
  });

  it('bozuk tamamlanan verisi boş liste döner', () => {
    storage.setItem('completedLevels', '{bozuk');
    expect(getCompletedLevels(storage)).toEqual([]);
    storage.setItem('completedLevels', '[1,"x",-2,2.5,4]');
    expect(getCompletedLevels(storage)).toEqual([1, 4]);
  });

  it('rekor sadece yükselir ve yeni rekor bilgisi döner', () => {
    expect(getHighScore(storage)).toBe(0);
    expect(submitScore(4, storage)).toEqual({ best: 4, isNew: true });
    expect(submitScore(2, storage)).toEqual({ best: 4, isNew: false });
    expect(getHighScore(storage)).toBe(4);
  });

  it('erişilemeyen storage çökertmez', () => {
    const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(getCompletedLevels(broken)).toEqual([]);
    expect(getHighScore(broken)).toBe(0);
    expect(() => markCompleted(1, broken)).not.toThrow();
    expect(() => submitScore(3, broken)).not.toThrow();
  });
});

import { getBestTimes, submitTime } from './progress';

describe('en iyi süreler', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  it('ilk süre rekordur, daha yavaşı rekoru değiştirmez', () => {
    expect(submitTime(2, 3.5, storage)).toEqual({ best: 3.5, isNew: true });
    expect(submitTime(2, 4, storage)).toEqual({ best: 3.5, isNew: false });
    expect(submitTime(2, 2.25, storage)).toEqual({ best: 2.25, isNew: true });
    expect(getBestTimes(storage)).toEqual({ 2: 2.25 });
  });

  it('bozuk veri ve geçersiz süreler yok sayılır', () => {
    storage.setItem('bestTimes', '{"1": -3, "2": "x", "3": 4.5, "a": 2}');
    expect(getBestTimes(storage)).toEqual({ 3: 4.5 });
    storage.setItem('bestTimes', '[1,2]');
    expect(getBestTimes(storage)).toEqual({});
    const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(getBestTimes(broken)).toEqual({});
    expect(() => submitTime(1, 2, broken)).not.toThrow();
  });
});

import { hasSeenTutorial, markTutorialSeen } from './progress';

describe('eğitim', () => {
  it('bir kez görülünce tekrar gösterilmez', () => {
    const storage = memoryStorage();
    expect(hasSeenTutorial(storage)).toBe(false);
    markTutorialSeen(storage);
    expect(hasSeenTutorial(storage)).toBe(true);
  });

  it('storage yoksa eğitim gösterilmez (her seferinde çıkmasın)', () => {
    const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(hasSeenTutorial(broken)).toBe(true);
    expect(() => markTutorialSeen(broken)).not.toThrow();
  });
});

describe('yeni bölüm eklenince kilit', () => {
  it('tamamlanan son bölümün bir sonrakisi açık sayılır (eski final sonrası eklenen bölümler)', () => {
    const storage = memoryStorage();
    storage.setItem('unlockedLevel', '8');
    storage.setItem('completedLevels', '[1,2,3,4,5,6,7,8]');
    expect(getUnlockedLevel(storage)).toBe(9);
  });
});
