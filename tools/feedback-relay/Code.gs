// ChalkLab feedback relay: a Google Apps Script web app that turns feedback sent from the app into
// a GitHub issue (label "feedback"). The GitHub key lives only here, in Script Properties, never in
// the website. Setup: see README.md next to this file.
const REPO = 'kritz1723/teachkit';
const KINDS = { idea: 'Idea', problem: 'Problem', new: 'Something new', praise: 'Works well' };
const MAX_PER_HOUR = 30; // across everyone: a simple brake on spam

function doGet() {
  return json({ ok: true, service: 'ChalkLab feedback relay' });
}

function doPost(e) {
  try {
    const f = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const kind = KINDS[f.kind] ? f.kind : 'idea';
    const message = String(f.message || '').trim().slice(0, 5000);
    const name = String(f.name || '').trim().slice(0, 60);
    if (message.length < 3) return json({ ok: false, error: 'empty' });
    if (f.website) return json({ ok: true, number: 0 }); // honeypot field: bots only

    const cache = CacheService.getScriptCache();
    if (f.id && cache.get('id:' + f.id)) return json({ ok: true, number: Number(cache.get('id:' + f.id)) }); // retried send
    const hour = 'n:' + new Date().toISOString().slice(0, 13), n = Number(cache.get(hour) || 0);
    if (n >= MAX_PER_HOUR) return json({ ok: false, error: 'busy' });
    cache.put(hour, String(n + 1), 3600);

    const c = f.context || {};
    const details = [
      'Version: ' + s(c.version) + ' · build ' + s(c.build) + ' (' + s(c.commit) + ')' + (c.built ? ' · built ' + s(c.built) : ''),
      'Where: ' + s(c.tab) + (c.tool ? ' · tool ' + s(c.tool) : '') + ' · installed: ' + (c.installed ? 'yes' : 'no') + ' · input: ' + (s(c.input) || '-'),
      'Screen: ' + s(c.screen),
      'Browser: ' + s(c.device),
      'Language: ' + s(c.language),
      'Sent: ' + s(f.at),
    ].join('\n');
    const body = '### Kind\n\n' + KINDS[kind] + '\n\n### Feedback\n\n' + message +
      '\n\n### From (optional)\n\n' + (name || '_No response_') +
      '\n\n### App details\n\n```text\n' + details + '\n```\n\n_Sent from the ChalkLab app._';
    const title = '[' + KINDS[kind] + '] ' + message.split('\n')[0].slice(0, 70);

    const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
    const res = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + '/issues', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      payload: JSON.stringify({ title: title, body: body, labels: ['feedback', kind] }),
    });
    if (res.getResponseCode() !== 201) return json({ ok: false, error: 'github ' + res.getResponseCode() });
    const issue = JSON.parse(res.getContentText());
    if (f.id) cache.put('id:' + f.id, String(issue.number), 21600);
    return json({ ok: true, number: issue.number, url: issue.html_url });
  } catch (err) {
    return json({ ok: false, error: 'bad request' });
  }
}

function s(v) { return String(v == null ? '' : v).replace(/[`\r]/g, '').slice(0, 400); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
