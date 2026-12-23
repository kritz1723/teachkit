// Lab equipment for chemistry diagrams, drawn from its box like the other parts. Things that hold a
// liquid return `vessel` (the inside, as a closed shape) and [top, bottom] of where liquid can be.
export const LIQUIDS = [['#a9d4f7', 'Water (blue)'], ['#f6a5c8', 'Pink'], ['#f3b562', 'Orange'], ['#f4e06d', 'Yellow'], ['#9ad6a0', 'Green'], ['#5b8fe0', 'Copper blue'], ['#b48ae0', 'Purple'], ['#c98a6b', 'Brown'], ['#e06a6a', 'Red'], ['#e4e7ec', 'Clear or cloudy']];
export function fillLiquid(ctx, o, c) {
  const p = o.params;
  if (!c.vessel || !p?.level) return;
  const [t, b] = c.span, y = b - (b - t) * p.level;
  ctx.save(); ctx.clip(c.vessel); ctx.fillStyle = p.col; ctx.globalAlpha = 0.8; ctx.fillRect(-20, y, o.w + 40, o.h - y + 20); ctx.globalAlpha = 1; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-20, y); ctx.lineTo(o.w + 40, y); ctx.stroke(); ctx.restore();
}
const wet = (level, col = '#a9d4f7') => ({ level, col });
const line = (p, ...q) => { p.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) p.lineTo(q[i], q[i + 1]); };
const P = (f) => { const p = new Path2D(); f(p); return p; };
// same outline, open at the top for drawing and closed for the liquid
const both = (p, f) => { f(p); return P((q) => { f(q); q.closePath(); }); };
const part = (label, size, draw, params) => ({ kit: 'chemistry', label, size, text: '', at: 'top', draw, ...(params ? { params } : {}) });

