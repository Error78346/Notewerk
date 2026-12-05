// Packages Notewerk into out/Notewerk-win32-x64/Notewerk.exe
// The renderer is already bundled by esbuild, so the app needs no node_modules at runtime.
const { packager } = require('@electron/packager');
const path = require('path');
const pkg = require('../package.json');
const author = (pkg.author && pkg.author.name) || pkg.author;

const root = path.join(__dirname, '..');
const keep = [/^\/main\.js$/, /^\/preload\.js$/, /^\/updater\.js$/, /^\/package\.json$/, /^\/src(\/|$)/, /^\/build(\/|$)/];

packager({
  dir: root,
  out: path.join(root, 'out'),
  name: 'Notewerk',
  executableName: 'Notewerk',
  platform: 'win32',
  arch: 'x64',
  overwrite: true,
  asar: false, // plain folder (resources/app): no archive layer on every file read
  prune: false,
  icon: path.join(root, 'build', 'icon.ico'),
  appVersion: pkg.version,
  buildVersion: pkg.version,
  appCopyright: `© ${new Date().getFullYear()} ${author}`,
  win32metadata: {
    CompanyName: author,
    FileDescription: 'Notewerk',
    ProductName: 'Notewerk',
    InternalName: 'Notewerk',
    OriginalFilename: 'Notewerk.exe',
  },
  ignore: (p) => p !== '' && !keep.some((re) => re.test(p.replace(/\\/g, '/'))),
}).then((dirs) => {
  console.log('Packaged:', dirs.join(', '));


}).catch((e) => { console.error(e); process.exit(1); });
