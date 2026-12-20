// Install ChalkLab as an app (Chrome/Edge on Windows, Android; Safari "Add to Home Screen").
// Registers the service worker (offline), keeps Chrome's install prompt for our own button, and asks
// the browser to keep saved boards and books even when the disk gets full.
export class Installer {
  constructor(app) {
    this.app = app; this.prompt = null;
    this.installed = matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)').matches || navigator.standalone === true;
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.prompt = e; app.bus.emit('ui'); });
    addEventListener('appinstalled', () => { this.installed = true; this.prompt = null; app.toast('ChalkLab is installed. Open it from the Start menu or desktop.', 6000); app.bus.emit('ui'); });
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || local)) {
      addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('ChalkLab: offline support unavailable', e)));
    }
    navigator.storage?.persist?.().catch(() => {});
  }

  get canPrompt() { return !!this.prompt; }

  async install() {
    if (this.installed) { this.app.toast('ChalkLab is already installed on this device.'); return; }
    if (this.prompt) {
      const p = this.prompt; this.prompt = null;
      p.prompt();
      const { outcome } = await p.userChoice;
      if (outcome !== 'accepted') this.app.toast('Not installed. You can install any time from the Board menu.');
      this.app.bus.emit('ui');
      return;
    }
    this.app.toast(this.help(), 12000);
  }

  help() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) return 'To install: tap the Share button in Safari, then "Add to Home Screen".';
    if (/Edg\//.test(ua)) return 'To install in Edge: open the ⋯ menu > Apps > Install this site as an app.';
    if (/Firefox\//.test(ua)) return 'Firefox cannot install apps. Open ChalkLab in Chrome or Edge to install it.';
    return 'To install in Chrome: click the install icon at the right end of the address bar, or open the ⋮ menu > Cast, save and share > Install page as app.';
  }
}
