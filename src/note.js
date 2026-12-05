// One sticky note window.
const api = window.notewerk;
const $ = (id) => document.getElementById(id);
const editor = $('editor');
const noteId = new URLSearchParams(location.search).get('id');

let color = NoteColors.DEFAULT;
let onTop = false;
let settings = { confirmDelete: true };

// ---------- icons ----------
$('newBtn').innerHTML = icon('plus');
$('pinBtn').innerHTML = icon('pin');
$('moreBtn').innerHTML = icon('more');
$('closeBtn').innerHTML = icon('close');
$('imgBtn').innerHTML = icon('image');
const TB_ICONS = { bold: 'bold', italic: 'italic', underline: 'underline', strikeThrough: 'strike', insertUnorderedList: 'bullets' };
document.querySelectorAll('.tb[data-cmd]').forEach((b) => { b.innerHTML = icon(TB_ICONS[b.dataset.cmd]); });
$('miList').innerHTML = `${icon('list')}<span>Notes list</span>`;
$('miDelete').innerHTML = `${icon('trash')}<span>Delete note</span><span class="kbd">Ctrl+D</span>`;

// ---------- colour ----------
function applyColor(c) {
  color = NoteColors.norm(c);
  const t = NoteColors.theme(color);
  const r = document.documentElement.style;
  r.setProperty('--note', t.note); r.setProperty('--head', t.head);
  r.setProperty('--ink', t.ink); r.setProperty('--ink-soft', t.inkSoft); r.setProperty('--hover', t.hover);
  document.body.classList.toggle('dark', t.dark);
  renderSwatches();
}
function renderSwatches() {
  const box = $('swatches');
  const isPreset = NoteColors.PRESETS.some((p) => p.color === color);
  box.innerHTML = NoteColors.PRESETS.map((p) =>
    `<button class="swatch${p.color === color ? ' on' : ''}" style="background:${p.color}" data-color="${p.color}" title="${p.name}"></button>`).join('') +
    `<button class="swatch custom${isPreset ? '' : ' on'}" id="customSw" title="Custom colour…">${icon('plus')}</button>` +
    `<button class="swatch" style="background:${isPreset ? '#2b2b2b' : color}" id="curSw" title="${isPreset ? 'Pick a custom colour' : 'Custom: ' + color}"></button>`;
}
$('swatches').addEventListener('click', (e) => {
  const sw = e.target.closest('.swatch');
  if (!sw) return;
  if (sw.dataset.color) { setColor(sw.dataset.color); return; }
  const pick = $('colorPick');
  pick.value = color;
  pick.click();
});
let colorTimer = null;
$('colorPick').addEventListener('input', (e) => {
  applyColor(e.target.value);
  clearTimeout(colorTimer);
  colorTimer = setTimeout(() => api.saveNote({ color }), 150);
});
$('colorPick').addEventListener('change', (e) => setColor(e.target.value));
function setColor(c) { applyColor(c); api.saveNote({ color }); }

// ---------- on top ----------
function applyTop() {
  $('pinBtn').classList.toggle('on', onTop);
  $('pinBtn').title = onTop ? 'Stop keeping on top' : 'Keep on top';
  $('miTop').classList.toggle('on', onTop);
  $('miTop').innerHTML = `${icon(onTop ? 'check' : 'pin')}<span>Keep on top</span>`;
}
function toggleTop() { onTop = !onTop; applyTop(); api.saveNote({ onTop }); }

// ---------- saving ----------
let saveTimer = null, lastSaved = null;
function flush() {
  clearTimeout(saveTimer); saveTimer = null;
  const html = editor.innerHTML;
  if (html !== lastSaved) { lastSaved = html; api.saveNote({ html }); }
}
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 350); }
function updateEmpty() {
  const empty = !editor.textContent.trim() && !editor.querySelector('img, li');
  editor.classList.toggle('empty', empty);
}
editor.addEventListener('input', () => { updateEmpty(); scheduleSave(); });
window.addEventListener('beforeunload', flush);
window.addEventListener('blur', flush);

// ---------- formatting ----------
function exec(cmd, arg) { editor.focus(); document.execCommand(cmd, false, arg); updateTools(); updateEmpty(); scheduleSave(); }
function updateTools() {
  document.querySelectorAll('.tb[data-cmd]').forEach((b) => {
    let on = false; try { on = document.queryCommandState(b.dataset.cmd); } catch {}
    b.classList.toggle('on', on && editor.contains(document.getSelection().anchorNode));
  });
}
document.addEventListener('selectionchange', updateTools);
$('tools').addEventListener('mousedown', (e) => { if (e.target.closest('.tb')) e.preventDefault(); }); // keep the selection
$('tools').addEventListener('click', (e) => {
  const b = e.target.closest('.tb[data-cmd]');
  if (b) exec(b.dataset.cmd);
});

// ---------- images ----------
const MAX_IMG = 1600;
async function fileToDataUrl(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX_IMG / Math.max(bmp.width, bmp.height));
  if (k === 1 && file.size < 1.5e6) {
    return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
  }
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return file.type === 'image/png' && c.width * c.height < 1e6 ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86);
}
async function insertImages(files) {
  for (const f of files) {
    if (!f.type.startsWith('image/')) continue;
    try {
      const url = await fileToDataUrl(f);
      exec('insertHTML', `<img src="${url}"><div><br></div>`);
    } catch (e) { console.error('image failed', e); }
  }
}
$('imgBtn').addEventListener('click', () => $('imgFile').click());
$('imgFile').addEventListener('change', (e) => { insertImages([...e.target.files]); e.target.value = ''; });
document.addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dragover'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragover'); });
document.addEventListener('drop', (e) => {
  document.body.classList.remove('dragover');
  const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); insertImages(files); }
});

