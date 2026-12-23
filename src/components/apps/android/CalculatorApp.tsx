import React, { useEffect, useState } from 'react';
import { Delete, History } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

function evaluateExpression(expr: string): string {
  const sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/[^0-9+\-*/().% ]/g, '');
  if (!sanitized.trim()) return '';
  try {
    const withPercent = sanitized.replace(/(\d+(\.\d+)?)%/g, '($1/100)');
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${withPercent})`)();
    if (typeof result !== 'number' || !Number.isFinite(result)) return 'Error';
    return String(Math.round(result * 1e10) / 1e10);
  } catch {
    return 'Error';
  }
}

export const CalculatorApp: React.FC = () => {
  const { subsystem } = useOS();
  const dark = subsystem.androidDarkMode;

  const [expr, setExpr] = useState('0');
  const [history, setHistory] = useState<Array<{ expr: string; result: string }>>([]);
  const [showHistory, setShowHistory] = useState(false);

  const preview = /[+\-×÷−%]/.test(expr) ? evaluateExpression(expr) : '';

  const press = (val: string) => {
    if (val === 'C') {
      setExpr('0');
      return;
    }
    if (val === 'DEL') {
      setExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (val === '=') {
      const res = evaluateExpression(expr);
      if (res && res !== 'Error') {
        setHistory((prev) => [{ expr, result: res }, ...prev.slice(0, 14)]);
        setExpr(res);
      } else {
        setExpr('Error');
      }
      return;
    }
    setExpr((prev) => {
      if (prev === '0' || prev === 'Error') {
        return ['+', '×', '÷', '−', '%'].includes(val) ? `0${val}` : val;
      }
      return prev + val;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (/^[0-9.()]$/.test(e.key)) press(e.key);
      else if (e.key === '+') press('+');
      else if (e.key === '-') press('−');
      else if (e.key === '*') press('×');
      else if (e.key === '/') press('÷');
      else if (e.key === 'Enter') press('=');
      else if (e.key === 'Backspace') press('DEL');
      else if (e.key === 'Escape') press('C');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expr]);

  const keys = [
    { label: 'C', kind: 'fn' },
    { label: '(', kind: 'op' },
    { label: ')', kind: 'op' },
    { label: '÷', kind: 'op' },
    { label: '7', kind: 'num' },
    { label: '8', kind: 'num' },
    { label: '9', kind: 'num' },
    { label: '×', kind: 'op' },
    { label: '4', kind: 'num' },
    { label: '5', kind: 'num' },
    { label: '6', kind: 'num' },
    { label: '−', kind: 'op' },
    { label: '1', kind: 'num' },
    { label: '2', kind: 'num' },
    { label: '3', kind: 'num' },
    { label: '+', kind: 'op' },
    { label: '0', kind: 'num' },
    { label: '.', kind: 'num' },
    { label: 'DEL', kind: 'num' },
    { label: '=', kind: 'eq' },
  ];

  return (
    <div
      className={`flex h-full flex-col ${
        dark ? 'bg-[#121614] text-slate-100' : 'bg-[#F4F7F5] text-slate-900'
      }`}
    >
      {/* Display */}
      <div
        className={`relative flex flex-1 min-h-[140px] flex-col justify-end rounded-b-3xl p-5 ${
          dark ? 'bg-[#1D2421]' : 'bg-[#E2EBE5]'
        }`}
      >
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          title="Toggle calculation history"
          className="absolute right-4 top-3 rounded-full p-2 text-slate-400 hover:bg-black/10 dark:hover:bg-white/10"
        >
          <History className="h-4 w-4" />
        </button>

        {showHistory ? (
          <div className="os-scroll max-h-36 space-y-2 overflow-y-auto pt-6 text-right">
            {history.length === 0 ? (
              <p className="text-xs text-slate-400">No calculations yet.</p>
            ) : (
              history.map((item, idx) => (
                <button
                  key={`${item.expr}-${idx}`}
                  type="button"
                  onClick={() => {
                    setExpr(item.result);
                    setShowHistory(false);
                  }}
                  className="block w-full text-right rounded-lg px-2 py-1 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <div className="text-xs text-slate-400 tabular-nums">{item.expr}</div>
                  <div className="text-base font-semibold tabular-nums">{item.result}</div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="text-right">
            <div className="overflow-x-auto whitespace-nowrap text-4xl font-semibold tracking-tight tabular-nums">
              {expr}
            </div>
            <div className="mt-1 min-h-[24px] text-lg text-emerald-500 tabular-nums">
              {preview && preview !== 'Error' ? preview : ''}
            </div>
          </div>
        )}
      </div>

      {/* Keypad */}
      <div className="grid flex-[1.4] grid-cols-4 gap-2.5 p-4">
        {keys.map((k) => {
          const isDel = k.label === 'DEL';
          let cls = '';
          if (k.kind === 'eq') {
            cls = 'bg-emerald-600 text-white hover:bg-emerald-500';
          } else if (k.kind === 'op') {
            cls = dark
              ? 'bg-[#25362E] text-emerald-300 hover:bg-[#2F443A]'
              : 'bg-[#CFE3D6] text-emerald-900 hover:bg-[#BDD8C7]';
          } else if (k.kind === 'fn') {
            cls = dark
              ? 'bg-[#2B3135] text-sky-300 hover:bg-[#353D42]'
              : 'bg-[#D5E1EC] text-sky-900 hover:bg-[#C4D4E3]';
          } else {
            cls = dark
              ? 'bg-[#1D2220] text-slate-100 hover:bg-[#272D2B]'
              : 'bg-white text-slate-900 hover:bg-slate-100';
          }
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => press(k.label)}
              className={`flex items-center justify-center rounded-2xl text-xl font-medium transition-transform active:scale-95 tabular-nums ${cls}`}
            >
              {isDel ? <Delete className="h-5 w-5" /> : k.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
