import React from 'react';
import { Laptop, Layers, Terminal, Upload } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

export const GuideApp: React.FC = () => {
  const { openWindow } = useOS();

  return (
    <div className="os-scroll h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">How WinDroid Works</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            WinDroid is an interactive Windows desktop emulator with an integrated Android subsystem running right in your browser.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Layers className="h-4 w-4 text-emerald-500" />
              <span>What works live here</span>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <li>Draggable, resizable, snappable Windows desktop shell</li>
              <li>Interactive Android apps (Calculator, Notes, Clock, SketchPad, BeatPad Synth, Camera, 2048, Sky Hop)</li>
              <li>Phone, Tablet & Desktop window resizing + Portrait/Landscape rotation</li>
              <li>Real binary .apk ZIP central directory & SHA-256 inspector</li>
              <li>Shared Windows/Android File Explorer & working ADB Terminal</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Laptop className="h-4 w-4 text-sky-500" />
              <span>Running native APKs on a real PC</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Web browsers cannot execute raw ARM/x86 Android Dalvik/ART binaries directly due to sandboxing. To run full commercial Android apps natively on Windows 10/11 hardware, use a hypervisor-backed runtime such as:
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
              <li>• Google Play Games on PC (Hyper-V accelerated)</li>
              <li>• BlueStacks 5 or MuMu Player (Windows + Vulkan)</li>
              <li>• Android Studio Emulator (official AVD images)</li>
              <li>• Waydroid (on Linux / WSL2 with nested virtualization)</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openWindow('play-hub', { tab: 'sideload' })}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Try APK Sideloader</span>
          </button>
          <button
            type="button"
            onClick={() => openWindow('terminal')}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Open ADB Terminal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
