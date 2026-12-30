// Material: books and worksheets (PDF) on this device, read beside the board. Never uploaded.
// The library lists them; the reader opens one at a page. Other modules can link to a page:
//   shell.open({ module: 'material', book: <id>, page: <n>, rect? })
// Clips (M4): a box cut from a page goes onto the board as a 'clip' object that links back here.
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';
import { clipType, scaleClips, assetId } from './clip.js';
import { Library } from './library.js';
import { Reader } from './reader.js';
import { InsertDialog } from './insert.js';
import { PrepDialog } from './prep.js';

class Material {
  constructor(el, shell) {
    this.el = el; this.shell = shell; this.app = shell.app;
    el.classList.add('material');
    this.libEl = document.createElement('div'); this.libEl.className = 'lib';
    this.rdEl = document.createElement('div'); this.rdEl.className = 'reader'; this.rdEl.hidden = true;
    el.append(this.libEl, this.rdEl);
    this.library = new Library(this.libEl, this);
    this.reader = new Reader(this.rdEl, this);
    this.insert = new InsertDialog(this);
    this.prep = new PrepDialog(this);
    addEventListener('keydown', (e) => { if (!el.hidden && !this.rdEl.hidden) this.reader.key(e); });
  }

  show() { if (this.rdEl.hidden) this.library.render(); }

  async openBook(id, page, rect, clip) {
    this.libEl.hidden = true; this.rdEl.hidden = false; this.el.classList.add('reading');
    if (!(await this.reader.open(id, page, rect))) { this.showLibrary(); return; }
    if (clip) this.reader.setClipping(true);
  }

  // Put a picture from a book on the current board page, in the middle of the view, selected.
  async toBoard({ asset, title, src }) {
    const app = this.app, id = app.addAsset(await assetId(asset.data), asset);
    const v = app.view.visible(), vw = v.x1 - v.x0, vh = v.y1 - v.y0;
    const whole = src.rect[0] === 0 && src.rect[1] === 0;
    const ratio = src.rect[3] / src.rect[2];
    let w = whole ? (vh * 0.8) / ratio : Math.min(src.rect[2] * 1.3, vw * 0.55);
    if (w * ratio > vh * 0.7 && !whole) w = (vh * 0.7) / ratio;
    w = Math.min(w, vw * 0.85);
    const h = w * ratio, cx = v.x0 + vw * 0.52, cy = v.y0 + vh * 0.5;
    const obj = { id: uuid(), type: 'clip', x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h), asset: id, title, src };
    app.exec({ op: 'add', page: app.page.id, obj });
    this.shell.show('board');
    app.setTool('select');
    app.selection.clear(); app.selection.add(obj.id);
    app.invalidate('overlay'); app.bus.emit('ui');
    app.toast('On the board. Write on it with the pen; select it and press the book button to go back to the page.', 7000);
  }

  showLibrary() {
    this.rdEl.hidden = true; this.libEl.hidden = false; this.el.classList.remove('reading');
    this.library.render();
  }
}

let mat = null;
const clips = (objs) => objs.filter((o) => o.type === 'clip');
export default {
  id: 'material',
  install(app) {
    app.registerType('clip', clipType);
    // book button on the board: a page, a section or marks straight onto the board
    app.topActions.push({ act: 'book', icon: icons.bookadd, label: 'From a book: put a page, section or mark on the board', run: () => mat?.insert.open() });
    app.prepLesson = (opts) => mat?.prep.open(opts);
    app.selectionActions.push(
      { act: 'clip-open', label: 'Open the book at this page', icon: icons.book, when: (o) => o.length === 1 && o[0].type === 'clip' && !!o[0].src?.book,
        run: (o) => app.shell.open({ module: 'material', book: o[0].src.book, page: o[0].src.page, rect: o[0].src.rect }) },
      { act: 'clip-big', label: 'Larger', icon: icons.plus, when: (o) => clips(o).length > 0, run: (o) => scaleClips(app, clips(o), 1.25) },
      { act: 'clip-small', label: 'Smaller', icon: icons.minus, when: (o) => clips(o).length > 0, run: (o) => scaleClips(app, clips(o), 0.8) },
    );
  },
  tab: {
    label: 'Material',
    icon: icons.book,
    mount(el, shell) { mat = new Material(el, shell); },
    show() { mat?.show(); },
  },
  links: {
    open(ref, shell) {
      shell.show('material');
      if (ref.book) mat.openBook(ref.book, ref.page, ref.rect, ref.clip);
    },
  },
};
