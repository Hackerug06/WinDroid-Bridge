import React, { useMemo, useState } from 'react';
import { Power, RefreshCw, Search, Upload } from 'lucide-react';
import { useOS } from '../context/OSContext';
import { AppIcon } from './AppIcon';

export const StartMenu: React.FC = () => {
  const {
    installedApps,
    startMenuOpen,
    settings,
    subsystem,
    setStartMenuOpen,
    openWindow,
    restartSubsystem,
  } = useOS();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'android' | 'windows'>('all');

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return installedApps.filter((app) => {
      if (filter !== 'all' && app.platform !== filter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [filter, installedApps, query]);

  if (!startMenuOpen) return null;

  const androidApps = installedApps.filter((a) => a.platform === 'android');

  return (
    <>
      <div
        className="fixed inset-0 z-[850]"
        onClick={() => setStartMenuOpen(false)}
      />
      <div
        className={`animate-flyout-up fixed bottom-14 z-[860] flex max-h-[min(600px,calc(100vh-76px))] w-[min(560px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/15 bg-white/92 dark:bg-slate-900/92 shadow-2xl shadow-black/40 backdrop-blur-2xl ${
          settings.taskbarAlign === 'center'
            ? 'left-1/2 -translate-x-1/2'
            : 'left-3'
        }`}
      >
        {/* Search */}
        <div className="p-4 pb-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/90 dark:bg-slate-950/70 px-3.5 py-2.5">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Windows apps, Android apps, or packages"
              className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Filter tabs */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/5 p-1">
              {([
                { id: 'all', label: 'All Apps' },
                { id: 'windows', label: 'Windows' },
                { id: 'android', label: 'Android' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openWindow('play-hub', { tab: 'sideload' })}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Sideload APK</span>
            </button>
          </div>
        </div>

        {/* App grid */}
        <div className="os-scroll flex-1 overflow-y-auto px-4 pb-4">
          {filteredApps.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No installed apps match “{query}”.
              </p>
              <button
                type="button"
                onClick={() => openWindow('play-hub', { tab: 'catalog' })}
                className="mt-3 rounded-lg bg-slate-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-slate-900"
              >
                Browse Play Hub
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openWindow(app.id)}
                  className="flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <AppIcon
                    iconKey={app.iconKey}
                    accentColor={app.accentColor}
                    platform={app.platform}
                    size="md"
                    iconDataUrl={app.iconDataUrl}
                  />
                  <span className="line-clamp-2 text-[11px] font-medium leading-tight text-slate-800 dark:text-slate-100">
                    {app.name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {filter === 'all' && !query && (
            <div className="mt-5 border-t border-slate-200/80 dark:border-white/10 pt-4">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Android Subsystem Summary
                </span>
                <span className="tabular-nums">
                  {androidApps.length} installed · {subsystem.androidVersion}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openWindow('play-hub', { tab: 'catalog' })}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">Get Android Apps</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Games, creative & tools</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openWindow('subsystem-manager')}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">Subsystem Settings</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {subsystem.ramGB} GB RAM · {subsystem.cpuCores} cores
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-white/10 bg-slate-100/70 dark:bg-slate-950/60 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 dark:bg-slate-700 text-xs font-semibold text-white">
              W
            </div>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">WinDroid User</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Local Desktop</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                restartSubsystem();
                setStartMenuOpen(false);
              }}
              title="Restart Android Subsystem"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Restart Subsystem</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStartMenuOpen(false);
                openWindow('windows-settings');
              }}
              title="Open Windows Settings"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Power className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
