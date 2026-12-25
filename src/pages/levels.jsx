import { useNavigate } from 'react-router-dom';
import { getBestStars, getBestTimes, getCompletedLevels, getUnlockedLevel } from '../engine/progress';
import { LEVELS } from '../game/levels';
import Stars from '../components/Stars';
import LevelPreview from '../components/LevelPreview';
import { sentenceCase } from '../game/text';

export default function Levels() {
  const navigate = useNavigate();
  const unlocked = getUnlockedLevel();
  const completed = getCompletedLevels();
  const times = getBestTimes();
  const stars = getBestStars();

  return (
    <div className="min-h-[100dvh] paper-grid px-4 py-6 md:px-10 md:py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8">
          <h1 className="font-hand font-bold text-4xl md:text-5xl text-ink">Bölümler</h1>
          <button onClick={() => navigate('/')} className="btn btn-sm">Ana sayfa</button>
        </div>

        <ol className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-5">
          {LEVELS.map((level, i) => {
            const isLocked = level.id > unlocked;
            const isDone = completed.includes(level.id);
            // Kartlar defter sayfasına yapıştırılmış gibi hafif eğik dursun.
            const tilt = ['-rotate-1', 'rotate-1', 'rotate-0', '-rotate-[0.5deg]', 'rotate-[0.6deg]'][i % 5];
            return (
              <li key={level.id}>
                <button
                  disabled={isLocked}
                  onClick={() => navigate(`/lvl${level.id}`)}
                  aria-label={isLocked ? `Bölüm ${level.id} (kilitli)` : `Bölüm ${level.id}: ${level.name}${isDone ? ' (tamamlandı)' : ''}`}
                  className={`w-full h-36 md:h-40 relative overflow-hidden border-2 rounded-md text-left transition-transform ${tilt} ${
                    isLocked
                      ? 'border-dashed border-pencil/30 bg-paper/60 text-pencil-faint cursor-not-allowed'
                      : 'border-pencil bg-sheet shadow-[3px_3px_0_#262a33] hover:-translate-y-0.5 hover:rotate-0'
                  }`}
                >
                  {!isLocked && <LevelPreview level={level} className="absolute inset-0 w-full h-full opacity-70 pointer-events-none" />}
                  <span className="absolute inset-x-0 bottom-0 px-3 py-2 bg-sheet/90 border-t-2 border-dashed border-pencil/25 flex items-baseline gap-2">
                    <span className="font-hand font-bold text-2xl leading-none">{level.id}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{isLocked ? 'Kilitli' : sentenceCase(level.name)}</span>
                  </span>
                  {isDone && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-1 bg-sheet/90 rounded text-right leading-none">
                      <Stars count={stars[level.id] ?? 0} />
                      {times[level.id] != null && <span className="block mt-1 font-hand font-bold">{times[level.id].toFixed(2)} sn</span>}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-8 text-sm text-pencil-soft">Bir bölümü bitirince sıradaki açılır. En iyi süren ve en çok yıldızın saklanır.</p>
      </div>
    </div>
  );
}
