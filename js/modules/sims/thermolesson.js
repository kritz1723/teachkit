// Ready-made lesson: thermodynamics for Class 11 (CBSE), from internal energy to Carnot's engine.
// Signs and symbols as in the NCERT book: heat given to the gas and work done by the gas are plus.
import { uuid } from '../../core/scene.js';
import { read, recap } from '../physics/lessonkit.js';
const INK = '#1d1d1f', SOFT = '#6b7480', BLUE = '#1f5bd8', LINE = '#9aa4b2', NX = 590;
const text = (t, x, y, size = 20, color = INK) => ({ id: uuid(), type: 'text', x, y, text: t, size, color });
const box = (x, y, w, h, fill) => ({ id: uuid(), type: 'shape', kind: 'rect', x, y, w, h, rot: 0, color: LINE, sw: 2, fill });
const sim = (kind, h, params = {}) => ({ id: uuid(), type: 'sim', kind, x: 0, y: 100, w: 560, h, params });
// size of each equation in ems, measured once with the equation writer
export const EQS = {
  first: ['\\Delta Q = \\Delta U + \\Delta W', 7.661, 0.91], inner: ['U = \\tfrac{3}{2}\\,\\mu R T', 5.127, 1.209], work: ['W = \\int_{V_1}^{V_2} P\\,dV', 6.573, 2.573], flat: ['W = P\\,(V_2 - V_1)', 7.339, 1],
  iso: ['W = \\mu R T \\ln\\frac{V_2}{V_1}', 7.074, 2.195], adia: ['W = \\frac{\\mu R\\,(T_1 - T_2)}{\\gamma - 1}', 8.392, 2.362], gam: ['P V^{\\gamma} = \\text{constant}', 7.108, 0.807], slope: ['\\frac{dP}{dV} = -\\gamma\\,\\frac{P}{V}', 5.76, 2.078],
  eff: ['\\eta = \\frac{W}{Q_1} = 1 - \\frac{Q_2}{Q_1} = 1 - \\frac{T_2}{T_1}', 12.738, 2.26], ratio: ['\\frac{Q_1}{T_1} = \\frac{Q_2}{T_2}', 4.669, 2.216],
};
const eq = (k, x, y, size = 30) => { const [tex, w, h] = EQS[k]; return { id: uuid(), type: 'equation', x, y, w: +(w * size).toFixed(2), h: +(h * size).toFixed(2), tex, size, color: INK }; };
const page = (title, tip, objects) => ({ bg: 'plain', objects: [text(title, 0, 0, 40, BLUE), text(tip, 0, 54, 20, SOFT), ...objects] });
// a question, with its answer under a cover
const ask = (q, a, y) => [box(0, y, 960, 96, '#fff8e1'), text(q, 16, y + 14, 20), text(a, 556, y + 14, 20, '#1c7a2a'), { id: uuid(), type: 'cover', x: 544, y: y + 6, w: 410, h: 84, color: '#d9dee6' }];
const notes = (list, y = 104) => list.map(([t, dy, size, color]) => text(t, NX, y + dy, size, color));

