# Handoff to Claude Code

Date: 2026-12-21

## Status
- Requirements approved by the owner (`docs/REQUIREMENTS.md`).
- Architecture written and reviewed by an Opus advisor; review folded in (`docs/ARCHITECTURE.md`).
- README, LICENSE (MIT), CHANGELOG, CLAUDE.md in place.
- **No application code yet.** Start at build-order step 1.

## Owner context
- Physics and maths teacher. Draws lots of circuits, diagrams and derivations live in class.
- Teaches on Google Meet by sharing a Chrome tab. Uses a stylus.
- Wants boards saved as notes, and Google Drive save/open (`drive.file` scope).
- Future: real-time circuit simulation on drawn circuits; more teaching modules.
- Wants requirements agreed before building; prefers to approve plans first.
- Working style requested: **Sonnet builds, Opus advises/reviews.**

## Open question to ask the owner first
Which stylus device? (Windows pen laptop, Wacom/pen tablet on a PC, or an iPad/Android tablet.) Meet *tab* sharing only exists on desktop Chrome; on tablets the whole screen must be shared. This affects input tuning.

## Next steps (from ARCHITECTURE.md build order)
1. `index.html`, `css/app.css`, `js/core/`: scene + command history, viewport (pan/zoom, world units), layered canvases (bg, objects bitmap, module layers, live desynchronized, overlay), input policy.
2. Pen, highlighter, eraser (pressure, smoothing, RDP simplify on commit), undo/redo, pages, background grid.
3. IndexedDB autosave, JSON import/export, `migrate()`, fixture tests.
4. Select/move, shapes, text, laser pointer, clean mode (H), PNG export.
5. Ports/attachment, stickies, connectors.
6. Circuit symbols, wires, junctions, netlist + unit tests. Freeze format v1.
7. KaTeX equations (vendored), image assets.
8. Notes library, PDF and handout export.
9. Google Drive (GIS token model; owner must create an OAuth client ID — write the setup guide in README).
10. Measuring tools, shape snap, stamps, diagram parts.

Suggested first prompt in Claude Code:
> Read CLAUDE.md and docs/HANDOFF.md, ask me the stylus question, then implement build-order steps 1–2 and show me how to run it.
