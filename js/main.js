import { App } from './core/app.js';
import { UI } from './core/ui.js';
import whiteboard from './modules/whiteboard/index.js';

const app = new App(document.getElementById('app'));
app.use(whiteboard);
new UI(app);
app.start();
globalThis.teachkit = app; // handy for debugging in the console
