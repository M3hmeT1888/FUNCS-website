// Tüm oyun modlarının ortak beyni: oyun döngüsü, fizik adımları, çizim, başlat/duraklat.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClock, PHYSICS_STEP, stepBall } from '../engine/physics';
import { drawScene, getViewport, screenBounds } from './render';
import { createBurst, createTrail, stepParticles } from './effects';
import { playSound } from './sound';
import { analyze } from './analysis';
import { collectStars } from './stars';
import { isLensOn, setLensOn } from './lens';
import { defaultFitPoints, fitView, fitZoom } from './view';

/**
 * @param {object} options
 * @param {object} options.level  { start, target, gravity, friction, zoom, obstacles }
 * @param {(x:number)=>number} options.fn  Derlenmiş denklem
 * @param {string} options.lineColor
 * @param {boolean} options.autoRestart  Top kaybolunca otomatik tekrar başlasın mı
 * @param {object} [options.fixedBounds]  Verilirse ekran yerine bu dünya sınırları kullanılır
 * @param {(time:number, info:{stars:number, collected:Set<number>}) => void} [options.onWin]
 * @param {{selectedIndex:number|null}} [options.editor]  Verilirse editör görünümü çizilir
 * @param {{x:number,y:number}[]} [options.fitPoints]  Ekrana sığdırılacak noktalar (varsayılan: top, portal, engeller)
 * @param {boolean} [options.fitCenter]  Sığdırırken kamerayı noktaların ortasına al
 * @param {boolean} [options.keyboard=true]  Enter ile başlat/duraklat açık mı
 * @param {(x:number)=>number} [options.hintFn]  Verilirse ipucu eğrisi kesik çizgiyle çizilir
 * @param {{current: {x:number,y:number}[]}} [options.sketchRef]  Oyuncunun o an eliyle çizdiği yol
 * @param {() => void} [options.onStart]  Baştan başlatılınca (devam ettirmede değil)
 */
