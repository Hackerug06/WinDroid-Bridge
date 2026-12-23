import React, { useMemo, useState } from 'react';
import { Square } from 'lucide-react';
import { useOS } from '../../../context/OSContext';
import { AppIcon } from '../../AppIcon';

export const TaskManagerApp: React.FC = () => {
  const { windows, allApps, subsystem, closeWindow } = useOS();
  const [filter, setFilter] = useState<'all' | 'windows' | 'android'>('all');

  const rows = useMemo(() => {
    return windows
      .filter((w) => filter === 'all' || w.platform === filter)
      .map((w, idx) => {
        const app = allApps.find((a) => a.id === w.appId);
        const memoryMB =
          w.platform === 'android'
            ? 145 + (app?.sizeMB ?? 20) * 2 + (idx % 3) * 18
            : 82 + (app?.sizeMB ?? 18) + (idx % 4) * 14;
        const cpuPct =
          w.platform === 'android'
            ? (1.2 + ((idx * 7) % 15) / 10).toFixed(1)
            : (0.4 + ((idx * 5) % 12) / 10).toFixed(1);
        return { win: w, app, memoryMB, cpuPct };
      });
  }, [allApps, filter, windows]);

  const totalMemoryMB = rows.reduce((sum, r) => sum + r.memoryMB, 0);
  const ramCapMB = subsystem.ramGB * 1024;
  const memPct = Math.min(100, Math.round((totalMemoryMB / ramCapMB) * 100));

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {([
            { id: 'all', label: `All (${windows.length})` },
            { id: 'windows', label: 'Windows' },
            { id: 'android', label: 'Android' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="text-slate-500 dark:text-slate-400">
            Memory: <strong className="text-slate-900 dark:text-white">{totalMemoryMB} MB</strong> / {ramCapMB} MB ({memPct}%)
          </span>
        </div>
      </div>

      <div className="os-scroll flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
            No active processes match this filter.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-2.5 font-medium">Process</th>
                <th className="px-3 py-2.5 font-medium">Environment</th>
                <th className="px-3 py-2.5 font-medium text-right">CPU</th>
                <th className="px-3 py-2.5 font-medium text-right">Memory</th>
                <th className="px-5 py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {rows.map(({ win, app, memoryMB, cpuPct }) => (
                <tr key={win.id} className="hover:bg-slate-100/70 dark:hover:bg-slate-900/60">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      {app && (
                        <AppIcon
                          iconKey={app.iconKey}
                          accentColor={app.accentColor}
                          platform={app.platform}
                          size="xs"
                        />
                      )}
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">{win.title}</div>
                        <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {app?.packageName}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                    {win.platform === 'android' ? 'Android Subsystem' : 'Windows Shell'}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {cpuPct}%
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {memoryMB} MB
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => closeWindow(win.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
                    >
                      <Square className="h-2.5 w-2.5" />
                      End Task
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
