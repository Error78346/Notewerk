// Bridge between the pages and the main process.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('notewerk', {
  // note window
  loadNote: (id) => ipcRenderer.invoke('note:load', id),
  saveNote: (patch) => ipcRenderer.send('note:save', patch),
  newNote: () => ipcRenderer.send('note:new'),
  closeNote: () => ipcRenderer.send('note:close'),
  deleteNote: () => ipcRenderer.send('note:delete'),
  // notes list
  loadList: () => ipcRenderer.invoke('list:load'),
  showList: () => ipcRenderer.send('list:show'),
  listNew: () => ipcRenderer.send('list:new'),
  listOpen: (id) => ipcRenderer.send('list:open', id),
  listCloseNote: (id) => ipcRenderer.send('list:close-note', id),
  listDelete: (id) => ipcRenderer.send('list:delete', id),
  openFolder: () => ipcRenderer.send('list:folder'),
  setSettings: (patch) => ipcRenderer.send('settings:set', patch),
  closeWindow: () => ipcRenderer.send('win:close'),
  onNotesChanged: (fn) => ipcRenderer.on('notes-changed', () => fn()),
  onSettings: (fn) => ipcRenderer.on('settings', (_e, s) => fn(s)),
});
