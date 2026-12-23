import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

type Point = { x: number; y: number };
const COLS = 16;
const ROWS = 18;

function randomFood(snake: Point[]): Point {
  let candidate: Point = { x: 8, y: 8 };
  for (let i = 0; i < 80; i++) {
    const p = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) {
      candidate = p;
      break;
    }
  }
  return candidate;
}

export const GameSnakeApp: React.FC = () => {
  const { notify } = useOS();
  const [snake, setSnake] = useState<Point[]>([
    { x: 8, y: 9 },
    { x: 7, y: 9 },
    { x: 6, y: 9 },
  ]);
  const [food, setFood] = useState<Point>({ x: 11, y: 9 });
  const [dir, setDir] = useState<Point>({ x: 1, y: 0 });
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('windroid_snake_best') || '0');
    } catch {
      return 0;
    }
  });

  const dirRef = useRef<Point>(dir);
  dirRef.current = dir;
  const foodRef = useRef<Point>(food);
  foodRef.current = food;

  const setDirection = useCallback((nx: number, ny: number) => {
    setDir((prev) => {
      if (prev.x === -nx && prev.y === -ny) return prev;
      return { x: nx, y: ny };
    });
  }, []);

  const start = useCallback(() => {
    const initial = [
      { x: 8, y: 9 },
      { x: 7, y: 9 },
      { x: 6, y: 9 },
    ];
    setSnake(initial);
    setDir({ x: 1, y: 0 });
    setFood(randomFood(initial));
    setScore(0);
    setPhase('playing');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setDirection(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setDirection(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        setDirection(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        setDirection(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDirection]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const speed = Math.max(85, 165 - score * 4);
    const timer = window.setInterval(() => {
      setSnake((prev) => {
        const d = dirRef.current;
        const head = { x: prev[0].x + d.x, y: prev[0].y + d.y };
        if (
          head.x < 0 ||
          head.x >= COLS ||
          head.y < 0 ||
          head.y >= ROWS ||
          prev.some((s) => s.x === head.x && s.y === head.y)
        ) {
          setPhase('over');
          notify('Snake Arcade', 'Game over — tap Restart to play again.', 'info');
          return prev;
        }
        const ate = head.x === foodRef.current.x && head.y === foodRef.current.y;
        const next = ate ? [head, ...prev] : [head, ...prev.slice(0, -1)];
        if (ate) {
          setFood(randomFood(next));
          setScore((s) => {
            const ns = s + 1;
            setBest((b) => {
              const nb = Math.max(b, ns);
              try {
                localStorage.setItem('windroid_snake_best', String(nb));
              } catch {
                // ignore
              }
              return nb;
            });
            return ns;
          });
        }
        return next;
      });
    }, speed);
    return () => window.clearInterval(timer);
  }, [notify, phase, score]);

  return (
    <div className="flex h-full flex-col justify-between bg-slate-950 p-4 text-slate-100">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight">Snake Classic</h2>
          <p className="text-[11px] text-slate-400">Arrow keys or D-pad</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 text-center">
            <div className="text-[10px] text-slate-400">Score</div>
            <div className="text-sm font-semibold tabular-nums">{score}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 text-center">
            <div className="text-[10px] text-slate-400">Best</div>
            <div className="text-sm font-semibold tabular-nums text-emerald-400">{best}</div>
          </div>
          <button
            type="button"
            onClick={start}
            title="Restart"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="relative mx-auto my-2 w-full max-w-[320px] flex-1 max-h-[360px] rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
        <div
          className="grid h-full w-full gap-[1px]"
          style={{
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            gridTemplateRows: `repeat(${ROWS}, 1fr)`,
          }}
        >
          {Array.from({ length: COLS * ROWS }).map((_, i) => {
            const x = i % COLS;
            const y = Math.floor(i / COLS);
            const isHead = snake[0].x === x && snake[0].y === y;
            const isBody = !isHead && snake.some((s) => s.x === x && s.y === y);
            const isFood = food.x === x && food.y === y;
            return (
              <div
                key={i}
                className={`rounded-[3px] ${
                  isHead
                    ? 'bg-emerald-300'
                    : isBody
                      ? 'bg-emerald-500'
                      : isFood
                        ? 'bg-rose-500 rounded-full'
                        : 'bg-slate-950/60'
                }`}
              />
            );
          })}
        </div>

        {phase !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/75 backdrop-blur-sm">
            <h3 className="text-lg font-bold">
              {phase === 'over' ? 'Game Over' : 'Snake Classic'}
            </h3>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              {phase === 'over' ? `Score ${score} · Best ${best}` : 'Eat red dots to grow'}
            </p>
            <button
              type="button"
              onClick={start}
              className="mt-3 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              {phase === 'over' ? 'Play Again' : 'Start Game'}
            </button>
          </div>
        )}
      </div>

      {/* D-pad */}
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => setDirection(0, -1)}
          aria-label="Up"
          className="flex h-8 w-12 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDirection(-1, 0)}
            aria-label="Left"
            className="flex h-8 w-12 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDirection(0, 1)}
            aria-label="Down"
            className="flex h-8 w-12 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDirection(1, 0)}
            aria-label="Right"
            className="flex h-8 w-12 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
