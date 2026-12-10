import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Clock, Expand, Footprints, Lightbulb, Maximize, Minimize, Play, Settings as SettingsIcon, Target, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import { useStopwatch } from '../hooks/useStopwatch';
import { createGame, restartGame } from '../lib/game';
import type { PuzzleImage } from '../lib/image';
import {
  DIFFICULTIES,
  emptyPosition,
  extendPath,
  isSolved,
  minSwaps,
  progressPercent,
  slide,
  slidingPlan,
  solveSliding,
  swapHint,
  swapTiles,
  tileForDirection,
  type Difficulty,
  type Direction,
  type GameMode,
  type HintMethod,
} from '../lib/puzzle';
import { clearGame, saveGame, type GameState } from '../lib/savedGame';
import type { Settings } from '../lib/settings';
import { sfx } from '../lib/sound';
import type { WinResult } from '../lib/stats';
import GameControls from './GameControls';
import { MODE_INFO } from './GameModeSelector';
import GameTimer from './GameTimer';
import JigsawBoard from './JigsawBoard';
import PuzzleBoard, { type BoardHint } from './PuzzleBoard';
import { Logo, Modal } from './ui';
import VictoryModal, { type VictoryInfo } from './VictoryModal';

interface Props {
  image: PuzzleImage;
  difficulty: Difficulty;
  mode: GameMode;
  saved: GameState | null;
  settings: Settings;
  modalOpen: boolean;
  onSettings: (patch: Partial<Settings>) => void;
  onOpenSettings: () => void;
  onExit: () => void;
  onPlayAgain: () => void;
  onHarder: () => void;
  onNewPuzzle: () => void;
  onWin: (g: GameState, timeMs: number) => WinResult;
}

const HINT_TEXT: Record<GameMode | HintMethod, string> = {
  swap: 'Swap the glowing tile into the marked spot.',
  sliding: '',
  jigsaw: 'This piece goes in the marked spot.',
  optimal: 'Best move: slide the glowing tile (shortest solution).',
  solver: 'Slide the glowing tile — it’s on a solver-found path to the solution.',
  retrace: 'Slide the glowing tile — it retraces the shuffle, a guaranteed way back.',
};

