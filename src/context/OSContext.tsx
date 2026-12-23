import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AndroidDevicePreset,
  ApkMetadata,
  AppCategory,
  AppDefinition,
  NoteItem,
  OSSettings,
  OSWindow,
  SubsystemConfig,
  ToastItem,
  VfsNode,
} from '../types/os';
import {
  BUILT_IN_APPS,
  DEFAULT_SETTINGS,
  DEFAULT_SUBSYSTEM,
  INITIAL_NOTES,
  INITIAL_VFS,
} from '../data/catalog';
import { deriveLabelFromName } from '../utils/apkParser';

const STORAGE_KEY = 'windroid_os_state_v1';

interface PersistedState {
  installedIds: string[];
  customApps: AppDefinition[];
  vfsNodes: VfsNode[];
  notes: NoteItem[];
  settings: OSSettings;
  subsystem: SubsystemConfig;
  best2048: number;
  bestFlappy: number;
}

function loadPersisted(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch {
    return null;
  }
}

interface OSContextValue {
  allApps: AppDefinition[];
  installedApps: AppDefinition[];
  installedIds: string[];
  customApps: AppDefinition[];
  windows: OSWindow[];
  activeWindowId: string | null;
  startMenuOpen: boolean;
  quickSettingsOpen: boolean;
  settings: OSSettings;
  subsystem: SubsystemConfig;
  vfsNodes: VfsNode[];
  notes: NoteItem[];
  toasts: ToastItem[];
  best2048: number;
  bestFlappy: number;
  storeInitialTab: 'catalog' | 'sideload';
  pendingApkInstall: ApkMetadata | null;

  setStartMenuOpen: (open: boolean) => void;
  setQuickSettingsOpen: (open: boolean) => void;
  setStoreInitialTab: (tab: 'catalog' | 'sideload') => void;
  openApkInstaller: (apk: ApkMetadata) => void;
  closeApkInstaller: () => void;
  openWindow: (appId: string, options?: { tab?: 'catalog' | 'sideload' }) => void;
  closeWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  toggleMaximizeWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  moveWindow: (windowId: string, x: number, y: number) => void;
  resizeWindow: (windowId: string, width: number, height: number) => void;
  snapWindow: (windowId: string, zone: 'left' | 'right' | 'center' | 'full') => void;
  rotateAndroidWindow: (windowId: string) => void;
  setAndroidDevicePreset: (windowId: string, preset: AndroidDevicePreset) => void;
  togglePinWindow: (windowId: string) => void;
  toggleAndroidNavBar: (windowId: string) => void;
  minimizeAllWindows: () => void;

  installApp: (appId: string) => void;
  uninstallApp: (appId: string) => void;
  sideloadApk: (metadata: ApkMetadata, customLabel?: string, category?: AppCategory) => AppDefinition;
  addWebApp: (name: string, url: string) => AppDefinition;

  updateSettings: (partial: Partial<OSSettings>) => void;
  updateSubsystem: (partial: Partial<SubsystemConfig>) => void;
  restartSubsystem: () => void;
  setSubsystemPower: (running: boolean) => void;

  addVfsNode: (node: Omit<VfsNode, 'id' | 'updatedAt'>) => VfsNode;
  deleteVfsNode: (id: string) => void;

  addNote: (note: Omit<NoteItem, 'id' | 'updatedAt'>) => void;
  updateNote: (id: string, partial: Partial<NoteItem>) => void;
  deleteNote: (id: string) => void;

  setBest2048: (score: number) => void;
  setBestFlappy: (score: number) => void;

  notify: (title: string, message: string, tone?: 'info' | 'success' | 'warning') => void;
  dismissToast: (id: string) => void;
  resetAllData: () => void;
}

const OSContext = createContext<OSContextValue | null>(null);

export const useOS = (): OSContextValue => {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS must be used inside OSProvider');
  return ctx;
};

