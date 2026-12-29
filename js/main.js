// ChalkLab: one app, many modules. Board is Module 1; others plug into it or add a tab.
import { firstKits } from './core/kits.js';
import { App } from './core/app.js';
import { UI } from './core/ui.js';
import { Inspector } from './core/inspector.js';
import { Shell } from './shell/shell.js';
import { Installer } from './shell/install.js';
import { Feedback } from './shell/feedback.js';
import { Updater } from './shell/update.js';
import { Backup } from './shell/backup.js';
import whiteboard from './modules/whiteboard/index.js';
import boardtools from './modules/board/index.js';
import graphs from './modules/graphs/index.js';
import sims from './modules/sims/index.js';
import physics from './modules/physics/index.js';
import maths from './modules/maths/index.js';
import biology from './modules/biology/index.js';
import humanities from './modules/humanities/index.js';
import languages from './modules/languages/index.js';
import chemistry from './modules/chemistry/index.js';
import circuits from './modules/circuits/index.js';
import diagrams from './modules/diagrams/index.js';
import classroom from './modules/classroom/index.js';
import lessons from './modules/lessons/index.js';
import bundles from './modules/bundles/index.js';
import material from './modules/material/index.js';
import drive from './modules/drive/index.js';
import home from './modules/home/index.js';

const app = new App(document.getElementById('app'));
app.installer = new Installer(app); // offline support and the Install ChalkLab button
app.feedback = new Feedback(app);   // Feedback button: ideas and problems, filed in GitHub
app.updater = new Updater(app);     // Update button when a newer build is live; Check for updates
app.backup = new Backup(app);       // everything in one file, to move to a new address or device
const shell = new Shell(app.root, app)
  .use(home)         // Home tab: continue, recent boards, samples, modules (opens first)
  .use(whiteboard)   // board tools: pen, shapes, text, notes, connectors, laser
  .use(boardtools)   // copy and paste, lock, group, arrange, board colour, page overview
  .use(diagrams)     // physics and maths diagram parts (Insert panel)
  .use(graphs)       // graphs of equations, with sliders
  .use(sims)         // simulations: projectile, rays, pendulum, spring, waves
  .use(physics)      // CBSE Physics lessons, chapter by chapter, and their simulations
  .use(maths)        // triangles, constructions, circle theorems, charts, chance
  .use(biology)      // labelled cells, heart and plants, Punnett squares
  .use(chemistry)    // periodic table, balancing, molar mass
  .use(humanities)   // timelines and maps
  .use(languages)    // sentence diagrams, vocabulary cards
  .use(classroom)    // covers to reveal, timer, name picker, teams (Insert panel)
  .use(lessons)      // question bank, exit quiz, lesson plans
  .use(bundles)      // tools and pages picked for a coming class
  .use(circuits)     // circuit parts, wires, Simulate
  .use(material)     // Material tab: books (M3), clips into the board (M4)
  .use(drive);       // Google sign-in, boards in the teacher's own Drive (needs a client ID)
new UI(app);
app.inspector = new Inspector(app); // controls for the selected graph or simulation
shell.start();
Promise.resolve(app.start()).then(() => firstKits(app));          // restores the last board from local storage
globalThis.chalklab = globalThis.teachkit = app; // handy for debugging in the console
