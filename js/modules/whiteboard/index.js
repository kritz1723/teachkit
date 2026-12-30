// Whiteboard module: ink, shapes, text, laser, select.
import { icons } from '../../core/icons.js';
import { strokeType } from './stroke.js';
import { StrokeTool, EraserTool } from './tools.js';
import { SelectTool } from './select.js';
import { shapeType, ShapeTool, isClosed } from './shapes.js';
import { pop } from '../board/pop.js';
import { textType, TextTool } from './text.js';
import { LaserTool } from './laser.js';
import { stickyType, StickyTool, STICKY_COLORS } from './sticky.js';
import { connectorType, ConnectorTool } from './connector.js';
import { imageType, installImages } from './image.js';
import { equationType, openEquation } from './equation.js';
import { Measure, MEASURES } from './measure.js';
import { stampType, StampTool, STAMP_ICON } from './stamps.js';
import { DARK_COLORS, COLOR_NAMES } from '../../core/ink.js';
import { installArrows } from './arrows.js';
import { installTable } from './table.js';
import { installGreek } from './greek.js';
import { HandTool, LINE_ICONS } from '../../core/look.js';
import { fillType, FillTool, FILL_COLORS } from './fill.js';

export const PEN_COLORS = ['#1d1d1f', '#1f5bd8', '#d62828', '#2a9d3a', '#f08c00', '#7b3fe4', ...DARK_COLORS];
const HL_COLORS = ['#ffd60a', '#7ee15a', '#ff7eb6', '#5ac8fa'];

