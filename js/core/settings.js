// Device/input settings, kept apart from notes (changing them never touches a saved board).
const KEY = 'teachkit.settings.v1'; // name kept from the TeachKit days so settings stay
export const DEFAULTS = {
  kitsPicked: false,  // the first-time question about tool kits has been answered
  askKits: true,      // ask which tool kits on every new board
  look: 'side',       // 'side' = tools down the left, 'bar' = along the bottom (core/look.js)
  noteBy: '',         // name written on new sticky notes; '' = none
  pins: null, // what stays on the toolbar, in order; null = the usual set (core/more.js)
  pressure: true,     // use pen pressure for width
  smoothing: 0.5,     // 0..1 ink smoothing
  barrel: 'erase',    // pen side button: 'erase' while held, 'wheel' (tool wheel) or 'none'
  touchDraw: 'auto',  // 'auto' = fingers draw until a pen is seen, 'never', 'always'
  lowLatency: false,  // desynchronized live canvas; off by default: some GPUs show it as solid black
};

export class Settings {
  constructor() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage unavailable */ }
    this.v = { ...DEFAULTS, ...saved };
  }
  get() { return this.v; }
  set(k, val) {
    this.v[k] = val;
    try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch { /* ignore */ }
  }
}
