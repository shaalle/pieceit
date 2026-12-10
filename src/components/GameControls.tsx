import { Eye, Lightbulb, Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  paused: boolean;
  disabled: boolean;
  hints: number;
  compact?: boolean;
  onPause: () => void;
  onRestart: () => void;
  onShuffle: () => void;
  onHint: () => void;
  onPeek?: () => void;
}

function Ctl({ icon, label, kbd, onClick, disabled, accent, badge }: { icon: ReactNode; label: string; kbd?: string; onClick: () => void; disabled?: boolean; accent?: boolean; badge?: number }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-keyshortcuts={kbd}
      className={`group relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-xs font-semibold ring-1 transition active:scale-95 disabled:opacity-40 ${
        accent
          ? 'bg-accent text-ink shadow-[0_4px_0_0_#b45309] ring-transparent hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#b45309]'
          : 'bg-white text-ink shadow-soft ring-black/5 hover:text-brand dark:bg-night-card dark:text-zinc-100 dark:ring-white/10 dark:hover:text-violet-300'
      }`}
    >
      <span aria-hidden className="transition group-hover:-translate-y-0.5">{icon}</span>
      <span className="truncate">{label}</span>
      {kbd && <kbd className="text-muted-c absolute top-1 right-1.5 hidden text-[10px] font-medium lg:block" aria-hidden>{kbd}</kbd>}
      {!!badge && (
        <span className="absolute -top-1.5 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white dark:bg-white dark:text-ink" aria-label={`${badge} hints used`}>
          {badge}
        </span>
      )}
    </button>
  );
}

export default function GameControls(p: Props) {
  return (
    <div className="flex w-full gap-2" role="toolbar" aria-label="Game controls">
      <Ctl icon={p.paused ? <Play className="size-5" /> : <Pause className="size-5" />} label={p.paused ? 'Resume' : 'Pause'} kbd="P" onClick={p.onPause} disabled={p.disabled} />
      <Ctl icon={<RotateCcw className="size-5" />} label="Restart" kbd="R" onClick={p.onRestart} disabled={p.disabled} />
      <Ctl icon={<Shuffle className="size-5" />} label="Shuffle" kbd="S" onClick={p.onShuffle} disabled={p.disabled} />
      {p.onPeek && <Ctl icon={<Eye className="size-5" />} label="Peek" onClick={p.onPeek} />}
      <Ctl icon={<Lightbulb className="size-5" />} label="Hint" kbd="H" onClick={p.onHint} disabled={p.disabled || p.paused} accent badge={p.hints} />
    </div>
  );
}
