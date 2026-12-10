import { motion } from 'motion/react';
import { ArrowLeftRight, Clock, Hand, Lightbulb, Moon, Move, Play, Puzzle, Settings as SettingsIcon, ShieldCheck, Sun, Trash2, Upload, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ARTWORKS, artworkThumb, type Artwork } from '../lib/gallery';
import { DIFFICULTIES, formatTime, progressPercent } from '../lib/puzzle';
import type { SavedGame } from '../lib/savedGame';
import type { Stats } from '../lib/stats';
import ImageUploader from './ImageUploader';
import { MODE_INFO } from './GameModeSelector';
import PuzzleGallery from './PuzzleGallery';
import StatisticsPanel from './StatisticsPanel';
import { Logo, SectionTitle } from './ui';

interface Props {
  saved: SavedGame | null;
  stats: Stats;
  uploadError: string | null;
  dark: boolean;
  onToggleTheme: () => void;
  onFile: (f: File) => void;
  onPickArtwork: (a: Artwork) => void;
  onQuickPlay: () => void;
  onContinue: () => void;
  onDiscard: () => void;
  onOpenSettings: () => void;
}

/** Animated hero art: tiles of the featured artwork drifting into place. */
function HeroPuzzle() {
  const art = ARTWORKS[0];
  const url = useMemo(() => artworkThumb(art), [art]);
  const [solved, setSolved] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setSolved((s) => !s), 2600);
    return () => clearInterval(t);
  }, []);
  const order = [4, 0, 7, 2, 8, 5, 1, 6, 3];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[380px]" aria-hidden>
      <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-violet-300/50 via-fuchsia-200/40 to-amber-200/50 blur-2xl dark:from-violet-600/30 dark:via-fuchsia-600/20 dark:to-amber-500/20" />
      <div className="card relative size-full overflow-hidden p-2.5">
        <div className="relative size-full">
          {order.map((tile, pos) => {
            const at = solved ? tile : pos;
            return (
              <motion.div
                key={tile}
                className="absolute size-1/3 p-[3px]"
                animate={{ left: `${(at % 3) * 33.333}%`, top: `${Math.floor(at / 3) * 33.333}%`, padding: solved ? 0 : 3 }}
                transition={{ type: 'spring', stiffness: 160, damping: 18, delay: solved ? tile * 0.05 : 0 }}
              >
                <motion.div
                  className="size-full shadow-md"
                  animate={{ borderRadius: solved ? 0 : 14 }}
                  style={{ backgroundImage: `url(${url})`, backgroundSize: '300% 300%', backgroundPosition: `${(tile % 3) * 50}% ${Math.floor(tile / 3) * 50}%` }}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
      <motion.div className="card absolute -bottom-4 -left-4 flex items-center gap-2 px-4 py-2.5 font-bold" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }}>
        <span className="grid size-7 place-items-center rounded-full bg-success text-white">✓</span> Solved in 0:42
      </motion.div>
      <motion.div className="card absolute -top-3 -right-3 flex items-center gap-2 px-4 py-2.5 text-sm font-bold" animate={{ y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity }}>
        <Zap className="size-4 text-accent" /> 9 pieces
      </motion.div>
    </div>
  );
}

function ContinueCard({ saved, onContinue, onDiscard }: { saved: SavedGame; onContinue: () => void; onDiscard: () => void }) {
  const url = useMemo(() => URL.createObjectURL(saved.image), [saved]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const g = saved.state;
  const pct = progressPercent(g.mode, g.board, g.size, g.jigsaw?.placed);
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center" aria-label="Continue last game">
      <img src={url} alt="" className="size-20 shrink-0 rounded-2xl object-cover shadow-md" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-brand dark:text-violet-400">Continue where you left off</p>
        <p className="truncate text-lg font-bold">{saved.imageName}</p>
        <p className="text-muted-c text-sm">
          {DIFFICULTIES[g.difficulty].label} · {MODE_INFO[g.mode].title} · {g.moves} moves · {formatTime(g.elapsedMs)}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-lavender dark:bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
          <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="flex gap-2">
        <button className="icon-btn" onClick={onDiscard} aria-label="Discard saved game">
          <Trash2 className="size-5" />
        </button>
        <button className="btn-primary flex-1" onClick={onContinue}>
          <Play className="size-5 fill-current" aria-hidden /> Continue
        </button>
      </div>
    </motion.section>
  );
}

