import { Check } from 'lucide-react';
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from '../lib/puzzle';

export default function DifficultySelector({ value, onChange, imageUrl }: { value: Difficulty; onChange: (d: Difficulty) => void; imageUrl: string }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-bold">Difficulty</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup">
        {DIFFICULTY_ORDER.map((d) => {
          const { size, label, blurb } = DIFFICULTIES[d];
          const active = value === d;
          const line = `calc(100% / ${size})`;
          return (
            <button
              key={d}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(d)}
              className={`group relative rounded-3xl p-2.5 text-left ring-2 transition hover:-translate-y-0.5 ${
                active ? 'bg-lavender ring-brand dark:bg-violet-500/15' : 'bg-white ring-black/5 hover:ring-violet-300 dark:bg-night-card dark:ring-white/10'
              }`}
            >
              <span className="relative block aspect-square overflow-hidden rounded-2xl">
                <img src={imageUrl} alt="" className="size-full object-cover" draggable={false} />
                <span
                  className="absolute inset-0"
                  aria-hidden
                  style={{
                    backgroundImage: `linear-gradient(to right, rgba(255,255,255,.85) 2px, transparent 2px), linear-gradient(to bottom, rgba(255,255,255,.85) 2px, transparent 2px)`,
                    backgroundSize: `${line} ${line}`,
                    backgroundPosition: '-1px -1px',
                  }}
                />
                {active && (
                  <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-brand text-white shadow" aria-hidden>
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="mt-2 flex items-baseline justify-between gap-1 px-1">
                <span className="font-bold">{label}</span>
                <span className="text-muted-c text-xs font-semibold tabular-nums">
                  {size}×{size}
                </span>
              </span>
              <span className="text-muted-c block px-1 text-xs">
                {size * size} pieces · {blurb}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
