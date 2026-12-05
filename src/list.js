// Notes list and settings window.
const api = window.notewerk;
const $ = (id) => document.getElementById(id);

let notes = [], settings = {}, version = '';
let menuFor = null, deleteId = null;

$('logo').innerHTML = ICONS.logo;
$('backBtn').innerHTML = icon('back');
$('newBtn').innerHTML = icon('plus');
$('setBtn').innerHTML = icon('gear');
$('closeBtn').innerHTML = icon('close');
$('sIcon').innerHTML = icon('search');
$('folderBtn').innerHTML = `${icon('folder')}<span>Open notes folder</span>`;
$('cmDelete').innerHTML = `${icon('trash')}<span>Delete note</span>`;

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function noteText(html) {
  const doc = new DOMParser().parseFromString(
    String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li)>|<(ul|ol)[ >]/gi, '\n$&'), 'text/html');
  doc.querySelectorAll('li').forEach((li) => li.prepend('• '));
  return doc.body.textContent.replace(/\n{3,}/g, '\n\n').trim();
}
function firstImage(html) { const m = /<img[^>]+src="([^"]+)"/i.exec(html || ''); return m ? m[1] : null; }
function when(t) {
  const d = new Date(t), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const opts = { day: 'numeric', month: 'short' };
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString([], opts);
}
function highlight(text, q) {
  if (!q) return esc(text);
  const lower = text.toLowerCase(), ql = q.toLowerCase();
  let out = '', i = 0, j;
  while ((j = lower.indexOf(ql, i)) !== -1) { out += esc(text.slice(i, j)) + '<mark>' + esc(text.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
  return out + esc(text.slice(i));
}

// ---------- render ----------
function render() {
  const q = $('search').value.trim();
  const rows = notes.map((n) => ({ ...n, text: noteText(n.html), img: firstImage(n.html) }))
    .filter((n) => !q || n.text.toLowerCase().includes(q.toLowerCase()));
  $('cards').innerHTML = rows.map((n) => {
    const t = NoteColors.theme(n.color);
    let text = n.text;
    if (q) { const at = text.toLowerCase().indexOf(q.toLowerCase()); if (at > 80) text = '…' + text.slice(at - 40); }
    return `<div class="card" data-id="${n.id}" style="--c:${t.note};--h:${t.head};--ink:${t.ink};--ink-soft:${t.inkSoft};--hv:${t.hover}">
      <div class="meta">${n.open ? '<span class="open">Open</span>' : ''}<span class="grow"></span><span>${when(n.updated)}</span>
        <button class="more" title="More">${icon('more')}</button></div>
      <div class="text${text ? '' : ' blank'}">${text ? highlight(text, q) : (n.img ? '' : 'Empty note')}</div>
      ${n.img ? `<img class="thumb" src="${esc(n.img)}" alt="">` : ''}
    </div>`;
  }).join('');
  const empty = !rows.length;
  $('empty').classList.toggle('hidden', !empty);
  if (empty) {
    $('empty').innerHTML = q ? `No notes match “${esc(q)}”.`
      : `<span class="big">${ICONS.logo}</span>No notes yet.<br>Notes you make show up here.<br><button class="btn primary" id="emptyNew">New note</button>`;
    const b = $('emptyNew'); if (b) b.onclick = () => api.listNew();
  }
}

async function refresh() {
  const r = await api.loadList();
  notes = r.notes; settings = r.settings; version = r.version;
  render(); renderSettings();
}

// ---------- cards ----------
$('cards').addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  if (e.target.closest('.more')) { e.stopPropagation(); openMenu(card, e.target.closest('.more')); return; }
  api.listOpen(card.dataset.id);
});
$('cards').addEventListener('contextmenu', (e) => {
  const card = e.target.closest('.card');
  if (card) { e.preventDefault(); openMenu(card, card.querySelector('.more'), e.clientX, e.clientY); }
});
function openMenu(card, btn, x, y) {
  closeMenu();
  menuFor = card.dataset.id;
  const n = notes.find((v) => v.id === menuFor);
  $('cmOpen').innerHTML = n && n.open ? `${icon('close')}<span>Close note</span>` : `${icon('open')}<span>Open note</span>`;
  const m = $('cardMenu');
  m.classList.remove('hidden');
  const r = btn.getBoundingClientRect();
  const left = x != null ? x : r.right - m.offsetWidth;
  const top = y != null ? y : r.bottom + 4;
  m.style.left = Math.max(6, Math.min(left, innerWidth - m.offsetWidth - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(top, innerHeight - m.offsetHeight - 6)) + 'px';
  btn.classList.add('on');
}
function closeMenu() {
  $('cardMenu').classList.add('hidden');
  document.querySelectorAll('.more.on').forEach((b) => b.classList.remove('on'));
}
document.addEventListener('mousedown', (e) => { if (!e.target.closest('#cardMenu') && !e.target.closest('.more')) closeMenu(); });
$('cmOpen').addEventListener('click', () => {
  const n = notes.find((v) => v.id === menuFor);
  if (n && n.open) api.listCloseNote(n.id); else if (n) api.listOpen(n.id);
  closeMenu();
});
$('cmDelete').addEventListener('click', () => { closeMenu(); askDelete(menuFor); });

function askDelete(id) {
  if (!settings.confirmDelete) { api.listDelete(id); return; }
  deleteId = id;
  $('confirm').classList.remove('hidden');
  $('delBtn').focus();
}
$('keepBtn').addEventListener('click', () => $('confirm').classList.add('hidden'));
$('delBtn').addEventListener('click', () => { $('confirm').classList.add('hidden'); if (deleteId) api.listDelete(deleteId); deleteId = null; });

// ---------- title bar ----------
$('newBtn').addEventListener('click', () => api.listNew());
$('closeBtn').addEventListener('click', () => api.closeWindow());
$('setBtn').addEventListener('click', () => showSettings(!$('setBtn').classList.contains('on')));
$('backBtn').addEventListener('click', () => showSettings(false));
function showSettings(on) {
  $('settingsView').classList.toggle('hidden', !on);
  $('notesView').classList.toggle('hidden', on);
  $('backBtn').classList.toggle('hidden', !on);
  $('setBtn').classList.toggle('on', on);
  $('title').textContent = on ? 'Settings' : 'Notewerk';
  if (!on) $('search').focus();
}
$('search').addEventListener('input', render);

// ---------- settings ----------
function renderSettings() {
  $('setConfirm').checked = !!settings.confirmDelete;
  $('setStart').checked = !!settings.startWithWindows;
  const c = settings.defaultColor;
  const isPreset = NoteColors.PRESETS.some((p) => p.color === c);
  $('defSwatches').innerHTML = NoteColors.PRESETS.map((p) =>
    `<button class="swatch${p.color === c ? ' on' : ''}" style="background:${p.color}" data-color="${p.color}" title="${p.name}"></button>`).join('') +
    `<button class="swatch custom${isPreset ? '' : ' on'}" title="Custom colour…">${icon('plus')}</button>` +
    (isPreset ? '' : `<button class="swatch on" style="background:${c}" data-color="${c}" title="Custom: ${c}"></button>`);
  $('about').textContent = `Notewerk ${version} · in the Meshwerk style. Notes are saved as you type.`;
}
$('setConfirm').addEventListener('change', (e) => api.setSettings({ confirmDelete: e.target.checked }));
$('setStart').addEventListener('change', (e) => api.setSettings({ startWithWindows: e.target.checked }));
$('defSwatches').addEventListener('click', (e) => {
  const sw = e.target.closest('.swatch');
  if (!sw) return;
  if (sw.dataset.color) api.setSettings({ defaultColor: sw.dataset.color });
  else { $('defPick').value = settings.defaultColor; $('defPick').click(); }
});
$('defPick').addEventListener('change', (e) => api.setSettings({ defaultColor: e.target.value }));
$('folderBtn').addEventListener('click', () => api.openFolder());

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'n') { e.preventDefault(); api.listNew(); }
  else if (ctrl && e.key.toLowerCase() === 'f') { e.preventDefault(); showSettings(false); $('search').select(); }
  else if (ctrl && e.key.toLowerCase() === 'w') { e.preventDefault(); api.closeWindow(); }
  else if (e.key === 'Escape') {
    if (!$('confirm').classList.contains('hidden')) $('confirm').classList.add('hidden');
    else if (!$('cardMenu').classList.contains('hidden')) closeMenu();
    else if (!$('settingsView').classList.contains('hidden')) showSettings(false);
    else if ($('search').value) { $('search').value = ''; render(); }
    else api.closeWindow();
  }
});

api.onNotesChanged(refresh);
api.onSettings((s) => { settings = s; renderSettings(); });
refresh();
