import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { compileFunction } from '../engine/parser';
import { currentStreak, dailyRound, dateKey, getDailyResults, recordDaily } from '../engine/daily';
import { INFINITE_PHYSICS, WORLD_BOUNDS } from '../game/infiniteRound';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';

export default function DailyPage() {
  const navigate = useNavigate();
  // Sayfa açıkken gece yarısı geçse de aynı bulmaca kalır.
  const [today] = useState(() => dateKey());
  const round = useMemo(() => dailyRound(today), [today]);
  const level = useMemo(
    () => ({ ...INFINITE_PHYSICS, start: round.start, target: round.target, obstacles: round.obstacles }),
    [round],
  );
  const fitPoints = useMemo(() => {
    const points = [round.start, round.target];
    for (const o of round.obstacles) {
      for (const y of [o.y1, o.y2]) if (Number.isFinite(y)) points.push({ x: o.x1, y }, { x: o.x2, y });
    }
    return points;
  }, [round]);

  const [funcText, setFuncText] = useState('');
  const [autoRestart, setAutoRestart] = useState(false);
  const [best, setBest] = useState(() => getDailyResults()[today] ?? null);
  const [streak, setStreak] = useState(() => currentStreak(today));
  const [won, setWon] = useState(null); // { time, isNew }
  const { fn, error } = useMemo(() => compileFunction(funcText), [funcText]);

  const sim = useSimulation({
    level,
    fn,
    lineColor: '#f59e0b',
    autoRestart,
    fixedBounds: WORLD_BOUNDS,
    fitPoints,
    fitCenter: true,
    onStart: () => setWon(null),
    onWin: (time) => {
      const hadBest = best != null;
      const result = recordDaily(today, time);
      setBest(result.best);
      setStreak(currentStreak(today));
      setWon({ time, isNew: result.isNew && hadBest });
    },
  });

  const sidebar = (
    <>
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 font-mono" data-testid="daily-stats">
          <div className="p-2 md:p-3 rounded-xl border border-amber-500/30 bg-[#020617] text-center">
            <div className="text-[10px] text-amber-400 font-bold tracking-widest">SERİ</div>
            <div className="text-lg md:text-2xl font-black text-white">{streak} 🔥</div>
          </div>
          <div className="p-2 md:p-3 rounded-xl border border-amber-500/30 bg-[#020617] text-center">
            <div className="text-[10px] text-amber-400 font-bold tracking-widest">BUGÜN</div>
            <div className="text-lg md:text-2xl font-black text-white">{best != null ? `${best.toFixed(2)}` : '—'}</div>
          </div>
        </div>
        <EquationInput value={funcText} onChange={setFuncText} placeholder="Denklemi girin..." error={error}>
          * Bugünün bulmacası herkese aynı. Yarın yenisi gelir; her gün çözerek serini büyüt.
        </EquationInput>
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const overlay = won && (
    <div className="absolute inset-0 bg-[#020617]/90 backdrop-blur-md flex flex-col items-center justify-center z-50 p-4 text-center font-mono">
      <h2 className="text-3xl md:text-6xl font-black text-amber-400 mb-4 md:mb-6 drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]">GÜNÜN BULMACASI ÇÖZÜLDÜ!</h2>
      <div className="mb-6 flex gap-8 uppercase tracking-widest">
        <div>
          <div className="text-[10px] text-slate-500">Süre</div>
          <div className="text-2xl md:text-3xl font-black text-white">{won.time.toFixed(2)} sn</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">Seri</div>
          <div className="text-2xl md:text-3xl font-black text-white">{streak} 🔥</div>
        </div>
      </div>
      {won.isNew && <p className="-mt-2 mb-6 text-xs text-amber-400 font-bold tracking-[0.3em] animate-pulse">YENİ EN İYİ SÜRE!</p>}
      <div className="flex flex-col sm:flex-row gap-3">
        <button onClick={() => { setWon(null); sim.reset(); }} className="px-6 py-3 border-2 border-slate-600 text-slate-300 font-bold hover:bg-slate-800 rounded-xl tracking-widest">
          TEKRAR
        </button>
        <button onClick={() => navigate('/')} className="px-6 py-3 bg-amber-500 text-slate-950 font-black rounded-xl hover:bg-amber-400 tracking-widest">
          ANA MENÜ
        </button>
      </div>
    </div>
  );

  return (
    <GameLayout
      subtitle={`GÜNLÜK · ${today}`}
      sidebar={sidebar}
      sim={sim}
      overlay={overlay}
      equationLabel={`y = ${funcText || '0'}`}
      equationColor="text-amber-400"
    />
  );
}