export const THERMO_LESSON = {
  id: 'lesson-thermo', kit: 'physics', plan: true, ready: true, cls: 11, ch: 11, short: 'Thermodynamics', title: 'Thermodynamics, Class 11', about: 'Chapter 11 · 11 pages', build: () => [
    page('Thermodynamics', 'Heat, work and energy: from a gas in a cylinder to the best engine there can be', [
      box(0, 100, 468, 330, '#eef4ff'), text('Today', 16, 112, 22, SOFT), text('1.  Internal energy\n2.  Work done by a gas\n3.  Isothermal process\n4.  Adiabatic process\n5.  Carnot’s engine: four stages\n6.  Why it is reversible', 16, 154, 24),
      box(492, 100, 468, 330, '#e8f6ea'), text('Signs we use', 508, 112, 22, SOFT), text('ΔQ is plus when heat goes into the gas\nΔW is plus when the gas does work\n(it pushes the piston out)\nΔU is plus when the gas gets hotter', 508, 154, 22), eq('first', 508, 340, 40),
      ...ask('Warm-up: pump up a bicycle tyre fast.\nWhy does the pump get hot?', 'You do work on the air, so its\ninternal energy and temperature rise.', 460),
    ]),
    read('Temperature and heat', 'Before energy: what does it mean for two things to be equally hot?', ['# Thermal equilibrium', 'Two bodies in contact stop exchanging heat when their temperatures are equal.', '# Zeroth law', 'If A and B are each in thermal equilibrium with C, they are in equilibrium with each other. This is why a thermometer works.'], ['# Heat is energy on the move', 'A body has internal energy. It does not "have" heat.', '# State variables', 'P, V, T and U depend only on the state. Q and W depend on the path taken.', '$ P V = \\mu R T'], ['Is "this gas contains 50 J of heat" a correct sentence?', 'No. Heat is energy being transferred. The gas has internal energy.'])(),
    page('1. Internal energy', 'Press Play. Then change the heat and the work, and guess ΔU before you play it', [sim('uenergy', 372, { Q: 1500, W: 800 }),
      ...notes([['Internal energy, U', 0, 24, BLUE], ['The kinetic and potential energy of\nall the particles together.', 38], ['For an ideal gas it depends only on\ntemperature. One-atom gas (ch. 12):', 104], ['First law: heat in is shared between\ninternal energy and work.', 220]]), eq('inner', NX, 266, 32), eq('first', NX, 384, 32),
      ...ask('A gas takes in 500 J of heat and does 200 J of work.\nFind the change in its internal energy.', 'ΔU = ΔQ − ΔW\n= 500 − 200 = 300 J', 496)]),
    page('2. Work done by a gas', 'The shaded area is the work. Change the process and compare the areas', [sim('pvwork', 372, { kind: 'pressure', V2: 20 }),
      ...notes([['Work = area under the P–V curve', 0, 22, BLUE], ['At constant pressure it is a rectangle:', 128], ['Gas grows: work is plus.\nGas is squeezed: work is minus.\nVolume fixed: no work.', 236]]), eq('work', NX, 142, 30), eq('flat', NX, 270, 32),
      ...ask('A gas grows from 2 L to 5 L at a steady 100 kPa.\nFind the work done.', 'W = P (V₂ − V₁) = 100 × 10³ × 3 × 10⁻³\n= 300 J', 496)]),
    page('3. Isothermal process', 'Same temperature all the way: slow, and touching a heat reservoir', [sim('pvwork', 372, { kind: 'isothermal', V2: 20 }),
      ...notes([['T is constant, so ΔU = 0', 0, 24, BLUE], ['PV = constant (Boyle’s law).', 40], ['All the heat taken in is given out\nas work: ΔQ = ΔW.', 76], ['The walls must let heat through,\nand it must go slowly.', 250]]), eq('iso', NX, 250, 32),
      ...ask('1 mole at 300 K doubles its volume slowly.\nFind the work done. (ln 2 = 0.693)', 'W = 1 × 8.31 × 300 × 0.693\n≈ 1730 J, and ΔQ is the same', 496)]),
    page('4. Adiabatic process', 'No heat in or out: insulated, or too quick for heat to flow', [sim('pvwork', 372, { kind: 'adiabatic', V2: 20 }),
      ...notes([['ΔQ = 0, so ΔW = −ΔU', 0, 24, BLUE], ['The gas pays for the work from its\ninternal energy. Growing cools it;\nsqueezing heats it.', 40], ['Work, from T₁ to T₂:', 190]]), eq('gam', NX, 232, 32), eq('adia', NX, 328, 30), text('γ = 5/3 for one-atom gases, 7/5 for air.', NX, 420, 18, SOFT),
      ...ask('Air (γ = 1.4) at 300 K is squeezed quickly to half\nits volume. Find the new temperature. (2^0.4 = 1.32)', 'T₂ = T₁ (V₁ / V₂)^(γ − 1)\n= 300 × 1.32 = 396 K', 496)]),
    page('Isothermal or adiabatic?', 'Same gas, same start. Play it, then set the end volume to 5 L', [sim('isoadia', 400),
      ...notes([['The adiabatic curve is steeper', 0, 24, BLUE], ['Isothermal: P falls only because\nthe volume grows.', 40], ['Adiabatic: the gas cools as well,\nso P falls faster.', 100], ['Its slope is γ times as steep:', 166]]), eq('slope', NX, 306, 32),
      ...ask('Both gases grow to the same volume.\nWhich one does more work, and why?', 'The isothermal one. Its curve is\nhigher, so the area under it is bigger.', 524)]),
    page('5. Carnot’s engine', 'One cycle has four stages. Press Next stage in the panel and stop after each one', [sim('carnot', 452),
      ...notes([['a:  1 → 2  Isothermal expansion', 0, 21, '#d62828'], ['Takes Q₁ from the hot reservoir at T₁.', 28, 18], ['b:  2 → 3  Adiabatic expansion', 66, 21, '#c96a00'], ['No heat. Cools from T₁ to T₂.', 94, 18], ['c:  3 → 4  Isothermal compression', 132, 21, '#1f5bd8'], ['Gives Q₂ to the cold reservoir at T₂.', 160, 18], ['d:  4 → 1  Adiabatic compression', 198, 21, '#7a4fc9'], ['No heat. Warms from T₂ back to T₁.', 226, 18], ['Back at 1: ΔU = 0, so W = Q₁ − Q₂,\nthe area inside the loop.', 276, 20]]), eq('eff', NX, 460, 25),
      ...ask('T₁ = 500 K, T₂ = 300 K, and Q₁ = 1000 J each cycle.\nFind the efficiency, W and Q₂.', 'η = 1 − 300/500 = 40%\nW = 400 J, Q₂ = 600 J', 576)]),
    read('Second law and irreversible processes', 'The first law allows many things that never happen. The second law says which', ['# Kelvin and Planck', 'No cycle can take heat from one reservoir and turn all of it into work.', '# Clausius', 'Heat cannot be moved from a colder body to a hotter one with no other effect.', '- So no engine has η = 1, and no fridge works without a supply of energy.'], ['# Irreversible', 'A process that cannot be undone without leaving a change somewhere: friction, a gas rushing into a vacuum, heat flowing from hot to cold.', '# Reversible', 'An ideal: so slow that the gas is always in equilibrium (quasi-static), and with no friction.'], ['A fan stirs a gas and warms it. Can the gas cool and turn the fan back?', 'No. Friction and stirring are irreversible.'])(),
    page('6. A reversible engine', 'The same four stages, backwards. Play it and compare the numbers with the page before', [sim('carnot', 452, { back: true }),
      ...notes([['Reversible: it can run backwards', 0, 22, BLUE], ['Every heat flow and all the work turn\nround, with the same sizes. Now it is\na fridge: work in, heat from cold to hot.', 38], ['It needs three things:\n•  very slow changes\n•  no friction\n•  heat moves only between things at\n    the same temperature', 128]]), eq('ratio', NX, 368, 32), text('No engine between the same two\ntemperatures can beat it.', NX, 480, 20, BLUE),
      ...ask('Which helps an engine at 500 K and 300 K more:\nT₁ up by 50 K, or T₂ down by 50 K?', 'T₂ down: η goes from 40% to 50%.\nT₁ up gives only 45%.', 576)]),
    recap(['# Laws', 'Zeroth: equal temperature means no heat flow.', '$ \\Delta Q = \\Delta U + \\Delta W', 'Second: no engine turns all its heat into work.', '# Special processes', 'Isothermal: ΔU = 0.  Adiabatic: ΔQ = 0.', 'Isobaric: W = PΔV.  Isochoric: W = 0.  Cyclic: ΔU = 0.', '$ C_p - C_v = R'], ['# Work', '$ W = \\mu R T \\ln\\frac{V_2}{V_1} \\;\\; \\text{(isothermal)}', '$ W = \\frac{\\mu R (T_1 - T_2)}{\\gamma - 1} \\;\\; \\text{(adiabatic)}', '# Carnot', '$ \\eta = 1 - \\frac{T_2}{T_1} \\qquad \\frac{Q_1}{Q_2} = \\frac{T_1}{T_2}'])(),
  ],
};