// ---------- paste: keep simple formatting only ----------
const KEEP = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br', DIV: 'div', P: 'div', H1: 'div', H2: 'div', H3: 'div', H4: 'div', BLOCKQUOTE: 'div', PRE: 'div', TR: 'div' };
const DROP = new Set(['SCRIPT', 'STYLE', 'HEAD', 'TITLE', 'META', 'LINK', 'IFRAME', 'OBJECT', 'EMBED', 'svg', 'SVG', 'NOSCRIPT', 'TEMPLATE']);
function clean(node, out) {
  for (const n of [...node.childNodes]) {
    if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.textContent)); continue; }
    if (n.nodeType !== 1 || DROP.has(n.tagName)) continue;
    let el = null;
    if (n.tagName === 'IMG') {
      const src = n.getAttribute('src') || '';
      if (/^(data:image\/|https:)/i.test(src)) { el = document.createElement('img'); el.src = src; }
      if (el) out.appendChild(el);
      continue;
    }
    if (n.tagName === 'A' && /^https?:/i.test(n.getAttribute('href') || '')) { el = document.createElement('a'); el.href = n.getAttribute('href'); }
    else if (KEEP[n.tagName]) el = document.createElement(KEEP[n.tagName]);
    else if (n.tagName === 'SPAN' || n.tagName === 'FONT') {
      const st = n.style || {};
      if (parseInt(st.fontWeight, 10) >= 600 || st.fontWeight === 'bold') el = document.createElement('b');
      else if (st.fontStyle === 'italic') el = document.createElement('i');
    }
    if (el) { clean(n, el); out.appendChild(el); } else clean(n, out);
  }
  return out;
}
editor.addEventListener('paste', (e) => {
  const cd = e.clipboardData;
  const files = [...cd.files].filter((f) => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); insertImages(files); return; }
  const html = cd.getData('text/html');
  if (html) {
    e.preventDefault();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const frag = clean(doc.body, document.createElement('div'));
    exec('insertHTML', frag.innerHTML);
  }
  // plain text: the browser inserts it as is
});

// ---------- links: Ctrl+click opens in the browser ----------
editor.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a && (e.ctrlKey || e.metaKey)) { e.preventDefault(); window.open(a.href); }
});
$('scroll').addEventListener('mousedown', (e) => {
  if (e.target === $('scroll')) { // clicked below the text: caret to the end
    e.preventDefault(); editor.focus();
    const r = document.createRange(); r.selectNodeContents(editor); r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
});

// ---------- menu ----------
function toggleMenu(show = $('menu').classList.contains('hidden')) {
  $('menu').classList.toggle('hidden', !show);
  $('moreBtn').classList.toggle('on', show);
}
$('moreBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
document.addEventListener('mousedown', (e) => {
  if (!$('menu').classList.contains('hidden') && !e.target.closest('#menu') && !e.target.closest('#moreBtn')) toggleMenu(false);
});
$('miTop').addEventListener('click', () => { toggleTop(); });
$('miList').addEventListener('click', () => { toggleMenu(false); api.showList(); });
$('miDelete').addEventListener('click', () => { toggleMenu(false); askDelete(); });

// ---------- header ----------
$('newBtn').addEventListener('click', () => api.newNote());
$('pinBtn').addEventListener('click', toggleTop);
$('closeBtn').addEventListener('click', closeNote);
function closeNote() { flush(); api.closeNote(); }

// ---------- delete ----------
function askDelete() {
  if (!settings.confirmDelete) { api.deleteNote(); return; }
  $('dontAsk').checked = false;
  $('confirm').classList.remove('hidden');
  $('delBtn').focus();
}
function hideConfirm() { $('confirm').classList.add('hidden'); editor.focus(); }
$('keepBtn').addEventListener('click', hideConfirm);
$('delBtn').addEventListener('click', () => {
  if ($('dontAsk').checked) api.setSettings({ confirmDelete: false });
  api.deleteNote();
});

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.key === 'Escape') {
    if (!$('confirm').classList.contains('hidden')) hideConfirm();
    else if (!$('menu').classList.contains('hidden')) toggleMenu(false);
    return;
  }
  if (!ctrl) return;
  const map = {
    n: () => api.newNote(), w: closeNote, d: askDelete, h: () => api.showList(),
    t: () => exec('strikeThrough'),
  };
  if (e.shiftKey && k === 'l') { e.preventDefault(); exec('insertUnorderedList'); return; }
  if (!e.shiftKey && !e.altKey && map[k]) { e.preventDefault(); map[k](); return; }
  if (['b', 'i', 'u'].includes(k)) setTimeout(() => { updateTools(); scheduleSave(); }); // native shortcuts
});

// ---------- focus ----------
window.addEventListener('focus', () => document.body.classList.add('focused'));
window.addEventListener('blur', () => { document.body.classList.remove('focused'); toggleMenu(false); });
api.onSettings((s) => { settings = s; });

// ---------- start ----------
(async () => {
  const n = await api.loadNote(noteId);
  if (!n) { api.closeNote(); return; }
  settings = n.settings;
  editor.innerHTML = n.html || '';
  lastSaved = editor.innerHTML;
  onTop = n.onTop;
  applyColor(n.color);
  applyTop();
  updateEmpty();
  if (document.hasFocus()) document.body.classList.add('focused');
  if (!editor.textContent.trim()) editor.focus();
})();
