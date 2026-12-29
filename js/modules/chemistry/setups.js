// Ready apparatus set-ups, made of ordinary board parts in one group: every piece can still be moved, refilled or drawn step by step.
//   SETUPS[id] = { label, hint, parts: [[kind, x, y, w, h, extra]], labels: [[words, x, y, toX, toY]] }   Labels run from the words to the thing.
import { FONT } from '../../core/editor.js';
import { uuid } from '../../core/scene.js';

const D = Math.PI / 180, wet = (level, col = '#a9d4f7', more) => ({ params: { level, col, ...more } }), dry = { params: { level: 0, col: '#a9d4f7' } };
const pipe = (pts, t = 8) => { const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), x = Math.min(...X), y = Math.min(...Y), w = Math.max(...X) - x || 1, h = Math.max(...Y) - y || 1; return ['pipe', x, y, w, h, { params: { t, pts: pts.map(([a, b]) => [+((a - x) / w).toFixed(4), +((b - y) / h).toFixed(4)]) } }]; };
const wire = (...q) => q.slice(1).map((b, i) => ['-', ...q[i], ...b]), blob = (x, y, w, h, fill) => ['o', x, y, w, h, fill];
const heat = (cx) => [['tripod', cx - 75, 340, 150, 120], ['burner', cx - 28, 350, 56, 110]], stand = (x, y, to) => { const h = (460 - y) / 0.76; return ['stand', x, 460 - h, to - x, h]; }, post = [['r', 184, 232, 8, 222, '#ffffff'], ['r', 158, 452, 62, 8, '#ffffff'], ['r', 178, 236, 20, 52, '#d9dee6']];
const INK2 = '#4b5563', lumps = (x, y, col) => [[0, 0], [15, 3], [30, 0], [8, -8], [23, -8]].map(([a, b]) => ['o', x + a, y + b, 13, 10, col, INK2]);
const maker = (col) => [['conical', 40, 310, 120, 150, wet(0.4)], ...lumps(78, 446, col), ['bung', 78, 298, 44, 24], ['thistle', 72, 170, 34, 272]];
const slant = ['tube', 123, 170, 34, 160, { rot: 100 * D, ...dry }], cooler = (x, y) => ['condenser', x + 105 - 110, y + 32 - 25, 220, 50, { rot: 16.7 * D, ...wet(1) }];

