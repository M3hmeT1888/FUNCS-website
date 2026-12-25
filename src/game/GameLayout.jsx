// Tüm oyun ekranlarının ortak iskeleti: yan panel + canvas alanı.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isMuted, setMuted } from './sound';
import { backspace, EQUATION_KEYS, insertSnippet } from './equationKeys';

function useResizableSidebar(initial = 320, min = 250, max = 800) {
  const [width, setWidth] = useState(initial);
  const resizing = useRef(false);

  useEffect(() => {
    const onMove = (e) => {
      if (!resizing.current) return;
      if (e.clientX > min && e.clientX < max) setWidth(e.clientX);
    };
    const onUp = () => {
      if (!resizing.current) return;
      resizing.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [min, max]);

  const startResize = () => {
    resizing.current = true;
    document.body.style.cursor = 'ew-resize';
  };
  return { width, startResize };
}

function MuteButton() {
  const [muted, setMutedState] = useState(() => isMuted());
  const toggle = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  return (
    <button
      onClick={toggle}
      aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
      aria-pressed={muted}
      title={muted ? 'Sesi aç' : 'Sesi kapat'}
      className="btn btn-sm w-10 md:w-11 px-0"
    >
      <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
    </button>
  );
}

export function GameLayout({ subtitle, sidebar, footer, sim, canvasProps, overlay, equationLabel, equationColor = 'text-ink' }) {
  const navigate = useNavigate();
  const { width, startResize } = useResizableSidebar();

  return (
    // Telefonda (md altı): canvas üstte, panel altta. Masaüstünde: solda genişletilebilir panel.
    <div className="h-[100dvh] w-screen bg-paper flex flex-col md:flex-row overflow-hidden text-pencil">
      <aside
        style={{ '--sidebar-width': `${width}px` }}
        className="order-2 md:order-1 h-[45%] md:h-auto w-full md:w-[var(--sidebar-width)] bg-paper border-t-2 md:border-t-0 md:border-r-2 border-pencil flex flex-col z-20 relative shrink-0"
      >
        <div className="px-4 py-2 md:px-6 md:py-5 border-b-2 border-dashed border-pencil/30 flex md:block items-baseline gap-3">
          <h2 className="hidden md:block font-hand font-bold text-3xl text-ink leading-none">BaldıkFuncs</h2>
          <p className="text-sm text-pencil-soft md:mt-1 truncate">{subtitle}</p>
        </div>

        <div className="flex-1 p-4 md:p-6 space-y-5 md:space-y-6 overflow-y-auto overscroll-contain">{sidebar}</div>

        {footer && <div className="hidden md:flex p-4 border-t-2 border-dashed border-pencil/30 flex-col relative">{footer}</div>}

        <div
          onMouseDown={startResize}
          className="hidden md:block absolute top-0 -right-1.5 w-3 h-full cursor-ew-resize hover:bg-ink/20 transition-colors z-30"
          title="Paneli genişlet / daralt"
        />
      </aside>

      <main className="order-1 md:order-2 flex-1 min-h-0 relative bg-paper overflow-hidden" ref={sim.containerRef}>
        <canvas ref={sim.canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" {...canvasProps} />

        <div className="absolute top-3 right-3 md:top-6 md:right-6 flex gap-2 z-10">
          <button
            onClick={sim.toggleLens}
            aria-pressed={sim.lensOn}
            title="Matematik gözlüğü: teğeti, eğimi ve fonksiyonun türünü gösterir"
            className={`btn btn-sm ${sim.lensOn ? 'btn-marker' : ''}`}
          >
            <span className="md:hidden">Eğim</span>
            <span className="hidden md:inline">Matematik gözlüğü</span>
          </button>
          <MuteButton />
          <button
            onClick={() => navigate('/')}
            className="btn btn-sm"
          >
            Menü
          </button>
        </div>

        {overlay}

        <div className="absolute bottom-3 right-3 md:bottom-8 md:right-8 max-w-[90%] text-right pointer-events-none">
          <p className={`font-hand font-bold break-words ${equationLabel.length > 28 ? 'text-base md:text-2xl' : 'text-xl md:text-4xl'} opacity-80 ${equationColor}`}>{equationLabel}</p>
          {sim.analysis && <p className="inline-block px-1 text-sm md:text-base text-pencil bg-paper/90" data-testid="analysis">{sim.analysis.text}</p>}
        </div>
      </main>
    </div>
  );
}

export function EquationInput({ value, onChange, placeholder, error, children }) {
  const inputRef = useRef(null);
  // Telefonda tuşa basınca input odağı kaybeder: son imleç konumu burada tutulur.
  const selection = useRef({ start: value.length, end: value.length });
  const remember = (e) => {
    selection.current = { start: e.target.selectionStart ?? value.length, end: e.target.selectionEnd ?? value.length };
  };

  const apply = ({ value: next, cursor }) => {
    onChange(next);
    selection.current = { start: cursor, end: cursor };
    const input = inputRef.current;
    // Sadece kutu zaten odaktaysa imleci taşı (telefonda klavyeyi istemeden açmasın).
    if (input && document.activeElement === input) requestAnimationFrame(() => input.setSelectionRange(cursor, cursor));
  };
  const current = () => {
    const { start, end } = selection.current;
    return [Math.min(start, value.length), Math.min(end, value.length)];
  };

  return (
    <div className="note">
      <label htmlFor="equation" className="note-title">Fonksiyonun</label>

      <div
        className={`flex items-center bg-sheet border-2 rounded-md overflow-hidden transition-colors mt-2 ${
          error ? 'border-redpen' : 'border-pencil focus-within:border-ink'
        }`}
      >
        <span className="font-hand font-bold text-xl text-pencil-soft pl-3 pr-2 select-none whitespace-nowrap shrink-0">y =</span>
        <input
          id="equation"
          type="text"
          value={value}
          ref={inputRef}
          onChange={(e) => { onChange(e.target.value); remember(e); }}
          onSelect={remember}
          placeholder={placeholder}
          aria-label="Denklem"
          aria-invalid={Boolean(error)}
          enterKeyHint="go"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          className="w-full bg-transparent text-ink font-hand font-bold text-xl py-2 md:py-2.5 outline-none"
        />
      </div>

      <div className="flex flex-nowrap md:flex-wrap overflow-x-auto gap-1.5 mt-2 pb-1 md:pb-0 [scrollbar-width:none]" role="group" aria-label="Hızlı tuşlar">
        {EQUATION_KEYS.map((k) => (
          <button
            key={k.label}
            type="button"
            // Masaüstünde tıklayınca input odağını kaybetmesin.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(insertSnippet(value, ...current(), k.snippet))}
            aria-label={`Ekle: ${k.snippet}`}
            className="shrink-0 min-w-[2.5rem] px-2 py-1.5 text-sm font-bold text-pencil bg-paper border border-pencil/40 rounded hover:border-ink hover:text-ink active:translate-y-px transition-colors"
          >
            {k.label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply(backspace(value, ...current()))}
          aria-label="Sil"
          className="shrink-0 min-w-[2.5rem] px-2 py-1.5 text-sm font-bold text-redpen bg-paper border border-pencil/40 rounded hover:border-redpen active:translate-y-px transition-colors"
        >
          ⌫
        </button>
      </div>

      {error && <p className="text-sm text-redpen mt-2 leading-snug">{error}</p>}

      {children && <p className="hint-text mt-3">{children}</p>}
    </div>
  );
}

export function PlayControls({ sim, autoRestart, setAutoRestart, startLabel = 'Başlat' }) {
  const { isPlaying, isPaused, toggle, reset } = sim;
  return (
    // Telefonda panel kaysa da başlat butonu hep görünür kalsın (kaydırılan panelin doğrudan çocuğu olmalı).
    <div className="space-y-3 sticky bottom-0 z-10 -mx-4 -mb-4 px-4 py-3 bg-paper border-t-2 border-dashed border-pencil/30 md:static md:m-0 md:p-0 md:border-0">
      <div className="flex gap-3">
        <button
          onClick={toggle}
          className={`btn flex-1 py-3 text-xl ${isPlaying ? 'btn-marker' : 'btn-ink'}`}
        >
          {isPlaying ? 'Duraklat' : isPaused ? 'Devam et' : startLabel}
        </button>
        {(isPlaying || isPaused) && (
          <button onClick={reset} title="Başa dön" aria-label="Başa dön" className="btn btn-red px-4 py-3 text-xl">
            ⟲
          </button>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm text-pencil-soft">Düşünce yeniden başlat</span>
        <button
          onClick={() => setAutoRestart(!autoRestart)}
          role="switch"
          aria-checked={autoRestart}
          aria-label="Otomatik tekrar"
          className="switch"
        >
          <span />
        </button>
      </div>
    </div>
  );
}
