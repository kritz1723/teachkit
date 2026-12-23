// Reads maths the way people type it: y = x² − 3, 2sin(3x), |x − 1|, x^2 + y^2 = 25, a e^(−bx).
// A small parser that builds functions; nothing typed is ever run as code. Pure, runnable under node --test.
//   parseEquation(text) -> { kind: 'y' | 'x' | 'both', f(env), params: ['a', 'b'], trig } or throws Error with a plain message
//     'y': y = f(x)    'x': only x, a vertical line where f = 0    'both': a curve where f(x, y) = 0
//   env = { x, y, a, b, ..., deg: true for angles in degrees }
const D2R = Math.PI / 180, inA = (e, v) => (e.deg ? v * D2R : v), outA = (e, v) => (e.deg ? v / D2R : v);
const snap = (v) => (Math.abs(v) < 1e-15 ? 0 : v);
const FN = {
  sin: (v, e) => snap(Math.sin(inA(e, v))), cos: (v, e) => snap(Math.cos(inA(e, v))), tan: (v, e) => Math.sin(inA(e, v)) / snap(Math.cos(inA(e, v))),
  sec: (v, e) => 1 / snap(Math.cos(inA(e, v))), csc: (v, e) => 1 / snap(Math.sin(inA(e, v))), cosec: (v, e) => 1 / snap(Math.sin(inA(e, v))), cot: (v, e) => Math.cos(inA(e, v)) / snap(Math.sin(inA(e, v))),
  asin: (v, e) => outA(e, Math.asin(v)), acos: (v, e) => outA(e, Math.acos(v)), atan: (v, e) => outA(e, Math.atan(v)),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, sign: Math.sign,
};
for (const k of ['sin', 'cos', 'tan']) FN['arc' + k] = FN['a' + k];
const TRIG = /^(a|arc)?(sin|cos|tan)$|^(sec|csc|cosec|cot)$/;
const NAMES = Object.keys(FN).sort((a, b) => b.length - a.length);
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };

// Powers with the real roots people expect: (−8)^(1/3) = −2
export function power(a, b) {
  if (a < 0 && !Number.isInteger(b)) {
    for (const q of [3, 5, 7, 9]) { const p = Math.round(b * q); if (Math.abs(b * q - p) < 1e-9) return (p % 2 ? -1 : 1) * (-a) ** b; }
    return NaN;
  }
  return a ** b;
}

function tokens(text) {
  const s = text.replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/[[{]/g, '(').replace(/[\]}]/g, ')').replace(/π/g, ' pi ').replace(/√/g, ' sqrt ').replace(/∛/g, ' cbrt ').replace(/\*\*/g, '^'), out = [];
  for (let i = 0; i < s.length;) {
    const c = s[i], rest = s.slice(i);
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(rest);
    if (num) { out.push({ t: 'n', v: +num[0] }); i += num[0].length; continue; }
    if (c in SUP) { let v = 0; while (s[i] in SUP) v = v * 10 + SUP[s[i++]]; out.push({ t: '^' }, { t: 'n', v }); continue; }
    if (/[a-z]/i.test(c)) {
      const low = rest.toLowerCase(), f = NAMES.find((n) => low.startsWith(n));
      if (f) { out.push({ t: 'f', v: f }); i += f.length; } else if (low.startsWith('pi')) { out.push({ t: 'n', v: Math.PI }); i += 2; } else { out.push({ t: 'v', v: c.toLowerCase() }); i++; }
      continue;
    }
    if ('+-*/^()|='.includes(c)) { out.push({ t: c }); i++; continue; }
    if ('<>≤≥'.includes(c)) throw new Error('Only equations with = can be drawn, not < or >.');
    throw new Error(`"${c}" is not understood here.`);
  }
  return out;
}

