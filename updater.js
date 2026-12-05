// Notewerk update checker: asks GitHub for the latest release and shows a Windows notification.
// Clicking the notification downloads the installer and updates in place.
const { app, net, Notification, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const REPO = require('./package.json').notewerk.repo;
const ICON = path.join(__dirname, 'build', 'icon-256.png');

function cmp(a, b) {
  const pa = String(a).replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

async function latest() {
  const res = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { 'User-Agent': 'Notewerk-Updater', Accept: 'application/vnd.github+json' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return res.json();
}

async function install(rel) {
  const asset = (rel.assets || []).find((a) => /setup.*\.exe$/i.test(a.name));
  if (!asset) { shell.openExternal(rel.html_url); return; }
  const dest = path.join(app.getPath('temp'), asset.name);
  const res = await net.fetch(asset.browser_download_url, { headers: { 'User-Agent': 'Notewerk-Updater' } });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  const pf = [process.env.ProgramFiles, process.env.ProgramW6432].filter(Boolean).map((p) => p.toLowerCase());
  const allUsers = pf.some((p) => process.execPath.toLowerCase().startsWith(p));
  spawn(dest, ['/SILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/CLOSEAPPLICATIONS', allUsers ? '/ALLUSERS' : '/CURRENTUSER'],
    { detached: true, stdio: 'ignore' }).unref();
  app.quit();
}

let notified = null, keep = null;
function notify(title, body, onClick) {
  if (!Notification.isSupported()) return;
  keep = new Notification({ title, body, icon: ICON });
  if (onClick) keep.on('click', onClick);
  keep.show();
}

/** @param {{silent:boolean, onFound?:Function}} opts */
async function check({ silent, onFound } = {}) {
  try {
    const rel = await latest();
    const current = app.getVersion();
    if (!rel || cmp(rel.tag_name, current) <= 0) {
      if (!silent) notify('Notewerk is up to date', `You have the latest version (${current}).`);
      return null;
    }
    const version = rel.tag_name.replace(/^v/i, '');
    if (onFound) onFound(version, rel);
    if (silent && notified === version) return version; // one notification per version per run
    notified = version;
    notify(`Update available: Notewerk ${version}`, `You have ${current}. Click to install it now.`, () => {
      notify('Updating Notewerk', `Downloading ${version}… Notewerk restarts when it's done.`);
      install(rel).catch((e) => notify('Update failed', String(e.message || e), () => shell.openExternal(rel.html_url)));
    });
    return version;
  } catch (e) {
    if (!silent) notify('Couldn\'t check for updates', String(e.message || e));
    return null;
  }
}

module.exports = { check, install, cmp, latest };
