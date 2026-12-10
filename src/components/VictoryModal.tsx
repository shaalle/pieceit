import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { ArrowUpCircle, Clock, Footprints, Home, ImagePlus, Lightbulb, RotateCcw, Share2, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DIFFICULTIES, formatTime, nextDifficulty, type Difficulty, type GameMode } from '../lib/puzzle';
import { MODE_INFO } from './GameModeSelector';
import { Modal } from './ui';

export interface VictoryInfo {
  timeMs: number;
  moves: number;
  hints: number;
  newBestTime: boolean;
  newBestMoves: boolean;
  firstWin: boolean;
  par: number | null;
  streak: number;
}

const MESSAGES = [
  ['Picture perfect!', 'Every piece exactly where it belongs.'],
  ['Nailed it!', 'That was some seriously smooth puzzling.'],
  ['Masterpiece restored!', 'The museum would like a word.'],
  ['You cracked it!', 'Your brain deserves a little snack.'],
  ['Brilliant!', 'Not a single piece out of place.'],
  ['Puzzle pro!', 'Shall we turn it up a notch?'],
  ['Flawless finish!', 'Pixel-perfect, tile by tile.'],
  ['Well pieced!', 'That satisfying final click.'],
] as const;

interface Props {
  open: boolean;
  info: VictoryInfo | null;
  imageUrl: string;
  difficulty: Difficulty;
  mode: GameMode;
  reduceMotion: boolean;
  onPlayAgain: () => void;
  onHarder: () => void;
  onNewPuzzle: () => void;
  onHome: () => void;
}

export default function VictoryModal(p: Props) {
  const [msg] = useState(() => MESSAGES[Math.floor(Math.random() * MESSAGES.length)]);
  const [shared, setShared] = useState<string | null>(null);
  const harder = nextDifficulty(p.difficulty);

  useEffect(() => {
    if (!p.open || p.reduceMotion) return;
    const colors = ['#7C3AED', '#EDE9FE', '#22C55E', '#F59E0B', '#ffffff'];
    confetti({ particleCount: 140, spread: 80, origin: { y: 0.65 }, colors, disableForReducedMotion: true });
    const end = Date.now() + 1200;
    let raf = 0;
    const frame = () => {
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0, y: 0.7 }, colors, disableForReducedMotion: true });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1, y: 0.7 }, colors, disableForReducedMotion: true });
      if (Date.now() < end) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      confetti.reset();
    };
  }, [p.open, p.reduceMotion]);

  const shareText = useMemo(() => {
    if (!p.info) return '';
    return `🧩 I solved a ${DIFFICULTIES[p.difficulty].label} ${MODE_INFO[p.mode].title} (${DIFFICULTIES[p.difficulty].size}×${DIFFICULTIES[p.difficulty].size}) in ${formatTime(p.info.timeMs)} with ${p.info.moves} moves on PieceIt! Any picture. A new puzzle.`;
  }, [p.info, p.difficulty, p.mode]);

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'PieceIt', text: shareText, url });
        setShared('Thanks for sharing!');
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${url}`);
      setShared('Result copied to your clipboard!');
    } catch {
      setShared(shareText);
    }
  };

  const info = p.info;
  return (
    <Modal open={p.open} onClose={p.onHome} title={msg[0]} wide hideTitle dismissible={false}>
      {info && (
        <div className="flex flex-col items-center text-center">
          <motion.div
            className="relative -mt-1 mb-4 w-44 sm:w-52"
            initial={{ rotate: -8, scale: 0.6, opacity: 0 }}
            animate={{ rotate: -3, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          >
            <img src={p.imageUrl} alt="Your completed puzzle" className="aspect-square w-full rounded-3xl object-cover shadow-lift ring-4 ring-white dark:ring-night-line" />
            <motion.span
              className="absolute -top-3 -right-3 grid size-12 place-items-center rounded-full bg-accent text-ink shadow-lg"
              initial={{ scale: 0 }}
              animate={{ scale: 1, rotate: [0, -12, 12, 0] }}
              transition={{ delay: 0.35, type: 'spring' }}
              aria-hidden
            >
              <Trophy className="size-6" />
            </motion.span>
          </motion.div>

          <motion.h2 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="text-3xl font-extrabold tracking-tight">
            {msg[0]}
          </motion.h2>
          <p className="text-muted-c mt-1">{msg[1]}</p>
          <p className="chip mt-3">
            {DIFFICULTIES[p.difficulty].label} · {MODE_INFO[p.mode].title}
          </p>

          {(info.newBestTime || info.newBestMoves || info.firstWin) && (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4, type: 'spring' }} className="mt-4 flex flex-wrap justify-center gap-2">
              {info.firstWin && <Badge text="First win at this level!" />}
              {info.newBestTime && <Badge text="New best time!" />}
              {info.newBestMoves && <Badge text="Fewest moves ever!" />}
            </motion.div>
          )}

          <dl className="mt-5 grid w-full grid-cols-3 gap-2 sm:gap-3">
            <Stat icon={<Clock className="size-5" />} label="Time" value={formatTime(info.timeMs)} />
            <Stat icon={<Footprints className="size-5" />} label="Moves" value={String(info.moves)} sub={info.par !== null ? `best possible ${info.par}` : undefined} />
            <Stat icon={<Lightbulb className="size-5" />} label="Hints" value={String(info.hints)} />
          </dl>
          {info.streak > 1 && <p className="mt-3 text-sm font-semibold text-orange-700 dark:text-orange-300">🔥 {info.streak} puzzles in a row!</p>}

          <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
            <button className="btn-primary" onClick={p.onPlayAgain} data-autofocus>
              <RotateCcw className="size-5" aria-hidden /> Play again
            </button>
            {harder ? (
              <button className="btn-secondary" onClick={p.onHarder}>
                <ArrowUpCircle className="size-5" aria-hidden /> Try {DIFFICULTIES[harder].label} ({DIFFICULTIES[harder].size}×{DIFFICULTIES[harder].size})
              </button>
            ) : (
              <button className="btn-secondary" disabled>
                <Sparkles className="size-5" aria-hidden /> Max difficulty!
              </button>
            )}
            <button className="btn-secondary" onClick={p.onNewPuzzle}>
              <ImagePlus className="size-5" aria-hidden /> New puzzle
            </button>
            <button className="btn-secondary" onClick={share}>
              <Share2 className="size-5" aria-hidden /> Share results
            </button>
          </div>
          <button className="btn-ghost mt-2" onClick={p.onHome}>
            <Home className="size-5" aria-hidden /> Home
          </button>
          <p className="text-sm font-semibold text-success-700 dark:text-success" role="status">
            {shared}
          </p>
        </div>
      )}
    </Modal>
  );
}

function Badge({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
      <Sparkles className="size-4" aria-hidden /> {text}
    </span>
  );
}

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-lavender/70 p-3 dark:bg-violet-500/10">
      <dt className="text-muted-c flex items-center justify-center gap-1 text-xs font-semibold tracking-wide uppercase">
        <span aria-hidden className="text-brand dark:text-violet-300">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="text-2xl font-extrabold tabular-nums">{value}</dd>
      {sub && <dd className="text-muted-c text-[11px] leading-tight">{sub}</dd>}
    </div>
  );
}
