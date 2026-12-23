// Biology pictures for labelled sheets: drawn in x 150 to 410, y 10 to 306.
import { line, dot, arrow } from '../sims/draw.js';
const P = (c, d, fill, stroke, w = 2) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
const oval = (c, x, y, a, b, rot, fill, stroke, w = 2) => { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); } };
const at = (c, x, y, rot, f) => { c.save(); c.translate(x, y); c.rotate(rot); f(); c.restore(); };
const mito = (c, x, y, rot, k = 1) => at(c, x, y, rot, () => { c.scale(k, k); oval(c, 0, 0, 25, 13, 0, '#f6b38a', '#c4622d'); P(c, 'M-17 4 L-13 -6 L-8 6 L-3 -7 L2 7 L7 -6 L12 6 L17 -3', null, '#c4622d', 1.8); });
const chloro = (c, x, y, rot) => at(c, x, y, rot, () => { oval(c, 0, 0, 21, 11.5, 0, '#6fbf5a', '#2f7d2a'); for (const q of [-10, 0, 10]) { line(c, [[q - 3, -4], [q + 3, -4]], '#2f7d2a', 2); line(c, [[q - 3, 0], [q + 3, 0]], '#2f7d2a', 2); line(c, [[q - 3, 4], [q + 3, 4]], '#2f7d2a', 2); } });
const specks = (c, l) => l.forEach(([x, y]) => dot(c, x, y, 2.3, '#5b4a8a'));
const nucleus = (c, x, y, r) => { dot(c, x, y, r, '#d9c9f2', '#7a5bb5', 2.4); dot(c, x + r * 0.22, y + r * 0.2, r * 0.3, '#8d6cc7'); };

