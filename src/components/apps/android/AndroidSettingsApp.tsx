import React from 'react';
import { HardDrive, Layers, Moon, Sun, Terminal } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

export const AndroidSettingsApp: React.FC = () => {
  const { subsystem, installedApps, updateSubsystem, openWindow } = useOS();
  const dark = subsystem.androidDarkMode;
  const androidApps = installedApps.filter((a) => a.platform === 'android');
  const totalMB = androidApps.reduce((sum, a) => sum + a.sizeMB, 0);

  return (
    <div
      className={`os-scroll h-full overflow-y-auto p-4 space-y-4 ${
        dark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="px-1 pt-2">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {subsystem.androidVersion} · API {subsystem.apiLevel}
        </p>
      </div>

      <div
        className={`divide-y rounded-2xl border ${
          dark
            ? 'border-slate-800 bg-slate-900 divide-slate-800'
            : 'border-slate-200 bg-white divide-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            {dark ? <Moon className="h-4 w-4 text-emerald-400" /> : <Sun className="h-4 w-4 text-amber-500" />}
            <div>
              <div className="text-sm font-medium">Android dark theme</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Applies to Material You app windows
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateSubsystem({ androidDarkMode: !subsystem.androidDarkMode })}
            className={`rounded-lg px-3 py-1 text-xs font-medium ${
              dark ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-800'
            }`}
          >
            {dark ? 'On' : 'Off'}
          </button>
        </div>

        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">Display density (DPI)</span>
            <span className="tabular-nums text-slate-500">{subsystem.dpi} dpi</span>
          </div>
          <input
            type="range"
            min={320}
            max={560}
            step={20}
            value={subsystem.dpi}
            onChange={(e) => updateSubsystem({ dpi: Number(e.target.value) })}
            className="w-full accent-emerald-500"
          />
        </div>

        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <HardDrive className="h-4 w-4 text-sky-500" />
            <div>
              <div className="text-sm font-medium">Storage</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {Math.round(totalMB)} MB used by {androidApps.length} apps
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openWindow('play-hub', { tab: 'sideload' })}
            className="text-xs font-medium text-emerald-500 hover:underline whitespace-nowrap"
          >
            Manage
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <Terminal className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-sm font-medium">USB / TCP debugging</div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                127.0.0.1:{subsystem.adbPort}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateSubsystem({ adbEnabled: !subsystem.adbEnabled })}
            className={`rounded-lg px-3 py-1 text-xs font-medium ${
              subsystem.adbEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          >
            {subsystem.adbEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <Layers className="h-4 w-4 text-emerald-500" />
            <div>
              <div className="text-sm font-medium">Windows host settings</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                RAM, CPU cores, graphics backend
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openWindow('subsystem-manager')}
            className="text-xs font-medium text-sky-500 hover:underline whitespace-nowrap"
          >
            Open
          </button>
        </div>
      </div>
    </div>
  );
};
