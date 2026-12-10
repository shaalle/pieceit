# PieceIt — Any picture. A new puzzle.

A browser photo-puzzle game. Upload any photo (or pick a built-in artwork), crop it to a square, and solve it as a **Swap**, **Sliding** or **Classic Jigsaw** puzzle at 3×3, 4×4, 5×5 or 8×8.
Everything runs locally: no backend, no accounts, and images never leave the device.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (vitest)
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build
```

## Structure

- `src/lib/` holds the game logic, kept separate from the UI and covered by unit tests
  - `puzzle.ts`: shuffling, swapping, sliding moves, solvability, A* solver, hints, completion
  - `jigsaw.ts`: interlocking piece geometry (shared bezier edges) and canvas piece cutting
  - `stats.ts`: personal records per mode and difficulty (LocalStorage)
  - `savedGame.ts`: the unfinished game and its image Blob (IndexedDB)
  - `gallery.ts`: 16 procedurally generated artworks in 6 categories (no external URLs)
  - `sound.ts`: Web Audio synthesized effects
- `src/components/`: HomeScreen, ImageUploader, ImageCropper, PuzzleGallery, DifficultySelector,
  GameModeSelector, PuzzleBoard, PuzzleTile, JigsawBoard, GameTimer, GameControls, VictoryModal,
  StatisticsPanel, SettingsModal, SetupScreen, GameScreen

## Notes on hints

- **Swap:** highlights a misplaced tile and the spot it belongs in. Following the hints always solves the puzzle.
- **Sliding:** 3×3 uses an optimal A* solver. 4×4 and 5×5 use a bounded weighted A*. Otherwise the hint retraces the
  recorded shuffle path, which is always a valid route to the solution. The hint message says which method was used.
- **Jigsaw:** highlights a piece and its destination.

Keyboard shortcuts: H hint, P pause, R restart, S shuffle, M mute, F fullscreen, arrow keys (move or navigate), Enter (select).
