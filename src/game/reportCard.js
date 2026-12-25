// Karne: kayıtlı ilerlemeden notları, ortalamayı ve rozetleri hesaplar. Ayrı bir kayıt tutmaz.
import { gradeFor } from './stars';

export function buildReport({ levels, completed, stars, times, highScore, streak, customCount }) {
  const rows = levels.map((level) => {
    const done = completed.includes(level.id);
    const n = done ? stars[level.id] ?? 0 : 0;
    return { id: level.id, name: level.name, done, stars: n, time: times[level.id] ?? null, score: done ? gradeFor(n).score : null };
  });
  const graded = rows.filter((r) => r.done);
  const average = graded.length ? graded.reduce((s, r) => s + r.score, 0) / graded.length : null;
  const allDone = graded.length === rows.length;
  const perfect = graded.filter((r) => r.stars === 3).length;

  // Belge ancak bütün bölümler bitince verilir.
  const certificate = !allDone ? null : average >= 85 ? 'Takdir belgesi' : 'Teşekkür belgesi';

  const badges = [
    { name: 'İlk ders', how: 'Bir bölüm bitir', earned: graded.length >= 1 },
    { name: 'Yıldızlı pekiyi', how: 'Bir bölümde 3 yıldızı da topla', earned: perfect >= 1 },
    { name: 'Mezun', how: 'Bütün bölümleri bitir', earned: allDone },
    { name: 'Sınıf birincisi', how: 'Her bölümde 3 yıldız topla', earned: perfect === rows.length },
    { name: 'Duvar ustası', how: 'Sonsuz modda 6 skora ulaş', earned: highScore >= 6 },
    { name: 'Devamsızlık yok', how: 'Günün bulmacasını 3 gün üst üste çöz', earned: streak >= 3 },
    { name: 'Mimar', how: 'Tasarla’da bir bölüm kaydet', earned: customCount >= 1 },
  ];
  return { rows, average, certificate, badges };
}