export const SETUPS = {
  distil: { label: 'Simple distillation', hint: 'Separates a liquid from a solution', parts: [...heat(115), ['sideflask', 55, 150, 170, 190, wet(0.4, '#5b8fe0')], ['bung', 98, 139, 34, 22], ['thermometer', 107, 50, 16, 155], cooler(219, 221), pipe([[424, 283], [452, 291], [452, 352]]), ['conical', 402, 335, 100, 125, wet(0.25)]],
    labels: [['Thermometer', 60, 80, 106, 90], ['Solution', 30, 290, 76, 296], ['Heat', 205, 440, 135, 420], ['Condenser', 350, 180, 330, 236], ['Water out', 240, 150, 268, 206], ['Cold water in', 335, 352, 366, 306], ['Pure liquid', 530, 440, 480, 444]] },
  fraction: { label: 'Fractional distillation', hint: 'Separates two liquids that mix', parts: [...heat(115), ['round', 55, 180, 120, 160, wet(0.45, '#f3b562')], ['column', 97, 0, 130, 200], ['bung', 99, -11, 32, 20], ['thermometer', 107, -98, 16, 146], cooler(221, 54), pipe([[426, 116], [454, 124], [454, 352]]), ['conical', 404, 335, 100, 125, wet(0.2, '#e4e7ec')]],
    labels: [['Thermometer', 60, -70, 106, -60], ['Fractionating column', 60, 90, 96, 100], ['Mixture', 30, 290, 74, 300], ['Heat', 205, 440, 135, 420], ['Condenser', 350, 10, 332, 70], ['Water out', 240, -20, 270, 38], ['Cold water in', 300, 180, 368, 140], ['Lower boiling liquid first', 530, 430, 480, 446]] },
  reflux: { label: 'Heating under reflux', hint: 'Heats for a long time without losing vapour', parts: [...heat(115), ['round', 55, 180, 120, 160, wet(0.45, '#f4e06d')], ['bung', 98, 170, 34, 22], ['condenser', 15, 73, 200, 44, { rot: -90 * D, ...wet(1) }]],
    labels: [['Water out', 180, 36, 146, 40], ['Condenser', 180, 95, 138, 100], ['Cold water in', 45, 150, 84, 152], ['Vapour turns back to liquid', 190, 200, 118, 194], ['Reaction mixture', 200, 300, 160, 304], ['Heat', 205, 440, 135, 420]] },
  filter: { label: 'Filtration', hint: 'Separates a solid that has not dissolved', parts: [stand(-15, 300, 172), ['beaker', 120, 330, 120, 130, wet(0.35)], ['funnel', 130, 220, 100, 130, wet(0.5, '#c98a6b', { low: 0.01, colLow: '#a9d4f7' })], ...wire([286, 120], [196, 262])],
    labels: [['Glass rod', 310, 140, 274, 140], ['Filter paper', 280, 200, 222, 226], ['Residue', 280, 260, 196, 262], ['Funnel', 290, 310, 186, 316], ['Filtrate', 280, 440, 226, 436]] },
  evaporate: { label: 'Evaporation', hint: 'Gets the dissolved solid back', parts: [...heat(115), ['dish', 55, 296, 120, 44, wet(0.6, '#5b8fe0')]],
    labels: [['Evaporating dish', 200, 280, 170, 306], ['Salt solution', 40, 270, 90, 322], ['Wire gauze', 210, 345, 186, 344], ['Tripod', 210, 400, 180, 404], ['Burner', 30, 430, 102, 424]] },
  sublime: { label: 'Sublimation', hint: 'Separates a solid that turns straight to gas', parts: [...heat(115), ['dish', 55, 296, 120, 44, dry], ...lumps(94, 324, '#c9ced6'), ['funnel', 60, 165, 110, 130, { rot: 180 * D, params: { ...dry.params, paper: false } }], blob(103, 152, 24, 18, '#ffffff')],
    labels: [['Cotton plug', 160, 140, 128, 158], ['Upside-down funnel', 180, 215, 140, 236], ['Solid forms again here', 40, 220, 100, 246], ['Mixture', 200, 300, 134, 326], ['Heat', 205, 440, 135, 420]] },
  separate: { label: 'Separating funnel', hint: 'Separates two liquids that do not mix', parts: [stand(30, 196, 170), ['separating', 135, 180, 90, 190, wet(0.82, '#f4e06d', { low: 0.62, colLow: '#a9d4f7' })], ['beaker', 130, 360, 100, 100, wet(0.15)]],
    labels: [['Stopper', 230, 170, 194, 180], ['Oil: less dense', 250, 236, 206, 250], ['Water: denser', 250, 282, 194, 286], ['Tap', 240, 325, 196, 332], ['Run off the lower layer', 260, 440, 222, 446]] },
  chroma: { label: 'Paper chromatography', hint: 'Separates coloured substances', parts: [['beaker', 100, 250, 140, 210, wet(0.13, '#e4e7ec')], ['r', 138, 246, 64, 200, '#ffffff'], ...wire([84, 246], [256, 246]), ...wire([138, 416], [202, 416]), ['- -', 138, 290, 202, 290], blob(149, 411, 10, 10, '#1d1d1f'), blob(181, 411, 10, 10, '#3a6fe0'), blob(148, 374, 12, 10, '#f4c430'), blob(148, 340, 12, 10, '#e0393e'), blob(148, 308, 12, 10, '#3a6fe0'), blob(180, 308, 12, 10, '#3a6fe0')],
    labels: [['Glass rod', 280, 236, 250, 245], ['How far the solvent rose', 280, 288, 204, 290], ['Separated colours', 60, 340, 146, 346], ['Start line, in pencil', 280, 400, 204, 416], ['Solvent', 280, 450, 226, 446]] },
  titrate: { label: 'Titration', hint: 'Finds a concentration', parts: [stand(-10, 140, 172), ['burette', 158, 50, 44, 270, wet(0.8, '#e4e7ec')], ['r', 122, 454, 118, 7, '#ffffff'], ['conical', 130, 329, 100, 125, wet(0.35, '#f6a5c8')]],
    labels: [['Burette: base', 230, 110, 191, 120], ['Clamp and stand', 0, 120, 16, 130], ['Tap', 230, 285, 196, 290], ['Conical flask: acid and indicator', 260, 420, 220, 426], ['White tile', 270, 458, 244, 458]] },
  hydrogen: { label: 'Collecting hydrogen over water', hint: 'Zinc and dilute sulfuric acid', parts: [...maker('#b9c0ca'), pipe([[112, 336], [112, 255], [292, 255], [292, 444], [380, 444], [380, 416]]), ['trough', 268, 360, 230, 100, wet(0.78)], ['shelf', 338, 418, 84, 38], ['jardown', 345, 266, 70, 150, wet(0.4)]],
    labels: [['Thistle funnel', 130, 176, 107, 184], ['Dilute sulfuric acid', 20, 420, 60, 428], ['Zinc', 20, 460, 80, 450], ['Delivery tube', 200, 225, 210, 250], ['Hydrogen', 450, 300, 398, 310], ['Water', 520, 390, 480, 396], ['Beehive shelf', 520, 435, 422, 430]] },
  oxygen: { label: 'Collecting oxygen over water', hint: 'Hydrogen peroxide with manganese dioxide', parts: [...maker('#33373d'), pipe([[112, 336], [112, 255], [292, 255], [292, 444], [380, 444], [380, 416]]), ['trough', 268, 360, 230, 100, wet(0.78)], ['shelf', 338, 418, 84, 38], ['jardown', 345, 266, 70, 150, wet(0.4)]],
    labels: [['Hydrogen peroxide', 130, 176, 107, 184], ['Manganese dioxide (catalyst)', 20, 460, 80, 450], ['Delivery tube', 200, 225, 210, 250], ['Oxygen', 450, 300, 398, 310], ['Water', 520, 390, 480, 396], ['Beehive shelf', 520, 435, 422, 430]] },
  carbondioxide: { label: 'Collecting carbon dioxide', hint: 'Marble chips and dilute hydrochloric acid', parts: [...maker('#e4e7ec'), pipe([[112, 336], [112, 255], [292, 255], [292, 436]]), ['gasjar', 252, 290, 80, 170]],
    labels: [['Thistle funnel', 130, 176, 107, 184], ['Dilute hydrochloric acid', 20, 420, 60, 428], ['Marble chips', 20, 460, 80, 450], ['Delivery tube', 220, 225, 220, 250], ['Carbon dioxide: denser than air', 360, 390, 318, 400], ['Gas jar', 360, 320, 328, 330]] },
  ammonia: { label: 'Collecting ammonia', hint: 'Ammonium chloride and calcium hydroxide', parts: [...post, slant, ...lumps(70, 246, '#e4e7ec'), ['burner', 58, 272, 70, 188], pipe([[208, 262], [262, 272], [340, 272], [340, 110]]), ['gasjar', 300, 60, 80, 160, { rot: 180 * D, ...dry }]],
    labels: [['Ammonium chloride and calcium hydroxide', 90, 170, 84, 240], ['Mouth slopes down', 250, 330, 214, 284], ['Heat', 40, 420, 74, 400], ['Delivery tube', 370, 300, 344, 276], ['Ammonia: lighter than air', 410, 120, 368, 126]] },
  limewater: { label: 'Heating a carbonate', hint: 'Testing the gas with limewater', parts: [...post, slant, ...lumps(70, 246, '#5fa777'), ['burner', 58, 272, 70, 188], pipe([[208, 262], [250, 270], [330, 270], [330, 432]]), ['tube', 308, 310, 44, 150, wet(0.5, '#e4e7ec')]],
    labels: [['Copper carbonate: green to black', 90, 170, 84, 240], ['Heat', 40, 420, 74, 400], ['Delivery tube', 250, 235, 270, 264], ['Limewater turns milky', 380, 410, 344, 416]] },
  copper: { label: 'Electrolysis of copper sulfate', hint: 'Copper plating and purifying', parts: [['beaker', 85, 300, 200, 160, wet(0.75, '#5b8fe0')], ['rod', 134, 260, 16, 160], ['rod', 220, 260, 16, 160], ['battery', 163, 160, 44, 40], ...wire([142, 260], [142, 180], [163, 180]), ...wire([207, 180], [228, 180], [228, 260])],
    labels: [['+', 128, 180, 128, 180], ['−', 250, 180, 250, 180], ['Anode: copper dissolves', 75, 270, 132, 284], ['Cathode: copper is deposited', 290, 270, 238, 284], ['Copper sulfate solution', 310, 430, 264, 434]] },
  water: { label: 'Electrolysis of water', hint: 'Twice as much hydrogen as oxygen', parts: [['trough', 90, 330, 230, 130, wet(0.75)], ['jardown', 122, 210, 44, 170, wet(0.75)], ['jardown', 244, 210, 44, 170, wet(0.5)], ['rod', 139, 340, 10, 120], ['rod', 261, 340, 10, 120], ['battery', 183, 500, 44, 40], ...wire([144, 460], [144, 520], [183, 520]), ...wire([227, 520], [266, 520], [266, 460])],
    labels: [['+', 130, 508, 130, 508], ['−', 288, 508, 288, 508], ['Oxygen: 1 volume', 90, 230, 132, 234], ['Hydrogen: 2 volumes', 320, 240, 280, 246], ['Anode', 70, 400, 138, 404], ['Cathode', 350, 400, 272, 404], ['Water with a little acid', 350, 440, 306, 440]] },
  daniell: { label: 'Zinc and copper cell', hint: 'Daniell cell with a salt bridge', parts: [['beaker', 50, 320, 160, 140, wet(0.7, '#e4e7ec')], ['beaker', 290, 320, 160, 140, wet(0.7, '#5b8fe0')], ['rod', 86, 270, 18, 160], ['rod', 386, 270, 18, 160], pipe([[142, 436], [142, 286], [324, 286], [324, 436]], 16), ['c', 222, 156, 46, 46, 'V'], ...wire([95, 270], [95, 179], [222, 179]), ...wire([268, 179], [395, 179], [395, 270])],
    labels: [['−', 76, 250, 76, 250], ['+', 414, 250, 414, 250], ['Zinc: anode', 40, 300, 84, 304], ['Copper: cathode', 470, 300, 406, 304], ['Salt bridge', 214, 240, 236, 278], ['Zinc sulfate', 30, 440, 62, 440], ['Copper sulfate', 476, 440, 438, 440]] },
};

