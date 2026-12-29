// CBSE Physics chapters: where NCERT keeps each file, and how to know a chapter from its file name. No book is stored here.
const T = 'https://ncert.nic.in/textbook/pdf/', E = 'https://ncert.nic.in/pdf/publication/exemplarproblem/', two = (n) => String(n).padStart(2, '0');
const C11 = ['Units and Measurements', 'Motion in a Straight Line', 'Motion in a Plane', 'Laws of Motion', 'Work, Energy and Power', 'System of Particles and Rotational Motion', 'Gravitation', 'Mechanical Properties of Solids', 'Mechanical Properties of Fluids', 'Thermal Properties of Matter', 'Thermodynamics', 'Kinetic Theory', 'Oscillations', 'Waves'];
const C12 = ['Electric Charges and Fields', 'Electrostatic Potential and Capacitance', 'Current Electricity', 'Moving Charges and Magnetism', 'Magnetism and Matter', 'Electromagnetic Induction', 'Alternating Current', 'Electromagnetic Waves', 'Ray Optics and Optical Instruments', 'Wave Optics', 'Dual Nature of Radiation and Matter', 'Atoms', 'Nuclei', 'Semiconductor Electronics'];
export const CHAPTERS = [
  ...C11.map((title, i) => ({ cls: 11, ch: i + 1, title, links: [['Textbook', `${T}keph${i < 7 ? 1 : 2}${two(i < 7 ? i + 1 : i - 6)}.pdf`], ['Exemplar', `${E}classXI/physics/keep3${two(i + 2)}.pdf`]] })),
  ...C12.map((title, i) => ({ cls: 12, ch: i + 1, title, links: [['Textbook', `${T}leph${i < 8 ? 1 : 2}${two(i < 8 ? i + 1 : i - 7)}.pdf`], ['Exemplar', `${E}classXII/physics/leep1${two(i + 1)}.pdf`]] })),
];
// 'keph204.pdf' → { cls: 11, ch: 11, part: 'Textbook' }. Also names such as "Class 11 Ch 4 Laws of Motion.pdf". Else null.
export function fileOf(name) {
  const f = name.toLowerCase().replace(/^.*[\\/]/, '').replace(/\.pdf$/, ''), ok = (cls, ch, part) => (ch >= 1 && ch <= 14 ? { cls, ch, part } : null); let m;
  if ((m = f.match(/^([kl])eph([12])(\d\d)(?!\d)/))) return +m[3] ? ok(m[1] === 'k' ? 11 : 12, +m[3] + (m[2] === '2' ? (m[1] === 'k' ? 7 : 8) : 0), 'Textbook') : null;
  if ((m = f.match(/^keep3(\d\d)(?!\d)/))) return ok(11, +m[1] - 1, 'Exemplar');
  if ((m = f.match(/^leep1(\d\d)(?!\d)/))) return ok(12, +m[1], 'Exemplar');
  const plain = (t) => t.toLowerCase().replace(/&/g, 'and').replace(/\b(class|chapter|ch|ncert|physics|textbook|exemplar|part|xii|xi|\d+)\b/g, ' ').replace(/[^a-z]+/g, ' ').trim(), c = plain(f.replace(/_/g, ' ')), hit = CHAPTERS.find((x) => plain(x.title) === c);
  return hit ? { cls: hit.cls, ch: hit.ch, part: /exemplar/.test(f) ? 'Exemplar' : 'Textbook' } : null;
}
export const WHOLE = { 11: ['keph1dd', 'keph2dd'], 12: ['leph1dd', 'leph2dd'] }; // the whole textbook, as NCERT's two zip files
export const wholeOf = (cls) => WHOLE[cls].map((z, i) => [`Part ${i + 1} (zip)`, `${T}${z}.zip`]);

// ---- which tools belong to which chapter (Insert, Home and bundles list Physics this way) ----
export const PARTS_OF = CHAPTERS.map((c) => ({ id: `${c.cls}-${c.ch}`, group: `Class ${c.cls}`, label: `${c.ch}. ${c.title}` }));
const TOOLS = {
  '11-1': 'sim:gauge sim:errors sim:sigfig sim:dims',
  '11-2': 'sim:motion1d',
  '11-3': 'sim:projectile sim:circle sim:vectors',
  '11-4': 'sim:fbd sim:collision sim:circle sim:friction sim:road part:force part:block part:incline part:pulley part:ground',
  '11-5': 'sim:spring sim:collision sim:etrack sim:vcircle part:spring',
  '11-6': 'sim:commass sim:inertia sim:rolling sim:balance sim:spin',
  '11-7': 'sim:orbit sim:gdepth',
  '11-8': 'sim:stretch',
  '11-9': 'sim:pdepth sim:lift sim:bernoulli sim:terminal sim:capillary',
  '11-10': 'sim:heating sim:cooling sim:blackbody',
  '11-11': 'sim:uenergy sim:pvwork sim:isoadia sim:carnot',
  '11-12': 'sim:gasbox',
  '11-13': 'sim:pendulum sim:spring sim:refcircle part:pendulum part:spring',
  '11-14': 'sim:waves sim:standing sim:beats sim:pulse',
  '12-1': 'sim:efield sim:coulomb sim:dipole sim:gauss',
  '12-2': 'sim:potential sim:capacitor sim:groups',
  '12-3': 'sim:kirch sim:groups sim:drift sim:vicurve sim:cell sim:wheat',
  '12-4': 'sim:bfield sim:bforce sim:loopfield sim:parwires sim:motor sim:galvo',
  '12-5': 'sim:bfield sim:magmat',
  '12-6': 'sim:induction sim:rails sim:generator',
  '12-7': 'sim:generator sim:lcr sim:transformer',
  '12-8': 'sim:emwave sim:spectrum',
  '12-9': 'sim:optics sim:refraction sim:slab sim:prism sim:scope part:convex part:concave part:mirror part:mirrorIn part:mirrorOut part:prism part:ray part:opaxis',
  '12-10': 'sim:huygens sim:slits part:ray',
  '12-11': 'sim:photoel',
  '12-12': 'sim:alpha sim:bohr',
  '12-13': 'sim:nuclei',
  '12-14': 'sim:bands sim:pnjunction sim:rectifier',
};
const WHERE = {}; for (const [ch, l] of Object.entries(TOOLS)) for (const id of l.split(' ')) (WHERE[id] ||= []).push(ch);
const ROLES = { lab: ['Practical', 2], derive: ['Derivation', 3], numerical: ['Numerical', 4] };
const ALSO = { 'sim:dv_gen': ['12-7'] }; // a derivation that two chapters need
// s: the simulation itself, when it is one; practicals, derivations and numericals say their own chapter
export function placeIn(id, s) {
  const [tag, order] = ROLES[s?.role] || (id.startsWith('part:') ? ['Drawing', 1.5] : ['Simulation', 1]);
  return { parts: s?.ch ? [`${s.cls}-${s.ch}`, ...(ALSO[id] || [])] : WHERE[id] || [], tag, order };
}