function HowToPlay() {
  const steps = [
    { icon: <Upload className="size-5" />, title: 'Pick a picture', text: 'Upload any photo, paste one, or choose from the built-in gallery. Crop it to a square.' },
    { icon: <Puzzle className="size-5" />, title: 'Choose your challenge', text: 'From a cosy 3×3 to an epic 8×8, in swap, sliding or jigsaw mode.' },
    { icon: <Hand className="size-5" />, title: 'Put it back together', text: 'Tap, drag, swipe or use the keyboard. Stuck? Ask for a hint.' },
  ];
  const modes = [
    { ...MODE_INFO.swap, icon: <ArrowLeftRight className="size-5" />, tip: 'Tap a tile, then tap where it belongs. Arrow keys + Enter work too.' },
    { ...MODE_INFO.sliding, icon: <Move className="size-5" />, tip: 'Tap a tile next to the gap, swipe, or press arrow keys.' },
    { ...MODE_INFO.jigsaw, icon: <Puzzle className="size-5" />, tip: 'Drag a piece onto the board, or tap a piece and then its spot.' },
  ];
  return (
    <section aria-labelledby="how-title">
      <SectionTitle eyebrow="How to play" title="Three steps to bliss" />
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="card relative p-5">
            <span className="absolute top-4 right-5 text-4xl font-black text-lavender dark:text-white/5" aria-hidden>
              {i + 1}
            </span>
            <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-brand text-white" aria-hidden>
              {s.icon}
            </span>
            <h3 className="font-bold">{s.title}</h3>
            <p className="text-muted-c text-sm">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {modes.map((m) => (
          <div key={m.title} className="rounded-3xl bg-lavender/70 p-5 dark:bg-violet-500/10">
            <p className="mb-1 flex items-center gap-2 font-bold text-brand-700 dark:text-violet-300">
              {m.icon} {m.title}
            </p>
            <p className="text-sm">{m.tip}</p>
          </div>
        ))}
      </div>
      <p className="text-muted-c mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Lightbulb className="size-4 text-accent" aria-hidden /> Shortcuts: <kbd className="font-semibold">H</kbd> hint · <kbd className="font-semibold">P</kbd> pause ·{' '}
          <kbd className="font-semibold">R</kbd> restart · <kbd className="font-semibold">M</kbd> mute · <kbd className="font-semibold">F</kbd> fullscreen
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-4" aria-hidden /> The timer starts on your first move.
        </span>
      </p>
    </section>
  );
}

export default function HomeScreen(p: Props) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex items-center justify-between py-4 sm:py-6">
        <Logo />
        <div className="flex gap-2">
          <button className="icon-btn" onClick={p.onToggleTheme} aria-label={p.dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {p.dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          <button className="icon-btn" onClick={p.onOpenSettings} aria-label="Settings">
            <SettingsIcon className="size-5" />
          </button>
        </div>
      </header>

      <main className="flex flex-col gap-14 sm:gap-20">
        <section className="grid items-center gap-10 pt-2 lg:grid-cols-[1.1fr_1fr] lg:pt-8">
          <div>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="chip mb-4">
              Any picture. A new puzzle.
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl"
            >
              Turn any photo into a <span className="relative whitespace-nowrap text-brand dark:text-violet-400">puzzle.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-muted-c mt-4 max-w-xl text-lg text-pretty">
              Your holiday snaps, your pets, your favourite places — sliced into satisfying tiles you swap, slide or snap back together. Everything stays on your device.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-6 flex flex-col gap-4">
              {p.saved && <ContinueCard saved={p.saved} onContinue={p.onContinue} onDiscard={p.onDiscard} />}
              <ImageUploader onFile={p.onFile} error={p.uploadError} />
              <button className="btn-ghost self-start px-2 text-brand dark:text-violet-300" onClick={p.onQuickPlay}>
                <Zap className="size-5" aria-hidden /> No photo handy? Play a quick puzzle now
              </button>
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, type: 'spring' }} className="hidden px-6 sm:block">
            <HeroPuzzle />
          </motion.div>
        </section>

        <PuzzleGallery onPick={p.onPickArtwork} />
        <StatisticsPanel stats={p.stats} />
        <HowToPlay />
      </main>

      <footer className="text-muted-c mt-16 flex flex-col items-center gap-2 text-center text-sm">
        <Logo size="sm" />
        <p className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-4 text-success-700 dark:text-success" aria-hidden /> Your photos never leave your device. No accounts, no uploads.
        </p>
      </footer>
    </div>
  );
}
