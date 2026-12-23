import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Circle,
  Columns2,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Pin,
  PinOff,
  RotateCw,
  Smartphone,
  Square,
  Tablet,
  X,
} from 'lucide-react';
import { AppDefinition, OSWindow } from '../types/os';
import { useOS } from '../context/OSContext';
import { AppIcon } from './AppIcon';

interface WindowFrameProps {
  win: OSWindow;
  app: AppDefinition;
  children: React.ReactNode;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({ win, app, children }) => {
  const {
    activeWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    moveWindow,
    resizeWindow,
    snapWindow,
    rotateAndroidWindow,
    setAndroidDevicePreset,
    togglePinWindow,
    toggleAndroidNavBar,
    subsystem,
    notify,
  } = useOS();

  const isActive = activeWindowId === win.id;
  const [snapMenuOpen, setSnapMenuOpen] = useState(false);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
    edge: 'se' | 'e' | 's';
  } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragRef.current) {
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        moveWindow(win.id, dragRef.current.origX + dx, dragRef.current.origY + dy);
      } else if (resizeRef.current) {
        const dx = e.clientX - resizeRef.current.startX;
        const dy = e.clientY - resizeRef.current.startY;
        const { origW, origH, edge } = resizeRef.current;
        const nextW = edge === 's' ? origW : origW + dx;
        const nextH = edge === 'e' ? origH : origH + dy;
        resizeWindow(win.id, nextW, nextH);
      }
    };

    const onUp = () => {
      dragRef.current = null;
      resizeRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [moveWindow, resizeWindow, win.id]);

  if (win.isMinimized) return null;

  const isAndroid = win.platform === 'android';
  const zIndex = win.isPinnedOnTop ? win.zIndex + 200 : win.zIndex;

  const frameStyle: React.CSSProperties = win.isMaximized
    ? {
        left: 0,
        top: 0,
        width: '100%',
        height: 'calc(100% - 48px)',
        zIndex,
      }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex,
      };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    focusWindow(win.id);
    if (win.isMaximized) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
  };

  const startResize = (edge: 'se' | 'e' | 's') => (e: React.PointerEvent) => {
    e.stopPropagation();
    focusWindow(win.id);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: win.width,
      origH: win.height,
      edge,
    };
  };

  const currentPreset = win.devicePreset ?? 'phone';

  return (
    <div
      style={frameStyle}
      onPointerDown={() => focusWindow(win.id)}
      className={`animate-win-open fixed flex flex-col overflow-hidden transition-shadow duration-150 ${
        win.isMaximized ? 'rounded-none border-0' : 'rounded-xl border'
      } ${
        isActive
          ? 'border-slate-300/80 dark:border-slate-700/90 shadow-2xl shadow-black/45'
          : 'border-slate-300/50 dark:border-slate-800/80 shadow-xl shadow-black/25'
      } ${
        isAndroid
          ? 'bg-slate-950'
          : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl'
      }`}
    >
      {/* Window Title Bar */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onDoubleClick={() => toggleMaximizeWindow(win.id)}
        className={`flex h-10 shrink-0 items-center justify-between px-3 select-none border-b ${
          isAndroid
            ? 'bg-slate-900 text-slate-100 border-slate-800'
            : 'bg-slate-100/90 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <AppIcon
            iconKey={app.iconKey}
            accentColor={app.accentColor}
            platform={app.platform}
            size="xs"
            iconDataUrl={app.iconDataUrl}
          />
          <span className="truncate text-xs font-semibold tracking-tight">{win.title}</span>
          {isAndroid && (
            <span className="hidden sm:inline text-[11px] text-emerald-400 whitespace-nowrap shrink-0">
              · Android
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {isAndroid && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setPresetMenuOpen((v) => !v);
                    setSnapMenuOpen(false);
                  }}
                  title="Resize device frame (Phone / Tablet / Desktop)"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  {currentPreset === 'phone' ? (
                    <Smartphone className="h-3.5 w-3.5" />
                  ) : currentPreset === 'tablet' ? (
                    <Tablet className="h-3.5 w-3.5" />
                  ) : (
                    <Monitor className="h-3.5 w-3.5" />
                  )}
                </button>
                {presetMenuOpen && (
                  <div className="absolute right-0 top-8 z-50 w-40 rounded-lg border border-slate-700 bg-slate-900/95 p-1 shadow-xl backdrop-blur-xl">
                    {([
                      { id: 'phone', label: 'Phone (9:16)', icon: Smartphone },
                      { id: 'tablet', label: 'Tablet (4:3)', icon: Tablet },
                      { id: 'desktop', label: 'Desktop Free', icon: Monitor },
                    ] as const).map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setAndroidDevicePreset(win.id, item.id);
                            setPresetMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                            currentPreset === item.id
                              ? 'bg-emerald-600/25 text-emerald-300'
                              : 'text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span className="whitespace-nowrap">{item.label}</span>
                        </button>
                      );
                    })}
                    <div className="my-1 border-t border-slate-800" />
                    <button
                      type="button"
                      onClick={() => {
                        toggleAndroidNavBar(win.id);
                        setPresetMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/10"
                    >
                      <span className="whitespace-nowrap">Nav bar</span>
                      <span className="text-[10px] text-slate-400">
                        {win.showNavBar ? 'On' : 'Off'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => rotateAndroidWindow(win.id)}
                title="Rotate orientation (Portrait / Landscape)"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => togglePinWindow(win.id)}
                title={win.isPinnedOnTop ? 'Unpin from top' : 'Keep window on top'}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                  win.isPinnedOnTop
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {win.isPinnedOnTop ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              </button>

              <div className="mx-1 h-4 w-px bg-slate-700/80" />
            </>
          )}

          {!isAndroid && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSnapMenuOpen((v) => !v);
                  setPresetMenuOpen(false);
                }}
                title="Snap layout"
                className="hidden sm:flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <Columns2 className="h-3.5 w-3.5" />
              </button>
              {snapMenuOpen && (
                <div className="absolute right-0 top-8 z-50 grid w-44 grid-cols-2 gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-2 shadow-xl backdrop-blur-xl">
                  <button
                    type="button"
                    onClick={() => {
                      snapWindow(win.id, 'left');
                      setSnapMenuOpen(false);
                    }}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500"
                  >
                    Left Half
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      snapWindow(win.id, 'right');
                      setSnapMenuOpen(false);
                    }}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500"
                  >
                    Right Half
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      snapWindow(win.id, 'center');
                      setSnapMenuOpen(false);
                    }}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500"
                  >
                    Center
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      snapWindow(win.id, 'full');
                      setSnapMenuOpen(false);
                    }}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500"
                  >
                    Full
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => minimizeWindow(win.id)}
            aria-label="Minimize window"
            className={`flex h-7 w-8 items-center justify-center rounded-md transition-colors ${
              isAndroid
                ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => toggleMaximizeWindow(win.id)}
            aria-label={win.isMaximized ? 'Restore window' : 'Maximize window'}
            className={`flex h-7 w-8 items-center justify-center rounded-md transition-colors ${
              isAndroid
                ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            {win.isMaximized ? (
              <Minimize2 className="h-3 w-3" />
            ) : (
              <Maximize2 className="h-3 w-3" />
            )}
          </button>

          <button
            type="button"
            onClick={() => closeWindow(win.id)}
            aria-label="Close window"
            className={`flex h-7 w-8 items-center justify-center rounded-md transition-colors hover:bg-red-600 hover:text-white ${
              isAndroid ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Window Content Viewport */}
      <div
        className={`relative flex-1 min-h-0 overflow-hidden ${
          isAndroid && !subsystem.androidDarkMode ? 'bg-white text-slate-900' : ''
        }`}
      >
        {children}
      </div>

      {/* Optional Android System Navigation Bar */}
      {isAndroid && win.showNavBar && (
        <div className="flex h-9 shrink-0 items-center justify-around border-t border-slate-800/80 bg-slate-950 text-slate-400">
          <button
            type="button"
            onClick={() => notify(app.name, 'Android Back action sent to activity.', 'info')}
            aria-label="Android Back"
            className="flex h-7 w-14 items-center justify-center rounded-md hover:bg-white/10 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => minimizeWindow(win.id)}
            aria-label="Android Home"
            title="Minimize to Desktop"
            className="flex h-7 w-14 items-center justify-center rounded-md hover:bg-white/10 hover:text-white transition-colors"
          >
            <Circle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => notify('Recent Tasks', 'Open Task Manager to switch or close running Android apps.', 'info')}
            aria-label="Android Recents"
            className="flex h-7 w-14 items-center justify-center rounded-md hover:bg-white/10 hover:text-white transition-colors"
          >
            <Square className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Resize Handles */}
      {!win.isMaximized && (
        <>
          <div
            onPointerDown={startResize('e')}
            className="absolute right-0 top-10 bottom-3 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={startResize('s')}
            className="absolute bottom-0 left-3 right-3 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={startResize('se')}
            className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize"
          />
        </>
      )}
    </div>
  );
};
