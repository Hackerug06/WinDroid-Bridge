import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, VideoOff } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

const FILTERS = [
  { id: 'normal', label: 'Normal', css: 'none' },
  { id: 'mono', label: 'Mono', css: 'grayscale(100%) contrast(1.1)' },
  { id: 'warm', label: 'Warm', css: 'sepia(35%) saturate(1.2)' },
  { id: 'cool', label: 'Cool', css: 'hue-rotate(15deg) saturate(1.1)' },
];

export const CameraApp: React.FC = () => {
  const { notify } = useOS();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [filterId, setFilterId] = useState('normal');
  const [photo, setPhoto] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  const activeFilter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];

  useEffect(() => {
    let mounted = true;
    let stream: MediaStream | null = null;

    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (!mounted) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          setStreamActive(true);
        }
      })
      .catch(() => {
        setStreamActive(false);
      });

    return () => {
      mounted = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const capture = () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 140);

    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.filter = activeFilter.css;

    if (streamActive && videoRef.current) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, '#1E3A5F');
      grad.addColorStop(1, '#0F766E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.filter = 'none';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '600 24px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WinDroid Virtual Camera Snapshot', canvas.width / 2, canvas.height / 2);
      ctx.font = '400 15px Plus Jakarta Sans, sans-serif';
      ctx.fillStyle = 'rgba(226,232,240,0.75)';
      ctx.fillText(new Date().toLocaleString(), canvas.width / 2, canvas.height / 2 + 32);
    }
    setPhoto(canvas.toDataURL('image/png'));
    notify('Photo captured', 'Snapshot saved to gallery preview.', 'success');
  };

  return (
    <div className="flex h-full flex-col bg-black text-white">
      <div className="relative flex-1 min-h-0 overflow-hidden bg-slate-950 flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover ${streamActive ? 'block' : 'hidden'}`}
          style={{ filter: activeFilter.css }}
        />

        {!streamActive && (
          <div
            className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/60"
            style={{ filter: activeFilter.css }}
          >
            <VideoOff className="h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-200">
              No webcam access detected
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              Grant camera permission to use live video, or tap the shutter to capture a virtual studio frame.
            </p>
          </div>
        )}

        {flash && <div className="absolute inset-0 bg-white/80 pointer-events-none" />}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-center gap-2 bg-black/90 px-4 py-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterId(f.id)}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              filterId === f.id
                ? 'bg-white text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-around bg-black px-6 py-4">
        <div className="h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-slate-900 flex items-center justify-center">
          {photo ? (
            <img src={photo} alt="Last snapshot" className="h-full w-full object-cover" />
          ) : (
            <Camera className="h-4 w-4 text-slate-500" />
          )}
        </div>

        <button
          type="button"
          onClick={capture}
          aria-label="Take photo"
          className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/80 p-1 transition-transform active:scale-95"
        >
          <span className="h-full w-full rounded-full bg-white" />
        </button>

        {photo ? (
          <a
            href={photo}
            download={`windroid-photo-${Date.now()}.png`}
            title="Download photo"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10"
          >
            <Download className="h-4 w-4" />
          </a>
        ) : (
          <div className="h-11 w-11" />
        )}
      </div>
    </div>
  );
};
