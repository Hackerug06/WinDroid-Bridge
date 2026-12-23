import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileArchive,
  Gamepad2,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { AppDefinition } from '../../../types/os';
import { useOS } from '../../../context/OSContext';

interface SideloadedAppViewProps {
  app: AppDefinition;
}

export const SideloadedAppView: React.FC<SideloadedAppViewProps> = ({ app }) => {
  const { notify } = useOS();
  const apk = app.apkData;
  const hasPlayable = Boolean(apk?.embeddedHtml);

  const [tab, setTab] = useState<'run' | 'info' | 'files'>(hasPlayable ? 'run' : 'info');
  const [entryFilter, setEntryFilter] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredEntries = useMemo(() => {
    const entries = apk?.entries ?? [];
    const q = entryFilter.trim().toLowerCase();
    return q ? entries.filter((e) => e.name.toLowerCase().includes(q)) : entries;
  }, [apk?.entries, entryFilter]);

  if (app.customType === 'webapp' && app.webUrl) {
    return (
      <div className="flex h-full flex-col bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-400">
          <span className="truncate font-mono">{app.webUrl}</span>
          <a
            href={app.webUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-2 flex items-center gap-1 text-sky-400 hover:underline whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3 w-3" />
            Open tab
          </a>
        </div>
        <iframe
          src={app.webUrl}
          title={app.name}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          className="flex-1 w-full bg-white"
        />
      </div>
    );
  }

  if (!apk) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 p-6 text-center text-xs text-slate-400">
        Package metadata unavailable.
      </div>
    );
  }

  const adbCommand = `adb install -r "${apk.fileName}"`;

  const copyAdb = () => {
    navigator.clipboard?.writeText(adbCommand).catch(() => {});
    setCopied(true);
    notify('Copied command', adbCommand, 'info');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      {/* App Tab Bar */}
      <div className="flex items-center gap-1 border-b border-slate-800 bg-slate-900 px-2.5 py-2 shrink-0">
        {hasPlayable && (
          <button
            type="button"
            onClick={() => setTab('run')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'run' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Play className="h-3 w-3" />
            <span>Run App</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('info')}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
            tab === 'info' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Details
        </button>
        <button
          type="button"
          onClick={() => setTab('files')}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
            tab === 'files' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Files ({apk.entryCount})
        </button>
      </div>

      {/* Run Embedded HTML5 / Hybrid App / Game Preview */}
      {tab === 'run' && apk.embeddedHtml && (
        <iframe
          srcDoc={apk.embeddedHtml}
          title={app.name}
          sandbox="allow-scripts allow-pointer-lock allow-forms"
          className="flex-1 w-full bg-slate-950 border-0"
        />
      )}

      {/* Package Details */}
      {tab === 'info' && (
        <div className="os-scroll flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
            {apk.iconDataUrl ? (
              <img
                src={apk.iconDataUrl}
                alt={app.name}
                className="h-12 w-12 rounded-xl border border-slate-700 object-cover bg-slate-950"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400">
                {apk.isGame ? <Gamepad2 className="h-6 w-6" /> : <FileArchive className="h-6 w-6" />}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">{app.name}</h2>
              <p className="truncate font-mono text-[11px] text-slate-400">{apk.packageName}</p>
              <p className="text-[11px] text-emerald-400 mt-0.5">
                {apk.detectedEngine} · v{apk.versionName}
              </p>
            </div>
          </div>

          {!hasPlayable && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200 space-y-2">
              <p>
                <strong>Native Android binary:</strong> Web browsers cannot execute compiled ARM/x86 Dalvik (<code>.dex</code> / <code>.so</code>) binaries directly. To run this APK at full native speed on Windows 10/11, install it into BlueStacks, Google Play Games Developer Emulator, or Android Studio AVD using:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/80 px-2.5 py-2 font-mono text-[11px] text-slate-100">
                <span className="truncate">{adbCommand}</span>
                <button
                  type="button"
                  onClick={copyAdb}
                  className="shrink-0 rounded p-1 hover:bg-white/10"
                  title="Copy ADB command"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <div className="text-slate-400">File size</div>
              <div className="mt-0.5 font-semibold tabular-nums">
                {(apk.fileSize / (1024 * 1024)).toFixed(2)} MB
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <div className="text-slate-400">DEX / Resources</div>
              <div className="mt-0.5 font-semibold tabular-nums">
                {apk.dexCount} dex · {apk.resourceCount} res
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <div className="text-slate-400">Native ABIs</div>
              <div className="mt-0.5 font-semibold truncate">{apk.abis.join(', ')}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <div className="text-slate-400">Manifest</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                {apk.hasManifest ? 'Detected' : 'Missing'}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-1.5">
            <div className="text-[11px] font-medium text-slate-400">Permissions</div>
            {apk.permissions.map((perm) => (
              <div key={perm} className="font-mono text-[11px] text-slate-300">
                • {perm}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="text-[11px] text-slate-400">SHA-256 Digest</div>
            <div className="mt-1 break-all font-mono text-[10px] text-slate-200">{apk.sha256}</div>
          </div>
        </div>
      )}

      {/* Archive File Explorer */}
      {tab === 'files' && (
        <div className="flex flex-1 min-h-0 flex-col">
          <div className="border-b border-slate-800 bg-slate-900/60 px-3 py-2">
            <input
              type="text"
              value={entryFilter}
              onChange={(e) => setEntryFilter(e.target.value)}
              placeholder="Filter archive entries…"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs focus:outline-none"
            />
          </div>
          <div className="os-scroll flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {filteredEntries.map((entry, idx) => (
              <div
                key={`${entry.name}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]"
              >
                <span className="truncate font-mono text-slate-300">{entry.name}</span>
                <span className="shrink-0 tabular-nums text-slate-500">
                  {(entry.uncompressedSize / 1024).toFixed(1)} KB
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
