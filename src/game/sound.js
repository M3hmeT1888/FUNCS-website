// Oyun sesleri: Web Audio ile anlık üretilir (ses dosyası indirilmez).
const KEY = 'muted';

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function isMuted(storage = defaultStorage()) {
  try {
    return storage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setMuted(muted, storage = defaultStorage()) {
  try {
    storage?.setItem(KEY, muted ? '1' : '0');
  } catch {
    // Kaydedilemedi.
  }
}

let ctx = null;
function audio() {
  if (ctx) return ctx;
  const Ctor = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
  if (!Ctor) return null;
  ctx = new Ctor();
  return ctx;
}

// Kısa bir ton: frekans kayması ve sönümle.
function tone(ac, { from, to = from, start = 0, duration = 0.15, type = 'sine', volume = 0.15 }) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(to, t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

const SOUNDS = {
  start: (ac) => tone(ac, { from: 300, to: 600, duration: 0.12, type: 'triangle', volume: 0.12 }),
  star: (ac) => tone(ac, { from: 880, to: 1320, duration: 0.14, type: 'triangle', volume: 0.12 }),
  dead: (ac) => tone(ac, { from: 220, to: 60, duration: 0.3, type: 'sawtooth', volume: 0.08 }),
  win: (ac) => [523, 659, 784, 1047].forEach((f, i) => tone(ac, { from: f, start: i * 0.08, duration: 0.25, type: 'triangle', volume: 0.12 })),
};

/** Sesi çalar; sessizdeyse, desteklenmiyorsa veya hata olursa sessizce geçer. */
export function playSound(name) {
  const play = SOUNDS[name];
  if (!play || isMuted()) return;
  try {
    const ac = audio();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    play(ac);
  } catch {
    // Ses çalınamadı: oyun devam eder.
  }
}