export default {
  id: 'whiteboard',
  install(app) {
    app.registerType('stroke', strokeType);
    app.registerType('shape', shapeType);
    app.registerType('text', textType);
    app.registerType('sticky', stickyType);
    app.registerType('connector', connectorType);
    app.registerType('fill', fillType);
    app.registerType('image', imageType);
    app.registerType('equation', equationType);
    const pickImage = installImages(app);
    app.inserts.push(
      { id: 'equation', group: 'Add', label: 'Equation', hint: 'Neat maths: fractions, roots, powers', icon: icons.equation, run: () => openEquation(app) },
      { id: 'image', group: 'Add', label: 'Picture', hint: 'From this device, or paste one', icon: icons.image, run: pickImage },
    );
    installTable(app);
    installArrows(app);
    installGreek(app);
    app.registerType('stamp', stampType);
    app.inserts.push({ id: 'stamps', group: 'Add', label: 'Stamps', hint: 'Ticks, crosses, stars and numbers', icon: STAMP_ICON, run: () => { app.setTool('stamp'); app.toast('Pick a stamp, then tap the board as often as you like.', 4000); } });
    const measure = new Measure(app);
    for (const [id, label, icon, hint] of MEASURES) app.inserts.push({ id, group: 'Measure', label, hint, icon, run: () => measure.toggle(id) });
    app.extraSettings.push({ key: 'tidy', label: 'Clean up rough lines, circles and boxes', options: [['hold', 'When I hold still at the end'], ['always', 'Always'], ['off', 'Never']] });
    const oneEq = (o) => o.length === 1 && o[0].type === 'equation';
    app.selectionActions.push({ act: 'eq-edit', label: 'Edit equation', icon: icons.edit, when: oneEq, run: (o) => openEquation(app, o[0]) });
    // fill of a shape already on the board
    const closed = (o) => o.type === 'shape' && isClosed(o), FILL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" style="fill:currentColor;fill-opacity:.35"/></svg>';
    app.selectionActions.push({ act: 'type-in', label: 'Type inside (or double tap)', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="M8.500 10V8.500h7V10M12 8.500v7M10.500 15.500h3"/></svg>', when: (o) => o.length === 1 && (closed(o[0]) || o[0].type === 'sticky'), run: ([o]) => app.types.get(o.type).edit(o, app) });
    app.selectionActions.push({ act: 'note-by', label: 'Name on the note', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v10l-6 6H4z"/><path d="M7 15.500h5"/><circle cx="9.500" cy="10" r="2"/></svg>', when: (o) => o.length && o.every((q) => q.type === 'sticky'), run: (l) => {
      const el = pop(app, 'note-by', { title: 'Name on the note', near: app.root.querySelector('#opts [data-arg=note-by]'),
        html: '<div class="nb"><input type="text" maxlength="30" aria-label="Name" placeholder="Name"><button class="pop-b" data-pop="put"><span>Write it</span></button><button class="pop-b" data-pop="off"><span>No name</span></button></div><p class="tb-n">New notes will do the same.</p>',
        onClick: (a) => { const n = a === 'put' ? el.querySelector('input').value.trim() : ''; app.settings.set('noteBy', n); app.updateObjects(l.filter((o) => app.byId(o.id)).map((o) => ({ id: o.id, patch: { by: n || undefined } }))); el.close(); } });
      if (el) { const i = el.querySelector('input'); i.value = l[0].by || app.settings.get().noteBy; i.focus(); i.onkeydown = (e) => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') el.querySelector('[data-pop=put]').click(); }; }
    } });
    app.selectionActions.push({ act: 'shape-fill', label: 'Fill', icon: FILL, when: (o) => o.length && o.every(closed), run: () => {
      const sw = (c, l) => `<button class="sw" data-pop="${c}" style="--c:${app.ink(c)}" title="${l}" aria-label="${l}"></button>`;
      pop(app, 'shape-fill', { title: 'Fill', near: app.root.querySelector('#opts [data-arg=shape-fill]'),
        html: `<div class="pop-g two"><button class="pop-b" data-pop="none"><span>No fill</span></button><button class="pop-b" data-pop="light"><span>Light</span></button></div><div class="sws">${[...new Set([...FILL_COLORS, ...PEN_COLORS])].map((c) => sw(c, `Fill ${COLOR_NAMES[c] || c}`)).join('')}</div>`,
        onClick: (c) => app.updateObjects(app.selectedObjects().filter(closed).map((o) => ({ id: o.id, patch: { fill: c === 'none' ? undefined : c === 'light' ? true : c } }))) });
    } });
    Object.assign(app.style, {
      pen: { color: PEN_COLORS[0], w: 3 },
      highlighter: { color: HL_COLORS[0], w: 22 },
      marker: { color: PEN_COLORS[3], w: 10 },
      brush: { color: PEN_COLORS[1], w: 14 },
      eraser: { w: 24 },
      shapes: { color: PEN_COLORS[1], w: 3, kind: 'arrow', heads: 'end', head: 'fill', dash: 'solid', bend: 'straight', axes: 'l', fill: 'none' },
      text: { color: PEN_COLORS[0], w: 28 },
      sticky: { color: STICKY_COLORS[0] },
      connector: { color: '#1d1d1f' },
      fill: { color: FILL_COLORS[0] },
      laser: { kind: 'dot', color: '#d62828' },
      stamp: { color: PEN_COLORS[3], w: 40, kind: 'tick' },
    });
    app.registerTool(new SelectTool(app, { id: 'select', label: 'Select and move', key: 'v', icon: icons.select, colors: PEN_COLORS, custom: true }));
    app.registerTool(new HandTool(app, { id: 'hand', name: 'Hand', about: 'Drag the board about', pinned: false, label: 'Hand: drag the board about', key: 'd', icon: LINE_ICONS.hand }));
    app.registerTool(new StrokeTool(app, { id: 'pen', name: 'Pen', about: 'Write and draw', kind: 'pen', label: 'Pen', key: 'p', icon: icons.pen, colors: PEN_COLORS, widths: [1.5, 3, 6], custom: true }));
    app.registerTool(new StrokeTool(app, { id: 'highlighter', name: 'Highlighter', about: 'Mark over writing', kind: 'hl', label: 'Highlighter', key: 'l', icon: icons.highlighter, colors: HL_COLORS, widths: [12, 22, 36] }));
    app.registerTool(new StrokeTool(app, { id: 'marker', name: 'Marker', about: 'Thick, even lines, like a board marker', kind: 'marker', pinned: false, label: 'Marker', key: 'm', icon: icons.marker, colors: PEN_COLORS, widths: [6, 10, 16], custom: true }));
    app.registerTool(new StrokeTool(app, { id: 'brush', name: 'Brush', about: 'Painted strokes with thin ends; press harder for thicker', kind: 'brush', pinned: false, label: 'Brush', key: 'u', icon: icons.brush, colors: PEN_COLORS, widths: [8, 14, 24], custom: true }));
    app.registerTool(new EraserTool(app, { id: 'eraser', name: 'Eraser', about: 'Rub out part of a drawing, or the whole stroke', label: 'Eraser (ink, shapes, text)', key: 'e', icon: icons.eraser, widths: [12, 24, 48] }));
    const shapes = new ShapeTool(app, { id: 'shapes', name: 'Shapes', about: 'Lines, arrows, boxes, circles, 3D shapes, graph axes', label: 'Shapes and graph axes (Shift keeps them straight)', key: 's', icon: icons.shapes, colors: PEN_COLORS, widths: [1.5, 3, 6], custom: true });
    app.registerTool(shapes);
    app.bus.on('escape', () => { shapes.bendId = null; app.invalidate('overlay'); });
    app.bus.on('view', () => { if (shapes.bendId && !app.byId(shapes.bendId)) shapes.bendId = null; });
    app.registerTool(new TextTool(app, { id: 'text', name: 'Text', about: 'Type on the board', label: 'Text', key: 't', icon: icons.text, colors: PEN_COLORS, widths: [18, 28, 44], custom: true }));
    app.registerTool(new FillTool(app, { id: 'fill', name: 'Paint fill', about: 'Pour colour into a closed area', label: 'Paint fill (tap inside a closed area)', key: 'b', icon: icons.fill, colors: FILL_COLORS }));
    app.registerTool(new StickyTool(app, { id: 'sticky', name: 'Sticky note', about: 'A coloured note to move about', label: 'Sticky note', key: 'n', icon: icons.sticky, colors: STICKY_COLORS }));
    app.registerTool(new ConnectorTool(app, { id: 'connector', name: 'Connector', about: 'An arrow that stays joined to notes and boxes', pinned: false, label: 'Connector (drag between notes or boxes)', key: 'c', icon: icons.connector, colors: PEN_COLORS }));
    app.registerTool(new LaserTool(app, { id: 'laser', name: 'Laser pointer', about: 'Point at things; magic ink that fades away', pinned: false, label: 'Laser pointer and magic ink', key: 'k', icon: icons.laser, colors: ['#d62828', '#1f5bd8', '#2a9d3a', '#f08c00'] }));
    app.registerTool(new StampTool(app, { id: 'stamp', label: 'Stamps', icon: STAMP_ICON, colors: PEN_COLORS, widths: [26, 40, 70] }));
    app.setTool('pen');
  },
};
