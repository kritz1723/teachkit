// Feedback from inside the app: ideas, problems, wishes. No account needed.
// The form posts to a small relay (a Google Apps Script the owner deploys, see tools/feedback-relay)
// that files a GitHub issue; a GitHub Action then saves each one as a file in feedback/ in the repo.
// The website never holds a GitHub key. Without a relay (or if it fails) the form offers a
// ready-filled GitHub issue instead. Messages written offline wait in an outbox and go later.
// Build details (version, build, commit, time) and basic device facts are attached automatically.
import { BUILD, buildText } from '../build.js';

// Web app URL of the deployed relay (https://script.google.com/macros/s/…/exec). Empty: GitHub only.
export const RELAY = '';
const REPO = 'https://github.com/kritz1723/teachkit';
const OUTBOX = 'chalklab.feedback.outbox';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const KINDS = [
  ['idea', 'Idea', 'How can ChalkLab do better?'],
  ['problem', 'Problem', 'Something went wrong or is confusing'],
  ['new', 'Something new', 'A tool, subject kit or feature you would like to see'],
  ['praise', 'Works well', 'Tell us what to keep'],
];

export class Feedback {
  constructor(app) {
    this.app = app;
    addEventListener('online', () => this.flush());
    setTimeout(() => this.flush(), 4000);
  }

  // What is sent with every message, picked automatically.
  context() {
    const shell = this.app.shell, n = navigator;
    return {
      version: BUILD.version, build: BUILD.number || 'dev', commit: BUILD.commit, built: BUILD.built || '',
      tab: shell?.current || '', tool: this.app.toolId || '',
      device: `${n.userAgentData?.platform || n.platform || ''}; ${n.userAgent}`,
      screen: `${screen.width}×${screen.height} @${devicePixelRatio || 1}x, window ${innerWidth}×${innerHeight}`,
      installed: !!this.app.installer?.installed, language: n.language, input: this.app.lastInput || '',
    };
  }

