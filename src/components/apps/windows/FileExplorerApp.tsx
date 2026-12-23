import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  FileArchive,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useOS } from '../../../context/OSContext';
import { VfsNode } from '../../../types/os';
import { createSampleApkMetadata, createSampleGameApkMetadata, parseApkFile } from '../../../utils/apkParser';

export const FileExplorerApp: React.FC = () => {
  const { vfsNodes, addVfsNode, deleteVfsNode, openApkInstaller, openWindow, notify } = useOS();
  const [currentFolderId, setCurrentFolderId] = useState<string>('c-downloads');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  const breadcrumbs = useMemo(() => {
    const chain: VfsNode[] = [];
    let cursor = vfsNodes.find((n) => n.id === currentFolderId) ?? null;
    while (cursor) {
      chain.unshift(cursor);
      cursor = cursor.parentId ? vfsNodes.find((n) => n.id === cursor?.parentId) ?? null : null;
    }
    return chain;
  }, [currentFolderId, vfsNodes]);

  const children = useMemo(() => {
    return vfsNodes
      .filter((n) => n.parentId === currentFolderId)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [currentFolderId, vfsNodes]);

  const selectedNode = useMemo(
    () => vfsNodes.find((n) => n.id === selectedId) ?? null,
    [selectedId, vfsNodes]
  );

  const handleOpenNode = (node: VfsNode) => {
    if (node.type === 'folder') {
      setCurrentFolderId(node.id);
      setSelectedId(null);
      return;
    }
    if (node.apkRefId === 'sample-pocket-weather') {
      openApkInstaller(createSampleApkMetadata());
      return;
    }
    if (node.apkRefId === 'sample-pixel-runner') {
      openApkInstaller(createSampleGameApkMetadata());
      return;
    }
    if (node.name.toLowerCase().endsWith('.apk')) {
      openWindow('play-hub', { tab: 'sideload' });
      return;
    }
    setSelectedId(node.id);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    addVfsNode({ name, type: 'folder', parentId: currentFolderId });
    setNewFolderName('');
    setCreatingFolder(false);
    notify('Folder created', `Created “${name}”.`, 'info');
  };

  const handleUpload = async (file: File) => {
    if (file.name.toLowerCase().endsWith('.apk') || file.name.toLowerCase().endsWith('.xapk')) {
      const metadata = await parseApkFile(file);
      addVfsNode({
        name: file.name,
        type: 'file',
        parentId: currentFolderId,
        size: file.size,
        mimeType: 'application/vnd.android.package-archive',
        content: `Package: ${metadata.packageName}\nEngine: ${metadata.detectedEngine}\nEntries: ${metadata.entryCount}\nSHA-256: ${metadata.sha256}`,
      });
      openApkInstaller(metadata);
      return;
    }
    let textPreview = `Binary file (${file.type || 'unknown type'})`;
    if (file.size < 64000 && (file.type.startsWith('text/') || file.name.endsWith('.json') || file.name.endsWith('.md'))) {
      textPreview = await file.text();
    }
    addVfsNode({
      name: file.name,
      type: 'file',
      parentId: currentFolderId,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      content: textPreview,
    });
    notify('File imported', `${file.name} saved to virtual drive.`, 'success');
  };

  const sidebarLocations = [
    { id: 'c-desktop', label: 'Desktop', icon: HardDrive },
    { id: 'c-downloads', label: 'Downloads', icon: HardDrive },
    { id: 'c-documents', label: 'Documents', icon: HardDrive },
    { id: 'a-downloads', label: 'Android / Download', icon: Smartphone },
    { id: 'a-media', label: 'Android / Media', icon: Smartphone },
    { id: 'a-data', label: 'Android / data', icon: Smartphone },
  ];

  const formatSize = (bytes?: number) => {
    if (bytes === undefined) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1 text-xs">
          {breadcrumbs.map((node, i) => (
            <React.Fragment key={node.id}>
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
              <button
                type="button"
                onClick={() => {
                  setCurrentFolderId(node.id);
                  setSelectedId(null);
                }}
                className="truncate rounded px-1.5 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {node.name}
              </button>
            </React.Fragment>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCreatingFolder((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>New Folder</span>
          </button>
          <button
            type="button"
            onClick={() => uploadRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white px-2.5 py-1 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import File</span>
          </button>
          <input
            ref={uploadRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUpload(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <aside className="hidden sm:flex w-48 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-2 gap-0.5">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400">
            Shared Locations
          </div>
          {sidebarLocations.map((loc) => {
            const Icon = loc.icon;
            const active = currentFolderId === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => {
                  setCurrentFolderId(loc.id);
                  setSelectedId(null);
                }}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? 'bg-slate-200/80 dark:bg-slate-800 font-medium text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{loc.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Listing */}
        <div className="flex flex-1 min-w-0 flex-col">
          {creatingFolder && (
            <form
              onSubmit={handleCreateFolder}
              className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 px-4 py-2"
            >
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name"
                className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setCreatingFolder(false)}
                className="rounded-md px-2 py-1 text-xs text-slate-500"
              >
                Cancel
              </button>
            </form>
          )}

          <div className="os-scroll flex-1 overflow-y-auto">
            {children.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
                This folder is empty.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium hidden md:table-cell">Type</th>
                    <th className="px-3 py-2 font-medium text-right">Size</th>
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {children.map((node) => {
                    const isApk = node.name.toLowerCase().endsWith('.apk');
                    const isSelected = selectedId === node.id;
                    return (
                      <tr
                        key={node.id}
                        onClick={() => setSelectedId(node.id)}
                        onDoubleClick={() => handleOpenNode(node)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-500/10 dark:bg-blue-500/20'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-900/70'
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {node.type === 'folder' ? (
                              <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                            ) : isApk ? (
                              <FileArchive className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <FileText className="h-4 w-4 text-sky-500 shrink-0" />
                            )}
                            <span className="truncate font-medium">{node.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 hidden md:table-cell">
                          {node.type === 'folder' ? 'Folder' : isApk ? 'Android APK' : 'File'}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {formatSize(node.size)}
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          {!node.isSystem && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteVfsNode(node.id);
                                if (selectedId === node.id) setSelectedId(null);
                              }}
                              title="Delete"
                              className="rounded p-1 text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Preview Drawer */}
          {selectedNode && selectedNode.type === 'file' && (
            <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold truncate">{selectedNode.name}</span>
                {selectedNode.name.toLowerCase().endsWith('.apk') && (
                  <button
                    type="button"
                    onClick={() => handleOpenNode(selectedNode)}
                    className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500 whitespace-nowrap"
                  >
                    Install APK
                  </button>
                )}
              </div>
              <pre className="os-scroll max-h-24 overflow-y-auto rounded-lg bg-slate-100 dark:bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {selectedNode.content || 'No preview available.'}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
