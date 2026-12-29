// Ink on a blackboard. Colours are saved as they are on white paper; on a dark board each one is
// drawn lighter or darker so it still reads: black ink shows white, pale fills turn deep. Changing the
// board back loses nothing. Pure except adapt(), which hooks a canvas context.
export const PAPERS = {
  '': { label: 'Whiteboard', color: '#fbfbf8' },
  green: { label: 'Green board', color: '#1e3a31' },
  black: { label: 'Blackboard', color: '#17191c' },
};
export const isDark = (page) => !!page?.paper && Object.hasOwn(PAPERS, page.paper);
export const paperColor = (page) => (PAPERS[page?.paper] || PAPERS['']).color;

// Darker inks, offered after the bright ones wherever a colour is picked.
export const DARK_COLORS = ['#14306b', '#7a1626', '#14532d', '#6b3a12', '#44197a', '#4b5563'];
export const COLOR_NAMES = { '#1d1d1f': 'Black', '#1f5bd8': 'Blue', '#d62828': 'Red', '#2a9d3a': 'Green', '#f08c00': 'Orange', '#7b3fe4': 'Purple', '#14306b': 'Navy', '#7a1626': 'Maroon', '#14532d': 'Dark green', '#6b3a12': 'Brown', '#44197a': 'Dark purple', '#4b5563': 'Dark grey' };
// black or white writing, whichever reads on this paper
export const inkOn = (c) => { const q = readColor(c); return q && (q[0] * 299 + q[1] * 587 + q[2] * 114) / 1000 < 128 ? '#ffffff' : '#1d1d1f'; };

const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
export function readColor(s) {
  s = String(s).trim().toLowerCase();
  if (NAMED[s]) return NAMED[s];
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    const h = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1];
    if (h.length !== 6 && h.length !== 8) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1);
  }
  m = /^rgba?\(([^)]+)\)$/.exec(s);
  if (!m) return null;
  const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return v.length >= 3 && v.every(Number.isFinite) ? [v[0], v[1], v[2], v[3] ?? 1] : null;
}
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
const memo = new Map();
export function darkInk(color) {
  if (typeof color !== 'string') return color; // gradients and patterns stay
  let out = memo.get(color);
  if (out !== undefined) return out;
  const c = readColor(color);
  if (!c) out = color;
  else {
    const [h, s0, l] = toHsl(c), s = l > 0.8 ? s0 * 0.45 : s0; // pale fills turn deep, not garish
    let k = 1 - 0.85 * l;
    if (s > 0.35 && l > 0.2 && l < 0.62) k = Math.max(k, h > 200 && h < 290 ? 0.74 : 0.68); // coloured ink: bright enough to read
    else if (l > 0.2 && l < 0.62) k = Math.max(k, 0.7);
    const q = `${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(k * 100).toFixed(1)}%`;
    out = c[3] < 1 ? `hsl(${q} / ${+c[3].toFixed(3)})` : `hsl(${q})`;
  }
  if (memo.size > 2000) memo.clear();
  memo.set(color, out);
  return out;
}

// Make a context draw every plain colour through darkInk while ctx.dark is on.
export function adapt(ctx, dark) {
  if (!dark && !ctx.inkHook) return;
  ctx.dark = dark;
  if (ctx.inkHook) return;
  ctx.inkHook = true;
  const proto = Object.getPrototypeOf(ctx);
  for (const k of ['fillStyle', 'strokeStyle']) {
    const d = Object.getOwnPropertyDescriptor(proto, k);
    Object.defineProperty(ctx, k, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, this.dark ? darkInk(v) : v); } });
  }
}
