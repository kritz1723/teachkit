// What a lesson said, read from the board's own text and equations. Pure, runs under node --test.
import { headingOf } from '../material/lessonlinks.js';

const RECAP = /\b(remember|summary|recap|key points?|key ideas?|formulas?|formulae)\b/i;
export const MARK = 'Lesson summary'; // heading of the pages made here, so a summary never sums up a summary
const HINT = '#6b7480', HEAD = '#1f5bd8'; // colours of the small print and the sub-headings in ready-made lessons
const flat = (t) => String(t).replace(/\s+/g, ' ').trim();
const inside = (o, c) => o.x >= c.x - 2 && o.y >= c.y - 2 && o.x <= c.x + c.w && o.y <= c.y + c.h;

// -> [{ index, title, on, ink, points: [{ kind: 'text'|'eq', text, obj, on }] }] for the pages that hold something
export function pointsOf(pages) {
  const out = [];
  pages.forEach((p, index) => {
    const title = flat(headingOf(p));
    if (!p.objects.length || title.startsWith(MARK)) return;
    const covers = p.objects.filter((o) => o.type === 'cover'), points = [], had = new Set(); let first = true;
    for (const o of p.objects) {
      if (!['text', 'sticky', 'equation'].includes(o.type) || covers.some((c) => inside(o, c))) continue; // answers under covers stay out
      const text = flat(o.type === 'equation' ? texPlain(o.tex) : o.text);
      if (o.type === 'text' && first && text.startsWith(title)) { first = false; if (text === title) continue; }
      if (!text || had.has(text) || (o.type === 'text' && text.length < 3)) continue;
      had.add(text); points.push({ kind: o.type === 'equation' ? 'eq' : o.color === HEAD && o.size > 21 ? 'head' : 'text', text, obj: o, on: false, hint: o.type === 'text' && o.color === HINT });
    }
    out.push({ index, title: title || `Page ${index + 1}`, on: !/^(your turn|practi[cs]e)\b/i.test(title), ink: p.objects.some((o) => o.type === 'stroke' && o.kind !== 'hl'), recap: RECAP.test(title), points });
  });
  // a page of things to remember says it best; without one, take the first few sentences of each page
  const some = out.some((p) => p.recap && p.points.length);
  for (const p of out) { let n = 0; for (const q of p.points) q.on = !q.hint && (some ? p.recap : n < 3 && (q.kind === 'eq' || (q.kind === 'text' && q.text.split(' ').length > 3)) && !!++n); }
  return out;
}

// topics to list: not the recap page, nor a first page that only repeats the lesson's name
export const covered = (title, pages) => { const l = pages.filter((p) => p.on && !p.recap); return l.filter((p) => l.length < 2 || !title.toLowerCase().startsWith(p.title.toLowerCase())).map((p) => p.title); };
export const chosen = (pages) => pages.filter((p) => p.on).flatMap((p) => p.points.filter((q) => q.on));

export function summaryText({ title, sub, pages, extra, homework, next }) {
  const out = [title, sub];
  const part = (h, l) => { if (l.length) out.push('', h, ...l.map((t) => (t.kind === 'head' ? t.text + ':' : '• ' + (t.text ?? t)))); };
  part('What we covered', covered(title, pages)); part('Key points', [...chosen(pages), ...lines(extra)]); part('Homework', lines(homework)); part('Next time', lines(next));
  return out.filter((t, i) => t || i > 1).join('\n');
}
export const lines = (t) => String(t || '').split('\n').map((l) => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);

// LaTeX as plain characters, for a message: \frac{a}{b} -> a/b, v^2 -> v²
const SYM = { times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', sim: '~', propto: '∝', infty: '∞', to: '→', rightarrow: '→', Rightarrow: '⇒', implies: '⇒', longrightarrow: '→', rightleftharpoons: '⇌', leftrightarrow: '↔', int: '∫', oint: '∮', sum: 'Σ', partial: '∂', nabla: '∇', degree: '°', circ: '°', ldots: '…', cdots: '…', dots: '…', prime: '′', hbar: 'ħ', ell: 'ℓ', parallel: '∥', perp: '⊥', angle: '∠', therefore: '∴', because: '∵', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', eta: 'η', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', xi: 'ξ', zeta: 'ζ', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω', quad: '  ', qquad: ' ; ' };
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', n: 'ⁿ', '°': '°', '′': '′', '*': '*' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
const script = (t, map, mark) => ([...t].every((c) => map[c]) ? [...t].map((c) => map[c]).join('') : mark + (t.length > 1 ? `(${t})` : t));
export function texPlain(tex) {
  let i = 0;
  const s = String(tex);
  const arg = () => { while (s[i] === ' ') i++; if (s[i] === '{') { i++; const r = run('}'); i++; return r; } if (s[i] === '\\') return cmd(); return s[i++] ?? ''; };
  const wrapIf = (t) => (/[\s+\-−=/·×]/.test(t.trim()) ? `(${t.trim()})` : t.trim());
  const cmd = () => {
    i++;
    const m = /^[a-zA-Z]+/.exec(s.slice(i));
    if (!m) { const c = s[i++] ?? ''; return c === '\\' ? '; ' : ',;: !'.includes(c) ? ' ' : c; }
    const n = m[0]; i += n.length;
    if (/^[dt]?frac$/.test(n)) { const a = arg().trim(), b = arg().trim(); return a === '1' && b === '2' ? '½' : `${wrapIf(a)}/${/^\d+\D/.test(b) ? `(${b})` : wrapIf(b)}`; }
    if (n === 'sqrt') { let r = ''; if (s[i] === '[') { r = s.slice(i + 1, s.indexOf(']', i)); i = s.indexOf(']', i) + 1; } return `${script(r, SUP, '^').replace('^', '')}√${wrapIf(arg())}`; }
    if (n === 'left' || n === 'right') { if (s[i] === '.') { i++; return ''; } return s[i] === '\\' ? cmd() : s[i++] ?? ''; }
    if (n === 'begin' || n === 'end') { arg(); return ''; }
    if (/^(text|mathrm|mathbf|mathit|textbf|vec|hat|bar|overline|boxed|ce|operatorname|dot|ddot|tilde|underline|boldsymbol|mathcal)$/.test(n)) return arg();
    if (n === 'x' || n === 'xrightarrow') return ` →(${arg()}) `;
    return SYM[n] ?? (/^(big|Big|bigg|displaystyle|limits|nolimits)$/.test(n) ? '' : (/^(sin|cos|tan|log|ln|exp|lim|max|min)$/.test(n) ? ` ${n} ` : n));
  };
  function run(stop) {
    let out = '';
    while (i < s.length && s[i] !== stop) {
      const c = s[i];
      if (c === '\\') out += cmd();
      else if (c === '^') { i++; out = out.trimEnd() + script(arg(), SUP, '^'); } else if (c === '_') { i++; const t = arg(); out = out.trimEnd() + ([...t].every((q) => SUB[q]) ? script(t, SUB, '') : /^\w$/.test(t) ? '_' + t : `_${wrapIf(t)}`); }
      else if (c === '{') { i++; out += run('}'); i++; } else { out += c === '&' ? ' ' : c; i++; }
    }
    return out;
  }
  let out = '';
  while (i < s.length) { out += run(); if (s[i] === '}') i++; }
  return out.replace(/Δ\s+/g, 'Δ').replace(/\s+/g, ' ').replace(/ ([;,)])/g, '$1').replace(/\( /g, '(').replace(/^; |;$/g, '').trim();
}
