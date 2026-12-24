// Everyday board handling: copy and paste, lock, group, arrange, board colour, page overview,
// favourite pens, tool wheel, zoom to an area.
import { installArrange } from './arrange.js';
import { installPaper } from './paper.js';
import { installPages } from './pages.js';
import { installPens } from './pens.js';
import { installWheel } from './wheel.js';
import { installZoomArea } from './zoomarea.js';
import { installHandwriting } from './handwriting.js';

export default {
  id: 'boardtools',
  install(app) { installArrange(app); installPaper(app); installPages(app); installPens(app); installWheel(app); installZoomArea(app); installHandwriting(app); },
};
