import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBestStars, getBestTimes, getCompletedLevels, getHighScore, getStudentName, setStudentName } from '../engine/progress';
import { longestStreak } from '../engine/daily';
import { listCustomLevels } from '../engine/customLevels';
import { LEVELS } from '../game/levels';
import { buildReport } from '../game/reportCard';
import { sentenceCase } from '../game/text';
import Stars from '../components/Stars';

export default function KarnePage() {
  const navigate = useNavigate();
  const [name, setName] = useState(() => getStudentName());
  const [report] = useState(() => buildReport({
    levels: LEVELS,
    completed: getCompletedLevels(),
    stars: getBestStars(),
    times: getBestTimes(),
    highScore: getHighScore(),
    streak: longestStreak(),
    customCount: listCustomLevels().length,
  }));

  const rename = (value) => {
    setName(value);
    setStudentName(value);
  };

  return (
    <div className="min-h-[100dvh] paper-grid px-4 py-6 md:px-10 md:py-10">
      <main className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h1 className="font-hand font-bold text-4xl md:text-5xl text-ink">Karne</h1>
          <button onClick={() => navigate('/')} className="btn btn-sm">Ana sayfa</button>
        </div>

        <div className="grid md:grid-cols-[3fr_2fr] gap-6 items-start">
          <section className="note p-4 md:p-6">
            <div className="flex items-end justify-between gap-4">
              <label className="flex-1 min-w-0">
                <span className="text-sm text-pencil-soft">Adı soyadı</span>
                <input
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="Adını yaz"
                  className="block w-full bg-transparent border-b-2 border-dashed border-pencil/50 focus:border-ink outline-none font-hand font-bold text-2xl py-1"
                />
              </label>
              <div className="text-center shrink-0">
                <div className="text-sm text-pencil-soft mb-1">Ortalama</div>
                <span className="grade w-20 h-16 text-3xl" data-testid="average">{report.average == null ? '?' : Math.round(report.average)}</span>
              </div>
            </div>
            {report.certificate && (
              <p className="mt-4 text-center"><span className="marked font-hand font-bold text-3xl px-2">{report.certificate}</span></p>
            )}
            <table className="w-full mt-5 text-left">
              <thead className="text-sm text-pencil-soft">
                <tr>
                  <th className="font-normal pb-1">Bölüm</th>
                  <th className="font-normal pb-1">Yıldız</th>
                  <th className="font-normal pb-1 text-right hidden sm:table-cell">Süre</th>
                  <th className="font-normal pb-1 text-right">Not</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.id} className={`border-t-2 border-dashed border-pencil/20 ${r.done ? '' : 'text-pencil-soft'}`}>
                    <td className="py-1.5 pr-2">{r.id}. {sentenceCase(r.name)}</td>
                    <td className="py-1.5 whitespace-nowrap">{r.done ? <Stars count={r.stars} /> : 'Henüz yok'}</td>
                    <td className="py-1.5 text-right whitespace-nowrap hidden sm:table-cell">{r.time == null ? '' : `${r.time.toFixed(2)} sn`}</td>
                    <td className="py-1.5 text-right font-hand font-bold text-xl text-redpen">{r.score ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="font-hand font-bold text-3xl mb-3">Rozetler</h2>
            <ul className="space-y-2.5">
              {report.badges.map((b) => (
                <li
                  key={b.name}
                  className={`px-4 py-2.5 border-2 rounded-md ${b.earned ? 'bg-marker border-pencil' : 'bg-paper border-dashed border-pencil/40'}`}
                >
                  <span className="font-hand font-bold text-xl leading-tight">{b.earned && <span aria-hidden="true">✓ </span>}{b.name}</span>
                  <span className={`block text-sm ${b.earned ? '' : 'text-pencil-soft'}`}>{b.earned ? 'Kazandın' : b.how}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
