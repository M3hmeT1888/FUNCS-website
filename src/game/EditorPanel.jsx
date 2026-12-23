// Sandbox "Tasarla" sekmesinin yan panel içeriği.
import { MAX_OBSTACLES } from './editorGeometry';
import { TEMPLATES } from './templates';

function RangeRow({ label, value, min, max, step, onChange }) {
  return (
    <label className="block">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-hand font-bold text-redpen">{value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
        className="w-full mt-1 cursor-pointer"
      />
    </label>
  );
}

export function EditorPanel({
  design, selected, savedLevels, status,
  onAddWall, onDelete, onToggleMoving, onOscChange, onNameChange, onSave, onNew, onOpen, onRemove, onTemplate, onUndo, onRedo, canUndo, canRedo,
}) {
  const wallCount = design.obstacles.length;
  const full = wallCount >= MAX_OBSTACLES;

  return (
    <div className="space-y-5">
      {/* Duvarlar */}
      <div className="note space-y-3">
        <div className="flex justify-between items-baseline">
          <span className="note-title">Duvarlar</span>
          <span data-testid="wall-count" className="font-hand text-lg text-pencil-soft">{wallCount} / {MAX_OBSTACLES}</span>
        </div>
        <button onClick={onAddWall} disabled={full} className="btn btn-sm btn-red w-full">
          + Duvar ekle
        </button>
        <div className="flex gap-2">
          <button onClick={onUndo} disabled={!canUndo} aria-label="Geri al" title="Geri al (Ctrl+Z)" className="btn btn-sm flex-1">
            ↶ Geri al
          </button>
          <button onClick={onRedo} disabled={!canRedo} aria-label="Yinele" title="Yinele (Ctrl+Shift+Z)" className="btn btn-sm flex-1">
            Yinele ↷
          </button>
        </div>
        {full && <p className="hint-text">En fazla {MAX_OBSTACLES} duvar koyabilirsin.</p>}

        {selected ? (
          <div className="space-y-3 pt-3 border-t-2 border-dashed border-pencil/25">
            <div className="flex items-center justify-between">
              <span className="text-sm">Hareketli duvar</span>
              <button
                onClick={onToggleMoving}
                role="switch"
                aria-checked={Boolean(selected.oscillate)}
                aria-label="Hareketli"
                className="switch"
              >
                <span />
              </button>
            </div>
            {selected.oscillate && (
              <>
                <RangeRow label="Genlik" value={selected.oscillate.amplitude} min={0.5} max={6} step={0.5} onChange={(v) => onOscChange({ amplitude: v })} />
                <RangeRow label="Hız" value={selected.oscillate.speed} min={0.2} max={3} step={0.1} onChange={(v) => onOscChange({ speed: v })} />
              </>
            )}
            <button onClick={onDelete} className="btn btn-sm w-full">
              Seçili duvarı sil
            </button>
          </div>
        ) : (
          <p className="hint-text">
            Duvarı seçmek için üstüne tıkla, köşelerinden boyutlandır. Topu ve portalı sürükleyerek yerleştir. Seçili duvarı Delete tuşuyla da silebilirsin.
          </p>
        )}
      </div>

      {/* Kaydet */}
      <div className="note space-y-3">
        <label htmlFor="design-name" className="note-title block">Bölümün adı</label>
        <input
          id="design-name"
          type="text"
          value={design.name}
          onChange={(e) => onNameChange(e.target.value)}
          maxLength={40}
          aria-label="Bölüm adı"
          className="field font-hand font-bold text-lg py-1.5"
        />
        <div className="flex gap-2">
          <button onClick={onSave} className="btn btn-sm btn-ink flex-1">Kaydet</button>
          <button onClick={onNew} className="btn btn-sm flex-1">Yeni</button>
        </div>
        {status && (
          <p role="status" className={`text-sm font-bold ${status.ok ? 'text-ink' : 'text-redpen'}`}>
            {status.text}
          </p>
        )}
      </div>

      {/* Şablonlar */}
      <div className="space-y-2">
        <span className="note-title">Şablonlar</span>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.name}
              onClick={() => onTemplate(t)}
              aria-label={`Şablon: ${t.name}`}
              className="px-3 py-1 font-hand font-bold text-lg bg-sheet border-2 border-pencil/50 rounded hover:border-ink hover:text-ink transition-colors"
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Bölümlerim */}
      <div className="space-y-2">
        <span className="note-title">Bölümlerim</span>
        {savedLevels.length === 0 ? (
          <p className="hint-text">Kaydettiğin bölümler burada listelenir.</p>
        ) : (
          <ul className="bg-sheet border-2 border-pencil rounded-md divide-y-2 divide-dashed divide-pencil/20">
            {savedLevels.map((lvl) => (
              <li key={lvl.id} className={`flex items-center gap-2 px-3 ${lvl.id === design.id ? 'bg-marker/40' : ''}`}>
                <button
                  onClick={() => onOpen(lvl)}
                  aria-label={`Aç: ${lvl.name}`}
                  className="flex-1 min-w-0 text-left py-2 truncate hover:text-ink"
                >
                  <span className="font-hand font-bold text-lg">{lvl.name}</span>
                  <span className="ml-2 text-sm text-pencil-soft">{lvl.obstacles.length} duvar</span>
                </button>
                <button
                  onClick={() => onRemove(lvl)}
                  aria-label={`Sil: ${lvl.name}`}
                  className="text-pencil-soft hover:text-redpen px-1 text-lg"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
