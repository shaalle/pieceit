/**
 * Pure puzzle logic for PieceIt. No DOM, no React — fully unit tested.
 *
 * A board is an array where `board[position] = tileId`.
 * The puzzle is solved when every tile sits at the position equal to its id.
 */

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type GameMode = 'swap' | 'sliding' | 'jigsaw';
export type Rng = () => number;

export const DIFFICULTIES: Record<Difficulty, { size: number; label: string; blurb: string }> = {
  easy: { size: 3, label: 'Easy', blurb: 'A relaxed warm-up' },
  medium: { size: 4, label: 'Medium', blurb: 'Just the right challenge' },
  hard: { size: 5, label: 'Hard', blurb: 'For puzzle regulars' },
  expert: { size: 8, label: 'Expert', blurb: 'Bring your patience' },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

export function nextDifficulty(d: Difficulty): Difficulty | null {
  const i = DIFFICULTY_ORDER.indexOf(d);
  return i >= 0 && i < DIFFICULTY_ORDER.length - 1 ? DIFFICULTY_ORDER[i + 1] : null;
}

/** Small, fast, seedable PRNG (mulberry32). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(max: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * max);
}

export function solvedBoard(tileCount: number): number[] {
  return Array.from({ length: tileCount }, (_, i) => i);
}

/** Unbiased Fisher–Yates shuffle. Returns a new array. */
export function shuffleArray<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isSolved(board: readonly number[]): boolean {
  for (let i = 0; i < board.length; i++) if (board[i] !== i) return false;
  return true;
}

/** Number of tiles in their home position, optionally ignoring one tile id (the sliding gap). */
export function correctCount(board: readonly number[], ignoreTile?: number): number {
  let n = 0;
  for (let i = 0; i < board.length; i++) if (board[i] === i && board[i] !== ignoreTile) n++;
  return n;
}

export function rowCol(pos: number, size: number): { row: number; col: number } {
  return { row: Math.floor(pos / size), col: pos % size };
}

/* ------------------------------------------------------------------ */
/* Swap mode                                                           */
/* ------------------------------------------------------------------ */

/**
 * Shuffle for swap mode. Guarantees the result is not solved and that only
 * a small fraction of tiles start in place, so every game feels fresh.
 */
export function createSwapBoard(size: number, rng: Rng = Math.random): number[] {
  const count = size * size;
  const maxInPlace = Math.max(1, Math.floor(count / 6));
  for (let attempt = 0; attempt < 200; attempt++) {
    const b = shuffleArray(solvedBoard(count), rng);
    if (!isSolved(b) && correctCount(b) <= maxInPlace) return b;
  }
  // Deterministic fallback: rotate everything by one — never solved for count > 1.
  return solvedBoard(count).map((_, i) => (i + 1) % count);
}

export function swapTiles(board: readonly number[], a: number, b: number): number[] {
  const next = board.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** Minimum number of swaps needed to solve (tiles − cycles). */
export function minSwaps(board: readonly number[]): number {
  const seen = new Array(board.length).fill(false);
  let cycles = 0;
  for (let i = 0; i < board.length; i++) {
    if (seen[i]) continue;
    cycles++;
    let j = i;
    while (!seen[j]) {
      seen[j] = true;
      j = board[j];
    }
  }
  return board.length - cycles;
}

/**
 * Swap hint: a misplaced tile (at `from`) and the position it belongs to (`to`).
 * Swapping them always puts at least one tile home, so following hints solves the puzzle.
 */
export function swapHint(board: readonly number[], rng: Rng = Math.random): { from: number; to: number } | null {
  const wrong: number[] = [];
  for (let i = 0; i < board.length; i++) if (board[i] !== i) wrong.push(i);
  if (!wrong.length) return null;
  const from = wrong[randomInt(wrong.length, rng)];
  return { from, to: board[from] };
}

/* ------------------------------------------------------------------ */
/* Sliding mode                                                        */
/* ------------------------------------------------------------------ */

/** The gap is always the last tile id (bottom-right in the solved image). */
export function emptyTileId(size: number): number {
  return size * size - 1;
}

export function neighbors(pos: number, size: number): number[] {
  const { row, col } = rowCol(pos, size);
  const out: number[] = [];
  if (row > 0) out.push(pos - size);
  if (row < size - 1) out.push(pos + size);
  if (col > 0) out.push(pos - 1);
  if (col < size - 1) out.push(pos + 1);
  return out;
}

export function emptyPosition(board: readonly number[], size: number): number {
  return board.indexOf(emptyTileId(size));
}

/** A tile can slide only if it is orthogonally adjacent to the gap. */
export function canSlide(board: readonly number[], size: number, pos: number): boolean {
  const e = emptyPosition(board, size);
  return pos !== e && neighbors(e, size).includes(pos);
}

/** Slide the tile at `pos` into the gap. Returns null for an illegal move. */
export function slide(board: readonly number[], size: number, pos: number): number[] | null {
  if (!canSlide(board, size, pos)) return null;
  return swapTiles(board, pos, emptyPosition(board, size));
}

export type Direction = 'up' | 'down' | 'left' | 'right';

/**
 * Which tile moves for a direction (the tile moves in that direction, into the gap).
 * e.g. 'left' moves the tile to the right of the gap leftwards.
 */
export function tileForDirection(board: readonly number[], size: number, dir: Direction): number | null {
  const e = emptyPosition(board, size);
  const { row, col } = rowCol(e, size);
  switch (dir) {
    case 'left':
      return col < size - 1 ? e + 1 : null;
    case 'right':
      return col > 0 ? e - 1 : null;
    case 'up':
      return row < size - 1 ? e + size : null;
    case 'down':
      return row > 0 ? e - size : null;
  }
}

/**
 * The record of gap positions from the solved state to the current one.
 * Immediate back-and-forth moves cancel out. Replaying it backwards always solves the puzzle.
 */
export function extendPath(path: readonly number[], newEmpty: number): number[] {
  if (path.length >= 2 && path[path.length - 2] === newEmpty) return path.slice(0, -1);
  return [...path, newEmpty];
}

const SHUFFLE_STEPS: Record<number, number> = { 3: 160, 4: 320, 5: 600, 8: 1600 };

/**
 * Creates a sliding puzzle by walking legal moves away from the solved state,
 * so the result is always solvable. Also returns the gap path for guaranteed hints.
 */
export function createSlidingBoard(
  size: number,
  rng: Rng = Math.random,
  steps = SHUFFLE_STEPS[size] ?? size * size * 25,
): { board: number[]; path: number[] } {
  const count = size * size;
  const threshold = Math.max(1, Math.floor((count - 1) / 4));
  for (let attempt = 0; attempt < 50; attempt++) {
    let board = solvedBoard(count);
    let path = [count - 1];
    let prev = -1;
    for (let s = 0; s < steps; s++) {
      const e = path[path.length - 1];
      const options = neighbors(e, size).filter((p) => p !== prev);
      const pick = options[randomInt(options.length, rng)];
      board = swapTiles(board, pick, e);
      path = extendPath(path, pick);
      prev = e;
    }
    if (!isSolved(board) && correctCount(board, count - 1) <= threshold) return { board, path };
  }
  // Extremely unlikely; one guaranteed-legal move from solved.
  const board = swapTiles(solvedBoard(count), count - 1, count - 2);
  return { board, path: [count - 1, count - 2] };
}

/** Classic inversion-parity solvability test (gap is the highest id, solved at bottom-right). */
export function isSolvable(board: readonly number[], size: number): boolean {
  const empty = emptyTileId(size);
  const tiles = board.filter((t) => t !== empty);
  let inversions = 0;
  for (let i = 0; i < tiles.length; i++)
    for (let j = i + 1; j < tiles.length; j++) if (tiles[i] > tiles[j]) inversions++;
  if (size % 2 === 1) return inversions % 2 === 0;
  const emptyRowFromBottom = size - Math.floor(board.indexOf(empty) / size);
  return emptyRowFromBottom % 2 === 1 ? inversions % 2 === 0 : inversions % 2 === 1;
}

function manhattan(board: readonly number[], size: number): number {
  const empty = emptyTileId(size);
  let h = 0;
  for (let p = 0; p < board.length; p++) {
    const t = board[p];
    if (t === empty) continue;
    h += Math.abs(Math.floor(p / size) - Math.floor(t / size)) + Math.abs((p % size) - (t % size));
  }
  return h;
}

class MinHeap<T> {
  private items: { k: number; v: T }[] = [];
  get size() {
    return this.items.length;
  }
  push(k: number, v: T) {
    const a = this.items;
    a.push({ k, v });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].k <= a[i].k) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): T | undefined {
    const a = this.items;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].k < a[m].k) m = l;
        if (r < a.length && a[r].k < a[m].k) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top.v;
  }
}

