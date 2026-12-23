import React from 'react';
import {
  Bluetooth,
  Layers,
  Moon,
  Settings,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import { useOS } from '../context/OSContext';

export const QuickSettings: React.FC = () => {
  const {
    quickSettingsOpen,
    settings,
    subsystem,
    setQuickSettingsOpen,
    updateSettings,
    setSubsystemPower,
    openWindow,
  } = useOS();

  if (!quickSettingsOpen) return null;

  const tiles = [
    {
      id: 'wifi',
      label: 'Wi-Fi',
      active: settings.wifiEnabled,
      icon: Wifi,
      onClick: () => updateSettings({ wifiEnabled: !settings.wifiEnabled }),
    },
    {
      id: 'bt',
      label: 'Bluetooth',
      active: settings.bluetoothEnabled,
      icon: Bluetooth,
      onClick: () => updateSettings({ bluetoothEnabled: !settings.bluetoothEnabled }),
    },
    {
      id: 'theme',
      label: settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode',
      active: settings.theme === 'dark',
      icon: settings.theme === 'dark' ? Moon : Sun,
      onClick: () => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }),
    },
    {
      id: 'android',
      label: 'Android',
      active: subsystem.status === 'running',
      icon: Layers,
      onClick: () => setSubsystemPower(subsystem.status !== 'running'),
    },
    {
      id: 'night',
      label: 'Night Light',
      active: settings.nightLight,
      icon: Sun,
      onClick: () => updateSettings({ nightLight: !settings.nightLight }),
    },
  ];

  return (
    <>
      <div className="fixed inset-0 z-[850]" onClick={() => setQuickSettingsOpen(false)} />
      <div className="animate-flyout-up fixed bottom-14 right-3 z-[860] w-[320px] rounded-2xl border border-slate-200/80 dark:border-white/15 bg-white/92 dark:bg-slate-900/92 p-4 shadow-2xl shadow-black/40 backdrop-blur-2xl">
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            const isAndroid = tile.id === 'android';
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`flex h-11 w-full items-center justify-center rounded-xl border transition-colors ${
                    tile.active
                      ? isAndroid
                        ? 'border-emerald-500/40 bg-emerald-600 text-white'
                        : 'border-transparent text-white'
                      : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                  style={
                    tile.active && !isAndroid
                      ? { backgroundColor: settings.accentColor }
                      : undefined
                  }
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="mt-4 space-y-3 border-t border-slate-200/80 dark:border-white/10 pt-3.5">
          <label className="flex items-center gap-3">
            <Sun className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <input
              type="range"
              min={45}
              max={100}
              value={settings.brightness}
              onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
              className="w-full accent-blue-600"
              aria-label="Screen brightness"
            />
            <span className="w-8 text-right text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {settings.brightness}%
            </span>
          </label>
          <label className="flex items-center gap-3">
            <Volume2 className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              value={settings.volume}
              onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
              className="w-full accent-blue-600"
              aria-label="System volume"
            />
            <span className="w-8 text-right text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {settings.volume}%
            </span>
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 dark:border-white/10 pt-2.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="tabular-nums">Battery 94% · Plugged in</span>
          <button
            type="button"
            onClick={() => openWindow('windows-settings')}
            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            title="All settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </>
  );
};
