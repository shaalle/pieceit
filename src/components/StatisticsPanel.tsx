import { Clock, Flame, Footprints, Heart, Hourglass, Trophy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { DIFFICULTIES, DIFFICULTY_ORDER, formatTime, type GameMode } from '../lib/puzzle';
import { recordKey, summarize, type Stats } from '../lib/stats';
import { MODE_INFO } from './GameModeSelector';
import { SectionTitle } from './ui';

function Tile({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tone}`} aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-muted-c truncate text-xs font-semibold tracking-wide uppercase">{label}</p>
        <p className="truncate text-xl font-extrabold tabular-nums">{value}</p>
      </div>
    </div>
  );
}

const keyLabel = (key: string) => {
  const [mode, diff] = key.split(':') as [GameMode, keyof typeof DIFFICULTIES];
  return `${DIFFICULTIES[diff]?.label ?? diff} ${MODE_INFO[mode]?.short ?? mode}`;
};

export default function StatisticsPanel({ stats }: { stats: Stats }) {
  const s = summarize(stats);
  const [mode, setMode] = useState<GameMode>('swap');

  return (
    <section aria-labelledby="records-title">
      <SectionTitle eyebrow="Your records" title="Personal bests" />
      {s.total === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-8 text-center">
          <Trophy className="size-10 text-accent" aria-hidden />
          <p className="text-lg font-bold">No records yet</p>
          <p className="text-muted-c max-w-sm">Finish your first puzzle and your best times, fewest moves and streaks will show up here.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Tile icon={<Trophy className="size-5" />} tone="bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" label="Puzzles solved" value={String(s.total)} />
            <Tile
              icon={<Clock className="size-5" />}
              tone="bg-lavender text-brand-700 dark:bg-violet-500/15 dark:text-violet-300"
              label={s.fastest ? `Fastest · ${keyLabel(s.fastest.key)}` : 'Fastest time'}
              value={s.fastest ? formatTime(s.fastest.ms) : '—'}
            />
            <Tile
              icon={<Footprints className="size-5" />}
              tone="bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
              label={s.fewest ? `Fewest moves · ${keyLabel(s.fewest.key)}` : 'Fewest moves'}
              value={s.fewest ? String(s.fewest.moves) : '—'}
            />
            <Tile icon={<Heart className="size-5" />} tone="bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300" label="Favorite difficulty" value={s.favorite ? DIFFICULTIES[s.favorite].label : '—'} />
            <Tile
              icon={<Flame className="size-5" />}
              tone="bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
              label={`Win streak · best ${stats.bestStreak}`}
              value={String(stats.currentStreak)}
            />
            <Tile icon={<Hourglass className="size-5" />} tone="bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300" label="Total playtime" value={formatTime(stats.totalPlaytimeMs)} />
          </div>

          <div className="card mt-4 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">By mode & difficulty</h3>
              <div className="flex gap-1 rounded-2xl bg-zinc-100 p-1 dark:bg-white/5" role="tablist" aria-label="Game mode">
                {(Object.keys(MODE_INFO) as GameMode[]).map((m) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => setMode(m)}
                    className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition ${mode === m ? 'bg-white text-brand shadow-sm dark:bg-night dark:text-violet-300' : 'text-muted-c'}`}
                  >
                    {MODE_INFO[m].short}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-c">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Difficulty</th>
                    <th className="py-2 pr-3 font-semibold">Solved</th>
                    <th className="py-2 pr-3 font-semibold">Best time</th>
                    <th className="py-2 pr-3 font-semibold">Fewest moves</th>
                    <th className="py-2 font-semibold">Avg time</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {DIFFICULTY_ORDER.map((d) => {
                    const r = stats.records[recordKey(mode, d)];
                    return (
                      <tr key={d} className="border-t border-black/5 dark:border-white/5">
                        <td className="py-2.5 pr-3 font-semibold">
                          {DIFFICULTIES[d].label} <span className="text-muted-c font-normal">{DIFFICULTIES[d].size}×{DIFFICULTIES[d].size}</span>
                        </td>
                        <td className="py-2.5 pr-3">{r?.completed ?? 0}</td>
                        <td className="py-2.5 pr-3">{r?.bestTimeMs != null ? formatTime(r.bestTimeMs) : '—'}</td>
                        <td className="py-2.5 pr-3">{r?.bestMoves ?? '—'}</td>
                        <td className="py-2.5">{r?.completed ? formatTime(r.totalTimeMs / r.completed) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