/**
 * (Weighted) A* solver. Returns the sequence of tile positions to tap, or null if the
 * node budget is exhausted. With weight 1 the solution is optimal.
 */
export function solveSliding(
  board: readonly number[],
  size: number,
  { maxNodes = 200_000, weight = 1 }: { maxNodes?: number; weight?: number } = {},
): number[] | null {
  if (isSolved(board)) return [];
  if (!isSolvable(board, size)) return null;
  type Node = { b: number[]; g: number; e: number; parent: Node | null; move: number };
  const start: Node = { b: board.slice(), g: 0, e: emptyPosition(board, size), parent: null, move: -1 };
  const open = new MinHeap<Node>();
  const best = new Map<string, number>();
  open.push(weight * manhattan(board, size), start);
  best.set(board.join(','), 0);
  let expanded = 0;
  while (open.size) {
    const node = open.pop()!;
    if (++expanded > maxNodes) return null;
    if (isSolved(node.b)) {
      const moves: number[] = [];
      for (let n: Node | null = node; n && n.parent; n = n.parent) moves.push(n.move);
      return moves.reverse();
    }
    for (const pos of neighbors(node.e, size)) {
      if (node.parent && pos === node.parent.e) continue;
      const nb = swapTiles(node.b, pos, node.e);
      const key = nb.join(',');
      const g = node.g + 1;
      const prev = best.get(key);
      if (prev !== undefined && prev <= g) continue;
      best.set(key, g);
      open.push(g + weight * manhattan(nb, size), { b: nb, g, e: pos, parent: node, move: pos });
    }
  }
  return null;
}

