import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  color: string;
}

const ROW_COLORS = ['#F43F5E', '#FB923C', '#FBBF24', '#34D399', '#38BDF8'];

function makeBricks(): Brick[] {
  const list: Brick[] = [];
  const cols = 6;
  const rows = 5;
  const pad = 8;
  const w = (360 - pad * (cols + 1)) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      list.push({
        x: pad + c * (w + pad),
        y: 52 + r * 24,
        w,
        h: 16,
        alive: true,
        color: ROW_COLORS[r % ROW_COLORS.length],
      });
    }
  }
  return list;
}

export const GameBrickApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'won' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('windroid_brick_best') || '0');
    } catch {
      return 0;
    }
  });

  const stRef = useRef({
    px: 140,
    pw: 82,
    bx: 180,
    by: 390,
    vx: 3.1,
    vy: -3.6,
    bricks: makeBricks(),
    score: 0,
    phase: 'ready' as 'ready' | 'playing' | 'won' | 'over',
  });

  const start = () => {
    stRef.current = {
      px: 140,
      pw: 82,
      bx: 180,
      by: 390,
      vx: Math.random() > 0.5 ? 3.1 : -3.1,
      vy: -3.8,
      bricks: makeBricks(),
      score: 0,
      phase: 'playing',
    };
    setScore(0);
    setPhase('playing');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        stRef.current.px = Math.max(8, stRef.current.px - 26);
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        stRef.current.px = Math.min(360 - stRef.current.pw - 8, stRef.current.px + 26);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rafId = 0;

    const W = canvas.width;
    const H = canvas.height;

    const loop = () => {
      const s = stRef.current;
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, W, H);

      if (s.phase === 'playing') {
        s.bx += s.vx;
        s.by += s.vy;

        if (s.bx < 8 || s.bx > W - 8) s.vx *= -1;
        if (s.by < 8) s.vy *= -1;

        // Paddle collision
        if (s.by >= 432 && s.by <= 448 && s.bx >= s.px && s.bx <= s.px + s.pw) {
          s.vy = -Math.abs(s.vy);
          const hit = (s.bx - (s.px + s.pw / 2)) / (s.pw / 2);
          s.vx = hit * 4.6;
        }

        // Brick collisions
        for (const b of s.bricks) {
          if (!b.alive) continue;
          if (s.bx > b.x - 4 && s.bx < b.x + b.w + 4 && s.by > b.y - 4 && s.by < b.y + b.h + 4) {
            b.alive = false;
            s.vy *= -1;
            s.score += 10;
            setScore(s.score);
            setBest((prev) => {
              const nb = Math.max(prev, s.score);
              try {
                localStorage.setItem('windroid_brick_best', String(nb));
              } catch {
                // ignore
              }
              return nb;
            });
            break;
          }
        }

        if (s.bricks.every((b) => !b.alive)) {
          s.phase = 'won';
          setPhase('won');
        } else if (s.by > H + 10) {
          s.phase = 'over';
          setPhase('over');
        }
      }

      // Draw bricks
      for (const b of s.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      // Draw paddle
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(s.px, 440, s.pw, 10);

      // Draw ball
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(s.bx, s.by, 7, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 360;
    stRef.current.px = Math.max(8, Math.min(360 - stRef.current.pw - 8, x - stRef.current.pw / 2));
  };

  return (
    <div className="relative flex h-full w-full flex-col bg-slate-950 text-white select-none">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-900">
        <span className="text-xs font-semibold">Brick Breaker</span>
        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span>Score {score}</span>
          <span className="text-sky-400">Best {best}</span>
          <button
            type="button"
            onClick={start}
            title="Restart"
            className="rounded p-1 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center p-2">
        <canvas
          ref={canvasRef}
          width={360}
          height={480}
          onPointerMove={handlePointerMove}
          onClick={() => {
            if (phase !== 'playing') start();
          }}
          className="h-full max-w-full rounded-xl border border-slate-800 touch-none object-contain"
        />

        {phase !== 'playing' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55">
            <div className="rounded-2xl bg-slate-900/90 border border-slate-700 px-6 py-4 text-center">
              <h3 className="text-lg font-bold">
                {phase === 'won' ? 'Stage Cleared' : phase === 'over' ? 'Game Over' : 'Brick Breaker'}
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Move mouse/finger or press ← → to steer
              </p>
              <p className="mt-3 text-xs font-semibold text-sky-400">
                Click canvas to {phase === 'ready' ? 'start' : 'play again'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
