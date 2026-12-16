import { describe, it, expect } from 'vitest';
import { isMuted, setMuted, playSound } from './sound';

function memoryStorage() {
  const data = {};
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}

describe('ses', () => {
  it('varsayılan açık, sessize alma kaydedilir', () => {
    const s = memoryStorage();
    expect(isMuted(s)).toBe(false);
    setMuted(true, s);
    expect(isMuted(s)).toBe(true);
    setMuted(false, s);
    expect(isMuted(s)).toBe(false);
  });

  it('ses desteği olmayan ortamda çökmez', () => {
    expect(() => playSound('win')).not.toThrow();
    expect(() => playSound('bilinmeyen')).not.toThrow();
  });
});
