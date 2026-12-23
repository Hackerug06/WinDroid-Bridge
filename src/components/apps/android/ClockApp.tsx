import React, { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // AudioContext blocked
  }
}

export const ClockApp: React.FC = () => {
  const { subsystem, notify } = useOS();
  const dark = subsystem.androidDarkMode;

  const [tab, setTab] = useState<'clock' | 'stopwatch' | 'timer'>('clock');
  const [now, setNow] = useState(() => new Date());

  // Stopwatch
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const swRef = useRef<number>(0);

  // Timer
  const [timerInputSec, setTimerInputSec] = useState(60);
  const [timerLeftSec, setTimerLeftSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!swRunning) return;
    swRef.current = Date.now() - swMs;
    const id = window.setInterval(() => {
      setSwMs(Date.now() - swRef.current);
    }, 40);
    return () => window.clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerLeftSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime();
          notify('Timer finished', 'Your Android Clock countdown reached 00:00.', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [notify, timerRunning]);

  const fmtSw = (ms: number) => {
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const fmtTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const zones = [
    { label: 'Local Time', tz: undefined },
    { label: 'London (GMT/BST)', tz: 'Europe/London' },
    { label: 'New York (ET)', tz: 'America/New_York' },
    { label: 'Tokyo (JST)', tz: 'Asia/Tokyo' },
  ];

  return (
    <div
      className={`flex h-full flex-col ${
        dark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="flex border-b border-slate-200 dark:border-slate-800 px-3 pt-2">
        {(['clock', 'stopwatch', 'timer'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 border-b-2 pb-2.5 text-xs font-medium capitalize transition-colors ${
              tab === t
                ? 'border-blue-500 text-blue-500'
                : 'border-transparent text-slate-500 dark:text-slate-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="os-scroll flex flex-1 flex-col overflow-y-auto p-5">
        {tab === 'clock' && (
          <div className="space-y-6">
            <div className="pt-4 text-center">
              <div className="text-5xl font-semibold tracking-tight tabular-nums">
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800">
              {zones.map((z) => (
                <div key={z.label} className="flex items-center justify-between px-4 py-3 text-xs">
                  <span className="font-medium">{z.label}</span>
                  <span className="tabular-nums text-sm font-semibold">
                    {now.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: z.tz,
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stopwatch' && (
          <div className="flex flex-1 flex-col items-center justify-between py-6">
            <div className="text-5xl font-semibold tracking-tight tabular-nums">
              {fmtSw(swMs)}
            </div>

            <div className="os-scroll my-4 w-full max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
              {laps.map((lap, idx) => (
                <div key={idx} className="flex justify-between px-2 py-1.5 text-xs tabular-nums">
                  <span className="text-slate-400">Lap {laps.length - idx}</span>
                  <span>{fmtSw(lap)}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSwRunning((v) => !v)}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-500"
              >
                {swRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </button>
              <button
                type="button"
                disabled={!swRunning}
                onClick={() => setLaps((prev) => [swMs, ...prev])}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 disabled:opacity-40"
              >
                <Flag className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'timer' && (
          <div className="flex flex-1 flex-col items-center justify-between py-6">
            <div className="text-center">
              <div className="text-6xl font-semibold tracking-tight tabular-nums">
                {fmtTimer(timerLeftSec)}
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {[30, 60, 180, 300].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerInputSec(s);
                      setTimerLeftSec(s);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs tabular-nums hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    {s < 60 ? `${s}s` : `${s / 60}m`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerLeftSec(timerInputSec);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (timerLeftSec === 0) setTimerLeftSec(timerInputSec);
                  setTimerRunning((v) => !v);
                }}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-500"
              >
                {timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
