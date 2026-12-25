// Canvas çizimi. Fizikten ayrı tutuldu: sadece ekrana çizer, oyun durumunu değiştirmez.
import { obstacleOffset } from '../engine/physics';
import { cornerPoints } from './editorGeometry';
import { formatNumber, slopeAt } from './analysis';

export const BASE_UNIT_SIZE = 50;

// Defter paleti (tailwind.config.js ile aynı).
export const COLORS = {
  paper: '#fcfbf7',
  grid: '#d6e2f2',
  pencil: '#262a33',
  pencilSoft: '#5f6673',
  ink: '#2747c9',
  red: '#cf3a2b',
  marker: '#ffe347',
};
const LABEL_FONT = '12px "Atkinson Hyperlegible", system-ui, sans-serif';

/**
 * Ekran ↔ dünya koordinat dönüşümü için görünüm bilgisi.
 * size: CSS pikseli cinsinden canvas boyutu (cihaz piksel yoğunluğundan bağımsız).
 */
export function getViewport(size, view) {
  const unit = BASE_UNIT_SIZE * view.zoom;
  return {
    unit,
    cx: size.width / 2 + view.pan.x,
    cy: size.height / 2 + view.pan.y,
    width: size.width,
    height: size.height,
  };
}

/** Ekranın 100px dışına çıkan top "kayboldu" sayılır (eski davranış). */
export function screenBounds(vp, marginPx = 100) {
  return {
    minX: (-marginPx - vp.cx) / vp.unit,
    maxX: (vp.width + marginPx - vp.cx) / vp.unit,
    minY: (vp.cy - vp.height - marginPx) / vp.unit,
    maxY: (vp.cy + marginPx) / vp.unit,
  };
}

function drawGrid(ctx, vp, labels = true) {
  const { unit, cx, cy, width, height } = vp;
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, width, height);
  ctx.font = LABEL_FONT;
  const startX = Math.floor(-cx / unit) - 1;
  const endX = Math.ceil((width - cx) / unit) + 1;
  const startY = Math.floor((cy - height) / unit) - 1;
  const endY = Math.ceil(cy / unit) + 1;

  // Kareli defter: her birim bir kare, her 5 birimde biraz daha koyu çizgi.
  for (let x = startX; x <= endX; x++) {
    ctx.strokeStyle = x % 5 === 0 ? '#b9cbe6' : COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx + x * unit, 0); ctx.lineTo(cx + x * unit, height); ctx.stroke();
  }
  for (let y = startY; y <= endY; y++) {
    ctx.strokeStyle = y % 5 === 0 ? '#b9cbe6' : COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, cy - y * unit); ctx.lineTo(width, cy - y * unit); ctx.stroke();
  }

  // Eksenler: kurşunkalem
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.pencil;
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(width, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, height); ctx.stroke();

  if (labels) {
    ctx.fillStyle = COLORS.pencilSoft;
    // Çok sık etiket olmasın: birim küçükse atlayarak yaz.
    const step = unit < 22 ? 5 : unit < 40 ? 2 : 1;
    for (let x = startX; x <= endX; x++) if (x !== 0 && x % step === 0) ctx.fillText(x, cx + x * unit + 3, cy + 14);
    for (let y = startY; y <= endY; y++) if (y !== 0 && y % step === 0) ctx.fillText(y, cx + 5, cy - y * unit - 4);
    ctx.fillText('0', cx + 4, cy + 14);
  }
}

// Dünya dikdörtgenini ekrana çevirir; sonsuz kenarları ekranın biraz dışına kırpar.
function toScreenRect(vp, x1, x2, y1, y2) {
  const { unit, cx, cy, width, height } = vp;
  const left = Math.max(cx + x1 * unit, -10);
  const right = Math.min(cx + x2 * unit, width + 10);
  const top = Math.max(cy - y2 * unit, -10);
  const bottom = Math.min(cy - y1 * unit, height + 10);
  return right > left && bottom > top ? { left, top, w: right - left, h: bottom - top } : null;
}

function drawEditorExtras(ctx, vp, obstacles, selectedIndex, handleSize = 8) {
  ctx.save();
  // Hareketli duvarların gidip geleceği aralık: soluk kesik çizgi.
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(207, 58, 43, 0.55)';
  for (const o of obstacles) {
    if (!o.oscillate) continue;
    const a = o.oscillate.amplitude;
    const r = toScreenRect(vp, o.x1, o.x2, o.y1 - a, o.y2 + a);
    if (r) ctx.strokeRect(r.left, r.top, r.w, r.h);
  }
  ctx.setLineDash([]);

  const sel = selectedIndex != null ? obstacles[selectedIndex] : null;
  const r = sel && toScreenRect(vp, sel.x1, sel.x2, sel.y1, sel.y2);
  if (r) {
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(r.left - 3, r.top - 3, r.w + 6, r.h + 6);
    ctx.fillStyle = COLORS.ink;
    for (const c of cornerPoints(sel)) {
      ctx.fillRect(vp.cx + c.x * vp.unit - handleSize / 2, vp.cy - c.y * vp.unit - handleSize / 2, handleSize, handleSize);
    }
  }
  ctx.restore();
}

