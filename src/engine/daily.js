// Günlük bulmaca: tarihten tohumlanan, herkese aynı gelen duvarlı tur; sonuçlar ve gün serisi tarayıcıda.
import { generateRound } from '../game/infiniteRound';

const KEY = 'dailyResults';
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Metinden tekrarlanabilir rastgele sayı üreteci (mulberry32). */
export function seededRandom(seedText) {
  let a = 2166136261;
  for (let i = 0; i < seedText.length; i++) a = Math.imul(a ^ seedText.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Günün turu. Duvarsız tura düşerse farklı bir tohumla tekrar denenir (her gün duvarlı olsun). */
export function dailyRound(day) {
  for (let i = 0; i < 20; i++) {
    const round = generateRound(6, seededRandom(`${day}#${i}`));
    if (round.obstacles.length > 0) return round;
  }
  return generateRound(6, seededRandom(day));
}

export function getDailyResults(storage = defaultStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const [day, t] of Object.entries(raw)) {
      if (DAY_RE.test(day) && typeof t === 'number' && Number.isFinite(t) && t > 0) out[day] = t;
    }
    return out;
  } catch {
    return {};
  }
}

export function recordDaily(day, seconds, storage = defaultStorage()) {
  const results = getDailyResults(storage);
  const prev = results[day];
  if (prev != null && seconds >= prev) return { best: prev, isNew: false };
  results[day] = seconds;
  try {
    storage?.setItem(KEY, JSON.stringify(results));
  } catch {
    // Kaydedilemedi.
  }
  return { best: seconds, isNew: true };
}

function previousDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d - 1));
}

/** Ardışık çözülen gün sayısı. Bugün henüz çözülmediyse dünden geriye sayılır. */
export function currentStreak(today, storage = defaultStorage()) {
  const results = getDailyResults(storage);
  let day = results[today] != null ? today : previousDay(today);
  let streak = 0;
  while (results[day] != null) {
    streak++;
    day = previousDay(day);
  }
  return streak;
}

/** Şimdiye kadarki en uzun seri (seri bozulsa da rozet kaybolmasın). */
export function longestStreak(storage = defaultStorage()) {
  const results = getDailyResults(storage);
  return Object.keys(results).reduce((best, day) => Math.max(best, currentStreak(day, storage)), 0);
}
