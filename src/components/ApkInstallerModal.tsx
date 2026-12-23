import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  FileArchive,
  Gamepad2,
  PackageCheck,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { ApkMetadata, AppCategory } from '../types/os';
import { useOS } from '../context/OSContext';
import { deriveLabelFromName } from '../utils/apkParser';

interface ApkInstallerModalProps {
  apk: ApkMetadata;
  onClose: () => void;
}

export const ApkInstallerModal: React.FC<ApkInstallerModalProps> = ({ apk, onClose }) => {
  const { sideloadApk, openWindow } = useOS();
  const [appName, setAppName] = useState(() => deriveLabelFromName(apk.fileName));
  const [category, setCategory] = useState<AppCategory>(apk.isGame ? 'games' : 'sideloaded');
  const [stage, setStage] = useState<'review' | 'installing' | 'done'>('review');
  const [progress, setProgress] = useState(0);
  const [installedId, setInstalledId] = useState<string | null>(null);

  useEffect(() => {
    setAppName(deriveLabelFromName(apk.fileName));
    setCategory(apk.isGame ? 'games' : 'sideloaded');
    setStage('review');
    setProgress(0);
  }, [apk]);

  const startInstall = () => {
    setStage('installing');
    setProgress(12);
    let current = 12;
    const timer = window.setInterval(() => {
      current += 22;
      if (current >= 100) {
        window.clearInterval(timer);
        setProgress(100);
        const created = sideloadApk(apk, appName, category);
        setInstalledId(created.id);
        setStage('done');
      } else {
        setProgress(current);
      }
    }, 180);
  };

  const handleLaunch = () => {
    if (installedId) {
      openWindow(installedId);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[980] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-win-open w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Smartphone className="h-4 w-4" />
            <span>Android Package Installer</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close installer"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* App Identity */}
          <div className="flex items-center gap-3.5">
            {apk.iconDataUrl ? (
              <img
                src={apk.iconDataUrl}
                alt={appName}
                className="h-14 w-14 rounded-2xl border border-slate-200 dark:border-slate-700 object-cover bg-slate-950"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-600/15 text-emerald-500">
                {apk.isGame ? <Gamepad2 className="h-7 w-7" /> : <FileArchive className="h-7 w-7" />}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-semibold">{appName || apk.fileName}</div>
              <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {apk.packageName}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                v{apk.versionName} · {(apk.fileSize / (1024 * 1024)).toFixed(2)} MB · {apk.detectedEngine}
              </div>
            </div>
          </div>

          {stage === 'review' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="text-slate-500 dark:text-slate-400">App name</span>
                  <input
                    type="text"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </label>
                <label className="text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AppCategory)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="games">Game</option>
                    <option value="utilities">Utility</option>
                    <option value="productivity">Productivity</option>
                    <option value="media">Media</option>
                    <option value="sideloaded">Other App</option>
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Cpu className="h-3.5 w-3.5" />
                    ABIs
                  </span>
                  <span className="font-mono text-[11px]">{apk.abis.join(', ')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Archive Entries</span>
                  <span className="tabular-nums">
                    {apk.entryCount} files · {apk.dexCount} DEX
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Permissions</span>
                  <span className="tabular-nums">{apk.permissions.length} requested</span>
                </div>
              </div>

              {!apk.embeddedHtml && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    Native compiled APKs ({apk.detectedEngine}) will install as an inspected package with compatibility info and PC launch commands. Hybrid HTML5 APKs run directly inside the window.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={startInstall}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors"
                >
                  <PackageCheck className="h-4 w-4" />
                  <span>Install App</span>
                </button>
              </div>
            </>
          )}

          {stage === 'installing' && (
            <div className="py-4 space-y-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  {progress < 40
                    ? 'Verifying APK signature…'
                    : progress < 75
                      ? 'Registering package in Android Subsystem…'
                      : 'Creating Windows Desktop shortcut…'}
                </span>
                <span>{progress}%</span>
              </div>
            </div>
          )}

          {stage === 'done' && (
            <div className="space-y-4 pt-1">
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  <strong>{appName}</strong> is installed on your Windows Desktop and Start Menu.
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={handleLaunch}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors"
                >
                  Open App
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
