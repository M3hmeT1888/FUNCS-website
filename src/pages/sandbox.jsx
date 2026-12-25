import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileFunction } from '../engine/parser';
import {
  EMPTY_LEVEL, deleteCustomLevel, hasUnsavedChanges, listCustomLevels, loadDraft, saveCustomLevel, saveDraft,
} from '../engine/customLevels';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';
import { EditorPanel } from '../game/EditorPanel';
import { MAX_OBSTACLES, createObstacleAt, hitTest, moveObstacle, resizeObstacle, snap } from '../game/editorGeometry';
import { BASE_UNIT_SIZE, COLORS } from '../game/render';
import { MAX_ZOOM, MIN_ZOOM, pinchZoom } from '../game/view';
import { fitCurve } from '../game/curveFit';
import { canRedo, canUndo, checkpoint, createHistory, redo, undo } from '../game/history';

// Sandbox fiziği sabit (tasarım belgesi: yerçekimi/sürtünme ayarlanamaz).
const PHYSICS = { zoom: 1, gravity: 0.0002, friction: 0.999 };
const DEFAULT_OSC = { amplitude: 2, speed: 1 };
// Dar ekranda bu bölge görünecek kadar otomatik uzaklaşılır (geniş ekranda zoom 1 kalır).
const FIT_POINTS = [{ x: -6, y: 6 }, { x: 6, y: -3 }];
const CORNER_CURSOR = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize' };

const freshLevel = () => structuredClone({ ...EMPTY_LEVEL });
const isTyping = (el) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

const toNumber = (v) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0);

function SliderParam({ label, short, value, min, max, onChange, onBlur }) {
  return (
    <div className="note">
      <span className="note-title">{label}</span>
      <div className="flex items-center gap-3 mt-2">
        <input type="range" min={min} max={max} step="0.01" value={toNumber(value)} onChange={(e) => onChange(e.target.value)} aria-label={label} className="flex-1 cursor-pointer" />
        <div className="flex items-center bg-sheet border-2 border-pencil rounded-md overflow-hidden focus-within:border-ink">
          <span className="font-hand font-bold text-pencil-soft pl-2 pr-1 select-none">{short} =</span>
          <input type="number" step="0.01" value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} aria-label={`${label} değeri`} className="w-16 bg-transparent text-ink font-hand font-bold text-lg py-0.5 outline-none text-center [&::-webkit-inner-spin-button]:appearance-none" />
        </div>
      </div>
    </div>
  );
}

