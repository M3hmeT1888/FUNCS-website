import { useNavigate } from 'react-router-dom';
import HeroBackground from '../components/HeroBackground';
import { getCompletedLevels, getHighScore, getUnlockedLevel } from '../engine/progress';
import { LEVEL_COUNT } from '../game/levels';
import { currentStreak, dateKey } from '../engine/daily';

const MODES = [
  { path: '/levels', title: 'Bölümler', desc: 'Engelleri aş, portala ulaş.', color: 'emerald' },
  { path: '/daily', title: 'Günlük', desc: 'Herkese aynı bulmaca, serini büyüt.', color: 'amber' },
  { path: '/infinitemode', title: 'Sonsuz Mod', desc: 'Rastgele konumlar, rekorunu kır.', color: 'purple' },
  { path: '/sandbox', title: 'Tasarla', desc: 'Kendi bölümünü kur ve dene.', color: 'blue' },
];

// Tailwind sınıfları tam yazılmalı (dinamik birleştirme derlemede silinir).
const COLOR = {
  emerald: 'border-emerald-600/70 text-emerald-400 hover:bg-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
  purple: 'border-purple-600/70 text-purple-400 hover:bg-purple-600 shadow-[0_0_20px_rgba(147,51,234,0.15)]',
  amber: 'border-amber-500/70 text-amber-400 hover:bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.15)]',
  blue: 'border-blue-600/70 text-blue-400 hover:bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.15)]',
};

const STEPS = [
  ['1', 'Denklemi yaz', 'y = -0.5x + 1'],
  ['2', 'Topu bırak', 'Çizgi üstünde yuvarlanır'],
  ['3', 'Portala ulaştır', 'Lazerlere değmeden'],
];

export default function Home() {
  const navigate = useNavigate();
  const completed = getCompletedLevels().filter((id) => id <= LEVEL_COUNT).length;
  const best = getHighScore();
  const streak = currentStreak(dateKey());
  // Kaldığı yerden devam: açık olan en son bölüm (oyun bittiyse 1. bölüm).
  const next = Math.min(getUnlockedLevel(), LEVEL_COUNT);
  const allDone = completed === LEVEL_COUNT;

  return (
    <div className="min-h-[100dvh] bg-[#020617] flex flex-col items-center justify-center px-4 py-10 text-center overflow-hidden relative font-mono">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/25 via-[#020617] to-[#020617]" />
      <HeroBackground />

      <main className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-8 md:gap-10">
        <div>
          <h1 className="text-5xl sm:text-7xl md:text-8xl font-black text-white tracking-tighter italic uppercase drop-shadow-2xl break-words">
            SAİP<span className="text-blue-500">FUNCS.CO</span>
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-400 tracking-[0.25em] uppercase">Matematikle yol çiz, fizikle kazan</p>
        </div>

        <button
          onClick={() => navigate(allDone ? '/levels' : `/lvl${next}`)}
          className="px-12 py-4 md:px-16 md:py-5 bg-blue-600 text-white text-lg md:text-xl font-black rounded-xl uppercase tracking-[0.3em] shadow-[0_0_40px_rgba(37,99,235,0.45)] hover:bg-blue-500 hover:scale-105 active:scale-95 transition-all"
        >
          {allDone ? 'Tekrar Oyna' : next > 1 ? `Devam Et · ${next}` : 'Oyna'}
        </button>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 w-full">
          {MODES.map((m) => (
            <button
              key={m.path}
              onClick={() => navigate(m.path)}
              className={`group px-5 py-4 md:py-5 bg-[#020617]/80 backdrop-blur border-2 rounded-xl hover:text-white transition-all hover:scale-105 ${COLOR[m.color]}`}
            >
              <span className="block font-bold uppercase tracking-widest">{m.title}</span>
              <span className="block mt-1 text-[11px] text-slate-500 group-hover:text-white/80">{m.desc}</span>
            </button>
          ))}
        </div>

        <ol className="hidden sm:grid grid-cols-3 gap-4 w-full text-left">
          {STEPS.map(([n, title, sub]) => (
            <li key={n} className="flex gap-3 items-start p-3 rounded-lg border border-slate-800/80 bg-slate-950/60 backdrop-blur">
              <span className="w-6 h-6 shrink-0 rounded-full bg-slate-800 text-blue-400 text-xs font-black flex items-center justify-center">{n}</span>
              <span>
                <span className="block text-xs font-bold text-slate-200 uppercase tracking-wider">{title}</span>
                <span className="block text-[11px] text-slate-500 mt-0.5">{sub}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="flex gap-6 text-[11px] text-slate-500 uppercase tracking-widest" data-testid="home-stats">
          <span>Bölüm <span className="text-emerald-400 font-bold">{completed}/{LEVEL_COUNT}</span></span>
          <span>Rekor <span className="text-purple-400 font-bold">{best}</span></span>
          <span>Seri <span className="text-amber-400 font-bold">{streak}</span></span>
        </div>
      </main>
    </div>
  );
}
