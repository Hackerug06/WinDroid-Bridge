import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Layers,
  Search,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOS } from '../context/OSContext';
import { AppIcon } from './AppIcon';

export const Taskbar: React.FC = () => {
  const {
    allApps,
    installedApps,
    windows,
    activeWindowId,
    startMenuOpen,
    quickSettingsOpen,
    settings,
    subsystem,
    setStartMenuOpen,
    setQuickSettingsOpen,
    openWindow,
    focusWindow,
    minimizeWindow,
    minimizeAllWindows,
  } = useOS();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  const pinnedApps = installedApps.filter((a) => a.pinnedByDefault || a.isCustom).slice(0, 8);
  const pinnedIds = new Set(pinnedApps.map((a) => a.id));
  const extraOpenApps = windows
    .filter((w) => !pinnedIds.has(w.appId))
    .map((w) => allApps.find((a) => a.id === w.appId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const taskbarApps = [...pinnedApps, ...extraOpenApps];

  const handleTaskbarAppClick = (appId: string) => {
    const existing = windows.find((w) => w.appId === appId);
    if (!existing) {
      openWindow(appId);
      return;
    }
    if (existing.id === activeWindowId && !existing.isMinimized) {
      minimizeWindow(existing.id);
    } else {
      focusWindow(existing.id);
    }
  };

  const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <footer
      className="fixed bottom-0 left-0 right-0 z-[900] flex h-12 items-center justify-between border-t border-slate-300/60 dark:border-white/10 bg-slate-100/80 dark:bg-slate-950/78 px-2 backdrop-blur-2xl"
      role="toolbar"
      aria-label="Taskbar"
    >
      {/* Left spacer when centered */}
      <div className="hidden md:flex items-center gap-2 min-w-[140px]">
        <button
          type="button"
          onClick={() => openWindow('subsystem-manager')}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          title="Open Android Subsystem settings"
        >
          <Layers className="h-3.5 w-3.5 text-emerald-500" />
          <span>
            Android {subsystem.status === 'running' ? 'Ready' : subsystem.status === 'starting' ? 'Booting' : 'Paused'}
          </span>
        </button>
      </div>

      {/* Main Dock Icons */}
      <div
        className={`flex items-center gap-1 overflow-x-auto no-scrollbar ${
          settings.taskbarAlign === 'center' ? 'mx-auto' : 'mr-auto'
        }`}
      >
        {/* Start button */}
        <button
          type="button"
          onClick={() => {
            setStartMenuOpen(!startMenuOpen);
            setQuickSettingsOpen(false);
          }}
          aria-label="Start Menu"
          title="Start"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
            startMenuOpen
              ? 'bg-black/10 dark:bg-white/15'
              : 'hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          <span className="grid grid-cols-2 gap-[2px]">
            <span className="h-[7px] w-[7px] rounded-[1px]" style={{ backgroundColor: settings.accentColor }} />
            <span className="h-[7px] w-[7px] rounded-[1px] bg-sky-400" />
            <span className="h-[7px] w-[7px] rounded-[1px] bg-sky-500" />
            <span className="h-[7px] w-[7px] rounded-[1px]" style={{ backgroundColor: settings.accentColor }} />
          </span>
        </button>

        {/* Quick Search trigger */}
        <button
          type="button"
          onClick={() => {
            setStartMenuOpen(true);
            setQuickSettingsOpen(false);
          }}
          aria-label="Search apps"
          title="Search Windows and Android apps"
          className="hidden sm:flex h-9 items-center gap-2 rounded-lg border border-slate-300/70 dark:border-white/10 bg-white/60 dark:bg-white/5 px-3 text-xs text-slate-500 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search</span>
        </button>

        <div className="mx-1 h-5 w-px bg-slate-300/80 dark:bg-white/10 shrink-0" />

        {taskbarApps.map((app) => {
          const openWin = windows.find((w) => w.appId === app.id);
          const isFocused = openWin && openWin.id === activeWindowId && !openWin.isMinimized;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() => handleTaskbarAppClick(app.id)}
              title={`${app.name}${app.platform === 'android' ? ' (Android)' : ''}`}
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-150 ${
                isFocused
                  ? 'bg-black/10 dark:bg-white/15'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <AppIcon
                iconKey={app.iconKey}
                accentColor={app.accentColor}
                platform={app.platform}
                size="sm"
                iconDataUrl={app.iconDataUrl}
              />
              {openWin && (
                <span
                  className={`absolute bottom-0.5 h-[3px] rounded-full transition-all duration-150 ${
                    isFocused
                      ? 'w-4'
                      : 'w-1.5 bg-slate-400 dark:bg-slate-400'
                  }`}
                  style={
                    isFocused
                      ? { backgroundColor: app.platform === 'android' ? '#10B981' : settings.accentColor }
                      : undefined
                  }
                />
              )}
            </button>
          );
        })}
      </div>

      {/* System Tray */}
      <div className="flex items-center gap-1 min-w-[140px] justify-end">
        <button
          type="button"
          onClick={() => {
            setQuickSettingsOpen(!quickSettingsOpen);
            setStartMenuOpen(false);
          }}
          aria-label="Quick settings"
          className={`flex h-9 items-center gap-2 rounded-lg px-2 text-slate-700 dark:text-slate-200 transition-colors ${
            quickSettingsOpen ? 'bg-black/10 dark:bg-white/15' : 'hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          {settings.wifiEnabled ? (
            <Wifi className="h-3.5 w-3.5" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-slate-400" />
          )}
          {settings.volume > 0 ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-slate-400" />
          )}
          <BatteryCharging className="h-3.5 w-3.5 hidden sm:block" />
        </button>

        <button
          type="button"
          onClick={() => openWindow('android-clock')}
          title="Open Clock"
          className="flex h-9 flex-col items-end justify-center rounded-lg px-2 text-right hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          <span className="text-[11px] font-medium leading-tight text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
            {timeLabel}
          </span>
          <span className="text-[10px] leading-tight text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {dateLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={minimizeAllWindows}
          title="Show desktop"
          aria-label="Show desktop"
          className="h-9 w-2 rounded-sm border-l border-slate-300/60 dark:border-white/15 hover:bg-black/10 dark:hover:bg-white/15 transition-colors"
        />
      </div>
    </footer>
  );
};
