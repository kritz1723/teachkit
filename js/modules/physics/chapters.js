// CBSE Physics chapters with links to the official NCERT files. Links only; no book is stored here.
const T = 'https://ncert.nic.in/textbook/pdf/', E = 'https://ncert.nic.in/pdf/publication/exemplarproblem/', two = (n) => String(n).padStart(2, '0');
const C11 = ['Units and Measurements', 'Motion in a Straight Line', 'Motion in a Plane', 'Laws of Motion', 'Work, Energy and Power', 'System of Particles and Rotational Motion', 'Gravitation', 'Mechanical Properties of Solids', 'Mechanical Properties of Fluids', 'Thermal Properties of Matter', 'Thermodynamics', 'Kinetic Theory', 'Oscillations', 'Waves'];
const C12 = ['Electric Charges and Fields', 'Electrostatic Potential and Capacitance', 'Current Electricity', 'Moving Charges and Magnetism', 'Magnetism and Matter', 'Electromagnetic Induction', 'Alternating Current', 'Electromagnetic Waves', 'Ray Optics and Optical Instruments', 'Wave Optics', 'Dual Nature of Radiation and Matter', 'Atoms', 'Nuclei', 'Semiconductor Electronics'];
export const CHAPTERS = [
  ...C11.map((title, i) => ({ cls: 11, ch: i + 1, title, links: [['Textbook', `${T}keph${i < 7 ? 1 : 2}${two(i < 7 ? i + 1 : i - 6)}.pdf`], ['Exemplar', `${E}classXI/physics/keep3${two(i + 2)}.pdf`]] })),
  ...C12.map((title, i) => ({ cls: 12, ch: i + 1, title, links: [['Textbook', `${T}leph${i < 8 ? 1 : 2}${two(i < 8 ? i + 1 : i - 7)}.pdf`], ['Exemplar', `${E}classXII/physics/leep1${two(i + 1)}.pdf`]] })),
];
