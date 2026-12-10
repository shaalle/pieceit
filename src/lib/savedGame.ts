/**
 * Unfinished games (including the cropped image as a Blob) live in IndexedDB,
 * never LocalStorage, so large images are fine.
 */
import type { Difficulty, GameMode } from './puzzle';
import type { JigsawLayout } from './jigsaw';

export interface JigsawState {
  layout: JigsawLayout;
  placed: boolean[];
  tray: number[];
  initialTray: number[];
}

export interface GameState {
  id: string;
  mode: GameMode;
  difficulty: Difficulty;
  size: number;
  board: number[];
  initialBoard: number[];
  /** Sliding: gap positions from the solved state (for guaranteed hints). */
  path: number[];
  initialPath: number[];
  jigsaw: JigsawState | null;
  moves: number;
  hints: number;
  elapsedMs: number;
  started: boolean;
  completed: boolean;
}

export interface SavedGame {
  state: GameState;
  image: Blob;
  imageName: string;
  updatedAt: number;
}

const DB = 'pieceit';
const STORE = 'games';
const CURRENT = 'current';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    t.onerror = () => {
      db.close();
      reject(t.error);
    };
  });
}

export async function saveGame(g: SavedGame): Promise<void> {
  try {
    await tx('readwrite', (s) => s.put(g, CURRENT));
  } catch (e) {
    console.warn('PieceIt: could not save game', e);
  }
}

export async function loadGame(): Promise<SavedGame | null> {
  try {
    const g = await tx<SavedGame | undefined>('readonly', (s) => s.get(CURRENT));
    return g && g.state && g.image && !g.state.completed ? g : null;
  } catch {
    return null;
  }
}

export async function clearGame(): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(CURRENT));
  } catch {
    /* ignore */
  }
}