export const GLASSWARE = {
  beaker: part('Beaker', [120, 130], (p, w, h) => {
    const r = Math.min(12, w * 0.1), vessel = both(p, (q) => { q.moveTo(4, 0); q.lineTo(4, h - r); q.quadraticCurveTo(4, h, 4 + r, h); q.lineTo(w - 4 - r, h); q.quadraticCurveTo(w - 4, h, w - 4, h - r); q.lineTo(w - 4, 0); });
    line(p, 4, 0, -3, -3); line(p, w - 4, 0, w + 1, -2); for (const t of [0.35, 0.55, 0.75]) line(p, w - 4, h * t, w - 4 - w * 0.16, h * t); return { vessel, span: [h * 0.08, h] };
  }, wet(0.5)),
  conical: part('Conical flask', [120, 150], (p, w, h) => {
    const n = w * 0.17, r = Math.min(10, w * 0.09), vessel = both(p, (q) => { q.moveTo(w / 2 - n, 0); q.lineTo(w / 2 - n, h * 0.28); q.lineTo(3, h - r); q.quadraticCurveTo(0, h, r, h); q.lineTo(w - r, h); q.quadraticCurveTo(w, h, w - 3, h - r); q.lineTo(w / 2 + n, h * 0.28); q.lineTo(w / 2 + n, 0); });
    line(p, w / 2 - n - 4, 0, w / 2 + n + 4, 0); return { vessel, span: [h * 0.28, h] };
  }, wet(0.4)),
  round: part('Round-bottom flask', [120, 160], (p, w, h) => {
    const r = w / 2, n = w * 0.14, cy = h - r, a = Math.asin(n / r), vessel = both(p, (q) => { q.moveTo(w / 2 - n, 0); q.lineTo(w / 2 - n, cy - r * Math.cos(a)); q.arc(w / 2, cy, r, -Math.PI / 2 - a, -Math.PI / 2 + a, true); q.lineTo(w / 2 + n, 0); });
    line(p, w / 2 - n - 4, 0, w / 2 + n + 4, 0); return { vessel, span: [cy - r * 0.9, h] };
  }, wet(0.45)),
  tube: part('Test tube', [34, 140], (p, w, h) => {
    const r = Math.max(0.5, w / 2 - 2), vessel = both(p, (q) => { q.moveTo(2, 0); q.lineTo(2, h - r); q.arc(w / 2, h - r, r, Math.PI, 0, true); q.lineTo(w - 2, 0); });
    line(p, -2, 0, w + 2, 0); return { vessel, span: [h * 0.05, h] };
  }, wet(0.35)),
  measuring: part('Measuring cylinder', [60, 180], (p, w, h) => {
    const x = w * 0.2, b = h - 8, vessel = both(p, (q) => { q.moveTo(x, 0); q.lineTo(x, b); q.lineTo(w - x, b); q.lineTo(w - x, 0); });
    line(p, x, 0, x - 5, -4); line(p, 0, h, w, h); line(p, 0, h, x, b); line(p, w, h, w - x, b); for (let i = 1; i < 10; i++) line(p, w - x, b - (b * 0.92 * i) / 10, w - x - (i % 5 ? 8 : 15), b - (b * 0.92 * i) / 10); return { vessel, span: [b * 0.08, b] };
  }, wet(0.5)),
  burette: part('Burette', [44, 260], (p, w, h) => {
    const x = w * 0.28, b = h * 0.8, m = w / 2, vessel = both(p, (q) => { q.moveTo(x, 0); q.lineTo(x, b); q.lineTo(m - 3, b + 12); q.lineTo(m - 3, h); q.lineTo(m + 3, h); q.lineTo(m + 3, b + 12); q.lineTo(w - x, b); q.lineTo(w - x, 0); });
    for (let i = 1; i < 11; i++) line(p, w - x, (b * i) / 11, w - x - (i % 5 ? 7 : 12), (b * i) / 11); line(p, m - 13, b + 24, m + 13, b + 24); line(p, m + 13, b + 19, m + 13, b + 29); return { vessel, span: [b / 11, h] };
  }, wet(0.85)),
  funnel: part('Filter funnel', [100, 130], (p, w, h) => {
    const n = w * 0.06, y = h * 0.5, vessel = both(p, (q) => { q.moveTo(0, 0); q.lineTo(w / 2 - n, y); q.lineTo(w / 2 - n, h); q.lineTo(w / 2 + n, h - 8); q.lineTo(w / 2 + n, y); q.lineTo(w, 0); });
    const d = P((q) => line(q, w * 0.1, 0, w / 2, y * 0.9, w * 0.9, 0)); return { vessel, span: [h * 0.06, y], dash: d };
  }, wet(0)),
  separating: part('Separating funnel', [90, 190], (p, w, h) => {
    const m = w / 2, vessel = both(p, (q) => { q.moveTo(m - 8, 0); q.lineTo(m - 8, h * 0.1); q.bezierCurveTo(-w * 0.16, h * 0.2, 0, h * 0.5, m - 3, h * 0.7); q.lineTo(m - 3, h); q.lineTo(m + 3, h); q.lineTo(m + 3, h * 0.7); q.bezierCurveTo(w, h * 0.5, w * 1.16, h * 0.2, m + 8, h * 0.1); q.lineTo(m + 8, 0); });
    line(p, m - 14, h * 0.8, m + 14, h * 0.8); line(p, m - 12, 0, m + 12, 0); return { vessel, span: [h * 0.12, h] };
  }, wet(0.6)),
  condenser: part('Condenser', [220, 50], (p, w, h) => { // lies flat; turn it to slope
    const m = h / 2, a = w * 0.14; line(p, 0, m - 5, w, m - 5); line(p, 0, m + 5, w, m + 5); p.rect(a, h * 0.12, w - 2 * a, h * 0.76);
    line(p, a + 14, h * 0.12, a + 14, -8); line(p, a + 24, h * 0.12, a + 24, -8); line(p, w - a - 14, h * 0.88, w - a - 14, h + 8); line(p, w - a - 24, h * 0.88, w - a - 24, h + 8);
    return { vessel: P((q) => { q.rect(a, h * 0.12, w - 2 * a, Math.max(0, m - 5 - h * 0.12)); q.rect(a, m + 5, w - 2 * a, Math.max(0, h * 0.88 - m - 5)); }), span: [h * 0.12, h * 0.88] };
  }, wet(1)),
  dish: part('Evaporating dish', [120, 44], (p, w, h) => {
    const vessel = both(p, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(w * 0.12, h, w * 0.36, h); q.lineTo(w * 0.64, h); q.quadraticCurveTo(w * 0.88, h, w, 0); }); line(p, 0, 0, -6, -3); return { vessel, span: [h * 0.08, h] };
  }, wet(0.5)),
  trough: part('Water trough', [220, 90], (p, w, h) => { const vessel = both(p, (q) => line(q, 0, 0, 0, h, w, h, w, 0)); return { vessel, span: [h * 0.06, h] }; }, wet(0.7)),
  syringe: part('Gas syringe', [220, 44], (p, w, h) => {
    line(p, 0, h / 2 - 3, 14, h / 2 - 3); line(p, 0, h / 2 + 3, 14, h / 2 + 3); p.rect(14, h * 0.1, w * 0.62, h * 0.8); line(p, w * 0.48, h * 0.1, w * 0.48, h * 0.9); line(p, w * 0.48, h / 2, w, h / 2); line(p, w, h * 0.15, w, h * 0.85); for (let i = 1; i < 8; i++) line(p, 14 + (w * 0.62 * i) / 9, h * 0.1, 14 + (w * 0.62 * i) / 9, h * 0.3);
  }),
  burner: part('Bunsen burner', [70, 150], (p, w, h) => {
    const m = w / 2, y = h * 0.42; p.rect(m - 7, y, 14, h * 0.46); p.rect(m - 10, h * 0.72, 20, 10); line(p, m - 7, h * 0.88, 6, h); line(p, m + 7, h * 0.88, w - 6, h); line(p, 0, h, w, h); line(p, m + 7, h * 0.86, w + 10, h * 0.86); line(p, m + 7, h * 0.82, w + 10, h * 0.82);
    p.moveTo(m - 7, y); p.bezierCurveTo(m - 22, y * 0.55, m - 4, y * 0.4, m, 0); p.bezierCurveTo(m + 4, y * 0.4, m + 22, y * 0.55, m + 7, y); p.moveTo(m - 4, y); p.quadraticCurveTo(m - 6, y * 0.7, m, y * 0.5); p.quadraticCurveTo(m + 6, y * 0.7, m + 4, y);
  }),
  tripod: part('Tripod and gauze', [150, 120], (p, w, h) => { line(p, 0, 0, w, 0); line(p, w * 0.12, 8, w * 0.88, 8); line(p, w * 0.16, 8, w * 0.06, h); line(p, w * 0.5, 8, w * 0.5, h * 0.9); line(p, w * 0.84, 8, w * 0.94, h); for (let x = 6; x < w - 4; x += 10) line(p, x, 0, x + 5, 4, x + 10, 0); }),
  stand: part('Stand and clamp', [150, 300], (p, w, h) => { p.rect(0, h - 12, w * 0.7, 12); line(p, w * 0.14, h - 12, w * 0.14, 0); line(p, w * 0.19, h - 12, w * 0.19, 0); line(p, w * 0.14, 0, w * 0.19, 0); const y = h * 0.24; p.rect(w * 0.1, y - 8, w * 0.13, 16); line(p, w * 0.23, y, w * 0.74, y); line(p, w, y - 9, w * 0.8, y - 9, w * 0.74, y, w * 0.8, y + 9, w, y + 9); }),
  thermometer: part('Thermometer', [22, 200], (p, w, h) => { const m = w / 2, r = Math.max(0.5, w / 2 - 2); p.moveTo(m - 4, h - 2 * r); p.lineTo(m - 4, 4); p.arc(m, 4, 4, Math.PI, 0); p.lineTo(m + 4, h - 2 * r); for (let i = 1; i < 9; i++) line(p, m + 4, h * 0.08 * i, m + (i % 2 ? 8 : 11), h * 0.08 * i); const f = new Path2D(); f.arc(m, h - r, r, 0, Math.PI * 2); f.rect(m - 1.5, h * 0.35, 3, h * 0.65 - r); return { fill: f }; }),
  delivery: part('Delivery tube', [180, 110], (p, w, h) => { const t = 7; line(p, 0, h, 0, 0, w, 0, w, h); line(p, t, h, t, t, w - t, t, w - t, h); }),
  bung: part('Bung', [36, 24], (p, w, h) => { line(p, 0, 0, w, 0, w * 0.86, h, w * 0.14, h); p.closePath(); }),
};
