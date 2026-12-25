// Matematik gözlüğü açık mı: tercih bütün modlarda ve sonraki ziyarette hatırlanır.
const KEY = 'mathLens';

export function isLensOn() {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setLensOn(on) {
  try {
    window.localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Kaydedilemedi.
  }
}