export function useSimulation({ level, fn, lineColor, autoRestart, fixedBounds, onWin, onStart, editor, keyboard = true, fitPoints, fitCenter = false, hintFn, sketchRef }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'

  // userAdjusted: oyuncu kendisi kaydırdı/zoom yaptıysa otomatik sığdırma durur.
  const viewRef = useRef({ pan: { x: 0, y: 0 }, zoom: level.zoom, userAdjusted: false });
  const sizeRef = useRef({ width: 0, height: 0 });
  const checkpointRef = useRef({ ...level.start });
  const ballRef = useRef({ ...level.start, vx: 0, vy: 0 });
  const targetRef = useRef({ ...level.target });

  // Döngünün her karede en güncel değerleri görmesi için ref'ler.
  // Böylece denklem her değiştiğinde döngü baştan kurulmaz.
  const live = useRef({});
  const [lensOn, setLens] = useState(() => isLensOn());
  const toggleLens = useCallback(() => {
    setLens(!lensOn);
    setLensOn(!lensOn);
  }, [lensOn]);
  const analysis = useMemo(() => (lensOn ? analyze(fn) : null), [lensOn, fn]);
  const pointerRef = useRef(null); // Farenin ekrandaki x'i: top dururken gözlük bu noktayı inceler
  live.current = { level, fn, lineColor, autoRestart, fixedBounds, onWin, onStart, editor, keyboard, fitPoints, fitCenter, hintFn, sketchRef, analysis, status };

  const elapsedRef = useRef(0); // Bu denemede oynanan süre (duraklatma hariç), saniye
  const collectedRef = useRef(new Set()); // Bu denemede toplanan yıldızlar
  const resetBall = useCallback(() => {
    collectedRef.current = new Set();
    ballRef.current = { ...checkpointRef.current, vx: 0, vy: 0 };
    elapsedRef.current = 0;
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    resetBall();
  }, [resetBall]);

  const toggle = useCallback(() => {
    const current = live.current.status;
    if (current === 'playing') return setStatus('paused');
    if (current === 'paused') return setStatus('playing');
    resetBall();
    live.current.onStart?.();
    playSound('start');
    setStatus('playing');
  }, [resetBall]);

  /** Topun başlangıç noktasını ve hedefi değiştirir (sandbox sürükleme, sonsuz mod). */
  const ghostRef = useRef([]); // Son başarısız denemenin yolu: sonraki denemede soluk gösterilir
  const placeBall = useCallback((pos) => {
    ghostRef.current = []; // Konum değişti: eski yol anlamsız
    checkpointRef.current = { x: pos.x, y: pos.y };
    ballRef.current = { x: pos.x, y: pos.y, vx: 0, vy: 0 };
  }, []);
  const placeTarget = useCallback((pos) => {
    targetRef.current = { x: pos.x, y: pos.y };
  }, []);

  /** Fare konumunu dünya koordinatına çevirir. */
  const toWorld = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, sx: 0, sy: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const vp = getViewport(sizeRef.current, viewRef.current);
    return { x: (sx - vp.cx) / vp.unit, y: (vp.cy - sy) / vp.unit, sx, sy };
  }, []);

  // Enter: başlat / duraklat / devam et.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Enter' || !live.current.keyboard) return;
      // Odaktaki bir butonda Enter zaten tıklama üretir; iki kez tetiklenmesin.
      if (e.target instanceof HTMLButtonElement) return;
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggle]);

  // Oyun döngüsü: sadece bir kez kurulur.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;
    const ctx = canvas.getContext('2d');

    // Pencere VEYA yan panel boyutu değişince canvas'ı yeniden boyutlandır.
    // Telefonlarda (yüksek piksel yoğunluğu) bulanık görünmemesi için cihaz pikseliyle çizilir.
    let dpr = 1;
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      const width = container.clientWidth;
      const height = container.clientHeight;
      sizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const onPointer = (e) => { pointerRef.current = e.clientX - canvas.getBoundingClientRect().left; };
    const onLeave = (e) => { if (e.pointerType === 'mouse') pointerRef.current = null; };
    canvas.addEventListener('pointermove', onPointer);
    canvas.addEventListener('pointerdown', onPointer);
    canvas.addEventListener('pointerleave', onLeave);

    const clock = createClock();
    const trail = createTrail();
    let particles = [];
    // İşletim sisteminde "hareketi azalt" açıksa süs animasyonları (parçacık, portal nabzı) kapalı.
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const path = createTrail(1500); // Bu denemenin tüm yolu (hayalet iz için)
    let swallowed = false; // Kazanınca top portala "girer": parçacıklar biter ya da yeniden başlanana kadar gizli.
    let time = 0;
    let last = performance.now();
    let frameId;

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      time += dt;

      const s = live.current;
      const view = viewRef.current;
      if (!view.userAdjusted) {
        const points = s.fitPoints ?? defaultFitPoints(s.level);
        if (s.fitCenter) Object.assign(view, fitView(sizeRef.current, points, s.level.zoom));
        else view.zoom = fitZoom(sizeRef.current, points, s.level.zoom);
      }
      const vp = getViewport(sizeRef.current, view);

      if (s.status === 'playing') {
        swallowed = false;
        const steps = clock.advance(dt);
        const bounds = s.fixedBounds ?? screenBounds(vp);
        for (let i = 0; i < steps; i++) {
          elapsedRef.current += PHYSICS_STEP;
          const result = stepBall(ballRef.current, s.fn, s.level, {
            target: targetRef.current,
            bounds,
            time,
          });
          if (result !== 'dead' && collectStars(ballRef.current, s.level.stars, collectedRef.current)) playSound('star');
          if (result === 'win') {
            particles = reduceMotion ? [] : createBurst(targetRef.current);
            playSound('win');
            ghostRef.current = [];
            path.clear();
            swallowed = true;
            trail.clear();
            live.current.status = 'idle'; // Aynı karede tekrar kazanmasın.
            setStatus('idle');
            s.onWin?.(Math.round(elapsedRef.current * 100) / 100, { stars: collectedRef.current.size, collected: new Set(collectedRef.current) });
            break;
          }
          if (result === 'dead') {
            playSound('dead');
            ghostRef.current = path.points.slice();
            path.clear();
            trail.clear();
            resetBall();
            if (!s.autoRestart) {
              live.current.status = 'idle';
              setStatus('idle');
              break;
            }
          }
        }
        if (live.current.status === 'playing') {
          trail.push(ballRef.current);
          path.push(ballRef.current);
        }
      } else {
        clock.reset();
        if (live.current.status !== 'paused') {
          trail.clear();
          path.clear();
        }
        if (s.editor) ghostRef.current = [];
      }
      particles = stepParticles(particles, dt);
      if (particles.length === 0) swallowed = false;

      let lens;
      if (s.analysis && !s.editor) {
        const follow = s.status !== 'idle' || pointerRef.current == null;
        lens = { x: follow ? ballRef.current.x : (pointerRef.current - vp.cx) / vp.unit, points: s.analysis.points };
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, vp, {
        fn: s.fn,
        lineColor: s.lineColor,
        ball: ballRef.current,
        target: targetRef.current,
        obstacles: s.level.obstacles ?? [],
        zoom: view.zoom,
        time,
        editor: s.editor,
        trail: trail.points,
        ghost: ghostRef.current,
        hintFn: s.hintFn,
        stars: s.level.stars,
        collected: collectedRef.current,
        lens,
        sketch: s.sketchRef?.current,
        pulse: !reduceMotion,
        particles,
        hideBall: swallowed,
      });
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      canvas.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('pointerdown', onPointer);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [resetBall]);

  return {
    canvasRef,
    containerRef,
    status,
    isPlaying: status === 'playing',
    isPaused: status === 'paused',
    toggle,
    reset,
    placeBall,
    placeTarget,
    toWorld,
    lensOn,
    toggleLens,
    analysis,
    viewRef,
    ballRef,
    targetRef,
  };
}
