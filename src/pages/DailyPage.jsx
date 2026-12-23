import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { compileFunction } from '../engine/parser';
import { currentStreak, dailyRound, dateKey, getDailyResults, recordDaily } from '../engine/daily';
import { INFINITE_PHYSICS, WORLD_BOUNDS } from '../game/infiniteRound';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';
import { COLORS } from '../game/render';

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
    lineColor: COLORS.ink,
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
        <div className="note flex justify-between gap-4" data-testid="daily-stats">
          <div>
            <div className="text-sm text-pencil-soft">Seri</div>
            <div className="font-hand font-bold text-3xl leading-tight">{streak} gün</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-pencil-soft">Bugünkü süren</div>
            <div className="font-hand font-bold text-3xl leading-tight">{best != null ? `${best.toFixed(2)} sn` : 'Henüz yok'}</div>
          </div>
        </div>
        <EquationInput value={funcText} onChange={setFuncText} placeholder="Örn: -0.5x + 1" error={error}>
          Bugünün bulmacası herkese aynı. Yarın yenisi gelir; her gün çözerek serini büyüt.
        </EquationInput>
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const overlay = won && (
    <div className="absolute inset-0 bg-paper/75 flex items-center justify-center z-50 p-4">
      <div className="note w-full max-w-md p-6 md:p-8 text-center -rotate-[0.6deg] shadow-[6px_6px_0_#262a33]">
        <h2 className="font-hand font-bold text-4xl md:text-5xl leading-none"><span className="marked">Günün bulmacası çözüldü!</span></h2>
        <dl className="mt-5 flex justify-center gap-10">
          <div>
            <dt className="text-sm text-pencil-soft">Süre</dt>
            <dd className="font-hand font-bold text-3xl">{won.time.toFixed(2)} sn</dd>
          </div>
          <div>
            <dt className="text-sm text-pencil-soft">Seri</dt>
            <dd className="font-hand font-bold text-3xl">{streak} gün</dd>
          </div>
        </dl>
        {won.isNew && <p className="mt-1 font-hand font-bold text-xl text-redpen">Bugünkü en iyi süren!</p>}
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={() => { setWon(null); sim.reset(); }} className="btn">Tekrar</button>
          <button onClick={() => navigate('/')} className="btn btn-ink">Ana sayfa</button>
        </div>
      </div>
    </div>
  );

  return (
    <GameLayout
      subtitle={`Günün bulmacası, ${new Date(today + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`}
      sidebar={sidebar}
      sim={sim}
      overlay={overlay}
      equationLabel={`y = ${funcText || '0'}`}
    />
  );
}