  open(kind = 'idea') {
    this.close();
    const el = this.el = document.createElement('div');
    el.className = 'fb-back';
    el.innerHTML = `
      <form class="fb" role="dialog" aria-modal="true" aria-labelledby="fb-h">
        <h2 id="fb-h">Help shape ChalkLab</h2>
        <p class="fb-sub">Ideas, problems, wishes: they go straight to the people building it.</p>
        <div class="fb-kinds" role="radiogroup" aria-label="Kind of feedback">
          ${KINDS.map(([id, label, tip]) => `<label class="fb-kind" title="${esc(tip)}"><input type="radio" name="kind" value="${id}"${id === kind ? ' checked' : ''}><span>${label}</span></label>`).join('')}
        </div>
        <textarea name="message" rows="6" maxlength="5000" required placeholder=""></textarea>
        <input name="name" type="text" maxlength="60" placeholder="Your name or role (optional), e.g. Chemistry teacher">
        <input name="website" type="text" tabindex="-1" autocomplete="off" class="fb-hp" aria-hidden="true">
        <details class="fb-ctx"><summary>Sent with it automatically</summary><pre></pre></details>
        <p class="fb-note">Feedback is saved publicly in ChalkLab's GitHub project. Please don't include private details.</p>
        <div class="fb-row"><button type="button" class="act" data-fb="cancel">Cancel</button><button type="submit" class="act primary">Send</button></div>
        <p class="fb-status" role="status"></p>
      </form>`;
    document.body.appendChild(el);
    const form = el.querySelector('form'), ta = form.message;
    const hint = () => { ta.placeholder = KINDS.find((k) => k[0] === form.kind.value)?.[2] + '…'; };
    form.addEventListener('change', hint); hint();
    const ctx = this.context();
    form.querySelector('.fb-ctx pre').textContent = `${buildText()}\nScreen: ${ctx.screen}\nTab: ${ctx.tab}${ctx.tool ? ', tool: ' + ctx.tool : ''}\nInstalled as app: ${ctx.installed ? 'yes' : 'no'}\nBrowser: ${ctx.device}`;
    form.addEventListener('submit', (e) => { e.preventDefault(); this.submit(form); });
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-fb=cancel]')) this.close(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
    ta.focus();
  }

  close() { this.el?.remove(); this.el = null; }

  async submit(form) {
    const msg = form.message.value.trim(), status = form.querySelector('.fb-status');
    if (msg.length < 3) { status.textContent = 'Please write a few words.'; return; }
    if (form.website.value) { this.close(); return; } // filled only by spam bots
    const item = { kind: form.kind.value, message: msg, name: form.name.value.trim(), context: this.context(), at: new Date().toISOString(), id: crypto.randomUUID() };
    form.querySelector('[type=submit]').disabled = true;
    status.textContent = 'Sending…';
    if (!RELAY) return this.viaGitHub(form, item);
    if (!navigator.onLine) {
      this.queue(item); this.close();
      this.app.toast('You are offline. Your feedback is saved and will be sent when you are back online.', 7000);
      return;
    }
    try {
      const r = await this.post(item);
      this.close();
      this.app.toast(`Thank you! Sent as #${r.number}.`, 6000);
    } catch {
      this.queue(item);
      status.innerHTML = `Could not reach the feedback service, so it is saved and will be retried. You can also <a href="${esc(this.issueUrl(item))}" target="_blank" rel="noopener">send it on GitHub</a>.`;
      form.querySelector('[type=submit]').disabled = false;
    }
  }

  // GitHub route: a ready-filled issue (needs a GitHub account).
  viaGitHub(form, item) {
    const url = this.issueUrl(item);
    form.querySelector('.fb-status').innerHTML = `Almost there: <a href="${esc(url)}" target="_blank" rel="noopener">open it on GitHub</a> and press <b>Create</b>. (A no-account route is coming.)`;
    window.open(url, '_blank', 'noopener');
  }

  issueUrl(item) {
    const label = KINDS.find((k) => k[0] === item.kind)?.[1] || 'Feedback';
    const q = new URLSearchParams({ template: 'feedback.yml', title: `[${label}] ${item.message.split('\n')[0].slice(0, 70)}`, kind: label, message: item.message, from: item.name, details: contextText(item.context) });
    return `${REPO}/issues/new?${q}`;
  }

  async post(item) {
    // text/plain keeps it a simple request (no CORS preflight), which Apps Script needs
    const res = await fetch(RELAY, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(item) });
    const r = await res.json();
    if (!r.ok) throw new Error(r.error || 'relay error');
    return r;
  }

  queue(item) {
    const q = JSON.parse(localStorage.getItem(OUTBOX) || '[]');
    if (!q.some((x) => x.id === item.id)) q.push(item);
    localStorage.setItem(OUTBOX, JSON.stringify(q.slice(-20)));
  }

  async flush() {
    if (!RELAY || !navigator.onLine || this.flushing) return;
    const q = JSON.parse(localStorage.getItem(OUTBOX) || '[]');
    if (!q.length) return;
    this.flushing = true;
    const left = [];
    for (const item of q) { try { await this.post(item); } catch { left.push(item); } }
    localStorage.setItem(OUTBOX, JSON.stringify(left));
    this.flushing = false;
    if (left.length < q.length) this.app.toast(`Sent ${q.length - left.length} saved feedback message${q.length - left.length > 1 ? 's' : ''}. Thank you!`);
  }
}

export function contextText(c) {
  return [
    `Version: ${c.version} · build ${c.build} (${c.commit})${c.built ? ' · built ' + c.built : ''}`,
    `Where: ${c.tab}${c.tool ? ' · tool ' + c.tool : ''} · installed: ${c.installed ? 'yes' : 'no'} · input: ${c.input || '-'}`,
    `Screen: ${c.screen}`,
    `Browser: ${c.device}`,
    `Language: ${c.language}`,
  ].join('\n');
}