export const OSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = useMemo(() => loadPersisted(), []);

  const defaultInstalledIds = useMemo(
    () => BUILT_IN_APPS.filter((a) => a.preinstalled).map((a) => a.id),
    []
  );

  const [installedIds, setInstalledIds] = useState<string[]>(
    saved?.installedIds?.length ? saved.installedIds : defaultInstalledIds
  );
  const [customApps, setCustomApps] = useState<AppDefinition[]>(saved?.customApps ?? []);
  const [vfsNodes, setVfsNodes] = useState<VfsNode[]>(
    saved?.vfsNodes?.length ? saved.vfsNodes : INITIAL_VFS
  );
  const [notes, setNotes] = useState<NoteItem[]>(saved?.notes ?? INITIAL_NOTES);
  const [settings, setSettings] = useState<OSSettings>({
    ...DEFAULT_SETTINGS,
    ...(saved?.settings ?? {}),
  });
  const [subsystem, setSubsystem] = useState<SubsystemConfig>({
    ...DEFAULT_SUBSYSTEM,
    ...(saved?.subsystem ?? {}),
    status: saved?.subsystem?.status === 'stopped' ? 'stopped' : 'running',
  });
  const [best2048, setBest2048State] = useState<number>(saved?.best2048 ?? 0);
  const [bestFlappy, setBestFlappyState] = useState<number>(saved?.bestFlappy ?? 0);

  const [windows, setWindows] = useState<OSWindow[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [storeInitialTab, setStoreInitialTab] = useState<'catalog' | 'sideload'>('catalog');
  const [pendingApkInstall, setPendingApkInstall] = useState<ApkMetadata | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const openApkInstaller = useCallback((apk: ApkMetadata) => {
    setPendingApkInstall(apk);
  }, []);

  const closeApkInstaller = useCallback(() => {
    setPendingApkInstall(null);
  }, []);
  const zCounter = useRef(20);
  const hasBootedRef = useRef(false);

  const allApps = useMemo(() => [...BUILT_IN_APPS, ...customApps], [customApps]);
  const installedApps = useMemo(
    () => allApps.filter((a) => installedIds.includes(a.id)),
    [allApps, installedIds]
  );

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Persist OS state
  useEffect(() => {
    try {
      const payload: PersistedState = {
        installedIds,
        customApps,
        vfsNodes,
        notes,
        settings,
        subsystem,
        best2048,
        bestFlappy,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota exceeded — ignore safely
    }
  }, [installedIds, customApps, vfsNodes, notes, settings, subsystem, best2048, bestFlappy]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, message: string, tone: 'info' | 'success' | 'warning' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const getPresetDimensions = useCallback(
    (app: AppDefinition, preset: AndroidDevicePreset, orientation: 'portrait' | 'landscape') => {
      let width = app.defaultWidth;
      let height = app.defaultHeight;
      if (preset === 'phone') {
        width = 380;
        height = 630;
      } else if (preset === 'tablet') {
        width = 620;
        height = 540;
      } else if (preset === 'desktop') {
        width = 860;
        height = 590;
      }
      if (orientation === 'landscape' && preset !== 'desktop') {
        const w = Math.max(width, height);
        const h = Math.min(width, height);
        return { width: Math.min(w, window.innerWidth - 48), height: Math.min(h, window.innerHeight - 88) };
      }
      return {
        width: Math.min(width, Math.max(300, window.innerWidth - 36)),
        height: Math.min(height, Math.max(320, window.innerHeight - 84)),
      };
    },
    []
  );

  const focusWindow = useCallback((windowId: string) => {
    zCounter.current += 1;
    const z = zCounter.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, zIndex: z, isMinimized: false } : w))
    );
    setActiveWindowId(windowId);
  }, []);

  const openWindow = useCallback(
    (appId: string, options?: { tab?: 'catalog' | 'sideload' }) => {
      const app = allApps.find((a) => a.id === appId);
      if (!app) {
        notify('App not found', `Package ${appId} is not registered.`, 'warning');
        return;
      }

      if (options?.tab && appId === 'play-hub') {
        setStoreInitialTab(options.tab);
      }

      setStartMenuOpen(false);
      setQuickSettingsOpen(false);

      if (app.platform === 'android' && subsystem.status !== 'running') {
        if (subsystem.status === 'stopped') {
          notify(
            'Android Subsystem is stopped',
            'Start the subsystem from Android Subsystem settings or Quick Settings to launch Android apps.',
            'warning'
          );
          return;
        }
      }

      setWindows((prev) => {
        const existing = prev.find((w) => w.appId === appId);
        if (existing) {
          zCounter.current += 1;
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id ? { ...w, isMinimized: false, zIndex: zCounter.current } : w
          );
        }

        const vw = window.innerWidth;
        const vh = window.innerHeight - 48; // leave taskbar space
        const preset: AndroidDevicePreset = app.platform === 'android' ? subsystem.defaultPreset : 'desktop';
        const dims =
          app.platform === 'android'
            ? getPresetDimensions(app, preset, 'portrait')
            : {
                width: Math.min(app.defaultWidth, Math.max(360, vw - 48)),
                height: Math.min(app.defaultHeight, Math.max(320, vh - 40)),
              };

        const offset = (prev.length % 6) * 26;
        const x = Math.max(12, Math.min(vw - dims.width - 12, Math.round((vw - dims.width) / 2) + offset - 32));
        const y = Math.max(12, Math.min(vh - dims.height - 12, Math.round((vh - dims.height) / 2) + offset - 20));

        zCounter.current += 1;
        const id = `win-${appId}`;
        const newWin: OSWindow = {
          id,
          appId: app.id,
          title: app.name,
          platform: app.platform,
          x,
          y,
          width: dims.width,
          height: dims.height,
          zIndex: zCounter.current,
          isMinimized: false,
          isMaximized: false,
          isPinnedOnTop: false,
          orientation: 'portrait',
          devicePreset: preset,
          showNavBar: app.platform === 'android',
        };
        setActiveWindowId(id);
        return [...prev, newWin];
      });
    },
    [allApps, getPresetDimensions, notify, subsystem.defaultPreset, subsystem.status]
  );

  // Open Play Hub & Android Calculator side-by-side on initial boot so users
  // immediately see Windows hosting an interactive Android application.
  useEffect(() => {
    if (hasBootedRef.current) return;
    hasBootedRef.current = true;

    const vw = window.innerWidth;
    const vh = window.innerHeight - 48;
    const isWide = vw >= 1020;

    const storeWidth = isWide ? Math.min(820, Math.round(vw * 0.58)) : Math.min(vw - 24, 720);
    const storeHeight = Math.min(580, Math.max(420, vh - 56));

    const calcWidth = 352;
    const calcHeight = Math.min(590, Math.max(460, vh - 48));

    const initialWindows: OSWindow[] = [
      {
        id: 'win-play-hub',
        appId: 'play-hub',
        title: 'Play Hub',
        platform: 'windows',
        x: isWide ? Math.max(24, Math.round((vw - storeWidth - calcWidth - 28) / 2)) : 12,
        y: Math.max(18, Math.round((vh - storeHeight) / 2)),
        width: storeWidth,
        height: storeHeight,
        zIndex: 10,
        isMinimized: false,
        isMaximized: false,
      },
    ];

    if (isWide) {
      const storeX = initialWindows[0].x;
      initialWindows.push({
        id: 'win-android-calculator',
        appId: 'android-calculator',
        title: 'Calculator',
        platform: 'android',
        x: Math.min(vw - calcWidth - 20, storeX + storeWidth + 24),
        y: Math.max(18, Math.round((vh - calcHeight) / 2)),
        width: calcWidth,
        height: calcHeight,
        zIndex: 11,
        isMinimized: false,
        isMaximized: false,
        orientation: 'portrait',
        devicePreset: 'phone',
        showNavBar: true,
        isPinnedOnTop: false,
      });
      setActiveWindowId('win-android-calculator');
    } else {
      setActiveWindowId('win-play-hub');
    }

    zCounter.current = 15;
    setWindows(initialWindows);
  }, []);

  const closeWindow = useCallback((windowId: string) => {
    setWindows((prev) => {
      const next = prev.filter((w) => w.id !== windowId);
      setActiveWindowId((cur) => {
        if (cur !== windowId) return cur;
        if (next.length === 0) return null;
        const top = next.reduce((a, b) => (a.zIndex > b.zIndex ? a : b));
        return top.isMinimized ? null : top.id;
      });
      return next;
    });
  }, []);

  const minimizeWindow = useCallback((windowId: string) => {
    setWindows((prev) => prev.map((w) => (w.id === windowId ? { ...w, isMinimized: true } : w)));
    setActiveWindowId((cur) => (cur === windowId ? null : cur));
  }, []);

  const toggleMaximizeWindow = useCallback((windowId: string) => {
    zCounter.current += 1;
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== windowId) return w;
        if (w.isMaximized && w.lastSavedRect) {
          return {
            ...w,
            isMaximized: false,
            ...w.lastSavedRect,
            zIndex: zCounter.current,
          };
        }
        return {
          ...w,
          isMaximized: true,
          lastSavedRect: { x: w.x, y: w.y, width: w.width, height: w.height },
          zIndex: zCounter.current,
        };
      })
    );
    setActiveWindowId(windowId);
  }, []);

  const moveWindow = useCallback((windowId: string, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== windowId) return w;
        const clampedX = Math.max(-w.width + 120, Math.min(window.innerWidth - 100, x));
        const clampedY = Math.max(0, Math.min(window.innerHeight - 82, y));
        return { ...w, x: clampedX, y: clampedY, isMaximized: false };
      })
    );
  }, []);

  const resizeWindow = useCallback(
    (windowId: string, width: number, height: number) => {
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== windowId) return w;
          const app = allApps.find((a) => a.id === w.appId);
          const minW = app?.minWidth ?? 280;
          const minH = app?.minHeight ?? 260;
          return {
            ...w,
            width: Math.max(minW, Math.min(window.innerWidth - 16, width)),
            height: Math.max(minH, Math.min(window.innerHeight - 56, height)),
          };
        })
      );
    },
    [allApps]
  );

  const snapWindow = useCallback((windowId: string, zone: 'left' | 'right' | 'center' | 'full') => {
    const vw = window.innerWidth;
    const vh = window.innerHeight - 48;
    zCounter.current += 1;
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== windowId) return w;
        if (zone === 'full') {
          return {
            ...w,
            isMaximized: true,
            lastSavedRect: w.lastSavedRect ?? { x: w.x, y: w.y, width: w.width, height: w.height },
            zIndex: zCounter.current,
          };
        }
        if (zone === 'left') {
          return {
            ...w,
            isMaximized: false,
            x: 8,
            y: 8,
            width: Math.round(vw / 2) - 12,
            height: vh - 16,
            zIndex: zCounter.current,
          };
        }
        if (zone === 'right') {
          const half = Math.round(vw / 2) - 12;
          return {
            ...w,
            isMaximized: false,
            x: vw - half - 8,
            y: 8,
            width: half,
            height: vh - 16,
            zIndex: zCounter.current,
          };
        }
        const width = Math.min(Math.max(w.width, 420), vw - 48);
        const height = Math.min(Math.max(w.height, 420), vh - 48);
        return {
          ...w,
          isMaximized: false,
          x: Math.round((vw - width) / 2),
          y: Math.round((vh - height) / 2),
          width,
          height,
          zIndex: zCounter.current,
        };
      })
    );
    setActiveWindowId(windowId);
  }, []);

  const rotateAndroidWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== windowId) return w;
        const nextOrientation = w.orientation === 'landscape' ? 'portrait' : 'landscape';
        const swappedW = Math.min(Math.max(300, w.height), window.innerWidth - 36);
        const swappedH = Math.min(Math.max(320, w.width), window.innerHeight - 80);
        const x = Math.max(8, Math.min(window.innerWidth - swappedW - 8, w.x));
        const y = Math.max(8, Math.min(window.innerHeight - 56 - swappedH, w.y));
        return {
          ...w,
          orientation: nextOrientation,
          width: swappedW,
          height: swappedH,
          x,
          y,
          isMaximized: false,
        };
      })
    );
  }, []);

  const setAndroidDevicePreset = useCallback(
    (windowId: string, preset: AndroidDevicePreset) => {
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== windowId) return w;
          const app = allApps.find((a) => a.id === w.appId);
          if (!app) return w;
          const dims = getPresetDimensions(app, preset, w.orientation ?? 'portrait');
          const x = Math.max(8, Math.min(window.innerWidth - dims.width - 8, w.x));
          const y = Math.max(8, Math.min(window.innerHeight - 56 - dims.height, w.y));
          return {
            ...w,
            devicePreset: preset,
            width: dims.width,
            height: dims.height,
            x,
            y,
            isMaximized: false,
          };
        })
      );
    },
    [allApps, getPresetDimensions]
  );

  const togglePinWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, isPinnedOnTop: !w.isPinnedOnTop } : w))
    );
  }, []);

  const toggleAndroidNavBar = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, showNavBar: !w.showNavBar } : w))
    );
  }, []);

  const minimizeAllWindows = useCallback(() => {
    setWindows((prev) => {
      const anyVisible = prev.some((w) => !w.isMinimized);
      return prev.map((w) => ({ ...w, isMinimized: anyVisible }));
    });
    setActiveWindowId(null);
    setStartMenuOpen(false);
    setQuickSettingsOpen(false);
  }, []);

  const installApp = useCallback(
    (appId: string) => {
      const app = allApps.find((a) => a.id === appId);
      if (!app) return;
      setInstalledIds((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
      notify('Installed on Windows', `${app.name} is ready to launch from Start Menu or Desktop.`, 'success');
    },
    [allApps, notify]
  );

  const uninstallApp = useCallback(
    (appId: string) => {
      const app = allApps.find((a) => a.id === appId);
      if (!app || app.category === 'system') return;
      setInstalledIds((prev) => prev.filter((id) => id !== appId));
      setCustomApps((prev) => prev.filter((a) => a.id !== appId));
      setWindows((prev) => prev.filter((w) => w.appId !== appId));
      notify('Uninstalled', `${app.name} was removed from the Android subsystem.`, 'info');
    },
    [allApps, notify]
  );

  const sideloadApk = useCallback(
    (metadata: ApkMetadata, customLabel?: string, category?: AppCategory): AppDefinition => {
      const label = customLabel?.trim() || deriveLabelFromName(metadata.fileName);
      const id = `apk-${Date.now().toString(36)}`;
      const resolvedCategory: AppCategory = category ?? (metadata.isGame ? 'games' : 'sideloaded');
      const app: AppDefinition = {
        id,
        name: label,
        platform: 'android',
        category: resolvedCategory,
        packageName: metadata.packageName,
        version: metadata.versionName,
        developer: metadata.detectedEngine || 'Sideloaded APK',
        sizeMB: Math.max(1, Math.round((metadata.fileSize / (1024 * 1024)) * 10) / 10),
        description: metadata.embeddedHtml
          ? `Runnable Android package (${metadata.detectedEngine}). Ready to play inside WinDroid.`
          : `Inspected APK package (${metadata.entryCount} entries, ${metadata.abis.join(', ')}).`,
        iconKey: resolvedCategory === 'games' ? 'gamepad' : 'package',
        accentColor: resolvedCategory === 'games' ? '#7C3AED' : '#15803D',
        defaultWidth: 420,
        defaultHeight: 620,
        minWidth: 340,
        minHeight: 440,
        showOnDesktop: true,
        preinstalled: true,
        isCustom: true,
        customType: 'apk',
        iconDataUrl: metadata.iconDataUrl,
        apkData: metadata,
      };
      setCustomApps((prev) => [...prev, app]);
      setInstalledIds((prev) => [...prev, id]);
      setVfsNodes((prev) => {
        if (prev.some((n) => n.name === metadata.fileName && n.parentId === 'a-downloads')) return prev;
        return [
          ...prev,
          {
            id: `vfs-${Date.now().toString(36)}`,
            name: metadata.fileName,
            type: 'file',
            parentId: 'a-downloads',
            size: metadata.fileSize,
            mimeType: 'application/vnd.android.package-archive',
            updatedAt: new Date().toISOString(),
            content: `SHA-256: ${metadata.sha256}\nPackage: ${metadata.packageName}\nEntries: ${metadata.entryCount}`,
          },
        ];
      });
      notify('APK sideloaded', `${label} added to Start Menu and Android storage.`, 'success');
      return app;
    },
    [notify]
  );

  const addWebApp = useCallback(
    (name: string, url: string): AppDefinition => {
      const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
      const id = `web-${Date.now().toString(36)}`;
      const hostSlug = normalized.replace(/^https?:\/\//i, '').split('/')[0].replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webapp';
      const app: AppDefinition = {
        id,
        name: name.trim() || 'Web Android App',
        platform: 'android',
        category: 'sideloaded',
        packageName: `com.webwrapper.${hostSlug}`,
        version: '1.0.0',
        developer: 'Web Wrapper',
        sizeMB: 2.4,
        description: `Wrapped mobile web app pointing to ${normalized}.`,
        iconKey: 'globe',
        accentColor: '#0284C7',
        defaultWidth: 420,
        defaultHeight: 650,
        minWidth: 320,
        minHeight: 440,
        showOnDesktop: true,
        preinstalled: true,
        isCustom: true,
        customType: 'webapp',
        webUrl: normalized,
      };
      setCustomApps((prev) => [...prev, app]);
      setInstalledIds((prev) => [...prev, id]);
      notify('Web app added', `${app.name} is ready to run inside an Android window.`, 'success');
      return app;
    },
    [notify]
  );

  const updateSettings = useCallback((partial: Partial<OSSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateSubsystem = useCallback((partial: Partial<SubsystemConfig>) => {
    setSubsystem((prev) => ({ ...prev, ...partial }));
  }, []);

  const restartSubsystem = useCallback(() => {
    setSubsystem((prev) => ({ ...prev, status: 'starting' }));
    setWindows((prev) => prev.filter((w) => w.platform !== 'android'));
    notify('Restarting subsystem', 'Closing Android windows and rebooting Android 15 runtime.', 'info');
    window.setTimeout(() => {
      setSubsystem((prev) => ({ ...prev, status: 'running' }));
      notify('Subsystem ready', 'Android 15 runtime is online and accepting apps.', 'success');
    }, 1100);
  }, [notify]);

  const setSubsystemPower = useCallback(
    (running: boolean) => {
      if (running) {
        setSubsystem((prev) => ({ ...prev, status: 'starting' }));
        window.setTimeout(() => {
          setSubsystem((prev) => ({ ...prev, status: 'running' }));
          notify('Android Subsystem started', 'Android apps can now run in Windows frames.', 'success');
        }, 850);
      } else {
        setWindows((prev) => prev.filter((w) => w.platform !== 'android'));
        setSubsystem((prev) => ({ ...prev, status: 'stopped' }));
        notify('Android Subsystem stopped', 'Android runtime paused to free memory.', 'info');
      }
    },
    [notify]
  );

  const addVfsNode = useCallback((node: Omit<VfsNode, 'id' | 'updatedAt'>): VfsNode => {
    const created: VfsNode = {
      ...node,
      id: `vfs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      updatedAt: new Date().toISOString(),
    };
    setVfsNodes((prev) => [...prev, created]);
    return created;
  }, []);

  const deleteVfsNode = useCallback((id: string) => {
    setVfsNodes((prev) => prev.filter((n) => n.id !== id && n.parentId !== id));
  }, []);

  const addNote = useCallback((note: Omit<NoteItem, 'id' | 'updatedAt'>) => {
    const created: NoteItem = {
      ...note,
      id: `note-${Date.now().toString(36)}`,
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev) => [created, ...prev]);
  }, []);

  const updateNote = useCallback((id: string, partial: Partial<NoteItem>) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, ...partial, updatedAt: new Date().toISOString() } : n
      )
    );
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const setBest2048 = useCallback((score: number) => {
    setBest2048State((prev) => Math.max(prev, score));
  }, []);

  const setBestFlappy = useCallback((score: number) => {
    setBestFlappyState((prev) => Math.max(prev, score));
  }, []);

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setInstalledIds(defaultInstalledIds);
    setCustomApps([]);
    setVfsNodes(INITIAL_VFS);
    setNotes(INITIAL_NOTES);
    setSettings(DEFAULT_SETTINGS);
    setSubsystem(DEFAULT_SUBSYSTEM);
    setBest2048State(0);
    setBestFlappyState(0);
    setWindows([]);
    notify('Desktop reset', 'WinDroid restored to factory defaults.', 'info');
  }, [defaultInstalledIds, notify]);

  const value: OSContextValue = {
    allApps,
    installedApps,
    installedIds,
    customApps,
    windows,
    activeWindowId,
    startMenuOpen,
    quickSettingsOpen,
    settings,
    subsystem,
    vfsNodes,
    notes,
    toasts,
    best2048,
    bestFlappy,
    storeInitialTab,
    pendingApkInstall,
    setStartMenuOpen,
    setQuickSettingsOpen,
    setStoreInitialTab,
    openApkInstaller,
    closeApkInstaller,
    openWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    focusWindow,
    moveWindow,
    resizeWindow,
    snapWindow,
    rotateAndroidWindow,
    setAndroidDevicePreset,
    togglePinWindow,
    toggleAndroidNavBar,
    minimizeAllWindows,
    installApp,
    uninstallApp,
    sideloadApk,
    addWebApp,
    updateSettings,
    updateSubsystem,
    restartSubsystem,
    setSubsystemPower,
    addVfsNode,
    deleteVfsNode,
    addNote,
    updateNote,
    deleteNote,
    setBest2048,
    setBestFlappy,
    notify,
    dismissToast,
    resetAllData,
  };

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
};
