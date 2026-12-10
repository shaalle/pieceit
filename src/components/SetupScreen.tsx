import { motion } from 'motion/react';
import { ArrowLeft, Crop, Play } from 'lucide-react';
import { useState } from 'react';
import type { PuzzleImage } from '../lib/image';
import { DIFFICULTIES, type Difficulty, type GameMode } from '../lib/puzzle';
import DifficultySelector from './DifficultySelector';
import GameModeSelector, { MODE_INFO } from './GameModeSelector';
import ImageCropper from './ImageCropper';
import { Logo } from './ui';

interface Props {
  image: PuzzleImage;
  needsCrop: boolean;
  difficulty: Difficulty;
  mode: GameMode;
  onBack: () => void;
  onCropped: (blob: Blob) => void;
  onRecrop: () => void;
  onStart: (difficulty: Difficulty, mode: GameMode) => void;
}

export default function SetupScreen(p: Props) {
  const [difficulty, setDifficulty] = useState<Difficulty>(p.difficulty);
  const [mode, setMode] = useState<GameMode>(p.mode);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
      <header className="flex items-center gap-3 py-4 sm:py-6">
        <button className="icon-btn" onClick={p.onBack} aria-label="Back to home">
          <ArrowLeft className="size-5" />
        </button>
        <Logo size="sm" />
      </header>

      {p.needsCrop ? (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="crop-title">
          <div className="mb-6 text-center">
            <p className="chip mb-2">Step 1 of 2</p>
            <h1 id="crop-title" className="text-3xl font-extrabold tracking-tight">
              Frame your puzzle
            </h1>
            <p className="text-muted-c mt-1">Drag, pinch or scroll to choose the perfect square.</p>
          </div>
          <ImageCropper src={p.image.url} onCancel={p.onBack} onDone={p.onCropped} />
        </motion.section>
      ) : (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-8" aria-labelledby="setup-title">
          <div className="grid items-center gap-6 sm:grid-cols-[220px_1fr]">
            <div className="relative mx-auto w-48 sm:w-full">
              <img src={p.image.url} alt="Your puzzle picture" className="aspect-square w-full -rotate-2 rounded-3xl object-cover shadow-lift ring-4 ring-white dark:ring-night-line" />
              {p.image.source === 'upload' && (
                <button className="icon-btn absolute -right-2 -bottom-2" onClick={p.onRecrop} aria-label="Crop again">
                  <Crop className="size-5" />
                </button>
              )}
            </div>
            <div className="text-center sm:text-left">
              {p.image.source === 'upload' && <p className="chip mb-2">Step 2 of 2</p>}
              <h1 id="setup-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Looking good! How tough should it be?
              </h1>
              <p className="text-muted-c mt-2 truncate">{p.image.name}</p>
            </div>
          </div>

          <DifficultySelector value={difficulty} onChange={setDifficulty} imageUrl={p.image.url} />
          <GameModeSelector value={mode} onChange={setMode} />

          <div className="sticky bottom-3 z-10 sm:static">
            <button className="btn-primary w-full py-4 text-lg" onClick={() => p.onStart(difficulty, mode)}>
              <Play className="size-6 fill-current" aria-hidden /> Start {DIFFICULTIES[difficulty].label} {MODE_INFO[mode].short} puzzle
            </button>
          </div>
        </motion.section>
      )}
    </div>
  );
}
