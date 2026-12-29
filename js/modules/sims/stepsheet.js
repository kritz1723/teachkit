// A picture on top and its working below, one line at a time, for simulations without a clock.
//   stepSheet({ label, hint, params, H, TOP, controls(p), lines(p) -> [[why, equation, wrong?]], {3/4} is drawn as a fraction, top(c, p, live, at, all), tip, tap?, grips?, drag? })
// `at` is how many lines are showing; it is never saved.
import { text, line, SOFT, INK, RED, sim, acts, rich } from '../sims/simkit.js';
import { button, press, act } from '../sims/steps.js';

const B = [['next', 'Next step', 16, 92], ['back', 'Back', 114, 56], ['all', 'Show all', 176, 78], ['none', 'Hide all', 260, 76]];
export function stepSheet({ H, TOP, lines, top, controls, tap, tip = 'Press Next step. Ask the class what comes first.', ...d }) {
  const FEET = H - 40, shown = (p, r) => Math.min(r.cover === 'open' ? 99 : r.n || 0, lines(p).length);
  return sim({
    ...d, H, still: true, lines,
    controls: (p) => [...controls(p), acts('steps', [['do:next', 'Next step'], ['do:back', 'Back'], ['do:all', 'Show all'], ['do:none', 'Hide all']])],
    draw(c, p, t, live, r) {
      const l = lines(p), all = l.length, at = shown(p, r), row = Math.min(44, (FEET - 12 - TOP) / all);
      top(c, p, live, at, all, r); line(c, [[0, TOP], [560, TOP]], '#e5e7eb', 1);
      l.slice(0, at).forEach(([why, eq, bad], i) => {
        const y = TOP + 6 + row * (i + 0.5), end = i === all - 1;
        if (i === at - 1) { c.beginPath(); c.roundRect(8, y - row / 2 + 2, 544, row - 4, 8); c.fillStyle = bad ? '#fdecec' : end ? '#e8f6ea' : '#f3f6fc'; c.fill(); }
        text(c, why, 16, y, { size: 13, color: bad ? RED : end ? '#1c7a2a' : SOFT, max: 180 }); rich(c, eq, 206, y, { size: 16, bold: end, color: INK, max: 340 });
      });
      if (!at) text(c, tip, 16, TOP + 28, { size: 14, color: SOFT, max: 528 });
      if (live) { for (const b of B) button(c, b, FEET, b[0] === 'next', b[0] === 'next' || b[0] === 'all' ? at >= all : !at); text(c, `${at} / ${all}`, 544, FEET + 15, { size: 13, color: SOFT, align: 'right' }); }
    },
    next(p, r) { if ((r.n || 0) >= lines(p).length) return false; r.n = (r.n || 0) + 1; return true; },
    tap(p, x, y, r) { const k = press(B, FEET, x, y); if (k) return act(k, {}, r, lines(p).length); return tap ? tap(p, x, y, r) : false; },
    act(r, p, k) { act(k, {}, r, lines(p).length); return null; },
  });
}
