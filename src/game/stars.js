// Yıldızlar: eğrinin geçmesi gereken noktalar. Hepsini toplayan oyuncu "yıldızlı pekiyi" alır.
export const STARS_PER_LEVEL = 3;
// Portaldan küçük: yakın ama yanlış bir fonksiyon yıldızı kaçırsın.
export const STAR_RADIUS = 0.4;

/** Topun değdiği yıldızların sırasını `collected` kümesine ekler; yeni yıldız alındıysa true. */
export function collectStars(ball, stars, collected) {
  let hit = false;
  stars?.forEach((star, i) => {
    if (collected.has(i) || Math.hypot(ball.x - star.x, ball.y - star.y) > STAR_RADIUS) return;
    collected.add(i);
    hit = true;
  });
  return hit;
}

const WORDS = ['Geçtin', 'İyi', 'Çok iyi', 'Yıldızlı pekiyi!'];

/** Bölümü bitirmek 70, her yıldız 10 puan. */
export function gradeFor(stars) {
  const n = Math.min(STARS_PER_LEVEL, Math.max(0, Math.trunc(stars) || 0));
  return { score: 70 + n * 10, word: WORDS[n] };
}
