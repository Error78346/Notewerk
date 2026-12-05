// Note colors and colour maths. Loaded by main.js (require) and by the pages (<script>).
(function (root) {
  const PRESETS = [
    { name: 'Yellow', color: '#fff1a6' },
    { name: 'Orange', color: '#ffd9a8' },
    { name: 'Pink', color: '#ffd0e7' },
    { name: 'Purple', color: '#e3d4ff' },
    { name: 'Blue', color: '#cbe6ff' },
    { name: 'Green', color: '#c9f2c7' },
    { name: 'Gray', color: '#e4e4e4' },
    { name: 'Charcoal', color: '#3b3b3b' },
  ];
  const DEFAULT = PRESETS[0].color;

  function norm(hex) {
    let h = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
    return /^[0-9a-f]{6}$/i.test(h) ? '#' + h.toLowerCase() : DEFAULT;
  }
  function rgb(hex) {
    const h = norm(hex).slice(1);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  function toHex(r, g, b) {
    return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  // relative luminance (WCAG)
  function luminance(hex) {
    const [r, g, b] = rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const isDark = (hex) => luminance(hex) < 0.22;
  // mix towards black (amt > 0) or white (amt < 0)
  function shade(hex, amt) {
    const t = amt > 0 ? 0 : 255, p = Math.abs(amt);
    const [r, g, b] = rgb(hex);
    return toHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
  }
  // the colours a note window uses for a given base colour
  function theme(hex) {
    const base = norm(hex), dark = isDark(base);
    return {
      note: base,
      head: dark ? shade(base, -0.08) : shade(base, 0.07),
      ink: dark ? '#f2f2f2' : '#1d1d1d',
      inkSoft: dark ? 'rgba(242,242,242,.62)' : 'rgba(29,29,29,.55)',
      hover: dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.08)',
      dark,
    };
  }

  const api = { PRESETS, DEFAULT, norm, isDark, shade, theme };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NoteColors = api;
})(this);
