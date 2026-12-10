import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { emptyTileId, rowCol, type Direction } from '../lib/puzzle';
import PuzzleTile from './PuzzleTile';

export interface BoardHint {
  from: number;
  to: number;
}

interface Props {
  mode: 'swap' | 'sliding';
  size: number;
  board: number[];
  imageUrl: string;
  boardPx: number;
  selected: number | null;
  hint: BoardHint | null;
  showNumbers: boolean;
  solved: boolean;
  disabled: boolean;
  flash: number[];
  shake: number | null;
  onActivate: (pos: number) => void;
  onSwap: (a: number, b: number) => void;
  onSwipe: (dir: Direction) => void;
}

interface Drag {
  id: number;
  pos: number;
  pointerId: number;
  x0: number;
  y0: number;
  dx: number;
  dy: number;
  active: boolean;
}

const DRAG_THRESHOLD = 6;
const SWIPE_THRESHOLD = 22;

/** Board for swap and sliding modes. Tiles keep a stable identity so moves animate. */
export default function PuzzleBoard(p: Props) {
  const { size, board, boardPx } = p;
  const cell = boardPx / size;
  const boardRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef(new Map<number, HTMLButtonElement>());
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [focusPos, setFocusPos] = useState(0);
  const empty = p.mode === 'sliding' ? emptyTileId(size) : -1;

  const posOf = useMemo(() => {
    const a = new Array<number>(board.length);
    board.forEach((id, pos) => (a[id] = pos));
    return a;
  }, [board]);

  // Keep latest callbacks/props in a ref so tile handlers can stay referentially stable.
  const latest = useRef(p);
  latest.current = p;

  const cellFromPoint = (clientX: number, clientY: number) => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return -1;
    const c = Math.floor(((clientX - r.left) / r.width) * size);
    const rr = Math.floor(((clientY - r.top) / r.height) * size);
    if (c < 0 || rr < 0 || c >= size || rr >= size) return -1;
    return rr * size + c;
  };

  const onTilePointerDown = useCallback((e: PointerEvent<HTMLButtonElement>, id: number, pos: number) => {
    if (latest.current.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: Drag = { id, pos, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, active: false };
    dragRef.current = d;
    suppressClick.current = false;
  }, []);

  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (latest.current.mode === 'sliding') return; // sliding uses swipe, resolved on release
      if (!d.active && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      e.preventDefault();
      const nd = { ...d, dx, dy, active: true };
      dragRef.current = nd;
      setDrag(nd);
    };
    const up = (e: globalThis.PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      dragRef.current = null;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (latest.current.mode === 'sliding') {
        if (Math.hypot(dx, dy) >= SWIPE_THRESHOLD) {
          suppressClick.current = true;
          const dir: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          latest.current.onSwipe(dir);
        }
        return;
      }
      if (d.active) {
        suppressClick.current = true;
        setDrag(null);
        const target = cellFromPoint(e.clientX, e.clientY);
        if (target >= 0 && target !== d.pos) latest.current.onSwap(d.pos, target);
      }
    };
    const cancel = (e: globalThis.PointerEvent) => {
      if (dragRef.current?.pointerId === e.pointerId) {
        dragRef.current = null;
        setDrag(null);
      }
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

  const onTileClick = useCallback((pos: number) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    latest.current.onActivate(pos);
  }, []);

  const onTileFocus = useCallback((pos: number) => setFocusPos(pos), []);

  const focusAt = (pos: number) => {
    setFocusPos(pos);
    const id = latest.current.board[pos];
    tileRefs.current.get(id)?.focus();
  };

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      if (latest.current.mode !== 'swap') return; // sliding arrows are handled at the game level
      const pos = Number(e.currentTarget.dataset.pos);
      const { row, col } = rowCol(pos, size);
      let next = -1;
      if (e.key === 'ArrowLeft' && col > 0) next = pos - 1;
      else if (e.key === 'ArrowRight' && col < size - 1) next = pos + 1;
      else if (e.key === 'ArrowUp' && row > 0) next = pos - size;
      else if (e.key === 'ArrowDown' && row < size - 1) next = pos + size;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = size * size - 1;
      if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        e.stopPropagation();
        if (next >= 0) focusAt(next);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size],
  );

  // Keep the roving focus target valid in sliding mode (the gap is not focusable).
  const emptyPos = p.mode === 'sliding' ? posOf[empty] : -1;
  const effectiveFocus = focusPos === emptyPos ? (emptyPos === 0 ? 1 : 0) : focusPos;
  const dropTarget = drag?.active ? cellFromPointSafe() : -1;
  function cellFromPointSafe() {
    if (!drag) return -1;
    const { row, col } = rowCol(drag.pos, size);
    const cx = (col + 0.5) * cell + drag.dx;
    const cy = (row + 0.5) * cell + drag.dy;
    const c = Math.floor(cx / cell);
    const r = Math.floor(cy / cell);
    if (c < 0 || r < 0 || c >= size || r >= size) return -1;
    const t = r * size + c;
    return t === drag.pos ? -1 : t;
  }

  const hintArrow = (() => {
    if (p.mode !== 'sliding' || !p.hint) return null;
    const a = rowCol(p.hint.from, size);
    const b = rowCol(p.hint.to, size);
    if (b.col < a.col) return ArrowLeft;
    if (b.col > a.col) return ArrowRight;
    if (b.row < a.row) return ArrowUp;
    return ArrowDown;
  })();

  return (
    <div
      ref={boardRef}
      role="group"
      aria-label={`${p.mode === 'swap' ? 'Swap' : 'Sliding'} puzzle board, ${size} by ${size}`}
      className={`relative touch-none overscroll-contain select-none ${p.solved ? '' : 'rounded-2xl bg-zinc-200/70 dark:bg-white/5'}`}
      style={{ width: boardPx, height: boardPx }}
    >
      {p.mode === 'sliding' && !p.solved && emptyPos >= 0 && (
        <div
          className="absolute rounded-2xl border-2 border-dashed border-zinc-300 dark:border-white/10"
          style={{ width: cell - 6, height: cell - 6, left: (emptyPos % size) * cell + 3, top: Math.floor(emptyPos / size) * cell + 3 }}
          aria-hidden
        >
          {hintArrow && p.hint && (
            <motion.span
              className="grid size-full place-items-center text-accent"
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
            >
              {(() => {
                const A = hintArrow;
                return <A style={{ width: cell * 0.4, height: cell * 0.4 }} strokeWidth={3} />;
              })()}
            </motion.span>
          )}
        </div>
      )}

      {board.map((_, id) => {
        if (id === empty) return null;
        const pos = posOf[id];
        const { row, col } = rowCol(pos, size);
        const isDragging = drag?.active && drag.id === id;
        return (
          <PuzzleTile
            key={id}
            ref={(el) => {
              if (el) tileRefs.current.set(id, el);
              else tileRefs.current.delete(id);
            }}
            id={id}
            pos={pos}
            size={size}
            cell={cell}
            imageUrl={p.imageUrl}
            x={col * cell + (isDragging ? drag!.dx : 0)}
            y={row * cell + (isDragging ? drag!.dy : 0)}
            dragging={!!isDragging}
            selected={p.selected === pos}
            hintFrom={p.hint?.from === pos}
            hintTo={p.mode === 'swap' && p.hint?.to === pos}
            dropTarget={dropTarget === pos}
            flash={p.flash.includes(id)}
            shake={p.shake === pos}
            solved={p.solved}
            showNumbers={p.showNumbers}
            focusable={pos === effectiveFocus}
            disabled={p.disabled}
            onClick={onTileClick}
            onPointerDown={onTilePointerDown}
            onFocus={onTileFocus}
            onKeyDown={onKeyDown}
          />
        );
      })}

      {/* Sliding: the missing tile returns when solved */}
      <AnimatePresence>
        {p.mode === 'sliding' && p.solved && (
          <motion.div
            className="absolute"
            style={{
              width: cell,
              height: cell,
              left: (size - 1) * cell,
              top: (size - 1) * cell,
              backgroundImage: `url(${p.imageUrl})`,
              backgroundSize: `${size * 100}% ${size * 100}%`,
              backgroundPosition: '100% 100%',
            }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.15 }}
            aria-hidden
          />
        )}
      </AnimatePresence>
    </div>
  );
}
