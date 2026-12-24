# Architecture (v1, reviewed; ChalkLab shell added in M1)

## Layout
```
index.html
css/app.css
js/shell/                ChalkLab shell: tabs, module registry, links between modules
js/core/                 board engine (Module 1): scene, commands/history, viewport, layers, input, storage
js/modules/whiteboard/   tools: pen, highlighter, eraser, shapes, text, sticky, connector, laser, select
js/modules/circuits/     symbol definitions, wire tool, junctions, netlist, solver, simulation, samples
js/modules/material/     Material tab: books, marks, clips into the board (M3/M4)
js/modules/equations/    KaTeX equation blocks (KaTeX vendored locally)
tests/                   format fixtures and netlist unit tests
```

## ChalkLab shell and modules
One app instance (`js/main.js`) hosts modules through `Shell` (`js/shell/shell.js`):
- **Board** is Module 1 and always the first tab. Its engine is `core/app.js` + `core/ui.js`.
- A module object can have any of:
  - `install(app)`: extends the board (tools, object types with render/bounds/hitTest/ports/migrate, settings, selection actions, templates).
  - `tab: { label, icon, mount(el, shell), show?(), hide?() }`: a full view of its own (e.g. Material).
  - `links: { open(ref, shell) }`: answers links `{ module, ...details }`, so a board object can point into a module
    (a clip opening its book page). `shell.open(ref)` routes them. This is how modules integrate.
- While another tab shows, the board is suspended (`app.suspended`): no shortcuts, panels closed, simulation stopped.
- `#<tab>` in the address opens a tab (e.g. `#material`).
- Saved-data names stay from the TeachKit days for compatibility: IndexedDB `teachkit`, settings key `teachkit.settings.v1`,
  file `kind: "teachkit-note"`. New exported files are named `*.chalklab.json`; any `.json` board opens.

## Objects with controls
- **Inspector** (`core/inspector.js`): a type with `controls(o, app)` gets a panel when one is selected (`null` = no panel). It returns `{title, rows}`; `control(o, key, value)` returns the patch, `action(o, name, app)` runs a button. Every change is one undo step.
- **Tool list** (`core/catalog.js`): Home and the Insert panel show `app.inserts` by subject. Give each new tool a `hint` (one short line: what the teacher can do); entries without one are listed as ready-drawn parts.
- **Taps and grabs**: `app.taps` (fn(pt) returns true to consume the tap) and `app.grabs` (fn(pt) returns a tool for the drag) let an object react whatever tool is active, e.g. a play button or a point on a graph.
- **View only, never saved**: which covers are open, and a simulation's time and playing state.
- **Covers** (`modules/classroom/cover.js`): type `cover`, `zIndex` 2, drawn and hit last. `app.covers` keeps the open ones.
- **Graphs** (`modules/graphs/`): type `plot`; `expr.js` parses, `curves.js` samples and traces.
- **Simulations** (`modules/sims/`): type `sim {kind, params}`. Add more with `addSims({kind: {kit, label, H, params, rows, draw, ...}})` and `insertSims`; `step(rt, p, dt)` for ones that move particle by particle.
- **Hide and reveal on a sheet** (`modules/sims/labels.js`): `labelled({kit, label, about, parts, picture})` makes a picture with labels in two columns. Any sheet can add `tap(p, x, y, rt)` (returns true, or params to change) and `next(p, rt)` (the full stop key, through `app.reveals`). What is open is in `rt.open`, never saved; exports set `rt.cover` to `open` or `closed`.
- **Biology, maths, humanities, languages** (`modules/<name>/`): all are sheets on this framework. Pure, tested parts: `genes.js`, `geo.js`, `stats.js`, `events.js`, `countries.js`, `words.js`.
- **Lesson material**: `note.material` lists books and page ranges kept with a board (`material/lessonlinks.js`): names and page numbers only, never the file. A link finds its book by id, or by name and size on another device. `material/add.js` turns pictures into a PDF.
- **Ready-made lessons**: a template with `plan: true, ready: true` is listed on Home under "Ready-made lessons" (`sims/thermolesson.js`). Equations in one need their size in ems: measure with `texToSvg`.
- **Maps**: outlines in `vendor/world-atlas-2.0.2/` (Natural Earth, public domain), loaded the first time a map is drawn; `ready()` makes exports wait for them. The world is Equal Earth, regions are Lambert equal-area.
- **Lessons** (`modules/lessons/`): question bank and own lesson plans in IndexedDB `chalklab-lessons`; `app.bank`, `app.lessonPlans`.
- **Chemistry** (`modules/chemistry/`): `elements.js`, `formula.js`, `mol.js` and `ph.js` are pure and tested. Types `element {z}` and `mol {atoms: [[symbol, x, y]], bonds: [[i, j, order]], s, look}`. Lab equipment is `diagrams/glassware.js`, ordinary `part` objects with `params {level, col}`.

