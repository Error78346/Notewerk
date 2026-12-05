// Smoke test: electron tools/smoke.js <outDir>  -> live.txt + screenshots, then quits.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const outDir = path.resolve(process.argv[process.argv.length - 1]);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
process.env.NOTEWERK_TEST = '1';
process.env.NOTEWERK_USERDATA = path.join(outDir, 'userdata');
const log = (s) => fs.appendFileSync(path.join(outDir, 'live.txt'), s + '\n');
app.on('browser-window-created', (_e, w) => w.webContents.on('console-message', (e) => { if (e.level === 'error') log('[error] ' + e.message); }));
const M = require('../main.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    await wait(500);
    const a = M.createNote(null, true);
    await wait(1200);
    const wa = M.wins.get(a);
    await wa.webContents.executeJavaScript(`document.getElementById('editor').focus(); document.execCommand('insertHTML', false, '<b>Groceries</b><ul><li>milk</li><li>eggs</li></ul>'); document.getElementById('editor').dispatchEvent(new Event('input')); 1`);
    await wait(600);
    const b = M.createNote(a, true);
    await wait(1200);
    const wb = M.wins.get(b);
    await wb.webContents.executeJavaScript(`document.getElementById('editor').innerText='Charcoal note'; document.getElementById('editor').dispatchEvent(new Event('input')); document.querySelector('[data-color="#3b3b3b"]').click(); document.getElementById('moreBtn').click(); 1`);
    await wait(800);
    fs.writeFileSync(path.join(outDir, 'note-a.png'), (await wa.webContents.capturePage()).toPNG());
    fs.writeFileSync(path.join(outDir, 'note-b.png'), (await wb.webContents.capturePage()).toPNG());
    M.showList();
    await wait(1500);
    fs.writeFileSync(path.join(outDir, 'list.png'), (await M.list().webContents.capturePage()).toPNG());
    M.saveNow();
    const db = JSON.parse(fs.readFileSync(path.join(outDir, 'userdata', 'notes.json'), 'utf8'));
    log(`notes=${db.notes.length} colors=${db.notes.map((n) => n.color).join(',')} htmlA=${(db.notes.find((n) => n.id === a) || {}).html}`);
    M.closeAll(); await wait(500);
    log('after close: ' + M.db().notes.length + ' notes, open wins ' + M.wins.size);
    log('OK');
  } catch (e) { log('FAIL ' + (e.stack || e)); }
  app.exit(0);
});
