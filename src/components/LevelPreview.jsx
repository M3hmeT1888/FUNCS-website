import { useEffect, useRef } from 'react';
import { drawScene, getViewport } from '../game/render';
import { defaultFitPoints, fitZoom } from '../game/view';

const NO_LINE = () => NaN; // Önizlemede denklem çizgisi yok

// Bölümün küçük, durağan resmi: duvarlar, top ve portal.
export default function LevelPreview({ level, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = { width, height };
      // Küçük kartta köşe payı gerekmez; yine de noktalar kenara yapışmasın diye biraz uzaklaştır.
      const zoom = fitZoom({ width: width * 1.6, height: height * 1.6 }, defaultFitPoints(level), level.zoom) / 1.6;
      const vp = getViewport(size, { zoom, pan: { x: 0, y: 0 } });
      drawScene(ctx, vp, {
        fn: NO_LINE,
        lineColor: 'transparent',
        ball: level.start,
        target: level.target,
        obstacles: level.obstacles ?? [],
        zoom,
        time: 0,
        editor: { selectedIndex: null },
        labels: false,
      });
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [level]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
