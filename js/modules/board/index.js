// Everyday board handling: copy and paste, lock, group, arrange, board colour, page overview.
import { installArrange } from './arrange.js';
import { installPaper } from './paper.js';
import { installPages } from './pages.js';

export default {
  id: 'boardtools',
  install(app) { installArrange(app); installPaper(app); installPages(app); },
};
