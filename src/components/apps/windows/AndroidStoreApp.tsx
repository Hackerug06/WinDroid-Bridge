import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  FileArchive,
  Globe,
  PackageCheck,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useOS } from '../../../context/OSContext';
import { AppIcon } from '../../AppIcon';
import { STORE_BANNER_SRC } from '../../../data/catalog';
import { createSampleApkMetadata, createSampleGameApkMetadata, parseApkFile } from '../../../utils/apkParser';
import { ApkMetadata } from '../../../types/os';

export const AndroidStoreApp: React.FC = () => {
  const {
    allApps,
    installedIds,
    storeInitialTab,
    installApp,
    uninstallApp,
    openWindow,
    openApkInstaller,
    sideloadApk,
    addWebApp,
    notify,
  } = useOS();

  const [tab, setTab] = useState<'catalog' | 'sideload' | 'installed'>(storeInitialTab);
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [installingMap, setInstallingMap] = useState<Record<string, number>>({});

  // Sideload state
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parsedApk, setParsedApk] = useState<ApkMetadata | null>(null);
  const [customAppName, setCustomAppName] = useState('');
  const [webName, setWebName] = useState('');
  const [webUrl, setWebUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(storeInitialTab);
  }, [storeInitialTab]);

  const androidApps = useMemo(
    () => allApps.filter((a) => a.platform === 'android'),
    [allApps]
  );

  const visibleApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return androidApps.filter((app) => {
      if (tab === 'installed' && !installedIds.includes(app.id)) return false;
      if (category !== 'all' && app.category !== category) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
      );
    });
  }, [androidApps, category, installedIds, query, tab]);

  const handleInstall = (appId: string) => {
    if (installingMap[appId] !== undefined) return;
    setInstallingMap((prev) => ({ ...prev, [appId]: 18 }));
    let pct = 18;
    const timer = window.setInterval(() => {
      pct += 27;
      if (pct >= 100) {
        window.clearInterval(timer);
        setInstallingMap((prev) => {
          const copy = { ...prev };
          delete copy[appId];
          return copy;
        });
        installApp(appId);
      } else {
        setInstallingMap((prev) => ({ ...prev, [appId]: pct }));
      }
    }, 140);
  };

  const handleFileChosen = async (file: File) => {
    setParsing(true);
    try {
      const metadata = await parseApkFile(file);
      setParsedApk(metadata);
      setCustomAppName(
        file.name
          .replace(/\.(apk|xapk|zip)$/i, '')
          .replace(/[-_]?v?\d+(\.\d+)*.*$/i, '')
          .replace(/[-_.]+/g, ' ')
          .trim()
      );
      notify('APK inspected', `Read ${metadata.entryCount} entries from ${file.name}.`, 'info');
    } catch {
      notify('Could not parse file', 'Try another .apk or .zip archive.', 'warning');
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileChosen(file);
    }
  };

  const handleConfirmSideload = () => {
    if (!parsedApk) return;
    const created = sideloadApk(parsedApk, customAppName);
    setParsedApk(null);
    setCustomAppName('');
    openWindow(created.id);
  };

  const handleAddWebApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!webUrl.trim()) return;
    const created = addWebApp(webName || 'Mobile Web App', webUrl);
    setWebName('');
    setWebUrl('');
    openWindow(created.id);
  };

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-5 py-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
          {([
            { id: 'catalog', label: 'Android Store' },
            { id: 'sideload', label: 'Sideload APK' },
            { id: 'installed', label: `Installed (${installedIds.filter((id) => androidApps.some((a) => a.id === id)).length})` },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab !== 'sideload' && (
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 px-3 py-1.5 min-w-[200px] flex-1 max-w-[280px]">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Android apps"
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="os-scroll flex-1 overflow-y-auto p-5">
        {tab === 'sideload' ? (
          <div className="mx-auto max-w-2xl space-y-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Sideload Android Software</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Drop any real <code className="font-mono">.apk</code> file from your computer to inspect its binary archive structure,
                SHA-256 fingerprint, native ABIs, and manifest entries directly inside WinDroid, or wrap a mobile web app in an Android window.
              </p>
            </div>

            {/* Drop zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/60'
              }`}
            >
              <Upload className="mx-auto h-7 w-7 text-emerald-500" />
              <p className="mt-3 text-sm font-medium">
                {parsing ? 'Inspecting APK archive…' : 'Drop an .apk or .zip package here'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Parsed locally in your browser using ZIP central directory inspection — nothing is uploaded.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                >
                  Choose APK File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openApkInstaller(createSampleGameApkMetadata());
                  }}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                >
                  Try Game APK (Playable)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sample = createSampleApkMetadata();
                    setParsedApk(sample);
                    setCustomAppName('Pocket Weather');
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Load App APK Sample
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".apk,.xapk,.zip"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileChosen(file);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {/* Parsed APK Preview */}
            {parsedApk && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-500">
                      <FileArchive className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">{parsedApk.fileName}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {(parsedApk.fileSize / (1024 * 1024)).toFixed(2)} MB · {parsedApk.entryCount} entries · {parsedApk.abis.join(', ')}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {parsedApk.isValidZip ? 'ZIP Valid' : 'Unverified'}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs border-y border-slate-200 dark:border-slate-800 py-3">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Package ID</div>
                    <div className="mt-0.5 font-mono text-slate-900 dark:text-slate-100 truncate">
                      {parsedApk.packageName}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Version · SDK</div>
                    <div className="mt-0.5 tabular-nums text-slate-900 dark:text-slate-100">
                      {parsedApk.versionName} · Target {parsedApk.targetSdk}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-slate-500 dark:text-slate-400">SHA-256 Digest</div>
                    <div className="mt-0.5 font-mono text-[11px] break-all text-slate-700 dark:text-slate-300">
                      {parsedApk.sha256}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <label className="flex-1 text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Desktop app name</span>
                    <input
                      type="text"
                      value={customAppName}
                      onChange={(e) => setCustomAppName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleConfirmSideload}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                  >
                    <PackageCheck className="h-4 w-4" />
                    <span>Install & Launch</span>
                  </button>
                </div>
              </div>
            )}

            {/* Add Mobile Web App */}
            <form
              onSubmit={handleAddWebApp}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-500" />
                <h3 className="text-sm font-semibold">Wrap a Web App as an Android Window</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pin any embeddable site or progressive web app inside a rotatable phone/tablet frame on Windows.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={webName}
                  onChange={(e) => setWebName(e.target.value)}
                  placeholder="App name (e.g. Wikipedia)"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <input
                  type="text"
                  value={webUrl}
                  onChange={(e) => setWebUrl(e.target.value)}
                  placeholder="https://en.m.wikipedia.org"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Add to Android Subsystem</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Hero banner on catalog tab */}
            {tab === 'catalog' && !query && category === 'all' && (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-900 h-44 flex items-end">
                <img
                  src={STORE_BANNER_SRC}
                  alt="WinDroid Android apps showcase"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
                <div className="relative z-10 flex w-full flex-wrap items-end justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs text-emerald-300 font-medium">Android 15 Subsystem</p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">
                      Run Android apps directly on Windows
                    </h2>
                    <p className="mt-1 max-w-md text-xs text-slate-200/90">
                      Install built-in interactive apps, drop local .apk packages to inspect them, and launch every app in its own resizable frame.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('sideload')}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sideload APK
                  </button>
                </div>
              </div>
            )}

            {/* Category filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {(['all', 'utilities', 'productivity', 'media', 'games', 'sideloaded'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                      category === cat
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {visibleApps.length} app{visibleApps.length === 1 ? '' : 's'}
              </span>
            </div>

            {/* App Grid */}
            {visibleApps.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No Android applications found in this view.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setQuery('');
                    setTab('catalog');
                  }}
                  className="mt-3 rounded-lg bg-slate-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-slate-900"
                >
                  Show All Apps
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleApps.map((app) => {
                  const isInstalled = installedIds.includes(app.id);
                  const progress = installingMap[app.id];
                  return (
                    <div
                      key={app.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                    >
                      <div>
                        <div className="flex items-start gap-3">
                          <AppIcon
                            iconKey={app.iconKey}
                            accentColor={app.accentColor}
                            platform="android"
                            size="md"
                            iconDataUrl={app.iconDataUrl}
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {app.name}
                            </h3>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {app.developer} · {app.sizeMB} MB · v{app.version}
                            </p>
                          </div>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                          {app.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        {progress !== undefined ? (
                          <div className="w-full space-y-1">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full bg-emerald-500 transition-all duration-150"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                              Installing {progress}%
                            </span>
                          </div>
                        ) : isInstalled ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openWindow(app.id)}
                              className="flex-1 rounded-lg bg-slate-900 dark:bg-white px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap"
                            >
                              Open
                            </button>
                            {app.category !== 'system' ? (
                              <button
                                type="button"
                                onClick={() => uninstallApp(app.id)}
                                title="Uninstall app"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500 hover:border-red-500/40 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <span className="inline-flex h-8 items-center gap-1 px-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                                <Check className="h-3.5 w-3.5" />
                                System
                              </span>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleInstall(app.id)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Install</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
