import React, { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Trash2, Undo2 } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

const PALETTE = ['#F8FAFC', '#38BDF8', '#34D399', '#FBBF24', '#FB7185', '#A78BFA', '#0F172A'];

export const SketchPadApp: React.FC = () => {
  const { notify } = useOS();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState('#38BDF8');
  const [brushSize, setBrushSize] = useState(5);
  const [isEraser, setIsEraser] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHistory([canvas.toDataURL()]);
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    ctx.strokeStyle = isEraser ? '#0F172A' : color;
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (canvasRef.current) {
      setHistory((prev) => [...prev.slice(-14), canvasRef.current!.toDataURL()]);
    }
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const next = history.slice(0, -1);
    const dataUrl = next[next.length - 1];
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
    setHistory(next);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHistory([canvas.toDataURL()]);
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `windroid-sketch-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    notify('Sketch exported', 'PNG saved to your browser downloads.', 'success');
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2">
        <div className="flex items-center gap-1.5">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setColor(c);
                setIsEraser(false);
              }}
              className={`h-5 w-5 rounded-full border border-white/20 ${
                !isEraser && color === c ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900' : ''
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="range"
            min={2}
            max={24}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-16 accent-emerald-500"
            title="Brush size"
          />
          <button
            type="button"
            onClick={() => setIsEraser((v) => !v)}
            title="Eraser"
            className={`rounded-md p-1.5 ${isEraser ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-white/10'}`}
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            title="Undo"
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            title="Clear canvas"
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Download PNG"
            className="rounded-md p-1.5 text-emerald-400 hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-2 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={900}
          height={900}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          className="h-full w-full rounded-xl border border-slate-800 touch-none cursor-crosshair object-contain"
        />
      </div>
    </div>
  );
};
