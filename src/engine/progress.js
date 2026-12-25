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
  let value = 1;
  try {
    const stored = parseInt(storage?.getItem(KEY), 10);
    if (Number.isFinite(stored) && stored >= 1) value = stored;
  } catch {
    return 1;
  }
  // Oyuna sonradan bölüm eklendiyse: eski finali bitiren oyuncu için sonraki bölüm de açıktır.
  const completed = getCompletedLevels(storage);
  if (completed.length) value = Math.max(value, completed[completed.length - 1] + 1);
  return value;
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

const TIMES_KEY = 'bestTimes';

/** Bölüm id → en iyi süre (saniye). */
export function getBestTimes(storage = defaultStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(TIMES_KEY) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      const id = Number(k);
      if (Number.isInteger(id) && id >= 1 && typeof v === 'number' && Number.isFinite(v) && v > 0) out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function submitTime(level, seconds, storage = defaultStorage()) {
  const times = getBestTimes(storage);
  const prev = times[level];
  if (prev != null && seconds >= prev) return { best: prev, isNew: false };
  times[level] = seconds;
  try {
    storage?.setItem(TIMES_KEY, JSON.stringify(times));
  } catch {
    // Kaydedilemedi.
  }
  return { best: seconds, isNew: true };
}

const TUTORIAL_KEY = 'tutorialSeen';

export function hasSeenTutorial(storage = defaultStorage()) {
  try {
    return storage ? storage.getItem(TUTORIAL_KEY) === '1' : true;
  } catch {
    return true; // Kaydedilemiyorsa her girişte tekrar çıkmasın.
  }
}

export function markTutorialSeen(storage = defaultStorage()) {
  try {
    storage?.setItem(TUTORIAL_KEY, '1');
  } catch {
    // Kaydedilemedi.
  }
}

const STARS_KEY = 'bestStars';

/** Bölüm id → toplanan en çok yıldız (0-3). */
export function getBestStars(storage = defaultStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(STARS_KEY) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      const id = Number(k);
      if (Number.isInteger(id) && id >= 1 && Number.isInteger(v) && v >= 0 && v <= 3) out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function submitStars(level, stars, storage = defaultStorage()) {
  const all = getBestStars(storage);
  const best = Math.max(all[level] ?? 0, stars);
  all[level] = best;
  try {
    storage?.setItem(STARS_KEY, JSON.stringify(all));
  } catch {
    // Kaydedilemedi.
  }
  return best;
}

const NAME_KEY = 'studentName';

export function getStudentName(storage = defaultStorage()) {
  try {
    return (storage?.getItem(NAME_KEY) ?? '').slice(0, 40);
  } catch {
    return '';
  }
}

export function setStudentName(name, storage = defaultStorage()) {
  try {
    storage?.setItem(NAME_KEY, name.slice(0, 40));
  } catch {
    // Kaydedilemedi.
  }
}
