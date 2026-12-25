import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/home';
import { LEVELS } from './game/levels';

// Oyun sayfaları ve denklem okuyucu (mathjs) ilk açılışta yüklenmesin: ana sayfa hızlı açılır.
const Levels = lazy(() => import('./pages/levels'));
const Sandbox = lazy(() => import('./pages/sandbox'));
const InfiniteMode = lazy(() => import('./pages/infinitemode'));
const LevelPage = lazy(() => import('./pages/LevelPage'));
const DailyPage = lazy(() => import('./pages/DailyPage'));

const KarnePage = lazy(() => import('./pages/KarnePage'));

function Loading() {
  return (
    <div className="min-h-[100dvh] paper-grid flex items-center justify-center font-hand text-2xl text-pencil-soft">
      Yükleniyor…
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/levels" element={<Levels />} />
        <Route path="/sandbox" element={<Sandbox />} />
        <Route path="/infinitemode" element={<InfiniteMode />} />
        <Route path="/daily" element={<DailyPage />} />
        <Route path="/karne" element={<KarnePage />} />
        {LEVELS.map((level) => (
          // key: bölümler arası geçişte sayfa sıfırdan kurulsun (denklem, top, kazanma durumu).
          <Route key={level.id} path={`/lvl${level.id}`} element={<LevelPage key={level.id} level={level} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
