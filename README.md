# PieceIt

**Any picture. A new puzzle.**

PieceIt turns any photo into a puzzle, right in your browser. Upload a picture (or pick one of 16 built-in artworks), crop it to a square, and solve it as a **Swap**, **Sliding** or **Classic Jigsaw** puzzle at 3×3, 4×4, 5×5 or 8×8.
Nothing is uploaded anywhere: there's no backend and no account, and your images never leave your device.

![PieceIt home screen](docs/screenshots/home.webp)

## Screenshots

| Swap puzzle | Sliding puzzle with a hint |
| --- | --- |
| ![Swap puzzle](docs/screenshots/swap.webp) | ![Sliding puzzle](docs/screenshots/sliding.webp) |
| **Classic jigsaw (dragging a piece)** | **Victory** |
| ![Jigsaw puzzle](docs/screenshots/jigsaw.webp) | ![Victory screen](docs/screenshots/victory.webp) |
| **Choose difficulty and mode** | **Dark mode** |
| ![Setup screen](docs/screenshots/setup.webp) | ![Dark mode](docs/screenshots/dark.webp) |

### On a phone

<p>
  <img src="docs/screenshots/mobile-home.webp" alt="Home on a phone" width="250" />
  <img src="docs/screenshots/mobile-swap.webp" alt="Swap puzzle on a phone" width="250" />
  <img src="docs/screenshots/mobile-jigsaw.webp" alt="Jigsaw on a phone" width="250" />
</p>

### Gallery and records

![Built-in gallery](docs/screenshots/gallery.webp)
![Personal records](docs/screenshots/records.webp)

## Features

- **Three modes**
  - Swap: tap two tiles or drag one onto another.
  - Sliding: classic one-gap puzzle, always solvable.
  - Jigsaw: interlocking pieces you drag from a tray, with snapping.
- **Four difficulties:** Easy 3×3, Medium 4×4, Hard 5×5 and Expert 8×8.
- **Your photos:** JPEG, PNG or WebP up to 20 MB, by drag and drop, file picker or paste. A cropper lets you pan, zoom (including pinch) and rotate.
- **Hints**
  - Swap: shows a misplaced tile and where it belongs.
  - Sliding: the shortest solution on 3×3, a solver route on 4×4 and 5×5, otherwise a guaranteed retrace of the shuffle.
  - Jigsaw: shows a piece and its spot.
- **Game screen:** moves, a live timer (starts on your first move and pauses when you pause or leave the tab), progress, restart, shuffle, peek at the original, sound toggle and fullscreen.
- **Victory:** confetti, a varied congratulations message, time, moves, hints, the best possible move count, and badges for personal bests. You can play again, step up the difficulty, start a new puzzle or share your result.
- **Records:** puzzles solved, fastest time, fewest moves, favourite difficulty, winning streak and total playtime, kept separately for each mode and difficulty. They're stored in LocalStorage.
- **Saved game:** your unfinished game, including its image, is saved in IndexedDB so you can continue later. You can delete saved data and statistics in Settings.
- **Accessibility:** full keyboard play, visible focus, screen-reader labels and announcements, reduced-motion support, and optional tile numbers and ✓ marks so status never relies on colour alone.
- **Display:** light and dark themes, and layouts for phone, tablet and desktop.

**Keyboard shortcuts**

| Key | Action |
| --- | --- |
| H | Hint |
| P | Pause |
| R | Restart |
| S | Shuffle |
| M | Mute |
| F | Fullscreen |
| Arrow keys | Move tiles (sliding) or move between tiles (swap, jigsaw) |
| Enter | Select |

## Tech

React 19, Vite, TypeScript, Tailwind CSS 4, Motion, Canvas API, Lucide icons and canvas-confetti, with Vitest for tests.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # type-check + production build in dist/
npm run preview    # serve the production build
```

## Project structure

- **`src/lib/`:** pure game logic, kept separate from the UI and unit-tested.
  - `puzzle.ts`: shuffling, swaps, sliding moves, solvability, the A* solver, hints and completion detection.
  - `jigsaw.ts`: interlocking piece geometry (shared Bézier edges) and cutting pieces on a canvas.
  - `stats.ts`, `savedGame.ts`, `settings.ts`: persistence.
  - `gallery.ts`: 16 procedurally drawn artworks in 6 categories, so the game works offline.
  - `sound.ts`: synthesized Web Audio effects.
- **`src/components/`:** HomeScreen, ImageUploader, ImageCropper, PuzzleGallery, DifficultySelector, GameModeSelector, PuzzleBoard, PuzzleTile, JigsawBoard, GameTimer, GameControls, VictoryModal, StatisticsPanel, SettingsModal, SetupScreen and GameScreen.

## Deployment

Every push to `main` runs the tests, builds the app and deploys it to GitHub Pages through `.github/workflows/deploy.yml`.
To turn this on, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