export function animalCell(c) {
  P(c, 'M280 20C352 16 400 70 398 150C398 238 350 298 276 296C205 296 160 242 162 160C164 80 212 24 280 20Z', '#fdeee2', '#c98a5b', 3.4);
  for (let i = 0; i < 4; i++) P(c, `M${322 + i * 11} ${112 - i * 3}q13 15 3 32q-9 17 4 34`, null, '#4f86c6', 3.2);
  specks(c, [[329, 124], [340, 150], [352, 170], [360, 120], [371, 146], [200, 150], [190, 175], [206, 192], [250, 55], [290, 48], [268, 70], [240, 270], [335, 275], [372, 200], [356, 100]]);
  nucleus(c, 265, 146, 45); for (let i = 0; i < 4; i++) P(c, `M${188 + i * 4} ${222 + i * 9}q${26 - i * 4} -13 ${52 - i * 8} 0`, null, '#d99a1c', 5); dot(c, 247, 216, 4.5, '#d99a1c'); dot(c, 252, 243, 4, '#d99a1c');
  mito(c, 336, 236, -0.5); mito(c, 208, 84, -0.7); dot(c, 285, 256, 13, '#c5a3dd', '#7d4ea3'); specks(c, [[281, 253], [289, 259]]); dot(c, 333, 66, 15, '#cfe8f7', '#6ea6c6');
}
export function plantCell(c) {
  P(c, 'M178 16H382Q398 16 398 32V282Q398 298 382 298H178Q162 298 162 282V32Q162 16 178 16Z', '#a9d18e', '#3f7d2f', 2.4);
  P(c, 'M186 25H374Q389 25 389 40V274Q389 289 374 289H186Q171 289 171 274V40Q171 25 186 25Z', '#eef8e2', '#d08a2f', 2.4);
  P(c, 'M256 88C300 76 352 80 360 104C368 150 366 200 352 232C330 250 280 248 262 236C240 200 238 120 256 88Z', '#cfe6f7', '#6ea6c6', 2.4);
  nucleus(c, 211, 236, 29); chloro(c, 214, 56, -0.2); chloro(c, 292, 54, 0.12); chloro(c, 356, 60, 0.5); chloro(c, 204, 122, 1.45); chloro(c, 374, 176, 1.5); chloro(c, 302, 268, 0.05);
  mito(c, 211, 178, 0.35, 0.82); mito(c, 358, 262, -0.3, 0.82); specks(c, [[250, 40], [330, 40], [186, 84], [234, 88], [226, 150], [187, 200], [252, 262], [246, 276], [338, 250], [374, 220], [378, 110], [186, 268]]);
}
export function heart(c) {
  const RED = '#e2574c', BLUE = '#5b8bd6', dr = '#8e2a22', db = '#2d5596', wall = '#d98f86', tube = (d, fill, edge, w) => { P(c, d, null, edge, w + 4); P(c, d, null, fill, w); };
  c.lineCap = 'butt'; tube('M372 214V304', RED, dr, 22); tube('M196 304V150', BLUE, db, 22); // great vessels behind
  tube('M300 190C300 130 296 96 296 74C296 28 372 28 372 80V130', RED, dr, 26);
  P(c, 'M182 128C172 168 178 214 206 246C240 282 290 304 312 300C352 290 392 236 390 180C388 150 384 118 360 104C330 92 300 104 284 104C250 96 194 92 182 128Z', wall, '#9b4a41', 2.6);
  tube('M205 12V120', BLUE, db, 24);
  P(c, 'M194 120C190 146 194 166 210 174H262C268 150 266 128 256 116C236 106 206 106 194 120Z', BLUE, db); // right atrium
  P(c, 'M210 186C212 216 240 256 286 276C292 250 286 214 280 186Z', BLUE, db); // right ventricle
  P(c, 'M312 118C304 134 304 156 312 170H370C378 150 376 126 362 114C346 108 324 108 312 118Z', RED, dr); // left atrium
  P(c, 'M306 182C304 220 306 252 314 274C344 262 368 224 368 182Z', RED, dr); // left ventricle
  tube('M304 200C306 150 296 120 296 86', RED, dr, 19); tube('M266 200C268 160 262 128 262 74', BLUE, db, 21);
  tube('M214 62C240 60 252 62 262 76C272 62 300 60 330 60', BLUE, db, 15); P(c, 'M253 78h18v24h-18z', BLUE); P(c, 'M256.500 188h19v16h-19zM295.500 190h17v16h-17z', BLUE); P(c, 'M295.500 190h17v16h-17z', RED);
  tube('M401 122H362', RED, dr, 12); tube('M401 148H364', RED, dr, 12); P(c, 'M352 115h20v14h-20zM352 141h20v14h-20z', RED);
  P(c, 'M194 100h22v26h-22zM187 128h18v20h-18z', BLUE); P(c, 'M222 172h30v16h-30z', BLUE); P(c, 'M326 168h30v16h-30z', RED);
  const valve = (x, y, w, up) => { for (const s of [-1, 1]) line(c, [[x + (s * w) / 2, y], [x + s * 2, y + up]], '#fff', 3.6); }; valve(237, 176, 32, 13); valve(341, 173, 32, 13); valve(266, 178, 19, -11); valve(301, 172, 17, -11);
  const go = (a, b, x, y) => arrow(c, a, b, x, y, '#fff', 2.4, 9); go(205, 30, 205, 60); go(196, 292, 196, 262); go(262, 122, 262, 96); go(372, 268, 372, 292); go(398, 122, 378, 122); go(398, 148, 378, 148); go(236, 208, 246, 232); go(340, 204, 332, 230); go(372, 82, 372, 100);
}
export function flower(c) {
  P(c, 'M280 306V252', null, '#3f7d2f', 15); P(c, 'M280 306V252', null, '#7fb765', 10);
  P(c, 'M280 236C232 190 226 90 280 34C334 90 328 190 280 236Z', '#f7c1d6', '#c95f8d'); for (const s of [-1, 1]) at(c, 280, 240, 0, () => { c.scale(s, 1); P(c, 'M4 0C70 -8 134 -76 118 -166C70 -176 14 -110 4 0Z', '#f39bbd', '#c95f8d'); P(c, 'M20 -20C60 -60 90 -100 100 -146', null, '#d9739d', 1.4); P(c, 'M6 6C40 14 82 4 100 -30C66 -40 24 -26 6 6Z', '#8cc56f', '#3f7d2f'); });
  for (const s of [-1, 1]) for (const [x, y] of [[54, -112], [30, -132]]) at(c, 280, 240, 0, () => { c.scale(s, 1); P(c, `M12 -4C24 -40 ${x} -60 ${x} ${y}`, null, '#7a9a3a', 3.4); oval(c, x, y - 8, 7, 12, 0.2, '#f6cf3e', '#b98a1d'); });
  oval(c, 280, 246, 32, 12, 0, '#8cc56f', '#3f7d2f'); P(c, 'M275 176L276 100H284L285 176Z', '#b8dc98', '#3f7d2f'); P(c, 'M280 162C308 168 312 224 294 240H266C248 224 252 168 280 162Z', '#a5d383', '#3f7d2f'); P(c, 'M280 178C296 184 298 220 288 230H272C262 220 264 184 280 178Z', '#eaf6dc', '#3f7d2f', 1.2);
  for (const [x, y] of [[274, 196], [286, 203], [274, 212], [285, 221]]) oval(c, x, y, 5, 4, 0, '#fff', '#5b8a3a', 1.8); oval(c, 280, 97, 14, 7, 0, '#cbe6ae', '#3f7d2f');
}
export function plant(c) {
  P(c, 'M150 204H410V306H150Z', '#e6d0b3'); P(c, 'M150 204C200 200 240 208 290 203S380 206 410 203', null, '#8a6236', 3);
  const root = (d, w) => P(c, d, null, '#b98a56', w); root('M280 200C282 236 276 262 281 298', 8); root('M281 222C256 232 232 236 206 256', 4); root('M280 232C306 240 330 244 352 262', 4); root('M279 252C258 262 244 270 232 290', 3.4); root('M279 262C300 268 316 278 326 294', 3.4);
  for (let i = 0; i < 9; i++) { const x = 212 + i * 5, y = 252 - i * 2.4; line(c, [[x, y], [x - 2, y - 8]], '#b98a56', 1.1); line(c, [[x, y], [x + 2, y + 8]], '#b98a56', 1.1); }
  P(c, 'M280 204C278 150 283 100 280 62', null, '#3f7d2f', 10); P(c, 'M280 204C278 150 283 100 280 62', null, '#7fb765', 6);
  const leaf = (x, y, r, k) => at(c, x, y, r, () => { c.scale(k, k); line(c, [[0, 0], [20, 0]], '#3f7d2f', 3.4); P(c, 'M18 0C34 -26 74 -24 98 0C74 22 34 22 18 0Z', '#8cc56f', '#3f7d2f'); line(c, [[18, 0], [94, 0]], '#3f7d2f', 1.6); for (const q of [36, 52, 68]) for (const s of [-1, 1]) line(c, [[q, 0], [q + 12, s * 11]], '#3f7d2f', 1.1); });
  leaf(282, 180, -0.02, 1); leaf(278, 150, Math.PI + 0.4, 1.05); leaf(282, 100, -0.75, 0.75);
  P(c, 'M280 104C262 98 246 96 234 84', null, '#3f7d2f', 4); P(c, 'M234 86C218 84 212 66 222 52C238 56 246 72 234 86Z', '#f39bbd', '#c95f8d'); P(c, 'M236 88C226 86 220 80 219 73C230 73 238 78 236 88Z', '#8cc56f', '#3f7d2f');
  P(c, 'M280 118C300 120 312 118 320 124', null, '#3f7d2f', 3.4); 
  for (let i = 0; i < 7; i++) at(c, 280, 44, (i / 7) * Math.PI * 2, () => oval(c, 0, -20, 9, 14, 0, '#f39bbd', '#c95f8d', 1.6)); dot(c, 280, 44, 10, '#f6cf3e', '#b98a1d');
  P(c, 'M322 122C338 114 350 128 344 142C338 154 316 154 312 140C310 130 314 124 322 122Z', '#e2574c', '#8e2a22');
}
