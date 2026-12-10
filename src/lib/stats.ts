import { DIFFICULTY_ORDER, type Difficulty, type GameMode } from './puzzle';

export interface ModeRecord {
  completed: number;
  bestTimeMs: number | null;
  bestMoves: number | null;
  totalTimeMs: number;
  totalHints: number;
}

export interface Stats {
  version: 1;
  records: Record<string, ModeRecord>; // key: `${mode}:${difficulty}`
  currentStreak: number;
  bestStreak: number;
  totalPlaytimeMs: number;
  lastPlayedAt: number | null;
}

export interface WinResult {
  stats: Stats;
  newBestTime: boolean;
  newBestMoves: boolean;
  firstWin: boolean;
}

const KEY = 'pieceit:stats:v1';

export const recordKey = (mode: GameMode, difficulty: Difficulty) => `${mode}:${difficulty}`;

export function emptyStats(): Stats {
  return { version: 1, records: {}, currentStreak: 0, bestStreak: 0, totalPlaytimeMs: 0, lastPlayedAt: null };
}

const emptyRecord = (): ModeRecord => ({ completed: 0, bestTimeMs: null, bestMoves: null, totalTimeMs: 0, totalHints: 0 });

/** Pure: apply a completed puzzle to stats. */
export function applyWin(
  stats: Stats,
  g: { mode: GameMode; difficulty: Difficulty; timeMs: number; moves: number; hints: number },
  now = Date.now(),
): WinResult {
  const key = recordKey(g.mode, g.difficulty);
  const prev = stats.records[key] ?? emptyRecord();
  const newBestTime = prev.bestTimeMs !== null && g.timeMs < prev.bestTimeMs;
  const newBestMoves = prev.bestMoves !== null && g.moves < prev.bestMoves;
  const rec: ModeRecord = {
    completed: prev.completed + 1,
    bestTimeMs: prev.bestTimeMs === null ? g.timeMs : Math.min(prev.bestTimeMs, g.timeMs),
    bestMoves: prev.bestMoves === null ? g.moves : Math.min(prev.bestMoves, g.moves),
    totalTimeMs: prev.totalTimeMs + g.timeMs,
    totalHints: prev.totalHints + g.hints,
  };
  const currentStreak = stats.currentStreak + 1;
  return {
    stats: {
      ...stats,
      records: { ...stats.records, [key]: rec },
      currentStreak,
      bestStreak: Math.max(stats.bestStreak, currentStreak),
      totalPlaytimeMs: stats.totalPlaytimeMs + g.timeMs,
      lastPlayedAt: now,
    },
    newBestTime,
    newBestMoves,
    firstWin: prev.completed === 0,
  };
}

/** Pure: an unfinished game was discarded — the winning streak resets. */
export function applyAbandon(stats: Stats, playedMs: number): Stats {
  return { ...stats, currentStreak: 0, totalPlaytimeMs: stats.totalPlaytimeMs + Math.max(0, playedMs) };
}

export function summarize(stats: Stats) {
  let total = 0;
  let fastest: { ms: number; key: string } | null = null;
  let fewest: { moves: number; key: string } | null = null;
  const perDifficulty: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0, expert: 0 };
  for (const [key, r] of Object.entries(stats.records)) {
    total += r.completed;
    const d = key.split(':')[1] as Difficulty;
    if (d in perDifficulty) perDifficulty[d] += r.completed;
    if (r.bestTimeMs !== null && (!fastest || r.bestTimeMs < fastest.ms)) fastest = { ms: r.bestTimeMs, key };
    if (r.bestMoves !== null && (!fewest || r.bestMoves < fewest.moves)) fewest = { moves: r.bestMoves, key };
  }
  let favorite: Difficulty | null = null;
  for (const d of DIFFICULTY_ORDER) if (perDifficulty[d] > 0 && (!favorite || perDifficulty[d] >= perDifficulty[favorite])) favorite = d;
  return { total, fastest, fewest, favorite, perDifficulty };
}

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStats();
    const parsed = JSON.parse(raw);
    return parsed?.version === 1 ? { ...emptyStats(), ...parsed } : emptyStats();
  } catch {
    return emptyStats();
  }
}

export function saveStats(stats: Stats) {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* storage full or disabled — stats are a nicety */
  }
}

export function clearStats() {
  localStorage.removeItem(KEY);
}
