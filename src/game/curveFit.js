// Elle çizilen yolu bir polinoma çevirir (en küçük kareler yöntemi).
const MAX_DEGREE = 4;
const GOOD_ERROR = 0.1; // Ortalama sapma bundan küçükse daha karmaşık polinoma gerek yok.
const MIN_WIDTH = 0.5;

function solve(matrix) {
  const n = matrix.length;
  const m = matrix.map((row) => row.slice());
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r;
    if (Math.abs(m[pivot][c]) < 1e-12) return null;
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

function leastSquares(points, degree) {
  const n = degree + 1;
  const matrix = Array.from({ length: n }, (_, i) => [
    ...Array.from({ length: n }, (_, j) => points.reduce((s, p) => s + p.x ** (i + j), 0)),
    points.reduce((s, p) => s + p.y * p.x ** i, 0),
  ]);
  return solve(matrix);
}

const evaluate = (coeffs, x) => coeffs.reduce((s, c, i) => s + c * x ** i, 0);

/** Katsayıları (küçük dereceden büyüğe) denklem kutusuna yazılabilecek metne çevirir. */
export function polynomialText(coeffs) {
  let text = '';
  for (let k = coeffs.length - 1; k >= 0; k--) {
    // Derece arttıkça katsayının etkisi büyür: daha çok basamak yazılır.
    const size = Number(Math.abs(coeffs[k]).toFixed(k + 2));
    if (size === 0) continue;
    const digits = size.toFixed(k + 2).replace(/\.?0+$/, '');
    const variable = k === 0 ? '' : k === 1 ? 'x' : `x^${k}`;
    const term = variable && digits === '1' ? variable : digits + variable;
    if (!text) text = coeffs[k] < 0 ? `-${term}` : term;
    else text += coeffs[k] < 0 ? ` - ${term}` : ` + ${term}`;
  }
  return text || '0';
}

/** Noktalara uyan en basit polinomun metni; çizim çok darsa null. */
export function fitCurve(points) {
  const xs = points.map((p) => p.x);
  if (points.length < 3 || Math.max(...xs) - Math.min(...xs) < MIN_WIDTH) return null;
  let best = null;
  for (let degree = 1; degree <= MAX_DEGREE; degree++) {
    const coeffs = leastSquares(points, degree);
    if (!coeffs) break;
    best = coeffs;
    const error = Math.sqrt(points.reduce((s, p) => s + (evaluate(coeffs, p.x) - p.y) ** 2, 0) / points.length);
    if (error < GOOD_ERROR) break;
  }
  return best && polynomialText(best);
}
