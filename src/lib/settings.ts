import type { Difficulty, GameMode } from './puzzle';

export type Theme = 'light' | 'dark' | 'system';

export interface Settings {
  theme: Theme;
  sound: boolean;
  showNumbers: boolean;
  reduceMotion: boolean;
  jigsawGuide: boolean;
  lastDifficulty: Difficulty;
  lastMode: GameMode;
}

const KEY = 'pieceit:settings:v1';

export const defaultSettings: Settings = {
  theme: 'system',
  sound: true,
  showNumbers: false,
  reduceMotion: false,
  jigsawGuide: true,
  lastDifficulty: 'easy',
  lastMode: 'swap',
};

export function loadSettings(): Settings {
  try {
    return { ...defaultSettings, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121019' : '#7C3AED');
}
