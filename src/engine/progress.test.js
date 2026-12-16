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
