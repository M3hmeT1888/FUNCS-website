import { useEffect, useRef } from 'react';

// Ana sayfa arka planı: kayan bir dalga üzerinde yuvarlanan top. Sadece süs; oyun koduna bağlı değil.
export default function HeroBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frameId;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const wave = (x, t, k) => height * 0.72 + Math.sin(x * 0.006 + t * 0.6 + k) * height * 0.08 + Math.sin(x * 0.013 - t * 0.4 + k) * height * 0.03;

    const draw = (now) => {
      const t = reduceMotion ? 0 : now / 1000;
      ctx.clearRect(0, 0, width, height);

      // Izgara
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.06)';
      ctx.lineWidth = 1;
      const step = 48;
      for (let x = (-(t * 12) % step); x < width; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 0; y < height; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }

      // Dalgalar
      [['rgba(59, 130, 246, 0.25)', 1.7], ['rgba(168, 85, 247, 0.55)', 0]].forEach(([color, k]) => {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 6) {
          const y = wave(x, t, k);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
      });

      // Top: dalga boyunca soldan sağa gider
      const bx = reduceMotion ? width * 0.3 : ((t * 90) % (width + 80)) - 40;
      const by = wave(bx, t, 0) - 10;
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#f43f5e';
      ctx.fill();
      ctx.shadowBlur = 0;

      if (!reduceMotion) frameId = requestAnimationFrame(draw);
    };
    frameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}
