// Çözümü defter sayfası gibi bir PNG olarak indirir (hocaya veya arkadaşa göstermek için).
import { getStudentName } from '../engine/progress';
import { COLORS, drawScene, getViewport } from './render';
import { formatNumber } from './analysis';
import { sentenceCase } from './text';
import { defaultFitPoints, fitZoom } from './view';

const WIDTH = 1200;
const HEIGHT = 900;
const BOARD = { x: 60, y: 210, width: 1080, height: 600 };

export function drawPoster(ctx, { level, equation, fn, collected, grade, time, student }) {
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.beginPath(); ctx.rect(BOARD.x, BOARD.y, BOARD.width, BOARD.height); ctx.clip();
  ctx.translate(BOARD.x, BOARD.y);
  const zoom = fitZoom(BOARD, defaultFitPoints(level), level.zoom);
  drawScene(ctx, getViewport(BOARD, { zoom, pan: { x: 0, y: 0 } }), {
    fn, lineColor: COLORS.ink, ball: level.start, target: level.target, obstacles: level.obstacles ?? [],
    zoom, time: 0, stars: level.stars, collected, pulse: false,
  });
  ctx.restore();
  ctx.strokeStyle = COLORS.pencil;
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height);

  // Uzun metin sayfadan taşmasın: genişliğe sığana kadar yazıyı küçült.
  const write = (text, x, y, size, color, maxWidth) => {
    ctx.fillStyle = color;
    let px = size;
    do { ctx.font = `700 ${px}px Kalam, cursive`; px -= 2; } while (ctx.measureText(text).width > maxWidth && px > 12);
    ctx.fillText(text, x, y);
  };
  write(`y = ${equation}`, 60, 100, 68, COLORS.ink, 850);
  write(`Bölüm ${level.id}: ${sentenceCase(level.name)}, ${formatNumber(time)} saniye`, 60, 165, 32, COLORS.pencil, 850);
  write(student ? `${student}, BaldıkFuncs` : 'BaldıkFuncs', 60, 865, 32, COLORS.pencilSoft, 1080);

  ctx.save();
  ctx.translate(1030, 105);
  ctx.rotate(-0.16);
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(0, 0, 98, 72, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'center';
  write(String(grade.score), 0, 28, 84, COLORS.red, 170);
  ctx.restore();
}

export function savePoster(details) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  drawPoster(canvas.getContext('2d'), { ...details, student: getStudentName().trim() });
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `baldikfuncs-bolum-${details.level.id}.png`;
  link.click();
}
