import { App } from './core/app.js';
import { UI } from './core/ui.js';
import whiteboard from './modules/whiteboard/index.js';
import circuits from './modules/circuits/index.js';

const app = new App(document.getElementById('app'));
app.use(whiteboard);
app.use(circuits);
new UI(app);
app.start();  // restores the last board from local storage
globalThis.teachkit = app; // handy for debugging in the console
