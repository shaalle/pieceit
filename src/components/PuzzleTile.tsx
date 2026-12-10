import { AnimatePresence, motion } from 'motion/react';
import { Check, Crosshair, Hand, Lightbulb } from 'lucide-react';
import { forwardRef, memo, type KeyboardEvent, type PointerEvent } from 'react';

export interface PuzzleTileProps {
  id: number;
  pos: number;
  size: number;
  cell: number;
  imageUrl: string;
  x: number;
  y: number;
  dragging: boolean;
  selected: boolean;
  hintFrom: boolean;
  hintTo: boolean;
  dropTarget: boolean;
  flash: boolean;
  shake: boolean;
  solved: boolean;
  showNumbers: boolean;
  focusable: boolean;
  disabled: boolean;
  onClick: (pos: number) => void;
  onPointerDown: (e: PointerEvent<HTMLButtonElement>, id: number, pos: number) => void;
  onFocus: (pos: number) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

const PuzzleTile = memo(
  forwardRef<HTMLButtonElement, PuzzleTileProps>(function PuzzleTile(p, ref) {
    const { id, size, cell } = p;
    const homeRow = Math.floor(id / size);
    const homeCol = id % size;
    const row = Math.floor(p.pos / size);
    const col = p.pos % size;
    const correct = id === p.pos;
    const gap = p.solved ? 0 : Math.max(1, Math.min(4, cell * 0.03));
    const radius = p.solved ? 0 : Math.min(16, cell * 0.12);
    const lift = p.dragging || p.selected;
    const badge = Math.max(16, Math.min(26, cell * 0.22));

    return (
      <motion.button
        ref={ref}
        type="button"
        data-pos={p.pos}
        tabIndex={p.focusable ? 0 : -1}
        disabled={p.disabled}
        aria-pressed={p.selected}
        aria-label={`Tile ${id + 1}, row ${row + 1} column ${col + 1}${correct ? ', in the right place' : ''}${p.selected ? ', selected' : ''}${
          p.hintFrom ? ', hint: move this tile' : ''
        }${p.hintTo ? ', hint: destination' : ''}`}
        className="absolute top-0 left-0 touch-none outline-none select-none focus-visible:z-30 [&:focus-visible>span]:ring-4 [&:focus-visible>span]:ring-brand dark:[&:focus-visible>span]:ring-violet-400"
        style={{ width: cell, height: cell, padding: gap, zIndex: p.dragging ? 40 : lift ? 20 : p.hintFrom ? 15 : 1, cursor: p.disabled ? 'default' : p.dragging ? 'grabbing' : 'grab' }}
        initial={false}
        animate={{ x: p.x, y: p.y, scale: p.dragging ? 1.07 : p.selected ? 1.04 : 1, rotate: p.dragging ? 2 : 0 }}
        transition={p.dragging ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 }}
        onClick={() => p.onClick(p.pos)}
        onPointerDown={(e) => p.onPointerDown(e, id, p.pos)}
        onFocus={() => p.onFocus(p.pos)}
        onKeyDown={p.onKeyDown}
      >
        <span
          className={`relative block size-full overflow-hidden transition-[border-radius,box-shadow] duration-300 ${p.shake ? 'animate-wiggle' : ''} ${
            p.selected
              ? 'outline-4 -outline-offset-4 outline-brand dark:outline-violet-400'
              : p.dropTarget
                ? 'outline-4 -outline-offset-4 outline-accent'
                : p.hintFrom
                  ? 'animate-pulse-ring outline-4 -outline-offset-4 outline-accent'
                  : ''
          } ${p.hintTo && !p.selected ? 'outline-dashed outline-4 -outline-offset-4 outline-accent' : ''}`}
          style={{
            borderRadius: radius,
            backgroundImage: `url(${p.imageUrl})`,
            backgroundSize: `${size * 100}% ${size * 100}%`,
            backgroundPosition: size > 1 ? `${(homeCol / (size - 1)) * 100}% ${(homeRow / (size - 1)) * 100}%` : '0 0',
            boxShadow: p.solved ? 'none' : lift ? '0 14px 28px -8px rgba(0,0,0,.45)' : '0 1px 3px rgba(0,0,0,.18), inset 0 0 0 1px rgba(255,255,255,.18)',
          }}
        >
          {p.showNumbers && !p.solved && (
            <span
              className="absolute top-1 left-1 grid place-items-center rounded-lg bg-black/60 px-1 font-bold text-white tabular-nums"
              style={{ minWidth: badge, height: badge, fontSize: badge * 0.55 }}
              aria-hidden
            >
              {id + 1}
            </span>
          )}
          {p.showNumbers && correct && !p.solved && (
            <span className="absolute right-1 bottom-1 grid place-items-center rounded-full bg-success-700 text-white" style={{ width: badge, height: badge }} aria-hidden>
              <Check style={{ width: badge * 0.65, height: badge * 0.65 }} strokeWidth={3} />
            </span>
          )}
          {p.selected && (
            <span className="absolute top-1 right-1 grid place-items-center rounded-full bg-brand text-white shadow" style={{ width: badge, height: badge }} aria-hidden>
              <Hand style={{ width: badge * 0.6, height: badge * 0.6 }} />
            </span>
          )}
          {p.hintFrom && !p.selected && (
            <span className="absolute top-1 right-1 grid place-items-center rounded-full bg-accent text-ink shadow" style={{ width: badge, height: badge }} aria-hidden>
              <Lightbulb style={{ width: badge * 0.6, height: badge * 0.6 }} />
            </span>
          )}
          {p.hintTo && (
            <span className="absolute inset-0 grid place-items-center bg-accent/25" aria-hidden>
              <span className="grid place-items-center rounded-full bg-accent text-ink shadow" style={{ width: badge * 1.4, height: badge * 1.4 }}>
                <Crosshair style={{ width: badge * 0.9, height: badge * 0.9 }} />
              </span>
            </span>
          )}
          <AnimatePresence>
            {p.flash && (
              <motion.span
                className="absolute inset-0 grid place-items-center bg-success/30"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                aria-hidden
              >
                <motion.span
                  className="grid place-items-center rounded-full bg-success-700 text-white shadow-lg"
                  style={{ width: badge * 1.5, height: badge * 1.5 }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                >
                  <Check style={{ width: badge, height: badge }} strokeWidth={3} />
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </motion.button>
    );
  }),
);

export default PuzzleTile;
