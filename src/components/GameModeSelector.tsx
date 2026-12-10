import { ArrowLeftRight, Move, Puzzle } from 'lucide-react';
import type { ReactNode } from 'react';
import type { GameMode } from '../lib/puzzle';

export const MODE_INFO: Record<GameMode, { title: string; short: string; desc: string; icon: ReactNode; badge?: string }> = {
  swap: { title: 'Swap Puzzle', short: 'Swap', desc: 'Tap two tiles or drag one onto another to trade places.', icon: <ArrowLeftRight className="size-6" /> },
  sliding: { title: 'Sliding Puzzle', short: 'Sliding', desc: 'One gap, lots of thinking. Slide tiles next to the empty space.', icon: <Move className="size-6" /> },
  jigsaw: { title: 'Classic Jigsaw', short: 'Jigsaw', desc: 'Interlocking pieces. Drag from the tray and snap them into place.', icon: <Puzzle className="size-6" />, badge: 'New' },
};

export default function GameModeSelector({ value, onChange }: { value: GameMode; onChange: (m: GameMode) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-bold">Game mode</legend>
      <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
        {(Object.keys(MODE_INFO) as GameMode[]).map((m) => {
          const info = MODE_INFO[m];
          const active = value === m;
          return (
            <button
              key={m}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(m)}
              className={`relative flex items-start gap-3 rounded-3xl p-4 text-left ring-2 transition hover:-translate-y-0.5 sm:flex-col ${
                active ? 'bg-lavender ring-brand dark:bg-violet-500/15' : 'bg-white ring-black/5 hover:ring-violet-300 dark:bg-night-card dark:ring-white/10'
              }`}
            >
              <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${active ? 'bg-brand text-white' : 'bg-lavender text-brand dark:bg-violet-500/15 dark:text-violet-300'}`} aria-hidden>
                {info.icon}
              </span>
              <span>
                <span className="flex items-center gap-2 font-bold">
                  {info.title}
                  {info.badge && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-ink uppercase">{info.badge}</span>}
                </span>
                <span className="text-muted-c mt-0.5 block text-sm">{info.desc}</span>
              </span>
              {active && <span className="sr-only">(selected)</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
