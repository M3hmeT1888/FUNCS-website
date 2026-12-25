import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { compileFunction } from '../engine/parser';
import { getBestTimes, getUnlockedLevel, hasSeenTutorial, markCompleted, markTutorialSeen, submitStars, submitTime, unlockLevel } from '../engine/progress';
import { LEVEL_COUNT } from '../game/levels';
import { useSimulation } from '../game/useSimulation';
import { gradeFor, STARS_PER_LEVEL } from '../game/stars';
import { savePoster } from '../game/poster';
import { sentenceCase } from '../game/text';
import { COLORS } from '../game/render';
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
  const [tutorial, setTutorial] = useState(() => level.id === 1 && !hasSeenTutorial());
  const closeTutorial = () => {
    markTutorialSeen();
    setTutorial(false);
  };
  // Eğitim açıkken Enter kartı kapatır.
  useEffect(() => {
    if (!tutorial) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Enter' || e.target instanceof HTMLButtonElement) return;
      // Capture aşamasında durdur: aynı Enter oyunu da başlatmasın.
      e.stopPropagation();
      markTutorialSeen();
      setTutorial(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [tutorial]);
  const [won, setWon] = useState(null); // { time, best, isNew } kazanınca
  const { fn, error } = useMemo(() => compileFunction(funcText), [funcText]);

  const sim = useSimulation({
    level,
    fn,
    lineColor: COLORS.ink,
    autoRestart,
    keyboard: !tutorial, // Eğitim kartı açıkken Enter oyunu arkada başlatmasın
    onStart: () => setWon(null),
    onWin: (time, { stars, collected }) => {
      // Kilit, kazanıldığı anda açılır (eskiden "Sonraki Bölüm" butonuna basmak gerekiyordu).
      markCompleted(level.id);
      if (!isFinal) unlockLevel(level.id + 1);
      const hadBest = getBestTimes()[level.id] != null;
      const result = submitTime(level.id, time);
      // İlk kazanış zaten rekordur; "YENİ REKOR" sadece önceki süre geçilince gösterilir.
      submitStars(level.id, stars);
      // Denklem saklanır: kart açıkken kutu değişse de indirilen resim kazanan çözümü gösterir.
      setWon({ equation: funcText || '0', fn, stars, collected, time, best: result.best, isNew: result.isNew && hadBest });
    },
  });

  const sidebar = (
    <>
      <div className="space-y-6">
        {level.story && (
          <div className="note border-redpen bg-redpen-light font-hand text-lg leading-snug text-pencil -rotate-[0.4deg]">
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
    <div className="text-sm text-pencil-soft text-center">
      Bölüm {level.id} / {LEVEL_COUNT}{isFinal && ' · son bölüm'}
    </div>
  );

  const tutorialCard = tutorial && (
    <div className="fixed md:absolute inset-0 z-40 flex overflow-y-auto p-4 bg-paper/70">
      <div role="dialog" aria-label="Nasıl oynanır" className="note w-full max-w-sm m-auto p-5 md:p-6 -rotate-1 shadow-[5px_5px_0_#262a33]">
        <h2 className="font-hand font-bold text-3xl text-ink mb-3">Nasıl oynanır?</h2>
        <ol className="space-y-2.5 text-base leading-snug list-decimal pl-5 marker:font-hand marker:font-bold marker:text-ink">
          <li>Kırmızı top, yazdığın fonksiyonun eğrisine düşüp yuvarlanır. Örneğin <span className="font-hand font-bold text-ink">y = -0.5x</span></li>
          <li>Yazdıkça eğri ekranda değişir. Sarı portala uzanan bir yol çiz.</li>
          <li><strong>Başlat</strong>&apos;a bas ya da Enter&apos;a. Top portala girerse bölüm biter.</li>
          <li>Yıldızlar eğrinin geçmesi gereken noktalar. Üçünü de toplayan 100 alır.</li>
        </ol>
        <button onClick={closeTutorial} className="btn btn-ink w-full mt-5 py-3 text-xl">
          Anladım
        </button>
      </div>
    </div>
  );

  const grade = won && gradeFor(won.stars);
  const overlay = won && (
    // Telefonda bütün ekranı kaplar: kart küçük canvas alanına sığmaz.
    <div className="fixed md:absolute inset-0 bg-paper/80 overflow-y-auto z-50 p-4 flex">
      <div className="note w-full max-w-md m-auto p-6 md:p-7 rotate-[0.6deg] shadow-[6px_6px_0_#262a33]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-hand font-bold text-4xl md:text-5xl text-ink leading-none">
              {isFinal ? 'Oyunu bitirdin!' : 'Başardın!'}
            </h2>
            <p className="mt-2 font-hand font-bold text-2xl text-redpen leading-none" data-testid="grade-word">{grade.word}</p>
          </div>
          <span className="grade w-24 h-20 shrink-0 text-5xl" aria-label={`Not: ${grade.score}`}>{grade.score}</span>
        </div>
        <p className="mt-4 text-pencil-soft">
          {won.stars === STARS_PER_LEVEL
            ? 'Üç yıldızı da topladın.'
            : `${won.stars} / ${STARS_PER_LEVEL} yıldız topladın. Eğrin bütün yıldızlardan geçerse 100 alırsın.`}
        </p>
        <dl className="mt-3 flex gap-10" data-testid="win-stats">
          <div>
            <dt className="text-sm text-pencil-soft">Süre</dt>
            <dd className="font-hand font-bold text-2xl">{won.time.toFixed(2)} sn</dd>
          </div>
          <div>
            <dt className="text-sm text-pencil-soft">En iyi</dt>
            <dd className={`font-hand font-bold text-2xl ${won.isNew ? 'marked' : ''}`}>{won.best.toFixed(2)} sn</dd>
          </div>
          {won.isNew && <p className="self-end font-hand font-bold text-xl text-redpen">Yeni rekor!</p>}
        </dl>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={() => { setWon(null); sim.reset(); }} className="btn">Tekrar</button>
          <button onClick={() => navigate('/levels')} className="btn">Bölümler</button>
          {isFinal ? (
            <button onClick={() => navigate('/karne')} className="btn btn-ink col-span-2">Karneni gör</button>
          ) : (
            <button onClick={() => navigate(`/lvl${level.id + 1}`)} className="btn btn-ink col-span-2">Sonraki bölüm</button>
          )}
        </div>
        <button
          onClick={() => savePoster({ level, equation: won.equation, fn: won.fn, collected: won.collected, grade, time: won.time })}
          className="mt-4 text-ink underline underline-offset-4 hover:text-ink-dark"
        >
          Çözümünü resim olarak indir
        </button>
      </div>
    </div>
  );

  return (
    <GameLayout
      subtitle={`Bölüm ${level.id}: ${sentenceCase(level.name)}`}
      sidebar={sidebar}
      footer={footer}
      sim={sim}
      overlay={<>{tutorialCard}{overlay}</>}
      equationLabel={`y = ${funcText || '0'}`}
    />
  );
}
