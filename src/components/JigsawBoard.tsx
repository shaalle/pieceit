import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Crosshair, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { PIECE_MARGIN, renderPieces, type JigsawLayout } from '../lib/jigsaw';
import { loadImage } from '../lib/image';

interface Props {
  size: number;
  imageUrl: string;
  layout: JigsawLayout;
  placed: boolean[];
  tray: number[];
  boardPx: number;
  trayPx: number;
  selected: number | null;
  hintPiece: number | null;
  guide: boolean;
  solved: boolean;
  disabled: boolean;
  onSelect: (piece: number | null) => void;
  /** Returns true when the piece fits. */
  onPlace: (piece: number, cell: number) => boolean;
}

interface Drag {
  piece: number;
  pointerId: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  active: boolean;
}

const M = PIECE_MARGIN;

export default function JigsawBoard(p: Props) {
  const { size, boardPx, layout } = p;
  const cell = boardPx / size;
  const [urls, setUrls] = useState<string[] | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const trayRefs = useRef(new Map<number, HTMLButtonElement>());
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [shake, setShake] = useState<number | null>(null);
  const [justPlaced, setJustPlaced] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [focusCell, setFocusCell] = useState(0);
  const latest = useRef(p);
  latest.current = p;

  // Cut the pieces once per image/layout using canvas clipping.
  useEffect(() => {
    let cancelled = false;
    let made: string[] = [];
    setUrls(null);
    (async () => {
      const img = await loadImage(p.imageUrl);
      const cellPx = Math.min(256, Math.max(96, Math.round(img.naturalWidth / size)));
      made = await renderPieces(img, layout, cellPx);
      if (cancelled) made.forEach(URL.revokeObjectURL);
      else setUrls(made);
    })().catch((e) => console.error(e));
    return () => {
      cancelled = true;
      made.forEach(URL.revokeObjectURL);
    };
  }, [p.imageUrl, layout, size]);

  const remaining = useMemo(() => p.tray.filter((x) => !p.placed[x]), [p.tray, p.placed]);
  const slot = Math.floor(Math.max(44, Math.min(p.trayPx - 16, (boardPx - 96) / 4 - 8)));
  const perPage = Math.max(1, Math.floor((boardPx - 96) / (slot + 8)));
  const pages = Math.max(1, Math.ceil(remaining.length / perPage));
  const curPage = Math.min(page, pages - 1);
  const visible = remaining.slice(curPage * perPage, curPage * perPage + perPage);

  useEffect(() => {
    if (p.hintPiece === null) return;
    const i = remaining.indexOf(p.hintPiece);
    if (i >= 0) setPage(Math.floor(i / perPage));
  }, [p.hintPiece, remaining, perPage]);

  const cellFromPoint = (x: number, y: number) => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return -1;
    const c = Math.floor(((x - r.left) / r.width) * size);
    const rr = Math.floor(((y - r.top) / r.height) * size);
    return c < 0 || rr < 0 || c >= size || rr >= size ? -1 : rr * size + c;
  };

  const attempt = (piece: number, cellIdx: number) => {
    const ok = latest.current.onPlace(piece, cellIdx);
    if (ok) {
      setJustPlaced(piece);
      setTimeout(() => setJustPlaced((j) => (j === piece ? null : j)), 700);
    } else {
      setShake(piece);
      setTimeout(() => setShake((s) => (s === piece ? null : s)), 450);
    }
    return ok;
  };

  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      if (!d.active && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return;
      e.preventDefault();
      const nd = { ...d, x: e.clientX, y: e.clientY, active: true };
      dragRef.current = nd;
      setDrag(nd);
    };
    const up = (e: globalThis.PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      dragRef.current = null;
      setDrag(null);
      if (!d.active) return;
      suppressClick.current = true;
      const target = cellFromPoint(e.clientX, e.clientY);
      if (target >= 0) attempt(d.piece, target);
    };
    const cancel = () => {
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  const onPiecePointerDown = (e: PointerEvent<HTMLButtonElement>, piece: number) => {
    if (p.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    dragRef.current = { piece, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, active: false };
    suppressClick.current = false;
  };

  const onPieceClick = (piece: number) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    const next = p.selected === piece ? null : piece;
    p.onSelect(next);
    if (next !== null) {
      // Move keyboard focus to the board so the piece can be placed with arrows + Enter.
      requestAnimationFrame(() => {
        if (document.activeElement && (document.activeElement as HTMLElement).dataset.piece !== undefined && (document.activeElement as HTMLElement).matches(':focus-visible')) {
          const first = p.placed.findIndex((x) => !x);
          const target = p.placed[focusCell] ? first : focusCell;
          setFocusCell(target);
          cellRefs.current[target]?.focus();
        }
      });
    }
  };

  const onCellClick = (c: number) => {
    if (p.selected === null || p.disabled) return;
    const piece = p.selected;
    const ok = attempt(piece, c);
    if (ok) {
      p.onSelect(null);
      if (cellRefs.current[c] === document.activeElement) {
        requestAnimationFrame(() => {
          const nextPiece = remaining.find((x) => x !== piece);
          if (nextPiece !== undefined) trayRefs.current.get(nextPiece)?.focus();
        });
      }
    }
  };

  const onCellKey = (e: KeyboardEvent<HTMLButtonElement>, c: number) => {
    const r = Math.floor(c / size);
    const col = c % size;
    let n = -1;
    if (e.key === 'ArrowLeft' && col > 0) n = c - 1;
    if (e.key === 'ArrowRight' && col < size - 1) n = c + 1;
    if (e.key === 'ArrowUp' && r > 0) n = c - size;
    if (e.key === 'ArrowDown' && r < size - 1) n = c + size;
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      e.stopPropagation();
      if (n >= 0) {
        setFocusCell(n);
        cellRefs.current[n]?.focus();
      }
    }
    if (e.key === 'Escape' && p.selected !== null) {
      e.stopPropagation();
      const sel = p.selected;
      p.onSelect(null);
      trayRefs.current.get(sel)?.focus();
    }
  };

  const pieceBox = cell * (1 + 2 * M);
  const hintCell = p.hintPiece;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={boardRef}
        role="group"
        aria-label={`Jigsaw board, ${size} by ${size}. ${p.selected !== null ? 'A piece is selected: choose a spot.' : 'Select a piece from the tray first.'}`}
        className={`relative touch-none select-none ${p.solved ? '' : 'rounded-xl bg-zinc-200/70 ring-1 ring-black/5 dark:bg-white/5 dark:ring-white/10'}`}
        style={{ width: boardPx, height: boardPx }}
      >
        {p.guide && !p.solved && (
          <img src={p.imageUrl} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full rounded-xl object-cover opacity-20 grayscale-[30%]" />
        )}
        {!p.solved && (
          <div
            className="pointer-events-none absolute inset-0 rounded-xl"
            style={{
              backgroundImage: 'linear-gradient(to right, rgba(124,58,237,.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,58,237,.18) 1px, transparent 1px)',
              backgroundSize: `${cell}px ${cell}px`,
            }}
            aria-hidden
          />
        )}

        {/* Drop/tap targets */}
        {Array.from({ length: size * size }, (_, c) =>
          p.placed[c] ? null : (
            <button
              key={c}
              ref={(el) => {
                cellRefs.current[c] = el;
              }}
              type="button"
              tabIndex={p.selected !== null && c === focusCell ? 0 : -1}
              aria-label={`Spot row ${Math.floor(c / size) + 1} column ${(c % size) + 1}`}
              className={`absolute rounded-md outline-none focus-visible:ring-4 focus-visible:ring-brand focus-visible:ring-inset ${
                p.selected !== null ? 'hover:bg-brand/15' : ''
              }`}
              style={{ left: (c % size) * cell, top: Math.floor(c / size) * cell, width: cell, height: cell, cursor: p.selected !== null ? 'pointer' : 'default' }}
              onClick={() => onCellClick(c)}
              onFocus={() => setFocusCell(c)}
              onKeyDown={(e) => onCellKey(e, c)}
            />
          ),
        )}

        {/* Placed pieces */}
        {urls &&
          p.placed.map((isPlaced, piece) =>
            isPlaced ? (
              <motion.img
                key={piece}
                src={urls[piece]}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none"
                style={{
                  left: ((piece % size) - M) * cell,
                  top: (Math.floor(piece / size) - M) * cell,
                  width: pieceBox,
                  height: pieceBox,
                  filter: justPlaced === piece ? 'drop-shadow(0 0 10px rgba(34,197,94,.9))' : 'drop-shadow(0 1px 1px rgba(0,0,0,.25))',
                }}
                initial={justPlaced === piece ? { scale: 1.12 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              />
            ) : null,
          )}

        {hintCell !== null && !p.placed[hintCell] && (
          <motion.div
            className="pointer-events-none absolute grid place-items-center rounded-lg bg-accent/25 outline-dashed outline-4 -outline-offset-4 outline-accent"
            style={{ left: (hintCell % size) * cell, top: Math.floor(hintCell / size) * cell, width: cell, height: cell }}
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
            aria-hidden
          >
            <Crosshair className="text-accent" style={{ width: cell * 0.35, height: cell * 0.35 }} strokeWidth={3} />
          </motion.div>
        )}

        <AnimatePresence>
          {p.solved && (
            <motion.img
              src={p.imageUrl}
              alt="The completed picture"
              className="absolute inset-0 size-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            />
          )}
        </AnimatePresence>

        {!urls && (
          <div className="absolute inset-0 grid place-items-center">
            <span className="card inline-flex items-center gap-2 px-4 py-2 font-semibold">
              <Loader2 className="size-5 animate-spin text-brand" aria-hidden /> Cutting pieces…
            </span>
          </div>
        )}
      </div>

      {/* Tray */}
      {!p.solved && (
        <div className="flex items-center gap-2" style={{ width: boardPx, height: p.trayPx }} aria-label="Piece tray" role="group">
          <button className="icon-btn size-10 shrink-0" onClick={() => setPage(Math.max(0, curPage - 1))} disabled={curPage === 0} aria-label="Previous pieces">
            <ChevronLeft className="size-5" />
          </button>
          <ul className="flex h-full flex-1 touch-none items-center justify-center gap-2 overflow-hidden rounded-2xl bg-lavender/70 px-2 dark:bg-violet-500/10">
            {urls &&
              visible.map((piece) => {
                const sel = p.selected === piece;
                const hint = p.hintPiece === piece;
                const dragging = drag?.active && drag.piece === piece;
                return (
                  <li key={piece} className="shrink-0">
                    <motion.button
                      ref={(el) => {
                        if (el) trayRefs.current.set(piece, el);
                        else trayRefs.current.delete(piece);
                      }}
                      data-piece={piece}
                      type="button"
                      aria-pressed={sel}
                      aria-label={`Puzzle piece ${remaining.indexOf(piece) + 1} of ${remaining.length}${sel ? ', selected' : ''}${hint ? ', hinted' : ''}`}
                      className={`relative grid touch-none place-items-center rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-brand ${
                        sel ? 'bg-white ring-4 ring-brand dark:bg-night-card dark:ring-violet-400' : hint ? 'animate-pulse-ring bg-white ring-4 ring-accent dark:bg-night-card' : 'hover:bg-white/70 dark:hover:bg-white/5'
                      } ${shake === piece ? 'animate-wiggle' : ''}`}
                      style={{ width: slot, height: slot, opacity: dragging ? 0.25 : 1, cursor: 'grab' }}
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: sel ? 1.06 : 1, opacity: dragging ? 0.25 : 1 }}
                      onPointerDown={(e) => onPiecePointerDown(e, piece)}
                      onClick={() => onPieceClick(piece)}
                    >
                      <img src={urls[piece]} alt="" draggable={false} className="pointer-events-none size-full object-contain drop-shadow-md" />
                    </motion.button>
                  </li>
                );
              })}
          </ul>
          <button className="icon-btn size-10 shrink-0" onClick={() => setPage(Math.min(pages - 1, curPage + 1))} disabled={curPage >= pages - 1} aria-label="More pieces">
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
      {!p.solved && (
        <p className="text-muted-c -mt-1 text-xs font-semibold tabular-nums" aria-live="polite">
          {remaining.length} pieces left · page {curPage + 1}/{pages}
        </p>
      )}

      {/* Floating dragged piece */}
      {drag?.active && urls && (
        <img
          src={urls[drag.piece]}
          alt=""
          className="pointer-events-none fixed z-50 max-w-none drop-shadow-2xl"
          style={{ width: pieceBox, height: pieceBox, left: drag.x - pieceBox / 2, top: drag.y - pieceBox / 2, transform: 'scale(1.05) rotate(2deg)' }}
        />
      )}
    </div>
  );
}