const INK = '#1d1d1f', LINE = '#6b7280', SIZE = 19;
// all the board objects of one set-up. `width` measures words
export function objects(id, { width, uuid: newId, words: say = true }) {
  const s = SETUPS[id], out = [], shape = (kind, o) => ({ id: newId(), type: 'shape', kind, ...o }), words = (t, x, y, size = SIZE) => ({ id: newId(), type: 'text', x, y: y - size * 0.65, text: t, size, color: INK });
  for (const [kind, x, y, w, h, more, edge] of s.parts) {
    if (kind === '-') out.push(shape('line', { x1: x, y1: y, x2: w, y2: h, color: INK, w: 2.5 }));
    else if (kind === '- -') out.push(shape('line', { x1: x, y1: y, x2: w, y2: h, color: LINE, w: 1.5 }));
    else if (kind === 'o' || kind === 'r') out.push(shape(kind === 'o' ? 'ellipse' : 'rect', { x, y, w, h, rot: 0, color: edge || (kind === 'o' && more !== '#ffffff' ? more : INK), sw: 1.5, fill: more, ...(kind === 'o' ? { z: 1 } : {}) }));
    else if (kind === 'c') out.push(shape('ellipse', { x, y, w, h, rot: 0, color: INK, sw: 2.5, fill: '#ffffff' }), words(more, x + w / 2 - width(more, 24) / 2, y + h / 2, 24));
    else out.push({ id: newId(), type: 'part', kind, x, y, w, h, color: INK, lw: 2.5, ...structuredClone(more || {}) });
  }
  if (say) for (const [t, x, y, tx, ty] of s.labels) {
    const w = width(t, SIZE), sign = t === '+' || t === '−', left = tx < x; let x0 = sign ? x - w / 2 : left ? x : x - w;
    if (!sign && Math.abs(tx - x) < 30 && Math.abs(ty - y) > 24) x0 = tx - w / 2; // straight above or below
    if (!sign) { const mid = x0 > tx ? [x0 - 5, y] : x0 + w < tx ? [x0 + w + 5, y] : [Math.max(x0 + 8, Math.min(x0 + w - 8, tx)), ty > y ? y + 13 : y - 13]; out.push(shape('line', { x1: mid[0], y1: mid[1], x2: tx, y2: ty, color: LINE, w: 1.5 })); }
    out.push(words(t, x0, y));
  }
  const group = newId(); return out.map((o) => ({ ...o, group }));
}

