// Bölüm kilidi ilerlemesi. Sadece ileri gider: eski bir bölümü tekrar oynamak kilitleri geri kapatmaz.
const KEY = 'unlockedLevel';

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // Bazı gizli sekmelerde localStorage erişimi hata fırlatır.
  }
}

export function getUnlockedLevel(storage = defaultStorage()) {
  try {
    const value = parseInt(storage?.getItem(KEY), 10);
    return Number.isFinite(value) && value >= 1 ? value : 1;
  } catch {
    return 1;
  }
}

export function unlockLevel(level, storage = defaultStorage()) {
  const next = Math.max(getUnlockedLevel(storage), level);
  try {
    storage?.setItem(KEY, String(next));
  } catch {
    // Kaydedilemedi: oyun yine de oynanabilir.
  }
  return next;
}

const COMPLETED_KEY = 'completedLevels';
const HIGH_SCORE_KEY = 'infiniteHighScore';

export function getCompletedLevels(storage = defaultStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(COMPLETED_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const valid = raw.filter((n) => Number.isInteger(n) && n >= 1);
    return [...new Set(valid)].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function markCompleted(level, storage = defaultStorage()) {
  const list = getCompletedLevels(storage);
  if (!list.includes(level)) list.push(level);
  list.sort((a, b) => a - b);
  try {
    storage?.setItem(COMPLETED_KEY, JSON.stringify(list));
  } catch {
    // Kaydedilemedi.
  }
  return list;
}

export function getHighScore(storage = defaultStorage()) {
  try {
    const value = parseInt(storage?.getItem(HIGH_SCORE_KEY), 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

// Skoru rekorla karşılaştırır; daha yüksekse kaydeder.
export function submitScore(score, storage = defaultStorage()) {
  const best = getHighScore(storage);
  if (score <= best) return { best, isNew: false };
  try {
    storage?.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // Kaydedilemedi.
  }
  return { best: score, isNew: true };
}