export type HintMethod = 'optimal' | 'solver' | 'retrace';
export type SlidingPlan = { moves: number[]; method: HintMethod };

/**
 * Plan a full route to the solution.
 * Small boards use an optimal solver, medium boards a bounded weighted solver,
 * and anything else (or a solver that runs out of budget) retraces the recorded path,
 * which is always a valid route back to the solved image.
 */
export function slidingPlan(board: readonly number[], size: number, path: readonly number[]): SlidingPlan | null {
  if (isSolved(board)) return null;
  const retrace =
    path.length > 1 && path[path.length - 1] === emptyPosition(board, size)
      ? path.slice(0, -1).reverse()
      : null;
  let solved: number[] | null = null;
  let method: HintMethod = 'solver';
  if (size === 3) {
    solved = solveSliding(board, size, { maxNodes: 400_000, weight: 1 });
    method = 'optimal';
  } else if (size <= 5) {
    solved = solveSliding(board, size, { maxNodes: 60_000, weight: 3 });
  }
  if (solved && solved.length && (!retrace || solved.length <= retrace.length)) return { moves: solved, method };
  return retrace ? { moves: retrace, method: 'retrace' } : null;
}

/** Applies a plan's moves, returning the board after each step (used to validate cached plans). */
export function applyMoves(board: readonly number[], size: number, moves: readonly number[]): number[] | null {
  let b: number[] | null = board.slice();
  for (const m of moves) {
    b = slide(b, size, m);
    if (!b) return null;
  }
  return b;
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

export function progressPercent(mode: GameMode, board: readonly number[], size: number, placed?: readonly boolean[]): number {
  if (mode === 'jigsaw') {
    const p = placed ?? [];
    return p.length ? Math.round((p.filter(Boolean).length / p.length) * 100) : 0;
  }
  if (mode === 'sliding') {
    const total = size * size - 1;
    return Math.round((correctCount(board, emptyTileId(size)) / total) * 100);
  }
  return Math.round((correctCount(board) / board.length) * 100);
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
