import { describe, it, expect } from 'vitest';
import { createHistory, checkpoint, undo, redo, canUndo, canRedo } from './history';

const s = (n) => ({ n });

describe('geri al / yinele', () => {
  it('kaydedilen durumlara geri döner ve yineler', () => {
    let h = createHistory();
    h = checkpoint(h, s(1)); // 1 → 2'ye geçmeden önce
    h = checkpoint(h, s(2)); // 2 → 3
    let r = undo(h, s(3));
    expect(r.state).toEqual(s(2));
    r = undo(r.history, r.state);
    expect(r.state).toEqual(s(1));
    expect(canUndo(r.history, r.state)).toBe(false);
    r = redo(r.history, r.state);
    expect(r.state).toEqual(s(2));
    r = redo(r.history, r.state);
    expect(r.state).toEqual(s(3));
    expect(canRedo(r.history)).toBe(false);
  });

  it('yeni değişiklik yinelemeyi siler', () => {
    let h = checkpoint(createHistory(), s(1));
    const r = undo(h, s(2));
    h = checkpoint(r.history, s(1));
    expect(canRedo(h)).toBe(false);
  });

  it('değişmeyen kayıtlar atlanır (tıklayıp bırakmak geçmişi kirletmez)', () => {
    let h = createHistory();
    h = checkpoint(h, s(1));
    h = checkpoint(h, s(2));
    h = checkpoint(h, s(2)); // sürükleme başladı ama hiçbir şey değişmedi
    const r = undo(h, s(2));
    expect(r.state).toEqual(s(1));
  });

  it('boş geçmişte undo/redo durumu değiştirmez ve sınır aşılmaz', () => {
    expect(undo(createHistory(), s(5)).state).toEqual(s(5));
    expect(redo(createHistory(), s(5)).state).toEqual(s(5));
    let h = createHistory(3);
    for (let i = 0; i < 10; i++) h = checkpoint(h, s(i));
    expect(h.past).toHaveLength(3);
    expect(h.past[0]).toEqual(s(7));
  });
});
