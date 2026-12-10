import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import GameScreen from './components/GameScreen';
import HomeScreen from './components/HomeScreen';
import SettingsModal from './components/SettingsModal';
import SetupScreen from './components/SetupScreen';
import { artworkBlob, DEFAULT_ARTWORK, type Artwork } from './lib/gallery';
import type { PuzzleImage } from './lib/image';
import { nextDifficulty, type Difficulty, type GameMode } from './lib/puzzle';
import { clearGame, loadGame, type GameState, type SavedGame } from './lib/savedGame';
import { applyTheme, loadSettings, saveSettings, type Settings } from './lib/settings';
import { setSoundEnabled } from './lib/sound';
import { applyAbandon, applyWin, clearStats, emptyStats, loadStats, saveStats, type Stats } from './lib/stats';

type Screen =
  | { name: 'home' }
  | { name: 'setup'; image: PuzzleImage; needsCrop: boolean; raw: PuzzleImage | null }
  | { name: 'game'; image: PuzzleImage; difficulty: Difficulty; mode: GameMode; saved: GameState | null; key: number };

const baseName = (n: string) => n.replace(/\.[a-z0-9]+$/i, '').slice(0, 60) || 'My photo';

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [stats, setStats] = useState<Stats>(loadStats);
  const [saved, setSaved] = useState<SavedGame | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  /* ---------- settings side effects ---------- */
  useEffect(() => {
    saveSettings(settings);
    applyTheme(settings.theme);
    setDark(document.documentElement.classList.contains('dark'));
    setSoundEnabled(settings.sound);
    document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion);
  }, [settings]);

  useEffect(() => {
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => {
      applyTheme('system');
      setDark(mq.matches);
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [settings.theme]);

  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  /* ---------- saved game ---------- */
  const refreshSaved = useCallback(() => {
    loadGame().then(setSaved);
  }, []);
  useEffect(() => {
    if (screen.name === 'home') refreshSaved();
  }, [screen.name, refreshSaved]);

  /* ---------- browser back button ---------- */
  useEffect(() => {
    if (screen.name !== 'home' && history.state?.screen !== screen.name) history.pushState({ screen: screen.name }, '');
  }, [screen.name]);
  useEffect(() => {
    const onPop = () => setScreen((s) => (s.name === 'home' ? s : { name: 'home' }));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const goHome = useCallback(() => {
    if (history.state?.screen) history.replaceState(null, '');
    setScreen({ name: 'home' });
    window.scrollTo({ top: 0 });
  }, []);

  /* ---------- flows ---------- */
  const startGame = useCallback(
    async (image: PuzzleImage, difficulty: Difficulty, mode: GameMode) => {
      // Replacing an unfinished game counts as abandoning it (breaks the streak).
      const existing = await loadGame();
      if (existing && existing.state.moves > 0) {
        setStats((s) => {
          const n = applyAbandon(s, existing.state.elapsedMs);
          saveStats(n);
          return n;
        });
      }
      await clearGame();
      setSaved(null);
      updateSettings({ lastDifficulty: difficulty, lastMode: mode });
      setScreen({ name: 'game', image, difficulty, mode, saved: null, key: Date.now() });
    },
    [updateSettings],
  );

  const onFile = (file: File) => {
    setUploadError(null);
    const raw: PuzzleImage = { url: URL.createObjectURL(file), blob: file, name: baseName(file.name), source: 'upload' };
    setScreen({ name: 'setup', image: raw, needsCrop: true, raw });
  };

  const imageFromArtwork = async (a: Artwork): Promise<PuzzleImage> => {
    const blob = await artworkBlob(a);
    return { url: URL.createObjectURL(blob), blob, name: a.title, source: 'gallery' };
  };

  const onPickArtwork = async (a: Artwork) => {
    const image = await imageFromArtwork(a);
    setScreen({ name: 'setup', image, needsCrop: false, raw: null });
  };

  const onQuickPlay = async () => startGame(await imageFromArtwork(DEFAULT_ARTWORK), 'easy', 'swap');

  const onContinue = () => {
    if (!saved) return;
    const image: PuzzleImage = { url: URL.createObjectURL(saved.image), blob: saved.image, name: saved.imageName, source: 'saved' };
    setScreen({ name: 'game', image, difficulty: saved.state.difficulty, mode: saved.state.mode, saved: saved.state, key: Date.now() });
  };

  const discardSaved = async () => {
    const existing = saved ?? (await loadGame());
    if (existing && existing.state.moves > 0) {
      setStats((s) => {
        const n = applyAbandon(s, existing.state.elapsedMs);
        saveStats(n);
        return n;
      });
    }
    await clearGame();
    setSaved(null);
  };

  const onWin = useCallback((g: GameState, timeMs: number) => {
    const res = applyWin(loadStats(), { mode: g.mode, difficulty: g.difficulty, timeMs, moves: g.moves, hints: g.hints });
    saveStats(res.stats);
    setStats(res.stats);
    return res;
  }, []);

  /* ---------- render ---------- */
  let content: React.ReactNode = null;
  if (screen.name === 'home') {
    content = (
      <HomeScreen
        saved={saved}
        stats={stats}
        uploadError={uploadError}
        dark={dark}
        onToggleTheme={() => updateSettings({ theme: dark ? 'light' : 'dark' })}
        onFile={onFile}
        onPickArtwork={onPickArtwork}
        onQuickPlay={onQuickPlay}
        onContinue={onContinue}
        onDiscard={discardSaved}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    );
  } else if (screen.name === 'setup') {
    content = (
      <SetupScreen
        key={screen.image.url}
        image={screen.image}
        needsCrop={screen.needsCrop}
        difficulty={settings.lastDifficulty}
        mode={settings.lastMode}
        onBack={goHome}
        onCropped={(blob) => setScreen({ ...screen, image: { url: URL.createObjectURL(blob), blob, name: screen.image.name, source: 'upload' }, needsCrop: false })}
        onRecrop={() => screen.raw && setScreen({ ...screen, image: screen.raw, needsCrop: true })}
        onStart={(d, m) => startGame(screen.image, d, m)}
      />
    );
  } else {
    const s = screen;
    content = (
      <GameScreen
        key={s.key}
        image={s.image}
        difficulty={s.difficulty}
        mode={s.mode}
        saved={s.saved}
        settings={settings}
        modalOpen={settingsOpen}
        onSettings={updateSettings}
        onOpenSettings={() => setSettingsOpen(true)}
        onExit={goHome}
        onPlayAgain={() => startGame(s.image, s.difficulty, s.mode)}
        onHarder={() => startGame(s.image, nextDifficulty(s.difficulty) ?? s.difficulty, s.mode)}
        onNewPuzzle={goHome}
        onWin={onWin}
      />
    );
  }

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      {content}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={updateSettings}
        hasSavedGame={!!saved || screen.name === 'game'}
        onDeleteSaved={() => {
          void discardSaved();
          if (screen.name === 'game') {
            setSettingsOpen(false);
            goHome();
          }
        }}
        onResetStats={() => {
          clearStats();
          setStats(emptyStats());
        }}
      />
    </MotionConfig>
  );
}
