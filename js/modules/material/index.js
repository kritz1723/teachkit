// Material: books and worksheets (PDF) on this device, read beside the board. Never uploaded.
// The library lists them; the reader opens one at a page. Other modules can link to a page:
//   shell.open({ module: 'material', book: <id>, page: <n> })   (board clips use this in M4)
import { icons } from '../../core/icons.js';
import { Library } from './library.js';
import { Reader } from './reader.js';

class Material {
  constructor(el, shell) {
    this.el = el; this.shell = shell; this.app = shell.app;
    el.classList.add('material');
    this.libEl = document.createElement('div'); this.libEl.className = 'lib';
    this.rdEl = document.createElement('div'); this.rdEl.className = 'reader'; this.rdEl.hidden = true;
    el.append(this.libEl, this.rdEl);
    this.library = new Library(this.libEl, this);
    this.reader = new Reader(this.rdEl, this);
    addEventListener('keydown', (e) => { if (!el.hidden && !this.rdEl.hidden) this.reader.key(e); });
  }

  show() { if (this.rdEl.hidden) this.library.render(); }

  async openBook(id, page) {
    this.libEl.hidden = true; this.rdEl.hidden = false; this.el.classList.add('reading');
    if (!(await this.reader.open(id, page))) this.showLibrary();
  }

  showLibrary() {
    this.rdEl.hidden = true; this.libEl.hidden = false; this.el.classList.remove('reading');
    this.library.render();
  }
}

let mat = null;
export default {
  id: 'material',
  tab: {
    label: 'Material',
    icon: icons.book,
    mount(el, shell) { mat = new Material(el, shell); },
    show() { mat?.show(); },
  },
  links: {
    open(ref, shell) {
      shell.show('material');
      if (ref.book) mat.openBook(ref.book, ref.page);
    },
  },
};