## Units
1 world unit = 1 CSS px at zoom 1. Circuit values are stored as SI numbers.

## Board format (version 1)
```
Note  { v:1, id, title, subject, tags[], created, updated, modules[], assets{}, pages: Page[],
        driveFileId?, driveModified? }
Page  { id, bg:'plain'|'grid'|'graph'|'lined', grid:20, view:{x,y,zoom}, objects: Obj[] }
Obj   { id (crypto.randomUUID), type, ...fields }
  stroke    { pts:[x,y,p,...] (2 dp, RDP-simplified), color, w, kind:'pen'|'hl' }
  shape     { kind:'line'|'arrow', x1,y1,x2,y2, color, w }
  shape     { kind:'rect'|'ellipse', x,y,w,h,rot, color, sw, fill? }    sw = line width (w/h are the size)
  text      { x,y,text,size,color }
  equation  { x,y,tex,size,color }
  sticky    { x,y,w,h,text,color }                      ports: n,e,s,w
  connector { from:{id,port}, to:{id,port}, color }    port 'auto' = nearest facing sides, re-chosen on move
  symbol    { kind, x,y, rot:0|90|180|270, flip, label, params:{R:4700} }   ports from symbol definition
  junction  { x,y }                                     port: 'j'  (dot drawn only where 3+ wires meet)
  wire      { pts:[[x,y]...], from?:{id,port}, to?:{id,port}, hv:'h'|'v' }   drawn as an L between its ends
  image     { x,y,w,h, assetId }                        blob stored in IndexedDB by hash
```

### Attachment (one system for stickies and circuits)
Any type may declare `ports()` in local coordinates. Connectors and wires reference `{id, port}`.
When an object moves, the core moves every attached end.

### Circuits
- Symbol definitions declare terminals with polarity names (`+`/`-`, `anode`/`cathode`, else `a`/`b`).
- A wire ending on the middle of another wire splits it and inserts a junction. Crossing wires without a junction are not connected.
- Netlist = union-find over `symbolId:port` and junction ids joined by wires. Ground is a node.
- Values typed as "4.7k" are parsed to SI; display text is generated. `label` (R1) is separate from `id`.
- Hand-drawn (ink) circuits do not simulate; the UI says so.

## Core rules
- Every change is a serialisable command patch (add / remove / update) so undo, redo and later sync are exact.
- Each object caches a `Path2D` and bounding box (never saved). A coarse grid spatial index culls drawing and eraser hits.
- Render layers in fixed order: `bg`, `objects` (bitmap redrawn on commit or view change), module layers (own animation loop allowed, e.g. simulator), `live` (desynchronized canvas only when the user enables low-latency ink; on some GPUs a transparent desynchronized canvas renders solid black), `overlay` (laser, selection).
- Scene-change event bus: modules (e.g. simulator) subscribe.
- Per-type hooks registered by modules: `render`, `bounds`, `hitTest`, `ports`, `migrate`.
- `migrate(note)` upgrades by version on load. **Format v1 is frozen** (since build step 6); `tests/fixtures/v1-all-types.json` must keep loading.

## Input policy (stylus first)
- Board: `touch-action:none`, `user-select:none`, `-webkit-touch-callout:none`, no `contextmenu`.
- Pointer capture on down; `pointercancel` commits what was drawn.
- Once a pen has been seen, touch never draws. One finger: nothing. Two fingers: pan and zoom. Pen down cancels a touch gesture. Large contact area touches are ignored.
- `getCoalescedEvents()` for input, `getPredictedEvents()` for the live stroke only (feature-detected).
- Pressure from move events (first event can be 0). Mouse uses fixed width.
- Pen eraser end (`buttons & 32`) erases. Barrel button (`buttons & 2`) temporarily erases.
- Canvas backing store capped at devicePixelRatio 2.
- Google Meet tab sharing exists only on desktop Chrome. On tablets the teacher must share the whole screen.

## Google Drive
- Google Identity Services token model, scope `drive.file`, loaded lazily. Token in memory only; no client secret.
- `requestAccessToken()` only from a click. On 401, queue the save and re-ask on the next click. Local autosave is the source of truth.
- REST v3 via `fetch` multipart uploads. App creates the "Whiteboards" folder and stores its id. Files tagged `appProperties{teachkit:'1', noteId}`.
- If the remote copy is newer than the last sync, ask before overwriting.
- Sign-in does not work from `file://`; run a local server (see README).

