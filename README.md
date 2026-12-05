# Notewerk

Sticky notes that live in the system tray instead of the taskbar, in the Meshwerk style.

![icon](build/icon-256.png)

## Download

Grab `Notewerk-Setup-x.y.z.exe` from the [latest release](https://github.com/Error78346/Notewerk/releases/latest). Notewerk checks for new releases on start and every 6 hours, and shows a Windows notification when an update is available. Click the notification to install it.

## Features

- Lives in the system tray: click the icon to bring your notes to the front, right-click for the menu
- Any number of notes, each in its own window, with size and position remembered
- Note colours: 8 presets plus any custom colour
- Bold, italic, underline, strikethrough, bullets, images (paste, drag or pick a file)
- Notes list with search; open, close or delete notes from there
- Keep a note on top, start with Windows, confirm before deleting
- Saves as you type

Shortcuts in a note: Ctrl+N new note, Ctrl+W close, Ctrl+D delete, Ctrl+H notes list, Ctrl+B / I / U / T, Ctrl+Shift+L bullets.

## Building

```powershell
npm install
npm start
npm run installer      # out/Notewerk-win32-x64 + release/Notewerk-Setup-<version>.exe
npm run release -- "notes"   # bump, build, commit, push, GitHub release
```
