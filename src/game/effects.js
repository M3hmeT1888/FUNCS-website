// Görsel efektlerin durumu (top izi, kazanma parçacıkları). Fiziği etkilemez; dünya koordinatında tutulur.

const MIN_TRAIL_STEP = 0.05; // Bu mesafeden yakın noktalar ize eklenmez.
const PARTICLE_LIFE = 0.9; // saniye
const PARTICLE_GRAVITY = 6; // birim/s²

export function createTrail(max = 40) {
  const trail = {
    points: [],
    push(p) {
      const last = trail.points[trail.points.length - 1];
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < MIN_TRAIL_STEP) return;
      trail.points.push({ x: p.x, y: p.y });
      if (trail.points.length > max) trail.points.shift();
    },
    clear() {
      trail.points.length = 0;
    },
  };
  return trail;
}

export function createBurst(at, count = 28, rng = Math.random) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + rng() * 0.4;
    const speed = 2 + rng() * 4;
    return { x: at.x, y: at.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + 2, life: 1 };
  });
}

export function stepParticles(particles, dt) {
  const out = [];
  for (const p of particles) {
    const life = p.life - dt / PARTICLE_LIFE;
    if (life <= 0) continue;
    const vy = p.vy - PARTICLE_GRAVITY * dt;
    out.push({ x: p.x + p.vx * dt, y: p.y + vy * dt, vx: p.vx * 0.98, vy, life });
  }
  return out;
}
