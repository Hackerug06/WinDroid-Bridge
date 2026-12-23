import React from 'react';
import { Monitor, RotateCcw } from 'lucide-react';
import { useOS } from '../../../context/OSContext';
import { ACCENT_COLORS, WALLPAPERS } from '../../../data/catalog';

export const WindowsSettingsApp: React.FC = () => {
  const { settings, updateSettings, resetAllData } = useOS();

  return (
    <div className="os-scroll h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/15 text-blue-500">
            <Monitor className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight">Personalization & System</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes save automatically to your browser storage.
            </p>
          </div>
        </div>

        {/* Wallpapers */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="text-sm font-semibold">Desktop Wallpaper</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {WALLPAPERS.map((wp) => {
              const selected = settings.wallpaperId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => updateSettings({ wallpaperId: wp.id, theme: wp.recommendedTheme })}
                  className={`group overflow-hidden rounded-xl border text-left transition-all ${
                    selected
                      ? 'border-blue-500 ring-2 ring-blue-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <div className="aspect-video w-full overflow-hidden bg-slate-900">
                    <img
                      src={wp.src}
                      alt={wp.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2.5">
                    <div className="text-xs font-semibold">{wp.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {wp.recommendedTheme === 'light' ? 'Light theme' : 'Dark theme'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Appearance Controls */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Color theme</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Switches taskbar, Start Menu, and Windows app surfaces
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              {(['dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateSettings({ theme: mode })}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                    settings.theme === mode
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Taskbar alignment</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Position Start Menu and pinned icons
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              {(['center', 'left'] as const).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => updateSettings({ taskbarAlign: align })}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                    settings.taskbarAlign === align
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Accent color</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Applied to Start button, active taskbar markers, and Quick Settings
              </div>
            </div>
            <div className="flex items-center gap-2">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => updateSettings({ accentColor: color.value })}
                  title={color.name}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    settings.accentColor === color.value
                      ? 'scale-110 ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900'
                      : ''
                  }`}
                  style={{ backgroundColor: color.value }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Desktop icons</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Display shortcuts directly on the wallpaper
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ showDesktopIcons: !settings.showDesktopIcons })}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                settings.showDesktopIcons
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.showDesktopIcons ? 'Visible' : 'Hidden'}
            </button>
          </div>
        </section>

        {/* Reset */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div>
            <h2 className="text-sm font-semibold">Reset WinDroid</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clears sideloaded APKs, notes, virtual files, and restores default wallpaper & apps.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllData}
            className="flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900/60 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Desktop</span>
          </button>
        </section>
      </div>
    </div>
  );
};
