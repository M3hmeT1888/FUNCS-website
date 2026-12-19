import { useNavigate } from 'react-router-dom';
import { getBestTimes, getCompletedLevels, getUnlockedLevel } from '../engine/progress';
import { LEVELS } from '../game/levels';
import LevelPreview from '../components/LevelPreview';

export default function Levels() {
  const navigate = useNavigate();
  const unlocked = getUnlockedLevel();
  const completed = getCompletedLevels();
  const times = getBestTimes();

  return (
    <div className="min-h-[100dvh] bg-[#020617] p-4 md:p-8 font-mono text-slate-300">
      <button
        onClick={() => navigate('/')}
        className="mb-8 md:mb-12 py-2 text-blue-500 hover:text-white transition-colors hover:underline tracking-widest"
      >
        ← ANA MENÜ
      </button>

      <h2 className="text-3xl md:text-4xl font-black text-center mb-8 md:mb-12 uppercase italic tracking-widest">BÖLÜMLER</h2>

      <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {LEVELS.map((level) => {
          const isLocked = level.id > unlocked;
          const isDone = completed.includes(level.id);
          return (
            <button
              key={level.id}
              disabled={isLocked}
              onClick={() => navigate(`/lvl${level.id}`)}
              aria-label={isLocked ? `Bölüm ${level.id} (kilitli)` : `Bölüm ${level.id}: ${level.name}${isDone ? ' (tamamlandı)' : ''}`}
              className={`h-32 md:h-40 rounded-2xl border-2 flex flex-col items-center justify-center p-4 transition-all duration-300 relative overflow-hidden group
                ${isLocked
                  ? 'border-slate-800/50 text-slate-800 bg-slate-900/20 cursor-not-allowed'
                  : 'border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:scale-105'
                }
              `}
            >
              {!isLocked && (
                <LevelPreview level={level} className="absolute inset-0 w-full h-full opacity-40 group-hover:opacity-15 transition-opacity pointer-events-none" />
              )}
              {isDone && (
                <span aria-hidden="true" className="absolute z-10 top-2 right-2 w-6 h-6 rounded-full bg-emerald-500 text-slate-950 group-hover:bg-slate-950 group-hover:text-emerald-400 text-xs font-black flex items-center justify-center">✓</span>
              )}
              <span className="relative text-4xl font-black mb-2 drop-shadow-[0_2px_6px_rgba(2,6,23,0.9)]">{isLocked ? '🔒' : level.id}</span>
              {!isLocked && (
                <span className="relative text-[10px] font-bold text-center tracking-widest uppercase opacity-90 group-hover:text-slate-900 mt-2 drop-shadow-[0_1px_4px_rgba(2,6,23,0.9)]">
                  {level.name}
                </span>
              )}
              {!isLocked && times[level.id] != null && (
                <span className="relative mt-1 text-[10px] font-bold text-amber-400/80 group-hover:text-slate-900 tracking-widest">⏱ {times[level.id].toFixed(2)} sn</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
