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
