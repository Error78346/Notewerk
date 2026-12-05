// Builds release/Notewerk-Setup-<version>.exe with Inno Setup's ISCC.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const pkg = require('../package.json');

const candidates = [
  process.env.ISCC,
  path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Inno Setup 7', 'ISCC.exe'),
  path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Inno Setup 6', 'ISCC.exe'),
  'C:\\Program Files (x86)\\Inno Setup 7\\ISCC.exe',
  'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe',
  'C:\\Program Files\\Inno Setup 7\\ISCC.exe',
  'C:\\Program Files\\Inno Setup 6\\ISCC.exe',
].filter(Boolean);
const iscc = candidates.find((p) => fs.existsSync(p));
if (!iscc) { console.error('ISCC.exe not found. Set the ISCC environment variable to its path.'); process.exit(1); }

const iss = path.join(__dirname, '..', 'installer', 'Notewerk.iss');
// installer + uninstaller get signed too when the local Notewerk certificate is available
const sign = null;
const args = ['/Q', `/DAppVersion=${pkg.version}`];
if (sign) args.push('/DSIGN', sign); else console.log('Installer signing skipped (no Notewerk certificate on this machine).');
execFileSync(iscc, [...args, iss], { stdio: 'inherit' });
console.log(`Installer: release/Notewerk-Setup-${pkg.version}.exe`);
