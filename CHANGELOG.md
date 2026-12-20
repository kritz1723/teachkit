# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]
### Added
- Build step 5: sticky notes (N; tap to add and type, five colours, ink stays on top) and connectors (C; drag between notes or boxes). Connectors stay attached when things move, always use the facing sides, and are removed with the note they point to (undo brings both back).
- Attachment points (ports) on notes, rectangles and ellipses; shown while using the connector tool.

### Added
- Build step 4: select and move (tap, Shift+tap, drag a box; recolour; Delete; double tap to edit), shapes (line, arrow, rectangle, ellipse; Shift keeps them straight), text (tap to type, tap again to edit), laser pointer (K), Save page as image (PNG).
- New toolbar layout: tools on the left, options for the active tool at the top (bottom on phones), board actions top right, undo/redo with pages and zoom bottom right.
### Changed
- The eraser removes ink, shapes and text only, so it can't wipe out circuits or sticky notes by accident.
- Rectangle/ellipse line width is stored as `sw` (their `w`/`h` are the size).

### Added
- Autosave (build step 3): boards save automatically to IndexedDB in the browser (works offline) and reopen on load; save indicator in the bottom bar; Ctrl+S saves immediately.
- Board menu: rename, Save to file (`.teachkit.json`), Open file, New board.
- Format loader with `migrate()` (fills missing fields, refuses newer versions with a clear message, per-type migrate hooks) and a v1 fixture with tests.

### Fixed
- Board showing as solid black on some Windows/Android GPUs: the low-latency (desynchronized) ink canvas is now off by default and available as an experimental setting.

### Added
- Core (build step 1): board format v1 scene, serialisable commands with exact undo/redo,
  per-page pan/zoom viewport, layered canvases (bg, objects, live desynchronized, overlay),
  stylus-first input policy (pointer capture, coalesced + predicted events, palm rejection,
  pen eraser end and side button, two-finger pan/zoom), module registry for types and tools.
- Whiteboard (build step 2): pressure-sensitive pen with smoothing and RDP simplification,
  highlighter (drawn under ink), stroke eraser, undo/redo, pages, plain/grid/graph/lined backgrounds,
  clean mode (H), zoom controls.
- Settings panel (stored per device): pen pressure, smoothing, side button, finger drawing,
  live input readout and Windows Ink tip for pen tablets.
- Phone and tablet layout; finger drawing until a pen is used.
- Unit tests for history and geometry (`npm test`).
- GitHub Actions workflow that runs the tests and deploys to GitHub Pages.
- Requirements, architecture (advisor-reviewed) and handoff docs.
- README, MIT licence, CLAUDE.md for Claude Code.
