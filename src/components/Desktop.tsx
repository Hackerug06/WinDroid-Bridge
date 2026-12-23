import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  Layers,
  RefreshCw,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import { useOS } from '../context/OSContext';
import { WALLPAPERS } from '../data/catalog';
import { AppDefinition } from '../types/os';
import { parseApkFile } from '../utils/apkParser';
import { AppIcon } from './AppIcon';
import { WindowFrame } from './WindowFrame';
import { Taskbar } from './Taskbar';
import { StartMenu } from './StartMenu';
import { QuickSettings } from './QuickSettings';
import { ApkInstallerModal } from './ApkInstallerModal';
import { AndroidStoreApp } from './apps/windows/AndroidStoreApp';
import { SubsystemManagerApp } from './apps/windows/SubsystemManagerApp';
import { FileExplorerApp } from './apps/windows/FileExplorerApp';
import { TerminalApp } from './apps/windows/TerminalApp';
import { WindowsSettingsApp } from './apps/windows/WindowsSettingsApp';
import { TaskManagerApp } from './apps/windows/TaskManagerApp';
import { GuideApp } from './apps/windows/GuideApp';
import { CalculatorApp } from './apps/android/CalculatorApp';
import { NotesApp } from './apps/android/NotesApp';
import { ClockApp } from './apps/android/ClockApp';
import { SketchPadApp } from './apps/android/SketchPadApp';
import { CameraApp } from './apps/android/CameraApp';
import { Game2048App } from './apps/android/Game2048App';
import { GameFlappyApp } from './apps/android/GameFlappyApp';
import { GameSnakeApp } from './apps/android/GameSnakeApp';
import { GameBrickApp } from './apps/android/GameBrickApp';
import { SynthPadApp } from './apps/android/SynthPadApp';
import { AndroidSettingsApp } from './apps/android/AndroidSettingsApp';
import { SideloadedAppView } from './apps/android/SideloadedAppView';

function renderAppContent(app: AppDefinition): React.ReactNode {
  if (app.isCustom) return <SideloadedAppView app={app} />;
  switch (app.id) {
    case 'play-hub':
      return <AndroidStoreApp />;
    case 'subsystem-manager':
      return <SubsystemManagerApp />;
    case 'file-explorer':
      return <FileExplorerApp />;
    case 'terminal':
      return <TerminalApp />;
    case 'windows-settings':
      return <WindowsSettingsApp />;
    case 'task-manager':
      return <TaskManagerApp />;
    case 'guide':
      return <GuideApp />;
    case 'android-calculator':
      return <CalculatorApp />;
    case 'android-notes':
      return <NotesApp />;
    case 'android-clock':
      return <ClockApp />;
    case 'android-sketch':
      return <SketchPadApp />;
    case 'android-camera':
      return <CameraApp />;
    case 'android-2048':
      return <Game2048App />;
    case 'android-flappy':
      return <GameFlappyApp />;
    case 'android-snake':
      return <GameSnakeApp />;
    case 'android-brick':
      return <GameBrickApp />;
    case 'android-synth':
      return <SynthPadApp />;
    case 'android-settings':
      return <AndroidSettingsApp />;
    default:
      return (
        <div className="flex h-full items-center justify-center p-6 text-xs text-slate-400">
          App view unavailable.
        </div>
      );
  }
}

