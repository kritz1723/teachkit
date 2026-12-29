# Handoff to Claude Code (ChalkLab, formerly TeachKit)

Date: 2026-12-29

**Latest (toolbar and eraser):** options box placed by `UI.placeOpts`; part eraser in `js/core/cut.js` (`cut` on objects, `cuttable` types); `tapPick` (pen tap picks pictures and simulations) and `weight` (thickness after drawing) type hooks; More box and pins in `js/core/more.js` (setting `pins`); tool pictures in `js/core/toolicons.js`. Still to try on a real pen tablet.

## Status
- **Physics first release (2026-12-29)**: topic cards (`js/modules/physics/topics.js`; every new tool needs a card and a chapter, a test checks), `bodies11.js` (free-body diagram, centre of mass, moment of inertia), `kirchhoff.js` (pure `kirchhoff()` and `working()`; the sheet stores its own copy of the circuit in `params.c`, re-read on request). Other subjects' first items in `docs/TOOL-KITS.md` wait for the owner.
- **Rest of the Physics list (2026-12-29)**: `measure11.js` (errors, significant figures, dimensions), `networks12.js` (series and parallel, glass slab), `stepsheet.js` (a picture with its working below, one line at a time), four more practicals in `labs.js` (14 now), five more numericals in `numbers.js`. The Physics list is finished; the owner chooses the next subject.
- **Maths first release (2026-12-29)**: plots take optional `data` (points) and `tab` (table of values), see the top of `graphs/index.js`; `maths/trig.js` (unit circle, heights and distances), `fractions.js`, `worked.js` (13 numericals; `own` in `sims/steps.js` lets a teacher type the problem). `simkit.js`, `steps.js` and `stepsheet.js` now live in `js/modules/sims/`, for every subject; `rich()` draws `{3/4}` as a fraction.
- **Physics lessons (2026-12-24)**: `js/modules/physics/` has a ready-made lesson for all 28 CBSE chapters (Class 11 and 12) and 59 new simulations of our own (owner: nothing embedded from other sites, no copied art or code). `lessonkit.js` lays pages out from short lists; `simkit.js` holds the shared drawing helpers; `chapters.js` holds the titles and links to the official NCERT files (book button > This lesson). Equation sizes are measured beforehand in `eqsizes.js`: a changed or new equation must be measured again with `texToSvg` (a unit test fails if one is missing). The owner has not yet reviewed the lessons.
- **Chemistry first release (2026-12-29), built**: ions and corrected formulas, structures from names (`chemistry/organic.js`), dot and cross, 3D shapes, 17 numericals, 17 apparatus set-ups (`chemistry/setups.js`, plain board parts in one group).
- **Newest (2026-12-23), all built and live**: covers, class tools, graph plotter, physics and chemistry simulations, chemistry kit, question bank with exit quiz and lesson plans (`modules/lessons/`), more physics and maths, and kits for biology, history and geography, and languages. How they fit together: ARCHITECTURE, "Objects with controls". Not tried yet with a real pen tablet.
- **Feedback**: in-app form (`js/shell/feedback.js`) -> relay (`tools/feedback-relay/Code.gs`, Google Apps Script with a fine-grained token, Issues only) -> GitHub issue (labels `feedback` + `idea|problem|new|praise`) -> `.github/workflows/feedback.yml` saves `feedback/<year>/<n>.md` on main (bot commit; Pages deploy ignores `feedback/**`). `RELAY` is empty until the owner deploys the script; meanwhile the form opens a prefilled issue (`.github/ISSUE_TEMPLATE/feedback.yml`).
- **Classes**: `note.class` (optional string, kept by `normalise`); class names in localStorage `chalklab.classes` (`js/shell/classes.js`); `app.newBoard({cls,title})`, `setBoardClass`, `patchBoard(id, patch)`, `duplicateBoard(id)`, `openNewNote(note)`. Home groups by class (`settings.homeClass`).
- **Bundles (2026-12-26)**: `js/modules/bundles/`: `model.js` (pure: order, days, bundle to pages), `editor.js` (window), `index.js` (Home section, panel on the board). Own IndexedDB `chalklab-bundles`. An Insert tool that draws something has `make()`, which returns the object; one without it only opens something. `app.useInsert(id)` runs a tool from anywhere.
- **Physics by chapter (2026-12-26)**: `placeIn()` in `js/modules/physics/chapters.js` says which chapter a tool is in (new plain simulations go in its `TOOLS` list; a test checks). Core stays neutral: any kit may have `parts` (`js/core/catalog.js`).
- **Draw it step by step (2026-12-24)**: `js/modules/classroom/sketch.js` runs a type's own `render()` through a stand-in canvas context that lets the first n paints through and draws part of the next, so new types get it for free; `replay.js` `draw(ids)` plays it, `app.partly` holds what is half drawn. Drawing order is the order `render()` paints in.
- **Virtual practicals (2026-12-24)**: `js/modules/physics/labkit.js` (panel, readings, line fit) and `labs.js` (the ten experiments). Readings are saved in `params.rows`; `params.seed` fixes the hidden real values and the small errors, so do not reorder the `truth` calls. `fresh()` gives each new one its own seed.
- **Derivations and numericals (2026-12-24)**: `js/modules/sims/steps.js` (the panel, drawn as a `still` simulation), content in `derive11.js`, `derive12.js` and `numbers.js`. How far a panel is uncovered is never saved. A numerical saves only its `seed`; the same seed must keep giving the same numbers, so do not reorder the `pick` calls. `withSteps` adds them to each chapter's lesson.
- **Handwriting to text (2026-12-24)**: `js/modules/board/handwriting.js`; the Claude call, costs and monthly limit moved from circuits to `js/core/claude.js` and are shared. Tested only with a stand-in for Claude, not a real key.
- **Pens and class tools (2026-12-24)**: `js/modules/board/pens.js, wheel.js, zoomarea.js`, magic ink in `whiteboard/laser.js`, `js/modules/classroom/studentview.js` (a pop-up the app draws into through `app.mirror`), `notes.js` (page `notes`), `studentcopy.js`. Not tried in a real Google Meet call or with a real pen button.
- **Board basics (2026-12-24)**: `js/modules/board/` (arrange, pages, paper), `js/core/ink.js` (dark boards: colours are saved as on white paper and changed only while drawing, through a hook on the canvas context; types with `ownPaper` are left alone), `js/core/clip.js`. New optional fields: page `paper`, `notes`; object `locked`, `group`, `z`. New commands: `movePage`, `reorder`.
- **Spotlight, replay, lesson summary (2026-12-24)**: `js/modules/classroom/` `spotlight.js` (canvas overlay; `app.shades` keeps taps from reaching covers in the dark, `app.grabs` drags the light), `replay.js` + `replayplan.js` (object order = drawing order; uses `app.hidden` and the live layer, never changes the board), `lessonsum.js` + `points.js` (collects text and equations, `texPlain` for messages).
- **NCERT pages on the board (2026-12-24)**: owner wanted the chapter itself on the board, not a link. `insert.js` shows the chapter's pages as pictures (`showPages`, `put-pick`); chapters are matched to library files by name (`fileOf` in `physics/chapters.js`, `officialOf` in `lessonlinks.js`); `zip.js` reads zips. `getChapter` tries a direct fetch, then falls back to download-and-add. Not known yet: whether ncert.nic.in allows the direct fetch (could not be reached from the build container), and nothing has been tried with a real NCERT file.
- **Books on the board**: `js/modules/material/booktools.js` (open book, outline with section ends, `clipOf`, `pagesFor`, `lessonNote`), `insert.js` (From a book dialog; `app.topActions` button), `prep.js` (Lesson from marks; `app.prepLesson`). `marks.all()` added.
- **Tool kits**: `app.registerKit({id,label,about})`; tools, templates and extraSettings carry `kit`; `app.kitOn(id)`, `app.setKit(id,on)` (settings key `kitsOff`, a list), `app.visibleTools`, `app.visibleTemplates`; bus event `kits`. Circuits registers kit `circuits`.
  - `js/core/kits.js`: usual set (`kitsOff`) and a board's own (`note.kits`, optional; missing = usual). `startBoard` asks from the UI only; `app.newBoard()` never asks. First-time question once (`kitsPicked`); `askKits: false` stops asking on new boards. `app.kitOn` follows the open board. `app.useOff(id)` adds a kit and uses the tool.
  - Insert and More show a long subject (chapters, or over 20 tools) as one row; `catalog.js` has `isLong`, `kinds`, `search`, `offKits`. Insert remembers `insSubject`, `insGroup`, `insPart`, `insRecent`.
  - Specialists' plan for what to add, waiting for the owner's choice: `docs/TOOL-KITS.md`.
