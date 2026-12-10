import { Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Settings, Theme } from '../lib/settings';
import { Modal, Switch } from './ui';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  hasSavedGame: boolean;
  onDeleteSaved: () => void;
  onResetStats: () => void;
}

export default function SettingsModal(p: Props) {
  const [confirm, setConfirm] = useState<'saved' | 'stats' | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const themes: { v: Theme; label: string; icon: React.ReactNode }[] = [
    { v: 'light', label: 'Light', icon: <Sun className="size-4" /> },
    { v: 'dark', label: 'Dark', icon: <Moon className="size-4" /> },
    { v: 'system', label: 'Auto', icon: <Monitor className="size-4" /> },
  ];

  return (
    <Modal
      open={p.open}
      onClose={() => {
        setConfirm(null);
        setDone(null);
        p.onClose();
      }}
      title="Settings"
    >
      <div className="flex flex-col gap-5">
        <div>
          <p className="mb-2 font-semibold" id="theme-label">
            Appearance
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-zinc-100 p-1 dark:bg-white/5" role="radiogroup" aria-labelledby="theme-label">
            {themes.map((t) => (
              <button
                key={t.v}
                role="radio"
                aria-checked={p.settings.theme === t.v}
                onClick={() => p.onChange({ theme: t.v })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition ${
                  p.settings.theme === t.v ? 'bg-white text-brand shadow-sm dark:bg-night dark:text-violet-300' : 'text-muted-c'
                }`}
              >
                <span aria-hidden>{t.icon}</span> {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-black/5 dark:divide-white/5">
          <Switch label="Sound effects" description="Taps, swaps and a little fanfare" checked={p.settings.sound} onChange={(v) => p.onChange({ sound: v })} />
          <Switch label="Tile numbers" description="Show numbers and ✓ marks on tiles" checked={p.settings.showNumbers} onChange={(v) => p.onChange({ showNumbers: v })} />
          <Switch label="Reduce motion" description="Calmer animations, no confetti" checked={p.settings.reduceMotion} onChange={(v) => p.onChange({ reduceMotion: v })} />
          <Switch label="Jigsaw guide image" description="Faint picture under the jigsaw board" checked={p.settings.jigsawGuide} onChange={(v) => p.onChange({ jigsawGuide: v })} />
        </div>

        <div className="rounded-2xl bg-red-50/70 p-4 dark:bg-red-500/5">
          <p className="mb-3 font-semibold">Your data</p>
          <p className="text-muted-c mb-3 text-sm">Everything is stored only in this browser.</p>
          {confirm ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold">{confirm === 'saved' ? 'Delete your unfinished game?' : 'Reset all statistics and records? This can’t be undone.'}</p>
              <div className="flex gap-2">
                <button className="btn-ghost flex-1 py-2" onClick={() => setConfirm(null)}>
                  Cancel
                </button>
                <button
                  className="btn flex-1 bg-red-600 py-2 text-white hover:bg-red-700"
                  onClick={() => {
                    if (confirm === 'saved') p.onDeleteSaved();
                    else p.onResetStats();
                    setDone(confirm === 'saved' ? 'Saved game deleted.' : 'Statistics reset.');
                    setConfirm(null);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button className="btn-ghost flex-1 py-2 text-sm text-red-700 dark:text-red-300" onClick={() => setConfirm('saved')} disabled={!p.hasSavedGame}>
                <Trash2 className="size-4" aria-hidden /> Delete saved game
              </button>
              <button className="btn-ghost flex-1 py-2 text-sm text-red-700 dark:text-red-300" onClick={() => setConfirm('stats')}>
                <Trash2 className="size-4" aria-hidden /> Reset statistics
              </button>
            </div>
          )}
          <p role="status" className="mt-2 text-sm font-semibold text-success-700 dark:text-success">
            {done}
          </p>
        </div>
      </div>
    </Modal>
  );
}
