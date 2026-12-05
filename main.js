// Notewerk main process: tray icon, note windows, notes list, storage.
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, screen, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Colors = require('./src/colors.js');

if (process.env.NOTEWERK_USERDATA) app.setPath('userData', process.env.NOTEWERK_USERDATA);
const TEST = !!process.env.NOTEWERK_TEST;

if (!TEST && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  start();
}

function start() {
  app.setAppUserModelId('com.notewerk.app');

  const SRC = path.join(__dirname, 'src');
  const ICON = path.join(__dirname, 'build', 'icon.ico');
  const PRELOAD = path.join(__dirname, 'preload.js');
  const DB_FILE = () => path.join(app.getPath('userData'), 'notes.json');

  // ---------------- storage ----------------
  let db = { notes: [], settings: {} };
  const DEFAULT_SETTINGS = { confirmDelete: true, startWithWindows: false, defaultColor: Colors.DEFAULT, listBounds: null, welcomed: false };

  function load() {
    try {
      const raw = JSON.parse(fs.readFileSync(DB_FILE(), 'utf8'));
      db.notes = Array.isArray(raw.notes) ? raw.notes : [];
      db.settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
    } catch {
      db = { notes: [], settings: { ...DEFAULT_SETTINGS } };
    }
  }
  let saveTimer = null;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(DB_FILE()), { recursive: true });
      const tmp = DB_FILE() + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db));
      fs.renameSync(tmp, DB_FILE()); // atomic: a crash never leaves half a file
    } catch (e) { console.error('save failed', e); }
  }
  const findNote = (id) => db.notes.find((n) => n.id === id);
  const isEmpty = (html) => !/<img/i.test(html || '') && !String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '');

  // ---------------- windows ----------------
  const noteWins = new Map(); // id -> BrowserWindow
  let listWin = null, tray = null, quitting = false;

  function onScreen(b) {
    return screen.getAllDisplays().some(({ workArea: a }) =>
      b.x + 60 > a.x && b.x < a.x + a.width - 60 && b.y >= a.y - 10 && b.y < a.y + a.height - 40);
  }
  function placeNew(from) {
    const w = 320, h = 320;
    const ref = from && noteWins.get(from.id);
    if (ref && !ref.isDestroyed()) {
      const b = ref.getBounds();
      const a = screen.getDisplayMatching(b).workArea;
      if (b.x + b.width + 12 + w <= a.x + a.width) return { x: b.x + b.width + 12, y: b.y, w, h };
      return { x: Math.max(a.x, b.x - w - 12), y: b.y, w, h };
    }
    const a = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    const k = noteWins.size % 8;
    return { x: a.x + a.width - w - 40 - k * 28, y: a.y + 60 + k * 28, w, h };
  }

  function createNote(fromId, focus = true) {
    const from = fromId ? findNote(fromId) : null;
    const p = placeNew(from);
    const n = {
      id: crypto.randomUUID(), html: '',
      color: from ? from.color : db.settings.defaultColor,
      x: p.x, y: p.y, w: p.w, h: p.h,
      open: true, onTop: false, created: Date.now(), updated: Date.now(),
    };
    db.notes.unshift(n);
    save(); notifyList();
    openNote(n.id, focus);
    return n.id;
  }

  function openNote(id, focus = true) {
    const n = findNote(id);
    if (!n) return;
    let win = noteWins.get(id);
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show(); if (focus) win.focus();
      return;
    }
    let b = { x: n.x, y: n.y, width: n.w || 320, height: n.h || 320 };
    if (b.x == null || !onScreen(b)) { const p = placeNew(null); b = { x: p.x, y: p.y, width: b.width, height: b.height }; n.x = b.x; n.y = b.y; }
    win = new BrowserWindow({
      ...b, minWidth: 220, minHeight: 150,
      frame: false, show: false, skipTaskbar: true, maximizable: false, fullscreenable: false,
      backgroundColor: Colors.norm(n.color), alwaysOnTop: !!n.onTop, title: 'Notewerk', icon: ICON,
      webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true, spellcheck: true },
    });
    noteWins.set(id, win);
    n.open = true; save(); notifyList();
    hardenContents(win.webContents);
    win.loadFile(path.join(SRC, 'note.html'), { query: { id } });
    win.once('ready-to-show', () => { if (focus) win.show(); else win.showInactive(); });

    let boundsTimer = null;
    const remember = () => {
      clearTimeout(boundsTimer);
      boundsTimer = setTimeout(() => {
        if (win.isDestroyed()) return;
        const r = win.getBounds();
        Object.assign(n, { x: r.x, y: r.y, w: r.width, h: r.height }); save();
      }, 250);
    };
    win.on('move', remember); win.on('resize', remember);
    win.on('closed', () => {
      noteWins.delete(id);
      if (quitting) return;
      const cur = findNote(id);
      if (!cur) return;
      cur.open = false;
      if (isEmpty(cur.html)) db.notes = db.notes.filter((x) => x.id !== id); // empty notes aren't kept
      save(); notifyList();
    });
  }

  function deleteNote(id) {
    db.notes = db.notes.filter((n) => n.id !== id);
    const win = noteWins.get(id);
    noteWins.delete(id);
    if (win && !win.isDestroyed()) win.destroy();
    save(); notifyList();
  }

  function showList() {
    if (listWin && !listWin.isDestroyed()) { listWin.show(); listWin.focus(); return; }
    let b = db.settings.listBounds;
    if (!b || !onScreen(b)) {
      const a = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
      b = { width: 380, height: 600, x: a.x + a.width - 400, y: a.y + a.height - 620 };
    }
    listWin = new BrowserWindow({
      ...b, minWidth: 300, minHeight: 360, frame: false, show: false, skipTaskbar: true,
      fullscreenable: false, maximizable: false, backgroundColor: '#1e1e1e', title: 'Notewerk', icon: ICON,
      webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true },
    });
    hardenContents(listWin.webContents);
    listWin.loadFile(path.join(SRC, 'list.html'));
    listWin.once('ready-to-show', () => listWin.show());
    const remember = () => { if (!listWin.isDestroyed()) { db.settings.listBounds = listWin.getBounds(); save(); } };
    listWin.on('moved', remember); listWin.on('resized', remember);
    listWin.on('closed', () => { listWin = null; });
  }

  // bring every open note to the front; with none open, show the list instead
  function showAll() {
    const wins = [...noteWins.values()].filter((w) => !w.isDestroyed());
    if (!wins.length) { showList(); return; }
    wins.forEach((w) => { if (w.isMinimized()) w.restore(); w.showInactive(); w.moveTop(); });
    wins[0].focus();
  }
  function openEvery() { db.notes.forEach((n) => openNote(n.id, false)); }
  function closeAll() { [...noteWins.values()].forEach((w) => !w.isDestroyed() && w.close()); }

  let listTimer = null;
  function notifyList() {
    clearTimeout(listTimer);
    listTimer = setTimeout(() => { if (listWin && !listWin.isDestroyed()) listWin.webContents.send('notes-changed'); }, 120);
  }
  function broadcastSettings() {
    BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('settings', publicSettings()));
  }
  const publicSettings = () => ({ confirmDelete: db.settings.confirmDelete, startWithWindows: db.settings.startWithWindows, defaultColor: db.settings.defaultColor });

  // links open in the browser; the pages never navigate; spelling suggestions on right-click
  function hardenContents(wc) {
    wc.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
    wc.on('will-navigate', (e) => e.preventDefault());
    wc.on('context-menu', (_e, p) => {
      const items = [];
      for (const s of p.dictionarySuggestions || []) items.push({ label: s, click: () => wc.replaceMisspelling(s) });
      if (p.misspelledWord) {
        items.push({ label: 'Add to dictionary', click: () => wc.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
      }
      if (p.linkURL && /^https?:/i.test(p.linkURL)) items.push({ label: 'Open link', click: () => shell.openExternal(p.linkURL) }, { type: 'separator' });
      if (p.isEditable) {
        items.push({ role: 'undo', enabled: p.editFlags.canUndo }, { role: 'redo', enabled: p.editFlags.canRedo }, { type: 'separator' },
          { role: 'cut', enabled: p.editFlags.canCut }, { role: 'copy', enabled: p.editFlags.canCopy },
          { role: 'paste', enabled: p.editFlags.canPaste }, { role: 'selectAll' });
      } else if (p.selectionText) items.push({ role: 'copy' });
      if (items.length) Menu.buildFromTemplate(items).popup();
    });
  }

  // ---------------- updates ----------------
  const updater = () => require('./updater.js');
  let updateVersion = null;
  const onFound = (v) => { updateVersion = v; buildTrayMenu(); };
  function autoCheck() { if (app.isPackaged && !TEST) updater().check({ silent: true, onFound }); }

  // ---------------- tray ----------------
  function setStartWithWindows(on) {
    db.settings.startWithWindows = !!on;
    if (!TEST && app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!on, args: ['--hidden'] });
    save(); buildTrayMenu(); broadcastSettings();
  }
  function buildTrayMenu() {
    if (!tray) return;
    const count = db.notes.length, open = noteWins.size;
    tray.setToolTip(`Notewerk - ${count} note${count === 1 ? '' : 's'}`);
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'New note', click: () => createNote() },
      { label: 'Notes list', click: showList },
      { type: 'separator' },
      { label: 'Bring notes to front', enabled: open > 0, click: showAll },
      { label: 'Open all notes', enabled: count > open, click: openEvery },
      { label: 'Close all notes', enabled: open > 0, click: closeAll },
      { type: 'separator' },
      { label: 'Start with Windows', type: 'checkbox', checked: !!db.settings.startWithWindows, click: (i) => setStartWithWindows(i.checked) },
      { label: 'Confirm before deleting', type: 'checkbox', checked: !!db.settings.confirmDelete, click: (i) => { db.settings.confirmDelete = i.checked; save(); broadcastSettings(); } },
      { type: 'separator' },
      updateVersion ? { label: `Install update ${updateVersion}`, click: () => updater().check({ silent: false }) }
        : { label: 'Check for updates', click: () => updater().check({ silent: false, onFound }) },
      { label: 'Quit Notewerk', click: () => app.quit() },
    ]));
  }
  function createTray() {
    tray = new Tray(nativeImage.createFromPath(ICON));
    tray.on('click', showAll);
    tray.on('right-click', buildTrayMenu); // menu reflects the current open/closed counts
    buildTrayMenu();
  }

  // ---------------- IPC ----------------
  const senderNoteId = (e) => { for (const [id, w] of noteWins) if (!w.isDestroyed() && w.webContents === e.sender) return id; return null; };

  ipcMain.handle('note:load', (e, id) => {
    const n = findNote(id);
    return n ? { html: n.html, color: Colors.norm(n.color), onTop: !!n.onTop, settings: publicSettings() } : null;
  });
  ipcMain.on('note:save', (e, patch) => {
    const id = senderNoteId(e), n = id && findNote(id);
    if (!n || !patch) return;
    const win = noteWins.get(id);
    if (typeof patch.html === 'string' && patch.html !== n.html) { n.html = patch.html; n.updated = Date.now(); }
    if (typeof patch.color === 'string') {
      n.color = Colors.norm(patch.color); n.updated = Date.now();
      win.setBackgroundColor(n.color);
    }
    if (typeof patch.onTop === 'boolean') { n.onTop = patch.onTop; win.setAlwaysOnTop(patch.onTop); }
    save(); notifyList();
  });
  ipcMain.on('note:new', (e) => createNote(senderNoteId(e)));
  ipcMain.on('note:close', (e) => { const w = BrowserWindow.fromWebContents(e.sender); if (w) w.close(); });
  ipcMain.on('note:delete', (e) => { const id = senderNoteId(e); if (id) deleteNote(id); });

  ipcMain.handle('list:load', () => ({
    notes: db.notes.map((n) => ({ id: n.id, html: n.html, color: Colors.norm(n.color), updated: n.updated, open: noteWins.has(n.id) }))
      .sort((a, b) => b.updated - a.updated),
    settings: publicSettings(),
    version: app.getVersion(),
  }));
  ipcMain.on('list:show', showList);
  ipcMain.on('list:new', () => createNote());
  ipcMain.on('list:open', (_e, id) => openNote(id, true));
  ipcMain.on('list:close-note', (_e, id) => { const w = noteWins.get(id); if (w && !w.isDestroyed()) w.close(); });
  ipcMain.on('list:delete', (_e, id) => deleteNote(id));
  ipcMain.on('list:folder', () => shell.openPath(app.getPath('userData')));
  ipcMain.on('settings:set', (_e, patch) => {
    if (!patch) return;
    if ('startWithWindows' in patch) setStartWithWindows(patch.startWithWindows);
    if ('confirmDelete' in patch) db.settings.confirmDelete = !!patch.confirmDelete;
    if ('defaultColor' in patch) db.settings.defaultColor = Colors.norm(patch.defaultColor);
    save(); buildTrayMenu(); broadcastSettings();
  });
  ipcMain.on('win:close', (e) => { const w = BrowserWindow.fromWebContents(e.sender); if (w) w.close(); });

  // ---------------- lifecycle ----------------
  app.on('second-instance', () => showList());
  app.on('window-all-closed', () => { /* stay in the tray */ });
  app.on('before-quit', () => { quitting = true; saveNow(); });

  app.whenReady().then(() => {
    load();
    Menu.setApplicationMenu(null);
    createTray();
    const hidden = process.argv.includes('--hidden');
    const toOpen = db.notes.filter((n) => n.open);
    toOpen.forEach((n) => openNote(n.id, false));
    if (!toOpen.length && !hidden && !TEST) showList();
    setTimeout(autoCheck, 5000);
    setInterval(autoCheck, 6 * 60 * 60 * 1000); // and every 6 hours while running
    if (!db.settings.welcomed && !TEST) {
      db.settings.welcomed = true; save();
      tray.displayBalloon({ iconType: 'info', title: 'Notewerk is in the system tray', content: 'Click the tray icon for your notes, right-click it for more.' });
    }
  });

  // test hooks for tools/smoke.js
  if (TEST) module.exports = { createNote, openNote, deleteNote, showList, closeAll, openEvery, db: () => db, wins: noteWins, list: () => listWin, saveNow };
}
