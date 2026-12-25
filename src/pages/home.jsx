import { useNavigate } from 'react-router-dom';
import HeroBackground from '../components/HeroBackground';
import { getBestStars, getCompletedLevels, getHighScore, getUnlockedLevel } from '../engine/progress';
import { LEVEL_COUNT } from '../game/levels';
import { currentStreak, dateKey } from '../engine/daily';

export default function Home() {
  const navigate = useNavigate();
  const completed = getCompletedLevels().filter((id) => id <= LEVEL_COUNT).length;
  const best = getHighScore();
  const stars = Object.values(getBestStars()).reduce((sum, n) => sum + n, 0);
  const streak = currentStreak(dateKey());
  // Kaldığı yerden devam: açık olan en son bölüm (oyun bittiyse bölüm listesi).
  const next = Math.min(getUnlockedLevel(), LEVEL_COUNT);
  const allDone = completed === LEVEL_COUNT;

  // Defterin "içindekiler" sayfası: her satır bir mod, sağda o moddaki durumun.
  const contents = [
    { path: '/levels', title: 'Bölümler', desc: 'Duvarların arasından portala yol çiz.', stat: `${completed} / ${LEVEL_COUNT}` },
    { path: '/daily', title: 'Günün bulmacası', desc: 'Herkese aynı soru, her gün yenisi.', stat: streak > 0 ? `${streak} gün seri` : 'Bugün çöz' },
    { path: '/infinitemode', title: 'Sonsuz mod', desc: 'Rastgele turlar, giderek artan duvarlar.', stat: `Rekor ${best}` },
    { path: '/sandbox', title: 'Tasarla', desc: 'Kendi bölümünü kur, dene, kaydet.', stat: 'Serbest' },
    { path: '/karne', title: 'Karne', desc: 'Notların, yıldızların ve rozetlerin.', stat: `${stars} / ${LEVEL_COUNT * 3} yıldız` },
  ];

  return (
    <div className="min-h-[100dvh] paper-grid relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-y-0 left-6 md:left-20 w-0.5 bg-margin" />
      <main className="relative z-10 pt-10 md:pt-16 pb-12">
        <div className="pl-12 pr-5 md:pl-32 md:pr-10 max-w-6xl">
        <h1 className="font-hand font-bold text-ink text-[clamp(3.25rem,11vw,8rem)] leading-[0.95] -rotate-1 origin-left">BaldıkFuncs</h1>
        <p className="mt-4 max-w-md text-lg md:text-xl leading-snug">
          Bir fonksiyon yaz, top o eğrinin üstünde yuvarlansın. Duvarlara çarpmadan <span className="marked">sarı portala</span> ulaştır.
        </p>
        <button onClick={() => navigate(allDone ? '/levels' : `/lvl${next}`)} className="btn btn-ink mt-6 px-10 py-4 text-2xl">
          {allDone ? 'Bölümlere dön' : next > 1 ? `Devam et: Bölüm ${next}` : 'Oyna'}
        </button>
        </div>

        {/* Resim: deftere çizilmiş eğride yuvarlanıp portala düşen top */}
        <div className="relative h-[30vh] min-h-[190px] max-h-[320px] my-2">
          <HeroBackground />
        </div>

        <section className="pl-12 pr-5 md:pl-32 md:pr-10 max-w-[56rem]" aria-labelledby="contents-title">
          <h2 id="contents-title" className="font-hand font-bold text-3xl mb-3">İçindekiler</h2>
          <ul className="bg-sheet/90 border-2 border-pencil rounded-md divide-y-2 divide-dashed divide-pencil/25" data-testid="home-stats">
            {contents.map((c) => (
              <li key={c.path}>
                <button
                  onClick={() => navigate(c.path)}
                  className="w-full text-left px-4 py-3 md:px-5 md:py-4 flex items-baseline gap-3 hover:bg-ink-light focus-visible:bg-ink-light transition-colors"
                >
                  <span className="min-w-0 flex-1">
                    <span className="font-hand font-bold text-2xl text-ink leading-none">{c.title}</span>
                    <span className="block text-sm text-pencil-soft mt-1">{c.desc}</span>
                  </span>
                  <span className="shrink-0 font-hand text-lg text-pencil">{c.stat}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
