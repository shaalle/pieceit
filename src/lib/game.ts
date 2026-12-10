import { createJigsawLayout, createTray } from './jigsaw';
import { createSlidingBoard, createSwapBoard, DIFFICULTIES, solvedBoard, type Difficulty, type GameMode, type Rng } from './puzzle';
import type { GameState } from './savedGame';

export function createGame(mode: GameMode, difficulty: Difficulty, rng: Rng = Math.random): GameState {
  const size = DIFFICULTIES[difficulty].size;
  let board = solvedBoard(size * size);
  let path: number[] = [];
  let jigsaw: GameState['jigsaw'] = null;
  if (mode === 'swap') board = createSwapBoard(size, rng);
  else if (mode === 'sliding') ({ board, path } = createSlidingBoard(size, rng));
  else {
    const tray = createTray(size, rng);
    jigsaw = { layout: createJigsawLayout(size, Math.floor(rng() * 2 ** 31)), placed: new Array(size * size).fill(false), tray, initialTray: tray };
  }
  return {
    id: `${Date.now().toString(36)}-${Math.floor(rng() * 1e9).toString(36)}`,
    mode,
    difficulty,
    size,
    board,
    initialBoard: board,
    path,
    initialPath: path,
    jigsaw,
    moves: 0,
    hints: 0,
    elapsedMs: 0,
    started: false,
    completed: false,
  };
}

/** Same shuffle, fresh start. */
export function restartGame(g: GameState): GameState {
  return {
    ...g,
    board: g.initialBoard,
    path: g.initialPath,
    jigsaw: g.jigsaw && { ...g.jigsaw, placed: g.jigsaw.placed.map(() => false), tray: g.jigsaw.initialTray },
    moves: 0,
    hints: 0,
    elapsedMs: 0,
    started: false,
    completed: false,
  };
}
