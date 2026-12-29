// Install ChalkLab as an app (Chrome/Edge on Windows, Android; Safari "Add to Home Screen").
// Registers the service worker (offline), keeps Chrome's install prompt for our own button, and asks
// the browser to keep saved boards and books even when the disk gets full.
// The small Windows installer (installer/), for people who prefer a file to download. It opens the
// GitHub Pages address, so it is offered only there.
export const WINDOWS_SETUP = 'https://github.com/kritz1723/teachkit/releases/latest/download/ChalkLab-Setup.exe';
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

  get windowsFile() { return location.hostname.endsWith('.github.io') && /Windows/.test(navigator.userAgent) && !this.installed ? WINDOWS_SETUP : ''; }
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
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    // links opened inside Gmail, WhatsApp, Instagram, Google app etc. use a built-in browser that cannot install
    const inApp = /; wv\)|FBAN|FBAV|Instagram|Line\/|GSA\/|WhatsApp|Snapchat/.test(ua) || (ios && !/Safari\//.test(ua));
    const already = ' If ChalkLab is already installed, open it from your apps instead (Chrome may show "Open in app" in the address bar).';
    if (inApp) return 'This link opened inside another app, which cannot install. Open it in ' + (ios ? 'Safari' : 'Chrome') + ' (⋮ or Share menu > Open in browser), then press Install.';
    if (ios) return /CriOS|EdgiOS|FxiOS/.test(ua)
      ? 'To install on iPhone/iPad: tap Share (square with arrow) > "Add to Home Screen". If it is missing, open ChalkLab in Safari.'
      : 'To install: tap the Share button (square with arrow) in Safari, then "Add to Home Screen".';
    if (/SamsungBrowser/.test(ua)) return 'To install in Samsung Internet: open the ☰ menu > "Add page to" > "Home screen".' + already;
    if (/Firefox\//.test(ua)) return /Android/.test(ua) ? 'To install in Firefox: open the ⋮ menu > "Install" (or "Add to Home screen").' : 'Firefox on a PC cannot install apps. Open ChalkLab in Chrome or Edge to install it.';
    if (/Android/.test(ua)) return 'To install in Chrome: open the ⋮ menu (top right) > "Add to Home screen" > "Install".' + already;
    if (/Edg\//.test(ua)) return 'To install in Edge: open the ⋯ menu > Apps > "Install this site as an app".' + already;
    return 'To install in Chrome: click the install icon at the right end of the address bar, or open the ⋮ menu > "Cast, save and share" > "Install page as app".' + already;
  }
}
