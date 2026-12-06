import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

const GRID_STEP = 56;
const SIGNAL_COUNT = 14;

function createSignals(width, height, isDark) {
  const cols = Math.max(4, Math.floor(width / GRID_STEP));
  const rows = Math.max(4, Math.floor(height / GRID_STEP));
  const signals = [];

  for (let i = 0; i < SIGNAL_COUNT; i += 1) {
    const horizontal = i % 2 === 0;
    const isEmerald = i % 5 === 0;
    signals.push({
      horizontal,
      index: horizontal ? (i * 3) % rows : (i * 5) % cols,
      pos: ((i * 173) % Math.max(width, height)) - 120,
      speed: 0.35 + (i % 4) * 0.14,
      length: 68 + (i % 3) * 34,
      color: isEmerald
        ? isDark
          ? 'rgba(52, 211, 153, 0.28)'
          : 'rgba(5, 150, 105, 0.22)'
        : isDark
        ? 'rgba(244, 244, 245, 0.16)'
        : 'rgba(24, 24, 27, 0.13)',
      headColor: isEmerald
        ? isDark
          ? 'rgba(52, 211, 153, 0.62)'
          : 'rgba(5, 150, 105, 0.48)'
        : isDark
        ? 'rgba(250, 250, 250, 0.36)'
        : 'rgba(9, 9, 11, 0.28)',
    });
  }
  return signals;
}

export function LiveLedgerBackground({ className = '' }) {
  const { isDark } = useTheme();
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: -999, y: -999, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let signals = [];
    let rafId = null;
    let inView = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      signals = createSignals(width, height, isDark);
    };

    const drawFrame = (animate) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural coordinate grid
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(24, 24, 27, 0.052)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0.5; x < width; x += GRID_STEP) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0.5; y < height; y += GRID_STEP) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Subtle intersection crosshairs + cursor proximity lift
      const ptr = pointerRef.current;
      const dotRgb = isDark ? '244, 244, 245' : '24, 24, 27';
      for (let x = GRID_STEP; x < width; x += GRID_STEP) {
        for (let y = GRID_STEP; y < height; y += GRID_STEP) {
          let alpha = isDark ? 0.11 : 0.09;
          let radius = 1;
          if (ptr.active) {
            const dx = x - ptr.x;
            const dy = y - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 28000) {
              const factor = 1 - Math.sqrt(distSq) / 168;
              alpha = (isDark ? 0.12 : 0.1) + factor * 0.32;
              radius = 1 + factor * 1.4;
            }
          }
          ctx.fillStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
          ctx.fillRect(x - radius * 0.5, y - radius * 0.5, radius, radius);
        }
      }

      // Soft radial spotlight following pointer
      if (ptr.active) {
        const grad = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 240);
        grad.addColorStop(0, isDark ? 'rgba(52, 211, 153, 0.08)' : 'rgba(5, 150, 105, 0.055)');
        grad.addColorStop(0.55, isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(24, 24, 27, 0.025)');
        grad.addColorStop(1, isDark ? 'rgba(9, 9, 11, 0)' : 'rgba(250, 250, 251, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(ptr.x - 240, ptr.y - 240, 480, 480);
      }

      // Travelling ledger audit pulses along grid hairlines
      const maxCols = Math.max(1, Math.floor(width / GRID_STEP));
      const maxRows = Math.max(1, Math.floor(height / GRID_STEP));
      const clearStop = isDark ? 'rgba(255, 255, 255, 0)' : 'rgba(24, 24, 27, 0)';
      for (let i = 0; i < signals.length; i += 1) {
        const s = signals[i];
        if (animate) {
          s.pos += s.speed;
          const limit = s.horizontal ? width + s.length : height + s.length;
          if (s.pos > limit) {
            s.pos = -s.length;
            s.index = s.horizontal
              ? (s.index + 2) % maxRows || 1
              : (s.index + 3) % maxCols || 1;
          }
        }

        if (s.horizontal) {
          const y = Math.min(maxRows - 1, Math.max(1, s.index)) * GRID_STEP + 0.5;
          const g = ctx.createLinearGradient(s.pos - s.length, y, s.pos, y);
          g.addColorStop(0, clearStop);
          g.addColorStop(0.85, s.color);
          g.addColorStop(1, s.headColor);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(s.pos - s.length, y);
          ctx.lineTo(s.pos, y);
          ctx.stroke();
        } else {
          const x = Math.min(maxCols - 1, Math.max(1, s.index)) * GRID_STEP + 0.5;
          const g = ctx.createLinearGradient(x, s.pos - s.length, x, s.pos);
          g.addColorStop(0, clearStop);
          g.addColorStop(0.85, s.color);
          g.addColorStop(1, s.headColor);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(x, s.pos - s.length);
          ctx.lineTo(x, s.pos);
          ctx.stroke();
        }
      }
    };

    const tick = () => {
      if (!inView || document.hidden) {
        rafId = null;
        return;
      }
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion) {
        drawFrame(false);
        return;
      }
      if (rafId === null && inView && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointerRef.current = { x, y, active: true };
      } else {
        pointerRef.current.active = false;
      }
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        startLoop();
      }
    };

    resize();
    drawFrame(false);
    startLoop();

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) startLoop();
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="live-bg"
      className={`pointer-events-none select-none w-full h-full ${className}`}
    />
  );
}
