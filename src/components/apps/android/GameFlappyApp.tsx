import React, { useEffect, useRef, useState } from 'react';
import { useOS } from '../../../context/OSContext';

interface Pipe {
  x: number;
  gapY: number;
  passed: boolean;
}

export const GameFlappyApp: React.FC = () => {
  const { bestFlappy, setBestFlappy } = useOS();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    birdY: 220,
    velY: 0,
    pipes: [] as Pipe[],
    frame: 0,
    score: 0,
    phase: 'ready' as 'ready' | 'playing' | 'over',
  });

  const flap = () => {
    const st = stateRef.current;
    if (st.phase === 'ready' || st.phase === 'over') {
      st.birdY = 220;
      st.velY = -6.2;
      st.pipes = [{ x: 340, gapY: 190, passed: false }];
      st.frame = 0;
      st.score = 0;
      st.phase = 'playing';
      setScore(0);
      setPhase('playing');
    } else {
      st.velY = -6.2;
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const GAP = 135;
    let rafId = 0;

    const loop = () => {
      const st = stateRef.current;
      // Background
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0C4A6E');
      sky.addColorStop(1, '#0284C7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (st.phase === 'playing') {
        st.frame += 1;
        st.velY += 0.34;
        st.birdY += st.velY;

        if (st.frame % 95 === 0) {
          st.pipes.push({
            x: W + 20,
            gapY: 100 + Math.random() * (H - 260),
            passed: false,
          });
        }

        for (const p of st.pipes) {
          p.x -= 2.4;
          if (!p.passed && p.x + 48 < 80) {
            p.passed = true;
            st.score += 1;
            setScore(st.score);
            setBestFlappy(st.score);
          }
          // Collision
          if (80 + 13 > p.x && 80 - 13 < p.x + 48) {
            if (st.birdY - 12 < p.gapY - GAP / 2 || st.birdY + 12 > p.gapY + GAP / 2) {
              st.phase = 'over';
              setPhase('over');
            }
          }
        }
        st.pipes = st.pipes.filter((p) => p.x > -70);

        if (st.birdY > H - 24 || st.birdY < 12) {
          st.phase = 'over';
          setPhase('over');
        }
      } else if (st.phase === 'ready') {
        st.birdY = 220 + Math.sin(Date.now() / 220) * 10;
      }

      // Draw pipes
      ctx.fillStyle = '#10B981';
      for (const p of st.pipes) {
        ctx.fillRect(p.x, 0, 48, p.gapY - GAP / 2);
        ctx.fillRect(p.x, p.gapY + GAP / 2, 48, H - (p.gapY + GAP / 2));
        ctx.fillStyle = '#059669';
        ctx.fillRect(p.x - 4, p.gapY - GAP / 2 - 14, 56, 14);
        ctx.fillRect(p.x - 4, p.gapY + GAP / 2, 56, 14);
        ctx.fillStyle = '#10B981';
      }

      // Ground
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, H - 16, W, 16);

      // Bird
      ctx.save();
      ctx.translate(80, st.birdY);
      ctx.rotate(Math.max(-0.4, Math.min(0.6, st.velY * 0.05)));
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(5, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(6.5, -4, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(11, -1);
      ctx.lineTo(20, 3);
      ctx.lineTo(11, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [setBestFlappy]);

  return (
    <div
      onClick={flap}
      className="relative flex h-full w-full cursor-pointer items-center justify-center bg-slate-950 select-none overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        width={360}
        height={520}
        className="h-full w-full object-cover"
      />

      <div className="pointer-events-none absolute top-4 left-0 right-0 flex justify-between px-4 text-white drop-shadow">
        <span className="text-2xl font-bold tabular-nums">{score}</span>
        <span className="text-xs font-medium bg-black/35 px-2.5 py-1 rounded-lg tabular-nums">
          Best {bestFlappy}
        </span>
      </div>

      {phase !== 'playing' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/35 text-white">
          <div className="rounded-2xl bg-slate-950/75 px-6 py-4 text-center backdrop-blur-md">
            <h3 className="text-lg font-bold">
              {phase === 'over' ? 'Round Complete' : 'Sky Hop'}
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              {phase === 'over'
                ? `Score ${score} · Best ${bestFlappy}`
                : 'Click or press Space to hop'}
            </p>
            <p className="mt-3 text-xs font-semibold text-amber-300">
              {phase === 'over' ? 'Tap to play again' : 'Tap to start'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
