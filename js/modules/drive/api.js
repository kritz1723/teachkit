// Google sign-in (Identity Services token model) and the few Drive calls ChalkLab needs.
// Scope drive.file: ChalkLab sees only files it made itself. The token is held in memory only.
export const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3/', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
export const FOLDER = 'Whiteboards';
const FIELDS = 'id,name,md5Checksum,modifiedTime,trashed,appProperties';

export class SignInNeeded extends Error { constructor() { super('Sign in to Google again to go on saving to Drive.'); this.name = 'SignInNeeded'; } }

let loading = null;
export function loadGoogle() { // Google asks for this script to be loaded from its own address
  return (loading ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(globalThis.google.accounts.oauth2);
    s.onerror = () => { loading = null; s.remove(); rej(new Error('Could not reach Google. Check the internet connection and try again.')); };
    document.head.appendChild(s);
  }));
}

export class DriveApi {
  constructor(clientId, f = (...a) => fetch(...a)) { this.clientId = clientId; this.fetch = f; this.token = null; this.until = 0; }
  get signedIn() { return !!this.token && Date.now() < this.until; }

  // Only ever called from a click: Google opens its own window.
  async signIn(hint) {
    const oauth = await loadGoogle();
    const r = await new Promise((res, rej) => {
      const client = oauth.initTokenClient({
        client_id: this.clientId, scope: SCOPE, callback: res,
        error_callback: (e) => rej(new Error(e.type === 'popup_closed' ? 'The Google window was closed before you finished.' : e.type === 'popup_failed_to_open' ? 'The browser blocked the Google window. Allow pop-ups for ChalkLab and try again.' : 'Google sign-in did not work. Try again.')),
      });
      client.requestAccessToken(hint ? { prompt: '', login_hint: hint } : { prompt: 'select_account' });
    });
    if (r.error || !r.access_token) throw new Error(r.error === 'access_denied' ? 'Google sign-in was cancelled.' : `Google sign-in did not work (${r.error || 'no answer'}).`);
    if (!oauth.hasGrantedAllScopes(r, SCOPE)) throw new Error('ChalkLab needs the Drive tick box on Google\'s page to save your boards there. Sign in again and tick it.');
    this.token = r.access_token; this.until = Date.now() + (Number(r.expires_in) - 60) * 1000;
  }
  signOut() { this.token = null; this.until = 0; }

  async call(url, init = {}) {
    if (!this.signedIn) throw new SignInNeeded();
    let res;
    try { res = await this.fetch(url, { ...init, headers: { ...init.headers, authorization: 'Bearer ' + this.token } }); } catch { throw new Error('Could not reach Google Drive. Your boards are safe on this device.'); }
    if (res.status === 401) { this.signOut(); throw new SignInNeeded(); }
    if (!res.ok) {
      const why = (await res.json().catch(() => null))?.error, reason = why?.errors?.[0]?.reason || '';
      throw Object.assign(new Error(/storageQuota/i.test(reason) ? 'Your Google Drive is full, so boards are saved on this device only.' : `Google Drive said no (${res.status}). ${String(why?.message || '').slice(0, 140)}`.trim()), { status: res.status });
    }
    return res;
  }
  async json(url, init) { return (await this.call(url, init)).json(); }

  async me() { const { user } = await this.json(API + 'about?fields=user(displayName,emailAddress,permissionId)'); return { id: user.permissionId, name: user.displayName || user.emailAddress, email: user.emailAddress }; }
  async search(q, fields = FIELDS) {
    const out = []; let page = '';
    do { const r = await this.json(`${API}files?${new URLSearchParams({ q, fields: `nextPageToken,files(${fields})`, pageSize: '1000', ...(page && { pageToken: page }) })}`); out.push(...r.files); page = r.nextPageToken; } while (page);
    return out;
  }
  boards() { return this.search("appProperties has { key='teachkit' and value='1' } and trashed=false"); }
  async folder() {
    const q = `appProperties has { key='teachkit' and value='folder' } and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const [f] = await this.search(q, 'id');
    return f?.id || (await this.json(API + 'files?fields=id', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder', appProperties: { teachkit: 'folder' } }) })).id;
  }
  async get(id) { try { return await this.json(`${API}files/${id}?fields=${FIELDS}`); } catch (e) { if (e.status === 404) return null; throw e; } }
  async read(id) { return (await this.call(`${API}files/${id}?alt=media`)).text(); }
  trash(id) { return this.call(`${API}files/${id}?fields=id`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"trashed":true}' }).catch((e) => { if (e.status !== 404) throw e; }); }

  // Create (no id) or replace a board file. Drive takes at most 5 MB in one go, so boards with many
  // pictures are sent as an upload session.
  async write(id, meta, text) {
    const url = (type) => `${UPLOAD}${id ? '/' + id : ''}?uploadType=${type}&fields=${FIELDS}`, method = id ? 'PATCH' : 'POST', body = new Blob([text], { type: 'application/json' });
    if (body.size < 4.5e6) {
      const b = 'chalklab-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      return this.json(url('multipart'), { method, headers: { 'content-type': `multipart/related; boundary=${b}` }, body: new Blob([`--${b}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\ncontent-type: application/json\r\n\r\n`, body, `\r\n--${b}--`]) });
    }
    const start = await this.call(url('resumable'), { method, headers: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'application/json' }, body: JSON.stringify(meta) });
    return this.json(start.headers.get('location'), { method: 'PUT', headers: { 'content-type': 'application/json' }, body });
  }
}
