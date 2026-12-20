# Architecture (v1, reviewed)

## Layout
```
index.html
css/app.css
js/core/                 app shell, scene, commands/history, viewport, layers, input, storage
js/modules/whiteboard/   tools: pen, highlighter, eraser, shapes, text, sticky, connector, laser, select
js/modules/circuits/     symbol definitions, wire tool, junctions, netlist extraction
js/modules/equations/    KaTeX equation blocks (KaTeX vendored locally)
tests/                   format fixtures and netlist unit tests
```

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
- Sign-in does not work from `file://`; run a local server (see README). OAuth app stays in Testing mode.

## Build order
1. Core: scene, commands, viewport, layers, input policy.
2. Pen, highlighter, eraser with pressure and smoothing; undo/redo.
3. IndexedDB autosave, JSON import/export, `migrate()`, fixture tests.
4. Select/move, shapes, text, laser, clean mode, backgrounds, pages, PNG export.
5. Ports and attachment, stickies, connectors.
6. Circuit symbols, wires, junctions, netlist with unit tests. Freeze format v1.
7. Equations (KaTeX) and image assets.
8. Notes library, PDF export, student handout export.
9. Drive.
10. Measuring tools, shape snap, stamps, diagram parts.
