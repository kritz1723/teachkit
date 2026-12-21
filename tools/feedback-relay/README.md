# Feedback relay (Google Apps Script)

Lets anyone send feedback from ChalkLab **without an account**. The app posts to this small script;
the script files a GitHub issue with the `feedback` label; the "Save feedback to Git" Action then
stores it in `feedback/`. The GitHub key is kept in the script's settings, never in the website.

Until this is set up, the app's Feedback form opens a ready-filled GitHub issue instead (that
route needs a GitHub account).

## Set up (about 10 minutes, once)

1. **GitHub key** (only allowed to create issues in this repo):
   GitHub > Settings > Developer settings > Personal access tokens > **Fine-grained tokens** >
   Generate new token. Name: `ChalkLab feedback`. Expiration: 1 year. Repository access:
   **Only select repositories** > `kritz1723/teachkit`. Permissions > Repository permissions >
   **Issues: Read and write** (nothing else). Generate, and copy the token.
2. **Script**: go to <https://script.google.com> > New project. Name it `ChalkLab feedback relay`.
   Replace the contents of `Code.gs` with this folder's `Code.gs`. Save.
3. **Store the key**: Project Settings (gear) > Script Properties > Add script property:
   name `GITHUB_TOKEN`, value: the token from step 1. Save.
4. **Publish**: Deploy > New deployment > type **Web app**. Execute as: **Me**.
   Who has access: **Anyone**. Deploy, allow the permissions it asks for, and copy the
   **Web app URL** (ends in `/exec`).
5. **Connect the app**: put that URL in `RELAY` in `js/shell/feedback.js` (or send it to Claude to do).

Check it: opening the Web app URL in a browser should show `{"ok":true,"service":"ChalkLab feedback relay"}`.

## Notes
- At most 30 messages an hour are accepted (a brake on spam); a hidden field catches simple bots.
- Feedback is public in the GitHub repo, and the form says so. Names are optional; no emails are collected.
- When the token expires, make a new one and replace `GITHUB_TOKEN` (step 3). No redeploy needed.
- To change the script, edit it and use Deploy > Manage deployments > Edit > New version (the URL stays the same).
