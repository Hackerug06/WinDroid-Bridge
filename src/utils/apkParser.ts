import { ApkMetadata, ApkZipEntry } from '../types/os';

const CRC_END_SIG = 0x06054b50;
const CD_HEADER_SIG = 0x02014b50;
const LOCAL_HEADER_SIG = 0x04034b50;

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function derivePackageFromName(fileName: string): string {
  const cleaned = fileName
    .replace(/\.(apk|xapk|zip)$/i, '')
    .replace(/[-_]?v?\d+(\.\d+)*.*$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  const slug = cleaned || 'sideloaded';
  return slug.includes('.') ? `com.app.${slug}` : `com.windroid.${slug}`;
}

export function deriveLabelFromName(fileName: string): string {
  const base = fileName
    .replace(/\.(apk|xapk|zip)$/i, '')
    .replace(/[-_]?v?\d+(\.\d+)*.*$/i, '')
    .replace(/[-_.]+/g, ' ')
    .trim();
  if (!base) return 'Custom Android App';
  return base
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function extractVersionFromName(fileName: string): string {
  const match = fileName.match(/v?(\d+\.\d+(?:\.\d+)?)/i);
  return match ? match[1] : '1.0.0';
}

function detectEngine(entries: ApkZipEntry[]): string {
  const names = entries.map((e) => e.name.toLowerCase());
  if (names.some((n) => n.includes('libunity.so') || n.includes('assets/bin/data/'))) return 'Unity Engine';
  if (names.some((n) => n.includes('libue4.so') || n.includes('libunreal.so'))) return 'Unreal Engine';
  if (names.some((n) => n.includes('libgodot_android.so'))) return 'Godot Engine';
  if (names.some((n) => n.includes('libcocos2d'))) return 'Cocos2d Engine';
  if (names.some((n) => n.includes('libflutter.so'))) return 'Flutter (Dart)';
  if (names.some((n) => n.includes('libreactnative'))) return 'React Native';
  if (names.some((n) => n.endsWith('/index.html') || n === 'index.html')) return 'Web Hybrid (HTML5)';
  if (names.some((n) => n.includes('classes.dex'))) return 'Android Native (ART/DEX)';
  return 'Android Package Archive';
}

function detectIsGame(fileName: string, engine: string, entries: ApkZipEntry[]): boolean {
  if (['Unity Engine', 'Unreal Engine', 'Godot Engine', 'Cocos2d Engine'].includes(engine)) {
    return true;
  }
  const lower = fileName.toLowerCase();
  if (/(game|play|run|race|craft|clash|shooter|puzzle|rpg|arcade|quest|clash|craft|dash|bird|snake|chess)/.test(lower)) {
    return true;
  }
  return entries.some((e) => /assets\/(audio|sfx|levels|maps|sprites|textures)\//i.test(e.name));
}

async function extractEntryBytes(buffer: ArrayBuffer, entry: ApkZipEntry): Promise<Uint8Array | null> {
  if (entry.localHeaderOffset === undefined) return null;
  if (entry.compressedSize === 0 || entry.compressedSize > 4 * 1024 * 1024) return null;
  const view = new DataView(buffer);
  const offset = entry.localHeaderOffset;
  if (offset + 30 > buffer.byteLength) return null;
  if (view.getUint32(offset, true) !== LOCAL_HEADER_SIG) return null;

  const nameLen = view.getUint16(offset + 26, true);
  const extraLen = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + nameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > buffer.byteLength) return null;

  const rawSlice = new Uint8Array(buffer, dataStart, entry.compressedSize);
  if (entry.method === 0) {
    return rawSlice;
  }
  if (entry.method === 8 && typeof DecompressionStream !== 'undefined') {
    try {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(rawSlice.length);
      copy.set(rawSlice);
      void writer.write(copy);
      void writer.close();
      const out = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(out);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Inspects a real .apk / .xapk / .zip file binary directly in the browser by scanning
 * the ZIP Central Directory, extracting launcher icons and embedded HTML5 apps when present,
 * detecting game engines, and computing a real SHA-256 digest.
 */
export async function parseApkFile(file: File): Promise<ApkMetadata> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const sha256 = toHex(hashBuffer);

  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');

  let eocdOffset = -1;
  const maxSearch = Math.min(bytes.length, 65557);
  for (let i = bytes.length - 22; i >= bytes.length - maxSearch && i >= 0; i--) {
    if (view.getUint32(i, true) === CRC_END_SIG) {
      eocdOffset = i;
      break;
    }
  }

  const entries: ApkZipEntry[] = [];
  let totalEntries = 0;

  if (eocdOffset !== -1) {
    totalEntries = view.getUint16(eocdOffset + 10, true);
    let offset = view.getUint32(eocdOffset + 16, true);

    const limit = Math.min(totalEntries, 350);
    for (let i = 0; i < limit; i++) {
      if (offset + 46 > bytes.length) break;
      if (view.getUint32(offset, true) !== CD_HEADER_SIG) break;

      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const uncompressedSize = view.getUint32(offset + 24, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localHeaderOffset = view.getUint32(offset + 42, true);

      const nameStart = offset + 46;
      if (nameStart + nameLen > bytes.length) break;
      const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));

      entries.push({ name, compressedSize, uncompressedSize, method, localHeaderOffset });
      offset = nameStart + nameLen + extraLen + commentLen;
    }
  }

  const abiSet = new Set<string>();
  let dexCount = 0;
  let resourceCount = 0;
  let hasManifest = false;

  for (const entry of entries) {
    if (entry.name === 'AndroidManifest.xml') hasManifest = true;
    if (/^classes\d*\.dex$/i.test(entry.name)) dexCount++;
    if (entry.name.startsWith('res/')) resourceCount++;
    const abiMatch = entry.name.match(/^lib\/([^/]+)\//);
    if (abiMatch && abiMatch[1]) abiSet.add(abiMatch[1]);
  }

  // Try extracting an embedded launcher icon (PNG/WebP/JPG)
  let iconDataUrl: string | undefined;
  const iconCandidate = entries.find((e) =>
    /(ic_launcher|app_icon|icon).*\.(png|webp|jpg)$/i.test(e.name) && e.uncompressedSize > 200 && e.uncompressedSize < 200000
  );
  if (iconCandidate) {
    const iconBytes = await extractEntryBytes(buffer, iconCandidate);
    if (iconBytes) {
      const ext = iconCandidate.name.split('.').pop()?.toLowerCase() ?? 'png';
      const mime = ext === 'webp' ? 'image/webp' : ext === 'jpg' ? 'image/jpeg' : 'image/png';
      iconDataUrl = `data:${mime};base64,${bytesToBase64(iconBytes)}`;
    }
  }

  // Try extracting an embedded index.html if it's a Web Hybrid APK / HTML5 package
  let embeddedHtml: string | undefined;
  const htmlCandidate = entries.find((e) =>
    /^(index\.html|assets\/(www|public)\/index\.html|assets\/index\.html)$/i.test(e.name) &&
    e.uncompressedSize < 512000
  );
  if (htmlCandidate) {
    const htmlBytes = await extractEntryBytes(buffer, htmlCandidate);
    if (htmlBytes) {
      embeddedHtml = decoder.decode(htmlBytes);
    }
  }

  const detectedEngine = detectEngine(entries);
  const isGame = detectIsGame(file.name, detectedEngine, entries);

  const permissions = ['android.permission.INTERNET'];
  if (entries.some((e) => e.name.toLowerCase().includes('camera'))) {
    permissions.push('android.permission.CAMERA');
  }
  if (entries.some((e) => e.name.toLowerCase().includes('audio') || e.name.toLowerCase().includes('media'))) {
    permissions.push('android.permission.RECORD_AUDIO');
  }
  if (entries.some((e) => e.name.toLowerCase().includes('notif') || e.name.toLowerCase().includes('firebase'))) {
    permissions.push('android.permission.POST_NOTIFICATIONS');
  }
  if (isGame) {
    permissions.push('android.permission.VIBRATE');
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    sha256,
    packageName: derivePackageFromName(file.name),
    versionName: extractVersionFromName(file.name),
    minSdk: '26 (Android 8.0)',
    targetSdk: '35 (Android 15)',
    hasManifest,
    dexCount,
    resourceCount,
    abis: abiSet.size > 0 ? Array.from(abiSet) : ['Universal (DEX/JVM)'],
    permissions,
    entryCount: totalEntries || entries.length,
    entries: entries.map(({ localHeaderOffset: _offset, ...rest }) => rest),
    isValidZip: eocdOffset !== -1,
    detectedEngine,
    isGame,
    iconDataUrl,
    embeddedHtml,
    parsedAt: new Date().toISOString(),
  };
}

export function createSampleApkMetadata(): ApkMetadata {
  const sampleEntries: ApkZipEntry[] = [
    { name: 'AndroidManifest.xml', compressedSize: 4820, uncompressedSize: 16204, method: 8 },
    { name: 'classes.dex', compressedSize: 1842100, uncompressedSize: 4120980, method: 8 },
    { name: 'classes2.dex', compressedSize: 612400, uncompressedSize: 1480210, method: 8 },
    { name: 'resources.arsc', compressedSize: 382910, uncompressedSize: 382910, method: 0 },
    { name: 'lib/arm64-v8a/libpocket_core.so', compressedSize: 942100, uncompressedSize: 2105400, method: 8 },
    { name: 'lib/x86_64/libpocket_core.so', compressedSize: 968440, uncompressedSize: 2190200, method: 8 },
    { name: 'res/drawable-xxhdpi/ic_launcher.webp', compressedSize: 18420, uncompressedSize: 18420, method: 0 },
    { name: 'res/layout/activity_main.xml', compressedSize: 2410, uncompressedSize: 7812, method: 8 },
    { name: 'res/values/strings.xml', compressedSize: 1920, uncompressedSize: 5402, method: 8 },
    { name: 'assets/weather_regions.json', compressedSize: 14800, uncompressedSize: 62110, method: 8 },
    { name: 'META-INF/MANIFEST.MF', compressedSize: 1210, uncompressedSize: 3840, method: 8 },
    { name: 'META-INF/CERT.SF', compressedSize: 1340, uncompressedSize: 4012, method: 8 },
    { name: 'META-INF/CERT.RSA', compressedSize: 1680, uncompressedSize: 1680, method: 0 },
  ];

  return {
    fileName: 'PocketWeather-2.4.1-universal.apk',
    fileSize: 6842190,
    sha256: '4f9b2c8e1d7a6053e2b14c98d730a2f56c18e90b42d7f3a159c802e4b71d6a3c',
    packageName: 'io.pocketlabs.weather',
    versionName: '2.4.1',
    minSdk: '26 (Android 8.0)',
    targetSdk: '35 (Android 15)',
    hasManifest: true,
    dexCount: 2,
    resourceCount: 3,
    abis: ['arm64-v8a', 'x86_64'],
    permissions: [
      'android.permission.INTERNET',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.POST_NOTIFICATIONS',
    ],
    entryCount: sampleEntries.length,
    entries: sampleEntries,
    isValidZip: true,
    detectedEngine: 'Android Native (ART/DEX)',
    isGame: false,
    parsedAt: new Date().toISOString(),
  };
}

export function createSampleGameApkMetadata(): ApkMetadata {
  const sampleEntries: ApkZipEntry[] = [
    { name: 'AndroidManifest.xml', compressedSize: 5210, uncompressedSize: 18440, method: 8 },
    { name: 'classes.dex', compressedSize: 2140000, uncompressedSize: 5120000, method: 8 },
    { name: 'lib/arm64-v8a/libunity.so', compressedSize: 14200000, uncompressedSize: 32800000, method: 8 },
    { name: 'lib/x86_64/libunity.so', compressedSize: 15100000, uncompressedSize: 34400000, method: 8 },
    { name: 'assets/bin/Data/globalgamemanagers', compressedSize: 412000, uncompressedSize: 980000, method: 8 },
    { name: 'assets/audio/main_theme.ogg', compressedSize: 1920000, uncompressedSize: 1920000, method: 0 },
    { name: 'assets/sprites/runner_sheet.png', compressedSize: 642000, uncompressedSize: 642000, method: 0 },
    { name: 'res/mipmap-xxxhdpi/ic_launcher.png', compressedSize: 22100, uncompressedSize: 22100, method: 0 },
    { name: 'META-INF/CERT.RSA', compressedSize: 1720, uncompressedSize: 1720, method: 0 },
  ];

  const miniRunnerHtml = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  html,body{margin:0;height:100%;background:#0f172a;color:#f8fafc;font-family:system-ui,sans-serif;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center}
  canvas{display:block;width:100%;height:100%;touch-action:none}
  .hud{position:fixed;top:12px;left:14px;right:14px;display:flex;justify-content:space-between;font-weight:700;font-variant-numeric:tabular-nums;pointer-events:none}
  .msg{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(15,23,42,.55);backdrop-filter:blur(4px);cursor:pointer;text-align:center}
  .btn{margin-top:12px;background:#10b981;color:#fff;padding:10px 22px;border-radius:10px;font-weight:600;font-size:14px}
</style>
</head>
<body>
<canvas id="c" width="380" height="540"></canvas>
<div class="hud"><span id="sc">0</span><span id="hi">BEST 0</span></div>
<div class="msg" id="ov"><div style="font-size:22px;font-weight:800">Pixel Runner</div><div style="font-size:12px;color:#cbd5e1;margin-top:6px">Tap or press Space to jump obstacles</div><div class="btn">Play Game</div></div>
<script>
const c=document.getElementById('c'),x=c.getContext('2d'),ov=document.getElementById('ov'),scEl=document.getElementById('sc'),hiEl=document.getElementById('hi');
let py=380,vy=0,obs=[],f=0,sc=0,hi=0,state='ready',spd=4.2;
const ground=430;
function jump(){
  if(state!=='play'){py=ground-30;vy=0;obs=[];f=0;sc=0;spd=4.2;state='play';ov.style.display='none';scEl.textContent='0';return;}
  if(py>=ground-32){vy=-12.2;}
}
addEventListener('pointerdown',jump);
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp')jump()});
function loop(){
  x.fillStyle='#0b1220';x.fillRect(0,0,c.width,c.height);
  x.fillStyle='#1e293b';for(let i=0;i<18;i++){x.fillRect(((i*48-f*0.6)%480+480)%480-40,120+(i%5)*38,2,2)}
  x.fillStyle='#10b981';x.fillRect(0,ground,c.width,4);
  x.fillStyle='#0f172a';x.fillRect(0,ground+4,c.width,120);
  if(state==='play'){
    f++;vy+=0.65;py+=vy;if(py>ground-30){py=ground-30;vy=0;}
    if(f%Math.max(46,78-Math.floor(sc/5))===0){const h=26+Math.random()*34;obs.push({x:c.width+20,w:22+Math.random()*14,h,ok:false});}
    spd=4.2+Math.min(4.2,sc*0.08);
    for(const o of obs){
      o.x-=spd;
      if(!o.ok&&o.x+o.w<68){o.ok=true;sc++;scEl.textContent=sc;if(sc>hi){hi=sc;hiEl.textContent='BEST '+hi;}}
      if(68+24>o.x&&68<o.x+o.w&&py+28>ground-o.h){state='over';ov.style.display='flex';ov.innerHTML='<div style="font-size:20px;font-weight:800">Game Over</div><div style="font-size:13px;color:#cbd5e1;margin-top:6px">Score '+sc+' · Best '+hi+'</div><div class="btn">Play Again</div>';}
    }
    obs=obs.filter(o=>o.x>-60);
  }
  x.fillStyle='#f43f5e';for(const o of obs){x.fillRect(o.x,ground-o.h,o.w,o.h);}
  x.fillStyle='#38bdf8';x.fillRect(68,py,28,30);
  x.fillStyle='#ffffff';x.fillRect(86,py+7,6,6);
  requestAnimationFrame(loop);
}
loop();
</script>
</body>
</html>`;

  return {
    fileName: 'PixelRunner-1.8.0-arm64.apk',
    fileSize: 38420912,
    sha256: '9c12ab77e04d981532a60b44e77d1924c8b1365f442a01d8a3f90c77b6d4112e',
    packageName: 'com.pixelarcade.runner',
    versionName: '1.8.0',
    minSdk: '26 (Android 8.0)',
    targetSdk: '35 (Android 15)',
    hasManifest: true,
    dexCount: 1,
    resourceCount: 1,
    abis: ['arm64-v8a', 'x86_64'],
    permissions: ['android.permission.INTERNET', 'android.permission.VIBRATE'],
    entryCount: sampleEntries.length,
    entries: sampleEntries,
    isValidZip: true,
    detectedEngine: 'Unity Engine',
    isGame: true,
    embeddedHtml: miniRunnerHtml,
    parsedAt: new Date().toISOString(),
  };
}
