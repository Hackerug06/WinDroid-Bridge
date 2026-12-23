export type AppPlatform = 'windows' | 'android';

export type AppCategory =
  | 'system'
  | 'productivity'
  | 'utilities'
  | 'media'
  | 'games'
  | 'sideloaded';

export type AndroidDevicePreset = 'phone' | 'tablet' | 'desktop';

export interface ApkZipEntry {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  method: number;
  localHeaderOffset?: number;
}

export interface ApkMetadata {
  fileName: string;
  fileSize: number;
  sha256: string;
  packageName: string;
  versionName: string;
  minSdk: string;
  targetSdk: string;
  hasManifest: boolean;
  dexCount: number;
  resourceCount: number;
  abis: string[];
  permissions: string[];
  entryCount: number;
  entries: ApkZipEntry[];
  isValidZip: boolean;
  detectedEngine: string;
  isGame: boolean;
  iconDataUrl?: string;
  embeddedHtml?: string;
  parsedAt: string;
}

export interface AppDefinition {
  id: string;
  name: string;
  platform: AppPlatform;
  category: AppCategory;
  packageName: string;
  version: string;
  developer: string;
  sizeMB: number;
  description: string;
  iconKey: string;
  accentColor: string;
  defaultWidth: number;
  defaultHeight: number;
  minWidth?: number;
  minHeight?: number;
  pinnedByDefault?: boolean;
  showOnDesktop?: boolean;
  preinstalled?: boolean;
  isCustom?: boolean;
  customType?: 'apk' | 'webapp';
  webUrl?: string;
  iconDataUrl?: string;
  apkData?: ApkMetadata;
}

export interface OSWindow {
  id: string;
  appId: string;
  title: string;
  platform: AppPlatform;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  isPinnedOnTop?: boolean;
  orientation?: 'portrait' | 'landscape';
  devicePreset?: AndroidDevicePreset;
  showNavBar?: boolean;
  androidNavDepth?: number;
  lastSavedRect?: { x: number; y: number; width: number; height: number };
}

export interface VfsNode {
  id: string;
  name: string;
  type: 'folder' | 'file';
  parentId: string | null;
  size?: number;
  mimeType?: string;
  content?: string;
  updatedAt: string;
  apkRefId?: string;
  isSystem?: boolean;
}

export interface SubsystemConfig {
  status: 'running' | 'starting' | 'stopped';
  androidVersion: string;
  apiLevel: number;
  ramGB: number;
  cpuCores: number;
  graphicsBackend: 'ANGLE (Direct3D 11)' | 'Vulkan Native' | 'SwiftShader (Software)';
  abiTranslation: 'libhoudini (Intel)' | 'libndk (Native Bridge)';
  networkMode: 'Bridged LAN' | 'NAT Shared';
  adbEnabled: boolean;
  adbPort: number;
  sharedUserFolders: boolean;
  dpi: number;
  defaultPreset: AndroidDevicePreset;
  androidDarkMode: boolean;
}

export interface OSSettings {
  theme: 'dark' | 'light';
  wallpaperId: string;
  taskbarAlign: 'center' | 'left';
  accentColor: string;
  showDesktopIcons: boolean;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  nightLight: boolean;
  volume: number;
  brightness: number;
}

export interface WallpaperOption {
  id: string;
  name: string;
  src: string;
  recommendedTheme: 'dark' | 'light';
  description: string;
}

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  tone?: 'info' | 'success' | 'warning';
}

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  color: string;
  updatedAt: string;
  pinned?: boolean;
}