- **Updates**: `js/shell/update.js` fetches `js/build.js?check=<time>` (the service worker skips `?check`), compares the stamped commit/number, shows an Update tab button; `apply()` saves, `reg.update()`, drops old `chalklab-*` caches (keeps vendor and the new build's), refetches the page with `cache: 'reload'`, reloads. Never automatic.
- **Build info**: `js/build.js` (`version` by hand; deploy fills number, commit, built). Shown on Home and in Settings; attached to feedback.
- Arrows: heads end/start/both, filled/open/mid, dashed/dotted, curved (`shapes.js`, optional fields).
- Owner: ChalkLab is for any subject (2026-12-21). Keep core subject-neutral; kits like circuits are modules.
- **M4 done**: clip a diagram or problem from a book onto the board (Material reader > Clip), name and save marks, open the book from a clip at the exact box. Clip pictures live in the board's `assets`, so boards and saved files carry them.
- **M3 done**: Material library and reader (`js/modules/material/`). Books import into the browser (IndexedDB `chalklab-books`) or are read in place from a linked PC folder (Chrome/Edge). pdf.js 6.5.438 vendored in `vendor/`. Books are private: `.gitignore` blocks `*.pdf`; test PDFs are generated in the scratchpad, never committed.
- Simulation arrows: one direction only (fixed key; electron flow is a setting); overlapping wires show net current (`flowSegments`).
- Google sign-in with boards saved to each user's Drive: done; the client ID is in place.
- **M1.5 done**: Home tab (opens first; setting to open on last board), board previews, owner's logo in `icons/` (originals in `icons/source/`, not deployed).
- **M2 done**: installable from the website (manifest, icons in `icons/`, `sw.js` offline network-first, Install button). Chrome reports no installability errors.
- **Renamed to ChalkLab; M1 done** (shell with Board and Material tabs, module registry, links). Owner approved (2026-12-20): name ChalkLab, install-from-website first, books from a PC folder *and* imported, order M1–M4 then recognition R1–R3. Owner will use their own Claude API key and wants cost monitoring (per-conversion cost, monthly totals, budget) before deciding long term.
- Requirements approved by the owner (`docs/REQUIREMENTS.md`).
- Architecture written and reviewed by an Opus advisor; review folded in (`docs/ARCHITECTURE.md`).
- README, LICENSE (MIT), CHANGELOG, CLAUDE.md in place.
- **Build steps 1 and 2 done** (core + pen/highlighter/eraser, undo/redo, pages, backgrounds, settings panel).
- Owner's stylus: **pen tablet on a PC** (Windows Ink needed for pressure). Must also be testable on mobile.
- Deploy: GitHub Actions workflow `.github/workflows/pages.yml` deploys `main` to GitHub Pages
  (owner sets Settings > Pages > Source: GitHub Actions once).
- Speed on full pages: a spatial index was not needed. The eraser redraws only the patch it touched (`app.invalidateArea`); writing stays at full frame rate with 5,000 strokes.
- Deploy step rewrites relative imports to `?v=<sha>` in the deployed copy only (Pages caches files 10 min); source stays build-free. Board menu lists recent boards (`storage.listNotes`), a first slice of the step 8 library.
- **Simulation POC done** (`circuits/solver.js` MNA DC solver, `sim.js` overlay, `wirecurrent.js` per-wire current for direction arrows; tests in `tests/solver.test.js`). Only parts + wires simulate; freehand ink does not. Sample circuits in `circuits/samples.js` via the core `app.templates` hook (Board menu, `?sample=<id>`).
- **Build step 6 done**: circuit symbols, wires, junctions, value editor, netlist + tests. **Format v1 is frozen** (`tests/fixtures/v1-all-types.json` must always load).
- **Build step 5 done**: ports/attachment system, sticky notes, connectors (port 'auto').
- **Build step 4 done**: select/move, shapes, text, laser, PNG export, new toolbar layout. No resize/rotate handles for shapes yet.
- **Build step 3 done**: IndexedDB autosave of the current board, JSON save/open, `migrate()`, v1 fixture tests. Older boards stay in IndexedDB when a new board is started; the notes library to browse them is step 8.

## Owner context
- Physics and maths teacher. Draws lots of circuits, diagrams and derivations live in class.
- Teaches on Google Meet by sharing a Chrome tab. Uses a stylus.
- Wants boards saved as notes, and Google Drive save/open (`drive.file` scope).
- Future: real-time circuit simulation on drawn circuits; more teaching modules.
- Wants requirements agreed before building; prefers to approve plans first.
- Working style requested: **Sonnet builds, Opus advises/reviews.**

## Answered
Stylus: pen tablet on a PC. Owner will add more devices later, so input behaviour lives in the settings panel, not in code.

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

All ten steps and R1–R3 are built (2026-12-23). What is left:
- **Google Drive**: on since 2026-12-24 (client ID in `js/modules/drive/config.js`). Google accepts it from the live site; saving has only run against a stand-in, so the owner still has to try it with a real account. `localhost` is not on the owner's list of origins.
- **Circuit reading**: try real drawings with the owner's Claude key and use the in-app comparison to choose the default model (now Opus). So far it has only run against a stand-in.
- **Feedback without a GitHub account**: the owner puts the relay script online (`tools/feedback-relay/README.md`) and its URL goes into `RELAY` in `js/shell/feedback.js`.
- **ChalkLab login (backlog since 2026-12-26; ask the owner before starting)**: the owner wants boards on any device, and the login need not be Google. Google sign-in failed for them (403, app still in Testing) and may still be fixed with Publish app. Plan discussed, not approved to create:
  - Supabase email and password, in a project of its own (free plan; ask which organisation, never touch other projects). Board files in its file storage, not in the database; every table and file limited to its owner by row-level security; a space limit per teacher.
  - Keep the storage calls behind one small file so files can move to Cloudflare R2 (10 GB free) later. `js/modules/drive/sync.js` takes `drive` and `local` as arguments, so its rules can be used again.
  - Boards, bundles, question bank and lesson plans follow the teacher. Books, student names and API keys stay on the device. The app still works without an account. Hide the Google button once this is live.
  - Also needed: privacy page, "Delete my account", and a sending email account (SMTP), because Supabase's own mail only reaches the organisation's members. Free projects pause after about a week of little use.
- **Windows installer (M5)** is done: ARCHITECTURE, "M5".
- **Known limits**: PDF sheets are pictures, so their text cannot be selected; circuit symbols do not resize; Simulate needs the Circuits kit on.