## Build order
Steps 1–6 are done, plus the simulation proof of concept. Approved next (2026-12-20): **M1–M4**, then hand-drawn recognition (R1–R3), then step 7 onwards (M4 covers most of step 7's image assets).

- **M1** ChalkLab shell: tabs, module registry, links, rename. *(done)*
- **M1.5** Home tab (`js/modules/home/`): continue, recent boards with previews (stored as `thumb:<id>` in the meta store), samples, modules, "Open on" setting. *(done)*
- **M2** Install from the website: web app manifest, icons, service worker (offline, versioned cache), Install button. *(done: `manifest.webmanifest`, `sw.js` network-first with offline fallback; the deploy job fills its VERSION and PRECACHE list; `js/shell/install.js`)*
- **M3** Material library: add PDFs (folder on the PC via File System Access, or import into the app), viewer (pdf.js vendored), search, outline. *(done: `js/modules/material/` with `store.js` (own IndexedDB `chalklab-books`: books, files, handles, folders, covers), `library.js`, `reader.js` (lazy page drawing, outline, search with highlights, last page per book), `pdf.js` (loads `vendor/pdfjs-6.5.438/` on first use). Link `{ module:'material', book, page }` opens a page. The service worker keeps `vendor/` in its own long-lived cache.)*
- **M4** Marks and clips: named boxes on pages, clip object on the board (cached image in note assets + link back), page as board background. *(done: reader Clip mode and Marks panel (`marks` store, `chalklab-books` v2); `clip.js` object type `{ x,y,w,h, asset, title, src:{book,page,rect,bookTitle} }` drawn under ink; pictures in `note.assets[id] = { mime, data, w, h }` (WebP data URL, id from SHA-256), added with `app.addAsset`, unused ones dropped by `pruneAssets` when a board opens. Selection actions: open the book at the page (outlines the box), larger, smaller. "Whole page to board" places a full page.)*
- **M5 (done)** Windows installer file (`installer/chalklab.nsi`, NSIS), built, tried on Windows and attached to Releases by `.github/workflows/installer.yml`. It opens the website in the Chrome or Edge on the PC. Chosen over Tauri because a separate web view would start with no boards and Google blocks sign-in inside one. To release a new one, raise `installer/VERSION`.
- **R1–R3** Hand-drawn circuit recognition: graph-to-circuit builder with preview; Claude reader with cost tracking; accuracy/cost comparison. *(done: `circuits/graph.js` (pure) lays parts out and routes wires round them with a grid search, connections always follow `nets`; `compareCircuits` matches two netlists; `circuits/reader.js` (no DOM) has the request, schema, prices and running totals (`chalklab.ai.v1` in localStorage: key, model, budget, months, per-model counts); `circuits/recognise.js` is the dialog. Plain `fetch`, because the official SDK would need a bundler. When prices or model names change, edit `MODELS` in `reader.js`.)*

Original steps:
1. Core: scene, commands, viewport, layers, input policy.
2. Pen, highlighter, eraser with pressure and smoothing; undo/redo.
3. IndexedDB autosave, JSON import/export, `migrate()`, fixture tests.
4. Select/move, shapes, text, laser, clean mode, backgrounds, pages, PNG export.
5. Ports and attachment, stickies, connectors.
6. Circuit symbols, wires, junctions, netlist with unit tests. Freeze format v1.
7. Equations and image assets. *(done: `equation.js` keeps the LaTeX and size and draws MathJax SVG outlines, chosen over KaTeX because the board is a canvas; `image.js`; pictures cached in `js/core/pictures.js`; resize and turn via type hooks `scale`, `rotate`, `freeScale` and `js/core/xform.js`; `app.inserts` fills the Insert panel; `app.ready(pages)` waits for pictures before an export.)*
8. Notes library, PDF export, student handout export. *(done: search in `js/shell/library.js`, shown on Home; `js/core/pdfout.js` writes the PDF and plans the sheets, one JPEG per sheet at 200 dpi; `js/shell/export.js` draws them and has the dialog; `app.withPage(i, fn)` draws a page that is not showing.)*
9. Drive. *(code done, hidden until `js/modules/drive/config.js` has a client ID: `api.js` (sign-in and REST calls), `sync.js` (rules, no DOM, tested with fakes), `index.js` (Home card, `app.account`). What both sides looked like last time is kept per teacher in meta `drive:<teacherId>`. `storage.owners` and `storage.profile` decide whose boards are listed. Home sections from modules: `app.homeCards`.)*
10. Measuring tools, shape snap, stamps, diagram parts. *(done: `whiteboard/measure.js` on the hooks `app.overlays`, `app.grab` (takes over a press) and `app.guide` (keeps ink on an edge); `whiteboard/tidy.js`; `whiteboard/stamps.js`; `modules/diagrams/` type `part`, kits `physics` and `maths`.)*

## CBSE Physics lessons (`js/modules/physics/`)
- `lessonkit.js` turns short lists into board pages (start, show, read, worked, practise, recap) and lays them out; `lessons11a.js` and later files hold the wording; `chapters.js` holds the official NCERT links shown by the book button (`app.bookLinks`).
- Equation sizes are measured in a browser and stored in `eqsizes.js`; `tests/physics.test.js` fails if one is missing.
- Simulations are our own drawings built on the sims framework with the helpers in `simkit.js`. Nothing is embedded from other sites.
