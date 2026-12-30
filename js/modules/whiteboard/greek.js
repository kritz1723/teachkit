// Greek letters: a card for each of the 24, one at a time or as a whole chart.   'greek' type { x, y, w, h, n }
// A card is drawn on a 250 x 160 sheet. Pictures are drawn here, in the box x 128 to 242, y 8 to 72.
import { boxBounds, inBox, scaleBox } from '../../core/xform.js';
import { uuid } from '../../core/scene.js';
import { INK, SOFT, line, arrow, text, dot, poly, rich, turned } from '../sims/simkit.js';

const W = 250, H = 160, GAP = 14;
const TONES = [['#e8f0fd', '#1f4e9c'], ['#fdeceb', '#b03a2e'], ['#e4f5f2', '#1b7a6d'], ['#fdf4e0', '#96690a'], ['#f1ebfb', '#6a3fb5'], ['#e9f6ea', '#2b7a37']];
const curve = (c, f, x0, x1, col, w = 2, fill) => { const p = []; for (let x = x0; x <= x1; x += 1) p.push([x, f(x)]); if (fill) { c.globalAlpha = 0.22; poly(c, [...p, [x1, 66], [x0, 66]], col, 'rgba(0,0,0,0)', 0); c.globalAlpha = 1; } line(c, p, col, w); };
const axes = (c, y = 66) => { arrow(c, 138, y + 4, 138, 10, SOFT, 1.4, 6); arrow(c, 134, y, 240, y, SOFT, 1.4, 6); };
const arc = (c, x, y, r, a, b, col, w = 2) => { c.beginPath(); c.arc(x, y, r, a, b); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const angle = (l) => (c, k) => { poly(c, [[144, 64], [178, 64], [170, 42]], k + '33', 'rgba(0,0,0,0)', 0); line(c, [[232, 64], [144, 64], [208, 14]], INK); arc(c, 144, 64, 34, -0.663, 0, k); text(c, l, 190, 50, { size: 17, color: k, italic: true }); };
const like = (a, b) => (c, k) => { text(c, a, 154, 40, { size: 44, color: k, align: 'center' }); text(c, 'is not', 188, 42, { size: 11, color: SOFT, align: 'center' }); text(c, b, 222, 40, { size: 44, align: 'center', color: SOFT }); };
const nucleus = (what) => (c, k) => { for (const [x, y, q] of [[150, 36, 0], [160, 30, 1], [160, 42, 1], [152, 46, 1], [168, 37, 0], [152, 28, 1]]) dot(c, x, y, 7, q ? '#b9c0ca' : '#e58a80', INK, 1); what(c, k); };

//  small, capital, name, how it is said, what the card shows, formula ({a/b} is a fraction), picture, [subject, meanings] for the detail
export const LETTERS = [
  ['α', 'Α', 'Alpha', 'AL-fa', ['Angular acceleration', 'Alpha particle'], 'α = {Δω/Δt}', angle('α'), [['Physics', 'angular acceleration, alpha particle (helium nucleus), temperature coefficient of resistance'], ['Maths', 'an angle, a root of an equation'], ['Chemistry', 'degree of dissociation']]],
  ['β', 'Β', 'Beta', 'BEE-ta or BAY-ta', ['Beta particle', 'Current gain'], 'β = {Ic/Ib}', nucleus((c, k) => { arrow(c, 178, 32, 218, 18, k); dot(c, 226, 15, 6, k); text(c, '−', 226, 15, { size: 12, color: '#fff', align: 'center', bold: true }); text(c, 'electron', 208, 48, { size: 12, color: k, align: 'center' }); }), [['Physics', 'beta particle (an electron or positron), current gain of a transistor, fringe width'], ['Maths', 'an angle, a root of an equation']]],
  ['γ', 'Γ', 'Gamma', 'GAM-a', ['Gamma ray', 'Ratio of heat capacities'], 'γ = {Cp/Cv}', nucleus((c, k) => { curve(c, (x) => 34 - 7 * Math.sin((x - 180) / 2.4), 180, 226, k); arrow(c, 226, 34, 240, 34, k, 2, 8); }), [['Physics', 'gamma ray, ratio of heat capacities, volume expansion coefficient; surface tension in some books'], ['Maths', 'an angle; capital Γ: the gamma function']]],
  ['δ', 'Δ', 'Delta', 'DEL-ta', ['Change in', 'Small change'], 'Δx = x₂ − x₁', (c, k) => { arrow(c, 134, 52, 240, 52, SOFT, 1.4, 6); dot(c, 156, 52, 5, INK); dot(c, 216, 52, 5, k); text(c, 'x₁', 156, 68, { size: 13, align: 'center' }); text(c, 'x₂', 216, 68, { size: 13, align: 'center' }); arrow(c, 156, 34, 216, 34, k); text(c, 'Δx', 186, 20, { size: 16, color: k, align: 'center', bold: true }); }, [['Every science', 'capital Δ: a change in something; small δ: a very small change'], ['Maths', 'capital Δ: a triangle, a determinant, the discriminant b² − 4ac'], ['Chemistry', 'capital Δ over an arrow: heat; small δ: a slight charge, δ+ and δ−']]],
  ['ε', 'Ε', 'Epsilon', 'EP-si-lon', ['Permittivity', 'EMF of a cell'], 'C = {ε₀A/d}', (c, k) => { line(c, [[152, 12], [152, 68]], '#d62828', 4); line(c, [[226, 12], [226, 68]], '#1f5bd8', 4); for (const y of [20, 40, 60]) arrow(c, 158, y, 219, y, k, 1.6, 7); text(c, '+', 140, 40, { size: 18, color: '#d62828', align: 'center' }); text(c, '−', 238, 40, { size: 18, color: '#1f5bd8', align: 'center' }); }, [['Physics', 'permittivity (ε₀ for empty space), EMF, strain'], ['Maths', 'a very small positive number'], ['Chemistry', 'molar absorption coefficient']]],
  ['ζ', 'Ζ', 'Zeta', 'ZEE-ta', ['Damping ratio', 'Zeta function'], 'ζ < 1: dies away', (c, k) => { axes(c, 40); curve(c, (x) => 40 - 28 * Math.exp(-(x - 138) / 34) * Math.cos((x - 138) / 3.6), 138, 232, k); }, [['Physics and engineering', 'damping ratio: how quickly a swing dies away'], ['Maths', 'the Riemann zeta function']]],
  ['η', 'Η', 'Eta', 'EE-ta or AY-ta', ['Efficiency', 'Viscosity'], 'η = {useful work/energy in}', (c, k) => { c.fillStyle = k + '2e'; c.fillRect(170, 20, 34, 40); line(c, [[170, 20], [204, 20], [204, 60], [170, 60], [170, 20]], INK); arrow(c, 134, 40, 168, 40, k, 7, 14); arrow(c, 205, 30, 238, 30, k, 4, 10); arrow(c, 205, 51, 230, 51, SOFT, 2.4, 8); text(c, 'lost', 218, 66, { size: 11, color: SOFT, align: 'center' }); }, [['Physics', 'efficiency of an engine, viscosity of a liquid']]],
  ['θ', 'Θ', 'Theta', 'THEE-ta or THAY-ta', ['Angle', 'Temperature'], 's = rθ', angle('θ'), [['Maths', 'an angle, most often of all'], ['Physics', 'angle turned, angle of incidence, temperature']]],
  ['ι', 'Ι', 'Iota', 'eye-OH-ta', ['Hardly used:', 'it looks like i'], '', like('ι', 'i'), [['Every science', 'hardly used, because it looks like the letter i'], ['Note', 'the unit vector î and the imaginary number i are the ordinary letter i, not iota']]],
  ['κ', 'Κ', 'Kappa', 'KAP-a', ['Curvature', 'Dielectric constant'], 'κ = {1/R}', (c, k) => { c.setLineDash([4, 4]); arc(c, 186, 44, 26, 0, 7, SOFT, 1.2); c.setLineDash([]); arc(c, 186, 44, 26, Math.PI * 1.08, Math.PI * 1.92, k, 4); dot(c, 186, 44, 3, INK); arrow(c, 186, 44, 204, 25, INK, 1.8, 7); text(c, 'R', 187, 28, { size: 14, italic: true }); }, [['Maths', 'curvature: how sharply a curve bends'], ['Physics', 'dielectric constant, thermal conductivity'], ['Chemistry', 'conductivity of a solution']]],
  ['λ', 'Λ', 'Lambda', 'LAM-da', ['Wavelength', 'Decay constant'], 'v = fλ', (c, k) => { arrow(c, 134, 48, 242, 48, SOFT, 1.2, 6); curve(c, (x) => 48 - 16 * Math.sin((x - 138) / 7), 138, 234, k); line(c, [[149, 28], [149, 14]], SOFT, 1.2); line(c, [[193, 28], [193, 14]], SOFT, 1.2); arrow(c, 171, 20, 150, 20, INK, 1.6, 6); arrow(c, 171, 20, 192, 20, INK, 1.6, 6); text(c, 'λ', 171, 11, { size: 13, color: k, align: 'center', bold: true }); }, [['Physics', 'wavelength, decay constant, charge per metre'], ['Maths', 'a multiplier, an eigenvalue'], ['Chemistry', 'capital Λ: molar conductivity']]],
  ['μ', 'Μ', 'Mu', 'mew', ['Coefficient of friction', 'Micro: a millionth'], 'f = μN', (c, k) => { line(c, [[134, 60], [240, 60]], INK, 2); for (let x = 142; x < 240; x += 11) line(c, [[x, 60], [x - 6, 67]], SOFT, 1.1); c.fillStyle = k + '33'; c.fillRect(166, 28, 42, 32); line(c, [[166, 28], [208, 28], [208, 60], [166, 60], [166, 28]], INK); arrow(c, 208, 40, 238, 40, INK); arrow(c, 166, 55, 138, 55, k); text(c, 'f', 146, 42, { size: 15, italic: true, color: k }); }, [['Physics', 'coefficient of friction, permeability (μ₀ for empty space), refractive index'], ['Units', 'micro, one millionth: 1 μm = 10⁻⁶ m'], ['Maths', 'the mean of a whole population']]],
  ['ν', 'Ν', 'Nu', 'new', ['Frequency', 'Looks like v'], 'E = hν', (c, k) => { arrow(c, 134, 40, 242, 40, SOFT, 1.2, 6); curve(c, (x) => 40 - 20 * Math.sin((x - 138) / 2.6), 138, 232, k); }, [['Physics', 'frequency, above all of light; the neutrino'], ['Note', 'take care: ν (nu) for frequency looks like v for speed']]],
  ['ξ', 'Ξ', 'Xi', 'ksigh or zigh', ['Displacement in a wave', 'Random variable'], '', (c, k) => { for (let i = 0; i < 9; i++) { const x = 140 + i * 11.5, y = 40 - 20 * Math.sin(i * 0.8); line(c, [[x, 40], [x, y]], k, 1.5); dot(c, x, y, 3.4, k); } line(c, [[134, 40], [240, 40]], SOFT, 1.2); text(c, 'ξ', 176, 12, { size: 16, color: k, bold: true }); }, [['Physics', 'displacement of a particle in a wave; capital Ξ: the xi particle'], ['Maths', 'a random variable, an unknown value inside an interval'], ['Chemistry', 'extent of reaction']]],
  ['ο', 'Ο', 'Omicron', 'OM-i-kron', ['Hardly used:', 'it looks like o'], '', like('ο', 'o'), [['Every science', 'hardly used, because it looks like the letter o and the number 0'], ['Computer science', 'the O in big O notation is said to come from it']]],
  ['π', 'Π', 'Pi', 'pie', ['3.14159…', 'Capital: multiply all'], 'π = {C/d}', (c, k) => { c.beginPath(); c.arc(186, 40, 28, 0, 7); c.fillStyle = k + '22'; c.fill(); arc(c, 186, 40, 28, 0, 7, k, 2.6); arrow(c, 186, 40, 160, 40, INK, 1.6, 7); arrow(c, 186, 40, 212, 40, INK, 1.6, 7); text(c, 'd', 186, 29, { size: 14, italic: true, align: 'center' }); text(c, 'C', 222, 22, { size: 14, italic: true, color: k }); }, [['Maths', 'distance round a circle divided by its width; capital Π: the product of a list'], ['Chemistry', 'pi bond; capital Π: osmotic pressure']]],
  ['ρ', 'Ρ', 'Rho', 'row', ['Density', 'Resistivity'], 'ρ = {m/V}', (c, k) => { poly(c, [[160, 30], [202, 30], [202, 68], [160, 68]], k + '2e'); poly(c, [[160, 30], [174, 16], [216, 16], [202, 30]], k + '18'); poly(c, [[202, 30], [216, 16], [216, 54], [202, 68]], k + '4a'); text(c, 'm', 181, 49, { size: 17, italic: true, align: 'center' }); }, [['Physics', 'density, resistivity, charge in each cubic metre']]],
  ['σ', 'Σ', 'Sigma', 'SIG-ma', ['Capital: add them all', 'Standard deviation'], 'σ = {F/A}', (c, k) => { axes(c); curve(c, (x) => 66 - 48 * Math.exp(-(((x - 188) / 16) ** 2) / 2), 142, 234, k, 2, true); line(c, [[188, 66], [188, 18]], SOFT, 1.2, [3, 3]); arrow(c, 188, 38, 204, 38, INK, 1.6, 6); text(c, 'σ', 212, 36, { size: 15, color: k, bold: true }); }, [['Maths', 'capital Σ: the sum of a list; small σ: standard deviation'], ['Physics', 'stress, conductivity, charge on each square metre, the Stefan–Boltzmann constant'], ['Chemistry', 'sigma bond']]],
  ['τ', 'Τ', 'Tau', 'rhymes with cow, or taw', ['Torque', 'Time constant'], 'τ = rF sin θ', (c, k) => { dot(c, 148, 52, 6, '#b9c0ca', INK, 1.5); line(c, [[154, 52], [222, 52]], INK, 5); arrow(c, 222, 52, 222, 14, k); text(c, 'F', 229, 22, { size: 14, italic: true, color: k }); text(c, 'r', 186, 65, { size: 14, italic: true, align: 'center' }); arc(c, 148, 52, 26, -1.25, -0.25, k, 2); text(c, 'τ', 180, 28, { size: 17, color: k, bold: true }); }, [['Physics', 'torque, time constant (RC in a circuit), mean life'], ['Engineering', 'shear stress']]],
  ['υ', 'Υ', 'Upsilon', 'UP-si-lon', ['Hardly used:', 'it looks like u and v'], '', like('υ', 'u'), [['Physics', 'capital Υ: the upsilon particle'], ['Every science', 'the small letter is hardly used, because it looks like u, v and ν']]],
  ['φ', 'Φ', 'Phi', 'fie or fee', ['Phase, angle', 'Capital: magnetic flux'], 'Φ = BA cos θ', (c, k) => { c.save(); c.beginPath(); c.ellipse(186, 40, 13, 28, 0, 0, 7); c.fillStyle = k + '2a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke(); c.restore(); for (const y of [22, 40, 58]) arrow(c, 140, y, 236, y, k, 1.8, 7); text(c, 'B', 142, 11, { size: 13, italic: true, color: k }); }, [['Physics', 'phase, capital Φ: magnetic or electric flux; work function'], ['Maths', 'an angle, the empty set (∅ is similar), the golden ratio 1.618…']]],
  ['χ', 'Χ', 'Chi', 'kigh', ['Magnetic susceptibility', 'Chi-squared test'], 'M = χH', (c, k) => { axes(c); curve(c, (x) => { const t = (x - 138) / 13; return 66 - 48 * (t * t * Math.exp(-t)) / 0.5413; }, 138, 234, k, 2, true); text(c, 'χ²', 204, 24, { size: 17, color: k, bold: true }); }, [['Physics', 'magnetic susceptibility: how strongly a material is magnetised'], ['Maths', 'the chi-squared test'], ['Chemistry', 'electronegativity; mole fraction in some books']]],
  ['ψ', 'Ψ', 'Psi', 'sigh or psigh', ['Wave function', '|ψ|²: chance of being there'], 'ψ(x, t)', (c, k) => { arrow(c, 134, 40, 242, 40, SOFT, 1.2, 6); curve(c, (x) => 40 - 27 * Math.exp(-(((x - 186) / 20) ** 2) / 2) * Math.cos((x - 186) / 2.7), 138, 234, k); }, [['Physics and chemistry', 'wave function of an electron: its square gives the chance of finding the electron in a small volume there']]],
  ['ω', 'Ω', 'Omega', 'OH-mi-ga or oh-MEG-a', ['Angular velocity', 'Capital: ohm'], 'ω = 2πf', (c, k) => { c.beginPath(); c.ellipse(186, 52, 40, 12, 0, 0, 7); c.fillStyle = k + '2e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); arrow(c, 186, 52, 186, 8, INK, 2, 8); c.beginPath(); c.ellipse(186, 26, 20, 7, 0, 0.3, Math.PI * 1.45); c.strokeStyle = k; c.lineWidth = 2.2; c.stroke(); turned(c, 180, 19.300, 0.05, () => poly(c, [[7, 0], [-3, -5], [-3, 5]], k, k, 1)); text(c, 'ω', 218, 26, { size: 17, color: k, bold: true }); }, [['Physics', 'angular velocity, angular frequency; capital Ω: the ohm, unit of resistance'], ['Maths', 'a cube root of 1']]],
];

export function drawCard(c, i) {
  const l = LETTERS[i]; if (!l) return;
  const [small, big, name, , uses, eq, pic] = l, [pale, ink] = TONES[(i + (i / 6 | 0)) % 6];
  c.save(); c.beginPath(); c.roundRect(1, 1, W - 2, H - 2, 10); c.fillStyle = pale; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.6; c.stroke();
  text(c, small, 14, 38, { size: 50, color: ink, bold: true }); text(c, `(${big})`, 68, 40, { size: 26, bold: true, max: 56 });
  c.save(); pic(c, ink); c.restore();
  text(c, name, 14, 88, { size: 19, bold: true }); uses.forEach((u, k) => u && text(c, u, 14, 112 + k * 18, { size: 14, color: '#3a3f47', max: 222 }));
  if (eq) rich(c, eq, W - 14 - eqWidth(c, eq), uses[1] && eq.includes('/') ? 96 : 88, { size: 15, max: 132 });
  c.restore();
}
function eqWidth(c, eq) { const f = 15 * 0.86; let w = 0; for (const q of eq.split(/(\{[^{}/]+\/[^{}/]+\})/).filter(Boolean)) { const m = (t, z) => { text(c, '', 0, 0, { size: z }); return c.measureText(t).width; }; w += q[0] === '{' ? Math.max(...q.slice(1, -1).split('/').map((t) => m(t, f))) + 6 : m(q, 15); } return Math.min(132, w); }

export const greekType = {
  tapPick: true,
  prepare: (o) => ({ bounds: boxBounds(o, 1) }),
  render(ctx, o) { ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.w / W, o.h / H); drawCard(ctx, o.n); ctx.restore(); },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox, zIndex: () => 0, erasable: false,
  ports: (o) => [['n', 0.5, 0], ['e', 1, 0.5], ['s', 0.5, 1], ['w', 0, 0.5]].map(([name, u, v]) => ({ name, x: o.x + o.w * u, y: o.y + o.h * v, kind: 'side' })),
  edit: (o, app) => openGreek(app, o.n),
};

// All 24 cards in one group, six across; with `cover`, everything but the letter and its picture is covered.
export function chart({ cover, color = '#d9dee6' } = {}) {
  const out = [], group = uuid();
  LETTERS.forEach((l, n) => { const x = (n % 6) * (W + GAP), y = Math.floor(n / 6) * (H + GAP); out.push({ id: uuid(), type: 'greek', x, y, w: W, h: H, n, group }); if (cover) out.push({ id: uuid(), type: 'cover', x: x + 6, y: y + 75, w: W - 12, h: H - 81, color, group }); });
  return out;
}

export function openGreek(app, n = 0) {
  const el = document.createElement('div'); el.className = 'fb-back';
  el.innerHTML = `<div class="fb greek" role="dialog" aria-modal="true" aria-labelledby="gk-h"><div class="pt-top"><h2 id="gk-h">Greek letters</h2><button class="act" data-x>Close</button></div>
    <div class="gk">${LETTERS.map((l, i) => `<button data-n="${i}" aria-label="${l[2]}"><b>${l[0]}</b><i>${l[1]}</i><small>${l[2]}</small></button>`).join('')}</div>
    <div class="gk-i" aria-live="polite"></div>
    <div class="gk-w"><label class="row"><span>Cover the names<small>For a quiz: tap a cover to check</small></span><input type="checkbox" id="gk-c"></label><button class="act" data-all>Put all 24 on the board</button></div></div>`;
  document.body.appendChild(el);
  const show = (k) => {
    n = k; const l = LETTERS[n], q = (t) => `<button class="act" data-put="${t}">Letter ${t}</button>`;
    el.querySelectorAll('[data-n]').forEach((b) => { b.classList.toggle('on', +b.dataset.n === n); b.setAttribute('aria-pressed', +b.dataset.n === n); });
    el.querySelector('.gk-i').innerHTML = `<canvas width="${W * 2}" height="${H * 2}" role="img" aria-label="Card for ${l[2]}"></canvas><div><p><b>${l[2]}</b> <span>say: ${l[3]}</span></p><dl>${l[7].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="gk-b"><button class="act primary" data-put="card">Put the card on the board</button>${q(l[0])}${q(l[1])}</div></div>`;
    const c = el.querySelector('canvas').getContext('2d'); c.scale(2, 2); drawCard(c, n);
  };
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]'), p = e.target.closest('[data-put]')?.dataset.put;
    if (b) show(+b.dataset.n);
    if (p) { const m = n; el.remove(); app.place(p === 'card' ? { type: 'greek', x: 0, y: 0, w: W, h: H, n: m } : { type: 'text', x: 0, y: 0, text: p, size: 64, color: app.style.pen.color }); }
    if (e.target.closest('[data-all]')) {
      const cover = el.querySelector('#gk-c').checked, list = chart({ cover, color: app.style.cover?.color }), w = 6 * (W + GAP) - GAP, h = 4 * (H + GAP) - GAP, v = app.view.visible(), dx = Math.round((v.x0 + v.x1 - w) / 2), dy = Math.round((v.y0 + v.y1 - h) / 2); el.remove();
      for (const o of list) { o.x += dx; o.y += dy; }
      app.exec({ op: 'batch', cmds: list.map((obj) => ({ op: 'add', page: app.page.id, obj })) }); app.fitTo({ x0: dx, y0: dy, x1: dx + w, y1: dy + h }, { pad: 12 });
      if (cover) { app.select([]); app.setTool('pen'); app.toast('Tap a cover to check a letter, or press Reveal next.', 4500); } else { app.setTool('select'); app.select(list.map((o) => o.id)); }
    }
    if (e.target === el || e.target.closest('[data-x]')) el.remove();
  });
  show(n); el.querySelector(`[data-n="${n}"]`).focus();
}

export function installGreek(app) {
  app.registerType('greek', greekType);
  app.inserts.push({ id: 'greek', group: 'Add', label: 'Greek letters', hint: 'All 24, from alpha to omega: names, uses and a chart', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a7.500 7.500 0 0 0-4.500 13.500V19H4.500M12 4a7.500 7.500 0 0 1 4.500 13.500V19h3"/></svg>', run: () => openGreek(app) });
}
