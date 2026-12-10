/**
 * Jigsaw piece geometry. Every internal edge is generated once, in board
 * coordinates (1 unit = 1 cell), and shared by both neighbouring pieces —
 * one traverses it forwards, the other backwards — so shapes always interlock.
 */
import { mulberry32, shuffleArray, type Rng } from './puzzle';

export interface EdgeShape {
  /** +1 bulges toward +y (horizontal edge) / +x (vertical edge), −1 the other way. */
  dir: 1 | -1;
  /** Jitter values a..e that make each tab unique. */
  j: [number, number, number, number, number];
}

export interface JigsawLayout {
  size: number;
  seed: number;
  /** h[r][c]: edge between row r and r+1 at column c (r in 0..size-2). */
  h: EdgeShape[][];
  /** v[r][c]: edge between column c and c+1 at row r (c in 0..size-2). */
  v: EdgeShape[][];
}

/** How far a tab can stick out, as a fraction of the cell. Piece images include this margin. */
export const PIECE_MARGIN = 0.36;
const TAB = 0.1;
const JITTER = 0.04;

function randomEdge(rng: Rng): EdgeShape {
  const j = () => (rng() * 2 - 1) * JITTER;
  return { dir: rng() < 0.5 ? 1 : -1, j: [j(), j(), j(), j(), j()] };
}

export function createJigsawLayout(size: number, seed = Math.floor(Math.random() * 2 ** 31)): JigsawLayout {
  const rng = mulberry32(seed);
  const h = Array.from({ length: size - 1 }, () => Array.from({ length: size }, () => randomEdge(rng)));
  const v = Array.from({ length: size }, () => Array.from({ length: size - 1 }, () => randomEdge(rng)));
  return { size, seed, h, v };
}

/** Side types for a piece: 0 flat, 1 tab out, −1 blank (hole). */
export function pieceSides(layout: JigsawLayout, piece: number) {
  const { size, h, v } = layout;
  const r = Math.floor(piece / size);
  const c = piece % size;
  return {
    top: r === 0 ? 0 : -h[r - 1][c].dir,
    bottom: r === size - 1 ? 0 : h[r][c].dir,
    left: c === 0 ? 0 : -v[r][c - 1].dir,
    right: c === size - 1 ? 0 : v[r][c].dir,
  };
}

type Pt = [number, number];
type Seg = [Pt, Pt, Pt]; // cubic: c1, c2, end

/** Points of an edge in its own frame: x along (0→1), y perpendicular. */
function edgeLocal(shape: EdgeShape): Seg[] {
  const [a, b, c, d, e] = shape.j;
  const t = TAB;
  const s = shape.dir;
  const p = (x: number, y: number): Pt => [x, y * s];
  return [
    [p(0.2, a), p(0.5 + b + d, -t + c), p(0.5 - t + b, t + c)],
    [p(0.5 - 2 * t + b - d, 3 * t + c), p(0.5 + 2 * t + b - d, 3 * t + c), p(0.5 + t + b, t + c)],
    [p(0.5 + b + d, -t + c), p(0.8, e), p(1, 0)],
  ];
}

/** Edge as absolute segments from start to end point. */
function edgeAbs(shape: EdgeShape | null, x0: number, y0: number, horizontal: boolean): { start: Pt; segs: Seg[] } {
  const map = ([x, y]: Pt): Pt => (horizontal ? [x0 + x, y0 + y] : [x0 + y, y0 + x]);
  if (!shape) {
    const end = map([1, 0]);
    return { start: map([0, 0]), segs: [[map([1 / 3, 0]), map([2 / 3, 0]), end]] };
  }
  return { start: map([0, 0]), segs: edgeLocal(shape).map((s) => s.map(map) as Seg) };
}

function reverse(edge: { start: Pt; segs: Seg[] }): Seg[] {
  const pts: Pt[] = [edge.start];
  edge.segs.forEach((s) => pts.push(...s));
  pts.reverse();
  const out: Seg[] = [];
  for (let i = 1; i < pts.length; i += 3) out.push([pts[i], pts[i + 1], pts[i + 2]]);
  return out;
}

const f = (n: number) => +n.toFixed(4);

/** Closed SVG path for a piece, in absolute board units. */
export function piecePath(layout: JigsawLayout, piece: number): string {
  const { size, h, v } = layout;
  const r = Math.floor(piece / size);
  const c = piece % size;
  const top = edgeAbs(r > 0 ? h[r - 1][c] : null, c, r, true);
  const right = edgeAbs(c < size - 1 ? v[r][c] : null, c + 1, r, false);
  const bottom = edgeAbs(r < size - 1 ? h[r][c] : null, c, r + 1, true);
  const left = edgeAbs(c > 0 ? v[r][c - 1] : null, c, r, false);
  const segs = [...top.segs, ...right.segs, ...reverse(bottom), ...reverse(left)];
  let d = `M${f(c)} ${f(r)}`;
  for (const [c1, c2, e] of segs) d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(e[0])} ${f(e[1])}`;
  return d + 'Z';
}

/** Renders every piece (with its tab margin) to an image blob using canvas clipping. */
export async function renderPieces(img: HTMLImageElement | ImageBitmap, layout: JigsawLayout, cellPx: number): Promise<string[]> {
  const { size } = layout;
  const m = PIECE_MARGIN;
  const box = Math.ceil(cellPx * (1 + 2 * m));
  const urls: string[] = [];
  const iw = 'naturalWidth' in img ? img.naturalWidth : img.width;
  for (let piece = 0; piece < size * size; piece++) {
    const r = Math.floor(piece / size);
    const c = piece % size;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = box;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(cellPx, 0, 0, cellPx, (m - c) * cellPx, (m - r) * cellPx);
    const path = new Path2D(piecePath(layout, piece));
    ctx.save();
    ctx.clip(path);
    ctx.drawImage(img, 0, 0, iw, iw, 0, 0, size, size);
    // soft inner bevel for a tactile cardboard feel
    ctx.lineWidth = 6 / cellPx;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.stroke(path);
    ctx.restore();
    ctx.lineWidth = 1.5 / cellPx;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke(path);
    const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), 'image/png'));
    urls.push(URL.createObjectURL(blob));
  }
  return urls;
}

export function createTray(size: number, rng: Rng = Math.random): number[] {
  return shuffleArray(
    Array.from({ length: size * size }, (_, i) => i),
    rng,
  );
}