function drawObstacles(ctx, vp, obstacles, time, editor) {
  for (const o of obstacles) {
    // Editörde duvarlar taban konumunda durur.
    const dy = editor ? 0 : obstacleOffset(o, time);
    const r = toScreenRect(vp, o.x1, o.x2, o.y1 + dy, o.y2 + dy);
    if (!r) continue;

    // Kırmızı kalemle taranmış blok
    ctx.save();
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(r.left, r.top, r.w, r.h);
    ctx.beginPath(); ctx.rect(r.left, r.top, r.w, r.h); ctx.clip();
    ctx.strokeStyle = 'rgba(207, 58, 43, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let d = -r.h; d < r.w; d += 9) { ctx.moveTo(r.left + d, r.top + r.h); ctx.lineTo(r.left + d + r.h, r.top); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = o.oscillate ? 3 : 2.5;
    ctx.setLineDash(o.oscillate ? [10, 5] : []);
    ctx.strokeRect(r.left, r.top, r.w, r.h);
    ctx.setLineDash([]);
  }
}

// Çok uzaklaşınca (telefon) top ve portal kaybolmasın: en küçük çizim boyutu.
const markerScale = (zoom) => Math.max(zoom, 0.5);

function drawPortal(ctx, vp, target, viewZoom, time = 0, pulse = true) {
  const zoom = markerScale(viewZoom);
  const tx = vp.cx + target.x * vp.unit;
  const ty = vp.cy - target.y * vp.unit;
  // Nabız: dışa doğru genişleyip sönen halka, portalın yerini belli eder.
  const phase = (time * 0.8) % 1;
  if (pulse) {
    ctx.beginPath(); ctx.ellipse(tx, ty, (24 + phase * 18) * zoom, (8 + phase * 6) * zoom, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(38, 42, 51, ${0.45 * (1 - phase)})`; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // Fosforlu kalemle boyanmış delik
  ctx.beginPath(); ctx.ellipse(tx, ty, 24 * zoom, 8 * zoom, 0, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.marker; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.pencil; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(tx, ty, 12 * zoom, 3.5 * zoom, 0, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.pencil; ctx.fill();
}

// İpucu: çözüm eğrisi soluk kesik çizgi.
function drawHint(ctx, vp, fn) {
  ctx.save();
  // Fosforlu kalem darbesi: kalın, yarı saydam sarı
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255, 214, 10, 0.5)';
  ctx.beginPath();
  let penDown = false;
  for (let sx = 0; sx < vp.width; sx += 3) {
    const y = fn((sx - vp.cx) / vp.unit);
    if (!Number.isFinite(y)) { penDown = false; continue; }
    const sy = vp.cy - y * vp.unit;
    if (penDown) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
    penDown = true;
  }
  ctx.stroke();
  ctx.restore();
}

function drawFunction(ctx, vp, fn, color) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let penDown = false;
  for (let sx = 0; sx < vp.width; sx += 2) {
    const y = fn((sx - vp.cx) / vp.unit);
    // Tanımsız noktada (NaN) çizgiyi kes, sonra yeniden başla.
    if (!Number.isFinite(y)) { penDown = false; continue; }
    const sy = vp.cy - y * vp.unit;
    if (penDown) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
    penDown = true;
  }
  ctx.stroke();
}

function drawTrail(ctx, vp, points, viewZoom) {
  if (!points || points.length < 2) return;
  const zoom = markerScale(viewZoom);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < points.length; i++) {
    const t = i / points.length;
    ctx.beginPath();
    ctx.moveTo(vp.cx + points[i - 1].x * vp.unit, vp.cy - points[i - 1].y * vp.unit);
    ctx.lineTo(vp.cx + points[i].x * vp.unit, vp.cy - points[i].y * vp.unit);
    ctx.strokeStyle = `rgba(95, 102, 115, ${0.35 * t})`;
    ctx.lineWidth = 6 * zoom * t;
    ctx.stroke();
  }
  ctx.restore();
}

function drawGhost(ctx, vp, points) {
  if (!points || points.length < 2) return;
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(95, 102, 115, 0.45)';
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = vp.cx + p.x * vp.unit;
    const y = vp.cy - p.y * vp.unit;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  // Düştüğü yer: küçük çarpı
  const end = points[points.length - 1];
  const ex = vp.cx + end.x * vp.unit;
  const ey = vp.cy - end.y * vp.unit;
  ctx.setLineDash([]);
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ex - 7, ey - 7); ctx.lineTo(ex + 7, ey + 7); ctx.moveTo(ex + 7, ey - 7); ctx.lineTo(ex - 7, ey + 7); ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, vp, particles, viewZoom) {
  if (!particles || particles.length === 0) return;
  const zoom = markerScale(viewZoom);
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.life > 0.5 ? COLORS.marker : COLORS.ink;
    ctx.beginPath();
    ctx.arc(vp.cx + p.x * vp.unit, vp.cy - p.y * vp.unit, 3.5 * zoom * (0.5 + p.life), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBall(ctx, vp, ball, viewZoom) {
  const zoom = markerScale(viewZoom);
  const x = vp.cx + ball.x * vp.unit;
  const y = vp.cy - ball.y * vp.unit;
  const r = 12 * zoom;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.red;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.pencil;
  ctx.stroke();
  // Küçük parlama
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fill();
}

function drawStars(ctx, vp, stars, collected, viewZoom) {
  const r = 13 * Math.max(viewZoom, 0.65);
  stars.forEach((star, i) => {
    const got = collected?.has(i);
    const x = vp.cx + star.x * vp.unit;
    const y = vp.cy - star.y * vp.unit;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const angle = -Math.PI / 2 + (k * Math.PI) / 5;
      const radius = k % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.fillStyle = got ? COLORS.marker : COLORS.paper;
    ctx.fill();
    ctx.setLineDash(got ? [] : [4, 3]);
    ctx.strokeStyle = COLORS.pencil;
    ctx.stroke();
    ctx.setLineDash([]);
  });
}

// Matematik gözlüğü: x noktasındaki teğet, eğim üçgeni (Δx = 1) ve değerler.
function drawLens(ctx, vp, fn, x, points) {
  const sx = (wx) => vp.cx + wx * vp.unit;
  const sy = (wy) => vp.cy - wy * vp.unit;
  ctx.save();
  for (const p of points) {
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.paper; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.ink; ctx.stroke();
  }
  const y = fn(x);
  const m = slopeAt(fn, x);
  if (Number.isFinite(y) && Number.isFinite(m)) {
    // Teğetin ekrandaki boyu eğimden bağımsız olsun.
    const half = 90 / Math.hypot(1, m) / vp.unit;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sx(x - half), sy(y - m * half)); ctx.lineTo(sx(x + half), sy(y + m * half)); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(sx(x), sy(y)); ctx.lineTo(sx(x + 1), sy(y)); ctx.lineTo(sx(x + 1), sy(y + m)); ctx.stroke();
    ctx.setLineDash([]);

    const lines = [`x = ${formatNumber(x)}`, `y = ${formatNumber(y)}`, `eğim = ${formatNumber(m)}`];
    const w = 112;
    const h = 66;
    const left = Math.min(Math.max(sx(x) + 24, 8), vp.width - w - 8);
    // Üst köşedeki butonların altında kalsın.
    const top = Math.min(Math.max(sy(y) - h - 34, 72), vp.height - h - 8);
    ctx.fillStyle = COLORS.paper;
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 2;
    ctx.fillRect(left, top, w, h);
    ctx.strokeRect(left, top, w, h);
    ctx.fillStyle = COLORS.pencil;
    ctx.font = '700 15px Kalam, cursive';
    lines.forEach((line, i) => ctx.fillText(line, left + 10, top + 21 + i * 19));
  }
  ctx.restore();
}

// Elle çizilen yol (henüz denkleme çevrilmemiş).
function drawSketch(ctx, vp, points) {
  ctx.save();
  ctx.strokeStyle = COLORS.pencilSoft;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const p of points) ctx.lineTo(vp.cx + p.x * vp.unit, vp.cy - p.y * vp.unit);
  ctx.stroke();
  ctx.restore();
}

/** editor: { selectedIndex } verilirse duvarlar sabit, salınım aralığı ve seçim tutamaçları çizilir. */
export function drawScene(ctx, vp, { fn, lineColor, ball, target, obstacles, zoom, time, editor, trail, ghost, particles, hideBall, hintFn, stars, collected, lens, sketch, labels = true, pulse = true }) {
  ctx.clearRect(0, 0, vp.width, vp.height);
  drawGrid(ctx, vp, labels);
  drawObstacles(ctx, vp, obstacles, time, editor);
  if (editor) drawEditorExtras(ctx, vp, obstacles, editor.selectedIndex, editor.handleSize);
  drawPortal(ctx, vp, target, zoom, time, pulse);
  if (hintFn) drawHint(ctx, vp, hintFn);
  drawFunction(ctx, vp, fn, lineColor);
  if (sketch?.length > 1) drawSketch(ctx, vp, sketch);
  if (stars) drawStars(ctx, vp, stars, collected, zoom);
  drawGhost(ctx, vp, ghost);
  drawTrail(ctx, vp, trail, zoom);
  if (!hideBall) drawBall(ctx, vp, ball, zoom);
  if (lens) drawLens(ctx, vp, fn, lens.x, lens.points);
  drawParticles(ctx, vp, particles, zoom);
}
