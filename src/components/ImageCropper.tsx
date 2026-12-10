import { Check, Move, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import { canvasToBlob, cropToSquare, loadImage, MIN_DIMENSION } from '../lib/image';

interface Props {
  src: string;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
}

const MAX_ZOOM = 4;

/** Pan (drag / arrows), zoom (wheel / pinch / slider / +−) and rotate an image into a square crop. */
export default function ImageCropper({ src, onCancel, onDone }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wrapRef, { width }] = useElementSize<HTMLDivElement>();
  const vp = Math.min(width, 460);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 }); // image top-left, relative to viewport, in display px
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadImage(src)
      .then((i) => {
        if (cancelled) return;
        if (Math.min(i.naturalWidth, i.naturalHeight) < MIN_DIMENSION) setError(`That image is quite small — please use one at least ${MIN_DIMENSION}×${MIN_DIMENSION} pixels.`);
        else setImg(i);
      })
      .catch(() => !cancelled && setError('We couldn’t read that image. It may be damaged or in an unsupported format.'));
    return () => {
      cancelled = true;
    };
  }, [src]);

  const base = img && vp ? vp / Math.min(img.naturalWidth, img.naturalHeight) : 1;
  const scale = base * zoom;
  const dispW = img ? img.naturalWidth * scale : 0;
  const dispH = img ? img.naturalHeight * scale : 0;

  const clamp = useCallback(
    (o: { x: number; y: number }, w = dispW, h = dispH) => ({
      x: Math.min(0, Math.max(vp - w, o.x)),
      y: Math.min(0, Math.max(vp - h, o.y)),
    }),
    [vp, dispW, dispH],
  );

  // Center the image whenever it (or the viewport) changes.
  useEffect(() => {
    if (!img || !vp) return;
    setZoom(1);
    const s = vp / Math.min(img.naturalWidth, img.naturalHeight);
    setOff({ x: (vp - img.naturalWidth * s) / 2, y: (vp - img.naturalHeight * s) / 2 });
  }, [img, vp]);

  const zoomTo = (z: number, cx = vp / 2, cy = vp / 2) => {
    if (!img) return;
    const nz = Math.min(MAX_ZOOM, Math.max(1, z));
    const ns = base * nz;
    const k = ns / scale;
    const nx = cx - (cx - off.x) * k;
    const ny = cy - (cy - off.y) * k;
    setZoom(nz);
    setOff(clamp({ x: nx, y: ny }, img.naturalWidth * ns, img.naturalHeight * ns));
  };

  const rotate = async () => {
    if (!img) return;
    const c = document.createElement('canvas');
    c.width = img.naturalHeight;
    c.height = img.naturalWidth;
    const ctx = c.getContext('2d')!;
    ctx.translate(c.width, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(c, 'image/jpeg', 0.95);
    setImg(await loadImage(URL.createObjectURL(blob)));
  };

  const finish = async () => {
    if (!img) return;
    setBusy(true);
    try {
      const blob = await cropToSquare(img, { x: -off.x / scale, y: -off.y / scale, size: vp / scale });
      onDone(blob);
    } catch {
      setError('Something went wrong while cropping. Please try another image.');
      setBusy(false);
    }
  };

  if (error)
    return (
      <div className="card mx-auto max-w-md p-6 text-center">
        <p role="alert" className="mb-4 font-semibold text-red-700 dark:text-red-300">
          {error}
        </p>
        <button className="btn-secondary" onClick={onCancel}>
          Choose another image
        </button>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-4">
      <div ref={wrapRef} className="w-full">
        <div
          role="application"
          aria-label="Crop area. Drag or use arrow keys to move the photo, plus and minus to zoom."
          tabIndex={0}
          className="checker relative mx-auto cursor-grab touch-none overflow-hidden rounded-3xl bg-zinc-200 shadow-lift select-none active:cursor-grabbing dark:bg-zinc-800"
          style={{ width: vp, height: vp }}
          onWheel={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top);
          }}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 40 : 12;
            const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
            if (moves[e.key]) {
              e.preventDefault();
              setOff((o) => clamp({ x: o.x + moves[e.key][0], y: o.y + moves[e.key][1] }));
            } else if (e.key === '+' || e.key === '=') zoomTo(zoom + 0.2);
            else if (e.key === '-') zoomTo(zoom - 0.2);
            else if (e.key === 'Enter') void finish();
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (pointers.current.size === 2) {
              const [a, b] = [...pointers.current.values()];
              pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
            }
          }}
          onPointerMove={(e) => {
            const prev = pointers.current.get(e.pointerId);
            if (!prev) return;
            const cur = { x: e.clientX, y: e.clientY };
            pointers.current.set(e.pointerId, cur);
            if (pointers.current.size === 2 && pinch.current) {
              const [a, b] = [...pointers.current.values()];
              const r = e.currentTarget.getBoundingClientRect();
              zoomTo((pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
            } else if (pointers.current.size === 1) {
              setOff((o) => clamp({ x: o.x + cur.x - prev.x, y: o.y + cur.y - prev.y }));
            }
          }}
          onPointerUp={(e) => {
            pointers.current.delete(e.pointerId);
            if (pointers.current.size < 2) pinch.current = null;
          }}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        >
          {img && (
            <img
              src={img.src}
              alt="Photo being cropped"
              draggable={false}
              className="pointer-events-none absolute top-0 left-0 max-w-none"
              style={{ width: dispW, height: dispH, transform: `translate(${off.x}px, ${off.y}px)` }}
            />
          )}
          {/* rule-of-thirds guide */}
          <div
            className="pointer-events-none absolute inset-0 rounded-3xl ring-4 ring-white/70 ring-inset"
            style={{
              backgroundImage: 'linear-gradient(to right, rgba(255,255,255,.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.45) 1px, transparent 1px)',
              backgroundSize: '33.333% 33.333%',
            }}
            aria-hidden
          />
          <span className="pointer-events-none absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
            <Move className="size-3.5" aria-hidden /> Drag to reposition
          </span>
        </div>
      </div>

      <div className="flex w-full items-center gap-3">
        <button className="icon-btn" onClick={() => zoomTo(zoom - 0.25)} aria-label="Zoom out">
          <ZoomOut className="size-5" />
        </button>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => zoomTo(parseFloat(e.target.value))}
          className="h-2 flex-1 cursor-pointer accent-brand"
          aria-label="Zoom"
        />
        <button className="icon-btn" onClick={() => zoomTo(zoom + 0.25)} aria-label="Zoom in">
          <ZoomIn className="size-5" />
        </button>
        <button className="icon-btn" onClick={rotate} aria-label="Rotate 90 degrees">
          <RotateCw className="size-5" />
        </button>
      </div>

      <div className="flex w-full gap-3">
        <button className="btn-ghost flex-1" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn-primary flex-[2]" onClick={finish} disabled={!img || busy}>
          <Check className="size-5" aria-hidden /> {busy ? 'Cropping…' : 'Use this crop'}
        </button>
      </div>
    </div>
  );
}
