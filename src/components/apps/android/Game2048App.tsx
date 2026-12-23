import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

type Grid = number[][];

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandom(grid: Grid): Grid {
  const next = grid.map((r) => [...r]);
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (next[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return next;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRowLeft(row: number[]): { row: number[]; score: number; moved: boolean } {
  const nonZero = row.filter((n) => n !== 0);
  const out: number[] = [];
  let score = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      out.push(merged);
      score += merged;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < 4) out.push(0);
  const moved = out.some((v, idx) => v !== row[idx]);
  return { row: out, score, moved };
}

function rotateCW(g: Grid): Grid {
  const res = emptyGrid();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      res[c][3 - r] = g[r][c];
    }
  }
  return res;
}

function canMove(g: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (g[r][c] === 0) return true;
      if (c < 3 && g[r][c] === g[r][c + 1]) return true;
      if (r < 3 && g[r][c] === g[r + 1][c]) return true;
    }
  }
  return false;
}

function tileColor(val: number): string {
  switch (val) {
    case 0:
      return 'bg-slate-800/70 text-transparent';
    case 2:
      return 'bg-slate-200 text-slate-900';
    case 4:
      return 'bg-amber-100 text-slate-900';
    case 8:
      return 'bg-orange-400 text-white';
    case 16:
      return 'bg-orange-500 text-white';
    case 32:
      return 'bg-rose-500 text-white';
    case 64:
      return 'bg-rose-600 text-white';
    case 128:
      return 'bg-amber-400 text-slate-950';
    case 256:
      return 'bg-amber-500 text-slate-950';
    case 512:
      return 'bg-emerald-500 text-white';
    case 1024:
      return 'bg-sky-500 text-white';
    default:
      return 'bg-indigo-600 text-white';
  }
}

export const Game2048App: React.FC = () => {
  const { best2048, setBest2048 } = useOS();
  const [grid, setGrid] = useState<Grid>(() => addRandom(addRandom(emptyGrid())));
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const reset = useCallback(() => {
    setGrid(addRandom(addRandom(emptyGrid())));
    setScore(0);
    setGameOver(false);
  }, []);

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (gameOver) return;
      const turns = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      let work = grid.map((r) => [...r]);
      for (let i = 0; i < turns; i++) work = rotateCW(work);

      let totalGain = 0;
      let anyMoved = false;
      const slid = work.map((row) => {
        const res = slideRowLeft(row);
        totalGain += res.score;
        if (res.moved) anyMoved = true;
        return res.row;
      });

      if (!anyMoved) return;

      let restored = slid;
      const back = (4 - turns) % 4;
      for (let i = 0; i < back; i++) restored = rotateCW(restored);
      const nextGrid = addRandom(restored);
      setGrid(nextGrid);
      const nextScore = score + totalGain;
      setScore(nextScore);
      setBest2048(nextScore);
      if (!canMove(nextGrid)) setGameOver(true);
    },
    [gameOver, grid, score, setBest2048]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        move('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        move('right');
      } else if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        move('up');
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        move('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <div className="flex h-full flex-col justify-between bg-slate-950 p-4 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">2048</h2>
          <p className="text-[11px] text-slate-400">Merge matching numbers</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-center">
            <div className="text-[10px] text-slate-400">Score</div>
            <div className="text-sm font-semibold tabular-nums">{score}</div>
          </div>
          <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-center">
            <div className="text-[10px] text-slate-400">Best</div>
            <div className="text-sm font-semibold tabular-nums text-amber-400">{best2048}</div>
          </div>
          <button
            type="button"
            onClick={reset}
            title="New game"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="relative mx-auto my-auto w-full max-w-[330px] aspect-square rounded-2xl bg-slate-900 p-2.5 border border-slate-800">
        <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-2">
          {grid.flat().map((val, i) => (
            <div
              key={i}
              className={`flex items-center justify-center rounded-xl font-bold tabular-nums transition-colors ${
                val >= 1024 ? 'text-lg' : val >= 128 ? 'text-xl' : 'text-2xl'
              } ${tileColor(val)}`}
            >
              {val || ''}
            </div>
          ))}
        </div>

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/80 backdrop-blur-sm">
            <p className="text-lg font-bold">Game Over</p>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">Final score: {score}</p>
            <button
              type="button"
              onClick={reset}
              className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-400"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch controls */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => move('up')}
          aria-label="Move up"
          className="flex h-9 w-12 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => move('left')}
            aria-label="Move left"
            className="flex h-9 w-12 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => move('down')}
            aria-label="Move down"
            className="flex h-9 w-12 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => move('right')}
            aria-label="Move right"
            className="flex h-9 w-12 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