export const Desktop: React.FC = () => {
  const {
    allApps,
    installedApps,
    windows,
    settings,
    toasts,
    pendingApkInstall,
    openWindow,
    openApkInstaller,
    closeApkInstaller,
    setStartMenuOpen,
    setQuickSettingsOpen,
    restartSubsystem,
    dismissToast,
    notify,
  } = useOS();

  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);
  const apkInputRef = useRef<HTMLInputElement>(null);

  const wallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === settings.wallpaperId) ?? WALLPAPERS[0],
    [settings.wallpaperId]
  );

  const desktopIcons = useMemo(
    () => installedApps.filter((a) => a.showOnDesktop || a.isCustom),
    [installedApps]
  );

  const importApkFile = async (file: File) => {
    try {
      const metadata = await parseApkFile(file);
      openApkInstaller(metadata);
    } catch {
      notify('Could not open APK', 'Select a valid .apk, .xapk, or .zip archive.', 'warning');
    }
  };

  const handleDesktopContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if ((e.target as HTMLElement).closest('[data-window-layer="true"]')) return;
    setStartMenuOpen(false);
    setQuickSettingsOpen(false);
    const x = Math.min(e.clientX, window.innerWidth - 220);
    const y = Math.min(e.clientY, window.innerHeight - 230);
    setContextMenu({ x, y });
  };

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingFile(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!e.dataTransfer.files?.length) return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      void importApkFile(file);
    }
  };

  const brightnessOpacity = ((100 - settings.brightness) / 100) * 0.72;
  const isLightWallpaper = wallpaper.recommendedTheme === 'light';

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-slate-950"
      onContextMenu={handleDesktopContextMenu}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => {
        setContextMenu(null);
      }}
    >
      {/* Hidden APK File Picker triggered by Desktop shortcut / context menu */}
      <input
        ref={apkInputRef}
        type="file"
        accept=".apk,.xapk,.zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importApkFile(f);
          e.target.value = '';
        }}
      />

      {/* Wallpaper Backdrop */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900"
        onClick={() => {
          setSelectedIconId(null);
          setStartMenuOpen(false);
          setQuickSettingsOpen(false);
        }}
      >
        <img
          src={wallpaper.src}
          alt={wallpaper.name}
          referrerPolicy="no-referrer"
          draggable={false}
          className="h-full w-full object-cover"
        />
        <div
          className={`pointer-events-none absolute inset-0 ${
            isLightWallpaper ? 'bg-white/10' : 'bg-black/15'
          }`}
        />
      </div>

      {/* Desktop Shortcuts */}
      {settings.showDesktopIcons && (
        <div
          className="relative z-10 grid max-h-[calc(100vh-64px)] w-fit grid-flow-col grid-rows-[repeat(auto-fill,88px)] gap-1.5 p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedIconId(null);
              setStartMenuOpen(false);
              setQuickSettingsOpen(false);
            }
          }}
        >
          {/* Direct Import APK shortcut */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIconId('import-apk');
              setContextMenu(null);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              apkInputRef.current?.click();
            }}
            className={`flex h-[84px] w-[84px] flex-col items-center justify-center gap-1.5 rounded-xl px-1.5 text-center transition-colors ${
              selectedIconId === 'import-apk'
                ? isLightWallpaper
                  ? 'bg-slate-900/15 ring-1 ring-slate-900/20'
                  : 'bg-white/15 ring-1 ring-white/25'
                : isLightWallpaper
                  ? 'hover:bg-slate-900/10'
                  : 'hover:bg-white/10'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm ring-1 ring-white/20">
              <Upload className="h-5 w-5" />
            </div>
            <span
              className={`line-clamp-2 text-[11px] font-medium leading-tight ${
                isLightWallpaper
                  ? 'text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]'
                  : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]'
              }`}
            >
              Import APK
            </span>
          </button>

          {desktopIcons.map((app) => {
            const selected = selectedIconId === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIconId(app.id);
                  setContextMenu(null);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  openWindow(app.id);
                }}
                className={`flex h-[84px] w-[84px] flex-col items-center justify-center gap-1.5 rounded-xl px-1.5 text-center transition-colors ${
                  selected
                    ? isLightWallpaper
                      ? 'bg-slate-900/15 ring-1 ring-slate-900/20'
                      : 'bg-white/15 ring-1 ring-white/25'
                    : isLightWallpaper
                      ? 'hover:bg-slate-900/10'
                      : 'hover:bg-white/10'
                }`}
              >
                <AppIcon
                  iconKey={app.iconKey}
                  accentColor={app.accentColor}
                  platform={app.platform}
                  size="md"
                  iconDataUrl={app.iconDataUrl}
                />
                <span
                  className={`line-clamp-2 text-[11px] font-medium leading-tight ${
                    isLightWallpaper
                      ? 'text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]'
                      : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  {app.name}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Open Windows Layer */}
      <div data-window-layer="true" className="pointer-events-none fixed inset-0 z-20">
        {windows.map((win) => {
          const app = allApps.find((a) => a.id === win.appId);
          if (!app) return null;
          return (
            <div key={win.id} className="pointer-events-auto">
              <WindowFrame win={win} app={app}>
                {renderAppContent(app)}
              </WindowFrame>
            </div>
          );
        })}
      </div>

      {/* Global Drag & Drop APK Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-[970] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm">
          <div className="rounded-3xl border-2 border-dashed border-emerald-400 bg-slate-900/90 px-12 py-10 text-center shadow-2xl">
            <Upload className="mx-auto h-12 w-12 text-emerald-400" />
            <h2 className="mt-4 text-xl font-semibold text-white">
              Drop APK to install on WinDroid
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Supports .apk, .xapk, and HTML5 .zip packages
            </p>
          </div>
        </div>
      )}

      {/* APK Installer Modal */}
      {pendingApkInstall && (
        <ApkInstallerModal apk={pendingApkInstall} onClose={closeApkInstaller} />
      )}

      {/* Desktop Right-Click Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          className="animate-flyout-up fixed z-[950] w-52 rounded-xl border border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-2xl"
        >
          <button
            type="button"
            onClick={() => {
              apkInputRef.current?.click();
              setContextMenu(null);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-500" />
            <span>Import APK file…</span>
          </button>
          <button
            type="button"
            onClick={() => {
              openWindow('subsystem-manager');
              setContextMenu(null);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Layers className="h-3.5 w-3.5 text-emerald-500" />
            <span>Android Subsystem</span>
          </button>
          <button
            type="button"
            onClick={() => {
              openWindow('terminal');
              setContextMenu(null);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Terminal className="h-3.5 w-3.5 text-sky-500" />
            <span>Open Terminal & ADB</span>
          </button>
          <div className="my-1 border-t border-slate-200 dark:border-white/10" />
          <button
            type="button"
            onClick={() => {
              openWindow('windows-settings');
              setContextMenu(null);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Image className="h-3.5 w-3.5" />
            <span>Personalize wallpaper</span>
          </button>
          <button
            type="button"
            onClick={() => {
              restartSubsystem();
              setContextMenu(null);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Restart Android runtime</span>
          </button>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed bottom-16 right-4 z-[940] flex w-80 max-w-[calc(100vw-32px)] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="animate-toast-in pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 p-3.5 shadow-xl backdrop-blur-xl"
          >
            <div className="min-w-0">
              <div
                className={`text-xs font-semibold ${
                  toast.tone === 'success'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : toast.tone === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-900 dark:text-white'
                }`}
              >
                {toast.title}
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Flyouts & Taskbar */}
      <StartMenu />
      <QuickSettings />
      <Taskbar />

      {/* Night Light & Brightness overlays */}
      {settings.nightLight && (
        <div className="pointer-events-none fixed inset-0 z-[990] bg-amber-500/12 mix-blend-multiply" />
      )}
      {brightnessOpacity > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-[995] bg-black"
          style={{ opacity: brightnessOpacity }}
        />
      )}
    </div>
  );
};