function parser(tk) {
  let i = 0, bars = 0;
  const used = new Set(), info = { trig: false }, is = (t) => tk[i]?.t === t, need = (t, m) => { if (!is(t)) throw new Error(m); i++; };
  const starts = () => tk[i] && ('nvf('.includes(tk[i].t) || (is('|') && !bars));
  const sum = () => {
    let a = product();
    while (is('+') || is('-')) { const op = tk[i++].t, l = a, r = product(); a = op === '+' ? (e) => l(e) + r(e) : (e) => l(e) - r(e); }
    return a;
  };
  const product = () => {
    let a = signed();
    for (;;) {
      const l = a;
      if (is('*')) { i++; const r = signed(); a = (e) => l(e) * r(e); } else if (is('/')) { i++; const r = signed(); a = (e) => l(e) / r(e); } else if (starts()) { const r = raised(); a = (e) => l(e) * r(e); } else return a;
    }
  };
  const signed = () => { if (is('-')) { i++; const v = signed(); return (e) => -v(e); } if (is('+')) { i++; return signed(); } return raised(); };
  const raised = () => { const a = atom(); if (!is('^')) return a; i++; const b = signed(); return (e) => power(a(e), b(e)); };
  const atom = () => {
    const q = tk[i++];
    if (!q) throw new Error('Something is missing at the end.');
    if (q.t === 'n') return () => q.v;
    if (q.t === '(') { const was = bars; bars = 0; const v = sum(); bars = was; need(')', 'A bracket is not closed.'); return v; }
    if (q.t === '|') { bars++; const v = sum(); bars--; need('|', 'A | is not closed.'); return (e) => Math.abs(v(e)); }
    if (q.t === 'v') { if (q.v === 'e') return () => Math.E; used.add(q.v); return (e) => e[q.v]; }
    if (q.t === 'f') {
      let name = q.v, pow = null;
      if (is('^')) { i++; let neg = false; if (is('-')) { neg = true; i++; } if (!is('n')) throw new Error(`Write the power after the bracket: ${name}(x)^2.`); pow = (neg ? -1 : 1) * tk[i++].v; if (pow === -1 && FN['a' + name]) { name = 'a' + name; pow = null; } }
      if (TRIG.test(name)) info.trig = true;
      let arg;
      if (is('(')) { i++; const was = bars; bars = 0; arg = sum(); bars = was; need(')', 'A bracket is not closed.'); } else {
        if (!starts() && !is('-')) throw new Error(`${name} of what? Write ${name}(x).`);
        arg = is('-') ? signed() : raised();
        while (starts() && !is('f')) { const l = arg, r = raised(); arg = (e) => l(e) * r(e); } // sin 2x = sin(2x)
      }
      const f = FN[name];
      return pow == null ? (e) => f(arg(e), e) : (e) => power(f(arg(e), e), pow);
    }
    throw new Error(q.t === ')' ? 'There is a ) too many, or nothing before it.' : `Something is missing before "${q.t}".`);
  };
  return { used, info, all() { const v = sum(); if (i < tk.length) throw new Error(tk[i].t === ')' ? 'There is a ) too many.' : `"${tk[i].t}" is in an unexpected place.`); return v; } };
}

export function parseEquation(text) {
  const src = String(text || '').trim();
  if (!src) throw new Error('');
  const sides = src.split('=');
  if (sides.length > 2) throw new Error('Use one = sign.');
  const read = (s) => { const t = tokens(s); if (!t.length) throw new Error('One side of the = is empty.'); const p = parser(t), f = p.all(); return { f, used: p.used, trig: p.info.trig }; };
  const right = read(sides[sides.length - 1]), pack = (kind, f, ...of) => ({ kind, f, trig: of.some((q) => q.trig), params: [...new Set(of.flatMap((q) => [...q.used]))].filter((v) => v !== 'x' && v !== 'y').sort() });
  const named = sides.length === 1 || /^\s*(y|[f-h]\s*\(\s*x\s*\))\s*$/i.test(sides[0]);
  if (named && !right.used.has('y')) return pack('y', right.f, right);
  if (sides.length === 1) throw new Error('Add = and the other side.');
  const left = read(sides[0]), f = (e) => left.f(e) - right.f(e), hasY = left.used.has('y') || right.used.has('y');
  if (!hasY && !left.used.has('x') && !right.used.has('x')) throw new Error('There is no x or y in it.');
  return pack(hasY ? 'both' : 'x', f, left, right);
}