export default function GameScreen(p: Props) {
  const [game, setGame] = useState<GameState>(() => p.saved ?? createGame(p.mode, p.difficulty));
  const gameRef = useRef(game);
  const watch = useStopwatch(game.elapsedMs);
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<BoardHint | null>(null);
  const [hintMsg, setHintMsg] = useState<string | null>(null);
  const [flash, setFlash] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const [victory, setVictory] = useState<VictoryInfo | null>(null);
  const [peek, setPeek] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [isFs, setIsFs] = useState(false);
  const planRef = useRef<{ key: string; moves: number[]; method: HintMethod } | null>(null);
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const { size, mode } = game;
  const isJigsaw = mode === 'jigsaw';
  const solved = game.completed;

  const trayPx = isJigsaw ? Math.round(Math.max(64, Math.min(104, area.height * 0.16))) : 0;
  const boardPx = Math.max(160, Math.floor(Math.min(area.width, area.height - (isJigsaw ? trayPx + 40 : 0), 780)));

  const persist = useCallback(async () => {
    const g = gameRef.current;
    if (g.completed) return;
    await saveGame({ state: { ...g, elapsedMs: watch.get() }, image: p.image.blob, imageName: p.image.name, updatedAt: Date.now() });
  }, [watch, p.image]);

  /* ---------- saving ---------- */
  useEffect(() => {
    if (game.completed) return;
    const t = setTimeout(persist, 300);
    return () => clearTimeout(t);
  }, [game, persist]);

  useEffect(() => {
    if (!watch.running) return;
    const id = setInterval(persist, 5000);
    return () => clearInterval(id);
  }, [watch.running, persist]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        if (watch.running) {
          watch.pause();
          setPaused(true);
        }
        void persist();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, [watch, persist]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const fs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', fs);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('fullscreenchange', fs);
    };
  }, []);

  /* ---------- core state changes ---------- */
  const flashTiles = (ids: number[]) => {
    if (!ids.length) return;
    setFlash(ids);
    setTimeout(() => setFlash((f) => (f === ids ? [] : f)), 850);
  };

  const win = (g: GameState) => {
    watch.pause();
    const t = watch.get();
    const final = { ...g, completed: true, elapsedMs: t };
    gameRef.current = final;
    setGame(final);
    setSelected(null);
    setHint(null);
    setHintMsg(null);
    void clearGame();
    const res = p.onWin(final, t);
    let par: number | null = null;
    if (final.mode === 'swap') par = minSwaps(final.initialBoard);
    else if (final.mode === 'sliding' && final.size === 3) par = solveSliding(final.initialBoard, 3)?.length ?? null;
    else if (final.mode === 'jigsaw') par = final.size * final.size;
    setAnnounce('Puzzle complete! Well done.');
    setTimeout(() => sfx.win(), 250);
    setTimeout(
      () =>
        setVictory({
          timeMs: t,
          moves: final.moves,
          hints: final.hints,
          newBestTime: res.newBestTime,
          newBestMoves: res.newBestMoves,
          firstWin: res.firstWin,
          par,
          streak: res.stats.currentStreak,
        }),
      final.mode === 'sliding' ? 1100 : 900,
    );
  };

  const commit = (next: GameState) => {
    gameRef.current = next;
    setGame(next);
    const done = next.mode === 'jigsaw' ? next.jigsaw!.placed.every(Boolean) : isSolved(next.board);
    if (done) win(next);
  };

  const firstMove = () => {
    if (!watch.running) watch.start();
  };

  const doSwap = (a: number, b: number) => {
    const g = gameRef.current;
    if (g.completed || paused || a === b) return;
    firstMove();
    const board = swapTiles(g.board, a, b);
    const nowCorrect = [a, b].filter((pos) => board[pos] === pos && g.board[pos] !== pos).map((pos) => board[pos]);
    flashTiles(nowCorrect);
    nowCorrect.length ? sfx.correct() : sfx.move();
    setSelected(null);
    setHint(null);
    setHintMsg(null);
    const next = { ...g, board, moves: g.moves + 1, started: true };
    setAnnounce(`Swapped. ${progressPercent('swap', board, g.size)}% complete.`);
    commit(next);
  };

  const doSlide = (pos: number) => {
    const g = gameRef.current;
    if (g.completed || paused) return;
    const board = slide(g.board, g.size, pos);
    if (!board) {
      sfx.error();
      setShake(pos);
      setTimeout(() => setShake((s) => (s === pos ? null : s)), 420);
      setAnnounce('That tile isn’t next to the empty space.');
      return;
    }
    firstMove();
    const gap = emptyPosition(g.board, g.size);
    const tile = g.board[pos];
    if (tile === gap) {
      flashTiles([tile]);
      sfx.correct();
    } else sfx.move();
    // keep a cached hint plan valid if the player followed it
    const plan = planRef.current;
    if (plan && plan.key === g.board.join(',') && plan.moves[0] === pos) planRef.current = { ...plan, key: board.join(','), moves: plan.moves.slice(1) };
    else planRef.current = null;
    setHint(null);
    setHintMsg(null);
    setAnnounce(`Moved. ${progressPercent('sliding', board, g.size)}% complete.`);
    commit({ ...g, board, path: extendPath(g.path, pos), moves: g.moves + 1, started: true });
  };

  const onActivate = (pos: number) => {
    const g = gameRef.current;
    if (g.completed || paused) return;
    if (g.mode === 'sliding') return doSlide(pos);
    if (selected === null) {
      setSelected(pos);
      sfx.select();
      setAnnounce(`Tile selected. Choose another tile to swap with.`);
    } else if (selected === pos) {
      setSelected(null);
      setAnnounce('Selection cleared.');
    } else doSwap(selected, pos);
  };

  const onSwipe = (dir: Direction) => {
    const g = gameRef.current;
    if (g.mode !== 'sliding') return;
    const pos = tileForDirection(g.board, g.size, dir);
    if (pos === null) sfx.error();
    else doSlide(pos);
  };

  const onPlace = (piece: number, cell: number): boolean => {
    const g = gameRef.current;
    if (g.completed || paused || !g.jigsaw) return false;
    firstMove();
    const ok = piece === cell;
    const placed = ok ? g.jigsaw.placed.map((v, i) => v || i === piece) : g.jigsaw.placed;
    ok ? sfx.correct() : sfx.error();
    if (ok) {
      setSelected(null);
      setHint(null);
      setHintMsg(null);
    }
    setAnnounce(ok ? `Piece placed! ${placed.filter(Boolean).length} of ${placed.length}.` : 'That piece doesn’t fit there.');
    commit({ ...g, jigsaw: { ...g.jigsaw, placed }, moves: g.moves + 1, started: true });
    return ok;
  };

  const requestHint = () => {
    const g = gameRef.current;
    if (g.completed || paused) return;
    if (g.mode === 'swap') {
      const h = swapHint(g.board);
      if (!h) return;
      setHint(h);
      setSelected(h.from);
      setHintMsg(HINT_TEXT.swap);
    } else if (g.mode === 'sliding') {
      const key = g.board.join(',');
      let plan = planRef.current;
      if (!plan || plan.key !== key || !plan.moves.length) {
        const fresh = slidingPlan(g.board, g.size, g.path);
        plan = fresh ? { key, moves: fresh.moves, method: fresh.method } : null;
        planRef.current = plan;
      }
      if (!plan) return;
      setHint({ from: plan.moves[0], to: emptyPosition(g.board, g.size) });
      setHintMsg(`${HINT_TEXT[plan.method]} ${plan.method !== 'retrace' ? `(${plan.moves.length} moves to go)` : ''}`);
    } else {
      const j = g.jigsaw!;
      const remaining = j.tray.filter((x) => !j.placed[x]);
      const piece = selected !== null && !j.placed[selected] ? selected : remaining[0];
      if (piece === undefined) return;
      setSelected(piece);
      setHint({ from: piece, to: piece });
      setHintMsg(HINT_TEXT.jigsaw);
    }
    sfx.hint();
    setAnnounce('Hint shown.');
    const next = { ...g, hints: g.hints + 1 };
    gameRef.current = next;
    setGame(next);
  };

  useEffect(() => {
    if (!hintMsg) return;
    const t = setTimeout(() => setHintMsg(null), 5000);
    return () => clearTimeout(t);
  }, [hintMsg]);

  const togglePause = () => {
    if (gameRef.current.completed) return;
    if (paused) {
      setPaused(false);
      if (gameRef.current.started) watch.start();
    } else {
      watch.pause();
      setPaused(true);
      void persist();
    }
  };

  const reset = (next: GameState) => {
    watch.reset(0);
    planRef.current = null;
    setSelected(null);
    setHint(null);
    setHintMsg(null);
    setPaused(false);
    gameRef.current = next;
    setGame(next);
  };
  const restart = () => !gameRef.current.completed && reset(restartGame(gameRef.current));
  const reshuffle = () => !gameRef.current.completed && reset(createGame(gameRef.current.mode, gameRef.current.difficulty));

  const toggleFs = () => {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  };

  const exit = async () => {
    watch.pause();
    await persist();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    p.onExit();
  };

  /* ---------- keyboard shortcuts ---------- */
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (p.modalOpen || victory || peek || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k === 'r') restart();
    else if (k === 's') reshuffle();
    else if (k === 'h') requestHint();
    else if (k === 'm') p.onSettings({ sound: !p.settings.sound });
    else if (k === 'f') toggleFs();
    else if (k === 'escape') {
      if (selected !== null) setSelected(null);
      else if (paused) togglePause();
    } else if (mode === 'sliding' && e.key.startsWith('Arrow') && !paused) {
      e.preventDefault();
      onSwipe(e.key.slice(5).toLowerCase() as Direction);
    } else return;
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const progress = progressPercent(mode, game.board, size, game.jigsaw?.placed);
  const diff = DIFFICULTIES[game.difficulty];
  const canFs = typeof document !== 'undefined' && document.fullscreenEnabled;

  const statItems = [
    { icon: <Footprints className="size-4" />, label: 'Moves', value: <span className="tabular-nums">{game.moves}</span> },
    { icon: <Clock className="size-4" />, label: 'Time', value: <GameTimer get={watch.get} running={watch.running} /> },
    { icon: <Target className="size-4" />, label: 'Done', value: <span className="tabular-nums">{progress}%</span> },
    { icon: <Lightbulb className="size-4" />, label: 'Hints', value: <span className="tabular-nums">{game.hints}</span> },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="mx-auto flex w-full max-w-7xl items-center gap-2 px-3 pt-3 pb-2 sm:px-5 sm:pt-4">
        <button className="icon-btn" onClick={exit} aria-label="Back to home (progress is saved)">
          <ArrowLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1 px-1">
          <div className="hidden sm:block">
            <Logo size="sm" />
          </div>
          <p className="truncate text-sm font-bold sm:hidden">{p.image.name}</p>
          <p className="text-muted-c flex items-center gap-1.5 truncate text-xs font-semibold sm:hidden">
            {diff.label} {diff.size}×{diff.size} · {MODE_INFO[mode].short}
          </p>
        </div>
        <span className="chip hidden sm:inline-flex">
          {diff.label} · {diff.size}×{diff.size}
        </span>
        <span className="chip hidden sm:inline-flex">{MODE_INFO[mode].title}</span>
        <button className="icon-btn" onClick={() => p.onSettings({ sound: !p.settings.sound })} aria-label={p.settings.sound ? 'Mute sounds' : 'Unmute sounds'} aria-keyshortcuts="M">
          {p.settings.sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        </button>
        {canFs && (
          <button className="icon-btn" onClick={toggleFs} aria-label={isFs ? 'Exit fullscreen' : 'Fullscreen'} aria-keyshortcuts="F">
            {isFs ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
          </button>
        )}
        <button className="icon-btn" onClick={p.onOpenSettings} aria-label="Settings">
          <SettingsIcon className="size-5" />
        </button>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-5 px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
          {/* compact stats (mobile / tablet) */}
          <div className="card grid grid-cols-4 gap-1 px-2 py-2 lg:hidden">
            {statItems.map((s) => (
              <div key={s.label} className="flex flex-col items-center">
                <span className="text-muted-c flex items-center gap-1 text-[11px] font-semibold tracking-wide uppercase">
                  <span aria-hidden>{s.icon}</span>
                  {s.label}
                </span>
                <span className="text-lg font-extrabold">{s.value}</span>
              </div>
            ))}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-lavender lg:hidden dark:bg-white/10" aria-hidden>
            <motion.div className="h-full rounded-full bg-success" animate={{ width: `${progress}%` }} />
          </div>

          <div ref={areaRef} className="relative grid min-h-0 flex-1 place-items-center">
            {area.width > 0 && (
              <div className="relative">
                {isJigsaw && game.jigsaw ? (
                  <JigsawBoard
                    size={size}
                    imageUrl={p.image.url}
                    layout={game.jigsaw.layout}
                    placed={game.jigsaw.placed}
                    tray={game.jigsaw.tray}
                    boardPx={boardPx}
                    trayPx={trayPx}
                    selected={selected}
                    hintPiece={hint ? hint.from : null}
                    guide={p.settings.jigsawGuide}
                    solved={solved}
                    disabled={paused || solved}
                    onSelect={(s) => {
                      setSelected(s);
                      if (s !== null) sfx.select();
                    }}
                    onPlace={onPlace}
                  />
                ) : (
                  <PuzzleBoard
                    mode={mode as 'swap' | 'sliding'}
                    size={size}
                    board={game.board}
                    imageUrl={p.image.url}
                    boardPx={boardPx}
                    selected={selected}
                    hint={hint}
                    showNumbers={p.settings.showNumbers}
                    solved={solved}
                    disabled={paused || solved}
                    flash={flash}
                    shake={shake}
                    onActivate={onActivate}
                    onSwap={doSwap}
                    onSwipe={onSwipe}
                  />
                )}

                <AnimatePresence>
                  {paused && (
                    <motion.div
                      className="absolute inset-0 z-50 grid place-items-center rounded-2xl bg-paper/80 backdrop-blur-xl dark:bg-night/85"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <div className="flex flex-col items-center gap-4 text-center">
                        <p className="text-3xl font-extrabold">Paused</p>
                        <p className="text-muted-c">Take a breather — the clock is stopped.</p>
                        <button className="btn-primary" onClick={togglePause} autoFocus>
                          <Play className="size-5 fill-current" aria-hidden /> Resume
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <AnimatePresence>
              {hintMsg && (
                <motion.div
                  role="status"
                  className="absolute top-2 left-1/2 z-40 flex w-max max-w-[92%] -translate-x-1/2 items-center gap-2 rounded-2xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lift dark:bg-white dark:text-ink"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Lightbulb className="size-4 shrink-0 text-accent" aria-hidden /> {hintMsg}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="lg:hidden">
            <GameControls paused={paused} disabled={solved} hints={game.hints} compact onPause={togglePause} onRestart={restart} onShuffle={reshuffle} onHint={requestHint} onPeek={() => setPeek(true)} />
          </div>
        </div>

        {/* desktop side panel */}
        <aside className="hidden w-80 shrink-0 flex-col gap-4 overflow-y-auto lg:flex" aria-label="Game info">
          <button className="card group relative overflow-hidden p-2 text-left" onClick={() => setPeek(true)} aria-label="Enlarge original image">
            <img src={p.image.url} alt="Original picture" className="aspect-square w-full rounded-2xl object-cover" />
            <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
              <Expand className="size-3.5" aria-hidden /> Enlarge
            </span>
          </button>
          <div className="card p-4">
            <p className="mb-3 truncate font-bold">{p.image.name}</p>
            <dl className="grid grid-cols-2 gap-3">
              {statItems.map((s) => (
                <div key={s.label} className="rounded-2xl bg-lavender/60 px-3 py-2 dark:bg-violet-500/10">
                  <dt className="text-muted-c flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
                    <span aria-hidden className="text-brand dark:text-violet-300">
                      {s.icon}
                    </span>
                    {s.label}
                  </dt>
                  <dd className="text-2xl font-extrabold">{s.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-lavender dark:bg-white/10" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Completion">
              <motion.div className="h-full rounded-full bg-success" animate={{ width: `${progress}%` }} />
            </div>
            {!game.started && !solved && <p className="text-muted-c mt-3 text-sm">The timer starts with your first move.</p>}
          </div>
          <div className="grid grid-cols-2 gap-2 [&>div]:contents">
            <GameControls paused={paused} disabled={solved} hints={game.hints} onPause={togglePause} onRestart={restart} onShuffle={reshuffle} onHint={requestHint} />
          </div>
          <p className="text-muted-c text-xs">
            {mode === 'swap' && 'Tap two tiles to swap, or drag one onto another. Keyboard: arrows to move, Enter to pick.'}
            {mode === 'sliding' && 'Tap a tile next to the gap, swipe, or use the arrow keys.'}
            {mode === 'jigsaw' && 'Drag pieces from the tray onto the board, or tap a piece then its spot.'} Shortcuts: H hint · P pause · R restart · S shuffle · M mute · F fullscreen.
          </p>
        </aside>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <Modal open={peek} onClose={() => setPeek(false)} title="Original picture">
        <img src={p.image.url} alt="The original picture" className="w-full rounded-2xl" />
      </Modal>

      <VictoryModal
        open={!!victory}
        info={victory}
        imageUrl={p.image.url}
        difficulty={game.difficulty}
        mode={mode}
        reduceMotion={p.settings.reduceMotion}
        onPlayAgain={p.onPlayAgain}
        onHarder={p.onHarder}
        onNewPuzzle={p.onNewPuzzle}
        onHome={p.onExit}
      />
    </div>
  );
}
