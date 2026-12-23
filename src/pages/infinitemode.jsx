import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileFunction } from '../engine/parser';
import { getHighScore, submitScore } from '../engine/progress';
import { useSimulation } from '../game/useSimulation';
import { generateRound, INFINITE_PHYSICS, wallCountFor, WORLD_BOUNDS } from '../game/infiniteRound';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';
import { COLORS } from '../game/render';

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
    lineColor: COLORS.ink,
    autoRestart,
    fixedBounds: WORLD_BOUNDS,
    fitPoints,
    fitCenter: true,
    hintFn: hintShown ? round.solution : undefined,
    onStart: () => setWinMsg(''),
    onWin: () => {
      if (hintRef.current) {
        setWinMsg('İpucuyla geçildi, puan yok'); // İpucu kullanılan tur puan vermez
      } else {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        const result = submitScore(scoreRef.current);
        setBest(result.best);
        setWinMsg(result.isNew && result.best > 1 ? 'Yeni rekor!' : 'Portala girdi!');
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
        <div className="hidden md:flex note items-end justify-between gap-4">
          <div>
            <div className="text-sm text-pencil-soft">Skor</div>
            <div className="font-hand font-bold text-6xl leading-none text-ink">{score}</div>
          </div>
          <div className="text-right text-sm leading-relaxed">
            <div>Rekor <strong className="font-hand text-lg">{best}</strong></div>
            <div className="text-redpen" data-testid="difficulty">
              {wallCountFor(score) > 0 ? `${wallCountFor(score)} duvar` : `${3 - score} tur sonra duvar`}
            </div>
          </div>
        </div>
        <EquationInput value={funcText} onChange={setFuncText} placeholder="Örn: -0.5x + 1" error={error} />
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const overlay = (
    <>
      <div className="absolute bottom-3 left-3 md:bottom-6 md:left-6 flex gap-2 z-10">
        <button onClick={newRound} className="btn btn-sm">Turu atla</button>
        {round.solution && (
          <button
            onClick={() => { hintRef.current = true; setHintShown(true); }}
            disabled={hintShown}
            title="Bir çözüm yolunu fosforlu kalemle gösterir; bu tur puan vermez"
            className="btn btn-sm btn-marker"
          >
            İpucu
          </button>
        )}
      </div>
      {winMsg && (
        <div className="absolute inset-0 bg-paper/70 flex items-center justify-center z-50 p-4 text-center">
          <div className="note px-8 py-6 -rotate-1 shadow-[5px_5px_0_#262a33]">
            <h2 className="font-hand font-bold text-4xl md:text-5xl text-ink">{winMsg}</h2>
            <p className="mt-2 text-pencil-soft">Yeni tur hazırlanıyor…</p>
          </div>
        </div>
      )}
    </>
  );

  return (
    <GameLayout subtitle={<>Sonsuz mod<span className="md:hidden">, skor {score}, rekor {best}</span></>} sidebar={sidebar} sim={sim} overlay={overlay} equationLabel={`y = ${funcText || '0'}`} />
  );
}
