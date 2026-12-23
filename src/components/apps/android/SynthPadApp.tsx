import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

const TRACKS = [
  { id: 'kick', label: 'Kick', color: 'bg-emerald-500' },
  { id: 'snare', label: 'Snare', color: 'bg-amber-500' },
  { id: 'hat', label: 'Hi-Hat', color: 'bg-sky-500' },
  { id: 'chord', label: 'Synth', color: 'bg-rose-500' },
] as const;

const CHORD_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

function makeAudioCtx() {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new Ctx();
}

export const SynthPadApp: React.FC = () => {
  const { settings } = useOS();
  const audioRef = useRef<AudioContext | null>(null);
  const [bpm, setBpm] = useState(112);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [grid, setGrid] = useState<boolean[][]>([
    [true, false, false, false, true, false, false, false],
    [false, false, true, false, false, false, true, false],
    [true, true, true, true, true, true, true, true],
    [true, false, false, true, false, false, true, false],
  ]);

  const gainLevel = Math.max(0.05, settings.volume / 100) * 0.25;

  const ensureCtx = () => {
    if (!audioRef.current) audioRef.current = makeAudioCtx();
    if (audioRef.current.state === 'suspended') {
      void audioRef.current.resume();
    }
    return audioRef.current;
  };

  const triggerSound = (kind: string, freq?: number) => {
    try {
      const ctx = ensureCtx();
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.connect(ctx.destination);

      if (kind === 'kick') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(gainLevel * 1.4, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (kind === 'snare') {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
        gain.gain.setValueAtTime(gainLevel, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (kind === 'hat') {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1450, now);
        gain.gain.setValueAtTime(gainLevel * 0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.05);
      } else {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq ?? 261.63, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);
        gain.gain.setValueAtTime(gainLevel * 0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(filter);
        filter.connect(gain);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    } catch {
      // ignore blocked audio
    }
  };

  useEffect(() => {
    if (!playing) {
      setStep(-1);
      return;
    }
    let current = 0;
    const intervalMs = (60 / bpm / 2) * 1000;
    const id = window.setInterval(() => {
      setStep(current);
      TRACKS.forEach((tr, rowIdx) => {
        if (grid[rowIdx][current]) {
          triggerSound(tr.id, CHORD_NOTES[current % CHORD_NOTES.length]);
        }
      });
      current = (current + 1) % 8;
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [bpm, grid, playing, settings.volume]);

  const toggleCell = (row: number, col: number) => {
    setGrid((prev) =>
      prev.map((r, rIdx) =>
        rIdx === row ? r.map((v, cIdx) => (cIdx === col ? !v : v)) : r
      )
    );
  };

  return (
    <div className="os-scroll flex h-full flex-col justify-between overflow-y-auto bg-slate-950 p-4 text-slate-100">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">BeatPad Synth</h2>
          <p className="text-[11px] text-slate-400">8-step Web Audio sequencer</p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
            <span>{bpm} BPM</span>
            <input
              type="range"
              min={75}
              max={150}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-16 accent-emerald-500"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              ensureCtx();
              setPlaying((v) => !v);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white transition-colors ${
              playing ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>
        </div>
      </div>

      {/* Sequencer Grid */}
      <div className="my-4 space-y-2">
        {TRACKS.map((track, rowIdx) => (
          <div key={track.id} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => triggerSound(track.id)}
              className="w-14 shrink-0 text-left text-[11px] font-medium text-slate-300 hover:text-white"
            >
              {track.label}
            </button>
            <div className="grid flex-1 grid-cols-8 gap-1.5">
              {grid[rowIdx].map((active, colIdx) => {
                const isNow = step === colIdx;
                return (
                  <button
                    key={colIdx}
                    type="button"
                    onClick={() => toggleCell(rowIdx, colIdx)}
                    aria-label={`${track.label} step ${colIdx + 1}`}
                    className={`aspect-square rounded-lg border transition-all ${
                      active
                        ? `${track.color} border-white/20`
                        : 'bg-slate-900 border-slate-800 hover:bg-slate-800'
                    } ${isNow ? 'ring-2 ring-white scale-105' : ''}`}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Live Keys */}
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-[11px] text-slate-400">
          <Volume2 className="h-3.5 w-3.5" />
          <span>Live Synth Keys</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {['C4', 'D4', 'E4', 'G4', 'A4', 'C5'].map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => triggerSound('chord', CHORD_NOTES[idx])}
              className="rounded-xl border border-slate-700 bg-slate-900 py-4 text-xs font-semibold text-slate-200 hover:bg-slate-800 active:scale-95 transition-transform"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