export function installSetups(app) {
  let c; const width = (t, size) => { c ||= document.createElement('canvas').getContext('2d'); c.font = `${size}px ${FONT}`; return c.measureText(t).width; };
  const bounds = (list) => { const b = list.map((o) => app.types.get(o.type).prepare(o, app).bounds); return { x0: Math.min(...b.map((q) => q.x0)), y0: Math.min(...b.map((q) => q.y0)), x1: Math.max(...b.map((q) => q.x1)), y1: Math.max(...b.map((q) => q.y1)) }; };
  const put = (id) => {
    const list = objects(id, { width, uuid }), b = bounds(list), v = app.view.visible(), dx = Math.round((v.x0 + v.x1 - b.x0 - b.x1) / 2), dy = Math.round((v.y0 + v.y1 - b.y0 - b.y1) / 2);
    for (const o of list) Object.assign(o, app.types.get(o.type).translate(o, dx, dy));
    app.exec({ op: 'batch', cmds: list.map((obj) => ({ op: 'add', page: app.page.id, obj })) });
    const at = { x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 + dx, y1: b.y1 + dy }; if (at.x1 - at.x0 > (v.x1 - v.x0) * 0.8 || at.y1 - at.y0 > (v.y1 - v.y0) * 0.75) app.fitTo(at, { pad: 60 });
    app.setTool('select'); app.select(list.map((o) => o.id));
  };
  for (const [id, s] of Object.entries(SETUPS)) {
    let pic;
    app.inserts.push({ id: 'setup:' + id, group: 'Apparatus set-ups', kit: 'chemistry', label: s.label, hint: s.hint, run: () => put(id), get icon() {
      if (pic) return pic;
      const list = objects(id, { width, uuid, words: false }), b = bounds(list), S = 2, W = 76, H = 54, cv = document.createElement('canvas'), k = Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0)); cv.width = W * S; cv.height = H * S;
      const x = cv.getContext('2d'); x.scale(S * k, S * k); x.translate((W / k - b.x1 - b.x0) / 2, (H / k - b.y1 - b.y0) / 2);
      for (const o of list) { const t = app.types.get(o.type); if (o.type === 'part') o.lw = 5; t.render(x, o, t.prepare(o, app), app); }
      return pic = `<img src="${cv.toDataURL()}" width="${W}" height="${H}" alt="">`;
    } });
  }
}
