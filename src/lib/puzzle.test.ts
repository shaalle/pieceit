import { describe, expect, it } from 'vitest';
import {
  canSlide,
  correctCount,
  createSlidingBoard,
  createSwapBoard,
  emptyPosition,
  emptyTileId,
  extendPath,
  formatTime,
  isSolvable,
  isSolved,
  minSwaps,
  mulberry32,
  neighbors,
  progressPercent,
  shuffleArray,
  slide,
  slidingPlan,
  applyMoves,
  solveSliding,
  solvedBoard,
  swapHint,
  swapTiles,
  tileForDirection,
} from './puzzle';
import { createJigsawLayout, piecePath, pieceSides } from './jigsaw';
import { applyAbandon, applyWin, emptyStats, summarize } from './stats';
import { validateFile } from './image';

const SIZES = [3, 4, 5, 8];

describe('shuffling', () => {
  it('Fisher–Yates keeps every element exactly once', () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 50; i++) {
      const s = shuffleArray(solvedBoard(64), rng);
      expect(s.slice().sort((a, b) => a - b)).toEqual(solvedBoard(64));
    }
  });

  it('is roughly uniform', () => {
    const rng = mulberry32(42);
    const counts = new Map<string, number>();
    for (let i = 0; i < 60000; i++) {
      const k = shuffleArray([0, 1, 2], rng).join('');
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    expect(counts.size).toBe(6);
    for (const c of counts.values()) expect(Math.abs(c - 10000)).toBeLessThan(500);
  });

  it('does not mutate the input', () => {
    const a = [1, 2, 3, 4];
    shuffleArray(a, mulberry32(3));
    expect(a).toEqual([1, 2, 3, 4]);
  });

  it.each(SIZES)('swap boards (%i×%i) are never solved and contain every tile', (size) => {
    const rng = mulberry32(size);
    for (let i = 0; i < 200; i++) {
      const b = createSwapBoard(size, rng);
      expect(isSolved(b)).toBe(false);
      expect(b.slice().sort((x, y) => x - y)).toEqual(solvedBoard(size * size));
    }
  });
});

describe('swapping', () => {
  it('swaps two positions immutably', () => {
    const b = [0, 1, 2, 3];
    expect(swapTiles(b, 0, 3)).toEqual([3, 1, 2, 0]);
    expect(b).toEqual([0, 1, 2, 3]);
  });

  it('counts minimum swaps from cycle structure', () => {
    expect(minSwaps([0, 1, 2])).toBe(0);
    expect(minSwaps([1, 0, 2])).toBe(1);
    expect(minSwaps([1, 2, 0])).toBe(2);
  });

  it('following swap hints always solves the puzzle', () => {
    const rng = mulberry32(9);
    for (const size of SIZES) {
      let b = createSwapBoard(size, rng);
      let steps = 0;
      for (let h = swapHint(b, rng); h; h = swapHint(b, rng)) {
        const before = correctCount(b);
        b = swapTiles(b, h.from, h.to);
        expect(correctCount(b)).toBeGreaterThan(before);
        steps++;
      }
      expect(isSolved(b)).toBe(true);
      expect(steps).toBeLessThanOrEqual(size * size);
    }
  });
});

describe('sliding moves', () => {
  it('neighbors respect board edges', () => {
    expect(neighbors(0, 3).sort()).toEqual([1, 3]);
    expect(neighbors(4, 3).sort()).toEqual([1, 3, 5, 7]);
    expect(neighbors(8, 3).sort()).toEqual([5, 7]);
    expect(neighbors(2, 3)).not.toContain(3); // no wrap-around
  });

  it('only tiles next to the gap can move', () => {
    const b = solvedBoard(9); // gap at 8
    expect(canSlide(b, 3, 7)).toBe(true);
    expect(canSlide(b, 3, 5)).toBe(true);
    expect(canSlide(b, 3, 4)).toBe(false);
    expect(canSlide(b, 3, 6)).toBe(false);
    expect(canSlide(b, 3, 8)).toBe(false);
    expect(slide(b, 3, 0)).toBeNull();
    const moved = slide(b, 3, 7)!;
    expect(emptyPosition(moved, 3)).toBe(7);
    expect(moved[8]).toBe(7);
  });

  it('arrow directions pick the right tile', () => {
    const b = solvedBoard(9); // gap bottom-right
    expect(tileForDirection(b, 3, 'right')).toBe(7);
    expect(tileForDirection(b, 3, 'down')).toBe(5);
    expect(tileForDirection(b, 3, 'left')).toBeNull();
    expect(tileForDirection(b, 3, 'up')).toBeNull();
  });

  it('extendPath collapses immediate back-tracks', () => {
    expect(extendPath([8, 7], 8)).toEqual([8]);
    expect(extendPath([8, 7], 6)).toEqual([8, 7, 6]);
  });
});

