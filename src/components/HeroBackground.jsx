import { useEffect, useRef } from 'react';

// Ana sayfa resmi: deftere çizilmiş bir eğri, üstünde yuvarlanıp sarı portala düşen top.
const INK = '#2747c9';
const PENCIL = '#262a33';
const RED = '#cf3a2b';
const MARKER = '#ffe347';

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

    // Soldan yüksekten başlayıp dalgalanarak sağ alta inen eğri.
    const curve = (x) => {
      const u = x / width;
      return height * (0.18 + 0.5 * u) + Math.sin(u * 9) * height * 0.08;
    };
    const portal = () => ({ x: width * 0.9, y: Math.min(curve(width * 0.9) + 26, height - 14) });

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);

      // Eğri: tükenmez kalem
      ctx.beginPath();
      for (let x = -10; x <= width * 0.86; x += 4) {
        const y = curve(x);
        if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Portal
      const p = portal();
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 34, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = MARKER; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = PENCIL; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 17, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = PENCIL; ctx.fill();

      // Top: eğri boyunca hızlanarak iner, sonunda portala düşer, baştan başlar.
      const cycle = 6;
      const t = reduceMotion ? 0.35 : ((now / 1000) % cycle) / cycle;
      const end = width * 0.86;
      let bx;
      let by;
      if (t < 0.85) {
        bx = 40 + (end - 40) * (t / 0.85) ** 1.6;
        by = curve(bx) - 13;
      } else {
        const k = (t - 0.85) / 0.15;
        bx = end + (p.x - end) * k;
        by = curve(end) - 13 + (p.y - curve(end) + 13) * k * k;
      }
      if (t < 0.97) {
        ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
        ctx.fillStyle = RED; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = PENCIL; ctx.stroke();
        ctx.beginPath(); ctx.arc(bx - 4.5, by - 4.5, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
      }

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
