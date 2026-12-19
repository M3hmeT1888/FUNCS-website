import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileFunction } from '../engine/parser';
import { getHighScore, submitScore } from '../engine/progress';
import { useSimulation } from '../game/useSimulation';
import { generateRound, INFINITE_PHYSICS, wallCountFor, WORLD_BOUNDS } from '../game/infiniteRound';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';

const BASE_LEVEL = {
  ...INFINITE_PHYSICS,
  start: { x: 0, y: 0 },
  target: { x: 0, y: 0 },
};

export default function InfiniteMode() {
  const [funcText, setFuncText] = useState('');
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [best, setBest] = useState(() => getHighScore());
  const [autoRestart, setAutoRestart] = useState(false);
  const [winMsg, setWinMsg] = useState('');
  const { fn, error } = useMemo(() => compileFunction(funcText), [funcText]);
  const timeoutRef = useRef(null);
  // Bu turun konumları: kamera bunları ekrana sığdırır (telefonda da görünsün).
  const [round, setRound] = useState({ start: BASE_LEVEL.start, target: BASE_LEVEL.target, obstacles: [] });
  const [hintShown, setHintShown] = useState(false);
  const hintRef = useRef(false); // onWin'de güncel değer lazım
  const level = useMemo(() => ({ ...BASE_LEVEL, obstacles: round.obstacles }), [round]);
  const fitPoints = useMemo(() => {
    const points = [round.start, round.target];
    // Duvarların görünen (sonlu) uçları da ekrana sığsın.
    for (const o of round.obstacles) {
      for (const y of [o.y1, o.y2]) if (Number.isFinite(y)) points.push({ x: o.x1, y }, { x: o.x2, y });
    }
    return points;
  }, [round]);

  const sim = useSimulation({
    level,
    fn,
    lineColor: '#a855f7',
    autoRestart,
    fixedBounds: WORLD_BOUNDS,
    fitPoints,
    fitCenter: true,
    hintFn: hintShown ? round.solution : undefined,
    onStart: () => setWinMsg(''),
    onWin: () => {
      if (hintRef.current) {
        setWinMsg('İPUCUYLA GEÇİLDİ (+0)'); // İpucu kullanılan tur puan vermez
      } else {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        const result = submitScore(scoreRef.current);
        setBest(result.best);
        setWinMsg(result.isNew && result.best > 1 ? 'YENİ REKOR!' : 'PORTALA GİRDİ!');
      }
      timeoutRef.current = setTimeout(() => {
        setWinMsg('');
        newRound();
      }, 1500);
    },
  });
  const { placeBall, placeTarget, reset } = sim;

  const newRound = useCallback(() => {
    const { start, target, obstacles, solution } = generateRound(scoreRef.current);
    reset();
    placeBall(start);
    placeTarget(target);
    setRound({ start, target, obstacles, solution });
    hintRef.current = false;
    setHintShown(false);
    setFuncText('');
  }, [placeBall, placeTarget, reset]);

  useEffect(() => {
    newRound();
    // Sayfadan çıkınca bekleyen zamanlayıcıyı iptal et.
    return () => clearTimeout(timeoutRef.current);
  }, [newRound]);

  const sidebar = (
    <>
      <div className="space-y-6">
        {/* Telefonda yer kazanmak için skor bu kutu yerine üst başlıkta gösterilir. */}
        <div className="hidden md:flex flex-col items-center p-4 bg-[#020617] border border-blue-500/30 rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.1)]">
          <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mb-1">GÜNCEL SKOR</span>
          <span className="text-5xl font-black text-white">{score}</span>
          <span className="mt-2 text-[10px] text-slate-500 font-bold uppercase tracking-widest">REKOR {best}</span>
          <span className="mt-1 text-[10px] text-rose-400/80 font-bold uppercase tracking-widest" data-testid="difficulty">
            {wallCountFor(score) > 0 ? `${wallCountFor(score)} DUVAR` : `${3 - score} TUR SONRA DUVAR`}
          </span>
        </div>
        <EquationInput value={funcText} onChange={setFuncText} placeholder="Denklemi girin..." error={error} />
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const overlay = (
    <>
      <div className="absolute bottom-3 left-3 md:bottom-6 md:left-6 flex gap-2 z-10">
      <button
        onClick={newRound}
        className="px-4 py-1.5 md:px-6 md:py-2 text-sm md:text-base bg-rose-600/20 border border-rose-500 text-rose-400 rounded-lg hover:bg-rose-600 hover:text-white transition-all shadow-lg font-bold tracking-widest"
      >
        ZORU GEÇ
      </button>
      {round.solution && (
        <button
          onClick={() => { hintRef.current = true; setHintShown(true); }}
          disabled={hintShown}
          title="Bir çözüm yolunu gösterir; bu tur puan vermez"
          className="px-4 py-1.5 md:px-6 md:py-2 text-sm md:text-base bg-amber-500/10 border border-amber-500 text-amber-400 rounded-lg hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 disabled:pointer-events-none transition-all shadow-lg font-bold tracking-widest"
        >
          İPUCU
        </button>
      )}
      </div>
      {winMsg && (
        <div className="absolute inset-0 bg-[#020617]/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 p-4 text-center">
          <h2 className="text-3xl md:text-6xl font-black text-emerald-500 mb-4 animate-bounce drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]">{winMsg}</h2>
          <p className="text-xs md:text-base text-slate-300 tracking-widest animate-pulse">YENİ KOORDİNATLAR HESAPLANIYOR...</p>
        </div>
      )}
    </>
  );

  return (
    <GameLayout subtitle={<>SONSUZ MOD<span className="md:hidden"> · SKOR {score} · REKOR {best}</span></>} sidebar={sidebar} sim={sim} overlay={overlay} equationLabel={`y = ${funcText || '0'}`} />
  );
}
