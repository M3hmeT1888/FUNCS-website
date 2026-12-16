import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { compileFunction } from '../engine/parser';
import { getBestTimes, getUnlockedLevel, markCompleted, submitTime, unlockLevel } from '../engine/progress';
import { LEVEL_COUNT } from '../game/levels';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';

export default function LevelPage({ level }) {
  // Kilitli bölüme adres çubuğundan girilmesin.
  if (level.id > getUnlockedLevel()) return <Navigate to="/levels" replace />;
  return <LevelGame level={level} />;
}

function LevelGame({ level }) {
  const navigate = useNavigate();
  const isFinal = level.id === LEVEL_COUNT;

  const [funcText, setFuncText] = useState('');
  const [autoRestart, setAutoRestart] = useState(false);
  const [won, setWon] = useState(null); // { time, best, isNew } kazanınca
  const { fn, error } = useMemo(() => compileFunction(funcText), [funcText]);

  const sim = useSimulation({
    level,
    fn,
    lineColor: '#a855f7',
    autoRestart,
    onStart: () => setWon(null),
    onWin: (time) => {
      // Kilit, kazanıldığı anda açılır (eskiden "Sonraki Bölüm" butonuna basmak gerekiyordu).
      markCompleted(level.id);
      if (!isFinal) unlockLevel(level.id + 1);
      const hadBest = getBestTimes()[level.id] != null;
      const result = submitTime(level.id, time);
      // İlk kazanış zaten rekordur; "YENİ REKOR" sadece önceki süre geçilince gösterilir.
      setWon({ time, best: result.best, isNew: result.isNew && hadBest });
    },
  });

  const sidebar = (
    <>
      <div className="space-y-6">
        {level.story && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-lg text-[11px] text-rose-300 leading-relaxed italic">
            {level.story}
          </div>
        )}
        <EquationInput value={funcText} onChange={setFuncText} placeholder={level.placeholder} error={error}>
          {level.hint}
        </EquationInput>
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} startLabel={level.startLabel} />
    </>
  );

  const footer = (
    <div className="text-[10px] text-slate-600 font-bold uppercase tracking-widest text-center">
      BÖLÜM {level.id} / {LEVEL_COUNT}{isFinal && ' (FİNAL)'}
    </div>
  );

  const overlay = won && (
    <div className="absolute inset-0 bg-[#020617]/90 backdrop-blur-md flex flex-col items-center justify-center z-50 p-4 text-center">
      {isFinal ? (
        <h2 className="text-3xl md:text-6xl font-black text-emerald-500 mb-6 md:mb-8 animate-pulse drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]">OYUNU BİTİRDİN!</h2>
      ) : (
        <h2 className="text-4xl md:text-6xl font-black text-purple-500 mb-6 md:mb-8 animate-pulse drop-shadow-[0_0_20px_rgba(168,85,247,0.5)]">BAŞARILI!</h2>
      )}
      <div className="mb-6 md:mb-8 flex gap-6 md:gap-10 font-mono uppercase tracking-widest" data-testid="win-stats">
        <div>
          <div className="text-[10px] text-slate-500">Süre</div>
          <div className="text-2xl md:text-3xl font-black text-white">{won.time.toFixed(2)} sn</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">En iyi</div>
          <div className={`text-2xl md:text-3xl font-black ${won.isNew ? 'text-amber-400' : 'text-slate-300'}`}>{won.best.toFixed(2)} sn</div>
        </div>
      </div>
      {won.isNew && <p className="-mt-4 mb-6 text-xs text-amber-400 font-bold tracking-[0.3em] animate-pulse">YENİ REKOR!</p>}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <button onClick={() => { setWon(null); sim.reset(); }} className="px-6 py-3 md:px-8 md:py-4 border-2 border-slate-600 text-slate-300 font-bold hover:bg-slate-800 rounded-xl transition-all tracking-widest">
          TEKRAR
        </button>
        <button onClick={() => navigate('/levels')} className="px-6 py-3 md:px-8 md:py-4 border-2 border-slate-600 text-slate-300 font-bold hover:bg-slate-800 rounded-xl transition-all tracking-widest">
          BÖLÜMLER
        </button>
        {isFinal ? (
          <button onClick={() => navigate('/infinitemode')} className="px-6 py-3 md:px-8 md:py-4 bg-emerald-600 text-white font-black rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-emerald-500 hover:scale-105 transition-all tracking-widest">
            SONSUZ MODA GEÇ
          </button>
        ) : (
          <button onClick={() => navigate(`/lvl${level.id + 1}`)} className="px-6 py-3 md:px-8 md:py-4 bg-purple-500 text-white font-black rounded-xl shadow-xl hover:scale-105 transition-all tracking-widest">
            SONRAKİ BÖLÜM
          </button>
        )}
      </div>
    </div>
  );

  return (
    <GameLayout
      subtitle={`BÖLÜM ${level.id}: ${level.name}`}
      sidebar={sidebar}
      footer={footer}
      sim={sim}
      overlay={overlay}
      equationLabel={`y = ${funcText || '0'}`}
    />
  );
}
