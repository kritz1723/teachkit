# TeachKit

A browser-based teaching toolkit for physics and maths, built for teaching online by sharing a browser tab in Google Meet, with a stylus.

> **Status:** planning complete, application code not started yet. See [docs/HANDOFF.md](docs/HANDOFF.md).

**Module 1: Whiteboard** (in development). Infinite canvas, pressure-sensitive pen, highlighter, eraser, undo/redo, pages, autosave, circuit symbols, equations, notes and Google Drive saving (see [build order](docs/ARCHITECTURE.md#build-order)).

## Run it

TeachKit is plain HTML, CSS and JavaScript with no build step. Because it uses ES modules, open it through a local web server rather than by double-clicking the file:

```bash
git clone https://github.com/kritz1723/teachkit
cd teachkit
python3 -m http.server 8000
# open http://localhost:8000 in Chrome
```

## Teaching in Google Meet

1. Open TeachKit in its own Chrome tab.
2. In Meet, choose **Present → A tab** and pick the TeachKit tab.
3. Press **H** to hide the toolbar for a clean view.

## Controls (planned)

| Action | Stylus / mouse | Key |
|---|---|---|
| Pen | draw | P |
| Highlighter | draw | L |
| Eraser | pen's eraser end or barrel button | E |
| Pan | two fingers, or hold Space and drag, or middle mouse | Space |
| Zoom | pinch, or Ctrl + scroll | Ctrl +/- , 0 to reset |
| Undo / redo | | Ctrl+Z / Ctrl+Y |
| Next / previous page | | PageDown / PageUp |
| Hide toolbar | | H |

## Project docs

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture and build order](docs/ARCHITECTURE.md)
- [Changelog](CHANGELOG.md)

## Licence

MIT. See [LICENSE](LICENSE).