export default function Sandbox() {
  // --- Ortak ---
  const [tab, setTab] = useState('design'); // 'design' | 'play'
  const [viewChanged, setViewChanged] = useState(false);

  // --- Tasarla ---
  const [design, setDesign] = useState(() => loadDraft() ?? freshLevel());
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [savedLevels, setSavedLevels] = useState(() => listCustomLevels());
  const [editorStatus, setEditorStatus] = useState(null); // { ok, text }
  const [history, setHistory] = useState(() => createHistory());
  const designRef = useRef(design);
  designRef.current = design;
  const lastOscChange = useRef(0);
  // Bir değişiklikten önce çağrılır: mevcut tasarım geri alınabilir olur.
  const markChange = useCallback(() => setHistory((h) => checkpoint(h, designRef.current)), []);
  const undoChange = useCallback(() => {
    const r = undo(history, designRef.current);
    if (r.state === designRef.current) return;
    dragRef.current = null;
    setHistory(r.history);
    setDesign(r.state);
    setSelectedIndex(null);
  }, [history]);
  const redoChange = useCallback(() => {
    const r = redo(history, designRef.current);
    if (r.state === designRef.current) return;
    dragRef.current = null;
    setHistory(r.history);
    setDesign(r.state);
    setSelectedIndex(null);
  }, [history]);

  // --- Dene ---
  const [params, setParams] = useState({ a: 0.5, b: 0 });
  const [inputMode, setInputMode] = useState('slider');
  const [funcText, setFuncText] = useState('x^2');
  const [autoRestart, setAutoRestart] = useState(false);
  const [sandboxMsg, setSandboxMsg] = useState('');

  const sketchRef = useRef([]); // Çizerek modunda parmağın/farenin yolu (dünya koordinatı)
  const [sketchTooShort, setSketchTooShort] = useState(false);
  const timeouts = useRef({});
  const dragRef = useRef(null);
  const pointers = useRef(new Map()); // Ekrandaki parmaklar (iki parmakla zoom için)
  const [touchMode, setTouchMode] = useState(false);
  const isDesign = tab === 'design';

  const a = toNumber(params.a);
  const b = toNumber(params.b);
  const compiled = useMemo(() => compileFunction(funcText), [funcText]);
  const fn = useMemo(() => (inputMode === 'slider' ? (x) => a * x + b : compiled.fn), [inputMode, a, b, compiled]);
  const level = useMemo(() => ({ ...design, ...PHYSICS }), [design]);

  const flash = (key, setter, text, ms) => {
    setter(text);
    clearTimeout(timeouts.current[key]);
    timeouts.current[key] = setTimeout(() => setter(typeof text === 'string' ? '' : null), ms);
  };

  const sim = useSimulation({
    level,
    fn,
    lineColor: inputMode === 'slider' ? COLORS.pencil : COLORS.ink,
    autoRestart,
    keyboard: !isDesign,
    editor: isDesign ? { selectedIndex, handleSize: touchMode ? 14 : 8 } : undefined,
    fitPoints: FIT_POINTS,
    sketchRef,
    onStart: () => setSandboxMsg(''),
    onWin: () => {
      flash('win', setSandboxMsg, 'Portala girdi!', 2000);
      sim.reset();
    },
  });
  const { toWorld, viewRef, placeBall, placeTarget, canvasRef, reset } = sim;

  useEffect(() => {
    const t = timeouts.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  // Taslak her değişiklikte saklanır: sayfa yenilense de kaybolmaz.
  useEffect(() => { saveDraft(design); }, [design]);

  // Top ve portal tasarımla aynı yerde dursun.
  useEffect(() => { placeBall(design.start); }, [design.start, placeBall]);
  useEffect(() => { placeTarget(design.target); }, [design.target, placeTarget]);

  const switchTab = (next) => {
    if (next === tab) return;
    reset(); // Oyun durur, top başlangıca döner.
    placeBall(design.start);
    setTab(next);
  };

  // --- Tasarım işlemleri ---
  const updateObstacle = useCallback((index, updater) => {
    setDesign((d) => ({ ...d, obstacles: d.obstacles.map((o, i) => (i === index ? updater(o) : o)) }));
  }, []);

  const deleteSelected = useCallback(() => {
    if (selectedIndex == null) return;
    dragRef.current = null; // Silinen duvarın sürüklemesi, kayan indeksle başka duvarı bozmasın.
    markChange();
    setDesign((d) => ({ ...d, obstacles: d.obstacles.filter((_, i) => i !== selectedIndex) }));
    setSelectedIndex(null);
  }, [selectedIndex, markChange]);

  const addWall = () => {
    if (design.obstacles.length >= MAX_OBSTACLES) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const center = toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
    markChange();
    setDesign((d) => ({ ...d, obstacles: [...d.obstacles, createObstacleAt(center)] }));
    setSelectedIndex(design.obstacles.length);
  };

  const toggleMoving = () => {
    markChange();
    updateObstacle(selectedIndex, (o) => {
    if (o.oscillate) {
      const { oscillate: _removed, ...rest } = o;
      return rest;
    }
    return { ...o, oscillate: { ...DEFAULT_OSC } };
    });
  };

  const changeOsc = (patch) => {
    // Kaydırıcıyı sürüklerken her adım ayrı geri alma olmasın: kısa aralıktaki değişiklikler tek kayıt.
    const now = Date.now();
    if (now - lastOscChange.current > 600) markChange();
    lastOscChange.current = now;
    oscUpdate(patch);
  };
  const oscUpdate = (patch) => updateObstacle(selectedIndex, (o) => ({ ...o, oscillate: { ...o.oscillate, ...patch } }));

  const saveDesign = () => {
    const saved = saveCustomLevel(design);
    if (!saved) {
      flash('save', setEditorStatus, { ok: false, text: 'Kaydedilemedi: tarayıcı kaydetmeye izin vermiyor (gizli sekme ya da dolu hafıza olabilir).' }, 4000);
      return;
    }
    setDesign(saved);
    setSavedLevels(listCustomLevels());
    flash('save', setEditorStatus, { ok: true, text: 'Kaydedildi ✓' }, 2000);
  };

  // Kaydedilmemiş iş varsa, üzerine yazmadan önce sor.
  const confirmDiscard = () =>
    !hasUnsavedChanges(design, savedLevels) ||
    window.confirm('Kaydedilmemiş değişikliklerin kaybolacak. Devam edilsin mi?');

  const newDesign = () => {
    if (!confirmDiscard()) return;
    markChange();
    setDesign(freshLevel());
    setSelectedIndex(null);
  };

  const openDesign = (lvl) => {
    if (lvl.id === design.id || !confirmDiscard()) return;
    markChange();
    setDesign(structuredClone(lvl));
    setSelectedIndex(null);
    if (!isDesign) switchTab('design');
  };

  // Şablon yeni, kaydedilmemiş bir tasarım olarak açılır (şablonun kendisi değişmez).
  const openTemplate = (t) => {
    if (!confirmDiscard()) return;
    markChange();
    setDesign(structuredClone({ name: t.name, ...t.level }));
    setSelectedIndex(null);
  };

  const removeDesign = (lvl) => {
    if (!window.confirm(`"${lvl.name}" silinsin mi?`)) return;
    deleteCustomLevel(lvl.id);
    setSavedLevels(listCustomLevels());
    // Açık olan bölüm silindiyse kaydedilmemiş taslak olarak kalır.
    if (lvl.id === design.id) setDesign(({ id: _id, ...rest }) => rest);
  };

  // Delete / Backspace: seçili duvarı sil (yazı yazarken değil).
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!isDesign || isTyping(e.target)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      }
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
        e.preventDefault();
        if (key === 'y' || e.shiftKey) redoChange(); else undoChange();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesign, deleteSelected, undoChange, redoChange]);

  // --- Canvas: sürükleme, kaydırma, zoom (fare ve dokunma) ---
  const sceneForHit = () => ({ ball: design.start, target: design.target, obstacles: design.obstacles, selectedIndex });
  const unitPx = () => BASE_UNIT_SIZE * viewRef.current.zoom;
  const pointerDistance = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return; // Sağ/orta tık sürükleme başlatmasın.
    const touch = e.pointerType === 'touch';
    if (touch !== touchMode) setTouchMode(touch);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // İkinci parmak: süren sürüklemeyi bırak, iki parmakla zoom'a geç.
    if (pointers.current.size === 2) {
      sketchRef.current = [];
      dragRef.current = { kind: 'pinch', startDistance: pointerDistance(), startZoom: viewRef.current.zoom };
      return;
    }
    if (pointers.current.size > 2) return;

    const p = toWorld(e.clientX, e.clientY);
    if (!isDesign && inputMode === 'draw') {
      reset();
      sketchRef.current = [{ x: p.x, y: p.y }];
      dragRef.current = { kind: 'sketch' };
      return;
    }
    let hit = { kind: 'none' };
    if (isDesign) {
      hit = hitTest(p, sceneForHit(), unitPx(), { touch });
      if (hit.kind === 'obstacle') setSelectedIndex(hit.index);
      else if (hit.kind === 'none') setSelectedIndex(null);
    }
    const original = hit.index != null ? design.obstacles[hit.index] : null;
    if (['ball', 'target', 'obstacle', 'handle'].includes(hit.kind)) markChange();
    dragRef.current = { ...hit, from: p, original, pan: { ...viewRef.current.pan } };
  };

  const onPointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = toWorld(e.clientX, e.clientY);
    const drag = dragRef.current;

    if (!drag) {
      if (!isDesign) { canvas.style.cursor = inputMode === 'draw' ? 'crosshair' : 'grab'; return; }
      const hover = hitTest(p, sceneForHit(), unitPx());
      canvas.style.cursor =
        hover.kind === 'handle' ? CORNER_CURSOR[hover.corner] : { ball: 'grab', target: 'grab', obstacle: 'move', none: 'grab' }[hover.kind];
      return;
    }

    switch (drag.kind) {
      case 'pinch':
        if (pointers.current.size < 2) break;
        viewRef.current.zoom = pinchZoom(drag.startZoom, drag.startDistance, pointerDistance());
        viewRef.current.userAdjusted = true;
        setViewChanged(true);
        break;
      case 'sketch':
        sketchRef.current.push({ x: p.x, y: p.y });
        break;
      case 'ball':
        canvas.style.cursor = 'grabbing';
        setDesign((d) => ({ ...d, start: { x: snap(p.x), y: snap(p.y) } }));
        break;
      case 'target':
        canvas.style.cursor = 'grabbing';
        setDesign((d) => ({ ...d, target: { x: snap(p.x), y: snap(p.y) } }));
        break;
      case 'obstacle':
        updateObstacle(drag.index, () => moveObstacle(drag.original, p.x - drag.from.x, p.y - drag.from.y));
        break;
      case 'handle':
        updateObstacle(drag.index, () => resizeObstacle(drag.original, drag.corner, p));
        break;
      default:
        canvas.style.cursor = 'move';
        // Ekran pikseli farkıyla kaydır (dünya koordinatı pan'e bağlı olduğu için onu kullanma).
        viewRef.current.pan = { x: drag.pan.x + (p.sx - drag.from.sx), y: drag.pan.y + (p.sy - drag.from.sy) };
        viewRef.current.userAdjusted = true;
        setViewChanged(true);
    }
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (dragRef.current?.kind === 'sketch') {
      const text = fitCurve(sketchRef.current);
      sketchRef.current = [];
      setSketchTooShort(text == null);
      if (text != null) setFuncText(text);
    }
    // İki parmaktan biri kalkınca kalan parmak yeni bir sürükleme başlatmasın.
    if (dragRef.current?.kind !== 'pinch' || pointers.current.size === 0) dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onWheel = (e) => {
    const view = viewRef.current;
    view.zoom = e.deltaY < 0 ? Math.min(view.zoom + 0.1, MAX_ZOOM) : Math.max(view.zoom - 0.1, MIN_ZOOM);
    view.userAdjusted = true;
    setViewChanged(true);
  };

  const resetView = () => {
    viewRef.current.pan = { x: 0, y: 0 };
    viewRef.current.userAdjusted = false; // Zoom yeniden ekrana göre otomatik ayarlanır.
    setViewChanged(false);
  };

  const setParam = (key, value) => setParams((prev) => ({ ...prev, [key]: value }));
  // Kutu boş veya "-" bırakılırsa 0'a dön (Self-Healing Input).
  const healParam = (key) => {
    if (!Number.isFinite(parseFloat(params[key]))) setParam(key, 0);
  };

  const segment = (selected, onClick, label) => (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={`flex-1 py-1.5 font-hand font-bold text-lg rounded transition-colors ${
        selected ? 'bg-ink text-white' : 'text-pencil-soft hover:text-pencil hover:bg-ink-light'
      }`}
    >
      {label}
    </button>
  );
  const tabButton = (id, label) => segment(tab === id, () => switchTab(id), label);
  const modeButton = (mode, label) => segment(inputMode === mode, () => setInputMode(mode), label);
  const segmentBox = 'flex gap-1 p-1 bg-sheet border-2 border-pencil rounded-md';

  const playPanel = (
    <>
      <div className="space-y-6">
        <div className={segmentBox}>
          {modeButton('slider', 'Kaydırıcı')}
          {modeButton('text', 'Yazarak')}
          {modeButton('draw', 'Çizerek')}
        </div>

        {inputMode === 'draw' && (
          <p className="note bg-marker/40 text-sm leading-relaxed">
            {sketchTooShort
              ? 'Çizim çok kısa kaldı. Soldan sağa daha uzun bir yol çiz.'
              : 'Tahtaya soldan sağa bir yol çiz. Çizdiğin yola en yakın fonksiyonu bulup aşağıya yazarım.'}
          </p>
        )}
        {inputMode === 'slider' ? (
          <>
            <SliderParam label="Eğim (A)" short="A" value={params.a} min={-5} max={5} onChange={(v) => setParam('a', v)} onBlur={() => healParam('a')} />
            <SliderParam label="Y-Keseni (B)" short="B" value={params.b} min={-8} max={8} onChange={(v) => setParam('b', v)} onBlur={() => healParam('b')} />
          </>
        ) : (
          <EquationInput value={funcText} onChange={setFuncText} placeholder="Örn: x^2 - 2x + 1" error={compiled.error}>
            Üs için <strong className="font-hand text-base text-ink">^</strong> kullan (<strong className="font-hand text-base text-ink">x^2</strong>). Çarpma işareti gerekmez: <strong className="font-hand text-base text-ink">2x</strong> = 2·x.<br />
            Kullanılabilir: <strong className="font-hand text-base text-ink">sin cos tan sqrt abs log exp pi e</strong>
          </EquationInput>
        )}
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const sidebar = (
    <>
      <div className={segmentBox}>
        {tabButton('design', 'Tasarla')}
        {tabButton('play', 'Dene')}
      </div>
      {isDesign ? (
        <EditorPanel
          design={design}
          selected={selectedIndex != null ? design.obstacles[selectedIndex] : null}
          savedLevels={savedLevels}
          status={editorStatus}
          onAddWall={addWall}
          onDelete={deleteSelected}
          onToggleMoving={toggleMoving}
          onOscChange={changeOsc}
          onNameChange={(name) => setDesign((d) => ({ ...d, name }))}
          onSave={saveDesign}
          onNew={newDesign}
          onOpen={openDesign}
          onRemove={removeDesign}
          onTemplate={openTemplate}
          onUndo={undoChange}
          onRedo={redoChange}
          canUndo={canUndo(history, design)}
          canRedo={canRedo(history)}
        />
      ) : (
        playPanel
      )}
    </>
  );

  const overlay = (
    <>
      {viewChanged && (
        <button
          onClick={resetView}
          className="btn btn-sm absolute bottom-3 left-3 md:bottom-6 md:left-6 z-10"
        >
          <span aria-hidden="true">⌖</span> Görünümü sıfırla
        </button>
      )}
      {sandboxMsg && (
        <div className="absolute top-14 md:top-20 left-1/2 -translate-x-1/2 note py-2 px-6 font-hand font-bold text-2xl text-ink shadow-[4px_4px_0_#262a33] z-10 whitespace-nowrap">
          {sandboxMsg}
        </div>
      )}
    </>
  );

  const equationLabel =
    inputMode === 'slider'
      ? `y = ${a.toFixed(2)}x ${b >= 0 ? `+ ${b.toFixed(2)}` : `- ${Math.abs(b).toFixed(2)}`}`
      : `y = ${funcText || '0'}`;

  return (
    <GameLayout
      subtitle={isDesign ? `Tasarla: ${design.name}` : `Dene: ${design.name}`}
      sidebar={sidebar}
      sim={sim}
      canvasProps={{
        onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onWheel,
        style: { touchAction: 'none' },
      }}
      overlay={overlay}
      equationLabel={equationLabel}
      equationColor={inputMode === 'slider' ? 'text-pencil' : 'text-ink'}
    />
  );
}
