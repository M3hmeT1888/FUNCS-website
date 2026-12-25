// Matematik gözlüğü: fonksiyonun türünü ve önemli noktalarını bulur. Metne değil değerlere bakar,
// bu yüzden "2(x+1)" ile "2x+2" aynı sonucu verir.
const CHECK_AT = [-7, -3.5, -2.2, 0.7, 2.6, 4.1, 8];
const DX = 1e-4;

export function slopeAt(fn, x) {
  return (fn(x + DX) - fn(x - DX)) / (2 * DX);
}

export function formatNumber(n, digits = 2) {
  const text = Number(n.toFixed(digits)).toString();
  return text === '-0' ? '0' : text;
}

const clean = (n) => (Math.abs(n) < 1e-9 ? 0 : n);

/** { type, text, points }: points tahtada işaretlenecek noktalar (y-keseni, tepe noktası). */
export function analyze(fn) {
  const y0 = fn(0);
  const y1 = fn(1);
  const ym = fn(-1);
  const points = Number.isFinite(y0) ? [{ x: 0, y: y0 }] : [];
  const a = clean((y1 + ym) / 2 - y0);
  const b = clean((y1 - ym) / 2);
  const fits = CHECK_AT.every((x) => {
    const expected = a * x * x + b * x + y0;
    return Math.abs(fn(x) - expected) <= 1e-6 * (1 + Math.abs(expected));
  });
  if (!fits) return { type: 'curve', text: 'Eğimi her noktada değişen bir eğri', points };
  if (a === 0 && b === 0) return { type: 'constant', text: `Sabit fonksiyon, hep y = ${formatNumber(y0)}`, points };
  if (a === 0) return { type: 'line', text: `Doğru, eğimi ${formatNumber(b)}, y eksenini ${formatNumber(y0)} noktasında keser`, points };
  const h = clean(-b / (2 * a));
  const vertex = { x: h, y: clean(fn(h)) };
  return {
    type: 'parabola',
    text: `Parabol, kolları ${a > 0 ? 'yukarı' : 'aşağı'}, tepe noktası (${formatNumber(vertex.x)}, ${formatNumber(vertex.y)})`,
    points: h === 0 ? [vertex] : [...points, vertex],
  };
}
