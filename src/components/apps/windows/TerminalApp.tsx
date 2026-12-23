import React, { useEffect, useRef, useState } from 'react';
import { useOS } from '../../../context/OSContext';

interface TerminalLine {
  id: string;
  kind: 'input' | 'output' | 'accent' | 'error';
  text: string;
}

const BOOT_LINES: TerminalLine[] = [
  { id: 'b1', kind: 'accent', text: 'WinDroid Terminal — PowerShell & Android Debug Bridge (adb)' },
  { id: 'b2', kind: 'output', text: 'Type "help" for commands, or try "adb shell pm list packages".' },
  { id: 'b3', kind: 'output', text: '' },
];

export const TerminalApp: React.FC = () => {
  const { allApps, installedIds, subsystem, windows, openWindow, installApp, uninstallApp } = useOS();
  const [lines, setLines] = useState<TerminalLine[]>(BOOT_LINES);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [cwd, setCwd] = useState('C:\\Users\\WinDroid');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const append = (entries: Array<{ kind: TerminalLine['kind']; text: string }>) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((e, idx) => ({ ...e, id: `l-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}` })),
    ]);
  };

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    append([{ kind: 'input', text: `${cwd}> ${cmd}` }]);
    if (!cmd) return;

    setHistory((prev) => [cmd, ...prev.slice(0, 39)]);
    setHistoryIndex(-1);

    const parts = cmd.split(/\s+/);
    const head = parts[0].toLowerCase();

    if (head === 'clear' || head === 'cls') {
      setLines([]);
      return;
    }

    if (head === 'help') {
      append([
        { kind: 'accent', text: 'Available commands:' },
        { kind: 'output', text: '  adb devices                    List attached Android subsystem device' },
        { kind: 'output', text: '  adb shell pm list packages     List installed Android package names' },
        { kind: 'output', text: '  adb shell getprop              Show Android runtime build properties' },
        { kind: 'output', text: '  adb shell dumpsys meminfo      Show subsystem memory allocation' },
        { kind: 'output', text: '  adb install <id-or-package>    Install an Android app from Play Hub' },
        { kind: 'output', text: '  adb uninstall <id-or-package>  Uninstall a non-system Android app' },
        { kind: 'output', text: '  open <app-id>                  Launch a Windows or Android app window' },
        { kind: 'output', text: '  winver / systeminfo            Display host OS and subsystem info' },
        { kind: 'output', text: '  ls / dir / pwd / cd / date     Basic filesystem & shell commands' },
        { kind: 'output', text: '  clear                          Clear terminal output' },
      ]);
      return;
    }

    if (head === 'pwd') {
      append([{ kind: 'output', text: cwd }]);
      return;
    }

    if (head === 'cd') {
      const target = parts.slice(1).join(' ');
      if (!target || target === '~') {
        setCwd('C:\\Users\\WinDroid');
      } else if (target === '..') {
        const segs = cwd.split('\\').filter(Boolean);
        setCwd(segs.length > 1 ? segs.slice(0, -1).join('\\') : 'C:\\');
      } else {
        setCwd(target.includes(':') ? target : `${cwd}\\${target}`);
      }
      return;
    }

    if (head === 'ls' || head === 'dir') {
      append([
        { kind: 'output', text: 'Desktop    Documents    Downloads    AndroidStorage' },
        { kind: 'output', text: 'README_WinDroid.txt     PocketWeather-2.4.1-universal.apk' },
      ]);
      return;
    }

    if (head === 'date') {
      append([{ kind: 'output', text: new Date().toString() }]);
      return;
    }

    if (head === 'whoami') {
      append([{ kind: 'output', text: 'windroid-pc\\user' }]);
      return;
    }

    if (head === 'echo') {
      append([{ kind: 'output', text: parts.slice(1).join(' ') }]);
      return;
    }

    if (head === 'winver' || head === 'systeminfo') {
      append([
        { kind: 'output', text: 'Host OS:          WinDroid Desktop Shell (Windows 11 UX)' },
        { kind: 'output', text: `Android Runtime:  ${subsystem.androidVersion} (API ${subsystem.apiLevel}) [${subsystem.status}]` },
        { kind: 'output', text: `Memory / Cores:   ${subsystem.ramGB} GB RAM · ${subsystem.cpuCores} vCPU cores` },
        { kind: 'output', text: `Graphics Backend: ${subsystem.graphicsBackend}` },
        { kind: 'output', text: `ABI Bridge:       ${subsystem.abiTranslation}` },
        { kind: 'output', text: `Open Windows:     ${windows.length}` },
      ]);
      return;
    }

    if (head === 'open') {
      const target = parts[1];
      if (!target) {
        append([{ kind: 'error', text: 'Usage: open <app-id>  (e.g. open android-calculator)' }]);
        return;
      }
      const match = allApps.find(
        (a) =>
          a.id.toLowerCase() === target.toLowerCase() ||
          a.packageName.toLowerCase() === target.toLowerCase() ||
          a.name.toLowerCase() === parts.slice(1).join(' ').toLowerCase()
      );
      if (!match) {
        append([{ kind: 'error', text: `App not found: ${target}` }]);
        return;
      }
      openWindow(match.id);
      append([{ kind: 'accent', text: `Launched ${match.name} (${match.platform}).` }]);
      return;
    }

    if (head === 'adb') {
      const sub = parts[1]?.toLowerCase();
      if (!subsystem.adbEnabled) {
        append([{ kind: 'error', text: 'ADB bridge is disabled. Enable it in Android Subsystem settings.' }]);
        return;
      }
      if (sub === 'devices') {
        append([
          { kind: 'output', text: 'List of devices attached' },
          subsystem.status === 'running'
            ? { kind: 'accent', text: `127.0.0.1:${subsystem.adbPort}\tdevice` }
            : { kind: 'error', text: `127.0.0.1:${subsystem.adbPort}\toffline (subsystem ${subsystem.status})` },
        ]);
        return;
      }
      if (sub === 'install') {
        const target = parts[2];
        if (!target) {
          append([{ kind: 'error', text: 'Usage: adb install <app-id-or-package>' }]);
          return;
        }
        const match = allApps.find(
          (a) =>
            a.platform === 'android' &&
            (a.id === target || a.packageName === target)
        );
        if (!match) {
          append([{ kind: 'error', text: `Package not found in Play Hub catalog: ${target}` }]);
          return;
        }
        installApp(match.id);
        append([{ kind: 'accent', text: `Success — installed ${match.packageName}` }]);
        return;
      }
      if (sub === 'uninstall') {
        const target = parts[2];
        const match = allApps.find(
          (a) =>
            a.platform === 'android' &&
            (a.id === target || a.packageName === target)
        );
        if (!match) {
          append([{ kind: 'error', text: `Package not found: ${target || ''}` }]);
          return;
        }
        if (match.category === 'system') {
          append([{ kind: 'error', text: 'Failure [DELETE_FAILED_INTERNAL_ERROR]: cannot remove system app.' }]);
          return;
        }
        uninstallApp(match.id);
        append([{ kind: 'accent', text: `Success — removed ${match.packageName}` }]);
        return;
      }
      if (sub === 'shell') {
        const shellCmd = parts.slice(2).join(' ');
        if (shellCmd === 'pm list packages') {
          const pkgs = allApps
            .filter((a) => a.platform === 'android' && installedIds.includes(a.id))
            .map((a) => ({ kind: 'output' as const, text: `package:${a.packageName}` }));
          append(pkgs);
          return;
        }
        if (shellCmd === 'getprop') {
          append([
            { kind: 'output', text: `[ro.build.version.release]: [15]` },
            { kind: 'output', text: `[ro.build.version.sdk]: [${subsystem.apiLevel}]` },
            { kind: 'output', text: `[ro.product.model]: [WinDroid Subsystem]` },
            { kind: 'output', text: `[ro.product.cpu.abi]: [x86_64]` },
            { kind: 'output', text: `[ro.dalvik.vm.native.bridge]: [${subsystem.abiTranslation}]` },
          ]);
          return;
        }
        if (shellCmd === 'dumpsys meminfo') {
          const openAndroid = windows.filter((w) => w.platform === 'android').length;
          append([
            { kind: 'output', text: `Total RAM: ${subsystem.ramGB * 1024} MB` },
            { kind: 'output', text: `Used RAM:  ${420 + openAndroid * 185} MB (${openAndroid} active Android windows)` },
            { kind: 'output', text: `Free RAM:  ${subsystem.ramGB * 1024 - (420 + openAndroid * 185)} MB` },
          ]);
          return;
        }
        append([{ kind: 'error', text: `Unknown adb shell command: ${shellCmd || '(empty)'}` }]);
        return;
      }
      append([{ kind: 'error', text: 'Usage: adb <devices | shell ... | install <pkg> | uninstall <pkg>>' }]);
      return;
    }

    append([{ kind: 'error', text: `Command not recognized: "${head}". Type "help" for available commands.` }]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIndex + 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx]);
      }
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="os-scroll flex h-full flex-col overflow-y-auto bg-[#0B1117] p-4 font-mono text-xs leading-relaxed text-slate-200 cursor-text"
    >
      <div className="space-y-1">
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === 'input'
                ? 'text-white'
                : line.kind === 'accent'
                  ? 'text-emerald-400'
                  : line.kind === 'error'
                    ? 'text-rose-400'
                    : 'text-slate-300'
            }
          >
            {line.text || '\u00a0'}
          </div>
        ))}
      </div>

      <div className="mt-1 flex items-center gap-1.5">
        <span className="shrink-0 text-sky-400">{cwd}&gt;</span>
        <input
          ref={inputRef}
          type="text"
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          className="w-full bg-transparent text-white caret-emerald-400 focus:outline-none"
        />
      </div>
      <div ref={endRef} />
    </div>
  );
};
