import React from 'react';
import {
  Cpu,
  HardDrive,
  Layers,
  Power,
  RefreshCw,
  Terminal,
  Upload,
} from 'lucide-react';
import { useOS } from '../../../context/OSContext';
import { AndroidDevicePreset } from '../../../types/os';

export const SubsystemManagerApp: React.FC = () => {
  const {
    subsystem,
    installedApps,
    windows,
    updateSubsystem,
    restartSubsystem,
    setSubsystemPower,
    openWindow,
  } = useOS();

  const androidApps = installedApps.filter((a) => a.platform === 'android');
  const openAndroidWindows = windows.filter((w) => w.platform === 'android');
  const totalAppSizeMB = androidApps.reduce((sum, a) => sum + a.sizeMB, 0);

  return (
    <div className="os-scroll h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header / Power Control */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-500">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight">
                Android Subsystem for Windows
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {subsystem.androidVersion} (API {subsystem.apiLevel}) · Status:{' '}
                <span
                  className={
                    subsystem.status === 'running'
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : subsystem.status === 'starting'
                        ? 'text-amber-600 dark:text-amber-400 font-medium'
                        : 'text-slate-500 font-medium'
                  }
                >
                  {subsystem.status === 'running'
                    ? 'Running'
                    : subsystem.status === 'starting'
                      ? 'Starting'
                      : 'Stopped'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={restartSubsystem}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={() => setSubsystemPower(subsystem.status !== 'running')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap ${
                subsystem.status === 'running'
                  ? 'bg-slate-700 hover:bg-slate-600'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>{subsystem.status === 'running' ? 'Turn Off' : 'Start Runtime'}</span>
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Installed Apps</div>
            <div className="mt-1 text-lg font-semibold tabular-nums">{androidApps.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Running Windows</div>
            <div className="mt-1 text-lg font-semibold tabular-nums">{openAndroidWindows.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Allocated Memory</div>
            <div className="mt-1 text-lg font-semibold tabular-nums">{subsystem.ramGB} GB</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Package Footprint</div>
            <div className="mt-1 text-lg font-semibold tabular-nums">{Math.round(totalAppSizeMB)} MB</div>
          </div>
        </div>

        {/* Compute & Graphics */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex items-center gap-2 px-5 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Cpu className="h-4 w-4 text-emerald-500" />
            <span>Virtual Hardware & Translation</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Memory allocation</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Maximum RAM dedicated to Android processes
              </div>
            </div>
            <select
              value={subsystem.ramGB}
              onChange={(e) => updateSubsystem({ ramGB: Number(e.target.value) })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs tabular-nums"
            >
              {[2, 4, 6, 8, 12, 16].map((gb) => (
                <option key={gb} value={gb}>
                  {gb} GB
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Processor cores</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Logical vCPU cores shared with Android runtime
              </div>
            </div>
            <select
              value={subsystem.cpuCores}
              onChange={(e) => updateSubsystem({ cpuCores: Number(e.target.value) })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs tabular-nums"
            >
              {[2, 4, 6, 8].map((cores) => (
                <option key={cores} value={cores}>
                  {cores} cores
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Graphics backend</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Host GPU pipeline mapped into Android SurfaceFlinger
              </div>
            </div>
            <select
              value={subsystem.graphicsBackend}
              onChange={(e) =>
                updateSubsystem({
                  graphicsBackend: e.target.value as typeof subsystem.graphicsBackend,
                })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
            >
              <option>ANGLE (Direct3D 11)</option>
              <option>Vulkan Native</option>
              <option>SwiftShader (Software)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">ARM-to-x86 ABI bridge</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Binary translation layer for ARM64 mobile apps on PC
              </div>
            </div>
            <select
              value={subsystem.abiTranslation}
              onChange={(e) =>
                updateSubsystem({
                  abiTranslation: e.target.value as typeof subsystem.abiTranslation,
                })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
            >
              <option>libhoudini (Intel)</option>
              <option>libndk (Native Bridge)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Default window form factor</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Initial frame ratio when launching newly opened Android apps
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              {(['phone', 'tablet', 'desktop'] as AndroidDevicePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateSubsystem({ defaultPreset: preset })}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    subsystem.defaultPreset === preset
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Developer & Storage */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex items-center gap-2 px-5 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <HardDrive className="h-4 w-4 text-sky-500" />
            <span>Developer Bridge & Shared Storage</span>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Developer Mode (ADB)</div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                127.0.0.1:{subsystem.adbPort}
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSubsystem({ adbEnabled: !subsystem.adbEnabled })}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                subsystem.adbEnabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {subsystem.adbEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium">Share Windows user folders</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Mount Downloads and Documents inside Android storage
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSubsystem({ sharedUserFolders: !subsystem.sharedUserFolders })}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                subsystem.sharedUserFolders
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {subsystem.sharedUserFolders ? 'Shared' : 'Isolated'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 px-5 py-3.5">
            <button
              type="button"
              onClick={() => openWindow('play-hub', { tab: 'sideload' })}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Sideload APK</span>
            </button>
            <button
              type="button"
              onClick={() => openWindow('terminal')}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>Open ADB Terminal</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