describe('solvability', () => {
  it('detects unsolvable boards (two tiles swapped)', () => {
    for (const size of SIZES) {
      const b = swapTiles(solvedBoard(size * size), 0, 1);
      expect(isSolvable(b, size)).toBe(false);
      expect(isSolvable(solvedBoard(size * size), size)).toBe(true);
    }
  });

  it.each(SIZES)('generated %i×%i sliding boards are always solvable and never solved', (size) => {
    const rng = mulberry32(100 + size);
    for (let i = 0; i < (size === 8 ? 10 : 60); i++) {
      const { board, path } = createSlidingBoard(size, rng);
      expect(isSolved(board)).toBe(false);
      expect(isSolvable(board, size)).toBe(true);
      expect(board.slice().sort((a, b) => a - b)).toEqual(solvedBoard(size * size));
      expect(path[path.length - 1]).toBe(emptyPosition(board, size));
      expect(path[0]).toBe(emptyTileId(size));
    }
  });

  it('retracing the recorded path solves any board', () => {
    const rng = mulberry32(5);
    for (const size of SIZES) {
      let { board, path } = createSlidingBoard(size, rng);
      while (path.length > 1) {
        const target = path[path.length - 2];
        board = slide(board, size, target)!;
        expect(board).not.toBeNull();
        path = extendPath(path, target);
      }
      expect(isSolved(board)).toBe(true);
    }
  });

  it('A* finds optimal 3×3 solutions that actually work', () => {
    const rng = mulberry32(77);
    for (let i = 0; i < 15; i++) {
      const { board } = createSlidingBoard(3, rng);
      const moves = solveSliding(board, 3)!;
      expect(moves.length).toBeLessThanOrEqual(31);
      let b = board;
      for (const m of moves) b = slide(b, 3, m)!;
      expect(isSolved(b)).toBe(true);
    }
  });

  it('returns null for unsolvable input', () => {
    expect(solveSliding(swapTiles(solvedBoard(9), 0, 1), 3)).toBeNull();
  });

  it('sliding plans are legal and always reach the solution', () => {
    const rng = mulberry32(31);
    for (const size of SIZES) {
      for (let i = 0; i < (size === 3 ? 5 : 2); i++) {
        const { board, path } = createSlidingBoard(size, rng);
        const plan = slidingPlan(board, size, path)!;
        expect(plan.moves.length).toBeGreaterThan(0);
        if (size === 3) expect(plan.method).toBe('optimal');
        expect(canSlide(board, size, plan.moves[0])).toBe(true);
        const end = applyMoves(board, size, plan.moves);
        expect(end && isSolved(end)).toBe(true);
      }
    }
  }, 30000);
});

describe('completion detection', () => {
  it('isSolved only when every tile is home', () => {
    expect(isSolved([0, 1, 2, 3])).toBe(true);
    expect(isSolved([0, 1, 3, 2])).toBe(false);
  });

  it('progress ignores the sliding gap', () => {
    expect(progressPercent('sliding', solvedBoard(9), 3)).toBe(100);
    expect(progressPercent('swap', [1, 0, 2, 3], 2)).toBe(50);
    expect(progressPercent('jigsaw', [], 2, [true, false, false, true])).toBe(50);
  });

  it('formats times', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65_400)).toBe('1:05');
    expect(formatTime(3_725_000)).toBe('1:02:05');
  });
});

describe('jigsaw geometry', () => {
  it.each(SIZES)('neighbouring %i×%i pieces have complementary sides', (size) => {
    const layout = createJigsawLayout(size, 1234);
    for (let p = 0; p < size * size; p++) {
      const s = pieceSides(layout, p);
      const r = Math.floor(p / size), c = p % size;
      if (r === 0) expect(s.top).toBe(0);
      if (c === size - 1) expect(s.right).toBe(0);
      if (c < size - 1) expect(s.right).toBe(-pieceSides(layout, p + 1).left);
      if (r < size - 1) expect(s.bottom).toBe(-pieceSides(layout, p + size).top);
      if (r > 0) expect(Math.abs(s.top)).toBe(1);
      expect(piecePath(layout, p)).toMatch(/^M[\d.]+ [\d.]+(C[-\d. ]+)+Z$/);
    }
  });

  it('is deterministic for a seed', () => {
    expect(createJigsawLayout(4, 9)).toEqual(createJigsawLayout(4, 9));
  });
});

describe('statistics', () => {
  it('tracks bests, streaks and playtime per mode/difficulty', () => {
    let s = emptyStats();
    let r = applyWin(s, { mode: 'swap', difficulty: 'easy', timeMs: 30000, moves: 12, hints: 1 });
    expect(r.firstWin).toBe(true);
    expect(r.newBestTime).toBe(false);
    s = r.stats;
    r = applyWin(s, { mode: 'swap', difficulty: 'easy', timeMs: 20000, moves: 15, hints: 0 });
    expect(r.newBestTime).toBe(true);
    expect(r.newBestMoves).toBe(false);
    s = r.stats;
    s = applyWin(s, { mode: 'sliding', difficulty: 'hard', timeMs: 90000, moves: 200, hints: 0 }).stats;
    expect(s.records['swap:easy']).toMatchObject({ completed: 2, bestTimeMs: 20000, bestMoves: 12 });
    expect(s.currentStreak).toBe(3);
    s = applyAbandon(s, 5000);
    expect(s.currentStreak).toBe(0);
    expect(s.bestStreak).toBe(3);
    expect(s.totalPlaytimeMs).toBe(145000);
    const sum = summarize(s);
    expect(sum.total).toBe(3);
    expect(sum.favorite).toBe('easy');
    expect(sum.fastest?.ms).toBe(20000);
  });
});

describe('image validation', () => {
  it('accepts JPEG/PNG/WebP and rejects others or oversized', () => {
    expect(validateFile({ type: 'image/png', size: 1000 })).toBeNull();
    expect(validateFile({ type: 'image/webp', size: 1000 })).toBeNull();
    expect(validateFile({ type: 'image/gif', size: 1000 })).toMatch(/supported/);
    expect(validateFile({ type: 'image/jpeg', size: 30 * 1024 * 1024 })).toMatch(/20 MB/);
  });
});
