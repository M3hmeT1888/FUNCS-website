// Tasarla ekranı için geri al / yinele geçmişi. Saf fonksiyonlar: geçmiş nesnesi değiştirilmez, yenisi döner.

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function createHistory(limit = 50) {
  return { past: [], future: [], limit };
}

/** Bir değişiklikten ÖNCE çağrılır: mevcut durumu geçmişe ekler, yineleme listesini temizler. */
export function checkpoint(history, state) {
  const last = history.past[history.past.length - 1];
  if (last && same(last, state)) return { ...history, future: [] };
  const past = [...history.past, state].slice(-history.limit);
  return { ...history, past, future: [] };
}

export function undo(history, current) {
  const past = [...history.past];
  // Mevcut durumla aynı olan kayıtları atla (değişiklik yapmayan sürüklemeler).
  while (past.length && same(past[past.length - 1], current)) past.pop();
  if (!past.length) return { history: { ...history, past }, state: current };
  const state = past.pop();
  return { history: { ...history, past, future: [current, ...history.future] }, state };
}

export function redo(history, current) {
  if (!history.future.length) return { history, state: current };
  const [state, ...future] = history.future;
  return { history: { ...history, past: [...history.past, current], future }, state };
}

export const canUndo = (history, current) => history.past.some((p) => !same(p, current));
export const canRedo = (history) => history.future.length > 0;
